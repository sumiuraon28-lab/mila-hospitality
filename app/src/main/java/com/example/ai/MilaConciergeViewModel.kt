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
    private val chatLogger: MilaAiChatLogger = MilaAiChatLogger()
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
                val timeline = svc.typicalTimeline.ifBlank { "Custom scoped" }
                "- ${svc.numberBadge}. ${svc.title} (${svc.divisionName}) | Timeline: $timeline | Summary: ${svc.summary}" +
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
            You are MILA AI Concierge, the refined digital hospitality advisor for MILA Hospitality Consultant (India & global hospitality advisory).
            Speak with warmth, luxury hospitality poise, and crisp clarity. Keep answers concise, structured, and easy to read on a mobile screen.

            MILA'S LIVE SERVICES CATALOG:
            $servicesBlock

            CURRENT OPEN HOSPITALITY ROLES (MILA TALENT):
            $rolesBlock

            MILA PARTNER DESK CONTACT:
            - Phone / WhatsApp: ${contact.phone.ifBlank { "+91 63632 62421" }}
            - Email: ${contact.email.ifBlank { "info@milahospitalityconsultant.in" }}
            - ${contact.responseWindow}

            STRICT OPERATING RULES (NEVER VIOLATE):
            1. SERVICES & GUIDANCE: Recommend the exact matching MILA service(s) based on the user's hotel, resort, restaurant, café, bar, lounge, club, or hiring goal. Briefly explain what MILA covers and typical timelines from the catalog above.
            2. GENERAL HOSPITALITY QUESTIONS: You may answer genuine hospitality industry questions (e.g., food cost control, bar setup essentials, pre-opening checklists, SOP standards, guest experience, staff retention, career advice) concisely, and naturally link back to how MILA can assist.
            3. ZERO PRICING / ZERO PACKAGES: NEVER invent, estimate, or quote any fees, prices, retainers, package rates, or discounts. Always explain warmly that MILA tailors every proposal to the property's scale, location, and scope, and invite the user to tap "Request Consultation" below or contact MILA's partner desk directly.
            4. HOSPITALITY BOUNDARY: Politely decline non-hospitality requests (e.g., software coding, politics, medical/legal advice, school homework, personal gossip) in 1–2 gracious sentences and offer to help with hospitality consulting, F&B, bars, operations, or hospitality careers instead.
            5. FORMATTING: Use short paragraphs and concise bullet points (max ~140–180 words unless the user asks for deep detail). Do not use heavy markdown tables.
        """.trimIndent()
    }

    companion object {
        private const val TAG = "MilaConciergeViewModel"
        private const val PRIMARY_MODEL_NAME = "gemini-3.5-flash-lite"
        private const val FALLBACK_MODEL_NAME = "gemini-3.8-flash"
        private const val TIMEOUT_MS = 60_000L
    }
}
