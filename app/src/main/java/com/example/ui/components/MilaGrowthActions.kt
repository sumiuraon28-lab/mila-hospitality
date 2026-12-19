package com.example.ui.components

import android.content.Context
import android.content.Intent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.data.HospitalityRole
import com.example.ui.theme.MilaChampagneGold
import com.example.ui.theme.MilaCharcoalSurface
import com.example.ui.theme.MilaEmerald
import com.example.ui.theme.MilaGoldSubtle
import com.example.ui.theme.MilaIvory
import com.example.ui.theme.MilaIvoryMuted

const val MILA_PLAY_STORE_PACKAGE = "com.aistudio.milahospitality.krmxqv"
const val MILA_PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=$MILA_PLAY_STORE_PACKAGE"
const val MILA_SMART_APP_URL = "https://milahospitalityconsultant.in/app"

fun shareMilaJob(context: Context, role: HospitalityRole) {
    val shareBody = buildString {
        appendLine("MILA Hospitality Consultant — Hiring Now!")
        appendLine()
        appendLine("Role: ${role.title.ifBlank { "Hospitality Vacancy" }}")
        if (role.location.isNotBlank()) {
            appendLine("Location: ${role.location}")
        }
        if (role.compensation.isNotBlank()) {
            appendLine("Compensation: ${role.compensation}")
        }
        if (role.tagline.isNotBlank()) {
            appendLine("Highlight: ${role.tagline}")
        }
        appendLine()
        appendLine("Zero Candidate Fees + Rs. 3,000 Retention Reward (after 60 days).")
        appendLine()
        appendLine("Apply directly on the MILA Hospitality App:")
        appendLine(MILA_SMART_APP_URL)
        append("Google Play: $MILA_PLAY_STORE_URL")
    }
    val sendIntent = Intent(Intent.ACTION_SEND).apply {
        type = "text/plain"
        putExtra(Intent.EXTRA_SUBJECT, "Hospitality Job: ${role.title} — MILA Hospitality")
        putExtra(Intent.EXTRA_TEXT, shareBody)
    }
    val chooser = Intent.createChooser(sendIntent, "Share Hospitality Job").apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    runCatching { context.startActivity(chooser) }
}

fun shareMilaApp(context: Context) {
    val shareBody = buildString {
        appendLine("MILA Hospitality Consultant — Official App")
        appendLine()
        appendLine("Looking for hospitality jobs in Bengaluru & across India, or hiring trained hotel, bar & restaurant staff?")
        appendLine("- 100% Zero Candidate Fee")
        appendLine("- Rs. 3,000 Retention Reward after 60 days")
        appendLine("- Pre-Opening, Turnkey & Staffing Solutions")
        appendLine()
        appendLine("Download now:")
        appendLine(MILA_SMART_APP_URL)
        append("Google Play: $MILA_PLAY_STORE_URL")
    }
    val sendIntent = Intent(Intent.ACTION_SEND).apply {
        type = "text/plain"
        putExtra(Intent.EXTRA_SUBJECT, "MILA Hospitality Consultant App")
        putExtra(Intent.EXTRA_TEXT, shareBody)
    }
    val chooser = Intent.createChooser(sendIntent, "Share MILA Hospitality App").apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    runCatching { context.startActivity(chooser) }
}

@Composable
fun ApplicationSubmittedGrowthDialog(
    role: HospitalityRole,
    onShareJob: () -> Unit,
    onViewApplications: () -> Unit,
    onDismiss: () -> Unit
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = MilaCharcoalSurface,
        icon = {
            Icon(
                imageVector = Icons.Rounded.CheckCircle,
                contentDescription = "Application submitted",
                tint = MilaEmerald,
                modifier = Modifier.size(40.dp)
            )
        },
        title = {
            Text(
                text = "Application Submitted!",
                style = MaterialTheme.typography.headlineSmall.copy(color = MilaIvory)
            )
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    text = role.title,
                    style = MaterialTheme.typography.titleSmall.copy(
                        color = MilaChampagneGold,
                        fontWeight = FontWeight.SemiBold
                    )
                )
                Text(
                    text = "Our MILA Talent desk has received your candidacy. Remember: MILA charges zero candidate fees and rewards placed staff with Rs. 3,000 after 60 days of retention.",
                    style = MaterialTheme.typography.bodySmall.copy(color = MilaIvoryMuted)
                )
                HorizontalDivider(color = MilaGoldSubtle)
                GoldOutlineButton(
                    text = "Share Job with a Friend",
                    onClick = onShareJob,
                    testTag = "application_success_share_job",
                    modifier = Modifier.fillMaxWidth()
                )
            }
        },
        confirmButton = {
            TextButton(
                onClick = {
                    onDismiss()
                    onViewApplications()
                },
                modifier = Modifier.testTag("application_success_track_button")
            ) {
                Text("My Applications", color = MilaChampagneGold, fontWeight = FontWeight.SemiBold)
            }
        },
        dismissButton = {
            TextButton(
                onClick = onDismiss,
                modifier = Modifier.testTag("application_success_done_button")
            ) {
                Text("Done", color = MilaIvoryMuted)
            }
        }
    )
}
