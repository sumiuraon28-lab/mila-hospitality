package com.example.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.CaseStudy
import com.example.data.ConsultancyService
import com.example.data.ContactDetails
import com.example.data.DivisionsSection
import com.example.data.HomeFrontEndConfig
import com.example.data.HomeHeroContent
import com.example.data.HospitalityRole
import com.example.data.InnerPagesCmsConfig
import com.example.data.MilaCatalog
import com.example.data.PromoBanner
import com.example.data.PublicCmsRepository
import com.example.data.ServiceCatalogRepository
import com.example.data.SitePageContent
import com.example.data.SupabaseDatabaseClient
import com.example.data.Testimonial
import com.example.data.TrackRecordSection
import com.example.data.isBusinessDivision
import com.example.data.isContactDetails
import com.example.data.isCustomHomeSection
import com.example.data.isDivisionConfig
import com.example.data.isHomeBlock
import com.example.data.isHomeHero
import com.example.data.isInnerPageConfig
import com.example.data.isPromoBanner
import com.example.data.isTrackMetric
import com.example.data.isTrackRecordConfig
import com.example.data.parseDivisionsSection
import com.example.data.parseHomeFrontEndConfig
import com.example.data.parseInnerPagesCmsConfig
import com.example.data.toContactDetails
import com.example.data.toHomeHeroContent
import com.example.data.toImpactMetric
import com.example.data.toPromoBanner
import com.example.data.trackMetricSortKey
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flowOf
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import org.json.JSONObject

data class PublicPlatformStatus(
    val maintenanceMode: Boolean = false,
    val allowClientRegistrations: Boolean = true,
    val allowCandidateRegistrations: Boolean = true,
    val supportEmail: String = "info@milahospitalityconsultant.in",
    val officeRegions: String = "",
    val festivalMode: String = "AUTO",
    val festivalCustomHeadline: String = "",
    val festivalCustomMessage: String = ""
)

class ServiceCatalogViewModel(
    repository: ServiceCatalogRepository? = null,
    publicCmsRepository: PublicCmsRepository? = null,
    private val supabaseDb: SupabaseDatabaseClient = SupabaseDatabaseClient()
) : ViewModel() {

    private val _supabaseServices = MutableStateFlow<List<ConsultancyService>>(emptyList())
    private val _hasLoadedSupabaseServices = MutableStateFlow(false)
    private val _supabaseVacancies = MutableStateFlow<List<HospitalityRole>>(emptyList())
    private val _hasLoadedSupabaseVacancies = MutableStateFlow(false)
    private val _isRefreshingVacancies = MutableStateFlow(false)
    val isRefreshingVacancies: StateFlow<Boolean> = _isRefreshingVacancies.asStateFlow()
    private val _supabasePortfolio = MutableStateFlow<List<CaseStudy>>(emptyList())
    private val _hasLoadedSupabasePortfolio = MutableStateFlow(false)
    private val _supabaseTestimonials = MutableStateFlow<List<Testimonial>>(emptyList())
    private val _hasLoadedSupabaseTestimonials = MutableStateFlow(false)
    private val _websiteContent = MutableStateFlow<List<SitePageContent>>(emptyList())
    val websiteContent: StateFlow<List<SitePageContent>> = _websiteContent.asStateFlow()
    private val _promoBanners = MutableStateFlow<List<PromoBanner>>(emptyList())
    val promoBanners: StateFlow<List<PromoBanner>> = _promoBanners.asStateFlow()
    private val _contactDetails = MutableStateFlow(ContactDetails())
    val contactDetails: StateFlow<ContactDetails> = _contactDetails.asStateFlow()
    private val _homeHero = MutableStateFlow(HomeHeroContent())
    val homeHero: StateFlow<HomeHeroContent> = _homeHero.asStateFlow()
    private val _divisionsSection = MutableStateFlow(DivisionsSection())
    val divisionsSection: StateFlow<DivisionsSection> = _divisionsSection.asStateFlow()
    private val _trackRecord = MutableStateFlow(TrackRecordSection())
    val trackRecord: StateFlow<TrackRecordSection> = _trackRecord.asStateFlow()
    private val _homeFrontEnd = MutableStateFlow(HomeFrontEndConfig())
    val homeFrontEnd: StateFlow<HomeFrontEndConfig> = _homeFrontEnd.asStateFlow()
    private val _innerPages = MutableStateFlow(InnerPagesCmsConfig())
    val innerPages: StateFlow<InnerPagesCmsConfig> = _innerPages.asStateFlow()
    private val _platformStatus = MutableStateFlow(PublicPlatformStatus())
    val platformStatus: StateFlow<PublicPlatformStatus> = _platformStatus.asStateFlow()
    private val shownAutoPopupIds = mutableSetOf<String>()

    private var lastServicesFetchMs = 0L
    private var lastVacanciesFetchMs = 0L
    private var lastPortfolioFetchMs = 0L
    private var lastTestimonialsFetchMs = 0L
    private var lastWebsiteContentFetchMs = 0L

    private var servicesJob: kotlinx.coroutines.Job? = null
    private var vacanciesJob: kotlinx.coroutines.Job? = null
    private var portfolioJob: kotlinx.coroutines.Job? = null
    private var testimonialsJob: kotlinx.coroutines.Job? = null
    private var websiteContentJob: kotlinx.coroutines.Job? = null

    init {
        refreshSupabasePublicCatalog(force = true)
    }

    fun shouldShowAutoPopup(bannerId: String): Boolean =
        bannerId.isNotBlank() && !shownAutoPopupIds.contains(bannerId)

    fun markAutoPopupShown(bannerId: String) {
        if (bannerId.isNotBlank()) {
            shownAutoPopupIds.add(bannerId)
        }
    }

    private fun isFresh(lastFetchMs: Long): Boolean =
        lastFetchMs > 0L && (System.currentTimeMillis() - lastFetchMs) < CATALOG_CACHE_TTL_MS

    /**
     * Refreshes public catalog data only when the 5-minute freshness window has expired,
     * preventing duplicate multi-megabyte Supabase egress bursts on app resume or tab switches.
     */
    fun refreshIfStale() {
        refreshSupabasePublicCatalog(force = false)
    }

    fun refreshSupabasePublicCatalog(force: Boolean = false) {
        if (!supabaseDb.isConfigured()) return
        refreshServices(force = force)
        refreshVacancies(force = force)
        refreshPortfolio(force = force)
        refreshTestimonials(force = force)
        refreshWebsiteContent(force = force)
    }

    private fun applyWebsiteContent(list: List<SitePageContent>) {
        val statusRow = list.firstOrNull { it.pageKey.equals("platform_status_config", ignoreCase = true) }
        if (statusRow != null) {
            val parsedStatus = runCatching {
                val json = JSONObject(statusRow.bodyCopy)
                PublicPlatformStatus(
                    maintenanceMode = json.optBoolean("maintenance_mode", statusRow.eyebrow.equals("MAINTENANCE", ignoreCase = true)),
                    allowClientRegistrations = json.optBoolean("allow_client_registrations", true),
                    allowCandidateRegistrations = json.optBoolean("allow_candidate_registrations", true),
                    supportEmail = json.optString("support_email").ifBlank { statusRow.subheadline.ifBlank { "info@milahospitalityconsultant.in" } },
                    officeRegions = json.optString("office_regions"),
                    festivalMode = json.optString("festival_mode").ifBlank { "AUTO" },
                    festivalCustomHeadline = json.optString("festival_custom_headline"),
                    festivalCustomMessage = json.optString("festival_custom_message")
                )
            }.getOrElse {
                PublicPlatformStatus(
                    maintenanceMode = statusRow.eyebrow.equals("MAINTENANCE", ignoreCase = true),
                    supportEmail = statusRow.subheadline.ifBlank { "info@milahospitalityconsultant.in" }
                )
            }
            _platformStatus.value = parsedStatus
        } else {
            _platformStatus.value = PublicPlatformStatus()
        }

        _websiteContent.value = list.filterNot {
            it.pageKey.equals("platform_status_config", ignoreCase = true) ||
                it.isPromoBanner() || it.isContactDetails() || it.isHomeHero() || it.isBusinessDivision() || it.isDivisionConfig() || it.isTrackMetric() || it.isTrackRecordConfig() || it.isHomeBlock() || it.isCustomHomeSection() || it.isInnerPageConfig()
        }
        _promoBanners.value = list.filter { it.isPromoBanner() }.map { it.toPromoBanner() }
        list.firstOrNull { it.isContactDetails() }?.let { _contactDetails.value = it.toContactDetails() }
        list.firstOrNull { it.isHomeHero() }?.let { _homeHero.value = it.toHomeHeroContent() }
        val hasManagedDivisions = list.any { it.isDivisionConfig() || it.isBusinessDivision() }
        if (hasManagedDivisions) {
            _divisionsSection.value = parseDivisionsSection(list)
        } else {
            _divisionsSection.value = DivisionsSection()
        }
        val hasManagedTrackRecord = list.any { it.isTrackRecordConfig() || it.isTrackMetric() }
        if (hasManagedTrackRecord) {
            val defaults = TrackRecordSection()
            val config = list.firstOrNull { it.isTrackRecordConfig() }
            val metrics = list
                .filter { it.isTrackMetric() }
                .sortedBy { it.trackMetricSortKey() }
                .map { it.toImpactMetric() }
            _trackRecord.value = TrackRecordSection(
                eyebrow = config?.eyebrow?.trim()?.takeIf { it.isNotBlank() } ?: defaults.eyebrow,
                title = config?.headline?.trim()?.takeIf { it.isNotBlank() } ?: defaults.title,
                subtitle = config?.subheadline?.trim()?.takeIf { it.isNotBlank() } ?: defaults.subtitle,
                metrics = metrics
            )
        } else {
            _trackRecord.value = TrackRecordSection()
        }
        val hasManagedFrontEnd = list.any { it.isHomeBlock() || it.isCustomHomeSection() }
        if (hasManagedFrontEnd) {
            _homeFrontEnd.value = parseHomeFrontEndConfig(list)
        } else {
            _homeFrontEnd.value = HomeFrontEndConfig()
        }
        _innerPages.value = parseInnerPagesCmsConfig(list)
    }

    fun refreshWebsiteContent(force: Boolean = false) {
        if (!supabaseDb.isConfigured()) return
        if (!force && isFresh(lastWebsiteContentFetchMs)) return
        if (websiteContentJob?.isActive == true) return
        websiteContentJob = viewModelScope.launch {
            supabaseDb.fetchPublishedWebsiteContent().onSuccess { list ->
                applyWebsiteContent(list)
                lastWebsiteContentFetchMs = System.currentTimeMillis()
            }
        }
    }

    fun refreshServices(force: Boolean = false) {
        if (!supabaseDb.isConfigured()) return
        if (!force && isFresh(lastServicesFetchMs)) return
        if (servicesJob?.isActive == true) return
        servicesJob = viewModelScope.launch {
            supabaseDb.fetchPublishedServices().onSuccess {
                _supabaseServices.value = it
                _hasLoadedSupabaseServices.value = true
                lastServicesFetchMs = System.currentTimeMillis()
            }
        }
    }

    fun refreshPortfolio(force: Boolean = false) {
        if (!supabaseDb.isConfigured()) return
        if (!force && isFresh(lastPortfolioFetchMs)) return
        if (portfolioJob?.isActive == true) return
        portfolioJob = viewModelScope.launch {
            supabaseDb.fetchPublishedPortfolio().onSuccess {
                _supabasePortfolio.value = it
                _hasLoadedSupabasePortfolio.value = true
                lastPortfolioFetchMs = System.currentTimeMillis()
            }
        }
    }

    fun refreshBanners(force: Boolean = false) = refreshWebsiteContent(force = force)

    fun refreshContactDetails(force: Boolean = false) = refreshWebsiteContent(force = force)

    fun refreshHomeHero(force: Boolean = false) = refreshWebsiteContent(force = force)

    fun refreshDivisions(force: Boolean = false) = refreshWebsiteContent(force = force)

    fun refreshTrackRecord(force: Boolean = false) = refreshWebsiteContent(force = force)

    fun refreshHomeFrontEnd(force: Boolean = false) = refreshWebsiteContent(force = force)

    fun refreshInnerPages(force: Boolean = false) = refreshWebsiteContent(force = force)

    fun refreshVacancies(force: Boolean = false) {
        if (!supabaseDb.isConfigured()) return
        if (!force && isFresh(lastVacanciesFetchMs)) return
        if (vacanciesJob?.isActive == true) return
        vacanciesJob = viewModelScope.launch {
            _isRefreshingVacancies.value = true
            supabaseDb.fetchPublishedVacancies().onSuccess {
                _supabaseVacancies.value = it
                _hasLoadedSupabaseVacancies.value = true
                lastVacanciesFetchMs = System.currentTimeMillis()
            }
            _isRefreshingVacancies.value = false
        }
    }

    fun refreshTestimonials(force: Boolean = false) {
        if (!supabaseDb.isConfigured()) return
        if (!force && isFresh(lastTestimonialsFetchMs)) return
        if (testimonialsJob?.isActive == true) return
        testimonialsJob = viewModelScope.launch {
            supabaseDb.fetchPublishedTestimonials().onSuccess {
                _supabaseTestimonials.value = it
                _hasLoadedSupabaseTestimonials.value = true
                lastTestimonialsFetchMs = System.currentTimeMillis()
            }
        }
    }

    companion object {
        private const val CATALOG_CACHE_TTL_MS = 5 * 60 * 1000L
    }

    suspend fun submitClientReview(
        accessToken: String,
        userId: String,
        reviewerName: String,
        reviewerEmail: String,
        engagementContext: String,
        rating: Int,
        quote: String
    ): Result<Unit> {
        val result = supabaseDb.submitClientReview(
            accessToken = accessToken,
            userId = userId,
            reviewerName = reviewerName,
            reviewerEmail = reviewerEmail,
            engagementContext = engagementContext,
            rating = rating,
            quote = quote
        )
        if (result.isSuccess) {
            supabaseDb.fetchPublishedTestimonials().onSuccess {
                _supabaseTestimonials.value = it
                _hasLoadedSupabaseTestimonials.value = true
            }
        }
        return result
    }

    val services: StateFlow<List<ConsultancyService>> = combine(
        repository?.observePublishedServices() ?: flowOf(MilaCatalog.services),
        _supabaseServices,
        _hasLoadedSupabaseServices
    ) { firestoreList, supabaseList, hasLoadedSupabase ->
        if (hasLoadedSupabase) supabaseList else firestoreList
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = MilaCatalog.services
    )

    val vacancies: StateFlow<List<HospitalityRole>> = combine(
        publicCmsRepository?.observePublishedVacancies() ?: flowOf(MilaCatalog.openRoles),
        _supabaseVacancies,
        _hasLoadedSupabaseVacancies
    ) { firestoreList, supabaseList, hasLoadedSupabase ->
        if (hasLoadedSupabase) supabaseList else firestoreList
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = MilaCatalog.openRoles
    )

    val portfolio: StateFlow<List<CaseStudy>> = combine(
        publicCmsRepository?.observePublishedPortfolio() ?: flowOf(MilaCatalog.caseStudies),
        _supabasePortfolio,
        _hasLoadedSupabasePortfolio
    ) { firestoreList, supabaseList, hasLoadedSupabase ->
        if (hasLoadedSupabase) supabaseList else firestoreList
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = MilaCatalog.caseStudies
    )

    val testimonials: StateFlow<List<Testimonial>> = combine(
        publicCmsRepository?.observePublishedTestimonials() ?: flowOf(MilaCatalog.testimonials),
        _supabaseTestimonials,
        _hasLoadedSupabaseTestimonials
    ) { firestoreList, supabaseList, hasLoadedSupabase ->
        if (hasLoadedSupabase) supabaseList else firestoreList
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = MilaCatalog.testimonials
    )
}
