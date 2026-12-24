package com.example.data

import androidx.annotation.DrawableRes
import org.json.JSONArray
import org.json.JSONObject

const val PAGE_CFG_KEY_PREFIX = "page_cfg_"
const val PAGE_CFG_ABOUT_KEY = "page_cfg_about"
const val PAGE_CFG_SERVICES_KEY = "page_cfg_services"
const val PAGE_CFG_INDUSTRIES_KEY = "page_cfg_industries"
const val PAGE_CFG_EXPERTISE_KEY = "page_cfg_expertise"
const val PAGE_CFG_PORTFOLIO_KEY = "page_cfg_portfolio"
const val PAGE_CFG_CAREERS_KEY = "page_cfg_careers"
const val PAGE_CFG_CONTACT_KEY = "page_cfg_contact"

fun SitePageContent.isInnerPageConfig(): Boolean =
    pageKey.startsWith(PAGE_CFG_KEY_PREFIX, ignoreCase = true)

data class FounderProfile(
    val id: String = "",
    val badge: String = "CO-FOUNDER & PARTNER",
    val name: String = "",
    val title: String = "",
    val credentials: String = "",
    val bio: String = "",
    val quote: String = "",
    val imageUrl: String? = null
) {
    val hasVisibleContent: Boolean
        get() = name.isNotBlank() || bio.isNotBlank() || !imageUrl.isNullOrBlank()
}

data class AboutPageConfig(
    val eyebrow: String = "About Us • MILA Hospitality Consultant",
    val title: String = "Elevating Standards Across Hospitality",
    val subtitle: String = "A serious business platform serving the Indian hospitality industry across luxury pre-openings, café & restaurant setups, executive recruitment, and specialist mixology.",
    val heroImageUrl: String? = null,
    val showFounder: Boolean = true,
    val founderBadge: String = "FOUNDER & MANAGING PARTNER",
    val founderName: String = "",
    val founderTitle: String = "Founder — MILA Hospitality Consultant",
    val founderCredentials: String = "15+ Years Hospitality Leadership • 3× Champion Mixologist",
    val founderBio: String = "",
    val founderQuote: String = "",
    val founderImageUrl: String? = null,
    val coFoundersHeading: String = "Co-Founders & Founding Partners",
    val coFounders: List<FounderProfile> = emptyList(),
    val showBanner: Boolean = true,
    val bannerBadge: String = "Three-Time Champion Mixologist",
    val bannerTitle: String = "Three Integrated Divisions Under One Advisory Standard",
    val bannerBody: String = "With 15+ years of hospitality industry experience, 30+ pre-opening projects, and 20+ café and restaurant setups, MILA unites MILA Consultancy, MILA Talent, and MILA Academy & Expertise.",
    val charterEyebrow: String = "Our Charter",
    val charterTitle: String = "How We Partner With Owners",
    val principles: List<Pair<String, String>> = MilaCatalog.leadershipPrinciples,
    val coverageHeading: String = "PAN-INDIA HOSPITALITY COVERAGE",
    val regions: List<Pair<String, String>> = MilaCatalog.serviceRegions,
    val primaryCta: String = "Contact Us",
    val secondaryCta: String = "MILA Academy"
)

data class ServicesPageConfig(
    val eyebrow: String = "MILA Consultancy • Complete Service Catalogue",
    val title: String = "Specialized Hospitality Practices",
    val subtitle: String = "Select any practice to open its dedicated advisory page, inspect deliverables and owner benefits, or submit an enquiry.",
    val emptyCategoryTitle: String = "No Published Services in This Category",
    val emptyCategoryBody: String = "Services published from the MILA Admin Panel will appear here automatically.",
    val showMixologySection: Boolean = true,
    val mixologyEyebrow: String = "SPECIALIST MIXOLOGY LEADERSHIP",
    val mixologyTitle: String = "Three-Time Champion Mixologist",
    val mixologyImageUrl: String? = null,
    val mixologyHonors: List<String> = MilaCatalog.mixologyHonors,
    val signaturesHeading: String = "SIGNATURE INDIAN BOTANICAL BENCHMARKS",
    val mixologyCta: String = "Enquire About Bar & Beverage Consultancy"
)

data class ManagedIndustrySector(
    val id: String,
    val name: String,
    val regions: String,
    val overview: String,
    val advisoryFocus: List<String>,
    val imageKey: String,
    @DrawableRes val imageRes: Int,
    val imageUrl: String? = null,
    val serviceType: ConsultationServiceType = ConsultationServiceType.HOSPITALITY_PRE_OPENING
)

data class IndustriesPageConfig(
    val eyebrow: String = "Industries We Serve",
    val title: String = "Sector-Specific Hospitality Mastery",
    val subtitle: String = "Tailored operational playbooks for India's luxury hotels, heritage resorts, fine dining rooms, and specialty café groups.",
    val cardCtaLabel: String = "Request Sector Advisory",
    val bottomCtaLabel: String = "Explore Our Portfolio",
    val sectors: List<ManagedIndustrySector> = defaultManagedIndustrySectors()
)

data class ManagedExpertisePillar(
    val id: String,
    val code: String,
    val title: String,
    val headlineMetric: String,
    val summary: String,
    val capabilities: List<String>,
    val serviceType: ConsultationServiceType = ConsultationServiceType.HOSPITALITY_PRE_OPENING
)

data class ExpertisePageConfig(
    val eyebrow: String = "MILA Academy & Expertise",
    val title: String = "Specialist Mixology, Training & Pre-Opening Mastery",
    val subtitle: String = "Combining 15+ years of operational execution with award-winning three-time champion mixology labs and service training academies.",
    val disciplineCtaLabel: String = "Engage This Discipline",
    val pillars: List<ManagedExpertisePillar> = defaultManagedExpertisePillars(),
    val showMixologyBenchmarks: Boolean = true,
    val benchmarksHeading: String = "MILA MIXOLOGY LAB & ACADEMY BENCHMARKS",
    val benchmarksImageUrl: String? = null,
    val benchmarksCta: String = "Commission Beverage or Academy Training",
    val signatures: List<MixologySignature> = MilaCatalog.mixologySignatures
)

data class PortfolioPageConfig(
    val eyebrow: String = "Our Portfolio",
    val title: String = "30+ Pre-Openings & 20+ Setups",
    val subtitle: String = "Representative luxury hotels, heritage palaces, craft cocktail bars, and specialty cafés across India.",
    val commissionCtaLabel: String = "Commission a Similar Project",
    val filterGroups: List<String> = listOf("All", "Pre-Opening", "Café & Restaurant", "Mixology", "Executive Search")
)

data class CareersPageConfig(
    val eyebrow: String = "MILA Talent • Hospitality Recruitment Portal",
    val title: String = "Executive Search & Open Hospitality Roles",
    val subtitle: String = "Confidential placements for luxury hotels, heritage resorts, craft cocktail bars, and multi-unit café groups across India.",
    val hubEyebrow: String = "MILA TALENT • JOB SEEKER HUB",
    val primaryCta: String = "I AM LOOKING FOR A JOB",
    val secondaryCta: String = "Upload CV & Update Experience",
    val searchPlaceholder: String = "Search roles, cities, or skills (e.g., Chef, Mixology, Udaipur)..."
)

data class ContactPageConfig(
    val coverageHeading: String = "REGIONAL COVERAGE & ENQUIRY DESK",
    val regions: List<Pair<String, String>> = MilaCatalog.serviceRegions
)

data class InnerPagesCmsConfig(
    val about: AboutPageConfig = AboutPageConfig(),
    val services: ServicesPageConfig = ServicesPageConfig(),
    val industries: IndustriesPageConfig = IndustriesPageConfig(),
    val expertise: ExpertisePageConfig = ExpertisePageConfig(),
    val portfolio: PortfolioPageConfig = PortfolioPageConfig(),
    val careers: CareersPageConfig = CareersPageConfig(),
    val contact: ContactPageConfig = ContactPageConfig()
)

fun defaultManagedIndustrySectors(): List<ManagedIndustrySector> =
    MilaCatalog.industries.map { sector ->
        val imgKey = when (sector.id) {
            "ind_luxury_hotels" -> "palace_resort"
            "ind_coastal_resorts" -> "hero_hotel"
            "ind_fine_dining" -> "mixology_bar"
            "ind_cafes_roasteries" -> "fine_dining"
            else -> "palace_resort"
        }
        val svcType = when (sector.id) {
            "ind_cafes_roasteries" -> ConsultationServiceType.RESTAURANT_CAFE_DEVELOPMENT
            "ind_fine_dining" -> ConsultationServiceType.BAR_BEVERAGE_CONSULTANCY
            else -> ConsultationServiceType.HOSPITALITY_PRE_OPENING
        }
        ManagedIndustrySector(
            id = sector.id,
            name = sector.name,
            regions = sector.regions,
            overview = sector.overview,
            advisoryFocus = sector.advisoryFocus,
            imageKey = imgKey,
            imageRes = sector.imageRes,
            imageUrl = null,
            serviceType = svcType
        )
    }

fun defaultManagedExpertisePillars(): List<ManagedExpertisePillar> =
    MilaCatalog.expertisePillars.map { pillar ->
        val svcType = when (pillar.id) {
            "exp_mixology" -> ConsultationServiceType.BAR_BEVERAGE_CONSULTANCY
            "exp_cafe_fnb" -> ConsultationServiceType.RESTAURANT_CAFE_DEVELOPMENT
            "exp_academy_talent" -> ConsultationServiceType.HOSPITALITY_TRAINING
            else -> ConsultationServiceType.HOSPITALITY_PRE_OPENING
        }
        ManagedExpertisePillar(
            id = pillar.id,
            code = pillar.code,
            title = pillar.title,
            headlineMetric = pillar.headlineMetric,
            summary = pillar.summary,
            capabilities = pillar.capabilities,
            serviceType = svcType
        )
    }

private fun safeParseJson(raw: String?): JSONObject? {
    val trimmed = raw?.trim().orEmpty()
    if (trimmed.isEmpty() || !trimmed.startsWith("{")) return null
    return runCatching { JSONObject(trimmed) }.getOrNull()
}

private fun parseStringList(arr: JSONArray?): List<String> {
    if (arr == null) return emptyList()
    return buildList {
        for (i in 0 until arr.length()) {
            val s = arr.optString(i).trim()
            if (s.isNotEmpty()) add(s)
        }
    }
}

private fun parseSafeImageUrl(raw: String?): String? {
    val trimmed = raw?.trim().orEmpty()
    if (trimmed.isEmpty() || trimmed.equals("null", ignoreCase = true)) return null
    return if (
        trimmed.startsWith("data:image/", ignoreCase = true) ||
        trimmed.startsWith("https://", ignoreCase = true) ||
        trimmed.startsWith("http://", ignoreCase = true)
    ) trimmed else null
}

private fun parseServiceTypeOrDefault(raw: String?, fallback: ConsultationServiceType): ConsultationServiceType {
    val clean = raw?.trim().orEmpty()
    return ConsultationServiceType.entries.firstOrNull { it.name.equals(clean, ignoreCase = true) } ?: fallback
}

fun parseInnerPagesCmsConfig(items: List<SitePageContent>): InnerPagesCmsConfig {
    val byKey = items
        .filter { it.isInnerPageConfig() && it.published }
        .associateBy { it.pageKey.lowercase() }

    val about = parseAboutPageConfig(byKey[PAGE_CFG_ABOUT_KEY])
    val services = parseServicesPageConfig(byKey[PAGE_CFG_SERVICES_KEY])
    val industries = parseIndustriesPageConfig(byKey[PAGE_CFG_INDUSTRIES_KEY])
    val expertise = parseExpertisePageConfig(byKey[PAGE_CFG_EXPERTISE_KEY])
    val portfolio = parsePortfolioPageConfig(byKey[PAGE_CFG_PORTFOLIO_KEY])
    val careers = parseCareersPageConfig(byKey[PAGE_CFG_CAREERS_KEY])
    val contact = parseContactPageConfig(byKey[PAGE_CFG_CONTACT_KEY])

    return InnerPagesCmsConfig(
        about = about,
        services = services,
        industries = industries,
        expertise = expertise,
        portfolio = portfolio,
        careers = careers,
        contact = contact
    )
}

private fun parseAboutPageConfig(row: SitePageContent?): AboutPageConfig {
    val d = AboutPageConfig()
    if (row == null) return d
    val json = safeParseJson(row.bodyCopy)
    val parsedPrinciples = json?.optJSONArray("principles")?.let { arr ->
        buildList {
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                val t = obj.optString("title").trim()
                val desc = obj.optString("desc").trim()
                if (t.isNotEmpty() || desc.isNotEmpty()) add(t to desc)
            }
        }
    }
    val parsedRegions = json?.optJSONArray("regions")?.let { arr ->
        buildList {
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                val r = obj.optString("region").trim()
                val det = obj.optString("detail").trim()
                if (r.isNotEmpty() || det.isNotEmpty()) add(r to det)
            }
        }
    }
    val parsedCoFounders = json?.optJSONArray("coFounders")?.let { arr ->
        buildList {
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                val profile = FounderProfile(
                    id = obj.optString("id").trim().ifBlank { "cofounder_${i + 1}" },
                    badge = obj.optString("badge").trim().ifBlank { "CO-FOUNDER & PARTNER" },
                    name = obj.optString("name").trim(),
                    title = obj.optString("title").trim(),
                    credentials = obj.optString("credentials").trim(),
                    bio = obj.optString("bio").trim(),
                    quote = obj.optString("quote").trim(),
                    imageUrl = parseSafeImageUrl(obj.optString("imageUrl"))
                )
                if (profile.hasVisibleContent) add(profile)
            }
        }
    } ?: emptyList()
    return AboutPageConfig(
        eyebrow = row.eyebrow.trim(),
        title = row.headline.trim().ifBlank { d.title },
        subtitle = row.subheadline.trim(),
        heroImageUrl = parseSafeImageUrl(row.heroImageUrl) ?: parseSafeImageUrl(json?.optString("heroImageUrl")),
        showFounder = json?.optBoolean("showFounder", d.showFounder) ?: d.showFounder,
        founderBadge = json?.optString("founderBadge")?.trim() ?: d.founderBadge,
        founderName = json?.optString("founderName")?.trim() ?: d.founderName,
        founderTitle = json?.optString("founderTitle")?.trim() ?: d.founderTitle,
        founderCredentials = json?.optString("founderCredentials")?.trim() ?: d.founderCredentials,
        founderBio = json?.optString("founderBio")?.trim() ?: d.founderBio,
        founderQuote = json?.optString("founderQuote")?.trim() ?: d.founderQuote,
        founderImageUrl = parseSafeImageUrl(json?.optString("founderImageUrl")),
        coFoundersHeading = json?.optString("coFoundersHeading")?.trim()?.ifBlank { d.coFoundersHeading } ?: d.coFoundersHeading,
        coFounders = parsedCoFounders,
        showBanner = json?.optBoolean("showBanner", d.showBanner) ?: d.showBanner,
        bannerBadge = json?.optString("bannerBadge")?.trim() ?: d.bannerBadge,
        bannerTitle = json?.optString("bannerTitle")?.trim()?.ifBlank { d.bannerTitle } ?: d.bannerTitle,
        bannerBody = json?.optString("bannerBody")?.trim() ?: d.bannerBody,
        charterEyebrow = json?.optString("charterEyebrow")?.trim() ?: d.charterEyebrow,
        charterTitle = json?.optString("charterTitle")?.trim() ?: d.charterTitle,
        principles = parsedPrinciples ?: d.principles,
        coverageHeading = json?.optString("coverageHeading")?.trim() ?: d.coverageHeading,
        regions = parsedRegions ?: d.regions,
        primaryCta = json?.optString("primaryCta")?.trim()?.ifBlank { d.primaryCta } ?: d.primaryCta,
        secondaryCta = json?.optString("secondaryCta")?.trim()?.ifBlank { d.secondaryCta } ?: d.secondaryCta
    )
}

private fun parseServicesPageConfig(row: SitePageContent?): ServicesPageConfig {
    val d = ServicesPageConfig()
    if (row == null) return d
    val json = safeParseJson(row.bodyCopy)
    val honors = if (json != null && json.has("mixologyHonors")) {
        parseStringList(json.optJSONArray("mixologyHonors"))
    } else {
        d.mixologyHonors
    }
    return ServicesPageConfig(
        eyebrow = row.eyebrow.trim(),
        title = row.headline.trim().ifBlank { d.title },
        subtitle = row.subheadline.trim(),
        emptyCategoryTitle = json?.optString("emptyCategoryTitle")?.trim()?.ifBlank { d.emptyCategoryTitle } ?: d.emptyCategoryTitle,
        emptyCategoryBody = json?.optString("emptyCategoryBody")?.trim()?.ifBlank { d.emptyCategoryBody } ?: d.emptyCategoryBody,
        showMixologySection = json?.optBoolean("showMixologySection", d.showMixologySection) ?: d.showMixologySection,
        mixologyEyebrow = json?.optString("mixologyEyebrow")?.trim() ?: d.mixologyEyebrow,
        mixologyTitle = json?.optString("mixologyTitle")?.trim()?.ifBlank { d.mixologyTitle } ?: d.mixologyTitle,
        mixologyImageUrl = parseSafeImageUrl(row.heroImageUrl) ?: parseSafeImageUrl(json?.optString("mixologyImageUrl")),
        mixologyHonors = honors,
        signaturesHeading = json?.optString("signaturesHeading")?.trim() ?: d.signaturesHeading,
        mixologyCta = row.ctaLabel.trim().ifBlank { d.mixologyCta }
    )
}

private fun parseIndustriesPageConfig(row: SitePageContent?): IndustriesPageConfig {
    val d = IndustriesPageConfig()
    if (row == null) return d
    val json = safeParseJson(row.bodyCopy)
    val parsedSectors = if (json != null && json.has("sectors")) {
        val arr = json.optJSONArray("sectors")
        buildList {
            if (arr != null) {
                for (i in 0 until arr.length()) {
                    val obj = arr.optJSONObject(i) ?: continue
                    val id = obj.optString("id").trim().ifBlank { "ind_custom_${i + 1}" }
                    val name = obj.optString("name").trim()
                    if (name.isEmpty()) continue
                    val imageKey = obj.optString("imageKey").trim().ifBlank { "palace_resort" }
                    add(
                        ManagedIndustrySector(
                            id = id,
                            name = name,
                            regions = obj.optString("regions").trim(),
                            overview = obj.optString("overview").trim(),
                            advisoryFocus = parseStringList(obj.optJSONArray("advisoryFocus")),
                            imageKey = imageKey,
                            imageRes = ServiceCatalogRepository.resolveDrawableForKey(imageKey),
                            imageUrl = parseSafeImageUrl(obj.optString("imageUrl")),
                            serviceType = parseServiceTypeOrDefault(
                                obj.optString("serviceType"),
                                ConsultationServiceType.HOSPITALITY_PRE_OPENING
                            )
                        )
                    )
                }
            }
        }
    } else {
        d.sectors
    }
    return IndustriesPageConfig(
        eyebrow = row.eyebrow.trim(),
        title = row.headline.trim().ifBlank { d.title },
        subtitle = row.subheadline.trim(),
        cardCtaLabel = json?.optString("cardCtaLabel")?.trim()?.ifBlank { d.cardCtaLabel } ?: d.cardCtaLabel,
        bottomCtaLabel = row.ctaLabel.trim(),
        sectors = parsedSectors
    )
}

private fun parseExpertisePageConfig(row: SitePageContent?): ExpertisePageConfig {
    val d = ExpertisePageConfig()
    if (row == null) return d
    val json = safeParseJson(row.bodyCopy)
    val parsedPillars = if (json != null && json.has("pillars")) {
        val arr = json.optJSONArray("pillars")
        buildList {
            if (arr != null) {
                for (i in 0 until arr.length()) {
                    val obj = arr.optJSONObject(i) ?: continue
                    val title = obj.optString("title").trim()
                    if (title.isEmpty()) continue
                    val id = obj.optString("id").trim().ifBlank { "exp_custom_${i + 1}" }
                    val code = obj.optString("code").trim().ifBlank { (i + 1).toString().padStart(2, '0') }
                    add(
                        ManagedExpertisePillar(
                            id = id,
                            code = code,
                            title = title,
                            headlineMetric = obj.optString("headlineMetric").trim(),
                            summary = obj.optString("summary").trim(),
                            capabilities = parseStringList(obj.optJSONArray("capabilities")),
                            serviceType = parseServiceTypeOrDefault(
                                obj.optString("serviceType"),
                                ConsultationServiceType.HOSPITALITY_PRE_OPENING
                            )
                        )
                    )
                }
            }
        }
    } else {
        d.pillars
    }
    val parsedSignatures = if (json != null && json.has("signatures")) {
        val arr = json.optJSONArray("signatures")
        buildList {
            if (arr != null) {
                for (i in 0 until arr.length()) {
                    val obj = arr.optJSONObject(i) ?: continue
                    val name = obj.optString("name").trim()
                    if (name.isEmpty()) continue
                    add(
                        MixologySignature(
                            id = obj.optString("id").trim().ifBlank { "sig_custom_${i + 1}" },
                            name = name,
                            inspiration = obj.optString("inspiration").trim(),
                            tastingNotes = obj.optString("tastingNotes").trim(),
                            glassAndGarnish = obj.optString("glassAndGarnish").trim()
                        )
                    )
                }
            }
        }
    } else {
        d.signatures
    }
    return ExpertisePageConfig(
        eyebrow = row.eyebrow.trim(),
        title = row.headline.trim().ifBlank { d.title },
        subtitle = row.subheadline.trim(),
        disciplineCtaLabel = json?.optString("disciplineCtaLabel")?.trim()?.ifBlank { d.disciplineCtaLabel } ?: d.disciplineCtaLabel,
        pillars = parsedPillars,
        showMixologyBenchmarks = json?.optBoolean("showMixologyBenchmarks", d.showMixologyBenchmarks) ?: d.showMixologyBenchmarks,
        benchmarksHeading = json?.optString("benchmarksHeading")?.trim() ?: d.benchmarksHeading,
        benchmarksImageUrl = parseSafeImageUrl(row.heroImageUrl) ?: parseSafeImageUrl(json?.optString("benchmarksImageUrl")),
        benchmarksCta = row.ctaLabel.trim().ifBlank { d.benchmarksCta },
        signatures = parsedSignatures
    )
}

private fun parsePortfolioPageConfig(row: SitePageContent?): PortfolioPageConfig {
    val d = PortfolioPageConfig()
    if (row == null) return d
    val json = safeParseJson(row.bodyCopy)
    val parsedFilters = json?.optJSONArray("filterGroups")?.let { arr ->
        val raw = parseStringList(arr)
        if (raw.isNotEmpty()) {
            if (raw.any { it.equals("All", ignoreCase = true) }) raw else listOf("All") + raw
        } else {
            null
        }
    }
    return PortfolioPageConfig(
        eyebrow = row.eyebrow.trim(),
        title = row.headline.trim().ifBlank { d.title },
        subtitle = row.subheadline.trim(),
        commissionCtaLabel = row.ctaLabel.trim().ifBlank { d.commissionCtaLabel },
        filterGroups = parsedFilters ?: d.filterGroups
    )
}

private fun parseCareersPageConfig(row: SitePageContent?): CareersPageConfig {
    val d = CareersPageConfig()
    if (row == null) return d
    val json = safeParseJson(row.bodyCopy)
    return CareersPageConfig(
        eyebrow = row.eyebrow.trim(),
        title = row.headline.trim().ifBlank { d.title },
        subtitle = row.subheadline.trim(),
        hubEyebrow = json?.optString("hubEyebrow")?.trim()?.ifBlank { d.hubEyebrow } ?: d.hubEyebrow,
        primaryCta = row.ctaLabel.trim().ifBlank { d.primaryCta },
        secondaryCta = json?.optString("secondaryCta")?.trim()?.ifBlank { d.secondaryCta } ?: d.secondaryCta,
        searchPlaceholder = json?.optString("searchPlaceholder")?.trim()?.ifBlank { d.searchPlaceholder } ?: d.searchPlaceholder
    )
}

private fun parseContactPageConfig(row: SitePageContent?): ContactPageConfig {
    val d = ContactPageConfig()
    if (row == null) return d
    val json = safeParseJson(row.bodyCopy)
    val parsedRegions = json?.optJSONArray("regions")?.let { arr ->
        buildList {
            for (i in 0 until arr.length()) {
                val obj = arr.optJSONObject(i) ?: continue
                val r = obj.optString("region").trim()
                val det = obj.optString("detail").trim()
                if (r.isNotEmpty() || det.isNotEmpty()) add(r to det)
            }
        }
    }
    return ContactPageConfig(
        coverageHeading = row.eyebrow.trim().ifBlank { d.coverageHeading },
        regions = parsedRegions ?: d.regions
    )
}
