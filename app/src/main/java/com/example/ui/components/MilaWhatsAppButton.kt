package com.example.ui.components

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Chat
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.ui.theme.MilaIvory
import com.example.ui.theme.MilaWhatsAppAccent
import com.example.ui.theme.MilaWhatsAppBorder
import com.example.ui.theme.MilaWhatsAppSurface

private const val DEFAULT_MILA_WHATSAPP_DIGITS = "919187942421"

fun openMilaWhatsApp(
    context: Context,
    phoneNumber: String,
    prefilledMessage: String
) {
    val rawDigits = phoneNumber.filter { it.isDigit() }
    val normalizedDigits = when {
        rawDigits.isBlank() -> DEFAULT_MILA_WHATSAPP_DIGITS
        rawDigits.length == 10 -> "91$rawDigits"
        else -> rawDigits
    }
    val url = buildString {
        append("https://wa.me/")
        append(normalizedDigits)
        if (prefilledMessage.isNotBlank()) {
            append("?text=")
            append(Uri.encode(prefilledMessage.trim()))
        }
    }
    runCatching {
        context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
    }
}

@Composable
fun WhatsAppPartnerButton(
    text: String,
    onClick: () -> Unit,
    testTag: String,
    modifier: Modifier = Modifier
) {
    Button(
        onClick = onClick,
        shape = MaterialTheme.shapes.small,
        border = BorderStroke(1.dp, MilaWhatsAppBorder),
        colors = ButtonDefaults.buttonColors(
            containerColor = MilaWhatsAppSurface,
            contentColor = MilaIvory
        ),
        modifier = modifier
            .heightIn(min = 48.dp)
            .testTag(testTag)
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.Center
        ) {
            Icon(
                imageVector = Icons.AutoMirrored.Rounded.Chat,
                contentDescription = text,
                tint = MilaWhatsAppAccent,
                modifier = Modifier.size(18.dp)
            )
            Spacer(modifier = Modifier.width(8.dp))
            Text(
                text = text,
                style = MaterialTheme.typography.labelLarge.copy(
                    color = MilaIvory,
                    fontWeight = FontWeight.SemiBold
                )
            )
        }
    }
}
