package com.example.data

const val PROMO_BANNER_KEY_PREFIX = "banner_"

enum class PromoBannerTheme(val key: String, val label: String) {
    GOLD("gold", "Champagne Gold"),
    EMERALD("emerald", "Emerald Launch"),
    OBSIDIAN("obsidian", "Royal Obsidian"),
    TERRACOTTA("terracotta", "Terracotta Spotlight");

    companion object {
        fun fromKey(raw: String?): PromoBannerTheme =
            entries.firstOrNull { it.key.equals(raw?.trim(), ignoreCase = true) } ?: GOLD
    }
}

data class PromoBanner(
    val id: String,
    val pageKey: String,
    val tagLabel: String,
    val eyebrow: String,
    val headline: String,
    val subheadline: String,
    val detailsCopy: String,
    val imageUrl: String?,
    val theme: PromoBannerTheme,
    val showAutoPopup: Boolean,
    val actionRoute: String,
    val ctaLabel: String,
    val published: Boolean
)

fun SitePageContent.isPromoBanner(): Boolean =
    pageKey.startsWith(PROMO_BANNER_KEY_PREFIX, ignoreCase = true)

fun SitePageContent.toPromoBanner(): PromoBanner {
    val configParts = heroImageKey
        .split("|")
        .mapNotNull { segment ->
            val idx = segment.indexOf(':')
            if (idx > 0) {
                segment.substring(0, idx).trim().lowercase() to segment.substring(idx + 1).trim()
            } else {
                null
            }
        }
        .toMap()

    val theme = PromoBannerTheme.fromKey(configParts["theme"] ?: heroImageKey)
    val showPopup = configParts["popup"]?.equals("on", ignoreCase = true) == true
    val action = configParts["action"].orEmpty().ifBlank { "contact_us" }

    return PromoBanner(
        id = id.ifBlank { pageKey },
        pageKey = pageKey,
        tagLabel = pageTitle.ifBlank { "ANNOUNCEMENT" },
        eyebrow = eyebrow,
        headline = headline.ifBlank { pageTitle },
        subheadline = subheadline,
        detailsCopy = bodyCopy.ifBlank { subheadline },
        imageUrl = heroImageUrl?.takeIf { it.isNotBlank() && it != "null" },
        theme = theme,
        showAutoPopup = showPopup,
        actionRoute = action,
        ctaLabel = ctaLabel.ifBlank { "Explore Details" },
        published = published
    )
}

const val CONTACT_DETAILS_PAGE_KEY = "contact_details"

data class ContactDetails(
    val email: String = "info@milahospitalityconsultant.in",
    val phone: String = "+919187942421",
    val responseWindow: String = "Partner Response Window: Within 1 Business Day (IST)",
    val deskNote: String = "Reach our partner desk directly by phone or email for consultancy mandates, pre-opening advisory, or talent partnerships."
)

fun SitePageContent.isContactDetails(): Boolean =
    pageKey.equals(CONTACT_DETAILS_PAGE_KEY, ignoreCase = true)

fun SitePageContent.toContactDetails(): ContactDetails = ContactDetails(
    email = eyebrow.trim(),
    phone = headline.trim(),
    responseWindow = subheadline.trim().ifBlank { "Partner Response Window: Within 1 Business Day (IST)" },
    deskNote = bodyCopy.trim()
)

const val HOME_HERO_PAGE_KEY = "home_hero"

data class HomeHeroContent(
    val badge: String = "PRE-OPENINGS • SOPS • HIRING",
    val headline: String = "Elevating Standards Across Hospitality",
    val description: String = "Complete pre-opening guidance, kitchen & café setups, operational SOPs, staff training, and hospitality recruitment across India."
)

fun SitePageContent.isHomeHero(): Boolean =
    pageKey.equals(HOME_HERO_PAGE_KEY, ignoreCase = true)

fun SitePageContent.toHomeHeroContent(): HomeHeroContent {
    val defaults = HomeHeroContent()
    return HomeHeroContent(
        badge = eyebrow.trim().ifBlank { defaults.badge },
        headline = headline.trim().ifBlank { defaults.headline },
        description = subheadline.trim().ifBlank { defaults.description }
    )
}

const val DIVISION_PAGE_KEY_PREFIX = "division_"
const val DIVISIONS_CONFIG_PAGE_KEY = "divisions_config"

fun SitePageContent.isDivisionConfig(): Boolean =
    pageKey.equals(DIVISIONS_CONFIG_PAGE_KEY, ignoreCase = true)

fun SitePageContent.isBusinessDivision(): Boolean =
    pageKey.startsWith(DIVISION_PAGE_KEY_PREFIX, ignoreCase = true)

fun SitePageContent.toBusinessDivision(): BusinessDivision {
    val parsedBullets = bodyCopy
        .split("\n")
        .map { it.trim().removePrefix("•").removePrefix("-").trim() }
        .filter { it.isNotBlank() }
    val validRoute = heroImageKey.trim().takeIf {
        it in setOf("our_services", "careers", "our_expertise", "our_portfolio", "contact_us", "about_us")
    } ?: "our_services"
    return BusinessDivision(
        id = id.ifBlank { pageKey },
        code = eyebrow.trim().ifBlank { "01" },
        name = pageTitle.trim().ifBlank { "MILA Division" },
        tagline = headline.trim(),
        description = subheadline.trim(),
        highlights = parsedBullets,
        targetRoute = validRoute
    )
}

data class DivisionsSection(
    val showHeading: Boolean = true,
    val eyebrow: String = "Core Business Divisions",
    val title: String = "Consultancy, Talent & Academy",
    val subtitle: String = "Select a division to explore specialized advisory services, hospitality careers, or training programs.",
    val divisions: List<BusinessDivision> = MilaCatalog.divisions
)

fun parseDivisionsSection(items: List<SitePageContent>): DivisionsSection {
    val defaults = DivisionsSection()
    val config = items.firstOrNull { it.isDivisionConfig() }
    val liveDivisions = items
        .filter { it.isBusinessDivision() }
        .map { it.toBusinessDivision() }
        .sortedBy { it.code.padStart(3, '0') }

    if (config == null) {
        return defaults.copy(divisions = liveDivisions)
    }

    val isLegacyMarker = config.eyebrow.equals("MANAGED", ignoreCase = true) ||
        config.headline.equals("Live Managed Divisions", ignoreCase = true)
    val showHeading = !config.ctaLabel.equals("HIDE_HEADING", ignoreCase = true)

    return DivisionsSection(
        showHeading = showHeading,
        eyebrow = if (isLegacyMarker) defaults.eyebrow else config.eyebrow.trim(),
        title = if (isLegacyMarker) defaults.title else config.headline.trim(),
        subtitle = if (isLegacyMarker) defaults.subtitle else config.subheadline.trim(),
        divisions = liveDivisions
    )
}

const val TRACK_METRIC_PAGE_KEY_PREFIX = "track_metric_"
const val TRACK_RECORD_CONFIG_PAGE_KEY = "track_record_config"

data class TrackRecordSection(
    val eyebrow: String = "Experience & Track Record",
    val title: String = "15+ Years in Indian Hospitality",
    val subtitle: String = "Proven pre-opening governance, commercial restaurant launches, and specialist beverage leadership.",
    val metrics: List<ImpactMetric> = MilaCatalog.impactMetrics
)

fun SitePageContent.isTrackRecordConfig(): Boolean =
    pageKey.equals(TRACK_RECORD_CONFIG_PAGE_KEY, ignoreCase = true)

fun SitePageContent.isTrackMetric(): Boolean =
    pageKey.startsWith(TRACK_METRIC_PAGE_KEY_PREFIX, ignoreCase = true)

fun SitePageContent.trackMetricSortKey(): String =
    eyebrow.trim().ifBlank { "99" }.padStart(3, '0')

fun SitePageContent.toImpactMetric(): ImpactMetric = ImpactMetric(
    figure = pageTitle.trim().ifBlank { "—" },
    label = headline.trim(),
    detail = subheadline.trim()
)

const val HOME_BLOCK_PAGE_KEY_PREFIX = "home_block_"
const val HOME_CUSTOM_SECTION_KEY_PREFIX = "home_custom_"

data class HomeBlockContent(
    val eyebrow: String,
    val title: String,
    val subtitle: String = "",
    val body: String = "",
    val ctaLabel: String = "",
    val targetRoute: String = "about_us",
    val visible: Boolean = true,
    val imageUrl: String? = null
)

data class CustomHomeSection(
    val id: String,
    val sortOrder: String,
    val eyebrow: String,
    val title: String,
    val tagline: String,
    val description: String,
    val highlights: List<String>,
    val ctaLabel: String,
    val targetRoute: String
)

data class HomeFrontEndConfig(
    val showQuickNav: Boolean = true,
    val quickNavLabel: String = "ALL PAGES",
    val introBlock: HomeBlockContent = HomeBlockContent(
        eyebrow = "MILA HOSPITALITY CONSULTANT",
        title = "International Consulting Standards Tailored for Indian Hospitality",
        body = "Built on 15+ years of operational leadership, MILA partners with hotel owners, heritage palace trusts, restaurateurs, and hospitality leaders across three focused divisions: MILA Consultancy, MILA Talent, and MILA Academy & Expertise.",
        ctaLabel = "Discover About Us",
        targetRoute = "about_us",
        visible = true
    ),
    val mixologyBlock: HomeBlockContent = HomeBlockContent(
        eyebrow = "AWARD-WINNING THREE-TIME CHAMPION MIXOLOGIST",
        title = "Specialist Mixology & Beverage Lab",
        body = "Bespoke cocktail programs, ergonomic speed-bar engineering, zero-waste botanical prep workflows, and hands-on bar-team mastery.",
        ctaLabel = "Explore MILA Academy & Expertise",
        targetRoute = "our_expertise",
        visible = true
    ),
    val careersBlock: HomeBlockContent = HomeBlockContent(
        eyebrow = "MILA Talent • Recruitment",
        title = "Hospitality Executive Search & Careers",
        subtitle = "Connecting properties with vetted General Managers, Executive Chefs, Mixologists, and pre-opening hospitality teams.",
        ctaLabel = "I AM LOOKING FOR A JOB",
        targetRoute = "careers",
        visible = true
    ),
    val portfolioBlock: HomeBlockContent = HomeBlockContent(
        eyebrow = "Our Portfolio",
        title = "Pre-Opening & Culinary Highlights",
        subtitle = "Tap any highlight to inspect operational scope or browse our full portfolio.",
        ctaLabel = "View Full Portfolio",
        targetRoute = "our_portfolio",
        visible = true
    ),
    val reviewsBlock: HomeBlockContent = HomeBlockContent(
        eyebrow = "Partner Perspectives",
        title = "Voices of Trust",
        subtitle = "Feedback from hospitality owners and operations leaders across our India engagements.",
        ctaLabel = "Write a Review",
        targetRoute = "contact_us",
        visible = true
    ),
    val contactBlock: HomeBlockContent = HomeBlockContent(
        eyebrow = "CONTACT & REGIONAL COVERAGE",
        title = "Partner With MILA Across India",
        body = "Mumbai & West • New Delhi NCR • Bengaluru & South • Rajasthan & Goa",
        ctaLabel = "Contact Us",
        targetRoute = "contact_us",
        visible = true
    ),
    val customSections: List<CustomHomeSection> = emptyList()
)

fun SitePageContent.isHomeBlock(): Boolean =
    pageKey.startsWith(HOME_BLOCK_PAGE_KEY_PREFIX, ignoreCase = true)

fun SitePageContent.isCustomHomeSection(): Boolean =
    pageKey.startsWith(HOME_CUSTOM_SECTION_KEY_PREFIX, ignoreCase = true)

private fun validAppRoute(raw: String, fallback: String): String =
    raw.trim().takeIf {
        it in setOf("our_services", "careers", "our_expertise", "our_portfolio", "contact_us", "about_us", "industries_we_serve")
    } ?: fallback

fun parseHomeFrontEndConfig(items: List<SitePageContent>): HomeFrontEndConfig {
    val defaults = HomeFrontEndConfig()
    val byKey = items
        .filter { it.isHomeBlock() }
        .associateBy { it.pageKey.lowercase() }

    fun mergeBlock(key: String, defaultBlock: HomeBlockContent): HomeBlockContent {
        val row = byKey[key] ?: return defaultBlock
        val isHidden = row.ctaLabel.equals("HIDE_BLOCK", ignoreCase = true) ||
            row.heroImageKey.equals("HIDE_BLOCK", ignoreCase = true) ||
            !row.published
        val rawCta = row.ctaLabel.trim()
        val cleanCta = if (rawCta.equals("HIDE_BLOCK", ignoreCase = true) || rawCta.equals("SHOW_BLOCK", ignoreCase = true)) {
            defaultBlock.ctaLabel
        } else {
            rawCta
        }
        val rawSub = row.subheadline.trim()
        val isImagePayload = rawSub.startsWith("data:image/", ignoreCase = true) ||
            rawSub.startsWith("https://", ignoreCase = true) ||
            rawSub.startsWith("http://", ignoreCase = true)
        return HomeBlockContent(
            eyebrow = row.eyebrow.trim(),
            title = row.headline.trim(),
            subtitle = if (isImagePayload) "" else rawSub,
            body = row.bodyCopy.trim(),
            ctaLabel = cleanCta,
            targetRoute = validAppRoute(row.heroImageKey, defaultBlock.targetRoute),
            visible = !isHidden,
            imageUrl = if (isImagePayload) rawSub else defaultBlock.imageUrl
        )
    }

    val quickNavRow = byKey["home_block_quick_nav"]
    val showQuickNav = if (quickNavRow == null) {
        defaults.showQuickNav
    } else {
        !quickNavRow.ctaLabel.equals("HIDE_BLOCK", ignoreCase = true) && quickNavRow.published
    }
    val quickNavLabel = quickNavRow?.eyebrow?.trim()?.takeIf { it.isNotBlank() } ?: defaults.quickNavLabel

    val customSections = items
        .filter { it.isCustomHomeSection() && it.published }
        .sortedBy { it.eyebrow.trim().ifBlank { "99" }.padStart(3, '0') }
        .map { row ->
            val rawLines = row.bodyCopy.split("\n")
            val descLines = mutableListOf<String>()
            val bullets = mutableListOf<String>()
            rawLines.forEach { line ->
                val t = line.trim()
                when {
                    t.startsWith("•") || t.startsWith("-") -> {
                        val cleaned = t.removePrefix("•").removePrefix("-").trim()
                        if (cleaned.isNotBlank()) bullets.add(cleaned)
                    }
                    t.isNotBlank() -> descLines.add(t)
                }
            }
            val parsedTagline = row.subheadline.trim()
            val parsedDesc = descLines.joinToString("\n")
            CustomHomeSection(
                id = row.id.ifBlank { row.pageKey },
                sortOrder = row.eyebrow.trim().ifBlank { "01" },
                eyebrow = row.pageTitle.trim(),
                title = row.headline.trim(),
                tagline = parsedTagline,
                description = parsedDesc,
                highlights = bullets,
                ctaLabel = row.ctaLabel.trim(),
                targetRoute = validAppRoute(row.heroImageKey, "contact_us")
            )
        }

    return HomeFrontEndConfig(
        showQuickNav = showQuickNav,
        quickNavLabel = quickNavLabel,
        introBlock = mergeBlock("home_block_intro", defaults.introBlock),
        mixologyBlock = mergeBlock("home_block_mixology", defaults.mixologyBlock),
        careersBlock = mergeBlock("home_block_careers", defaults.careersBlock),
        portfolioBlock = mergeBlock("home_block_portfolio", defaults.portfolioBlock),
        reviewsBlock = mergeBlock("home_block_reviews", defaults.reviewsBlock),
        contactBlock = mergeBlock("home_block_contact", defaults.contactBlock),
        customSections = customSections
    )
}

