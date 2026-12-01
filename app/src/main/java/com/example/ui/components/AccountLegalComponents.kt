package com.example.ui.components

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.OpenInNew
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.PrivacyTip
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.ui.theme.MilaChampagneGold
import com.example.ui.theme.MilaCharcoalBorder
import com.example.ui.theme.MilaCharcoalElevated
import com.example.ui.theme.MilaCharcoalSurface
import com.example.ui.theme.MilaIvory
import com.example.ui.theme.MilaIvoryMuted
import com.example.ui.theme.MilaTerracotta
import com.example.ui.theme.MilaWarmStone

const val MILA_PRIVACY_POLICY_URL =
    "https://sumiuraon28-lab.github.io/mila-hospitality/legal/privacy-policy.html"

const val MILA_DELETE_ACCOUNT_URL =
    "https://sumiuraon28-lab.github.io/mila-hospitality/legal/delete-account.html"

fun openMilaLegalUrl(context: Context, url: String): Boolean {
    return runCatching {
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
            addCategory(Intent.CATEGORY_BROWSABLE)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
    }.isSuccess
}

/**
 * Quiet, understated Privacy Policy link for the Sign-In & Profile Completion screens.
 */
@Composable
fun AuthPrivacyPolicyFooter(
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = modifier.fillMaxWidth()
    ) {
        Text(
            text = stringResource(R.string.auth_privacy_notice),
            style = MaterialTheme.typography.labelSmall.copy(
                color = MilaWarmStone,
                textAlign = TextAlign.Center
            ),
            textAlign = TextAlign.Center
        )
        TextButton(
            onClick = { openMilaLegalUrl(context, MILA_PRIVACY_POLICY_URL) },
            modifier = Modifier
                .minimumInteractiveComponentSize()
                .testTag("auth_privacy_policy_link")
        ) {
            Icon(
                imageVector = Icons.Outlined.PrivacyTip,
                contentDescription = null,
                tint = MilaChampagneGold,
                modifier = Modifier.size(15.dp)
            )
            Spacer(modifier = Modifier.width(6.dp))
            Text(
                text = stringResource(R.string.legal_privacy_policy),
                style = MaterialTheme.typography.labelMedium.copy(
                    color = MilaChampagneGold,
                    textDecoration = TextDecoration.Underline
                )
            )
        }
    }
}

/**
 * Subtle Privacy & Account Management card placed quietly at the bottom of the Customer
 * and Job Seeker Profile screens to satisfy Google Play Privacy Policy & Account Deletion rules.
 */
@Composable
fun PrivacyAndAccountCard(
    userEmail: String,
    isDeleting: Boolean,
    onConfirmDeleteAccount: () -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    var showDeleteDialog by remember { mutableStateOf(false) }

    Card(
        colors = CardDefaults.cardColors(containerColor = MilaCharcoalSurface),
        border = BorderStroke(1.dp, MilaCharcoalBorder),
        shape = MaterialTheme.shapes.large,
        modifier = modifier
            .fillMaxWidth()
            .testTag("privacy_and_account_card")
    ) {
        Column(
            modifier = Modifier.padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Text(
                text = stringResource(R.string.legal_section_title),
                style = MaterialTheme.typography.labelMedium.copy(
                    color = MilaChampagneGold,
                    letterSpacing = 1.4.sp
                )
            )
            Text(
                text = stringResource(R.string.legal_section_subtitle),
                style = MaterialTheme.typography.bodySmall.copy(color = MilaIvoryMuted)
            )

            OutlinedButton(
                onClick = { openMilaLegalUrl(context, MILA_PRIVACY_POLICY_URL) },
                border = BorderStroke(1.dp, MilaCharcoalBorder),
                colors = ButtonDefaults.outlinedButtonColors(contentColor = MilaIvory),
                shape = MaterialTheme.shapes.small,
                modifier = Modifier
                    .fillMaxWidth()
                    .minimumInteractiveComponentSize()
                    .testTag("profile_privacy_policy_button")
            ) {
                Icon(
                    imageVector = Icons.Outlined.PrivacyTip,
                    contentDescription = null,
                    tint = MilaChampagneGold,
                    modifier = Modifier.size(18.dp)
                )
                Spacer(modifier = Modifier.width(10.dp))
                Text(
                    text = stringResource(R.string.legal_privacy_policy),
                    style = MaterialTheme.typography.labelLarge,
                    modifier = Modifier.weight(1f)
                )
                Icon(
                    imageVector = Icons.AutoMirrored.Rounded.OpenInNew,
                    contentDescription = stringResource(R.string.legal_open_in_browser),
                    tint = MilaWarmStone,
                    modifier = Modifier.size(16.dp)
                )
            }

            HorizontalDivider(color = MilaCharcoalBorder.copy(alpha = 0.7f))

            OutlinedButton(
                onClick = { showDeleteDialog = true },
                enabled = !isDeleting,
                border = BorderStroke(1.dp, MilaTerracotta.copy(alpha = 0.55f)),
                colors = ButtonDefaults.outlinedButtonColors(
                    contentColor = Color(0xFFF6B7B0)
                ),
                shape = MaterialTheme.shapes.small,
                modifier = Modifier
                    .fillMaxWidth()
                    .minimumInteractiveComponentSize()
                    .testTag("profile_delete_account_button")
            ) {
                if (isDeleting) {
                    CircularProgressIndicator(
                        modifier = Modifier.size(18.dp),
                        color = MilaTerracotta,
                        strokeWidth = 2.dp
                    )
                    Spacer(modifier = Modifier.width(10.dp))
                    Text(
                        text = stringResource(R.string.delete_account_in_progress),
                        style = MaterialTheme.typography.labelLarge
                    )
                } else {
                    Icon(
                        imageVector = Icons.Outlined.DeleteOutline,
                        contentDescription = null,
                        tint = MilaTerracotta,
                        modifier = Modifier.size(18.dp)
                    )
                    Spacer(modifier = Modifier.width(10.dp))
                    Text(
                        text = stringResource(R.string.delete_account_title),
                        style = MaterialTheme.typography.labelLarge,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }
    }

    if (showDeleteDialog) {
        AlertDialog(
            onDismissRequest = { if (!isDeleting) showDeleteDialog = false },
            containerColor = MilaCharcoalElevated,
            titleContentColor = MilaIvory,
            textContentColor = MilaIvoryMuted,
            icon = {
                Icon(
                    imageVector = Icons.Outlined.DeleteOutline,
                    contentDescription = null,
                    tint = MilaTerracotta
                )
            },
            title = {
                Text(
                    text = stringResource(R.string.delete_account_dialog_title),
                    style = MaterialTheme.typography.titleLarge.copy(color = MilaIvory)
                )
            },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(
                        text = stringResource(R.string.delete_account_dialog_body),
                        style = MaterialTheme.typography.bodyMedium.copy(color = MilaIvoryMuted)
                    )
                    if (userEmail.isNotBlank()) {
                        Text(
                            text = "Account: $userEmail",
                            style = MaterialTheme.typography.labelMedium.copy(
                                color = MilaChampagneGold,
                                fontWeight = FontWeight.SemiBold
                            )
                        )
                    }
                    Spacer(modifier = Modifier.height(2.dp))
                    TextButton(
                        onClick = { openMilaLegalUrl(context, MILA_DELETE_ACCOUNT_URL) },
                        modifier = Modifier
                            .minimumInteractiveComponentSize()
                            .testTag("delete_account_web_portal_link")
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                text = stringResource(R.string.delete_account_web_option),
                                style = MaterialTheme.typography.labelMedium.copy(
                                    color = MilaChampagneGold,
                                    textDecoration = TextDecoration.Underline
                                )
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Icon(
                                imageVector = Icons.AutoMirrored.Rounded.OpenInNew,
                                contentDescription = null,
                                tint = MilaChampagneGold,
                                modifier = Modifier.size(14.dp)
                            )
                        }
                    }
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        showDeleteDialog = false
                        onConfirmDeleteAccount()
                    },
                    enabled = !isDeleting,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = MilaTerracotta,
                        contentColor = Color.White
                    ),
                    modifier = Modifier
                        .minimumInteractiveComponentSize()
                        .testTag("confirm_delete_account_button")
                ) {
                    Text(stringResource(R.string.delete_account_confirm))
                }
            },
            dismissButton = {
                TextButton(
                    onClick = { showDeleteDialog = false },
                    enabled = !isDeleting,
                    modifier = Modifier
                        .minimumInteractiveComponentSize()
                        .testTag("cancel_delete_account_button")
                ) {
                    Text(
                        text = stringResource(R.string.delete_account_cancel),
                        color = MilaIvory
                    )
                }
            }
        )
    }
}
