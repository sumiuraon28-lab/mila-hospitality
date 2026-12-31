package com.example.ai

import android.content.Context
import android.content.Intent
import android.util.Log

internal fun installDebugAppCheckIfAvailable(
    @Suppress("UNUSED_PARAMETER") context: Context,
    @Suppress("UNUSED_PARAMETER") intent: Intent?,
    installRecaptcha: () -> Boolean
) {
    if (!installRecaptcha()) {
        Log.e("AppCheckInit", "Release App Check could not be installed: missing recaptcha_site_key.")
    }
}
