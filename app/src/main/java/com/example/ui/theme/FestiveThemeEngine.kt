package com.example.ui.theme

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.rounded.AcUnit
import androidx.compose.material.icons.rounded.Celebration
import androidx.compose.material.icons.rounded.LocalFireDepartment
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.util.Calendar
import java.util.TimeZone
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

enum class FestivalSeason {
    NONE,
    CHRISTMAS,
    NEW_YEAR,
    DIWALI
}

enum class FestivalThemeMode {
    AUTO,
    OFF,
    CHRISTMAS,
    NEW_YEAR,
    DIWALI;

    companion object {
        fun parse(raw: String?): FestivalThemeMode =
            entries.firstOrNull { it.name.equals(raw?.trim(), ignoreCase = true) } ?: AUTO
    }
}

data class ActiveFestivalTheme(
    val season: FestivalSeason,
    val badge: String,
    val headline: String,
    val subtitle: String,
    val accentColor: Color,
    val secondaryAccent: Color,
    val cardTopColor: Color,
    val cardBottomColor: Color,
    val borderColor: Color
)

/**
 * Automatic IST (Asia/Kolkata) festival calendar engine for MILA Hospitality Consultant.
 * Activates luxury seasonal themes automatically for Diwali, Christmas, and New Year,
 * while supporting live Admin Portal overrides (AUTO / OFF / CHRISTMAS / NEW_YEAR / DIWALI).
 */
object FestiveCalendarEngine {

    private data class DateWindow(
        val startMonth: Int, // 1..12
        val startDay: Int,
        val endMonth: Int,   // 1..12
        val endDay: Int
    )

    // Pre-loaded 5-day Diwali festive windows (Dhanteras through Bhai Dooj) in IST, 2026–2035.
    private val diwaliWindowsByYear: Map<Int, DateWindow> = mapOf(
        2026 to DateWindow(11, 6, 11, 11),
        2027 to DateWindow(10, 27, 11, 1),
        2028 to DateWindow(10, 15, 10, 20),
        2029 to DateWindow(11, 3, 11, 8),
        2030 to DateWindow(10, 24, 10, 29),
        2031 to DateWindow(11, 12, 11, 17),
        2032 to DateWindow(10, 31, 11, 5),
        2033 to DateWindow(10, 20, 10, 25),
        2034 to DateWindow(11, 8, 11, 13),
        2035 to DateWindow(10, 28, 11, 2)
    )

    fun detectSeasonForDate(year: Int, month: Int, day: Int): FestivalSeason {
        // Christmas: Dec 20 – Dec 26
        if (month == 12 && day in 20..26) return FestivalSeason.CHRISTMAS

        // New Year: Dec 27 – Jan 5
        if ((month == 12 && day >= 27) || (month == 1 && day <= 5)) return FestivalSeason.NEW_YEAR

        // Diwali: exact lunar window for the year
        val diwali = diwaliWindowsByYear[year]
        if (diwali != null && isWithinWindow(month, day, diwali)) {
            return FestivalSeason.DIWALI
        }
        return FestivalSeason.NONE
    }

    private fun isWithinWindow(month: Int, day: Int, window: DateWindow): Boolean {
        val current = month * 100 + day
        val start = window.startMonth * 100 + window.startDay
        val end = window.endMonth * 100 + window.endDay
        return current in start..end
    }

    fun resolveActiveFestival(
        modeRaw: String = "AUTO",
        customHeadline: String = "",
        customMessage: String = "",
        nowMillis: Long = System.currentTimeMillis()
    ): ActiveFestivalTheme? {
        val cal = Calendar.getInstance(TimeZone.getTimeZone("Asia/Kolkata")).apply {
            timeInMillis = nowMillis
        }
        val year = cal.get(Calendar.YEAR)
        val month = cal.get(Calendar.MONTH) + 1
        val day = cal.get(Calendar.DAY_OF_MONTH)

        val season = when (FestivalThemeMode.parse(modeRaw)) {
            FestivalThemeMode.OFF -> FestivalSeason.NONE
            FestivalThemeMode.CHRISTMAS -> FestivalSeason.CHRISTMAS
            FestivalThemeMode.NEW_YEAR -> FestivalSeason.NEW_YEAR
            FestivalThemeMode.DIWALI -> FestivalSeason.DIWALI
            FestivalThemeMode.AUTO -> detectSeasonForDate(year, month, day)
        }

        val cleanHeadline = customHeadline.trim()
        val cleanMessage = customMessage.trim()
        val displayNewYear = if (month == 12) year + 1 else year

        return when (season) {
            FestivalSeason.NONE -> null
            FestivalSeason.CHRISTMAS -> ActiveFestivalTheme(
                season = FestivalSeason.CHRISTMAS,
                badge = "SEASON'S GREETINGS • CHRISTMAS",
                headline = cleanHeadline.ifBlank { "Merry Christmas from MILA Hospitality" },
                subtitle = cleanMessage.ifBlank {
                    "Wishing hospitality leaders, culinary teams, and partners a warm, joyful Christmas season."
                },
                accentColor = MilaChampagneGold,
                secondaryAccent = Color(0xFFD96B6B),
                cardTopColor = Color(0xFF1A251F),
                cardBottomColor = Color(0xFF141816),
                borderColor = Color(0x88D6BD96)
            )
            FestivalSeason.NEW_YEAR -> ActiveFestivalTheme(
                season = FestivalSeason.NEW_YEAR,
                badge = "CELEBRATING $displayNewYear",
                headline = cleanHeadline.ifBlank { "Happy New Year $displayNewYear" },
                subtitle = cleanMessage.ifBlank {
                    "Here is to landmark launches, thriving teams, and elevated hospitality standards in $displayNewYear."
                },
                accentColor = Color(0xFFEBD3A7),
                secondaryAccent = MilaChampagneGold,
                cardTopColor = Color(0xFF1B1F27),
                cardBottomColor = Color(0xFF131715),
                borderColor = Color(0x99EBD3A7)
            )
            FestivalSeason.DIWALI -> ActiveFestivalTheme(
                season = FestivalSeason.DIWALI,
                badge = "FESTIVAL OF LIGHTS • DIWALI",
                headline = cleanHeadline.ifBlank { "Happy Diwali & Prosperous Year Ahead" },
                subtitle = cleanMessage.ifBlank {
                    "May this Diwali illuminate your properties, teams, and ventures with warmth, grace, and lasting prosperity."
                },
                accentColor = Color(0xFFF2C97D),
                secondaryAccent = Color(0xFFE08E45),
                cardTopColor = Color(0xFF281E14),
                cardBottomColor = Color(0xFF161513),
                borderColor = Color(0x99F2C97D)
            )
        }
    }
}

private data class FestiveParticle(
    val xFraction: Float,
    val yOffset: Float,
    val radiusDp: Float,
    val speedFactor: Float,
    val alpha: Float,
    val phase: Float
)

@Composable
fun FestiveGreetingBanner(
    festival: ActiveFestivalTheme,
    onDismiss: (() -> Unit)? = null,
    modifier: Modifier = Modifier
) {
    val particles = remember(festival.season) {
        List(18) { i ->
            FestiveParticle(
                xFraction = ((i * 37 + 11) % 94 + 3) / 100f,
                yOffset = ((i * 53 + 7) % 100) / 100f,
                radiusDp = when (i % 3) {
                    0 -> 2.4f
                    1 -> 1.7f
                    else -> 1.2f
                },
                speedFactor = if (i % 2 == 0) 1f else 0.65f,
                alpha = 0.22f + ((i % 4) * 0.14f),
                phase = (i * 0.85f)
            )
        }
    }

    val infiniteTransition = rememberInfiniteTransition(label = "mila_festive_ambient")
    val progress by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 9000, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "festive_particle_progress"
    )

    val icon: ImageVector = when (festival.season) {
        FestivalSeason.CHRISTMAS -> Icons.Rounded.AcUnit
        FestivalSeason.NEW_YEAR -> Icons.Rounded.Celebration
        FestivalSeason.DIWALI -> Icons.Rounded.LocalFireDepartment
        FestivalSeason.NONE -> Icons.Outlined.AutoAwesome
    }

    Card(
        shape = MaterialTheme.shapes.large,
        border = BorderStroke(1.dp, festival.borderColor),
        colors = CardDefaults.cardColors(containerColor = festival.cardBottomColor),
        modifier = modifier
            .fillMaxWidth()
            .testTag("festive_greeting_banner")
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .background(
                    Brush.linearGradient(
                        colors = listOf(festival.cardTopColor, festival.cardBottomColor)
                    )
                )
        ) {
            Canvas(modifier = Modifier.matchParentSize()) {
                val w = size.width
                val h = size.height
                particles.forEach { p ->
                    val t = (progress * p.speedFactor + p.yOffset) % 1f
                    val px: Float
                    val py: Float
                    val drawAlpha: Float
                    val drawColor: Color
                    when (festival.season) {
                        FestivalSeason.CHRISTMAS -> {
                            // Gentle snowfall drifting downward with soft horizontal sway
                            px = (p.xFraction * w) + sin((t * 2f * PI + p.phase).toDouble()).toFloat() * 14f
                            py = t * h
                            drawAlpha = p.alpha * (1f - (t * 0.35f))
                            drawColor = MilaIvory
                        }
                        FestivalSeason.DIWALI -> {
                            // Warm golden diya embers rising gently upward
                            px = (p.xFraction * w) + cos((t * 2f * PI + p.phase).toDouble()).toFloat() * 10f
                            py = (1f - t) * h
                            drawAlpha = p.alpha * sin((t * PI).toDouble()).toFloat().coerceIn(0.15f, 1f)
                            drawColor = if (p.radiusDp > 2f) festival.accentColor else festival.secondaryAccent
                        }
                        else -> {
                            // Champagne-gold New Year shimmer sparkles twinkling softly
                            px = p.xFraction * w
                            py = p.yOffset * h
                            val pulse = (0.35f + 0.65f * ((sin((progress * 4f * PI + p.phase).toDouble()).toFloat() + 1f) / 2f))
                            drawAlpha = p.alpha * pulse
                            drawColor = festival.accentColor
                        }
                    }
                    drawCircle(
                        color = drawColor.copy(alpha = drawAlpha.coerceIn(0.05f, 0.75f)),
                        radius = p.radiusDp.dp.toPx(),
                        center = Offset(px.coerceIn(0f, w), py.coerceIn(0f, h))
                    )
                }
            }

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(start = 16.dp, top = 14.dp, end = if (onDismiss != null) 6.dp else 16.dp, bottom = 14.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                verticalAlignment = Alignment.Top
            ) {
                Box(
                    modifier = Modifier
                        .padding(top = 2.dp)
                        .size(36.dp)
                        .background(
                            color = festival.accentColor.copy(alpha = 0.14f),
                            shape = MaterialTheme.shapes.small
                        ),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = icon,
                        contentDescription = festival.badge,
                        tint = festival.accentColor,
                        modifier = Modifier.size(20.dp)
                    )
                }

                Column(
                    modifier = Modifier.weight(1f),
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Text(
                        text = festival.badge,
                        style = MaterialTheme.typography.labelSmall.copy(
                            color = festival.accentColor,
                            letterSpacing = 1.4.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                    )
                    Text(
                        text = festival.headline,
                        style = MaterialTheme.typography.titleMedium.copy(
                            color = MilaIvory,
                            fontWeight = FontWeight.SemiBold
                        )
                    )
                    Text(
                        text = festival.subtitle,
                        style = MaterialTheme.typography.bodySmall.copy(
                            color = MilaIvoryMuted
                        )
                    )
                }

                if (onDismiss != null) {
                    IconButton(
                        onClick = onDismiss,
                        modifier = Modifier.testTag("festive_banner_dismiss")
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.Close,
                            contentDescription = "Dismiss festive greeting",
                            tint = MilaWarmStone,
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }
            }
        }
    }
}
