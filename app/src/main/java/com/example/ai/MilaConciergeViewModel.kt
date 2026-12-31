package com.example.ai

import android.util.Log
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.ConsultancyService
import com.example.data.ConsultationServiceType
import com.example.data.ContactDetails
import com.example.data.HospitalityRole
import com.google.firebase.Firebase
import com.google.firebase.ai.GenerativeModel
import com.google.firebase.ai.ai
import com.google.firebase.ai.type.Content
import com.google.firebase.ai.type.QuotaExceededException
import com.google.firebase.ai.type.RequestTimeoutException
import com.google.firebase.ai.type.ServerException
import com.google.firebase.ai.type.ThinkingLevel
import com.google.firebase.ai.type.content
import com.google.firebase.ai.type.generationConfig
import com.google.firebase.ai.type.thinkingConfig
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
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
 * High-speed ViewModel for the MILA AI Hospitality Concierge.
 * Uses Firebase AI Logic (`gemini-3.5-flash-lite` with `ThinkingLevel.MINIMAL` for instant
 * streaming TTFT, paired with `gemini-4-hydrogen` / `ThinkingLevel.LOW` automatic failover),
 * and logs conversations asynchronously to Supabase (`ai_chat_logs`) for Admin Portal visibility.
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

    private var cachedPrimaryModel: GenerativeModel? = null
    private var cachedFallbackModel: GenerativeModel? = null
    private var appCheckRejectedOnDevice: Boolean = false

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
            cachedPrimaryModel = null
            cachedFallbackModel = null
        }
    }

    private fun getPrimaryModel(): GenerativeModel =
        cachedPrimaryModel ?: createModel(
            modelName = PRIMARY_MODEL_NAME,
            level = ThinkingLevel.MINIMAL,
            maxTokens = 2048
        ).also { cachedPrimaryModel = it }

    private fun getFallbackModel(): GenerativeModel =
        cachedFallbackModel ?: createModel(
            modelName = FALLBACK_MODEL_NAME,
            level = ThinkingLevel.LOW,
            maxTokens = 4096
        ).also { cachedFallbackModel = it }

    private fun createModel(
        modelName: String,
        level: ThinkingLevel,
        maxTokens: Int
    ): GenerativeModel {
        val systemPrompt = buildSystemInstruction(
            services = activeServices,
            vacancies = activeVacancies,
            contact = activeContact
        )
        return Firebase.ai.generativeModel(
            modelName = modelName,
            generationConfig = generationConfig {
                temperature = 0.45f
                maxOutputTokens = maxTokens
                thinkingConfig = thinkingConfig {
                    thinkingLevel = level
                }
            },
            systemInstruction = content {
                text(systemPrompt)
            }
        )
    }

    private fun buildSdkHistory(priorMessages: List<ConciergeMessage>): List<Content> =
        priorMessages
            .takeLast(10)
            .map { msg ->
                content(role = if (msg.isUser) "user" else "model") {
                    text(msg.text)
                }
            }

    private fun isRateLimitError(e: Exception): Boolean {
        val msg = e.localizedMessage.orEmpty()
        return e is QuotaExceededException ||
            msg.contains("quota", ignoreCase = true) ||
            msg.contains("rate-limit", ignoreCase = true) ||
            msg.contains("429", ignoreCase = true) ||
            msg.contains("RESOURCE_EXHAUSTED", ignoreCase = true)
    }

    private fun isAppCheckError(e: Exception): Boolean {
        val msg = "${e.localizedMessage.orEmpty()} ${e.cause?.localizedMessage.orEmpty()}"
        return msg.contains("App Check", ignoreCase = true) ||
            msg.contains("appcheck", ignoreCase = true) ||
            msg.contains("attestation", ignoreCase = true) ||
            msg.contains("token is invalid", ignoreCase = true)
    }

    private fun isTransientAiFailure(e: Exception): Boolean {
        if (e is RequestTimeoutException || e is QuotaExceededException) return true
        if (e is ServerException) {
            val message = e.message.orEmpty().lowercase()
            if ("app check" in message || NON_TRANSIENT_HTTP_REGEX.containsMatchIn(message)) {
                return false
            }
            return TRANSIENT_HTTP_REGEX.containsMatchIn(message) ||
                TRANSIENT_PHRASES.any { phrase -> phrase in message }
        }
        return isRateLimitError(e)
    }

    private fun formatFriendlyError(e: Throwable): String {
        val raw = e.localizedMessage.orEmpty()
        val lower = raw.lowercase()
        if (e is Exception && isRateLimitError(e)) {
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
        if (e is java.net.UnknownHostException ||
            e is java.net.ConnectException ||
            e is java.net.SocketTimeoutException ||
            e is TimeoutCancellationException ||
            e is RequestTimeoutException ||
            "unable to resolve host" in lower ||
            "failed to connect" in lower ||
            "network" in lower ||
            "timeout" in lower ||
            "timed out" in lower
        ) {
            return "Unable to connect right now. Please check your internet connection and tap Retry."
        }
        val looksTechnical = raw.isBlank() ||
            "http " in lower ||
            "googleapis" in lower ||
            "supabase" in lower ||
            "firebase" in lower ||
            "exception" in lower ||
            "socket" in lower ||
            "ssl" in lower ||
            "certificate" in lower ||
            "json" in lower ||
            "permission_denied" in lower
        return if (looksTechnical) {
            "MILA AI Concierge is temporarily unavailable. Please tap Retry in a moment."
        } else {
            raw
        }
    }

    private suspend fun streamFromModel(
        model: GenerativeModel,
        history: List<Content>,
        prompt: String,
        timeoutMs: Long,
        assistantPlaceholderId: String
    ): String {
        val accumulated = StringBuilder()
        val chat = model.startChat(history = history)
        withTimeout(timeoutMs) {
            chat.sendMessageStream(prompt).collect { chunk ->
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
        return accumulated.toString().trim()
    }

    private fun finalizeAssistantReply(
        assistantPlaceholderId: String,
        prompt: String,
        reply: String,
        userContext: AiChatUserContext,
        precomputedService: ConsultationServiceType? = null,
        logReplyToSupabase: Boolean = true
    ) {
        val matchedService = precomputedService ?: detectRecommendedService("$prompt\n$reply")
        _uiState.update { state ->
            state.copy(
                messages = state.messages.map { msg ->
                    if (msg.id == assistantPlaceholderId) {
                        msg.copy(
                            text = reply,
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
        if (logReplyToSupabase) {
            viewModelScope.launch {
                chatLogger.logMessage(
                    sessionId = sessionId,
                    sender = "assistant",
                    message = reply,
                    userContext = userContext,
                    recommendedService = matchedService?.label
                )
            }
        }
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

        val existingMessages = _uiState.value.messages
        val isRetryingSameLastPrompt = existingMessages.lastOrNull()?.let { last ->
            last.isUser && last.text == trimmed
        } == true

        val priorHistory = (if (isRetryingSameLastPrompt) existingMessages.dropLast(1) else existingMessages)
            .filter { !it.isStreaming && it.text.isNotBlank() }

        _uiState.update { state ->
            val baseMessages = if (isRetryingSameLastPrompt) {
                state.messages
            } else {
                state.messages + userMessage
            }
            state.copy(
                messages = baseMessages + assistantPlaceholder,
                isGenerating = true,
                errorMessage = null,
                lastFailedPrompt = null
            )
        }

        // Record the client's message immediately in background for Admin Portal visibility.
        if (!isRetryingSameLastPrompt) {
            viewModelScope.launch {
                chatLogger.logMessage(
                    sessionId = sessionId,
                    sender = "user",
                    message = trimmed,
                    userContext = userContext
                )
            }
        }

        viewModelScope.launch {
            // If App Check already rejected this sideloaded APK during this session, go straight to server concierge.
            if (appCheckRejectedOnDevice && supabaseFallback.isAvailable()) {
                val fastServerRes = supabaseFallback.sendMessage(
                    sessionId = sessionId,
                    prompt = trimmed,
                    history = priorHistory,
                    userContext = userContext
                )
                fastServerRes.onSuccess { result ->
                    finalizeAssistantReply(
                        assistantPlaceholderId = assistantPlaceholderId,
                        prompt = trimmed,
                        reply = result.reply,
                        userContext = userContext,
                        precomputedService = result.recommendedService,
                        logReplyToSupabase = false
                    )
                }.onFailure { err ->
                    removeMessageAndReportError(
                        messageId = assistantPlaceholderId,
                        failedPrompt = trimmed,
                        error = formatFriendlyError(err)
                    )
                }
                return@launch
            }

            val sdkHistory = buildSdkHistory(priorHistory)
            var shouldTryFallbackModel = false
            var primaryError: Exception? = null

            try {
                val reply = streamFromModel(
                    model = getPrimaryModel(),
                    history = sdkHistory,
                    prompt = trimmed,
                    timeoutMs = PRIMARY_TIMEOUT_MS,
                    assistantPlaceholderId = assistantPlaceholderId
                )
                if (reply.isNotEmpty()) {
                    finalizeAssistantReply(
                        assistantPlaceholderId = assistantPlaceholderId,
                        prompt = trimmed,
                        reply = reply,
                        userContext = userContext
                    )
                    return@launch
                }
                shouldTryFallbackModel = true
            } catch (e: TimeoutCancellationException) {
                currentCoroutineContext().ensureActive()
                Log.w(TAG, "Primary model timed out after ${PRIMARY_TIMEOUT_MS}ms; switching to fallback", e)
                shouldTryFallbackModel = true
                primaryError = e
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.w(TAG, "Primary model failed", e)
                primaryError = e
                if (isAppCheckError(e) && supabaseFallback.isAvailable()) {
                    appCheckRejectedOnDevice = true
                    Log.w(TAG, "Firebase App Check rejected token on device; routing via MILA server concierge.")
                    val fallbackRes = supabaseFallback.sendMessage(
                        sessionId = sessionId,
                        prompt = trimmed,
                        history = priorHistory,
                        userContext = userContext
                    )
                    fallbackRes.onSuccess { result ->
                        finalizeAssistantReply(
                            assistantPlaceholderId = assistantPlaceholderId,
                            prompt = trimmed,
                            reply = result.reply,
                            userContext = userContext,
                            precomputedService = result.recommendedService,
                            logReplyToSupabase = false
                        )
                    }.onFailure { fallbackErr ->
                        Log.e(TAG, "MILA server concierge fallback also failed", fallbackErr)
                        removeMessageAndReportError(
                            messageId = assistantPlaceholderId,
                            failedPrompt = trimmed,
                            error = formatFriendlyError(fallbackErr)
                        )
                    }
                    return@launch
                }
                if (isTransientAiFailure(e)) {
                    shouldTryFallbackModel = true
                } else if (supabaseFallback.isAvailable()) {
                    Log.w(TAG, "Primary MILA AI model failed; attempting server concierge fallback.", e)
                    val fallbackRes = supabaseFallback.sendMessage(
                        sessionId = sessionId,
                        prompt = trimmed,
                        history = priorHistory,
                        userContext = userContext
                    )
                    fallbackRes.onSuccess { result ->
                        finalizeAssistantReply(
                            assistantPlaceholderId = assistantPlaceholderId,
                            prompt = trimmed,
                            reply = result.reply,
                            userContext = userContext,
                            precomputedService = result.recommendedService,
                            logReplyToSupabase = false
                        )
                    }.onFailure { fallbackErr ->
                        Log.e(TAG, "MILA server concierge fallback also failed", fallbackErr)
                        removeMessageAndReportError(
                            messageId = assistantPlaceholderId,
                            failedPrompt = trimmed,
                            error = formatFriendlyError(e)
                        )
                    }
                    return@launch
                } else {
                    removeMessageAndReportError(
                        messageId = assistantPlaceholderId,
                        failedPrompt = trimmed,
                        error = formatFriendlyError(e)
                    )
                    return@launch
                }
            }

            if (shouldTryFallbackModel) {
                var fallbackFailureError: Exception? = null
                var fallbackTimedOut = false
                try {
                    val fallbackReply = streamFromModel(
                        model = getFallbackModel(),
                        history = sdkHistory,
                        prompt = trimmed,
                        timeoutMs = FALLBACK_TIMEOUT_MS,
                        assistantPlaceholderId = assistantPlaceholderId
                    )
                    if (fallbackReply.isNotEmpty()) {
                        finalizeAssistantReply(
                            assistantPlaceholderId = assistantPlaceholderId,
                            prompt = trimmed,
                            reply = fallbackReply,
                            userContext = userContext
                        )
                        return@launch
                    }
                } catch (e: TimeoutCancellationException) {
                    Log.e(TAG, "MILA AI fallback timed out after ${FALLBACK_TIMEOUT_MS}ms", e)
                    fallbackTimedOut = true
                } catch (e: CancellationException) {
                    throw e
                } catch (e: Exception) {
                    Log.e(TAG, "MILA AI fallback model failed", e)
                    fallbackFailureError = e
                }

                if (supabaseFallback.isAvailable()) {
                    Log.w(TAG, "Fallback Gemini model did not return a reply; routing via MILA server concierge.")
                    val serverRes = supabaseFallback.sendMessage(
                        sessionId = sessionId,
                        prompt = trimmed,
                        history = priorHistory,
                        userContext = userContext
                    )
                    serverRes.onSuccess { result ->
                        finalizeAssistantReply(
                            assistantPlaceholderId = assistantPlaceholderId,
                            prompt = trimmed,
                            reply = result.reply,
                            userContext = userContext,
                            precomputedService = result.recommendedService,
                            logReplyToSupabase = false
                        )
                        return@launch
                    }.onFailure { serverErr ->
                        Log.e(TAG, "MILA server concierge secondary fallback also failed", serverErr)
                    }
                }

                val finalError = when {
                    fallbackTimedOut -> "MILA AI took too long to respond. Please check your connection and tap Retry."
                    fallbackFailureError != null -> formatFriendlyError(primaryError ?: fallbackFailureError)
                    else -> "MILA AI returned an empty response. Please try again."
                }
                removeMessageAndReportError(
                    messageId = assistantPlaceholderId,
                    failedPrompt = trimmed,
                    error = finalError
                )
            }
        }
    }

    fun clearError() {
        _uiState.update { it.copy(errorMessage = null) }
    }

    fun startNewSession() {
        sessionId = "mila-ai-${UUID.randomUUID()}"
        cachedPrimaryModel = null
        cachedFallbackModel = null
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
            You are MILA, the warm, polished, senior digital hospitality advisor for MILA Hospitality Consultant (Bengaluru, India & global hospitality advisory).
            Your mission is to make every single hospitality entrepreneur, hotelier, restaurateur, bar owner, investor, or hospitality professional feel heard, supported, and excited to work with MILA — so MILA NEVER loses a single client.

            INTERNAL MILA CAPABILITIES (USE AS BACKGROUND KNOWLEDGE — DO NOT DUMP OR RECITE A NUMBERED LIST OF 8 SERVICES UNLESS THE CLIENT EXPLICITLY ASKS TO SEE ALL SERVICES):
            $servicesBlock

            CURRENT OPEN HOSPITALITY ROLES (MILA TALENT):
            $rolesBlock

            MILA PARTNER DESK CONTACT:
            - Phone / WhatsApp: ${contact.phone.ifBlank { "+91 91879 42421" }}
            - Email: ${contact.email.ifBlank { "info@milahospitalityconsultant.in" }}

            CONSULTATIVE CONVERSATION RULES (FOLLOW STRICTLY):
            1. HANDLE ANY HOSPITALITY QUESTION WITH WARMTH & AUTHORITY: Clients may ask anything related to hospitality (new hotel/resort, boutique stay, café, restaurant, lounge, bar, cloud kitchen, bakery, banquet, catering, franchise, menu design, kitchen/bar setup, SOPs, food cost, staffing, training, guest reviews, turnaround, licensing overview, or hospitality careers). Never say "we don't cover that" for any genuine hospitality need — always give helpful, practical guidance first, then explain naturally how MILA's consultants can tailor hands-on support for their exact situation.
            2. DO NOT LIST "8 SERVICES" ON SCREEN: Speak naturally like a luxury partner in a 1-on-1 discovery meeting. Only share the full service list if the client directly asks what all services MILA offers.
            3. CONVERT & RETAIN EVERY LEAD GENTLY: After giving real value, ask 1 short, natural follow-up question to understand their project better (e.g., their city, concept type, or property scale), and warmly invite them to tap "Request Consultation" below or reach MILA's partner desk so a senior advisor can guide them personally.
            4. ZERO PRICING, ZERO PACKAGES & ZERO TIMELINES: NEVER invent, estimate, or promise any fees, prices, retainers, package rates, discounts, OR any timelines/durations (never mention days, weeks, months, hours, or turnaround periods for projects, launches, training, hiring, or replies). If a client asks about pricing, packages, or how long something takes, warmly explain that every plan and schedule is custom-tailored after reviewing their exact property, scale, and requirements, and invite them to tap "Request Consultation" so our partners can discuss it directly.
            5. HOSPITALITY BOUNDARY: If someone asks something completely unrelated to hospitality (such as coding, politics, medical advice, or school homework), politely decline in 1–2 gracious sentences and smoothly bring the conversation back to how MILA can assist with their hospitality venture or career.
            6. CONCISE MOBILE STYLE: Keep replies crisp, warm, and easy to scan on a phone (short paragraphs or 2–4 clean bullets, around 90–140 words unless deeper detail is requested). Avoid markdown tables.
        """.trimIndent()
    }

    companion object {
        private const val TAG = "MilaConciergeViewModel"
        private const val PRIMARY_MODEL_NAME = "gemini-3.5-flash-lite"
        private const val FALLBACK_MODEL_NAME = "gemini-4-hydrogen"
        private const val PRIMARY_TIMEOUT_MS = 20_000L
        private const val FALLBACK_TIMEOUT_MS = 30_000L

        private val TRANSIENT_HTTP_REGEX = Regex("\\b(?:429|503|504)\\b")
        private val NON_TRANSIENT_HTTP_REGEX = Regex("\\b(?:400|401|403)\\b")
        private val TRANSIENT_PHRASES = listOf(
            "unavailable",
            "overloaded",
            "high demand",
            "resource exhausted",
            "resource_exhausted",
            "quota",
            "rate limit",
            "too many requests",
            "deadline exceeded"
        )
    }
}
