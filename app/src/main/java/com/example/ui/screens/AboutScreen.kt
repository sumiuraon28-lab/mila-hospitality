package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.EmojiEvents
import androidx.compose.material.icons.rounded.Public
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.AboutPageConfig
import com.example.data.FounderProfile
import com.example.data.ImpactMetric
import com.example.data.MilaCatalog
import com.example.ui.components.GoldFilledButton
import com.example.ui.components.GoldOutlineButton
import com.example.ui.components.LuxuryMetricTile
import com.example.ui.components.SectionHeading
import com.example.ui.components.StatusPill
import com.example.ui.components.StatusTone
import com.example.ui.theme.MilaChampagneGold
import com.example.ui.theme.MilaCharcoalDeep
import com.example.ui.theme.MilaCharcoalElevated
import com.example.ui.theme.MilaCharcoalSurface
import com.example.ui.theme.MilaGoldMuted
import com.example.ui.theme.MilaGoldSubtle
import com.example.ui.theme.MilaIvory
import com.example.ui.theme.MilaIvoryMuted
import com.example.ui.theme.MilaWarmStone

@Composable
fun AboutUsScreen(
    onContactUs: () -> Unit,
    onViewExpertise: () -> Unit,
    impactMetrics: List<ImpactMetric> = MilaCatalog.impactMetrics,
    pageConfig: AboutPageConfig = AboutPageConfig(),
    modifier: Modifier = Modifier
) {
    BoxWithConstraints(modifier = modifier.fillMaxSize()) {
        val isWide = maxWidth >= 600.dp
        val heroBitmap = rememberRemoteOrDataBitmap(pageConfig.heroImageUrl)
        val primaryFounder = FounderProfile(
            id = "primary_founder",
            badge = pageConfig.founderBadge,
            name = pageConfig.founderName,
            title = pageConfig.founderTitle,
            credentials = pageConfig.founderCredentials,
            bio = pageConfig.founderBio,
            quote = pageConfig.founderQuote,
            imageUrl = pageConfig.founderImageUrl
        )
        val hasFounderContent = pageConfig.showFounder && primaryFounder.hasVisibleContent
        val visibleCoFounders = if (pageConfig.showFounder) {
            pageConfig.coFounders.filter { it.hasVisibleContent }
        } else {
            emptyList()
        }

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(horizontal = 20.dp, vertical = 20.dp),
            verticalArrangement = Arrangement.spacedBy(20.dp)
        ) {
            item {
                SectionHeading(
                    eyebrow = pageConfig.eyebrow,
                    title = pageConfig.title,
                    subtitle = pageConfig.subtitle.takeIf { it.isNotBlank() }
                )
            }

            item {
                if (heroBitmap != null) {
                    Image(
                        bitmap = heroBitmap,
                        contentDescription = pageConfig.title,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(210.dp)
                            .clip(MaterialTheme.shapes.large)
                    )
                } else {
                    Image(
                        painter = painterResource(id = R.drawable.img_hero_hotel_1795637232836),
                        contentDescription = pageConfig.title,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(210.dp)
                            .clip(MaterialTheme.shapes.large)
                    )
                }
            }

            if (impactMetrics.isNotEmpty()) {
                item {
                    val columns = if (isWide) 4 else 2
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        impactMetrics.chunked(columns).forEach { rowMetrics ->
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                rowMetrics.forEach { metric ->
                                    LuxuryMetricTile(metric = metric, modifier = Modifier.weight(1f))
                                }
                                repeat(columns - rowMetrics.size) {
                                    Spacer(modifier = Modifier.weight(1f))
                                }
                            }
                        }
                    }
                }
            }

            if (hasFounderContent) {
                item(key = "primary_founder_card") {
                    FounderProfileCard(
                        profile = primaryFounder,
                        useHorizontalLayout = isWide,
                        isPrimary = true,
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("about_primary_founder_card")
                    )
                }
            }

            if (visibleCoFounders.isNotEmpty()) {
                item(key = "cofounders_heading") {
                    SectionHeading(
                        eyebrow = "MILA Leadership",
                        title = pageConfig.coFoundersHeading.ifBlank { "Co-Founders & Founding Partners" }
                    )
                }

                if (isWide) {
                    items(
                        items = visibleCoFounders.chunked(2),
                        key = { row -> row.joinToString("_") { it.id.ifBlank { it.name } } }
                    ) { rowProfiles ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(16.dp),
                            verticalAlignment = Alignment.Top
                        ) {
                            rowProfiles.forEachIndexed { idx, coFounder ->
                                FounderProfileCard(
                                    profile = coFounder,
                                    useHorizontalLayout = false,
                                    isPrimary = false,
                                    modifier = Modifier
                                        .weight(1f)
                                        .testTag("about_cofounder_card_${coFounder.id.ifBlank { idx.toString() }}")
                                )
                            }
                            if (rowProfiles.size == 1) {
                                Spacer(modifier = Modifier.weight(1f))
                            }
                        }
                    }
                } else {
                    items(
                        items = visibleCoFounders,
                        key = { cf -> cf.id.ifBlank { "${cf.name}_${cf.title}" } }
                    ) { coFounder ->
                        FounderProfileCard(
                            profile = coFounder,
                            useHorizontalLayout = false,
                            isPrimary = false,
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("about_cofounder_card_${coFounder.id}")
                        )
                    }
                }
            }

            if (pageConfig.showBanner) {
                item {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = MilaCharcoalElevated),
                        border = BorderStroke(1.dp, MilaGoldMuted),
                        shape = MaterialTheme.shapes.large,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            modifier = Modifier.padding(20.dp),
                            verticalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            if (pageConfig.bannerBadge.isNotBlank()) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Icon(
                                        imageVector = Icons.Rounded.EmojiEvents,
                                        contentDescription = null,
                                        tint = MilaChampagneGold,
                                        modifier = Modifier.size(24.dp)
                                    )
                                    StatusPill(label = pageConfig.bannerBadge, tone = StatusTone.GOLD)
                                }
                            }
                            Text(
                                text = pageConfig.bannerTitle,
                                style = MaterialTheme.typography.headlineSmall.copy(color = MilaIvory)
                            )
                            if (pageConfig.bannerBody.isNotBlank()) {
                                Text(
                                    text = pageConfig.bannerBody,
                                    style = MaterialTheme.typography.bodyMedium.copy(color = MilaIvoryMuted)
                                )
                            }
                        }
                    }
                }
            }

            if (pageConfig.charterEyebrow.isNotBlank() || pageConfig.charterTitle.isNotBlank()) {
                item {
                    SectionHeading(
                        eyebrow = pageConfig.charterEyebrow,
                        title = pageConfig.charterTitle
                    )
                }
            }

            items(pageConfig.principles) { (title, desc) ->
                Card(
                    colors = CardDefaults.cardColors(containerColor = MilaCharcoalSurface),
                    border = BorderStroke(1.dp, MilaGoldSubtle),
                    shape = MaterialTheme.shapes.medium,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(16.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        verticalAlignment = Alignment.Top
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Verified,
                            contentDescription = null,
                            tint = MilaChampagneGold,
                            modifier = Modifier
                                .padding(top = 2.dp)
                                .size(20.dp)
                        )
                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            if (title.isNotBlank()) {
                                Text(title, style = MaterialTheme.typography.titleMedium.copy(color = MilaIvory))
                            }
                            if (desc.isNotBlank()) {
                                Text(desc, style = MaterialTheme.typography.bodySmall.copy(color = MilaIvoryMuted))
                            }
                        }
                    }
                }
            }

            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = MilaCharcoalDeep),
                    border = BorderStroke(1.dp, MilaGoldSubtle),
                    shape = MaterialTheme.shapes.large,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        modifier = Modifier.padding(20.dp),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                        if (pageConfig.coverageHeading.isNotBlank()) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.Public,
                                    contentDescription = null,
                                    tint = MilaChampagneGold
                                )
                                Text(
                                    text = pageConfig.coverageHeading.uppercase(),
                                    style = MaterialTheme.typography.labelMedium.copy(
                                        color = MilaChampagneGold,
                                        letterSpacing = 1.4.sp
                                    )
                                )
                            }
                            HorizontalDivider(color = MilaGoldSubtle)
                        }
                        pageConfig.regions.forEach { (region, detail) ->
                            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                if (region.isNotBlank()) {
                                    Text(
                                        text = region,
                                        style = MaterialTheme.typography.titleSmall.copy(
                                            color = MilaIvory,
                                            fontWeight = FontWeight.SemiBold
                                        )
                                    )
                                }
                                if (detail.isNotBlank()) {
                                    Text(
                                        text = detail,
                                        style = MaterialTheme.typography.bodySmall.copy(color = MilaWarmStone)
                                    )
                                }
                            }
                        }
                        Spacer(modifier = Modifier.height(6.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            GoldFilledButton(
                                text = pageConfig.primaryCta,
                                onClick = onContactUs,
                                testTag = "about_contact_button",
                                modifier = Modifier.weight(1f)
                            )
                            GoldOutlineButton(
                                text = pageConfig.secondaryCta,
                                onClick = onViewExpertise,
                                testTag = "about_expertise_button",
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun FounderProfileCard(
    profile: FounderProfile,
    useHorizontalLayout: Boolean,
    isPrimary: Boolean,
    modifier: Modifier = Modifier
) {
    val portraitBitmap = rememberRemoteOrDataBitmap(profile.imageUrl)
    val imageHeight = if (isPrimary) 260.dp else 220.dp
    val nameStyle = if (isPrimary) {
        MaterialTheme.typography.headlineSmall
    } else {
        MaterialTheme.typography.titleLarge
    }

    Card(
        colors = CardDefaults.cardColors(containerColor = MilaCharcoalElevated),
        border = BorderStroke(1.dp, MilaGoldMuted),
        shape = MaterialTheme.shapes.large,
        modifier = modifier
    ) {
        Column(
            modifier = Modifier.padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            if (useHorizontalLayout && portraitBitmap != null) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(18.dp),
                    verticalAlignment = Alignment.Top
                ) {
                    Image(
                        bitmap = portraitBitmap,
                        contentDescription = profile.name.ifBlank { if (isPrimary) "MILA Founder" else "MILA Co-Founder" },
                        contentScale = ContentScale.Crop,
                        alignment = Alignment.TopCenter,
                        modifier = Modifier
                            .size(width = 160.dp, height = 200.dp)
                            .clip(MaterialTheme.shapes.medium)
                            .border(1.dp, MilaGoldMuted, MaterialTheme.shapes.medium)
                    )
                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        if (profile.badge.isNotBlank()) {
                            StatusPill(label = profile.badge, tone = StatusTone.GOLD)
                        }
                        if (profile.name.isNotBlank()) {
                            Text(
                                text = profile.name,
                                style = nameStyle.copy(
                                    color = MilaIvory,
                                    fontWeight = FontWeight.SemiBold
                                )
                            )
                        }
                        if (profile.title.isNotBlank()) {
                            Text(
                                text = profile.title,
                                style = MaterialTheme.typography.titleSmall.copy(color = MilaChampagneGold)
                            )
                        }
                        if (profile.credentials.isNotBlank()) {
                            Text(
                                text = profile.credentials,
                                style = MaterialTheme.typography.labelMedium.copy(color = MilaWarmStone)
                            )
                        }
                        if (profile.bio.isNotBlank()) {
                            Text(
                                text = profile.bio,
                                style = MaterialTheme.typography.bodyMedium.copy(color = MilaIvoryMuted)
                            )
                        }
                    }
                }
            } else {
                if (portraitBitmap != null) {
                    Image(
                        bitmap = portraitBitmap,
                        contentDescription = profile.name.ifBlank { if (isPrimary) "MILA Founder" else "MILA Co-Founder" },
                        contentScale = ContentScale.Crop,
                        alignment = Alignment.TopCenter,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(imageHeight)
                            .clip(MaterialTheme.shapes.medium)
                            .border(1.dp, MilaGoldMuted, MaterialTheme.shapes.medium)
                    )
                }
                if (profile.badge.isNotBlank()) {
                    StatusPill(label = profile.badge, tone = StatusTone.GOLD)
                }
                if (profile.name.isNotBlank()) {
                    Text(
                        text = profile.name,
                        style = nameStyle.copy(
                            color = MilaIvory,
                            fontWeight = FontWeight.SemiBold
                        )
                    )
                }
                if (profile.title.isNotBlank()) {
                    Text(
                        text = profile.title,
                        style = MaterialTheme.typography.titleSmall.copy(color = MilaChampagneGold)
                    )
                }
                if (profile.credentials.isNotBlank()) {
                    Text(
                        text = profile.credentials,
                        style = MaterialTheme.typography.labelMedium.copy(color = MilaWarmStone)
                    )
                }
                if (profile.bio.isNotBlank()) {
                    Text(
                        text = profile.bio,
                        style = MaterialTheme.typography.bodyMedium.copy(color = MilaIvoryMuted)
                    )
                }
            }

            if (profile.quote.isNotBlank()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(MaterialTheme.shapes.small)
                        .background(MilaCharcoalDeep)
                        .padding(14.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .width(3.dp)
                            .height(44.dp)
                            .background(MilaChampagneGold)
                    )
                    Text(
                        text = "“${profile.quote}”",
                        style = MaterialTheme.typography.bodyMedium.copy(
                            color = MilaIvory,
                            fontStyle = FontStyle.Italic
                        ),
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }
    }
}

