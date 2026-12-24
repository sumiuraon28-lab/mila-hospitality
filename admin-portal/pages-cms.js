(() => {
  "use strict";

  const PAGE_KEYS = {
    about: "page_cfg_about",
    services: "page_cfg_services",
    industries: "page_cfg_industries",
    expertise: "page_cfg_expertise",
    portfolio: "page_cfg_portfolio",
    careers: "page_cfg_careers"
  };

  const IMAGE_KEY_OPTIONS = [
    { value: "palace_resort", label: "Heritage Palace Resort" },
    { value: "hero_hotel", label: "Luxury Hotel Atrium" },
    { value: "mixology_bar", label: "Craft Cocktail Bar & Mixology" },
    { value: "fine_dining", label: "Fine Dining & Café" },
    { value: "concept_design", label: "Hospitality Concept Design" },
    { value: "hospitality_training", label: "Academy & Training" }
  ];

  const SERVICE_TYPE_OPTIONS = [
    { value: "HOSPITALITY_PRE_OPENING", label: "Hospitality Pre-Opening" },
    { value: "RESTAURANT_CAFE_DEVELOPMENT", label: "Restaurant & Café Development" },
    { value: "BAR_BEVERAGE_CONSULTANCY", label: "Bar & Beverage Consultancy" },
    { value: "HOSPITALITY_TRAINING", label: "Hospitality Training & Academy" },
    { value: "RECRUITMENT_TALENT_ACQUISITION", label: "Recruitment & Talent" },
    { value: "BUSINESS_CONCEPT_DEVELOPMENT", label: "Business Concept Development" },
    { value: "OPERATIONAL_MANAGEMENT", label: "Operational Management" }
  ];

  const DEFAULTS = {
    about: {
      eyebrow: "About Us • MILA Hospitality Consultant",
      headline: "Elevating Standards Across Hospitality",
      subheadline: "A serious business platform serving the Indian hospitality industry across luxury pre-openings, café & restaurant setups, executive recruitment, and specialist mixology.",
      heroImageUrl: "",
      showFounder: true,
      founderBadge: "FOUNDER & MANAGING PARTNER",
      founderName: "",
      founderTitle: "Founder — MILA Hospitality Consultant",
      founderCredentials: "15+ Years Hospitality Leadership • 3× Champion Mixologist",
      founderBio: "",
      founderQuote: "",
      founderImageUrl: "",
      coFoundersHeading: "Co-Founders & Founding Partners",
      coFounders: [],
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
      regions: [
        { region: "Mumbai & Western India", detail: "Luxury urban hotels, fine dining, craft cocktail lounges, and café launches." },
        { region: "New Delhi & NCR", detail: "Upper-upscale hospitality advisory, diplomatic banqueting, and executive search." },
        { region: "Bengaluru & South India", detail: "Specialty coffee concepts, roasteries, business hotels, and multi-unit F&B." },
        { region: "Rajasthan, Goa & Leisure Corridors", detail: "Heritage resort pre-openings, destination retreats, and seasonal brigades." }
      ],
      primaryCta: "Contact Us",
      secondaryCta: "MILA Academy"
    },
    services: {
      eyebrow: "MILA Consultancy • Complete Service Catalogue",
      headline: "Specialized Hospitality Practices",
      subheadline: "Select any practice to open its dedicated advisory page, inspect deliverables and owner benefits, or submit an enquiry.",
      emptyCategoryTitle: "No Published Services in This Category",
      emptyCategoryBody: "Services published from the MILA Admin Panel will appear here automatically.",
      showMixologySection: true,
      mixologyEyebrow: "SPECIALIST MIXOLOGY LEADERSHIP",
      mixologyTitle: "Three-Time Champion Mixologist",
      mixologyImageUrl: "",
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
      headline: "Sector-Specific Hospitality Mastery",
      subheadline: "Tailored operational playbooks for India's luxury hotels, heritage resorts, fine dining rooms, and specialty café groups.",
      cardCtaLabel: "Request Sector Advisory",
      bottomCtaLabel: "Explore Our Portfolio",
      sectors: [
        {
          id: "ind_luxury_hotels",
          name: "Luxury Hotels & Heritage Resorts",
          regions: "Rajasthan • Mumbai • New Delhi NCR",
          overview: "Pre-opening governance, fine-dining choreography, and executive leadership search for flagship urban hotels and heritage properties.",
          advisoryFocus: [
            "Turnkey pre-opening critical path & taskforce",
            "Luxury front-office, housekeeping & F&B SOPs",
            "General Manager & HOD executive placement"
          ],
          imageKey: "palace_resort",
          imageUrl: "",
          serviceType: "HOSPITALITY_PRE_OPENING"
        },
        {
          id: "ind_coastal_resorts",
          name: "Boutique & Destination Wellness Retreats",
          regions: "Goa • Kerala • Hill & Coastal Destinations",
          overview: "Destination positioning, seasonal staffing frameworks, holistic dining concepts, and high-touch villa operations.",
          advisoryFocus: [
            "Seasonal yield & guest journey calibration",
            "Botanical beverage & wellness dining curation",
            "Pre-opening Rooms & Operations recruitment"
          ],
          imageKey: "hero_hotel",
          imageUrl: "",
          serviceType: "HOSPITALITY_PRE_OPENING"
        },
        {
          id: "ind_fine_dining",
          name: "Fine-Dining Restaurants & Cocktail Lounges",
          regions: "Mumbai • New Delhi NCR • Bengaluru • Hyderabad",
          overview: "High-margin restaurant and bar concepts featuring champion-level mixology, cellar curation, and disciplined kitchen workflows.",
          advisoryFocus: [
            "Bar station ergonomics & signature cocktail programs",
            "Menu engineering & beverage cost controls",
            "Executive Chef & Head Mixologist placement"
          ],
          imageKey: "mixology_bar",
          imageUrl: "",
          serviceType: "BAR_BEVERAGE_CONSULTANCY"
        },
        {
          id: "ind_cafes_roasteries",
          name: "Specialty Cafés, Roasteries & Bakeries",
          regions: "Mumbai • Pune • Bengaluru • Metro High-Streets",
          overview: "20+ café and all-day dining launches engineered for high daily throughput, espresso consistency, and scalable multi-unit SOPs.",
          advisoryFocus: [
            "Espresso bar layout & beverage workflow design",
            "Central kitchen & bakery par-level systems",
            "Multi-unit Café Operations leadership hiring"
          ],
          imageKey: "fine_dining",
          imageUrl: "",
          serviceType: "RESTAURANT_CAFE_DEVELOPMENT"
        }
      ]
    },
    expertise: {
      eyebrow: "MILA Academy & Expertise",
      headline: "Specialist Mixology, Training & Pre-Opening Mastery",
      subheadline: "Combining 15+ years of operational execution with award-winning three-time champion mixology labs and service training academies.",
      disciplineCtaLabel: "Engage This Discipline",
      pillars: [
        {
          id: "exp_preopening",
          code: "01",
          title: "Pre-Opening Architecture & Readiness",
          headlineMetric: "30+ Projects",
          summary: "Structured project stewardship bridging design review, procurement, licensing readiness, staffing, and guest-ready soft launches.",
          capabilities: [
            "Critical path scheduling & pre-opening budget tracking",
            "OS&E, tableware, and kitchen equipment advisory",
            "Departmental training academies & mock-stay audits",
            "Operational readiness & service sequence rehearsals"
          ],
          serviceType: "HOSPITALITY_PRE_OPENING"
        },
        {
          id: "exp_mixology",
          code: "02",
          title: "Specialist Mixology & Beverage Labs",
          headlineMetric: "3× Champion Mixologist",
          summary: "Led by an award-winning three-time champion mixologist—uniting artisanal cocktail creation, bar ergonomics, and profitable beverage operations.",
          capabilities: [
            "Signature cocktail R&D & standardized recipe bibles",
            "High-velocity bar station design & ice programs",
            "Zero-waste prep techniques & garnish architecture",
            "Hands-on bartender mastery & pour-cost training"
          ],
          serviceType: "BAR_BEVERAGE_CONSULTANCY"
        },
        {
          id: "exp_cafe_fnb",
          code: "03",
          title: "Café & Culinary Concept Setup",
          headlineMetric: "20+ Setups",
          summary: "Commercial-first restaurant and café creation balancing guest appeal with tight food-cost and labor governance.",
          capabilities: [
            "Concept positioning, seating mix & menu pricing",
            "Hot/cold kitchen & espresso bar workflow review",
            "Menu contribution matrix & waste tracking SOPs",
            "Pre-launch tasting panels & team calibration"
          ],
          serviceType: "RESTAURANT_CAFE_DEVELOPMENT"
        },
        {
          id: "exp_academy_talent",
          code: "04",
          title: "MILA Academy & Talent Calibration",
          headlineMetric: "15+ Years",
          summary: "Practical hospitality training workshops and competency-based talent assessments elevating floor, bar, and leadership standards.",
          capabilities: [
            "Service etiquette & luxury guest protocol workshops",
            "Practical culinary tastings & live bar assessments",
            "Pre-opening HOD & supervisor leadership coaching",
            "Retention-focused onboarding frameworks"
          ],
          serviceType: "HOSPITALITY_TRAINING"
        }
      ],
      showMixologyBenchmarks: true,
      benchmarksHeading: "MILA MIXOLOGY LAB & ACADEMY BENCHMARKS",
      benchmarksImageUrl: "",
      benchmarksCta: "Commission Beverage or Academy Training",
      signatures: [
        {
          id: "sig_saffron_coupe",
          name: "Saffron & Smoked Vetiver Coupe",
          inspiration: "Aromatic Heritage Botanical Study",
          tastingNotes: "Warm spice infusion, delicate saffron cordial, subtle vetiver smoke, balanced dry finish.",
          glassAndGarnish: "Crystal Coupe • Aromatic Mist & Citrus Expression"
        },
        {
          id: "sig_kokum_negroni",
          name: "Coastal Kokum & Black Peppercorn",
          inspiration: "Western Ghats Terroir Profile",
          tastingNotes: "Botanical spirit base, tangy fermented kokum aperitif, toasted peppercorn warmth.",
          glassAndGarnish: "Rocks Glass • Hand-Cut Clear Ice Block"
        },
        {
          id: "sig_darjeeling_highball",
          name: "First Flush Tea & Citrus Highball",
          inspiration: "Clarified Botanical Highball",
          tastingNotes: "Clarified single-origin tea distillate, aromatic lime oleo, crisp effervescent lift.",
          glassAndGarnish: "Fluted Highball • Fresh Citrus Coin"
        }
      ]
    },
    portfolio: {
      eyebrow: "Our Portfolio",
      headline: "30+ Pre-Openings & 20+ Setups",
      subheadline: "Representative luxury hotels, heritage palaces, craft cocktail bars, and specialty cafés across India.",
      commissionCtaLabel: "Commission a Similar Project",
      filterGroups: ["All", "Pre-Opening", "Café & Restaurant", "Mixology", "Executive Search"]
    },
    careers: {
      eyebrow: "MILA Talent • Hospitality Recruitment Portal",
      headline: "Executive Search & Open Hospitality Roles",
      subheadline: "Confidential placements for luxury hotels, heritage resorts, craft cocktail bars, and multi-unit café groups across India.",
      hubEyebrow: "MILA TALENT • JOB SEEKER HUB",
      primaryCta: "I AM LOOKING FOR A JOB",
      secondaryCta: "Upload CV & Update Experience",
      searchPlaceholder: "Search roles, cities, or skills (e.g., Chef, Mixology, Udaipur)...",
      iosHubTitle: "Update Your CV Profile in Seconds",
      iosHubBody: "Quickly tap Hostess, GRE, Bartender, Housekeeping, Driver, Store Keeper, Store Manager, Maintenance, or any hospitality department."
    }
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function safeParseJson(raw) {
    try {
      const s = String(raw || "").trim();
      return s.startsWith("{") ? JSON.parse(s) : null;
    } catch {
      return null;
    }
  }

  function isSafeImg(raw) {
    const v = String(raw || "").trim();
    return /^data:image\//i.test(v) || /^https?:\/\//i.test(v);
  }

  function findRow(state, pageKey) {
    return (state.data.pages || []).find(
      (p) => String(p.page_key || "").toLowerCase() === pageKey.toLowerCase()
    ) || null;
  }

  function readPageConfig(state, sectionKey) {
    const def = clone(DEFAULTS[sectionKey]);
    const row = findRow(state, PAGE_KEYS[sectionKey]);
    if (!row) return { row: null, data: def };
    const j = safeParseJson(row.body_copy) || {};

    if (sectionKey === "about") {
      return {
        row,
        data: Object.assign({}, def, {
          eyebrow: row.eyebrow != null ? String(row.eyebrow).trim() : def.eyebrow,
          headline: String(row.headline || "").trim() || def.headline,
          subheadline: row.subheadline != null ? String(row.subheadline).trim() : def.subheadline,
          heroImageUrl: isSafeImg(row.hero_image_url) ? row.hero_image_url : "",
          showFounder: j.showFounder !== false,
          founderBadge: j.founderBadge != null ? String(j.founderBadge).trim() : def.founderBadge,
          founderName: j.founderName != null ? String(j.founderName).trim() : def.founderName,
          founderTitle: j.founderTitle != null ? String(j.founderTitle).trim() : def.founderTitle,
          founderCredentials: j.founderCredentials != null ? String(j.founderCredentials).trim() : def.founderCredentials,
          founderBio: j.founderBio != null ? String(j.founderBio).trim() : def.founderBio,
          founderQuote: j.founderQuote != null ? String(j.founderQuote).trim() : def.founderQuote,
          founderImageUrl: isSafeImg(j.founderImageUrl) ? j.founderImageUrl : "",
          coFoundersHeading: j.coFoundersHeading != null && String(j.coFoundersHeading).trim()
            ? String(j.coFoundersHeading).trim()
            : def.coFoundersHeading,
          coFounders: Array.isArray(j.coFounders)
            ? j.coFounders.map((cf, idx) => ({
                id: String((cf && cf.id) || ("cofounder_" + (idx + 1))).trim(),
                badge: cf && cf.badge != null ? String(cf.badge).trim() : "CO-FOUNDER & PARTNER",
                name: cf && cf.name != null ? String(cf.name).trim() : "",
                title: cf && cf.title != null ? String(cf.title).trim() : "",
                credentials: cf && cf.credentials != null ? String(cf.credentials).trim() : "",
                bio: cf && cf.bio != null ? String(cf.bio).trim() : "",
                quote: cf && cf.quote != null ? String(cf.quote).trim() : "",
                imageUrl: cf && isSafeImg(cf.imageUrl) ? cf.imageUrl : ""
              }))
            : [],
          showBanner: j.showBanner !== false,
          bannerBadge: j.bannerBadge != null ? String(j.bannerBadge).trim() : def.bannerBadge,
          bannerTitle: (j.bannerTitle && String(j.bannerTitle).trim()) || def.bannerTitle,
          bannerBody: j.bannerBody != null ? String(j.bannerBody).trim() : def.bannerBody,
          charterEyebrow: j.charterEyebrow != null ? String(j.charterEyebrow).trim() : def.charterEyebrow,
          charterTitle: j.charterTitle != null ? String(j.charterTitle).trim() : def.charterTitle,
          principles: Array.isArray(j.principles) ? j.principles : def.principles,
          coverageHeading: j.coverageHeading != null ? String(j.coverageHeading).trim() : def.coverageHeading,
          regions: Array.isArray(j.regions) ? j.regions : def.regions,
          primaryCta: (j.primaryCta && String(j.primaryCta).trim()) || def.primaryCta,
          secondaryCta: (j.secondaryCta && String(j.secondaryCta).trim()) || def.secondaryCta
        })
      };
    }

    if (sectionKey === "services") {
      return {
        row,
        data: Object.assign({}, def, {
          eyebrow: row.eyebrow != null ? String(row.eyebrow).trim() : def.eyebrow,
          headline: String(row.headline || "").trim() || def.headline,
          subheadline: row.subheadline != null ? String(row.subheadline).trim() : def.subheadline,
          emptyCategoryTitle: (j.emptyCategoryTitle && String(j.emptyCategoryTitle).trim()) || def.emptyCategoryTitle,
          emptyCategoryBody: (j.emptyCategoryBody && String(j.emptyCategoryBody).trim()) || def.emptyCategoryBody,
          showMixologySection: j.showMixologySection !== false,
          mixologyEyebrow: j.mixologyEyebrow != null ? String(j.mixologyEyebrow).trim() : def.mixologyEyebrow,
          mixologyTitle: (j.mixologyTitle && String(j.mixologyTitle).trim()) || def.mixologyTitle,
          mixologyImageUrl: isSafeImg(row.hero_image_url) ? row.hero_image_url : "",
          mixologyHonors: Array.isArray(j.mixologyHonors) ? j.mixologyHonors : def.mixologyHonors,
          signaturesHeading: j.signaturesHeading != null ? String(j.signaturesHeading).trim() : def.signaturesHeading,
          mixologyCta: String(row.cta_label || "").trim() || def.mixologyCta
        })
      };
    }

    if (sectionKey === "industries") {
      return {
        row,
        data: Object.assign({}, def, {
          eyebrow: row.eyebrow != null ? String(row.eyebrow).trim() : def.eyebrow,
          headline: String(row.headline || "").trim() || def.headline,
          subheadline: row.subheadline != null ? String(row.subheadline).trim() : def.subheadline,
          cardCtaLabel: (j.cardCtaLabel && String(j.cardCtaLabel).trim()) || def.cardCtaLabel,
          bottomCtaLabel: row.cta_label != null ? String(row.cta_label).trim() : def.bottomCtaLabel,
          sectors: Array.isArray(j.sectors) ? j.sectors : def.sectors
        })
      };
    }

    if (sectionKey === "expertise") {
      return {
        row,
        data: Object.assign({}, def, {
          eyebrow: row.eyebrow != null ? String(row.eyebrow).trim() : def.eyebrow,
          headline: String(row.headline || "").trim() || def.headline,
          subheadline: row.subheadline != null ? String(row.subheadline).trim() : def.subheadline,
          disciplineCtaLabel: (j.disciplineCtaLabel && String(j.disciplineCtaLabel).trim()) || def.disciplineCtaLabel,
          pillars: Array.isArray(j.pillars) ? j.pillars : def.pillars,
          showMixologyBenchmarks: j.showMixologyBenchmarks !== false,
          benchmarksHeading: j.benchmarksHeading != null ? String(j.benchmarksHeading).trim() : def.benchmarksHeading,
          benchmarksImageUrl: isSafeImg(row.hero_image_url) ? row.hero_image_url : "",
          benchmarksCta: String(row.cta_label || "").trim() || def.benchmarksCta,
          signatures: Array.isArray(j.signatures) ? j.signatures : def.signatures
        })
      };
    }

    if (sectionKey === "portfolio") {
      return {
        row,
        data: Object.assign({}, def, {
          eyebrow: row.eyebrow != null ? String(row.eyebrow).trim() : def.eyebrow,
          headline: String(row.headline || "").trim() || def.headline,
          subheadline: row.subheadline != null ? String(row.subheadline).trim() : def.subheadline,
          commissionCtaLabel: String(row.cta_label || "").trim() || def.commissionCtaLabel,
          filterGroups: Array.isArray(j.filterGroups) && j.filterGroups.length ? j.filterGroups : def.filterGroups
        })
      };
    }

    return {
      row,
      data: Object.assign({}, def, {
        eyebrow: row.eyebrow != null ? String(row.eyebrow).trim() : def.eyebrow,
        headline: String(row.headline || "").trim() || def.headline,
        subheadline: row.subheadline != null ? String(row.subheadline).trim() : def.subheadline,
        hubEyebrow: (j.hubEyebrow && String(j.hubEyebrow).trim()) || def.hubEyebrow,
        primaryCta: String(row.cta_label || "").trim() || def.primaryCta,
        secondaryCta: (j.secondaryCta && String(j.secondaryCta).trim()) || def.secondaryCta,
        searchPlaceholder: (j.searchPlaceholder && String(j.searchPlaceholder).trim()) || def.searchPlaceholder,
        iosHubTitle: (j.iosHubTitle && String(j.iosHubTitle).trim()) || def.iosHubTitle,
        iosHubBody: (j.iosHubBody && String(j.iosHubBody).trim()) || def.iosHubBody
      })
    };
  }

  async function savePageRow(ctx, sectionKey, pageTitle, payloadFields, auditNote) {
    const pageKey = PAGE_KEYS[sectionKey];
    const existing = findRow(ctx.state, pageKey);
    const body = Object.assign({
      page_key: pageKey,
      page_title: pageTitle,
      eyebrow: "",
      headline: "",
      subheadline: "",
      body_copy: "{}",
      hero_image_key: "hero_hotel",
      hero_image_url: null,
      cta_label: "",
      published: true,
      updated_at: new Date().toISOString()
    }, payloadFields);

    try {
      if (existing && existing.id) {
        await ctx.apiFetch("/rest/v1/website_content?id=eq." + encodeURIComponent(existing.id), {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Prefer: "return=minimal"
          },
          body: JSON.stringify(body)
        });
      } else {
        await ctx.apiFetch("/rest/v1/website_content?on_conflict=page_key", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Prefer: "resolution=merge-duplicates,return=minimal"
          },
          body: JSON.stringify(body)
        });
      }
      await ctx.logAudit("APP_PAGES_CMS", "SAVE_" + sectionKey.toUpperCase(), pageKey, auditNote);
      await ctx.refreshAllData(false);
      ctx.showToast(pageTitle + " saved live! Both Android & iPhone apps updated.");
    } catch (err) {
      ctx.showToast((err && err.message) || ("Could not save " + pageTitle + "."));
      throw err;
    }
  }

  async function resetPageRow(ctx, sectionKey, label) {
    const pageKey = PAGE_KEYS[sectionKey];
    const existing = findRow(ctx.state, pageKey);
    if (!existing) {
      ctx.showToast(label + " is already using MILA default content.");
      return;
    }
    if (!window.confirm("Restore '" + label + "' back to MILA default text & items?")) return;
    try {
      await ctx.apiFetch("/rest/v1/website_content?id=eq." + encodeURIComponent(existing.id), {
        method: "DELETE",
        headers: {
          Prefer: "return=minimal"
        }
      });
      await ctx.logAudit("APP_PAGES_CMS", "RESET_" + sectionKey.toUpperCase(), pageKey, "Restored default " + label);
      await ctx.refreshAllData(false);
      ctx.showToast(label + " restored to MILA defaults.");
    } catch (err) {
      ctx.showToast((err && err.message) || ("Could not restore " + label + "."));
    }
  }

  function buildPhotoPickerWidget(ctx, opts) {
    const el = ctx.el;
    let currentUrl = isSafeImg(opts.initialUrl) ? opts.initialUrl : "";
    const fallbackSrc = opts.fallbackSrc || "./hero-hotel.jpg";

    const allowEmpty = Boolean(opts.allowEmpty);
    const isPortrait = Boolean(opts.isPortrait);
    const previewStyle = isPortrait
      ? "width:140px;height:170px;object-fit:cover;object-position:top center;border-radius:14px;border:1px solid rgba(212,175,122,0.45);background:#121514;display:" + (currentUrl || !allowEmpty ? "block" : "none") + ";"
      : "width:100%;max-height:190px;object-fit:cover;border-radius:10px;border:1px solid rgba(212,175,122,0.28);background:#121514;";

    const previewImg = el("img", {
      src: currentUrl || (allowEmpty ? "" : fallbackSrc),
      alt: opts.label || "Section photo preview",
      style: previewStyle
    });
    const emptyText = allowEmpty ? "No photo uploaded yet. Tap Upload Photo From Phone to add one." : "Using MILA built-in default photo.";
    const statusText = el("div", {
      className: "record-small",
      text: currentUrl ? "Custom uploaded/linked photo active." : emptyText
    });
    const urlInput = el("input", {
      type: "text",
      value: currentUrl.startsWith("http") ? currentUrl : "",
      placeholder: "Or paste https://... image URL (optional)",
      disabled: !opts.writable
    });
    urlInput.addEventListener("input", () => {
      const v = urlInput.value.trim();
      if (isSafeImg(v)) {
        currentUrl = v;
        previewImg.src = v;
        previewImg.style.display = "block";
        statusText.textContent = "Custom image URL ready to save.";
      } else if (!v) {
        currentUrl = "";
        previewImg.src = allowEmpty ? "" : fallbackSrc;
        if (allowEmpty) previewImg.style.display = "none";
        statusText.textContent = emptyText;
      }
    });

    const fileInput = el("input", { type: "file", accept: "image/*", style: "display:none;" });
    fileInput.addEventListener("change", async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      statusText.textContent = "Uploading & optimizing photo to Cloud Storage...";
      try {
        const uploadedUrl = await ctx.compressBannerImageFile(file);
        currentUrl = uploadedUrl;
        urlInput.value = uploadedUrl.startsWith("http") ? uploadedUrl : "";
        previewImg.src = uploadedUrl;
        previewImg.style.display = "block";
        statusText.textContent = uploadedUrl.startsWith("http")
          ? "Photo uploaded to Cloud Storage! Tap Save below to publish live."
          : "New photo ready! Tap Save below to publish live.";
        ctx.showToast("Photo loaded! Tap Save to publish live.");
      } catch (err) {
        statusText.textContent = err.message || "Could not process photo.";
        ctx.showToast(err.message || "Could not process photo.");
      }
      fileInput.value = "";
    });

    const controls = opts.writable
      ? el("div", { className: "record-actions", style: "margin-top:8px;" }, [
          el("button", { className: "btn btn-outline btn-sm", type: "button", text: "Upload Photo From Phone", onClick: () => fileInput.click() }),
          el("button", {
            className: "btn btn-ghost btn-sm",
            type: "button",
            text: allowEmpty ? "Remove Photo" : "Use Default Photo",
            onClick: () => {
              currentUrl = "";
              urlInput.value = "";
              previewImg.src = allowEmpty ? "" : fallbackSrc;
              if (allowEmpty) previewImg.style.display = "none";
              statusText.textContent = allowEmpty
                ? "Photo removed. Tap Save to apply."
                : "Reset to MILA built-in default photo. Tap Save to apply.";
            }
          })
        ])
      : null;

    const wrap = el("div", { className: "field" }, [
      el("label", { text: opts.label || "Section Photo" }),
      previewImg,
      statusText,
      controls,
      urlInput,
      fileInput
    ]);

    return {
      node: wrap,
      getUrl: () => currentUrl
    };
  }

  function fieldBox(el, label, control) {
    return el("div", { className: "field" }, [el("label", { text: label }), control]);
  }

  function linesToArray(raw) {
    return String(raw || "")
      .split("\n")
      .map((s) => s.trim().replace(/^[•\-]\s*/, "").trim())
      .filter(Boolean);
  }

  function renderSelect(el, options, selectedValue, disabled) {
    const sel = el("select", { disabled: Boolean(disabled) });
    options.forEach((opt) => {
      const o = el("option", { value: opt.value, text: opt.label });
      if (opt.value === selectedValue) o.selected = true;
      sel.appendChild(o);
    });
    return sel;
  }

  // =========================================================================
  // 1. ABOUT US PAGE EDITOR
  // =========================================================================
  function renderAboutEditor(container, ctx) {
    const el = ctx.el;
    const writable = ctx.canWrite("cms_about");
    const { row, data } = readPageConfig(ctx.state, "about");
    const working = clone(data);

    const headerActions = el("div", { className: "record-actions" }, [
      writable && row
        ? el("button", { className: "btn btn-ghost btn-sm", type: "button", text: "Restore Default", onClick: () => resetPageRow(ctx, "about", "About Us Page") })
        : null
    ]);

    container.appendChild(
      ctx.renderModuleHeader(
        "About Us Page",
        "Edit everything inside the About Us screen: headline, hero photo, champion highlight card, Charter principles, Pan-India regions, and buttons.",
        headerActions
      )
    );

    const fEyebrow = el("input", { value: working.eyebrow, disabled: !writable });
    const fHeadline = el("input", { value: working.headline, disabled: !writable });
    const fSub = el("textarea", { value: working.subheadline, disabled: !writable });
    const heroPhoto = buildPhotoPickerWidget(ctx, {
      label: "About Us Hero Photo",
      initialUrl: working.heroImageUrl,
      fallbackSrc: "./hero-hotel.jpg",
      writable
    });

    const fShowFounder = el("input", { type: "checkbox", checked: working.showFounder !== false, disabled: !writable });
    const fFounderBadge = el("input", { value: working.founderBadge || "", placeholder: "e.g. FOUNDER & MANAGING PARTNER", disabled: !writable });
    const fFounderName = el("input", { value: working.founderName || "", placeholder: "Enter Founder Full Name", disabled: !writable });
    const fFounderTitle = el("input", { value: working.founderTitle || "", placeholder: "e.g. Founder — MILA Hospitality Consultant", disabled: !writable });
    const fFounderCredentials = el("input", { value: working.founderCredentials || "", placeholder: "e.g. 15+ Years Hospitality Leadership • 3× Champion Mixologist", disabled: !writable });
    const fFounderBio = el("textarea", { value: working.founderBio || "", placeholder: "Share the founder's hospitality journey, vision, and expertise...", disabled: !writable });
    const fFounderQuote = el("textarea", { value: working.founderQuote || "", placeholder: "Optional signature founder message or philosophy...", disabled: !writable });
    const founderPhoto = buildPhotoPickerWidget(ctx, {
      label: "Founder Portrait Photo",
      initialUrl: working.founderImageUrl,
      allowEmpty: true,
      isPortrait: true,
      writable
    });

    const fCoFoundersHeading = el("input", {
      value: working.coFoundersHeading || "Co-Founders & Founding Partners",
      placeholder: "e.g. Co-Founders & Founding Partners",
      disabled: !writable
    });
    if (!Array.isArray(working.coFounders)) working.coFounders = [];

    const fShowBanner = el("input", { type: "checkbox", checked: working.showBanner !== false, disabled: !writable });
    const fBannerBadge = el("input", { value: working.bannerBadge, disabled: !writable });
    const fBannerTitle = el("input", { value: working.bannerTitle, disabled: !writable });
    const fBannerBody = el("textarea", { value: working.bannerBody, disabled: !writable });

    const fCharterEyebrow = el("input", { value: working.charterEyebrow, disabled: !writable });
    const fCharterTitle = el("input", { value: working.charterTitle, disabled: !writable });

    const fCoverageHeading = el("input", { value: working.coverageHeading, disabled: !writable });
    const fPrimaryCta = el("input", { value: working.primaryCta, disabled: !writable });
    const fSecondaryCta = el("input", { value: working.secondaryCta, disabled: !writable });

    async function persistAbout(note) {
      const payload = {
        eyebrow: fEyebrow.value.trim(),
        headline: fHeadline.value.trim() || DEFAULTS.about.headline,
        subheadline: fSub.value.trim(),
        hero_image_url: heroPhoto.getUrl() || null,
        body_copy: JSON.stringify({
          showFounder: fShowFounder.checked,
          founderBadge: fFounderBadge.value.trim(),
          founderName: fFounderName.value.trim(),
          founderTitle: fFounderTitle.value.trim(),
          founderCredentials: fFounderCredentials.value.trim(),
          founderBio: fFounderBio.value.trim(),
          founderQuote: fFounderQuote.value.trim(),
          founderImageUrl: founderPhoto.getUrl() || "",
          coFoundersHeading: fCoFoundersHeading.value.trim() || "Co-Founders & Founding Partners",
          coFounders: working.coFounders,
          showBanner: fShowBanner.checked,
          bannerBadge: fBannerBadge.value.trim(),
          bannerTitle: fBannerTitle.value.trim() || DEFAULTS.about.bannerTitle,
          bannerBody: fBannerBody.value.trim(),
          charterEyebrow: fCharterEyebrow.value.trim(),
          charterTitle: fCharterTitle.value.trim(),
          principles: working.principles,
          coverageHeading: fCoverageHeading.value.trim(),
          regions: working.regions,
          primaryCta: fPrimaryCta.value.trim() || "Contact Us",
          secondaryCta: fSecondaryCta.value.trim() || "MILA Academy"
        })
      };
      await savePageRow(ctx, "about", "About Us Page", payload, note || "Updated About Us page");
    }

    // Header & Hero Card
    container.appendChild(
      el("div", { className: "panel" }, [
        el("h3", { className: "serif", text: "1. Page Heading & Hero Photo" }),
        fieldBox(el, "Eyebrow Label", fEyebrow),
        fieldBox(el, "Main Headline *", fHeadline),
        fieldBox(el, "Subtitle / Intro Paragraph", fSub),
        heroPhoto.node
      ])
    );

    // Founder Profile & Photo Card
    container.appendChild(
      el("div", { className: "panel" }, [
        el("h3", { className: "serif", text: "2. MILA Founder Details & Photo" }),
        el("div", {
          className: "record-small",
          style: "margin-bottom:12px;",
          text: "Add the MILA Founder's portrait photo, name, credentials, bio, and quote. Once saved, this card appears prominently on the About Us screen in both Android and iPhone apps."
        }),
        el("label", { className: "check-row", style: "margin-bottom:12px;" }, [fShowFounder, el("span", { text: "Show Founder Profile Card on About Us screen" })]),
        founderPhoto.node,
        el("div", { className: "grid-2" }, [
          fieldBox(el, "Founder Name", fFounderName),
          fieldBox(el, "Role Badge (e.g. FOUNDER & MANAGING PARTNER)", fFounderBadge)
        ]),
        el("div", { className: "grid-2" }, [
          fieldBox(el, "Designation / Title", fFounderTitle),
          fieldBox(el, "Experience & Honors Line", fFounderCredentials)
        ]),
        fieldBox(el, "Founder Biography", fFounderBio),
        fieldBox(el, "Founder's Quote / Message (optional)", fFounderQuote)
      ])
    );

    // Co-Founders & Founding Partners List (supports 4 or unlimited co-founders)
    const coFoundersHost = el("div", { className: "records-list", style: "margin-top:12px;" });
    function openCoFounderModal(idx) {
      const existing = idx != null
        ? working.coFounders[idx]
        : {
            id: "cofounder_" + Date.now(),
            badge: "CO-FOUNDER & PARTNER",
            name: "",
            title: "Co-Founder — MILA Hospitality Consultant",
            credentials: "",
            bio: "",
            quote: "",
            imageUrl: ""
          };
      const iName = el("input", { value: existing.name || "", placeholder: "Enter Co-Founder Full Name" });
      const iBadge = el("input", { value: existing.badge || "CO-FOUNDER & PARTNER", placeholder: "e.g. CO-FOUNDER & PARTNER" });
      const iTitle = el("input", { value: existing.title || "", placeholder: "e.g. Co-Founder — Operations & Pre-Opening" });
      const iCreds = el("input", { value: existing.credentials || "", placeholder: "e.g. 12+ Years Luxury Hotels & F&B Leadership" });
      const iBio = el("textarea", { value: existing.bio || "", placeholder: "Share this co-founder's hospitality background and role..." });
      const iQuote = el("textarea", { value: existing.quote || "", placeholder: "Optional signature quote or philosophy..." });
      const cfPhoto = buildPhotoPickerWidget(ctx, {
        label: "Co-Founder Portrait Photo",
        initialUrl: existing.imageUrl || "",
        allowEmpty: true,
        isPortrait: true,
        writable: true
      });
      const saveBtn = el("button", {
        className: "btn btn-gold",
        type: "button",
        text: idx != null ? "Save Co-Founder" : "Add Co-Founder",
        onClick: async () => {
          const cleanName = iName.value.trim();
          const cleanBio = iBio.value.trim();
          const cleanImg = cfPhoto.getUrl() || "";
          if (!cleanName && !cleanBio && !cleanImg) {
            ctx.showToast("Please enter at least the Co-Founder's name.");
            return;
          }
          const item = {
            id: existing.id || ("cofounder_" + Date.now()),
            badge: iBadge.value.trim() || "CO-FOUNDER & PARTNER",
            name: cleanName,
            title: iTitle.value.trim(),
            credentials: iCreds.value.trim(),
            bio: cleanBio,
            quote: iQuote.value.trim(),
            imageUrl: cleanImg
          };
          if (idx != null) working.coFounders[idx] = item;
          else working.coFounders.push(item);
          ctx.closeModal();
          await persistAbout(idx != null ? "Updated Co-Founder profile" : "Added Co-Founder profile");
        }
      });
      ctx.openModal(
        idx != null ? "Edit Co-Founder Details" : "Add Co-Founder",
        [
          cfPhoto.node,
          el("div", { className: "grid-2" }, [
            fieldBox(el, "Co-Founder Name *", iName),
            fieldBox(el, "Role Badge", iBadge)
          ]),
          el("div", { className: "grid-2" }, [
            fieldBox(el, "Designation / Title", iTitle),
            fieldBox(el, "Experience & Honors Line", iCreds)
          ]),
          fieldBox(el, "Biography", iBio),
          fieldBox(el, "Quote / Message (optional)", iQuote)
        ],
        [el("button", { className: "btn btn-outline", type: "button", text: "Cancel", onClick: ctx.closeModal }), saveBtn]
      );
    }

    if (!working.coFounders.length) {
      coFoundersHost.appendChild(
        el("div", {
          className: "record-card",
          style: "text-align:center;padding:18px;border-style:dashed;"
        }, [
          el("div", { className: "record-title", text: "No Co-Founders Added Yet" }),
          el("div", {
            className: "record-small",
            style: "margin-top:6px;",
            text: "Tap \"+ Add Co-Founder\" or \"+ Create 4 Co-Founder Slots\" to add additional founders with portrait photos, titles, and bios. Changes publish live to Android, iPhone, and Website."
          })
        ])
      );
    } else {
      working.coFounders.forEach((cf, idx) => {
        const isFilled = Boolean(cf.name || cf.bio || cf.imageUrl);
        const thumb = cf.imageUrl
          ? el("img", {
              src: cf.imageUrl,
              alt: cf.name || ("Co-Founder " + (idx + 1)),
              style: "width:54px;height:66px;object-fit:cover;object-position:top center;border-radius:10px;border:1px solid rgba(212,175,122,0.45);flex-shrink:0;"
            })
          : el("div", {
              style: "width:54px;height:66px;border-radius:10px;border:1px dashed rgba(212,175,122,0.35);display:flex;align-items:center;justify-content:center;color:#d6bd96;font-weight:700;font-size:16px;flex-shrink:0;",
              text: "#" + (idx + 1)
            });

        coFoundersHost.appendChild(
          el("div", { className: "record-card" }, [
            el("div", { className: "record-top", style: "align-items:flex-start;gap:12px;" }, [
              el("div", { style: "display:flex;gap:12px;align-items:flex-start;flex:1;min-width:0;" }, [
                thumb,
                el("div", { style: "min-width:0;" }, [
                  el("div", {
                    className: "record-title",
                    text: cf.name ? (idx + 1) + ". " + cf.name : "Co-Founder Slot #" + (idx + 1) + " (Draft — tap Edit to fill)"
                  }),
                  el("div", {
                    className: "record-small",
                    style: "color:#d6bd96;margin-top:2px;",
                    text: [cf.badge, cf.title].filter(Boolean).join(" • ")
                  }),
                  cf.credentials
                    ? el("div", { className: "record-small", style: "margin-top:2px;", text: cf.credentials })
                    : null,
                  !isFilled
                    ? el("div", {
                        className: "record-small",
                        style: "margin-top:4px;color:#eab308;",
                        text: "Hidden from public apps until you add a name, bio, or photo."
                      })
                    : null
                ])
              ]),
              writable
                ? el("div", { className: "record-actions" }, [
                    el("button", { className: "btn btn-ghost btn-sm", type: "button", text: "↑", disabled: idx === 0, onClick: async () => { const t = working.coFounders[idx - 1]; working.coFounders[idx - 1] = working.coFounders[idx]; working.coFounders[idx] = t; await persistAbout("Reordered Co-Founders"); } }),
                    el("button", { className: "btn btn-ghost btn-sm", type: "button", text: "↓", disabled: idx === working.coFounders.length - 1, onClick: async () => { const t = working.coFounders[idx + 1]; working.coFounders[idx + 1] = working.coFounders[idx]; working.coFounders[idx] = t; await persistAbout("Reordered Co-Founders"); } }),
                    el("button", { className: "btn btn-outline btn-sm", type: "button", text: "Edit", onClick: () => openCoFounderModal(idx) }),
                    el("button", { className: "btn btn-danger btn-sm", type: "button", text: "Delete", onClick: async () => { if (!window.confirm("Remove this Co-Founder?")) return; working.coFounders.splice(idx, 1); await persistAbout("Removed Co-Founder"); } })
                  ])
                : null
            ]),
            cf.bio ? el("div", { className: "record-body", style: "margin-top:8px;", text: cf.bio }) : null
          ])
        );
      });
    }

    container.appendChild(
      el("div", { className: "panel" }, [
        el("div", { className: "record-top", style: "flex-wrap:wrap;gap:8px;" }, [
          el("h3", { className: "serif", text: "2B. Co-Founders & Founding Partners (" + working.coFounders.length + ")" }),
          writable
            ? el("div", { className: "record-actions" }, [
                working.coFounders.length === 0
                  ? el("button", {
                      className: "btn btn-outline btn-sm",
                      type: "button",
                      text: "+ Create 4 Co-Founder Slots",
                      onClick: async () => {
                        for (let i = 1; i <= 4; i++) {
                          working.coFounders.push({
                            id: "cofounder_" + Date.now() + "_" + i,
                            badge: "CO-FOUNDER & PARTNER",
                            name: "",
                            title: "Co-Founder — MILA Hospitality Consultant",
                            credentials: "",
                            bio: "",
                            quote: "",
                            imageUrl: ""
                          });
                        }
                        await persistAbout("Created 4 Co-Founder slots");
                      }
                    })
                  : null,
                el("button", {
                  className: "btn btn-gold btn-sm",
                  type: "button",
                  text: "+ Add Co-Founder",
                  onClick: () => openCoFounderModal(null)
                })
              ])
            : null
        ]),
        el("div", {
          className: "record-small",
          style: "margin-bottom:10px;",
          text: "Add 4 (or more) Co-Founders with their own portrait photo, designation, credentials, biography, and quote. Only filled profiles appear publicly on Android, iPhone, and Website."
        }),
        fieldBox(el, "Co-Founders Section Heading", fCoFoundersHeading),
        coFoundersHost
      ])
    );

    // Highlight Banner Card
    container.appendChild(
      el("div", { className: "panel" }, [
        el("h3", { className: "serif", text: "3. Three Divisions Highlight Card" }),
        el("label", { className: "check-row", style: "margin-bottom:12px;" }, [fShowBanner, el("span", { text: "Show Highlight Card on About Us screen" })]),
        fieldBox(el, "Gold Badge Pill", fBannerBadge),
        fieldBox(el, "Card Heading", fBannerTitle),
        fieldBox(el, "Card Description", fBannerBody)
      ])
    );

    // Charter Principles List
    const principlesHost = el("div", { className: "records-list", style: "margin-top:10px;" });
    function openPrincipleModal(idx) {
      const existing = idx != null ? working.principles[idx] : { title: "", desc: "" };
      const iTitle = el("input", { value: existing.title || "", placeholder: "e.g. Owner-Centric Commercial Rigor" });
      const iDesc = el("textarea", { value: existing.desc || "", placeholder: "Explain this principle..." });
      const saveBtn = el("button", {
        className: "btn btn-gold",
        type: "button",
        text: idx != null ? "Save Principle" : "Add Principle",
        onClick: async () => {
          if (!iTitle.value.trim()) { ctx.showToast("Please enter a principle title."); return; }
          const item = { title: iTitle.value.trim(), desc: iDesc.value.trim() };
          if (idx != null) working.principles[idx] = item;
          else working.principles.push(item);
          ctx.closeModal();
          await persistAbout("Updated About Us Charter principles");
        }
      });
      ctx.openModal(
        idx != null ? "Edit Charter Principle" : "Add Charter Principle",
        [fieldBox(el, "Principle Title *", iTitle), fieldBox(el, "Description", iDesc)],
        [el("button", { className: "btn btn-outline", type: "button", text: "Cancel", onClick: ctx.closeModal }), saveBtn]
      );
    }
    working.principles.forEach((p, idx) => {
      principlesHost.appendChild(
        el("div", { className: "record-card" }, [
          el("div", { className: "record-top" }, [
            el("div", { className: "record-title", text: (idx + 1) + ". " + (p.title || "") }),
            writable
              ? el("div", { className: "record-actions" }, [
                  el("button", { className: "btn btn-ghost btn-sm", type: "button", text: "↑", disabled: idx === 0, onClick: async () => { const t = working.principles[idx - 1]; working.principles[idx - 1] = working.principles[idx]; working.principles[idx] = t; await persistAbout("Reordered Charter principles"); } }),
                  el("button", { className: "btn btn-ghost btn-sm", type: "button", text: "↓", disabled: idx === working.principles.length - 1, onClick: async () => { const t = working.principles[idx + 1]; working.principles[idx + 1] = working.principles[idx]; working.principles[idx] = t; await persistAbout("Reordered Charter principles"); } }),
                  el("button", { className: "btn btn-outline btn-sm", type: "button", text: "Edit", onClick: () => openPrincipleModal(idx) }),
                  el("button", { className: "btn btn-danger btn-sm", type: "button", text: "Delete", onClick: async () => { if (!window.confirm("Delete this principle?")) return; working.principles.splice(idx, 1); await persistAbout("Deleted Charter principle"); } })
                ])
              : null
          ]),
          el("div", { className: "record-body", text: p.desc || "" })
        ])
      );
    });

    container.appendChild(
      el("div", { className: "panel" }, [
        el("div", { className: "record-top" }, [
          el("h3", { className: "serif", text: "4. Our Charter & Principles (" + working.principles.length + ")" }),
          writable ? el("button", { className: "btn btn-gold btn-sm", type: "button", text: "+ Add Principle", onClick: () => openPrincipleModal(null) }) : null
        ]),
        el("div", { className: "grid-2" }, [
          fieldBox(el, "Charter Eyebrow", fCharterEyebrow),
          fieldBox(el, "Charter Heading", fCharterTitle)
        ]),
        principlesHost
      ])
    );

    // Pan-India Regions List
    const regionsHost = el("div", { className: "records-list", style: "margin-top:10px;" });
    function openRegionModal(idx) {
      const existing = idx != null ? working.regions[idx] : { region: "", detail: "" };
      const iRegion = el("input", { value: existing.region || "", placeholder: "e.g. Mumbai & Western India" });
      const iDetail = el("textarea", { value: existing.detail || "", placeholder: "Hospitality specialties in this region..." });
      const saveBtn = el("button", {
        className: "btn btn-gold",
        type: "button",
        text: idx != null ? "Save Region" : "Add Region",
        onClick: async () => {
          if (!iRegion.value.trim()) { ctx.showToast("Please enter a region name."); return; }
          const item = { region: iRegion.value.trim(), detail: iDetail.value.trim() };
          if (idx != null) working.regions[idx] = item;
          else working.regions.push(item);
          ctx.closeModal();
          await persistAbout("Updated Pan-India regions");
        }
      });
      ctx.openModal(
        idx != null ? "Edit Coverage Region" : "Add Coverage Region",
        [fieldBox(el, "Region Name *", iRegion), fieldBox(el, "Region Description", iDetail)],
        [el("button", { className: "btn btn-outline", type: "button", text: "Cancel", onClick: ctx.closeModal }), saveBtn]
      );
    }
    working.regions.forEach((r, idx) => {
      regionsHost.appendChild(
        el("div", { className: "record-card" }, [
          el("div", { className: "record-top" }, [
            el("div", { className: "record-title", text: r.region || "" }),
            writable
              ? el("div", { className: "record-actions" }, [
                  el("button", { className: "btn btn-ghost btn-sm", type: "button", text: "↑", disabled: idx === 0, onClick: async () => { const t = working.regions[idx - 1]; working.regions[idx - 1] = working.regions[idx]; working.regions[idx] = t; await persistAbout("Reordered regions"); } }),
                  el("button", { className: "btn btn-ghost btn-sm", type: "button", text: "↓", disabled: idx === working.regions.length - 1, onClick: async () => { const t = working.regions[idx + 1]; working.regions[idx + 1] = working.regions[idx]; working.regions[idx] = t; await persistAbout("Reordered regions"); } }),
                  el("button", { className: "btn btn-outline btn-sm", type: "button", text: "Edit", onClick: () => openRegionModal(idx) }),
                  el("button", { className: "btn btn-danger btn-sm", type: "button", text: "Delete", onClick: async () => { if (!window.confirm("Delete this region?")) return; working.regions.splice(idx, 1); await persistAbout("Deleted region"); } })
                ])
              : null
          ]),
          el("div", { className: "record-body", text: r.detail || "" })
        ])
      );
    });

    container.appendChild(
      el("div", { className: "panel" }, [
        el("div", { className: "record-top" }, [
          el("h3", { className: "serif", text: "5. Coverage Regions & Bottom Buttons (" + working.regions.length + ")" }),
          writable ? el("button", { className: "btn btn-gold btn-sm", type: "button", text: "+ Add Region", onClick: () => openRegionModal(null) }) : null
        ]),
        fieldBox(el, "Coverage Box Heading", fCoverageHeading),
        regionsHost,
        el("div", { className: "grid-2", style: "margin-top:14px;" }, [
          fieldBox(el, "Primary Button Label", fPrimaryCta),
          fieldBox(el, "Secondary Button Label", fSecondaryCta)
        ])
      ])
    );

    if (writable) {
      const saveAllBtn = el("button", {
        className: "btn btn-gold btn-full",
        type: "button",
        text: "Save All About Us Changes Live",
        onClick: async () => {
          saveAllBtn.disabled = true;
          saveAllBtn.textContent = "Saving Live...";
          try {
            await persistAbout("Saved About Us page settings");
          } catch (err) {
            ctx.showToast(err.message || "Could not save About Us page.");
            saveAllBtn.disabled = false;
            saveAllBtn.textContent = "Save All About Us Changes Live";
          }
        }
      });
      container.appendChild(saveAllBtn);
    }
  }

  // =========================================================================
  // 2. OUR SERVICES PAGE EDITOR
  // =========================================================================
  function renderServicesPageEditor(container, ctx) {
    const el = ctx.el;
    const writable = ctx.canWrite("cms_services_page");
    const { row, data } = readPageConfig(ctx.state, "services");
    const svcCount = (ctx.state.data.services || []).length;

    const headerActions = el("div", { className: "record-actions" }, [
      el("button", { className: "btn btn-gold btn-sm", type: "button", text: "Manage Service Cards (" + svcCount + ")", onClick: () => ctx.setModule("services") }),
      writable && row
        ? el("button", { className: "btn btn-ghost btn-sm", type: "button", text: "Restore Default", onClick: () => resetPageRow(ctx, "services", "Our Services Page") })
        : null
    ]);

    container.appendChild(
      ctx.renderModuleHeader(
        "Our Services Page",
        "Edit the Our Services header, empty category notice, and the Specialist Mixology Leadership showcase (photo, honors, writing, button). Tap 'Manage Service Cards' to edit individual service offerings.",
        headerActions
      )
    );

    const fEyebrow = el("input", { value: data.eyebrow, disabled: !writable });
    const fHeadline = el("input", { value: data.headline, disabled: !writable });
    const fSub = el("textarea", { value: data.subheadline, disabled: !writable });
    const fEmptyTitle = el("input", { value: data.emptyCategoryTitle, disabled: !writable });
    const fEmptyBody = el("textarea", { value: data.emptyCategoryBody, disabled: !writable });

    const fShowMix = el("input", { type: "checkbox", checked: data.showMixologySection !== false, disabled: !writable });
    const fMixEyebrow = el("input", { value: data.mixologyEyebrow, disabled: !writable });
    const fMixTitle = el("input", { value: data.mixologyTitle, disabled: !writable });
    const mixPhoto = buildPhotoPickerWidget(ctx, {
      label: "Mixology Atelier Photo (Inside Our Services)",
      initialUrl: data.mixologyImageUrl,
      fallbackSrc: "./mixology-bar.jpg",
      writable
    });
    const fHonors = el("textarea", {
      value: (data.mixologyHonors || []).join("\n"),
      placeholder: "One highlight bullet per line...",
      disabled: !writable
    });
    const fSigHead = el("input", { value: data.signaturesHeading, disabled: !writable });
    const fMixCta = el("input", { value: data.mixologyCta, disabled: !writable });

    container.appendChild(
      el("div", { className: "panel" }, [
        el("h3", { className: "serif", text: "1. Our Services Header & Catalogue Text" }),
        fieldBox(el, "Eyebrow Label", fEyebrow),
        fieldBox(el, "Main Page Title *", fHeadline),
        fieldBox(el, "Subtitle / Description", fSub),
        el("div", { className: "grid-2" }, [
          fieldBox(el, "Empty Category Title", fEmptyTitle),
          fieldBox(el, "Empty Category Message", fEmptyBody)
        ])
      ])
    );

    container.appendChild(
      el("div", { className: "panel" }, [
        el("div", { className: "record-top" }, [
          el("h3", { className: "serif", text: "2. Specialist Mixology Atelier Section" }),
          el("button", { className: "btn btn-outline btn-sm", type: "button", text: "Edit Signature Cocktails →", onClick: () => ctx.setModule("cms_expertise") })
        ]),
        el("label", { className: "check-row", style: "margin-bottom:12px;" }, [fShowMix, el("span", { text: "Show Specialist Mixology Atelier card at bottom of Our Services" })]),
        el("div", { className: "grid-2" }, [
          fieldBox(el, "Mixology Eyebrow", fMixEyebrow),
          fieldBox(el, "Mixology Headline", fMixTitle)
        ]),
        mixPhoto.node,
        fieldBox(el, "Mixology Honors / Highlights (one per line)", fHonors),
        el("div", { className: "grid-2" }, [
          fieldBox(el, "Signature Cocktails Subheading", fSigHead),
          fieldBox(el, "Bottom CTA Button Label", fMixCta)
        ])
      ])
    );

    if (writable) {
      const saveBtn = el("button", {
        className: "btn btn-gold btn-full",
        type: "button",
        text: "Save Our Services Page Live",
        onClick: async () => {
          saveBtn.disabled = true;
          saveBtn.textContent = "Saving Live...";
          try {
            await savePageRow(ctx, "services", "Our Services Page", {
              eyebrow: fEyebrow.value.trim(),
              headline: fHeadline.value.trim() || DEFAULTS.services.headline,
              subheadline: fSub.value.trim(),
              hero_image_url: mixPhoto.getUrl() || null,
              cta_label: fMixCta.value.trim() || DEFAULTS.services.mixologyCta,
              body_copy: JSON.stringify({
                emptyCategoryTitle: fEmptyTitle.value.trim() || DEFAULTS.services.emptyCategoryTitle,
                emptyCategoryBody: fEmptyBody.value.trim() || DEFAULTS.services.emptyCategoryBody,
                showMixologySection: fShowMix.checked,
                mixologyEyebrow: fMixEyebrow.value.trim(),
                mixologyTitle: fMixTitle.value.trim() || DEFAULTS.services.mixologyTitle,
                mixologyHonors: linesToArray(fHonors.value),
                signaturesHeading: fSigHead.value.trim()
              })
            }, "Updated Our Services page & Mixology Atelier");
          } catch (err) {
            ctx.showToast(err.message || "Could not save Our Services page.");
            saveBtn.disabled = false;
            saveBtn.textContent = "Save Our Services Page Live";
          }
        }
      });
      container.appendChild(saveBtn);
    }
  }

  // =========================================================================
  // 3. INDUSTRIES WE SERVE PAGE EDITOR
  // =========================================================================
  function renderIndustriesEditor(container, ctx) {
    const el = ctx.el;
    const writable = ctx.canWrite("cms_industries");
    const { row, data } = readPageConfig(ctx.state, "industries");
    const working = clone(data);

    const headerActions = el("div", { className: "record-actions" }, [
      writable ? el("button", { className: "btn btn-gold btn-sm", type: "button", text: "+ Add Industry Sector", onClick: () => openSectorModal(null) }) : null,
      writable && row
        ? el("button", { className: "btn btn-ghost btn-sm", type: "button", text: "Restore Default", onClick: () => resetPageRow(ctx, "industries", "Industries We Serve Page") })
        : null
    ]);

    container.appendChild(
      ctx.renderModuleHeader(
        "Industries We Serve",
        "Edit the Industries page heading, buttons, and add, edit, upload photos for, reorder, or delete any hospitality sector card.",
        headerActions
      )
    );

    const fEyebrow = el("input", { value: working.eyebrow, disabled: !writable });
    const fHeadline = el("input", { value: working.headline, disabled: !writable });
    const fSub = el("textarea", { value: working.subheadline, disabled: !writable });
    const fCardCta = el("input", { value: working.cardCtaLabel, disabled: !writable });
    const fBottomCta = el("input", { value: working.bottomCtaLabel, placeholder: "Leave empty to hide bottom button", disabled: !writable });

    async function persistIndustries(note) {
      await savePageRow(ctx, "industries", "Industries We Serve Page", {
        eyebrow: fEyebrow.value.trim(),
        headline: fHeadline.value.trim() || DEFAULTS.industries.headline,
        subheadline: fSub.value.trim(),
        cta_label: fBottomCta.value.trim(),
        body_copy: JSON.stringify({
          cardCtaLabel: fCardCta.value.trim() || DEFAULTS.industries.cardCtaLabel,
          sectors: working.sectors
        })
      }, note || "Updated Industries We Serve page");
    }

    function openSectorModal(idx) {
      const existing = idx != null
        ? working.sectors[idx]
        : {
            id: "ind_" + Date.now(),
            name: "",
            regions: "",
            overview: "",
            advisoryFocus: [],
            imageKey: "palace_resort",
            imageUrl: "",
            serviceType: "HOSPITALITY_PRE_OPENING"
          };

      const iName = el("input", { value: existing.name || "", placeholder: "e.g. Luxury Hotels & Heritage Resorts" });
      const iRegions = el("input", { value: existing.regions || "", placeholder: "e.g. Rajasthan • Mumbai • Goa" });
      const iOverview = el("textarea", { value: existing.overview || "", placeholder: "Sector overview description..." });
      const iFocus = el("textarea", { value: (existing.advisoryFocus || []).join("\n"), placeholder: "One advisory focus bullet per line..." });
      const iImgKey = renderSelect(el, IMAGE_KEY_OPTIONS, existing.imageKey || "palace_resort", false);
      const iSvcType = renderSelect(el, SERVICE_TYPE_OPTIONS, existing.serviceType || "HOSPITALITY_PRE_OPENING", false);
      const photoWidget = buildPhotoPickerWidget(ctx, {
        label: "Custom Sector Photo (Optional — overrides built-in photo)",
        initialUrl: existing.imageUrl || "",
        fallbackSrc: existing.imageKey === "mixology_bar" ? "./mixology-bar.jpg" : "./hero-hotel.jpg",
        writable: true
      });

      const saveBtn = el("button", {
        className: "btn btn-gold",
        type: "button",
        text: idx != null ? "Save Sector" : "Add Sector",
        onClick: async () => {
          if (!iName.value.trim()) { ctx.showToast("Please enter a sector name."); return; }
          const nextItem = {
            id: existing.id || ("ind_" + Date.now()),
            name: iName.value.trim(),
            regions: iRegions.value.trim(),
            overview: iOverview.value.trim(),
            advisoryFocus: linesToArray(iFocus.value),
            imageKey: iImgKey.value,
            imageUrl: photoWidget.getUrl() || "",
            serviceType: iSvcType.value
          };
          if (idx != null) working.sectors[idx] = nextItem;
          else working.sectors.push(nextItem);
          ctx.closeModal();
          await persistIndustries((idx != null ? "Edited" : "Added") + " sector: " + nextItem.name);
        }
      });

      ctx.openModal(
        idx != null ? "Edit Industry Sector" : "Add New Industry Sector",
        [
          fieldBox(el, "Sector Name *", iName),
          fieldBox(el, "Regions / Locations Banner", iRegions),
          fieldBox(el, "Sector Overview", iOverview),
          fieldBox(el, "Advisory Focus Bullets (one per line)", iFocus),
          el("div", { className: "grid-2" }, [
            fieldBox(el, "Built-in Fallback Photo", iImgKey),
            fieldBox(el, "Enquiry Service Category", iSvcType)
          ]),
          photoWidget.node
        ],
        [el("button", { className: "btn btn-outline", type: "button", text: "Cancel", onClick: ctx.closeModal }), saveBtn]
      );
    }

    container.appendChild(
      el("div", { className: "panel" }, [
        el("h3", { className: "serif", text: "1. Page Heading & Buttons" }),
        fieldBox(el, "Eyebrow Label", fEyebrow),
        fieldBox(el, "Main Page Title *", fHeadline),
        fieldBox(el, "Subtitle", fSub),
        el("div", { className: "grid-2" }, [
          fieldBox(el, "Each Card Button Label", fCardCta),
          fieldBox(el, "Bottom Portfolio Button Label", fBottomCta)
        ]),
        writable
          ? el("button", {
              className: "btn btn-gold btn-sm",
              type: "button",
              text: "Save Heading & Buttons",
              onClick: () => persistIndustries("Updated Industries We Serve heading & buttons")
            })
          : null
      ])
    );

    const list = el("div", { className: "records-list" });
    if (!working.sectors.length) {
      list.appendChild(el("div", { className: "empty-state", text: "No industry sectors listed. Tap '+ Add Industry Sector' to create one." }));
    } else {
      working.sectors.forEach((sec, idx) => {
        const previewSrc = isSafeImg(sec.imageUrl) ? sec.imageUrl : (sec.imageKey === "mixology_bar" ? "./mixology-bar.jpg" : "./hero-hotel.jpg");
        list.appendChild(
          el("div", { className: "record-card" }, [
            el("div", { className: "record-top" }, [
              el("div", null, [
                ctx.pill(sec.regions || "SECTOR " + (idx + 1), "gold"),
                el("div", { className: "record-title", style: "margin-top:6px;", text: sec.name || "" })
              ]),
              writable
                ? el("div", { className: "record-actions" }, [
                    el("button", { className: "btn btn-ghost btn-sm", type: "button", text: "↑", disabled: idx === 0, onClick: async () => { const t = working.sectors[idx - 1]; working.sectors[idx - 1] = working.sectors[idx]; working.sectors[idx] = t; await persistIndustries("Reordered sectors"); } }),
                    el("button", { className: "btn btn-ghost btn-sm", type: "button", text: "↓", disabled: idx === working.sectors.length - 1, onClick: async () => { const t = working.sectors[idx + 1]; working.sectors[idx + 1] = working.sectors[idx]; working.sectors[idx] = t; await persistIndustries("Reordered sectors"); } }),
                    el("button", { className: "btn btn-outline btn-sm", type: "button", text: "Edit", onClick: () => openSectorModal(idx) }),
                    el("button", { className: "btn btn-danger btn-sm", type: "button", text: "Delete", onClick: async () => { if (!window.confirm("Delete sector '" + sec.name + "'?")) return; working.sectors.splice(idx, 1); await persistIndustries("Deleted sector: " + sec.name); } })
                  ])
                : null
            ]),
            el("img", { src: previewSrc, alt: sec.name, style: "width:100%;max-height:140px;object-fit:cover;border-radius:8px;margin:8px 0;" }),
            el("div", { className: "record-body", text: sec.overview || "" }),
            (sec.advisoryFocus || []).length
              ? el("div", { className: "record-small", style: "margin-top:6px;", text: "• " + sec.advisoryFocus.join("  •  ") })
              : null
          ])
        );
      });
    }
    container.appendChild(
      el("div", { className: "panel" }, [
        el("h3", { className: "serif", text: "2. Sector Cards (" + working.sectors.length + ")" }),
        list
      ])
    );
  }

  // =========================================================================
  // 4. OUR EXPERTISE PAGE EDITOR (DISCIPLINES + MIXOLOGY LAB + SIGNATURE COCKTAILS)
  // =========================================================================
  function renderExpertiseEditor(container, ctx) {
    const el = ctx.el;
    const writable = ctx.canWrite("cms_expertise");
    const { row, data } = readPageConfig(ctx.state, "expertise");
    const working = clone(data);

    const headerActions = el("div", { className: "record-actions" }, [
      writable && row
        ? el("button", { className: "btn btn-ghost btn-sm", type: "button", text: "Restore Default", onClick: () => resetPageRow(ctx, "expertise", "Our Expertise Page") })
        : null
    ]);

    container.appendChild(
      ctx.renderModuleHeader(
        "Our Expertise & MILA Academy",
        "Edit every expertise discipline, metric badge, Mixology Lab cocktail photo, and signature cocktails (synced live to both Our Expertise and Our Services).",
        headerActions
      )
    );

    const fEyebrow = el("input", { value: working.eyebrow, disabled: !writable });
    const fHeadline = el("input", { value: working.headline, disabled: !writable });
    const fSub = el("textarea", { value: working.subheadline, disabled: !writable });
    const fDiscCta = el("input", { value: working.disciplineCtaLabel, disabled: !writable });

    const fShowBench = el("input", { type: "checkbox", checked: working.showMixologyBenchmarks !== false, disabled: !writable });
    const fBenchHead = el("input", { value: working.benchmarksHeading, disabled: !writable });
    const fBenchCta = el("input", { value: working.benchmarksCta, disabled: !writable });
    const benchPhoto = buildPhotoPickerWidget(ctx, {
      label: "Mixology Lab & Academy Benchmarks Photo",
      initialUrl: working.benchmarksImageUrl,
      fallbackSrc: "./mixology-bar.jpg",
      writable
    });

    async function persistExpertise(note) {
      await savePageRow(ctx, "expertise", "Our Expertise Page", {
        eyebrow: fEyebrow.value.trim(),
        headline: fHeadline.value.trim() || DEFAULTS.expertise.headline,
        subheadline: fSub.value.trim(),
        hero_image_url: benchPhoto.getUrl() || null,
        cta_label: fBenchCta.value.trim() || DEFAULTS.expertise.benchmarksCta,
        body_copy: JSON.stringify({
          disciplineCtaLabel: fDiscCta.value.trim() || DEFAULTS.expertise.disciplineCtaLabel,
          pillars: working.pillars,
          showMixologyBenchmarks: fShowBench.checked,
          benchmarksHeading: fBenchHead.value.trim(),
          signatures: working.signatures
        })
      }, note || "Updated Our Expertise page");
    }

    // 1. Page Heading
    container.appendChild(
      el("div", { className: "panel" }, [
        el("h3", { className: "serif", text: "1. Page Heading & Discipline CTA" }),
        fieldBox(el, "Eyebrow Label", fEyebrow),
        fieldBox(el, "Main Headline *", fHeadline),
        fieldBox(el, "Subtitle", fSub),
        fieldBox(el, "Each Discipline Card Button Label", fDiscCta)
      ])
    );

    // 2. Expertise Disciplines
    function openPillarModal(idx) {
      const existing = idx != null
        ? working.pillars[idx]
        : {
            id: "exp_" + Date.now(),
            code: String(working.pillars.length + 1).padStart(2, "0"),
            title: "",
            headlineMetric: "",
            summary: "",
            capabilities: [],
            serviceType: "HOSPITALITY_PRE_OPENING"
          };
      const iCode = el("input", { value: existing.code || "", placeholder: "01" });
      const iMetric = el("input", { value: existing.headlineMetric || "", placeholder: "e.g. 30+ Projects" });
      const iTitle = el("input", { value: existing.title || "", placeholder: "e.g. Pre-Opening Architecture & Readiness" });
      const iSummary = el("textarea", { value: existing.summary || "", placeholder: "Discipline description..." });
      const iCaps = el("textarea", { value: (existing.capabilities || []).join("\n"), placeholder: "One capability bullet per line..." });
      const iSvcType = renderSelect(el, SERVICE_TYPE_OPTIONS, existing.serviceType || "HOSPITALITY_PRE_OPENING", false);

      const saveBtn = el("button", {
        className: "btn btn-gold",
        type: "button",
        text: idx != null ? "Save Discipline" : "Add Discipline",
        onClick: async () => {
          if (!iTitle.value.trim()) { ctx.showToast("Please enter a discipline title."); return; }
          const next = {
            id: existing.id || ("exp_" + Date.now()),
            code: iCode.value.trim() || String(working.pillars.length + 1).padStart(2, "0"),
            title: iTitle.value.trim(),
            headlineMetric: iMetric.value.trim(),
            summary: iSummary.value.trim(),
            capabilities: linesToArray(iCaps.value),
            serviceType: iSvcType.value
          };
          if (idx != null) working.pillars[idx] = next;
          else working.pillars.push(next);
          ctx.closeModal();
          await persistExpertise((idx != null ? "Edited" : "Added") + " discipline: " + next.title);
        }
      });

      ctx.openModal(
        idx != null ? "Edit Expertise Discipline" : "Add New Discipline",
        [
          el("div", { className: "grid-2" }, [
            fieldBox(el, "Discipline Number", iCode),
            fieldBox(el, "Metric Badge Pill", iMetric)
          ]),
          fieldBox(el, "Discipline Title *", iTitle),
          fieldBox(el, "Summary", iSummary),
          fieldBox(el, "Capabilities (one per line)", iCaps),
          fieldBox(el, "Enquiry Service Category", iSvcType)
        ],
        [el("button", { className: "btn btn-outline", type: "button", text: "Cancel", onClick: ctx.closeModal }), saveBtn]
      );
    }

    const pillarsList = el("div", { className: "records-list", style: "margin-top:10px;" });
    working.pillars.forEach((p, idx) => {
      pillarsList.appendChild(
        el("div", { className: "record-card" }, [
          el("div", { className: "record-top" }, [
            el("div", null, [
              el("div", { className: "record-meta" }, [
                ctx.pill("DISCIPLINE " + (p.code || "0" + (idx + 1)), "gold"),
                p.headlineMetric ? ctx.pill(p.headlineMetric, "emerald") : null
              ]),
              el("div", { className: "record-title", style: "margin-top:6px;", text: p.title || "" })
            ]),
            writable
              ? el("div", { className: "record-actions" }, [
                  el("button", { className: "btn btn-ghost btn-sm", type: "button", text: "↑", disabled: idx === 0, onClick: async () => { const t = working.pillars[idx - 1]; working.pillars[idx - 1] = working.pillars[idx]; working.pillars[idx] = t; await persistExpertise("Reordered disciplines"); } }),
                  el("button", { className: "btn btn-ghost btn-sm", type: "button", text: "↓", disabled: idx === working.pillars.length - 1, onClick: async () => { const t = working.pillars[idx + 1]; working.pillars[idx + 1] = working.pillars[idx]; working.pillars[idx] = t; await persistExpertise("Reordered disciplines"); } }),
                  el("button", { className: "btn btn-outline btn-sm", type: "button", text: "Edit", onClick: () => openPillarModal(idx) }),
                  el("button", { className: "btn btn-danger btn-sm", type: "button", text: "Delete", onClick: async () => { if (!window.confirm("Delete discipline '" + p.title + "'?")) return; working.pillars.splice(idx, 1); await persistExpertise("Deleted discipline: " + p.title); } })
                ])
              : null
          ]),
          el("div", { className: "record-body", text: p.summary || "" })
        ])
      );
    });

    container.appendChild(
      el("div", { className: "panel" }, [
        el("div", { className: "record-top" }, [
          el("h3", { className: "serif", text: "2. Expertise Disciplines (" + working.pillars.length + ")" }),
          writable ? el("button", { className: "btn btn-gold btn-sm", type: "button", text: "+ Add Discipline", onClick: () => openPillarModal(null) }) : null
        ]),
        pillarsList
      ])
    );

    // 3. Mixology Lab & Signature Cocktails
    function openSigModal(idx) {
      const existing = idx != null
        ? working.signatures[idx]
        : { id: "sig_" + Date.now(), name: "", inspiration: "", tastingNotes: "", glassAndGarnish: "" };
      const iName = el("input", { value: existing.name || "", placeholder: "e.g. Saffron & Smoked Vetiver Coupe" });
      const iInsp = el("input", { value: existing.inspiration || "", placeholder: "e.g. Aromatic Heritage Botanical Study" });
      const iNotes = el("textarea", { value: existing.tastingNotes || "", placeholder: "Tasting notes & ingredients..." });
      const iGlass = el("input", { value: existing.glassAndGarnish || "", placeholder: "e.g. Crystal Coupe • Aromatic Mist" });

      const saveBtn = el("button", {
        className: "btn btn-gold",
        type: "button",
        text: idx != null ? "Save Cocktail" : "Add Cocktail",
        onClick: async () => {
          if (!iName.value.trim()) { ctx.showToast("Please enter a cocktail name."); return; }
          const next = {
            id: existing.id || ("sig_" + Date.now()),
            name: iName.value.trim(),
            inspiration: iInsp.value.trim(),
            tastingNotes: iNotes.value.trim(),
            glassAndGarnish: iGlass.value.trim()
          };
          if (idx != null) working.signatures[idx] = next;
          else working.signatures.push(next);
          ctx.closeModal();
          await persistExpertise((idx != null ? "Edited" : "Added") + " signature cocktail: " + next.name);
        }
      });

      ctx.openModal(
        idx != null ? "Edit Signature Cocktail" : "Add Signature Cocktail",
        [
          fieldBox(el, "Cocktail Name *", iName),
          fieldBox(el, "Inspiration / Style", iInsp),
          fieldBox(el, "Tasting Notes", iNotes),
          fieldBox(el, "Glassware & Garnish", iGlass)
        ],
        [el("button", { className: "btn btn-outline", type: "button", text: "Cancel", onClick: ctx.closeModal }), saveBtn]
      );
    }

    const sigsList = el("div", { className: "records-list", style: "margin-top:10px;" });
    working.signatures.forEach((s, idx) => {
      sigsList.appendChild(
        el("div", { className: "record-card" }, [
          el("div", { className: "record-top" }, [
            el("div", null, [
              el("div", { className: "record-title", text: s.name || "" }),
              s.inspiration ? el("div", { className: "record-small", text: s.inspiration }) : null
            ]),
            writable
              ? el("div", { className: "record-actions" }, [
                  el("button", { className: "btn btn-outline btn-sm", type: "button", text: "Edit", onClick: () => openSigModal(idx) }),
                  el("button", { className: "btn btn-danger btn-sm", type: "button", text: "Delete", onClick: async () => { if (!window.confirm("Delete '" + s.name + "'?")) return; working.signatures.splice(idx, 1); await persistExpertise("Deleted cocktail: " + s.name); } })
                ])
              : null
          ]),
          el("div", { className: "record-body", text: s.tastingNotes || "" }),
          s.glassAndGarnish ? el("div", { className: "record-small", text: s.glassAndGarnish }) : null
        ])
      );
    });

    container.appendChild(
      el("div", { className: "panel" }, [
        el("div", { className: "record-top" }, [
          el("h3", { className: "serif", text: "3. Mixology Lab Card & Signature Cocktails (" + working.signatures.length + ")" }),
          writable ? el("button", { className: "btn btn-gold btn-sm", type: "button", text: "+ Add Cocktail", onClick: () => openSigModal(null) }) : null
        ]),
        el("label", { className: "check-row", style: "margin-bottom:12px;" }, [fShowBench, el("span", { text: "Show Mixology Lab Benchmarks card on Our Expertise screen" })]),
        fieldBox(el, "Benchmarks Card Heading", fBenchHead),
        benchPhoto.node,
        fieldBox(el, "Benchmarks CTA Button Label", fBenchCta),
        sigsList
      ])
    );

    if (writable) {
      const saveAllBtn = el("button", {
        className: "btn btn-gold btn-full",
        type: "button",
        text: "Save All Our Expertise Changes Live",
        onClick: async () => {
          saveAllBtn.disabled = true;
          saveAllBtn.textContent = "Saving Live...";
          try {
            await persistExpertise("Saved Our Expertise page settings");
          } catch (err) {
            ctx.showToast(err.message || "Could not save Our Expertise page.");
            saveAllBtn.disabled = false;
            saveAllBtn.textContent = "Save All Our Expertise Changes Live";
          }
        }
      });
      container.appendChild(saveAllBtn);
    }
  }

  // =========================================================================
  // 5. OUR PORTFOLIO PAGE EDITOR
  // =========================================================================
  function renderPortfolioPageEditor(container, ctx) {
    const el = ctx.el;
    const writable = ctx.canWrite("cms_portfolio_page");
    const { row, data } = readPageConfig(ctx.state, "portfolio");
    const projCount = (ctx.state.data.portfolio || []).length;

    const headerActions = el("div", { className: "record-actions" }, [
      el("button", { className: "btn btn-gold btn-sm", type: "button", text: "Manage Portfolio Projects (" + projCount + ")", onClick: () => ctx.setModule("portfolio") }),
      writable && row
        ? el("button", { className: "btn btn-ghost btn-sm", type: "button", text: "Restore Default", onClick: () => resetPageRow(ctx, "portfolio", "Our Portfolio Page") })
        : null
    ]);

    container.appendChild(
      ctx.renderModuleHeader(
        "Our Portfolio Page",
        "Edit the Our Portfolio page heading, subtitle, filter tabs, and enquiry button. Tap 'Manage Portfolio Projects' to add, edit, or delete individual case studies.",
        headerActions
      )
    );

    const fEyebrow = el("input", { value: data.eyebrow, disabled: !writable });
    const fHeadline = el("input", { value: data.headline, disabled: !writable });
    const fSub = el("textarea", { value: data.subheadline, disabled: !writable });
    const fCta = el("input", { value: data.commissionCtaLabel, disabled: !writable });
    const fFilters = el("textarea", {
      value: (data.filterGroups || []).join("\n"),
      placeholder: "One filter chip per line (e.g., All, Pre-Opening, Mixology)...",
      disabled: !writable
    });

    container.appendChild(
      el("div", { className: "panel" }, [
        el("h3", { className: "serif", text: "Our Portfolio Page Copy & Filter Tabs" }),
        fieldBox(el, "Eyebrow Label", fEyebrow),
        fieldBox(el, "Main Page Title *", fHeadline),
        fieldBox(el, "Subtitle", fSub),
        fieldBox(el, "Project Detail Button Label", fCta),
        fieldBox(el, "Filter Chips (one per line)", fFilters)
      ])
    );

    if (writable) {
      const saveBtn = el("button", {
        className: "btn btn-gold btn-full",
        type: "button",
        text: "Save Our Portfolio Page Live",
        onClick: async () => {
          saveBtn.disabled = true;
          saveBtn.textContent = "Saving Live...";
          try {
            const filters = linesToArray(fFilters.value);
            await savePageRow(ctx, "portfolio", "Our Portfolio Page", {
              eyebrow: fEyebrow.value.trim(),
              headline: fHeadline.value.trim() || DEFAULTS.portfolio.headline,
              subheadline: fSub.value.trim(),
              cta_label: fCta.value.trim() || DEFAULTS.portfolio.commissionCtaLabel,
              body_copy: JSON.stringify({
                filterGroups: filters.length ? filters : DEFAULTS.portfolio.filterGroups
              })
            }, "Updated Our Portfolio page settings");
          } catch (err) {
            ctx.showToast(err.message || "Could not save Our Portfolio page.");
            saveBtn.disabled = false;
            saveBtn.textContent = "Save Our Portfolio Page Live";
          }
        }
      });
      container.appendChild(saveBtn);
    }
  }

  // =========================================================================
  // 6. CAREERS PAGE EDITOR
  // =========================================================================
  function renderCareersPageEditor(container, ctx) {
    const el = ctx.el;
    const writable = ctx.canWrite("cms_careers_page");
    const { row, data } = readPageConfig(ctx.state, "careers");
    const jobCount = (ctx.state.data.vacancies || []).length;

    const headerActions = el("div", { className: "record-actions" }, [
      el("button", { className: "btn btn-gold btn-sm", type: "button", text: "Manage Job Vacancies (" + jobCount + ")", onClick: () => ctx.setModule("vacancies") }),
      writable && row
        ? el("button", { className: "btn btn-ghost btn-sm", type: "button", text: "Restore Default", onClick: () => resetPageRow(ctx, "careers", "Careers Page") })
        : null
    ]);

    container.appendChild(
      ctx.renderModuleHeader(
        "Careers Page (MILA Talent)",
        "Edit the Careers heading, Job Seeker Hub card, search bar hint, and button labels. Tap 'Manage Job Vacancies' to post, edit, or remove open jobs.",
        headerActions
      )
    );

    const fEyebrow = el("input", { value: data.eyebrow, disabled: !writable });
    const fHeadline = el("input", { value: data.headline, disabled: !writable });
    const fSub = el("textarea", { value: data.subheadline, disabled: !writable });
    const fHubEyebrow = el("input", { value: data.hubEyebrow, disabled: !writable });
    const fPrimaryCta = el("input", { value: data.primaryCta, disabled: !writable });
    const fSecondaryCta = el("input", { value: data.secondaryCta, disabled: !writable });
    const fSearchPh = el("input", { value: data.searchPlaceholder, disabled: !writable });
    const fIosTitle = el("input", { value: data.iosHubTitle, disabled: !writable });
    const fIosBody = el("textarea", { value: data.iosHubBody, disabled: !writable });

    container.appendChild(
      el("div", { className: "panel" }, [
        el("h3", { className: "serif", text: "1. Careers Page Heading" }),
        fieldBox(el, "Eyebrow Label", fEyebrow),
        fieldBox(el, "Main Page Title *", fHeadline),
        fieldBox(el, "Subtitle", fSub)
      ])
    );

    container.appendChild(
      el("div", { className: "panel" }, [
        el("h3", { className: "serif", text: "2. Job Seeker Hub & Search Bar" }),
        fieldBox(el, "Job Seeker Hub Eyebrow", fHubEyebrow),
        el("div", { className: "grid-2" }, [
          fieldBox(el, "Primary Gold Button (Android)", fPrimaryCta),
          fieldBox(el, "Secondary Outline Button (CV Upload)", fSecondaryCta)
        ]),
        fieldBox(el, "Search Bar Placeholder Text", fSearchPh),
        el("div", { className: "grid-2" }, [
          fieldBox(el, "iPhone App Hub Card Title", fIosTitle),
          fieldBox(el, "iPhone App Hub Card Note", fIosBody)
        ])
      ])
    );

    if (writable) {
      const saveBtn = el("button", {
        className: "btn btn-gold btn-full",
        type: "button",
        text: "Save Careers Page Live",
        onClick: async () => {
          saveBtn.disabled = true;
          saveBtn.textContent = "Saving Live...";
          try {
            await savePageRow(ctx, "careers", "Careers Page", {
              eyebrow: fEyebrow.value.trim(),
              headline: fHeadline.value.trim() || DEFAULTS.careers.headline,
              subheadline: fSub.value.trim(),
              cta_label: fPrimaryCta.value.trim() || DEFAULTS.careers.primaryCta,
              body_copy: JSON.stringify({
                hubEyebrow: fHubEyebrow.value.trim() || DEFAULTS.careers.hubEyebrow,
                secondaryCta: fSecondaryCta.value.trim() || DEFAULTS.careers.secondaryCta,
                searchPlaceholder: fSearchPh.value.trim() || DEFAULTS.careers.searchPlaceholder,
                iosHubTitle: fIosTitle.value.trim() || DEFAULTS.careers.iosHubTitle,
                iosHubBody: fIosBody.value.trim() || DEFAULTS.careers.iosHubBody
              })
            }, "Updated Careers page settings");
          } catch (err) {
            ctx.showToast(err.message || "Could not save Careers page.");
            saveBtn.disabled = false;
            saveBtn.textContent = "Save Careers Page Live";
          }
        }
      });
      container.appendChild(saveBtn);
    }
  }

  window.MilaInnerPagesCms = {
    isInnerPageConfigRow: (row) => Boolean(row && String(row.page_key || "").toLowerCase().startsWith("page_cfg_")),
    render: (moduleId, container, ctx) => {
      switch (moduleId) {
        case "cms_about": return renderAboutEditor(container, ctx);
        case "cms_services_page": return renderServicesPageEditor(container, ctx);
        case "cms_industries": return renderIndustriesEditor(container, ctx);
        case "cms_expertise": return renderExpertiseEditor(container, ctx);
        case "cms_portfolio_page": return renderPortfolioPageEditor(container, ctx);
        case "cms_careers_page": return renderCareersPageEditor(container, ctx);
        default: return false;
      }
    }
  };
})();
