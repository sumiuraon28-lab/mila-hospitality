package com.example.notifications

import android.content.Context
import android.os.Build
import android.util.Log
import com.example.BuildConfig
import com.example.data.SupabaseConfig
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.messaging.FirebaseMessaging
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject

/**
 * Registers and updates the candidate's Android FCM device token and channel opt-ins
 * across Firestore (`users/{uid}/deviceTokens/android_primary`) and Supabase (`device_push_tokens`).
 */
class PushTokenManager(
    private val db: FirebaseFirestore? = null,
    private val httpClient: OkHttpClient = OkHttpClient()
) {
    suspend fun registerAndroidToken(
        firebaseUid: String?,
        supabaseUserId: String?,
        supabaseAccessToken: String?,
        pushEnabled: Boolean,
        emailEnabled: Boolean
    ): Result<String?> = withContext(Dispatchers.IO) {
        val token = runCatching { FirebaseMessaging.getInstance().token.await() }.getOrNull()
        val deviceLabel = "${Build.MANUFACTURER} ${Build.MODEL}".trim().ifBlank { "Android Device" }.take(80)

        if (!firebaseUid.isNullOrBlank() && db != null) {
            val tokenValue = token?.takeIf { it.length >= 20 }
                ?: "pending_fcm_${firebaseUid.take(12)}_${System.currentTimeMillis()}"
            val doc = CandidateDeviceToken(
                userId = firebaseUid,
                fcmToken = tokenValue,
                platform = "ANDROID",
                deviceLabel = deviceLabel,
                active = pushEnabled,
                pushEnabled = pushEnabled,
                emailEnabled = emailEnabled
            )
            runCatching {
                db.collection("users").document(firebaseUid)
                    .collection("deviceTokens").document("android_primary")
                    .set(doc.toUpsertMap(firebaseUid))
                    .await()
            }.onFailure { err ->
                Log.w(TAG, "Firestore push token sync failed: ${err.localizedMessage}")
            }
        }

        if (!supabaseUserId.isNullOrBlank() &&
            !supabaseAccessToken.isNullOrBlank() &&
            !token.isNullOrBlank() &&
            token.trim().length in 20..512 &&
            SupabaseConfig.isConfigured()
        ) {
            syncTokenToSupabase(
                supabaseUserId = supabaseUserId,
                supabaseAccessToken = supabaseAccessToken,
                fcmToken = token.trim(),
                deviceLabel = deviceLabel,
                pushEnabled = pushEnabled,
                emailEnabled = emailEnabled
            )
        }

        Result.success(token)
    }

    /**
     * Syncs a rotated FCM token directly to Supabase using the saved standalone
     * candidate session if present, keeping push alerts working after token rotation.
     */
    suspend fun syncRotatedTokenToSupabase(
        context: Context,
        fcmToken: String
    ) = withContext(Dispatchers.IO) {
        val cleanToken = fcmToken.trim()
        if (cleanToken.length !in 20..512 || !SupabaseConfig.isConfigured()) return@withContext
        val prefs = context.applicationContext.getSharedPreferences(TALENT_PREFS_NAME, Context.MODE_PRIVATE)
        val userId = prefs.getString("user_id", null)?.trim().orEmpty()
        val accessToken = prefs.getString("access_token", null)?.trim().orEmpty()
        if (userId.isBlank() || accessToken.isBlank()) return@withContext

        val deviceLabel = "${Build.MANUFACTURER} ${Build.MODEL}".trim().ifBlank { "Android Device" }.take(80)
        syncTokenToSupabase(
            supabaseUserId = userId,
            supabaseAccessToken = accessToken,
            fcmToken = cleanToken,
            deviceLabel = deviceLabel,
            pushEnabled = true,
            emailEnabled = null
        )
    }

    private fun syncTokenToSupabase(
        supabaseUserId: String,
        supabaseAccessToken: String,
        fcmToken: String,
        deviceLabel: String,
        pushEnabled: Boolean,
        emailEnabled: Boolean?
    ) {
        runCatching {
            val payload = JSONObject().apply {
                put("user_id", supabaseUserId)
                put("fcm_token", fcmToken)
                put("platform", "ANDROID")
                put("device_label", deviceLabel)
                put("is_active", pushEnabled)
            }
            val req = Request.Builder()
                .url("${SupabaseConfig.normalizedBaseUrl()}/rest/v1/device_push_tokens?on_conflict=user_id,fcm_token")
                .addHeader("apikey", BuildConfig.SUPABASE_ANON_KEY.trim())
                .addHeader("Authorization", "Bearer $supabaseAccessToken")
                .addHeader("Content-Type", "application/json")
                .addHeader("Prefer", "resolution=merge-duplicates,return=minimal")
                .post(payload.toString().toRequestBody(JSON_MEDIA_TYPE))
                .build()
            httpClient.newCall(req).execute().use { res ->
                if (!res.isSuccessful) {
                    Log.w(TAG, "Supabase device_push_tokens upsert failed (HTTP ${res.code})")
                }
            }
        }.onFailure { err ->
            Log.w(TAG, "Supabase device_push_tokens request error: ${err.localizedMessage}")
        }

        if (emailEnabled != null) {
            runCatching {
                val prefPayload = JSONObject().apply {
                    put("user_id", supabaseUserId)
                    put("push_alerts", pushEnabled)
                    put("email_alerts", emailEnabled)
                    put("push_notifications_enabled", pushEnabled)
                    put("email_notifications_enabled", emailEnabled)
                }
                val prefReq = Request.Builder()
                    .url("${SupabaseConfig.normalizedBaseUrl()}/rest/v1/candidate_preferences?on_conflict=user_id")
                    .addHeader("apikey", BuildConfig.SUPABASE_ANON_KEY.trim())
                    .addHeader("Authorization", "Bearer $supabaseAccessToken")
                    .addHeader("Content-Type", "application/json")
                    .addHeader("Prefer", "resolution=merge-duplicates,return=minimal")
                    .post(prefPayload.toString().toRequestBody(JSON_MEDIA_TYPE))
                    .build()
                httpClient.newCall(prefReq).execute().use { res ->
                    if (!res.isSuccessful) {
                        Log.w(TAG, "Supabase candidate_preferences upsert failed (HTTP ${res.code})")
                    }
                }
            }.onFailure { err ->
                Log.w(TAG, "Supabase candidate_preferences request error: ${err.localizedMessage}")
            }
        }
    }

    companion object {
        private const val TAG = "PushTokenManager"
        private const val TALENT_PREFS_NAME = "mila_supabase_talent_session"
        private val JSON_MEDIA_TYPE = "application/json; charset=utf-8".toMediaType()
    }
}
