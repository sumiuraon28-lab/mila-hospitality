(() => {
  "use strict";

  const SHARED_PUBLIC_ENDPOINT_KEY = "mila_admin_public_endpoint_v1";
  const PENDING_GOOGLE_PROFILE_KEY = "mila_pending_google_profile_v1";
  const QUICK_MEMBER_PROFILE_KEY = "mila_ios_quick_member_v1";
  const SESSION_DB_NAME = "mila_ios_session_db_v1";
  const SESSION_STORE = "session";
  const SESSION_KEY = "active";

  const BLOCKED_FAKE_MOBILES = new Set([
    "1234567890",
    "0123456789",
    "9876543210",
    "6789012345",
    "7890123456",
    "8901234567",
    "9012345678"
  ]);

  function validateFullName(raw) {
    const cleaned = String(raw || "").trim().replace(/\s+/g, " ");
    const letters = (cleaned.match(/[a-zA-Z]/g) || []).length;
    return cleaned.length >= 2 && letters >= 2 ? cleaned : null;
  }

  function validateStrict10DigitMobile(raw) {
    const digits = String(raw || "").replace(/\D/g, "");
    let local10 = "";
    if (digits.length === 10) local10 = digits;
    else if (digits.length === 12 && digits.startsWith("91")) local10 = digits.slice(2);
    else if (digits.length === 11 && digits.startsWith("0")) local10 = digits.slice(1);
    else return null;
    if (local10.length !== 10) return null;
    if (!/^[6-9]\d{9}$/.test(local10)) return null;
    if (new Set(local10.split("")).size <= 1) return null;
    if (BLOCKED_FAKE_MOBILES.has(local10)) return null;
    return "+91" + local10;
  }

  function savePendingGoogleProfile(fullName, normalizedMobile) {
    try {
      window.localStorage.setItem(
        PENDING_GOOGLE_PROFILE_KEY,
        JSON.stringify({ fullName, mobileNumber: normalizedMobile, ts: Date.now() })
      );
    } catch {
      // ignore
    }
  }

  function loadPendingGoogleProfile() {
    try {
      const raw = JSON.parse(window.localStorage.getItem(PENDING_GOOGLE_PROFILE_KEY) || "null");
      if (!raw) return null;
      const name = validateFullName(raw.fullName);
      const mobile = validateStrict10DigitMobile(raw.mobileNumber);
      if (name && mobile) return { fullName: name, mobileNumber: mobile };
    } catch {
      // ignore
    }
    return null;
  }

  function clearPendingGoogleProfile() {
    try {
      window.localStorage.removeItem(PENDING_GOOGLE_PROFILE_KEY);
    } catch {
      // ignore
    }
  }

  function saveQuickMemberProfile(fullName, normalizedMobile) {
    try {
      window.localStorage.setItem(
        QUICK_MEMBER_PROFILE_KEY,
        JSON.stringify({ fullName, mobileNumber: normalizedMobile, ts: Date.now() })
      );
    } catch {
      // ignore
    }
  }

  function loadQuickMemberProfile() {
    try {
      const raw = JSON.parse(window.localStorage.getItem(QUICK_MEMBER_PROFILE_KEY) || "null");
      if (!raw) return null;
      const name = validateFullName(raw.fullName);
      const mobile = validateStrict10DigitMobile(raw.mobileNumber);
      if (name && mobile) return { fullName: name, mobileNumber: mobile };
    } catch {
      // ignore
    }
    return null;
  }

  function clearQuickMemberProfile() {
    try {
      window.localStorage.removeItem(QUICK_MEMBER_PROFILE_KEY);
    } catch {
      // ignore
    }
  }

  function openPartnerWhatsApp(messageText) {
    const rawPhone = (state && state.data && state.data.contact && state.data.contact.phone) || DEFAULT_CONTACT.phone;
    const digits = String(rawPhone || "+919187942421").replace(/\D/g, "") || "919187942421";
    const url = "https://wa.me/" + digits + "?text=" + encodeURIComponent(messageText);
    window.open(url, "_blank", "noopener");
  }

  function isSecretKey(raw) {
    const k = String(raw || "").trim();
    if (!k) return false;
    if (k.startsWith("sb_secret_")) return true;
    const parts = k.split(".");
    if (parts.length === 3 && parts[0].startsWith("eyJ")) {
      try {
        const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const payload = JSON.parse(atob(b64));
        if (payload && payload.role === "service_role") return true;
      } catch {
        // ignore
      }
    }
    return false;
  }

  function isValidHttpsUrl(raw) {
    try {
      const u = new URL(String(raw || "").trim());
      return u.protocol === "https:" && Boolean(u.hostname);
    } catch {
      return false;
    }
  }

  function isSafeImageSrc(raw) {
    const val = String(raw || "").trim();
    if (!val) return false;
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(val)) return true;
    return isValidHttpsUrl(val);
  }

  function loadPublicConfig() {
    const injected = window.MILA_IOS_CONFIG || {};
    let url = String(injected.supabaseUrl || "").trim().replace(/\/+$/, "");
    let key = String(injected.supabaseAnonKey || "").trim();
    if (!url || !key || isSecretKey(key)) {
      try {
        const saved = JSON.parse(window.localStorage.getItem(SHARED_PUBLIC_ENDPOINT_KEY) || "null");
        if (saved && isValidHttpsUrl(saved.url) && saved.key && !isSecretKey(saved.key)) {
          url = String(saved.url).trim().replace(/\/+$/, "");
          key = String(saved.key).trim();
        }
      } catch {
        // ignore
      }
    }
    return {
      supabaseUrl: isValidHttpsUrl(url) ? url : "",
      supabaseAnonKey: key && !isSecretKey(key) ? key : ""
    };
  }

  // IndexedDB store for rotating Supabase refresh token only (access token stays strictly in memory)
  function openSessionDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") {
        reject(new Error("IndexedDB unavailable"));
        return;
      }
      const req = indexedDB.open(SESSION_DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(SESSION_STORE)) {
          req.result.createObjectStore(SESSION_STORE, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function readSavedSession() {
    try {
      const db = await openSessionDb();
      return await new Promise((resolve) => {
        const tx = db.transaction(SESSION_STORE, "readonly");
        const req = tx.objectStore(SESSION_STORE).get(SESSION_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  }

  async function writeSavedSession(patch) {
    try {
      const existing = (await readSavedSession()) || { id: SESSION_KEY };
      const next = Object.assign({}, existing, patch, { id: SESSION_KEY, updatedAt: Date.now() });
      if (!next.refreshToken) return;
      const db = await openSessionDb();
      await new Promise((resolve) => {
        const tx = db.transaction(SESSION_STORE, "readwrite");
        tx.objectStore(SESSION_STORE).put(next);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // ignore
    }
  }

  async function clearSavedSession() {
    try {
      const db = await openSessionDb();
      await new Promise((resolve) => {
        const tx = db.transaction(SESSION_STORE, "readwrite");
        tx.objectStore(SESSION_STORE).delete(SESSION_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // ignore
    }
  }

  const DEFAULT_CONTACT = {
    email: "info@milahospitalityconsultant.in",
    phone: "+919187942421",
    responseWindow: "Partner Response Window: Within 1 Business Day (IST)",
    deskNote: "Reach our partner desk directly by phone or email for consultancy mandates, pre-opening advisory, or talent partnerships."
  };

  const HOSPITALITY_DEPARTMENTS = [
    { code: "HOSTESS", label: "Hostess" },
    { code: "GRE", label: "GRE" },
    { code: "BARTENDER", label: "Bartender" },
    { code: "HOUSEKEEPING_WELLNESS", label: "Housekeeping" },
    { code: "DRIVER", label: "Driver" },
    { code: "STORE_KEEPER", label: "Store Keeper" },
    { code: "STORE_MANAGER", label: "Store Manager" },
    { code: "MAINTENANCE", label: "Maintenance" },
    { code: "FNB_SERVICE", label: "F&B Service" },
    { code: "CULINARY", label: "Culinary & Pastry" },
    { code: "MIXOLOGY", label: "Bar & Mixology" },
    { code: "ROOMS", label: "Front Office & Rooms" },
    { code: "EXECUTIVE", label: "Executive & GM" },
    { code: "PRE_OPENING", label: "Pre-Opening & Projects" },
    { code: "SALES_MARKETING", label: "Sales & Marketing" }
  ];

  function buildDepartmentChips(initialCode, onSelect, options) {
    const includeCustom = Boolean(options && options.includeCustom);
    const allDepts = includeCustom
      ? HOSPITALITY_DEPARTMENTS.concat([{ code: "CUSTOM", label: "Other (Write Own)" }])
      : HOSPITALITY_DEPARTMENTS;
    let selectedCode = initialCode || allDepts[0].code;
    const wrap = el("div", { style: "display:flex;flex-wrap:wrap;gap:8px;" });
    function render() {
      clearNode(wrap);
      allDepts.forEach((dept) => {
        const isActive = dept.code === selectedCode;
        wrap.appendChild(
          el("button", {
            type: "button",
            className: "chip" + (isActive ? " active" : ""),
            text: dept.label,
            onClick: () => {
              selectedCode = dept.code;
              render();
              onSelect(dept);
            }
          })
        );
      });
    }
    render();
    return {
      node: wrap,
      getSelected: () => allDepts.find((d) => d.code === selectedCode) || allDepts[0]
    };
  }

  const DEFAULT_SERVICES = [
    {
      id: "pre-opening",
      slug: "hospitality-pre-opening-consultancy",
      sort_order: 1,
      service_type: "HOSPITALITY_PRE_OPENING",
      division_name: "MILA Consultancy",
      title: "Hospitality Pre-Opening Consultancy",
      subtitle: "Turnkey Critical Path & Opening Governance",
      summary: "Complete pre-opening orchestration for luxury hotels, heritage properties, and destination resorts across India.",
      detailed_description: "Drawing on 30+ hospitality pre-opening mandates across India, MILA stewards every phase from architectural handover and OS&E procurement to staffing, trial runs, and commercial launch.",
      services_included: ["Master pre-opening critical path & budget control", "OS&E / FF&E specification & vendor audits", "Departmental SOP creation & dry-run commissioning"],
      owner_benefits: ["Eliminate costly launch delays and CAPEX overruns", "Achieve brand-standard guest readiness from Day 1"],
      deliverables: ["Master Pre-Opening Critical Path Tracker", "Complete Departmental SOP & Quality Manual", "Opening Readiness & Trial-Run Audit Report"],
      typical_timeline: "4 – 12 Months"
    },
    {
      id: "restaurant-cafe",
      slug: "restaurant-cafe-development",
      sort_order: 2,
      service_type: "RESTAURANT_CAFE_DEVELOPMENT",
      division_name: "MILA Consultancy",
      title: "Restaurant and Café Development",
      subtitle: "Culinary Architecture, Kitchen Flow & Launch",
      summary: "Commercial restaurant, specialty coffee, and dining setups built for repeatable margins and guest retention.",
      detailed_description: "Across 20+ café and restaurant setups, MILA bridges culinary creativity with back-of-house ergonomics, recipe costing, vendor sourcing, and launch execution.",
      services_included: ["Kitchen & café bar ergonomic workflow planning", "Recipe standardization & food-cost engineering", "Vendor onboarding & opening brigade training"],
      owner_benefits: ["Disciplined food-cost ratios from opening month", "Faster table turns without compromising luxury service"],
      deliverables: ["BOH & FOH Space Allocation Blueprint", "Standardized Recipe & Margin Matrix", "Launch Playbook & Opening Checklist"],
      typical_timeline: "2 – 6 Months"
    },
    {
      id: "bar-beverage",
      slug: "bar-beverage-consultancy",
      sort_order: 3,
      service_type: "BAR_BEVERAGE_CONSULTANCY",
      division_name: "MILA Academy & Expertise",
      title: "Bar and Beverage Consultancy",
      subtitle: "Award-Winning Three-Time Champion Mixology",
      summary: "Signature craft cocktail programs, ergonomic speed-bar design, and high-margin beverage curation.",
      detailed_description: "Led by our three-time champion mixologist, MILA designs bespoke beverage identities, zero-waste prep laboratories, glassware standards, and profitable pour-cost controls.",
      services_included: ["Signature cocktail & zero-proof menu engineering", "Speed-bar station design & ice program setup", "Pour-cost control, inventory & bartender mastery"],
      owner_benefits: ["Higher beverage check averages and repeat destination traffic", "Consistent execution across shifts with reduced wastage"],
      deliverables: ["Signature Beverage Bible & Spec Cards", "Ergonomic Bar Station Layout Plan", "Beverage Costing & Inventory SOPs"],
      typical_timeline: "6 – 12 Weeks"
    }
  ];

  const IMPACT_METRICS = [
    { figure: "15+", label: "Years Experience", detail: "Indian & International Hospitality" },
    { figure: "30+", label: "Pre-Opening Projects", detail: "Hotels, Resorts & Heritage Properties" },
    { figure: "20+", label: "Café & Restaurant Setups", detail: "Fine Dining, Roasteries & Lounges" },
    { figure: "3×", label: "Champion Mixologist", detail: "Award-Winning Beverage Specialist" }
  ];

  const DIVISIONS = [
    { code: "01", name: "MILA Consultancy", tagline: "Pre-Openings, Café Setups & Turnkey Advisory", desc: "End-to-end advisory for hotel pre-openings, restaurant launches, SOP architecture, and operational profitability.", tab: "services" },
    { code: "02", name: "MILA Talent", tagline: "Executive Search & Hospitality Recruitment", desc: "Connecting Indian hotels, luxury resorts, and dining groups with vetted General Managers, Chefs, and Mixologists.", tab: "careers" },
    { code: "03", name: "MILA Academy & Expertise", tagline: "Specialist Mixology, Training & Service Mastery", desc: "Led by a three-time champion mixologist delivering signature beverage curation and luxury service academies.", tab: "services" }
  ];

  const SERVICE_REGIONS = [
    ["Mumbai & Western India", "Luxury urban hotels, fine dining, craft cocktail lounges, and café launches."],
    ["New Delhi & NCR", "Upper-upscale hospitality advisory, diplomatic banqueting, and executive search."],
    ["Bengaluru & South India", "Specialty coffee concepts, roasteries, business hotels, and multi-unit F&B."],
    ["Rajasthan, Goa & Leisure Corridors", "Heritage resort pre-openings, destination retreats, and seasonal brigades."]
  ];

  const DEFAULT_HOME_HERO = {
    badge: "PRE-OPENINGS • SOPS • HIRING",
    headline: "Elevating Standards Across Hospitality",
    description: "Complete pre-opening guidance, kitchen & café setups, operational SOPs, staff training, and hospitality recruitment across India."
  };

  const DEFAULT_TRACK_RECORD = {
    eyebrow: "Experience & Track Record",
    title: "15+ Years in Indian Hospitality",
    subtitle: "Proven pre-opening governance, commercial restaurant launches, and specialist beverage leadership."
  };

  const DEFAULT_DIVISIONS_HEADING = {
    showHeading: true,
    eyebrow: "Core Business Divisions",
    title: "Consultancy, Talent & Academy",
    subtitle: "Select a division to explore specialized advisory services, hospitality careers, or training programs."
  };

  const DEFAULT_HOME_FRONTEND = {
    reviews: {
      visible: true,
      eyebrow: "Partner Perspectives",
      title: "Voices of Trust",
      subtitle: "Feedback from hospitality owners and operations leaders across our India engagements.",
      ctaLabel: "Write a Review"
    },
    contact: {
      visible: true,
      eyebrow: "CONTACT & REGIONAL COVERAGE",
      title: "Partner With MILA Across India",
      body: "Mumbai & West • New Delhi NCR • Bengaluru & South • Rajasthan & Goa",
      ctaLabel: "Contact Us"
    },
    intro: {
      visible: true,
      eyebrow: "MILA HOSPITALITY CONSULTANT",
      title: "International Consulting Standards Tailored for Indian Hospitality",
      body: "Built on 15+ years of operational leadership, MILA partners with hotel owners, heritage palace trusts, restaurateurs, and hospitality leaders across three focused divisions: MILA Consultancy, MILA Talent, and MILA Academy & Expertise.",
      ctaLabel: "Discover About Us",
      tab: "services"
    },
    mixology: {
      visible: true,
      eyebrow: "AWARD-WINNING THREE-TIME CHAMPION MIXOLOGIST",
      title: "Specialist Mixology & Beverage Lab",
      body: "Bespoke cocktail programs, ergonomic speed-bar engineering, zero-waste botanical prep workflows, and hands-on bar-team mastery.",
      ctaLabel: "Explore MILA Academy & Expertise",
      imageUrl: "./mixology-bar.jpg",
      tab: "services"
    },
    customSections: []
  };

  const DEFAULT_INNER_PAGES = {
    about: {
      eyebrow: "About Us • MILA Hospitality Consultant",
      title: "Elevating Standards Across Hospitality",
      subtitle: "A serious business platform serving the Indian hospitality industry across luxury pre-openings, café & restaurant setups, executive recruitment, and specialist mixology.",
      heroImageUrl: "./hero-hotel.jpg",
      showBanner: true,
      bannerBadge: "Three-Time Champion Mixologist",
      bannerTitle: "Three Integrated Divisions Under One Advisory Standard",
      bannerBody: "With 15+ years of hospitality industry experience, 30+ pre-opening projects, and 20+ café and restaurant setups, MILA unites MILA Consultancy, MILA Talent, and MILA Academy & Expertise.",
      charterEyebrow: "Our Charter",
      charterTitle: "How We Partner With Owners",
      principles: [
        { title: "Owner-Centric Commercial Rigor", desc: "Every concept, staffing structure, and menu decision is aligned with sustainable revenue and margin discipline." },
        { title: "Pre-Opening Discipline", desc: "Structured critical-path timelines, OS&E advisory, and live service rehearsals before welcoming the first guest." },
        { title: "Specialist Mixology Pedigree", desc: "Guided by an award-winning three-time champion mixologist uniting beverage theatre with strict pour-cost controls." },
        { title: "Dedicated Hospitality Recruitment", desc: "Competency-assessed executive search and pre-opening talent mobilization across India." }
      ],
      coverageHeading: "PAN-INDIA HOSPITALITY COVERAGE",
      regions: SERVICE_REGIONS.map(([region, detail]) => ({ region, detail })),
      primaryCta: "Contact Us",
      secondaryCta: "MILA Academy"
    },
    services: {
      eyebrow: "MILA Consultancy • Complete Service Catalogue",
      title: "Specialized Hospitality Practices",
      subtitle: "Select any practice to view scope, owner benefits, deliverables, or submit an enquiry.",
      showMixologySection: true,
      mixologyEyebrow: "SPECIALIST MIXOLOGY LEADERSHIP",
      mixologyTitle: "Three-Time Champion Mixologist",
      mixologyImageUrl: "./mixology-bar.jpg",
      mixologyHonors: [
        "Award-winning three-time champion mixologist leadership",
        "Botanical infusion, clarification & zero-waste bar lab expertise",
        "20+ café, restaurant & bar beverage programs architected across India"
      ],
      signaturesHeading: "SIGNATURE INDIAN BOTANICAL BENCHMARKS",
      mixologyCta: "Enquire About Bar & Beverage Consultancy"
    },
    industries: {
      eyebrow: "Industries We Serve",
      title: "Sector-Specific Hospitality Mastery",
      subtitle: "Tailored operational playbooks for India's luxury hotels, heritage resorts, fine dining rooms, and specialty café groups.",
      cardCtaLabel: "Request Sector Advisory",
      bottomCtaLabel: "Explore Our Portfolio",
      sectors: [
        {
          id: "ind_luxury_hotels",
          name: "Luxury Hotels & Heritage Resorts",
          regions: "Rajasthan • Mumbai • New Delhi NCR",
          overview: "Pre-opening governance, fine-dining choreography, and executive leadership search for flagship urban hotels and heritage properties.",
          advisoryFocus: ["Turnkey pre-opening critical path & taskforce", "Luxury front-office, housekeeping & F&B SOPs", "General Manager & HOD executive placement"],
          imageUrl: "./hero-hotel.jpg",
          serviceType: "HOSPITALITY_PRE_OPENING"
        },
        {
          id: "ind_coastal_resorts",
          name: "Boutique & Destination Wellness Retreats",
          regions: "Goa • Kerala • Hill & Coastal Destinations",
          overview: "Destination positioning, seasonal staffing frameworks, holistic dining concepts, and high-touch villa operations.",
          advisoryFocus: ["Seasonal yield & guest journey calibration", "Botanical beverage & wellness dining curation", "Pre-opening Rooms & Operations recruitment"],
          imageUrl: "./hero-hotel.jpg",
          serviceType: "HOSPITALITY_PRE_OPENING"
        },
        {
          id: "ind_fine_dining",
          name: "Fine-Dining Restaurants & Cocktail Lounges",
          regions: "Mumbai • New Delhi NCR • Bengaluru • Hyderabad",
          overview: "High-margin restaurant and bar concepts featuring champion-level mixology, cellar curation, and disciplined kitchen workflows.",
          advisoryFocus: ["Bar station ergonomics & signature cocktail programs", "Menu engineering & beverage cost controls", "Executive Chef & Head Mixologist placement"],
          imageUrl: "./mixology-bar.jpg",
          serviceType: "BAR_BEVERAGE_CONSULTANCY"
        },
        {
          id: "ind_cafes_roasteries",
          name: "Specialty Cafés, Roasteries & Bakeries",
          regions: "Mumbai • Pune • Bengaluru • Metro High-Streets",
          overview: "20+ café and all-day dining launches engineered for high daily throughput, espresso consistency, and scalable multi-unit SOPs.",
          advisoryFocus: ["Espresso bar layout & beverage workflow design", "Central kitchen & bakery par-level systems", "Multi-unit Café Operations leadership hiring"],
          imageUrl: "./hero-hotel.jpg",
          serviceType: "RESTAURANT_CAFE_DEVELOPMENT"
        }
      ]
    },
    expertise: {
      eyebrow: "MILA Academy & Expertise",
      title: "Specialist Mixology, Training & Pre-Opening Mastery",
      subtitle: "Combining 15+ years of operational execution with award-winning three-time champion mixology labs and service training academies.",
      disciplineCtaLabel: "Engage This Discipline",
      pillars: [
        {
          id: "exp_preopening",
          code: "01",
          title: "Pre-Opening Architecture & Readiness",
          headlineMetric: "30+ Projects",
          summary: "Structured project stewardship bridging design review, procurement, licensing readiness, staffing, and guest-ready soft launches.",
          capabilities: ["Critical path scheduling & pre-opening budget tracking", "OS&E, tableware, and kitchen equipment advisory", "Departmental training academies & mock-stay audits", "Operational readiness & service sequence rehearsals"],
          serviceType: "HOSPITALITY_PRE_OPENING"
        },
        {
          id: "exp_mixology",
          code: "02",
          title: "Specialist Mixology & Beverage Labs",
          headlineMetric: "3× Champion Mixologist",
          summary: "Led by an award-winning three-time champion mixologist—uniting artisanal cocktail creation, bar ergonomics, and profitable beverage operations.",
          capabilities: ["Signature cocktail R&D & standardized recipe bibles", "High-velocity bar station design & ice programs", "Zero-waste prep techniques & garnish architecture", "Hands-on bartender mastery & pour-cost training"],
          serviceType: "BAR_BEVERAGE_CONSULTANCY"
        },
        {
          id: "exp_cafe_fnb",
          code: "03",
          title: "Café & Culinary Concept Setup",
          headlineMetric: "20+ Setups",
          summary: "Commercial-first restaurant and café creation balancing guest appeal with tight food-cost and labor governance.",
          capabilities: ["Concept positioning, seating mix & menu pricing", "Hot/cold kitchen & espresso bar workflow review", "Menu contribution matrix & waste tracking SOPs", "Pre-launch tasting panels & team calibration"],
          serviceType: "RESTAURANT_CAFE_DEVELOPMENT"
        },
        {
          id: "exp_academy_talent",
          code: "04",
          title: "MILA Academy & Talent Calibration",
          headlineMetric: "15+ Years",
          summary: "Practical hospitality training workshops and competency-based talent assessments elevating floor, bar, and leadership standards.",
          capabilities: ["Service etiquette & luxury guest protocol workshops", "Practical culinary tastings & live bar assessments", "Pre-opening HOD & supervisor leadership coaching", "Retention-focused onboarding frameworks"],
          serviceType: "HOSPITALITY_TRAINING"
        }
      ],
      showMixologyBenchmarks: true,
      benchmarksHeading: "MILA MIXOLOGY LAB & ACADEMY BENCHMARKS",
      benchmarksImageUrl: "./mixology-bar.jpg",
      benchmarksCta: "Commission Beverage or Academy Training",
      signatures: [
        { id: "sig_saffron_coupe", name: "Saffron & Smoked Vetiver Coupe", inspiration: "Aromatic Heritage Botanical Study", tastingNotes: "Warm spice infusion, delicate saffron cordial, subtle vetiver smoke, balanced dry finish.", glassAndGarnish: "Crystal Coupe • Aromatic Mist & Citrus Expression" },
        { id: "sig_kokum_negroni", name: "Coastal Kokum & Black Peppercorn", inspiration: "Western Ghats Terroir Profile", tastingNotes: "Botanical spirit base, tangy fermented kokum aperitif, toasted peppercorn warmth.", glassAndGarnish: "Rocks Glass • Hand-Cut Clear Ice Block" },
        { id: "sig_darjeeling_highball", name: "First Flush Tea & Citrus Highball", inspiration: "Clarified Botanical Highball", tastingNotes: "Clarified single-origin tea distillate, aromatic lime oleo, crisp effervescent lift.", glassAndGarnish: "Fluted Highball • Fresh Citrus Coin" }
      ]
    },
    portfolio: {
      eyebrow: "Our Portfolio",
      title: "30+ Pre-Openings & 20+ Setups",
      subtitle: "Representative luxury hotels, heritage palaces, craft cocktail bars, and specialty cafés across India.",
      commissionCtaLabel: "Enquire About Similar Mandate"
    },
    careers: {
      eyebrow: "MILA Talent • Executive Search",
      title: "Open Hospitality Careers",
      subtitle: "Tap your department to update your CV profile or apply directly to live hospitality roles.",
      hubEyebrow: "CANDIDATE CV & DEPARTMENT",
      primaryCta: "I AM LOOKING FOR A JOB",
      secondaryCta: "Update My CV / Department",
      iosHubTitle: "Update Your CV Profile in Seconds",
      iosHubBody: "Quickly tap Hostess, GRE, Bartender, Housekeeping, Driver, Store Keeper, Store Manager, Maintenance, or any hospitality department."
    },
    contact: {
      coverageHeading: "REGIONAL COVERAGE & ENQUIRY DESK",
      regions: [
        { region: "Mumbai & Western India", detail: "Luxury urban hotels, fine dining, craft cocktail lounges, and café launches." },
        { region: "New Delhi & NCR", detail: "Upper-upscale hospitality advisory, diplomatic banqueting, and executive search." },
        { region: "Bengaluru & South India", detail: "Specialty coffee concepts, roasteries, business hotels, and multi-unit F&B." },
        { region: "Rajasthan, Goa & Leisure Corridors", detail: "Heritage resort pre-openings, destination retreats, and seasonal brigades." }
      ]
    }
  };

  const cfg = loadPublicConfig();
  const state = {
    supabaseUrl: cfg.supabaseUrl,
    supabaseAnonKey: cfg.supabaseAnonKey,
    accessToken: null,
    tokenExpiresAt: 0,
    user: null,
    guestMode: false,
    activeTab: "home",
    selectedServiceSlug: null,
    serviceFilter: "ALL",
    portfolioFilter: "ALL",
    careerFilter: "ALL",
    shownPopupIds: new Set(),
    pendingOtpEmail: "",
    pendingFullName: "",
    loadedServices: false,
    loadedPortfolio: false,
    loadedVacancies: false,
    loadedTestimonials: false,
    data: {
      services: DEFAULT_SERVICES,
      portfolio: [],
      vacancies: [],
      testimonials: [],
      banners: [],
      contact: Object.assign({}, DEFAULT_CONTACT),
      homeHero: Object.assign({}, DEFAULT_HOME_HERO),
      divisions: DIVISIONS.slice(),
      divisionsHeading: Object.assign({}, DEFAULT_DIVISIONS_HEADING),
      trackRecord: Object.assign({}, DEFAULT_TRACK_RECORD, { metrics: IMPACT_METRICS.slice() }),
      homeFrontEnd: JSON.parse(JSON.stringify(DEFAULT_HOME_FRONTEND)),
      innerPages: JSON.parse(JSON.stringify(DEFAULT_INNER_PAGES))
    }
  };

  function el(tag, props, children) {
    const node = document.createElement(tag);
    if (props) {
      Object.entries(props).forEach(([k, v]) => {
        if (v === null || v === undefined) return;
        if (k === "className") node.className = v;
        else if (k === "text") node.textContent = String(v);
        else if (k === "onClick") node.addEventListener("click", v);
        else if (k === "onSubmit") node.addEventListener("submit", v);
        else if (k === "type" || k === "value" || k === "placeholder" || k === "disabled" || k === "required" || k === "href") {
          node[k] = v;
        } else {
          node.setAttribute(k, String(v));
        }
      });
    }
    if (children) {
      (Array.isArray(children) ? children : [children]).forEach((c) => {
        if (c === null || c === undefined || c === false) return;
        node.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
      });
    }
    return node;
  }

  function clearNode(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  let toastTimer = null;
  function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add("hidden"), 3500);
  }

  function isConfigured() {
    return Boolean(state.supabaseUrl && state.supabaseAnonKey);
  }

  let refreshPromise = null;
  async function refreshSession() {
    if (!isConfigured()) return false;
    if (refreshPromise) return refreshPromise;
    refreshPromise = (async () => {
      const saved = await readSavedSession();
      if (!saved || !saved.refreshToken) return false;
      try {
        const res = await fetch(state.supabaseUrl + "/auth/v1/token?grant_type=refresh_token", {
          method: "POST",
          headers: { apikey: state.supabaseAnonKey, "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: saved.refreshToken })
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json || !json.access_token) {
          if (res.status === 400 || res.status === 401) await clearSavedSession();
          return false;
        }
        state.accessToken = json.access_token;
        state.tokenExpiresAt = Date.now() + Math.max(60, Number(json.expires_in || 3600)) * 1000;
        const u = json.user || {};
        state.user = {
          id: u.id || saved.userId || "",
          email: u.email || saved.email || "",
          fullName: (u.user_metadata && u.user_metadata.full_name) || saved.fullName || ""
        };
        if (json.refresh_token) {
          await writeSavedSession({
            refreshToken: json.refresh_token,
            userId: state.user.id,
            email: state.user.email,
            fullName: state.user.fullName
          });
        }
        return true;
      } catch {
        return false;
      }
    })();
    try {
      return await refreshPromise;
    } finally {
      refreshPromise = null;
    }
  }

  async function supaFetch(path, options, retried) {
    if (!isConfigured()) throw new Error("Backend not configured yet.");
    if (!retried && state.accessToken && state.tokenExpiresAt > 0 && Date.now() >= state.tokenExpiresAt - 120_000) {
      await refreshSession();
    }
    const headers = Object.assign(
      { apikey: state.supabaseAnonKey, Accept: "application/json" },
      options && options.headers ? options.headers : {}
    );
    if (state.accessToken && !headers.Authorization) {
      headers.Authorization = "Bearer " + state.accessToken;
    }
    const res = await fetch(state.supabaseUrl + path, Object.assign({ cache: "no-store" }, options || {}, { headers }));
    if (res.status === 401 && !retried && state.accessToken) {
      if (await refreshSession()) {
        const nextOpts = Object.assign({}, options || {});
        if (nextOpts.headers) {
          nextOpts.headers = Object.assign({}, nextOpts.headers);
          delete nextOpts.headers.Authorization;
        }
        return supaFetch(path, nextOpts, true);
      }
    }
    const text = await res.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch { json = null; }
    if (!res.ok) {
      throw new Error((json && (json.msg || json.message || json.error_description)) || ("Request failed (" + res.status + ")"));
    }
    return json;
  }

  async function fetchRemoteUserProfile() {
    if (!state.user || !state.user.id || !state.accessToken) return null;
    try {
      const rows = await supaFetch(
        "/rest/v1/user_profiles?id=eq." + encodeURIComponent(state.user.id) + "&select=full_name,mobile_number,email&limit=1"
      );
      if (Array.isArray(rows) && rows.length) return rows[0];
    } catch {
      // ignore
    }
    return null;
  }

  async function syncLoggedInUserProfile() {
    if (!state.user || !state.user.id || !state.accessToken) return;
    const displayName = state.user.fullName || state.user.email.split("@")[0] || "MILA Member";
    const body = {
      id: state.user.id,
      email: state.user.email,
      full_name: displayName,
      account_type: "CLIENT",
      updated_at: new Date().toISOString()
    };
    if (state.user.mobileNumber && validateStrict10DigitMobile(state.user.mobileNumber)) {
      body.mobile_number = validateStrict10DigitMobile(state.user.mobileNumber);
    }
    try {
      await supaFetch("/rest/v1/user_profiles?on_conflict=id", {
        method: "POST",
        headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify(body)
      });
    } catch {
      // Best-effort profile sync
    }
  }

  function parseBannerConfig(raw) {
    const out = { theme: "gold", showPopup: false, action: "contact_us" };
    String(raw || "").split("|").forEach((seg) => {
      const idx = seg.indexOf(":");
      if (idx > 0) {
        const k = seg.slice(0, idx).trim().toLowerCase();
        const v = seg.slice(idx + 1).trim();
        if (k === "theme") out.theme = v || "gold";
        if (k === "popup") out.showPopup = v.toLowerCase() === "on";
        if (k === "action") out.action = v || "contact_us";
      }
    });
    return out;
  }

  async function refreshPublicCatalog() {
    if (!isConfigured()) return;
    const [svcs, port, vacs, revs, pages] = await Promise.all([
      supaFetch("/rest/v1/services?published=eq.true&order=sort_order.asc").catch(() => null),
      supaFetch("/rest/v1/portfolio_projects?published=eq.true&order=sort_order.asc").catch(() => null),
      supaFetch("/rest/v1/job_vacancies?published=eq.true&order=created_at.desc").catch(() => null),
      supaFetch("/rest/v1/testimonials?published=eq.true&order=sort_order.asc,created_at.desc").catch(() => null),
      supaFetch("/rest/v1/website_content?published=eq.true&order=updated_at.desc").catch(() => null)
    ]);

    if (Array.isArray(svcs)) {
      state.data.services = svcs;
      state.loadedServices = true;
    }
    if (Array.isArray(port)) {
      state.data.portfolio = port;
      state.loadedPortfolio = true;
    }
    if (Array.isArray(vacs)) {
      state.data.vacancies = vacs;
      state.loadedVacancies = true;
    }
    if (Array.isArray(revs)) {
      state.data.testimonials = revs;
      state.loadedTestimonials = true;
    }
    if (Array.isArray(pages)) {
      state.data.banners = pages
        .filter((p) => String(p.page_key || "").toLowerCase().startsWith("banner_"))
        .map((p) => {
          const parsed = parseBannerConfig(p.hero_image_key);
          return {
            id: p.id || p.page_key,
            tagLabel: p.page_title || "ANNOUNCEMENT",
            eyebrow: p.eyebrow || "",
            headline: p.headline || p.page_title || "",
            subheadline: p.subheadline || "",
            detailsCopy: p.body_copy || p.subheadline || "",
            imageUrl: isSafeImageSrc(p.hero_image_url) ? p.hero_image_url : "",
            showAutoPopup: parsed.showPopup,
            actionRoute: parsed.action,
            ctaLabel: p.cta_label || "Explore Details"
          };
        });
      const contactRow = pages.find((p) => String(p.page_key || "").toLowerCase() === "contact_details");
      if (contactRow) {
        state.data.contact = {
          email: String(contactRow.eyebrow || "").trim(),
          phone: String(contactRow.headline || "").trim(),
          responseWindow: String(contactRow.subheadline || "").trim() || DEFAULT_CONTACT.responseWindow,
          deskNote: String(contactRow.body_copy || "").trim()
        };
      }
      const heroRow = pages.find((p) => String(p.page_key || "").toLowerCase() === "home_hero");
      if (heroRow) {
        state.data.homeHero = {
          badge: String(heroRow.eyebrow || "").trim() || DEFAULT_HOME_HERO.badge,
          headline: String(heroRow.headline || "").trim() || DEFAULT_HOME_HERO.headline,
          description: String(heroRow.subheadline || "").trim() || DEFAULT_HOME_HERO.description
        };
      }
      const hasManagedDivisions = pages.some((p) => {
        const k = String(p.page_key || "").toLowerCase();
        return k === "divisions_config" || k.startsWith("division_");
      });
      if (hasManagedDivisions) {
        const divCfg = pages.find((p) => String(p.page_key || "").toLowerCase() === "divisions_config");
        if (divCfg) {
          const isLegacy = String(divCfg.eyebrow || "").trim().toUpperCase() === "MANAGED" ||
            String(divCfg.headline || "").trim().toLowerCase() === "live managed divisions";
          state.data.divisionsHeading = {
            showHeading: String(divCfg.cta_label || "").trim().toUpperCase() !== "HIDE_HEADING",
            eyebrow: isLegacy ? DEFAULT_DIVISIONS_HEADING.eyebrow : String(divCfg.eyebrow || "").trim(),
            title: isLegacy ? DEFAULT_DIVISIONS_HEADING.title : String(divCfg.headline || "").trim(),
            subtitle: isLegacy ? DEFAULT_DIVISIONS_HEADING.subtitle : String(divCfg.subheadline || "").trim()
          };
        } else {
          state.data.divisionsHeading = Object.assign({}, DEFAULT_DIVISIONS_HEADING);
        }
        const routeToTab = {
          our_services: "services",
          careers: "careers",
          our_portfolio: "portfolio",
          contact_us: "contact",
          our_expertise: "expertise",
          about_us: "about",
          industries_we_serve: "industries"
        };
        state.data.divisions = pages
          .filter((p) => String(p.page_key || "").toLowerCase().startsWith("division_"))
          .map((p) => ({
            code: String(p.eyebrow || "01").trim() || "01",
            name: String(p.page_title || "MILA Division").trim(),
            tagline: String(p.headline || "").trim(),
            desc: String(p.subheadline || "").trim(),
            highlights: String(p.body_copy || "")
              .split("\n")
              .map((line) => line.trim().replace(/^[•\-]\s*/, ""))
              .filter(Boolean),
            tab: routeToTab[String(p.hero_image_key || "").trim()] || "services"
          }))
          .sort((a, b) => a.code.padStart(3, "0").localeCompare(b.code.padStart(3, "0")));
      } else {
        state.data.divisions = DIVISIONS.slice();
        state.data.divisionsHeading = Object.assign({}, DEFAULT_DIVISIONS_HEADING);
      }
      const hasManagedTrackRecord = pages.some((p) => {
        const k = String(p.page_key || "").toLowerCase();
        return k === "track_record_config" || k.startsWith("track_metric_");
      });
      if (hasManagedTrackRecord) {
        const cfgRow = pages.find((p) => String(p.page_key || "").toLowerCase() === "track_record_config");
        const liveMetrics = pages
          .filter((p) => String(p.page_key || "").toLowerCase().startsWith("track_metric_"))
          .sort((a, b) => String(a.eyebrow || "99").trim().padStart(3, "0").localeCompare(String(b.eyebrow || "99").trim().padStart(3, "0")))
          .map((p) => ({
            figure: String(p.page_title || "—").trim(),
            label: String(p.headline || "").trim(),
            detail: String(p.subheadline || "").trim()
          }));
        state.data.trackRecord = {
          eyebrow: (cfgRow && String(cfgRow.eyebrow || "").trim()) || DEFAULT_TRACK_RECORD.eyebrow,
          title: (cfgRow && String(cfgRow.headline || "").trim()) || DEFAULT_TRACK_RECORD.title,
          subtitle: (cfgRow && String(cfgRow.subheadline || "").trim()) || DEFAULT_TRACK_RECORD.subtitle,
          metrics: liveMetrics
        };
      } else {
        state.data.trackRecord = Object.assign({}, DEFAULT_TRACK_RECORD, { metrics: IMPACT_METRICS.slice() });
      }
      const routeToTab = {
        our_services: "services",
        careers: "careers",
        our_portfolio: "portfolio",
        contact_us: "contact",
        our_expertise: "expertise",
        about_us: "about",
        industries_we_serve: "industries"
      };
      const blockByKey = {};
      const pageCfgByKey = {};
      pages.forEach((p) => {
        const k = String(p.page_key || "").toLowerCase();
        if (k.startsWith("home_block_")) blockByKey[k] = p;
        if (k.startsWith("page_cfg_")) pageCfgByKey[k] = p;
      });
      function safeParseBodyJson(raw) {
        try {
          const s = String(raw || "").trim();
          return s.startsWith("{") ? JSON.parse(s) : null;
        } catch {
          return null;
        }
      }
      function mergeHomeBlock(key, def) {
        const r = blockByKey[key];
        if (!r) return Object.assign({}, def);
        const rawCta = String(r.cta_label || "").trim();
        const hidden = rawCta.toUpperCase() === "HIDE_BLOCK" || r.published === false;
        const cleanCta = (rawCta.toUpperCase() === "HIDE_BLOCK" || rawCta.toUpperCase() === "SHOW_BLOCK")
          ? def.ctaLabel
          : rawCta;
        const rawSub = String(r.subheadline || "").trim();
        const isImg = /^data:image\//i.test(rawSub) || /^https?:\/\//i.test(rawSub);
        return {
          visible: !hidden,
          eyebrow: String(r.eyebrow || "").trim(),
          title: String(r.headline || "").trim(),
          subtitle: isImg ? "" : rawSub,
          imageUrl: isImg ? rawSub : (def.imageUrl || ""),
          body: String(r.body_copy || "").trim(),
          ctaLabel: cleanCta,
          tab: routeToTab[String(r.hero_image_key || "").trim()] || def.tab || "services"
        };
      }
      const customSections = pages
        .filter((p) => String(p.page_key || "").toLowerCase().startsWith("home_custom_") && p.published !== false)
        .sort((a, b) => String(a.eyebrow || "99").trim().padStart(3, "0").localeCompare(String(b.eyebrow || "99").trim().padStart(3, "0")))
        .map((p) => {
          const descLines = [];
          const bullets = [];
          String(p.body_copy || "").split("\n").forEach((line) => {
            const t = line.trim();
            if (!t) return;
            if (t.startsWith("•") || t.startsWith("-")) {
              const cleaned = t.replace(/^[•\-]\s*/, "").trim();
              if (cleaned) bullets.push(cleaned);
            } else {
              descLines.push(t);
            }
          });
          return {
            eyebrow: String(p.page_title || "").trim(),
            title: String(p.headline || "").trim(),
            tagline: String(p.subheadline || "").trim(),
            desc: descLines.join("\n"),
            highlights: bullets,
            ctaLabel: String(p.cta_label || "").trim(),
            tab: routeToTab[String(p.hero_image_key || "").trim()] || "contact"
          };
        });
      state.data.homeFrontEnd = {
        intro: mergeHomeBlock("home_block_intro", DEFAULT_HOME_FRONTEND.intro),
        mixology: mergeHomeBlock("home_block_mixology", DEFAULT_HOME_FRONTEND.mixology),
        reviews: mergeHomeBlock("home_block_reviews", DEFAULT_HOME_FRONTEND.reviews),
        contact: mergeHomeBlock("home_block_contact", DEFAULT_HOME_FRONTEND.contact),
        customSections: customSections
      };

      const statusRow = pages.find((p) => String(p.page_key || "").toLowerCase() === "platform_status_config");
      if (statusRow) {
        const sj = safeParseBodyJson(statusRow.body_copy) || {};
        state.data.festivalConfig = {
          mode: String(sj.festival_mode || "AUTO").toUpperCase(),
          customHeadline: String(sj.festival_custom_headline || "").trim(),
          customMessage: String(sj.festival_custom_message || "").trim()
        };
      }

      const nextInner = JSON.parse(JSON.stringify(DEFAULT_INNER_PAGES));
      const rAbout = pageCfgByKey.page_cfg_about;
      if (rAbout) {
        const j = safeParseBodyJson(rAbout.body_copy) || {};
        nextInner.about = Object.assign({}, nextInner.about, {
          eyebrow: String(rAbout.eyebrow || "").trim(),
          title: String(rAbout.headline || "").trim() || nextInner.about.title,
          subtitle: String(rAbout.subheadline || "").trim(),
          heroImageUrl: isSafeImageSrc(rAbout.hero_image_url) ? rAbout.hero_image_url : nextInner.about.heroImageUrl,
          showFounder: j.showFounder !== false,
          founderBadge: j.founderBadge !== undefined ? String(j.founderBadge).trim() : "FOUNDER & MANAGING PARTNER",
          founderName: j.founderName !== undefined ? String(j.founderName).trim() : "",
          founderTitle: j.founderTitle !== undefined ? String(j.founderTitle).trim() : "",
          founderCredentials: j.founderCredentials !== undefined ? String(j.founderCredentials).trim() : "",
          founderBio: j.founderBio !== undefined ? String(j.founderBio).trim() : "",
          founderQuote: j.founderQuote !== undefined ? String(j.founderQuote).trim() : "",
          founderImageUrl: isSafeImageSrc(j.founderImageUrl) ? j.founderImageUrl : "",
          coFoundersHeading: j.coFoundersHeading && String(j.coFoundersHeading).trim()
            ? String(j.coFoundersHeading).trim()
            : "Co-Founders & Founding Partners",
          coFounders: Array.isArray(j.coFounders)
            ? j.coFounders
                .map((cf, idx) => ({
                  id: String((cf && cf.id) || ("cofounder_" + (idx + 1))).trim(),
                  badge: cf && cf.badge ? String(cf.badge).trim() : "CO-FOUNDER & PARTNER",
                  name: cf && cf.name ? String(cf.name).trim() : "",
                  title: cf && cf.title ? String(cf.title).trim() : "",
                  credentials: cf && cf.credentials ? String(cf.credentials).trim() : "",
                  bio: cf && cf.bio ? String(cf.bio).trim() : "",
                  quote: cf && cf.quote ? String(cf.quote).trim() : "",
                  imageUrl: cf && isSafeImageSrc(cf.imageUrl) ? cf.imageUrl : ""
                }))
                .filter((cf) => cf.name || cf.bio || cf.imageUrl)
            : [],
          showBanner: j.showBanner !== false,
          bannerBadge: j.bannerBadge !== undefined ? String(j.bannerBadge).trim() : nextInner.about.bannerBadge,
          bannerTitle: (j.bannerTitle && String(j.bannerTitle).trim()) || nextInner.about.bannerTitle,
          bannerBody: j.bannerBody !== undefined ? String(j.bannerBody).trim() : nextInner.about.bannerBody,
          charterEyebrow: j.charterEyebrow !== undefined ? String(j.charterEyebrow).trim() : nextInner.about.charterEyebrow,
          charterTitle: j.charterTitle !== undefined ? String(j.charterTitle).trim() : nextInner.about.charterTitle,
          principles: Array.isArray(j.principles) ? j.principles : nextInner.about.principles,
          coverageHeading: j.coverageHeading !== undefined ? String(j.coverageHeading).trim() : nextInner.about.coverageHeading,
          regions: Array.isArray(j.regions) ? j.regions : nextInner.about.regions,
          primaryCta: (j.primaryCta && String(j.primaryCta).trim()) || nextInner.about.primaryCta,
          secondaryCta: (j.secondaryCta && String(j.secondaryCta).trim()) || nextInner.about.secondaryCta
        });
      }
      const rSvc = pageCfgByKey.page_cfg_services;
      if (rSvc) {
        const j = safeParseBodyJson(rSvc.body_copy) || {};
        nextInner.services = Object.assign({}, nextInner.services, {
          eyebrow: String(rSvc.eyebrow || "").trim(),
          title: String(rSvc.headline || "").trim() || nextInner.services.title,
          subtitle: String(rSvc.subheadline || "").trim(),
          showMixologySection: j.showMixologySection !== false,
          mixologyEyebrow: j.mixologyEyebrow !== undefined ? String(j.mixologyEyebrow).trim() : nextInner.services.mixologyEyebrow,
          mixologyTitle: (j.mixologyTitle && String(j.mixologyTitle).trim()) || nextInner.services.mixologyTitle,
          mixologyImageUrl: isSafeImageSrc(rSvc.hero_image_url) ? rSvc.hero_image_url : nextInner.services.mixologyImageUrl,
          mixologyHonors: Array.isArray(j.mixologyHonors) ? j.mixologyHonors : nextInner.services.mixologyHonors,
          signaturesHeading: j.signaturesHeading !== undefined ? String(j.signaturesHeading).trim() : nextInner.services.signaturesHeading,
          mixologyCta: String(rSvc.cta_label || "").trim() || nextInner.services.mixologyCta
        });
      }
      const rInd = pageCfgByKey.page_cfg_industries;
      if (rInd) {
        const j = safeParseBodyJson(rInd.body_copy) || {};
        nextInner.industries = Object.assign({}, nextInner.industries, {
          eyebrow: String(rInd.eyebrow || "").trim(),
          title: String(rInd.headline || "").trim() || nextInner.industries.title,
          subtitle: String(rInd.subheadline || "").trim(),
          cardCtaLabel: (j.cardCtaLabel && String(j.cardCtaLabel).trim()) || nextInner.industries.cardCtaLabel,
          bottomCtaLabel: String(rInd.cta_label || "").trim(),
          sectors: Array.isArray(j.sectors) ? j.sectors : nextInner.industries.sectors
        });
      }
      const rExp = pageCfgByKey.page_cfg_expertise;
      if (rExp) {
        const j = safeParseBodyJson(rExp.body_copy) || {};
        nextInner.expertise = Object.assign({}, nextInner.expertise, {
          eyebrow: String(rExp.eyebrow || "").trim(),
          title: String(rExp.headline || "").trim() || nextInner.expertise.title,
          subtitle: String(rExp.subheadline || "").trim(),
          disciplineCtaLabel: (j.disciplineCtaLabel && String(j.disciplineCtaLabel).trim()) || nextInner.expertise.disciplineCtaLabel,
          pillars: Array.isArray(j.pillars) ? j.pillars : nextInner.expertise.pillars,
          showMixologyBenchmarks: j.showMixologyBenchmarks !== false,
          benchmarksHeading: j.benchmarksHeading !== undefined ? String(j.benchmarksHeading).trim() : nextInner.expertise.benchmarksHeading,
          benchmarksImageUrl: isSafeImageSrc(rExp.hero_image_url) ? rExp.hero_image_url : nextInner.expertise.benchmarksImageUrl,
          benchmarksCta: String(rExp.cta_label || "").trim() || nextInner.expertise.benchmarksCta,
          signatures: Array.isArray(j.signatures) ? j.signatures : nextInner.expertise.signatures
        });
      }
      const rPort = pageCfgByKey.page_cfg_portfolio;
      if (rPort) {
        nextInner.portfolio = Object.assign({}, nextInner.portfolio, {
          eyebrow: String(rPort.eyebrow || "").trim(),
          title: String(rPort.headline || "").trim() || nextInner.portfolio.title,
          subtitle: String(rPort.subheadline || "").trim(),
          commissionCtaLabel: String(rPort.cta_label || "").trim() || nextInner.portfolio.commissionCtaLabel
        });
      }
      const rCar = pageCfgByKey.page_cfg_careers;
      if (rCar) {
        const j = safeParseBodyJson(rCar.body_copy) || {};
        nextInner.careers = Object.assign({}, nextInner.careers, {
          eyebrow: String(rCar.eyebrow || "").trim(),
          title: String(rCar.headline || "").trim() || nextInner.careers.title,
          subtitle: String(rCar.subheadline || "").trim(),
          hubEyebrow: (j.hubEyebrow && String(j.hubEyebrow).trim()) || nextInner.careers.hubEyebrow,
          primaryCta: String(rCar.cta_label || "").trim() || nextInner.careers.primaryCta,
          secondaryCta: (j.secondaryCta && String(j.secondaryCta).trim()) || nextInner.careers.secondaryCta,
          iosHubTitle: (j.iosHubTitle && String(j.iosHubTitle).trim()) || nextInner.careers.iosHubTitle,
          iosHubBody: (j.iosHubBody && String(j.iosHubBody).trim()) || nextInner.careers.iosHubBody
        });
      }
      const rCon = pageCfgByKey.page_cfg_contact;
      if (rCon) {
        const j = safeParseBodyJson(rCon.body_copy) || {};
        nextInner.contact = Object.assign({}, nextInner.contact, {
          coverageHeading: String(rCon.eyebrow || "").trim() || nextInner.contact.coverageHeading,
          regions: Array.isArray(j.regions) ? j.regions : nextInner.contact.regions
        });
      }
      state.data.innerPages = nextInner;
    }

    renderDrawer();
    renderScreen();
    maybeShowAutoPopupBanner();
  }

  function maybeShowAutoPopupBanner() {
    if (state.activeTab !== "home") return;
    if (!document.getElementById("sheetBackdrop").classList.contains("hidden")) return;
    const b = (state.data.banners || []).find((item) => item.showAutoPopup && !state.shownPopupIds.has(item.id));
    if (b) {
      state.shownPopupIds.add(b.id);
      openBannerSheet(b);
    }
  }

  // Bottom Sheet Helpers
  function openSheet(title, bodyNodes, footerNodes) {
    document.getElementById("sheetTitle").textContent = title;
    const body = document.getElementById("sheetBody");
    const footer = document.getElementById("sheetFooter");
    clearNode(body);
    clearNode(footer);
    (bodyNodes || []).forEach((n) => n && body.appendChild(n));
    (footerNodes || []).forEach((n) => n && footer.appendChild(n));
    document.getElementById("sheetBackdrop").classList.remove("hidden");
  }

  function closeSheet() {
    document.getElementById("sheetBackdrop").classList.add("hidden");
  }

  function openBannerSheet(banner) {
    const nodes = [];
    if (banner.imageUrl) {
      nodes.push(el("img", { src: banner.imageUrl, alt: banner.headline, className: "service-cover" }));
    }
    nodes.push(el("span", { className: "pill pill-gold", text: banner.tagLabel }));
    if (banner.eyebrow) nodes.push(el("div", { className: "eyebrow", text: banner.eyebrow }));
    nodes.push(el("h3", { className: "serif", style: "margin:0;font-size:21px;", text: banner.headline }));
    if (banner.subheadline) nodes.push(el("div", { style: "color:#d4af7a;font-size:14px;font-weight:600;", text: banner.subheadline }));
    if (banner.detailsCopy && banner.detailsCopy !== banner.subheadline) {
      nodes.push(el("p", { className: "muted-copy", text: banner.detailsCopy }));
    }

    const footer = [el("button", { className: "btn btn-outline", type: "button", text: "Close", onClick: closeSheet })];
    if (banner.actionRoute !== "popup_only") {
      footer.push(
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: banner.ctaLabel || "Explore",
          onClick: () => {
            closeSheet();
            if (banner.actionRoute === "our_services") switchTab("services");
            else if (banner.actionRoute === "careers") switchTab("careers");
            else if (banner.actionRoute === "our_portfolio") switchTab("portfolio");
            else if (banner.actionRoute === "enquire") openEnquirySheet("HOSPITALITY_PRE_OPENING");
            else switchTab("contact");
          }
        })
      );
    }
    openSheet(banner.tagLabel || "Announcement", nodes, footer);
  }

  function openEnquirySheet(serviceType, serviceTitle) {
    if (!state.user) {
      showToast("Please enter your name and mobile number first.");
      showAuthGate();
      return;
    }
    const fName = el("input", { value: state.user.fullName || "", placeholder: "Your full name *", required: true });
    const fPhone = el("input", { type: "tel", value: state.user.mobileNumber || "", placeholder: "Mobile / WhatsApp number *" });
    const fProperty = el("input", { placeholder: "Hotel / Restaurant / Project Name *" });
    const fCity = el("input", { placeholder: "City / State (e.g. Mumbai, Goa) *" });
    const fScale = el("input", { placeholder: "Keys / Covers / Project Scale (e.g. 60 Keys, 80 Covers)" });
    const fNotes = el("textarea", { placeholder: "Share your project goals and advisory requirements..." });

    const submitBtn = el("button", {
      className: "btn btn-gold",
      type: "button",
      text: "Submit Enquiry",
      onClick: async () => {
        const contactName = fName.value.trim();
        const phone = fPhone.value.trim();
        const prop = fProperty.value.trim();
        const city = fCity.value.trim() || "India";
        if (contactName.length < 2 || phone.length < 7 || prop.length < 2) {
          showToast("Please enter your full name, valid phone number, and project name.");
          return;
        }
        const refCode = "MILA-" + String(Date.now()).slice(-6);
        if (!state.accessToken) {
          const msg = [
            "Hello MILA Hospitality Partner Desk,",
            "",
            "New Consultancy Enquiry (" + refCode + ")",
            "Service: " + (serviceTitle || serviceType || "Hospitality Consultancy"),
            "Name: " + contactName,
            "Mobile: " + phone,
            "Property / Business: " + prop,
            "City: " + city,
            fScale.value.trim() ? "Scale: " + fScale.value.trim() : "",
            fNotes.value.trim() ? "Requirements: " + fNotes.value.trim() : ""
          ].filter(Boolean).join("\n");
          closeSheet();
          showToast("Opening WhatsApp to send your enquiry (" + refCode + ") directly to MILA Partner Desk...");
          openPartnerWhatsApp(msg);
          return;
        }
        submitBtn.disabled = true;
        submitBtn.textContent = "Submitting...";
        try {
          await syncLoggedInUserProfile();
          await supaFetch("/rest/v1/service_enquiries", {
            method: "POST",
            headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
            body: JSON.stringify({
              user_id: state.user.id,
              reference_code: refCode,
              service_type: serviceType || "HOSPITALITY_PRE_OPENING",
              property_name: prop,
              city: city.length >= 2 ? city : "India",
              scale_summary: fScale.value.trim() || (serviceTitle || "Hospitality Consultancy Mandate"),
              contact_name: contactName,
              contact_email: state.user.email,
              contact_phone: phone,
              brief_notes: fNotes.value.trim() || (serviceTitle ? "Enquiry regarding " + serviceTitle : "Consultancy enquiry from MILA iPhone app"),
              status: "SUBMITTED"
            })
          });
          closeSheet();
          showToast("Enquiry submitted (" + refCode + "). Our partner desk will respond shortly.");
        } catch (err) {
          showToast(err.message || "Could not submit enquiry.");
          submitBtn.disabled = false;
          submitBtn.textContent = "Submit Enquiry";
        }
      }
    });

    openSheet(
      serviceTitle ? "Enquire: " + serviceTitle : "Service Enquiry",
      [
        el("div", { className: "field" }, [el("label", { text: "Full Name *" }), fName]),
        el("div", { className: "field" }, [el("label", { text: "Phone / WhatsApp *" }), fPhone]),
        el("div", { className: "field" }, [el("label", { text: "Property / Business Name *" }), fProperty]),
        el("div", { className: "field" }, [el("label", { text: "City / Location *" }), fCity]),
        el("div", { className: "field" }, [el("label", { text: "Project Scale (Optional)" }), fScale]),
        el("div", { className: "field" }, [el("label", { text: "Project Requirements" }), fNotes])
      ],
      [el("button", { className: "btn btn-outline", type: "button", text: "Cancel", onClick: closeSheet }), submitBtn]
    );
  }

  function openWriteReviewSheet() {
    if (!state.user || !state.accessToken) {
      showToast("To publish a verified review, please link Google Sign-In from your Account menu.");
      openAccountSheet();
      return;
    }
    let selectedRating = 5;
    const starRow = el("div", { className: "btn-row" });
    function renderStars() {
      clearNode(starRow);
      for (let i = 1; i <= 5; i += 1) {
        const idx = i;
        starRow.appendChild(
          el("button", {
            type: "button",
            className: "chip" + (idx <= selectedRating ? " active" : ""),
            text: idx + " ★",
            onClick: () => {
              selectedRating = idx;
              renderStars();
            }
          })
        );
      }
    }
    renderStars();

    const fName = el("input", { value: state.user.fullName || "", placeholder: "Your Name / Designation *" });
    const fCtx = el("input", { placeholder: "Project / Service (e.g. Resort Pre-Opening • Goa)" });
    const fQuote = el("textarea", { placeholder: "Share your experience working with MILA Hospitality..." });

    const submitBtn = el("button", {
      className: "btn btn-gold",
      type: "button",
      text: "Submit for Approval",
      onClick: async () => {
        const name = fName.value.trim();
        const quote = fQuote.value.trim();
        if (name.length < 2 || quote.length < 10) {
          showToast("Please enter your name and at least 10 characters for your review.");
          return;
        }
        submitBtn.disabled = true;
        submitBtn.textContent = "Submitting...";
        try {
          await supaFetch("/rest/v1/testimonials", {
            method: "POST",
            headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
            body: JSON.stringify({
              reviewer_user_id: state.user.id,
              reviewer_email: state.user.email,
              attribution_role: name.slice(0, 120),
              engagement_context: (fCtx.value.trim() || "MILA Hospitality Client").slice(0, 160),
              rating: selectedRating,
              quote: quote.slice(0, 1200),
              source: "APP_USER",
              published: false,
              admin_reply: "",
              admin_replied_by: "",
              admin_replied_at: null
            })
          });
          closeSheet();
          showToast("Thank you! Your review has been submitted for MILA team approval.");
        } catch (err) {
          showToast(err.message || "Could not submit review.");
          submitBtn.disabled = false;
          submitBtn.textContent = "Submit for Approval";
        }
      }
    });

    openSheet(
      "Write a Client Review",
      [
        el("p", { className: "muted-copy", text: "Reviews are reviewed by the MILA team before appearing live in the app." }),
        el("div", { className: "field" }, [el("label", { text: "Your Rating" }), starRow]),
        el("div", { className: "field" }, [el("label", { text: "Your Name or Role *" }), fName]),
        el("div", { className: "field" }, [el("label", { text: "Property / Engagement Context" }), fCtx]),
        el("div", { className: "field" }, [el("label", { text: "Your Review *" }), fQuote])
      ],
      [el("button", { className: "btn btn-outline", type: "button", text: "Cancel", onClick: closeSheet }), submitBtn]
    );
  }

  function openApplyJobSheet(job) {
    if (!state.user) {
      showToast("Please enter your name and mobile number first.");
      showAuthGate();
      return;
    }
    const matchedDept = HOSPITALITY_DEPARTMENTS.find(
      (d) => d.code.toLowerCase() === String(job.category || "").toLowerCase() ||
        d.label.toLowerCase() === String(job.category || "").toLowerCase()
    );
    let chosenDept = matchedDept || HOSPITALITY_DEPARTMENTS[0];
    const customDeptLabel = el("label", { text: "Or Write Your Own Department / Role (Optional)" });
    const fCustomDept = el("input", {
      maxlength: "100",
      placeholder: "e.g., CDP, Commi 1, Sous Chef, Captain, Steward"
    });
    const deptPicker = buildDepartmentChips(
      chosenDept.code,
      (dept) => {
        chosenDept = dept;
        customDeptLabel.textContent = dept.code === "CUSTOM"
          ? "Write Your Department / Role *"
          : "Or Write Your Own Department / Role (Optional)";
      },
      { includeCustom: true }
    );

    const fName = el("input", { value: state.user.fullName || "", placeholder: "Full Name *" });
    const fPhone = el("input", { type: "tel", value: state.user.mobileNumber || "", placeholder: "Mobile Number *" });
    const fCity = el("input", { placeholder: "Current City *" });
    const fCurrentProp = el("input", { placeholder: "Current / Last Hotel or Company *" });
    const fExp = el("input", { type: "number", value: "5", placeholder: "Years of hospitality experience" });
    const fNote = el("textarea", { placeholder: "Brief cover note highlighting your hospitality background..." });

    const submitBtn = el("button", {
      className: "btn btn-gold",
      type: "button",
      text: "Submit Application",
      onClick: async () => {
        const trimmedCustomDept = fCustomDept.value.trim();
        if (chosenDept.code === "CUSTOM" && trimmedCustomDept.length < 2) {
          showToast("Please write your department or role (e.g., CDP, Commi 1).");
          return;
        }
        if (fName.value.trim().length < 2 || fPhone.value.trim().length < 7) {
          showToast("Please enter your full name and valid phone number.");
          return;
        }
        const resolvedDeptLabel = chosenDept.code === "CUSTOM"
          ? trimmedCustomDept
          : (trimmedCustomDept ? chosenDept.label + " — " + trimmedCustomDept : chosenDept.label);
        if (!state.accessToken) {
          const msg = [
            "Hello MILA Talent Team,",
            "",
            "Job Application: " + (job.title || "Hospitality Role"),
            "Department / Role: " + resolvedDeptLabel,
            "Name: " + fName.value.trim(),
            "Mobile: " + fPhone.value.trim(),
            "City: " + (fCity.value.trim() || job.location || "India"),
            "Current / Last Property: " + (fCurrentProp.value.trim() || "Hospitality Professional"),
            "Experience: " + (parseInt(fExp.value, 10) || 0) + " years",
            fNote.value.trim() ? "Note: " + fNote.value.trim() : ""
          ].filter(Boolean).join("\n");
          closeSheet();
          showToast("Opening WhatsApp to send your application directly to MILA Talent...");
          openPartnerWhatsApp(msg);
          return;
        }
        submitBtn.disabled = true;
        submitBtn.textContent = "Submitting...";
        try {
          await syncLoggedInUserProfile();
          const extraNote = fNote.value.trim();
          const combinedNote = "Department / Role: " + resolvedDeptLabel + (extraNote ? " | " + extraNote : "");
          await supaFetch("/rest/v1/job_applications", {
            method: "POST",
            headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
            body: JSON.stringify({
              user_id: state.user.id,
              role_id: String(job.slug || job.id || "hospitality-role"),
              role_title: job.title || "Hospitality Role",
              location: fCity.value.trim() || job.location || "India",
              candidate_name: fName.value.trim(),
              candidate_email: state.user.email,
              candidate_phone: fPhone.value.trim(),
              years_experience: Math.max(0, Math.min(60, parseInt(fExp.value, 10) || 0)),
              current_property: fCurrentProp.value.trim() || "Hospitality Professional",
              cover_note: combinedNote,
              status: "APPLIED"
            })
          });
          closeSheet();
          showToast("Application submitted to MILA Talent!");
        } catch (err) {
          showToast(err.message || "Could not submit application.");
          submitBtn.disabled = false;
          submitBtn.textContent = "Submit Application";
        }
      }
    });

    openSheet(
      "Apply: " + (job.title || "Hospitality Role"),
      [
        el("div", { className: "field" }, [el("label", { text: "Select Your Department / Role (Tap to Choose) *" }), deptPicker.node]),
        el("div", { className: "field" }, [customDeptLabel, fCustomDept]),
        el("div", { className: "field" }, [el("label", { text: "Full Name *" }), fName]),
        el("div", { className: "field" }, [el("label", { text: "Phone Number *" }), fPhone]),
        el("div", { className: "field" }, [el("label", { text: "Current City *" }), fCity]),
        el("div", { className: "field" }, [el("label", { text: "Current / Last Hotel or Company *" }), fCurrentProp]),
        el("div", { className: "field" }, [el("label", { text: "Years of Experience" }), fExp]),
        el("div", { className: "field" }, [el("label", { text: "Cover Note (Optional)" }), fNote])
      ],
      [el("button", { className: "btn btn-outline", type: "button", text: "Cancel", onClick: closeSheet }), submitBtn]
    );
  }

  function openCandidateProfileSheet() {
    if (!state.user) {
      showToast("Please enter your name and mobile number first.");
      showAuthGate();
      return;
    }
    let chosenDept = HOSPITALITY_DEPARTMENTS[0];
    const fDesignation = el("input", { value: chosenDept.label, placeholder: "e.g., CDP, Commi 1, Sous Chef, Captain (or tap above)" });
    const deptPicker = buildDepartmentChips(chosenDept.code, (dept) => {
      const prevWasAuto = !fDesignation.value.trim() ||
        HOSPITALITY_DEPARTMENTS.some((d) => d.label.toLowerCase() === fDesignation.value.trim().toLowerCase());
      chosenDept = dept;
      if (prevWasAuto) fDesignation.value = dept.label;
    });

    const fName = el("input", { value: state.user.fullName || "", placeholder: "Your full name *" });
    const fPhone = el("input", { type: "tel", value: state.user.mobileNumber || "", placeholder: "Mobile / WhatsApp number *" });
    const fCity = el("input", { placeholder: "Current City (e.g. Mumbai, Goa) *" });
    const fEmployer = el("input", { placeholder: "Current / Recent Hotel or Restaurant" });
    const fExp = el("input", { type: "number", value: "3", placeholder: "Years of experience" });
    const fSkills = el("textarea", { placeholder: "Key skills or highlights (optional)..." });

    const saveBtn = el("button", {
      className: "btn btn-gold",
      type: "button",
      text: "Save CV Profile",
      onClick: async () => {
        if (fName.value.trim().length < 2 || fPhone.value.trim().length < 7) {
          showToast("Please enter your full name and valid mobile number.");
          return;
        }
        if (!state.accessToken) {
          const msg = [
            "Hello MILA Talent Team,",
            "",
            "Candidate Profile Submission",
            "Department: " + chosenDept.label,
            "Role: " + (fDesignation.value.trim() || chosenDept.label),
            "Name: " + fName.value.trim(),
            "Mobile: " + fPhone.value.trim(),
            "City: " + (fCity.value.trim() || "India"),
            "Current / Recent Property: " + (fEmployer.value.trim() || "Hospitality Professional"),
            "Experience: " + (parseInt(fExp.value, 10) || 0) + " years",
            fSkills.value.trim() ? "Skills: " + fSkills.value.trim() : ""
          ].filter(Boolean).join("\n");
          closeSheet();
          showToast("Opening WhatsApp to share your profile with MILA Talent...");
          openPartnerWhatsApp(msg);
          return;
        }
        saveBtn.disabled = true;
        saveBtn.textContent = "Saving...";
        try {
          await syncLoggedInUserProfile();
          await supaFetch("/rest/v1/candidate_profiles?on_conflict=user_id", {
            method: "POST",
            headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
            body: JSON.stringify({
              user_id: state.user.id,
              full_name: fName.value.trim(),
              email: state.user.email,
              mobile_number: fPhone.value.trim(),
              location: fCity.value.trim() || "India",
              current_designation: fDesignation.value.trim() || chosenDept.label,
              department: chosenDept.code,
              total_experience_years: Math.max(0, Math.min(60, parseInt(fExp.value, 10) || 0)),
              current_employer: fEmployer.value.trim() || "Hospitality Professional",
              skills: fSkills.value.trim(),
              job_alerts_enabled: true,
              updated_at: new Date().toISOString()
            })
          });
          closeSheet();
          showToast("CV profile saved for " + chosenDept.label + "!");
        } catch (err) {
          showToast(err.message || "Could not save profile.");
          saveBtn.disabled = false;
          saveBtn.textContent = "Save CV Profile";
        }
      }
    });

    openSheet(
      "Update My CV Profile",
      [
        el("div", { className: "field" }, [el("label", { text: "Select Department / Role (Tap to Choose) *" }), deptPicker.node]),
        el("div", { className: "field" }, [el("label", { text: "Full Name *" }), fName]),
        el("div", { className: "field" }, [el("label", { text: "Mobile Number *" }), fPhone]),
        el("div", { className: "field" }, [el("label", { text: "Write Your Own Role / Position" }), fDesignation]),
        el("div", { className: "field" }, [el("label", { text: "Current City" }), fCity]),
        el("div", { className: "field" }, [el("label", { text: "Current / Recent Hotel or Company" }), fEmployer]),
        el("div", { className: "field" }, [el("label", { text: "Years of Experience" }), fExp]),
        el("div", { className: "field" }, [el("label", { text: "Key Skills (Optional)" }), fSkills])
      ],
      [el("button", { className: "btn btn-outline", type: "button", text: "Cancel", onClick: closeSheet }), saveBtn]
    );
  }

  function openAccountSheet() {
    if (!state.user) {
      showAuthGate();
      return;
    }
    const isGoogleLinked = Boolean(state.accessToken);
    const bodyItems = [
      el("div", { className: "eyebrow", text: isGoogleLinked ? "SIGNED IN WITH GOOGLE" : "MILA MEMBER • QUICK ACCESS" }),
      el("div", { className: "serif", style: "font-size:20px;", text: state.user.fullName || "MILA Member" }),
      state.user.mobileNumber ? el("p", { className: "muted-copy", text: state.user.mobileNumber }) : null,
      state.user.email ? el("p", { className: "muted-copy", text: state.user.email }) : null,
      el("p", { className: "muted-copy", text: "Your session stays active on this device automatically until you tap Sign Out." }),
      !isGoogleLinked && isConfigured()
        ? el("button", {
            className: "btn btn-outline btn-full",
            type: "button",
            text: "Link Google Account (Optional)",
            onClick: () => {
              if (state.user.fullName && state.user.mobileNumber) {
                savePendingGoogleProfile(state.user.fullName, state.user.mobileNumber);
              }
              closeSheet();
              const redirectTo = window.location.origin + window.location.pathname;
              window.location.href =
                state.supabaseUrl +
                "/auth/v1/authorize?provider=google&redirect_to=" +
                encodeURIComponent(redirectTo);
            }
          })
        : null,
      el("a", {
        href: "../legal/privacy-policy.html",
        target: "_blank",
        rel: "noopener",
        className: "btn btn-ghost btn-full",
        style: "text-align:center;text-decoration:underline;font-size:13px;",
        text: "Privacy Policy"
      })
    ];
    openSheet(
      "Your MILA Account",
      bodyItems,
      [
        el("button", { className: "btn btn-outline", type: "button", text: "Close", onClick: closeSheet }),
        el("button", {
          className: "btn btn-danger",
          type: "button",
          text: "Sign Out",
          onClick: async () => {
            closeSheet();
            await signOutUser();
          }
        })
      ]
    );
  }

  function resolveActiveFestival(cfg) {
    const mode = String((cfg && cfg.mode) || "AUTO").toUpperCase();
    if (mode === "OFF") return null;
    const ist = new Date(Date.now() + 330 * 60 * 1000);
    const year = ist.getUTCFullYear();
    const month = ist.getUTCMonth() + 1;
    const day = ist.getUTCDate();
    const diwaliMap = {
      2026: [1106, 1111], 2027: [1027, 1101], 2028: [1015, 1020],
      2029: [1103, 1108], 2030: [1024, 1029], 2031: [1112, 1117],
      2032: [1031, 1105], 2033: [1020, 1025], 2034: [1108, 1113],
      2035: [1028, 1102]
    };
    let season = "NONE";
    if (mode === "CHRISTMAS" || mode === "NEW_YEAR" || mode === "DIWALI") {
      season = mode;
    } else {
      const mmdd = month * 100 + day;
      if (month === 12 && day >= 20 && day <= 26) season = "CHRISTMAS";
      else if ((month === 12 && day >= 27) || (month === 1 && day <= 5)) season = "NEW_YEAR";
      else if (diwaliMap[year] && mmdd >= diwaliMap[year][0] && mmdd <= diwaliMap[year][1]) season = "DIWALI";
    }
    if (season === "NONE") return null;
    const displayNewYear = month === 12 ? year + 1 : year;
    const customHeadline = String((cfg && cfg.customHeadline) || "").trim();
    const customMessage = String((cfg && cfg.customMessage) || "").trim();
    if (season === "CHRISTMAS") {
      return {
        season,
        badge: "SEASON'S GREETINGS • CHRISTMAS",
        headline: customHeadline || "Merry Christmas from MILA Hospitality",
        subtitle: customMessage || "Wishing hospitality leaders, culinary teams, and partners a warm, joyful Christmas season.",
        bg: "linear-gradient(135deg, rgba(26,37,31,0.96), rgba(20,24,22,0.98))",
        border: "rgba(214,189,150,0.5)",
        accent: "#d6bd96"
      };
    }
    if (season === "NEW_YEAR") {
      return {
        season,
        badge: "CELEBRATING " + displayNewYear,
        headline: customHeadline || ("Happy New Year " + displayNewYear),
        subtitle: customMessage || ("Here is to landmark launches, thriving teams, and elevated hospitality standards in " + displayNewYear + "."),
        bg: "linear-gradient(135deg, rgba(27,31,39,0.96), rgba(19,23,21,0.98))",
        border: "rgba(235,211,167,0.55)",
        accent: "#ebd3a7"
      };
    }
    return {
      season: "DIWALI",
      badge: "FESTIVAL OF LIGHTS • DIWALI",
      headline: customHeadline || "Happy Diwali & Prosperous Year Ahead",
      subtitle: customMessage || "May this Diwali illuminate your properties, teams, and ventures with warmth, grace, and lasting prosperity.",
      bg: "linear-gradient(135deg, rgba(40,30,20,0.96), rgba(22,21,19,0.98))",
      border: "rgba(242,201,125,0.55)",
      accent: "#f2c97d"
    };
  }

  // Screen Renderers
  function renderHome(root) {
    const hero = state.data.homeHero || DEFAULT_HOME_HERO;
    // Luxury Hero Photo Banner
    root.appendChild(
      el("div", { className: "hero-card-photo" }, [
        el("img", { className: "hero-bg-img", src: "./hero-hotel.jpg", alt: "MILA Luxury Hospitality" }),
        el("div", { className: "hero-scrim" }, [
          el("span", { className: "pill pill-gold", text: hero.badge }),
          el("h1", { className: "serif", text: hero.headline }),
          el("p", { className: "muted-copy", text: hero.description })
        ])
      ])
    );

    // Automatic Festival Greeting Banner (Diwali, Christmas & New Year)
    const activeFestival = resolveActiveFestival(state.data.festivalConfig);
    if (activeFestival && state.dismissedFestival !== activeFestival.season) {
      root.appendChild(
        el("div", {
          className: "card",
          style: "background:" + activeFestival.bg + ";border:1px solid " + activeFestival.border + ";gap:6px;position:relative;"
        }, [
          el("div", { style: "display:flex;align-items:center;justify-content:space-between;gap:8px;" }, [
            el("span", { className: "eyebrow", style: "color:" + activeFestival.accent + ";", text: activeFestival.badge }),
            el("button", {
              type: "button",
              className: "icon-btn",
              "aria-label": "Dismiss festive greeting",
              text: "✕",
              style: "width:32px;height:32px;font-size:13px;",
              onClick: () => {
                state.dismissedFestival = activeFestival.season;
                renderActiveScreen();
              }
            })
          ]),
          el("div", { className: "serif", style: "font-size:20px;color:#f5f2eb;font-weight:700;", text: activeFestival.headline }),
          el("p", { className: "muted-copy", style: "margin:0;", text: activeFestival.subtitle })
        ])
      );
    }

    // Live Top Promo Banners
    if (state.data.banners && state.data.banners.length) {
      state.data.banners.forEach((b) => {
        root.appendChild(
          el("div", { className: "banner-card", onClick: () => openBannerSheet(b) }, [
            b.imageUrl ? el("img", { src: b.imageUrl, alt: b.headline }) : null,
            el("div", { className: "banner-inner" }, [
              el("span", { className: "pill pill-gold", text: b.tagLabel }),
              b.eyebrow ? el("div", { className: "eyebrow", text: b.eyebrow }) : null,
              el("div", { className: "serif", style: "font-size:19px;", text: b.headline }),
              b.subheadline ? el("p", { className: "muted-copy", text: b.subheadline }) : null,
              el("div", { style: "margin-top:6px;color:#d4af7a;font-size:13px;font-weight:700;", text: (b.ctaLabel || "Explore Details") + " →" })
            ])
          ])
        );
      });
    }

    // Impact Metrics & Track Record (Live editable & deletable from MILA Admin Portal)
    const activeTrack = state.data.trackRecord || Object.assign({}, DEFAULT_TRACK_RECORD, { metrics: IMPACT_METRICS });
    const activeMetrics = Array.isArray(activeTrack.metrics) ? activeTrack.metrics : IMPACT_METRICS;
    if (activeMetrics.length > 0) {
      const metricsGrid = el("div", { className: "metrics-grid" });
      activeMetrics.forEach((m) => {
        metricsGrid.appendChild(
          el("div", { className: "metric-tile" }, [
            el("div", { className: "metric-figure", text: m.figure }),
            el("div", { className: "metric-label", text: m.label }),
            el("div", { className: "metric-detail", text: m.detail })
          ])
        );
      });
      const headingKids = [
        el("div", { className: "eyebrow", text: activeTrack.eyebrow || DEFAULT_TRACK_RECORD.eyebrow }),
        el("h2", { className: "serif", text: activeTrack.title || DEFAULT_TRACK_RECORD.title })
      ];
      if (activeTrack.subtitle) {
        headingKids.push(el("p", { className: "muted-copy", style: "margin-top:4px;", text: activeTrack.subtitle }));
      }
      root.appendChild(
        el("div", { className: "stack-12" }, [
          el("div", { className: "section-heading" }, headingKids),
          metricsGrid
        ])
      );
    }

    // Core Business Divisions (Live editable & deletable from MILA Admin Portal)
    const activeDivisions = Array.isArray(state.data.divisions) ? state.data.divisions : DIVISIONS;
    const divHeading = state.data.divisionsHeading || DEFAULT_DIVISIONS_HEADING;
    if (activeDivisions.length > 0) {
      const divWrap = el("div", { className: "stack-12" });
      if (divHeading.showHeading !== false && (divHeading.eyebrow || divHeading.title || divHeading.subtitle)) {
        const divHeadingKids = [];
        if (divHeading.eyebrow) divHeadingKids.push(el("div", { className: "eyebrow", text: divHeading.eyebrow }));
        if (divHeading.title) divHeadingKids.push(el("h2", { className: "serif", text: divHeading.title }));
        if (divHeading.subtitle) divHeadingKids.push(el("p", { className: "muted-copy", style: "margin-top:4px;", text: divHeading.subtitle }));
        divWrap.appendChild(el("div", { className: "section-heading" }, divHeadingKids));
      }
      activeDivisions.forEach((d) => {
        const cardChildren = [
          el("div", { className: "eyebrow", text: "DIVISION " + d.code }),
          el("div", { className: "serif", style: "font-size:19px;", text: d.name })
        ];
        if (d.tagline) {
          cardChildren.push(el("div", { style: "color:#d4af7a;font-size:13px;font-weight:600;", text: d.tagline }));
        }
        if (d.desc) {
          cardChildren.push(el("p", { className: "muted-copy", text: d.desc }));
        }
        if (Array.isArray(d.highlights) && d.highlights.length) {
          const list = el("ul", { className: "bullet-list", style: "margin-top:8px;" });
          d.highlights.forEach((h) => list.appendChild(el("li", { text: h })));
          cardChildren.push(list);
        }
        divWrap.appendChild(
          el("div", { className: "card card-elevated", style: "cursor:pointer;", onClick: () => switchTab(d.tab || "services") }, cardChildren)
        );
      });
      root.appendChild(divWrap);
    }

    // Custom Front-End Sections created in MILA Admin Portal
    const frontEnd = state.data.homeFrontEnd || DEFAULT_HOME_FRONTEND;
    if (Array.isArray(frontEnd.customSections) && frontEnd.customSections.length > 0) {
      frontEnd.customSections.forEach((sec) => {
        const kids = [];
        if (sec.eyebrow) kids.push(el("div", { className: "eyebrow", text: sec.eyebrow }));
        if (sec.title) kids.push(el("div", { className: "serif", style: "font-size:19px;", text: sec.title }));
        if (sec.tagline) kids.push(el("div", { style: "color:#d4af7a;font-size:13px;font-weight:600;", text: sec.tagline }));
        if (sec.desc) kids.push(el("p", { className: "muted-copy", text: sec.desc }));
        if (sec.highlights && sec.highlights.length) {
          const list = el("ul", { className: "bullet-list", style: "margin-top:8px;" });
          sec.highlights.forEach((h) => list.appendChild(el("li", { text: h })));
          kids.push(list);
        }
        if (sec.ctaLabel) {
          kids.push(
            el("button", { className: "btn btn-outline btn-full", style: "margin-top:10px;", type: "button", text: sec.ctaLabel, onClick: () => switchTab(sec.tab || "contact") })
          );
        }
        root.appendChild(el("div", { className: "card card-elevated" }, kids));
      });
    }

    // Featured Mixology & Beverage Spotlight Card (Live Editable Photo + Copy + Hide/Delete)
    const mixCfg = frontEnd.mixology || DEFAULT_HOME_FRONTEND.mixology;
    if (mixCfg.visible !== false) {
      const mixImgSrc = mixCfg.imageUrl || "./mixology-bar.jpg";
      const mixImgWrap = el("div", {
        style: "position:relative;height:180px;overflow:hidden;border-radius:12px 12px 0 0;background:#191d1b;"
      }, [
        el("img", {
          src: mixImgSrc,
          alt: mixCfg.title || "Specialist Mixology & Beverage Lab",
          style: "width:100%;height:100%;object-fit:cover;display:block;"
        }),
        el("div", {
          style: "position:absolute;inset:0;background:linear-gradient(180deg, rgba(25,29,27,0.05) 0%, rgba(25,29,27,0.86) 100%);"
        }),
        mixCfg.eyebrow
          ? el("div", {
              style: "position:absolute;left:16px;right:16px;bottom:14px;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#d6bd96;",
              text: "🍸  " + mixCfg.eyebrow
            })
          : null
      ]);
      const mixBodyKids = [];
      if (mixCfg.title) mixBodyKids.push(el("div", { className: "serif", style: "font-size:21px;color:#f5f2eb;", text: mixCfg.title }));
      if (mixCfg.body) mixBodyKids.push(el("p", { className: "muted-copy", style: "margin:0;", text: mixCfg.body }));
      if (mixCfg.ctaLabel) {
        mixBodyKids.push(
          el("div", { style: "color:#d6bd96;font-size:13.5px;font-weight:600;margin-top:4px;", text: mixCfg.ctaLabel + "  →" })
        );
      }
      root.appendChild(
        el(
          "div",
          {
            className: "card card-elevated",
            style: "padding:0;overflow:hidden;cursor:pointer;",
            onClick: () => switchTab(mixCfg.tab || "services")
          },
          [
            mixImgWrap,
            el("div", { style: "padding:16px 18px;display:flex;flex-direction:column;gap:8px;" }, mixBodyKids)
          ]
        )
      );
    }

    // Selected Portfolio Preview on Home (shows uploaded hotel/restaurant/bar photos & logos live)
    const homePortItems = state.data.portfolio || [];
    if (homePortItems.length > 0) {
      const portPreviewWrap = el("div", { className: "stack-12" }, [
        el("div", { className: "section-heading" }, [
          el("div", { className: "eyebrow", text: "PORTFOLIO HIGHLIGHTS" }),
          el("h2", { className: "serif", text: "Selected Projects & Brands" }),
          el("p", { className: "muted-copy", style: "margin-top:4px;", text: "Hotels, restaurants, cafés & bars commissioned with MILA Hospitality." })
        ])
      ]);
      homePortItems.slice(0, 4).forEach((p) => {
        const coverSrc = resolvePortfolioImageSrc(p);
        portPreviewWrap.appendChild(
          el("div", { className: "card", style: "cursor:pointer;", onClick: () => switchTab("portfolio") }, [
            coverSrc
              ? el("img", {
                  src: coverSrc,
                  alt: p.property_name || "Hospitality Project",
                  className: "service-cover",
                  style: "margin-bottom:6px;"
                })
              : null,
            el("span", { className: "pill pill-gold", text: p.category || "Hospitality Project" }),
            el("div", { className: "serif", style: "font-size:19px;", text: p.property_name || "" }),
            el("div", { style: "color:#d4af7a;font-size:13px;", text: (p.location || "") + (p.scale ? " • " + p.scale : "") }),
            p.summary ? el("p", { className: "muted-copy", text: p.summary }) : null
          ])
        );
      });
      portPreviewWrap.appendChild(
        el("button", { className: "btn btn-outline btn-full", type: "button", text: "View Full Portfolio", onClick: () => switchTab("portfolio") })
      );
      root.appendChild(portPreviewWrap);
    }

    // Live Partner Reviews & Voices of Trust
    const revCfg = frontEnd.reviews || DEFAULT_HOME_FRONTEND.reviews;
    if (revCfg.visible !== false) {
      const revHeadingKids = [];
      if (revCfg.eyebrow) revHeadingKids.push(el("div", { className: "eyebrow", text: revCfg.eyebrow }));
      if (revCfg.title) revHeadingKids.push(el("h2", { className: "serif", text: revCfg.title }));
      if (revCfg.subtitle) revHeadingKids.push(el("p", { className: "muted-copy", style: "margin-top:4px;", text: revCfg.subtitle }));
      const revWrap = el("div", { className: "stack-12" }, [
        el("div", { className: "section-heading" }, revHeadingKids)
      ]);
      const reviews = state.data.testimonials || [];
      if (!reviews.length) {
        revWrap.appendChild(el("div", { className: "card" }, [el("p", { className: "muted-copy", text: "Be the first to share your experience with MILA Hospitality." })]));
      } else {
        reviews.forEach((r) => {
          const stars = "★".repeat(Math.max(1, Math.min(5, Number(r.rating || 5))));
          revWrap.appendChild(
            el("div", { className: "card" }, [
              el("div", { className: "stars", text: stars }),
              el("p", { style: "margin:0;font-style:italic;", text: '"' + (r.quote || "") + '"' }),
              el("div", { style: "font-weight:700;color:#d4af7a;font-size:13px;", text: r.attribution_role || "Client Partner" }),
              r.engagement_context ? el("div", { style: "font-size:12px;color:#989082;", text: r.engagement_context }) : null,
              r.admin_reply
                ? el("div", { className: "reply-box" }, [
                    el("div", { className: "eyebrow", style: "margin-bottom:4px;", text: "Response from MILA Hospitality" }),
                    el("div", { text: r.admin_reply })
                  ])
                : null
            ])
          );
        });
      }
      revWrap.appendChild(
        el("button", { className: "btn btn-outline btn-full", type: "button", text: revCfg.ctaLabel || "Write a Review", onClick: openWriteReviewSheet })
      );
      root.appendChild(revWrap);
    }

    // Contact Card
    const c = state.data.contact || DEFAULT_CONTACT;
    const contactCfg = frontEnd.contact || DEFAULT_HOME_FRONTEND.contact;
    if (contactCfg.visible !== false) {
      root.appendChild(
        el("div", { className: "card card-deep" }, [
          contactCfg.eyebrow ? el("div", { className: "eyebrow", text: contactCfg.eyebrow }) : null,
          contactCfg.title ? el("div", { className: "serif", style: "font-size:21px;", text: contactCfg.title }) : null,
          c.phone ? el("div", { style: "font-size:14px;font-weight:600;", text: "☏  " + c.phone }) : null,
          c.email ? el("div", { style: "font-size:14px;font-weight:600;", text: "✉  " + c.email }) : null,
          contactCfg.body ? el("p", { className: "muted-copy", text: contactCfg.body }) : null,
          el("p", { className: "muted-copy", text: c.responseWindow || DEFAULT_CONTACT.responseWindow }),
          el("div", { className: "btn-row" }, [
            el("button", { className: "btn btn-gold", type: "button", text: contactCfg.ctaLabel || "Contact Us", onClick: () => switchTab("contact") }),
            el("button", { className: "btn btn-outline", type: "button", text: "Our Services", onClick: () => switchTab("services") })
          ])
        ])
      );
    }
  }

  function renderServices(root) {
    const allSvcs = state.data.services || [];
    if (state.selectedServiceSlug) {
      const svc = allSvcs.find((s) => (s.slug || s.id) === state.selectedServiceSlug) || allSvcs[0];
      if (svc) {
        renderServiceDetail(root, svc);
        return;
      }
      state.selectedServiceSlug = null;
    }

    const svcCfg = (state.data.innerPages && state.data.innerPages.services) || DEFAULT_INNER_PAGES.services;
    root.appendChild(
      el("div", { className: "section-heading" }, [
        svcCfg.eyebrow ? el("div", { className: "eyebrow", text: svcCfg.eyebrow }) : null,
        el("h2", { className: "serif", text: svcCfg.title }),
        svcCfg.subtitle ? el("p", { className: "muted-copy", text: svcCfg.subtitle }) : null
      ])
    );

    const divs = ["ALL"].concat(Array.from(new Set(allSvcs.map((s) => s.division_name).filter(Boolean))));
    const chips = el("div", { className: "chips-row" });
    divs.forEach((d) => {
      chips.appendChild(
        el("button", {
          type: "button",
          className: "chip" + (state.serviceFilter === d ? " active" : ""),
          text: d === "ALL" ? "All (" + allSvcs.length + ")" : d,
          onClick: () => {
            state.serviceFilter = d;
            renderScreen();
          }
        })
      );
    });
    root.appendChild(chips);

    const visible = state.serviceFilter === "ALL" ? allSvcs : allSvcs.filter((s) => s.division_name === state.serviceFilter);
    if (!visible.length) {
      root.appendChild(el("div", { className: "card" }, [el("p", { className: "muted-copy", text: "No published services in this category right now." })]));
      return;
    }

    visible.forEach((s, idx) => {
      const badge = String(s.sort_order || idx + 1).padStart(2, "0");
      const deliverables = Array.isArray(s.deliverables) ? s.deliverables.slice(0, 3) : [];
      root.appendChild(
        el("div", { className: "card" }, [
          isSafeImageSrc(s.image_url) ? el("img", { src: s.image_url, alt: s.title, className: "service-cover" }) : null,
          el("div", { style: "display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;" }, [
            el("span", { className: "pill pill-gold", text: badge + " • " + (s.division_name || "MILA Consultancy") }),
            el("span", { style: "font-size:12px;color:#989082;", text: s.typical_timeline || "" })
          ]),
          el("div", { className: "serif", style: "font-size:20px;", text: s.title || "" }),
          s.subtitle ? el("div", { style: "color:#d4af7a;font-size:13px;font-weight:600;", text: s.subtitle }) : null,
          s.summary ? el("p", { className: "muted-copy", text: s.summary }) : null,
          deliverables.length
            ? el("ul", { className: "bullet-list" }, deliverables.map((d) => el("li", null, [el("span", { className: "bullet-dot", text: "✓" }), el("span", { text: d })])))
            : null,
          el("div", { className: "btn-row", style: "margin-top:6px;" }, [
            el("button", { className: "btn btn-outline", type: "button", text: "View Details", onClick: () => openServiceDetail(s.slug || s.id) }),
            el("button", { className: "btn btn-gold", type: "button", text: "Enquire Now", onClick: () => openEnquirySheet(s.service_type, s.title) })
          ])
        ])
      );
    });

    if (svcCfg.showMixologySection !== false) {
      const expCfg = (state.data.innerPages && state.data.innerPages.expertise) || DEFAULT_INNER_PAGES.expertise;
      const sigs = Array.isArray(expCfg.signatures) ? expCfg.signatures : [];
      const mixKids = [
        svcCfg.mixologyEyebrow ? el("div", { className: "eyebrow", text: svcCfg.mixologyEyebrow }) : null,
        el("div", { className: "serif", style: "font-size:21px;", text: svcCfg.mixologyTitle }),
        el("img", { src: svcCfg.mixologyImageUrl || "./mixology-bar.jpg", alt: svcCfg.mixologyTitle, className: "service-cover" })
      ];
      if (Array.isArray(svcCfg.mixologyHonors) && svcCfg.mixologyHonors.length) {
        mixKids.push(
          el("ul", { className: "bullet-list" }, svcCfg.mixologyHonors.map((h) => el("li", null, [el("span", { className: "bullet-dot", text: "🍸" }), el("span", { text: h })])))
        );
      }
      if (sigs.length) {
        if (svcCfg.signaturesHeading) {
          mixKids.push(el("div", { className: "eyebrow", style: "margin-top:8px;", text: svcCfg.signaturesHeading }));
        }
        sigs.forEach((sig) => {
          mixKids.push(
            el("div", { style: "background:#141816;border-radius:10px;padding:12px;border:1px solid rgba(212,175,122,0.16);" }, [
              el("div", { style: "color:#d4af7a;font-weight:700;font-size:14px;", text: sig.name || "" }),
              sig.inspiration ? el("div", { style: "font-size:11px;color:#989082;margin-top:2px;", text: sig.inspiration }) : null,
              sig.tastingNotes ? el("p", { className: "muted-copy", style: "margin:4px 0 0;", text: sig.tastingNotes }) : null,
              sig.glassAndGarnish ? el("div", { style: "font-size:11px;color:#f5f2eb;margin-top:4px;", text: sig.glassAndGarnish }) : null
            ])
          );
        });
      }
      mixKids.push(
        el("button", { className: "btn btn-gold btn-full", type: "button", text: svcCfg.mixologyCta || "Enquire About Bar & Beverage Consultancy", onClick: () => openEnquirySheet("BAR_BEVERAGE_CONSULTANCY", svcCfg.mixologyTitle) })
      );
      root.appendChild(el("div", { className: "card card-elevated" }, mixKids));
    }
  }

  function renderServiceDetail(root, svc) {
    root.appendChild(
      el("button", {
        className: "btn btn-outline btn-sm",
        type: "button",
        text: "← Back to All Services",
        onClick: () => {
          state.selectedServiceSlug = null;
          renderScreen();
        }
      })
    );

    root.appendChild(
      el("div", { className: "hero-card" }, [
        isSafeImageSrc(svc.image_url) ? el("img", { src: svc.image_url, alt: svc.title, className: "service-cover" }) : null,
        el("span", { className: "pill pill-gold", text: (svc.division_name || "MILA Consultancy") + (svc.typical_timeline ? " • " + svc.typical_timeline : "") }),
        el("h1", { className: "serif", text: svc.title || "" }),
        svc.subtitle ? el("div", { style: "color:#d4af7a;font-weight:600;", text: svc.subtitle }) : null
      ])
    );

    if (svc.detailed_description || svc.summary) {
      root.appendChild(
        el("div", { className: "card" }, [
          el("div", { className: "eyebrow", text: "OVERVIEW & ADVISORY MANDATE" }),
          el("p", { className: "muted-copy", text: svc.detailed_description || svc.summary })
        ])
      );
    }

    function addListCard(eyebrow, title, items, elevated) {
      if (!Array.isArray(items) || !items.length) return;
      root.appendChild(
        el("div", { className: "card" + (elevated ? " card-elevated" : "") }, [
          el("div", { className: "eyebrow", text: eyebrow }),
          el("div", { className: "serif", style: "font-size:19px;", text: title }),
          el("ul", { className: "bullet-list" }, items.map((p) => el("li", null, [el("span", { className: "bullet-dot", text: "✓" }), el("span", { text: p })])))
        ])
      );
    }

    addListCard("Scope of Engagement", "Services Included", svc.services_included, false);
    addListCard("Commercial & Strategic Value", "Benefits for Business Owners", svc.owner_benefits, true);
    addListCard("Tangible Outputs", "Deliverables", svc.deliverables, false);

    root.appendChild(
      el("div", { className: "card card-deep" }, [
        el("div", { className: "eyebrow", text: "COMMISSION THIS PRACTICE" }),
        el("div", { className: "serif", style: "font-size:19px;", text: "Ready to Discuss " + (svc.title || "This Service") + "?" }),
        el("button", { className: "btn btn-gold btn-full", type: "button", text: "Enquire Now", onClick: () => openEnquirySheet(svc.service_type, svc.title) })
      ])
    );
  }

  function resolvePortfolioImageSrc(p) {
    if (p && isSafeImageSrc(p.image_url)) return p.image_url;
    const key = String((p && p.image_key) || "").toLowerCase();
    if (key.includes("mixology") || key.includes("bar")) return "./mixology-bar.jpg";
    return "./hero-hotel.jpg";
  }

  function renderPortfolio(root) {
    const items = state.data.portfolio || [];
    const portCfg = (state.data.innerPages && state.data.innerPages.portfolio) || DEFAULT_INNER_PAGES.portfolio;
    root.appendChild(
      el("div", { className: "section-heading" }, [
        portCfg.eyebrow ? el("div", { className: "eyebrow", text: portCfg.eyebrow }) : null,
        el("h2", { className: "serif", text: portCfg.title }),
        portCfg.subtitle ? el("p", { className: "muted-copy", text: portCfg.subtitle }) : null
      ])
    );

    if (!items.length) {
      root.appendChild(el("div", { className: "card" }, [el("p", { className: "muted-copy", text: "Portfolio projects published from the MILA Admin Panel appear here live." })]));
      return;
    }

    items.forEach((p) => {
      const outcomes = Array.isArray(p.outcomes) ? p.outcomes : [];
      const coverSrc = resolvePortfolioImageSrc(p);
      const coverImg = coverSrc
        ? el("img", {
            src: coverSrc,
            alt: p.property_name || "Hospitality Project",
            className: "service-cover",
            style: "margin-bottom:10px;"
          })
        : null;
      root.appendChild(
        el("div", { className: "card" }, [
          coverImg,
          el("span", { className: "pill pill-gold", text: p.category || "Hospitality Project" }),
          el("div", { className: "serif", style: "font-size:20px;", text: p.property_name || "" }),
          el("div", { style: "color:#d4af7a;font-size:13px;", text: (p.location || "") + (p.scale ? " • " + p.scale : "") }),
          p.summary ? el("p", { className: "muted-copy", text: p.summary }) : null,
          outcomes.length
            ? el("ul", { className: "bullet-list" }, outcomes.map((o) => el("li", null, [el("span", { className: "bullet-dot", text: "✓" }), el("span", { text: o })])))
            : null,
          el("button", { className: "btn btn-outline btn-full", type: "button", text: portCfg.commissionCtaLabel || "Enquire About Similar Mandate", onClick: () => openEnquirySheet("HOSPITALITY_PRE_OPENING", p.property_name) })
        ])
      );
    });
  }

  function openRetentionTermsSheet() {
    const rules = [
      ["Verified MILA Placement Only", "Applicable to candidates hired through MILA Hospitality Consultant at verified partner hotels, restaurants, cafes, bars, or resorts."],
      ["60 Continuous Working Days", "Complete 60 continuous days of active employment with your joining property, verified via employer joining confirmation and 2 months of salary or attendance proof."],
      ["Flat ₹3,000 Direct UPI Payout", "Same flat ₹3,000 reward for every role — kitchen, bar, F&B service, housekeeping, front office, and management — transferred directly to your personal verified UPI or bank account."],
      ["Fair-Use Eligibility", "Limited to one retention reward per candidate within a 12-month period. Resignation, absconding, or termination prior to completing 60 continuous days is not eligible."]
    ];

    const bodyNodes = [
      el("div", { className: "eyebrow", text: "MILA RETENTION PROGRAMME" }),
      el("p", {
        className: "muted-copy",
        text: "Flat ₹3,000 reward across every hospitality role and department, with zero fee for candidates."
      }),
      ...rules.map(([title, body]) =>
        el("div", { className: "retention-term-item" }, [
          el("div", { className: "retention-term-title", text: title }),
          el("div", { className: "retention-term-body", text: body })
        ])
      ),
      el("div", {
        className: "retention-ethos",
        text: "Better people. Stronger teams. Better hospitality."
      })
    ];

    openSheet("₹3,000 MILA Retention Reward Terms", bodyNodes, [
      el("button", {
        className: "btn btn-gold btn-full",
        type: "button",
        text: "Apply Now & Earn ₹3,000 →",
        onClick: () => {
          closeSheet();
          openCandidateProfileSheet();
        }
      })
    ]);
  }

  function renderCareers(root) {
    const roles = state.data.vacancies || [];
    const carCfg = (state.data.innerPages && state.data.innerPages.careers) || DEFAULT_INNER_PAGES.careers;
    root.appendChild(
      el("div", { className: "section-heading" }, [
        carCfg.eyebrow ? el("div", { className: "eyebrow", text: carCfg.eyebrow }) : null,
        el("h2", { className: "serif", text: carCfg.title }),
        carCfg.subtitle ? el("p", { className: "muted-copy", text: carCfg.subtitle }) : null
      ])
    );

    root.appendChild(
      el("div", { className: "retention-banner-card" }, [
        el("div", { className: "retention-banner-bg" }, [
          el("img", { src: "./retention-hospitality-team.jpg", alt: "" })
        ]),
        el("div", { className: "retention-banner-scrim" }),
        el("div", { className: "retention-banner-glow" }),
        el("div", { className: "retention-banner-inner" }, [
          el("div", { className: "retention-pill", text: "✦ MILA RETENTION REWARD • ZERO FEE" }),
          el("div", { className: "retention-tagline" }, [
            document.createTextNode("We Hire. We Support."),
            document.createElement("br"),
            el("span", { text: "We Reward." })
          ]),
          el("div", { className: "retention-callout" }, [
            el("span", { className: "retention-amount", text: "₹3,000" }),
            el("span", { className: "retention-label", text: "Retention Reward" }),
            el("span", { className: "retention-flat-pill", text: "FLAT FOR ALL ROLES" })
          ]),
          el("p", {
            className: "retention-copy",
            text: "Your career matters to us. Complete 60 days with your employer and earn a ₹3,000 MILA Retention Reward."
          }),
          el("div", { className: "retention-steps" }, [
            el("div", { className: "retention-step-cell" }, [
              el("span", { className: "retention-step-badge", text: "✎" }),
              el("span", { className: "retention-step-lbl", text: "1. Apply Free" })
            ]),
            el("span", { className: "retention-step-sep", text: "→" }),
            el("div", { className: "retention-step-cell" }, [
              el("span", { className: "retention-step-badge", text: "60" }),
              el("span", { className: "retention-step-lbl", text: "2. Complete 60 Days" })
            ]),
            el("span", { className: "retention-step-sep", text: "→" }),
            el("div", { className: "retention-step-cell" }, [
              el("span", { className: "retention-step-badge", text: "₹" }),
              el("span", { className: "retention-step-lbl", text: "3. Earn ₹3,000 UPI" })
            ])
          ]),
          el("div", { className: "retention-ethos", text: "Better people. Stronger teams. Better hospitality." }),
          el("button", {
            className: "retention-cta-btn",
            type: "button",
            text: "Apply Now & Earn ₹3,000 →",
            onClick: () => {
              if (roles.length) {
                const firstJobCard = root.querySelector(".career-job-card");
                if (firstJobCard) {
                  firstJobCard.scrollIntoView({ behavior: "smooth", block: "start" });
                  return;
                }
              }
              openCandidateProfileSheet();
            }
          }),
          el("button", {
            className: "retention-terms-link",
            type: "button",
            text: "View Programme Terms",
            onClick: openRetentionTermsSheet
          }),
          el("div", {
            className: "retention-disclaimer",
            text: "*Verified MILA placements. Subject to programme terms."
          })
        ])
      ])
    );

    root.appendChild(
      el("div", { className: "card card-elevated" }, [
        el("div", { className: "eyebrow", text: carCfg.hubEyebrow || "CANDIDATE CV & DEPARTMENT" }),
        el("div", { className: "serif", style: "font-size:18px;", text: carCfg.iosHubTitle || "Update Your CV Profile in Seconds" }),
        el("p", { className: "muted-copy", text: carCfg.iosHubBody || "Quickly tap your hospitality department." }),
        el("button", { className: "btn btn-outline btn-full", type: "button", text: carCfg.secondaryCta || "Update My CV / Department", onClick: openCandidateProfileSheet })
      ])
    );

    if (!roles.length) {
      root.appendChild(el("div", { className: "card" }, [el("p", { className: "muted-copy", text: "No open vacancies published right now. Check back soon or contact our partner desk." })]));
      return;
    }

    roles.forEach((job) => {
      const rawMandates = Array.isArray(job.key_mandates) ? job.key_mandates : [];
      const bannerEntry = rawMandates.find((m) => String(m || "").startsWith("__MILA_BANNER__:"));
      const taglineEntry = rawMandates.find((m) => String(m || "").startsWith("__MILA_TAGLINE__:"));
      const rawBannerUrl = bannerEntry ? String(bannerEntry).slice("__MILA_BANNER__:".length).trim() : "";
      const bannerUrl = isSafeImageSrc(rawBannerUrl) ? rawBannerUrl : "";
      const tagline = taglineEntry ? String(taglineEntry).slice("__MILA_TAGLINE__:".length).trim() : "";

      const cardStyle = bannerUrl
        ? "border-color:rgba(212,175,122,0.38);"
        : "background-image:linear-gradient(180deg, rgba(13,20,17,0.70) 0%, rgba(13,20,17,0.92) 56%, rgba(13,20,17,0.98) 100%), url('./retention-hospitality-team.jpg');background-size:cover;background-position:center top;border-color:rgba(212,175,122,0.34);";

      root.appendChild(
        el("div", { className: "card career-job-card", style: cardStyle }, [
          bannerUrl
            ? el("img", {
                src: bannerUrl,
                alt: job.title || "Requirement Poster",
                style:
                  "width:100%;max-height:360px;object-fit:contain;border-radius:14px;background:#0b110e;border:1px solid rgba(212,175,122,0.3);margin-bottom:4px;"
              })
            : null,
          el("div", { style: "display:flex;gap:6px;flex-wrap:wrap;align-items:center;" }, [
            job.is_urgent ? el("span", { className: "pill pill-emerald", text: "URGENT HIRING" }) : null,
            job.category ? el("span", { className: "pill pill-gold", text: String(job.category).replace(/_/g, " ") }) : null,
            bannerUrl ? el("span", { className: "pill pill-gold", text: "POSTER" }) : null
          ]),
          el("div", { className: "serif", style: "font-size:20px;line-height:1.25;", text: job.title || "" }),
          tagline
            ? el("div", {
                style:
                  "background:rgba(212,175,122,0.14);border:1px solid rgba(212,175,122,0.36);border-radius:10px;padding:7px 10px;color:#f1d9ae;font-size:13px;font-weight:600;",
                text: "✨ " + tagline
              })
            : null,
          el("div", { style: "display:flex;gap:8px;flex-wrap:wrap;align-items:center;" }, [
            job.location
              ? el("span", {
                  style:
                    "display:inline-flex;align-items:center;gap:4px;background:rgba(212,175,122,0.16);border:1px solid rgba(212,175,122,0.44);color:#f3d8a8;border-radius:999px;padding:4px 10px;font-size:12px;font-weight:600;",
                  text: "📍 " + job.location
                })
              : null,
            job.property_tier || job.compensation
              ? el("span", {
                  style: "color:#d4af7a;font-size:13px;",
                  text: [job.property_tier, job.compensation].filter(Boolean).join(" • ")
                })
              : null
          ]),
          job.summary && !bannerUrl ? el("p", { className: "muted-copy", text: job.summary }) : null,
          el("button", { className: "btn btn-gold btn-full", type: "button", text: "Apply Now", onClick: () => openApplyJobSheet(job) })
        ])
      );
    });
  }

  function renderAbout(root) {
    const cfgA = (state.data.innerPages && state.data.innerPages.about) || DEFAULT_INNER_PAGES.about;
    root.appendChild(
      el("div", { className: "section-heading" }, [
        cfgA.eyebrow ? el("div", { className: "eyebrow", text: cfgA.eyebrow }) : null,
        el("h2", { className: "serif", text: cfgA.title }),
        cfgA.subtitle ? el("p", { className: "muted-copy", text: cfgA.subtitle }) : null
      ])
    );
    root.appendChild(el("img", { src: cfgA.heroImageUrl || "./hero-hotel.jpg", alt: cfgA.title, className: "service-cover", style: "height:200px;object-fit:cover;border-radius:16px;" }));

    function buildFounderProfileCard(profile, isPrimary) {
      const children = [];
      if (profile.imageUrl) {
        children.push(
          el("img", {
            src: profile.imageUrl,
            alt: profile.name || (isPrimary ? "MILA Founder" : "MILA Co-Founder"),
            className: "service-cover",
            style: "height:" + (isPrimary ? "250px" : "220px") + ";object-fit:cover;object-position:top center;border-radius:14px;border:1px solid rgba(212,175,122,0.4);"
          })
        );
      }
      if (profile.badge) children.push(el("span", { className: "pill pill-gold", text: profile.badge }));
      if (profile.name) children.push(el("div", { className: "serif", style: "font-size:" + (isPrimary ? "22px" : "19px") + ";color:#f5f2eb;font-weight:700;", text: profile.name }));
      if (profile.title) children.push(el("div", { style: "font-size:14px;color:#d6bd96;font-weight:600;", text: profile.title }));
      if (profile.credentials) children.push(el("div", { style: "font-size:12px;color:#989082;", text: profile.credentials }));
      if (profile.bio) children.push(el("p", { className: "muted-copy", style: "margin:4px 0 0;white-space:pre-line;", text: profile.bio }));
      if (profile.quote) {
        children.push(
          el("div", {
            style: "margin-top:6px;padding:12px 14px;border-left:3px solid #d6bd96;background:rgba(12,15,14,0.65);border-radius:8px;font-style:italic;color:#f5f2eb;font-size:13px;",
            text: "“" + profile.quote + "”"
          })
        );
      }
      return el("div", { className: "card card-elevated", style: "gap:10px;" }, children);
    }

    const hasFounder = cfgA.showFounder !== false && (cfgA.founderName || cfgA.founderBio || cfgA.founderImageUrl);
    if (hasFounder) {
      root.appendChild(
        buildFounderProfileCard(
          {
            badge: cfgA.founderBadge,
            name: cfgA.founderName,
            title: cfgA.founderTitle,
            credentials: cfgA.founderCredentials,
            bio: cfgA.founderBio,
            quote: cfgA.founderQuote,
            imageUrl: cfgA.founderImageUrl
          },
          true
        )
      );
    }

    const visibleCoFounders = cfgA.showFounder !== false && Array.isArray(cfgA.coFounders)
      ? cfgA.coFounders.filter((cf) => cf && (cf.name || cf.bio || cf.imageUrl))
      : [];
    if (visibleCoFounders.length) {
      root.appendChild(
        el("div", { className: "section-heading", style: "margin-top:6px;" }, [
          el("div", { className: "eyebrow", text: "MILA LEADERSHIP" }),
          el("h3", { className: "serif", style: "margin:0;", text: cfgA.coFoundersHeading || "Co-Founders & Founding Partners" })
        ])
      );
      visibleCoFounders.forEach((cf) => {
        root.appendChild(buildFounderProfileCard(cf, false));
      });
    }

    if (cfgA.showBanner !== false) {
      root.appendChild(
        el("div", { className: "card card-elevated" }, [
          cfgA.bannerBadge ? el("span", { className: "pill pill-gold", text: cfgA.bannerBadge }) : null,
          el("div", { className: "serif", style: "font-size:20px;", text: cfgA.bannerTitle }),
          cfgA.bannerBody ? el("p", { className: "muted-copy", text: cfgA.bannerBody }) : null
        ])
      );
    }

    if (cfgA.charterEyebrow || cfgA.charterTitle) {
      root.appendChild(
        el("div", { className: "section-heading" }, [
          cfgA.charterEyebrow ? el("div", { className: "eyebrow", text: cfgA.charterEyebrow }) : null,
          cfgA.charterTitle ? el("h3", { className: "serif", style: "margin:0;", text: cfgA.charterTitle }) : null
        ])
      );
    }

    (cfgA.principles || []).forEach((p) => {
      root.appendChild(
        el("div", { className: "card" }, [
          el("div", { style: "font-weight:700;color:#f5f2eb;font-size:15px;", text: p.title || "" }),
          p.desc ? el("p", { className: "muted-copy", style: "margin:4px 0 0;", text: p.desc }) : null
        ])
      );
    });

    const regKids = [];
    if (cfgA.coverageHeading) regKids.push(el("div", { className: "eyebrow", text: cfgA.coverageHeading }));
    (cfgA.regions || []).forEach((r) => {
      regKids.push(
        el("div", { style: "border-top:1px solid rgba(212,175,122,0.16);padding-top:10px;" }, [
          el("div", { style: "font-weight:700;font-size:14px;color:#f5f2eb;", text: r.region || "" }),
          r.detail ? el("div", { style: "font-size:12px;color:#989082;margin-top:2px;", text: r.detail }) : null
        ])
      );
    });
    regKids.push(
      el("div", { className: "btn-row", style: "margin-top:8px;" }, [
        el("button", { className: "btn btn-gold", type: "button", text: cfgA.primaryCta || "Contact Us", onClick: () => switchTab("contact") }),
        el("button", { className: "btn btn-outline", type: "button", text: cfgA.secondaryCta || "MILA Academy", onClick: () => switchTab("expertise") })
      ])
    );
    root.appendChild(el("div", { className: "card card-deep" }, regKids));
  }

  function renderIndustries(root) {
    const cfgI = (state.data.innerPages && state.data.innerPages.industries) || DEFAULT_INNER_PAGES.industries;
    root.appendChild(
      el("div", { className: "section-heading" }, [
        cfgI.eyebrow ? el("div", { className: "eyebrow", text: cfgI.eyebrow }) : null,
        el("h2", { className: "serif", text: cfgI.title }),
        cfgI.subtitle ? el("p", { className: "muted-copy", text: cfgI.subtitle }) : null
      ])
    );

    (cfgI.sectors || []).forEach((sec) => {
      const imgSrc = isSafeImageSrc(sec.imageUrl) ? sec.imageUrl : (sec.imageKey === "mixology_bar" ? "./mixology-bar.jpg" : "./hero-hotel.jpg");
      const focus = Array.isArray(sec.advisoryFocus) ? sec.advisoryFocus : [];
      root.appendChild(
        el("div", { className: "card" }, [
          el("img", { src: imgSrc, alt: sec.name || "", className: "service-cover" }),
          sec.regions ? el("div", { className: "eyebrow", text: sec.regions }) : null,
          el("div", { className: "serif", style: "font-size:20px;", text: sec.name || "" }),
          sec.overview ? el("p", { className: "muted-copy", text: sec.overview }) : null,
          focus.length
            ? el("ul", { className: "bullet-list" }, focus.map((f) => el("li", null, [el("span", { className: "bullet-dot", text: "✓" }), el("span", { text: f })])))
            : null,
          el("button", { className: "btn btn-gold btn-full", type: "button", text: cfgI.cardCtaLabel || "Request Sector Advisory", onClick: () => openEnquirySheet(sec.serviceType || "HOSPITALITY_PRE_OPENING", sec.name) })
        ])
      );
    });

    if (cfgI.bottomCtaLabel) {
      root.appendChild(el("button", { className: "btn btn-outline btn-full", type: "button", text: cfgI.bottomCtaLabel, onClick: () => switchTab("portfolio") }));
    }
  }

  function renderExpertise(root) {
    const cfgE = (state.data.innerPages && state.data.innerPages.expertise) || DEFAULT_INNER_PAGES.expertise;
    root.appendChild(
      el("div", { className: "section-heading" }, [
        cfgE.eyebrow ? el("div", { className: "eyebrow", text: cfgE.eyebrow }) : null,
        el("h2", { className: "serif", text: cfgE.title }),
        cfgE.subtitle ? el("p", { className: "muted-copy", text: cfgE.subtitle }) : null
      ])
    );

    (cfgE.pillars || []).forEach((p) => {
      const caps = Array.isArray(p.capabilities) ? p.capabilities : [];
      root.appendChild(
        el("div", { className: "card" }, [
          el("div", { style: "display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;" }, [
            el("div", { className: "eyebrow", text: "DISCIPLINE " + (p.code || "01") }),
            p.headlineMetric ? el("span", { className: "pill pill-gold", text: p.headlineMetric }) : null
          ]),
          el("div", { className: "serif", style: "font-size:20px;", text: p.title || "" }),
          p.summary ? el("p", { className: "muted-copy", text: p.summary }) : null,
          caps.length
            ? el("ul", { className: "bullet-list" }, caps.map((c) => el("li", null, [el("span", { className: "bullet-dot", text: "✓" }), el("span", { text: c })])))
            : null,
          el("button", { className: "btn btn-outline btn-full", type: "button", text: cfgE.disciplineCtaLabel || "Engage This Discipline", onClick: () => openEnquirySheet(p.serviceType || "HOSPITALITY_PRE_OPENING", p.title) })
        ])
      );
    });

    if (cfgE.showMixologyBenchmarks !== false) {
      const bKids = [];
      if (cfgE.benchmarksHeading) bKids.push(el("div", { className: "eyebrow", text: cfgE.benchmarksHeading }));
      bKids.push(el("img", { src: cfgE.benchmarksImageUrl || "./mixology-bar.jpg", alt: cfgE.benchmarksHeading || "Mixology Lab", className: "service-cover" }));
      (cfgE.signatures || []).forEach((sig) => {
        bKids.push(
          el("div", { style: "background:#141816;border-radius:10px;padding:12px;border:1px solid rgba(212,175,122,0.16);" }, [
            el("div", { style: "color:#d4af7a;font-weight:700;font-size:14px;", text: "🍸  " + (sig.name || "") }),
            sig.tastingNotes ? el("p", { className: "muted-copy", style: "margin:4px 0 0;", text: sig.tastingNotes }) : null,
            sig.glassAndGarnish ? el("div", { style: "font-size:11px;color:#989082;margin-top:4px;", text: sig.glassAndGarnish }) : null
          ])
        );
      });
      bKids.push(
        el("button", { className: "btn btn-gold btn-full", type: "button", text: cfgE.benchmarksCta || "Commission Beverage or Academy Training", onClick: () => openEnquirySheet("BAR_BEVERAGE_CONSULTANCY", "MILA Mixology & Academy") })
      );
      root.appendChild(el("div", { className: "card card-elevated" }, bKids));
    }
  }

  function renderContact(root) {
    const c = state.data.contact || DEFAULT_CONTACT;
    const safePhone = String(c.phone || "").trim();
    const safeEmail = String(c.email || "").trim();
    const dialTarget = safePhone.replace(/[^+\d]/g, "");

    root.appendChild(
      el("div", { className: "section-heading" }, [
        el("div", { className: "eyebrow", text: "Contact Us" }),
        el("h2", { className: "serif", text: "Connect With MILA Partners" }),
        el("p", { className: "muted-copy", text: "Connect with MILA Consultancy, MILA Talent, and MILA Academy & Expertise across India, South Asia, GCC, and international markets." })
      ])
    );

    const directChildren = [el("div", { className: "eyebrow", text: "DIRECT PARTNER CONTACT" })];
    if (safePhone) {
      directChildren.push(
        el("a", { className: "contact-row", href: "tel:" + dialTarget }, [
          el("div", { className: "contact-icon", text: "☏" }),
          el("div", null, [
            el("div", { style: "font-size:11px;color:#989082;", text: "Phone" }),
            el("div", { style: "font-size:16px;font-weight:700;", text: safePhone })
          ])
        ])
      );
    }
    if (safeEmail) {
      directChildren.push(
        el("a", { className: "contact-row", href: "mailto:" + encodeURIComponent(safeEmail) + "?subject=MILA%20Hospitality%20Enquiry" }, [
          el("div", { className: "contact-icon", text: "✉" }),
          el("div", null, [
            el("div", { style: "font-size:11px;color:#989082;", text: "Email" }),
            el("div", { style: "font-size:15px;font-weight:700;word-break:break-all;", text: safeEmail })
          ])
        ])
      );
    }
    directChildren.push(
      el(
        "a",
        {
          className: "contact-row",
          href: "https://www.instagram.com/milahospitalityconsultant/",
          target: "_blank",
          rel: "noopener noreferrer"
        },
        [
          el("div", { className: "contact-icon", text: "◎" }),
          el("div", null, [
            el("div", { style: "font-size:11px;color:#989082;", text: "Instagram" }),
            el("div", { style: "font-size:15px;font-weight:700;", text: "@milahospitalityconsultant" })
          ])
        ]
      )
    );

    if (!safePhone && !safeEmail) {
      directChildren.push(el("p", { className: "muted-copy", text: "Direct phone and email details will be updated soon by the MILA partner desk." }));
    } else {
      const btnRow = el("div", { className: "btn-row", style: "margin-top:4px;" });
      if (safePhone) btnRow.appendChild(el("a", { className: "btn btn-gold", href: "tel:" + dialTarget, text: "Call Now" }));
      if (safeEmail) btnRow.appendChild(el("a", { className: "btn btn-outline", href: "mailto:" + encodeURIComponent(safeEmail) + "?subject=MILA%20Hospitality%20Enquiry", text: "Email Us" }));
      directChildren.push(btnRow);
    }
    root.appendChild(el("div", { className: "card" }, directChildren));

    const contactCfg = (state.data.innerPages && state.data.innerPages.contact) || DEFAULT_INNER_PAGES.contact;
    const regCard = el("div", { className: "card card-deep" }, [
      contactCfg.coverageHeading ? el("div", { className: "eyebrow", text: contactCfg.coverageHeading }) : null,
      el("div", { style: "font-size:13px;font-weight:600;", text: c.responseWindow || DEFAULT_CONTACT.responseWindow }),
      c.deskNote ? el("p", { className: "muted-copy", text: c.deskNote }) : null
    ]);
    const liveRegions = Array.isArray(contactCfg.regions) ? contactCfg.regions : DEFAULT_INNER_PAGES.contact.regions;
    liveRegions.forEach((item) => {
      const region = Array.isArray(item) ? item[0] : (item && item.region) || "";
      const detail = Array.isArray(item) ? item[1] : (item && item.detail) || "";
      if (!region && !detail) return;
      regCard.appendChild(
        el("div", { style: "border-top:1px solid rgba(212,175,122,0.16);padding-top:10px;" }, [
          region ? el("div", { style: "font-weight:700;font-size:14px;color:#f5f2eb;", text: region }) : null,
          detail ? el("div", { style: "font-size:12px;color:#989082;margin-top:2px;", text: detail }) : null
        ])
      );
    });
    root.appendChild(regCard);
  }

  function renderScreen() {
    const root = document.getElementById("screenRoot");
    clearNode(root);
    document.querySelectorAll(".tab-item").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === state.activeTab);
    });

    if (state.activeTab === "home") renderHome(root);
    else if (state.activeTab === "about") renderAbout(root);
    else if (state.activeTab === "services") renderServices(root);
    else if (state.activeTab === "industries") renderIndustries(root);
    else if (state.activeTab === "expertise") renderExpertise(root);
    else if (state.activeTab === "portfolio") renderPortfolio(root);
    else if (state.activeTab === "careers") renderCareers(root);
    else if (state.activeTab === "contact") renderContact(root);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function switchTab(tabId) {
    state.activeTab = tabId;
    if (tabId !== "services") state.selectedServiceSlug = null;
    closeDrawer();
    renderScreen();
    refreshPublicCatalog();
  }

  function openServiceDetail(slug) {
    state.activeTab = "services";
    state.selectedServiceSlug = slug;
    closeDrawer();
    renderScreen();
  }

  function renderDrawer() {
    const nav = document.getElementById("drawerNavList");
    clearNode(nav);
    const label = document.getElementById("drawerUserLabel");
    label.textContent = state.user ? (state.user.fullName || state.user.email) : "Guest Preview";

    const addGroup = (title) => nav.appendChild(el("div", { className: "drawer-group", text: title }));
    const addLink = (text, onClick, isActive) => nav.appendChild(el("button", { type: "button", className: "drawer-link" + (isActive ? " active" : ""), text, onClick }));

    addGroup("MILA Overview");
    addLink("✦ Ask MILA (AI Concierge)", () => {
      closeDrawer();
      if (window.MILA_AI_CONCIERGE) window.MILA_AI_CONCIERGE.open();
    }, false);
    addLink("Home", () => switchTab("home"), state.activeTab === "home");
    addLink("About Us", () => switchTab("about"), state.activeTab === "about");
    addLink("Our Services", () => switchTab("services"), state.activeTab === "services" && !state.selectedServiceSlug);
    addLink("Industries We Serve", () => switchTab("industries"), state.activeTab === "industries");
    addLink("Our Expertise", () => switchTab("expertise"), state.activeTab === "expertise");
    addLink("Our Portfolio", () => switchTab("portfolio"), state.activeTab === "portfolio");
    addLink("Careers (MILA Talent)", () => switchTab("careers"), state.activeTab === "careers");
    addLink("Contact Us", () => switchTab("contact"), state.activeTab === "contact");

    const svcs = state.data.services || [];
    if (svcs.length) {
      addGroup("Our Services (" + svcs.length + ")");
      svcs.forEach((s, idx) => {
        const num = String(s.sort_order || idx + 1).padStart(2, "0");
        addLink(num + ". " + (s.title || ""), () => openServiceDetail(s.slug || s.id), state.selectedServiceSlug === (s.slug || s.id));
      });
    }

    if (!isRunningStandalone()) {
      addGroup("Install Free Phone App");
      addLink("Add MILA to iPhone / Home Screen", () => {
        closeDrawer();
        triggerInstallOrGuide();
      }, false);
    }

    addGroup("Account");
    if (state.user) {
      addLink("Sign Out (" + state.user.email + ")", async () => {
        closeDrawer();
        await signOutUser();
      }, false);
    } else {
      addLink("Sign In with Email OTP", () => {
        closeDrawer();
        showAuthGate();
      }, false);
    }
  }

  function openDrawer() {
    document.getElementById("sideDrawer").classList.add("open");
    document.getElementById("drawerBackdrop").classList.remove("hidden");
  }

  function closeDrawer() {
    document.getElementById("sideDrawer").classList.remove("open");
    document.getElementById("drawerBackdrop").classList.add("hidden");
  }

  function updateAccountAvatar() {
    const btn = document.getElementById("accountBtn");
    const src = state.user ? (state.user.fullName || state.user.email || "MI") : "IN";
    btn.textContent = src.trim().slice(0, 2).toUpperCase();
  }

  function showAuthGate() {
    document.getElementById("appShell").classList.add("hidden");
    document.getElementById("authGateView").classList.remove("hidden");
    if (window.MILA_AI_CONCIERGE) {
      window.MILA_AI_CONCIERGE.close();
      window.MILA_AI_CONCIERGE.syncVisibility();
    }
  }

  function enterAppShell() {
    document.getElementById("authGateView").classList.add("hidden");
    document.getElementById("appShell").classList.remove("hidden");
    updateAccountAvatar();
    renderDrawer();
    renderScreen();
    refreshPublicCatalog();
    if (window.MILA_AI_CONCIERGE) {
      window.MILA_AI_CONCIERGE.syncVisibility();
    }
  }

  async function signOutUser() {
    const tok = state.accessToken;
    state.accessToken = null;
    state.tokenExpiresAt = 0;
    state.user = null;
    state.guestMode = false;
    clearQuickMemberProfile();
    await clearSavedSession();
    if (tok && isConfigured()) {
      fetch(state.supabaseUrl + "/auth/v1/logout", {
        method: "POST",
        headers: { apikey: state.supabaseAnonKey, Authorization: "Bearer " + tok }
      }).catch(() => {});
    }
    showGoogleEntryView();
    showToast("Signed out.");
  }

  // Auth Google + Compulsory Name & 10-Digit Mobile Flow
  function setAuthMessage(errMsg, okMsg) {
    const e = document.getElementById("authError");
    const s = document.getElementById("authSuccess");
    if (!e || !s) return;
    e.classList.toggle("hidden", !errMsg);
    s.classList.toggle("hidden", !okMsg);
    if (errMsg) e.textContent = errMsg;
    if (okMsg) s.textContent = okMsg;
  }

  function updateMobileHint(inputEl, hintEl) {
    if (!inputEl || !hintEl) return;
    const digits = String(inputEl.value || "").replace(/\D/g, "").slice(0, 10);
    if (inputEl.value !== digits) inputEl.value = digits;
    const valid = Boolean(validateStrict10DigitMobile(digits));
    if (valid) {
      hintEl.textContent = "Valid 10-digit mobile number";
      hintEl.style.color = "#4ade80";
    } else if (digits.length === 10) {
      hintEl.textContent = "Enter a real mobile number starting with 6–9";
      hintEl.style.color = "#f87171";
    } else {
      hintEl.textContent = digits.length + " / 10 digits required";
      hintEl.style.color = "#989082";
    }
  }

  function showGoogleEntryView() {
    const entryForm = document.getElementById("googleEntryForm");
    const completeForm = document.getElementById("completeProfileForm");
    const sub = document.getElementById("authSubtitle");
    if (entryForm) entryForm.classList.remove("hidden");
    if (completeForm) completeForm.classList.add("hidden");
    if (sub) sub.textContent = "Enter your full name and 10-digit mobile number to enter the MILA app instantly — no password required.";
    const saved = loadQuickMemberProfile() || loadPendingGoogleProfile();
    if (saved) {
      const fName = document.getElementById("authFullName");
      const fMob = document.getElementById("authMobile");
      if (fName && !fName.value) fName.value = saved.fullName;
      if (fMob && !fMob.value) fMob.value = saved.mobileNumber.replace(/^\+91/, "");
      updateMobileHint(fMob, document.getElementById("authMobileHint"));
    }
    showAuthGate();
  }

  function showCompulsoryProfileGate() {
    const entryForm = document.getElementById("googleEntryForm");
    const completeForm = document.getElementById("completeProfileForm");
    const emailLabel = document.getElementById("completeProfileEmail");
    const fName = document.getElementById("completeFullName");
    const fMob = document.getElementById("completeMobile");
    const sub = document.getElementById("authSubtitle");
    if (entryForm) entryForm.classList.add("hidden");
    if (completeForm) completeForm.classList.remove("hidden");
    if (sub) sub.textContent = "One required step: enter your full name and a valid 10-digit mobile number to enter the MILA app.";
    if (emailLabel && state.user && state.user.email) {
      emailLabel.textContent = "Google Account: " + state.user.email;
    }
    if (fName && state.user && state.user.fullName && state.user.fullName.toLowerCase() !== "mila member") {
      fName.value = state.user.fullName;
    }
    if (fMob) {
      fMob.value = "";
      updateMobileHint(fMob, document.getElementById("completeMobileHint"));
    }
    setAuthMessage("", "");
    showAuthGate();
  }

  function handleInstantNameMobileEntry(ev) {
    ev.preventDefault();
    setAuthMessage("", "");
    const nameInput = document.getElementById("authFullName");
    const mobInput = document.getElementById("authMobile");
    const cleanName = validateFullName(nameInput ? nameInput.value : "");
    if (!cleanName) {
      setAuthMessage("Please enter your full name (minimum 2 letters).", "");
      return;
    }
    const normalizedMobile = validateStrict10DigitMobile(mobInput ? mobInput.value : "");
    if (!normalizedMobile) {
      setAuthMessage("Please enter a valid 10-digit mobile number (starting with 6–9).", "");
      return;
    }
    saveQuickMemberProfile(cleanName, normalizedMobile);
    state.user = {
      id: "ios-member-" + normalizedMobile.replace(/\D/g, ""),
      email: "",
      fullName: cleanName,
      mobileNumber: normalizedMobile
    };
    state.guestMode = true;
    enterAppShell();
    showToast("Welcome to MILA, " + cleanName + "!");
  }

  async function handleContinueWithGoogle(ev) {
    if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
    setAuthMessage("", "");
    const nameInput = document.getElementById("authFullName");
    const mobInput = document.getElementById("authMobile");
    const cleanName = validateFullName(nameInput ? nameInput.value : "");
    if (!cleanName) {
      setAuthMessage("Please enter your full name (minimum 2 letters) before continuing with Google.", "");
      return;
    }
    const normalizedMobile = validateStrict10DigitMobile(mobInput ? mobInput.value : "");
    if (!normalizedMobile) {
      setAuthMessage("Please enter a valid 10-digit mobile number (starting with 6–9) to log in.", "");
      return;
    }
    if (!isConfigured()) {
      setAuthMessage("Backend is not configured yet. Please retry after deployment.", "");
      return;
    }
    savePendingGoogleProfile(cleanName, normalizedMobile);
    saveQuickMemberProfile(cleanName, normalizedMobile);
    const btn = document.getElementById("googleSignInBtn");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Opening Google Sign-In...";
    }
    const redirectTo = window.location.origin + window.location.pathname;
    const authUrl =
      state.supabaseUrl +
      "/auth/v1/authorize?provider=google&redirect_to=" +
      encodeURIComponent(redirectTo);
    window.location.href = authUrl;
  }

  async function handleGoogleRedirectCallback() {
    const hashRaw = String(window.location.hash || "").replace(/^#/, "");
    const searchParams = new URLSearchParams(window.location.search || "");
    const hashParams = new URLSearchParams(hashRaw);
    const errDesc = hashParams.get("error_description") || searchParams.get("error_description") || hashParams.get("error") || searchParams.get("error");
    if (errDesc) {
      setAuthMessage(decodeURIComponent(errDesc.replace(/\+/g, " ")), "");
      try {
        window.history.replaceState({}, document.title, window.location.pathname);
      } catch {
        // ignore
      }
      return false;
    }
    const accessToken = hashParams.get("access_token");
    const refreshToken = hashParams.get("refresh_token");
    const expiresIn = Number(hashParams.get("expires_in") || 3600);
    if (!accessToken || !isConfigured()) return false;

    try {
      const userRes = await fetch(state.supabaseUrl + "/auth/v1/user", {
        headers: {
          apikey: state.supabaseAnonKey,
          Authorization: "Bearer " + accessToken
        }
      });
      const userJson = await userRes.json().catch(() => null);
      if (!userRes.ok || !userJson || !userJson.id) return false;

      const pending = loadPendingGoogleProfile();
      state.accessToken = accessToken;
      state.tokenExpiresAt = Date.now() + Math.max(60, expiresIn) * 1000;
      state.user = {
        id: userJson.id,
        email: userJson.email || "",
        fullName: (pending && pending.fullName) || (userJson.user_metadata && (userJson.user_metadata.full_name || userJson.user_metadata.name)) || "",
        mobileNumber: (pending && pending.mobileNumber) || ""
      };
      if (refreshToken) {
        await writeSavedSession({
          refreshToken,
          userId: state.user.id,
          email: state.user.email,
          fullName: state.user.fullName,
          mobileNumber: state.user.mobileNumber
        });
      }
      if (pending) {
        await syncLoggedInUserProfile();
        clearPendingGoogleProfile();
      }
      try {
        window.history.replaceState({}, document.title, window.location.pathname);
      } catch {
        // ignore
      }
      return true;
    } catch {
      return false;
    }
  }

  async function ensureValidMemberProfileOrGate() {
    if (!state.user || !state.accessToken) {
      showGoogleEntryView();
      return;
    }
    const pending = loadPendingGoogleProfile();
    if (pending) {
      state.user.fullName = pending.fullName;
      state.user.mobileNumber = pending.mobileNumber;
      await syncLoggedInUserProfile();
      clearPendingGoogleProfile();
    }
    const remote = await fetchRemoteUserProfile();
    const resolvedName =
      validateFullName(state.user.fullName) ||
      validateFullName(remote && remote.full_name);
    const resolvedMobile =
      validateStrict10DigitMobile(state.user.mobileNumber) ||
      validateStrict10DigitMobile(remote && remote.mobile_number);

    if (resolvedName && resolvedMobile) {
      state.user.fullName = resolvedName;
      state.user.mobileNumber = resolvedMobile;
      enterAppShell();
    } else {
      if (resolvedName) state.user.fullName = resolvedName;
      showCompulsoryProfileGate();
    }
  }

  async function handleSaveCompulsoryProfile(ev) {
    ev.preventDefault();
    setAuthMessage("", "");
    const fName = document.getElementById("completeFullName");
    const fMob = document.getElementById("completeMobile");
    const cleanName = validateFullName(fName ? fName.value : "");
    if (!cleanName) {
      setAuthMessage("Please enter your full name (minimum 2 letters).", "");
      return;
    }
    const normalizedMobile = validateStrict10DigitMobile(fMob ? fMob.value : "");
    if (!normalizedMobile) {
      setAuthMessage("Please enter a valid 10-digit mobile number (starting with 6–9).", "");
      return;
    }
    const btn = document.getElementById("completeProfileSaveBtn");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Saving Details...";
    }
    try {
      state.user.fullName = cleanName;
      state.user.mobileNumber = normalizedMobile;
      await syncLoggedInUserProfile();
      enterAppShell();
      showToast("Welcome, " + cleanName + "!");
    } catch (err) {
      setAuthMessage((err && err.message) || "Could not save your mobile number. Please try again.", "");
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = "Save & Enter MILA App";
      }
    }
  }

  // Free Installable iPhone / PWA Support
  const INSTALL_DISMISS_KEY = "mila_ios_install_banner_dismissed_v1";
  let deferredInstallPrompt = null;

  function isRunningStandalone() {
    return (
      window.navigator.standalone === true ||
      (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches)
    );
  }

  function isIosDevice() {
    const ua = window.navigator.userAgent || "";
    const isIpadDesktop = window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1;
    return /iPhone|iPad|iPod/i.test(ua) || isIpadDesktop;
  }

  function openInstallGuideSheet() {
    const onIos = isIosDevice();
    const steps = onIos
      ? [
          ["1", "Open this page in Safari", "If you opened the link inside WhatsApp or Instagram, tap the Safari compass icon first."],
          ["2", "Tap the Share button at the bottom", "Look for the square icon with an upward arrow (↑) in Safari's bottom toolbar."],
          ["3", "Tap 'Add to Home Screen' → 'Add'", "The gold MILA icon appears on your iPhone Home Screen and opens full-screen like an App Store app — 100% free."]
        ]
      : [
          ["1", "Open in Safari (iPhone) or Chrome (Android)", "Share this link to your iPhone and open it in Apple Safari."],
          ["2", "Tap Share (iPhone) or Menu ⋮ (Android)", "Choose 'Add to Home Screen' (iPhone) or 'Install App' (Android)."],
          ["3", "Tap Add / Install", "MILA installs right onto your Home Screen with its gold crest icon and stays synced live with your Admin Panel."]
        ];

    const bodyNodes = [
      el("div", { style: "display:flex;align-items:center;gap:12px;" }, [
        el("img", { src: "./apple-touch-icon.png", alt: "MILA Icon", className: "crest-badge-img" }),
        el("div", null, [
          el("div", { className: "serif", style: "font-size:18px;", text: "MILA Hospitality" }),
          el("div", { className: "muted-copy", text: "100% Free • No App Store • Live Synced" })
        ])
      ]),
      ...steps.map(([num, title, desc]) =>
        el("div", { className: "install-step" }, [
          el("div", { className: "install-step-num", text: num }),
          el("div", null, [
            el("div", { className: "install-step-title", text: title }),
            el("div", { className: "install-step-desc", text: desc })
          ])
        ])
      )
    ];

    const footerNodes = [
      el("button", { className: "btn btn-gold btn-full", type: "button", text: "Got It", onClick: closeSheet })
    ];
    openSheet("Install MILA on iPhone (Free)", bodyNodes, footerNodes);
  }

  async function triggerInstallOrGuide() {
    if (deferredInstallPrompt) {
      try {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        if (choice && choice.outcome === "accepted") {
          hideInstallBanner();
          showToast("MILA Hospitality installed to your Home Screen!");
          return;
        }
      } catch {
        // Fallback to manual guide
      }
    }
    openInstallGuideSheet();
  }

  function hideInstallBanner() {
    const bar = document.getElementById("installBanner");
    if (bar) bar.classList.add("hidden");
    const authBtn = document.getElementById("authInstallBtn");
    if (authBtn) authBtn.classList.add("hidden");
  }

  function setupInstallUi() {
    if (isRunningStandalone()) {
      hideInstallBanner();
      return;
    }
    const authBtn = document.getElementById("authInstallBtn");
    if (authBtn) {
      authBtn.classList.remove("hidden");
      authBtn.addEventListener("click", triggerInstallOrGuide);
    }
    const bar = document.getElementById("installBanner");
    let dismissed = false;
    try {
      dismissed = window.sessionStorage.getItem(INSTALL_DISMISS_KEY) === "1";
    } catch {
      dismissed = false;
    }
    if (bar && !dismissed) {
      bar.classList.remove("hidden");
    }
    const actionBtn = document.getElementById("installBannerAction");
    if (actionBtn) actionBtn.addEventListener("click", triggerInstallOrGuide);
    const dismissBtn = document.getElementById("installBannerDismiss");
    if (dismissBtn) {
      dismissBtn.addEventListener("click", () => {
        if (bar) bar.classList.add("hidden");
        try {
          window.sessionStorage.setItem(INSTALL_DISMISS_KEY, "1");
        } catch {
          // ignore
        }
      });
    }

    window.addEventListener("beforeinstallprompt", (ev) => {
      ev.preventDefault();
      deferredInstallPrompt = ev;
      if (bar) bar.classList.remove("hidden");
    });

    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      hideInstallBanner();
      renderDrawer();
      showToast("MILA Hospitality added to your Home Screen!");
    });
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    const doRegister = () => {
      navigator.serviceWorker
        .register("./sw.js")
        .then((reg) => {
          if (reg && typeof reg.update === "function") reg.update().catch(() => {});
        })
        .catch(() => {});
    };
    if (document.readyState === "complete") doRegister();
    else window.addEventListener("load", doRegister, { once: true });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    registerServiceWorker();
    setupInstallUi();

    const googleEntryForm = document.getElementById("googleEntryForm");
    const googleSignInBtn = document.getElementById("googleSignInBtn");
    const completeProfileForm = document.getElementById("completeProfileForm");
    const authMobileInput = document.getElementById("authMobile");
    const completeMobileInput = document.getElementById("completeMobile");
    const completeSignOutBtn = document.getElementById("completeProfileSignOutBtn");

    if (googleEntryForm) googleEntryForm.addEventListener("submit", handleInstantNameMobileEntry);
    if (googleSignInBtn) googleSignInBtn.addEventListener("click", handleContinueWithGoogle);
    if (completeProfileForm) completeProfileForm.addEventListener("submit", handleSaveCompulsoryProfile);
    if (authMobileInput) {
      authMobileInput.addEventListener("input", () => updateMobileHint(authMobileInput, document.getElementById("authMobileHint")));
    }
    if (completeMobileInput) {
      completeMobileInput.addEventListener("input", () => updateMobileHint(completeMobileInput, document.getElementById("completeMobileHint")));
    }
    if (completeSignOutBtn) {
      completeSignOutBtn.addEventListener("click", async () => {
        clearPendingGoogleProfile();
        await signOutUser();
        showGoogleEntryView();
      });
    }

    document.querySelectorAll(".tab-item").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab")));
    });
    document.getElementById("menuBtn").addEventListener("click", openDrawer);
    document.getElementById("closeDrawerBtn").addEventListener("click", closeDrawer);
    document.getElementById("drawerBackdrop").addEventListener("click", closeDrawer);
    document.getElementById("accountBtn").addEventListener("click", openAccountSheet);
    document.getElementById("sheetCloseBtn").addEventListener("click", closeSheet);
    document.getElementById("sheetBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "sheetBackdrop") closeSheet();
    });

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && !document.getElementById("appShell").classList.contains("hidden")) {
        refreshPublicCatalog();
      }
    });

    const fromGoogleCallback = await handleGoogleRedirectCallback();
    if (fromGoogleCallback) {
      await ensureValidMemberProfileOrGate();
      return;
    }

    const restored = await refreshSession();
    if (restored) {
      await ensureValidMemberProfileOrGate();
      return;
    }

    const savedQuickMember = loadQuickMemberProfile();
    if (savedQuickMember) {
      state.user = {
        id: "ios-member-" + savedQuickMember.mobileNumber.replace(/\D/g, ""),
        email: "",
        fullName: savedQuickMember.fullName,
        mobileNumber: savedQuickMember.mobileNumber
      };
      state.guestMode = true;
      enterAppShell();
    } else if (!isConfigured()) {
      state.guestMode = true;
      enterAppShell();
    } else {
      showGoogleEntryView();
    }
  });

  window.MILA_IOS_BRIDGE = {
    getConfig: () => ({
      supabaseUrl: state.supabaseUrl,
      supabaseAnonKey: state.supabaseAnonKey
    }),
    getUser: () => state.user,
    getAccessToken: () => state.accessToken,
    openEnquiry: (serviceType, serviceTitle) => openEnquirySheet(serviceType, serviceTitle),
    openWhatsApp: (messageText) => openPartnerWhatsApp(messageText),
    showToast
  };
})();
