package com.example.ai

import android.util.Log
import com.example.BuildConfig
import com.example.data.SupabaseConfig
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject
import java.util.concurrent.TimeUnit

data class AiChatUserContext(
    val name: String = "",
    val email: String = "",
    val phone: String = "",
    val role: String = "GUEST",
    val supabaseAccessToken: String? = null
)

/**
 * Records client & MILA AI Concierge messages to Supabase (`public.ai_chat_logs`)
 * so administrators can review conversations and follow up on leads in the Admin Portal.
 * Runs silently in the background without ever blocking the chat experience.
 */
class MilaAiChatLogger(
    private val supabaseUrl: String = BuildConfig.SUPABASE_URL,
    private val supabaseAnonKey: String = BuildConfig.SUPABASE_ANON_KEY,
    private val httpClient: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(10, TimeUnit.SECONDS)
        .readTimeout(15, TimeUnit.SECONDS)
        .build()
) {
    suspend fun logMessage(
        sessionId: String,
        sender: String,
        message: String,
        userContext: AiChatUserContext,
        recommendedService: String? = null
    ) = withContext(Dispatchers.IO) {
        if (!SupabaseConfig.isConfigured(supabaseUrl, supabaseAnonKey)) return@withContext
        val cleanMsg = message.trim().take(7500)
        if (cleanMsg.isEmpty()) return@withContext

        val safeSender = if (sender == "assistant") "assistant" else "user"
        val baseUrl = SupabaseConfig.normalizedBaseUrl(supabaseUrl)
        val anonKey = supabaseAnonKey.trim()
        val userToken = userContext.supabaseAccessToken?.takeIf { it.isNotBlank() }

        val payload = JSONObject().apply {
            put("session_id", sessionId.take(120))
            put("sender", safeSender)
            put("message", cleanMsg)
            put("user_name", userContext.name.trim().take(120))
            put("user_email", userContext.email.trim().lowercase().take(160))
            put("user_phone", userContext.phone.trim().take(40))
            put("user_role", userContext.role.trim().ifBlank { "GUEST" }.take(32))
            if (!recommendedService.isNullOrBlank()) {
                put("recommended_service", recommendedService.take(120))
            }
        }.toString()

        val primaryCode = postLog(baseUrl, anonKey, userToken ?: anonKey, payload)
        // If user's JWT was temporarily stale (401/403), retry once with anon key so the chat is never lost.
        if (userToken != null && (primaryCode == 401 || primaryCode == 403)) {
            postLog(baseUrl, anonKey, anonKey, payload)
        }
    }

    private fun postLog(baseUrl: String, anonKey: String, bearerToken: String, payload: String): Int {
        return try {
            val request = Request.Builder()
                .url("$baseUrl/rest/v1/ai_chat_logs")
                .addHeader("apikey", anonKey)
                .addHeader("Authorization", "Bearer $bearerToken")
                .addHeader("Content-Type", "application/json")
                .addHeader("Prefer", "return=minimal")
                .post(payload.toRequestBody(JSON_MEDIA_TYPE))
                .build()

            httpClient.newCall(request).execute().use { response ->
                if (!response.isSuccessful) {
                    Log.w(TAG, "AI chat log skipped (HTTP ${response.code})")
                }
                response.code
            }
        } catch (e: Exception) {
            Log.w(TAG, "AI chat log network skip: ${e.localizedMessage}")
            -1
        }
    }

    companion object {
        private const val TAG = "MilaAiChatLogger"
        private val JSON_MEDIA_TYPE = "application/json; charset=utf-8".toMediaType()
    }
}
