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
    val email: String = "mdkhanrashid2@gmail.com",
    val phone: String = "+916363262421",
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
