(() => {
  "use strict";

  const PUBLIC_ENDPOINT_STORAGE_KEY = "mila_admin_public_endpoint_v1";

  function normalizeSupabaseUrl(raw) {
    let u = String(raw || "").trim().replace(/^["']|["']$/g, "").replace(/\/+$/, "");
    if (u && !/^https?:\/\//i.test(u) && u.includes(".supabase.co")) {
      u = "https://" + u;
    }
    return u;
  }

  function normalizeSupabaseKey(raw) {
    return String(raw || "").trim().replace(/^["']|["']$/g, "").replace(/\s+/g, "");
  }

  function isSecretSupabaseKey(raw) {
    const k = normalizeSupabaseKey(raw);
    if (!k) return false;
    if (k.startsWith("sb_secret_")) return true;
    // Detect legacy JWT with role=service_role
    const parts = k.split(".");
    if (parts.length === 3 && parts[0].startsWith("eyJ")) {
      try {
        const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
        const payload = JSON.parse(atob(b64));
        if (payload && payload.role === "service_role") return true;
      } catch {
        // ignore non-JSON payload
      }
    }
    return false;
  }

  function loadSavedPublicEndpoint() {
    try {
      const raw = window.localStorage.getItem(PUBLIC_ENDPOINT_STORAGE_KEY);
      if (!raw) return { url: "", key: "" };
      const parsed = JSON.parse(raw);
      const url = String(parsed.url || "").trim().replace(/\/+$/, "");
      const key = String(parsed.key || "").trim();
      if (!url || !key || isSecretSupabaseKey(key)) return { url: "", key: "" };
      return { url, key };
    } catch {
      return { url: "", key: "" };
    }
  }

  function savePublicEndpoint(url, key) {
    if (!url || !key || isSecretSupabaseKey(key)) return;
    try {
      window.localStorage.setItem(PUBLIC_ENDPOINT_STORAGE_KEY, JSON.stringify({ url, key }));
    } catch {
      // Ignore storage quota / private mode errors
    }
  }

  const savedEndpoint = loadSavedPublicEndpoint();
  const buildUrl = ((window.MILA_ADMIN_CONFIG && window.MILA_ADMIN_CONFIG.supabaseUrl) || "").trim().replace(/\/+$/, "");
  const buildKey = ((window.MILA_ADMIN_CONFIG && window.MILA_ADMIN_CONFIG.supabaseAnonKey) || "").trim();

  // Persistent admin session storage:
  // Synchronous localStorage primary + IndexedDB mirror so switching apps on mobile
  // Chrome/Safari never loses the active session or rotated refresh token.
  const SESSION_LOCAL_STORAGE_KEY = "mila_admin_session_v2";
  const SESSION_DB_NAME = "mila_admin_session_db_v1";
  const SESSION_STORE_NAME = "sessions";
  const SESSION_RECORD_KEY = "active";

  function readLocalSavedSession() {
    try {
      const raw = window.localStorage.getItem(SESSION_LOCAL_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch {
      return null;
    }
  }

  function writeLocalSavedSession(record) {
    try {
      if (record && (record.refreshToken || record.accessToken)) {
        window.localStorage.setItem(SESSION_LOCAL_STORAGE_KEY, JSON.stringify(record));
      }
    } catch {
      // Ignore storage quota / private mode errors
    }
  }

  function clearLocalSavedSession() {
    try {
      window.localStorage.removeItem(SESSION_LOCAL_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  function openSessionDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") {
        reject(new Error("IndexedDB unavailable"));
        return;
      }
      const req = indexedDB.open(SESSION_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(SESSION_STORE_NAME)) {
          db.createObjectStore(SESSION_STORE_NAME, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("Could not open session DB"));
    });
  }

  async function readSavedSession() {
    const localRec = readLocalSavedSession();
    let idbRec = null;
    try {
      const db = await openSessionDb();
      idbRec = await new Promise((resolve) => {
        const tx = db.transaction(SESSION_STORE_NAME, "readonly");
        const req = tx.objectStore(SESSION_STORE_NAME).get(SESSION_RECORD_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch {
      idbRec = null;
    }
    if (localRec && idbRec) {
      return (Number(localRec.updatedAt || 0) >= Number(idbRec.updatedAt || 0)) ? localRec : idbRec;
    }
    return localRec || idbRec || null;
  }

  async function writeSavedSession(patch) {
    const existingLocal = readLocalSavedSession();
    const existing = existingLocal || (await readSavedSession()) || { id: SESSION_RECORD_KEY };
    const next = Object.assign({}, existing, patch, {
      id: SESSION_RECORD_KEY,
      updatedAt: Date.now()
    });
    if (!next.refreshToken && !next.accessToken) return;
    // Commit synchronously first so mobile app-switching immediately sees the newest tokens
    writeLocalSavedSession(next);
    try {
      const db = await openSessionDb();
      await new Promise((resolve) => {
        const tx = db.transaction(SESSION_STORE_NAME, "readwrite");
        tx.objectStore(SESSION_STORE_NAME).put(next);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // Best-effort IndexedDB mirror
    }
  }

  async function clearSavedSession() {
    clearLocalSavedSession();
    try {
      const db = await openSessionDb();
      await new Promise((resolve) => {
        const tx = db.transaction(SESSION_STORE_NAME, "readwrite");
        tx.objectStore(SESSION_STORE_NAME).delete(SESSION_RECORD_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {
      // Ignore cleanup errors
    }
  }

  const state = {
    supabaseUrl: buildUrl || savedEndpoint.url,
    supabaseAnonKey: (buildKey && !isSecretSupabaseKey(buildKey)) ? buildKey : savedEndpoint.key,
    token: null,
    tokenExpiresAt: 0,
    admin: null,
    pendingResetEmail: "",
    verifiedResetSession: null,
    activeModule: "overview",
    sidebarQuery: "",
    collapsedGroups: {},
    overviewTab: "enquiries",
    searchQuery: "",
    statusFilter: "ALL",
    liveSyncEnabled: false,
    knownEnquiryIds: new Set(),
    knownUserIds: new Set(),
    knownReviewIds: new Set(),
    hasInitialSync: false,
    pollTimer: null,
    isRefreshingData: false,
    isRestoringSession: false,
    aiChatsTableReady: true,
    websiteVisitsTableReady: true,
    data: {
      users: [],
      clients: [],
      enquiries: [],
      aiChats: [],
      websiteVisits: [],
      services: [],
      vacancies: [],
      candidates: [],
      applications: [],
      notifications: [],
      portfolio: [],
      testimonials: [],
      team: [],
      pages: [],
      admins: [],
      invites: [],
      settings: null,
      logs: []
    }
  };

  const ROLE_LABELS = {
    SUPER_ADMIN: "Super Admin",
    CONSULTANT: "Consultant",
    RECRUITMENT_ADMIN: "Recruitment Admin",
    CONTENT_ADMIN: "Content Admin",
    REPORTING_ADMIN: "Reporting Admin"
  };

  const ENQUIRY_STATUSES = [
    "SUBMITTED", "UNDER_REVIEW", "PROPOSAL_SHARED", "CONVERTED", "WITHDRAWN"
  ];

  const APPLICATION_STAGES = [
    "APPLIED", "UNDER_REVIEW", "SHORTLISTED", "INTERVIEW_SCHEDULED", "OFFER_EXTENDED", "HIRED", "DECLINED"
  ];

  const BUSINESS_CATEGORIES = [
    "LUXURY_HOTEL_RESORT", "FINE_DINING_RESTAURANT", "LOUNGE_BAR_NIGHTLIFE", "CAFE_BAKERY_CHAIN", "HOSPITALITY_GROUP"
  ];

  const DEPARTMENTS = [
    "HOSTESS", "GRE", "BARTENDER", "HOUSEKEEPING_WELLNESS", "DRIVER", "STORE_KEEPER", "STORE_MANAGER", "MAINTENANCE",
    "FNB_SERVICE", "CULINARY", "MIXOLOGY", "ROOMS", "EXECUTIVE", "PRE_OPENING", "SALES_MARKETING", "SALES_REVENUE", "HR_TRAINING"
  ];

  const ROLE_CATEGORIES = [
    "HOSTESS", "GRE", "BARTENDER", "HOUSEKEEPING", "DRIVER", "STORE_KEEPER", "STORE_MANAGER", "MAINTENANCE",
    "PRE_OPENING", "EXECUTIVE", "CULINARY", "FNB_SERVICE", "MIXOLOGY", "ROOMS"
  ];

  const CITY_REGIONS = [
    "Mumbai", "New Delhi NCR", "Bengaluru", "Udaipur & Rajasthan", "Goa", "Hyderabad", "Pan-India"
  ];

  const AVAILABILITIES = [
    "IMMEDIATE", "WITHIN_15_DAYS", "WITHIN_30_DAYS", "WITHIN_60_DAYS", "NOT_ACTIVELY_LOOKING"
  ];

  const MODULES = [
    { id: "overview", label: "Dashboard Overview", shortLabel: "Home", icon: "grid", desc: "Live KPIs, shortcuts & activity", group: "Executive", roles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"] },
    { id: "invoices", label: "Client Invoices (PDF)", shortLabel: "Invoices", icon: "file", desc: "Edit, save, delete & share invoice PDFs", group: "Executive", roles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"] },
    { id: "quotations", label: "Client Quotations (PDF)", shortLabel: "Quotes", icon: "clipboard", desc: "Create, edit, delete & share service quotes", group: "Executive", roles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"] },
    { id: "service_proposal", label: "Service Proposal Checklist (PDF)", shortLabel: "Proposal", icon: "clipboard", desc: "Send owner full service list to choose before quoting", group: "Executive", roles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"] },
    { id: "transformation_proposal", label: "Transformation Proposals (PDF)", shortLabel: "Deck", icon: "book", desc: "Editable multi-page decks (SOL55 loaded) with charts & PDF export", group: "Executive", roles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"] },
    { id: "service_agreement", label: "Hospitality Staffing Service Agreement (PDF)", shortLabel: "Agreement", icon: "file", desc: "Staffing & service agreements (6% / 90-day)", group: "Executive", roles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"] },
    { id: "shareholder_agreement", label: "Shareholder & Partnership Agreement (PDF)", shortLabel: "Shareholder", icon: "users", desc: "A4 bond paper equity, seal & partner deed", group: "Executive", roles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"] },
    { id: "mou_pdf", label: "MOU — Memorandum of Understanding (PDF)", shortLabel: "MOU", icon: "file", desc: "Formal A4 client & partner MOU with clauses", group: "Executive", roles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"] },
    { id: "founder_agreement", label: "Founder Agreement (PDF)", shortLabel: "Founder", icon: "users", desc: "Cap table, equity vesting, IP & governance deed", group: "Executive", roles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"] },
    { id: "terms_pdf", label: "Terms & Conditions (PDF)", shortLabel: "Terms", icon: "book", desc: "Edit, save, delete & share T&C PDFs", group: "Executive", roles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"] },
    { id: "growth_hub", label: "Growth, Alerts & Revenue", shortLabel: "Growth", icon: "chart", desc: "Monthly revenue, Excel exports, push & calls", group: "Executive", roles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"] },
    { id: "website_visitors", label: "Live Website Visitors", shortLabel: "Visitors", icon: "chart", desc: "Real-time mobile views, sources & WhatsApp taps", group: "Executive", roles: ["SUPER_ADMIN", "CONSULTANT", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN"] },

    { id: "frontend_builder", label: "Page Builder & Sections", shortLabel: "Front-End", icon: "layers", desc: "Edit, hide, add & sort any Home block", group: "Front-End & Home", roles: ["SUPER_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONTENT_ADMIN"] },
    { id: "banners", label: "Top Banners & Popups", shortLabel: "Banners", icon: "megaphone", desc: "Opening alerts, posters & promo popups", group: "Front-End & Home", roles: ["SUPER_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONTENT_ADMIN"] },
    { id: "home_hero", label: "Hero Headline", shortLabel: "Hero", icon: "sparkle", desc: "Main Home banner title & tagline", group: "Front-End & Home", roles: ["SUPER_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONTENT_ADMIN"] },
    { id: "track_record", label: "Track Record & Stats", shortLabel: "Stats", icon: "chart", desc: "15+ Years headline & stat cards", group: "Front-End & Home", roles: ["SUPER_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONTENT_ADMIN"] },
    { id: "divisions", label: "Business Divisions", shortLabel: "Divisions", icon: "building", desc: "Consultancy, Talent, Academy & custom", group: "Front-End & Home", roles: ["SUPER_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONTENT_ADMIN"] },
    { id: "mixology_spotlight", label: "Mixology & Cocktail Card", shortLabel: "Mixology", icon: "sparkle", desc: "Change cocktail photo, edit writing or delete card", group: "Front-End & Home", roles: ["SUPER_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONTENT_ADMIN"] },
    { id: "contact_info", label: "Contact & Regional Coverage", shortLabel: "Contact", icon: "phone", desc: "Phone, email, enquiry desk & regions", group: "Front-End & Home", roles: ["SUPER_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONTENT_ADMIN"] },

    { id: "cms_about", label: "About Us", shortLabel: "About", icon: "building", desc: "Founder photo & bio, hero, charter & regions", group: "App Pages (6 Sections)", roles: ["SUPER_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONTENT_ADMIN"] },
    { id: "cms_services_page", label: "Our Services Page", shortLabel: "Svc Page", icon: "briefcase", desc: "Header, Mixology Atelier & honors", group: "App Pages (6 Sections)", roles: ["SUPER_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONTENT_ADMIN"] },
    { id: "cms_industries", label: "Industries We Serve", shortLabel: "Industries", icon: "layers", desc: "Sectors, photos, regions & focus", group: "App Pages (6 Sections)", roles: ["SUPER_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONTENT_ADMIN"] },
    { id: "cms_expertise", label: "Our Expertise", shortLabel: "Expertise", icon: "sparkle", desc: "Disciplines, Lab photo & cocktails", group: "App Pages (6 Sections)", roles: ["SUPER_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONTENT_ADMIN"] },
    { id: "cms_portfolio_page", label: "Our Portfolio Page", shortLabel: "Port Page", icon: "book", desc: "Heading, filter tabs & project CTA", group: "App Pages (6 Sections)", roles: ["SUPER_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONTENT_ADMIN"] },
    { id: "cms_careers_page", label: "Careers Page", shortLabel: "Jobs Page", icon: "badge", desc: "Heading, Job Hub & CTA buttons", group: "App Pages (6 Sections)", roles: ["SUPER_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONTENT_ADMIN"] },

    { id: "services", label: "Services", shortLabel: "Services", icon: "briefcase", desc: "Advisory offerings & timelines", group: "Catalog & Brand", roles: ["SUPER_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONTENT_ADMIN"] },
    { id: "portfolio", label: "Portfolio Projects", shortLabel: "Portfolio", icon: "book", desc: "Case studies & pre-opening credentials", group: "Catalog & Brand", roles: ["SUPER_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONTENT_ADMIN"] },
    { id: "testimonials", label: "Voices of Trust (Reviews)", shortLabel: "Reviews", icon: "star", desc: "Approve, reply or delete client reviews", group: "Catalog & Brand", roles: ["SUPER_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONTENT_ADMIN"] },
    { id: "team", label: "Team Members", shortLabel: "Team", icon: "users", desc: "Leadership & advisor profiles", group: "Catalog & Brand", roles: ["SUPER_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONTENT_ADMIN"] },
    { id: "pages", label: "Extra Content Pages", shortLabel: "Pages", icon: "file", desc: "Additional custom copy records", group: "Catalog & Brand", roles: ["SUPER_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONTENT_ADMIN"] },

    { id: "enquiries", label: "Service Enquiries", shortLabel: "Leads", icon: "inbox", desc: "Incoming hotel & restaurant briefs", group: "Clients & Leads", roles: ["SUPER_ADMIN", "CONSULTANT", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONSULTANT"] },
    { id: "ai_chats", label: "AI Concierge Chats", shortLabel: "AI Chats", icon: "message", desc: "Recorded client conversations with MILA AI", group: "Clients & Leads", roles: ["SUPER_ADMIN", "CONSULTANT", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "CONSULTANT"] },
    { id: "users", label: "Logged-In App Users", shortLabel: "Users", icon: "userCheck", desc: "Active mobile & web app members", group: "Clients & Leads", roles: ["SUPER_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN"] },
    { id: "clients", label: "Client Directory", shortLabel: "Clients", icon: "building", desc: "Registered hospitality owners", group: "Clients & Leads", roles: ["SUPER_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN"] },

    { id: "vacancies", label: "Job Vacancies", shortLabel: "Jobs", icon: "badge", desc: "Publish & manage hospitality openings", group: "Recruitment & Talent", roles: ["SUPER_ADMIN", "RECRUITMENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "RECRUITMENT_ADMIN"] },
    { id: "applications", label: "Applications & Hiring", shortLabel: "Hiring", icon: "clipboard", desc: "Shortlist & move hiring stages", group: "Recruitment & Talent", roles: ["SUPER_ADMIN", "RECRUITMENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "RECRUITMENT_ADMIN"] },
    { id: "candidates", label: "Candidate Profiles", shortLabel: "Talent", icon: "users", desc: "Registered hospitality professionals", group: "Recruitment & Talent", roles: ["SUPER_ADMIN", "RECRUITMENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "RECRUITMENT_ADMIN"] },
    { id: "cvs", label: "CV Downloads", shortLabel: "CVs", icon: "download", desc: "View & download candidate resumes", group: "Recruitment & Talent", roles: ["SUPER_ADMIN", "RECRUITMENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "RECRUITMENT_ADMIN"] },
    { id: "notifications", label: "Candidate Alerts", shortLabel: "Alerts", icon: "bell", desc: "Messages & status updates sent", group: "Recruitment & Talent", roles: ["SUPER_ADMIN", "RECRUITMENT_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN", "RECRUITMENT_ADMIN"] },

    { id: "admins", label: "Admin Users & Invites", shortLabel: "Admins", icon: "shield", desc: "Manage admin roles & access", group: "Admin & Security", roles: ["SUPER_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN"] },
    { id: "settings", label: "Platform Settings", shortLabel: "Settings", icon: "sliders", desc: "Global portal configuration", group: "Admin & Security", roles: ["SUPER_ADMIN", "REPORTING_ADMIN"], writeRoles: ["SUPER_ADMIN"] },
    { id: "logs", label: "Activity Audit Logs", shortLabel: "Audit", icon: "clock", desc: "Complete admin action history", group: "Admin & Security", roles: ["SUPER_ADMIN", "CONSULTANT", "RECRUITMENT_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"], writeRoles: [] }
  ];

  // Crisp static SVG icon builder (safe createElementNS, zero innerHTML)
  const SVG_NS = "http://www.w3.org/2000/svg";
  const ICON_PATHS = {
    grid: ["M3 3h7v7H3z", "M14 3h7v7h-7z", "M14 14h7v7h-7z", "M3 14h7v7H3z"],
    layers: ["M12 2L2 7l10 5 10-5-10-5z", "M2 17l10 5 10-5", "M2 12l10 5 10-5"],
    megaphone: ["M3 11v2a2 2 0 0 0 2 2h2l5 4V5L7 9H5a2 2 0 0 0-2 2z", "M16 8a5 5 0 0 1 0 8"],
    sparkle: ["M12 3l2.2 6.2L20 12l-5.8 2.8L12 21l-2.2-6.2L4 12l5.8-2.8L12 3z"],
    chart: ["M18 20V10", "M12 20V4", "M6 20v-6"],
    building: ["M4 21V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v16", "M9 21v-4h6v4", "M8 8h2", "M14 8h2", "M8 12h2", "M14 12h2"],
    phone: ["M22 16.92v3a2 2 0 0 1-2.18 2A19.8 19.8 0 0 1 3.08 5.18 2 2 0 0 1 5.06 3h3a2 2 0 0 1 2 1.72c.12.9.34 1.78.65 2.62a2 2 0 0 1-.45 2.11L9 10.7a16 16 0 0 0 4.3 4.3l1.25-1.26a2 2 0 0 1 2.11-.45c.84.31 1.72.53 2.62.65A2 2 0 0 1 22 16.92z"],
    briefcase: ["M2 7h20v13a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7z", "M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"],
    book: ["M4 19.5A2.5 2.5 0 0 1 6.5 17H20", "M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"],
    star: ["M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"],
    users: ["M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2", "M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M23 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75"],
    userCheck: ["M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2", "M8.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M17 11l2 2 4-4"],
    file: ["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z", "M14 2v6h6"],
    inbox: ["M22 12h-6l-2 3h-4l-2-3H2", "M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"],
    badge: ["M12 2l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 14.4 7.2 16.9l.9-5.4-3.9-3.8 5.4-.8L12 2z"],
    clipboard: ["M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2", "M9 2h6v4H9z"],
    download: ["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", "M7 10l5 5 5-5", "M12 15V3"],
    bell: ["M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9", "M13.73 21a2 2 0 0 1-3.46 0"],
    shield: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"],
    sliders: ["M4 21v-7", "M4 10V3", "M12 21v-9", "M12 8V3", "M20 21v-5", "M20 12V3", "M1 14h6", "M9 8h6", "M17 16h6"],
    clock: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M12 6v6l4 2"],
    menu: ["M3 6h18", "M3 12h18", "M3 18h18"],
    message: ["M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"],
    chevronDown: ["M6 9l6 6 6-6"],
    chevronRight: ["M9 18l6-6-6-6"]
  };

  function svgIcon(name, size) {
    const px = size || 16;
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(px));
    svg.setAttribute("height", String(px));
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.9");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    const paths = ICON_PATHS[name] || ICON_PATHS.grid;
    paths.forEach((d) => {
      const p = document.createElementNS(SVG_NS, "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
    });
    return svg;
  }

  // Safe DOM creation helpers (no innerHTML with dynamic content)
  function el(tag, props, children) {
    const node = document.createElement(tag);
    if (props) {
      Object.entries(props).forEach(([key, val]) => {
        if (val === null || val === undefined) return;
        if (key === "className") node.className = val;
        else if (key === "text") node.textContent = String(val);
        else if (key === "onClick") node.addEventListener("click", val);
        else if (key === "onInput") node.addEventListener("input", val);
        else if (key === "onChange") node.addEventListener("change", val);
        else if (key === "type" || key === "value" || key === "placeholder" || key === "checked" || key === "disabled" || key === "required") {
          node[key] = val;
        } else {
          node.setAttribute(key, String(val));
        }
      });
    }
    if (children) {
      const appendSafe = (child) => {
        if (child === null || child === undefined || child === false) return;
        if (Array.isArray(child)) {
          child.forEach(appendSafe);
        } else if (typeof child === "string" || typeof child === "number") {
          node.appendChild(document.createTextNode(String(child)));
        } else {
          node.appendChild(child);
        }
      };
      appendSafe(children);
    }
    return node;
  }

  function clearNode(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function pill(text, tone) {
    return el("span", { className: "pill pill-" + (tone || "gold"), text });
  }

  function isValidSupabaseUrl(raw) {
    try {
      const parsed = new URL(raw);
      return parsed.protocol === "https:" && Boolean(parsed.hostname);
    } catch {
      return false;
    }
  }

  function formatTimestamp(iso) {
    if (!iso) return "";
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return "";
      return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
    } catch {
      return "";
    }
  }

  function updateConnectionBadge() {
    const badge = document.getElementById("connStatusBadge");
    const details = document.getElementById("connectionDetails");
    const configured = isValidSupabaseUrl(state.supabaseUrl) && Boolean(state.supabaseAnonKey) && !isSecretSupabaseKey(state.supabaseAnonKey);
    if (badge) {
      if (configured) {
        badge.textContent = "Connected";
        badge.className = "pill pill-emerald";
      } else {
        badge.textContent = "Setup Required";
        badge.className = "pill pill-alert";
      }
    }
    if (details) {
      // Keep the login screen clean (email + password only) whenever backend is already connected
      details.classList.toggle("hidden", configured);
    }
  }

  // Manual refresh only — automatic background polling is disabled so the screen never blinks
  function startLiveSyncPolling() {
    stopLiveSyncPolling();
  }

  function stopLiveSyncPolling() {
    if (state.pollTimer) {
      clearInterval(state.pollTimer);
      state.pollTimer = null;
    }
  }

  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add("hidden"), 3800);
  }

  function canWrite(moduleId) {
    const mod = MODULES.find((m) => m.id === moduleId);
    if (!mod || !state.admin) return false;
    return (mod.writeRoles || []).includes(state.admin.role);
  }

  function allowedModules() {
    if (!state.admin) return [];
    return MODULES.filter((m) => m.roles.includes(state.admin.role));
  }

  // Concurrency-safe Supabase session refresh (rotating single-use refresh tokens)
  let refreshSessionPromise = null;

  async function verifyAdminTokenOnServer(accessToken) {
    const verifyRes = await fetch(state.supabaseUrl + "/rest/v1/rpc/verify_admin_session", {
      method: "POST",
      headers: {
        apikey: state.supabaseAnonKey,
        Authorization: "Bearer " + accessToken,
        "Content-Type": "application/json"
      },
      body: "{}"
    });
    const verifyJson = await verifyRes.json().catch(() => null);
    return { status: verifyRes.status, ok: verifyRes.ok, json: verifyJson };
  }

  function applyAuthenticatedAdmin(verifyJson, fallbackEmail) {
    state.admin = {
      id: verifyJson.id || "",
      uid: verifyJson.uid || "",
      email: verifyJson.email || (fallbackEmail || "").trim().toLowerCase(),
      displayName: verifyJson.display_name || "MILA Administrator",
      role: verifyJson.role || "REPORTING_ADMIN"
    };
    document.getElementById("sidebarRoleLabel").textContent = ROLE_LABELS[state.admin.role] || state.admin.role;
    document.getElementById("sidebarAdminName").textContent = state.admin.displayName;
    document.getElementById("sidebarAdminEmail").textContent = state.admin.email;
    const avatarEl = document.getElementById("sidebarAvatarInitials");
    const words = String(state.admin.displayName || "MA").trim().split(/\s+/).filter(Boolean);
    const initials = words.length >= 2
      ? (words[0][0] + words[1][0]).toUpperCase()
      : String(state.admin.displayName || "MA").slice(0, 2).toUpperCase();
    if (avatarEl) avatarEl.textContent = initials;
    const topAvatar = document.getElementById("topbarAdminAvatar");
    const topName = document.getElementById("topbarAdminName");
    const topRole = document.getElementById("topbarAdminRole");
    if (topAvatar) topAvatar.textContent = initials;
    if (topName) topName.textContent = state.admin.displayName;
    if (topRole) topRole.textContent = ROLE_LABELS[state.admin.role] || state.admin.role;
  }

  function forceSessionExpiredSignOut(reason) {
    stopLiveSyncPolling();
    clearSavedSession();
    state.token = null;
    state.tokenExpiresAt = 0;
    state.admin = null;
    document.getElementById("dashboardView").classList.add("hidden");
    document.getElementById("loginView").classList.remove("hidden");
    if (reason) showToast(reason);
  }

  async function runWithAuthLock(taskFn) {
    if (typeof navigator !== "undefined" && navigator.locks && typeof navigator.locks.request === "function") {
      try {
        return await navigator.locks.request("mila_admin_auth_refresh_lock", taskFn);
      } catch {
        return await taskFn();
      }
    }
    return await taskFn();
  }

  async function refreshAdminSession(options) {
    const requireVerify = Boolean(options && options.requireVerify);
    const forceRotate = Boolean(options && options.forceRotate);
    if (refreshSessionPromise) return refreshSessionPromise;

    refreshSessionPromise = runWithAuthLock(async () => {
      if (!isValidSupabaseUrl(state.supabaseUrl) || !state.supabaseAnonKey) {
        return { ok: false, fatal: false, message: "Supabase endpoint not configured." };
      }
      const saved = await readSavedSession();
      if (!saved || (!saved.refreshToken && !saved.accessToken)) {
        return { ok: false, fatal: true, message: "No saved administrator session." };
      }

      // If another tab or earlier call already saved a fresh, valid access token,
      // adopt it directly without burning the single-use refresh_token!
      const now = Date.now();
      if (!forceRotate && saved.accessToken && Number(saved.tokenExpiresAt || 0) > now + 120_000) {
        state.token = saved.accessToken;
        state.tokenExpiresAt = Number(saved.tokenExpiresAt);
        if (!state.admin && saved.admin && saved.admin.role) {
          applyAuthenticatedAdmin(
            {
              id: saved.admin.id,
              uid: saved.admin.uid,
              email: saved.admin.email,
              display_name: saved.admin.displayName,
              role: saved.admin.role
            },
            saved.admin.email
          );
        }
        if (requireVerify && !state.admin) {
          try {
            const verified = await verifyAdminTokenOnServer(state.token);
            if (verified.ok && verified.json && verified.json.authorized === true && verified.json.active !== false) {
              applyAuthenticatedAdmin(verified.json, (saved.admin && saved.admin.email) || "");
              await writeSavedSession({ admin: state.admin });
            }
          } catch {
            // Keep session on transient network hiccup
          }
        }
        if (state.admin && state.token) {
          return { ok: true, fatal: false, savedModule: saved.activeModule || "overview" };
        }
      }

      if (!saved.refreshToken) {
        return { ok: false, fatal: true, message: "No saved refresh token." };
      }

      const usedRefreshToken = saved.refreshToken;
      try {
        const res = await fetch(state.supabaseUrl + "/auth/v1/token?grant_type=refresh_token", {
          method: "POST",
          headers: {
            apikey: state.supabaseAnonKey,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ refresh_token: usedRefreshToken })
        });
        const json = await res.json().catch(() => null);

        if (!res.ok || !json || !json.access_token) {
          // Before treating 400/401 as revoked, check if another tab or resume race
          // already rotated and saved a newer refresh_token in localStorage!
          await new Promise((r) => setTimeout(r, 250));
          const latest = readLocalSavedSession();
          if (
            latest &&
            latest.accessToken &&
            Number(latest.tokenExpiresAt || 0) > Date.now() + 60_000 &&
            latest.refreshToken &&
            latest.refreshToken !== usedRefreshToken
          ) {
            state.token = latest.accessToken;
            state.tokenExpiresAt = Number(latest.tokenExpiresAt);
            if (!state.admin && latest.admin && latest.admin.role) {
              applyAuthenticatedAdmin(
                {
                  id: latest.admin.id,
                  uid: latest.admin.uid,
                  email: latest.admin.email,
                  display_name: latest.admin.displayName,
                  role: latest.admin.role
                },
                latest.admin.email
              );
            }
            return { ok: true, fatal: false, savedModule: latest.activeModule || "overview" };
          }

          const isAuthRevoked = res.status === 400 || res.status === 401 || res.status === 403;
          if (isAuthRevoked) {
            await clearSavedSession();
          }
          return {
            ok: false,
            fatal: isAuthRevoked,
            message: (json && (json.error_description || json.msg || json.message)) || "Session expired. Please sign in again."
          };
        }

        const nextToken = json.access_token;
        const expiresInSec = Number(json.expires_in || 3600);
        const nextExpiresAt = Date.now() + Math.max(60, expiresInSec) * 1000;
        state.token = nextToken;
        state.tokenExpiresAt = nextExpiresAt;

        // Immediately persist access token + rotated refresh token synchronously
        await writeSavedSession({
          accessToken: nextToken,
          tokenExpiresAt: nextExpiresAt,
          refreshToken: json.refresh_token || usedRefreshToken,
          admin: state.admin || saved.admin || null
        });

        if (requireVerify || !state.admin) {
          const verified = await verifyAdminTokenOnServer(nextToken);
          if (verified.status === 404) {
            return {
              ok: false,
              fatal: false,
              message: "MILA database functions are not installed yet."
            };
          }
          if (!verified.ok || !verified.json || verified.json.authorized !== true || verified.json.active === false) {
            await fetch(state.supabaseUrl + "/auth/v1/logout", {
              method: "POST",
              headers: { apikey: state.supabaseAnonKey, Authorization: "Bearer " + nextToken }
            }).catch(() => {});
            await clearSavedSession();
            return {
              ok: false,
              fatal: true,
              message: "Administrator access revoked or inactive."
            };
          }
          applyAuthenticatedAdmin(verified.json, (json.user && json.user.email) || "");
          await writeSavedSession({ admin: state.admin });
        }

        return { ok: true, fatal: false, savedModule: saved.activeModule || "overview" };
      } catch {
        // Offline or transient network hiccup: keep saved session intact!
        return { ok: false, fatal: false, message: "Network temporarily unavailable." };
      }
    });

    try {
      return await refreshSessionPromise;
    } finally {
      refreshSessionPromise = null;
    }
  }

  async function ensureFreshTokenIfNeeded() {
    if (!state.token || !state.admin) return;
    // Sync any newer token written by another tab first
    const latest = readLocalSavedSession();
    if (latest && latest.accessToken && Number(latest.tokenExpiresAt || 0) > state.tokenExpiresAt) {
      state.token = latest.accessToken;
      state.tokenExpiresAt = Number(latest.tokenExpiresAt);
    }
    // Proactively refresh if within 3 minutes of JWT expiry
    if (state.tokenExpiresAt > 0 && Date.now() >= state.tokenExpiresAt - 180_000) {
      await refreshAdminSession({ requireVerify: false, forceRotate: true });
    }
  }

  // Supabase REST / Auth / Storage HTTP Client (with automatic 401 refresh + retry)
  async function apiFetch(path, options, _retried) {
    if (!isValidSupabaseUrl(state.supabaseUrl) || !state.supabaseAnonKey) {
      throw new Error("Configure your Supabase Project URL and Publishable/Anon Key first.");
    }
    if (!_retried) {
      await ensureFreshTokenIfNeeded();
    }
    const headers = Object.assign(
      {
        apikey: state.supabaseAnonKey,
        Accept: "application/json"
      },
      options && options.headers ? options.headers : {}
    );
    if (options && typeof options.body === "string" && !headers["Content-Type"] && !headers["content-type"]) {
      headers["Content-Type"] = "application/json";
    }
    if (state.token && !headers.Authorization) {
      headers.Authorization = "Bearer " + state.token;
    }
    const res = await fetch(state.supabaseUrl + path, Object.assign({}, options || {}, { headers }));
    if (res.status === 401 && !_retried && state.token) {
      const refreshed = await refreshAdminSession({ requireVerify: false, forceRotate: true });
      if (refreshed.ok) {
        const retryOpts = Object.assign({}, options || {});
        if (retryOpts.headers) {
          retryOpts.headers = Object.assign({}, retryOpts.headers);
          delete retryOpts.headers.Authorization;
        }
        return apiFetch(path, retryOpts, true);
      }
      if (refreshed.fatal) {
        forceSessionExpiredSignOut("Your administrator session ended. Please sign in again.");
      }
    }
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (!res.ok) {
      const msg =
        (json && (json.msg || json.message || json.error_description || json.hint)) ||
        "Request failed (" + res.status + ")";
      throw new Error(msg);
    }
    return json;
  }

  async function logAudit(moduleName, action, targetId, summary) {
    if (!state.admin || state.admin.role === "REPORTING_ADMIN") return;
    try {
      await apiFetch("/rest/v1/activity_logs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Prefer: "return=minimal"
        },
        body: JSON.stringify({
          actor_uid: state.admin.uid || undefined,
          actor_email: state.admin.email || "admin@milahospitality.in",
          actor_role: state.admin.role,
          module: moduleName,
          action,
          target_id: String(targetId || "record"),
          summary: String(summary || "").slice(0, 400)
        })
      });
    } catch {
      // Best-effort audit log
    }
  }

  async function mutateTable(method, path, bodyObj, auditMeta) {
    const prefer = (auditMeta && auditMeta.prefer) || "return=minimal";
    const opts = {
      method,
      headers: {
        "Content-Type": "application/json",
        Prefer: prefer
      }
    };
    if (bodyObj !== null && bodyObj !== undefined) {
      opts.body = JSON.stringify(bodyObj);
    }
    await apiFetch(path, opts);
    if (auditMeta) {
      await logAudit(auditMeta.module, auditMeta.action, auditMeta.targetId, auditMeta.summary);
    }
  }

  // Real authenticated private CV download from Supabase Storage bucket `candidate-cvs`
  async function downloadCandidateCv(candidate) {
    if (!candidate.cv_storage_path) {
      showToast("No private CV file path stored for " + candidate.full_name + ".");
      return;
    }
    try {
      await ensureFreshTokenIfNeeded();
      showToast("Downloading CV for " + candidate.full_name + "...");
      const cleanPath = String(candidate.cv_storage_path).trim().replace(/^\/+/, "").replace(/^candidate-cvs\//, "");
      const encodedPath = cleanPath.split("/").map((seg) => encodeURIComponent(seg)).join("/");
      const cvUrl = state.supabaseUrl + "/storage/v1/object/authenticated/candidate-cvs/" + encodedPath;
      let res = await fetch(cvUrl, {
        method: "GET",
        headers: {
          apikey: state.supabaseAnonKey,
          Authorization: "Bearer " + state.token
        }
      });
      if (res.status === 401) {
        const ref = await refreshAdminSession({ requireVerify: false, forceRotate: true });
        if (ref.ok) {
          res = await fetch(cvUrl, {
            method: "GET",
            headers: {
              apikey: state.supabaseAnonKey,
              Authorization: "Bearer " + state.token
            }
          });
        }
      }
      if (!res.ok) {
        const errText = await res.text();
        let errMsg = "Could not download CV (" + res.status + ").";
        try {
          const parsed = JSON.parse(errText);
          errMsg = parsed.message || parsed.error || errMsg;
        } catch {
          // ignore
        }
        throw new Error(errMsg);
      }
      const blob = await res.blob();
      const safeName = (candidate.cv_file_name || cleanPath.split("/").pop() || "candidate_cv.pdf").replace(/[^\w.\-() ]+/g, "_");
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = safeName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
      await logAudit("CV_DATABASE", "DOWNLOAD_CV", candidate.id || candidate.user_id, "Downloaded CV " + safeName + " for " + candidate.full_name);
      showToast("Downloaded " + safeName);
    } catch (err) {
      showToast(err.message || "Unable to download CV.");
    }
  }

  // Auth Flow (Server-side verify_admin_session RBAC)
  async function handleLogin(email, password) {
    const errBox = document.getElementById("loginError");
    const submitBtn = document.getElementById("loginSubmitBtn");
    errBox.classList.add("hidden");

    if (!isValidSupabaseUrl(state.supabaseUrl) || !state.supabaseAnonKey) {
      document.getElementById("connectionDetails").open = true;
      errBox.textContent = "Enter your Supabase Project URL and Publishable/Anon Key in Supabase Backend Connection below.";
      errBox.classList.remove("hidden");
      return;
    }

    if (isSecretSupabaseKey(state.supabaseAnonKey)) {
      document.getElementById("connectionDetails").open = true;
      errBox.textContent = "You pasted a Secret / service_role key. Please paste the public Publishable (sb_publishable_...) or Legacy anon key (eyJ...) instead.";
      errBox.classList.remove("hidden");
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Verifying Administrator Access...";
    try {
      const authRes = await fetch(state.supabaseUrl + "/auth/v1/token?grant_type=password", {
        method: "POST",
        headers: {
          apikey: state.supabaseAnonKey,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email: email.trim(), password })
      });
      const authJson = await authRes.json().catch(() => null);
      if (!authRes.ok || !authJson || !authJson.access_token) {
        throw new Error((authJson && (authJson.error_description || authJson.msg || authJson.message)) || "Invalid administrator email or password.");
      }

      // Persist only the non-secret public backend URL + publishable/anon key for next visit
      savePublicEndpoint(state.supabaseUrl, state.supabaseAnonKey);

      const token = authJson.access_token;
      const verified = await verifyAdminTokenOnServer(token);
      if (verified.status === 404) {
        throw new Error("MILA database tables/functions are not installed in this Supabase project yet. Run supabase/ALL_IN_ONE_SETUP.sql in your Supabase SQL Editor first.");
      }
      if (!verified.ok || !verified.json || verified.json.authorized !== true || verified.json.active === false) {
        await fetch(state.supabaseUrl + "/auth/v1/logout", {
          method: "POST",
          headers: { apikey: state.supabaseAnonKey, Authorization: "Bearer " + token }
        }).catch(() => {});
        throw new Error("This account is not authorised in MILA admin_users. Ordinary client and candidate accounts cannot access the Admin Console.");
      }

      state.token = token;
      state.tokenExpiresAt = Date.now() + Math.max(60, Number(authJson.expires_in || 3600)) * 1000;
      applyAuthenticatedAdmin(verified.json, email);

      // Persist full active session synchronously so switching apps never logs out
      await writeSavedSession({
        accessToken: token,
        tokenExpiresAt: state.tokenExpiresAt,
        refreshToken: authJson.refresh_token || "",
        admin: state.admin,
        activeModule: "overview"
      });

      document.getElementById("adminPassword").value = "";
      document.getElementById("loginView").classList.add("hidden");
      document.getElementById("dashboardView").classList.remove("hidden");

      state.activeModule = "overview";
      state.knownEnquiryIds = new Set();
      state.knownUserIds = new Set();
      state.knownReviewIds = new Set();
      state.hasInitialSync = false;
      await refreshAllData(false, false);
    } catch (err) {
      const msg = err.message || "Administrator verification failed.";
      if (/invalid api key/i.test(msg)) {
        const details = document.getElementById("connectionDetails");
        if (details) {
          details.classList.remove("hidden");
          details.open = true;
        }
      }
      errBox.textContent = msg;
      errBox.classList.remove("hidden");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Sign In to Admin Dashboard";
    }
  }

  async function restoreSavedAdminSession() {
    if (state.isRestoringSession || (state.admin && state.token)) return Boolean(state.admin && state.token);
    if (!isValidSupabaseUrl(state.supabaseUrl) || !state.supabaseAnonKey) return false;

    // Fast synchronous check first so mobile tab reloads never flash the login screen
    const quickLocal = readLocalSavedSession();
    const saved = quickLocal || (await readSavedSession());
    if (!saved || (!saved.refreshToken && !saved.accessToken)) return false;

    state.isRestoringSession = true;
    const submitBtn = document.getElementById("loginSubmitBtn");
    const errBox = document.getElementById("loginError");
    if (saved.admin && saved.admin.role) {
      applyAuthenticatedAdmin(
        {
          id: saved.admin.id,
          uid: saved.admin.uid,
          email: saved.admin.email,
          display_name: saved.admin.displayName,
          role: saved.admin.role
        },
        saved.admin.email
      );
      document.getElementById("loginView").classList.add("hidden");
      document.getElementById("dashboardView").classList.remove("hidden");
    } else if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Restoring Admin Session...";
    }
    try {
      let res = await refreshAdminSession({ requireVerify: true, forceRotate: false });
      // Retry once after 1.2s if phone radio/Wi-Fi was still waking up from background
      if (!res.ok && !res.fatal) {
        await new Promise((r) => setTimeout(r, 1200));
        res = await refreshAdminSession({ requireVerify: true, forceRotate: false });
      }
      if (!res.ok || !state.admin || !state.token) {
        if (res.fatal) {
          document.getElementById("dashboardView").classList.add("hidden");
          document.getElementById("loginView").classList.remove("hidden");
        } else if (res.message && errBox) {
          errBox.textContent = res.message + " Tap Refresh or sign in again.";
          errBox.classList.remove("hidden");
        }
        return false;
      }

      const allowed = allowedModules().map((m) => m.id);
      const targetModule = res.savedModule && allowed.includes(res.savedModule) ? res.savedModule : "overview";
      state.activeModule = targetModule;
      state.knownEnquiryIds = new Set();
      state.knownUserIds = new Set();
      state.knownReviewIds = new Set();
      state.hasInitialSync = false;

      document.getElementById("loginView").classList.add("hidden");
      document.getElementById("dashboardView").classList.remove("hidden");
      await refreshAllData(false, false);
      return true;
    } finally {
      state.isRestoringSession = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Sign In to Admin Dashboard";
      }
    }
  }

  async function handleSignOut() {
    stopLiveSyncPolling();
    const oldToken = state.token;
    state.token = null;
    state.tokenExpiresAt = 0;
    state.admin = null;
    state.knownEnquiryIds = new Set();
    state.knownUserIds = new Set();
    state.knownReviewIds = new Set();
    state.hasInitialSync = false;
    await clearSavedSession();
    Object.keys(state.data).forEach((k) => {
      state.data[k] = Array.isArray(state.data[k]) ? [] : null;
    });
    if (oldToken && isValidSupabaseUrl(state.supabaseUrl)) {
      fetch(state.supabaseUrl + "/auth/v1/logout", {
        method: "POST",
        headers: { apikey: state.supabaseAnonKey, Authorization: "Bearer " + oldToken }
      }).catch(() => {});
    }
    document.getElementById("dashboardView").classList.add("hidden");
    document.getElementById("loginView").classList.remove("hidden");
    setLoginMode("password");
    showToast("Signed out of MILA Admin Control Center.");
  }

  function setLoginNotice(errMsg, okMsg) {
    const errBox = document.getElementById("loginError");
    const okBox = document.getElementById("loginSuccess");
    if (errBox) {
      if (errMsg) {
        errBox.textContent = errMsg;
        errBox.classList.remove("hidden");
      } else {
        errBox.textContent = "";
        errBox.classList.add("hidden");
      }
    }
    if (okBox) {
      if (okMsg) {
        okBox.textContent = okMsg;
        okBox.classList.remove("hidden");
      } else {
        okBox.textContent = "";
        okBox.classList.add("hidden");
      }
    }
  }

  function setLoginMode(mode) {
    const loginForm = document.getElementById("loginForm");
    const reqForm = document.getElementById("forgotOtpRequestForm");
    const verifyForm = document.getElementById("forgotOtpVerifyForm");
    const heading = document.getElementById("loginHeading");
    const subheading = document.getElementById("loginSubheading");
    if (!loginForm || !reqForm || !verifyForm) return;

    setLoginNotice("", "");
    loginForm.classList.toggle("hidden", mode !== "password");
    reqForm.classList.toggle("hidden", mode !== "forgot_request");
    verifyForm.classList.toggle("hidden", mode !== "forgot_verify");

    const otpInput = document.getElementById("resetOtpCode");
    const newPwInput = document.getElementById("resetNewPassword");
    const confirmPwInput = document.getElementById("resetConfirmPassword");
    if (mode !== "forgot_verify") {
      state.verifiedResetSession = null;
      if (otpInput) otpInput.value = "";
      if (newPwInput) newPwInput.value = "";
      if (confirmPwInput) confirmPwInput.value = "";
    }

    if (mode === "forgot_request") {
      if (heading) heading.textContent = "Reset Admin Password";
      if (subheading) subheading.textContent = "Enter your administrator email to receive a 6-digit OTP verification code.";
      const typedEmail = (document.getElementById("adminEmail") && document.getElementById("adminEmail").value || "").trim();
      const resetEmailInput = document.getElementById("resetAdminEmail");
      if (resetEmailInput && !resetEmailInput.value.trim() && typedEmail) {
        resetEmailInput.value = typedEmail;
      }
    } else if (mode === "forgot_verify") {
      if (heading) heading.textContent = "Create New Password";
      if (subheading) {
        subheading.textContent = state.pendingResetEmail
          ? ("Enter the newest 6-digit OTP sent to " + state.pendingResetEmail + " (scroll to the bottom of the Gmail thread) and set a new password.")
          : "Enter the 6-digit OTP from your email and choose your new admin password.";
      }
    } else {
      if (heading) heading.textContent = "Administrator Sign In";
      if (subheading) subheading.textContent = "Standalone web command center completely separate from the MILA client mobile app.";
    }
  }

  async function handleSendResetOtp(rawEmail) {
    setLoginNotice("", "");
    const email = String(rawEmail || "").trim().toLowerCase();
    if (!email || !email.includes("@")) {
      setLoginNotice("Please enter a valid administrator email address.", "");
      return;
    }
    if (!isValidSupabaseUrl(state.supabaseUrl) || !state.supabaseAnonKey) {
      document.getElementById("connectionDetails").open = true;
      setLoginNotice("Enter your Supabase Project URL and Publishable/Anon Key in Supabase Backend Connection below.", "");
      return;
    }
    if (isSecretSupabaseKey(state.supabaseAnonKey)) {
      document.getElementById("connectionDetails").open = true;
      setLoginNotice("You pasted a Secret / service_role key. Please paste the public Publishable or Legacy anon key instead.", "");
      return;
    }

    const btn = document.getElementById("sendResetOtpBtn");
    btn.disabled = true;
    btn.textContent = "Sending 6-Digit OTP...";
    try {
      const res = await fetch(state.supabaseUrl + "/auth/v1/otp", {
        method: "POST",
        headers: {
          apikey: state.supabaseAnonKey,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email,
          create_user: false
        })
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const rawErr = (json && (json.error_description || json.msg || json.message)) || "Could not send 6-digit OTP code.";
        if (/signups not allowed|user not found/i.test(rawErr)) {
          throw new Error("No registered administrator account was found for that email address.");
        }
        throw new Error(rawErr);
      }

      savePublicEndpoint(state.supabaseUrl, state.supabaseAnonKey);
      state.pendingResetEmail = email;
      setLoginMode("forgot_verify");
      setLoginNotice("", "6-digit OTP code sent to " + email + ". Check your inbox (and Spam folder), then enter the code and your new password below.");
    } catch (err) {
      setLoginNotice(err.message || "Could not send reset OTP code.", "");
    } finally {
      btn.disabled = false;
      btn.textContent = "Send 6-Digit Reset OTP";
    }
  }

  async function handleVerifyOtpAndResetPassword(rawOtp, newPassword, confirmPassword) {
    setLoginNotice("", "");
    const email = (state.pendingResetEmail || "").trim().toLowerCase();
    const otpCode = String(rawOtp || "").trim().replace(/\s+/g, "");
    if (!email) {
      setLoginMode("forgot_request");
      setLoginNotice("Please enter your administrator email to request a new OTP code.", "");
      return;
    }
    if (!/^\d{6,8}$/.test(otpCode)) {
      setLoginNotice("Enter the 6-digit numeric OTP code sent to your email.", "");
      return;
    }
    if (!newPassword || newPassword.length < 8) {
      setLoginNotice("New password must be at least 8 characters long.", "");
      return;
    }
    if (newPassword !== confirmPassword) {
      setLoginNotice("New password and confirm password do not match.", "");
      return;
    }

    const btn = document.getElementById("verifyResetOtpBtn");
    btn.disabled = true;
    btn.textContent = "Verifying OTP & Updating Password...";
    try {
      let authJson = null;
      let verifiedAdmin = null;

      // Reuse already-verified session if admin only needed to adjust their new password
      if (
        state.verifiedResetSession &&
        state.verifiedResetSession.email === email &&
        state.verifiedResetSession.token &&
        state.verifiedResetSession.adminJson
      ) {
        authJson = {
          access_token: state.verifiedResetSession.token,
          refresh_token: state.verifiedResetSession.refreshToken,
          expires_in: state.verifiedResetSession.expiresIn || 3600
        };
        verifiedAdmin = state.verifiedResetSession.adminJson;
      } else {
        let lastError = "Invalid or expired OTP code. Please request a fresh code.";
        for (const otpType of ["email", "signup", "magiclink", "recovery"]) {
          const verifyRes = await fetch(state.supabaseUrl + "/auth/v1/verify", {
            method: "POST",
            headers: {
              apikey: state.supabaseAnonKey,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              email,
              token: otpCode,
              type: otpType
            })
          });
          const parsed = await verifyRes.json().catch(() => null);
          if (verifyRes.ok && parsed && parsed.access_token) {
            authJson = parsed;
            break;
          }
          if (parsed && (parsed.error_description || parsed.msg || parsed.message)) {
            lastError = parsed.error_description || parsed.msg || parsed.message;
          }
        }

        if (!authJson || !authJson.access_token) {
          if (/expired|invalid/i.test(lastError)) {
            throw new Error("That OTP code is expired or already used. Tap 'Resend OTP / Change Email' once, open the NEWEST message at the bottom of your Gmail thread (do not tap any link inside the email), and enter that 6-digit code.");
          }
          throw new Error(lastError);
        }

        // Enforce server-side RBAC check BEFORE updating password or opening dashboard
        const verified = await verifyAdminTokenOnServer(authJson.access_token);
        if (verified.status === 404) {
          throw new Error("MILA database tables/functions are not installed in this Supabase project yet.");
        }
        if (!verified.ok || !verified.json || verified.json.authorized !== true || verified.json.active === false) {
          await fetch(state.supabaseUrl + "/auth/v1/logout", {
            method: "POST",
            headers: { apikey: state.supabaseAnonKey, Authorization: "Bearer " + authJson.access_token }
          }).catch(() => {});
          throw new Error("This account is not authorised in MILA admin_users. Ordinary client and candidate accounts cannot access the Admin Console.");
        }

        verifiedAdmin = verified.json;
        state.verifiedResetSession = {
          email,
          token: authJson.access_token,
          refreshToken: authJson.refresh_token || "",
          expiresIn: authJson.expires_in || 3600,
          adminJson: verifiedAdmin
        };
      }

      const token = authJson.access_token;

      // Save the new password on Supabase Auth
      const pwRes = await fetch(state.supabaseUrl + "/auth/v1/user", {
        method: "PUT",
        headers: {
          apikey: state.supabaseAnonKey,
          Authorization: "Bearer " + token,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ password: newPassword })
      });
      const pwJson = await pwRes.json().catch(() => null);
      if (!pwRes.ok) {
        throw new Error((pwJson && (pwJson.error_description || pwJson.msg || pwJson.message)) || "OTP verified, but could not save new password. Please try a different password.");
      }

      // Sign in directly to the Admin Dashboard
      state.token = token;
      state.tokenExpiresAt = Date.now() + Math.max(60, Number(authJson.expires_in || 3600)) * 1000;
      applyAuthenticatedAdmin(verifiedAdmin, email);

      await writeSavedSession({
        accessToken: token,
        tokenExpiresAt: state.tokenExpiresAt,
        refreshToken: authJson.refresh_token || "",
        admin: state.admin,
        activeModule: "overview"
      });

      state.pendingResetEmail = "";
      state.verifiedResetSession = null;
      document.getElementById("resetOtpCode").value = "";
      document.getElementById("resetNewPassword").value = "";
      document.getElementById("resetConfirmPassword").value = "";
      document.getElementById("adminEmail").value = email;
      document.getElementById("adminPassword").value = "";
      setLoginMode("password");

      document.getElementById("loginView").classList.add("hidden");
      document.getElementById("dashboardView").classList.remove("hidden");

      state.activeModule = "overview";
      state.knownEnquiryIds = new Set();
      state.knownUserIds = new Set();
      state.knownReviewIds = new Set();
      state.hasInitialSync = false;
      await refreshAllData(false, false);
      logAudit("ADMIN_AUTH", "RESET_PASSWORD_VIA_OTP", state.admin && state.admin.id, "Administrator reset password via 6-digit email OTP").catch(() => {});
      showToast("New password saved! Signed in to MILA Admin.");
    } catch (err) {
      setLoginNotice(err.message || "Could not verify OTP and reset password.", "");
    } finally {
      btn.disabled = false;
      btn.textContent = "Verify OTP, Save New Password & Sign In";
    }
  }

  function openChangePasswordModal() {
    if (!state.admin || !state.token) {
      showToast("Please sign in first.");
      return;
    }
    const sidebar = document.getElementById("sidebar");
    const sidebarBackdrop = document.getElementById("sidebarBackdrop");
    if (sidebar) sidebar.classList.remove("open");
    if (sidebarBackdrop) sidebarBackdrop.classList.add("hidden");

    const errBanner = el("div", { className: "error-box hidden" });
    const newPwInput = el("input", {
      type: "password",
      placeholder: "Enter new password (min 8 characters)",
      autocomplete: "new-password"
    });
    const confirmPwInput = el("input", {
      type: "password",
      placeholder: "Re-enter new password",
      autocomplete: "new-password"
    });

    const bodyNodes = [
      el("p", {
        style: "font-size:13px;color:#c8c1b4;margin-bottom:14px;",
        text: "Update the password for " + (state.admin.email || "your administrator account") + ". You will stay signed in on this device."
      }),
      errBanner,
      el("div", { className: "field" }, [
        el("label", { text: "New Password *" }),
        newPwInput
      ]),
      el("div", { className: "field" }, [
        el("label", { text: "Confirm New Password *" }),
        confirmPwInput
      ])
    ];

    const saveBtn = el("button", {
      type: "button",
      className: "btn btn-gold",
      text: "Save New Password",
      onClick: async () => {
        errBanner.classList.add("hidden");
        errBanner.textContent = "";
        const nextPw = newPwInput.value;
        const confirmPw = confirmPwInput.value;
        if (!nextPw || nextPw.length < 8) {
          errBanner.textContent = "New password must be at least 8 characters long.";
          errBanner.classList.remove("hidden");
          return;
        }
        if (nextPw !== confirmPw) {
          errBanner.textContent = "New password and confirm password do not match.";
          errBanner.classList.remove("hidden");
          return;
        }

        saveBtn.disabled = true;
        saveBtn.textContent = "Updating Password...";
        try {
          if (state.tokenExpiresAt > 0 && Date.now() >= state.tokenExpiresAt - 120_000) {
            await refreshAdminSession({ requireVerify: false });
          }
          const res = await fetch(state.supabaseUrl + "/auth/v1/user", {
            method: "PUT",
            headers: {
              apikey: state.supabaseAnonKey,
              Authorization: "Bearer " + state.token,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({ password: nextPw })
          });
          const json = await res.json().catch(() => null);
          if (!res.ok) {
            throw new Error((json && (json.error_description || json.msg || json.message)) || "Unable to update password.");
          }
          newPwInput.value = "";
          confirmPwInput.value = "";
          await logAudit("ADMIN_AUTH", "CHANGE_PASSWORD", state.admin && state.admin.id, "Administrator updated account password");
          closeModal();
          showToast("Administrator password updated successfully.");
        } catch (err) {
          errBanner.textContent = err.message || "Unable to update password.";
          errBanner.classList.remove("hidden");
        } finally {
          saveBtn.disabled = false;
          saveBtn.textContent = "Save New Password";
        }
      }
    });

    const cancelBtn = el("button", {
      type: "button",
      className: "btn btn-ghost",
      text: "Cancel",
      onClick: closeModal
    });

    openModal("Change Administrator Password", bodyNodes, [cancelBtn, saveBtn]);
  }

  async function safeFetchList(path) {
    try {
      const res = await apiFetch(path);
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  }

  function updateLiveStatusIndicator(mode) {
    const pillEl = document.getElementById("liveStatusPill");
    const textEl = document.getElementById("liveStatusText");
    const isOffline = mode === "offline" || (typeof navigator !== "undefined" && navigator.onLine === false);
    const isSyncing = !isOffline && mode === "syncing";
    document.body.classList.toggle("is-offline", isOffline);
    if (!pillEl) return;
    pillEl.classList.toggle("offline", isOffline);
    pillEl.classList.toggle("syncing", isSyncing);
    if (textEl) {
      textEl.textContent = isOffline ? "OFFLINE" : isSyncing ? "SYNCING" : "LIVE";
    }
    pillEl.title = isOffline
      ? "Offline — waiting for internet connection"
      : isSyncing
        ? "Syncing live records..."
        : "Connected live — tap to sync latest records";
  }

  async function refreshAllData(notifyUser, isBackgroundPoll) {
    if (!state.admin || !state.token) return;
    if (state.isRefreshingData) return;
    state.isRefreshingData = true;
    const role = state.admin.role;
    const refreshBtn = document.getElementById("refreshBtn");
    const savedScrollY = window.scrollY || 0;
    updateLiveStatusIndicator("syncing");
    if (refreshBtn && !isBackgroundPoll) {
      refreshBtn.disabled = true;
      refreshBtn.textContent = "Refreshing...";
    }
    try {
      const tasks = [
        safeFetchList("/rest/v1/activity_logs?order=created_at.desc&limit=100").then((r) => (state.data.logs = r))
      ];
      if (["SUPER_ADMIN", "REPORTING_ADMIN"].includes(role)) {
        tasks.push(safeFetchList("/rest/v1/user_profiles?order=updated_at.desc").then((r) => (state.data.users = r)));
        tasks.push(safeFetchList("/rest/v1/client_profiles?order=updated_at.desc").then((r) => (state.data.clients = r)));
        tasks.push(safeFetchList("/rest/v1/admin_users?order=created_at.desc").then((r) => (state.data.admins = r)));
        tasks.push(safeFetchList("/rest/v1/platform_settings?id=eq.platform&limit=1").then((r) => (state.data.settings = r[0] || null)));
      }
      if (role === "SUPER_ADMIN") {
        tasks.push(safeFetchList("/rest/v1/admin_invites?order=created_at.desc").then((r) => (state.data.invites = r)));
      }
      const nowMs = Date.now();
      const heavyCacheTtlMs = 5 * 60 * 1000;
      const forceHeavy = Boolean(notifyUser) || !state.hasInitialSync;
      const needVisits =
        forceHeavy ||
        ["website_visitors", "overview", "analytics"].includes(state.activeModule) ||
        !state.lastVisitsFetchAt ||
        nowMs - state.lastVisitsFetchAt > heavyCacheTtlMs;
      const needPortfolio =
        forceHeavy ||
        ["portfolio", "overview"].includes(state.activeModule) ||
        !state.lastPortfolioFetchAt ||
        nowMs - state.lastPortfolioFetchAt > heavyCacheTtlMs;
      const needBillingVault =
        forceHeavy ||
        ["invoices", "quotations", "service_proposal", "service_agreement", "shareholder_agreement", "mou_pdf", "founder_agreement", "terms_pdf"].includes(state.activeModule) ||
        !state.lastBillingFetchAt ||
        nowMs - state.lastBillingFetchAt > heavyCacheTtlMs;

      if (["SUPER_ADMIN", "CONSULTANT", "REPORTING_ADMIN"].includes(role)) {
        tasks.push(safeFetchList("/rest/v1/service_enquiries?order=created_at.desc").then((r) => (state.data.enquiries = r)));
        tasks.push(
          apiFetch("/rest/v1/ai_chat_logs?order=created_at.desc&limit=500")
            .then((r) => {
              state.aiChatsTableReady = true;
              state.data.aiChats = Array.isArray(r) ? r : [];
            })
            .catch(() => {
              state.aiChatsTableReady = false;
              state.data.aiChats = [];
            })
        );
        if (needVisits) {
          tasks.push(
            (async () => {
              const pageSize = 1000;
              const maxRows = notifyUser ? 20000 : 10000;
              const collected = [];
              for (let offset = 0; offset < maxRows; offset += pageSize) {
                const batch = await apiFetch(
                  `/rest/v1/website_visits?order=created_at.desc&limit=${pageSize}&offset=${offset}`
                );
                if (!Array.isArray(batch) || batch.length === 0) break;
                collected.push(...batch);
                if (batch.length < pageSize) break;
              }
              state.websiteVisitsTableReady = true;
              state.data.websiteVisits = collected;
              state.lastVisitsFetchAt = Date.now();
            })().catch(() => {
              state.websiteVisitsTableReady = false;
              state.data.websiteVisits = [];
            })
          );
        }
      }
      if (["SUPER_ADMIN", "RECRUITMENT_ADMIN", "REPORTING_ADMIN"].includes(role)) {
        tasks.push(safeFetchList("/rest/v1/job_vacancies?order=created_at.desc").then((r) => (state.data.vacancies = r)));
        tasks.push(safeFetchList("/rest/v1/candidate_profiles?order=created_at.desc").then((r) => (state.data.candidates = r)));
        tasks.push(safeFetchList("/rest/v1/job_applications?order=created_at.desc").then((r) => (state.data.applications = r)));
        tasks.push(safeFetchList("/rest/v1/notifications?order=created_at.desc&limit=100").then((r) => (state.data.notifications = r)));
      }
      if (["SUPER_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"].includes(role)) {
        tasks.push(safeFetchList("/rest/v1/services?order=sort_order.asc").then((r) => (state.data.services = r)));
        if (needPortfolio) {
          tasks.push(
            safeFetchList("/rest/v1/portfolio_projects?order=sort_order.asc").then((r) => {
              state.data.portfolio = r;
              state.lastPortfolioFetchAt = Date.now();
            })
          );
        }
        tasks.push(safeFetchList("/rest/v1/testimonials?order=created_at.desc,sort_order.asc").then((r) => (state.data.testimonials = r)));
        tasks.push(safeFetchList("/rest/v1/team_members?order=sort_order.asc").then((r) => (state.data.team = r)));
        tasks.push(safeFetchList("/rest/v1/website_content?order=updated_at.desc").then((r) => (state.data.pages = r)));
      }
      if (window.MilaBillingCloudSync && typeof window.MilaBillingCloudSync.configure === "function") {
        window.MilaBillingCloudSync.configure({
          apiFetch,
          admin: state.admin,
          showToast,
          onCloudUpdated: () => {
            if (["invoices", "quotations", "service_proposal", "service_agreement", "shareholder_agreement", "mou_pdf", "founder_agreement", "terms_pdf"].includes(state.activeModule)) {
              renderActiveModule();
            }
          }
        });
        if (needBillingVault) {
          tasks.push(
            window.MilaBillingCloudSync.pullAllFromCloud()
              .then(() => {
                state.lastBillingFetchAt = Date.now();
              })
              .catch(() => {})
          );
        }
      }
      await Promise.all(tasks);

      // Keep known IDs synced for manual refreshes
      const incomingEnquiries = state.data.enquiries || [];
      const incomingUsers = buildAppUsersDirectory();
      const incomingReviews = state.data.testimonials || [];
      state.knownEnquiryIds = new Set(incomingEnquiries.map((e) => e.id).filter(Boolean));
      state.knownUserIds = new Set(incomingUsers.map((u) => u.userId).filter(Boolean));
      state.knownReviewIds = new Set(incomingReviews.map((r) => r.id).filter(Boolean));
      state.hasInitialSync = true;

      const enqBadge = document.getElementById("topbarEnqBadge");
      const bellBadge = document.getElementById("topbarBellBadge");
      const bellBtn = document.getElementById("topbarBellBtn");
      if (enqBadge) enqBadge.textContent = String((state.data.enquiries || []).length);
      if (bellBadge) {
        const allVisits = state.data.websiteVisits || [];
        const visitsCount = allVisits.filter((v) => (v.event_type || "page_view") === "page_view").length;
        const tapCount = Math.max(0, allVisits.length - visitsCount);
        bellBadge.textContent = String(visitsCount);
        if (bellBtn) {
          bellBtn.title = tapCount > 0
            ? `Live Website Visitors: ${visitsCount} page views • ${tapCount} WhatsApp/Call/App taps (${allVisits.length} total)`
            : `Live Website Visitors: ${visitsCount} page views`;
        }
      }

      renderSidebar();
      renderActiveModule();
      if (savedScrollY > 0) {
        window.scrollTo(0, savedScrollY);
      }
      if (notifyUser) showToast("Refreshed latest records.");
    } finally {
      state.isRefreshingData = false;
      updateLiveStatusIndicator(navigator.onLine === false ? "offline" : "live");
      if (refreshBtn && !isBackgroundPoll) {
        refreshBtn.disabled = false;
        refreshBtn.textContent = "Refresh";
      }
    }
  }

  // Modal helpers
  function openModal(title, bodyNodes, footerButtons) {
    document.getElementById("modalTitle").textContent = title;
    const body = document.getElementById("modalBody");
    const footer = document.getElementById("modalFooter");
    clearNode(body);
    clearNode(footer);
    bodyNodes.forEach((n) => n && body.appendChild(n));
    footerButtons.forEach((b) => b && footer.appendChild(b));
    document.getElementById("modalBackdrop").classList.remove("hidden");
  }

  function closeModal() {
    document.getElementById("modalBackdrop").classList.add("hidden");
  }

  function confirmDelete(title, message, onConfirm) {
    openModal(
      title,
      [el("p", { className: "record-meta", text: message })],
      [
        el("button", { className: "btn btn-ghost", type: "button", text: "Cancel", onClick: closeModal }),
        el("button", {
          className: "btn btn-danger",
          type: "button",
          text: "Delete Permanently",
          onClick: async () => {
            closeModal();
            try {
              await onConfirm();
              await refreshAllData(false);
            } catch (err) {
              showToast(err.message || "Delete failed.");
            }
          }
        })
      ]
    );
  }

  function buildFormField(labelText, inputEl) {
    return el("div", { className: "field" }, [el("label", { text: labelText }), inputEl]);
  }

  function buildSelect(options, selectedVal) {
    const select = el("select");
    options.forEach((opt) => {
      const value = typeof opt === "string" ? opt : opt.value;
      const label = typeof opt === "string" ? opt.replace(/_/g, " ") : opt.label;
      const o = el("option", { value, text: label });
      if (value === selectedVal) o.selected = true;
      select.appendChild(o);
    });
    return select;
  }

  function isPlaceholderName(name) {
    const n = String(name || "").trim().toLowerCase();
    return !n || n === "mila guest" || n === "mila member" || n === "mila client" || n === "unnamed";
  }

  function isSyntheticPhoneEmail(email) {
    return String(email || "").trim().toLowerCase().endsWith("@phone.mila.local");
  }

  function buildAppUsersDirectory() {
    const d = state.data;
    const byId = new Map();
    const adminEmails = new Set((d.admins || []).map((a) => String(a.email || "").toLowerCase()));
    const adminUids = new Set((d.admins || []).map((a) => a.user_id).filter(Boolean));

    const ensureEntry = (uid) => {
      if (!byId.has(uid)) {
        byId.set(uid, {
          userId: uid,
          fullName: "",
          mobileNumber: "",
          email: "",
          accountType: "CLIENT",
          loginMethod: "Email OTP",
          city: "",
          companyName: "",
          designation: "",
          hasCv: false,
          cvFileName: "",
          enquiriesCount: 0,
          applicationsCount: 0,
          createdAt: "",
          lastActiveAt: "",
          clientRow: null,
          candidateRow: null,
          isAdmin: false
        });
      }
      return byId.get(uid);
    };

    (d.users || []).forEach((u) => {
      if (!u.id) return;
      const entry = ensureEntry(u.id);
      if (!isPlaceholderName(u.full_name)) entry.fullName = u.full_name.trim();
      else if (!entry.fullName && u.full_name) entry.fullName = u.full_name.trim();
      if (u.mobile_number && u.mobile_number !== "Not Provided") entry.mobileNumber = u.mobile_number.trim();
      if (u.email) {
        if (isSyntheticPhoneEmail(u.email)) {
          entry.loginMethod = "Mobile";
        } else {
          entry.email = u.email.trim();
          entry.loginMethod = "Email OTP";
        }
      }
      entry.accountType = u.account_type || entry.accountType;
      entry.createdAt = u.created_at || entry.createdAt;
      entry.lastActiveAt = u.updated_at || u.created_at || entry.lastActiveAt;
      if (u.account_type === "ADMIN" || adminUids.has(u.id) || adminEmails.has(String(u.email || "").toLowerCase())) {
        entry.isAdmin = true;
      }
    });

    (d.clients || []).forEach((c) => {
      const uid = c.user_id || c.id;
      if (!uid) return;
      const entry = ensureEntry(uid);
      entry.clientRow = c;
      if (isPlaceholderName(entry.fullName) && !isPlaceholderName(c.full_name)) entry.fullName = c.full_name.trim();
      if (!entry.mobileNumber && c.mobile_number && c.mobile_number !== "Not Provided") entry.mobileNumber = c.mobile_number.trim();
      if (c.email && !isSyntheticPhoneEmail(c.email)) {
        entry.email = c.email.trim();
        entry.loginMethod = "Email OTP";
      } else if (isSyntheticPhoneEmail(c.email) && !entry.email) {
        entry.loginMethod = "Mobile";
      }
      if (c.city && c.city !== "India") entry.city = c.city;
      if (c.company_name && c.company_name !== "MILA Hospitality Member") entry.companyName = c.company_name;
      if (c.designation && c.designation !== "Client") entry.designation = c.designation;
      if (!entry.createdAt && c.created_at) entry.createdAt = c.created_at;
      const ts = c.updated_at || c.created_at || "";
      if (ts && (!entry.lastActiveAt || ts > entry.lastActiveAt)) entry.lastActiveAt = ts;
    });

    (d.candidates || []).forEach((cand) => {
      const uid = cand.user_id || cand.id;
      if (!uid) return;
      const entry = ensureEntry(uid);
      entry.candidateRow = cand;
      if (isPlaceholderName(entry.fullName) && !isPlaceholderName(cand.full_name)) entry.fullName = cand.full_name.trim();
      if (!entry.mobileNumber && cand.mobile_number && cand.mobile_number !== "Not Provided") entry.mobileNumber = cand.mobile_number.trim();
      if (!entry.email && cand.email && !isSyntheticPhoneEmail(cand.email)) entry.email = cand.email.trim();
      if (cand.cv_file_name && cand.cv_storage_path) {
        entry.hasCv = true;
        entry.cvFileName = cand.cv_file_name;
      }
      if (!entry.city && cand.location) entry.city = cand.location;
      const ts = cand.updated_at || cand.created_at || "";
      if (ts && (!entry.lastActiveAt || ts > entry.lastActiveAt)) entry.lastActiveAt = ts;
    });

    (d.enquiries || []).forEach((enq) => {
      if (!enq.user_id) return;
      const entry = ensureEntry(enq.user_id);
      entry.enquiriesCount += 1;
      if (isPlaceholderName(entry.fullName) && !isPlaceholderName(enq.contact_name)) entry.fullName = enq.contact_name.trim();
      if (!entry.mobileNumber && enq.contact_phone) entry.mobileNumber = enq.contact_phone.trim();
      if (!entry.email && enq.contact_email && !isSyntheticPhoneEmail(enq.contact_email)) entry.email = enq.contact_email.trim();
      const ts = enq.created_at || "";
      if (ts && (!entry.lastActiveAt || ts > entry.lastActiveAt)) entry.lastActiveAt = ts;
    });

    (d.applications || []).forEach((app) => {
      if (!app.user_id) return;
      const entry = ensureEntry(app.user_id);
      entry.applicationsCount += 1;
      if (isPlaceholderName(entry.fullName) && !isPlaceholderName(app.candidate_name)) entry.fullName = app.candidate_name.trim();
      if (!entry.mobileNumber && app.candidate_phone) entry.mobileNumber = app.candidate_phone.trim();
      if (!entry.email && app.candidate_email && !isSyntheticPhoneEmail(app.candidate_email)) entry.email = app.candidate_email.trim();
      const ts = app.created_at || "";
      if (ts && (!entry.lastActiveAt || ts > entry.lastActiveAt)) entry.lastActiveAt = ts;
    });

    return Array.from(byId.values())
      .filter((u) => !u.isAdmin)
      .map((u) => {
        if (!u.fullName || isPlaceholderName(u.fullName)) {
          u.fullName = u.mobileNumber ? "App Member (" + u.mobileNumber + ")" : (u.email || "MILA App User");
        }
        return u;
      })
      .sort((a, b) => String(b.lastActiveAt || b.createdAt || "").localeCompare(String(a.lastActiveAt || a.createdAt || "")));
  }

  // Sidebar & Mobile Bottom Bar Rendering
  function moduleCount(id) {
    const d = state.data;
    const pages = d.pages || [];
    switch (id) {
      case "users": return buildAppUsersDirectory().length;
      case "clients": return d.clients.length;
      case "enquiries": return d.enquiries.length;
      case "ai_chats": return new Set((d.aiChats || []).map((c) => c.session_id).filter(Boolean)).size;
      case "website_visitors": return (d.websiteVisits || []).filter((v) => (v.event_type || "page_view") === "page_view").length;
      case "vacancies": return d.vacancies.length;
      case "candidates": return d.candidates.length;
      case "cvs": return d.candidates.filter((c) => c.cv_file_name && c.cv_storage_path).length;
      case "applications": return d.applications.length;
      case "notifications": return d.notifications.length;
      case "frontend_builder": return pages.filter(isCustomHomeSectionRow).length + 7;
      case "divisions": {
        const managed = pages.some(isDivisionConfigRow) || pages.some(isDivisionRow);
        return managed ? pages.filter(isDivisionRow).length : 3;
      }
      case "track_record": {
        const managed = pages.some(isTrackRecordConfigRow) || pages.some(isTrackMetricRow);
        return managed ? pages.filter(isTrackMetricRow).length : 4;
      }
      case "banners": return getPromoBanners().length;
      case "services": return d.services.length;
      case "portfolio": return d.portfolio.length;
      case "testimonials": return d.testimonials.length;
      case "team": return d.team.length;
      case "pages": return pages.filter((p) => !isPromoBannerRow(p) && !isContactDetailsRow(p) && !isHomeHeroRow(p) && !isDivisionRow(p) && !isDivisionConfigRow(p) && !isTrackMetricRow(p) && !isTrackRecordConfigRow(p) && !isHomeBlockRow(p) && !isCustomHomeSectionRow(p) && !isInnerPageConfigRow(p)).length;
      case "admins": return d.admins.length;
      case "logs": return d.logs.length;
      default: return null;
    }
  }

  function closeMobileDrawer() {
    const sidebar = document.getElementById("sidebar");
    if (sidebar) sidebar.classList.remove("open");
    const backdrop = document.getElementById("sidebarBackdrop");
    if (backdrop) backdrop.classList.add("hidden");
  }

  function openMobileDrawer() {
    const sidebar = document.getElementById("sidebar");
    if (sidebar) sidebar.classList.add("open");
    const backdrop = document.getElementById("sidebarBackdrop");
    if (backdrop) backdrop.classList.remove("hidden");
  }

  function renderMobileBottomNav() {
    const bar = document.getElementById("mobileBottomNav");
    if (!bar) return;
    clearNode(bar);
    const allowedIds = new Set(allowedModules().map((m) => m.id));
    const tabs = [
      { id: "overview", label: "Home", icon: "grid", badge: null },
      allowedIds.has("invoices")
        ? { id: "invoices", label: "Invoices", icon: "file", badge: null }
        : null,
      allowedIds.has("quotations")
        ? { id: "quotations", label: "Quotes", icon: "clipboard", badge: null }
        : null,
      allowedIds.has("enquiries")
        ? { id: "enquiries", label: "Leads", icon: "inbox", badge: state.data.enquiries.length || null }
        : (allowedIds.has("frontend_builder") ? { id: "frontend_builder", label: "Front-End", icon: "layers", badge: null } : null),
      { id: "__menu__", label: "All Menu", icon: "menu", badge: null }
    ].filter(Boolean);

    bar.style.gridTemplateColumns = "repeat(" + tabs.length + ", minmax(0, 1fr))";
    tabs.forEach((tab) => {
      const isActive = tab.id !== "__menu__" && state.activeModule === tab.id;
      const btn = el(
        "button",
        {
          type: "button",
          className: "bottom-nav-btn" + (isActive ? " active" : ""),
          onClick: () => {
            if (tab.id === "__menu__") {
              openMobileDrawer();
            } else {
              setModule(tab.id);
            }
          }
        },
        [
          svgIcon(tab.icon, 19),
          el("span", { text: tab.label }),
          tab.badge ? el("span", { className: "bottom-nav-badge", text: tab.badge > 99 ? "99+" : String(tab.badge) }) : null
        ]
      );
      bar.appendChild(btn);
    });
  }

  function renderSidebar() {
    const nav = document.getElementById("sidebarNav");
    clearNode(nav);
    const query = (state.sidebarQuery || "").trim().toLowerCase();
    const mods = allowedModules().filter((m) => {
      if (!query) return true;
      return (
        m.label.toLowerCase().includes(query) ||
        m.group.toLowerCase().includes(query) ||
        (m.desc && m.desc.toLowerCase().includes(query))
      );
    });

    if (!mods.length) {
      nav.appendChild(
        el("div", {
          className: "record-small",
          style: "padding:16px 12px;text-align:center;",
          text: "No section matches \"" + state.sidebarQuery + "\"."
        })
      );
      renderMobileBottomNav();
      return;
    }

    const groups = {};
    mods.forEach((m) => {
      groups[m.group] = groups[m.group] || [];
      groups[m.group].push(m);
    });

    Object.entries(groups).forEach(([group, items]) => {
      const hasActive = items.some((m) => m.id === state.activeModule);
      const isCollapsed = !query && !hasActive && Boolean(state.collapsedGroups[group]);
      const groupWrap = el("div", { className: "nav-group" + (isCollapsed ? " collapsed" : "") });

      const toggleBtn = el(
        "button",
        {
          type: "button",
          className: "nav-group-toggle",
          onClick: () => {
            state.collapsedGroups[group] = !isCollapsed;
            renderSidebar();
          }
        },
        [
          el("span", { text: group }),
          el("span", { className: "nav-group-chevron" }, [svgIcon("chevronDown", 13)])
        ]
      );
      groupWrap.appendChild(toggleBtn);

      const itemsWrap = el("div", { className: "nav-group-items" });
      items.forEach((mod) => {
        const count = moduleCount(mod.id);
        const btn = el(
          "button",
          {
            type: "button",
            className: "nav-item" + (state.activeModule === mod.id ? " active" : ""),
            onClick: () => setModule(mod.id)
          },
          [
            el("span", { className: "nav-item-left" }, [
              el("span", { className: "nav-icon" }, [svgIcon(mod.icon || "grid", 15)]),
              el("span", { className: "nav-item-label", text: mod.label })
            ]),
            count !== null ? el("span", { className: "nav-count", text: count }) : null
          ]
        );
        itemsWrap.appendChild(btn);
      });

      groupWrap.appendChild(itemsWrap);
      nav.appendChild(groupWrap);
    });

    renderMobileBottomNav();
  }

  function setModule(modId) {
    const allowed = allowedModules();
    if (!allowed.some((m) => m.id === modId)) return;
    state.activeModule = modId;
    state.searchQuery = "";
    state.statusFilter = "ALL";
    writeSavedSession({ activeModule: modId });
    closeMobileDrawer();
    renderSidebar();
    renderActiveModule();
    try {
      window.scrollTo({ top: 0, behavior: "instant" });
    } catch {
      window.scrollTo(0, 0);
    }
  }

  function renderModuleHeader(title, subtitle, primaryActionBtn) {
    let actionNode = null;
    if (Array.isArray(primaryActionBtn)) {
      const valid = primaryActionBtn.filter(Boolean);
      if (valid.length) {
        actionNode = el("div", { className: "record-actions" }, valid);
      }
    } else if (primaryActionBtn) {
      actionNode = primaryActionBtn;
    }
    return el("div", { className: "module-header" }, [
      el("div", null, [
        el("div", { className: "eyebrow", text: ROLE_LABELS[state.admin.role] || state.admin.role }),
        el("h2", { className: "serif", text: title }),
        el("p", { text: subtitle })
      ]),
      actionNode
    ]);
  }

  function renderSearchBar(placeholder, filterOptions) {
    const bar = el("div", { className: "toolbar" });
    const search = el("input", {
      className: "search-input",
      type: "search",
      placeholder,
      value: state.searchQuery,
      onInput: (e) => {
        state.searchQuery = e.target.value;
        renderActiveModule();
      }
    });
    bar.appendChild(search);
    if (filterOptions && filterOptions.length) {
      const sel = buildSelect(["ALL", ...filterOptions], state.statusFilter);
      sel.className = "filter-select";
      sel.addEventListener("change", (e) => {
        state.statusFilter = e.target.value;
        renderActiveModule();
      });
      bar.appendChild(sel);
    }
    return bar;
  }

  // =========================================================================
  // MODULE RENDERERS
  // =========================================================================

  function getHubCtx() {
    return {
      state,
      el,
      pill,
      buildFormField,
      renderModuleHeader,
      openModal,
      closeModal,
      showToast,
      mutateTable,
      refreshAllData,
      setModule
    };
  }

  function renderOverview(container) {
    if (window.MilaModernOverview && typeof window.MilaModernOverview.renderModernOverview === "function") {
      window.MilaModernOverview.renderModernOverview(container, {
        state,
        el,
        svgIcon,
        setModule,
        allowedModules,
        moduleCount,
        MODULES,
        ROLE_LABELS,
        canWrite,
        openVacancyModal,
        openBannerModal,
        buildAppUsersDirectory,
        getPromoBanners
      });
      return;
    }
    const d = state.data;
    const cvCount = d.candidates.filter((c) => c.cv_file_name && c.cv_storage_path).length;
    const canManageJobs = canWrite("vacancies");
    const canManageBanners = canWrite("banners");
    const canManageContent = canWrite("frontend_builder");
    const promoBanners = getPromoBanners();
    const appUsers = buildAppUsersDirectory();
    const allowedIds = new Set(allowedModules().map((m) => m.id));
    const pendingReviews = (d.testimonials || []).filter((t) => !t.published).length;

    // 1. Luxury Executive Welcome & Quick Actions Hero Strip
    const firstName = String((state.admin && state.admin.displayName) || "Admin").trim().split(/\s+/)[0];
    const quickButtons = [];
    if (allowedIds.has("invoices")) {
      quickButtons.push(
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "Client Invoices (PDF)",
          onClick: () => setModule("invoices")
        })
      );
    }
    if (allowedIds.has("quotations")) {
      quickButtons.push(
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "Client Quotations (PDF)",
          onClick: () => setModule("quotations")
        })
      );
    }
    if (allowedIds.has("service_proposal")) {
      quickButtons.push(
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "Service Proposal Checklist (PDF)",
          onClick: () => setModule("service_proposal")
        })
      );
    }
    if (allowedIds.has("transformation_proposal")) {
      quickButtons.push(
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "SOL55 Transformation Proposal (PDF)",
          onClick: () => setModule("transformation_proposal")
        })
      );
    }
    if (allowedIds.has("service_agreement")) {
      quickButtons.push(
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "Hospitality Staffing Agreement (PDF)",
          onClick: () => setModule("service_agreement")
        })
      );
    }
    if (allowedIds.has("shareholder_agreement")) {
      quickButtons.push(
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "Shareholder Agreement (PDF)",
          onClick: () => setModule("shareholder_agreement")
        })
      );
    }
    if (allowedIds.has("mou_pdf")) {
      quickButtons.push(
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "MOU (PDF)",
          onClick: () => setModule("mou_pdf")
        })
      );
    }
    if (allowedIds.has("founder_agreement")) {
      quickButtons.push(
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "Founder Agreement (PDF)",
          onClick: () => setModule("founder_agreement")
        })
      );
    }
    if (allowedIds.has("terms_pdf")) {
      quickButtons.push(
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "Terms & Conditions (PDF)",
          onClick: () => setModule("terms_pdf")
        })
      );
    }
    if (allowedIds.has("growth_hub")) {
      quickButtons.push(
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "Growth & Revenue Hub",
          onClick: () => setModule("growth_hub")
        })
      );
    }
    if (allowedIds.has("website_visitors")) {
      quickButtons.push(
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "Live Website Visitors",
          onClick: () => setModule("website_visitors")
        })
      );
    }
    if (allowedIds.has("ai_chats")) {
      quickButtons.push(
        el("button", {
          className: "btn btn-outline",
          type: "button",
          text: "AI Concierge Chats",
          onClick: () => setModule("ai_chats")
        })
      );
    }
    if (canManageContent && allowedIds.has("frontend_builder")) {
      quickButtons.push(
        el("button", {
          className: "btn btn-outline",
          type: "button",
          text: "Edit Front-End",
          onClick: () => setModule("frontend_builder")
        })
      );
    }
    if (canManageBanners) {
      quickButtons.push(
        el("button", {
          className: "btn btn-outline",
          type: "button",
          text: "+ New Banner",
          onClick: () => openBannerModal(null)
        })
      );
    }
    if (canManageJobs) {
      quickButtons.push(
        el("button", {
          className: "btn btn-outline",
          type: "button",
          text: "+ Post Job",
          onClick: () => openVacancyModal(null)
        })
      );
    }
    if (canManageContent && allowedIds.has("divisions")) {
      quickButtons.push(
        el("button", {
          className: "btn btn-ghost",
          type: "button",
          text: "Divisions",
          onClick: () => setModule("divisions")
        })
      );
    }

    container.appendChild(
      el("div", { className: "welcome-banner" }, [
        el("div", { className: "welcome-copy" }, [
          el("div", { className: "live-eyebrow-row" }, [
            el("div", { className: "eyebrow", text: "MILA Hospitality Control Center" }),
            el("span", { className: "live-micro-pill" }, [
              el("span", { className: "live-dot live-dot-xs" }),
              "LIVE"
            ])
          ]),
          el("h2", { className: "serif", text: "Welcome back, " + firstName }),
          el("p", {
            text: "Everything in your Android app and iPhone Web App is organized below. Tap any card to edit your Home screen, divisions, services, reviews, leads, or jobs."
          })
        ]),
        quickButtons.length ? el("div", { className: "welcome-actions" }, quickButtons) : null
      ])
    );

    // 2. Interactive KPI Cards
    const websitePageViews = (d.websiteVisits || []).filter((v) => (v.event_type || "page_view") === "page_view").length;
    const kpis = [
      { label: "Website Visitors", value: websitePageViews, mod: "website_visitors", icon: "chart" },
      { label: "Service Enquiries", value: d.enquiries.length, mod: "enquiries", icon: "inbox" },
      { label: "Logged-In Users", value: appUsers.length, mod: "users", icon: "userCheck" },
      { label: "Open Job Vacancies", value: d.vacancies.filter((v) => v.published).length + " / " + d.vacancies.length, mod: "vacancies", icon: "badge" },
      { label: "Downloadable CVs", value: cvCount, mod: "cvs", icon: "download" },
      { label: "Top Banners Live", value: promoBanners.filter((b) => b.published).length + " / " + promoBanners.length, mod: "banners", icon: "megaphone" },
      { label: "Job Applications", value: d.applications.length, mod: "applications", icon: "clipboard" },
      { label: "Published Services", value: d.services.filter((s) => s.published).length, mod: "services", icon: "briefcase" },
      { label: pendingReviews > 0 ? "Reviews Pending" : "Client Reviews", value: pendingReviews > 0 ? pendingReviews + " New" : d.testimonials.length, mod: "testimonials", icon: "star" }
    ];

    const grid = el("div", { className: "kpi-grid" });
    kpis.forEach((k) => {
      const clickable = allowedIds.has(k.mod);
      grid.appendChild(
        el(
          "div",
          {
            className: "kpi-card" + (clickable ? " clickable" : ""),
            onClick: clickable ? () => setModule(k.mod) : null
          },
          [
            el("div", { className: "kpi-top" }, [
              el("span", { className: "kpi-icon-badge" }, [svgIcon(k.icon, 16)]),
              clickable ? el("span", { className: "kpi-arrow", text: "→" }) : null
            ]),
            el("div", { className: "kpi-value serif", text: k.value }),
            el("div", { className: "kpi-label", text: k.label })
          ]
        )
      );
    });
    container.appendChild(grid);

    // 3. Organized 3-Column App Management Control Hub
    const hubSections = [
      {
        eyebrow: "Home Screen",
        title: "Front-End & Home Design",
        ids: ["frontend_builder", "home_hero", "track_record", "divisions", "mixology_spotlight", "banners", "contact_info"]
      },
      {
        eyebrow: "All 6 App Sections",
        title: "App Pages (6 Sections)",
        ids: ["cms_about", "cms_services_page", "cms_industries", "cms_expertise", "cms_portfolio_page", "cms_careers_page"]
      },
      {
        eyebrow: "Brand & Offerings",
        title: "App Catalog & Reviews",
        ids: ["services", "portfolio", "testimonials", "team", "pages"]
      },
      {
        eyebrow: "Daily Operations",
        title: "Revenue, Invoices, Quotes & Leads",
        ids: ["website_visitors", "growth_hub", "invoices", "quotations", "service_proposal", "transformation_proposal", "service_agreement", "shareholder_agreement", "mou_pdf", "founder_agreement", "terms_pdf", "enquiries", "users", "vacancies", "applications", "candidates", "cvs"]
      }
    ];

    const visibleHubs = hubSections
      .map((sec) => ({
        ...sec,
        mods: sec.ids
          .filter((id) => allowedIds.has(id))
          .map((id) => MODULES.find((m) => m.id === id))
          .filter(Boolean)
      }))
      .filter((sec) => sec.mods.length > 0);

    if (visibleHubs.length > 0) {
      container.appendChild(
        el("div", { className: "section-kicker-row" }, [
          el("h3", { className: "serif", text: "Quick Control Hub" }),
          el("span", { className: "record-small", text: "1-tap access to every part of your app" })
        ])
      );

      const hubGrid = el("div", { className: "control-hub-grid" });
      visibleHubs.forEach((sec) => {
        const itemsWrap = el("div", { className: "hub-items" });
        sec.mods.forEach((mod) => {
          const cnt = moduleCount(mod.id);
          itemsWrap.appendChild(
            el(
              "button",
              {
                type: "button",
                className: "hub-link",
                onClick: () => setModule(mod.id)
              },
              [
                el("span", { className: "hub-link-left" }, [
                  el("span", { className: "hub-link-icon" }, [svgIcon(mod.icon || "grid", 16)]),
                  el("span", { className: "hub-link-text" }, [
                    el("span", { className: "hub-link-title", text: mod.label }),
                    mod.desc ? el("span", { className: "hub-link-sub", text: mod.desc }) : null
                  ])
                ]),
                el("span", { className: "hub-link-right" }, [
                  cnt !== null ? el("span", { className: "nav-count", text: cnt }) : null,
                  el("span", { style: "color:#8f887c;display:inline-flex;" }, [svgIcon("chevronRight", 14)])
                ])
              ]
            )
          );
        });

        hubGrid.appendChild(
          el("div", { className: "hub-card" }, [
            el("div", { className: "hub-card-head" }, [
              el("div", null, [
                el("div", { className: "eyebrow", text: sec.eyebrow }),
                el("div", { className: "hub-card-title", text: sec.title })
              ])
            ]),
            itemsWrap
          ])
        );
      });
      container.appendChild(hubGrid);
    }

    // 4. Clean Segmented Live Activity Panel (replaces endless stacked lists)
    const feedTabs = [];
    if (["SUPER_ADMIN", "CONSULTANT", "REPORTING_ADMIN"].includes(state.admin.role)) {
      feedTabs.push({ id: "enquiries", label: "Latest Enquiries", count: d.enquiries.length });
    }
    if (["SUPER_ADMIN", "REPORTING_ADMIN"].includes(state.admin.role)) {
      feedTabs.push({ id: "users", label: "Logged-In Users", count: appUsers.length });
    }
    if (["SUPER_ADMIN", "CONTENT_ADMIN", "REPORTING_ADMIN"].includes(state.admin.role)) {
      feedTabs.push({ id: "banners", label: "Top Banners", count: promoBanners.length });
    }
    if (["SUPER_ADMIN", "RECRUITMENT_ADMIN", "REPORTING_ADMIN"].includes(state.admin.role)) {
      feedTabs.push({ id: "jobs", label: "Job Vacancies", count: d.vacancies.length });
    }
    feedTabs.push({ id: "activity", label: "Audit Log", count: d.logs.length });

    if (!feedTabs.some((t) => t.id === state.overviewTab)) {
      state.overviewTab = feedTabs[0].id;
    }

    container.appendChild(
      el("div", { className: "section-kicker-row" }, [
        el("h3", { className: "serif", text: "Live Activity Feed" }),
        el("span", { className: "record-small", text: "Auto-syncs every 10 seconds when Live is ON" })
      ])
    );

    const feedPanel = el("div", { className: "feed-panel" });
    const tabsRow = el("div", { className: "feed-tabs" });
    feedTabs.forEach((tab) => {
      tabsRow.appendChild(
        el(
          "button",
          {
            type: "button",
            className: "feed-tab" + (state.overviewTab === tab.id ? " active" : ""),
            onClick: () => {
              state.overviewTab = tab.id;
              renderActiveModule();
            }
          },
          [
            el("span", { text: tab.label }),
            el("span", { className: "feed-tab-count", text: tab.count })
          ]
        )
      );
    });
    feedPanel.appendChild(tabsRow);

    const feedBody = el("div", { className: "records-list" });
    if (state.overviewTab === "enquiries") {
      if (!d.enquiries.length) {
        feedBody.appendChild(
          el("div", {
            className: "empty-state",
            text: "No client enquiries received yet. New enquiries from your app appear here automatically."
          })
        );
      } else {
        d.enquiries.slice(0, 5).forEach((enq) => {
          const when = formatTimestamp(enq.created_at);
          feedBody.appendChild(
            el("div", { className: "record-card" }, [
              el("div", { className: "record-top" }, [
                el("div", { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap;" }, [
                  pill((enq.status || "SUBMITTED").replace(/_/g, " "), enq.status === "WITHDRAWN" ? "alert" : "gold"),
                  enq.reference_code ? pill(enq.reference_code, "emerald") : null
                ]),
                el("span", { className: "record-small", text: when })
              ]),
              el("div", { className: "record-title", text: (enq.property_name || "") + " — " + (enq.city || "") }),
              el("div", { className: "record-sub", text: (enq.contact_name || "") + " • " + (enq.contact_email || "") + " • " + (enq.contact_phone || "") }),
              enq.brief_notes ? el("div", { className: "record-small", text: "Brief: " + enq.brief_notes }) : null
            ])
          );
        });
      }
      feedPanel.appendChild(feedBody);
      feedPanel.appendChild(
        el("div", { style: "margin-top:12px;display:flex;justify-content:flex-end;" }, [
          el("button", {
            className: "btn btn-outline btn-sm",
            type: "button",
            text: "Open All Service Enquiries (" + d.enquiries.length + ")",
            onClick: () => setModule("enquiries")
          })
        ])
      );
    } else if (state.overviewTab === "users") {
      if (!appUsers.length) {
        feedBody.appendChild(
          el("div", {
            className: "empty-state",
            text: "No app users logged in yet. As soon as someone signs in, their Name and Mobile Number will appear here."
          })
        );
      } else {
        appUsers.slice(0, 5).forEach((u) => {
          feedBody.appendChild(buildAppUserCard(u, canWrite("users")));
        });
      }
      feedPanel.appendChild(feedBody);
      feedPanel.appendChild(
        el("div", { style: "margin-top:12px;display:flex;justify-content:flex-end;" }, [
          el("button", {
            className: "btn btn-outline btn-sm",
            type: "button",
            text: "View All App Users (" + appUsers.length + ")",
            onClick: () => setModule("users")
          })
        ])
      );
    } else if (state.overviewTab === "banners") {
      if (!promoBanners.length) {
        feedBody.appendChild(
          el("div", {
            className: "empty-state",
            text: "No top banner posted yet. Tap '+ New Banner' above to post an opening alert or poster."
          })
        );
      } else {
        promoBanners.slice(0, 4).forEach((b) => {
          feedBody.appendChild(buildBannerCard(b, canManageBanners));
        });
      }
      feedPanel.appendChild(feedBody);
      feedPanel.appendChild(
        el("div", { style: "margin-top:12px;display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;" }, [
          canManageBanners
            ? el("button", {
                className: "btn btn-gold btn-sm",
                type: "button",
                text: "+ Create / Upload Banner",
                onClick: () => openBannerModal(null)
              })
            : null,
          el("button", {
            className: "btn btn-outline btn-sm",
            type: "button",
            text: "Manage All Banners (" + promoBanners.length + ")",
            onClick: () => setModule("banners")
          })
        ])
      );
    } else if (state.overviewTab === "jobs") {
      if (!d.vacancies.length) {
        feedBody.appendChild(
          el("div", {
            className: "empty-state",
            text: "No job vacancies posted yet. Tap '+ Post Job' above to publish a role."
          })
        );
      } else {
        d.vacancies.slice(0, 5).forEach((job) => {
          feedBody.appendChild(buildVacancyCard(job, canManageJobs));
        });
      }
      feedPanel.appendChild(feedBody);
      feedPanel.appendChild(
        el("div", { style: "margin-top:12px;display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;" }, [
          canManageJobs
            ? el("button", {
                className: "btn btn-gold btn-sm",
                type: "button",
                text: "+ Post New Job",
                onClick: () => openVacancyModal(null)
              })
            : null,
          el("button", {
            className: "btn btn-outline btn-sm",
            type: "button",
            text: "Manage All Jobs (" + d.vacancies.length + ")",
            onClick: () => setModule("vacancies")
          })
        ])
      );
    } else {
      if (!d.logs.length) {
        feedBody.appendChild(el("div", { className: "empty-state", text: "No admin activity logs recorded yet." }));
      } else {
        d.logs.slice(0, 8).forEach((log) => {
          feedBody.appendChild(
            el("div", { className: "record-card" }, [
              el("div", { className: "record-top" }, [
                pill(log.module || "ADMIN", "gold"),
                el("span", { className: "record-small", text: (log.action || "") + " • " + (log.actor_email || "") })
              ]),
              el("div", { className: "record-meta", text: log.summary || "" })
            ])
          );
        });
      }
      feedPanel.appendChild(feedBody);
      feedPanel.appendChild(
        el("div", { style: "margin-top:12px;display:flex;justify-content:flex-end;" }, [
          el("button", {
            className: "btn btn-outline btn-sm",
            type: "button",
            text: "Open Full Audit Log (" + d.logs.length + ")",
            onClick: () => setModule("logs")
          })
        ])
      );
    }

    container.appendChild(feedPanel);
  }

  function buildAppUserCard(user, writable) {
    const activityBits = [];
    if (user.enquiriesCount > 0) activityBits.push(user.enquiriesCount + (user.enquiriesCount === 1 ? " Service Enquiry" : " Service Enquiries"));
    if (user.applicationsCount > 0) activityBits.push(user.applicationsCount + (user.applicationsCount === 1 ? " Job Application" : " Job Applications"));
    if (user.hasCv) activityBits.push("CV Uploaded");
    const activityText = activityBits.length ? activityBits.join(" • ") : "Exploring App";

    const actions = [];
    if (user.mobileNumber) {
      actions.push(
        el("a", {
          className: "btn btn-gold btn-sm",
          href: "tel:" + user.mobileNumber.replace(/[^\d+]/g, ""),
          style: "text-decoration:none;display:inline-flex;align-items:center;",
          text: "Call " + user.mobileNumber
        })
      );
    }
    if (user.hasCv && user.candidateRow) {
      actions.push(
        el("button", {
          className: "btn btn-outline btn-sm",
          type: "button",
          text: "Download CV",
          onClick: () => downloadCandidateCv(user.candidateRow)
        })
      );
    }
    if (writable && user.clientRow) {
      actions.push(
        el("button", {
          className: "btn btn-outline btn-sm",
          type: "button",
          text: "Edit Name / Number",
          onClick: () => openEditClientModal(user.clientRow)
        })
      );
    }

    return el("div", { className: "record-card" }, [
      el("div", { className: "record-top" }, [
        el("div", { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap;" }, [
          pill(user.loginMethod, user.loginMethod === "Email OTP" ? "emerald" : "gold"),
          user.enquiriesCount > 0 ? pill(user.enquiriesCount + " Enquiries", "gold") : null,
          user.hasCv ? pill("CV Ready", "emerald") : null
        ]),
        user.lastActiveAt
          ? el("span", { className: "record-small", text: "Last Active: " + formatTimestamp(user.lastActiveAt) })
          : null
      ]),
      el("div", { className: "record-title", text: user.fullName }),
      el("div", {
        className: "record-sub",
        text: "Mobile: " + (user.mobileNumber || "Not provided") + (user.email ? " • " + user.email : "")
      }),
      el("div", {
        className: "record-meta",
        text:
          "Activity: " +
          activityText +
          (user.city ? " • " + user.city : "") +
          (user.createdAt ? " • Joined " + formatTimestamp(user.createdAt) : "")
      }),
      actions.length ? el("div", { className: "record-actions" }, actions) : null
    ]);
  }

  function renderAppUsers(container) {
    const writable = canWrite("users");
    const allUsers = buildAppUsersDirectory();
    container.appendChild(
      renderModuleHeader(
        "Logged-In App Users",
        "Live directory of everyone logged in and using the MILA Hospitality app — with Name, Mobile Number, Email, last active time, and enquiry/job activity (" + allUsers.length + " total)."
      )
    );
    container.appendChild(
      renderSearchBar("Search by name, mobile number, email, or city...", ["EMAIL_OTP", "WITH_ENQUIRIES", "JOB_SEEKERS"])
    );

    const q = state.searchQuery.trim().toLowerCase();
    const rows = allUsers.filter((u) => {
      const matchFilter =
        state.statusFilter === "ALL" ||
        (state.statusFilter === "EMAIL_OTP" && u.loginMethod === "Email OTP") ||
        (state.statusFilter === "WITH_ENQUIRIES" && u.enquiriesCount > 0) ||
        (state.statusFilter === "JOB_SEEKERS" && (u.applicationsCount > 0 || u.hasCv || Boolean(u.candidateRow)));
      const matchQ =
        !q ||
        (u.fullName || "").toLowerCase().includes(q) ||
        (u.mobileNumber || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.city || "").toLowerCase().includes(q);
      return matchFilter && matchQ;
    });

    const list = el("div", { className: "records-list" });
    if (!rows.length) {
      list.appendChild(
        el("div", {
          className: "empty-state",
          text: allUsers.length
            ? "No app users match this search or filter."
            : "No app users logged in yet."
        })
      );
    } else {
      rows.forEach((u) => {
        list.appendChild(buildAppUserCard(u, writable));
      });
    }
    container.appendChild(list);
  }

  function renderClients(container) {
    const writable = canWrite("clients");
    container.appendChild(
      renderModuleHeader("Client Management", "Search, edit, or delete MILA Hospitality client records (" + state.data.clients.length + ").")
    );
    container.appendChild(renderSearchBar("Search client name, mobile number, email, company, or city..."));

    const q = state.searchQuery.trim().toLowerCase();
    const rows = state.data.clients.filter(
      (c) =>
        !q ||
        (c.full_name || "").toLowerCase().includes(q) ||
        (c.mobile_number || "").toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q) ||
        (c.company_name || "").toLowerCase().includes(q) ||
        (c.city || "").toLowerCase().includes(q)
    );

    const list = el("div", { className: "records-list" });
    if (!rows.length) {
      list.appendChild(el("div", { className: "empty-state", text: "No clients match this filter." }));
    } else {
      rows.forEach((client) => {
        const actions = [];
        if (writable) {
          actions.push(
            el("button", { className: "btn btn-outline btn-sm", type: "button", text: "Edit Client", onClick: () => openEditClientModal(client) }),
            el("button", {
              className: "btn btn-danger btn-sm",
              type: "button",
              text: "Delete",
              onClick: () =>
                confirmDelete(
                  "Delete Client Profile?",
                  "Permanently delete " + (client.full_name || client.company_name) + "?",
                  async () => {
                    await mutateTable("DELETE", "/rest/v1/client_profiles?id=eq." + encodeURIComponent(client.id), null, {
                      module: "CLIENT_MANAGEMENT",
                      action: "DELETE",
                      targetId: client.id,
                      summary: "Deleted client " + client.company_name
                    });
                    showToast("Client deleted.");
                  }
                )
            })
          );
        }
        const cleanEmail = isSyntheticPhoneEmail(client.email) ? "Mobile Login Member" : (client.email || "");
        const lastSeen = formatTimestamp(client.updated_at || client.created_at);
        list.appendChild(
          el("div", { className: "record-card" }, [
            el("div", { className: "record-top" }, [
              pill((client.business_category || "CLIENT").replace(/_/g, " "), "gold"),
              el("span", { className: "record-small", text: lastSeen ? "Last Active: " + lastSeen : (client.city || "") })
            ]),
            el("div", { className: "record-title", text: (client.full_name || "Unnamed") + (client.company_name && client.company_name !== "MILA Hospitality Member" ? " — " + client.company_name : "") }),
            el("div", { className: "record-sub", text: "Mobile: " + (client.mobile_number || "Not provided") + " • " + cleanEmail }),
            el("div", { className: "record-meta", text: (client.designation || "Client") + " • " + (client.city || "India") }),
            actions.length ? el("div", { className: "record-actions" }, actions) : null
          ])
        );
      });
    }
    container.appendChild(list);
  }

  function openEditClientModal(client) {
    const fName = el("input", { value: client.full_name || "" });
    const fEmail = el("input", { value: client.email || "", type: "email" });
    const fMobile = el("input", { value: client.mobile_number || "" });
    const fCompany = el("input", { value: client.company_name || "" });
    const fDesig = el("input", { value: client.designation || "" });
    const fCity = el("input", { value: client.city || "" });
    const fCat = buildSelect(BUSINESS_CATEGORIES, client.business_category || "LUXURY_HOTEL_RESORT");

    openModal(
      "Edit Client Profile",
      [
        buildFormField("Full Name", fName),
        buildFormField("Email", fEmail),
        buildFormField("Mobile Number", fMobile),
        buildFormField("Company / Property", fCompany),
        buildFormField("Designation", fDesig),
        buildFormField("City", fCity),
        buildFormField("Business Category", fCat)
      ],
      [
        el("button", { className: "btn btn-ghost", type: "button", text: "Cancel", onClick: closeModal }),
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "Save Changes",
          onClick: async () => {
            try {
              await mutateTable(
                "PATCH",
                "/rest/v1/client_profiles?id=eq." + encodeURIComponent(client.id),
                {
                  full_name: fName.value.trim(),
                  email: fEmail.value.trim().toLowerCase(),
                  mobile_number: fMobile.value.trim(),
                  company_name: fCompany.value.trim(),
                  designation: fDesig.value.trim(),
                  city: fCity.value.trim(),
                  business_category: fCat.value
                },
                {
                  module: "CLIENT_MANAGEMENT",
                  action: "UPDATE",
                  targetId: client.id,
                  summary: "Updated client " + fCompany.value.trim()
                }
              );
              closeModal();
              showToast("Client updated.");
              await refreshAllData(false);
            } catch (err) {
              showToast(err.message || "Update failed.");
            }
          }
        })
      ]
    );
  }

  function renderEnquiries(container) {
    const writable = canWrite("enquiries");
    const hub = window.MilaAdminIntegrations;
    const headerBtns = hub
      ? [
          el("button", {
            className: "btn btn-outline",
            type: "button",
            text: "Export Excel",
            onClick: () => hub.exportEnquiriesCsv(state.data.enquiries, showToast)
          }),
          el("button", {
            className: "btn btn-gold",
            type: "button",
            text: "+ Discovery Call",
            onClick: () => hub.openDiscoveryCallModal(null, getHubCtx())
          })
        ]
      : null;
    container.appendChild(
      renderModuleHeader("Service Enquiries", "Manage hospitality consultation requests, follow up via WhatsApp/Email, schedule calls, or export Excel (" + state.data.enquiries.length + ").", headerBtns)
    );
    container.appendChild(renderSearchBar("Search property, city, contact name, or email...", ENQUIRY_STATUSES));

    const q = state.searchQuery.trim().toLowerCase();
    const rows = state.data.enquiries.filter((e) => {
      const matchSt = state.statusFilter === "ALL" || e.status === state.statusFilter;
      const matchQ =
        !q ||
        (e.property_name || "").toLowerCase().includes(q) ||
        (e.city || "").toLowerCase().includes(q) ||
        (e.contact_name || "").toLowerCase().includes(q) ||
        (e.contact_email || "").toLowerCase().includes(q);
      return matchSt && matchQ;
    });

    const list = el("div", { className: "records-list" });
    if (!rows.length) {
      list.appendChild(el("div", { className: "empty-state", text: "No service enquiries match this filter." }));
    } else {
      rows.forEach((enq) => {
        const actions = [];
        if (hub) {
          if (enq.contact_phone) {
            actions.push(
              el("button", {
                className: "btn btn-whatsapp btn-sm",
                type: "button",
                text: "WhatsApp",
                onClick: () => hub.openWhatsApp(enq.contact_phone, hub.buildEnquiryWhatsAppMessage(enq), showToast)
              })
            );
          }
          actions.push(
            el("button", {
              className: "btn btn-gold btn-sm",
              type: "button",
              text: "Schedule Call",
              onClick: () => hub.openDiscoveryCallModal(enq, getHubCtx())
            })
          );
          if (enq.contact_email) {
            actions.push(
              el("button", {
                className: "btn btn-outline btn-sm",
                type: "button",
                text: "Email",
                onClick: () => {
                  const mail = hub.buildEnquiryEmail(enq);
                  hub.openEmailDraft(enq.contact_email, mail.subject, mail.body, showToast);
                }
              })
            );
          }
        }
        if (writable) {
          actions.push(
            el("button", { className: "btn btn-outline btn-sm", type: "button", text: "Edit Status & Notes", onClick: () => openEditEnquiryModal(enq) })
          );
          if (state.admin.role === "SUPER_ADMIN") {
            actions.push(
              el("button", {
                className: "btn btn-danger btn-sm",
                type: "button",
                text: "Delete",
                onClick: () =>
                  confirmDelete("Delete Service Enquiry?", "Delete enquiry for " + enq.property_name + "?", async () => {
                    await mutateTable("DELETE", "/rest/v1/service_enquiries?id=eq." + encodeURIComponent(enq.id), null, {
                      module: "CLIENT_ENQUIRIES",
                      action: "DELETE",
                      targetId: enq.id,
                      summary: "Deleted enquiry " + enq.property_name
                    });
                    showToast("Enquiry deleted.");
                  })
              })
            );
          }
        }
        const when = formatTimestamp(enq.created_at);
        list.appendChild(
          el("div", { className: "record-card" }, [
            el("div", { className: "record-top" }, [
              el("div", { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap;" }, [
                pill((enq.status || "SUBMITTED").replace(/_/g, " "), enq.status === "WITHDRAWN" ? "alert" : "gold"),
                enq.reference_code ? pill(enq.reference_code, "emerald") : null
              ]),
              el("span", { className: "record-small", text: ((enq.service_type || "").replace(/_/g, " ")) + (when ? " • " + when : "") })
            ]),
            el("div", { className: "record-title", text: (enq.property_name || "") + " — " + (enq.city || "") }),
            el("div", { className: "record-sub", text: (enq.contact_name || "") + " • " + (enq.contact_email || "") + " • " + (enq.contact_phone || "") }),
            el("div", { className: "record-meta", text: "Scale: " + (enq.scale_summary || "N/A") }),
            enq.brief_notes ? el("div", { className: "record-small", text: "Client Brief: " + enq.brief_notes }) : null,
            enq.consultant_notes ? el("div", { className: "record-small", text: "Consultant Notes: " + enq.consultant_notes }) : null,
            actions.length ? el("div", { className: "record-actions" }, actions) : null
          ])
        );
      });
    }
    container.appendChild(list);
  }

  const AI_CHAT_LOGS_SETUP_SQL = [
    "CREATE TABLE IF NOT EXISTS public.ai_chat_logs (",
    "  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),",
    "  session_id text NOT NULL CHECK (char_length(trim(session_id)) BETWEEN 1 AND 120),",
    "  sender text NOT NULL CHECK (sender IN ('user', 'assistant')),",
    "  message text NOT NULL CHECK (char_length(trim(message)) BETWEEN 1 AND 8000),",
    "  user_name text NOT NULL DEFAULT '',",
    "  user_email text NOT NULL DEFAULT '',",
    "  user_phone text NOT NULL DEFAULT '',",
    "  user_role text NOT NULL DEFAULT 'GUEST',",
    "  recommended_service text,",
    "  created_at timestamptz NOT NULL DEFAULT now()",
    ");",
    "CREATE INDEX IF NOT EXISTS idx_ai_chat_logs_session_created ON public.ai_chat_logs (session_id, created_at ASC);",
    "CREATE INDEX IF NOT EXISTS idx_ai_chat_logs_created_desc ON public.ai_chat_logs (created_at DESC);",
    "ALTER TABLE public.ai_chat_logs ENABLE ROW LEVEL SECURITY;",
    "GRANT USAGE ON SCHEMA public TO anon, authenticated;",
    "GRANT INSERT ON public.ai_chat_logs TO anon, authenticated;",
    "GRANT SELECT, DELETE ON public.ai_chat_logs TO authenticated;",
    "DROP POLICY IF EXISTS ai_chat_logs_insert_app ON public.ai_chat_logs;",
    "CREATE POLICY ai_chat_logs_insert_app ON public.ai_chat_logs FOR INSERT TO anon, authenticated WITH CHECK (sender IN ('user', 'assistant') AND char_length(trim(message)) BETWEEN 1 AND 8000 AND char_length(trim(session_id)) BETWEEN 1 AND 120);",
    "DROP POLICY IF EXISTS ai_chat_logs_select_admin ON public.ai_chat_logs;",
    "CREATE POLICY ai_chat_logs_select_admin ON public.ai_chat_logs FOR SELECT TO authenticated USING (public.is_admin_with_role(ARRAY['SUPER_ADMIN', 'CONSULTANT', 'REPORTING_ADMIN']));",
    "DROP POLICY IF EXISTS ai_chat_logs_delete_admin ON public.ai_chat_logs;",
    "CREATE POLICY ai_chat_logs_delete_admin ON public.ai_chat_logs FOR DELETE TO authenticated USING (public.is_admin_with_role(ARRAY['SUPER_ADMIN', 'CONSULTANT']));",
    "NOTIFY pgrst, 'reload schema';"
  ].join("\n");

  function renderAiChats(container) {
    const writable = canWrite("ai_chats");
    const rawLogs = state.data.aiChats || [];

    // Group individual message rows into session threads
    const sessionMap = new Map();
    rawLogs.forEach((row) => {
      const sid = row.session_id || row.id || "unknown";
      if (!sessionMap.has(sid)) {
        sessionMap.set(sid, {
          sessionId: sid,
          userName: "",
          userEmail: "",
          userPhone: "",
          userRole: row.user_role || "GUEST",
          recommendedService: "",
          latestAt: row.created_at || "",
          messages: []
        });
      }
      const thread = sessionMap.get(sid);
      thread.messages.push(row);
      if (row.user_name && !thread.userName) thread.userName = row.user_name;
      if (row.user_email && !thread.userEmail) thread.userEmail = row.user_email;
      if (row.user_phone && !thread.userPhone) thread.userPhone = row.user_phone;
      if (row.user_role && thread.userRole === "GUEST") thread.userRole = row.user_role;
      if (row.recommended_service && !thread.recommendedService) thread.recommendedService = row.recommended_service;
      if ((row.created_at || "") > thread.latestAt) thread.latestAt = row.created_at || "";
    });

    const allThreads = Array.from(sessionMap.values())
      .map((t) => {
        t.messages.sort((a, b) => String(a.created_at || "").localeCompare(String(b.created_at || "")));
        return t;
      })
      .sort((a, b) => String(b.latestAt || "").localeCompare(String(a.latestAt || "")));

    container.appendChild(
      renderModuleHeader(
        "AI Concierge Chats",
        "Review every client conversation with MILA AI Concierge, see recommended services, and follow up directly (" + allThreads.length + " sessions)."
      )
    );

    if (!state.aiChatsTableReady) {
      container.appendChild(
        el("div", { className: "record-card", style: "border-color:rgba(212,175,55,0.45);margin-bottom:14px;" }, [
          el("div", { className: "record-title", text: "One-Time Supabase Setup Needed for AI Chat Recording" }),
          el("div", {
            className: "record-meta",
            text: "Run the ai_chat_logs SQL table setup once in your Supabase SQL Editor to start recording every MILA AI Concierge conversation here."
          }),
          el("div", { className: "record-actions" }, [
            el("button", {
              className: "btn btn-gold btn-sm",
              type: "button",
              text: "Copy Setup SQL",
              onClick: async () => {
                try {
                  await navigator.clipboard.writeText(AI_CHAT_LOGS_SETUP_SQL);
                  showToast("SQL copied! Paste into Supabase SQL Editor and click Run.");
                } catch {
                  showToast("Open supabase/migrations/20261201_ai_chat_logs.sql in GitHub and run it in Supabase SQL Editor.");
                }
              }
            }),
            el("button", {
              className: "btn btn-outline btn-sm",
              type: "button",
              text: "Re-Check Connection",
              onClick: () => refreshAllData(true)
            })
          ])
        ])
      );
    }

    container.appendChild(renderSearchBar("Search client name, email, phone, service, or chat message..."));

    const q = state.searchQuery.trim().toLowerCase();
    const threads = allThreads.filter((t) => {
      if (!q) return true;
      const inMeta =
        (t.userName || "").toLowerCase().includes(q) ||
        (t.userEmail || "").toLowerCase().includes(q) ||
        (t.userPhone || "").toLowerCase().includes(q) ||
        (t.recommendedService || "").toLowerCase().includes(q);
      if (inMeta) return true;
      return t.messages.some((m) => String(m.message || "").toLowerCase().includes(q));
    });

    const list = el("div", { className: "records-list" });
    if (!threads.length) {
      list.appendChild(
        el("div", {
          className: "empty-state",
          text: state.aiChatsTableReady
            ? "No AI Concierge conversations recorded yet. When clients chat with MILA AI in the app, their full transcripts will appear here live."
            : "Run the setup SQL above, then tap Re-Check Connection."
        })
      );
    } else {
      threads.forEach((thread) => {
        const displayName = thread.userName || thread.userEmail || "App Visitor";
        const contactParts = [thread.userEmail, thread.userPhone].filter(Boolean);
        const latestWhen = formatTimestamp(thread.latestAt);

        const transcriptBox = el("div", {
          style: "display:flex;flex-direction:column;gap:8px;margin-top:10px;padding:10px;border-radius:12px;background:rgba(12,11,9,0.55);border:1px solid rgba(212,175,55,0.16);max-height:360px;overflow-y:auto;"
        });

        thread.messages.forEach((msg) => {
          const isAi = msg.sender === "assistant";
          const msgTime = formatTimestamp(msg.created_at);
          transcriptBox.appendChild(
            el("div", {
              style:
                "padding:9px 11px;border-radius:10px;border:1px solid " +
                (isAi ? "rgba(212,175,55,0.22);background:rgba(212,175,55,0.06);" : "rgba(255,255,255,0.12);background:rgba(255,255,255,0.04);")
            }, [
              el("div", {
                style: "display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;"
              }, [
                el("span", {
                  style: "font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:" + (isAi ? "#e2c16b" : "#f5f1e8") + ";",
                  text: isAi ? "MILA AI Concierge" : displayName
                }),
                el("span", { className: "record-small", text: msgTime || "" })
              ]),
              el("div", {
                style: "font-size:13px;line-height:1.45;color:#ece7dc;white-space:pre-wrap;word-break:break-word;",
                text: msg.message || ""
              })
            ])
          );
        });

        const actions = [];
        const cleanDigits = String(thread.userPhone || "").replace(/\D/g, "");
        if (cleanDigits.length >= 10) {
          const waDigits = cleanDigits.length === 10 ? "91" + cleanDigits : cleanDigits;
          actions.push(
            el("a", {
              className: "btn btn-gold btn-sm",
              href: "https://wa.me/" + waDigits + "?text=" + encodeURIComponent("Hello " + (thread.userName || "") + ", this is MILA Hospitality Consultant following up on your AI Concierge conversation."),
              target: "_blank",
              rel: "noopener noreferrer",
              text: "WhatsApp Client"
            })
          );
          actions.push(
            el("a", {
              className: "btn btn-outline btn-sm",
              href: "tel:" + thread.userPhone,
              text: "Call"
            })
          );
        }
        if (thread.userEmail) {
          actions.push(
            el("a", {
              className: "btn btn-outline btn-sm",
              href: "mailto:" + thread.userEmail + "?subject=" + encodeURIComponent("MILA Hospitality Consultant — Follow-Up"),
              text: "Email"
            })
          );
        }
        if (writable) {
          actions.push(
            el("button", {
              className: "btn btn-danger btn-sm",
              type: "button",
              text: "Delete Chat",
              onClick: () =>
                confirmDelete(
                  "Delete AI Chat Thread?",
                  "Permanently delete this conversation (" + thread.messages.length + " messages) with " + displayName + "?",
                  async () => {
                    await mutateTable(
                      "DELETE",
                      "/rest/v1/ai_chat_logs?session_id=eq." + encodeURIComponent(thread.sessionId),
                      null,
                      {
                        module: "AI_CONCIERGE",
                        action: "DELETE",
                        targetId: thread.sessionId,
                        summary: "Deleted AI chat thread for " + displayName
                      }
                    );
                    showToast("AI chat thread deleted.");
                  }
                )
            })
          );
        }

        list.appendChild(
          el("div", { className: "record-card" }, [
            el("div", { className: "record-top" }, [
              el("div", { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap;" }, [
                pill(thread.userRole || "GUEST", thread.userRole === "CLIENT" ? "gold" : "muted"),
                thread.recommendedService ? pill(thread.recommendedService, "emerald") : null,
                pill(thread.messages.length + " msgs", "muted")
              ]),
              el("span", { className: "record-small", text: latestWhen || "" })
            ]),
            el("div", { className: "record-title", text: displayName }),
            contactParts.length ? el("div", { className: "record-sub", text: contactParts.join(" • ") }) : null,
            transcriptBox,
            actions.length ? el("div", { className: "record-actions" }, actions) : null
          ])
        );
      });
    }
    container.appendChild(list);
  }

  function openEditEnquiryModal(enq) {
    const fStatus = buildSelect(ENQUIRY_STATUSES, enq.status || "SUBMITTED");
    const fNotes = el("textarea", { value: enq.consultant_notes || "", placeholder: "Internal consultant notes..." });
    openModal(
      "Update Enquiry: " + enq.property_name,
      [buildFormField("Enquiry Status", fStatus), buildFormField("Consultant Notes", fNotes)],
      [
        el("button", { className: "btn btn-ghost", type: "button", text: "Cancel", onClick: closeModal }),
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "Save Update",
          onClick: async () => {
            try {
              await mutateTable(
                "PATCH",
                "/rest/v1/service_enquiries?id=eq." + encodeURIComponent(enq.id),
                {
                  status: fStatus.value,
                  consultant_notes: fNotes.value.trim() || null
                },
                {
                  module: "CLIENT_ENQUIRIES",
                  action: "UPDATE",
                  targetId: enq.id,
                  summary: "Updated enquiry " + enq.property_name + " to " + fStatus.value
                }
              );
              closeModal();
              showToast("Enquiry updated.");
              await refreshAllData(false);
            } catch (err) {
              showToast(err.message || "Update failed.");
            }
          }
        })
      ]
    );
  }

  const VACANCY_BANNER_PREFIX = "__MILA_BANNER__:";
  const VACANCY_TAGLINE_PREFIX = "__MILA_TAGLINE__:";

  function parseVacancyMeta(job) {
    const rawList = Array.isArray(job && job.key_mandates) ? job.key_mandates : [];
    let bannerUrl = "";
    let tagline = "";
    const cleanMandates = [];
    rawList.forEach((entry) => {
      const s = String(entry || "").trim();
      if (!s) return;
      if (s.startsWith(VACANCY_BANNER_PREFIX)) {
        bannerUrl = s.slice(VACANCY_BANNER_PREFIX.length).trim();
      } else if (s.startsWith(VACANCY_TAGLINE_PREFIX)) {
        tagline = s.slice(VACANCY_TAGLINE_PREFIX.length).trim();
      } else {
        cleanMandates.push(s);
      }
    });
    return { bannerUrl, tagline, cleanMandates };
  }

  function packVacancyMandates(cleanMandates, bannerUrl, tagline) {
    const out = [];
    const cleanBanner = String(bannerUrl || "").trim();
    const cleanTagline = String(tagline || "").trim();
    if (cleanBanner) out.push(VACANCY_BANNER_PREFIX + cleanBanner);
    if (cleanTagline) out.push(VACANCY_TAGLINE_PREFIX + cleanTagline);
    (cleanMandates || []).forEach((m) => {
      const s = String(m || "").trim();
      if (s && !s.startsWith(VACANCY_BANNER_PREFIX) && !s.startsWith(VACANCY_TAGLINE_PREFIX)) {
        out.push(s);
      }
    });
    return out;
  }

  function buildVacancyCard(job, writable) {
    const meta = parseVacancyMeta(job);
    const actions = [];
    const hub = window.MilaAdminIntegrations;
    if (writable) {
      if (hub && job.published) {
        actions.push(
          el("button", {
            className: "btn btn-gold btn-sm",
            type: "button",
            text: "Push Alert",
            onClick: () => hub.dispatchVacancyPushAlert(job, getHubCtx())
          })
        );
      }
      actions.push(
        el("button", { className: "btn btn-outline btn-sm", type: "button", text: "Edit Job", onClick: () => openVacancyModal(job) }),
        el("button", {
          className: "btn btn-ghost btn-sm",
          type: "button",
          text: job.published ? "Unpublish" : "Publish",
          onClick: async () => {
            const becomingPublished = !job.published;
            try {
              await mutateTable(
                "PATCH",
                "/rest/v1/job_vacancies?id=eq." + encodeURIComponent(job.id),
                { published: becomingPublished },
                {
                  module: "JOB_VACANCY_MANAGEMENT",
                  action: "UPDATE",
                  targetId: job.id,
                  summary: (job.published ? "Unpublished " : "Published ") + job.title
                }
              );
              showToast(job.published ? "Job unpublished (hidden from app)." : "Job published live to MILA App.");
              if (becomingPublished && hub && hub.loadAlertPrefs().autoPushOnVacancy) {
                hub.dispatchVacancyPushAlert({ ...job, published: true }, getHubCtx());
              } else {
                await refreshAllData(false);
              }
            } catch (err) {
              showToast(err.message || "Unable to update job status.");
            }
          }
        }),
        el("button", {
          className: "btn btn-danger btn-sm",
          type: "button",
          text: "Delete Job",
          onClick: () =>
            confirmDelete("Delete Job Vacancy?", "Permanently delete '" + job.title + "' from MILA Talent?", async () => {
              await mutateTable("DELETE", "/rest/v1/job_vacancies?id=eq." + encodeURIComponent(job.id), null, {
                module: "JOB_VACANCY_MANAGEMENT",
                action: "DELETE",
                targetId: job.id,
                summary: "Deleted vacancy " + job.title
              });
              showToast("Job deleted.");
            })
        })
      );
    }
    const when = formatTimestamp(job.created_at);
    return el("div", { className: "record-card" }, [
      el("div", { className: "record-top" }, [
        el("div", { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap;" }, [
          pill(job.published ? "Published Live" : "Draft", job.published ? "emerald" : "muted"),
          pill((job.category || "PRE_OPENING").replace(/_/g, " "), "gold"),
          meta.bannerUrl ? pill("Poster Banner", "gold") : null,
          job.is_urgent ? pill("Urgent Mandate", "alert") : null
        ]),
        when ? el("span", { className: "record-small", text: when }) : null
      ]),
      meta.bannerUrl
        ? el("img", {
            src: meta.bannerUrl,
            alt: job.title || "Requirement Banner",
            style:
              "width:100%;max-height:220px;object-fit:contain;border-radius:12px;background:#0e1411;border:1px solid rgba(212,175,122,0.28);margin:6px 0;"
          })
        : null,
      el("div", { className: "record-title", text: job.title || "" }),
      meta.tagline
        ? el("div", {
            style: "color:#d4af7a;font-size:13px;font-weight:600;margin-top:2px;",
            text: "✨ " + meta.tagline
          })
        : null,
      el("div", {
        className: "record-sub",
        text: "📍 " + (job.location || "India") + (job.property_tier ? " • " + job.property_tier : "")
      }),
      el("div", { className: "record-meta", text: [job.compensation, job.experience_required].filter(Boolean).join(" • ") }),
      job.summary ? el("div", { className: "record-small", text: job.summary }) : null,
      actions.length ? el("div", { className: "record-actions" }, actions) : null
    ]);
  }

  function renderVacancies(container) {
    const writable = canWrite("vacancies");
    const hub = window.MilaAdminIntegrations;
    const headerBtns = [];
    if (hub) {
      headerBtns.push(
        el("button", {
          className: "btn btn-outline",
          type: "button",
          text: "Export Excel",
          onClick: () => hub.exportVacanciesCsv(state.data.vacancies, showToast)
        })
      );
    }
    if (writable) {
      headerBtns.push(
        el("button", { className: "btn btn-gold", type: "button", text: "+ Post New Job", onClick: () => openVacancyModal(null) })
      );
    }
    container.appendChild(
      renderModuleHeader(
        "Job Vacancies (MILA Admin Only)",
        "Only MILA Admin can post, edit, publish/unpublish, push alerts, or delete open roles (" + state.data.vacancies.length + " total). Published jobs appear live in the MILA App Careers tab.",
        headerBtns.length ? headerBtns : null
      )
    );
    container.appendChild(renderSearchBar("Search job title, location, hotel tier, or department...", ["PUBLISHED", "DRAFT"]));

    const q = state.searchQuery.trim().toLowerCase();
    const rows = state.data.vacancies.filter((v) => {
      const matchStatus =
        state.statusFilter === "ALL" ||
        (state.statusFilter === "PUBLISHED" && Boolean(v.published)) ||
        (state.statusFilter === "DRAFT" && !v.published);
      const matchQuery =
        !q ||
        (v.title || "").toLowerCase().includes(q) ||
        (v.location || "").toLowerCase().includes(q) ||
        (v.city_region || "").toLowerCase().includes(q) ||
        (v.property_tier || "").toLowerCase().includes(q) ||
        (v.category || "").toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });

    const list = el("div", { className: "records-list" });
    if (!rows.length) {
      list.appendChild(
        el("div", {
          className: "empty-state",
          text: state.data.vacancies.length
            ? "No job vacancies match this search or filter."
            : "No job vacancies posted yet. Click '+ Post New Job' above to publish a role."
        })
      );
    } else {
      rows.forEach((job) => {
        list.appendChild(buildVacancyCard(job, writable));
      });
    }
    container.appendChild(list);
  }

  function openVacancyModal(job) {
    const isEdit = Boolean(job && job.id);
    const meta = parseVacancyMeta(job);
    let bannerUrl = meta.bannerUrl || "";

    const bannerPreviewImg = el("img", {
      alt: "Requirement Poster Preview",
      style:
        "width:100%;max-height:240px;object-fit:contain;border-radius:12px;background:#0e1411;border:1px solid rgba(212,175,122,0.35);display:" +
        (bannerUrl ? "block" : "none") +
        ";"
    });
    if (bannerUrl) bannerPreviewImg.src = bannerUrl;

    const removeBannerBtn = el("button", {
      className: "btn btn-ghost btn-sm",
      type: "button",
      text: "Remove Banner",
      style: "display:" + (bannerUrl ? "inline-flex" : "none") + ";",
      onClick: () => {
        bannerUrl = "";
        bannerPreviewImg.src = "";
        bannerPreviewImg.style.display = "none";
        removeBannerBtn.style.display = "none";
      }
    });

    const bannerFileInput = el("input", {
      type: "file",
      accept: "image/*",
      style: "display:none;"
    });
    bannerFileInput.addEventListener("change", async () => {
      const file = bannerFileInput.files && bannerFileInput.files[0];
      if (!file) return;
      try {
        showToast("Optimizing poster image...");
        const dataUrl = await compressBannerImageFile(file);
        bannerUrl = dataUrl;
        bannerPreviewImg.src = dataUrl;
        bannerPreviewImg.style.display = "block";
        removeBannerBtn.style.display = "inline-flex";
        showToast("Requirement banner attached!");
      } catch (err) {
        showToast(err.message || "Could not load image from gallery.");
      } finally {
        bannerFileInput.value = "";
      }
    });

    const bannerUploadBox = el(
      "div",
      {
        style:
          "background:rgba(212,175,122,0.08);border:1px dashed rgba(212,175,122,0.45);border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:10px;margin-bottom:4px;"
      },
      [
        el("div", {
          style: "font-weight:700;font-size:13px;color:#e7c896;letter-spacing:0.04em;text-transform:uppercase;",
          text: "Quick Requirement Poster / Banner (From Gallery)"
        }),
        el("div", {
          style: "font-size:12px;color:#b8c2bc;line-height:1.4;",
          text: "Upload any job poster or banner photo from your phone or PC — no need to type every field below. Add a Tagline and 📍 Location mark if you like."
        }),
        bannerPreviewImg,
        bannerFileInput,
        el("div", { style: "display:flex;gap:8px;flex-wrap:wrap;align-items:center;" }, [
          el("button", {
            className: "btn btn-gold btn-sm",
            type: "button",
            text: bannerUrl ? "Change Poster / Photo" : "Upload Banner / Pic from Gallery",
            onClick: () => bannerFileInput.click()
          }),
          removeBannerBtn
        ])
      ]
    );

    const fTagline = el("input", {
      value: meta.tagline || "",
      placeholder: "e.g., Walk-in Interviews Tomorrow • Immediate Joining"
    });
    const fLocation = el("input", {
      value: (job && job.location) || "Bengaluru, Karnataka",
      placeholder: "e.g., Indiranagar, Bengaluru"
    });
    const fTitle = el("input", {
      value: (job && job.title) || "",
      placeholder: "e.g., Bartender • Steward • Hostess (Optional if poster uploaded)"
    });
    const fTier = el("input", {
      value: (job && job.property_tier) || "Standalone Hospitality Property",
      placeholder: "e.g., Standalone Restaurant / Luxury Hotel / Lounge"
    });
    const currentRegion = (job && job.city_region) || "Bengaluru";
    const regionOptions = CITY_REGIONS.includes(currentRegion) ? CITY_REGIONS : [currentRegion, ...CITY_REGIONS];
    const fRegion = buildSelect(regionOptions, currentRegion);
    const fComp = el("input", { value: (job && job.compensation) || "Industry Standard", placeholder: "e.g., ₹24–32 LPA + Benefits" });
    const fExp = el("input", { value: (job && job.experience_required) || "1+ Years", placeholder: "e.g., 1–5 Years / Freshers" });
    const fMinYrs = el("input", { type: "number", value: String((job && job.min_experience_years) ?? 1) });
    const fCat = buildSelect(ROLE_CATEGORIES, (job && job.category) || "PRE_OPENING");
    const fSummary = el("textarea", {
      value: (job && job.summary) || "",
      placeholder: "Optional brief overview (leave blank when posting a banner poster)..."
    });
    const existingMandates = meta.cleanMandates.join("\n");
    const existingSkills = Array.isArray(job && job.desired_skills) ? job.desired_skills.join(", ") : "";
    const fMandates = el("textarea", {
      value: existingMandates,
      placeholder: "One key responsibility per line (optional)"
    });
    const fSkills = el("input", {
      value: existingSkills,
      placeholder: "Comma-separated skills, e.g., Pre-Opening, Luxury F&B, Bar"
    });
    const fUrgent = el("input", { type: "checkbox", checked: Boolean(job && job.is_urgent) });
    const fPublished = el("input", { type: "checkbox", checked: job ? Boolean(job.published) : true });

    openModal(
      isEdit ? "Edit Job Vacancy" : "Post New Job / Requirement Banner",
      [
        bannerUploadBox,
        buildFormField("Tagline / Highlight Line (Optional)", fTagline),
        buildFormField("📍 Location Mark *", fLocation),
        buildFormField("Job Title (Optional if Poster Uploaded)", fTitle),
        buildFormField("Property Tier / Brand", fTier),
        buildFormField("City Region Filter", fRegion),
        buildFormField("Department / Category", fCat),
        buildFormField("Compensation / Salary", fComp),
        buildFormField("Experience Required", fExp),
        buildFormField("Minimum Years Experience", fMinYrs),
        buildFormField("Job Summary (Optional)", fSummary),
        buildFormField("Key Responsibilities (1 per line, Optional)", fMandates),
        buildFormField("Desired Skills (comma separated, Optional)", fSkills),
        el("label", { className: "checkbox-row" }, [fUrgent, "Mark as Priority / Urgent Search"]),
        el("label", { className: "checkbox-row" }, [fPublished, "Publish live to MILA App & Website immediately"])
      ],
      [
        el("button", { className: "btn btn-ghost", type: "button", text: "Cancel", onClick: closeModal }),
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: isEdit ? "Save Changes" : "Post Live Now",
          onClick: async () => {
            const rawTitle = fTitle.value.trim();
            const tagline = fTagline.value.trim();
            const location = fLocation.value.trim();
            if (!rawTitle && !bannerUrl && !tagline) {
              showToast("Please upload a poster/banner or enter a job title.");
              return;
            }
            if (!location) {
              showToast("Location mark is required.");
              return;
            }
            const title = rawTitle || tagline || "Urgent Hospitality Requirement";
            const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + (Date.now() % 10000);
            const mandates = fMandates.value
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean);
            const skills = fSkills.value
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean);
            const packedMandates = packVacancyMandates(
              mandates.length ? mandates : (bannerUrl ? [] : ["Operational leadership & luxury guest service excellence"]),
              bannerUrl,
              tagline
            );
            const payload = {
              title,
              property_tier: fTier.value.trim() || "Standalone Hospitality Property",
              location,
              city_region: fRegion.value,
              compensation: fComp.value.trim() || "Industry Standard",
              experience_required: fExp.value.trim() || "1+ Years",
              min_experience_years: Math.max(0, Math.min(50, parseInt(fMinYrs.value, 10) || 0)),
              category: fCat.value,
              summary:
                fSummary.value.trim() ||
                (bannerUrl
                  ? tagline || "View requirement banner above and tap Apply Now to connect with MILA Hospitality."
                  : "Hospitality role posted and managed exclusively by MILA Hospitality."),
              key_mandates: packedMandates,
              desired_skills: skills.length ? skills : ["Hospitality"],
              is_urgent: fUrgent.checked,
              published: fPublished.checked
            };
            if (!isEdit) {
              payload.slug = slug;
              if (state.admin && state.admin.uid) {
                payload.created_by = state.admin.uid;
              }
            }
            try {
              await mutateTable(
                isEdit ? "PATCH" : "POST",
                isEdit ? "/rest/v1/job_vacancies?id=eq." + encodeURIComponent(job.id) : "/rest/v1/job_vacancies",
                payload,
                {
                  module: "JOB_VACANCY_MANAGEMENT",
                  action: isEdit ? "UPDATE" : "CREATE",
                  targetId: isEdit ? job.id : slug,
                  summary: (isEdit ? "Updated job " : "Posted job ") + title
                }
              );
              closeModal();
              showToast(isEdit ? "Job updated." : (fPublished.checked ? "Job posted and live in MILA App." : "Job saved as draft."));
              const hub = window.MilaAdminIntegrations;
              if (!isEdit && fPublished.checked && hub && hub.loadAlertPrefs().autoPushOnVacancy) {
                await hub.dispatchVacancyPushAlert({ ...payload, id: slug }, getHubCtx());
              } else {
                await refreshAllData(false);
              }
            } catch (err) {
              showToast(err.message || "Failed to save job.");
            }
          }
        })
      ]
    );
  }

  function renderCandidates(container) {
    const writable = canWrite("candidates");
    const hub = window.MilaAdminIntegrations;
    const exportBtn = hub
      ? el("button", {
          className: "btn btn-outline",
          type: "button",
          text: "Export Excel",
          onClick: () => hub.exportCandidatesCsv(state.data.candidates, showToast)
        })
      : null;
    container.appendChild(
      renderModuleHeader("Candidate Management", "Inspect, contact via WhatsApp/Email, export Excel, download private CVs, or delete candidate profiles (" + state.data.candidates.length + ").", exportBtn)
    );
    container.appendChild(renderSearchBar("Search candidate name, designation, city, or skills..."));

    const q = state.searchQuery.trim().toLowerCase();
    const rows = state.data.candidates.filter(
      (c) =>
        !q ||
        (c.full_name || "").toLowerCase().includes(q) ||
        (c.current_designation || "").toLowerCase().includes(q) ||
        (c.location || "").toLowerCase().includes(q) ||
        (c.skills || "").toLowerCase().includes(q)
    );

    const list = el("div", { className: "records-list" });
    if (!rows.length) {
      list.appendChild(el("div", { className: "empty-state", text: "No candidates match this search." }));
    } else {
      rows.forEach((cand) => {
        const hasCv = Boolean(cand.cv_file_name && cand.cv_storage_path);
        const actions = [
          el("button", { className: "btn btn-outline btn-sm", type: "button", text: "Inspect Dossier", onClick: () => openCandidateDossierModal(cand, writable) })
        ];
        if (hub && cand.mobile_number) {
          actions.push(
            el("button", {
              className: "btn btn-whatsapp btn-sm",
              type: "button",
              text: "WhatsApp",
              onClick: () => hub.openWhatsApp(cand.mobile_number, hub.buildCandidateWhatsAppMessage(cand), showToast)
            })
          );
        }
        if (hub && cand.email) {
          actions.push(
            el("button", {
              className: "btn btn-outline btn-sm",
              type: "button",
              text: "Email",
              onClick: () =>
                hub.openEmailDraft(
                  cand.email,
                  "MILA Hospitality Talent — Hospitality Career Opportunity",
                  hub.buildCandidateWhatsAppMessage(cand),
                  showToast
                )
            })
          );
        }
        if (hasCv) {
          actions.push(
            el("button", { className: "btn btn-gold btn-sm", type: "button", text: "Download CV", onClick: () => downloadCandidateCv(cand) })
          );
        }
        if (writable) {
          actions.push(
            el("button", { className: "btn btn-outline btn-sm", type: "button", text: "Edit", onClick: () => openEditCandidateModal(cand) }),
            el("button", {
              className: "btn btn-danger btn-sm",
              type: "button",
              text: "Delete",
              onClick: () =>
                confirmDelete("Delete Candidate Profile?", "Permanently delete " + cand.full_name + "'s candidate record?", async () => {
                  await mutateTable("DELETE", "/rest/v1/candidate_profiles?id=eq." + encodeURIComponent(cand.id), null, {
                    module: "CANDIDATE_MANAGEMENT",
                    action: "DELETE",
                    targetId: cand.id,
                    summary: "Deleted candidate " + cand.full_name
                  });
                  showToast("Candidate deleted.");
                })
            })
          );
        }
        list.appendChild(
          el("div", { className: "record-card" }, [
            el("div", { className: "record-top" }, [
              pill((cand.department || "EXECUTIVE").replace(/_/g, " "), "gold"),
              pill(hasCv ? "CV Ready" : "No CV", hasCv ? "emerald" : "muted")
            ]),
            el("div", { className: "record-title", text: cand.full_name || "Unnamed Candidate" }),
            el("div", { className: "record-sub", text: (cand.current_designation || "") + " • " + (cand.current_employer || "") + " (" + (cand.total_experience_years || 0) + " yrs)" }),
            el("div", { className: "record-meta", text: (cand.location || "") + " • Expected: " + (cand.expected_salary || "N/A") + " • Notice: " + (cand.notice_period || "N/A") }),
            hasCv ? el("div", { className: "record-small", text: "Uploaded CV: " + cand.cv_file_name }) : null,
            el("div", { className: "record-actions" }, actions)
          ])
        );
      });
    }
    container.appendChild(list);
  }

  function openCandidateDossierModal(cand, writable) {
    const pairs = [
      ["Email", cand.email],
      ["Mobile", cand.mobile_number],
      ["Location", cand.location],
      ["Designation", cand.current_designation],
      ["Department", (cand.department || "").replace(/_/g, " ")],
      ["Experience", (cand.total_experience_years || 0) + " yrs"],
      ["Current Employer", cand.current_employer],
      ["Previous Employers", cand.previous_employers],
      ["Education", cand.education],
      ["Skills", cand.skills],
      ["Preferred Locations", cand.preferred_job_locations],
      ["Expected Salary", cand.expected_salary],
      ["Availability", (cand.availability || "").replace(/_/g, " ")],
      ["Notice Period", cand.notice_period],
      ["Uploaded CV", cand.cv_file_name || "None"]
    ];
    const body = pairs.map(([k, v]) =>
      el("div", { className: "dossier-row" }, [el("strong", { text: k + ": " }), el("span", { text: v || "—" })])
    );
    const footer = [el("button", { className: "btn btn-ghost", type: "button", text: "Close", onClick: closeModal })];
    if (cand.cv_file_name && cand.cv_storage_path) {
      footer.push(el("button", { className: "btn btn-gold", type: "button", text: "Download CV", onClick: () => downloadCandidateCv(cand) }));
    }
    if (writable) {
      footer.push(
        el("button", {
          className: "btn btn-outline",
          type: "button",
          text: "Edit Candidate",
          onClick: () => {
            closeModal();
            openEditCandidateModal(cand);
          }
        })
      );
    }
    openModal(cand.full_name || "Candidate Dossier", body, footer);
  }

  function openEditCandidateModal(cand) {
    const fName = el("input", { value: cand.full_name || "" });
    const fEmail = el("input", { value: cand.email || "", type: "email" });
    const fMobile = el("input", { value: cand.mobile_number || "" });
    const fLoc = el("input", { value: cand.location || "" });
    const fDesig = el("input", { value: cand.current_designation || "" });
    const fDept = buildSelect(DEPARTMENTS, cand.department || "EXECUTIVE");
    const fYrs = el("input", { type: "number", value: String(cand.total_experience_years ?? 0) });
    const fEmployer = el("input", { value: cand.current_employer || "" });
    const fSkills = el("textarea", { value: cand.skills || "" });
    const fPrefLoc = el("input", { value: cand.preferred_job_locations || "" });
    const fSalary = el("input", { value: cand.expected_salary || "" });
    const fAvail = buildSelect(AVAILABILITIES, cand.availability || "WITHIN_30_DAYS");
    const fNotice = el("input", { value: cand.notice_period || "30 Days" });

    openModal(
      "Edit Candidate Profile",
      [
        buildFormField("Full Name", fName),
        buildFormField("Email", fEmail),
        buildFormField("Mobile Number", fMobile),
        buildFormField("Location", fLoc),
        buildFormField("Current Designation", fDesig),
        buildFormField("Department", fDept),
        buildFormField("Total Experience (Years)", fYrs),
        buildFormField("Current Employer", fEmployer),
        buildFormField("Skills", fSkills),
        buildFormField("Preferred Locations", fPrefLoc),
        buildFormField("Expected Salary", fSalary),
        buildFormField("Availability", fAvail),
        buildFormField("Notice Period", fNotice)
      ],
      [
        el("button", { className: "btn btn-ghost", type: "button", text: "Cancel", onClick: closeModal }),
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "Save Candidate",
          onClick: async () => {
            try {
              await mutateTable(
                "PATCH",
                "/rest/v1/candidate_profiles?id=eq." + encodeURIComponent(cand.id),
                {
                  full_name: fName.value.trim(),
                  email: fEmail.value.trim().toLowerCase(),
                  mobile_number: fMobile.value.trim(),
                  location: fLoc.value.trim(),
                  current_designation: fDesig.value.trim(),
                  department: fDept.value,
                  total_experience_years: Math.max(0, Math.min(60, parseInt(fYrs.value, 10) || 0)),
                  current_employer: fEmployer.value.trim(),
                  skills: fSkills.value.trim(),
                  preferred_job_locations: fPrefLoc.value.trim(),
                  expected_salary: fSalary.value.trim(),
                  availability: fAvail.value,
                  notice_period: fNotice.value.trim()
                },
                { module: "CANDIDATE_MANAGEMENT", action: "UPDATE", targetId: cand.id, summary: "Updated candidate " + fName.value.trim() }
              );
              closeModal();
              showToast("Candidate updated.");
              await refreshAllData(false);
            } catch (err) {
              showToast(err.message || "Update failed.");
            }
          }
        })
      ]
    );
  }

  function renderCvDatabase(container) {
    const writable = canWrite("cvs");
    const withCv = state.data.candidates.filter((c) => c.cv_file_name && c.cv_storage_path);
    container.appendChild(
      renderModuleHeader("Private CV Database", "Securely download any candidate CV directly from the private Supabase vault (" + withCv.length + " stored).")
    );
    container.appendChild(renderSearchBar("Search candidate name, role, or CV filename..."));

    const q = state.searchQuery.trim().toLowerCase();
    const rows = withCv.filter(
      (c) =>
        !q ||
        (c.full_name || "").toLowerCase().includes(q) ||
        (c.cv_file_name || "").toLowerCase().includes(q) ||
        (c.current_designation || "").toLowerCase().includes(q)
    );

    const list = el("div", { className: "records-list" });
    if (!rows.length) {
      list.appendChild(el("div", { className: "empty-state", text: "No candidate CVs found." }));
    } else {
      rows.forEach((cand) => {
        const sizeKb = Math.max(1, Math.round((cand.cv_file_size_bytes || 0) / 1024));
        const actions = [
          el("button", { className: "btn btn-gold btn-sm", type: "button", text: "Download CV", onClick: () => downloadCandidateCv(cand) })
        ];
        if (writable) {
          actions.push(
            el("button", {
              className: "btn btn-danger btn-sm",
              type: "button",
              text: "Remove CV Record",
              onClick: () =>
                confirmDelete("Remove CV Record?", "Clear " + cand.cv_file_name + " from " + cand.full_name + "'s profile?", async () => {
                  await mutateTable(
                    "PATCH",
                    "/rest/v1/candidate_profiles?id=eq." + encodeURIComponent(cand.id),
                    { cv_file_name: null, cv_mime_type: null, cv_file_size_bytes: null, cv_storage_path: null },
                    { module: "CV_DATABASE", action: "PURGE_CV", targetId: cand.id, summary: "Cleared CV record for " + cand.full_name }
                  );
                  showToast("CV record removed.");
                })
            })
          );
        }
        list.appendChild(
          el("div", { className: "record-card" }, [
            el("div", { className: "record-top" }, [pill("Private Vault CV", "gold"), el("span", { className: "record-small", text: sizeKb + " KB" })]),
            el("div", { className: "record-title", text: cand.cv_file_name }),
            el("div", { className: "record-sub", text: cand.full_name + " • " + (cand.current_designation || "") }),
            el("div", { className: "record-small", text: "Storage Path: " + cand.cv_storage_path }),
            el("div", { className: "record-actions" }, actions)
          ])
        );
      });
    }
    container.appendChild(list);
  }

  function renderApplications(container) {
    const writable = canWrite("applications");
    const hub = window.MilaAdminIntegrations;
    const exportBtn = hub
      ? el("button", {
          className: "btn btn-outline",
          type: "button",
          text: "Export Excel",
          onClick: () => hub.exportApplicationsCsv(state.data.applications, showToast)
        })
      : null;
    container.appendChild(
      renderModuleHeader("Job Applications & Recruitment Status", "Download candidate CVs, follow up via WhatsApp/Email, update hiring stages with live alerts, or export Excel (" + state.data.applications.length + ").", exportBtn)
    );
    container.appendChild(renderSearchBar("Search candidate, role title, or location...", APPLICATION_STAGES));

    const candByUser = new Map(state.data.candidates.map((c) => [c.user_id, c]));
    const candByEmail = new Map(state.data.candidates.map((c) => [(c.email || "").toLowerCase(), c]));

    const q = state.searchQuery.trim().toLowerCase();
    const rows = state.data.applications.filter((a) => {
      const matchSt = state.statusFilter === "ALL" || a.status === state.statusFilter;
      const matchQ =
        !q ||
        (a.candidate_name || "").toLowerCase().includes(q) ||
        (a.role_title || "").toLowerCase().includes(q) ||
        (a.location || "").toLowerCase().includes(q);
      return matchSt && matchQ;
    });

    const list = el("div", { className: "records-list" });
    if (!rows.length) {
      list.appendChild(el("div", { className: "empty-state", text: "No job applications match this filter." }));
    } else {
      rows.forEach((app) => {
        const matchedCand = candByUser.get(app.user_id) || candByEmail.get((app.candidate_email || "").toLowerCase());
        const stageRow = el("div", { className: "stage-chips" });
        if (writable) {
          APPLICATION_STAGES.slice(1).forEach((stage) => {
            stageRow.appendChild(
              el("button", {
                type: "button",
                className: "chip-btn" + (app.status === stage ? " active" : ""),
                text: stage.replace(/_/g, " "),
                onClick: async () => {
                  try {
                    await mutateTable(
                      "PATCH",
                      "/rest/v1/job_applications?id=eq." + encodeURIComponent(app.id),
                      { status: stage },
                      { module: "JOB_APPLICATIONS", action: "STATUS_UPDATE", targetId: app.id, summary: app.candidate_name + " -> " + stage }
                    );
                    if (app.user_id) {
                      await mutateTable("POST", "/rest/v1/notifications", {
                        user_id: app.user_id,
                        role_id: app.role_id || "status_update",
                        title: "Application Update: " + app.role_title,
                        message: "Your MILA Talent application status is now: " + stage.replace(/_/g, " ") + ".",
                        department: "Recruitment",
                        location: app.location || "India",
                        is_read: false
                      });
                    }
                    if (hub) {
                      hub.triggerAutoStatusNotification(app, stage, getHubCtx());
                    }
                    showToast("Updated " + app.candidate_name + " to " + stage.replace(/_/g, " "));
                    await refreshAllData(false);
                  } catch (err) {
                    showToast(err.message || "Status update failed.");
                  }
                }
              })
            );
          });
        }

        const actions = [];
        if (hub && app.candidate_phone) {
          actions.push(
            el("button", {
              className: "btn btn-whatsapp btn-sm",
              type: "button",
              text: "WhatsApp",
              onClick: () => hub.openWhatsApp(app.candidate_phone, hub.buildApplicationWhatsAppMessage(app), showToast)
            })
          );
        }
        if (hub && app.candidate_email) {
          actions.push(
            el("button", {
              className: "btn btn-outline btn-sm",
              type: "button",
              text: "Email",
              onClick: () =>
                hub.openEmailDraft(
                  app.candidate_email,
                  "MILA Hospitality Talent — " + (app.role_title || "Application Update"),
                  hub.buildApplicationWhatsAppMessage(app),
                  showToast
                )
            })
          );
        }
        if (matchedCand && matchedCand.cv_storage_path) {
          actions.push(
            el("button", { className: "btn btn-gold btn-sm", type: "button", text: "Download Candidate CV", onClick: () => downloadCandidateCv(matchedCand) })
          );
        }
        if (writable) {
          actions.push(
            el("button", {
              className: "btn btn-danger btn-sm",
              type: "button",
              text: "Delete Application",
              onClick: () =>
                confirmDelete("Delete Application?", "Remove " + app.candidate_name + "'s application for " + app.role_title + "?", async () => {
                  await mutateTable("DELETE", "/rest/v1/job_applications?id=eq." + encodeURIComponent(app.id), null, {
                    module: "JOB_APPLICATIONS",
                    action: "DELETE",
                    targetId: app.id,
                    summary: "Deleted application from " + app.candidate_name
                  });
                  showToast("Application deleted.");
                })
            })
          );
        }

        list.appendChild(
          el("div", { className: "record-card" }, [
            el("div", { className: "record-top" }, [
              pill((app.status || "APPLIED").replace(/_/g, " "), ["HIRED", "SHORTLISTED", "OFFER_EXTENDED"].includes(app.status) ? "emerald" : "gold"),
              el("span", { className: "record-small", text: (app.years_experience || 0) + " yrs exp" })
            ]),
            el("div", { className: "record-title", text: (app.candidate_name || "") + " — " + (app.role_title || "") }),
            el("div", { className: "record-sub", text: (app.current_property || "") + " • " + (app.location || "") }),
            el("div", { className: "record-meta", text: (app.candidate_email || "") + " • " + (app.candidate_phone || "") }),
            app.cv_file_name ? el("div", { className: "record-small", text: "Attached CV: " + app.cv_file_name }) : null,
            writable ? stageRow : null,
            actions.length ? el("div", { className: "record-actions" }, actions) : null
          ])
        );
      });
    }
    container.appendChild(list);
  }

  function renderNotifications(container) {
    const writable = canWrite("notifications");
    const hub = window.MilaAdminIntegrations;
    const headerBtns = [];
    if (writable && hub) {
      headerBtns.push(
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "+ Android Push Broadcast",
          onClick: () => hub.openPushBroadcastModal(getHubCtx())
        })
      );
    }
    if (writable && state.data.candidates.length) {
      headerBtns.push(
        el("button", { className: "btn btn-outline", type: "button", text: "+ Send Notification", onClick: openSendNotificationModal })
      );
    }
    container.appendChild(
      renderModuleHeader("Candidate Notifications", "Broadcast Android push alerts, dispatch direct role messages, or manage notification history (" + state.data.notifications.length + ").", headerBtns.length ? headerBtns : null)
    );
    const list = el("div", { className: "records-list" });
    if (!state.data.notifications.length) {
      list.appendChild(el("div", { className: "empty-state", text: "No notifications dispatched yet." }));
    } else {
      state.data.notifications.forEach((n) => {
        list.appendChild(
          el("div", { className: "record-card" }, [
            el("div", { className: "record-top" }, [pill(n.department || "MILA Talent", "gold"), pill(n.is_read ? "Read" : "Unread", "muted")]),
            el("div", { className: "record-title", text: n.title || "" }),
            el("div", { className: "record-meta", text: n.message || "" }),
            writable
              ? el("div", { className: "record-actions" }, [
                  el("button", {
                    className: "btn btn-danger btn-sm",
                    type: "button",
                    text: "Delete",
                    onClick: () =>
                      confirmDelete("Delete Notification?", "Delete notification '" + n.title + "'?", async () => {
                        await mutateTable("DELETE", "/rest/v1/notifications?id=eq." + encodeURIComponent(n.id), null, {
                          module: "NOTIFICATION_MANAGEMENT",
                          action: "DELETE",
                          targetId: n.id,
                          summary: "Deleted notification " + n.title
                        });
                        showToast("Notification deleted.");
                      })
                  })
                ])
              : null
          ])
        );
      });
    }
    container.appendChild(list);
  }

  function openSendNotificationModal() {
    const fTarget = buildSelect(
      state.data.candidates.map((c) => ({ value: c.user_id, label: c.full_name + " (" + c.location + ")" })),
      state.data.candidates[0].user_id
    );
    const fTitle = el("input", { value: "Executive Search Invitation" });
    const fMsg = el("textarea", { value: "MILA Talent has a confidential leadership mandate matching your profile." });
    openModal(
      "Send Candidate Notification",
      [buildFormField("Recipient Candidate", fTarget), buildFormField("Title", fTitle), buildFormField("Message", fMsg)],
      [
        el("button", { className: "btn btn-ghost", type: "button", text: "Cancel", onClick: closeModal }),
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "Dispatch Alert",
          onClick: async () => {
            try {
              await mutateTable(
                "POST",
                "/rest/v1/notifications",
                {
                  user_id: fTarget.value,
                  role_id: "direct_admin_alert",
                  title: fTitle.value.trim(),
                  message: fMsg.value.trim(),
                  department: "MILA Talent",
                  location: "India",
                  is_read: false
                },
                { module: "NOTIFICATION_MANAGEMENT", action: "SEND", targetId: fTarget.value, summary: "Sent notification: " + fTitle.value.trim() }
              );
              closeModal();
              showToast("Notification dispatched.");
              await refreshAllData(false);
            } catch (err) {
              showToast(err.message || "Dispatch failed.");
            }
          }
        })
      ]
    );
  }

  function formatStarRating(rating) {
    const safe = Math.max(1, Math.min(5, parseInt(rating, 10) || 5));
    return "★".repeat(safe) + "☆".repeat(5 - safe) + " (" + safe + "/5)";
  }

  function renderReviewsManager(container) {
    const writable = canWrite("testimonials");
    const allItems = state.data.testimonials || [];
    const pendingCount = allItems.filter((r) => !r.published).length;
    const needsReplyCount = allItems.filter((r) => !(r.admin_reply || "").trim()).length;
    const addBtn = writable
      ? el("button", { className: "btn btn-gold", type: "button", text: "+ Add Review", onClick: () => openReviewEditorModal(null) })
      : null;

    container.appendChild(
      renderModuleHeader(
        "Client Reviews & Testimonials",
        "Approve or delete pending client reviews, publish official MILA replies, or manage featured testimonials (" + allItems.length + " total • " + pendingCount + " pending approval • " + needsReplyCount + " awaiting reply).",
        addBtn
      )
    );

    const filterOptions = [
      { id: "ALL", label: "All (" + allItems.length + ")" },
      { id: "HIDDEN", label: "Pending Approval (" + pendingCount + ")" },
      { id: "NEEDS_REPLY", label: "Awaiting Reply (" + needsReplyCount + ")" },
      { id: "REPLIED", label: "Replied (" + (allItems.length - needsReplyCount) + ")" },
      { id: "APP_USER", label: "App Users (" + allItems.filter((r) => r.source === "APP_USER").length + ")" }
    ];

    const activeFilter = filterOptions.some((f) => f.id === state.statusFilter) ? state.statusFilter : "ALL";
    const chips = el(
      "div",
      { className: "stage-chips", style: { marginBottom: "14px" } },
      filterOptions.map((opt) =>
        el("button", {
          className: "chip-btn" + (activeFilter === opt.id ? " active" : ""),
          type: "button",
          text: opt.label,
          onClick: () => {
            state.statusFilter = opt.id;
            renderActiveModule();
          }
        })
      )
    );

    const searchInput = el("input", {
      className: "search-input",
      placeholder: "Search by reviewer, property, review text, or reply...",
      value: state.searchQuery,
      onInput: (e) => {
        state.searchQuery = e.target.value;
        renderActiveModule();
      }
    });
    container.appendChild(el("div", { className: "toolbar" }, [searchInput]));
    container.appendChild(chips);

    const q = (state.searchQuery || "").trim().toLowerCase();
    const filtered = allItems.filter((item) => {
      const hasReply = Boolean((item.admin_reply || "").trim());
      if (activeFilter === "NEEDS_REPLY" && hasReply) return false;
      if (activeFilter === "REPLIED" && !hasReply) return false;
      if (activeFilter === "APP_USER" && item.source !== "APP_USER") return false;
      if (activeFilter === "HIDDEN" && item.published) return false;
      if (q) {
        const hay = [
          item.attribution_role,
          item.engagement_context,
          item.reviewer_email,
          item.quote,
          item.admin_reply
        ].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const list = el("div", { className: "records-list" });
    if (!filtered.length) {
      list.appendChild(
        el("div", {
          className: "empty-state",
          text: allItems.length
            ? "No reviews match your current filter."
            : "No reviews in database yet. Run the Reviews SQL migration or click '+ Add Review' to add one."
        })
      );
    } else {
      filtered.forEach((item) => {
        const hasReply = Boolean((item.admin_reply || "").trim());
        const isAppUser = item.source === "APP_USER";
        const topLeftPills = el("div", { className: "stage-chips" }, [
          pill(
            item.published ? "Published" : (isAppUser ? "Pending Approval" : "Hidden"),
            item.published ? "emerald" : "alert"
          ),
          pill(isAppUser ? "App User Review" : "Admin Testimonial", isAppUser ? "gold" : "muted"),
          pill(hasReply ? "Replied" : "Awaiting Reply", hasReply ? "emerald" : "muted")
        ]);

        const metaParts = [item.engagement_context || ""];
        if (item.reviewer_email) metaParts.push(item.reviewer_email);
        if (item.created_at) metaParts.push(fmtDate(item.created_at));
        const metaLine = metaParts.filter(Boolean).join(" • ");

        const cardNodes = [
          el("div", { className: "record-top" }, [
            topLeftPills,
            el("span", { className: "review-stars", text: formatStarRating(item.rating) })
          ]),
          el("div", { className: "record-title", text: item.attribution_role || "Client Reviewer" }),
          metaLine ? el("div", { className: "record-small", text: metaLine }) : null,
          el("div", { className: "review-quote", text: "\"" + (item.quote || "") + "\"" })
        ];

        if (hasReply) {
          const replyMeta = [
            item.admin_replied_by ? "By " + item.admin_replied_by : "MILA Hospitality",
            item.admin_replied_at ? fmtDate(item.admin_replied_at) : ""
          ].filter(Boolean).join(" • ");
          cardNodes.push(
            el("div", { className: "review-reply-box" }, [
              el("div", { className: "review-reply-label", text: "MILA HOSPITALITY REPLY" }),
              el("div", { className: "review-reply-text", text: item.admin_reply }),
              replyMeta ? el("div", { className: "record-small", text: replyMeta }) : null
            ])
          );
        }

        if (writable) {
          const actions = [];
          if (!item.published) {
            actions.push(
              el("button", {
                className: "btn btn-gold btn-sm",
                type: "button",
                text: "Approve & Publish",
                onClick: async () => {
                  await mutateTable(
                    "PATCH",
                    "/rest/v1/testimonials?id=eq." + encodeURIComponent(item.id),
                    { published: true },
                    { module: "TESTIMONIALS", action: "UPDATE", targetId: item.id, summary: "Approved & published review from " + (item.attribution_role || "Client") }
                  );
                  showToast("Review approved and published to the MILA app.");
                  await refreshAllData(false);
                }
              })
            );
          }
          actions.push(
            el("button", {
              className: (item.published && !hasReply) ? "btn btn-gold btn-sm" : "btn btn-outline btn-sm",
              type: "button",
              text: hasReply ? "Edit Reply" : "Reply",
              onClick: () => openReviewReplyModal(item)
            }),
            el("button", {
              className: "btn btn-outline btn-sm",
              type: "button",
              text: "Edit",
              onClick: () => openReviewEditorModal(item)
            })
          );
          if (item.published) {
            actions.push(
              el("button", {
                className: "btn btn-ghost btn-sm",
                type: "button",
                text: "Hide",
                onClick: async () => {
                  await mutateTable(
                    "PATCH",
                    "/rest/v1/testimonials?id=eq." + encodeURIComponent(item.id),
                    { published: false },
                    { module: "TESTIMONIALS", action: "UPDATE", targetId: item.id, summary: "Hid review from " + (item.attribution_role || "Client") }
                  );
                  showToast("Review hidden from app.");
                  await refreshAllData(false);
                }
              })
            );
          }
          actions.push(
            el("button", {
              className: "btn btn-danger btn-sm",
              type: "button",
              text: "Delete",
              onClick: () =>
                confirmDelete(
                  "Delete Review?",
                  "Permanently delete the review by '" + (item.attribution_role || "Client") + "'? It will be removed from the MILA app immediately.",
                  async () => {
                    await mutateTable("DELETE", "/rest/v1/testimonials?id=eq." + encodeURIComponent(item.id), null, {
                      module: "TESTIMONIALS",
                      action: "DELETE",
                      targetId: item.id,
                      summary: "Deleted review by " + (item.attribution_role || "Client")
                    });
                    showToast("Review deleted permanently.");
                  }
                )
            })
          );
          cardNodes.push(el("div", { className: "record-actions" }, actions));
        }

        list.appendChild(el("div", { className: "record-card" }, cardNodes));
      });
    }
    container.appendChild(list);
  }

  function openReviewReplyModal(item) {
    const existingReply = (item.admin_reply || "").trim();
    const replyInput = el("textarea", {
      value: existingReply,
      placeholder: "Write an official MILA Hospitality reply (shown publicly below this review in the app)..."
    });

    const bodyNodes = [
      el("div", { className: "dossier-row" }, [
        el("strong", { text: "Reviewer: " }),
        document.createTextNode((item.attribution_role || "Client") + " • " + formatStarRating(item.rating))
      ]),
      el("div", { className: "review-quote", style: { margin: "10px 0 14px 0" }, text: "\"" + (item.quote || "") + "\"" }),
      buildFormField("Official MILA Hospitality Reply *", replyInput)
    ];

    const footerButtons = [
      el("button", { className: "btn btn-ghost", type: "button", text: "Cancel", onClick: closeModal })
    ];

    if (existingReply) {
      footerButtons.push(
        el("button", {
          className: "btn btn-danger",
          type: "button",
          text: "Clear Reply",
          onClick: async () => {
            try {
              await mutateTable(
                "PATCH",
                "/rest/v1/testimonials?id=eq." + encodeURIComponent(item.id),
                { admin_reply: "", admin_replied_by: "", admin_replied_at: null },
                { module: "TESTIMONIALS", action: "UPDATE", targetId: item.id, summary: "Cleared admin reply on review by " + (item.attribution_role || "Client") }
              );
              closeModal();
              showToast("Reply removed.");
              await refreshAllData(false);
            } catch (err) {
              showToast(err.message || "Could not clear reply.");
            }
          }
        })
      );
    }

    footerButtons.push(
      el("button", {
        className: "btn btn-gold",
        type: "button",
        text: "Save Reply",
        onClick: async () => {
          const replyText = replyInput.value.trim();
          if (!replyText) {
            showToast("Please enter a reply before saving.");
            return;
          }
          const replierName = (state.admin && (state.admin.full_name || state.admin.email)) || "MILA Hospitality Team";
          try {
            await mutateTable(
              "PATCH",
              "/rest/v1/testimonials?id=eq." + encodeURIComponent(item.id),
              {
                admin_reply: replyText,
                admin_replied_by: replierName,
                admin_replied_at: new Date().toISOString()
              },
              { module: "TESTIMONIALS", action: "UPDATE", targetId: item.id, summary: "Replied to review by " + (item.attribution_role || "Client") }
            );
            closeModal();
            showToast("Reply saved and published to the MILA app.");
            await refreshAllData(false);
          } catch (err) {
            const msg = String(err.message || "");
            if (msg.toLowerCase().includes("admin_reply")) {
              showToast("Please run the Reviews & Replies SQL update in Supabase SQL Editor first.");
            } else {
              showToast(msg || "Failed to save reply.");
            }
          }
        }
      })
    );

    openModal(existingReply ? "Edit MILA Reply" : "Reply to Client Review", bodyNodes, footerButtons);
  }

  function openReviewEditorModal(item) {
    const isEdit = Boolean(item && item.id);
    const fQuote = el("textarea", { value: (item && item.quote) || "", placeholder: "Client review / testimonial text..." });
    const fRole = el("input", { value: (item && item.attribution_role) || "", placeholder: "e.g., Managing Partner or Client Name" });
    const fContext = el("input", { value: (item && item.engagement_context) || "", placeholder: "e.g., Luxury Heritage Resort • Rajasthan" });
    const fRating = el("select", {}, [5, 4, 3, 2, 1].map((n) =>
      el("option", { value: String(n), text: "★".repeat(n) + " (" + n + " / 5)" })
    ));
    fRating.value = String((item && item.rating) || 5);
    const fOrder = el("input", { type: "number", value: String((item && item.sort_order) || 1) });
    const fPub = el("input", { type: "checkbox", checked: item ? Boolean(item.published) : true });

    const bodyNodes = [
      buildFormField("Review Text *", fQuote),
      buildFormField("Reviewer Name / Role *", fRole),
      buildFormField("Property / Engagement Context", fContext),
      buildFormField("Star Rating", fRating),
      buildFormField("Sort Order", fOrder),
      el("label", { className: "checkbox-row" }, [fPub, "Published (visible in MILA app)"])
    ];

    openModal(
      isEdit ? "Edit Review" : "Add Verified Client Review",
      bodyNodes,
      [
        el("button", { className: "btn btn-ghost", type: "button", text: "Cancel", onClick: closeModal }),
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "Save Review",
          onClick: async () => {
            const quote = fQuote.value.trim();
            const role = fRole.value.trim();
            if (quote.length < 5 || role.length < 2) {
              showToast("Please enter both the review text and reviewer name/role.");
              return;
            }
            const payload = {
              quote,
              attribution_role: role,
              engagement_context: fContext.value.trim(),
              rating: parseInt(fRating.value, 10) || 5,
              sort_order: parseInt(fOrder.value, 10) || 1,
              published: fPub.checked
            };
            if (!isEdit) payload.source = "ADMIN";
            try {
              await mutateTable(
                isEdit ? "PATCH" : "POST",
                isEdit ? "/rest/v1/testimonials?id=eq." + encodeURIComponent(item.id) : "/rest/v1/testimonials",
                payload,
                { module: "TESTIMONIALS", action: isEdit ? "UPDATE" : "CREATE", targetId: isEdit ? item.id : "new", summary: (isEdit ? "Updated" : "Added") + " review by " + role }
              );
              closeModal();
              showToast("Review saved.");
              await refreshAllData(false);
            } catch (err) {
              showToast(err.message || "Could not save review.");
            }
          }
        })
      ]
    );
  }

  function parseLinesToArray(raw) {
    return String(raw || "")
      .split(/\r?\n/)
      .map((line) => line.replace(/^[\s•\-\*]+/, "").trim())
      .filter(Boolean);
  }

  function arrayToLines(arr) {
    if (!Array.isArray(arr)) return "";
    return arr.map((s) => String(s || "").trim()).filter(Boolean).join("\n");
  }

  function isSafeServiceImageSource(raw) {
    const val = String(raw || "").trim();
    if (!val) return true;
    if (val.startsWith("data:image/")) return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === "https:";
    } catch {
      return false;
    }
  }

  const SERVICE_DIVISION_OPTIONS = [
    "MILA Consultancy",
    "MILA Academy & Expertise",
    "MILA Talent"
  ];

  const SERVICE_TYPE_OPTIONS = [
    { key: "HOSPITALITY_PRE_OPENING", label: "Hospitality Pre-Opening Consultancy" },
    { key: "RESTAURANT_CAFE_DEVELOPMENT", label: "Restaurant and Café Development" },
    { key: "BAR_BEVERAGE_CONSULTANCY", label: "Bar and Beverage Consultancy" },
    { key: "HOSPITALITY_TRAINING", label: "Hospitality Training" },
    { key: "OPERATIONS_MANAGEMENT", label: "Operations Management" },
    { key: "RECRUITMENT_TALENT_ACQUISITION", label: "Recruitment and Talent Acquisition" },
    { key: "BUSINESS_CONCEPT_DEVELOPMENT", label: "Business and Concept Development" },
    { key: "HOSPITALITY_MANAGEMENT_SOLUTIONS", label: "Hospitality Management Solutions" }
  ];

  const SERVICE_IMAGE_KEY_OPTIONS = [
    { key: "palace_resort", label: "Luxury Palace & Resort" },
    { key: "fine_dining", label: "Fine Dining & Café Interior" },
    { key: "mixology_bar", label: "Mixology & Craft Bar" },
    { key: "hospitality_training", label: "Hospitality Training Academy" },
    { key: "hero_hotel", label: "Luxury Hotel Lobby & Operations" },
    { key: "executive_recruitment", label: "Executive Recruitment & Talent" },
    { key: "concept_design", label: "Concept & Space Design" },
    { key: "management_solutions", label: "Hospitality Management Solutions" }
  ];

  let servicesReordering = false;

  async function reorderServiceItem(allServices, fromIdx, toIdx, onStart) {
    if (servicesReordering) return;
    if (!Array.isArray(allServices) || fromIdx < 0 || fromIdx >= allServices.length || toIdx < 0 || toIdx >= allServices.length || fromIdx === toIdx) {
      return;
    }
    servicesReordering = true;
    if (typeof onStart === "function") onStart();

    const reordered = allServices.slice();
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);

    try {
      await ensureFreshTokenIfNeeded();
      const updates = [];
      reordered.forEach((item, index) => {
        const nextOrder = index + 1;
        if (Number(item.sort_order) !== nextOrder) {
          updates.push({ id: item.id, sort_order: nextOrder });
        }
      });

      if (updates.length) {
        await Promise.all(
          updates.map((u) =>
            mutateTable(
              "PATCH",
              "/rest/v1/services?id=eq." + encodeURIComponent(u.id),
              { sort_order: u.sort_order },
              null
            )
          )
        );
        await logAudit(
          "SERVICE_MANAGEMENT",
          "UPDATE",
          moved.id,
          "Moved service '" + (moved.title || moved.slug || "Service") + "' from #" + (fromIdx + 1) + " to #" + (toIdx + 1)
        );
      }

      showToast("Moved '" + (moved.title || "Service") + "' to #" + (toIdx + 1) + " — live on App & Website!");
      await refreshAllData(false);
    } catch (err) {
      showToast("Could not update service order: " + (err && err.message ? err.message : "Network error"));
      renderActiveView();
    } finally {
      servicesReordering = false;
    }
  }

  function renderServicesManager(container) {
    const writable = canWrite("services");
    const allServices = (state.data.services || []).slice().sort((a, b) => {
      const oa = Number.isFinite(Number(a.sort_order)) && Number(a.sort_order) > 0 ? Number(a.sort_order) : 999;
      const ob = Number.isFinite(Number(b.sort_order)) && Number(b.sort_order) > 0 ? Number(b.sort_order) : 999;
      if (oa !== ob) return oa - ob;
      return String(a.created_at || a.id || "").localeCompare(String(b.created_at || b.id || ""));
    });
    const publishedCount = allServices.filter((s) => s.published !== false).length;
    const hiddenCount = allServices.length - publishedCount;

    const addBtn = writable
      ? el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "+ Add New Service",
          onClick: () => openServiceEditorModal(null)
        })
      : null;

    container.appendChild(
      renderModuleHeader(
        "Services Control Center",
        "Every service shown in the MILA app & website is managed live here (" + allServices.length + " total • " + publishedCount + " live • " + hiddenCount + " hidden). Add, edit, reshuffle, hide, or delete anytime.",
        addBtn
      )
    );

    if (writable && allServices.length > 1) {
      container.appendChild(
        el("div", {
          style: "margin-bottom:12px;padding:10px 12px;border-radius:10px;border:1px solid rgba(212,175,122,0.28);background:rgba(212,175,122,0.08);font-size:12.5px;color:#E7D9BE;line-height:1.45;",
          text: "Reshuffle Live Service Order: Pick #1, #2, #3... on any service or tap ★ Make #1 / ↑ / ↓. Position #1 appears first on both the Android App and Website."
        })
      );
    }

    const searchInput = el("input", {
      className: "search-input",
      type: "search",
      placeholder: "Search services by title, division, or summary...",
      value: state.searchQuery
    });
    const listWrap = el("div", { className: "records-list" });
    const disableAllServiceReorderControls = () => {
      listWrap.querySelectorAll("[data-service-reorder='1']").forEach((ctrl) => {
        ctrl.disabled = true;
      });
    };

    function drawList() {
      clearNode(listWrap);
      const q = (searchInput.value || "").trim().toLowerCase();
      const filtered = allServices.filter((s) => {
        if (!q) return true;
        const hay = [s.title, s.subtitle, s.division_name, s.summary, s.typical_timeline].join(" ").toLowerCase();
        return hay.includes(q);
      });

      if (!filtered.length) {
        listWrap.appendChild(
          el("div", {
            className: "empty-state",
            text: allServices.length
              ? "No services match your search."
              : "No services exist yet. Tap '+ Add New Service' to publish your first service to the MILA app."
          })
        );
        return;
      }

      filtered.forEach((svc) => {
        const fullIdx = allServices.findIndex((item) => item.id === svc.id);
        const rankIdx = fullIdx >= 0 ? fullIdx : 0;
        const badgeNum = String(rankIdx + 1).padStart(2, "0");
        const includedCount = Array.isArray(svc.services_included) ? svc.services_included.length : 0;
        const benefitsCount = Array.isArray(svc.owner_benefits) ? svc.owner_benefits.length : 0;
        const deliverablesCount = Array.isArray(svc.deliverables) ? svc.deliverables.length : 0;

        const actions = [];
        let reorderBar = null;

        if (writable) {
          if (allServices.length > 1 && fullIdx >= 0) {
            const posSelect = el(
              "select",
              {
                "data-service-reorder": "1",
                "aria-label": "Set display position for " + (svc.title || "service"),
                disabled: servicesReordering,
                style: "min-height:36px;padding:5px 10px;border-radius:8px;border:1px solid rgba(212,175,122,0.45);background:#121714;color:#F3E5C8;font-size:12.5px;font-weight:600;cursor:pointer;",
                onChange: (e) => {
                  const targetIdx = Number(e.target.value);
                  if (Number.isInteger(targetIdx) && targetIdx !== fullIdx) {
                    reorderServiceItem(allServices, fullIdx, targetIdx, disableAllServiceReorderControls);
                  }
                }
              },
              allServices.map((_, posIdx) =>
                el("option", {
                  value: String(posIdx),
                  text: posIdx === 0 ? "#1 (Top)" : "#" + (posIdx + 1)
                })
              )
            );
            posSelect.value = String(fullIdx);

            const moveUpBtn = el("button", {
              className: "btn btn-ghost btn-sm",
              type: "button",
              "data-service-reorder": "1",
              disabled: servicesReordering || fullIdx === 0,
              title: "Move up one position",
              text: "↑ Up",
              onClick: () => reorderServiceItem(allServices, fullIdx, fullIdx - 1, disableAllServiceReorderControls)
            });

            const moveDownBtn = el("button", {
              className: "btn btn-ghost btn-sm",
              type: "button",
              "data-service-reorder": "1",
              disabled: servicesReordering || fullIdx === allServices.length - 1,
              title: "Move down one position",
              text: "↓ Down",
              onClick: () => reorderServiceItem(allServices, fullIdx, fullIdx + 1, disableAllServiceReorderControls)
            });

            const makeTopBtn = fullIdx > 0
              ? el("button", {
                  className: "btn btn-outline btn-sm",
                  type: "button",
                  "data-service-reorder": "1",
                  disabled: servicesReordering,
                  title: "Pin this service to #1 (Top)",
                  style: "border-color:rgba(212,175,122,0.55);color:#F3D79B;",
                  text: "★ Make #1",
                  onClick: () => reorderServiceItem(allServices, fullIdx, 0, disableAllServiceReorderControls)
                })
              : null;

            reorderBar = el(
              "div",
              {
                style: "display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:10px;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,0.03);border:1px solid rgba(212,175,122,0.18);"
              },
              [
                el("span", { style: "font-size:11.5px;color:#B8AF9E;font-weight:600;margin-right:2px;", text: "Order:" }),
                posSelect,
                moveUpBtn,
                moveDownBtn,
                makeTopBtn
              ]
            );
          }

          actions.push(
            el("button", {
              className: "btn btn-gold btn-sm",
              type: "button",
              text: "Edit Service",
              onClick: () => openServiceEditorModal(svc)
            }),
            el("button", {
              className: "btn btn-outline btn-sm",
              type: "button",
              text: svc.published ? "Hide from App" : "Publish Live",
              onClick: async () => {
                try {
                  await mutateTable(
                    "PATCH",
                    "/rest/v1/services?id=eq." + encodeURIComponent(svc.id),
                    { published: !svc.published },
                    {
                      module: "SERVICE_MANAGEMENT",
                      action: "UPDATE",
                      targetId: svc.id,
                      summary: (svc.published ? "Hid" : "Published") + " service: " + (svc.title || svc.slug)
                    }
                  );
                  showToast(svc.published ? "Service hidden from the MILA app." : "Service published live to the MILA app!");
                  await refreshAllData(false);
                } catch (err) {
                  showToast(err.message || "Could not update service visibility.");
                }
              }
            }),
            el("button", {
              className: "btn btn-danger btn-sm",
              type: "button",
              text: "Delete",
              onClick: () =>
                confirmDelete(
                  "Delete Service Permanently?",
                  "Delete '" + (svc.title || "Service") + "'? It will be removed immediately from the MILA app.",
                  async () => {
                    await mutateTable(
                      "DELETE",
                      "/rest/v1/services?id=eq." + encodeURIComponent(svc.id),
                      null,
                      {
                        module: "SERVICE_MANAGEMENT",
                        action: "DELETE",
                        targetId: svc.id,
                        summary: "Deleted service: " + (svc.title || svc.slug)
                      }
                    );
                    showToast("Service deleted from MILA app.");
                  }
                )
            })
          );
        }

        const customPhoto = svc.image_url && isSafeServiceImageSource(svc.image_url)
          ? el("img", {
              src: svc.image_url,
              alt: svc.title || "Service cover",
              style: "width:100%;max-height:140px;object-fit:cover;border-radius:10px;border:1px solid rgba(212,175,122,0.28);margin-bottom:10px;"
            })
          : null;

        listWrap.appendChild(
          el("div", { className: "record-card" }, [
            customPhoto,
            el("div", { className: "record-top" }, [
              el("div", { style: "display:flex;gap:6px;flex-wrap:wrap;align-items:center;" }, [
                pill("#" + badgeNum + (rankIdx === 0 ? " TOP" : ""), "gold"),
                pill(svc.published ? "LIVE IN APP" : "HIDDEN", svc.published ? "emerald" : "muted"),
                svc.division_name ? pill(svc.division_name, "muted") : null
              ]),
              el("span", { className: "record-small", text: svc.typical_timeline || "" })
            ]),
            el("div", { className: "record-title", text: svc.title || "Untitled Service" }),
            svc.subtitle ? el("div", { className: "record-small", style: "color:#D4AF7A;margin-top:2px;", text: svc.subtitle }) : null,
            svc.summary ? el("div", { className: "record-meta", style: "margin-top:6px;", text: svc.summary }) : null,
            el("div", {
              className: "record-small",
              style: "margin-top:8px;",
              text: includedCount + " Services Included • " + benefitsCount + " Owner Benefits • " + deliverablesCount + " Deliverables"
            }),
            reorderBar,
            actions.length ? el("div", { className: "record-actions" }, actions) : null
          ])
        );
      });
    }

    searchInput.addEventListener("input", () => {
      state.searchQuery = searchInput.value;
      drawList();
    });

    container.appendChild(el("div", { className: "toolbar" }, [searchInput]));
    container.appendChild(listWrap);
    drawList();
  }

  function openServiceEditorModal(existing) {
    const isEdit = Boolean(existing && existing.id);
    const nextOrder = (state.data.services || []).length + 1;

    const modalErr = el("div", { className: "error-box hidden" });
    const fTitle = el("input", {
      value: existing ? (existing.title || "") : "",
      placeholder: "e.g. Hospitality Pre-Opening Consultancy"
    });
    const fSubtitle = el("input", {
      value: existing ? (existing.subtitle || "") : "",
      placeholder: "e.g. Turnkey Critical Path & Opening Governance"
    });

    const fDivision = el(
      "select",
      { style: "width:100%;" },
      SERVICE_DIVISION_OPTIONS.map((d) => el("option", { value: d, text: d }))
    );
    const initDiv = existing && existing.division_name ? existing.division_name : "MILA Consultancy";
    if (!SERVICE_DIVISION_OPTIONS.includes(initDiv)) {
      fDivision.appendChild(el("option", { value: initDiv, text: initDiv }));
    }
    fDivision.value = initDiv;

    const fServiceType = el(
      "select",
      { style: "width:100%;" },
      SERVICE_TYPE_OPTIONS.map((o) => el("option", { value: o.key, text: o.label }))
    );
    fServiceType.value = (existing && existing.service_type) || "HOSPITALITY_PRE_OPENING";

    const fTimeline = el("input", {
      value: existing ? (existing.typical_timeline || "") : "6 – 12 Weeks",
      placeholder: "e.g. 4 – 12 Months"
    });
    const fOrder = el("input", {
      type: "number",
      value: String(existing && existing.sort_order ? existing.sort_order : nextOrder)
    });
    const fSummary = el("textarea", {
      rows: "3",
      placeholder: "Short summary shown on the Services list card..."
    });
    fSummary.value = existing ? (existing.summary || "") : "";

    const fDetailed = el("textarea", {
      rows: "4",
      placeholder: "Detailed overview & advisory mandate shown on the Service Detail page..."
    });
    fDetailed.value = existing ? (existing.detailed_description || "") : "";

    const fIncluded = el("textarea", {
      rows: "4",
      placeholder: "Enter one bullet point per line..."
    });
    fIncluded.value = existing ? arrayToLines(existing.services_included) : "";

    const fBenefits = el("textarea", {
      rows: "4",
      placeholder: "Enter one owner benefit per line..."
    });
    fBenefits.value = existing ? arrayToLines(existing.owner_benefits) : "";

    const fDeliverables = el("textarea", {
      rows: "4",
      placeholder: "Enter one deliverable per line..."
    });
    fDeliverables.value = existing ? arrayToLines(existing.deliverables) : "";

    const fImageKey = el(
      "select",
      { style: "width:100%;" },
      SERVICE_IMAGE_KEY_OPTIONS.map((o) => el("option", { value: o.key, text: o.label }))
    );
    const currentImageKey = existing && existing.image_key ? existing.image_key : "palace_resort";
    const keyAliasMap = {
      dining_interior: "fine_dining",
      operations_mgmt: "hero_hotel",
      talent_recruitment: "executive_recruitment",
      concept_dev: "concept_design"
    };
    const normalizedKey = keyAliasMap[currentImageKey] || currentImageKey;
    if (SERVICE_IMAGE_KEY_OPTIONS.some((o) => o.key === normalizedKey)) {
      fImageKey.value = normalizedKey;
    }

    let customImageData = existing && existing.image_url ? String(existing.image_url).trim() : "";
    const imgStatus = el("div", {
      className: "record-small",
      text: customImageData ? "Custom cover photo attached." : "Using built-in luxury cover photo theme selected above."
    });
    const fImageUrl = el("input", {
      type: "url",
      placeholder: "Or paste HTTPS image URL (https://...)",
      value: customImageData.startsWith("https://") ? customImageData : ""
    });
    fImageUrl.addEventListener("input", () => {
      const v = fImageUrl.value.trim();
      if (v) {
        customImageData = v;
        imgStatus.textContent = "Using custom HTTPS image URL.";
      } else if (customImageData.startsWith("https://")) {
        customImageData = "";
        imgStatus.textContent = "Using built-in luxury cover photo theme.";
      }
    });

    const fFile = el("input", { type: "file", accept: "image/*", style: "display:none;" });
    const uploadBtn = el("button", {
      className: "btn btn-outline btn-full",
      type: "button",
      text: customImageData ? "Change Cover Photo from Gallery" : "Upload Custom Cover Photo (Optional)",
      onClick: () => fFile.click()
    });
    fFile.addEventListener("change", async () => {
      const file = fFile.files && fFile.files[0];
      if (!file) return;
      uploadBtn.disabled = true;
      uploadBtn.textContent = "Optimizing photo...";
      try {
        customImageData = await compressBannerImageFile(file);
        fImageUrl.value = "";
        const kb = Math.round((customImageData.length * 0.75) / 1024);
        imgStatus.textContent = "Custom photo ready (" + kb + " KB). Tap Save Service below.";
      } catch (err) {
        showToast(err.message || "Could not process image.");
      } finally {
        uploadBtn.disabled = false;
        uploadBtn.textContent = customImageData ? "Change Cover Photo from Gallery" : "Upload Custom Cover Photo (Optional)";
      }
    });

    const clearImgBtn = el("button", {
      className: "btn btn-ghost btn-sm",
      type: "button",
      text: "Use Built-In Photo",
      onClick: () => {
        customImageData = "";
        fImageUrl.value = "";
        fFile.value = "";
        uploadBtn.textContent = "Upload Custom Cover Photo (Optional)";
        imgStatus.textContent = "Reverted to built-in luxury cover photo theme.";
      }
    });

    const fPub = el("input", { type: "checkbox", checked: existing ? Boolean(existing.published) : true });

    const saveBtn = el("button", {
      className: "btn btn-gold",
      type: "button",
      text: isEdit ? "Save Service Changes" : "Publish New Service",
      onClick: async () => {
        modalErr.classList.add("hidden");
        const title = fTitle.value.trim();
        if (!title) {
          modalErr.textContent = "Please enter a Service Title.";
          modalErr.classList.remove("hidden");
          return;
        }
        if (!isSafeServiceImageSource(customImageData)) {
          modalErr.textContent = "Custom Image URL must start with https://";
          modalErr.classList.remove("hidden");
          return;
        }

        const payload = {
          title,
          subtitle: fSubtitle.value.trim(),
          division_name: fDivision.value,
          service_type: fServiceType.value,
          typical_timeline: fTimeline.value.trim(),
          sort_order: Math.max(1, parseInt(fOrder.value, 10) || nextOrder),
          summary: fSummary.value.trim(),
          detailed_description: fDetailed.value.trim() || fSummary.value.trim(),
          services_included: parseLinesToArray(fIncluded.value),
          owner_benefits: parseLinesToArray(fBenefits.value),
          deliverables: parseLinesToArray(fDeliverables.value),
          image_key: fImageKey.value,
          image_url: customImageData || null,
          published: fPub.checked
        };

        if (!isEdit) {
          const baseSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "service";
          payload.slug = baseSlug + "-" + String(Date.now()).slice(-4);
        }

        saveBtn.disabled = true;
        saveBtn.textContent = "Saving...";
        try {
          await mutateTable(
            isEdit ? "PATCH" : "POST",
            isEdit ? "/rest/v1/services?id=eq." + encodeURIComponent(existing.id) : "/rest/v1/services",
            payload,
            {
              module: "SERVICE_MANAGEMENT",
              action: isEdit ? "UPDATE" : "CREATE",
              targetId: isEdit ? existing.id : payload.slug,
              summary: (isEdit ? "Updated" : "Created") + " service: " + title
            }
          );
          closeModal();
          showToast(isEdit ? "Service updated live in the MILA app!" : "New service published live to the MILA app!");
          await refreshAllData(false);
        } catch (err) {
          modalErr.textContent = (err && err.message) || "Could not save service.";
          modalErr.classList.remove("hidden");
          saveBtn.disabled = false;
          saveBtn.textContent = isEdit ? "Save Service Changes" : "Publish New Service";
        }
      }
    });

    openModal(
      isEdit ? "Edit Service: " + (existing.title || "") : "Add New Service",
      [
        modalErr,
        buildFormField("Service Title *", fTitle),
        buildFormField("Subtitle / Tagline", fSubtitle),
        buildFormField("Business Division", fDivision),
        buildFormField("Enquiry Category Mapping", fServiceType),
        buildFormField("Typical Timeline", fTimeline),
        buildFormField("Display Order (#)", fOrder),
        buildFormField("Short Card Summary", fSummary),
        buildFormField("Full Overview & Advisory Mandate", fDetailed),
        buildFormField("Services Included (one item per line)", fIncluded),
        buildFormField("Benefits for Business Owners (one item per line)", fBenefits),
        buildFormField("Deliverables (one item per line)", fDeliverables),
        buildFormField("Built-In Cover Photo Theme", fImageKey),
        el("div", { className: "field" }, [
          el("label", { text: "Custom Cover Photo (Optional)" }),
          fFile,
          uploadBtn,
          el("div", { style: "display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px;flex-wrap:wrap;" }, [
            imgStatus,
            clearImgBtn
          ])
        ]),
        buildFormField("Or Paste Custom HTTPS Image URL", fImageUrl),
        el("label", { className: "checkbox-row" }, [fPub, "Published (Show live in the MILA app)"])
      ],
      [
        el("button", { className: "btn btn-ghost", type: "button", text: "Cancel", onClick: closeModal }),
        saveBtn
      ]
    );
  }

  function compressPortfolioImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read selected image file."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Unsupported image format. Please choose a JPG, PNG, or WebP photo or logo."));
        img.onload = () => {
          try {
            const maxWidth = 960;
            const scale = img.width > maxWidth ? maxWidth / img.width : 1;
            const targetW = Math.max(1, Math.round(img.width * scale));
            const targetH = Math.max(1, Math.round(img.height * scale));
            const canvas = document.createElement("canvas");
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext("2d");
            const isPng = String(file.type || "").toLowerCase() === "image/png";
            if (isPng) {
              ctx.clearRect(0, 0, targetW, targetH);
              ctx.drawImage(img, 0, 0, targetW, targetH);
              const pngUrl = canvas.toDataURL("image/png");
              if (pngUrl.length <= 560000) {
                resolve(pngUrl);
                return;
              }
            }
            ctx.fillStyle = "#121614";
            ctx.fillRect(0, 0, targetW, targetH);
            ctx.drawImage(img, 0, 0, targetW, targetH);
            resolve(canvas.toDataURL("image/jpeg", 0.78));
          } catch (e) {
            reject(new Error("Could not optimize image. Try a smaller JPG or PNG file."));
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  let portfolioReordering = false;

  async function reorderPortfolioProject(items, fromIdx, toIdx, onStart) {
    if (portfolioReordering) return;
    if (!Array.isArray(items) || fromIdx < 0 || fromIdx >= items.length || toIdx < 0 || toIdx >= items.length || fromIdx === toIdx) {
      return;
    }
    portfolioReordering = true;
    if (typeof onStart === "function") onStart();

    const reordered = items.slice();
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);

    try {
      await ensureFreshTokenIfNeeded();
      const updates = [];
      reordered.forEach((item, index) => {
        const nextOrder = index + 1;
        if (Number(item.sort_order) !== nextOrder) {
          updates.push({ id: item.id, sort_order: nextOrder });
        }
      });

      if (updates.length) {
        await Promise.all(
          updates.map((u) =>
            mutateTable(
              "PATCH",
              "/rest/v1/portfolio_projects?id=eq." + encodeURIComponent(u.id),
              { sort_order: u.sort_order },
              null
            )
          )
        );
        await logAudit(
          "PORTFOLIO_MANAGEMENT",
          "UPDATE",
          moved.id,
          "Moved '" + (moved.property_name || "Project") + "' from #" + (fromIdx + 1) + " to #" + (toIdx + 1)
        );
      }

      showToast("Moved '" + (moved.property_name || "Project") + "' to #" + (toIdx + 1) + " — live on App & Website!");
      await refreshAllData(false);
    } catch (err) {
      showToast("Could not update order: " + (err && err.message ? err.message : "Network error"));
      renderActiveView();
    } finally {
      portfolioReordering = false;
    }
  }

  function renderPortfolioManager(container) {
    const writable = canWrite("portfolio");
    const items = (state.data.portfolio || []).slice().sort((a, b) => {
      const oa = Number.isFinite(Number(a.sort_order)) && Number(a.sort_order) > 0 ? Number(a.sort_order) : 999;
      const ob = Number.isFinite(Number(b.sort_order)) && Number(b.sort_order) > 0 ? Number(b.sort_order) : 999;
      if (oa !== ob) return oa - ob;
      return String(a.created_at || a.id || "").localeCompare(String(b.created_at || b.id || ""));
    });
    const addBtn = writable
      ? el("button", { className: "btn btn-gold", type: "button", text: "+ Add Project", onClick: () => openPortfolioEditorModal(null) })
      : null;

    container.appendChild(
      renderModuleHeader(
        "Portfolio Projects",
        "Manage & reshuffle hotel, restaurant, bar & café case studies — changes go live on both the Android App & Website (" + items.length + ").",
        addBtn
      )
    );

    if (writable && items.length > 1) {
      container.appendChild(
        el("div", {
          style: "margin-bottom:12px;padding:10px 12px;border-radius:10px;border:1px solid rgba(212,175,122,0.28);background:rgba(212,175,122,0.08);font-size:12.5px;color:#E7D9BE;line-height:1.45;",
          text: "Reshuffle Live Order: Pick #1, #2, #3... on any project or tap ★ Make #1 / ↑ / ↓. Position #1 appears first on both the Android App and Website."
        })
      );
    }

    const list = el("div", { className: "records-list" });
    const disableAllReorderControls = () => {
      list.querySelectorAll("[data-portfolio-reorder='1']").forEach((ctrl) => {
        ctrl.disabled = true;
      });
    };

    if (!items.length) {
      list.appendChild(el("div", { className: "empty-state", text: "No portfolio projects found. Tap + Add Project to create one." }));
    } else {
      items.forEach((p, idx) => {
        const actions = [];
        let reorderBar = null;

        if (writable) {
          if (items.length > 1) {
            const posSelect = el(
              "select",
              {
                "data-portfolio-reorder": "1",
                "aria-label": "Set display position for " + (p.property_name || "project"),
                disabled: portfolioReordering,
                style: "min-height:36px;padding:5px 10px;border-radius:8px;border:1px solid rgba(212,175,122,0.45);background:#121714;color:#F3E5C8;font-size:12.5px;font-weight:600;cursor:pointer;",
                onChange: (e) => {
                  const targetIdx = Number(e.target.value);
                  if (Number.isInteger(targetIdx) && targetIdx !== idx) {
                    reorderPortfolioProject(items, idx, targetIdx, disableAllReorderControls);
                  }
                }
              },
              items.map((_, posIdx) =>
                el("option", {
                  value: String(posIdx),
                  text: posIdx === 0 ? "#1 (Top)" : "#" + (posIdx + 1)
                })
              )
            );
            posSelect.value = String(idx);

            const moveUpBtn = el("button", {
              className: "btn btn-ghost btn-sm",
              type: "button",
              "data-portfolio-reorder": "1",
              disabled: portfolioReordering || idx === 0,
              title: "Move up one position",
              text: "↑ Up",
              onClick: () => reorderPortfolioProject(items, idx, idx - 1, disableAllReorderControls)
            });

            const moveDownBtn = el("button", {
              className: "btn btn-ghost btn-sm",
              type: "button",
              "data-portfolio-reorder": "1",
              disabled: portfolioReordering || idx === items.length - 1,
              title: "Move down one position",
              text: "↓ Down",
              onClick: () => reorderPortfolioProject(items, idx, idx + 1, disableAllReorderControls)
            });

            const makeTopBtn = idx > 0
              ? el("button", {
                  className: "btn btn-outline btn-sm",
                  type: "button",
                  "data-portfolio-reorder": "1",
                  disabled: portfolioReordering,
                  title: "Pin this project to #1 (Top)",
                  style: "border-color:rgba(212,175,122,0.55);color:#F3D79B;",
                  text: "★ Make #1",
                  onClick: () => reorderPortfolioProject(items, idx, 0, disableAllReorderControls)
                })
              : null;

            reorderBar = el(
              "div",
              {
                style: "display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:10px;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,0.03);border:1px solid rgba(212,175,122,0.18);"
              },
              [
                el("span", { style: "font-size:11.5px;color:#B8AF9E;font-weight:600;margin-right:2px;", text: "Order:" }),
                posSelect,
                moveUpBtn,
                moveDownBtn,
                makeTopBtn
              ]
            );
          }

          actions.push(
            el("button", {
              className: "btn btn-outline btn-sm",
              type: "button",
              text: "Edit / Photo",
              onClick: () => openPortfolioEditorModal(p)
            }),
            el("button", {
              className: "btn btn-ghost btn-sm",
              type: "button",
              text: p.published ? "Unpublish" : "Publish",
              onClick: async () => {
                await mutateTable(
                  "PATCH",
                  "/rest/v1/portfolio_projects?id=eq." + encodeURIComponent(p.id),
                  { published: !p.published },
                  { module: "PORTFOLIO_MANAGEMENT", action: "UPDATE", targetId: p.id, summary: "Toggled publish on " + (p.property_name || "Project") }
                );
                showToast("Project visibility updated.");
                await refreshAllData(false);
              }
            }),
            el("button", {
              className: "btn btn-danger btn-sm",
              type: "button",
              text: "Delete",
              onClick: () =>
                confirmDelete("Delete Portfolio Project?", "Delete '" + (p.property_name || "Project") + "'?", async () => {
                  await mutateTable("DELETE", "/rest/v1/portfolio_projects?id=eq." + encodeURIComponent(p.id), null, {
                    module: "PORTFOLIO_MANAGEMENT",
                    action: "DELETE",
                    targetId: p.id,
                    summary: "Deleted portfolio project: " + (p.property_name || p.id)
                  });
                  showToast("Portfolio project deleted.");
                })
            })
          );
        }

        const customPhoto = p.image_url && isSafeServiceImageSource(p.image_url)
          ? el("img", {
              src: p.image_url,
              alt: p.property_name || "Project photo",
              style: "width:100%;max-height:165px;object-fit:cover;border-radius:10px;border:1px solid rgba(212,175,122,0.28);margin-bottom:10px;background:#101311;"
            })
          : null;

        const themeMeta = SERVICE_IMAGE_KEY_OPTIONS.find((o) => o.key === p.image_key);
        const photoBadgeText = customPhoto ? "Custom Photo / Logo" : "Theme: " + (themeMeta ? themeMeta.label : (p.image_key || "Palace Resort"));

        list.appendChild(
          el("div", { className: "record-card" }, [
            customPhoto,
            el("div", { className: "record-top" }, [
              el("div", { style: "display:flex;gap:6px;flex-wrap:wrap;align-items:center;" }, [
                pill("#" + String(idx + 1).padStart(2, "0") + (idx === 0 ? " TOP" : ""), "gold"),
                pill(p.published ? "Published" : "Hidden", p.published ? "emerald" : "muted"),
                pill(photoBadgeText, customPhoto ? "gold" : "muted")
              ]),
              el("span", { className: "record-small", text: p.category || "" })
            ]),
            el("div", { className: "record-title", text: (p.property_name || "Untitled Project") + (p.location ? " — " + p.location : "") }),
            p.scale ? el("div", { className: "record-small", style: "color:#D4AF7A;margin-top:2px;", text: (p.filter_group ? p.filter_group + " • " : "") + p.scale }) : null,
            p.summary ? el("div", { className: "record-meta", style: "margin-top:6px;", text: p.summary }) : null,
            reorderBar,
            actions.length ? el("div", { className: "record-actions" }, actions) : null
          ])
        );
      });
    }
    container.appendChild(list);
  }

  function openPortfolioEditorModal(existing) {
    const isEdit = Boolean(existing && existing.id);
    const nextOrder = (state.data.portfolio || []).length + 1;
    const modalErr = el("div", { className: "alert-error hidden" });

    const fName = el("input", { value: (existing && existing.property_name) || "", placeholder: "e.g., The Oberoi Heritage Courtyard / Velvet Bar" });
    const fLocation = el("input", { value: (existing && existing.location) || "", placeholder: "e.g., Mumbai / Udaipur / Bengaluru" });
    const fCategory = el("input", { value: (existing && existing.category) || "Luxury Resort", placeholder: "e.g., Luxury Hotel, Fine Dining, Cocktail Bar, Café" });
    const fFilter = el("input", { value: (existing && existing.filter_group) || "Pre-Opening", placeholder: "Pre-Opening / Mixology / Café & Restaurant / Executive Search" });
    const fScale = el("input", { value: (existing && existing.scale) || "100+ Keys", placeholder: "e.g., 120 Keys / 85 Covers / 3 Outlets" });
    const fSummary = el("textarea", { rows: "3", value: (existing && existing.summary) || "", placeholder: "Describe the hotel, restaurant, café, or bar project..." });
    const fOutcomes = el("textarea", { rows: "4", placeholder: "Enter one item per line..." });
    fOutcomes.value = existing && Array.isArray(existing.outcomes) ? arrayToLines(existing.outcomes) : "";
    const fOrder = el("input", { type: "number", value: String((existing && existing.sort_order) || nextOrder) });

    const fImageKey = el(
      "select",
      null,
      SERVICE_IMAGE_KEY_OPTIONS.map((opt) => el("option", { value: opt.key, text: opt.label }))
    );
    const currentImageKey = (existing && existing.image_key) || "palace_resort";
    if (SERVICE_IMAGE_KEY_OPTIONS.some((o) => o.key === currentImageKey)) {
      fImageKey.value = currentImageKey;
    }

    let customImageData = existing && existing.image_url ? String(existing.image_url).trim() : "";

    const previewImg = el("img", {
      alt: "Project photo preview",
      style: "width:100%;max-height:180px;object-fit:contain;border-radius:10px;border:1px solid rgba(212,175,122,0.35);background:#101311;display:" + (customImageData ? "block" : "none") + ";margin-bottom:10px;"
    });
    if (customImageData && isSafeServiceImageSource(customImageData)) {
      previewImg.src = customImageData;
    }

    const imgStatus = el("div", {
      className: "record-small",
      text: customImageData
        ? "Project photo / logo attached. Tap Save to publish live."
        : "No custom photo uploaded yet — using built-in theme selected below."
    });

    function syncPreview() {
      if (customImageData && isSafeServiceImageSource(customImageData)) {
        previewImg.src = customImageData;
        previewImg.style.display = "block";
      } else {
        previewImg.removeAttribute("src");
        previewImg.style.display = "none";
      }
    }

    const fImageUrl = el("input", {
      type: "url",
      placeholder: "Or paste HTTPS photo / logo URL (https://...)",
      value: customImageData.startsWith("https://") ? customImageData : ""
    });
    fImageUrl.addEventListener("input", () => {
      const v = fImageUrl.value.trim();
      if (v) {
        customImageData = v;
        imgStatus.textContent = "Using custom HTTPS image URL.";
      } else if (customImageData.startsWith("https://")) {
        customImageData = "";
        imgStatus.textContent = "Reverted to built-in cover theme.";
      }
      syncPreview();
    });

    const fFile = el("input", { type: "file", accept: "image/*", style: "display:none;" });
    const uploadBtn = el("button", {
      className: "btn btn-gold btn-full",
      type: "button",
      text: customImageData ? "Change Project Photo / Logo from Gallery" : "Upload Hotel / Restaurant / Bar Photo or Logo",
      onClick: () => fFile.click()
    });
    fFile.addEventListener("change", async () => {
      const file = fFile.files && fFile.files[0];
      if (!file) return;
      uploadBtn.disabled = true;
      uploadBtn.textContent = "Optimizing photo...";
      try {
        customImageData = await compressPortfolioImageFile(file);
        fImageUrl.value = "";
        const kb = Math.round((customImageData.length * 0.75) / 1024);
        imgStatus.textContent = "Photo / logo ready (" + kb + " KB). Tap Save below to publish live.";
        syncPreview();
      } catch (err) {
        showToast(err.message || "Could not process image.");
      } finally {
        uploadBtn.disabled = false;
        uploadBtn.textContent = customImageData ? "Change Project Photo / Logo from Gallery" : "Upload Hotel / Restaurant / Bar Photo or Logo";
      }
    });

    const clearImgBtn = el("button", {
      className: "btn btn-ghost btn-sm",
      type: "button",
      text: "Remove Photo",
      onClick: () => {
        customImageData = "";
        fImageUrl.value = "";
        fFile.value = "";
        uploadBtn.textContent = "Upload Hotel / Restaurant / Bar Photo or Logo";
        imgStatus.textContent = "Removed custom photo — using built-in cover theme.";
        syncPreview();
      }
    });

    const fPub = el("input", { type: "checkbox", checked: existing ? Boolean(existing.published) : true });

    const saveBtn = el("button", {
      className: "btn btn-gold",
      type: "button",
      text: "Save",
      onClick: async () => {
        modalErr.classList.add("hidden");
        const propertyName = fName.value.trim();
        const location = fLocation.value.trim();
        if (!propertyName) {
          modalErr.textContent = "Please enter the Property Name.";
          modalErr.classList.remove("hidden");
          return;
        }
        if (!isSafeServiceImageSource(customImageData)) {
          modalErr.textContent = "Image URL must start with https:// or be uploaded from your gallery.";
          modalErr.classList.remove("hidden");
          return;
        }

        const payload = {
          property_name: propertyName,
          location,
          category: fCategory.value.trim() || "Luxury Resort",
          filter_group: fFilter.value.trim() || "Pre-Opening",
          scale: fScale.value.trim(),
          summary: fSummary.value.trim(),
          outcomes: parseLinesToArray(fOutcomes.value),
          image_key: fImageKey.value || "palace_resort",
          image_url: customImageData || null,
          sort_order: Math.max(1, parseInt(fOrder.value, 10) || nextOrder),
          published: fPub.checked
        };
        if (!isEdit) {
          payload.slug =
            (propertyName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "project") +
            "-" +
            String(Date.now()).slice(-4);
        }

        saveBtn.disabled = true;
        saveBtn.textContent = "Saving...";
        try {
          await mutateTable(
            isEdit ? "PATCH" : "POST",
            isEdit ? "/rest/v1/portfolio_projects?id=eq." + encodeURIComponent(existing.id) : "/rest/v1/portfolio_projects",
            payload,
            {
              module: "PORTFOLIO_MANAGEMENT",
              action: isEdit ? "UPDATE" : "CREATE",
              targetId: isEdit ? existing.id : payload.slug,
              summary: (isEdit ? "Updated" : "Created") + " portfolio project: " + propertyName
            }
          );
          closeModal();
          showToast(isEdit ? "Portfolio project & photo saved live!" : "New portfolio project published live!");
          await refreshAllData(false);
        } catch (err) {
          modalErr.textContent = (err && err.message) || "Could not save portfolio project.";
          modalErr.classList.remove("hidden");
          saveBtn.disabled = false;
          saveBtn.textContent = "Save";
        }
      }
    });

    openModal(
      isEdit ? "Edit Portfolio Project" : "Add Portfolio Project",
      [
        modalErr,
        el("div", { className: "field", style: "padding:14px;border-radius:12px;border:1px solid rgba(212,175,122,0.28);background:rgba(15,18,16,0.55);" }, [
          el("label", { text: "Project Photo or Brand Logo (Hotel / Restaurant / Bar / Logo)" }),
          previewImg,
          fFile,
          uploadBtn,
          el("div", { style: "display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px;flex-wrap:wrap;" }, [
            imgStatus,
            clearImgBtn
          ])
        ]),
        buildFormField("Built-In Cover Photo Theme (Fallback)", fImageKey),
        buildFormField("Or Paste Custom HTTPS Photo / Logo URL", fImageUrl),
        buildFormField("Property Name *", fName),
        buildFormField("Location *", fLocation),
        buildFormField("Category", fCategory),
        buildFormField("Filter Group", fFilter),
        buildFormField("Scale", fScale),
        buildFormField("Summary", fSummary),
        buildFormField("Key Outcomes (one per line)", fOutcomes),
        buildFormField("Sort Order", fOrder),
        el("label", { className: "checkbox-row" }, [fPub, "Published"])
      ],
      [
        el("button", { className: "btn btn-ghost", type: "button", text: "Cancel", onClick: closeModal }),
        saveBtn
      ]
    );
  }

  // Generic CMS list renderer for Team, Pages
  function renderCmsTable(container, cfg) {
    const writable = canWrite(cfg.moduleId);
    const addBtn = writable
      ? el("button", { className: "btn btn-gold", type: "button", text: "+ " + cfg.addLabel, onClick: () => openGenericCmsModal(cfg, null) })
      : null;
    container.appendChild(renderModuleHeader(cfg.title, cfg.subtitle + " (" + cfg.items.length + ").", addBtn));
    const list = el("div", { className: "records-list" });
    if (!cfg.items.length) {
      list.appendChild(el("div", { className: "empty-state", text: "No records found." }));
    } else {
      cfg.items.forEach((item) => {
        const actions = [];
        if (writable) {
          actions.push(
            el("button", { className: "btn btn-outline btn-sm", type: "button", text: "Edit", onClick: () => openGenericCmsModal(cfg, item) }),
            el("button", {
              className: "btn btn-ghost btn-sm",
              type: "button",
              text: item.published ? "Unpublish" : "Publish",
              onClick: async () => {
                await mutateTable(
                  "PATCH",
                  "/rest/v1/" + cfg.table + "?id=eq." + encodeURIComponent(item.id),
                  { published: !item.published },
                  { module: cfg.auditModule, action: "UPDATE", targetId: item.id, summary: "Toggled publish on " + cfg.getTitle(item) }
                );
                showToast("Visibility updated.");
                await refreshAllData(false);
              }
            }),
            el("button", {
              className: "btn btn-danger btn-sm",
              type: "button",
              text: "Delete",
              onClick: () =>
                confirmDelete("Delete Record?", "Delete '" + cfg.getTitle(item) + "'?", async () => {
                  await mutateTable("DELETE", "/rest/v1/" + cfg.table + "?id=eq." + encodeURIComponent(item.id), null, {
                    module: cfg.auditModule,
                    action: "DELETE",
                    targetId: item.id,
                    summary: "Deleted " + cfg.getTitle(item)
                  });
                  showToast("Record deleted.");
                })
            })
          );
        }
        list.appendChild(
          el("div", { className: "record-card" }, [
            el("div", { className: "record-top" }, [
              pill(item.published ? "Published" : "Hidden", item.published ? "emerald" : "muted"),
              el("span", { className: "record-small", text: cfg.getBadge(item) || "" })
            ]),
            el("div", { className: "record-title", text: cfg.getTitle(item) }),
            el("div", { className: "record-meta", text: cfg.getBody(item) }),
            actions.length ? el("div", { className: "record-actions" }, actions) : null
          ])
        );
      });
    }
    container.appendChild(list);
  }

  function openGenericCmsModal(cfg, item) {
    const isEdit = Boolean(item && item.id);
    const controls = {};
    const bodyNodes = cfg.fields.map((f) => {
      const rawVal = (item && item[f.key] !== undefined && item[f.key] !== null) ? item[f.key] : (f.defaultValue ?? "");
      let input;
      if (f.type === "lines") {
        input = el("textarea", { rows: "4", placeholder: "Enter one item per line..." });
        input.value = Array.isArray(rawVal) ? arrayToLines(rawVal) : String(rawVal || "");
      } else if (f.type === "textarea") {
        input = el("textarea", { value: String(rawVal) });
      } else if (f.type === "number") {
        input = el("input", { type: "number", value: String(rawVal) });
      } else {
        input = el("input", { value: String(rawVal) });
      }
      controls[f.key] = { input, type: f.type };
      return buildFormField(f.label, input);
    });
    const fPub = el("input", { type: "checkbox", checked: item ? Boolean(item.published) : true });
    bodyNodes.push(el("label", { className: "checkbox-row" }, [fPub, "Published"]));

    openModal(
      isEdit ? "Edit " + cfg.singular : "Add " + cfg.singular,
      bodyNodes,
      [
        el("button", { className: "btn btn-ghost", type: "button", text: "Cancel", onClick: closeModal }),
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "Save",
          onClick: async () => {
            const payload = { published: fPub.checked };
            Object.entries(controls).forEach(([k, meta]) => {
              if (meta.type === "number") {
                payload[k] = parseInt(meta.input.value, 10) || 1;
              } else if (meta.type === "lines") {
                payload[k] = parseLinesToArray(meta.input.value);
              } else {
                payload[k] = meta.input.value.trim();
              }
            });
            if (!isEdit && cfg.onBeforeCreate) cfg.onBeforeCreate(payload);
            try {
              await mutateTable(
                isEdit ? "PATCH" : "POST",
                isEdit ? "/rest/v1/" + cfg.table + "?id=eq." + encodeURIComponent(item.id) : "/rest/v1/" + cfg.table,
                payload,
                { module: cfg.auditModule, action: isEdit ? "UPDATE" : "CREATE", targetId: isEdit ? item.id : "new", summary: "Saved " + cfg.singular }
              );
              closeModal();
              showToast(cfg.singular + " saved.");
              await refreshAllData(false);
            } catch (err) {
              showToast(err.message || "Save failed.");
            }
          }
        })
      ]
    );
  }

  function generateTempStaffPassword() {
    const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const lower = "abcdefghijkmnopqrstuvwxyz";
    const digits = "23456789";
    const symbols = "@#$%!";
    const all = upper + lower + digits + symbols;
    const randIndex = (max) => {
      if (window.crypto && typeof window.crypto.getRandomValues === "function") {
        const buf = new Uint32Array(1);
        window.crypto.getRandomValues(buf);
        return buf[0] % max;
      }
      return Math.floor(Math.random() * max);
    };
    const chars = [
      upper[randIndex(upper.length)],
      upper[randIndex(upper.length)],
      lower[randIndex(lower.length)],
      lower[randIndex(lower.length)],
      digits[randIndex(digits.length)],
      digits[randIndex(digits.length)],
      symbols[randIndex(symbols.length)]
    ];
    while (chars.length < 12) {
      chars.push(all[randIndex(all.length)]);
    }
    for (let i = chars.length - 1; i > 0; i--) {
      const j = randIndex(i + 1);
      const tmp = chars[i];
      chars[i] = chars[j];
      chars[j] = tmp;
    }
    return chars.join("");
  }

  function buildStaffLoginShareText({ displayName, email, password, roleLabel, mode }) {
    const portalUrl = "https://milahospitalityconsultant.in/admin-portal/";
    const greeting = "Hi " + (displayName || "Team") + ",";
    if (mode === "already_registered" || !password) {
      return (
        greeting +
        "\n\nYour MILA Hospitality Consultant Admin Portal access (" +
        roleLabel +
        ") is now approved!\n\n" +
        "Portal Link: " +
        portalUrl +
        "\nLogin Email: " +
        email +
        "\n\nSign in using your existing MILA password. If you don't remember your password, tap 'Forgot Password? Reset via Email OTP' on the login screen to set a new password and enter immediately."
      );
    }
    if (mode === "confirm_email") {
      return (
        greeting +
        "\n\nYour MILA Hospitality Consultant Admin Portal login (" +
        roleLabel +
        ") has been created!\n\n" +
        "Step 1: Open your inbox (" +
        email +
        ") and tap the verification link we just sent (check Spam if needed).\n" +
        "Step 2: Open the Admin Portal: " +
        portalUrl +
        "\nEmail: " +
        email +
        "\nTemporary Password: " +
        password +
        "\n\nAfter signing in, please tap 'Change Password' in the left menu to set your own private password."
      );
    }
    return (
      greeting +
      "\n\nYour MILA Hospitality Consultant Admin Portal login (" +
      roleLabel +
      ") is ready!\n\n" +
      "Portal Link: " +
      portalUrl +
      "\nEmail: " +
      email +
      "\nTemporary Password: " +
      password +
      "\n\nAfter signing in, please tap 'Change Password' in the left menu to set your own private password."
    );
  }

  function openStaffCredentialsHandoffModal(info) {
    const roleLabel = ROLE_LABELS[info.role] || info.role || "Staff";
    const shareMsg = buildStaffLoginShareText({
      displayName: info.displayName,
      email: info.email,
      password: info.password,
      roleLabel,
      mode: info.mode
    });

    let statusTone = "emerald";
    let statusBadge = "Login Ready Immediately";
    let statusNote =
      "The login account and Admin role invite are both active. Share the details below — they can sign in right away!";
    if (info.mode === "confirm_email") {
      statusTone = "gold";
      statusBadge = "1-Tap Email Confirmation Sent";
      statusNote =
        "The account & password were created! Ask " +
        (info.displayName || "your staff member") +
        " to tap the confirmation link in their email inbox (" +
        info.email +
        ") once, then sign in with the password below.";
    } else if (info.mode === "already_registered") {
      statusTone = "gold";
      statusBadge = "Existing Account Approved";
      statusNote =
        info.email +
        " already had a MILA account, so their Admin invite (" +
        roleLabel +
        ") is now active! They can sign in using their existing password or tap 'Forgot Password? Reset via Email OTP'.";
    }

    const msgBox = el("textarea", {
      rows: "8",
      readOnly: true,
      style:
        "width:100%;font-family:monospace;font-size:12.5px;line-height:1.5;background:#0e1210;color:#F5EFE4;border:1px solid rgba(212,175,122,0.35);border-radius:10px;padding:10px;"
    });
    msgBox.value = shareMsg;

    const copyBtn = el("button", {
      className: "btn btn-outline",
      type: "button",
      text: "Copy Login Message",
      onClick: async () => {
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(shareMsg);
          } else {
            msgBox.select();
            document.execCommand("copy");
          }
          copyBtn.textContent = "Copied!";
          showToast("Login details copied — paste in WhatsApp or Email.");
          setTimeout(() => {
            copyBtn.textContent = "Copy Login Message";
          }, 2200);
        } catch {
          showToast("Select and copy the message box above.");
        }
      }
    });

    const waBtn = el("button", {
      className: "btn btn-gold",
      type: "button",
      text: "Share on WhatsApp",
      onClick: () => {
        const waUrl = "https://wa.me/?text=" + encodeURIComponent(shareMsg);
        window.open(waUrl, "_blank", "noopener,noreferrer");
      }
    });

    openModal(
      "Staff Login Details Ready",
      [
        el("div", { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px;" }, [
          pill(statusBadge, statusTone),
          pill(roleLabel, "gold")
        ]),
        el("p", {
          style: "font-size:13px;line-height:1.5;color:#DFD5C0;margin:0 0 12px;",
          text: statusNote
        }),
        buildFormField("Ready-to-Send Login Message (shown once for security)", msgBox)
      ],
      [
        el("button", { className: "btn btn-ghost", type: "button", text: "Done", onClick: closeModal }),
        copyBtn,
        waBtn
      ]
    );
  }

  function renderAdmins(container) {
    const writable = canWrite("admins");
    const addBtn = writable
      ? el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "+ Create Staff Login / Invite",
          onClick: () => openInviteAdminModal(null)
        })
      : null;
    container.appendChild(
      renderModuleHeader(
        "Admin Users & Staff Logins",
        "Create staff login credentials, assign roles, or suspend access to the MILA Executive Console (" + state.data.admins.length + " active admins).",
        addBtn
      )
    );
    const list = el("div", { className: "records-list" });
    state.data.admins.forEach((adm) => {
      const actions = [];
      if (writable && adm.email !== state.admin.email) {
        actions.push(
          el("button", {
            className: "btn btn-outline btn-sm",
            type: "button",
            text: adm.active ? "Suspend Admin" : "Activate Admin",
            onClick: async () => {
              await mutateTable(
                "PATCH",
                "/rest/v1/admin_users?id=eq." + encodeURIComponent(adm.id),
                { active: !adm.active },
                { module: "ADMIN_USER_MANAGEMENT", action: "UPDATE_ROLE", targetId: adm.email, summary: "Set active=" + !adm.active + " for " + adm.email }
              );
              showToast("Admin status updated.");
              await refreshAllData(false);
            }
          })
        );
      }
      list.appendChild(
        el("div", { className: "record-card" }, [
          el("div", { className: "record-top" }, [
            pill(ROLE_LABELS[adm.role] || adm.role, "gold"),
            pill(adm.active ? "Active" : "Suspended", adm.active ? "emerald" : "alert")
          ]),
          el("div", { className: "record-title", text: adm.display_name || "MILA Staff" }),
          el("div", { className: "record-meta", text: adm.email || "" }),
          actions.length ? el("div", { className: "record-actions" }, actions) : null
        ])
      );
    });

    if (state.data.invites.length) {
      container.appendChild(list);
      container.appendChild(el("h3", { className: "serif", text: "Pending Staff Invites", style: "margin:20px 0 12px;" }));
      const invList = el("div", { className: "records-list" });
      state.data.invites.forEach((inv) => {
        invList.appendChild(
          el("div", { className: "record-card" }, [
            el("div", { className: "record-top" }, [pill(ROLE_LABELS[inv.role] || inv.role, "gold"), pill("Pending First Login", "muted")]),
            el("div", { className: "record-title", text: (inv.display_name || "Staff") + " — " + inv.email }),
            writable
              ? el("div", { className: "record-actions" }, [
                  el("button", {
                    className: "btn btn-gold btn-sm",
                    type: "button",
                    text: "Create / Setup Login",
                    onClick: () => openInviteAdminModal(inv)
                  }),
                  el("button", {
                    className: "btn btn-outline btn-sm",
                    type: "button",
                    text: "Share Link (WhatsApp)",
                    onClick: () => {
                      const msg = buildStaffLoginShareText({
                        displayName: inv.display_name || "Team",
                        email: inv.email,
                        password: "",
                        roleLabel: ROLE_LABELS[inv.role] || inv.role,
                        mode: "already_registered"
                      });
                      window.open("https://wa.me/?text=" + encodeURIComponent(msg), "_blank", "noopener,noreferrer");
                    }
                  }),
                  el("button", {
                    className: "btn btn-danger btn-sm",
                    type: "button",
                    text: "Revoke Invite",
                    onClick: () =>
                      confirmDelete("Revoke Staff Invite?", "Revoke invite for " + inv.email + "?", async () => {
                        await mutateTable("DELETE", "/rest/v1/admin_invites?id=eq." + encodeURIComponent(inv.id), null, {
                          module: "ADMIN_USER_MANAGEMENT",
                          action: "REVOKE_INVITE",
                          targetId: inv.email,
                          summary: "Revoked invite for " + inv.email
                        });
                        showToast("Invite revoked.");
                      })
                  })
                ])
              : null
          ])
        );
      });
      container.appendChild(invList);
    } else {
      container.appendChild(list);
    }
  }

  function openInviteAdminModal(prefill) {
    const fName = el("input", {
      placeholder: "e.g. Seemanta",
      value: (prefill && prefill.display_name) || ""
    });
    const fEmail = el("input", {
      type: "email",
      placeholder: "staff@milahospitality.in",
      value: (prefill && prefill.email) || ""
    });
    const fRole = buildSelect(Object.keys(ROLE_LABELS), (prefill && prefill.role) || "CONSULTANT");

    const fCreateAuth = el("input", { type: "checkbox", checked: true });
    const fPassword = el("input", {
      type: "text",
      placeholder: "Min 8 characters (e.g. Mila@2026#9)",
      value: generateTempStaffPassword(),
      autocomplete: "new-password"
    });
    const genBtn = el("button", {
      className: "btn btn-outline btn-sm",
      type: "button",
      text: "Generate New Password",
      onClick: () => {
        fPassword.value = generateTempStaffPassword();
      }
    });

    const passwordRow = el("div", { style: "display:flex;flex-direction:column;gap:8px;" }, [
      fPassword,
      el("div", { style: "display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;" }, [
        el("span", { style: "font-size:11.5px;color:#B8AF9E;", text: "Give this temporary password to your staff — they can change it after login." }),
        genBtn
      ])
    ]);

    const passwordFieldWrap = buildFormField("Temporary Login Password *", passwordRow);
    const toggleCreateRow = el(
      "label",
      { style: "display:flex;align-items:center;gap:8px;font-size:13px;color:#F3E5C8;cursor:pointer;margin:4px 0 6px;" },
      [fCreateAuth, "Create login email & password automatically (recommended for new staff)"]
    );
    fCreateAuth.addEventListener("change", () => {
      passwordFieldWrap.style.display = fCreateAuth.checked ? "" : "none";
    });

    const modalErr = el("div", { className: "error-box hidden" });
    const saveBtn = el("button", {
      className: "btn btn-gold",
      type: "button",
      text: "Create Login & Save Access",
      onClick: async () => {
        modalErr.classList.add("hidden");
        const displayName = fName.value.trim() || "MILA Staff";
        const email = fEmail.value.trim().toLowerCase();
        const role = fRole.value;
        const shouldCreateLogin = fCreateAuth.checked;
        const tempPassword = fPassword.value.trim();

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          modalErr.textContent = "Enter a valid staff email address.";
          modalErr.classList.remove("hidden");
          return;
        }
        if (shouldCreateLogin && tempPassword.length < 8) {
          modalErr.textContent = "Temporary password must be at least 8 characters long.";
          modalErr.classList.remove("hidden");
          return;
        }

        saveBtn.disabled = true;
        saveBtn.textContent = shouldCreateLogin ? "Creating Staff Login..." : "Saving Invite...";
        try {
          // 1. Always save/approve the staff role invite first (Super Admin authenticated)
          await mutateTable(
            "POST",
            "/rest/v1/admin_invites?on_conflict=email",
            {
              email,
              display_name: displayName,
              role,
              active: true,
              created_by: state.admin.uid || undefined
            },
            {
              module: "ADMIN_USER_MANAGEMENT",
              action: "INVITE",
              targetId: email,
              summary: "Saved staff login/invite for " + email + " as " + role,
              prefer: "resolution=merge-duplicates,return=minimal"
            }
          );

          let mode = "already_registered";
          if (shouldCreateLogin) {
            // 2. Create Supabase Auth login using public anon key only (preserves Super Admin session)
            const signupRes = await fetch(state.supabaseUrl + "/auth/v1/signup", {
              method: "POST",
              headers: {
                apikey: state.supabaseAnonKey,
                "Content-Type": "application/json"
              },
              body: JSON.stringify({
                email,
                password: tempPassword,
                data: {
                  full_name: displayName,
                  display_name: displayName
                }
              })
            });
            const signupJson = await signupRes.json().catch(() => null);
            const errMsg =
              (signupJson && (signupJson.error_description || signupJson.msg || signupJson.message)) || "";

            if (!signupRes.ok) {
              if (/already registered|already exists|user_already_exists/i.test(errMsg)) {
                mode = "already_registered";
              } else {
                throw new Error(errMsg || "Invite was saved, but creating the login failed.");
              }
            } else {
              const userObj = (signupJson && (signupJson.user || signupJson)) || null;
              const identities = userObj && Array.isArray(userObj.identities) ? userObj.identities : null;
              if (signupJson && signupJson.access_token) {
                mode = "instant";
              } else if (identities && identities.length === 0) {
                // Supabase obfuscated duplicate-email response when confirm-email is enabled
                mode = "already_registered";
              } else {
                mode = "confirm_email";
              }
            }
          }

          closeModal();
          await refreshAllData(false);
          openStaffCredentialsHandoffModal({
            displayName,
            email,
            password: shouldCreateLogin && mode !== "already_registered" ? tempPassword : "",
            role,
            mode
          });
        } catch (err) {
          modalErr.textContent = (err && err.message) || "Could not create staff login.";
          modalErr.classList.remove("hidden");
        } finally {
          saveBtn.disabled = false;
          saveBtn.textContent = "Create Login & Save Access";
        }
      }
    });

    openModal(
      prefill ? "Setup Login for " + (prefill.display_name || prefill.email) : "Create MILA Staff Login & Access",
      [
        modalErr,
        buildFormField("Staff Full Name *", fName),
        buildFormField("Staff Email *", fEmail),
        buildFormField("Dashboard Role *", fRole),
        toggleCreateRow,
        passwordFieldWrap
      ],
      [
        el("button", { className: "btn btn-ghost", type: "button", text: "Cancel", onClick: closeModal }),
        saveBtn
      ]
    );
  }

  function renderSettings(container) {
    const writable = canWrite("settings");
    const s = state.data.settings || {
      maintenance_mode: false,
      allow_client_registrations: true,
      allow_candidate_registrations: true,
      require_cv_for_applications: false,
      default_enquiry_sla_hours: 24,
      support_email: "info@milahospitalityconsultant.in",
      office_regions: "Mumbai • New Delhi NCR • Bengaluru • Rajasthan & Goa"
    };
    container.appendChild(renderModuleHeader("Platform Settings", "Global operational switches for MILA Hospitality."));

    // Load existing public status & festival config from website_content
    const existingStatusRow = (state.data.pages || []).find(
      (p) => String(p.page_key || "").toLowerCase() === "platform_status_config"
    );
    let existingStatusJson = {};
    if (existingStatusRow && typeof existingStatusRow.body_copy === "string") {
      try {
        existingStatusJson = JSON.parse(existingStatusRow.body_copy) || {};
      } catch (_) {}
    }

    const fMaint = el("input", { type: "checkbox", checked: Boolean(s.maintenance_mode), disabled: !writable });
    const fClientReg = el("input", { type: "checkbox", checked: Boolean(s.allow_client_registrations), disabled: !writable });
    const fCandReg = el("input", { type: "checkbox", checked: Boolean(s.allow_candidate_registrations), disabled: !writable });
    const fReqCv = el("input", { type: "checkbox", checked: Boolean(s.require_cv_for_applications), disabled: !writable });
    const fSla = el("input", { type: "number", value: String(s.default_enquiry_sla_hours ?? 24), disabled: !writable });
    const fEmail = el("input", { value: s.support_email || "", disabled: !writable });
    const fRegions = el("input", { value: s.office_regions || "", disabled: !writable });

    const fFestivalMode = el("select", { disabled: !writable }, [
      el("option", { value: "AUTO", text: "Automatic by Calendar (Diwali, Christmas & New Year)" }),
      el("option", { value: "OFF", text: "Off (Standard MILA Luxury Theme Only)" }),
      el("option", { value: "CHRISTMAS", text: "Force / Preview Christmas Theme Now" }),
      el("option", { value: "NEW_YEAR", text: "Force / Preview New Year Theme Now" }),
      el("option", { value: "DIWALI", text: "Force / Preview Diwali Theme Now" })
    ]);
    fFestivalMode.value = String(existingStatusJson.festival_mode || "AUTO").toUpperCase();
    const fFestivalHeadline = el("input", {
      value: existingStatusJson.festival_custom_headline || "",
      placeholder: "Optional custom greeting title (leave blank for automatic luxury greeting)",
      disabled: !writable
    });
    const fFestivalMessage = el("textarea", {
      value: existingStatusJson.festival_custom_message || "",
      placeholder: "Optional custom festive message (leave blank for automatic luxury greeting)",
      disabled: !writable
    });

    const syncPublicStatusConfig = async () => {
      await apiFetch("/rest/v1/website_content?on_conflict=page_key", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({
          page_key: "platform_status_config",
          page_title: "Platform Status Config",
          eyebrow: fMaint.checked ? "MAINTENANCE" : "LIVE",
          headline: fMaint.checked ? "Scheduled Maintenance" : "Operational",
          subheadline: fEmail.value.trim(),
          body_copy: JSON.stringify({
            maintenance_mode: fMaint.checked,
            allow_client_registrations: fClientReg.checked,
            allow_candidate_registrations: fCandReg.checked,
            support_email: fEmail.value.trim(),
            office_regions: fRegions.value.trim(),
            festival_mode: fFestivalMode.value || "AUTO",
            festival_custom_headline: fFestivalHeadline.value.trim(),
            festival_custom_message: fFestivalMessage.value.trim()
          }),
          hero_image_key: "hero_hotel",
          cta_label: "Refresh",
          published: true
        })
      });
    };

    const card = el("div", { className: "record-card" }, [
      el("label", { className: "checkbox-row" }, [fMaint, "Maintenance Mode"]),
      el("label", { className: "checkbox-row" }, [fClientReg, "Allow Client Registrations"]),
      el("label", { className: "checkbox-row" }, [fCandReg, "Allow Candidate Registrations"]),
      el("label", { className: "checkbox-row" }, [fReqCv, "Require CV for Job Applications"]),
      buildFormField("Default Enquiry SLA (Hours)", fSla),
      buildFormField("Support Email", fEmail),
      buildFormField("Office Regions", fRegions),
      writable
        ? el("button", {
            className: "btn btn-gold",
            type: "button",
            text: "Save Platform Settings",
            onClick: async () => {
              try {
                await mutateTable(
                  "PATCH",
                  "/rest/v1/platform_settings?id=eq.platform",
                  {
                    maintenance_mode: fMaint.checked,
                    allow_client_registrations: fClientReg.checked,
                    allow_candidate_registrations: fCandReg.checked,
                    require_cv_for_applications: fReqCv.checked,
                    default_enquiry_sla_hours: Math.max(1, Math.min(168, parseInt(fSla.value, 10) || 24)),
                    support_email: fEmail.value.trim(),
                    office_regions: fRegions.value.trim()
                  },
                  { module: "SETTINGS", action: "UPDATE", targetId: "platform", summary: "Updated platform settings" }
                );
                // Mirror public-safe maintenance, registration, and festival theme flags into website_content
                try {
                  await syncPublicStatusConfig();
                } catch (_) {}
                showToast("Platform settings saved.");
                await refreshAllData(false);
              } catch (err) {
                showToast(err.message || "Failed to save settings.");
              }
            }
          })
        : null
    ]);
    container.appendChild(card);

    const festivalCard = el("div", { className: "record-card" }, [
      el("div", { className: "record-title", text: "Automatic Festival Themes (Diwali, Christmas & New Year)" }),
      el("div", {
        className: "record-body",
        text: "Automatically activates luxury festive greetings and subtle animations on Android, iPhone, and Website during Diwali (2026–2035), Christmas (Dec 20–26), and New Year (Dec 27–Jan 5) in IST. Use override below to preview or pause anytime."
      }),
      buildFormField("Festival Theme Mode", fFestivalMode),
      buildFormField("Custom Festive Headline (Optional)", fFestivalHeadline),
      buildFormField("Custom Festive Message (Optional)", fFestivalMessage),
      writable
        ? el("button", {
            className: "btn btn-gold",
            type: "button",
            text: "Save Festival Theme Settings",
            onClick: async () => {
              try {
                await syncPublicStatusConfig();
                await logAudit("SETTINGS", "UPDATE_FESTIVAL_THEME", "platform_status_config", `Set festival theme mode to ${fFestivalMode.value}`);
                showToast("Festival theme settings saved live across Android, iPhone & Website!");
                await refreshAllData(false);
              } catch (err) {
                showToast(err.message || "Could not save festival theme settings.");
              }
            }
          })
        : null
    ]);
    container.appendChild(festivalCard);

    if (writable) {
      const migrateBtn = el("button", {
        className: "btn btn-outline",
        type: "button",
        text: "Optimize Legacy Images to Cloud Storage",
        onClick: async () => {
          migrateBtn.disabled = true;
          migrateBtn.textContent = "Optimizing...";
          try {
            const uploadDataUrlToCmsBucket = async (folder, dataUrl) => {
              if (!dataUrl || typeof dataUrl !== "string" || !dataUrl.toLowerCase().startsWith("data:image/")) {
                return null;
              }
              const comma = dataUrl.indexOf(",");
              if (comma <= 0) return null;
              const header = dataUrl.slice(0, comma).toLowerCase();
              const mime = header.includes("image/png")
                ? "image/png"
                : header.includes("image/webp")
                  ? "image/webp"
                  : "image/jpeg";
              const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
              const binStr = atob(dataUrl.slice(comma + 1));
              const bytes = new Uint8Array(binStr.length);
              for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
              const blob = new Blob([bytes], { type: mime });
              const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
              const uploadRes = await fetch(`${state.supabaseUrl}/storage/v1/object/cms-media/${fileName}`, {
                method: "POST",
                headers: {
                  apikey: state.supabaseAnonKey,
                  Authorization: `Bearer ${state.token}`,
                  "Content-Type": mime,
                  "x-upsert": "true"
                },
                body: blob
              });
              if (!uploadRes.ok) return null;
              return `${state.supabaseUrl}/storage/v1/object/public/cms-media/${fileName}`;
            };

            let migrated = 0;
            const targets = [
              { table: "portfolio_projects", field: "image_url", folder: "portfolio", rows: state.data.portfolio || [] },
              { table: "services", field: "image_url", folder: "services", rows: state.data.services || [] },
              { table: "team_members", field: "image_url", folder: "team", rows: state.data.team || [] },
              { table: "website_content", field: "hero_image_url", folder: "pages", rows: state.data.pages || [] }
            ];
            for (const t of targets) {
              for (const row of t.rows) {
                const rawVal = row && row[t.field];
                if (typeof rawVal === "string" && rawVal.toLowerCase().startsWith("data:image/") && row.id) {
                  const publicUrl = await uploadDataUrlToCmsBucket(t.folder, rawVal);
                  if (publicUrl) {
                    await apiFetch(`/rest/v1/${t.table}?id=eq.${encodeURIComponent(row.id)}`, {
                      method: "PATCH",
                      headers: { Prefer: "return=minimal" },
                      body: JSON.stringify({ [t.field]: publicUrl })
                    });
                    migrated++;
                  }
                }
              }
            }
            if (migrated > 0) {
              showToast(`Optimized ${migrated} legacy image(s) to cloud storage.`);
              state.lastPortfolioFetchAt = 0;
              await refreshAllData(false);
            } else {
              showToast("All portfolio and CMS images are already optimized.");
            }
          } catch (err) {
            showToast(err.message || "Media optimization failed.");
          } finally {
            migrateBtn.disabled = false;
            migrateBtn.textContent = "Optimize Legacy Images to Cloud Storage";
          }
        }
      });
      const optCard = el("div", { className: "card", style: { marginTop: "16px" } }, [
        el("h3", { text: "Cloud Media & Egress Optimization", style: { marginBottom: "6px" } }),
        el("p", {
          text: "Moves older embedded Base64 images in Portfolio, Services, Team, and Site Pages into your cms-media Storage bucket to keep database bandwidth low.",
          style: { color: "var(--text-muted)", marginBottom: "12px", fontSize: "13px" }
        }),
        migrateBtn
      ]);
      container.appendChild(optCard);
    }
  }

  function renderLogs(container) {
    container.appendChild(renderModuleHeader("Activity Audit Logs", "Immutable record of every admin mutation and CV download (" + state.data.logs.length + ")."));
    const list = el("div", { className: "records-list" });
    if (!state.data.logs.length) {
      list.appendChild(el("div", { className: "empty-state", text: "No audit logs yet." }));
    } else {
      state.data.logs.forEach((log) => {
        list.appendChild(
          el("div", { className: "record-card" }, [
            el("div", { className: "record-top" }, [
              pill(log.module || "ADMIN", "gold"),
              pill(log.action || "EVENT", "muted")
            ]),
            el("div", { className: "record-title", text: log.summary || "" }),
            el("div", { className: "record-small", text: (log.actor_email || "") + " (" + (log.actor_role || "") + ") • Target: " + (log.target_id || "") })
          ])
        );
      });
    }
    container.appendChild(list);
  }

  // =========================================================================
  // TOP HOME BANNER & POPUP ALERTS (DESIGNER + IMAGE UPLOADER)
  // Stored cleanly in public.website_content with page_key prefix "banner_"
  // =========================================================================

  const BANNER_TAG_PRESETS = [
    "NEW OPENING ALERT",
    "UPCOMING PROJECT",
    "FEATURED AD",
    "SPECIAL ANNOUNCEMENT",
    "URGENT HIRING",
    "EXCLUSIVE OFFER"
  ];

  const BANNER_THEMES = [
    { key: "gold", label: "Champagne Gold (Luxury)", accent: "#D4AF7A", bg: "linear-gradient(135deg, #2B2418, #141715)" },
    { key: "emerald", label: "Emerald Launch", accent: "#4CAF7D", bg: "linear-gradient(135deg, #122720, #111614)" },
    { key: "obsidian", label: "Royal Obsidian", accent: "#E3C796", bg: "linear-gradient(135deg, #1E2228, #0E1110)" },
    { key: "terracotta", label: "Terracotta Spotlight", accent: "#D97B66", bg: "linear-gradient(135deg, #2C1B17, #151312)" }
  ];

  const BANNER_ACTIONS = [
    { key: "contact_us", label: "Open Service Enquiry Form" },
    { key: "our_services", label: "Go to Our Services" },
    { key: "careers", label: "Go to Careers / Jobs" },
    { key: "our_portfolio", label: "Go to Our Portfolio" },
    { key: "popup_only", label: "Show Popup Details Only" }
  ];

  function isPromoBannerRow(row) {
    return Boolean(row && String(row.page_key || "").toLowerCase().startsWith("banner_"));
  }

  function isContactDetailsRow(row) {
    return Boolean(row && String(row.page_key || "").toLowerCase() === "contact_details");
  }

  function isHomeHeroRow(row) {
    return Boolean(row && String(row.page_key || "").toLowerCase() === "home_hero");
  }

  function isDivisionConfigRow(row) {
    return Boolean(row && String(row.page_key || "").toLowerCase() === "divisions_config");
  }

  function isDivisionRow(row) {
    return Boolean(row && String(row.page_key || "").toLowerCase().startsWith("division_"));
  }

  function isTrackRecordConfigRow(row) {
    return Boolean(row && String(row.page_key || "").toLowerCase() === "track_record_config");
  }

  function isTrackMetricRow(row) {
    return Boolean(row && String(row.page_key || "").toLowerCase().startsWith("track_metric_"));
  }

  function isHomeBlockRow(row) {
    return Boolean(row && String(row.page_key || "").toLowerCase().startsWith("home_block_"));
  }

  function isCustomHomeSectionRow(row) {
    return Boolean(row && String(row.page_key || "").toLowerCase().startsWith("home_custom_"));
  }

  function isInnerPageConfigRow(row) {
    return Boolean(row && String(row.page_key || "").toLowerCase().startsWith("page_cfg_"));
  }

  const FRONTEND_ROUTE_OPTIONS = [
    { value: "our_services", label: "Our Services" },
    { value: "careers", label: "Careers & Recruitment" },
    { value: "our_expertise", label: "Our Expertise & Academy" },
    { value: "our_portfolio", label: "Our Portfolio" },
    { value: "contact_us", label: "Contact Us" },
    { value: "about_us", label: "About Us" },
    { value: "industries_we_serve", label: "Industries We Serve" }
  ];

  const BUILTIN_FRONTEND_BLOCKS = [
    {
      key: "home_block_intro",
      label: "Company Introduction Card",
      desc: "About MILA welcome box right below the Hero banner",
      hasSubtitle: false,
      hasBody: true,
      hasCta: true,
      hasRoute: true,
      defaults: {
        eyebrow: "MILA HOSPITALITY CONSULTANT",
        headline: "International Consulting Standards Tailored for Indian Hospitality",
        subheadline: "",
        body_copy: "Built on 15+ years of operational leadership, MILA partners with hotel owners, heritage palace trusts, restaurateurs, and hospitality leaders across three focused divisions: MILA Consultancy, MILA Talent, and MILA Academy & Expertise.",
        cta_label: "Discover About Us",
        hero_image_key: "about_us"
      }
    },
    {
      key: "home_block_mixology",
      label: "Featured Mixology & Beverage Spotlight",
      desc: "Large visual highlight card featuring bar & mixology expertise",
      hasSubtitle: false,
      hasBody: true,
      hasCta: true,
      hasRoute: true,
      defaults: {
        eyebrow: "AWARD-WINNING THREE-TIME CHAMPION MIXOLOGIST",
        headline: "Specialist Mixology & Beverage Lab",
        subheadline: "",
        body_copy: "Bespoke cocktail programs, ergonomic speed-bar engineering, zero-waste botanical prep workflows, and hands-on bar-team mastery.",
        cta_label: "Explore MILA Academy & Expertise",
        hero_image_key: "our_expertise"
      }
    },
    {
      key: "home_block_careers",
      label: "Careers & Recruitment Home Section",
      desc: "Headline, subtitle & primary CTA for the recruitment showcase on Home",
      hasSubtitle: true,
      hasBody: false,
      hasCta: true,
      hasRoute: true,
      defaults: {
        eyebrow: "MILA Talent • Recruitment",
        headline: "Hospitality Executive Search & Careers",
        subheadline: "Connecting properties with vetted General Managers, Executive Chefs, Mixologists, and pre-opening hospitality teams.",
        body_copy: "",
        cta_label: "I AM LOOKING FOR A JOB",
        hero_image_key: "careers"
      }
    },
    {
      key: "home_block_portfolio",
      label: "Portfolio Highlights Home Section",
      desc: "Headline, subtitle & button above the Portfolio carousel on Home",
      hasSubtitle: true,
      hasBody: false,
      hasCta: true,
      hasRoute: true,
      defaults: {
        eyebrow: "Our Portfolio",
        headline: "Pre-Opening & Culinary Highlights",
        subheadline: "Tap any highlight to inspect operational scope or browse our full portfolio.",
        body_copy: "",
        cta_label: "View Full Portfolio",
        hero_image_key: "our_portfolio"
      }
    },
    {
      key: "home_block_reviews",
      label: "Voices of Trust (Reviews) Section",
      desc: "Headline, subtitle & review button above client reviews on Home",
      hasSubtitle: true,
      hasBody: false,
      hasCta: true,
      hasRoute: false,
      defaults: {
        eyebrow: "Partner Perspectives",
        headline: "Voices of Trust",
        subheadline: "Feedback from hospitality owners and operations leaders across our India engagements.",
        body_copy: "",
        cta_label: "Write a Review",
        hero_image_key: "contact_us"
      }
    },
    {
      key: "home_block_contact",
      label: "Contact & Regional Coverage Card",
      desc: "Bottom contact heading & India regions coverage line on Home",
      hasSubtitle: false,
      hasBody: true,
      bodyLabel: "Regions Covered Line",
      hasCta: true,
      hasRoute: true,
      defaults: {
        eyebrow: "CONTACT & REGIONAL COVERAGE",
        headline: "Partner With MILA Across India",
        subheadline: "",
        body_copy: "Mumbai & West • New Delhi NCR • Bengaluru & South • Rajasthan & Goa",
        cta_label: "Contact Us",
        hero_image_key: "contact_us"
      }
    },
    {
      key: "home_block_quick_nav",
      label: "All Pages Quick Chips Bar",
      desc: "Horizontal quick-navigation chip bar below the Hero banner",
      hasSubtitle: false,
      hasBody: false,
      hasCta: false,
      hasRoute: false,
      defaults: {
        eyebrow: "ALL PAGES",
        headline: "Quick Page Shortcuts",
        subheadline: "",
        body_copy: "",
        cta_label: "SHOW_BLOCK",
        hero_image_key: "our_services"
      }
    }
  ];

  function renderFrontEndBuilder(container) {
    const writable = canWrite("frontend_builder");
    const allPages = state.data.pages || [];
    const blockByKey = {};
    allPages.filter(isHomeBlockRow).forEach((r) => {
      blockByKey[String(r.page_key || "").toLowerCase()] = r;
    });
    const customRows = allPages
      .filter(isCustomHomeSectionRow)
      .sort((a, b) => String(a.eyebrow || "99").trim().padStart(3, "0").localeCompare(String(b.eyebrow || "99").trim().padStart(3, "0")));

    function openCustomSectionModal(existing) {
      const isEdit = Boolean(existing);
      const nextOrder = String(customRows.length + 1).padStart(2, "0");
      const orderInput = el("input", { type: "text", value: existing ? String(existing.eyebrow || nextOrder).trim() : nextOrder, placeholder: "01" });
      const eyebrowInput = el("input", { type: "text", value: existing ? String(existing.page_title || "").trim() : "", placeholder: "e.g. NEW OFFERING / SPECIAL FEATURE" });
      const titleInput = el("input", { type: "text", value: existing ? String(existing.headline || "").trim() : "", placeholder: "e.g. MILA Luxury Events & Banquets" });
      const taglineInput = el("input", { type: "text", value: existing ? String(existing.subheadline || "").trim() : "", placeholder: "e.g. End-to-End Destination Hospitality & Curation" });
      const bodyInput = el("textarea", {
        value: existing ? String(existing.body_copy || "") : "",
        placeholder: "Write your paragraph here.\nTip: Start lines with '- ' for gold checkmark bullet points, e.g.\n- Luxury venue setup & SOPs\n- Dedicated F&B & mixology brigade"
      });
      const ctaInput = el("input", { type: "text", value: existing ? String(existing.cta_label || "").trim() : "", placeholder: "e.g. Enquire Now (leave blank for no button)" });
      const routeSelect = el("select");
      FRONTEND_ROUTE_OPTIONS.forEach((opt) => {
        const o = el("option", { value: opt.value, text: opt.label });
        if ((existing ? String(existing.hero_image_key || "contact_us").trim() : "contact_us") === opt.value) o.selected = true;
        routeSelect.appendChild(o);
      });
      const pubCheck = el("input", { type: "checkbox", checked: existing ? existing.published !== false : true });

      const saveBtn = el("button", {
        type: "button",
        className: "btn btn-gold",
        text: isEdit ? "Save Section Live" : "Add Section Live",
        onClick: async () => {
          const title = titleInput.value.trim();
          const order = orderInput.value.trim() || nextOrder;
          if (!title) {
            showToast("Please enter a Section Headline / Title.");
            return;
          }
          saveBtn.disabled = true;
          saveBtn.textContent = "Saving...";
          try {
            const payload = {
              eyebrow: order,
              page_title: eyebrowInput.value.trim() || "FEATURED SECTION",
              headline: title,
              subheadline: taglineInput.value.trim(),
              body_copy: bodyInput.value.trim(),
              cta_label: ctaInput.value.trim(),
              hero_image_key: routeSelect.value || "contact_us",
              published: Boolean(pubCheck.checked)
            };
            if (isEdit && existing.id) {
              await mutateTable(
                "PATCH",
                "/rest/v1/website_content?id=eq." + encodeURIComponent(existing.id),
                payload,
                { module: "WEBSITE_CONTENT_MANAGEMENT", action: "UPDATE", targetId: existing.id, summary: "Updated custom Home section: " + title }
              );
            } else {
              const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 24) || "section";
              payload.page_key = "home_custom_" + slug + "_" + Date.now();
              await mutateTable(
                "POST",
                "/rest/v1/website_content",
                payload,
                { module: "WEBSITE_CONTENT_MANAGEMENT", action: "CREATE", targetId: payload.page_key, summary: "Created custom Home section: " + title }
              );
            }
            closeModal();
            showToast(isEdit ? "Custom section updated live!" : "New custom section added live to Home!");
            await refreshAllData(false);
          } catch (err) {
            showToast(err.message || "Could not save custom section.");
          } finally {
            saveBtn.disabled = false;
            saveBtn.textContent = isEdit ? "Save Section Live" : "Add Section Live";
          }
        }
      });

      openModal(
        isEdit ? "Edit Custom Front-End Section" : "Add Custom Front-End Section",
        [
          el("div", { className: "field" }, [el("label", { text: "Sort Order (e.g. 01, 02, 03) *" }), orderInput]),
          el("div", { className: "field" }, [el("label", { text: "Top Gold Eyebrow Label" }), eyebrowInput]),
          el("div", { className: "field" }, [el("label", { text: "Main Headline / Title *" }), titleInput]),
          el("div", { className: "field" }, [el("label", { text: "Gold Tagline (optional)" }), taglineInput]),
          el("div", { className: "field" }, [el("label", { text: "Description & Bullet Points (prefix bullets with '- ')" }), bodyInput]),
          el("div", { className: "field" }, [el("label", { text: "Action Button Label (optional)" }), ctaInput]),
          el("div", { className: "field" }, [el("label", { text: "Opens Page When Tapped" }), routeSelect]),
          el("label", { className: "checkbox-row" }, [pubCheck, el("span", { text: "Visible on MILA Android & iPhone Home screen" })])
        ],
        [
          el("button", { type: "button", className: "btn btn-ghost", text: "Cancel", onClick: closeModal }),
          saveBtn
        ]
      );
    }

    async function moveCustomSection(index, delta) {
      const targetIndex = index + delta;
      if (targetIndex < 0 || targetIndex >= customRows.length) return;
      const reordered = customRows.slice();
      const tmp = reordered[index];
      reordered[index] = reordered[targetIndex];
      reordered[targetIndex] = tmp;
      try {
        for (let i = 0; i < reordered.length; i++) {
          const newOrder = String(i + 1).padStart(2, "0");
          await mutateTable(
            "PATCH",
            "/rest/v1/website_content?id=eq." + encodeURIComponent(reordered[i].id),
            { eyebrow: newOrder },
            { module: "WEBSITE_CONTENT_MANAGEMENT", action: "UPDATE", targetId: reordered[i].id, summary: "Reordered custom Home section to #" + newOrder }
          );
        }
        showToast("Custom section order updated live!");
        await refreshAllData(false);
      } catch (err) {
        showToast(err.message || "Could not reorder sections.");
      }
    }

    function openBuiltinBlockEditor(spec, row) {
      const current = {
        eyebrow: row ? String(row.eyebrow || "").trim() : spec.defaults.eyebrow,
        headline: row ? String(row.headline || "").trim() : spec.defaults.headline,
        subheadline: row ? String(row.subheadline || "").trim() : spec.defaults.subheadline,
        body_copy: row ? String(row.body_copy || "").trim() : spec.defaults.body_copy,
        cta_label: row && String(row.cta_label || "").trim().toUpperCase() !== "HIDE_BLOCK"
          ? String(row.cta_label || "").trim()
          : spec.defaults.cta_label,
        hero_image_key: row ? String(row.hero_image_key || spec.defaults.hero_image_key).trim() : spec.defaults.hero_image_key,
        visible: !row || (String(row.cta_label || "").trim().toUpperCase() !== "HIDE_BLOCK" && row.published !== false)
      };

      const eyebrowInput = el("input", { type: "text", value: current.eyebrow, placeholder: spec.defaults.eyebrow });
      const headlineInput = el("input", { type: "text", value: current.headline, placeholder: spec.defaults.headline });
      const subInput = el("textarea", { value: current.subheadline, placeholder: spec.defaults.subheadline });
      const bodyInput = el("textarea", { value: current.body_copy, placeholder: spec.defaults.body_copy });
      const ctaInput = el("input", { type: "text", value: current.cta_label, placeholder: spec.defaults.cta_label });
      const routeSelect = el("select");
      FRONTEND_ROUTE_OPTIONS.forEach((opt) => {
        const o = el("option", { value: opt.value, text: opt.label });
        if (current.hero_image_key === opt.value) o.selected = true;
        routeSelect.appendChild(o);
      });
      const visibleCheck = el("input", { type: "checkbox", checked: current.visible });

      const fields = [
        el("div", { className: "field" }, [el("label", { text: "Top Eyebrow Label" }), eyebrowInput])
      ];
      if (spec.key !== "home_block_quick_nav") {
        fields.push(el("div", { className: "field" }, [el("label", { text: "Main Headline" }), headlineInput]));
      }
      if (spec.hasSubtitle) {
        fields.push(el("div", { className: "field" }, [el("label", { text: "Section Subtitle" }), subInput]));
      }
      if (spec.hasBody) {
        fields.push(el("div", { className: "field" }, [el("label", { text: spec.bodyLabel || "Description / Body Copy" }), bodyInput]));
      }
      if (spec.hasCta) {
        fields.push(el("div", { className: "field" }, [el("label", { text: "Button Label" }), ctaInput]));
      }
      if (spec.hasRoute) {
        fields.push(el("div", { className: "field" }, [el("label", { text: "Opens Page When Tapped" }), routeSelect]));
      }
      fields.push(el("label", { className: "checkbox-row" }, [visibleCheck, el("span", { text: "Show this section on the Home screen" })]));

      const saveBtn = el("button", {
        type: "button",
        className: "btn btn-gold",
        text: "Save Changes Live",
        onClick: async () => {
          saveBtn.disabled = true;
          saveBtn.textContent = "Saving...";
          try {
            const isVis = Boolean(visibleCheck.checked);
            const payload = {
              page_key: spec.key,
              page_title: spec.label,
              eyebrow: eyebrowInput.value.trim(),
              headline: spec.key === "home_block_quick_nav" ? spec.defaults.headline : headlineInput.value.trim(),
              subheadline: spec.hasSubtitle ? subInput.value.trim() : "",
              body_copy: spec.hasBody ? bodyInput.value.trim() : "",
              cta_label: isVis ? (spec.hasCta ? ctaInput.value.trim() : "SHOW_BLOCK") : "HIDE_BLOCK",
              hero_image_key: spec.hasRoute ? (routeSelect.value || spec.defaults.hero_image_key) : spec.defaults.hero_image_key,
              published: true
            };
            if (row && row.id) {
              await mutateTable(
                "PATCH",
                "/rest/v1/website_content?id=eq." + encodeURIComponent(row.id),
                payload,
                { module: "WEBSITE_CONTENT_MANAGEMENT", action: "UPDATE", targetId: row.id, summary: "Updated front-end section: " + spec.label }
              );
            } else {
              await mutateTable(
                "POST",
                "/rest/v1/website_content",
                payload,
                { module: "WEBSITE_CONTENT_MANAGEMENT", action: "CREATE", targetId: spec.key, summary: "Customized front-end section: " + spec.label }
              );
            }
            closeModal();
            showToast(spec.label + " updated live!");
            await refreshAllData(false);
          } catch (err) {
            showToast(err.message || "Could not save section.");
          } finally {
            saveBtn.disabled = false;
            saveBtn.textContent = "Save Changes Live";
          }
        }
      });

      openModal("Edit: " + spec.label, fields, [
        el("button", { type: "button", className: "btn btn-ghost", text: "Cancel", onClick: closeModal }),
        saveBtn
      ]);
    }

    async function toggleBuiltinBlockVisibility(spec, row, makeVisible) {
      const payload = {
        page_key: spec.key,
        page_title: spec.label,
        eyebrow: row ? String(row.eyebrow || "").trim() : spec.defaults.eyebrow,
        headline: row ? String(row.headline || "").trim() : spec.defaults.headline,
        subheadline: row ? String(row.subheadline || "").trim() : spec.defaults.subheadline,
        body_copy: row ? String(row.body_copy || "").trim() : spec.defaults.body_copy,
        cta_label: makeVisible ? (spec.defaults.cta_label || "SHOW_BLOCK") : "HIDE_BLOCK",
        hero_image_key: row ? String(row.hero_image_key || spec.defaults.hero_image_key).trim() : spec.defaults.hero_image_key,
        published: true
      };
      if (row && row.id) {
        await mutateTable(
          "PATCH",
          "/rest/v1/website_content?id=eq." + encodeURIComponent(row.id),
          payload,
          { module: "WEBSITE_CONTENT_MANAGEMENT", action: "UPDATE", targetId: row.id, summary: (makeVisible ? "Shown" : "Deleted/hidden") + " Home section: " + spec.label }
        );
      } else {
        await mutateTable(
          "POST",
          "/rest/v1/website_content",
          payload,
          { module: "WEBSITE_CONTENT_MANAGEMENT", action: "CREATE", targetId: spec.key, summary: (makeVisible ? "Shown" : "Deleted/hidden") + " Home section: " + spec.label }
        );
      }
      showToast(makeVisible ? spec.label + " is now visible on Home!" : spec.label + " removed from Home screen.");
      await refreshAllData(false);
    }

    const headerActions = [];
    if (writable) {
      headerActions.push(
        el("button", {
          type: "button",
          className: "btn btn-gold btn-sm",
          text: "+ Add Custom Section",
          onClick: () => openCustomSectionModal(null)
        })
      );
    }

    container.appendChild(
      renderModuleHeader(
        "Front-End Page Builder",
        "Complete admin control over every section on your MILA Home screen. Edit text, hide or delete any built-in section, or create and sort brand-new custom sections live.",
        headerActions
      )
    );

    // Quick-jump bar to the dedicated editors for Hero, Track Record, Divisions, Banners, Services, Portfolio, Contact
    container.appendChild(
      el("div", { className: "record-card", style: "margin-bottom:18px;" }, [
        el("div", { className: "record-top", style: "margin-bottom:8px;" }, [
          pill("Quick Front-End Shortcuts", "gold"),
          el("span", { className: "record-small", text: "Tap any area to edit, add, sort, or delete" })
        ]),
        el("div", { style: "display:flex;flex-wrap:wrap;gap:8px;" }, [
          el("button", { type: "button", className: "btn btn-outline btn-sm", text: "Hero Banner", onClick: () => setModule("home_hero") }),
          el("button", { type: "button", className: "btn btn-outline btn-sm", text: "Track Record & Stats", onClick: () => setModule("track_record") }),
          el("button", { type: "button", className: "btn btn-outline btn-sm", text: "Business Divisions", onClick: () => setModule("divisions") }),
          el("button", { type: "button", className: "btn btn-outline btn-sm", text: "Mixology & Cocktail Card", onClick: () => setModule("mixology_spotlight") }),
          el("button", { type: "button", className: "btn btn-outline btn-sm", text: "Top Promo Banners", onClick: () => setModule("banners") }),
          el("button", { type: "button", className: "btn btn-outline btn-sm", text: "Services", onClick: () => setModule("services") }),
          el("button", { type: "button", className: "btn btn-outline btn-sm", text: "Portfolio", onClick: () => setModule("portfolio") }),
          el("button", { type: "button", className: "btn btn-outline btn-sm", text: "Contact Email & Phone", onClick: () => setModule("contact_info") })
        ])
      ])
    );

    // Part 1: Custom Sections built by Admin
    container.appendChild(
      el("div", { style: "margin:6px 0 10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;" }, [
        el("h3", { className: "serif", style: "margin:0;font-size:18px;color:#f5f2eb;", text: "Custom Front-End Sections (" + customRows.length + ")" }),
        el("span", { className: "record-small", text: "Build new cards/sections and sort their order with ↑ / ↓" })
      ])
    );

    if (customRows.length === 0) {
      container.appendChild(
        el("div", { className: "empty-state", style: "margin-bottom:22px;" }, [
          el("div", { style: "font-weight:600;color:#f5f2eb;margin-bottom:6px;", text: "No Custom Sections Yet" }),
          el("p", { text: "Tap '+ Add Custom Section' above to publish any brand-new section, highlight card, or announcement block straight to the Home screen." })
        ])
      );
    } else {
      const customList = el("div", { className: "records-list", style: "margin-bottom:22px;" });
      customRows.forEach((row, idx) => {
        const orderCode = String(row.eyebrow || String(idx + 1).padStart(2, "0")).trim();
        const routeObj = FRONTEND_ROUTE_OPTIONS.find((r) => r.value === String(row.hero_image_key || "").trim());
        const cardKids = [
          el("div", { className: "record-top" }, [
            el("div", { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap;" }, [
              pill("ORDER " + orderCode, "gold"),
              pill(row.published !== false ? "Live" : "Hidden", row.published !== false ? "emerald" : "muted"),
              row.page_title ? pill(row.page_title, "muted") : null
            ]),
            el("span", { className: "record-small", text: "Opens: " + (routeObj ? routeObj.label : "Contact Us") })
          ]),
          el("div", { className: "record-title", text: row.headline || "Untitled Section" }),
          row.subheadline ? el("div", { style: "color:#d6bd96;font-size:13px;font-weight:600;margin-top:2px;", text: row.subheadline }) : null,
          row.body_copy ? el("p", { className: "record-desc", text: row.body_copy }) : null
        ];
        if (writable) {
          cardKids.push(
            el("div", { className: "record-actions" }, [
              idx > 0
                ? el("button", { type: "button", className: "btn btn-ghost btn-sm", text: "↑ Up", onClick: () => moveCustomSection(idx, -1) })
                : null,
              idx < customRows.length - 1
                ? el("button", { type: "button", className: "btn btn-ghost btn-sm", text: "↓ Down", onClick: () => moveCustomSection(idx, 1) })
                : null,
              el("button", { type: "button", className: "btn btn-outline btn-sm", text: "Edit Section", onClick: () => openCustomSectionModal(row) }),
              el("button", {
                type: "button",
                className: "btn btn-danger btn-sm",
                text: "Delete Section",
                onClick: () =>
                  confirmDelete(
                    "Delete '" + (row.headline || "Section") + "'?",
                    "This will permanently remove this custom section from both Android and iPhone apps.",
                    async () => {
                      await mutateTable(
                        "DELETE",
                        "/rest/v1/website_content?id=eq." + encodeURIComponent(row.id),
                        null,
                        { module: "WEBSITE_CONTENT_MANAGEMENT", action: "DELETE", targetId: row.id, summary: "Deleted custom Home section: " + row.headline }
                      );
                      showToast("Custom section deleted.");
                      await refreshAllData(false);
                    }
                  )
              })
            ])
          );
        }
        customList.appendChild(el("div", { className: "record-card" }, cardKids));
      });
      container.appendChild(customList);
    }

    // Part 2: Built-In Front-End Sections (Edit / Delete / Restore)
    container.appendChild(
      el("div", { style: "margin:8px 0 10px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;" }, [
        el("h3", { className: "serif", style: "margin:0;font-size:18px;color:#f5f2eb;", text: "Built-In Home Screen Sections (" + BUILTIN_FRONTEND_BLOCKS.length + ")" }),
        el("span", { className: "record-small", text: "Edit text or remove any section from the Home screen" })
      ])
    );

    const blocksList = el("div", { className: "records-list" });
    BUILTIN_FRONTEND_BLOCKS.forEach((spec) => {
      const row = blockByKey[spec.key] || null;
      const isVisible = !row || (String(row.cta_label || "").trim().toUpperCase() !== "HIDE_BLOCK" && row.published !== false);
      const previewTitle = row ? (String(row.headline || "").trim() || spec.defaults.headline) : spec.defaults.headline;
      const rawSubVal = row ? String(row.subheadline || "").trim() : "";
      const subIsImage = /^data:image\//i.test(rawSubVal) || /^https?:\/\//i.test(rawSubVal);
      const previewBody = row ? ((subIsImage ? "" : rawSubVal) || String(row.body_copy || "").trim()) : (spec.defaults.subheadline || spec.defaults.body_copy);

      const cardKids = [
        el("div", { className: "record-top" }, [
          el("div", { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap;" }, [
            pill(spec.label, "gold"),
            pill(isVisible ? "Visible on Home" : "Deleted / Hidden", isVisible ? "emerald" : "muted"),
            subIsImage ? pill("Custom Photo", "gold") : null,
            row ? pill("Customized", "muted") : pill("Default", "muted")
          ])
        ]),
        el("div", { className: "record-title", text: previewTitle }),
        el("p", { className: "record-desc", text: previewBody || spec.desc })
      ];

      if (writable) {
        cardKids.push(
          el("div", { className: "record-actions" }, [
            el("button", {
              type: "button",
              className: "btn btn-outline btn-sm",
              text: spec.key === "home_block_mixology" ? "Edit Photo & Writing" : "Edit Content",
              onClick: () => {
                if (spec.key === "home_block_mixology") {
                  setModule("mixology_spotlight");
                } else {
                  openBuiltinBlockEditor(spec, row);
                }
              }
            }),
            el("button", {
              type: "button",
              className: isVisible ? "btn btn-danger btn-sm" : "btn btn-gold btn-sm",
              text: isVisible ? "Delete / Hide Section" : "Show Section Again",
              onClick: () => {
                if (isVisible) {
                  confirmDelete(
                    "Remove '" + spec.label + "' from Home?",
                    "This hides '" + spec.label + "' from the Home screen on Android & iPhone. You can show it again anytime with 1 tap.",
                    () => toggleBuiltinBlockVisibility(spec, row, false)
                  );
                } else {
                  toggleBuiltinBlockVisibility(spec, row, true);
                }
              }
            }),
            row
              ? el("button", {
                  type: "button",
                  className: "btn btn-ghost btn-sm",
                  text: "Reset Default",
                  onClick: () =>
                    confirmDelete(
                      "Reset '" + spec.label + "' to Default?",
                      "Restores the original MILA text and makes this section visible again.",
                      async () => {
                        await mutateTable(
                          "DELETE",
                          "/rest/v1/website_content?id=eq." + encodeURIComponent(row.id),
                          null,
                          { module: "WEBSITE_CONTENT_MANAGEMENT", action: "DELETE", targetId: row.id, summary: "Reset Home section to default: " + spec.label }
                        );
                        showToast(spec.label + " restored to default.");
                        await refreshAllData(false);
                      }
                    )
                })
              : null
          ])
        );
      }

      blocksList.appendChild(el("div", { className: "record-card" }, cardKids));
    });
    container.appendChild(blocksList);
  }

  function renderMixologySpotlightManager(container) {
    const writable = canWrite("mixology_spotlight");
    const spec = BUILTIN_FRONTEND_BLOCKS.find((b) => b.key === "home_block_mixology") || {
      key: "home_block_mixology",
      label: "Featured Mixology & Beverage Spotlight",
      defaults: {
        eyebrow: "AWARD-WINNING THREE-TIME CHAMPION MIXOLOGIST",
        headline: "Specialist Mixology & Beverage Lab",
        subheadline: "",
        body_copy: "Bespoke cocktail programs, ergonomic speed-bar engineering, zero-waste botanical prep workflows, and hands-on bar-team mastery.",
        cta_label: "Explore MILA Academy & Expertise",
        hero_image_key: "our_expertise"
      }
    };
    const row = (state.data.pages || []).find((p) => String(p.page_key || "").toLowerCase() === "home_block_mixology") || null;
    const isVisible = !row || (String(row.cta_label || "").trim().toUpperCase() !== "HIDE_BLOCK" && row.published !== false);
    const savedSub = row ? String(row.subheadline || "").trim() : "";
    let photoDataOrUrl = (/^data:image\//i.test(savedSub) || /^https?:\/\//i.test(savedSub)) ? savedSub : "";

    const curEyebrow = row ? String(row.eyebrow || "").trim() : spec.defaults.eyebrow;
    const curHeadline = row ? String(row.headline || "").trim() : spec.defaults.headline;
    const curBody = row ? String(row.body_copy || "").trim() : spec.defaults.body_copy;
    const rawCta = row ? String(row.cta_label || "").trim() : spec.defaults.cta_label;
    const curCta = (rawCta.toUpperCase() === "HIDE_BLOCK" || rawCta.toUpperCase() === "SHOW_BLOCK")
      ? spec.defaults.cta_label
      : rawCta;
    const curRoute = row ? String(row.hero_image_key || spec.defaults.hero_image_key).trim() : spec.defaults.hero_image_key;

    const headerActions = [];
    if (writable) {
      headerActions.push(
        el("button", {
          type: "button",
          className: isVisible ? "btn btn-danger btn-sm" : "btn btn-gold btn-sm",
          text: isVisible ? "Delete / Hide Card" : "Show Card Again",
          onClick: () => {
            const doToggle = async (show) => {
              const payload = {
                page_key: "home_block_mixology",
                page_title: spec.label,
                eyebrow: eyebrowInput.value.trim(),
                headline: headlineInput.value.trim(),
                subheadline: photoDataOrUrl,
                body_copy: bodyInput.value.trim(),
                cta_label: show ? (ctaInput.value.trim() || spec.defaults.cta_label) : "HIDE_BLOCK",
                hero_image_key: routeSelect.value || spec.defaults.hero_image_key,
                published: true
              };
              if (row && row.id) {
                await mutateTable(
                  "PATCH",
                  "/rest/v1/website_content?id=eq." + encodeURIComponent(row.id),
                  payload,
                  { module: "WEBSITE_CONTENT_MANAGEMENT", action: "UPDATE", targetId: row.id, summary: (show ? "Shown" : "Deleted/hidden") + " Mixology Spotlight card" }
                );
              } else {
                await mutateTable(
                  "POST",
                  "/rest/v1/website_content",
                  payload,
                  { module: "WEBSITE_CONTENT_MANAGEMENT", action: "CREATE", targetId: "home_block_mixology", summary: (show ? "Shown" : "Deleted/hidden") + " Mixology Spotlight card" }
                );
              }
              showToast(show ? "Mixology card is live on Home again!" : "Mixology card removed from Home screen.");
              await refreshAllData(false);
            };
            if (isVisible) {
              confirmDelete(
                "Delete / Hide Mixology Card?",
                "This removes the entire Mixology & Cocktail Spotlight card from the Home screen on Android & iPhone. You can bring it back anytime in 1 tap.",
                () => doToggle(false)
              );
            } else {
              doToggle(true);
            }
          }
        })
      );
      if (row) {
        headerActions.push(
          el("button", {
            type: "button",
            className: "btn btn-ghost btn-sm",
            text: "Restore Default",
            onClick: () =>
              confirmDelete(
                "Restore Default Mixology Photo & Writing?",
                "Resets the cocktail photo and all writing back to the original MILA Mixology card and shows it on Home.",
                async () => {
                  await mutateTable(
                    "DELETE",
                    "/rest/v1/website_content?id=eq." + encodeURIComponent(row.id),
                    null,
                    { module: "WEBSITE_CONTENT_MANAGEMENT", action: "DELETE", targetId: row.id, summary: "Restored default Mixology Spotlight card" }
                  );
                  showToast("Restored default cocktail photo & writing!");
                  await refreshAllData(false);
                }
              )
          })
        );
      }
    }

    container.appendChild(
      renderModuleHeader(
        "Mixology & Cocktail Spotlight",
        "Upload a new cocktail photo anytime from your phone gallery, edit every line of writing, or delete/hide the entire card from your MILA app Home screen.",
        headerActions.length ? el("div", { style: "display:flex;gap:8px;flex-wrap:wrap;" }, headerActions) : null
      )
    );

    // Live Visual Card Preview
    const previewContainer = el("div", { style: "margin-bottom:18px;" });
    const eyebrowInput = el("input", { type: "text", value: curEyebrow, placeholder: spec.defaults.eyebrow });
    const headlineInput = el("input", { type: "text", value: curHeadline, placeholder: spec.defaults.headline });
    const bodyInput = el("textarea", { value: curBody, placeholder: spec.defaults.body_copy });
    const ctaInput = el("input", { type: "text", value: curCta, placeholder: spec.defaults.cta_label });
    const routeSelect = el("select");
    FRONTEND_ROUTE_OPTIONS.forEach((opt) => {
      const o = el("option", { value: opt.value, text: opt.label });
      if (curRoute === opt.value) o.selected = true;
      routeSelect.appendChild(o);
    });
    const visibleCheck = el("input", { type: "checkbox", checked: isVisible });

    const photoUrlInput = el("input", {
      type: "url",
      placeholder: "Or paste cocktail image URL (https://...)",
      value: photoDataOrUrl.startsWith("http") ? photoDataOrUrl : ""
    });
    const photoStatus = el("div", {
      className: "record-small",
      text: photoDataOrUrl
        ? (photoDataOrUrl.startsWith("data:image/") ? "Custom cocktail photo uploaded from gallery." : "Using custom cocktail image URL.")
        : "Currently using MILA default cocktail photograph. Tap below to upload any photo from your phone."
    });

    function renderMixologyPreview() {
      clearNode(previewContainer);
      const imgSrc = photoDataOrUrl || "./mixology-bar.jpg";
      const card = el(
        "div",
        {
          style: "max-width:440px;border-radius:16px;overflow:hidden;border:1px solid rgba(214,189,150,0.45);background:#221f1a;box-shadow:0 12px 30px rgba(0,0,0,0.45);" + (!visibleCheck.checked ? "opacity:0.55;" : "")
        },
        [
          el("div", { style: "position:relative;height:185px;background:#141816;overflow:hidden;" }, [
            el("img", {
              src: imgSrc,
              alt: headlineInput.value.trim() || "Cocktail Photo Preview",
              style: "width:100%;height:100%;object-fit:cover;display:block;"
            }),
            el("div", {
              style: "position:absolute;inset:0;background:linear-gradient(180deg, rgba(25,29,27,0.05) 0%, rgba(25,29,27,0.86) 100%);"
            }),
            eyebrowInput.value.trim()
              ? el("div", {
                  style: "position:absolute;left:16px;right:16px;bottom:14px;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#d6bd96;",
                  text: "🍸  " + eyebrowInput.value.trim()
                })
              : null
          ]),
          el("div", { style: "padding:18px;display:flex;flex-direction:column;gap:8px;" }, [
            el("div", { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:2px;" }, [
              pill(visibleCheck.checked ? "Live on Home" : "Hidden / Deleted", visibleCheck.checked ? "emerald" : "alert"),
              pill(photoDataOrUrl ? "Custom Cocktail Photo" : "Default Cocktail Photo", "gold")
            ]),
            headlineInput.value.trim()
              ? el("div", { className: "serif", style: "font-size:21px;color:#f5f2eb;", text: headlineInput.value.trim() })
              : null,
            bodyInput.value.trim()
              ? el("p", { style: "font-size:13.5px;color:#c8c1b4;margin:0;line-height:1.5;", text: bodyInput.value.trim() })
              : null,
            ctaInput.value.trim()
              ? el("div", { style: "color:#d6bd96;font-size:13.5px;font-weight:600;margin-top:4px;", text: ctaInput.value.trim() + "  →" })
              : null
          ])
        ]
      );
      previewContainer.appendChild(card);
    }

    [eyebrowInput, headlineInput, bodyInput, ctaInput].forEach((inp) => inp.addEventListener("input", renderMixologyPreview));
    visibleCheck.addEventListener("change", renderMixologyPreview);

    photoUrlInput.addEventListener("input", () => {
      const val = photoUrlInput.value.trim();
      if (val && /^https?:\/\//i.test(val)) {
        photoDataOrUrl = val;
        photoStatus.textContent = "Using custom cocktail image URL. Tap 'Save Mixology Card Live' below.";
      } else if (!val && photoDataOrUrl.startsWith("http")) {
        photoDataOrUrl = "";
        photoStatus.textContent = "URL cleared — using default cocktail photo.";
      }
      renderMixologyPreview();
    });

    const fileInput = el("input", { type: "file", accept: "image/*", style: "display:none;" });
    const uploadPhotoBtn = el("button", {
      type: "button",
      className: "btn btn-gold",
      text: photoDataOrUrl ? "Change Cocktail Photo from Gallery" : "Upload Cocktail Photo from Gallery",
      disabled: !writable,
      onClick: () => fileInput.click()
    });
    fileInput.addEventListener("change", async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      uploadPhotoBtn.disabled = true;
      uploadPhotoBtn.textContent = "Optimizing photo...";
      photoStatus.textContent = "Compressing cocktail photo for fast mobile loading...";
      try {
        photoDataOrUrl = await compressBannerImageFile(file);
        photoUrlInput.value = "";
        const kb = Math.round((photoDataOrUrl.length * 0.75) / 1024);
        photoStatus.textContent = "New cocktail photo ready (" + kb + " KB)! Tap 'Save Mixology Card Live' below to publish.";
        renderMixologyPreview();
      } catch (err) {
        photoStatus.textContent = err.message || "Could not process photo.";
        showToast(err.message || "Could not process photo.");
      } finally {
        uploadPhotoBtn.disabled = !writable;
        uploadPhotoBtn.textContent = photoDataOrUrl ? "Change Cocktail Photo from Gallery" : "Upload Cocktail Photo from Gallery";
      }
    });

    const resetPhotoBtn = el("button", {
      type: "button",
      className: "btn btn-outline btn-sm",
      text: "Use Default Cocktail Photo",
      disabled: !writable,
      onClick: () => {
        photoDataOrUrl = "";
        photoUrlInput.value = "";
        fileInput.value = "";
        uploadPhotoBtn.textContent = "Upload Cocktail Photo from Gallery";
        photoStatus.textContent = "Reset to MILA default cocktail photograph. Tap 'Save Mixology Card Live' below.";
        renderMixologyPreview();
      }
    });

    renderMixologyPreview();
    container.appendChild(previewContainer);

    // Photo & Full Writing Form Card
    const saveBtn = el("button", {
      type: "button",
      className: "btn btn-gold",
      text: "Save Mixology Card Live",
      disabled: !writable,
      onClick: async () => {
        saveBtn.disabled = true;
        saveBtn.textContent = "Saving Live...";
        try {
          const isVis = Boolean(visibleCheck.checked);
          const payload = {
            page_key: "home_block_mixology",
            page_title: spec.label,
            eyebrow: eyebrowInput.value.trim(),
            headline: headlineInput.value.trim(),
            subheadline: photoDataOrUrl,
            body_copy: bodyInput.value.trim(),
            cta_label: isVis ? ctaInput.value.trim() : "HIDE_BLOCK",
            hero_image_key: routeSelect.value || spec.defaults.hero_image_key,
            published: true
          };
          if (row && row.id) {
            await mutateTable(
              "PATCH",
              "/rest/v1/website_content?id=eq." + encodeURIComponent(row.id),
              payload,
              { module: "WEBSITE_CONTENT_MANAGEMENT", action: "UPDATE", targetId: row.id, summary: "Updated Mixology Spotlight photo & writing" }
            );
          } else {
            await mutateTable(
              "POST",
              "/rest/v1/website_content",
              payload,
              { module: "WEBSITE_CONTENT_MANAGEMENT", action: "CREATE", targetId: "home_block_mixology", summary: "Customized Mixology Spotlight photo & writing" }
            );
          }
          showToast("Mixology photo & writing updated live on Android & iPhone!");
          await refreshAllData(false);
        } catch (err) {
          showToast(err.message || "Could not save Mixology card.");
        } finally {
          saveBtn.disabled = !writable;
          saveBtn.textContent = "Save Mixology Card Live";
        }
      }
    });

    container.appendChild(
      el("div", { className: "record-card" }, [
        el("div", { className: "record-top" }, [
          el("div", { className: "record-title", text: "Cocktail Photo & Complete Writing Editor" }),
          pill("Live Instant Sync", "gold")
        ]),
        el("div", { style: "display:flex;gap:8px;flex-wrap:wrap;align-items:center;" }, [
          fileInput,
          uploadPhotoBtn,
          resetPhotoBtn
        ]),
        photoStatus,
        el("div", { className: "field", style: "margin-top:6px;" }, [
          el("label", { text: "Or Paste Cocktail Photo URL (optional)" }),
          photoUrlInput
        ]),
        el("div", { className: "field" }, [
          el("label", { text: "Photo Overlay Gold Badge / Eyebrow" }),
          eyebrowInput
        ]),
        el("div", { className: "field" }, [
          el("label", { text: "Main Card Headline" }),
          headlineInput
        ]),
        el("div", { className: "field" }, [
          el("label", { text: "Full Description / Writing" }),
          bodyInput
        ]),
        el("div", { className: "field" }, [
          el("label", { text: "Bottom Link Label (e.g. Explore MILA Academy & Expertise)" }),
          ctaInput
        ]),
        el("div", { className: "field" }, [
          el("label", { text: "Page Opened When Card Is Tapped" }),
          routeSelect
        ]),
        el("label", { className: "checkbox-row" }, [
          visibleCheck,
          el("span", { text: "Show Mixology & Cocktail Card on Home screen (uncheck to hide/remove)" })
        ]),
        writable ? el("div", { className: "record-actions" }, [saveBtn]) : null
      ])
    );
  }

  const DEFAULT_TRACK_RECORD_HEADING = {
    eyebrow: "Experience & Track Record",
    title: "15+ Years in Indian Hospitality",
    subtitle: "Proven pre-opening governance, commercial restaurant launches, and specialist beverage leadership."
  };

  const DEFAULT_TRACK_METRICS_SEED = [
    { key: "track_metric_01_experience", code: "01", figure: "15+", label: "Years Experience", detail: "Indian & International Hospitality" },
    { key: "track_metric_02_preopenings", code: "02", figure: "30+", label: "Pre-Opening Projects", detail: "Hotels, Resorts & Heritage Properties" },
    { key: "track_metric_03_cafes", code: "03", figure: "20+", label: "Café & Restaurant Setups", detail: "Fine Dining, Roasteries & Lounges" },
    { key: "track_metric_04_mixologist", code: "04", figure: "3×", label: "Champion Mixologist", detail: "Award-Winning Beverage Specialist" }
  ];

  function renderTrackRecordManager(container) {
    const writable = canWrite("track_record");
    const allPages = state.data.pages || [];
    const configRow = allPages.find(isTrackRecordConfigRow) || null;
    const savedRows = allPages
      .filter(isTrackMetricRow)
      .sort((a, b) => String(a.eyebrow || "99").trim().padStart(3, "0").localeCompare(String(b.eyebrow || "99").trim().padStart(3, "0")));
    const isManaged = Boolean(configRow || savedRows.length > 0);

    const currentEyebrow = (configRow && String(configRow.eyebrow || "").trim()) || DEFAULT_TRACK_RECORD_HEADING.eyebrow;
    const currentTitle = (configRow && String(configRow.headline || "").trim()) || DEFAULT_TRACK_RECORD_HEADING.title;
    const currentSubtitle = (configRow && String(configRow.subheadline || "").trim()) || DEFAULT_TRACK_RECORD_HEADING.subtitle;

    const displayList = isManaged
      ? savedRows.map((r) => ({
          id: r.id,
          page_key: r.page_key,
          code: String(r.eyebrow || "01").trim(),
          figure: String(r.page_title || "").trim(),
          label: String(r.headline || "").trim(),
          detail: String(r.subheadline || "").trim(),
          published: r.published !== false,
          isDefaultVirtual: false
        }))
      : DEFAULT_TRACK_METRICS_SEED.map((m) => ({
          id: null,
          page_key: m.key,
          code: m.code,
          figure: m.figure,
          label: m.label,
          detail: m.detail,
          published: true,
          isDefaultVirtual: true
        }));

    async function ensureTrackRecordConfigMarker(eyebrowVal, titleVal, subtitleVal) {
      const payload = {
        page_key: "track_record_config",
        page_title: "Track Record Section Heading",
        eyebrow: eyebrowVal || currentEyebrow,
        headline: titleVal || currentTitle,
        subheadline: subtitleVal !== undefined ? subtitleVal : currentSubtitle,
        body_copy: "",
        hero_image_key: "hero_hotel",
        cta_label: "Explore",
        published: true
      };
      if (configRow && configRow.id) {
        if (eyebrowVal !== undefined || titleVal !== undefined || subtitleVal !== undefined) {
          await mutateTable(
            "PATCH",
            "/rest/v1/website_content?id=eq." + encodeURIComponent(configRow.id),
            payload,
            { module: "WEBSITE_CONTENT_MANAGEMENT", action: "UPDATE", targetId: configRow.id, summary: "Updated Track Record section heading" }
          );
        }
        return;
      }
      await mutateTable(
        "POST",
        "/rest/v1/website_content",
        payload,
        { module: "WEBSITE_CONTENT_MANAGEMENT", action: "CREATE", targetId: "track_record_config", summary: "Enabled live admin management for Track Record & Stats" }
      );
    }

    async function materializeDefaultMetricsExcept(skipKey) {
      await ensureTrackRecordConfigMarker();
      for (const m of DEFAULT_TRACK_METRICS_SEED) {
        if (m.key === skipKey) continue;
        await mutateTable(
          "POST",
          "/rest/v1/website_content",
          {
            page_key: m.key,
            page_title: m.figure,
            eyebrow: m.code,
            headline: m.label,
            subheadline: m.detail,
            body_copy: "",
            hero_image_key: "hero_hotel",
            cta_label: "Explore",
            published: true
          },
          { module: "WEBSITE_CONTENT_MANAGEMENT", action: "CREATE", targetId: m.key, summary: "Initialized Track Record stat: " + m.figure + " " + m.label }
        );
      }
    }

    function openMetricEditor(item) {
      const isEdit = Boolean(item);
      const nextCode = String(displayList.length + 1).padStart(2, "0");
      const codeInput = el("input", { type: "text", value: item ? item.code : nextCode, placeholder: "01" });
      const figureInput = el("input", { type: "text", value: item ? item.figure : "", placeholder: "e.g. 15+, 30+, 20+, 3×" });
      const labelInput = el("input", { type: "text", value: item ? item.label : "", placeholder: "e.g. Years Experience" });
      const detailInput = el("input", { type: "text", value: item ? item.detail : "", placeholder: "e.g. Indian & International Hospitality" });
      const pubCheck = el("input", { type: "checkbox", checked: item ? item.published : true });

      const saveBtn = el("button", {
        type: "button",
        className: "btn btn-gold",
        text: isEdit ? "Save Stat Live" : "Add Stat Live",
        onClick: async () => {
          const figure = figureInput.value.trim();
          const label = labelInput.value.trim();
          const code = codeInput.value.trim() || nextCode;
          if (!figure || !label) {
            showToast("Please enter both the Big Number/Figure and Label.");
            return;
          }
          saveBtn.disabled = true;
          saveBtn.textContent = "Saving...";
          try {
            const payload = {
              page_title: figure,
              eyebrow: code,
              headline: label,
              subheadline: detailInput.value.trim(),
              body_copy: "",
              hero_image_key: "hero_hotel",
              cta_label: "Explore",
              published: Boolean(pubCheck.checked)
            };

            if (!isManaged) {
              if (item && item.isDefaultVirtual) {
                await materializeDefaultMetricsExcept(item.page_key);
                payload.page_key = item.page_key;
              } else {
                await materializeDefaultMetricsExcept(null);
                const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 24) || "stat";
                payload.page_key = "track_metric_" + slug + "_" + Date.now();
              }
              await mutateTable(
                "POST",
                "/rest/v1/website_content",
                payload,
                { module: "WEBSITE_CONTENT_MANAGEMENT", action: "CREATE", targetId: payload.page_key, summary: (isEdit ? "Updated" : "Added") + " Track Record stat: " + figure + " " + label }
              );
            } else if (item && item.id) {
              await mutateTable(
                "PATCH",
                "/rest/v1/website_content?id=eq." + encodeURIComponent(item.id),
                payload,
                { module: "WEBSITE_CONTENT_MANAGEMENT", action: "UPDATE", targetId: item.id, summary: "Updated Track Record stat: " + figure + " " + label }
              );
            } else {
              await ensureTrackRecordConfigMarker();
              const slug = label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 24) || "stat";
              payload.page_key = "track_metric_" + slug + "_" + Date.now();
              await mutateTable(
                "POST",
                "/rest/v1/website_content",
                payload,
                { module: "WEBSITE_CONTENT_MANAGEMENT", action: "CREATE", targetId: payload.page_key, summary: "Added Track Record stat: " + figure + " " + label }
              );
            }
            closeModal();
            showToast(isEdit ? "Stat updated live in MILA app!" : "New stat added live to MILA app!");
            await refreshAllData(false);
          } catch (err) {
            showToast(err.message || "Could not save stat.");
          } finally {
            saveBtn.disabled = false;
            saveBtn.textContent = isEdit ? "Save Stat Live" : "Add Stat Live";
          }
        }
      });

      openModal(
        isEdit ? "Edit Track Record Stat" : "Add Track Record Stat",
        [
          el("div", { className: "field" }, [el("label", { text: "Order Number (e.g. 01, 02, 03, 04) *" }), codeInput]),
          el("div", { className: "field" }, [el("label", { text: "Big Gold Number / Figure (e.g. 15+, 30+, 3×) *" }), figureInput]),
          el("div", { className: "field" }, [el("label", { text: "Stat Title (e.g. Years Experience) *" }), labelInput]),
          el("div", { className: "field" }, [el("label", { text: "Short Subtitle (e.g. Indian & International Hospitality)" }), detailInput]),
          el("label", { className: "checkbox-row" }, [pubCheck, el("span", { text: "Visible in MILA Android & iPhone apps" })])
        ],
        [
          el("button", { type: "button", className: "btn btn-ghost", text: "Cancel", onClick: closeModal }),
          saveBtn
        ]
      );
    }

    const actions = [];
    if (writable) {
      actions.push(
        el("button", {
          type: "button",
          className: "btn btn-gold btn-sm",
          text: "+ Add Stat Card",
          onClick: () => openMetricEditor(null)
        })
      );
      actions.push(
        el("button", {
          type: "button",
          className: "btn btn-outline btn-sm",
          text: "Restore Default 4",
          onClick: () =>
            confirmDelete(
              "Restore Default Track Record?",
              "This will reset the heading and restore the original 4 MILA stat cards (15+, 30+, 20+, 3×).",
              async () => {
                for (const r of savedRows) {
                  await mutateTable(
                    "DELETE",
                    "/rest/v1/website_content?id=eq." + encodeURIComponent(r.id),
                    null,
                    { module: "WEBSITE_CONTENT_MANAGEMENT", action: "DELETE", targetId: r.id, summary: "Cleared stat during restore: " + r.page_title }
                  );
                }
                if (configRow && configRow.id) {
                  await mutateTable(
                    "DELETE",
                    "/rest/v1/website_content?id=eq." + encodeURIComponent(configRow.id),
                    null,
                    { module: "WEBSITE_CONTENT_MANAGEMENT", action: "DELETE", targetId: configRow.id, summary: "Restored default Track Record & Stats" }
                  );
                }
                showToast("Default Track Record & 4 stat cards restored.");
                await refreshAllData(false);
              }
            )
        })
      );
    }

    container.appendChild(
      renderModuleHeader(
        "Track Record & Stats",
        "Edit the 'Experience & Track Record' heading and add, edit, or delete the stat cards (15+, 30+, 20+, 3×) shown on the MILA Home & About Us screens.",
        actions
      )
    );

    // Section Heading Editor Card
    const eyebrowInput = el("input", { type: "text", value: currentEyebrow, disabled: !writable, placeholder: DEFAULT_TRACK_RECORD_HEADING.eyebrow });
    const titleInput = el("input", { type: "text", value: currentTitle, disabled: !writable, placeholder: DEFAULT_TRACK_RECORD_HEADING.title });
    const subtitleInput = el("textarea", { value: currentSubtitle, disabled: !writable, placeholder: DEFAULT_TRACK_RECORD_HEADING.subtitle });

    const saveHeadingBtn = el("button", {
      type: "button",
      className: "btn btn-gold btn-sm",
      disabled: !writable,
      text: "Save Section Heading Live",
      onClick: async () => {
        const eb = eyebrowInput.value.trim() || DEFAULT_TRACK_RECORD_HEADING.eyebrow;
        const ti = titleInput.value.trim();
        const su = subtitleInput.value.trim();
        if (!ti) {
          showToast("Please enter a Section Title.");
          return;
        }
        saveHeadingBtn.disabled = true;
        saveHeadingBtn.textContent = "Saving...";
        try {
          if (!isManaged) {
            await materializeDefaultMetricsExcept(null);
            // Refresh configRow lookup by directly updating via page_key
            await mutateTable(
              "PATCH",
              "/rest/v1/website_content?page_key=eq.track_record_config",
              { eyebrow: eb, headline: ti, subheadline: su },
              { module: "WEBSITE_CONTENT_MANAGEMENT", action: "UPDATE", targetId: "track_record_config", summary: "Updated Track Record heading: " + ti }
            );
          } else {
            await ensureTrackRecordConfigMarker(eb, ti, su);
          }
          showToast("Track Record heading updated live!");
          await refreshAllData(false);
        } catch (err) {
          showToast(err.message || "Could not save section heading.");
        } finally {
          saveHeadingBtn.disabled = !writable;
          saveHeadingBtn.textContent = "Save Section Heading Live";
        }
      }
    });

    container.appendChild(
      el("div", { className: "record-card", style: "margin-bottom:18px;" }, [
        el("div", { className: "record-top", style: "margin-bottom:10px;" }, [
          pill("Section Heading", "gold"),
          el("span", { className: "record-small", text: configRow && configRow.updated_at ? "Updated " + formatTimestamp(configRow.updated_at) : "Default Heading Active" })
        ]),
        el("div", { className: "form-grid" }, [
          el("div", { className: "field" }, [el("label", { text: "Top Eyebrow Label" }), eyebrowInput]),
          el("div", { className: "field" }, [el("label", { text: "Main Section Title" }), titleInput]),
          el("div", { className: "field", style: "grid-column:1 / -1;" }, [el("label", { text: "Section Subtitle" }), subtitleInput])
        ]),
        writable ? el("div", { className: "record-actions", style: "margin-top:12px;" }, [saveHeadingBtn]) : null
      ])
    );

    // Stat Cards List
    if (displayList.length === 0) {
      container.appendChild(
        el("div", { className: "empty-state" }, [
          el("div", { style: "font-weight:600;color:#f5f2eb;margin-bottom:6px;", text: "All Track Record Stats Deleted" }),
          el("p", { text: "The Track Record section is currently hidden on the Home & About Us screens. Tap '+ Add Stat Card' above to add new stats, or 'Restore Default 4'." })
        ])
      );
      return;
    }

    async function moveStatOrder(index, delta) {
      const targetIndex = index + delta;
      if (targetIndex < 0 || targetIndex >= displayList.length) return;
      const reordered = displayList.slice();
      const tmp = reordered[index];
      reordered[index] = reordered[targetIndex];
      reordered[targetIndex] = tmp;
      try {
        if (!isManaged) {
          await materializeDefaultMetricsExcept(null);
          for (let i = 0; i < reordered.length; i++) {
            const newCode = String(i + 1).padStart(2, "0");
            await mutateTable(
              "PATCH",
              "/rest/v1/website_content?page_key=eq." + encodeURIComponent(reordered[i].page_key),
              { eyebrow: newCode },
              { module: "WEBSITE_CONTENT_MANAGEMENT", action: "UPDATE", targetId: reordered[i].page_key, summary: "Sorted Track Record stat to #" + newCode }
            );
          }
        } else {
          for (let i = 0; i < reordered.length; i++) {
            const newCode = String(i + 1).padStart(2, "0");
            await mutateTable(
              "PATCH",
              "/rest/v1/website_content?id=eq." + encodeURIComponent(reordered[i].id),
              { eyebrow: newCode },
              { module: "WEBSITE_CONTENT_MANAGEMENT", action: "UPDATE", targetId: reordered[i].id, summary: "Sorted Track Record stat to #" + newCode }
            );
          }
        }
        showToast("Track Record stat order updated live!");
        await refreshAllData(false);
      } catch (err) {
        showToast(err.message || "Could not reorder stats.");
      }
    }

    const listEl = el("div", { className: "records-list" });
    displayList.forEach((item, idx) => {
      const cardBody = [
        el("div", { className: "record-top" }, [
          el("div", { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap;" }, [
            pill("STAT " + item.code, "gold"),
            pill(item.published ? "Live" : "Hidden", item.published ? "emerald" : "muted"),
            item.isDefaultVirtual ? pill("Default", "muted") : null
          ])
        ]),
        el("div", { style: "font-size:28px;font-weight:700;color:#d6bd96;line-height:1.15;margin-top:4px;", className: "serif", text: item.figure }),
        el("div", { className: "record-title", style: "margin-top:2px;", text: item.label }),
        item.detail ? el("p", { className: "record-desc", text: item.detail }) : null
      ];

      if (writable) {
        cardBody.push(
          el("div", { className: "record-actions" }, [
            idx > 0
              ? el("button", { type: "button", className: "btn btn-ghost btn-sm", text: "↑ Up", onClick: () => moveStatOrder(idx, -1) })
              : null,
            idx < displayList.length - 1
              ? el("button", { type: "button", className: "btn btn-ghost btn-sm", text: "↓ Down", onClick: () => moveStatOrder(idx, 1) })
              : null,
            el("button", {
              type: "button",
              className: "btn btn-outline btn-sm",
              text: "Edit Stat",
              onClick: () => openMetricEditor(item)
            }),
            el("button", {
              type: "button",
              className: "btn btn-danger btn-sm",
              text: "Delete Stat",
              onClick: () =>
                confirmDelete(
                  "Delete '" + item.figure + " " + item.label + "'?",
                  "This will immediately remove this stat card from both your Android and iPhone apps.",
                  async () => {
                    if (!isManaged && item.isDefaultVirtual) {
                      await materializeDefaultMetricsExcept(item.page_key);
                    } else if (item.id) {
                      await ensureTrackRecordConfigMarker();
                      await mutateTable(
                        "DELETE",
                        "/rest/v1/website_content?id=eq." + encodeURIComponent(item.id),
                        null,
                        { module: "WEBSITE_CONTENT_MANAGEMENT", action: "DELETE", targetId: item.id, summary: "Deleted Track Record stat: " + item.figure + " " + item.label }
                      );
                    }
                    showToast("Deleted '" + item.figure + " " + item.label + "' from MILA app.");
                    await refreshAllData(false);
                  }
                )
            })
          ])
        );
      }

      listEl.appendChild(el("div", { className: "record-card" }, cardBody));
    });
    container.appendChild(listEl);
  }

  const DEFAULT_DIVISIONS_SEED = [
    {
      key: "division_01_consultancy",
      code: "01",
      name: "MILA Consultancy",
      tagline: "Pre-Openings, Café Setups & Turnkey Advisory",
      description: "End-to-end advisory for hotel and resort pre-openings (30+ projects), café and restaurant launches (20+ setups), SOP architecture, and operational profitability.",
      highlights: [
        "Turnkey hotel & resort pre-opening execution",
        "Café, bakery & restaurant concept setup",
        "P&L audits & operational SOP frameworks"
      ].join("\n"),
      route: "our_services"
    },
    {
      key: "division_02_talent",
      code: "02",
      name: "MILA Talent",
      tagline: "Executive Search & Hospitality Recruitment",
      description: "Dedicated hospitality recruitment connecting Indian hotels, luxury resorts, and dining groups with vetted General Managers, Chefs, Mixologists, and opening brigades.",
      highlights: [
        "Executive leadership & HOD placements",
        "Pre-opening taskforce & brigade mobilization",
        "Dedicated candidate registration & career portal"
      ].join("\n"),
      route: "careers"
    },
    {
      key: "division_03_academy",
      code: "03",
      name: "MILA Academy & Expertise",
      tagline: "Specialist Mixology, Training & Service Mastery",
      description: "Led by an award-winning three-time champion mixologist—delivering signature beverage curation, bar engineering, service training academies, and culinary calibration.",
      highlights: [
        "Three-time champion mixologist beverage labs",
        "Front-of-house, barista & bartender upskilling",
        "Pre-opening service choreography & standards"
      ].join("\n"),
      route: "our_expertise"
    }
  ];

  const DIVISION_ROUTE_OPTIONS = [
    { value: "our_services", label: "Our Services" },
    { value: "careers", label: "Careers & Recruitment" },
    { value: "our_expertise", label: "Our Expertise & Academy" },
    { value: "our_portfolio", label: "Our Portfolio" },
    { value: "industries_we_serve", label: "Industries We Serve" },
    { value: "contact_us", label: "Contact Us" },
    { value: "about_us", label: "About Us" }
  ];

  const DEFAULT_DIVISIONS_HEADING = {
    eyebrow: "Core Business Divisions",
    title: "Consultancy, Talent & Academy",
    subtitle: "Select a division to explore specialized advisory services, hospitality careers, or training programs."
  };

  function renderDivisionsManager(container) {
    const writable = canWrite("divisions");
    const allPages = state.data.pages || [];
    const configRow = allPages.find(isDivisionConfigRow) || null;
    const savedRows = allPages
      .filter(isDivisionRow)
      .sort((a, b) => String(a.eyebrow || "01").padStart(3, "0").localeCompare(String(b.eyebrow || "01").padStart(3, "0")));
    const isManaged = Boolean(configRow || savedRows.length > 0);

    const isLegacyMarker = Boolean(
      configRow &&
      (String(configRow.eyebrow || "").trim().toUpperCase() === "MANAGED" ||
        String(configRow.headline || "").trim().toLowerCase() === "live managed divisions")
    );
    const headingVisible = !configRow || String(configRow.cta_label || "").trim().toUpperCase() !== "HIDE_HEADING";
    const currentEyebrow = configRow && !isLegacyMarker ? String(configRow.eyebrow || "").trim() : DEFAULT_DIVISIONS_HEADING.eyebrow;
    const currentTitle = configRow && !isLegacyMarker ? String(configRow.headline || "").trim() : DEFAULT_DIVISIONS_HEADING.title;
    const currentSubtitle = configRow && !isLegacyMarker ? String(configRow.subheadline || "").trim() : DEFAULT_DIVISIONS_HEADING.subtitle;

    const displayList = isManaged
      ? savedRows.map((r) => ({
          id: r.id,
          page_key: r.page_key,
          code: String(r.eyebrow || "01").trim(),
          name: String(r.page_title || "").trim(),
          tagline: String(r.headline || "").trim(),
          description: String(r.subheadline || "").trim(),
          highlights: String(r.body_copy || ""),
          route: String(r.hero_image_key || "our_services").trim(),
          published: r.published !== false,
          isDefaultVirtual: false
        }))
      : DEFAULT_DIVISIONS_SEED.map((d) => ({
          id: null,
          page_key: d.key,
          code: d.code,
          name: d.name,
          tagline: d.tagline,
          description: d.description,
          highlights: d.highlights,
          route: d.route,
          published: true,
          isDefaultVirtual: true
        }));

    async function ensureDivisionsConfigMarker(headingOverride) {
      const hasOverride = Boolean(headingOverride);
      const payload = {
        page_key: "divisions_config",
        page_title: "Business Divisions Section Heading",
        eyebrow: hasOverride ? headingOverride.eyebrow : currentEyebrow,
        headline: hasOverride ? headingOverride.title : currentTitle,
        subheadline: hasOverride ? headingOverride.subtitle : currentSubtitle,
        body_copy: "",
        hero_image_key: "our_services",
        cta_label: hasOverride ? (headingOverride.showHeading === false ? "HIDE_HEADING" : "SHOW_HEADING") : (headingVisible ? "SHOW_HEADING" : "HIDE_HEADING"),
        published: true
      };
      if (configRow && configRow.id) {
        if (hasOverride) {
          await mutateTable(
            "PATCH",
            "/rest/v1/website_content?id=eq." + encodeURIComponent(configRow.id),
            payload,
            { module: "WEBSITE_CONTENT_MANAGEMENT", action: "UPDATE", targetId: configRow.id, summary: "Updated Business Divisions section heading" }
          );
        }
        return;
      }
      await mutateTable(
        "POST",
        "/rest/v1/website_content?on_conflict=page_key",
        payload,
        { module: "WEBSITE_CONTENT_MANAGEMENT", action: "CREATE", targetId: "divisions_config", summary: "Enabled live admin management for Business Divisions", prefer: "resolution=merge-duplicates,return=minimal" }
      );
    }

    async function materializeDefaultsExcept(skipKey) {
      await ensureDivisionsConfigMarker();
      for (const d of DEFAULT_DIVISIONS_SEED) {
        if (d.key === skipKey) continue;
        await mutateTable(
          "POST",
          "/rest/v1/website_content?on_conflict=page_key",
          {
            page_key: d.key,
            page_title: d.name,
            eyebrow: d.code,
            headline: d.tagline,
            subheadline: d.description,
            body_copy: d.highlights,
            hero_image_key: d.route,
            cta_label: "Explore",
            published: true
          },
          { module: "WEBSITE_CONTENT_MANAGEMENT", action: "CREATE", targetId: d.key, summary: "Initialized division: " + d.name, prefer: "resolution=merge-duplicates,return=minimal" }
        );
      }
    }

    function openDivisionEditor(item) {
      const isEdit = Boolean(item);
      const nextDefaultCode = String(displayList.length + 1).padStart(2, "0");
      const codeInput = el("input", { type: "text", value: item ? item.code : nextDefaultCode, placeholder: "01" });
      const nameInput = el("input", { type: "text", value: item ? item.name : "", placeholder: "e.g. MILA Consultancy" });
      const taglineInput = el("input", { type: "text", value: item ? item.tagline : "", placeholder: "e.g. Pre-Openings, Café Setups & Turnkey Advisory" });
      const descInput = el("textarea", { value: item ? item.description : "", placeholder: "Describe what this division offers..." });
      const bulletsInput = el("textarea", {
        value: item ? item.highlights : "",
        placeholder: "One bullet point per line, e.g.\nTurnkey hotel & resort pre-opening execution\nCafé, bakery & restaurant concept setup"
      });
      const routeSelect = el("select");
      DIVISION_ROUTE_OPTIONS.forEach((opt) => {
        const o = el("option", { value: opt.value, text: opt.label });
        if ((item ? item.route : "our_services") === opt.value) o.selected = true;
        routeSelect.appendChild(o);
      });
      const pubCheck = el("input", { type: "checkbox", checked: item ? item.published : true });

      const saveBtn = el("button", {
        type: "button",
        className: "btn btn-gold",
        text: isEdit ? "Save Division Live" : "Add Division Live",
        onClick: async () => {
          const name = nameInput.value.trim();
          const code = codeInput.value.trim() || nextDefaultCode;
          if (!name) {
            showToast("Please enter a Division Name.");
            return;
          }
          saveBtn.disabled = true;
          saveBtn.textContent = "Saving...";
          try {
            const payload = {
              page_title: name,
              eyebrow: code,
              headline: taglineInput.value.trim(),
              subheadline: descInput.value.trim(),
              body_copy: bulletsInput.value.trim(),
              hero_image_key: routeSelect.value || "our_services",
              cta_label: "Explore",
              published: Boolean(pubCheck.checked)
            };

            if (!isManaged) {
              if (item && item.isDefaultVirtual) {
                await materializeDefaultsExcept(item.page_key);
                payload.page_key = item.page_key;
              } else {
                await materializeDefaultsExcept(null);
                const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 24) || "item";
                payload.page_key = "division_" + slug + "_" + Date.now();
              }
              await mutateTable(
                "POST",
                "/rest/v1/website_content?on_conflict=page_key",
                payload,
                { module: "WEBSITE_CONTENT_MANAGEMENT", action: "CREATE", targetId: payload.page_key, summary: (isEdit ? "Updated" : "Added") + " division: " + name, prefer: "resolution=merge-duplicates,return=minimal" }
              );
            } else if (item && item.id) {
              await mutateTable(
                "PATCH",
                "/rest/v1/website_content?id=eq." + encodeURIComponent(item.id),
                payload,
                { module: "WEBSITE_CONTENT_MANAGEMENT", action: "UPDATE", targetId: item.id, summary: "Updated division: " + name }
              );
            } else {
              await ensureDivisionsConfigMarker();
              const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 24) || "item";
              payload.page_key = "division_" + slug + "_" + Date.now();
              await mutateTable(
                "POST",
                "/rest/v1/website_content?on_conflict=page_key",
                payload,
                { module: "WEBSITE_CONTENT_MANAGEMENT", action: "CREATE", targetId: payload.page_key, summary: "Added division: " + name, prefer: "resolution=merge-duplicates,return=minimal" }
              );
            }
            closeModal();
            showToast(isEdit ? "Division updated live in MILA app!" : "New division added live to MILA app!");
            await refreshAllData(false);
          } catch (err) {
            showToast(err.message || "Could not save division.");
          } finally {
            saveBtn.disabled = false;
            saveBtn.textContent = isEdit ? "Save Division Live" : "Add Division Live";
          }
        }
      });

      openModal(
        isEdit ? "Edit Business Division" : "Add Business Division",
        [
          el("div", { className: "field" }, [el("label", { text: "Division Number / Code (e.g. 01, 02, 03) *" }), codeInput]),
          el("div", { className: "field" }, [el("label", { text: "Division Name *" }), nameInput]),
          el("div", { className: "field" }, [el("label", { text: "Gold Tagline" }), taglineInput]),
          el("div", { className: "field" }, [el("label", { text: "Description" }), descInput]),
          el("div", { className: "field" }, [el("label", { text: "Bullet Highlights (one point per line)" }), bulletsInput]),
          el("div", { className: "field" }, [el("label", { text: "Opens Page When Tapped" }), routeSelect]),
          el("label", { className: "checkbox-row" }, [pubCheck, el("span", { text: "Visible in MILA Android & iPhone apps" })])
        ],
        [
          el("button", { type: "button", className: "btn btn-ghost", text: "Cancel", onClick: closeModal }),
          saveBtn
        ]
      );
    }

    const actions = [];
    if (writable) {
      actions.push(
        el("button", {
          type: "button",
          className: "btn btn-gold btn-sm",
          text: "+ Add Division",
          onClick: () => openDivisionEditor(null)
        })
      );
      if (displayList.length > 0) {
        actions.push(
          el("button", {
            type: "button",
            className: "btn btn-danger btn-sm",
            text: "Delete All Divisions",
            onClick: () =>
              confirmDelete(
                "Delete All Business Divisions?",
                "This will remove every Division card and hide the entire Divisions section from the Home screen on Android and iPhone. You can add new ones or restore defaults anytime.",
                async () => {
                  await ensureDivisionsConfigMarker({
                    eyebrow: currentEyebrow,
                    title: currentTitle,
                    subtitle: currentSubtitle,
                    showHeading: headingVisible
                  });
                  for (const r of savedRows) {
                    await mutateTable(
                      "DELETE",
                      "/rest/v1/website_content?id=eq." + encodeURIComponent(r.id),
                      null,
                      { module: "WEBSITE_CONTENT_MANAGEMENT", action: "DELETE", targetId: r.id, summary: "Deleted division: " + r.page_title }
                    );
                  }
                  showToast("All Business Divisions deleted from MILA app.");
                  await refreshAllData(false);
                }
              )
          })
        );
      }
      actions.push(
        el("button", {
          type: "button",
          className: "btn btn-outline btn-sm",
          text: "Restore Default 3",
          onClick: () =>
            confirmDelete(
              "Restore Default 3 Divisions?",
              "This will reset the section heading and restore the original 3 MILA divisions (Consultancy, Talent, Academy).",
              async () => {
                for (const r of savedRows) {
                  await mutateTable(
                    "DELETE",
                    "/rest/v1/website_content?id=eq." + encodeURIComponent(r.id),
                    null,
                    { module: "WEBSITE_CONTENT_MANAGEMENT", action: "DELETE", targetId: r.id, summary: "Cleared division during restore: " + r.page_title }
                  );
                }
                if (configRow && configRow.id) {
                  await mutateTable(
                    "DELETE",
                    "/rest/v1/website_content?id=eq." + encodeURIComponent(configRow.id),
                    null,
                    { module: "WEBSITE_CONTENT_MANAGEMENT", action: "DELETE", targetId: configRow.id, summary: "Restored default 3 MILA divisions" }
                  );
                }
                showToast("Default heading & 3 divisions restored.");
                await refreshAllData(false);
              }
            )
        })
      );
    }

    container.appendChild(
      renderModuleHeader(
        "Business Divisions",
        "Edit or delete the section headline ('Consultancy, Talent & Academy') and add, edit, or delete all Division cards (01, 02, 03) shown on the Home screen.",
        actions
      )
    );

    // Section Heading Editor Card
    const divEyebrowInput = el("input", { type: "text", value: currentEyebrow, disabled: !writable, placeholder: DEFAULT_DIVISIONS_HEADING.eyebrow });
    const divTitleInput = el("input", { type: "text", value: currentTitle, disabled: !writable, placeholder: DEFAULT_DIVISIONS_HEADING.title });
    const divSubtitleInput = el("textarea", { value: currentSubtitle, disabled: !writable, placeholder: DEFAULT_DIVISIONS_HEADING.subtitle });

    const saveDivHeadingBtn = el("button", {
      type: "button",
      className: "btn btn-gold btn-sm",
      disabled: !writable,
      text: "Save Section Heading Live",
      onClick: async () => {
        const eb = divEyebrowInput.value.trim();
        const ti = divTitleInput.value.trim();
        const su = divSubtitleInput.value.trim();
        saveDivHeadingBtn.disabled = true;
        saveDivHeadingBtn.textContent = "Saving...";
        try {
          const override = {
            eyebrow: eb,
            title: ti,
            subtitle: su,
            showHeading: Boolean(eb || ti || su)
          };
          if (!isManaged) {
            await materializeDefaultsExcept(null);
            await mutateTable(
              "PATCH",
              "/rest/v1/website_content?page_key=eq.divisions_config",
              {
                page_title: "Business Divisions Section Heading",
                eyebrow: override.eyebrow,
                headline: override.title,
                subheadline: override.subtitle,
                cta_label: override.showHeading ? "SHOW_HEADING" : "HIDE_HEADING"
              },
              { module: "WEBSITE_CONTENT_MANAGEMENT", action: "UPDATE", targetId: "divisions_config", summary: "Updated Business Divisions heading: " + (ti || "(hidden)") }
            );
          } else {
            await ensureDivisionsConfigMarker(override);
          }
          showToast("Divisions section heading updated live!");
          await refreshAllData(false);
        } catch (err) {
          showToast(err.message || "Could not save section heading.");
        } finally {
          saveDivHeadingBtn.disabled = !writable;
          saveDivHeadingBtn.textContent = "Save Section Heading Live";
        }
      }
    });

    const toggleDivHeadingBtn = el("button", {
      type: "button",
      className: headingVisible ? "btn btn-danger btn-sm" : "btn btn-outline btn-sm",
      disabled: !writable,
      text: headingVisible ? "Delete / Hide Heading" : "Restore Heading",
      onClick: async () => {
        toggleDivHeadingBtn.disabled = true;
        try {
          const nextShow = !headingVisible;
          const override = {
            eyebrow: nextShow ? (divEyebrowInput.value.trim() || DEFAULT_DIVISIONS_HEADING.eyebrow) : "",
            title: nextShow ? (divTitleInput.value.trim() || DEFAULT_DIVISIONS_HEADING.title) : "",
            subtitle: nextShow ? (divSubtitleInput.value.trim() || DEFAULT_DIVISIONS_HEADING.subtitle) : "",
            showHeading: nextShow
          };
          if (!isManaged) {
            await materializeDefaultsExcept(null);
            await mutateTable(
              "PATCH",
              "/rest/v1/website_content?page_key=eq.divisions_config",
              {
                page_title: "Business Divisions Section Heading",
                eyebrow: override.eyebrow,
                headline: override.title,
                subheadline: override.subtitle,
                cta_label: nextShow ? "SHOW_HEADING" : "HIDE_HEADING"
              },
              { module: "WEBSITE_CONTENT_MANAGEMENT", action: "UPDATE", targetId: "divisions_config", summary: nextShow ? "Restored Business Divisions heading" : "Deleted/hidden Business Divisions heading" }
            );
          } else {
            await ensureDivisionsConfigMarker(override);
          }
          showToast(nextShow ? "Section heading restored live!" : "Section heading removed from MILA app.");
          await refreshAllData(false);
        } catch (err) {
          showToast(err.message || "Could not update heading visibility.");
        } finally {
          toggleDivHeadingBtn.disabled = !writable;
        }
      }
    });

    container.appendChild(
      el("div", { className: "record-card", style: "margin-bottom:18px;" }, [
        el("div", { className: "record-top", style: "margin-bottom:10px;" }, [
          el("div", { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap;" }, [
            pill("Section Headline & Subtitle", "gold"),
            pill(headingVisible ? "Visible" : "Deleted / Hidden", headingVisible ? "emerald" : "muted")
          ]),
          el("span", { className: "record-small", text: configRow && configRow.updated_at ? "Updated " + formatTimestamp(configRow.updated_at) : "Default Heading Active" })
        ]),
        el("div", { className: "form-grid" }, [
          el("div", { className: "field" }, [el("label", { text: "Top Eyebrow Label" }), divEyebrowInput]),
          el("div", { className: "field" }, [el("label", { text: "Main Section Headline" }), divTitleInput]),
          el("div", { className: "field", style: "grid-column:1 / -1;" }, [el("label", { text: "Section Subtitle" }), divSubtitleInput])
        ]),
        writable
          ? el("div", { className: "record-actions", style: "margin-top:12px;" }, [saveDivHeadingBtn, toggleDivHeadingBtn])
          : null
      ])
    );

    if (displayList.length === 0) {
      container.appendChild(
        el("div", { className: "empty-state" }, [
          el("div", { style: "font-weight:600;color:#f5f2eb;margin-bottom:6px;", text: "All Business Divisions Deleted" }),
          el("p", { text: "The Divisions section is currently hidden on the Home screen. Tap '+ Add Division' above to create your own, or 'Restore Default 3'." })
        ])
      );
      return;
    }

    async function moveDivisionOrder(index, delta) {
      const targetIndex = index + delta;
      if (targetIndex < 0 || targetIndex >= displayList.length) return;
      const reordered = displayList.slice();
      const tmp = reordered[index];
      reordered[index] = reordered[targetIndex];
      reordered[targetIndex] = tmp;
      try {
        if (!isManaged) {
          await materializeDefaultsExcept(null);
          for (let i = 0; i < reordered.length; i++) {
            const newCode = String(i + 1).padStart(2, "0");
            await mutateTable(
              "PATCH",
              "/rest/v1/website_content?page_key=eq." + encodeURIComponent(reordered[i].page_key),
              { eyebrow: newCode },
              { module: "WEBSITE_CONTENT_MANAGEMENT", action: "UPDATE", targetId: reordered[i].page_key, summary: "Sorted division to #" + newCode }
            );
          }
        } else {
          for (let i = 0; i < reordered.length; i++) {
            const newCode = String(i + 1).padStart(2, "0");
            await mutateTable(
              "PATCH",
              "/rest/v1/website_content?id=eq." + encodeURIComponent(reordered[i].id),
              { eyebrow: newCode },
              { module: "WEBSITE_CONTENT_MANAGEMENT", action: "UPDATE", targetId: reordered[i].id, summary: "Sorted division to #" + newCode }
            );
          }
        }
        showToast("Division order updated live!");
        await refreshAllData(false);
      } catch (err) {
        showToast(err.message || "Could not reorder divisions.");
      }
    }

    container.appendChild(
      el("div", { className: "section-kicker-row", style: "margin:8px 0 12px;" }, [
        el("h3", { className: "serif", text: "Active Business Divisions (" + displayList.length + ")" }),
        writable
          ? el("button", {
              type: "button",
              className: "btn btn-gold btn-sm",
              text: "+ Add New Division",
              onClick: () => openDivisionEditor(null)
            })
          : null
      ])
    );

    const listEl = el("div", { className: "records-list" });
    displayList.forEach((item, idx) => {
      const bullets = String(item.highlights || "")
        .split("\n")
        .map((l) => l.trim().replace(/^[•\-]\s*/, ""))
        .filter(Boolean);
      const routeObj = DIVISION_ROUTE_OPTIONS.find((r) => r.value === item.route);

      const cardBody = [
        el("div", { className: "record-top" }, [
          el("div", { style: "display:flex;gap:8px;align-items:center;flex-wrap:wrap;" }, [
            pill("DIVISION " + item.code, "gold"),
            pill(item.published ? "Live" : "Hidden", item.published ? "emerald" : "muted"),
            item.isDefaultVirtual ? pill("Default", "muted") : null
          ]),
          el("span", { className: "record-small", text: "Opens: " + (routeObj ? routeObj.label : item.route) })
        ]),
        el("div", { className: "record-title", text: item.name }),
        item.tagline ? el("div", { style: "color:#d6bd96;font-size:13px;font-weight:600;margin-top:2px;", text: item.tagline }) : null,
        item.description ? el("p", { className: "record-desc", text: item.description }) : null
      ];

      if (bullets.length) {
        const ul = el("ul", { style: "margin:8px 0 0 18px;color:#c8c1b4;font-size:13px;display:grid;gap:4px;" });
        bullets.forEach((b) => ul.appendChild(el("li", { text: b })));
        cardBody.push(ul);
      }

      if (writable) {
        cardBody.push(
          el("div", { className: "record-actions" }, [
            idx > 0
              ? el("button", { type: "button", className: "btn btn-ghost btn-sm", text: "↑ Up", onClick: () => moveDivisionOrder(idx, -1) })
              : null,
            idx < displayList.length - 1
              ? el("button", { type: "button", className: "btn btn-ghost btn-sm", text: "↓ Down", onClick: () => moveDivisionOrder(idx, 1) })
              : null,
            el("button", {
              type: "button",
              className: "btn btn-outline btn-sm",
              text: "Edit Division",
              onClick: () => openDivisionEditor(item)
            }),
            el("button", {
              type: "button",
              className: "btn btn-danger btn-sm",
              text: "Delete Division",
              onClick: () =>
                confirmDelete(
                  "Delete '" + item.name + "'?",
                  "This will immediately remove Division " + item.code + " (" + item.name + ") from the Home screen of both your Android and iPhone apps.",
                  async () => {
                    if (!isManaged && item.isDefaultVirtual) {
                      await materializeDefaultsExcept(item.page_key);
                    } else if (item.id) {
                      await ensureDivisionsConfigMarker();
                      await mutateTable(
                        "DELETE",
                        "/rest/v1/website_content?id=eq." + encodeURIComponent(item.id),
                        null,
                        { module: "WEBSITE_CONTENT_MANAGEMENT", action: "DELETE", targetId: item.id, summary: "Deleted division: " + item.name }
                      );
                    }
                    showToast("Deleted '" + item.name + "' from MILA app.");
                    await refreshAllData(false);
                  }
                )
            })
          ])
        );
      }

      listEl.appendChild(el("div", { className: "record-card" }, cardBody));
    });
    container.appendChild(listEl);
  }

  function renderHomeHeroManager(container) {
    const writable = canWrite("home_hero");
    const existing = (state.data.pages || []).find(isHomeHeroRow) || null;
    const defaults = {
      badge: "PRE-OPENINGS • SOPS • HIRING",
      headline: "Elevating Standards Across Hospitality",
      description: "Complete pre-opening guidance, kitchen & café setups, operational SOPs, staff training, and hospitality recruitment across India."
    };
    const currentBadge = (existing && String(existing.eyebrow || "").trim()) || defaults.badge;
    const currentHeadline = (existing && String(existing.headline || "").trim()) || defaults.headline;
    const currentDescription = (existing && String(existing.subheadline || "").trim()) || defaults.description;

    container.appendChild(
      renderModuleHeader(
        "Home Banner Headline",
        "Edit the top badge, main headline, and description displayed on the MILA Home screen across both Android and iPhone apps — changes go live immediately with no app rebuild."
      )
    );

    // Live visual preview card
    const previewBadge = el("span", { className: "pill pill-gold", text: currentBadge });
    const previewHeadline = el("h2", { className: "serif", style: "margin:10px 0 6px;font-size:24px;color:#f5f2eb;line-height:1.2;", text: currentHeadline });
    const previewDesc = el("p", { style: "font-size:13px;color:#c8c1b4;line-height:1.5;", text: currentDescription });

    container.appendChild(
      el("div", { className: "record-card", style: "margin-bottom:16px;background:linear-gradient(160deg, #1b1915, #121513);border-color:rgba(214,189,150,0.32);" }, [
        el("div", { className: "record-top", style: "margin-bottom:10px;" }, [
          pill("Live Home Preview", "emerald"),
          el("span", { className: "record-small", text: existing && existing.updated_at ? "Updated " + formatTimestamp(existing.updated_at) : "Default MILA Hero Active" })
        ]),
        previewBadge,
        previewHeadline,
        previewDesc
      ])
    );

    const badgeInput = el("input", { type: "text", value: currentBadge, disabled: !writable, placeholder: defaults.badge });
    const headlineInput = el("input", { type: "text", value: currentHeadline, disabled: !writable, placeholder: defaults.headline });
    const descInput = el("textarea", { value: currentDescription, disabled: !writable, placeholder: defaults.description });

    badgeInput.addEventListener("input", () => {
      previewBadge.textContent = badgeInput.value.trim() || defaults.badge;
    });
    headlineInput.addEventListener("input", () => {
      previewHeadline.textContent = headlineInput.value.trim() || defaults.headline;
    });
    descInput.addEventListener("input", () => {
      previewDesc.textContent = descInput.value.trim() || defaults.description;
    });

    async function saveHero(nextBadge, nextHeadline, nextDesc, toastMsg) {
      const payload = {
        page_key: "home_hero",
        page_title: "Home Screen Hero Banner",
        eyebrow: nextBadge,
        headline: nextHeadline,
        subheadline: nextDesc,
        body_copy: "",
        hero_image_key: "hero_hotel",
        cta_label: "Our Services",
        published: true
      };
      if (existing && existing.id) {
        await mutateTable(
          "PATCH",
          "/rest/v1/website_content?id=eq." + encodeURIComponent(existing.id),
          payload,
          { module: "WEBSITE_CONTENT_MANAGEMENT", action: "UPDATE", targetId: existing.id, summary: "Updated Home Banner Headline: " + nextHeadline }
        );
      } else {
        await mutateTable(
          "POST",
          "/rest/v1/website_content",
          payload,
          { module: "WEBSITE_CONTENT_MANAGEMENT", action: "CREATE", targetId: "home_hero", summary: "Published Home Banner Headline: " + nextHeadline }
        );
      }
      showToast(toastMsg);
      await refreshAllData(false);
    }

    const saveBtn = el("button", {
      type: "button",
      className: "btn btn-gold",
      disabled: !writable,
      text: "Save Home Banner Live",
      onClick: async () => {
        const b = badgeInput.value.trim();
        const h = headlineInput.value.trim();
        const d = descInput.value.trim();
        if (!h) {
          showToast("Please enter a Main Headline.");
          return;
        }
        saveBtn.disabled = true;
        saveBtn.textContent = "Publishing Live...";
        try {
          await saveHero(b || defaults.badge, h, d || defaults.description, "Home banner updated live across Android & iPhone apps!");
        } catch (err) {
          showToast(err.message || "Could not update Home banner.");
        } finally {
          saveBtn.disabled = !writable;
          saveBtn.textContent = "Save Home Banner Live";
        }
      }
    });

    const resetBtn = el("button", {
      type: "button",
      className: "btn btn-outline",
      disabled: !writable,
      text: "Reset to Default",
      onClick: async () => {
        badgeInput.value = defaults.badge;
        headlineInput.value = defaults.headline;
        descInput.value = defaults.description;
        previewBadge.textContent = defaults.badge;
        previewHeadline.textContent = defaults.headline;
        previewDesc.textContent = defaults.description;
        try {
          await saveHero(defaults.badge, defaults.headline, defaults.description, "Home banner reset to default text.");
        } catch (err) {
          showToast(err.message || "Could not reset Home banner.");
        }
      }
    });

    container.appendChild(
      el("div", { className: "record-card" }, [
        el("div", { className: "field" }, [
          el("label", { text: "Top Gold Badge *" }),
          badgeInput
        ]),
        el("div", { className: "field" }, [
          el("label", { text: "Main Hero Headline *" }),
          headlineInput
        ]),
        el("div", { className: "field" }, [
          el("label", { text: "Hero Description *" }),
          descInput
        ]),
        writable
          ? el("div", { style: "display:flex;gap:10px;flex-wrap:wrap;margin-top:8px;" }, [saveBtn, resetBtn])
          : el("p", { className: "record-small", text: "Read-only role: Super Admin or Content Admin required to edit." })
      ])
    );
  }

  function renderContactInfoManager(container) {
    const writable = canWrite("contact_info");
    const existing = (state.data.pages || []).find(isContactDetailsRow) || null;
    const hasSavedRecord = Boolean(existing && existing.id);
    const currentEmail = hasSavedRecord ? String(existing.eyebrow || "").trim() : "info@milahospitalityconsultant.in";
    const currentPhone = hasSavedRecord ? String(existing.headline || "").trim() : "+91 91879 42421";
    const currentWindow = (existing && existing.subheadline) ? existing.subheadline : "Partner Response Window: Within 1 Business Day (IST)";
    const currentNote = (existing && existing.body_copy) ? existing.body_copy : "Reach our partner desk directly by phone or email for consultancy mandates, pre-opening advisory, or talent partnerships.";

    container.appendChild(
      renderModuleHeader(
        "Contact & Regional Coverage",
        "Manage the official email ID, phone number, Partner Response Window, desk note, and all Regional Coverage locations shown on the Contact Us screen."
      )
    );

    async function saveContactPayload(nextEmail, nextPhone, nextWindow, nextNote, summaryMsg, toastMsg) {
      const payload = {
        page_key: "contact_details",
        page_title: "Contact Details",
        eyebrow: nextEmail,
        headline: nextPhone,
        subheadline: nextWindow || "Partner Response Window: Within 1 Business Day (IST)",
        body_copy: nextNote || "",
        hero_image_key: "contact_desk",
        cta_label: "Contact Us",
        published: true
      };
      if (existing && existing.id) {
        await mutateTable(
          "PATCH",
          "/rest/v1/website_content?id=eq." + encodeURIComponent(existing.id),
          payload,
          { module: "WEBSITE_CONTENT_MANAGEMENT", action: "UPDATE", targetId: existing.id, summary: summaryMsg }
        );
      } else {
        await mutateTable(
          "POST",
          "/rest/v1/website_content?on_conflict=page_key",
          payload,
          { module: "WEBSITE_CONTENT_MANAGEMENT", action: "CREATE", targetId: "contact_details", summary: summaryMsg, prefer: "resolution=merge-duplicates,return=minimal" }
        );
      }
      showToast(toastMsg);
      await refreshAllData(false);
    }

    // Live summary card showing current phone & email with quick Delete buttons
    const liveSummaryRows = [];
    liveSummaryRows.push(
      el("div", { className: "record-top" }, [
        pill(currentEmail || currentPhone ? "Live on Contact Us Screen" : "Hidden / Cleared", currentEmail || currentPhone ? "emerald" : "muted"),
        el("span", { className: "record-small", text: existing && existing.updated_at ? "Updated " + formatTimestamp(existing.updated_at) : "Default MILA Contact Active" })
      ])
    );

    liveSummaryRows.push(
      el("div", { style: "display:grid;gap:10px;margin:10px 0 14px;" }, [
        el("div", { style: "display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:12px;border-radius:10px;border:1px solid rgba(212,175,122,0.22);background:rgba(15,18,16,0.55);" }, [
          el("div", null, [
            el("div", { className: "record-small", text: "CURRENT EMAIL ID" }),
            el("div", { className: "record-title", style: "margin-top:2px;font-size:15px;", text: currentEmail || "Deleted / Not shown in app" })
          ]),
          writable && currentEmail
            ? el("button", {
                className: "btn btn-danger btn-sm",
                type: "button",
                text: "Delete Email",
                onClick: () =>
                  confirmDelete(
                    "Delete Contact Email?",
                    "Remove '" + currentEmail + "' from the MILA app Contact Us screen?",
                    async () => {
                      await saveContactPayload(
                        "",
                        currentPhone,
                        currentWindow,
                        currentNote,
                        "Deleted official contact email (" + currentEmail + ")",
                        "Contact email deleted from MILA app."
                      );
                    }
                  )
              })
            : null
        ]),
        el("div", { style: "display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:12px;border-radius:10px;border:1px solid rgba(212,175,122,0.22);background:rgba(15,18,16,0.55);" }, [
          el("div", null, [
            el("div", { className: "record-small", text: "CURRENT PHONE NUMBER" }),
            el("div", { className: "record-title", style: "margin-top:2px;font-size:15px;", text: currentPhone || "Deleted / Not shown in app" })
          ]),
          writable && currentPhone
            ? el("button", {
                className: "btn btn-danger btn-sm",
                type: "button",
                text: "Delete Number",
                onClick: () =>
                  confirmDelete(
                    "Delete Contact Phone Number?",
                    "Remove '" + currentPhone + "' from the MILA app Contact Us screen?",
                    async () => {
                      await saveContactPayload(
                        currentEmail,
                        "",
                        currentWindow,
                        currentNote,
                        "Deleted official contact phone (" + currentPhone + ")",
                        "Contact phone number deleted from MILA app."
                      );
                    }
                  )
              })
            : null
        ])
      ])
    );

    const fEmail = el("input", {
      type: "email",
      value: currentEmail,
      placeholder: "info@milahospitalityconsultant.in (leave blank to hide email)",
      disabled: !writable
    });
    const fPhone = el("input", {
      type: "tel",
      value: currentPhone,
      placeholder: "+91 91879 42421 (leave blank to hide phone)",
      disabled: !writable
    });
    const fWindow = el("input", {
      value: currentWindow,
      placeholder: "Partner Response Window: Within 1 Business Day (IST)",
      disabled: !writable
    });
    const fNote = el("textarea", {
      value: currentNote,
      placeholder: "Short note shown on Contact Us screen...",
      disabled: !writable
    });

    const actionButtons = [];
    if (writable) {
      actionButtons.push(
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "Save Contact Details",
          onClick: async () => {
            const emailVal = fEmail.value.trim();
            const phoneVal = fPhone.value.trim();
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (emailVal && !emailRegex.test(emailVal)) {
              showToast("Please enter a valid email address (or leave it blank to hide).");
              return;
            }
            if (phoneVal && phoneVal.replace(/[^\d+]/g, "").length < 7) {
              showToast("Please enter a valid phone number (or leave it blank to hide).");
              return;
            }
            try {
              await saveContactPayload(
                emailVal,
                phoneVal,
                fWindow.value.trim() || "Partner Response Window: Within 1 Business Day (IST)",
                fNote.value.trim(),
                "Updated official contact email (" + (emailVal || "none") + ") and phone (" + (phoneVal || "none") + ")",
                "Contact email & phone updated live in the MILA app!"
              );
            } catch (err) {
              showToast(err.message || "Could not save contact details.");
            }
          }
        })
      );

      if (currentEmail || currentPhone) {
        actionButtons.push(
          el("button", {
            className: "btn btn-danger btn-sm",
            type: "button",
            text: "Delete Both Email & Number",
            onClick: () =>
              confirmDelete(
                "Delete Both Email & Phone?",
                "Remove both the email ID and phone number from the MILA app Contact Us screen? You can add new ones anytime.",
                async () => {
                  await saveContactPayload(
                    "",
                    "",
                    fWindow.value.trim() || currentWindow,
                    fNote.value.trim(),
                    "Deleted both official contact email and phone number",
                    "Contact email and phone number deleted from MILA app."
                  );
                }
              )
          })
        );
      }
    }

    const card = el("div", { className: "record-card" }, [
      ...liveSummaryRows,
      buildFormField("Edit Official Contact Email", fEmail),
      buildFormField("Edit Official Phone Number", fPhone),
      buildFormField("Partner Response Window", fWindow),
      buildFormField("Contact Desk Note", fNote),
      actionButtons.length ? el("div", { className: "record-actions" }, actionButtons) : null
    ]);

    container.appendChild(card);

    // =========================================================================
    // REGIONAL COVERAGE & ENQUIRY DESK REGIONS (page_cfg_contact)
    // =========================================================================
    const DEFAULT_CONTACT_REGIONS = [
      { region: "Mumbai & Western India", detail: "Luxury urban hotels, fine dining, craft cocktail lounges, and café launches." },
      { region: "New Delhi & NCR", detail: "Upper-upscale hospitality advisory, diplomatic banqueting, and executive search." },
      { region: "Bengaluru & South India", detail: "Specialty coffee concepts, roasteries, business hotels, and multi-unit F&B." },
      { region: "Rajasthan, Goa & Leisure Corridors", detail: "Heritage resort pre-openings, destination retreats, and seasonal brigades." }
    ];
    const DEFAULT_COVERAGE_HEADING = "REGIONAL COVERAGE & ENQUIRY DESK";
    const contactCfgRow = (state.data.pages || []).find((p) => String(p.page_key || "").toLowerCase() === "page_cfg_contact") || null;
    let parsedCfgJson = {};
    if (contactCfgRow && typeof contactCfgRow.body_copy === "string" && contactCfgRow.body_copy.trim().startsWith("{")) {
      try {
        parsedCfgJson = JSON.parse(contactCfgRow.body_copy) || {};
      } catch {
        parsedCfgJson = {};
      }
    }
    const currentCoverageHeading = (contactCfgRow && String(contactCfgRow.eyebrow || "").trim()) || DEFAULT_COVERAGE_HEADING;
    const workingRegions = Array.isArray(parsedCfgJson.regions)
      ? parsedCfgJson.regions.map((r) => ({ region: String(r.region || "").trim(), detail: String(r.detail || "").trim() }))
      : DEFAULT_CONTACT_REGIONS.map((r) => ({ region: r.region, detail: r.detail }));

    const fCoverageHeading = el("input", {
      type: "text",
      value: currentCoverageHeading,
      placeholder: DEFAULT_COVERAGE_HEADING,
      disabled: !writable
    });

    async function persistContactRegions(nextHeading, nextRegions, auditSummary, toastMsg) {
      const payload = {
        page_key: "page_cfg_contact",
        page_title: "Contact Us Regional Coverage",
        eyebrow: (nextHeading || "").trim() || DEFAULT_COVERAGE_HEADING,
        headline: "Regional Coverage & Enquiry Desk",
        subheadline: "",
        body_copy: JSON.stringify({ regions: nextRegions }),
        hero_image_key: "contact_desk",
        cta_label: "Contact Us",
        published: true,
        updated_at: new Date().toISOString()
      };
      if (contactCfgRow && contactCfgRow.id) {
        await mutateTable(
          "PATCH",
          "/rest/v1/website_content?id=eq." + encodeURIComponent(contactCfgRow.id),
          payload,
          { module: "WEBSITE_CONTENT_MANAGEMENT", action: "UPDATE", targetId: contactCfgRow.id, summary: auditSummary }
        );
      } else {
        await mutateTable(
          "POST",
          "/rest/v1/website_content?on_conflict=page_key",
          payload,
          { module: "WEBSITE_CONTENT_MANAGEMENT", action: "CREATE", targetId: "page_cfg_contact", summary: auditSummary, prefer: "resolution=merge-duplicates,return=minimal" }
        );
      }
      showToast(toastMsg || "Regional Coverage updated live in MILA app!");
      await refreshAllData(false);
    }

    function openContactRegionModal(idx) {
      const existingReg = idx != null ? workingRegions[idx] : { region: "", detail: "" };
      const iRegion = el("input", { value: existingReg.region || "", placeholder: "e.g. Mumbai & Western India" });
      const iDetail = el("textarea", { value: existingReg.detail || "", placeholder: "Describe hospitality services covered in this region..." });
      const saveBtn = el("button", {
        className: "btn btn-gold",
        type: "button",
        text: idx != null ? "Save Region" : "Add Region",
        onClick: async () => {
          const rName = iRegion.value.trim();
          const rDet = iDetail.value.trim();
          if (!rName) {
            showToast("Please enter a region name.");
            return;
          }
          saveBtn.disabled = true;
          saveBtn.textContent = "Saving...";
          try {
            const nextList = workingRegions.slice();
            if (idx != null) nextList[idx] = { region: rName, detail: rDet };
            else nextList.push({ region: rName, detail: rDet });
            closeModal();
            await persistContactRegions(
              fCoverageHeading.value,
              nextList,
              (idx != null ? "Edited" : "Added") + " Contact Us region: " + rName,
              idx != null ? "Region updated live!" : "New region added live!"
            );
          } catch (err) {
            showToast(err.message || "Could not save region.");
            saveBtn.disabled = false;
            saveBtn.textContent = idx != null ? "Save Region" : "Add Region";
          }
        }
      });
      openModal(
        idx != null ? "Edit Contact Coverage Region" : "Add Contact Coverage Region",
        [
          buildFormField("Region Name *", iRegion),
          buildFormField("Region Description", iDetail)
        ],
        [
          el("button", { className: "btn btn-outline", type: "button", text: "Cancel", onClick: closeModal }),
          saveBtn
        ]
      );
    }

    const regionsListEl = el("div", { className: "records-list", style: "margin-top:12px;" });
    if (!workingRegions.length) {
      regionsListEl.appendChild(
        el("div", { className: "empty-state", text: "No regions listed. Tap '+ Add Region' to add locations to the Contact Us screen." })
      );
    } else {
      workingRegions.forEach((reg, idx) => {
        regionsListEl.appendChild(
          el("div", { className: "record-card" }, [
            el("div", { className: "record-top" }, [
              el("div", { className: "record-title", text: reg.region || "(Unnamed Region)" }),
              writable
                ? el("div", { className: "record-actions" }, [
                    el("button", {
                      className: "btn btn-ghost btn-sm",
                      type: "button",
                      text: "↑",
                      disabled: idx === 0,
                      onClick: async () => {
                        const nextList = workingRegions.slice();
                        const tmp = nextList[idx - 1];
                        nextList[idx - 1] = nextList[idx];
                        nextList[idx] = tmp;
                        try {
                          await persistContactRegions(fCoverageHeading.value, nextList, "Reordered Contact Us regions", "Region order updated live!");
                        } catch (err) {
                          showToast(err.message || "Could not reorder regions.");
                        }
                      }
                    }),
                    el("button", {
                      className: "btn btn-ghost btn-sm",
                      type: "button",
                      text: "↓",
                      disabled: idx === workingRegions.length - 1,
                      onClick: async () => {
                        const nextList = workingRegions.slice();
                        const tmp = nextList[idx + 1];
                        nextList[idx + 1] = nextList[idx];
                        nextList[idx] = tmp;
                        try {
                          await persistContactRegions(fCoverageHeading.value, nextList, "Reordered Contact Us regions", "Region order updated live!");
                        } catch (err) {
                          showToast(err.message || "Could not reorder regions.");
                        }
                      }
                    }),
                    el("button", {
                      className: "btn btn-outline btn-sm",
                      type: "button",
                      text: "Edit",
                      onClick: () => openContactRegionModal(idx)
                    }),
                    el("button", {
                      className: "btn btn-danger btn-sm",
                      type: "button",
                      text: "Delete",
                      onClick: () =>
                        confirmDelete(
                          "Delete '" + reg.region + "'?",
                          "Remove this region from the Contact Us Regional Coverage & Enquiry Desk card?",
                          async () => {
                            const nextList = workingRegions.slice();
                            nextList.splice(idx, 1);
                            await persistContactRegions(fCoverageHeading.value, nextList, "Deleted Contact Us region: " + reg.region, "Region deleted from Contact Us screen.");
                          }
                        )
                    })
                  ])
                : null
            ]),
            reg.detail ? el("div", { className: "record-body", text: reg.detail }) : null
          ])
        );
      });
    }

    const coverageFooterBtns = [];
    if (writable) {
      const saveHeadingBtn = el("button", {
        className: "btn btn-gold btn-sm",
        type: "button",
        text: "Save Card Heading Live",
        onClick: async () => {
          saveHeadingBtn.disabled = true;
          saveHeadingBtn.textContent = "Saving...";
          try {
            await persistContactRegions(fCoverageHeading.value, workingRegions, "Updated Contact Us coverage heading", "Coverage card heading updated live!");
          } catch (err) {
            showToast(err.message || "Could not save heading.");
            saveHeadingBtn.disabled = false;
            saveHeadingBtn.textContent = "Save Card Heading Live";
          }
        }
      });
      coverageFooterBtns.push(saveHeadingBtn);
      if (contactCfgRow && contactCfgRow.id) {
        coverageFooterBtns.push(
          el("button", {
            className: "btn btn-ghost btn-sm",
            type: "button",
            text: "Restore Default Regions",
            onClick: () =>
              confirmDelete(
                "Restore Default Regions?",
                "Reset the Contact Us Regional Coverage card back to the 4 default MILA regions?",
                async () => {
                  await mutateTable(
                    "DELETE",
                    "/rest/v1/website_content?id=eq." + encodeURIComponent(contactCfgRow.id),
                    null,
                    { module: "WEBSITE_CONTENT_MANAGEMENT", action: "DELETE", targetId: contactCfgRow.id, summary: "Restored default Contact Us regions" }
                  );
                  showToast("Default Contact Us regions restored.");
                  await refreshAllData(false);
                }
              )
          })
        );
      }
    }

    container.appendChild(
      el("div", { className: "panel", style: "margin-top:18px;" }, [
        el("div", { className: "record-top" }, [
          el("div", null, [
            el("div", { className: "eyebrow", text: "CONTACT US SCREEN" }),
            el("h3", { className: "serif", style: "margin-top:2px;", text: "Regional Coverage & Enquiry Desk (" + workingRegions.length + " Regions)" })
          ]),
          writable
            ? el("button", {
                className: "btn btn-gold btn-sm",
                type: "button",
                text: "+ Add Region",
                onClick: () => openContactRegionModal(null)
              })
            : null
        ]),
        buildFormField("Coverage Card Top Heading", fCoverageHeading),
        coverageFooterBtns.length ? el("div", { className: "record-actions", style: "margin-bottom:12px;" }, coverageFooterBtns) : null,
        regionsListEl
      ])
    );
  }

  function getPromoBanners() {
    return (state.data.pages || [])
      .filter(isPromoBannerRow)
      .sort((a, b) => String(b.updated_at || "").localeCompare(String(a.updated_at || "")));
  }

  function parseBannerConfig(heroImageKey) {
    const raw = String(heroImageKey || "");
    const parts = {};
    raw.split("|").forEach((seg) => {
      const idx = seg.indexOf(":");
      if (idx > 0) {
        parts[seg.slice(0, idx).trim().toLowerCase()] = seg.slice(idx + 1).trim();
      }
    });
    return {
      theme: parts.theme || "gold",
      showPopup: String(parts.popup || "").toLowerCase() === "on",
      actionRoute: parts.action || "contact_us"
    };
  }

  function serializeBannerConfig(theme, showPopup, actionRoute) {
    return "theme:" + (theme || "gold") + "|popup:" + (showPopup ? "on" : "off") + "|action:" + (actionRoute || "contact_us");
  }

  function bannerThemeStyle(themeKey) {
    return BANNER_THEMES.find((t) => t.key === themeKey) || BANNER_THEMES[0];
  }

  function compressBannerImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read selected image file."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Unsupported image format. Please choose a JPG, PNG, or WebP photo."));
        img.onload = async () => {
          try {
            const maxWidth = 960;
            const scale = img.width > maxWidth ? maxWidth / img.width : 1;
            const targetW = Math.max(1, Math.round(img.width * scale));
            const targetH = Math.max(1, Math.round(img.height * scale));
            const canvas = document.createElement("canvas");
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext("2d");
            ctx.fillStyle = "#121614";
            ctx.fillRect(0, 0, targetW, targetH);
            ctx.drawImage(img, 0, 0, targetW, targetH);

            // Prefer uploading compressed JPEG straight to cms-media Cloud Storage to minimize DB egress
            const token = state.session && state.session.access_token;
            if (token && state.supabaseUrl && state.supabaseAnonKey) {
              const blob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", 0.78));
              if (blob && blob.size > 0) {
                try {
                  const rand = Math.random().toString(36).slice(2, 8);
                  const storagePath = `cms/${Date.now()}_${rand}.jpg`;
                  const upRes = await fetch(`${state.supabaseUrl}/storage/v1/object/cms-media/${storagePath}`, {
                    method: "POST",
                    headers: {
                      apikey: state.supabaseAnonKey,
                      Authorization: `Bearer ${token}`,
                      "Content-Type": "image/jpeg",
                      "x-upsert": "true",
                      "Cache-Control": "public, max-age=31536000, immutable"
                    },
                    body: blob
                  });
                  if (upRes.ok) {
                    resolve(`${state.supabaseUrl}/storage/v1/object/public/cms-media/${storagePath}`);
                    return;
                  }
                } catch (_) {
                  // Fall back safely to compressed data URL if Storage upload fails
                }
              }
            }

            const dataUrl = canvas.toDataURL("image/jpeg", 0.75);
            resolve(dataUrl);
          } catch (e) {
            reject(new Error("Could not optimize image. Try a smaller JPG or PNG image."));
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function buildBannerCard(banner, canManage) {
    const cfg = parseBannerConfig(banner.hero_image_key);
    const theme = bannerThemeStyle(cfg.theme);
    const actionObj = BANNER_ACTIONS.find((a) => a.key === cfg.actionRoute) || BANNER_ACTIONS[0];
    const updatedLabel = formatTimestamp(banner.updated_at);

    const actions = [];
    if (canManage) {
      actions.push(
        el("button", {
          className: "btn btn-outline btn-sm",
          type: "button",
          text: "Edit Banner",
          onClick: () => openBannerModal(banner)
        })
      );
      actions.push(
        el("button", {
          className: "btn btn-outline btn-sm",
          type: "button",
          text: banner.published ? "Hide Banner" : "Publish Live",
          onClick: async () => {
            try {
              const nextPub = !banner.published;
              await mutateTable(
                "PATCH",
                "/rest/v1/website_content?id=eq." + encodeURIComponent(banner.id),
                { published: nextPub },
                {
                  module: "WEBSITE_CONTENT_MANAGEMENT",
                  action: nextPub ? "PUBLISH_BANNER" : "HIDE_BANNER",
                  targetId: banner.id,
                  summary: (nextPub ? "Published" : "Hid") + " top banner: " + (banner.headline || banner.page_title)
                }
              );
              showToast(nextPub ? "Banner is now live on the app Home screen." : "Banner hidden from users.");
              await refreshAllData(false);
            } catch (err) {
              showToast(err.message || "Could not update banner status.");
            }
          }
        })
      );
      actions.push(
        el("button", {
          className: "btn btn-danger btn-sm",
          type: "button",
          text: "Delete",
          onClick: () =>
            confirmDelete(
              "Delete Top Banner?",
              "Permanently delete '" + (banner.headline || banner.page_title || "Banner") + "' from the MILA app?",
              async () => {
                await mutateTable(
                  "DELETE",
                  "/rest/v1/website_content?id=eq." + encodeURIComponent(banner.id),
                  null,
                  {
                    module: "WEBSITE_CONTENT_MANAGEMENT",
                    action: "DELETE_BANNER",
                    targetId: banner.id,
                    summary: "Deleted top banner: " + (banner.headline || banner.page_title)
                  }
                );
                showToast("Banner deleted.");
              }
            )
        })
      );
    }

    const previewImg = banner.hero_image_url
      ? el("img", {
          src: banner.hero_image_url,
          alt: banner.headline || "Banner preview",
          style: "width:100%;max-height:180px;object-fit:cover;border-radius:10px;border:1px solid rgba(212,175,122,0.35);margin-bottom:8px;"
        })
      : null;

    return el("div", { className: "record-card", style: "background:" + theme.bg + ";border-color:" + theme.accent + "55;" }, [
      previewImg,
      el("div", { className: "record-top" }, [
        el("div", { style: "display:flex;gap:6px;flex-wrap:wrap;align-items:center;" }, [
          pill(banner.page_title || "ANNOUNCEMENT", "gold"),
          pill(banner.published ? "LIVE IN APP" : "HIDDEN DRAFT", banner.published ? "emerald" : "muted"),
          cfg.showPopup ? pill("AUTO-POPUP ON OPEN", "gold") : null
        ])
      ]),
      banner.eyebrow ? el("div", { className: "record-small", style: "color:" + theme.accent + ";font-weight:600;letter-spacing:0.8px;", text: banner.eyebrow.toUpperCase() }) : null,
      el("div", { className: "record-title", text: banner.headline || "Untitled Banner" }),
      banner.subheadline ? el("div", { className: "record-meta", text: banner.subheadline }) : null,
      banner.body_copy && banner.body_copy !== banner.subheadline
        ? el("div", { className: "record-small", text: "Popup Details: " + banner.body_copy.slice(0, 140) + (banner.body_copy.length > 140 ? "..." : "") })
        : null,
      el("div", {
        className: "record-small",
        text: "Button: '" + (banner.cta_label || "Explore Details") + "' → " + actionObj.label + (updatedLabel ? " • Updated: " + updatedLabel : "")
      }),
      actions.length ? el("div", { className: "record-actions" }, actions) : null
    ]);
  }

  function openBannerModal(existing) {
    const isEdit = Boolean(existing && existing.id);
    const existingCfg = parseBannerConfig(existing ? existing.hero_image_key : "");

    let imageDataUrl = existing && existing.hero_image_url ? String(existing.hero_image_url) : "";
    let selectedTag = existing && existing.page_title ? existing.page_title : "NEW OPENING ALERT";
    let selectedTheme = existingCfg.theme || "gold";
    let selectedAction = existingCfg.actionRoute || "contact_us";
    let autoPopupEnabled = existing ? existingCfg.showPopup : true;
    let isPublished = existing ? Boolean(existing.published) : true;

    const tagSelect = el(
      "select",
      { style: "width:100%;" },
      BANNER_TAG_PRESETS.map((t) => el("option", { value: t, text: t }))
    );
    if (BANNER_TAG_PRESETS.includes(selectedTag)) {
      tagSelect.value = selectedTag;
    }

    const customTagInput = el("input", {
      type: "text",
      placeholder: "Or type custom tag (e.g. GRAND LAUNCH, SPECIAL AD)",
      value: selectedTag
    });
    tagSelect.addEventListener("change", () => {
      customTagInput.value = tagSelect.value;
      updateLivePreview();
    });
    customTagInput.addEventListener("input", () => updateLivePreview());

    const eyebrowInput = el("input", {
      type: "text",
      placeholder: "e.g. GOA • OPENING Q3 2027",
      value: existing ? (existing.eyebrow || "") : ""
    });
    const headlineInput = el("input", {
      type: "text",
      placeholder: "e.g. Upcoming Luxury Resort Pre-Opening — North Goa",
      value: existing ? (existing.headline || "") : ""
    });
    const subheadlineInput = el("input", {
      type: "text",
      placeholder: "Short 1-line tagline shown on the top banner",
      value: existing ? (existing.subheadline || "") : ""
    });
    const detailsInput = el("textarea", {
      rows: "4",
      placeholder: "Full announcement, project highlights, dates, or ad details shown when people tap the banner or see the popup..."
    });
    detailsInput.value = existing ? (existing.body_copy || "") : "";

    const ctaInput = el("input", {
      type: "text",
      placeholder: "e.g. Explore Project / Enquire Now / Apply Now",
      value: existing ? (existing.cta_label || "Explore Project") : "Explore Project"
    });

    const themeSelect = el(
      "select",
      { style: "width:100%;" },
      BANNER_THEMES.map((t) => el("option", { value: t.key, text: t.label }))
    );
    themeSelect.value = selectedTheme;
    themeSelect.addEventListener("change", () => {
      selectedTheme = themeSelect.value;
      updateLivePreview();
    });

    const actionSelect = el(
      "select",
      { style: "width:100%;" },
      BANNER_ACTIONS.map((a) => el("option", { value: a.key, text: a.label }))
    );
    actionSelect.value = selectedAction;
    actionSelect.addEventListener("change", () => {
      selectedAction = actionSelect.value;
    });

    const imageStatusText = el("div", {
      className: "record-small",
      text: imageDataUrl ? "Custom banner image attached." : "Optional: Upload any poster, ad graphic, or project photo from your phone gallery."
    });

    const imageUrlInput = el("input", {
      type: "url",
      placeholder: "Or paste an image URL (https://...)",
      value: imageDataUrl.startsWith("http") ? imageDataUrl : ""
    });
    imageUrlInput.addEventListener("input", () => {
      const val = imageUrlInput.value.trim();
      if (val) {
        imageDataUrl = val;
        imageStatusText.textContent = "Using external image URL.";
      } else if (imageDataUrl.startsWith("http")) {
        imageDataUrl = "";
        imageStatusText.textContent = "No image attached (using luxury designed banner).";
      }
      updateLivePreview();
    });

    const fileInput = el("input", {
      type: "file",
      accept: "image/*",
      style: "display:none;"
    });
    const choosePhotoBtn = el("button", {
      className: "btn btn-outline btn-full",
      type: "button",
      text: "Upload Poster / Photo from Phone Gallery",
      onClick: () => fileInput.click()
    });
    fileInput.addEventListener("change", async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      imageStatusText.textContent = "Optimizing image for mobile app...";
      choosePhotoBtn.disabled = true;
      choosePhotoBtn.textContent = "Optimizing photo...";
      try {
        imageDataUrl = await compressBannerImageFile(file);
        imageUrlInput.value = "";
        const kb = Math.round((imageDataUrl.length * 0.75) / 1024);
        imageStatusText.textContent = "Photo uploaded & ready (" + kb + " KB)! Tap 'Post Live Banner' below.";
        updateLivePreview();
      } catch (err) {
        imageStatusText.textContent = err.message || "Image upload failed.";
        showToast(err.message || "Image upload failed.");
      } finally {
        choosePhotoBtn.disabled = false;
        choosePhotoBtn.textContent = imageDataUrl ? "Change Uploaded Poster / Photo" : "Upload Poster / Photo from Phone Gallery";
      }
    });

    const removeImageBtn = el("button", {
      className: "btn btn-outline btn-sm",
      type: "button",
      text: "Remove Image",
      onClick: () => {
        imageDataUrl = "";
        imageUrlInput.value = "";
        fileInput.value = "";
        choosePhotoBtn.textContent = "Upload Poster / Photo from Phone Gallery";
        imageStatusText.textContent = "Image removed. Using MILA luxury designed banner.";
        updateLivePreview();
      }
    });

    const popupCheck = el("input", { type: "checkbox", checked: autoPopupEnabled, style: "width:auto;" });
    popupCheck.addEventListener("change", () => {
      autoPopupEnabled = popupCheck.checked;
      updateLivePreview();
    });

    const pubCheck = el("input", { type: "checkbox", checked: isPublished, style: "width:auto;" });
    pubCheck.addEventListener("change", () => {
      isPublished = pubCheck.checked;
    });

    const modalErrorBox = el("div", { className: "error-box hidden" });

    const previewBox = el("div", {
      style: "border-radius:12px;overflow:hidden;border:1px solid rgba(212,175,122,0.6);margin-bottom:12px;"
    });

    function updateLivePreview() {
      clearNode(previewBox);
      const t = bannerThemeStyle(themeSelect.value);
      previewBox.style.background = t.bg;
      previewBox.style.borderColor = t.accent;
      if (imageDataUrl) {
        previewBox.appendChild(
          el("img", {
            src: imageDataUrl,
            alt: "Live preview",
            style: "width:100%;max-height:170px;object-fit:cover;display:block;"
          })
        );
      }
      previewBox.appendChild(
        el("div", { style: "padding:12px;display:flex;flex-direction:column;gap:5px;" }, [
          el("div", { style: "display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;" }, [
            el("span", {
              style: "font-size:10px;font-weight:700;letter-spacing:1px;padding:3px 8px;border-radius:999px;border:1px solid " + t.accent + ";color:" + t.accent + ";",
              text: (customTagInput.value.trim() || "ANNOUNCEMENT").toUpperCase()
            }),
            popupCheck.checked
              ? el("span", { style: "font-size:10px;color:#F3EFE6;opacity:0.85;", text: "Auto-Popup Enabled" })
              : null
          ]),
          eyebrowInput.value.trim()
            ? el("div", { style: "font-size:11px;color:" + t.accent + ";letter-spacing:1px;font-weight:600;", text: eyebrowInput.value.trim().toUpperCase() })
            : null,
          el("div", { style: "font-size:16px;font-weight:700;color:#F3EFE6;", text: headlineInput.value.trim() || "Your Banner Headline Appears Here" }),
          subheadlineInput.value.trim()
            ? el("div", { style: "font-size:12px;color:#D6D0C4;", text: subheadlineInput.value.trim() })
            : null,
          el("div", { style: "margin-top:4px;display:flex;justify-content:flex-end;" }, [
            el("span", {
              style: "font-size:11px;font-weight:700;padding:5px 10px;border-radius:6px;background:" + t.accent + ";color:#121614;",
              text: (ctaInput.value.trim() || "Explore Project") + " →"
            })
          ])
        ])
      );
    }

    eyebrowInput.addEventListener("input", updateLivePreview);
    headlineInput.addEventListener("input", updateLivePreview);
    subheadlineInput.addEventListener("input", updateLivePreview);
    ctaInput.addEventListener("input", updateLivePreview);
    updateLivePreview();

    const bodyNodes = [
      modalErrorBox,
      el("div", { className: "eyebrow", style: "margin-bottom:6px;", text: "LIVE APP BANNER PREVIEW (TOP OF HOME SCREEN)" }),
      previewBox,
      el("div", { className: "field" }, [
        el("label", { text: "Upload Banner Poster / Ad Image" }),
        fileInput,
        choosePhotoBtn,
        el("div", { style: "display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:8px;flex-wrap:wrap;" }, [
          imageStatusText,
          removeImageBtn
        ])
      ]),
      buildFormField("Or Paste Image URL (Optional)", imageUrlInput),
      buildFormField("Alert Type Preset", tagSelect),
      buildFormField("Banner Tag Label *", customTagInput),
      buildFormField("Small Badge (City / Launch Date)", eyebrowInput),
      buildFormField("Banner Headline *", headlineInput),
      buildFormField("Short Subtitle (Shown on Banner)", subheadlineInput),
      buildFormField("Full Upcoming Project / Ad Details (Shown in Popup)", detailsInput),
      buildFormField("Banner Color Design Theme", themeSelect),
      buildFormField("Button Text", ctaInput),
      buildFormField("When User Taps Button", actionSelect),
      el("label", { style: "display:flex;gap:8px;align-items:center;margin:10px 0;font-size:13px;" }, [
        popupCheck,
        el("span", { text: "Show as a Popup Alert when users open the app" })
      ]),
      el("label", { style: "display:flex;gap:8px;align-items:center;margin:8px 0;font-size:13px;" }, [
        pubCheck,
        el("span", { text: "Published (Show live at the top of the app Home screen right now)" })
      ])
    ];

    const saveBtn = el("button", {
      className: "btn btn-gold",
      type: "button",
      text: isEdit ? "Save Banner Changes" : "Post Live Banner",
      onClick: async () => {
        modalErrorBox.classList.add("hidden");
        const headline = headlineInput.value.trim();
        const tagLabel = customTagInput.value.trim() || "ANNOUNCEMENT";
        if (!headline) {
          modalErrorBox.textContent = "Please enter a Banner Headline before posting.";
          modalErrorBox.classList.remove("hidden");
          showToast("Please enter a Banner Headline.");
          return;
        }
        saveBtn.disabled = true;
        saveBtn.textContent = "Posting...";
        try {
          const payload = {
            page_title: tagLabel,
            eyebrow: eyebrowInput.value.trim(),
            headline: headline,
            subheadline: subheadlineInput.value.trim(),
            body_copy: detailsInput.value.trim() || subheadlineInput.value.trim(),
            hero_image_key: serializeBannerConfig(themeSelect.value, popupCheck.checked, actionSelect.value),
            hero_image_url: imageDataUrl || null,
            cta_label: ctaInput.value.trim() || "Explore Details",
            published: pubCheck.checked,
            updated_by: state.admin && state.admin.uid ? state.admin.uid : null
          };
          if (isEdit) {
            await mutateTable(
              "PATCH",
              "/rest/v1/website_content?id=eq." + encodeURIComponent(existing.id),
              payload,
              {
                module: "WEBSITE_CONTENT_MANAGEMENT",
                action: "UPDATE_BANNER",
                targetId: existing.id,
                summary: "Updated top banner: " + headline
              }
            );
            showToast("Banner updated live!");
          } else {
            const slug = headline.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 32) || "promo";
            payload.page_key = "banner_" + slug + "_" + Date.now();
            await mutateTable(
              "POST",
              "/rest/v1/website_content",
              payload,
              {
                module: "WEBSITE_CONTENT_MANAGEMENT",
                action: "CREATE_BANNER",
                targetId: payload.page_key,
                summary: "Posted top banner: " + headline
              }
            );
            showToast("Top banner posted live to the MILA app!");
          }
          closeModal();
          await refreshAllData(false);
        } catch (err) {
          const msg = (err && err.message) || "Could not save banner.";
          modalErrorBox.textContent = msg;
          modalErrorBox.classList.remove("hidden");
          showToast(msg);
          saveBtn.disabled = false;
          saveBtn.textContent = isEdit ? "Save Banner Changes" : "Post Live Banner";
        }
      }
    });

    openModal(
      isEdit ? "Edit Top Banner & Popup" : "Create / Upload Top Banner & Popup",
      bodyNodes,
      [
        el("button", { className: "btn btn-outline", type: "button", text: "Cancel", onClick: closeModal }),
        saveBtn
      ]
    );
  }

  function renderPromoBanners(container) {
    const writable = canWrite("banners");
    const banners = getPromoBanners();
    const addBtn = writable
      ? el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "+ Create / Upload Banner",
          onClick: () => openBannerModal(null)
        })
      : null;

    container.appendChild(
      renderModuleHeader(
        "Top Banner & Popup Alerts",
        "Upload ads, opening alerts, or upcoming project posters. Active banners appear right at the top of the app Home screen and open a rich popup on tap (or automatically on launch).",
        addBtn
      )
    );

    const list = el("div", { className: "records-list" });
    if (!banners.length) {
      list.appendChild(
        el("div", {
          className: "empty-state",
          text: "No banners created yet. Tap '+ Create / Upload Banner' above to design a luxury alert or upload your own poster image."
        })
      );
    } else {
      banners.forEach((b) => list.appendChild(buildBannerCard(b, writable)));
    }
    container.appendChild(list);
  }

  function renderPdfStudiosQuickStrip(container, activeId) {
    const allowedIds = new Set(allowedModules().map((m) => m.id));
    const items = [
      { id: "invoices", label: "Invoices (PDF)" },
      { id: "quotations", label: "Quotations (PDF)" },
      { id: "service_proposal", label: "Service Proposal Checklist (PDF)" },
      { id: "transformation_proposal", label: "Transformation Proposals (PDF)" },
      { id: "service_agreement", label: "Staffing Service Agreement (PDF)" },
      { id: "shareholder_agreement", label: "Shareholder Agreement (PDF)" },
      { id: "mou_pdf", label: "MOU (PDF)" },
      { id: "founder_agreement", label: "Founder Agreement (PDF)" },
      { id: "terms_pdf", label: "Terms & Conditions (PDF)" }
    ].filter((it) => allowedIds.has(it.id));
    if (items.length < 2) return;
    container.appendChild(
      el(
        "div",
        {
          style: "display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;"
        },
        items.map((it) =>
          el("button", {
            type: "button",
            className: it.id === activeId ? "btn btn-gold btn-sm" : "btn btn-outline btn-sm",
            text: it.label,
            onClick: () => {
              if (it.id !== activeId) setModule(it.id);
            }
          })
        )
      )
    );
  }

  function renderClientInvoicesLauncher(container) {
    renderPdfStudiosQuickStrip(container, "invoices");
    if (window.MilaBillingCloudSync && typeof window.MilaBillingCloudSync.renderCloudStatusBanner === "function") {
      window.MilaBillingCloudSync.renderCloudStatusBanner(container, el, {
        onRefreshView: () => renderActiveModule()
      });
    }
    const studioHost = el("div");
    container.appendChild(studioHost);
    if (window.MilaInvoiceStudio && typeof window.MilaInvoiceStudio.render === "function") {
      window.MilaInvoiceStudio.render(studioHost, {
        mode: "invoice",
        showToast,
        defaultLogoPath: "./icon-192.png",
        adminClients: state.data.clients || [],
        adminEnquiries: state.data.enquiries || []
      });
      return;
    }
    renderModuleHeader(
      studioHost,
      "MILA Client Invoices",
      "Reload this page to load the MILA Invoice PDF Studio."
    );
  }

  function renderClientQuotationsLauncher(container) {
    renderPdfStudiosQuickStrip(container, "quotations");
    if (window.MilaBillingCloudSync && typeof window.MilaBillingCloudSync.renderCloudStatusBanner === "function") {
      window.MilaBillingCloudSync.renderCloudStatusBanner(container, el, {
        onRefreshView: () => renderActiveModule()
      });
    }
    const studioHost = el("div");
    container.appendChild(studioHost);
    if (window.MilaInvoiceStudio && typeof window.MilaInvoiceStudio.render === "function") {
      window.MilaInvoiceStudio.render(studioHost, {
        mode: "quotation",
        showToast,
        defaultLogoPath: "./icon-192.png",
        adminClients: state.data.clients || [],
        adminEnquiries: state.data.enquiries || [],
        onOpenInvoice: () => setModule("invoices"),
        onOpenProposal: () => setModule("service_proposal"),
        onOpenTransformationProposal: () => setModule("transformation_proposal")
      });
      return;
    }
    renderModuleHeader(
      studioHost,
      "MILA Client Quotations",
      "Reload this page to load the MILA Quotation PDF Studio."
    );
  }

  function renderServiceProposalLauncher(container) {
    renderPdfStudiosQuickStrip(container, "service_proposal");
    const studioHost = el("div");
    container.appendChild(studioHost);
    if (window.MilaProposalStudio && typeof window.MilaProposalStudio.render === "function") {
      window.MilaProposalStudio.render(studioHost, {
        showToast,
        defaultLogoPath: "./icon-192.png",
        onOpenQuotation: () => setModule("quotations")
      });
      return;
    }
    renderModuleHeader(
      studioHost,
      "MILA Service Proposal Checklist (PDF)",
      "Reload this page to load the MILA Service Selection Proposal PDF Studio."
    );
  }

  function renderServiceAgreementLauncher(container) {
    renderPdfStudiosQuickStrip(container, "service_agreement");
    if (window.MilaBillingCloudSync && typeof window.MilaBillingCloudSync.renderCloudStatusBanner === "function") {
      window.MilaBillingCloudSync.renderCloudStatusBanner(container, el, {
        onRefreshView: () => renderActiveModule()
      });
    }
    const studioHost = el("div");
    container.appendChild(studioHost);
    if (window.MilaTermsStudio && typeof window.MilaTermsStudio.render === "function") {
      window.MilaTermsStudio.render(studioHost, {
        mode: "service_agreement",
        showToast,
        defaultLogoPath: "./icon-192.png",
        adminClients: state.data.clients || [],
        adminEnquiries: state.data.enquiries || []
      });
      return;
    }
    renderModuleHeader(
      studioHost,
      "MILA Hospitality Staffing Service Agreement (PDF)",
      "Reload this page to load the MILA Service Agreement PDF Studio."
    );
  }

  function renderShareholderAgreementLauncher(container) {
    renderPdfStudiosQuickStrip(container, "shareholder_agreement");
    if (window.MilaBillingCloudSync && typeof window.MilaBillingCloudSync.renderCloudStatusBanner === "function") {
      window.MilaBillingCloudSync.renderCloudStatusBanner(container, el, {
        onRefreshView: () => renderActiveModule()
      });
    }
    const studioHost = el("div");
    container.appendChild(studioHost);
    if (window.MilaShareholderStudio && typeof window.MilaShareholderStudio.render === "function") {
      window.MilaShareholderStudio.render(studioHost, {
        showToast,
        defaultLogoPath: "./icon-192.png"
      });
      return;
    }
    renderModuleHeader(
      studioHost,
      "MILA Shareholder & Partnership Agreement (PDF)",
      "Reload this page to load the MILA Shareholder & Partnership Agreement Studio."
    );
  }

  function renderTermsPdfLauncher(container) {
    renderPdfStudiosQuickStrip(container, "terms_pdf");
    if (window.MilaBillingCloudSync && typeof window.MilaBillingCloudSync.renderCloudStatusBanner === "function") {
      window.MilaBillingCloudSync.renderCloudStatusBanner(container, el, {
        onRefreshView: () => renderActiveModule()
      });
    }
    const studioHost = el("div");
    container.appendChild(studioHost);
    if (window.MilaTermsStudio && typeof window.MilaTermsStudio.render === "function") {
      window.MilaTermsStudio.render(studioHost, {
        mode: "terms",
        showToast,
        defaultLogoPath: "./icon-192.png",
        adminClients: state.data.clients || [],
        adminEnquiries: state.data.enquiries || []
      });
      return;
    }
    renderModuleHeader(
      studioHost,
      "MILA Terms & Conditions (PDF)",
      "Reload this page to load the MILA Terms & Conditions PDF Studio."
    );
  }

  function renderMouPdfLauncher(container) {
    renderPdfStudiosQuickStrip(container, "mou_pdf");
    const studioHost = el("div");
    container.appendChild(studioHost);
    if (window.MilaMouFounderStudio && typeof window.MilaMouFounderStudio.render === "function") {
      window.MilaMouFounderStudio.render(studioHost, {
        mode: "mou",
        showToast,
        defaultLogoPath: "./icon-192.png",
        adminClients: state.data.clients || [],
        adminEnquiries: state.data.enquiries || []
      });
      return;
    }
    renderModuleHeader(
      studioHost,
      "MILA Memorandum of Understanding (PDF)",
      "Reload this page to load the MILA MOU PDF Studio."
    );
  }

  function renderFounderAgreementLauncher(container) {
    renderPdfStudiosQuickStrip(container, "founder_agreement");
    const studioHost = el("div");
    container.appendChild(studioHost);
    if (window.MilaMouFounderStudio && typeof window.MilaMouFounderStudio.render === "function") {
      window.MilaMouFounderStudio.render(studioHost, {
        mode: "founder",
        showToast,
        defaultLogoPath: "./icon-192.png"
      });
      return;
    }
    renderModuleHeader(
      studioHost,
      "MILA Founder Agreement (PDF)",
      "Reload this page to load the MILA Founder Agreement PDF Studio."
    );
  }

  function renderTransformationProposalLauncher(container) {
    renderPdfStudiosQuickStrip(container, "transformation_proposal");
    const studioHost = el("div");
    container.appendChild(studioHost);
    if (window.MilaTransformationProposalStudio && typeof window.MilaTransformationProposalStudio.render === "function") {
      window.MilaTransformationProposalStudio.render(studioHost, {
        showToast,
        defaultLogoPath: "./icon-192.png"
      });
      return;
    }
    renderModuleHeader(
      studioHost,
      "MILA Transformation Proposals (PDF)",
      "Reload this page to load the Transformation Proposal PDF Studio."
    );
  }

  function renderActiveModule() {
    const mod = MODULES.find((m) => m.id === state.activeModule) || MODULES[0];
    const groupEl = document.getElementById("topbarGroupLabel");
    if (groupEl) groupEl.textContent = mod.group || "MILA Admin";
    document.getElementById("topbarModuleTitle").textContent = mod.label;
    const container = document.getElementById("moduleContent");
    clearNode(container);

    switch (mod.id) {
      case "overview": renderOverview(container); break;
      case "invoices": renderClientInvoicesLauncher(container); break;
      case "quotations": renderClientQuotationsLauncher(container); break;
      case "service_proposal": renderServiceProposalLauncher(container); break;
      case "transformation_proposal": renderTransformationProposalLauncher(container); break;
      case "service_agreement": renderServiceAgreementLauncher(container); break;
      case "shareholder_agreement": renderShareholderAgreementLauncher(container); break;
      case "mou_pdf": renderMouPdfLauncher(container); break;
      case "founder_agreement": renderFounderAgreementLauncher(container); break;
      case "terms_pdf": renderTermsPdfLauncher(container); break;
      case "growth_hub":
        if (window.MilaAdminIntegrations) {
          window.MilaAdminIntegrations.renderGrowthHub(container, getHubCtx());
        }
        break;
      case "website_visitors":
        if (window.MilaVisitorTracker) {
          window.MilaVisitorTracker.renderWebsiteVisitors(container, getHubCtx());
        }
        break;
      case "users": renderAppUsers(container); break;
      case "clients": renderClients(container); break;
      case "enquiries": renderEnquiries(container); break;
      case "ai_chats": renderAiChats(container); break;
      case "vacancies": renderVacancies(container); break;
      case "candidates": renderCandidates(container); break;
      case "cvs": renderCvDatabase(container); break;
      case "applications": renderApplications(container); break;
      case "notifications": renderNotifications(container); break;
      case "banners": renderPromoBanners(container); break;
      case "services":
        renderServicesManager(container);
        break;
      case "portfolio":
        renderPortfolioManager(container);
        break;
      case "testimonials":
        renderReviewsManager(container);
        break;
      case "team":
        renderCmsTable(container, {
          moduleId: "team",
          table: "team_members",
          auditModule: "TEAM_MANAGEMENT",
          title: "Leadership & Team",
          subtitle: "Manage MILA Hospitality advisors and partners",
          singular: "Team Member",
          addLabel: "Add Team Member",
          items: state.data.team,
          getTitle: (t) => (t.full_name || "") + " — " + (t.designation || ""),
          getBadge: (t) => t.division_name || "",
          getBody: (t) => (t.specialty || "") + " • " + (t.credentials || ""),
          fields: [
            { key: "full_name", label: "Full Name *" },
            { key: "designation", label: "Designation *" },
            { key: "division_name", label: "Division", defaultValue: "MILA Consultancy" },
            { key: "specialty", label: "Specialty" },
            { key: "years_experience", label: "Years Experience", type: "number", defaultValue: 12 },
            { key: "credentials", label: "Credentials", type: "textarea" },
            { key: "sort_order", label: "Sort Order", type: "number", defaultValue: 1 }
          ],
          onBeforeCreate: (p) => { p.image_key = "hero_hotel"; }
        });
        break;
      case "frontend_builder":
        renderFrontEndBuilder(container);
        break;
      case "home_hero":
        renderHomeHeroManager(container);
        break;
      case "track_record":
        renderTrackRecordManager(container);
        break;
      case "divisions":
        renderDivisionsManager(container);
        break;
      case "mixology_spotlight":
        renderMixologySpotlightManager(container);
        break;
      case "contact_info":
        renderContactInfoManager(container);
        break;
      case "cms_about":
      case "cms_services_page":
      case "cms_industries":
      case "cms_expertise":
      case "cms_portfolio_page":
      case "cms_careers_page":
        if (window.MilaInnerPagesCms && typeof window.MilaInnerPagesCms.render === "function") {
          window.MilaInnerPagesCms.render(mod.id, container, {
            state,
            el,
            pill,
            clearNode,
            renderModuleHeader,
            openModal,
            closeModal,
            showToast,
            apiFetch,
            logAudit,
            refreshAllData,
            compressBannerImageFile,
            canWrite,
            setModule
          });
        }
        break;
      case "pages":
        renderCmsTable(container, {
          moduleId: "pages",
          table: "website_content",
          auditModule: "WEBSITE_CONTENT_MANAGEMENT",
          title: "Website & App Content",
          subtitle: "Edit headlines, copy, and call-to-action labels",
          singular: "Page Content",
          addLabel: "Add Page",
          items: (state.data.pages || []).filter((p) => !isPromoBannerRow(p) && !isContactDetailsRow(p) && !isHomeHeroRow(p) && !isDivisionRow(p) && !isDivisionConfigRow(p) && !isTrackMetricRow(p) && !isTrackRecordConfigRow(p) && !isHomeBlockRow(p) && !isCustomHomeSectionRow(p) && !isInnerPageConfigRow(p)),
          getTitle: (p) => (p.page_title || "") + " (" + (p.page_key || "") + ")",
          getBadge: (p) => p.eyebrow || "",
          getBody: (p) => p.headline || p.body_copy || "",
          fields: [
            { key: "page_key", label: "Page Key *" },
            { key: "page_title", label: "Page Title *" },
            { key: "eyebrow", label: "Eyebrow" },
            { key: "headline", label: "Headline" },
            { key: "subheadline", label: "Subheadline" },
            { key: "body_copy", label: "Body Copy", type: "textarea" },
            { key: "cta_label", label: "CTA Label", defaultValue: "Explore Services" }
          ],
          onBeforeCreate: (p) => { p.hero_image_key = "hero_hotel"; }
        });
        break;
      case "admins": renderAdmins(container); break;
      case "settings": renderSettings(container); break;
      case "logs": renderLogs(container); break;
    }
  }

  // Bootstrap DOM listeners
  document.addEventListener("DOMContentLoaded", () => {
    const urlInput = document.getElementById("cfgSupabaseUrl");
    const keyInput = document.getElementById("cfgSupabaseKey");
    urlInput.value = state.supabaseUrl;
    keyInput.value = state.supabaseAnonKey;
    updateConnectionBadge();
    if (!state.supabaseUrl || !state.supabaseAnonKey) {
      document.getElementById("connectionDetails").open = true;
    }

    document.getElementById("saveConnBtn").addEventListener("click", () => {
      const nextUrl = normalizeSupabaseUrl(urlInput.value);
      const nextKey = normalizeSupabaseKey(keyInput.value);
      urlInput.value = nextUrl;
      keyInput.value = nextKey;
      if (!isValidSupabaseUrl(nextUrl)) {
        showToast("Please enter a valid https:// Supabase Project URL.");
        return;
      }
      if (!nextKey) {
        showToast("Please enter your Supabase Publishable/Anon Key.");
        return;
      }
      if (isSecretSupabaseKey(nextKey)) {
        showToast("Do not use a Secret / service_role key here. Use the public Publishable or Legacy anon key.");
        return;
      }
      state.supabaseUrl = nextUrl;
      state.supabaseAnonKey = nextKey;
      savePublicEndpoint(nextUrl, nextKey);
      updateConnectionBadge();
      document.getElementById("connectionDetails").open = false;
      showToast("Connection saved on this device — now just sign in with email & password.");
    });

    function syncTypedEndpointFromInputs() {
      const typedUrl = normalizeSupabaseUrl(urlInput.value);
      const typedKey = normalizeSupabaseKey(keyInput.value);
      if (isValidSupabaseUrl(typedUrl) && typedKey) {
        state.supabaseUrl = typedUrl;
        state.supabaseAnonKey = typedKey;
        if (!isSecretSupabaseKey(typedKey)) {
          savePublicEndpoint(typedUrl, typedKey);
        }
        updateConnectionBadge();
      }
    }

    document.getElementById("loginForm").addEventListener("submit", (e) => {
      e.preventDefault();
      syncTypedEndpointFromInputs();
      setLoginNotice("", "");
      handleLogin(
        document.getElementById("adminEmail").value,
        document.getElementById("adminPassword").value
      );
    });

    const openForgotBtn = document.getElementById("openForgotBtn");
    if (openForgotBtn) {
      openForgotBtn.addEventListener("click", () => setLoginMode("forgot_request"));
    }
    const backToLoginFromReqBtn = document.getElementById("backToLoginFromReqBtn");
    if (backToLoginFromReqBtn) {
      backToLoginFromReqBtn.addEventListener("click", () => setLoginMode("password"));
    }
    const backToLoginFromVerifyBtn = document.getElementById("backToLoginFromVerifyBtn");
    if (backToLoginFromVerifyBtn) {
      backToLoginFromVerifyBtn.addEventListener("click", () => setLoginMode("password"));
    }
    const resendResetOtpBtn = document.getElementById("resendResetOtpBtn");
    if (resendResetOtpBtn) {
      resendResetOtpBtn.addEventListener("click", () => {
        const resetEmailInput = document.getElementById("resetAdminEmail");
        if (resetEmailInput && state.pendingResetEmail) {
          resetEmailInput.value = state.pendingResetEmail;
        }
        setLoginMode("forgot_request");
      });
    }

    const forgotOtpRequestForm = document.getElementById("forgotOtpRequestForm");
    if (forgotOtpRequestForm) {
      forgotOtpRequestForm.addEventListener("submit", (e) => {
        e.preventDefault();
        syncTypedEndpointFromInputs();
        handleSendResetOtp(document.getElementById("resetAdminEmail").value);
      });
    }

    const forgotOtpVerifyForm = document.getElementById("forgotOtpVerifyForm");
    if (forgotOtpVerifyForm) {
      forgotOtpVerifyForm.addEventListener("submit", (e) => {
        e.preventDefault();
        syncTypedEndpointFromInputs();
        handleVerifyOtpAndResetPassword(
          document.getElementById("resetOtpCode").value,
          document.getElementById("resetNewPassword").value,
          document.getElementById("resetConfirmPassword").value
        );
      });
    }

    document.getElementById("refreshBtn").addEventListener("click", () => refreshAllData(true, false));
    const liveStatusPill = document.getElementById("liveStatusPill");
    if (liveStatusPill) {
      liveStatusPill.addEventListener("click", () => {
        if (navigator.onLine === false) {
          updateLiveStatusIndicator("offline");
          showToast("Device is offline. Live sync resumes when internet returns.", true);
          return;
        }
        refreshAllData(true, false);
      });
    }
    updateLiveStatusIndicator(navigator.onLine === false ? "offline" : "live");
    window.addEventListener("online", () => updateLiveStatusIndicator("live"));
    window.addEventListener("offline", () => updateLiveStatusIndicator("offline"));
    if ("serviceWorker" in navigator) {
      let reloadedForSw = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (reloadedForSw) return;
        reloadedForSw = true;
        window.location.reload();
      });
      navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then((reg) => {
        try { reg.update(); } catch (_) {}
      }).catch(() => {});
    }
    const changePasswordBtn = document.getElementById("changePasswordBtn");
    if (changePasswordBtn) {
      changePasswordBtn.addEventListener("click", openChangePasswordModal);
    }
    const sidebarChangePasswordBtn = document.getElementById("sidebarChangePasswordBtn");
    if (sidebarChangePasswordBtn) {
      sidebarChangePasswordBtn.addEventListener("click", () => {
        closeMobileDrawer();
        openChangePasswordModal();
      });
    }
    document.getElementById("signOutBtn").addEventListener("click", handleSignOut);
    const sidebarSignOutBtn = document.getElementById("sidebarSignOutBtn");
    if (sidebarSignOutBtn) {
      sidebarSignOutBtn.addEventListener("click", () => {
        closeMobileDrawer();
        handleSignOut();
      });
    }
    const sidebarSearchInput = document.getElementById("sidebarSearchInput");
    if (sidebarSearchInput) {
      sidebarSearchInput.addEventListener("input", (e) => {
        state.sidebarQuery = e.target.value || "";
        renderSidebar();
      });
    }

    // Permanently lock MILA Admin Portal to MILA Obsidian Black & Champagne Gold app theme
    document.body.classList.remove("theme-modern");
    try {
      localStorage.removeItem("mila_admin_theme_mode");
      localStorage.removeItem("mila_admin_theme_mode_v2");
    } catch (_) {}

    const topbarEnqBtn = document.getElementById("topbarEnqBtn");
    if (topbarEnqBtn) {
      topbarEnqBtn.addEventListener("click", () => setModule("enquiries"));
    }

    const topbarBellBtn = document.getElementById("topbarBellBtn");
    if (topbarBellBtn) {
      topbarBellBtn.addEventListener("click", () => setModule("website_visitors"));
    }

    const topbarAdminChip = document.getElementById("topbarAdminChip");
    if (topbarAdminChip) {
      topbarAdminChip.addEventListener("click", openChangePasswordModal);
    }

    const topbarGlobalSearch = document.getElementById("topbarGlobalSearch");
    if (topbarGlobalSearch) {
      topbarGlobalSearch.addEventListener("input", (e) => {
        const q = e.target.value || "";
        state.sidebarQuery = q;
        if (sidebarSearchInput) sidebarSearchInput.value = q;
        renderSidebar();
      });
      topbarGlobalSearch.addEventListener("keydown", (e) => {
        if (e.key !== "Enter") return;
        const q = String(topbarGlobalSearch.value || "").trim().toLowerCase();
        if (!q) return;
        const match = allowedModules().find(
          (m) =>
            m.label.toLowerCase().includes(q) ||
            (m.desc || "").toLowerCase().includes(q) ||
            m.id.toLowerCase().includes(q)
        );
        if (match) {
          setModule(match.id);
          topbarGlobalSearch.blur();
        }
      });
    }
    const sidebarCloseBtn = document.getElementById("sidebarCloseBtn");
    if (sidebarCloseBtn) {
      sidebarCloseBtn.addEventListener("click", closeMobileDrawer);
    }
    document.getElementById("modalCloseBtn").addEventListener("click", closeModal);
    document.getElementById("modalBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "modalBackdrop") closeModal();
    });
    const sidebar = document.getElementById("sidebar");
    const sidebarBackdrop = document.getElementById("sidebarBackdrop");
    document.getElementById("mobileMenuBtn").addEventListener("click", () => {
      if (sidebar.classList.contains("open")) {
        closeMobileDrawer();
      } else {
        openMobileDrawer();
      }
    });
    if (sidebarBackdrop) {
      sidebarBackdrop.addEventListener("click", closeMobileDrawer);
    }

    // Keep token silently synced across tabs without ever auto-refreshing or blinking the UI
    window.addEventListener("storage", (e) => {
      if (e.key !== SESSION_LOCAL_STORAGE_KEY) return;
      if (!e.newValue) return;
      try {
        const latest = JSON.parse(e.newValue);
        if (latest && latest.accessToken && Number(latest.tokenExpiresAt || 0) > state.tokenExpiresAt) {
          state.token = latest.accessToken;
          state.tokenExpiresAt = Number(latest.tokenExpiresAt);
        }
      } catch {
        // ignore parse error
      }
    });

    // Silently keep auth token alive when returning from another app — NEVER re-render or blink the screen
    let lastResumeCheckAt = 0;
    async function handleAppResume() {
      const now = Date.now();
      if (now - lastResumeCheckAt < 5000) return;
      lastResumeCheckAt = now;
      if (state.admin && state.token) {
        const latest = readLocalSavedSession();
        if (latest && latest.accessToken && Number(latest.tokenExpiresAt || 0) > state.tokenExpiresAt) {
          state.token = latest.accessToken;
          state.tokenExpiresAt = Number(latest.tokenExpiresAt);
        }
        // Quietly renew JWT only if close to expiry — never triggers a page refresh or UI blink
        if (state.tokenExpiresAt > 0 && now >= state.tokenExpiresAt - 600_000) {
          await refreshAdminSession({ requireVerify: false, forceRotate: true });
        }
      } else if (!state.isRestoringSession) {
        await restoreSavedAdminSession();
      }
    }

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) handleAppResume();
    });

    // Automatically restore saved admin session on launch so admin stays logged in until Sign Out
    restoreSavedAdminSession();
  });
})();
