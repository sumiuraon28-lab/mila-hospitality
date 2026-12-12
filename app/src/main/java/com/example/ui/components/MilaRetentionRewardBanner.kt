package com.example.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.EditNote
import androidx.compose.material.icons.rounded.EventAvailable
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.ui.theme.MilaBannerStepGlass
import com.example.ui.theme.MilaBannerSurfaceBottom
import com.example.ui.theme.MilaBannerSurfaceTop
import com.example.ui.theme.MilaChampagneGold
import com.example.ui.theme.MilaCharcoalDeep
import com.example.ui.theme.MilaGoldHighlight
import com.example.ui.theme.MilaGoldMuted
import com.example.ui.theme.MilaGoldSubtle
import com.example.ui.theme.MilaIvory
import com.example.ui.theme.MilaIvoryMuted
import com.example.ui.theme.MilaWarmStone

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun MilaRetentionRewardBanner(
    onApplyClick: () -> Unit,
    onViewTermsClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val bannerShape = RoundedCornerShape(20.dp)
    val borderBrush = Brush.linearGradient(
        colors = listOf(
            MilaGoldHighlight,
            MilaChampagneGold.copy(alpha = 0.72f),
            MilaGoldMuted.copy(alpha = 0.85f)
        )
    )
    val surfaceBrush = Brush.verticalGradient(
        colors = listOf(MilaBannerSurfaceTop, MilaBannerSurfaceBottom)
    )
    val ctaBrush = Brush.horizontalGradient(
        colors = listOf(MilaGoldHighlight, MilaChampagneGold, MilaGoldHighlight)
    )

    Surface(
        shape = bannerShape,
        color = Color.Transparent,
        border = BorderStroke(1.2.dp, borderBrush),
        modifier = modifier
            .fillMaxWidth()
            .testTag("career_retention_reward_banner")
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .background(surfaceBrush)
                .drawBehind {
                    val glowCenter = Offset(size.width * 0.88f, size.height * 0.12f)
                    val glowRadius = size.width * 0.68f
                    drawCircle(
                        brush = Brush.radialGradient(
                            colors = listOf(
                                MilaGoldHighlight.copy(alpha = 0.28f),
                                MilaChampagneGold.copy(alpha = 0.10f),
                                Color.Transparent
                            ),
                            center = glowCenter,
                            radius = glowRadius
                        ),
                        radius = glowRadius,
                        center = glowCenter
                    )
                    drawSparkle(
                        center = Offset(size.width * 0.84f, size.height * 0.14f),
                        radius = 8.dp.toPx(),
                        color = MilaGoldHighlight.copy(alpha = 0.55f)
                    )
                    drawSparkle(
                        center = Offset(size.width * 0.79f, size.height * 0.20f),
                        radius = 4.5.dp.toPx(),
                        color = MilaChampagneGold.copy(alpha = 0.42f)
                    )
                    drawSparkle(
                        center = Offset(size.width * 0.88f, size.height * 0.22f),
                        radius = 3.5.dp.toPx(),
                        color = MilaChampagneGold.copy(alpha = 0.35f)
                    )
                }
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 20.dp, vertical = 20.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Surface(
                    shape = RoundedCornerShape(50),
                    color = MilaChampagneGold.copy(alpha = 0.12f),
                    border = BorderStroke(1.dp, MilaChampagneGold.copy(alpha = 0.55f))
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.AutoAwesome,
                            contentDescription = null,
                            tint = MilaGoldHighlight,
                            modifier = Modifier.size(14.dp)
                        )
                        Text(
                            text = stringResource(R.string.retention_reward_badge),
                            style = MaterialTheme.typography.labelSmall.copy(
                                color = MilaGoldHighlight,
                                fontWeight = FontWeight.SemiBold,
                                letterSpacing = 1.1.sp
                            )
                        )
                    }
                }

                Text(
                    text = buildAnnotatedString {
                        withStyle(
                            SpanStyle(
                                color = MilaIvory,
                                fontWeight = FontWeight.Bold
                            )
                        ) {
                            append(stringResource(R.string.retention_reward_tagline_primary))
                            append("\n")
                        }
                        withStyle(
                            SpanStyle(
                                color = MilaGoldHighlight,
                                fontWeight = FontWeight.Bold
                            )
                        ) {
                            append(stringResource(R.string.retention_reward_tagline_accent))
                        }
                    },
                    style = MaterialTheme.typography.headlineSmall.copy(
                        fontSize = 24.sp,
                        lineHeight = 30.sp
                    )
                )

                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.align(Alignment.CenterVertically)
                    ) {
                        Text(
                            text = stringResource(R.string.retention_reward_amount),
                            style = MaterialTheme.typography.headlineMedium.copy(
                                fontSize = 32.sp,
                                fontWeight = FontWeight.ExtraBold,
                                color = MilaGoldHighlight,
                                letterSpacing = (-0.5).sp
                            )
                        )
                        Text(
                            text = stringResource(R.string.retention_reward_label),
                            style = MaterialTheme.typography.labelLarge.copy(
                                color = MilaChampagneGold,
                                fontWeight = FontWeight.SemiBold,
                                lineHeight = 16.sp
                            )
                        )
                    }

                    Box(
                        modifier = Modifier
                            .align(Alignment.CenterVertically)
                            .clip(RoundedCornerShape(50))
                            .background(ctaBrush)
                            .padding(horizontal = 12.dp, vertical = 6.dp)
                    ) {
                        Text(
                            text = stringResource(R.string.retention_reward_flat_badge),
                            style = MaterialTheme.typography.labelSmall.copy(
                                color = MilaCharcoalDeep,
                                fontWeight = FontWeight.ExtraBold,
                                letterSpacing = 0.8.sp
                            )
                        )
                    }
                }

                Text(
                    text = stringResource(R.string.retention_reward_body),
                    style = MaterialTheme.typography.bodyMedium.copy(
                        color = MilaIvoryMuted,
                        lineHeight = 20.sp
                    )
                )

                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = MilaBannerStepGlass,
                    border = BorderStroke(1.dp, MilaGoldSubtle),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 10.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        RetentionStepItem(
                            icon = Icons.Rounded.EditNote,
                            label = stringResource(R.string.retention_reward_step_one),
                            modifier = Modifier.weight(1f)
                        )
                        Icon(
                            imageVector = Icons.AutoMirrored.Rounded.ArrowForward,
                            contentDescription = null,
                            tint = MilaGoldMuted,
                            modifier = Modifier.size(14.dp)
                        )
                        RetentionStepItem(
                            icon = Icons.Rounded.EventAvailable,
                            label = stringResource(R.string.retention_reward_step_two),
                            modifier = Modifier.weight(1.15f)
                        )
                        Icon(
                            imageVector = Icons.AutoMirrored.Rounded.ArrowForward,
                            contentDescription = null,
                            tint = MilaGoldMuted,
                            modifier = Modifier.size(14.dp)
                        )
                        RetentionStepItem(
                            icon = Icons.Rounded.AccountBalanceWallet,
                            label = stringResource(R.string.retention_reward_step_three),
                            modifier = Modifier.weight(1.05f)
                        )
                    }
                }

                Text(
                    text = stringResource(R.string.retention_reward_ethos),
                    style = MaterialTheme.typography.labelLarge.copy(
                        color = MilaGoldHighlight,
                        fontWeight = FontWeight.SemiBold,
                        letterSpacing = 0.2.sp
                    ),
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth()
                )

                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = 50.dp)
                        .minimumInteractiveComponentSize()
                        .clip(RoundedCornerShape(14.dp))
                        .background(ctaBrush)
                        .clickable(
                            role = Role.Button,
                            onClick = onApplyClick
                        )
                        .testTag("career_retention_apply_button")
                        .padding(horizontal = 18.dp, vertical = 14.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center
                    ) {
                        Text(
                            text = stringResource(R.string.retention_reward_cta),
                            style = MaterialTheme.typography.titleSmall.copy(
                                color = MilaCharcoalDeep,
                                fontWeight = FontWeight.ExtraBold,
                                letterSpacing = 0.2.sp
                            )
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Icon(
                            imageVector = Icons.AutoMirrored.Rounded.ArrowForward,
                            contentDescription = null,
                            tint = MilaCharcoalDeep,
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }

                Column(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(2.dp)
                ) {
                    TextButton(
                        onClick = onViewTermsClick,
                        modifier = Modifier
                            .minimumInteractiveComponentSize()
                            .testTag("career_retention_terms_button")
                    ) {
                        Text(
                            text = stringResource(R.string.retention_reward_view_terms),
                            style = MaterialTheme.typography.labelMedium.copy(
                                color = MilaChampagneGold,
                                textDecoration = TextDecoration.Underline,
                                fontWeight = FontWeight.Medium
                            )
                        )
                    }
                    Text(
                        text = stringResource(R.string.retention_reward_disclaimer),
                        style = MaterialTheme.typography.labelSmall.copy(
                            color = MilaWarmStone,
                            fontSize = 11.sp
                        ),
                        textAlign = TextAlign.Center
                    )
                }
            }
        }
    }
}

@Composable
private fun RetentionStepItem(
    icon: ImageVector,
    label: String,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier.padding(horizontal = 2.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(6.dp)
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = MilaChampagneGold,
            modifier = Modifier.size(20.dp)
        )
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall.copy(
                color = MilaIvory,
                fontSize = 11.sp,
                lineHeight = 14.sp,
                fontWeight = FontWeight.Medium
            ),
            textAlign = TextAlign.Center
        )
    }
}

@Composable
fun MilaRetentionTermsSheetContent(
    onApplyNow: () -> Unit,
    onDismiss: () -> Unit
) {
    val rules = listOf(
        stringResource(R.string.retention_terms_rule_1_title) to stringResource(R.string.retention_terms_rule_1_body),
        stringResource(R.string.retention_terms_rule_2_title) to stringResource(R.string.retention_terms_rule_2_body),
        stringResource(R.string.retention_terms_rule_3_title) to stringResource(R.string.retention_terms_rule_3_body),
        stringResource(R.string.retention_terms_rule_4_title) to stringResource(R.string.retention_terms_rule_4_body)
    )

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp)
            .padding(bottom = 32.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text(
            text = stringResource(R.string.retention_terms_eyebrow),
            style = MaterialTheme.typography.labelSmall.copy(
                color = MilaChampagneGold,
                letterSpacing = 1.4.sp
            )
        )
        Text(
            text = stringResource(R.string.retention_terms_title),
            style = MaterialTheme.typography.headlineSmall.copy(
                color = MilaIvory,
                fontWeight = FontWeight.Bold
            )
        )
        Text(
            text = stringResource(R.string.retention_terms_subtitle),
            style = MaterialTheme.typography.bodyMedium.copy(
                color = MilaIvoryMuted,
                lineHeight = 20.sp
            )
        )

        HorizontalDivider(color = MilaGoldSubtle)

        rules.forEach { (title, body) ->
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.Top,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Icon(
                    imageVector = Icons.Rounded.CheckCircle,
                    contentDescription = null,
                    tint = MilaChampagneGold,
                    modifier = Modifier
                        .padding(top = 2.dp)
                        .size(18.dp)
                )
                Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
                    Text(
                        text = title,
                        style = MaterialTheme.typography.titleSmall.copy(
                            color = MilaIvory,
                            fontWeight = FontWeight.SemiBold
                        )
                    )
                    Text(
                        text = body,
                        style = MaterialTheme.typography.bodySmall.copy(
                            color = MilaIvoryMuted,
                            lineHeight = 18.sp
                        )
                    )
                }
            }
        }

        HorizontalDivider(color = MilaGoldSubtle)

        Text(
            text = stringResource(R.string.retention_reward_ethos),
            style = MaterialTheme.typography.labelLarge.copy(
                color = MilaGoldHighlight,
                fontWeight = FontWeight.SemiBold
            ),
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth()
        )

        Spacer(modifier = Modifier.height(4.dp))

        GoldFilledButton(
            text = stringResource(R.string.retention_reward_cta),
            onClick = onApplyNow,
            testTag = "retention_terms_apply_button",
            modifier = Modifier.fillMaxWidth()
        )

        GoldOutlineButton(
            text = stringResource(R.string.retention_terms_close),
            onClick = onDismiss,
            testTag = "retention_terms_close_button",
            modifier = Modifier.fillMaxWidth()
        )
    }
}

private fun DrawScope.drawSparkle(
    center: Offset,
    radius: Float,
    color: Color
) {
    val inner = radius * 0.24f
    val path = Path().apply {
        moveTo(center.x, center.y - radius)
        quadraticTo(center.x, center.y, center.x + radius, center.y)
        quadraticTo(center.x, center.y, center.x, center.y + radius)
        quadraticTo(center.x, center.y, center.x - radius, center.y)
        quadraticTo(center.x, center.y, center.x, center.y - radius)
        close()
    }
    drawPath(path = path, color = color)
    drawCircle(color = color, radius = inner, center = center)
}
