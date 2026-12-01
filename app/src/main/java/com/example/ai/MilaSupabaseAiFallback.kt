package com.example.ai

import android.util.Log
import com.example.BuildConfig
import com.example.data.ConsultationServiceType
import com.example.data.SupabaseConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.TimeUnit

data class FallbackAiResult(
    val reply: String,
    val recommendedService: ConsultationServiceType?
)

/**
 * Server-backed fallback for MILA AI Concierge via the project's Supabase Edge Function
 * (`mila-ai-concierge`). Only invoked when Firebase AI Logic fails due to App Check
 * attestation on sideloaded APKs or devices without Play Integrity/reCAPTCHA attestation.
 */
class MilaSupabaseAiFallback(
    private val supabaseUrl: String = BuildConfig.SUPABASE_URL,
    private val supabaseAnonKey: String = BuildConfig.SUPABASE_ANON_KEY,
    private val httpClient: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(15, TimeUnit.SECONDS)
        .readTimeout(50, TimeUnit.SECONDS)
        .writeTimeout(15, TimeUnit.SECONDS)
        .build()
) {
    fun isAvailable(): Boolean = SupabaseConfig.isConfigured(supabaseUrl, supabaseAnonKey)

    suspend fun sendMessage(
        sessionId: String,
        prompt: String,
        history: List<ConciergeMessage>,
        userContext: AiChatUserContext
    ): Result<FallbackAiResult> = withContext(Dispatchers.IO) {
        if (!isAvailable()) {
            return@withContext Result.failure(IllegalStateException("Supabase backend not configured."))
        }

        val baseUrl = SupabaseConfig.normalizedBaseUrl(supabaseUrl)
        val anonKey = supabaseAnonKey.trim()
        val bearer = userContext.supabaseAccessToken?.takeIf { it.isNotBlank() } ?: anonKey

        val historyArray = JSONArray()
        history
            .filter { !it.isStreaming && it.text.isNotBlank() }
            .takeLast(12)
            .forEach { msg ->
                historyArray.put(
                    JSONObject().apply {
                        put("role", if (msg.isUser) "user" else "model")
                        put("text", msg.text.take(2000))
                    }
                )
            }

        val payload = JSONObject().apply {
            put("session_id", sessionId.take(120))
            put("message", prompt.take(2000))
            put("history", historyArray)
            put("user_name", userContext.name.trim().take(120))
            put("user_email", userContext.email.trim().lowercase().take(160))
            put("user_phone", userContext.phone.trim().take(40))
            put("user_role", userContext.role.trim().ifBlank { "ANDROID_APP" }.take(32))
            put("skip_user_log", true)
        }.toString()

        val userToken = userContext.supabaseAccessToken?.takeIf { it.isNotBlank() }
        val primary = executeRequest(baseUrl, anonKey, userToken ?: anonKey, payload)
        if (primary.isFailure && userToken != null) {
            val msg = primary.exceptionOrNull()?.message.orEmpty()
            if (msg.contains("HTTP 401") || msg.contains("HTTP 403")) {
                return@withContext executeRequest(baseUrl, anonKey, anonKey, payload)
            }
        }
        primary
    }

    private fun executeRequest(
        baseUrl: String,
        anonKey: String,
        bearer: String,
        payload: String
    ): Result<FallbackAiResult> {
        return try {
            val request = Request.Builder()
                .url("$baseUrl/functions/v1/mila-ai-concierge")
                .addHeader("apikey", anonKey)
                .addHeader("Authorization", "Bearer $bearer")
                .addHeader("Content-Type", "application/json")
                .post(payload.toRequestBody(JSON_MEDIA_TYPE))
                .build()

            httpClient.newCall(request).execute().use { response ->
                val rawBody = response.body?.string().orEmpty()
                val json = runCatching { JSONObject(rawBody) }.getOrNull()
                if (!response.isSuccessful) {
                    val serverErr = json?.optString("error").orEmpty()
                        .ifBlank { "MILA AI server error (HTTP ${response.code})." }
                    Log.w(TAG, "Fallback Edge Function failed: HTTP ${response.code} - $serverErr")
                    return Result.failure(IllegalStateException(serverErr))
                }

                val reply = json?.optString("reply").orEmpty().trim()
                if (reply.isBlank()) {
                    return Result.failure(IllegalStateException("MILA AI returned an empty response."))
                }

                val recCode = json?.optJSONObject("recommended_service")?.optString("code").orEmpty()
                val matchedService = ConsultationServiceType.entries.firstOrNull { it.name == recCode }

                Result.success(
                    FallbackAiResult(
                        reply = reply,
                        recommendedService = matchedService
                    )
                )
            }
        } catch (e: Exception) {
            Log.e(TAG, "Fallback Edge Function request failed", e)
            Result.failure(e)
        }
    }

    companion object {
        private const val TAG = "MilaSupabaseAiFallback"
        private val JSON_MEDIA_TYPE = "application/json; charset=utf-8".toMediaType()
    }
}
