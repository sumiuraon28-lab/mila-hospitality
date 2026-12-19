package com.example.ui.screens

import androidx.annotation.DrawableRes
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Bookmark
import androidx.compose.material.icons.rounded.BookmarkBorder
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.LocationOn
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.WorkOutline
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import kotlinx.coroutines.launch
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.CareersPageConfig
import com.example.data.ExperienceFilter
import com.example.data.HospitalityRole
import com.example.data.MilaCatalog
import com.example.data.RoleCategory
import com.example.data.Testimonial
import com.example.ui.components.GoldFilledButton
import com.example.ui.components.GoldOutlineButton
import com.example.ui.components.MilaRetentionRewardBanner
import com.example.ui.components.MilaRetentionTermsSheetContent
import com.example.ui.components.SectionHeading
import com.example.ui.components.StatusPill
import com.example.ui.components.StatusTone
import com.example.ui.components.VerifiedPlacementsRewardWall
import com.example.ui.components.openMilaPlayStoreReview
import com.example.ui.components.shareMilaApp
import com.example.ui.components.shareMilaJob
import com.example.ui.theme.MilaChampagneGold
import com.example.ui.theme.MilaCharcoalBorder
import com.example.ui.theme.MilaCharcoalElevated
import com.example.ui.theme.MilaCharcoalSurface
import com.example.ui.theme.MilaGoldMuted
import com.example.ui.theme.MilaGoldSubtle
import com.example.ui.theme.MilaIvory
import com.example.ui.theme.MilaIvoryMuted
import com.example.ui.theme.MilaWarmStone

private val talentLocationFilters = listOf(
    "All Locations",
    "Mumbai",
    "New Delhi NCR",
    "Bengaluru",
    "Udaipur & Rajasthan",
    "Goa",
    "Hyderabad"
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TalentScreen(
    savedRoleIds: Set<String>,
    appliedRoleIds: Set<String>,
    onToggleSaveRole: (HospitalityRole, Boolean) -> Unit,
    onApplyRole: (HospitalityRole) -> Unit,
    onHireTalentMandate: () -> Unit = {},
    onOpenJobSeekerPortal: () -> Unit,
    jobAlertsEnabled: Boolean = false,
    roles: List<HospitalityRole> = MilaCatalog.openRoles,
    testimonials: List<Testimonial> = MilaCatalog.testimonials,
    isRefreshing: Boolean = false,
    onRefreshRoles: () -> Unit = {},
    pageConfig: CareersPageConfig = CareersPageConfig(),
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val listState = rememberLazyListState()
    val scope = rememberCoroutineScope()
    var searchQuery by remember { mutableStateOf("") }
    var selectedLocation by remember { mutableStateOf("All Locations") }
    var selectedCategory by remember { mutableStateOf(RoleCategory.ALL) }
    var selectedExperience by remember { mutableStateOf(ExperienceFilter.ALL) }
    var inspectingRole by remember { mutableStateOf<HospitalityRole?>(null) }
    var showRetentionTerms by remember { mutableStateOf(false) }

    val filteredRoles = remember(searchQuery, selectedLocation, selectedCategory, selectedExperience, roles) {
        roles.filter { role ->
            val matchesLocation = selectedLocation == "All Locations" ||
                role.cityRegion.equals(selectedLocation, ignoreCase = true) ||
                role.location.contains(selectedLocation, ignoreCase = true)
            val matchesCategory = selectedCategory == RoleCategory.ALL || role.category == selectedCategory
            val matchesExperience = selectedExperience.matches(role.minExperienceYears)
            val q = searchQuery.trim().lowercase()
            val matchesQuery = q.isEmpty() ||
                role.title.lowercase().contains(q) ||
                role.location.lowercase().contains(q) ||
                role.cityRegion.lowercase().contains(q) ||
                role.propertyTier.lowercase().contains(q) ||
                role.tagline.lowercase().contains(q) ||
                role.desiredSkills.any { it.lowercase().contains(q) }
            matchesLocation && matchesCategory && matchesExperience && matchesQuery
        }
    }

    LazyColumn(
        state = listState,
        modifier = modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 20.dp, top = 20.dp, end = 20.dp, bottom = 96.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            SectionHeading(
                eyebrow = pageConfig.eyebrow,
                title = pageConfig.title,
                subtitle = pageConfig.subtitle.takeIf { it.isNotBlank() }
            )
        }

        item {
            MilaRetentionRewardBanner(
                onApplyClick = {
                    if (filteredRoles.isNotEmpty()) {
                        scope.launch {
                            listState.animateScrollToItem(index = 5)
                        }
                    } else {
                        onOpenJobSeekerPortal()
                    }
                },
                onViewTermsClick = { showRetentionTerms = true }
            )
        }

        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = MilaCharcoalElevated),
                border = BorderStroke(1.dp, MilaGoldMuted),
                shape = MaterialTheme.shapes.large,
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = pageConfig.hubEyebrow.uppercase(),
                            style = MaterialTheme.typography.labelSmall.copy(
                                color = MilaChampagneGold,
                                letterSpacing = 1.4.sp
                            )
                        )
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            if (jobAlertsEnabled) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                                ) {
                                    Icon(
                                        imageVector = Icons.Rounded.NotificationsActive,
                                        contentDescription = "Job alerts active",
                                        tint = MilaChampagneGold,
                                        modifier = Modifier.size(14.dp)
                                    )
                                    Text(
                                        text = "Alerts On",
                                        style = MaterialTheme.typography.labelSmall.copy(color = MilaChampagneGold)
                                    )
                                }
                            }
                            IconButton(
                                onClick = onRefreshRoles,
                                enabled = !isRefreshing,
                                modifier = Modifier
                                    .minimumInteractiveComponentSize()
                                    .testTag("talent_refresh_jobs_button")
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.Refresh,
                                    contentDescription = "Refresh latest MILA jobs",
                                    tint = MilaChampagneGold,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                        }
                    }

                    GoldFilledButton(
                        text = pageConfig.primaryCta,
                        onClick = {
                            scope.launch {
                                listState.animateScrollToItem(index = 5)
                            }
                        },
                        testTag = "talent_iam_looking_for_job_button",
                        modifier = Modifier.fillMaxWidth()
                    )

                    GoldOutlineButton(
                        text = pageConfig.secondaryCta,
                        onClick = onOpenJobSeekerPortal,
                        testTag = "careers_job_seeker_portal_button",
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        }

        item {
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                placeholder = { Text(pageConfig.searchPlaceholder, color = MilaWarmStone) },
                leadingIcon = {
                    Icon(
                        imageVector = Icons.Rounded.Search,
                        contentDescription = "Search jobs",
                        tint = MilaChampagneGold
                    )
                },
                singleLine = true,
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = MilaChampagneGold,
                    unfocusedBorderColor = MilaCharcoalBorder,
                    focusedContainerColor = MilaCharcoalSurface,
                    unfocusedContainerColor = MilaCharcoalSurface,
                    focusedTextColor = MilaIvory,
                    unfocusedTextColor = MilaIvory
                ),
                shape = MaterialTheme.shapes.small,
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("talent_search_input")
            )
        }

        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = "FILTER BY LOCATION",
                    style = MaterialTheme.typography.labelSmall.copy(color = MilaChampagneGold, letterSpacing = 1.2.sp)
                )
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(talentLocationFilters) { city ->
                        val selected = selectedLocation == city
                        FilterChip(
                            selected = selected,
                            onClick = { selectedLocation = city },
                            label = { Text(city) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = MilaChampagneGold,
                                selectedLabelColor = MaterialTheme.colorScheme.onPrimary,
                                containerColor = MilaCharcoalSurface,
                                labelColor = MilaIvoryMuted
                            ),
                            border = FilterChipDefaults.filterChipBorder(
                                enabled = true,
                                selected = selected,
                                borderColor = MilaCharcoalBorder,
                                selectedBorderColor = MilaChampagneGold
                            ),
                            modifier = Modifier.testTag("filter_location_$city")
                        )
                    }
                }

                Text(
                    text = "FILTER BY DEPARTMENT",
                    style = MaterialTheme.typography.labelSmall.copy(color = MilaChampagneGold, letterSpacing = 1.2.sp)
                )
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(RoleCategory.entries) { category ->
                        val selected = selectedCategory == category
                        FilterChip(
                            selected = selected,
                            onClick = { selectedCategory = category },
                            label = { Text(category.displayLabel) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = MilaChampagneGold,
                                selectedLabelColor = MaterialTheme.colorScheme.onPrimary,
                                containerColor = MilaCharcoalSurface,
                                labelColor = MilaIvoryMuted
                            ),
                            border = FilterChipDefaults.filterChipBorder(
                                enabled = true,
                                selected = selected,
                                borderColor = MilaCharcoalBorder,
                                selectedBorderColor = MilaChampagneGold
                            ),
                            modifier = Modifier.testTag("filter_chip_${category.name}")
                        )
                    }
                }

                Text(
                    text = "FILTER BY EXPERIENCE",
                    style = MaterialTheme.typography.labelSmall.copy(color = MilaChampagneGold, letterSpacing = 1.2.sp)
                )
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(ExperienceFilter.entries) { exp ->
                        val selected = selectedExperience == exp
                        FilterChip(
                            selected = selected,
                            onClick = { selectedExperience = exp },
                            label = { Text(exp.label) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = MilaChampagneGold,
                                selectedLabelColor = MaterialTheme.colorScheme.onPrimary,
                                containerColor = MilaCharcoalSurface,
                                labelColor = MilaIvoryMuted
                            ),
                            border = FilterChipDefaults.filterChipBorder(
                                enabled = true,
                                selected = selected,
                                borderColor = MilaCharcoalBorder,
                                selectedBorderColor = MilaChampagneGold
                            ),
                            modifier = Modifier.testTag("filter_exp_${exp.name}")
                        )
                    }
                }
            }
        }

        if (filteredRoles.isEmpty()) {
            item {
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = MilaCharcoalSurface),
                    border = BorderStroke(1.dp, MilaGoldSubtle)
                ) {
                    Column(
                        modifier = Modifier.padding(24.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.WorkOutline,
                            contentDescription = null,
                            tint = MilaChampagneGold,
                            modifier = Modifier.size(32.dp)
                        )
                        Text(
                            text = if (roles.isEmpty()) "No open jobs right now" else "No matching vacancies",
                            style = MaterialTheme.typography.titleMedium.copy(color = MilaIvory)
                        )
                        Text(
                            text = if (roles.isEmpty()) {
                                "New hospitality openings posted by MILA Admin will appear here automatically."
                            } else {
                                "Try resetting location, department, or experience filters."
                            },
                            style = MaterialTheme.typography.bodySmall.copy(color = MilaWarmStone)
                        )
                    }
                }
            }
        } else {
            items(filteredRoles, key = { it.id }) { role ->
                val isSaved = role.id in savedRoleIds
                val isApplied = role.id in appliedRoleIds
                RoleMandateCard(
                    role = role,
                    isSaved = isSaved,
                    isApplied = isApplied,
                    onToggleSave = { onToggleSaveRole(role, isSaved) },
                    onShare = { shareMilaJob(context, role) },
                    onInspect = { inspectingRole = role },
                    onApply = { onApplyRole(role) }
                )
            }
        }

        item {
            VerifiedPlacementsRewardWall(
                testimonials = testimonials,
                onRatePlayStore = { openMilaPlayStoreReview(context) },
                onShareApp = { shareMilaApp(context) },
                testTagPrefix = "careers_reward_wall"
            )
        }
    }

    inspectingRole?.let { role ->
        val isSaved = role.id in savedRoleIds
        ModalBottomSheet(
            onDismissRequest = { inspectingRole = null },
            sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
            containerColor = MilaCharcoalSurface,
            contentColor = MilaIvory
        ) {
            RoleDetailSheet(
                role = role,
                isSaved = isSaved,
                isApplied = role.id in appliedRoleIds,
                onToggleSave = { onToggleSaveRole(role, isSaved) },
                onShare = { shareMilaJob(context, role) },
                onApply = {
                    inspectingRole = null
                    onApplyRole(role)
                }
            )
        }
    }

    if (showRetentionTerms) {
        ModalBottomSheet(
            onDismissRequest = { showRetentionTerms = false },
            sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
            containerColor = MilaCharcoalSurface,
            contentColor = MilaIvory
        ) {
            MilaRetentionTermsSheetContent(
                onApplyNow = {
                    showRetentionTerms = false
                    if (filteredRoles.isNotEmpty()) {
                        scope.launch {
                            listState.animateScrollToItem(index = 5)
                        }
                    } else {
                        onOpenJobSeekerPortal()
                    }
                },
                onDismiss = { showRetentionTerms = false }
            )
        }
    }
}

@DrawableRes
private fun resolveRoleBackdropDrawable(role: HospitalityRole): Int = when (role.category) {
    RoleCategory.BARTENDER, RoleCategory.MIXOLOGY -> R.drawable.img_mixology_bar_1795637233060
    RoleCategory.CULINARY -> R.drawable.img_fine_dining_1795637233362
    RoleCategory.EXECUTIVE -> R.drawable.img_executive_recruitment_1795638556883
    else -> R.drawable.img_retention_hospitality_team
}

@Composable
private fun RoleLocationBadge(
    locationText: String,
    modifier: Modifier = Modifier
) {
    Surface(
        shape = RoundedCornerShape(50),
        color = Color(0xCC111916),
        border = BorderStroke(1.dp, MilaChampagneGold.copy(alpha = 0.45f)),
        modifier = modifier
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(5.dp)
        ) {
            Icon(
                imageVector = Icons.Rounded.LocationOn,
                contentDescription = "Job location",
                tint = MilaChampagneGold,
                modifier = Modifier.size(15.dp)
            )
            Text(
                text = locationText,
                style = MaterialTheme.typography.labelMedium.copy(
                    color = MilaIvory,
                    fontWeight = FontWeight.Medium
                )
            )
        }
    }
}

@Composable
private fun RoleTaglineStrip(
    tagline: String,
    modifier: Modifier = Modifier
) {
    Surface(
        shape = RoundedCornerShape(10.dp),
        color = MilaChampagneGold.copy(alpha = 0.14f),
        border = BorderStroke(1.dp, MilaChampagneGold.copy(alpha = 0.45f)),
        modifier = modifier.fillMaxWidth()
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(7.dp)
        ) {
            Icon(
                imageVector = Icons.Rounded.AutoAwesome,
                contentDescription = null,
                tint = MilaChampagneGold,
                modifier = Modifier.size(15.dp)
            )
            Text(
                text = tagline,
                style = MaterialTheme.typography.bodySmall.copy(
                    color = MilaChampagneGold,
                    fontWeight = FontWeight.SemiBold
                )
            )
        }
    }
}

@Composable
private fun RoleMandateCard(
    role: HospitalityRole,
    isSaved: Boolean,
    isApplied: Boolean,
    onToggleSave: () -> Unit,
    onShare: () -> Unit,
    onInspect: () -> Unit,
    onApply: () -> Unit
) {
    val customBannerBitmap = rememberRemoteOrDataBitmap(role.bannerImageUrl)
    val backdropDrawable = remember(role.category) { resolveRoleBackdropDrawable(role) }

    Card(
        onClick = onInspect,
        modifier = Modifier
            .fillMaxWidth()
            .testTag("role_card_${role.id}"),
        colors = CardDefaults.cardColors(containerColor = MilaCharcoalSurface),
        border = BorderStroke(1.dp, MilaGoldMuted.copy(alpha = 0.85f)),
        shape = MaterialTheme.shapes.large
    ) {
        if (customBannerBitmap != null) {
            Column(modifier = Modifier.fillMaxWidth()) {
                Box(modifier = Modifier.fillMaxWidth()) {
                    Image(
                        bitmap = customBannerBitmap,
                        contentDescription = role.title.ifBlank { "MILA requirement banner" },
                        contentScale = ContentScale.FillWidth,
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = 180.dp, max = 420.dp)
                    )
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(78.dp)
                            .background(
                                Brush.verticalGradient(
                                    colors = listOf(
                                        Color(0xC80B100E),
                                        Color.Transparent
                                    )
                                )
                            )
                    )
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            StatusPill(label = role.category.displayLabel, tone = StatusTone.GOLD)
                            if (role.isUrgent) {
                                StatusPill(label = "Urgent", tone = StatusTone.EMERALD)
                            }
                            if (isApplied) {
                                StatusPill(label = "Applied", tone = StatusTone.EMERALD)
                            }
                        }
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Surface(
                                shape = CircleShape,
                                color = Color(0xB80E1412),
                                border = BorderStroke(1.dp, MilaChampagneGold.copy(alpha = 0.45f))
                            ) {
                                IconButton(
                                    onClick = onShare,
                                    modifier = Modifier
                                        .minimumInteractiveComponentSize()
                                        .testTag("share_role_${role.id}")
                                ) {
                                    Icon(
                                        imageVector = Icons.Rounded.Share,
                                        contentDescription = "Share job opening",
                                        tint = MilaChampagneGold,
                                        modifier = Modifier.size(20.dp)
                                    )
                                }
                            }
                            Surface(
                                shape = CircleShape,
                                color = Color(0xB80E1412),
                                border = BorderStroke(1.dp, MilaChampagneGold.copy(alpha = 0.45f))
                            ) {
                                IconButton(
                                    onClick = onToggleSave,
                                    modifier = Modifier
                                        .minimumInteractiveComponentSize()
                                        .testTag("bookmark_${role.id}")
                                ) {
                                    Icon(
                                        imageVector = if (isSaved) Icons.Rounded.Bookmark else Icons.Rounded.BookmarkBorder,
                                        contentDescription = if (isSaved) "Remove from shortlist" else "Shortlist role",
                                        tint = if (isSaved) MilaChampagneGold else MilaIvory
                                    )
                                }
                            }
                        }
                    }
                }

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(
                            Brush.verticalGradient(
                                colors = listOf(Color(0xFF141C19), MilaCharcoalSurface)
                            )
                        )
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    if (role.tagline.isNotBlank()) {
                        RoleTaglineStrip(tagline = role.tagline)
                    }
                    if (role.title.isNotBlank()) {
                        Text(
                            text = role.title,
                            style = MaterialTheme.typography.titleLarge.copy(
                                color = MilaIvory,
                                fontWeight = FontWeight.SemiBold
                            )
                        )
                    }
                    RoleLocationBadge(
                        locationText = listOf(role.location, role.experienceRequired)
                            .filter { it.isNotBlank() }
                            .joinToString(" • ")
                            .ifBlank { role.cityRegion.ifBlank { "India" } }
                    )
                    HorizontalDivider(color = MilaGoldSubtle)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "COMPENSATION",
                                style = MaterialTheme.typography.labelSmall.copy(color = MilaWarmStone)
                            )
                            Text(
                                text = role.compensation.ifBlank { "Industry Standard" },
                                style = MaterialTheme.typography.titleMedium.copy(
                                    color = MilaIvory,
                                    fontWeight = FontWeight.SemiBold
                                )
                            )
                        }
                        Spacer(modifier = Modifier.width(12.dp))
                        GoldFilledButton(
                            text = if (isApplied) "Applied" else "Apply Now",
                            onClick = onApply,
                            enabled = !isApplied,
                            testTag = "apply_${role.id}"
                        )
                    }
                }
            }
        } else {
            Box(modifier = Modifier.fillMaxWidth()) {
                Image(
                    painter = painterResource(id = backdropDrawable),
                    contentDescription = null,
                    contentScale = ContentScale.Crop,
                    alignment = Alignment.TopCenter,
                    alpha = 0.36f,
                    modifier = Modifier.matchParentSize()
                )
                Box(
                    modifier = Modifier
                        .matchParentSize()
                        .background(
                            Brush.verticalGradient(
                                0.0f to Color(0xB80E1512),
                                0.38f to Color(0xCC111815),
                                0.72f to Color(0xEB111715),
                                1.0f to Color(0xF7101513)
                            )
                        )
                )
                Box(
                    modifier = Modifier
                        .matchParentSize()
                        .background(
                            Brush.horizontalGradient(
                                0.0f to Color(0xC80E1512),
                                0.58f to Color(0x700E1512),
                                1.0f to Color(0x380E1512)
                            )
                        )
                )

                Column(
                    modifier = Modifier.padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            StatusPill(label = role.category.displayLabel, tone = StatusTone.GOLD)
                            if (role.isUrgent) {
                                StatusPill(label = "Priority Search", tone = StatusTone.EMERALD)
                            }
                            if (isApplied) {
                                StatusPill(label = "Applied", tone = StatusTone.EMERALD)
                            }
                        }
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(4.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            IconButton(
                                onClick = onShare,
                                modifier = Modifier
                                    .minimumInteractiveComponentSize()
                                    .testTag("share_role_${role.id}")
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.Share,
                                    contentDescription = "Share job opening",
                                    tint = MilaChampagneGold,
                                    modifier = Modifier.size(20.dp)
                                )
                            }
                            IconButton(
                                onClick = onToggleSave,
                                modifier = Modifier
                                    .minimumInteractiveComponentSize()
                                    .testTag("bookmark_${role.id}")
                            ) {
                                Icon(
                                    imageVector = if (isSaved) Icons.Rounded.Bookmark else Icons.Rounded.BookmarkBorder,
                                    contentDescription = if (isSaved) "Remove from shortlist" else "Shortlist role",
                                    tint = if (isSaved) MilaChampagneGold else MilaIvory
                                )
                            }
                        }
                    }

                    if (role.tagline.isNotBlank()) {
                        RoleTaglineStrip(tagline = role.tagline)
                    }

                    Text(
                        text = role.title,
                        style = MaterialTheme.typography.headlineSmall.copy(color = MilaIvory)
                    )
                    if (role.propertyTier.isNotBlank()) {
                        Text(
                            text = role.propertyTier,
                            style = MaterialTheme.typography.bodyMedium.copy(
                                color = MilaChampagneGold,
                                fontWeight = FontWeight.Medium
                            )
                        )
                    }
                    RoleLocationBadge(
                        locationText = listOf(role.location, role.experienceRequired)
                            .filter { it.isNotBlank() }
                            .joinToString(" • ")
                    )
                    if (role.summary.isNotBlank()) {
                        Text(
                            text = role.summary,
                            style = MaterialTheme.typography.bodyMedium.copy(color = MilaIvoryMuted),
                            maxLines = 2
                        )
                    }

                    HorizontalDivider(color = MilaGoldSubtle)

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "COMPENSATION",
                                style = MaterialTheme.typography.labelSmall.copy(color = MilaWarmStone)
                            )
                            Text(
                                text = role.compensation.ifBlank { "Industry Standard" },
                                style = MaterialTheme.typography.titleMedium.copy(
                                    color = MilaIvory,
                                    fontWeight = FontWeight.SemiBold
                                )
                            )
                        }
                        Spacer(modifier = Modifier.width(12.dp))
                        GoldFilledButton(
                            text = if (isApplied) "Applied" else "Apply Now",
                            onClick = onApply,
                            enabled = !isApplied,
                            testTag = "apply_${role.id}"
                        )
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun RoleDetailSheet(
    role: HospitalityRole,
    isSaved: Boolean,
    isApplied: Boolean,
    onToggleSave: () -> Unit,
    onShare: () -> Unit,
    onApply: () -> Unit
) {
    val customBannerBitmap = rememberRemoteOrDataBitmap(role.bannerImageUrl)
    val backdropDrawable = remember(role.category) { resolveRoleBackdropDrawable(role) }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 20.dp)
            .padding(bottom = 32.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        if (customBannerBitmap != null) {
            Surface(
                shape = RoundedCornerShape(16.dp),
                border = BorderStroke(1.dp, MilaGoldMuted),
                color = MilaCharcoalElevated,
                modifier = Modifier.fillMaxWidth()
            ) {
                Image(
                    bitmap = customBannerBitmap,
                    contentDescription = role.title.ifBlank { "MILA requirement poster" },
                    contentScale = ContentScale.FillWidth,
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                )
            }
        } else {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(140.dp)
                    .clip(RoundedCornerShape(16.dp))
            ) {
                Image(
                    painter = painterResource(id = backdropDrawable),
                    contentDescription = null,
                    contentScale = ContentScale.Crop,
                    alignment = Alignment.TopCenter,
                    modifier = Modifier.fillMaxSize()
                )
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(
                            Brush.verticalGradient(
                                colors = listOf(Color(0x330D1411), Color(0xCC0D1411))
                            )
                        )
                )
                Box(
                    modifier = Modifier
                        .align(Alignment.BottomStart)
                        .padding(12.dp)
                ) {
                    StatusPill(label = role.category.displayLabel, tone = StatusTone.GOLD)
                }
            }
        }

        if (customBannerBitmap != null) {
            StatusPill(label = role.category.displayLabel, tone = StatusTone.GOLD)
        }
        if (role.tagline.isNotBlank()) {
            RoleTaglineStrip(tagline = role.tagline)
        }
        Text(
            text = role.title,
            style = MaterialTheme.typography.headlineMedium.copy(color = MilaIvory)
        )
        RoleLocationBadge(
            locationText = listOf(role.propertyTier, role.location)
                .filter { it.isNotBlank() }
                .joinToString(" • ")
        )
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text("COMPENSATION", style = MaterialTheme.typography.labelSmall.copy(color = MilaWarmStone))
                Text(
                    role.compensation.ifBlank { "Industry Standard" },
                    style = MaterialTheme.typography.titleMedium.copy(color = MilaIvory)
                )
            }
            Column(modifier = Modifier.weight(1f)) {
                Text("EXPERIENCE", style = MaterialTheme.typography.labelSmall.copy(color = MilaWarmStone))
                Text(
                    role.experienceRequired.ifBlank { "Freshers & Experienced" },
                    style = MaterialTheme.typography.titleMedium.copy(color = MilaIvory)
                )
            }
        }
        if (role.summary.isNotBlank()) {
            HorizontalDivider(color = MilaGoldSubtle)
            Text(
                text = role.summary,
                style = MaterialTheme.typography.bodyLarge.copy(color = MilaIvoryMuted)
            )
        }
        if (role.desiredSkills.isNotEmpty()) {
            Text(
                text = "DESIRED COMPETENCIES",
                style = MaterialTheme.typography.labelMedium.copy(
                    color = MilaChampagneGold,
                    letterSpacing = 1.4.sp
                )
            )
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                role.desiredSkills.forEach { skill ->
                    StatusPill(label = skill, tone = StatusTone.MUTED)
                }
            }
        }
        if (role.keyMandates.isNotEmpty()) {
            Text(
                text = "PRIMARY MANDATES",
                style = MaterialTheme.typography.labelMedium.copy(
                    color = MilaChampagneGold,
                    letterSpacing = 1.4.sp
                )
            )
            role.keyMandates.forEach { mandate ->
                Row(
                    verticalAlignment = Alignment.Top,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(
                        imageVector = Icons.Rounded.CheckCircle,
                        contentDescription = null,
                        tint = MilaChampagneGold,
                        modifier = Modifier
                            .padding(top = 2.dp)
                            .size(16.dp)
                    )
                    Text(
                        text = mandate,
                        style = MaterialTheme.typography.bodyMedium.copy(color = MilaIvory)
                    )
                }
            }
        }
        Spacer(modifier = Modifier.height(6.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            GoldOutlineButton(
                text = if (isSaved) "Saved" else "Save Role",
                onClick = onToggleSave,
                testTag = "sheet_save_${role.id}",
                modifier = Modifier.weight(0.9f)
            )
            GoldFilledButton(
                text = if (isApplied) "Applied" else "Apply Now",
                onClick = onApply,
                enabled = !isApplied,
                testTag = "sheet_apply_${role.id}",
                modifier = Modifier.weight(1.3f)
            )
        }
        GoldOutlineButton(
            text = "Share Job on WhatsApp / Apps",
            onClick = onShare,
            testTag = "sheet_share_${role.id}",
            modifier = Modifier.fillMaxWidth()
        )
    }
}

