package com.example.ui.components

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material.icons.rounded.WorkspacePremium
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.HospitalityRole
import com.example.data.Testimonial
import com.example.ui.theme.MilaChampagneGold
import com.example.ui.theme.MilaCharcoalDeep
import com.example.ui.theme.MilaCharcoalElevated
import com.example.ui.theme.MilaCharcoalSurface
import com.example.ui.theme.MilaEmerald
import com.example.ui.theme.MilaGoldMuted
import com.example.ui.theme.MilaGoldSubtle
import com.example.ui.theme.MilaIvory
import com.example.ui.theme.MilaIvoryMuted
import com.example.ui.theme.MilaWarmStone

const val MILA_PLAY_STORE_PACKAGE = "com.aistudio.milahospitality.krmxqv"
const val MILA_PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=$MILA_PLAY_STORE_PACKAGE"
const val MILA_SMART_APP_URL = "https://milahospitalityconsultant.in/app"

fun openMilaPlayStoreReview(context: Context) {
    val marketIntent = Intent(
        Intent.ACTION_VIEW,
        Uri.parse("market://details?id=$MILA_PLAY_STORE_PACKAGE")
    ).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    val openedInStore = runCatching {
        context.startActivity(marketIntent)
        true
    }.getOrDefault(false)

    if (!openedInStore) {
        val webIntent = Intent(
            Intent.ACTION_VIEW,
            Uri.parse(MILA_PLAY_STORE_URL)
        ).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        runCatching { context.startActivity(webIntent) }
    }
}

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
        appendLine("Zero Candidate Fees + Rs. 3,000 Loyalty Retention Reward (after 6 months).")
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
        appendLine("- Rs. 3,000 Loyalty Retention Reward after 6 months")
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
    onRatePlayStore: () -> Unit,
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
                    text = "Our MILA Talent desk has received your candidacy. Remember: MILA charges zero candidate fees and rewards placed staff with Rs. 3,000 after 6 months of retention.",
                    style = MaterialTheme.typography.bodySmall.copy(color = MilaIvoryMuted)
                )
                HorizontalDivider(color = MilaGoldSubtle)
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = MilaCharcoalDeep,
                    border = BorderStroke(1.dp, MilaGoldMuted),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        modifier = Modifier.padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            repeat(5) {
                                Icon(
                                    imageVector = Icons.Rounded.Star,
                                    contentDescription = null,
                                    tint = MilaChampagneGold,
                                    modifier = Modifier.size(16.dp)
                                )
                            }
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = "Love the zero-fee experience?",
                                style = MaterialTheme.typography.labelMedium.copy(
                                    color = MilaIvory,
                                    fontWeight = FontWeight.SemiBold
                                )
                            )
                        }
                        GoldFilledButton(
                            text = "Rate MILA on Google Play",
                            onClick = {
                                onDismiss()
                                onRatePlayStore()
                            },
                            testTag = "application_success_rate_play_store",
                            modifier = Modifier.fillMaxWidth()
                        )
                        GoldOutlineButton(
                            text = "Share Job with a Friend",
                            onClick = {
                                onShareJob()
                            },
                            testTag = "application_success_share_job",
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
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

@Composable
fun VerifiedPlacementsRewardWall(
    testimonials: List<Testimonial>,
    onRatePlayStore: () -> Unit,
    onShareApp: () -> Unit,
    testTagPrefix: String,
    modifier: Modifier = Modifier
) {
    val verifiedReviewsCount = testimonials.size
    val averageRatingText = if (testimonials.isNotEmpty()) {
        val avg = testimonials.map { it.rating.coerceIn(1, 5) }.average()
        String.format("%.1f", avg)
    } else {
        "Zero Fee"
    }
    val featuredReview = testimonials.firstOrNull { it.quote.isNotBlank() }

    Card(
        modifier = modifier.fillMaxWidth(),
        shape = MaterialTheme.shapes.large,
        border = BorderStroke(1.dp, MilaGoldMuted),
        colors = CardDefaults.cardColors(containerColor = MilaCharcoalSurface)
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .background(
                    Brush.linearGradient(
                        colors = listOf(
                            Color(0xFF10241D),
                            MilaCharcoalSurface,
                            Color(0xFF1A1710)
                        )
                    )
                )
        ) {
            Column(
                modifier = Modifier.padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Verified,
                            contentDescription = "Verified MILA program",
                            tint = MilaChampagneGold,
                            modifier = Modifier.size(18.dp)
                        )
                        Text(
                            text = "VERIFIED PLACEMENTS & REWARDS",
                            style = MaterialTheme.typography.labelSmall.copy(
                                color = MilaChampagneGold,
                                letterSpacing = 1.4.sp,
                                fontWeight = FontWeight.SemiBold
                            )
                        )
                    }
                    if (verifiedReviewsCount > 0) {
                        StatusPill(
                            label = "$averageRatingText ★ ($verifiedReviewsCount)",
                            tone = StatusTone.GOLD
                        )
                    } else {
                        StatusPill(
                            label = "100% Zero Fee",
                            tone = StatusTone.EMERALD
                        )
                    }
                }

                Text(
                    text = "Transparent Hiring. Real Retention Rewards.",
                    style = MaterialTheme.typography.titleLarge.copy(
                        color = MilaIvory,
                        fontWeight = FontWeight.SemiBold
                    )
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    RewardGuaranteeTile(
                        headline = "₹0",
                        caption = "Candidate Fee",
                        modifier = Modifier.weight(1f)
                    )
                    RewardGuaranteeTile(
                        headline = "₹3,000",
                        caption = "6-Mo Reward",
                        modifier = Modifier.weight(1f)
                    )
                    RewardGuaranteeTile(
                        headline = "Direct",
                        caption = "Hotel Interviews",
                        modifier = Modifier.weight(1f)
                    )
                }

                if (featuredReview != null) {
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = MilaCharcoalDeep.copy(alpha = 0.85f),
                        border = BorderStroke(1.dp, MilaGoldSubtle),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            modifier = Modifier.padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(4.dp)
                            ) {
                                repeat(featuredReview.rating.coerceIn(1, 5)) {
                                    Icon(
                                        imageVector = Icons.Rounded.Star,
                                        contentDescription = null,
                                        tint = MilaChampagneGold,
                                        modifier = Modifier.size(14.dp)
                                    )
                                }
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    text = featuredReview.attributionRole.ifBlank { "Verified MILA Member" },
                                    style = MaterialTheme.typography.labelMedium.copy(
                                        color = MilaChampagneGold,
                                        fontWeight = FontWeight.SemiBold
                                    ),
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                            Text(
                                text = "\"${featuredReview.quote}\"",
                                style = MaterialTheme.typography.bodySmall.copy(color = MilaIvoryMuted),
                                maxLines = 3,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                } else {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.WorkspacePremium,
                            contentDescription = null,
                            tint = MilaChampagneGold,
                            modifier = Modifier.size(18.dp)
                        )
                        Text(
                            text = "Every MILA candidate joins with zero consultancy charges and qualifies for our Rs. 3,000 loyalty retention reward upon completing 6 months.",
                            style = MaterialTheme.typography.bodySmall.copy(color = MilaIvoryMuted)
                        )
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    GoldFilledButton(
                        text = "Rate on Play Store",
                        onClick = onRatePlayStore,
                        testTag = "${testTagPrefix}_rate_play_store",
                        modifier = Modifier.weight(1f)
                    )
                    GoldOutlineButton(
                        text = "Share MILA App",
                        onClick = onShareApp,
                        testTag = "${testTagPrefix}_share_app",
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }
    }
}

@Composable
private fun RewardGuaranteeTile(
    headline: String,
    caption: String,
    modifier: Modifier = Modifier
) {
    Surface(
        shape = RoundedCornerShape(12.dp),
        color = MilaCharcoalElevated.copy(alpha = 0.85f),
        border = BorderStroke(1.dp, MilaGoldSubtle),
        modifier = modifier
    ) {
        Column(
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 10.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(2.dp)
        ) {
            Text(
                text = headline,
                style = MaterialTheme.typography.titleMedium.copy(
                    color = MilaChampagneGold,
                    fontWeight = FontWeight.Bold
                ),
                maxLines = 1
            )
            Text(
                text = caption,
                style = MaterialTheme.typography.labelSmall.copy(color = MilaWarmStone),
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
    }
}
