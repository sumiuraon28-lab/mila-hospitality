package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.CaseStudy
import com.example.data.ConsultancyService
import com.example.data.ConsultationServiceType
import com.example.data.ContactDetails
import com.example.data.DivisionsSection
import com.example.data.HomeFrontEndConfig
import com.example.data.HomeHeroContent
import com.example.data.HospitalityRole
import com.example.data.MilaCatalog
import com.example.data.PromoBanner
import com.example.data.Testimonial
import com.example.data.TrackRecordSection
import com.example.ui.components.ClientReviewSheet
import com.example.ui.components.GoldOutlineButton
import com.example.ui.components.LuxuryMetricTile
import com.example.ui.components.SectionHeading
import com.example.ui.components.VerifiedPlacementsRewardWall
import com.example.ui.components.openMilaPlayStoreReview
import com.example.ui.components.shareMilaApp
import com.example.ui.theme.MilaChampagneGold
import com.example.ui.theme.MilaCharcoalSurface
import com.example.ui.theme.MilaGoldSubtle
import com.example.ui.theme.MilaIvory
import com.example.ui.theme.MilaWarmStone

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AtelierScreen(
    services: List<ConsultancyService>,
    onOpenServiceDetail: (ConsultancyService) -> Unit,
    onOpenConsultation: (ConsultationServiceType) -> Unit,
    onNavigateRoute: (String) -> Unit,
    openRoles: List<HospitalityRole> = MilaCatalog.openRoles,
    portfolioItems: List<CaseStudy> = MilaCatalog.caseStudies,
    testimonials: List<Testimonial> = MilaCatalog.testimonials,
    promoBanners: List<PromoBanner> = emptyList(),
    shouldShowAutoPopup: (String) -> Boolean = { false },
    onAutoPopupShown: (String) -> Unit = {},
    canWriteReview: Boolean = false,
    defaultReviewerName: String = "",
    isSubmittingReview: Boolean = false,
    onSubmitReview: (reviewerName: String, engagementContext: String, rating: Int, quote: String, onSuccess: () -> Unit) -> Unit = { _, _, _, _, _ -> },
    contactDetails: ContactDetails = ContactDetails(),
    homeHero: HomeHeroContent = HomeHeroContent(),
    divisionsSection: DivisionsSection = DivisionsSection(),
    trackRecord: TrackRecordSection = TrackRecordSection(),
    homeFrontEnd: HomeFrontEndConfig = HomeFrontEndConfig(),
    modifier: Modifier = Modifier
) {
    var selectedCaseStudy by remember { mutableStateOf<CaseStudy?>(null) }
    var activePopupBanner by remember { mutableStateOf<PromoBanner?>(null) }
    var showWriteReviewSheet by remember { mutableStateOf(false) }

    LaunchedEffect(promoBanners) {
        val autoBanner = promoBanners.firstOrNull { it.showAutoPopup && shouldShowAutoPopup(it.id) }
        if (autoBanner != null && activePopupBanner == null) {
            onAutoPopupShown(autoBanner.id)
            activePopupBanner = autoBanner
        }
    }

    val quickDirectory = remember {
        listOf(
            "About Us" to "about_us",
            "Our Services" to "our_services",
            "Industries We Serve" to "industries_we_serve",
            "Our Expertise" to "our_expertise",
            "Our Portfolio" to "our_portfolio",
            "Careers" to "careers",
            "Contact Us" to "contact_us"
        )
    }

    BoxWithConstraints(modifier = modifier.fillMaxSize()) {
        val isWide = maxWidth >= 600.dp

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(bottom = 32.dp),
            verticalArrangement = Arrangement.spacedBy(24.dp)
        ) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    HeroAtelierBanner(
                        homeHero = homeHero,
                        onExploreServicesClick = { onNavigateRoute("our_services") },
                        onExploreCareersClick = { onNavigateRoute("careers") }
                    )
                    TopPromoBannerSection(
                        banners = promoBanners,
                        onOpenBannerPopup = { banner -> activePopupBanner = banner },
                        modifier = Modifier.padding(horizontal = 20.dp)
                    )
                }
            }

            if (homeFrontEnd.showQuickNav) {
                item {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text(
                            text = homeFrontEnd.quickNavLabel.uppercase(),
                            style = MaterialTheme.typography.labelSmall.copy(
                                color = MilaChampagneGold,
                                letterSpacing = 1.6.sp
                            ),
                            modifier = Modifier.padding(horizontal = 20.dp)
                        )
                        LazyRow(
                            contentPadding = PaddingValues(horizontal = 20.dp),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            items(quickDirectory) { (label, route) ->
                                FilterChip(
                                    selected = false,
                                    onClick = { onNavigateRoute(route) },
                                    label = { Text(label) },
                                    colors = FilterChipDefaults.filterChipColors(
                                        containerColor = MilaCharcoalSurface,
                                        labelColor = MilaIvory
                                    ),
                                    border = FilterChipDefaults.filterChipBorder(
                                        enabled = true,
                                        selected = false,
                                        borderColor = MilaGoldSubtle
                                    ),
                                    modifier = Modifier.testTag("home_quick_$route")
                                )
                            }
                        }
                    }
                }
            }

            if (homeFrontEnd.introBlock.visible) {
                item {
                    CompanyIntroductionCard(
                        onReadAboutUs = { onNavigateRoute(homeFrontEnd.introBlock.targetRoute) },
                        block = homeFrontEnd.introBlock,
                        modifier = Modifier.padding(horizontal = 20.dp)
                    )
                }
            }

            if (trackRecord.metrics.isNotEmpty()) {
                item {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 20.dp),
                        verticalArrangement = Arrangement.spacedBy(16.dp)
                    ) {
                        SectionHeading(
                            eyebrow = trackRecord.eyebrow,
                            title = trackRecord.title,
                            subtitle = trackRecord.subtitle
                        )

                        val columns = if (isWide) 4 else 2
                        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            trackRecord.metrics.chunked(columns).forEach { rowMetrics ->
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
            }

            if (divisionsSection.divisions.isNotEmpty()) {
                item {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 20.dp),
                        verticalArrangement = Arrangement.spacedBy(14.dp)
                    ) {
                        val hasHeadingText = divisionsSection.eyebrow.isNotBlank() ||
                            divisionsSection.title.isNotBlank() ||
                            divisionsSection.subtitle.isNotBlank()
                        if (divisionsSection.showHeading && hasHeadingText) {
                            SectionHeading(
                                eyebrow = divisionsSection.eyebrow,
                                title = divisionsSection.title,
                                subtitle = divisionsSection.subtitle.takeIf { it.isNotBlank() }
                            )
                        }
                        divisionsSection.divisions.forEach { division ->
                            BusinessDivisionCard(
                                division = division,
                                onClick = { onNavigateRoute(division.targetRoute) }
                            )
                        }
                    }
                }
            }

            if (homeFrontEnd.customSections.isNotEmpty()) {
                items(homeFrontEnd.customSections, key = { it.id }) { customSection ->
                    CustomHomeSectionCard(
                        section = customSection,
                        onActionClick = { onNavigateRoute(customSection.targetRoute) },
                        modifier = Modifier.padding(horizontal = 20.dp)
                    )
                }
            }

            if (homeFrontEnd.mixologyBlock.visible) {
                item {
                    MixologySpotlightCard(
                        onExploreExpertise = { onNavigateRoute(homeFrontEnd.mixologyBlock.targetRoute) },
                        block = homeFrontEnd.mixologyBlock,
                        modifier = Modifier.padding(horizontal = 20.dp)
                    )
                }
            }

            if (homeFrontEnd.careersBlock.visible) {
                item {
                    HomeRecruitmentSection(
                        openRoles = openRoles,
                        onBrowseCareers = { onNavigateRoute(homeFrontEnd.careersBlock.targetRoute) },
                        block = homeFrontEnd.careersBlock,
                        modifier = Modifier.padding(horizontal = 20.dp)
                    )
                }
            }

            if (homeFrontEnd.portfolioBlock.visible) {
                item {
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        verticalArrangement = Arrangement.spacedBy(16.dp)
                    ) {
                        SectionHeading(
                            eyebrow = homeFrontEnd.portfolioBlock.eyebrow,
                            title = homeFrontEnd.portfolioBlock.title,
                            subtitle = homeFrontEnd.portfolioBlock.subtitle.takeIf { it.isNotBlank() },
                            modifier = Modifier.padding(horizontal = 20.dp)
                        )

                        LazyRow(
                            contentPadding = PaddingValues(horizontal = 20.dp),
                            horizontalArrangement = Arrangement.spacedBy(16.dp)
                        ) {
                            items(portfolioItems.take(4), key = { it.id }) { study ->
                                CaseStudyCard(
                                    study = study,
                                    onClick = { selectedCaseStudy = study },
                                    modifier = Modifier.width(300.dp)
                                )
                            }
                        }

                        GoldOutlineButton(
                            text = homeFrontEnd.portfolioBlock.ctaLabel.ifBlank { "View Full Portfolio" },
                            onClick = { onNavigateRoute(homeFrontEnd.portfolioBlock.targetRoute) },
                            testTag = "home_full_portfolio_button",
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 20.dp)
                        )
                    }
                }
            }

            if (homeFrontEnd.reviewsBlock.visible) {
                item {
                    Column(
                        modifier = Modifier.fillMaxWidth(),
                        verticalArrangement = Arrangement.spacedBy(14.dp)
                    ) {
                        SectionHeading(
                            eyebrow = homeFrontEnd.reviewsBlock.eyebrow,
                            title = homeFrontEnd.reviewsBlock.title,
                            subtitle = homeFrontEnd.reviewsBlock.subtitle.takeIf { it.isNotBlank() },
                            modifier = Modifier.padding(horizontal = 20.dp)
                        )

                        if (testimonials.isEmpty()) {
                            Card(
                                colors = CardDefaults.cardColors(containerColor = MilaCharcoalSurface),
                                border = BorderStroke(1.dp, MilaGoldSubtle),
                                shape = MaterialTheme.shapes.large,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 20.dp)
                            ) {
                                Text(
                                    text = "Be the first to share your experience with MILA Hospitality.",
                                    style = MaterialTheme.typography.bodyMedium.copy(color = MilaWarmStone),
                                    modifier = Modifier.padding(18.dp)
                                )
                            }
                        } else {
                            LazyRow(
                                contentPadding = PaddingValues(horizontal = 20.dp),
                                horizontalArrangement = Arrangement.spacedBy(14.dp)
                            ) {
                                items(testimonials, key = { it.id }) { testimonial ->
                                    TestimonialCard(
                                        testimonial = testimonial,
                                        modifier = Modifier.width(310.dp)
                                    )
                                }
                            }
                        }

                        GoldOutlineButton(
                            text = homeFrontEnd.reviewsBlock.ctaLabel.ifBlank { "Write a Review" },
                            onClick = { showWriteReviewSheet = true },
                            testTag = "home_write_review_button",
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 20.dp)
                        )
                    }
                }
            }

            item {
                val context = LocalContext.current
                VerifiedPlacementsRewardWall(
                    testimonials = testimonials,
                    onRatePlayStore = { openMilaPlayStoreReview(context) },
                    onShareApp = { shareMilaApp(context) },
                    testTagPrefix = "home_reward_wall",
                    modifier = Modifier.padding(horizontal = 20.dp)
                )
            }

            if (homeFrontEnd.contactBlock.visible) {
                item {
                    HomeContactInfoCard(
                        onContactUs = { onNavigateRoute(homeFrontEnd.contactBlock.targetRoute) },
                        onIndustries = { onNavigateRoute("industries_we_serve") },
                        contactDetails = contactDetails,
                        block = homeFrontEnd.contactBlock,
                        modifier = Modifier.padding(horizontal = 20.dp)
                    )
                }
            }
        }
    }

    selectedCaseStudy?.let { study ->
        ModalBottomSheet(
            onDismissRequest = { selectedCaseStudy = null },
            sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
            containerColor = MilaCharcoalSurface,
            contentColor = MilaIvory
        ) {
            CaseStudyDetailSheet(
                study = study,
                onCommissionSimilar = {
                    selectedCaseStudy = null
                    onOpenConsultation(ConsultationServiceType.HOSPITALITY_PRE_OPENING)
                }
            )
        }
    }

    activePopupBanner?.let { banner ->
        PromoBannerPopupDialog(
            banner = banner,
            onDismiss = { activePopupBanner = null },
            onActionClick = { selected ->
                activePopupBanner = null
                when (selected.actionRoute) {
                    "enquire", "contact_us" -> onOpenConsultation(ConsultationServiceType.HOSPITALITY_PRE_OPENING)
                    "our_services" -> onNavigateRoute("our_services")
                    "careers" -> onNavigateRoute("careers")
                    "our_portfolio" -> onNavigateRoute("our_portfolio")
                    "our_expertise" -> onNavigateRoute("our_expertise")
                    else -> Unit
                }
            }
        )
    }

    if (showWriteReviewSheet) {
        ModalBottomSheet(
            onDismissRequest = { showWriteReviewSheet = false },
            sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
            containerColor = MilaCharcoalSurface,
            contentColor = MilaIvory
        ) {
            ClientReviewSheet(
                canSubmitDirectReview = canWriteReview,
                defaultReviewerName = defaultReviewerName,
                isSubmitting = isSubmittingReview,
                onSubmit = { name, contextText, rating, quote ->
                    onSubmitReview(name, contextText, rating, quote) {
                        showWriteReviewSheet = false
                    }
                }
            )
        }
    }
}
