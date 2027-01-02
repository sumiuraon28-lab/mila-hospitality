(() => {
  "use strict";

  const FALLBACK_CONFIG = {
    supabaseUrl: "",
    supabaseAnonKey: ""
  };

  const DEFAULT_CONTACT = {
    email: "info@milahospitalityconsultant.in",
    phone: "+91 91879 42421",
    responseWindow: "Partner Response Window: Within 1 Business Day (IST)",
    deskNote:
      "Connect directly with our partner desk for luxury hotel pre-openings, restaurant & café setups, signature bar & mixology labs, or executive hospitality recruitment."
  };

  const DEFAULT_METRICS = [
    { figure: "15+", label: "Years Experience", detail: "Indian & International Hospitality" },
    { figure: "30+", label: "Pre-Opening Projects", detail: "Hotels, Resorts & Heritage Properties" },
    { figure: "20+", label: "Café & Restaurant Setups", detail: "Fine Dining, Roasteries & Lounges" },
    { figure: "13+", label: "Indian Cities Covered", detail: "Pan-India On-Site Advisory & Hiring" }
  ];

  const DEFAULT_REGIONS = [
    {
      region: "Mumbai & Western India",
      detail: "Luxury urban hotels, fine dining, craft cocktail lounges, and café launches."
    },
    {
      region: "New Delhi & NCR",
      detail: "Upper-upscale hospitality advisory, banqueting, and executive search."
    },
    {
      region: "Bengaluru & South India",
      detail: "Specialty coffee concepts, roasteries, business hotels, and multi-unit F&B."
    },
    {
      region: "Rajasthan, Goa & Leisure Corridors",
      detail: "Heritage resort pre-openings, destination retreats, and seasonal brigades."
    }
  ];

  const DEFAULT_SERVICES = [
    {
      id: "pre-opening",
      service_type: "HOSPITALITY_PRE_OPENING",
      division_name: "MILA Consultancy",
      title: "Hospitality Pre-Opening Consultancy",
      subtitle: "Turnkey Critical Path & Opening Governance",
      summary:
        "Complete pre-opening orchestration for luxury hotels, heritage properties, and destination resorts across India.",
      detailed_description:
        "Drawing on 30+ hospitality pre-opening mandates across India, MILA stewards every phase from architectural handover and OS&E procurement to staffing, trial runs, and commercial launch.",
      services_included: [
        "Master pre-opening critical path & budget control",
        "OS&E / FF&E specification & vendor audits",
        "Departmental SOP creation & dry-run commissioning"
      ],
      owner_benefits: [
        "Eliminate costly launch delays and CAPEX overruns",
        "Achieve brand-standard guest readiness from Day 1"
      ],
      deliverables: [
        "Master Pre-Opening Critical Path Tracker",
        "Complete Departmental SOP & Quality Manual",
        "Opening Readiness & Trial-Run Audit Report"
      ],
      typical_timeline: "4 – 12 Months",
      image: "./assets/palace-resort.jpg"
    },
    {
      id: "restaurant-cafe",
      service_type: "RESTAURANT_CAFE_DEVELOPMENT",
      division_name: "MILA Consultancy",
      title: "Restaurant & Café Development",
      subtitle: "Culinary Architecture, Kitchen Flow & Launch",
      summary:
        "Commercial restaurant, specialty coffee, and dining setups built for repeatable margins and guest retention.",
      detailed_description:
        "Across 20+ café and restaurant setups, MILA bridges culinary creativity with back-of-house ergonomics, recipe costing, vendor sourcing, and launch execution.",
      services_included: [
        "Kitchen & café bar ergonomic workflow planning",
        "Recipe standardization & food-cost engineering",
        "Vendor onboarding & opening brigade training"
      ],
      owner_benefits: [
        "Disciplined food-cost ratios from opening month",
        "Faster table turns without compromising luxury service"
      ],
      deliverables: [
        "BOH & FOH Space Allocation Blueprint",
        "Standardized Recipe & Margin Matrix",
        "Launch Playbook & Opening Checklist"
      ],
      typical_timeline: "2 – 6 Months",
      image: "./assets/fine-dining.jpg"
    },
    {
      id: "bar-beverage",
      service_type: "BAR_BEVERAGE_CONSULTANCY",
      division_name: "MILA Academy & Expertise",
      title: "Bar & Beverage Consultancy",
      subtitle: "Signature Craft Cocktail & Beverage Architecture",
      summary:
        "Signature craft cocktail programs, ergonomic speed-bar design, and high-margin beverage curation.",
      detailed_description:
        "Led by specialist beverage directors, MILA designs bespoke cocktail identities, zero-waste prep laboratories, glassware standards, and profitable pour-cost controls.",
      services_included: [
        "Signature cocktail & zero-proof menu engineering",
        "Speed-bar station design & ice program setup",
        "Pour-cost control, inventory & bartender mastery"
      ],
      owner_benefits: [
        "Higher beverage check averages and repeat destination traffic",
        "Consistent execution across shifts with reduced wastage"
      ],
      deliverables: [
        "Signature Beverage Bible & Spec Cards",
        "Ergonomic Bar Station Layout Plan",
        "Beverage Costing & Inventory SOPs"
      ],
      typical_timeline: "6 – 12 Weeks",
      image: "./assets/mixology-bar.jpg"
    },
    {
      id: "sop-management",
      service_type: "MANAGEMENT_SOLUTIONS",
      division_name: "MILA Consultancy",
      title: "SOP Systems & Turnaround Advisory",
      subtitle: "Operational Excellence & Margin Discipline",
      summary:
        "Comprehensive SOP architecture, mystery audits, cost engineering, and operational turnaround for existing venues.",
      detailed_description:
        "We diagnose revenue leakage, guest-experience friction, and labor inefficiencies to install measurable departmental standards across rooms, culinary, and service.",
      services_included: [
        "End-to-end FOH, BOH & Rooms SOP manuals",
        "Food, beverage & labor P&L turnaround audits",
        "Monthly KPI dashboards & leadership coaching"
      ],
      owner_benefits: [
        "Immediate visibility into cost leakage and wastage",
        "Repeatable brand quality across multi-unit outlets"
      ],
      deliverables: [
        "Diagnostic Operational Audit Report",
        "Departmental SOP Binder & Training Deck",
        "90-Day Margin Recovery Roadmap"
      ],
      typical_timeline: "6 – 10 Weeks",
      image: "./assets/management-solutions.jpg"
    },
    {
      id: "recruitment",
      service_type: "RECRUITMENT_TALENT_ACQUISITION",
      division_name: "MILA Talent",
      title: "Hospitality Recruitment & Executive Search",
      subtitle: "Vetted Leadership & Pre-Opening Brigades",
      summary:
        "Competency-tested General Managers, Executive Chefs, Head Mixologists, and complete launch teams across India.",
      detailed_description:
        "Our hospitality specialists assess candidates through live culinary tastings, mixology evaluations, and leadership panels—delivering teams that stay and perform.",
      services_included: [
        "C-suite, GM, Executive Chef & HOD executive search",
        "Bulk pre-opening brigade hiring across all departments",
        "Practical skill assessments & reference verification"
      ],
      owner_benefits: [
        "Dramatically lower attrition during critical launch quarters",
        "Pre-vetted hospitality specialists ready to deploy pan-India"
      ],
      deliverables: [
        "Shortlisted Candidate Dossiers & Assessment Scores",
        "Organizational Chart & Payroll Benchmarking",
        "Structured 30-60-90 Day Onboarding Plan"
      ],
      typical_timeline: "3 – 8 Weeks",
      image: "./assets/executive-recruitment.jpg"
    },
    {
      id: "academy-training",
      service_type: "HOSPITALITY_TRAINING",
      division_name: "MILA Academy & Expertise",
      title: "Hospitality Training & Service Academy",
      subtitle: "Luxury Etiquette, Upselling & Bar Mastery",
      summary:
        "Hands-on workshops that elevate guest protocol, wine & cocktail service, and supervisory leadership.",
      detailed_description:
        "Custom on-property bootcamps built around your exact menu, service sequence, and guest profile—turning frontline staff into confident hospitality ambassadors.",
      services_included: [
        "Luxury guest choreography & table-side etiquette",
        "Hands-on mixology, coffee & beverage mastery",
        "Supervisor coaching & shift-briefing discipline"
      ],
      owner_benefits: [
        "Higher guest review scores and organic repeat visits",
        "Measurable uplift in beverage & dessert check averages"
      ],
      deliverables: [
        "Custom Property Training Curriculum",
        "Practical Assessment Scorecards per Associate",
        "Post-Training Mystery Audit Check-in"
      ],
      typical_timeline: "2 – 6 Weeks",
      image: "./assets/hospitality-training.jpg"
    }
  ];

  const DEFAULT_PORTFOLIO = [
    {
      title: "Heritage Palace Resort Pre-Opening",
      category: "Luxury Resort • Rajasthan",
      location: "Udaipur & Jaipur Corridor",
      summary:
        "Full pre-opening governance, rooms & F&B SOP architecture, executive recruitment, and destination dining launch for a flagship heritage retreat.",
      outcome: "Delivered guest-ready launch on schedule with 4.9★ opening guest rating.",
      image: "./assets/palace-resort.jpg"
    },
    {
      title: "Signature Botanical Cocktail Lounge",
      category: "Bar & Mixology • Mumbai",
      location: "Mumbai",
      summary:
        "Zero-waste botanical beverage lab, ergonomic speed-bar design, and bespoke cocktail program engineered for peak bar profitability.",
      outcome: "+34% beverage check uplift and 19% pour-cost discipline in Quarter 1.",
      image: "./assets/mixology-bar.jpg"
    },
    {
      title: "All-Day Fine Dining & Specialty Café Group",
      category: "Restaurant & Café Setup • Bengaluru",
      location: "Bengaluru & Pune",
      summary:
        "Concept positioning, kitchen & espresso bar workflow blueprints, standardized recipe costing, and complete opening brigade mobilization.",
      outcome: "Scaled smoothly to multi-unit operations with turnkey SOP consistency.",
      image: "./assets/fine-dining.jpg"
    },
    {
      title: "Boutique Business Hotel Turnaround",
      category: "SOPs & Recruitment • New Delhi NCR",
      location: "New Delhi NCR",
      summary:
        "Operational audit, departmental SOP overhaul, leadership placements, and frontline luxury service academy across rooms and banqueting.",
      outcome: "Reduced staff attrition by 42% and lifted banquet revenues within 90 days.",
      image: "./assets/concept-design.jpg"
    }
  ];

  const DEFAULT_TESTIMONIALS = [
    {
      quote:
        "MILA brought disciplined international pre-opening governance to our heritage property. Every SOP, vendor audit, and leadership placement ran like clockwork.",
      author_name: "Vikramaditya Singh",
      author_role: "Managing Director, Heritage Luxury Resort • Rajasthan",
      rating: 5
    },
    {
      quote:
        "Our bar program became the city's talking point within weeks of opening. Their signature mixology team engineered both theater and razor-sharp pour costs.",
      author_name: "Ananya Deshmukh",
      author_role: "Founder, Craft Cocktail Lounge & Dining • Mumbai",
      rating: 5
    },
    {
      quote:
        "From kitchen ergonomics to hiring our Executive Chef and café supervisors, MILA saved us months of trial and error on our multi-city café launch.",
      author_name: "Rohan Mehta",
      author_role: "Co-Founder, Specialty Roastery & Bistro • Bengaluru",
      rating: 5
    }
  ];

  const state = {
    contact: { ...DEFAULT_CONTACT, hasCmsOverride: false },
    metrics: [...DEFAULT_METRICS],
    regionsHeading: "Regional Coverage & Enquiry Desk",
    regions: [...DEFAULT_REGIONS],
    serviceFilter: "all",
    services: [...DEFAULT_SERVICES],
    portfolio: [...DEFAULT_PORTFOLIO],
    vacancies: [],
    testimonials: [...DEFAULT_TESTIMONIALS]
  };

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.entries(attrs).forEach(([k, v]) => {
        if (v === undefined || v === null) return;
        if (k === "className") {
          node.className = String(v);
        } else if (k === "text") {
          node.textContent = String(v);
        } else if (k.startsWith("on") && typeof v === "function") {
          node.addEventListener(k.slice(2).toLowerCase(), v);
        } else {
          node.setAttribute(k, String(v));
        }
      });
    }
    if (Array.isArray(children)) {
      children.forEach((child) => {
        if (child) node.appendChild(child);
      });
    }
    return node;
  }

  function clear(node) {
    while (node && node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function isSafeImage(url) {
    const val = String(url || "").trim();
    if (!val) return false;
    if (val.startsWith("./") || val.startsWith("assets/")) return true;
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(val)) return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === "https:";
    } catch {
      return false;
    }
  }

  function serviceImageFor(svc, idx) {
    if (isSafeImage(svc.image_url)) return svc.image_url;
    if (isSafeImage(svc.image)) return svc.image;
    const type = String(svc.service_type || "").toUpperCase();
    if (type.includes("BAR") || type.includes("BEVERAGE")) return "./assets/mixology-bar.jpg";
    if (type.includes("RESTAURANT") || type.includes("CAFE")) return "./assets/fine-dining.jpg";
    if (type.includes("RECRUIT") || type.includes("TALENT")) return "./assets/executive-recruitment.jpg";
    if (type.includes("TRAIN") || type.includes("ACADEMY")) return "./assets/hospitality-training.jpg";
    if (type.includes("CONCEPT")) return "./assets/concept-design.jpg";
    if (type.includes("MANAGE") || type.includes("SOP")) return "./assets/management-solutions.jpg";
    const pool = [
      "./assets/palace-resort.jpg",
      "./assets/fine-dining.jpg",
      "./assets/mixology-bar.jpg",
      "./assets/management-solutions.jpg",
      "./assets/executive-recruitment.jpg",
      "./assets/hospitality-training.jpg"
    ];
    return pool[idx % pool.length];
  }

  function portfolioImageFor(item, idx) {
    if (isSafeImage(item.image_url)) return item.image_url;
    if (isSafeImage(item.image)) return item.image;
    const key = String(item.image_key || "").toLowerCase();
    if (key.includes("mixology") || key.includes("bar")) return "./assets/mixology-bar.jpg";
    if (key.includes("dining") || key.includes("restaurant")) return "./assets/fine-dining.jpg";
    if (key.includes("hero") || key.includes("hotel")) return "./assets/hero-hotel.jpg";
    if (key.includes("concept") || key.includes("cafe")) return "./assets/concept-design.jpg";
    if (key.includes("manage") || key.includes("sop")) return "./assets/management-solutions.jpg";
    if (key.includes("recruit")) return "./assets/executive-recruitment.jpg";
    if (key.includes("train")) return "./assets/hospitality-training.jpg";
    const pool = [
      "./assets/palace-resort.jpg",
      "./assets/mixology-bar.jpg",
      "./assets/fine-dining.jpg",
      "./assets/concept-design.jpg"
    ];
    return pool[idx % pool.length];
  }

  function loadConfig() {
    const cfg = window.MILA_SITE_CONFIG || FALLBACK_CONFIG;
    const url = String(cfg.supabaseUrl || "").trim().replace(/\/+$/, "");
    const key = String(cfg.supabaseAnonKey || "").trim();
    return { url, key };
  }

  async function supaGet(path) {
    const { url, key } = loadConfig();
    if (!url || !key) return null;
    const res = await fetch(url + path, {
      cache: "no-store",
      headers: {
        apikey: key,
        Authorization: "Bearer " + key
      }
    });
    if (!res.ok) return null;
    return res.json();
  }

  function renderMetrics() {
    const grid = document.getElementById("metrics-grid");
    if (!grid) return;
    const list = state.metrics.length ? state.metrics : DEFAULT_METRICS;
    clear(grid);
    list.slice(0, 4).forEach((m) => {
      grid.appendChild(
        el("div", { className: "metric-card" }, [
          el("div", { className: "metric-figure", text: m.figure || "" }),
          el("div", { className: "metric-label", text: m.label || "" }),
          el("div", { className: "metric-detail", text: m.detail || "" })
        ])
      );
    });
  }

  function renderRegions() {
    const headingEl = document.getElementById("regions-heading");
    const listEl = document.getElementById("regions-list");
    if (headingEl && state.regionsHeading) {
      headingEl.textContent = state.regionsHeading;
    }
    if (!listEl) return;
    clear(listEl);
    const list = state.regions.length ? state.regions : DEFAULT_REGIONS;
    list.forEach((r) => {
      if (!r.region && !r.detail) return;
      listEl.appendChild(
        el("div", { className: "region-row" }, [
          el("strong", { text: r.region || "India" }),
          el("span", { text: r.detail || "" })
        ])
      );
    });
  }

  function renderContact() {
    const phoneItem = document.getElementById("contact-phone-item");
    const emailItem = document.getElementById("contact-email-item");
    const phoneDisplay = document.getElementById("contact-phone-link");
    const emailDisplay = document.getElementById("contact-email-link");
    const responseEl = document.getElementById("contact-response-window");
    const deskNoteEl = document.getElementById("contact-desk-note");
    const footerPhoneRow = document.getElementById("footer-phone-row");
    const footerEmailRow = document.getElementById("footer-email-row");
    const footerPhone = document.getElementById("footer-phone-link");
    const footerEmail = document.getElementById("footer-email-link");
    const floatingWa = document.getElementById("floating-concierge");

    const cleanPhone = state.contact.hasCmsOverride
      ? String(state.contact.phone || "").trim()
      : String(state.contact.phone || DEFAULT_CONTACT.phone).trim();
    const cleanEmail = state.contact.hasCmsOverride
      ? String(state.contact.email || "").trim()
      : String(state.contact.email || DEFAULT_CONTACT.email).trim();

    if (phoneItem) phoneItem.hidden = !cleanPhone;
    if (emailItem) emailItem.hidden = !cleanEmail;
    if (footerPhoneRow) footerPhoneRow.hidden = !cleanPhone;
    if (footerEmailRow) footerEmailRow.hidden = !cleanEmail;

    if (phoneDisplay && cleanPhone) {
      phoneDisplay.textContent = cleanPhone;
      phoneDisplay.href = "tel:" + cleanPhone.replace(/\s+/g, "");
    }
    if (emailDisplay && cleanEmail) {
      emailDisplay.textContent = cleanEmail;
      emailDisplay.href = "mailto:" + cleanEmail;
    }
    if (responseEl) {
      responseEl.textContent = state.contact.responseWindow || DEFAULT_CONTACT.responseWindow;
    }
    if (deskNoteEl) {
      deskNoteEl.textContent = state.contact.deskNote || DEFAULT_CONTACT.deskNote;
    }
    if (footerPhone && cleanPhone) {
      footerPhone.textContent = cleanPhone;
      footerPhone.href = "tel:" + cleanPhone.replace(/\s+/g, "");
    }
    if (footerEmail && cleanEmail) {
      footerEmail.textContent = cleanEmail;
      footerEmail.href = "mailto:" + cleanEmail;
    }
    if (floatingWa) {
      const digits = cleanPhone.replace(/[^\d]/g, "");
      if (digits.length >= 7) {
        floatingWa.hidden = false;
        floatingWa.href =
          "https://wa.me/" +
          digits +
          "?text=" +
          encodeURIComponent("Hello MILA Hospitality Consultant, I would like to discuss a hospitality mandate.");
      } else {
        floatingWa.hidden = true;
      }
    }
  }

  function openServiceModal(svc) {
    const backdrop = document.getElementById("service-modal");
    const titleEl = document.getElementById("modal-service-title");
    const subEl = document.getElementById("modal-service-subtitle");
    const bodyEl = document.getElementById("modal-service-body");
    if (!backdrop || !titleEl || !subEl || !bodyEl) return;

    titleEl.textContent = svc.title || "Consultancy Practice";
    subEl.textContent =
      (svc.division_name ? svc.division_name + " • " : "") +
      (svc.typical_timeline ? "Typical Timeline: " + svc.typical_timeline : svc.subtitle || "");

    clear(bodyEl);
    bodyEl.appendChild(
      el("p", {
        className: "section-desc",
        text: svc.detailed_description || svc.summary || ""
      })
    );

    const sections = [
      { label: "Services Included", items: svc.services_included },
      { label: "Owner Benefits", items: svc.owner_benefits },
      { label: "Key Deliverables", items: svc.deliverables }
    ];

    sections.forEach((sec) => {
      if (!Array.isArray(sec.items) || !sec.items.length) return;
      bodyEl.appendChild(el("div", { className: "modal-section-label", text: sec.label }));
      const ul = el("ul", { className: "bullet-list" });
      sec.items.forEach((item) => {
        ul.appendChild(el("li", { text: String(item) }));
      });
      bodyEl.appendChild(ul);
    });

    const ctaBtn = el("button", {
      type: "button",
      className: "btn btn-gold",
      text: "Request Proposal for This Practice",
      onClick: () => {
        closeServiceModal();
        prefillConsultation(svc.title || svc.service_type || "Hospitality Pre-Opening Consultancy");
      }
    });
    bodyEl.appendChild(el("div", { className: "form-actions" }, [ctaBtn]));

    backdrop.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeServiceModal() {
    const backdrop = document.getElementById("service-modal");
    if (!backdrop) return;
    backdrop.hidden = true;
    document.body.style.overflow = "";
  }

  function prefillConsultation(serviceLabel) {
    const select = document.getElementById("enquiry-service");
    const contactSec = document.getElementById("contact");
    if (select && serviceLabel) {
      const match = Array.from(select.options).find(
        (opt) =>
          opt.value.toLowerCase() === serviceLabel.toLowerCase() ||
          opt.textContent.toLowerCase().includes(serviceLabel.toLowerCase())
      );
      if (match) {
        select.value = match.value;
      } else {
        const customOpt = el("option", { value: serviceLabel, text: serviceLabel });
        select.appendChild(customOpt);
        select.value = serviceLabel;
      }
    }
    if (contactSec) {
      contactSec.scrollIntoView({ behavior: "smooth" });
    }
  }

  function matchesDivisionFilter(svc, filterKey) {
    if (filterKey === "all") return true;
    const hay = (
      String(svc.division_name || "") +
      " " +
      String(svc.service_type || "") +
      " " +
      String(svc.title || "")
    ).toLowerCase();
    if (filterKey === "talent") return hay.includes("talent") || hay.includes("recruit");
    if (filterKey === "academy") {
      return hay.includes("academy") || hay.includes("train") || hay.includes("bar") || hay.includes("mixolog") || hay.includes("beverage");
    }
    if (filterKey === "consultancy") {
      return !hay.includes("talent") && !hay.includes("recruit") && !hay.includes("academy");
    }
    return true;
  }

  function renderServices() {
    const grid = document.getElementById("services-grid");
    if (!grid) return;
    clear(grid);

    const source = state.services.length ? state.services : DEFAULT_SERVICES;
    const filtered = source.filter((svc) => matchesDivisionFilter(svc, state.serviceFilter));
    const list = (filtered.length ? filtered : source).slice(0, 6);

    list.forEach((svc, idx) => {
      const card = el("button", {
        type: "button",
        className: "cmn-svc-photo-card",
        "aria-label": "Inspect " + (svc.title || "MILA Hospitality Service"),
        onClick: () => openServiceModal(svc)
      }, [
        el("img", {
          src: serviceImageFor(svc, idx),
          alt: svc.title || "MILA Hospitality Service",
          loading: "lazy"
        }),
        el("span", { className: "cmn-svc-photo-scrim", "aria-hidden": "true" }),
        el("span", { className: "cmn-svc-photo-label" }, [
          el("span", { className: "cmn-svc-photo-title", text: svc.title || "Advisory Practice" }),
          el("span", { className: "cmn-svc-photo-meta", text: "Explore Scope \u2192" })
        ])
      ]);

      grid.appendChild(card);
    });
  }

  function makeCircleInitials(name) {
    const words = String(name || "M")
      .replace(/[^a-zA-Z0-9\s]/g, " ")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!words.length) return "MH";
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  }

  function buildPortfolioBadgeCard(item, idx, fallbackActionLabel) {
    const projectName = item.property_name || item.title || "Hospitality Engagement";
    const loc = item.location || item.city || "";
    const imgSrc = portfolioImageFor(item, idx);
    const hasCustomHref = Boolean(item.href);

    const badgeVisual = el("div", { className: "cmn-pf-circle" }, [
      el("img", {
        src: imgSrc,
        alt: projectName,
        loading: "lazy"
      }),
      el("span", { className: "cmn-pf-circle-ring", "aria-hidden": "true" })
    ]);

    const nameEl = el("h4", { className: "cmn-pf-name", text: projectName });
    const locEl = loc ? el("span", { className: "cmn-pf-loc", text: loc }) : null;

    const btn = hasCustomHref
      ? el("a", {
          href: item.href,
          className: "cmn-pf-btn",
          text: fallbackActionLabel || "EXPLORE CITY"
        })
      : el("button", {
          type: "button",
          className: "cmn-pf-btn",
          text: fallbackActionLabel || "VIEW MANDATE",
          onClick: () => prefillConsultation(projectName)
        });

    return el("article", { className: "cmn-pf-item" }, [badgeVisual, nameEl, locEl, btn]);
  }

  function renderPortfolio() {
    const host = document.getElementById("portfolio-grid");
    if (!host) return;
    clear(host);

    const list = state.portfolio.length ? state.portfolio : DEFAULT_PORTFOLIO;

    const barItems = [];
    const cafeItems = [];
    const turnkeyItems = [];

    list.forEach((item, idx) => {
      const hay = [
        item.category,
        item.sector,
        item.filter_group,
        item.property_name,
        item.title,
        item.summary
      ]
        .join(" ")
        .toLowerCase();

      const entry = { item, idx };
      if (hay.includes("bar") || hay.includes("lounge") || hay.includes("mixolog") || hay.includes("pub") || hay.includes("brew")) {
        barItems.push(entry);
      } else if (hay.includes("caf") || hay.includes("coffee") || hay.includes("bakery") || hay.includes("restaurant") || hay.includes("dining")) {
        cafeItems.push(entry);
      } else {
        turnkeyItems.push(entry);
      }
    });

    // Helper to build each clean category band
    const appendGroup = (titleNodes, entries, colsClass, btnLabel) => {
      if (!entries.length) return;
      const head = el("h3", { className: "cmn-pf-group-title" }, titleNodes);
      const grid = el("div", { className: "cmn-pf-row " + colsClass });
      entries.forEach(({ item, idx }) => {
        grid.appendChild(buildPortfolioBadgeCard(item, idx, btnLabel));
      });
      host.appendChild(el("div", { className: "cmn-pf-group" }, [head, grid]));
    };

    const barDisplay = barItems.length ? barItems : list.slice(0, 1).map((item, idx) => ({ item, idx }));
    const cafeDisplay = cafeItems.length ? cafeItems : list.slice(1, 2).map((item, idx) => ({ item, idx: idx + 1 }));
    const turnkeyDisplay = turnkeyItems.length ? turnkeyItems : list.slice(0, 3).map((item, idx) => ({ item, idx }));

    appendGroup(
      [el("span", { text: "Resto Bar & Nightlife" })],
      barDisplay,
      barDisplay.length >= 4 ? "cmn-pf-row--5" : "cmn-pf-row--center",
      "ENQUIRE NOW"
    );

    appendGroup(
      [el("span", { text: "Caf\u00e9 & Restaurant" })],
      cafeDisplay,
      cafeDisplay.length >= 4 ? "cmn-pf-row--5" : "cmn-pf-row--center",
      "ENQUIRE NOW"
    );

    appendGroup(
      [
        el("span", { className: "cmn-white", text: "Turnkey " }),
        el("span", { text: "Projects" })
      ],
      turnkeyDisplay.slice(0, 3),
      "cmn-pf-row--3",
      "SIMILAR MANDATE"
    );

    // Pan-India Regional Hubs band (mirrors screenshot 11 "Our International Clients" 5-circle row)
    const hubs = [
      { title: "Bengaluru", location: "HQ \u2022 Karnataka", image: "./assets/concept-design.jpg", href: "./services/hospitality-consultant-bangalore.html" },
      { title: "Mumbai & Pune", location: "Maharashtra", image: "./assets/mixology-bar.jpg", href: "./services/hospitality-consultant-mumbai-pune.html" },
      { title: "Delhi NCR", location: "North India", image: "./assets/hero-hotel.jpg", href: "./services/hospitality-consultant-delhi-ncr.html" },
      { title: "Goa & Coastal", location: "Leisure Hub", image: "./assets/palace-resort.jpg", href: "./services/hospitality-consultant-goa.html" },
      { title: "Hyderabad", location: "Telangana", image: "./assets/fine-dining.jpg", href: "./services/hospitality-consultant-hyderabad.html" }
    ];
    appendGroup(
      [
        el("span", { className: "cmn-white", text: "Our " }),
        el("span", { text: "Pan-India " }),
        el("span", { className: "cmn-white", text: "Presence" })
      ],
      hubs.map((item, idx) => ({ item, idx })),
      "cmn-pf-row--5",
      "EXPLORE HUB"
    );
  }

  function renderVacancies() {
    const grid = document.getElementById("careers-grid");
    if (!grid) return;
    clear(grid);

    const list = state.vacancies.length
      ? state.vacancies.slice(0, 6)
      : [
          {
            title: "Pre-Opening General Manager",
            property_tier: "Luxury Heritage Resort",
            location: "Rajasthan",
            compensation: "Competitive Leadership Package",
            summary:
              "Lead full pre-opening commissioning, departmental SOP rollout, and commercial launch for a flagship luxury resort."
          },
          {
            title: "Head Mixologist & Beverage Manager",
            property_tier: "Craft Cocktail Lounge & Fine Dining",
            location: "Mumbai",
            compensation: "Industry-Leading + Incentives",
            summary:
              "Spearhead bespoke cocktail R&D, bar lab inventory discipline, and high-touch guest beverage theatre."
          },
          {
            title: "Executive Chef — All-Day Dining & Roastery",
            property_tier: "Multi-Unit Specialty Café Group",
            location: "Bengaluru",
            compensation: "Competitive Executive Package",
            summary:
              "Oversee central culinary standards, seasonal menu engineering, food-cost governance, and brigade mentorship."
          }
        ];

    list.forEach((job) => {
      const rawMandates = Array.isArray(job.key_mandates) ? job.key_mandates : [];
      const bannerEntry = rawMandates.find((m) => String(m || "").startsWith("__MILA_BANNER__:"));
      const taglineEntry = rawMandates.find((m) => String(m || "").startsWith("__MILA_TAGLINE__:"));
      const rawBannerUrl = bannerEntry ? String(bannerEntry).slice("__MILA_BANNER__:".length).trim() : "";
      const bannerUrl = isSafeImage(rawBannerUrl) ? rawBannerUrl : "";
      const tagline = taglineEntry ? String(taglineEntry).slice("__MILA_TAGLINE__:".length).trim() : "";

      const metaRow = el("div", { className: "job-meta-row" }, [
        job.location
          ? el("span", {
              className: "meta-chip job-location-chip",
              text: "📍 " + job.location
            })
          : null,
        job.property_tier ? el("span", { className: "meta-chip", text: job.property_tier }) : null,
        job.experience_required
          ? el("span", { className: "meta-chip", text: job.experience_required })
          : null
      ]);

      const shareMsg = [
        "MILA Hospitality Consultant — Hiring Now!",
        "Role: " + (job.title || "Hospitality Vacancy"),
        job.location ? "Location: " + job.location : "",
        job.compensation ? "Compensation: " + job.compensation : "",
        "Zero Candidate Fee + Rs. 3,000 Retention Reward (after 60 days).",
        "Apply directly: https://milahospitalityconsultant.in/app"
      ]
        .filter(Boolean)
        .join("\n");

      const footer = el("div", { className: "card-footer" }, [
        el("span", {
          className: "job-comp",
          text: job.compensation || "Competitive Hospitality Band"
        }),
        el("div", { className: "job-footer-actions" }, [
          el("a", {
            href: "https://wa.me/?text=" + encodeURIComponent(shareMsg),
            target: "_blank",
            rel: "noopener noreferrer",
            className: "btn-share-mini",
            "aria-label": "Share " + (job.title || "job") + " on WhatsApp",
            text: "Share"
          }),
          el("a", {
            href: "./app/",
            className: "btn btn-gold btn-sm",
            text: "Apply Now"
          })
        ])
      ]);

      const body = el("div", { className: "card-body" }, [
        metaRow,
        el("h3", { className: "card-title", text: job.title || "Hospitality Leadership Role" }),
        tagline
          ? el("div", {
              className: "job-tagline-strip",
              text: "✨ " + tagline
            })
          : null,
        !bannerUrl
          ? el("p", {
              className: "card-text",
              text: job.summary || "Submit your CV and department profile via the MILA Talent app."
            })
          : null,
        footer
      ]);

      const cardAttrs = bannerUrl
        ? { className: "job-card job-card--poster" }
        : {
            className: "job-card job-card--backdrop",
            style:
              "background-image:linear-gradient(180deg, rgba(12,18,15,0.72) 0%, rgba(12,18,15,0.92) 55%, rgba(12,18,15,0.98) 100%), url('./assets/retention-hospitality-team.jpg');"
          };

      grid.appendChild(
        el("article", cardAttrs, [
          bannerUrl
            ? el("div", { className: "job-banner-wrap" }, [
                el("img", {
                  src: bannerUrl,
                  alt: job.title || "Hospitality Requirement Poster",
                  className: "job-banner-img",
                  loading: "lazy"
                })
              ])
            : null,
          body
        ])
      );
    });
  }

  let activeTestimonialIndex = 0;

  function renderTestimonials() {
    const host = document.getElementById("testimonials-grid");
    if (!host) return;
    clear(host);

    const list = (state.testimonials.length ? state.testimonials : DEFAULT_TESTIMONIALS).slice(0, 6);
    if (!list.length) return;
    if (activeTestimonialIndex >= list.length) activeTestimonialIndex = 0;

    const current = list[activeTestimonialIndex];
    const starsCount = Math.max(1, Math.min(5, Number(current.rating || 5)));

    const bubble = el("blockquote", {
      className: "cmn-testi-bubble",
      text: "\u201C" + String(current.quote || current.testimonial_text || "").trim() + "\u201D"
    });

    const author = el("div", { className: "cmn-testi-author" }, [
      el("div", { className: "cmn-testi-stars", text: "\u2605".repeat(starsCount) }),
      el("div", {
        className: "cmn-testi-name",
        text: current.author_name || current.client_name || "Hospitality Partner"
      }),
      el("div", {
        className: "cmn-testi-role",
        text: current.author_role || current.company_context || "MILA Client"
      })
    ]);

    const controls = list.length > 1
      ? el("div", { className: "cmn-testi-controls" }, [
          el("button", {
            type: "button",
            className: "cmn-testi-arrow",
            "aria-label": "Previous testimonial",
            text: "\u2190",
            onClick: () => {
              activeTestimonialIndex = (activeTestimonialIndex - 1 + list.length) % list.length;
              renderTestimonials();
            }
          }),
          el(
            "div",
            { className: "cmn-testi-dots", role: "tablist", "aria-label": "Select testimonial" },
            list.map((_, i) =>
              el("button", {
                type: "button",
                className: "cmn-testi-dot" + (i === activeTestimonialIndex ? " is-active" : ""),
                "aria-label": "Show testimonial " + (i + 1),
                "aria-selected": String(i === activeTestimonialIndex),
                onClick: () => {
                  activeTestimonialIndex = i;
                  renderTestimonials();
                }
              })
            )
          ),
          el("button", {
            type: "button",
            className: "cmn-testi-arrow",
            "aria-label": "Next testimonial",
            text: "\u2192",
            onClick: () => {
              activeTestimonialIndex = (activeTestimonialIndex + 1) % list.length;
              renderTestimonials();
            }
          })
        ])
      : null;

    host.appendChild(el("div", { className: "cmn-testi-wrap" }, [bubble, author, controls]));
  }

  function applyLiveWebsiteContent(pages) {
    if (!Array.isArray(pages)) return;

    const heroRow = pages.find((p) => String(p.page_key || "").toLowerCase() === "home_hero");
    if (heroRow) {
      const badgeEl = document.getElementById("hero-badge");
      const titleEl = document.getElementById("hero-title");
      const subEl = document.getElementById("hero-subtitle");
      if (badgeEl && heroRow.eyebrow) badgeEl.textContent = String(heroRow.eyebrow).trim();
      if (titleEl && heroRow.headline) {
        const cmsHeadline = String(heroRow.headline).trim();
        const normalized = cmsHeadline.toLowerCase().replace(/\s+/g, " ");
        const isLegacyDefault = normalized === "elevating standards across hospitality";
        const isCurrentStyled =
          normalized.includes("microbrewery consultants") &&
          normalized.includes("from first idea to scale-up");
        if (!isLegacyDefault && !isCurrentStyled) titleEl.textContent = cmsHeadline;
      }
      if (subEl && heroRow.subheadline) {
        const cleanedSub = String(heroRow.subheadline)
          .trim()
          .replace(/zero-?fee\s+hospitality\s+recruitment/gi, "executive hospitality talent");
        subEl.textContent = cleanedSub;
      }
    }

    const metricRows = pages
      .filter((p) => String(p.page_key || "").toLowerCase().startsWith("track_metric_"))
      .sort((a, b) =>
        String(a.eyebrow || "99")
          .trim()
          .padStart(3, "0")
          .localeCompare(String(b.eyebrow || "99").trim().padStart(3, "0"))
      );
    if (metricRows.length) {
      state.metrics = metricRows.map((r) => ({
        figure: String(r.page_title || "").trim(),
        label: String(r.headline || "").trim(),
        detail: String(r.subheadline || "").trim()
      }));
      renderMetrics();
    }

    const contactRow = pages.find((p) => String(p.page_key || "").toLowerCase() === "contact_details");
    if (contactRow) {
      state.contact = {
        hasCmsOverride: true,
        email: String(contactRow.eyebrow || "").trim(),
        phone: String(contactRow.headline || "").trim(),
        responseWindow: String(contactRow.subheadline || "").trim() || DEFAULT_CONTACT.responseWindow,
        deskNote: String(contactRow.body_copy || "").trim() || DEFAULT_CONTACT.deskNote
      };
      renderContact();
    }

    const contactCfgRow = pages.find((p) => String(p.page_key || "").toLowerCase() === "page_cfg_contact");
    if (contactCfgRow) {
      if (contactCfgRow.eyebrow) {
        state.regionsHeading = String(contactCfgRow.eyebrow).trim();
      }
      if (typeof contactCfgRow.body_copy === "string" && contactCfgRow.body_copy.trim().startsWith("{")) {
        try {
          const parsed = JSON.parse(contactCfgRow.body_copy);
          if (Array.isArray(parsed.regions) && parsed.regions.length) {
            state.regions = parsed.regions.map((r) => ({
              region: String(r.region || "").trim(),
              detail: String(r.detail || "").trim()
            }));
          }
        } catch {
          // Keep default regions on malformed JSON
        }
      }
      renderRegions();
    }

    const aboutCfgRow = pages.find((p) => String(p.page_key || "").toLowerCase() === "page_cfg_about");
    if (aboutCfgRow) {
      const heroImg = document.getElementById("about-hero-img");
      const eyebrowEl = document.getElementById("about-eyebrow");
      const titleEl = document.getElementById("about-title");
      const descEl = document.getElementById("about-desc");
      if (heroImg && isSafeImage(aboutCfgRow.hero_image_url)) heroImg.src = String(aboutCfgRow.hero_image_url).trim();
      if (eyebrowEl && aboutCfgRow.eyebrow) eyebrowEl.textContent = String(aboutCfgRow.eyebrow).trim();
      if (titleEl && aboutCfgRow.headline) titleEl.textContent = String(aboutCfgRow.headline).trim();
      if (descEl && aboutCfgRow.subheadline) descEl.textContent = String(aboutCfgRow.subheadline).trim();

      if (typeof aboutCfgRow.body_copy === "string" && aboutCfgRow.body_copy.trim().startsWith("{")) {
        try {
          const parsed = JSON.parse(aboutCfgRow.body_copy);
          const badgeTitle = document.getElementById("about-badge-title");
          const badgeBody = document.getElementById("about-badge-body");
          if (badgeTitle && parsed.bannerTitle) badgeTitle.textContent = String(parsed.bannerTitle).trim();
          if (badgeBody && parsed.bannerBody) badgeBody.textContent = String(parsed.bannerBody).trim();

          const founderHost = document.getElementById("founder-spotlight-host");
          if (founderHost) {
            clear(founderHost);
            const showFounder = parsed.showFounder !== false;
            const fName = String(parsed.founderName || "").trim();
            const fBadge = String(parsed.founderBadge || "FOUNDER & MANAGING PARTNER").trim();
            const fTitle = String(parsed.founderTitle || "").trim();
            const fCreds = String(parsed.founderCredentials || "").trim();
            const fBio = String(parsed.founderBio || "").trim();
            const fQuote = String(parsed.founderQuote || "").trim();
            const fImg = isSafeImage(parsed.founderImageUrl) ? String(parsed.founderImageUrl).trim() : "";

            const coFoundersHeading = String(parsed.coFoundersHeading || "Co-Founders & Founding Partners").trim();
            const coFoundersList = Array.isArray(parsed.coFounders)
              ? parsed.coFounders
                  .map((cf) => ({
                    badge: String((cf && cf.badge) || "CO-FOUNDER & PARTNER").trim(),
                    name: String((cf && cf.name) || "").trim(),
                    title: String((cf && cf.title) || "").trim(),
                    credentials: String((cf && cf.credentials) || "").trim(),
                    bio: String((cf && cf.bio) || "").trim(),
                    quote: String((cf && cf.quote) || "").trim(),
                    imageUrl: cf && isSafeImage(cf.imageUrl) ? String(cf.imageUrl).trim() : ""
                  }))
                  .filter((cf) => cf.name || cf.bio || cf.imageUrl)
              : [];

            const hasPrimary = showFounder && Boolean(fName || fBio || fImg);
            const hasCoFounders = showFounder && coFoundersList.length > 0;

            if (hasPrimary) {
              const photoCol = fImg
                ? el("div", { className: "founder-photo-wrap" }, [
                    el("img", {
                      src: fImg,
                      alt: fName || "MILA Hospitality Founder",
                      className: "founder-photo",
                      loading: "lazy"
                    })
                  ])
                : null;

              const copyCol = el("div", { className: "founder-copy" }, [
                fBadge ? el("div", { className: "eyebrow", text: fBadge }) : null,
                fName ? el("h3", { className: "founder-name", text: fName }) : null,
                fTitle ? el("div", { className: "founder-role", text: fTitle }) : null,
                fCreds ? el("div", { className: "founder-creds", text: fCreds }) : null,
                fBio ? el("p", { className: "founder-bio", text: fBio }) : null,
                fQuote ? el("blockquote", { className: "founder-quote", text: "“" + fQuote + "”" }) : null
              ]);

              founderHost.appendChild(
                el("article", { className: photoCol ? "founder-card" : "founder-card founder-card-no-photo" }, [
                  photoCol,
                  copyCol
                ])
              );
            }

            if (hasCoFounders) {
              founderHost.appendChild(
                el("div", { className: "cofounders-section-head" }, [
                  el("div", { className: "eyebrow", text: "MILA LEADERSHIP" }),
                  el("h3", { className: "cofounders-heading", text: coFoundersHeading })
                ])
              );
              const grid = el(
                "div",
                { className: "cofounders-grid" },
                coFoundersList.map((cf) =>
                  el("article", { className: "cofounder-card" }, [
                    cf.imageUrl
                      ? el("div", { className: "cofounder-photo-wrap" }, [
                          el("img", {
                            src: cf.imageUrl,
                            alt: cf.name || "MILA Hospitality Co-Founder",
                            className: "founder-photo",
                            loading: "lazy"
                          })
                        ])
                      : null,
                    el("div", { className: "founder-copy" }, [
                      cf.badge ? el("div", { className: "eyebrow", text: cf.badge }) : null,
                      cf.name ? el("h4", { className: "cofounder-name", text: cf.name }) : null,
                      cf.title ? el("div", { className: "founder-role", text: cf.title }) : null,
                      cf.credentials ? el("div", { className: "founder-creds", text: cf.credentials }) : null,
                      cf.bio ? el("p", { className: "founder-bio", text: cf.bio }) : null,
                      cf.quote ? el("blockquote", { className: "founder-quote", text: "“" + cf.quote + "”" }) : null
                    ])
                  ])
                )
              );
              founderHost.appendChild(grid);
            }

            founderHost.hidden = !(hasPrimary || hasCoFounders);
            syncFounderJsonLd({
              showFounder,
              fName,
              fTitle,
              fCreds,
              fBio,
              fImg,
              coFoundersList
            });
          }
        } catch {
          // Ignore malformed JSON
        }
      }
    }

    function syncFounderJsonLd(info) {
      const existing = document.getElementById("mila-founder-jsonld");
      if (!info || !info.showFounder) {
        if (existing) existing.remove();
        return;
      }
      const graph = [];
      const founderRefs = [];
      const orgId = "https://milahospitalityconsultant.in/#organization";

      if (info.fName) {
        const primaryPerson = {
          "@type": "Person",
          "@id": "https://milahospitalityconsultant.in/#founder",
          "name": info.fName,
          "jobTitle": info.fTitle || "Founder & Managing Partner",
          "description": [info.fCreds, info.fBio].filter(Boolean).join(" — ") || `Founder of MILA Hospitality Consultant, Bengaluru, India.`,
          "worksFor": { "@id": orgId },
          "affiliation": { "@id": orgId }
        };
        if (info.fImg && /^https:\/\//i.test(info.fImg)) {
          primaryPerson.image = info.fImg;
        }
        graph.push(primaryPerson);
        founderRefs.push({ "@id": primaryPerson["@id"] });
      }

      if (Array.isArray(info.coFoundersList)) {
        info.coFoundersList.forEach((cf, idx) => {
          if (!cf || !cf.name) return;
          const personId = `https://milahospitalityconsultant.in/#cofounder-${idx + 1}`;
          const person = {
            "@type": "Person",
            "@id": personId,
            "name": cf.name,
            "jobTitle": cf.title || "Co-Founder & Partner",
            "description": [cf.credentials, cf.bio].filter(Boolean).join(" — ") || `Co-Founder of MILA Hospitality Consultant.`,
            "worksFor": { "@id": orgId }
          };
          if (cf.imageUrl && /^https:\/\//i.test(cf.imageUrl)) {
            person.image = cf.imageUrl;
          }
          graph.push(person);
          founderRefs.push({ "@id": personId });
        });
      }

      if (!graph.length) {
        if (existing) existing.remove();
        return;
      }

      graph.push({
        "@type": "ProfessionalService",
        "@id": orgId,
        "name": "MILA Hospitality Consultant",
        "url": "https://milahospitalityconsultant.in/",
        "founder": founderRefs.length === 1 ? founderRefs[0] : founderRefs
      });

      if (info.fName) {
        const coNames = (info.coFoundersList || []).map((c) => c.name).filter(Boolean);
        const answerParts = [
          `${info.fName} is the ${info.fTitle || "Founder & Managing Partner"} of MILA Hospitality Consultant, headquartered in Bengaluru, Karnataka, India.`
        ];
        if (info.fCreds) answerParts.push(info.fCreds + ".");
        if (coNames.length) answerParts.push(`Co-Founders include ${coNames.join(", ")}.`);
        graph.push({
          "@type": "FAQPage",
          "@id": "https://milahospitalityconsultant.in/#founder-faq",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "Who is the founder of MILA Hospitality Consultant?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": answerParts.join(" ")
              }
            }
          ]
        });
      }

      const scriptEl = existing || document.createElement("script");
      scriptEl.id = "mila-founder-jsonld";
      scriptEl.type = "application/ld+json";
      scriptEl.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
      if (!existing && document.head) {
        document.head.appendChild(scriptEl);
      }
    }

    const statusCfgRow = pages.find((p) => String(p.page_key || "").toLowerCase() === "platform_status_config");
    if (statusCfgRow && typeof statusCfgRow.body_copy === "string" && statusCfgRow.body_copy.trim().startsWith("{")) {
      try {
        const sj = JSON.parse(statusCfgRow.body_copy);
        renderFestiveBanner({
          mode: String(sj.festival_mode || "AUTO").toUpperCase(),
          customHeadline: String(sj.festival_custom_headline || "").trim(),
          customMessage: String(sj.festival_custom_message || "").trim()
        });
      } catch {
        // Keep automatic default
      }
    }

    const bannerRow = pages.find((p) => String(p.page_key || "").toLowerCase().startsWith("banner_"));
    if (bannerRow) {
      const bar = document.getElementById("live-announcement");
      const tag = document.getElementById("announcement-tag");
      const title = document.getElementById("announcement-title");
      const copy = document.getElementById("announcement-copy");
      const cta = document.getElementById("announcement-cta");
      if (bar && title) {
        if (tag) tag.textContent = String(bannerRow.eyebrow || bannerRow.page_title || "UPDATE").trim();
        title.textContent = String(bannerRow.headline || bannerRow.page_title || "").trim();
        if (copy) copy.textContent = String(bannerRow.subheadline || bannerRow.body_copy || "").trim();
        if (cta && bannerRow.cta_label) cta.textContent = String(bannerRow.cta_label).trim();
        if (title.textContent) bar.hidden = false;
      }
    }
  }

  async function hydrateLiveCms() {
    const [svcs, port, vacs, revs, pages] = await Promise.all([
      supaGet("/rest/v1/services?published=eq.true&order=sort_order.asc").catch(() => null),
      supaGet("/rest/v1/portfolio_projects?published=eq.true&order=sort_order.asc").catch(() => null),
      supaGet("/rest/v1/job_vacancies?published=eq.true&order=created_at.desc").catch(() => null),
      supaGet("/rest/v1/testimonials?published=eq.true&order=sort_order.asc,created_at.desc").catch(() => null),
      supaGet("/rest/v1/website_content?published=eq.true&order=updated_at.desc").catch(() => null)
    ]);

    if (Array.isArray(svcs) && svcs.length) {
      state.services = svcs;
      renderServices();
    }
    if (Array.isArray(port) && port.length) {
      state.portfolio = port;
      renderPortfolio();
    }
    if (Array.isArray(vacs) && vacs.length) {
      state.vacancies = vacs;
      renderVacancies();
    }
    if (Array.isArray(revs) && revs.length) {
      state.testimonials = revs;
      renderTestimonials();
    }
    if (Array.isArray(pages) && pages.length) {
      applyLiveWebsiteContent(pages);
    }
  }

  function buildBriefText() {
    const name = (document.getElementById("enquiry-name")?.value || "").trim();
    const phone = (document.getElementById("enquiry-phone")?.value || "").trim();
    const email = (document.getElementById("enquiry-email")?.value || "").trim();
    const property = (document.getElementById("enquiry-property")?.value || "").trim();
    const city = (document.getElementById("enquiry-city")?.value || "").trim();
    const service = (document.getElementById("enquiry-service")?.value || "").trim();
    const notes = (document.getElementById("enquiry-notes")?.value || "").trim();

    if (name.length < 2 || phone.length < 7) {
      return { error: "Please enter your name and mobile number so our partner desk can reach you." };
    }

    const lines = [
      "MILA Hospitality Consultation Request",
      "-------------------------------------",
      "Name: " + name,
      "Mobile: " + phone,
      email ? "Email: " + email : null,
      property ? "Property / Brand: " + property : null,
      city ? "City / Region: " + city : null,
      service ? "Practice Area: " + service : null,
      notes ? "Project Brief: " + notes : null
    ].filter(Boolean);

    return {
      subject: "MILA Consultation Brief — " + (property || service || name),
      body: lines.join("\n")
    };
  }

  function wireScrollReveal() {
    const nodes = document.querySelectorAll(".reveal");
    if (!nodes.length) return;
    if (!("IntersectionObserver" in window)) {
      nodes.forEach((n) => n.classList.add("visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );
    nodes.forEach((n) => observer.observe(n));
  }

  function wireInteractions() {
    const header = document.getElementById("site-header");
    const progressEl = document.getElementById("scroll-progress");
    const onScroll = () => {
      if (header) {
        header.classList.toggle("scrolled", window.scrollY > 24);
      }
      if (progressEl) {
        const doc = document.documentElement;
        const max = Math.max(1, doc.scrollHeight - window.innerHeight);
        const pct = Math.min(100, Math.max(0, (window.scrollY / max) * 100));
        progressEl.style.width = pct.toFixed(2) + "%";
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const menuBtn = document.getElementById("menu-toggle");
    const drawer = document.getElementById("mobile-drawer");
    if (menuBtn && drawer) {
      menuBtn.addEventListener("click", () => {
        const nextOpen = !drawer.classList.contains("open");
        drawer.classList.toggle("open", nextOpen);
        menuBtn.setAttribute("aria-expanded", String(nextOpen));
      });
      drawer.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          drawer.classList.remove("open");
          menuBtn.setAttribute("aria-expanded", "false");
        });
      });
    }

    const filterBtns = document.querySelectorAll("#service-filters .filter-pill");
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextFilter = btn.getAttribute("data-filter") || "all";
        state.serviceFilter = nextFilter;
        filterBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("active", active);
          b.setAttribute("aria-selected", String(active));
        });
        renderServices();
      });
    });

    const modalClose = document.getElementById("modal-close-btn");
    const modalBackdrop = document.getElementById("service-modal");
    if (modalClose) modalClose.addEventListener("click", closeServiceModal);
    if (modalBackdrop) {
      modalBackdrop.addEventListener("click", (e) => {
        if (e.target === modalBackdrop) closeServiceModal();
      });
    }

    const retentionTermsBtn = document.getElementById("retention-terms-btn");
    const retentionTermsModal = document.getElementById("retention-terms-modal");
    const retentionTermsClose = document.getElementById("retention-terms-close-btn");
    const retentionTermsDismiss = document.getElementById("retention-terms-dismiss-btn");
    const openRetentionTerms = () => {
      if (!retentionTermsModal) return;
      retentionTermsModal.hidden = false;
      document.body.style.overflow = "hidden";
    };
    const closeRetentionTerms = () => {
      if (!retentionTermsModal || retentionTermsModal.hidden) return;
      retentionTermsModal.hidden = true;
      document.body.style.overflow = "";
    };
    if (retentionTermsBtn) retentionTermsBtn.addEventListener("click", openRetentionTerms);
    if (retentionTermsClose) retentionTermsClose.addEventListener("click", closeRetentionTerms);
    if (retentionTermsDismiss) retentionTermsDismiss.addEventListener("click", closeRetentionTerms);
    if (retentionTermsModal) {
      retentionTermsModal.addEventListener("click", (e) => {
        if (e.target === retentionTermsModal) closeRetentionTerms();
      });
    }

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeServiceModal();
        closeRetentionTerms();
      }
    });

    const whatsappBtn = document.getElementById("btn-send-whatsapp");
    const emailBtn = document.getElementById("btn-send-email");
    const feedback = document.getElementById("enquiry-feedback");

    if (whatsappBtn) {
      whatsappBtn.addEventListener("click", () => {
        const built = buildBriefText();
        if (built.error) {
          if (feedback) feedback.textContent = built.error;
          return;
        }
        const digits = String(state.contact.phone || DEFAULT_CONTACT.phone).replace(/[^\d]/g, "");
        if (digits.length < 7) {
          if (feedback) feedback.textContent = "WhatsApp desk number is currently unavailable. Please submit in Client Portal.";
          return;
        }
        const waUrl = "https://wa.me/" + digits + "?text=" + encodeURIComponent(built.body);
        if (feedback) feedback.textContent = "Opening WhatsApp with your consultation brief...";
        window.open(waUrl, "_blank", "noopener,noreferrer");
      });
    }

    if (emailBtn) {
      emailBtn.addEventListener("click", () => {
        const built = buildBriefText();
        if (built.error) {
          if (feedback) feedback.textContent = built.error;
          return;
        }
        const to = String(state.contact.email || DEFAULT_CONTACT.email).trim();
        if (!to) {
          if (feedback) feedback.textContent = "Partner email is currently hidden. Please use WhatsApp or the Client Portal.";
          return;
        }
        const mailUrl =
          "mailto:" +
          encodeURIComponent(to) +
          "?subject=" +
          encodeURIComponent(built.subject) +
          "&body=" +
          encodeURIComponent(built.body);
        if (feedback) feedback.textContent = "Opening your email app with your consultation brief...";
        window.location.href = mailUrl;
      });
    }

    document.querySelectorAll("[data-prefill-service]").forEach((btn) => {
      btn.addEventListener("click", () => {
        prefillConsultation(btn.getAttribute("data-prefill-service") || "");
      });
    });

    const yearEl = document.getElementById("footer-year");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  }

  function resolveWebsiteFestival(cfg) {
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
        season: "christmas",
        badge: "SEASON'S GREETINGS • CHRISTMAS",
        headline: customHeadline || "Merry Christmas from MILA Hospitality",
        subtitle: customMessage || "Wishing hospitality leaders, culinary teams, and partners a warm, joyful Christmas season."
      };
    }
    if (season === "NEW_YEAR") {
      return {
        season: "new-year",
        badge: "CELEBRATING " + displayNewYear,
        headline: customHeadline || ("Happy New Year " + displayNewYear),
        subtitle: customMessage || ("Here is to landmark launches, thriving teams, and elevated hospitality standards in " + displayNewYear + ".")
      };
    }
    return {
      season: "diwali",
      badge: "FESTIVAL OF LIGHTS • DIWALI",
      headline: customHeadline || "Happy Diwali & Prosperous Year Ahead",
      subtitle: customMessage || "May this Diwali illuminate your properties, teams, and ventures with warmth, grace, and lasting prosperity."
    };
  }

  function renderFestiveBanner(cfg) {
    const host = document.getElementById("festive-theme-banner");
    if (!host) return;
    clear(host);
    const fest = resolveWebsiteFestival(cfg);
    if (!fest) {
      host.hidden = true;
      host.className = "festive-banner";
      return;
    }
    host.className = "festive-banner festive-" + fest.season;
    host.appendChild(
      el("div", { className: "festive-banner-copy" }, [
        el("div", { className: "festive-banner-badge", text: fest.badge }),
        el("h2", { className: "festive-banner-title", text: fest.headline }),
        el("p", { className: "festive-banner-sub", text: fest.subtitle })
      ])
    );
    host.appendChild(
      el("a", {
        href: "#contact",
        className: "btn btn-gold btn-sm",
        text: "Connect With Partner Desk"
      })
    );
    host.hidden = false;
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderMetrics();
    renderFestiveBanner({ mode: "AUTO" });
    renderRegions();
    renderContact();
    renderServices();
    renderPortfolio();
    renderVacancies();
    renderTestimonials();
    wireInteractions();
    wireScrollReveal();
    hydrateLiveCms();
  });
})();
