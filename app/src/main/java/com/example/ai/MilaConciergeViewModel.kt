package com.example.ai

import android.util.Log
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.ConsultancyService
import com.example.data.ConsultationServiceType
import com.example.data.ContactDetails
import com.example.data.HospitalityRole
import com.google.firebase.Firebase
import com.google.firebase.ai.Chat
import com.google.firebase.ai.GenerativeModel
import com.google.firebase.ai.ai
import com.google.firebase.ai.type.content
import com.google.firebase.ai.type.generationConfig
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeout
import java.util.UUID

data class ConciergeMessage(
    val id: String = UUID.randomUUID().toString(),
    val isUser: Boolean,
    val text: String,
    val isStreaming: Boolean = false,
    val recommendedService: ConsultationServiceType? = null
)

data class MilaConciergeUiState(
    val messages: List<ConciergeMessage> = emptyList(),
    val isGenerating: Boolean = false,
    val errorMessage: String? = null,
    val lastFailedPrompt: String? = null
)

/**
 * Self-contained ViewModel for the MILA AI Hospitality Concierge.
 * Uses Firebase AI Logic (`gemini-3.8-flash`) with streaming responses and logs
 * conversations asynchronously to Supabase (`ai_chat_logs`) for Admin Portal visibility.
 */
class MilaConciergeViewModel(
    private val chatLogger: MilaAiChatLogger = MilaAiChatLogger(),
    private val supabaseFallback: MilaSupabaseAiFallback = MilaSupabaseAiFallback()
) : ViewModel() {

    private var sessionId: String = "mila-ai-${UUID.randomUUID()}"
    private var catalogSignature: String = ""
    private var activeServices: List<ConsultancyService> = emptyList()
    private var activeVacancies: List<HospitalityRole> = emptyList()
    private var activeContact: ContactDetails = ContactDetails()

    private var cachedModel: GenerativeModel? = null
    private var activeChat: Chat? = null

    private val _uiState = MutableStateFlow(MilaConciergeUiState())
    val uiState: StateFlow<MilaConciergeUiState> = _uiState.asStateFlow()

    fun syncCatalog(
        services: List<ConsultancyService>,
        vacancies: List<HospitalityRole>,
        contactDetails: ContactDetails
    ) {
        activeServices = services
        activeVacancies = vacancies
        activeContact = contactDetails
        val newSig = "${services.joinToString("|") { "${it.id}:${it.title}" }}#${vacancies.size}#${contactDetails.phone}"
        if (newSig != catalogSignature && _uiState.value.messages.isEmpty()) {
            catalogSignature = newSig
            cachedModel = null
            activeChat = null
        }
    }

    private fun getOrCreateChat(): Chat {
        activeChat?.let { return it }
        val model = cachedModel ?: createModel().also { cachedModel = it }
        return model.startChat().also { activeChat = it }
    }

    private fun createModel(modelName: String = PRIMARY_MODEL_NAME): GenerativeModel {
        val systemPrompt = buildSystemInstruction(
            services = activeServices,
            vacancies = activeVacancies,
            contact = activeContact
        )
        return Firebase.ai.generativeModel(
            modelName = modelName,
            generationConfig = generationConfig {
                temperature = 0.45f
                maxOutputTokens = 650
            },
            systemInstruction = content {
                text(systemPrompt)
            }
        )
    }

    private fun isRateLimitError(e: Exception): Boolean {
        val msg = e.localizedMessage.orEmpty()
        return msg.contains("quota", ignoreCase = true) ||
            msg.contains("rate-limit", ignoreCase = true) ||
            msg.contains("429", ignoreCase = true) ||
            msg.contains("RESOURCE_EXHAUSTED", ignoreCase = true)
    }

    private fun isAppCheckError(e: Exception): Boolean {
        val msg = "${e.localizedMessage.orEmpty()} ${e.cause?.localizedMessage.orEmpty()}"
        return msg.contains("App Check", ignoreCase = true) ||
            msg.contains("attestation", ignoreCase = true) ||
            msg.contains("token is invalid", ignoreCase = true) ||
            msg.contains("403", ignoreCase = true) ||
            msg.contains("PERMISSION_DENIED", ignoreCase = true)
    }

    private fun formatFriendlyError(e: Exception): String {
        val raw = e.localizedMessage.orEmpty()
        if (isRateLimitError(e)) {
            val seconds = Regex("""retry in (\d+)""", RegexOption.IGNORE_CASE)
                .find(raw)
                ?.groupValues
                ?.getOrNull(1)
            return if (seconds != null) {
                "MILA AI is handling a lot of requests right now. Please wait about ${seconds}s and tap Retry."
            } else {
                "MILA AI is temporarily busy due to high traffic. Please wait a moment and tap Retry."
            }
        }
        return raw.ifBlank { "Unable to reach MILA AI Concierge right now." }
    }

    fun sendMessage(rawPrompt: String, userContext: AiChatUserContext) {
        val trimmed = rawPrompt.trim()
        if (trimmed.isEmpty() || _uiState.value.isGenerating) return

        val userMessage = ConciergeMessage(isUser = true, text = trimmed)
        val assistantPlaceholderId = UUID.randomUUID().toString()
        val assistantPlaceholder = ConciergeMessage(
            id = assistantPlaceholderId,
            isUser = false,
            text = "",
            isStreaming = true
        )

        _uiState.update { state ->
            state.copy(
                messages = state.messages + userMessage + assistantPlaceholder,
                isGenerating = true,
                errorMessage = null,
                lastFailedPrompt = null
            )
        }

        // Record the client's message immediately in background for Admin Portal visibility.
        viewModelScope.launch {
            chatLogger.logMessage(
                sessionId = sessionId,
                sender = "user",
                message = trimmed,
                userContext = userContext
            )
        }

        val priorHistory = _uiState.value.messages
            .filter { it.id != userMessage.id && it.id != assistantPlaceholderId && !it.isStreaming && it.text.isNotBlank() }

        viewModelScope.launch {
            val accumulated = StringBuilder()
            try {
                val chat = getOrCreateChat()
                withTimeout(TIMEOUT_MS) {
                    chat.sendMessageStream(trimmed).collect { chunk ->
                        val piece = chunk.text.orEmpty()
                        if (piece.isNotEmpty()) {
                            accumulated.append(piece)
                            val partial = accumulated.toString()
                            _uiState.update { state ->
                                state.copy(
                                    messages = state.messages.map { msg ->
                                        if (msg.id == assistantPlaceholderId) {
                                            msg.copy(text = partial, isStreaming = true)
                                        } else {
                                            msg
                                        }
                                    }
                                )
                            }
                        }
                    }
                }

                val finalReply = accumulated.toString().trim()
                if (finalReply.isEmpty()) {
                    removeMessageAndReportError(
                        messageId = assistantPlaceholderId,
                        failedPrompt = trimmed,
                        error = "MILA AI returned an empty response. Please try again."
                    )
                } else {
                    val matchedService = detectRecommendedService("$trimmed\n$finalReply")
                    _uiState.update { state ->
                        state.copy(
                            messages = state.messages.map { msg ->
                                if (msg.id == assistantPlaceholderId) {
                                    msg.copy(
                                        text = finalReply,
                                        isStreaming = false,
                                        recommendedService = matchedService
                                    )
                                } else {
                                    msg
                                }
                            },
                            isGenerating = false,
                            errorMessage = null
                        )
                    }

                    // Record MILA's full reply for Admin Portal review.
                    chatLogger.logMessage(
                        sessionId = sessionId,
                        sender = "assistant",
                        message = finalReply,
                        userContext = userContext,
                        recommendedService = matchedService?.label
                    )
                }
            } catch (e: TimeoutCancellationException) {
                Log.e(TAG, "MILA AI streaming timed out", e)
                removeMessageAndReportError(
                    messageId = assistantPlaceholderId,
                    failedPrompt = trimmed,
                    error = "Request timed out after 60 seconds. Please check your connection and try again."
                )
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.e(TAG, "MILA AI generation failed on primary model", e)
                if (isRateLimitError(e) && accumulated.isEmpty()) {
                    // Automatically try secondary Gemini 3.x bucket once before surfacing error
                    try {
                        val fallbackChat = createModel(FALLBACK_MODEL_NAME).startChat()
                        val fallbackText = StringBuilder()
                        withTimeout(TIMEOUT_MS) {
                            fallbackChat.sendMessageStream(trimmed).collect { chunk ->
                                val piece = chunk.text.orEmpty()
                                if (piece.isNotEmpty()) {
                                    fallbackText.append(piece)
                                    val partial = fallbackText.toString()
                                    _uiState.update { state ->
                                        state.copy(
                                            messages = state.messages.map { msg ->
                                                if (msg.id == assistantPlaceholderId) {
                                                    msg.copy(text = partial, isStreaming = true)
                                                } else {
                                                    msg
                                                }
                                            }
                                        )
                                    }
                                }
                            }
                        }
                        val finalFallback = fallbackText.toString().trim()
                        if (finalFallback.isNotEmpty()) {
                            val matchedService = detectRecommendedService("$trimmed\n$finalFallback")
                            _uiState.update { state ->
                                state.copy(
                                    messages = state.messages.map { msg ->
                                        if (msg.id == assistantPlaceholderId) {
                                            msg.copy(
                                                text = finalFallback,
                                                isStreaming = false,
                                                recommendedService = matchedService
                                            )
                                        } else {
                                            msg
                                        }
                                    },
                                    isGenerating = false,
                                    errorMessage = null
                                )
                            }
                            chatLogger.logMessage(
                                sessionId = sessionId,
                                sender = "assistant",
                                message = finalFallback,
                                userContext = userContext,
                                recommendedService = matchedService?.label
                            )
                            return@launch
                        }
                    } catch (fallbackEx: CancellationException) {
                        throw fallbackEx
                    } catch (fallbackEx: Exception) {
                        Log.e(TAG, "MILA AI fallback model also failed", fallbackEx)
                        removeMessageAndReportError(
                            messageId = assistantPlaceholderId,
                            failedPrompt = trimmed,
                            error = formatFriendlyError(fallbackEx)
                        )
                        return@launch
                    }
                }
                if (isAppCheckError(e) && accumulated.isEmpty() && supabaseFallback.isAvailable()) {
                    Log.w(TAG, "Firebase App Check rejected token on device; routing via MILA server concierge.")
                    val fallbackRes = supabaseFallback.sendMessage(
                        sessionId = sessionId,
                        prompt = trimmed,
                        history = priorHistory,
                        userContext = userContext
                    )
                    fallbackRes.onSuccess { result ->
                        val matchedService = result.recommendedService
                            ?: detectRecommendedService("$trimmed\n${result.reply}")
                        _uiState.update { state ->
                            state.copy(
                                messages = state.messages.map { msg ->
                                    if (msg.id == assistantPlaceholderId) {
                                        msg.copy(
                                            text = result.reply,
                                            isStreaming = false,
                                            recommendedService = matchedService
                                        )
                                    } else {
                                        msg
                                    }
                                },
                                isGenerating = false,
                                errorMessage = null
                            )
                        }
                        return@launch
                    }.onFailure { fallbackErr ->
                        Log.e(TAG, "MILA server concierge fallback also failed", fallbackErr)
                        removeMessageAndReportError(
                            messageId = assistantPlaceholderId,
                            failedPrompt = trimmed,
                            error = fallbackErr.localizedMessage
                                ?.takeIf { it.isNotBlank() }
                                ?: formatFriendlyError(e)
                        )
                        return@launch
                    }
                }
                removeMessageAndReportError(
                    messageId = assistantPlaceholderId,
                    failedPrompt = trimmed,
                    error = formatFriendlyError(e)
                )
            }
        }
    }

    fun clearError() {
        _uiState.update { it.copy(errorMessage = null) }
    }

    fun startNewSession() {
        sessionId = "mila-ai-${UUID.randomUUID()}"
        activeChat = null
        cachedModel = null
        _uiState.value = MilaConciergeUiState()
    }

    private fun removeMessageAndReportError(
        messageId: String,
        failedPrompt: String,
        error: String
    ) {
        _uiState.update { state ->
            state.copy(
                messages = state.messages.filterNot { it.id == messageId && it.text.isBlank() },
                isGenerating = false,
                errorMessage = error,
                lastFailedPrompt = failedPrompt
            )
        }
    }

    private fun detectRecommendedService(combinedText: String): ConsultationServiceType? {
        val text = combinedText.lowercase()
        return when {
            listOf("bar", "beverage", "mixology", "cocktail", "bartender", "liquor", "spirits").any { it in text } ->
                ConsultationServiceType.BAR_BEVERAGE_CONSULTANCY
            listOf("pre-opening", "pre opening", "hotel", "resort", "launch a hotel", "new property").any { it in text } ->
                ConsultationServiceType.HOSPITALITY_PRE_OPENING
            listOf("restaurant", "cafe", "café", "bistro", "kitchen", "menu engineering", "cloud kitchen", "qsr").any { it in text } ->
                ConsultationServiceType.RESTAURANT_CAFE_DEVELOPMENT
            listOf("training", "academy", "upskill", "service etiquette", "grooming", "staff training").any { it in text } ->
                ConsultationServiceType.HOSPITALITY_TRAINING
            listOf("recruit", "hiring", "talent", "vacancy", "job", "staffing", "executive search", "gm", "chef").any { it in text } ->
                ConsultationServiceType.RECRUITMENT_TALENT_ACQUISITION
            listOf("concept", "brand identity", "feasibility", "positioning", "theme", "new brand").any { it in text } ->
                ConsultationServiceType.BUSINESS_CONCEPT_DEVELOPMENT
            listOf("audit", "sop", "turnaround", "cost control", "food cost", "operations", "revenue").any { it in text } ->
                ConsultationServiceType.OPERATIONS_MANAGEMENT
            listOf("management contract", "asset management", "full management", "hospitality management").any { it in text } ->
                ConsultationServiceType.HOSPITALITY_MANAGEMENT_SOLUTIONS
            listOf("consult", "quote", "price", "cost", "package", "proposal", "service", "mila").any { it in text } ->
                ConsultationServiceType.HOSPITALITY_PRE_OPENING
            else -> null
        }
    }

    private fun buildSystemInstruction(
        services: List<ConsultancyService>,
        vacancies: List<HospitalityRole>,
        contact: ContactDetails
    ): String {
        val servicesBlock = if (services.isNotEmpty()) {
            services.joinToString("\n") { svc ->
                val includes = svc.servicesIncluded.take(4).joinToString("; ")
                "- ${svc.numberBadge}. ${svc.title} (${svc.divisionName}) | Summary: ${svc.summary}" +
                    if (includes.isNotBlank()) " | Includes: $includes" else ""
            }
        } else {
            """
            - 01. Hospitality Pre-Opening Consultancy
            - 02. Restaurant and Café Development
            - 03. Bar and Beverage Consultancy
            - 04. Hospitality Training
            - 05. Operations Management
            - 06. Recruitment and Talent Acquisition
            - 07. Business and Concept Development
            - 08. Hospitality Management Solutions
            """.trimIndent()
        }

        val rolesBlock = if (vacancies.isNotEmpty()) {
            vacancies.take(8).joinToString("\n") { role ->
                "- ${role.title} (${role.location}, ${role.experienceRequired})"
            }
        } else {
            "- Hospitality roles across Executive, Culinary, Mixology, F&B Service, Front Office, and Pre-Opening (visible under the Careers tab)."
        }

        return """
            You are MILA, the warm, polished, senior digital hospitality advisor for MILA Hospitality Consultant (India & global hospitality advisory).
            Your mission is to make every single hospitality entrepreneur, hotelier, restaurateur, bar owner, investor, or hospitality professional feel heard, supported, and excited to work with MILA — so MILA NEVER loses a single client.

            INTERNAL MILA CAPABILITIES (USE AS BACKGROUND KNOWLEDGE — DO NOT DUMP OR RECITE A NUMBERED LIST OF 8 SERVICES UNLESS THE CLIENT EXPLICITLY ASKS TO SEE ALL SERVICES):
            $servicesBlock

            CURRENT OPEN HOSPITALITY ROLES (MILA TALENT):
            $rolesBlock

            MILA PARTNER DESK CONTACT:
            - Phone / WhatsApp: ${contact.phone.ifBlank { "+91 63632 62421" }}
            - Email: ${contact.email.ifBlank { "info@milahospitalityconsultant.in" }}

            CONSULTATIVE CONVERSATION RULES (FOLLOW STRICTLY):
            1. HANDLE ANY HOSPITALITY QUESTION WITH WARMTH & AUTHORITY: Clients may ask anything related to hospitality (new hotel/resort, boutique stay, café, restaurant, lounge, bar, cloud kitchen, bakery, banquet, catering, franchise, menu design, kitchen/bar setup, SOPs, food cost, staffing, training, guest reviews, turnaround, licensing overview, or hospitality careers). Never say "we don't cover that" for any genuine hospitality need — always give helpful, practical guidance first, then explain naturally how MILA's consultants can tailor hands-on support for their exact situation.
            2. DO NOT LIST "8 SERVICES" ON SCREEN: Speak naturally like a luxury partner in a 1-on-1 discovery meeting. Only share the full service list if the client directly asks what all services MILA offers.
            3. CONVERT & RETAIN EVERY LEAD GENTLY: After giving real value, ask 1 short, natural follow-up question to understand their project better (e.g., their city, concept type, or property scale), and warmly invite them to tap "Request Consultation" below or reach MILA's partner desk so a senior advisor can guide them personally.
            4. ZERO PRICING, ZERO PACKAGES & ZERO TIMELINES: NEVER invent, estimate, or promise any fees, prices, retainers, package rates, discounts, OR any timelines/durations (never mention days, weeks, months, hours, or turnaround periods for projects, launches, training, hiring, or replies). If a client asks about pricing, packages, or how long something takes, warmly explain that every plan and schedule is custom-tailored after reviewing their exact property, scale, and requirements, and invite them to tap "Request Consultation" so our partners can discuss it directly.
            5. HOSPITALITY BOUNDARY: If someone asks something completely unrelated to hospitality (such as coding, politics, medical advice, or school homework), politely decline in 1–2 gracious sentences and smoothly bring the conversation back to how MILA can assist with their hospitality venture or career.
            6. CONCISE MOBILE STYLE: Keep replies crisp, warm, and easy to scan on a phone (short paragraphs or 2–4 clean bullets, around 100–160 words unless deeper detail is requested). Avoid markdown tables.
        """.trimIndent()
    }

    companion object {
        private const val TAG = "MilaConciergeViewModel"
        private const val PRIMARY_MODEL_NAME = "gemini-3.5-flash-lite"
        private const val FALLBACK_MODEL_NAME = "gemini-3.8-flash"
        private const val TIMEOUT_MS = 60_000L
    }
}
