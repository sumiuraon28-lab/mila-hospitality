(() => {
  "use strict";

  const STORAGE_KEYS = {
    BUSINESS: "mila_invoice_business_v1",
    CLIENTS: "mila_invoice_clients_v1",
    PROPOSALS: "mila_service_proposal_records_v1",
    SEQ: "mila_service_proposal_seq_v1",
    ACTIVE_DRAFT: "mila_service_proposal_active_draft_v1",
    ACTIVE_QUOTE_DRAFT: "mila_quotation_active_draft_v1"
  };

  const DEFAULT_BUSINESS = {
    name: "MILA Hospitality Consultant",
    tagline: "Luxury Hospitality Consultancy & Executive Recruitment",
    email: "info@milahospitalityconsultant.in",
    phone: "+91 91879 42421",
    website: "milahospitalityconsultant.in",
    address: "India — Pan-India Hospitality Advisory",
    paperStyle: "bond",
    logoDataUrl: "",
    signatureDataUrl: "",
    signatoryName: "Authorized Signatory",
    signatoryRole: "MILA Hospitality Consultant"
  };

  const DEFAULT_INTRO_NOTE =
    "Thank you for connecting with MILA Hospitality Consultant. Below is our complete hospitality consultancy, pre-opening, operations, training, and recruitment service checklist.\n\n" +
    "Kindly review the list and tick (✓) the services you require for your venue — or simply reply with the section numbers on WhatsApp (+91 91879 42421) or Email (info@milahospitalityconsultant.in). Based on your exact selection, we will prepare a customised commercial quotation tailored to your project.";

  const DEFAULT_NEXT_STEPS =
    "1. Tick (✓) the checkboxes next to the services you want — or note the item codes (e.g., 1.1, 3.4, 5.5).\n" +
    "2. Add any custom requirements, target opening date, or seating capacity in the Owner Notes box below.\n" +
    "3. Share this marked PDF back via WhatsApp (+91 91879 42421) or Email (info@milahospitalityconsultant.in).\n" +
    "4. MILA Hospitality Consultant will send a tailored, transparent quotation strictly for your selected services.";

  const VENUE_TYPE_OPTIONS = [
    "",
    "Bar / Cocktail Lounge",
    "Restaurant",
    "Café / Coffee Bar",
    "Brewery / Resto-Bar",
    "Hotel / Resort",
    "Cloud Kitchen / QSR",
    "Nightclub / Hospitality Group"
  ];

  // Master Catalog: All 6 MILA Consultancy Pillars (68 Services) — No Pricing Shown
  const MASTER_CATEGORIES = [
    {
      key: "bar_preopening",
      code: "01",
      title: "Complete Bar Pre-Opening Consultancy",
      subtitle: "From Concept to Grand Opening — end-to-end bar planning, setup & launch management",
      items: [
        { code: "1.1", title: "Concept Development & Project Planning", summary: "Requirement assessment, site feasibility, concept positioning, seating plan, timeline & budget." },
        { code: "1.2", title: "Layout & Infrastructure Coordination", summary: "Bar counter & kitchen workflow, guest seating, storage/liquor store, MEP & architect coordination." },
        { code: "1.3", title: "Bar & Kitchen Setup", summary: "Equipment lists, BOQ specifications, glassware/crockery selection, vendor comparison & installation testing." },
        { code: "1.4", title: "Food & Beverage Menu Development", summary: "Food, cocktail & mocktail menus, spirits selection, standardised recipes, costing & menu engineering." },
        { code: "1.5", title: "Manpower Planning & Recruitment", summary: "Departmental manpower chart, org structure, JDs, salary benchmarks, shortlisting & onboarding." },
        { code: "1.6", title: "Staff Training & Development", summary: "Grooming, guest etiquette, bar/cocktail prep, POS billing, upselling, complaint handling & opening/closing." },
        { code: "1.7", title: "Operational SOP & System Development", summary: "Bar/kitchen/service SOPs, liquor & food stock reconciliation, purchase/cash procedures & checklists." },
        { code: "1.8", title: "Vendor Sourcing & Procurement Coordination", summary: "F&B vendors, authorised liquor supply channels, consumables, uniforms, glassware & opening stock." },
        { code: "1.9", title: "Licence & Compliance Coordination", summary: "Statutory licence checklist, coordination with legal/compliance professionals & readiness tracking." },
        { code: "1.10", title: "Pre-Opening & Launch Management", summary: "Equipment trials, menu testing, POS trials, mock service, soft-opening & grand-opening handover." },
        { code: "1.11", title: "Post-Opening Operational Support", summary: "Initial 30-day operational monitoring, staff feedback, wastage/cost review & sales improvement." }
      ]
    },
    {
      key: "restaurant_cafe",
      code: "02",
      title: "Restaurant & Café Development Consultancy",
      subtitle: "Complete restaurant & café concept, kitchen engineering, coffee program & grand opening",
      items: [
        { code: "2.1", title: "Concept Development & Business Planning", summary: "Site assessment, cuisine selection, brand positioning, competitor study, budget & execution timeline." },
        { code: "2.2", title: "Space Planning & Layout Coordination", summary: "Seating, cooking/prep stations, stewarding, cold/dry storage, exhaust/ventilation & interior coordination." },
        { code: "2.3", title: "Kitchen Development & Equipment Planning", summary: "Kitchen BOQ, cooking ranges, chillers, prep tables, exhaust systems, crockery & vendor procurement." },
        { code: "2.4", title: "Menu Development & Engineering", summary: "Full food & café menus, signature dishes, standardised recipes, yield/portion control & pricing." },
        { code: "2.5", title: "Coffee & Beverage Program Development", summary: "Espresso/speciality menu, coffee machine specs, bean sourcing, barista training & beverage costing." },
        { code: "2.6", title: "Manpower Planning & Recruitment", summary: "Chefs, baristas, managers, captains, stewards, cashiers & housekeeping hiring & onboarding." },
        { code: "2.7", title: "Staff Training & Development", summary: "Food safety, plating standards, table service sequence, POS billing, upselling & hospitality etiquette." },
        { code: "2.8", title: "Operational SOP & Management Systems", summary: "Kitchen & service SOPs, daily stock/wastage control, FIFO, checklists & management reporting." },
        { code: "2.9", title: "Vendor Sourcing & Procurement Coordination", summary: "Raw materials, packaging, disposables, uniforms, cleaning supplies & opening stock planning." },
        { code: "2.10", title: "Branding & Customer Experience Coordination", summary: "Menu presentation, service touchpoints, takeaway packaging & overall dining atmosphere alignment." },
        { code: "2.11", title: "Licence & Statutory Compliance Coordination", summary: "FSSAI, fire, municipal & operational compliance checklist coordination with client's legal team." },
        { code: "2.12", title: "Pre-Opening & Launch Management", summary: "Kitchen trials, food tasting, mock service runs, soft-opening supervision & grand-opening support." },
        { code: "2.13", title: "Post-Opening Operational Support", summary: "Post-launch quality audits, food cost tracking, staff coaching & profitability optimisation." }
      ]
    },
    {
      key: "bar_beverage",
      code: "03",
      title: "Bar & Beverage Consultancy",
      subtitle: "Dedicated cocktail innovation, speed-bar ergonomics, pour-cost control & bar turnaround",
      items: [
        { code: "3.1", title: "Bar Concept & Beverage Strategy", summary: "Bar identity, target guest profiling, theme positioning & profitable beverage category strategy." },
        { code: "3.2", title: "Bar Layout & Workflow Planning", summary: "Speed-rail ergonomics, ice/sink/garnish stations, back-bar display & fast bartender movement." },
        { code: "3.3", title: "Bar Equipment & Tool Consultancy", summary: "Ice machines, under-counter chillers, blenders, bar tools, glassware selection & vendor BOQs." },
        { code: "3.4", title: "Cocktail Menu Development & Innovation", summary: "Signature cocktails, zero-proof mocktails, house syrups/infusions, garnishes & recipe cards." },
        { code: "3.5", title: "Beverage Program Development", summary: "Curated spirits, beer, wine, coffee/tea & non-alcoholic portfolio aligned with outlet positioning." },
        { code: "3.6", title: "Beverage Costing & Menu Engineering", summary: "Pour costing, selling price matrix, margin optimisation & high-profit drink placement." },
        { code: "3.7", title: "Bar Manpower & Recruitment", summary: "Bar Manager, Head Mixologist, Bartender & Barback hiring, practical trials & staffing chart." },
        { code: "3.8", title: "Bartender Training & Development", summary: "Pour accuracy, speed bartending, mixology techniques, glassware care, upselling & guest interaction." },
        { code: "3.9", title: "Bar Operations & SOP Development", summary: "Opening/closing SOPs, prep checklists, shift handover, hygiene & responsible service standards." },
        { code: "3.10", title: "Inventory & Cost Control Systems", summary: "Daily liquor par-stock, variance reconciliation, pilferage prevention & breakage/spoilage control." },
        { code: "3.11", title: "Vendor Sourcing & Procurement", summary: "Authorised liquor channels, mixers, syrups, botanicals, bar consumables & glassware suppliers." },
        { code: "3.12", title: "Beverage Branding & Guest Experience", summary: "Cocktail menu storytelling, signature serveware, bar presentation & guest engagement rituals." },
        { code: "3.13", title: "Pre-Opening Bar Setup & Launch", summary: "Bar readiness inspection, cocktail tasting trials, dry runs, soft-launch & opening night control." },
        { code: "3.14", title: "Existing Bar Audit & Operational Improvement", summary: "Full operational audit of running bars to fix pour-cost leakage, slow service & stagnant sales." }
      ]
    },
    {
      key: "hospitality_training",
      code: "04",
      title: "Hospitality Training & Staff Development",
      subtitle: "Structured practical training programs for service, bar, barista, kitchen & management teams",
      items: [
        { code: "4.1", title: "Hospitality Fundamentals & Professionalism", summary: "Service mindset, workplace discipline, team communication & luxury hospitality attitude." },
        { code: "4.2", title: "Personal Grooming & Hygiene", summary: "Uniform standards, personal grooming checklists, posture, body language & hygiene etiquette." },
        { code: "4.3", title: "Guest Handling & Customer Service", summary: "Warm welcoming, seating protocol, VIP attention, complaint recovery & repeat-guest building." },
        { code: "4.4", title: "Restaurant & Food Service Training", summary: "Sequence of service, order-taking, table setups, clearance etiquette & smooth FOH-BOH coordination." },
        { code: "4.5", title: "Bar & Beverage Training", summary: "Spirits & wine knowledge, cocktail execution, pour consistency, bar speed & responsible service." },
        { code: "4.6", title: "Barista & Café Training", summary: "Espresso calibration, milk texturing, café beverage consistency, machine care & counter service." },
        { code: "4.7", title: "Kitchen Operations & Chef Development", summary: "Mise en place discipline, recipe adherence, plating consistency, station hygiene & waste reduction." },
        { code: "4.8", title: "Supervisory & Management Training", summary: "Shift briefings, floor leadership, roster control, cost awareness & team accountability." },
        { code: "4.9", title: "Sales, Upselling & Revenue Enhancement", summary: "Suggestive selling, high-margin pairing, average-check-value (APC) growth & menu mastery." },
        { code: "4.10", title: "Food Safety & Operational Hygiene", summary: "Sanitation protocols, temperature control, cross-contamination prevention & kitchen safety." },
        { code: "4.11", title: "SOPs & Workplace Discipline", summary: "Departmental checklists, attendance discipline, handover logs & consistent daily execution." },
        { code: "4.12", title: "Practical On-the-Job Training", summary: "Live floor coaching, mock service simulations, hands-on bar/kitchen drills & real-time feedback." },
        { code: "4.13", title: "Training Evaluation & Performance Assessment", summary: "Individual skill scorecards, practical tests, management report & follow-up refresher plan." }
      ]
    },
    {
      key: "operations_management",
      code: "05",
      title: "Hospitality Operations Management",
      subtitle: "Ongoing operational leadership, cost control, SOP enforcement & profitability turnaround",
      items: [
        { code: "5.1", title: "Daily Operations Management", summary: "Daily routines, opening/closing supervision & seamless front-of-house and back-of-house coordination." },
        { code: "5.2", title: "Staff Management & Supervision", summary: "Duty allocation, shift scheduling, attendance/grooming discipline & clear departmental accountability." },
        { code: "5.3", title: "Service Quality Management", summary: "Guest service standards, faster table/order workflows, complaint resolution & service consistency." },
        { code: "5.4", title: "Kitchen & Bar Operations", summary: "Workflow optimisation, kitchen-bar-service sync, preparation standards & portion consistency." },
        { code: "5.5", title: "Inventory & Cost Control", summary: "Stock/store systems, F&B cost monitoring, wastage & pilferage reduction & daily consumption reports." },
        { code: "5.6", title: "SOP Development & Implementation", summary: "Custom operational SOP manuals, departmental checklists, hygiene/safety standards & audit logs." },
        { code: "5.7", title: "Revenue & Business Performance", summary: "Daily sales tracking, menu movement analysis, fixing operational leaks & profit improvement plans." },
        { code: "5.8", title: "Vendor & Purchase Coordination", summary: "Supplier planning, purchase controls, delivery quality verification & vendor performance tracking." },
        { code: "5.9", title: "Guest Experience & Brand Standards", summary: "Brand standard compliance, review/feedback monitoring & customer retention strategies." },
        { code: "5.10", title: "Operational Audits & Reporting", summary: "Periodic inspections, departmental gap analysis, corrective action plans & owner management reports." }
      ]
    },
    {
      key: "recruitment_talent",
      code: "06",
      title: "Recruitment & Talent Acquisition Services",
      subtitle: "End-to-end hospitality hiring for hotels, restaurants, cafés, bars & breweries",
      items: [
        { code: "6.1", title: "Manpower Requirement Assessment", summary: "Staffing needs audit, departmental headcount, job descriptions & optimal org structure." },
        { code: "6.2", title: "Candidate Sourcing & Talent Acquisition", summary: "Targeted sourcing across hotels, restaurants, cafés, bars & breweries from verified talent pools." },
        { code: "6.3", title: "Candidate Screening & Shortlisting", summary: "CV review, experience/skill verification, preliminary interviews & curated client shortlists." },
        { code: "6.4", title: "Interview Coordination & Selection", summary: "Interview & practical trial scheduling, structured feedback & final selection support." },
        { code: "6.5", title: "Hospitality-Specific Role Hiring", summary: "Executive/Sous/Commis Chefs, Managers, Bartenders, Mixologists, Baristas, F&B Service, Front Office & Support." },
        { code: "6.6", title: "Offer & Joining Coordination", summary: "Salary negotiation support, offer roll-out follow-up & smooth joining date coordination." },
        { code: "6.7", title: "Post-Placement Follow-Up", summary: "Joining confirmation, initial performance check-ins & replacement support as per agreed terms." }
      ]
    }
  ];

  const PRESETS = [
    {
      id: "all",
      label: "All 6 Services (Complete Master List)",
      keys: ["bar_preopening", "restaurant_cafe", "bar_beverage", "hospitality_training", "operations_management", "recruitment_talent"]
    },
    {
      id: "bar_owner",
      label: "Bar & Lounge Launch Pack",
      keys: ["bar_preopening", "bar_beverage", "hospitality_training", "recruitment_talent"]
    },
    {
      id: "rest_cafe",
      label: "Restaurant & Café Launch Pack",
      keys: ["restaurant_cafe", "hospitality_training", "operations_management", "recruitment_talent"]
    },
    {
      id: "running_venue",
      label: "Running Venue Upgrade Pack",
      keys: ["bar_beverage", "hospitality_training", "operations_management", "recruitment_talent"]
    },
    {
      id: "staff_training",
      label: "Recruitment & Training Only",
      keys: ["hospitality_training", "recruitment_talent"]
    }
  ];

  function uid() {
    return "prop_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }

  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function formatDisplayDate(iso) {
    if (!iso) return "";
    const parts = String(iso).split("-");
    if (parts.length !== 3) return iso;
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const m = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1));
    return `${parseInt(parts[2], 10)} ${months[m]} ${parts[0]}`;
  }

  function loadJson(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore quota errors
    }
  }

  function clearNode(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach((k) => {
        const v = attrs[k];
        if (v == null || v === false) return;
        if (k === "className") node.className = v;
        else if (k === "text") node.textContent = v;
        else if (k === "value") node.value = v;
        else if (k === "checked") node.checked = Boolean(v);
        else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
        else node.setAttribute(k, String(v));
      });
    }
    if (Array.isArray(children)) {
      children.forEach((c) => {
        if (c == null || c === false) return;
        node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
      });
    }
    return node;
  }

  function cloneCategories(enabledKeys) {
    const set = Array.isArray(enabledKeys) && enabledKeys.length ? new Set(enabledKeys) : null;
    return MASTER_CATEGORIES.map((cat) => ({
      id: uid(),
      key: cat.key,
      code: cat.code,
      title: cat.title,
      subtitle: cat.subtitle,
      included: set ? set.has(cat.key) : true,
      items: cat.items.map((it) => ({
        id: uid(),
        code: it.code,
        title: it.title,
        summary: it.summary,
        selected: false
      }))
    }));
  }

  function countStats(draft) {
    const cats = Array.isArray(draft.categories) ? draft.categories : [];
    const includedCats = cats.filter((c) => c.included !== false);
    let totalItems = 0;
    let selectedItems = 0;
    includedCats.forEach((c) => {
      const items = Array.isArray(c.items) ? c.items : [];
      totalItems += items.length;
      items.forEach((it) => { if (it.selected) selectedItems += 1; });
    });
    return {
      includedCategories: includedCats.length,
      totalCategories: cats.length,
      totalItems,
      selectedItems
    };
  }

  // =========================================================================
  // PURE-JS 150-DPI MULTI-PAGE A4 PDF GENERATOR (Zero External CDN)
  // =========================================================================
  function loadImageSafe(src) {
    return new Promise((resolve) => {
      if (!src) { resolve(null); return; }
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function wrapCanvasText(ctx, text, maxWidth) {
    const rawLines = String(text || "").split(/\r?\n/);
    const out = [];
    rawLines.forEach((raw) => {
      const words = raw.split(/\s+/).filter(Boolean);
      if (!words.length) { out.push(""); return; }
      let line = words[0];
      for (let i = 1; i < words.length; i += 1) {
        const candidate = line + " " + words[i];
        if (ctx.measureText(candidate).width <= maxWidth) {
          line = candidate;
        } else {
          out.push(line);
          line = words[i];
        }
      }
      out.push(line);
    });
    return out;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function buildMultiPagePdfFromJpegs(pages) {
    const encoder = new TextEncoder();
    const chunks = [];
    let offset = 0;

    function pushStr(str) {
      const bytes = encoder.encode(str);
      chunks.push(bytes);
      offset += bytes.length;
    }

    function pushBytes(u8) {
      chunks.push(u8);
      offset += u8.length;
    }

    pushStr("%PDF-1.4\n");
    pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

    const offsets = [0];
    const pageKids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(" ");

    offsets.push(offset);
    pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

    offsets.push(offset);
    pushStr(`2 0 obj\n<< /Type /Pages /Kids [${pageKids}] /Count ${pages.length} >>\nendobj\n`);

    pages.forEach((pg, i) => {
      const pageObj = 3 + i * 3;
      const imgObj = 4 + i * 3;
      const cntObj = 5 + i * 3;
      const imName = `Im${i}`;

      offsets.push(offset);
      pushStr(
        `${pageObj} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /${imName} ${imgObj} 0 R >> >> /Contents ${cntObj} 0 R >>\nendobj\n`
      );

      offsets.push(offset);
      pushStr(
        `${imgObj} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pg.width} /Height ${pg.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.bytes.length} >>\nstream\n`
      );
      pushBytes(pg.bytes);
      pushStr("\nendstream\nendobj\n");

      const contentStream = `q 595.28 0 0 841.89 0 0 cm /${imName} Do Q\n`;
      offsets.push(offset);
      pushStr(`${cntObj} 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);
    });

    const xrefStart = offset;
    pushStr(`xref\n0 ${offsets.length}\n`);
    pushStr("0000000000 65535 f \n");
    for (let i = 1; i < offsets.length; i += 1) {
      pushStr(String(offsets[i]).padStart(10, "0") + " 00000 n \n");
    }

    pushStr(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`);

    const totalLen = chunks.reduce((s, c) => s + c.length, 0);
    const out = new Uint8Array(totalLen);
    let pos = 0;
    chunks.forEach((c) => {
      out.set(c, pos);
      pos += c.length;
    });
    return new Blob([out], { type: "application/pdf" });
  }

  function canvasToJpegBytes(canvas) {
    const jpegDataUrl = canvas.toDataURL("image/jpeg", 0.92);
    const b64 = jpegDataUrl.split(",")[1];
    const binStr = atob(b64);
    const jpegBytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i += 1) {
      jpegBytes[i] = binStr.charCodeAt(i);
    }
    return jpegBytes;
  }

  function safePdfFileName(prop) {
    const ref = String(prop.proposalNumber || "MILA-PROPOSAL").replace(/[^A-Za-z0-9_-]+/g, "_");
    const target = String(prop.propertyName || prop.ownerName || "Service_Selection_List").replace(/[^A-Za-z0-9_-]+/g, "_").slice(0, 32);
    return `${ref}_${target}.pdf`;
  }

  function triggerBlobDownload(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1200);
  }

  async function generateProposalPdfBlob(prop, biz, defaultLogoPath) {
    const W = 1240;
    const H = 1754;
    const isBond = !biz || biz.paperStyle !== "classic";
    const M = isBond ? 86 : 76;
    const CW = W - M * 2;
    const BOTTOM_LIMIT = H - (isBond ? 132 : 112);

    const logoImg = await loadImageSafe((biz && biz.logoDataUrl) || defaultLogoPath);
    const sigImg = await loadImageSafe(biz && biz.signatureDataUrl);

    const canvases = [];
    let canvas = null;
    let ctx = null;
    let y = 0;

    function drawBondBackdrop(c) {
      const grad = c.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, "#fdfbf5");
      grad.addColorStop(0.45, "#f9f4e7");
      grad.addColorStop(1, "#f4ecdb");
      c.fillStyle = grad;
      c.fillRect(0, 0, W, H);

      // Subtle paper linen grain
      c.save();
      c.strokeStyle = "rgba(181, 149, 98, 0.055)";
      c.lineWidth = 1;
      for (let gx = 40; gx < W; gx += 48) {
        c.beginPath(); c.moveTo(gx, 0); c.lineTo(gx, H); c.stroke();
      }
      for (let gy = 40; gy < H; gy += 48) {
        c.beginPath(); c.moveTo(0, gy); c.lineTo(W, gy); c.stroke();
      }
      c.restore();

      // Double gold frame
      c.save();
      c.strokeStyle = "#b59562";
      c.lineWidth = 2.6;
      c.strokeRect(30, 30, W - 60, H - 60);
      c.strokeStyle = "rgba(181, 149, 98, 0.55)";
      c.lineWidth = 1.1;
      c.strokeRect(42, 42, W - 84, H - 84);

      // Luxury corner brackets
      c.strokeStyle = "#916d35";
      c.lineWidth = 4;
      const cl = 26;
      [[30, 30, 1, 1], [W - 30, 30, -1, 1], [30, H - 30, 1, -1], [W - 30, H - 30, -1, -1]].forEach(([cx, cy, dx, dy]) => {
        c.beginPath();
        c.moveTo(cx, cy + dy * cl);
        c.lineTo(cx, cy);
        c.lineTo(cx + dx * cl, cy);
        c.stroke();
      });

      // Center watermark
      if (logoImg) {
        c.globalAlpha = 0.045;
        const wmSize = 420;
        c.drawImage(logoImg, (W - wmSize) / 2, (H - wmSize) / 2 - 20, wmSize, wmSize);
      }
      c.restore();
    }

    function createFreshPage(isContinuation) {
      canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      ctx = canvas.getContext("2d");
      canvases.push(canvas);

      if (isBond) {
        drawBondBackdrop(ctx);
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#c9a86a";
        ctx.fillRect(0, 0, W, 14);
      }

      if (isContinuation) {
        y = isBond ? 78 : 66;
        ctx.save();
        if (logoImg) {
          ctx.drawImage(logoImg, M, y - 6, 40, 40);
        }
        ctx.fillStyle = "#161513";
        ctx.font = "700 18px Georgia, serif";
        ctx.fillText((biz.name || "MILA HOSPITALITY CONSULTANT").toUpperCase(), M + (logoImg ? 52 : 0), y + 14);
        ctx.fillStyle = "#7a6646";
        ctx.font = "600 12px 'Plus Jakarta Sans', Arial, sans-serif";
        ctx.fillText("SERVICE SELECTION PROPOSAL  •  CONTINUED", M + (logoImg ? 52 : 0), y + 32);

        ctx.textAlign = "right";
        ctx.fillStyle = "#8a6d3b";
        ctx.font = "700 13px 'Plus Jakarta Sans', Arial, sans-serif";
        ctx.fillText(prop.proposalNumber || "MILA-PROP", W - M, y + 14);
        ctx.fillStyle = "#665c4e";
        ctx.font = "500 12px 'Plus Jakarta Sans', Arial, sans-serif";
        ctx.fillText(prop.propertyName || prop.ownerName || "Client Service Checklist", W - M, y + 32);
        ctx.textAlign = "left";

        ctx.strokeStyle = "#d5be93";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(M, y + 48);
        ctx.lineTo(W - M, y + 48);
        ctx.stroke();
        ctx.restore();
        y += 72;
      } else {
        y = isBond ? 76 : 60;
      }
    }

    function ensureSpace(neededHeight) {
      if (y + neededHeight > BOTTOM_LIMIT) {
        createFreshPage(true);
      }
    }

    // ---- PAGE 1 HEADER ----
    createFreshPage(false);

    // Top brand header
    const logoSize = 96;
    if (logoImg) {
      ctx.save();
      drawRoundedRect(ctx, M, y, logoSize, logoSize, 16);
      ctx.clip();
      ctx.drawImage(logoImg, M, y, logoSize, logoSize);
      ctx.restore();
      ctx.strokeStyle = "#c9a86a";
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, M, y, logoSize, logoSize, 16);
      ctx.stroke();
    }

    const bx = M + (logoImg ? logoSize + 22 : 0);
    ctx.fillStyle = "#161513";
    ctx.font = "700 30px Georgia, serif";
    ctx.fillText(biz.name || "MILA Hospitality Consultant", bx, y + 34);

    ctx.fillStyle = "#8a6d3b";
    ctx.font = "700 13px 'Plus Jakarta Sans', Arial, sans-serif";
    ctx.fillText((biz.tagline || "Luxury Hospitality Consultancy & Executive Recruitment").toUpperCase(), bx, y + 58);

    ctx.fillStyle = "#4d463c";
    ctx.font = "500 13.5px 'Plus Jakarta Sans', Arial, sans-serif";
    const contactLine = [biz.phone, biz.email, biz.website].filter(Boolean).join("   •   ");
    ctx.fillText(contactLine, bx, y + 82);

    // Right Document Pill
    const badgeW = 310;
    const badgeX = W - M - badgeW;
    ctx.save();
    drawRoundedRect(ctx, badgeX, y + 2, badgeW, 92, 12);
    ctx.fillStyle = "#171614";
    ctx.fill();
    ctx.strokeStyle = "#c9a86a";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = "#dfc28d";
    ctx.font = "700 11.5px 'Plus Jakarta Sans', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("CONSULTANCY PROPOSAL", badgeX + badgeW / 2, y + 26);

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 18px Georgia, serif";
    ctx.fillText("SERVICE SELECTION LIST", badgeX + badgeW / 2, y + 52);

    ctx.fillStyle = "#c9b592";
    ctx.font = "600 12px 'Plus Jakarta Sans', Arial, sans-serif";
    ctx.fillText(`${prop.proposalNumber || "MILA-PROP"}  •  ${formatDisplayDate(prop.date) || ""}`, badgeX + badgeW / 2, y + 76);
    ctx.textAlign = "left";
    ctx.restore();

    y += 118;

    // Gold divider
    ctx.strokeStyle = "#c9a86a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(M, y);
    ctx.lineTo(W - M, y);
    ctx.stroke();
    y += 22;

    // Document Headline Banner
    ctx.fillStyle = "#181613";
    ctx.font = "700 23px Georgia, serif";
    const titleLines = wrapCanvasText(ctx, prop.documentTitle || "HOSPITALITY CONSULTANCY SERVICE SELECTION PROPOSAL", CW);
    titleLines.forEach((ln) => {
      ctx.fillText(ln, M, y + 18);
      y += 28;
    });

    if (prop.subtitle) {
      ctx.fillStyle = "#7a6136";
      ctx.font = "600 14.5px 'Plus Jakarta Sans', Arial, sans-serif";
      const subLines = wrapCanvasText(ctx, prop.subtitle, CW);
      subLines.forEach((ln) => {
        ctx.fillText(ln, M, y + 12);
        y += 20;
      });
    }
    y += 12;

    // ---- OWNER / PROJECT BRIEF CARD ----
    const briefH = 128;
    ctx.save();
    drawRoundedRect(ctx, M, y, CW, briefH, 10);
    ctx.fillStyle = isBond ? "rgba(255,255,255,0.72)" : "#faf8f3";
    ctx.fill();
    ctx.strokeStyle = "#d5be93";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Header bar of brief card
    ctx.fillStyle = "#181613";
    drawRoundedRect(ctx, M, y, CW, 30, 10);
    ctx.fill();
    ctx.fillRect(M, y + 18, CW, 12);
    ctx.fillStyle = "#e6cda0";
    ctx.font = "700 12px 'Plus Jakarta Sans', Arial, sans-serif";
    ctx.fillText("OWNER & VENTURE DETAILS  (Tick desired services below to receive a customised quotation)", M + 16, y + 20);

    const colW = (CW - 48) / 3;
    const fields = [
      { label: "Owner / Decision Maker", value: prop.ownerName || "" },
      { label: "Venture / Property Name", value: prop.propertyName || "" },
      { label: "Venue Type", value: prop.venueType || "" },
      { label: "City / Location", value: prop.city || "" },
      { label: "Phone / WhatsApp", value: prop.ownerPhone || "" },
      { label: "Target Launch / Scale", value: [prop.targetLaunch, prop.seatingScale].filter(Boolean).join(" • ") }
    ];

    fields.forEach((f, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const fx = M + 16 + col * (colW + 8);
      const fy = y + 48 + row * 40;
      ctx.fillStyle = "#8a6d3b";
      ctx.font = "700 10.5px 'Plus Jakarta Sans', Arial, sans-serif";
      ctx.fillText(f.label.toUpperCase(), fx, fy);

      if (f.value && f.value.trim()) {
        ctx.fillStyle = "#1c1a17";
        ctx.font = "600 13.5px 'Plus Jakarta Sans', Arial, sans-serif";
        ctx.fillText(f.value.trim().slice(0, 34), fx, fy + 19);
      } else {
        ctx.strokeStyle = "#c8b798";
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(fx, fy + 19);
        ctx.lineTo(fx + colW - 14, fy + 19);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });
    ctx.restore();
    y += briefH + 18;

    // ---- INTRODUCTORY NOTE TO OWNER ----
    if ((prop.introNote || "").trim()) {
      ctx.font = "400 14px 'Plus Jakarta Sans', Arial, sans-serif";
      const introLines = wrapCanvasText(ctx, prop.introNote.trim(), CW - 36);
      const introBoxH = introLines.length * 20 + 26;
      ensureSpace(introBoxH + 14);

      ctx.save();
      drawRoundedRect(ctx, M, y, CW, introBoxH, 10);
      ctx.fillStyle = isBond ? "rgba(214, 189, 150, 0.14)" : "#fbf7ee";
      ctx.fill();
      ctx.fillStyle = "#b59562";
      ctx.fillRect(M, y + 6, 5, introBoxH - 12);

      ctx.fillStyle = "#2b2722";
      ctx.font = "400 14px 'Plus Jakarta Sans', Arial, sans-serif";
      let iy = y + 24;
      introLines.forEach((ln) => {
        ctx.fillText(ln, M + 20, iy);
        iy += 20;
      });
      ctx.restore();
      y += introBoxH + 20;
    }

    // ---- SERVICE CHECKLIST CATEGORIES ----
    const activeCategories = (prop.categories || []).filter((c) => c.included !== false);

    activeCategories.forEach((cat, catIdx) => {
      const catItems = Array.isArray(cat.items) ? cat.items : [];
      if (!catItems.length) return;

      // Ensure at least category banner + 1 item fits together
      ensureSpace(128);

      // Category Header Bar
      const catBarH = cat.subtitle ? 56 : 42;
      ctx.save();
      drawRoundedRect(ctx, M, y, CW, catBarH, 9);
      ctx.fillStyle = "#171614";
      ctx.fill();
      ctx.strokeStyle = "#c9a86a";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Gold number pill
      drawRoundedRect(ctx, M + 12, y + 10, 44, catBarH - 20, 6);
      ctx.fillStyle = "#c9a86a";
      ctx.fill();
      ctx.fillStyle = "#161513";
      ctx.font = "800 15px 'Plus Jakarta Sans', Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(cat.code || String(catIdx + 1).padStart(2, "0")), M + 34, y + catBarH / 2 + 5);
      ctx.textAlign = "left";

      ctx.fillStyle = "#f4e4c1";
      ctx.font = "700 17px Georgia, serif";
      ctx.fillText(String(cat.title || "").toUpperCase(), M + 68, y + (cat.subtitle ? 25 : 27));

      if (cat.subtitle) {
        ctx.fillStyle = "#cfc3ad";
        ctx.font = "400 12.5px 'Plus Jakarta Sans', Arial, sans-serif";
        ctx.fillText(String(cat.subtitle).slice(0, 104), M + 68, y + 44);
      }

      // Right label: "TICK [ ] TO SELECT"
      ctx.textAlign = "right";
      ctx.fillStyle = "#dfc28d";
      ctx.font = "700 11px 'Plus Jakarta Sans', Arial, sans-serif";
      ctx.fillText(`${catItems.length} SERVICES  •  TICK [ ]`, W - M - 14, y + 25);
      ctx.textAlign = "left";
      ctx.restore();

      y += catBarH + 8;

      // Render each service checklist item
      catItems.forEach((it, itemIdx) => {
        ctx.font = "700 14.5px 'Plus Jakarta Sans', Arial, sans-serif";
        const titlePrefix = it.code ? `${it.code}  ` : "";
        const itemTitleLines = wrapCanvasText(ctx, `${titlePrefix}${it.title || ""}`, CW - 76);

        ctx.font = "400 13px 'Plus Jakarta Sans', Arial, sans-serif";
        const summaryLines = it.summary ? wrapCanvasText(ctx, it.summary, CW - 76) : [];

        const rowH = Math.max(44, itemTitleLines.length * 19 + summaryLines.length * 17 + 16);
        ensureSpace(rowH + 6);

        ctx.save();
        // Alternating soft card row
        drawRoundedRect(ctx, M, y, CW, rowH, 7);
        ctx.fillStyle = it.selected
          ? "rgba(201, 168, 106, 0.18)"
          : (itemIdx % 2 === 0 ? (isBond ? "rgba(255,255,255,0.74)" : "#ffffff") : (isBond ? "rgba(247,240,226,0.62)" : "#faf8f4"));
        ctx.fill();
        ctx.strokeStyle = it.selected ? "#b58d47" : "#e5d9c3";
        ctx.lineWidth = it.selected ? 1.5 : 1;
        ctx.stroke();

        // Crisp Printable Checkbox [ ] or [✓]
        const cbSize = 22;
        const cbX = M + 16;
        const cbY = y + Math.round((rowH - cbSize) / 2);
        drawRoundedRect(ctx, cbX, cbY, cbSize, cbSize, 4);
        ctx.fillStyle = it.selected ? "#171614" : "#ffffff";
        ctx.fill();
        ctx.strokeStyle = it.selected ? "#b58d47" : "#8c744c";
        ctx.lineWidth = 2;
        ctx.stroke();

        if (it.selected) {
          ctx.strokeStyle = "#ebd09c";
          ctx.lineWidth = 2.8;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.beginPath();
          ctx.moveTo(cbX + 5, cbY + 11.5);
          ctx.lineTo(cbX + 9.5, cbY + 16);
          ctx.lineTo(cbX + 17, cbY + 6.5);
          ctx.stroke();
        }

        // Item Title & Summary
        let ty = y + 22;
        ctx.fillStyle = "#181613";
        ctx.font = "700 14.5px 'Plus Jakarta Sans', Arial, sans-serif";
        itemTitleLines.forEach((ln) => {
          ctx.fillText(ln, M + 52, ty);
          ty += 19;
        });

        if (summaryLines.length) {
          ctx.fillStyle = "#524a3f";
          ctx.font = "400 13px 'Plus Jakarta Sans', Arial, sans-serif";
          summaryLines.forEach((ln) => {
            ctx.fillText(ln, M + 52, ty);
            ty += 17;
          });
        }
        ctx.restore();
        y += rowH + 5;
      });

      y += 14;
    });

    // ---- HOW TO PROCEED & OWNER SELECTION SIGN-OFF ----
    ctx.font = "400 13.5px 'Plus Jakarta Sans', Arial, sans-serif";
    const nextLines = wrapCanvasText(ctx, (prop.nextStepsNote || DEFAULT_NEXT_STEPS).trim(), CW - 36);
    const nextBoxH = nextLines.length * 19 + 46;
    const ownerSignBoxH = 260;

    ensureSpace(nextBoxH + ownerSignBoxH + 24);

    // Next Steps Gold-Bordered Box
    ctx.save();
    drawRoundedRect(ctx, M, y, CW, nextBoxH, 10);
    ctx.fillStyle = "#171614";
    ctx.fill();
    ctx.strokeStyle = "#c9a86a";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = "#e7cba0";
    ctx.font = "700 13px 'Plus Jakarta Sans', Arial, sans-serif";
    ctx.fillText("HOW TO RECEIVE YOUR CUSTOMISED QUOTATION", M + 18, y + 25);

    ctx.fillStyle = "#f2eee6";
    ctx.font = "400 13.5px 'Plus Jakarta Sans', Arial, sans-serif";
    let ny = y + 48;
    nextLines.forEach((ln) => {
      ctx.fillText(ln, M + 18, ny);
      ny += 19;
    });
    ctx.restore();
    y += nextBoxH + 16;

    // Owner Notes & Confirmation Box
    ctx.save();
    drawRoundedRect(ctx, M, y, CW, ownerSignBoxH, 10);
    ctx.fillStyle = isBond ? "rgba(255,255,255,0.82)" : "#faf8f3";
    ctx.fill();
    ctx.strokeStyle = "#b59562";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = "#8a6d3b";
    ctx.font = "700 12.5px 'Plus Jakarta Sans', Arial, sans-serif";
    ctx.fillText("OWNER CUSTOM REQUIREMENTS / SPECIAL NOTES", M + 18, y + 26);

    const ownerNotesText = (prop.ownerCustomNotes || "").trim();
    if (ownerNotesText) {
      ctx.fillStyle = "#1d1b18";
      ctx.font = "400 13.5px 'Plus Jakarta Sans', Arial, sans-serif";
      wrapCanvasText(ctx, ownerNotesText, CW - 36).slice(0, 3).forEach((ln, idx) => {
        ctx.fillText(ln, M + 18, y + 48 + idx * 22);
      });
    } else {
      ctx.strokeStyle = "#d2c2a4";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      for (let r = 0; r < 3; r += 1) {
        const ly = y + 54 + r * 26;
        ctx.beginPath();
        ctx.moveTo(M + 18, ly);
        ctx.lineTo(W - M - 18, ly);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // Divider inside confirmation box
    ctx.strokeStyle = "#dfd2bc";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(M + 18, y + 132);
    ctx.lineTo(W - M - 18, y + 132);
    ctx.stroke();

    // Left: Owner Sign-off  |  Right: MILA Consultant Sign-off
    const halfW = (CW - 56) / 2;
    const lx = M + 18;
    const rx = M + 38 + halfW;

    ctx.fillStyle = "#181613";
    ctx.font = "700 13px 'Plus Jakarta Sans', Arial, sans-serif";
    ctx.fillText("CLIENT / OWNER CONFIRMATION", lx, y + 156);
    ctx.fillText("PREPARED BY MILA HOSPITALITY CONSULTANT", rx, y + 156);

    ctx.fillStyle = "#524a3f";
    ctx.font = "500 12.5px 'Plus Jakarta Sans', Arial, sans-serif";
    ctx.fillText(`Owner Name: ${prop.ownerName || "_______________________________"}`, lx, y + 182);
    ctx.fillText(`Venture / City: ${[prop.propertyName, prop.city].filter(Boolean).join(", ") || "____________________________"}`, lx, y + 206);
    ctx.fillText("Signature & Date: __________________________", lx, y + 236);

    if (sigImg) {
      ctx.drawImage(sigImg, rx, y + 162, 145, 50);
    }
    ctx.fillStyle = "#181613";
    ctx.font = "700 13px 'Plus Jakarta Sans', Arial, sans-serif";
    ctx.fillText(biz.signatoryName || "Authorized Signatory", rx, y + 224);
    ctx.fillStyle = "#6e5c42";
    ctx.font = "500 12px 'Plus Jakarta Sans', Arial, sans-serif";
    ctx.fillText(`${biz.phone || "+91 91879 42421"}  •  ${biz.email || "info@milahospitalityconsultant.in"}`, rx, y + 242);
    ctx.restore();

    // ---- PAGE NUMBERS & FOOTER ON EVERY PAGE ----
    const totalPages = canvases.length;
    canvases.forEach((pgCanvas, idx) => {
      const pctx = pgCanvas.getContext("2d");
      const fy = H - (isBond ? 66 : 52);
      pctx.save();
      pctx.strokeStyle = "#d5be93";
      pctx.lineWidth = 1;
      pctx.beginPath();
      pctx.moveTo(M, fy - 18);
      pctx.lineTo(W - M, fy - 18);
      pctx.stroke();

      pctx.fillStyle = "#7a684c";
      pctx.font = "600 11.5px 'Plus Jakarta Sans', Arial, sans-serif";
      pctx.fillText(
        `${biz.name || "MILA Hospitality Consultant"}  •  Your Vision. Our Expertise. Your Success.  •  ${biz.website || "milahospitalityconsultant.in"}`,
        M,
        fy
      );
      pctx.textAlign = "right";
      pctx.fillStyle = "#5a4d3b";
      pctx.font = "700 12px 'Plus Jakarta Sans', Arial, sans-serif";
      pctx.fillText(`Page ${idx + 1} of ${totalPages}`, W - M, fy);
      pctx.textAlign = "left";
      pctx.restore();
    });

    const pages = canvases.map((c) => ({
      width: c.width,
      height: c.height,
      bytes: canvasToJpegBytes(c)
    }));
    return buildMultiPagePdfFromJpegs(pages);
  }

  function buildShareMessage(prop, biz) {
    const stats = countStats(prop);
    const greet = prop.ownerName ? `Dear ${prop.ownerName},` : "Dear Hospitality Partner,";
    const venue = prop.propertyName ? ` for *${prop.propertyName}*` : "";
    return (
      `${greet}\n\n` +
      `Greetings from *${biz.name || "MILA Hospitality Consultant"}*.\n\n` +
      `Please find attached our *Hospitality Service Selection Proposal (${prop.proposalNumber})*${venue} covering *${stats.includedCategories} service divisions (${stats.totalItems} consultancy & staffing services)*.\n\n` +
      `Kindly review the checklist and tick the services you require (or reply with the section numbers). Based on your selection, we will prepare a customised commercial quotation tailored specifically to your project.\n\n` +
      `Warm regards,\n*${biz.name || "MILA Hospitality Consultant"}*\n` +
      `WhatsApp / Call: ${biz.phone || "+91 91879 42421"}\n` +
      `Email: ${biz.email || "info@milahospitalityconsultant.in"}\n` +
      `Web: ${biz.website || "milahospitalityconsultant.in"}`
    );
  }

  function createProposalController(container, options) {
    const opts = options || {};
    const notify = typeof opts.showToast === "function" ? opts.showToast : () => {};
    const defaultLogoPath = opts.defaultLogoPath || "./icon-192.png";

    const state = {
      view: "sheet",
      cleanPreview: false,
      search: "",
      business: Object.assign({}, DEFAULT_BUSINESS, loadJson(STORAGE_KEYS.BUSINESS, {})),
      records: loadJson(STORAGE_KEYS.PROPOSALS, []),
      seq: Number(loadJson(STORAGE_KEYS.SEQ, 1)) || 1,
      draft: null
    };

    function nextProposalNumber() {
      const yr = new Date().getFullYear();
      return `MILA-PROP-${yr}-${String(state.seq).padStart(4, "0")}`;
    }

    function createBlankDraft(presetKeys) {
      return {
        id: null,
        proposalNumber: nextProposalNumber(),
        date: todayIso(),
        documentTitle: "HOSPITALITY CONSULTANCY SERVICE SELECTION PROPOSAL",
        subtitle: "Select the services required for your venture — we will prepare a tailored quotation accordingly",
        ownerName: "",
        propertyName: "",
        venueType: "",
        city: "",
        ownerPhone: "",
        ownerEmail: "",
        targetLaunch: "",
        seatingScale: "",
        introNote: DEFAULT_INTRO_NOTE,
        nextStepsNote: DEFAULT_NEXT_STEPS,
        ownerCustomNotes: "",
        categories: cloneCategories(presetKeys)
      };
    }

    function logoSrc() {
      return (state.business && state.business.logoDataUrl) || defaultLogoPath;
    }

    function persistDraft() {
      saveJson(STORAGE_KEYS.ACTIVE_DRAFT, state.draft);
    }

    function persistBusiness() {
      saveJson(STORAGE_KEYS.BUSINESS, state.business);
    }

    function saveCurrentRecord() {
      const d = state.draft;
      if (!d) return null;
      const now = new Date().toISOString();
      const copy = JSON.parse(JSON.stringify(d));
      if (!copy.id) {
        copy.id = uid();
        copy.createdAt = now;
        state.seq += 1;
        saveJson(STORAGE_KEYS.SEQ, state.seq);
      }
      copy.updatedAt = now;
      const idx = state.records.findIndex((r) => r.id === copy.id);
      if (idx >= 0) state.records[idx] = copy;
      else state.records.unshift(copy);
      saveJson(STORAGE_KEYS.PROPOSALS, state.records);
      state.draft = JSON.parse(JSON.stringify(copy));
      persistDraft();
      notify(`Saved Service Proposal ${copy.proposalNumber}`);
      return copy;
    }

    function deleteRecordById(recId, recNum) {
      if (!window.confirm(`Delete saved proposal ${recNum || ""}?`)) return;
      state.records = state.records.filter((r) => r.id !== recId);
      saveJson(STORAGE_KEYS.PROPOSALS, state.records);
      if (state.draft && state.draft.id === recId) {
        state.draft = createBlankDraft();
        persistDraft();
      }
      notify(`Deleted proposal ${recNum || ""}`);
      render();
    }

    function convertSelectedToQuotation() {
      const d = state.draft;
      if (!d) return;
      const selectedItems = [];
      (d.categories || []).forEach((cat) => {
        if (cat.included === false) return;
        (cat.items || []).forEach((it) => {
          if (it.selected) {
            selectedItems.push({
              id: "item_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6),
              title: `${it.code ? it.code + " " : ""}${it.title} (${cat.title})`,
              description: it.summary || "",
              sac: cat.key === "recruitment_talent" ? "998511" : (cat.key === "hospitality_training" ? "999293" : "998311"),
              qty: 1,
              rate: 0
            });
          }
        });
      });

      if (!selectedItems.length) {
        notify("First tick at least one service checkbox that the owner selected, then tap Create Quotation.");
        return;
      }

      const existingQuoteDraft = loadJson(STORAGE_KEYS.ACTIVE_QUOTE_DRAFT, null) || {};
      const yr = new Date().getFullYear();
      const qSeq = Number(loadJson("mila_quotation_seq_v1", 1)) || 1;
      const nextQuoteDraft = Object.assign({}, existingQuoteDraft, {
        id: null,
        docType: "PROPOSAL_QUOTE",
        invoiceNumber: `MILA-QT-${yr}-${String(qSeq).padStart(4, "0")}`,
        date: todayIso(),
        status: "DRAFT",
        currency: existingQuoteDraft.currency || "INR",
        clientName: d.ownerName || existingQuoteDraft.clientName || "",
        clientCompany: d.propertyName || existingQuoteDraft.clientCompany || "",
        clientPhone: d.ownerPhone || existingQuoteDraft.clientPhone || "",
        clientEmail: d.ownerEmail || existingQuoteDraft.clientEmail || "",
        clientAddress: d.city || existingQuoteDraft.clientAddress || "",
        projectTitle: `CUSTOM HOSPITALITY CONSULTANCY QUOTATION — ${d.propertyName || d.venueType || "Selected Scope"}`,
        notes: `Prepared based on owner service selection from Proposal ${d.proposalNumber} (${selectedItems.length} selected services).`,
        items: selectedItems
      });

      saveJson(STORAGE_KEYS.ACTIVE_QUOTE_DRAFT, nextQuoteDraft);
      notify(`Created Quotation draft with ${selectedItems.length} selected services!`);
      if (typeof opts.onOpenQuotation === "function") {
        opts.onOpenQuotation();
      }
    }

    async function downloadPdf(prop) {
      try {
        notify("Generating Service Selection Proposal A4 PDF...");
        const blob = await generateProposalPdfBlob(prop, state.business, defaultLogoPath);
        const fileName = safePdfFileName(prop);
        triggerBlobDownload(blob, fileName);
        notify(`Downloaded ${fileName}`);
      } catch (err) {
        notify("PDF download failed: " + (err && err.message ? err.message : "try again"));
      }
    }

    async function sharePdfWithClient(prop) {
      try {
        notify("Preparing Service Selection Proposal PDF to share...");
        const blob = await generateProposalPdfBlob(prop, state.business, defaultLogoPath);
        const fileName = safePdfFileName(prop);
        const file = new File([blob], fileName, { type: "application/pdf" });
        const text = buildShareMessage(prop, state.business);

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `${prop.proposalNumber} — MILA Service Selection Proposal`,
            text,
            files: [file]
          });
          notify("Proposal PDF shared!");
          return;
        }
        triggerBlobDownload(blob, fileName);
        const phoneDigits = String(prop.ownerPhone || "").replace(/[^0-9]/g, "");
        const waUrl = phoneDigits
          ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(text)}`
          : `https://wa.me/?text=${encodeURIComponent(text)}`;
        window.open(waUrl, "_blank", "noopener,noreferrer");
        notify(`PDF downloaded (${fileName}) & WhatsApp opened — attach the PDF!`);
      } catch (err) {
        if (err && err.name === "AbortError") return;
        notify("Share cancelled or unavailable — use Download PDF.");
      }
    }

    function shareWhatsApp(prop) {
      const text = buildShareMessage(prop, state.business);
      const phoneDigits = String(prop.ownerPhone || "").replace(/[^0-9]/g, "");
      const waUrl = phoneDigits
        ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(text)}`
        : `https://wa.me/?text=${encodeURIComponent(text)}`;
      window.open(waUrl, "_blank", "noopener,noreferrer");
    }

    function shareEmail(prop) {
      const subject = `Hospitality Service Selection Proposal (${prop.proposalNumber}) — ${state.business.name}`;
      const body = buildShareMessage(prop, state.business).replace(/\*/g, "");
      window.location.href = `mailto:${encodeURIComponent((prop.ownerEmail || "").trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }

    function applyPreset(preset) {
      if (!state.draft) state.draft = createBlankDraft();
      const set = new Set(preset.keys);
      state.draft.categories.forEach((cat) => {
        cat.included = set.has(cat.key);
      });
      persistDraft();
      render();
      notify(`Loaded: ${preset.label}`);
    }

    function clearAllTicks() {
      if (!state.draft) return;
      state.draft.categories.forEach((cat) => {
        (cat.items || []).forEach((it) => { it.selected = false; });
      });
      persistDraft();
      render();
      notify("Cleared all ticks — checkboxes are now blank for the owner to mark.");
    }

    function render() {
      clearNode(container);
      const wrap = el("div", { className: "mila-inv-root" });
      const stats = countStats(state.draft || { categories: [] });

      const topBar = el("div", { className: "mila-inv-bar" }, [
        el("div", { className: "mila-inv-bar-top" }, [
          el("div", {}, [
            el("div", { className: "mila-inv-kicker", text: "MILA Hospitality Pre-Quotation Proposal" }),
            el("h2", { className: "serif mila-inv-heading", text: "Owner Service Selection Proposal (PDF)" })
          ]),
          el("div", { className: "mila-inv-tabs" }, [
            el("button", {
              type: "button",
              className: "mila-inv-tab" + (state.view === "sheet" ? " active" : ""),
              text: "Proposal Checklist PDF",
              onClick: () => { state.view = "sheet"; render(); }
            }),
            el("button", {
              type: "button",
              className: "mila-inv-tab" + (state.view === "saved" ? " active" : ""),
              text: `Saved (${state.records.length})`,
              onClick: () => { state.view = "saved"; render(); }
            })
          ])
        ]),
        state.view === "sheet"
          ? el("div", { className: "mila-inv-actions" }, [
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-emerald",
                text: "Save Proposal",
                onClick: () => { saveCurrentRecord(); render(); }
              }),
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-gold",
                text: "Download PDF",
                onClick: () => downloadPdf(state.draft)
              }),
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-wa",
                text: "Share PDF to Owner",
                onClick: () => sharePdfWithClient(state.draft)
              }),
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-gold",
                text: stats.selectedItems > 0 ? `Create Quotation (${stats.selectedItems} Selected) →` : "Create Quotation from Selected →",
                onClick: convertSelectedToQuotation
              }),
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-outline" + (state.business.paperStyle !== "classic" ? " is-on" : ""),
                text: state.business.paperStyle !== "classic" ? "Paper: Bond Paper" : "Paper: Plain White",
                onClick: () => {
                  state.business.paperStyle = state.business.paperStyle !== "classic" ? "classic" : "bond";
                  persistBusiness();
                  render();
                }
              }),
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-outline" + (state.cleanPreview ? " is-on" : ""),
                text: state.cleanPreview ? "Edit Mode" : "Clean PDF View",
                onClick: () => { state.cleanPreview = !state.cleanPreview; render(); }
              }),
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-outline",
                text: "Clear All Ticks",
                onClick: clearAllTicks
              }),
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-outline",
                text: "WhatsApp Text",
                onClick: () => shareWhatsApp(state.draft)
              }),
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-outline",
                text: "Email",
                onClick: () => shareEmail(state.draft)
              }),
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-outline",
                text: "+ New Proposal",
                onClick: () => {
                  state.draft = createBlankDraft();
                  persistDraft();
                  state.cleanPreview = false;
                  render();
                  notify(`Started new Service Proposal ${state.draft.proposalNumber}`);
                }
              }),
              state.draft && state.draft.id
                ? el("button", {
                    type: "button",
                    className: "mila-inv-btn mila-inv-btn-danger",
                    text: "Delete",
                    onClick: () => deleteRecordById(state.draft.id, state.draft.proposalNumber)
                  })
                : null
            ])
          : null
      ]);

      wrap.appendChild(topBar);

      if (state.view === "sheet") renderSheet(wrap);
      else renderSavedList(wrap);

      container.appendChild(wrap);
    }

    function renderSheet(wrap) {
      if (!state.draft) state.draft = createBlankDraft();
      const d = state.draft;
      const b = state.business;
      const isBond = b.paperStyle !== "classic";
      const stats = countStats(d);

      if (!state.cleanPreview) {
        wrap.appendChild(
          el("div", { className: "mila-inv-hint" }, [
            el("span", {
              text: "No prices shown — send this clean Service Selection PDF to any hotel, bar, restaurant, or café owner so they can tick what they want. Once they reply, tick their choices here and tap 'Create Quotation from Selected'."
            }),
            el("strong", {
              text: `${stats.includedCategories}/${stats.totalCategories} Divisions  •  ${stats.totalItems} Services  •  ${stats.selectedItems} Ticked`
            })
          ])
        );

        // Quick Preset Strip
        wrap.appendChild(
          el("div", {
            className: "mila-inv-hint",
            style: "margin-top:8px;border:1px solid rgba(212,175,122,0.55);background:rgba(212,175,122,0.08);flex-wrap:wrap;gap:8px;"
          }, [
            el("span", { style: "font-weight:700;color:#d6bd96;", text: "QUICK OWNER PROPOSAL PACKS:" }),
            el("div", { style: "display:flex;flex-wrap:wrap;gap:8px;" }, PRESETS.map((p) =>
              el("button", {
                type: "button",
                className: "btn btn-gold btn-sm",
                text: p.label,
                onClick: () => applyPreset(p)
              })
            ))
          ])
        );

        // Per-Category Toggle Pills
        wrap.appendChild(
          el("div", { className: "mila-prop-catbar" }, [
            el("span", { className: "mila-prop-catbar-lbl", text: "INCLUDE IN PDF:" }),
            ...(d.categories || []).map((cat) =>
              el("button", {
                type: "button",
                className: "mila-prop-catpill" + (cat.included !== false ? " is-active" : ""),
                text: `${cat.included !== false ? "✓ " : "+ "}${cat.code}. ${cat.title}`,
                onClick: () => {
                  cat.included = cat.included === false;
                  persistDraft();
                  render();
                }
              })
            )
          ])
        );
      }

      // ---- EXECUTIVE PAPER SHEET ----
      const paper = el("article", {
        className: "mila-pdf-paper" + (isBond ? " paper-bond" : "") + (state.cleanPreview ? " preview-clean" : "")
      });

      if (!isBond) {
        paper.appendChild(el("div", { className: "mila-pdf-ribbon" }));
      } else {
        paper.appendChild(
          el("div", { className: "mila-bond-frame", "aria-hidden": "true" }, [
            el("span", { className: "mila-bond-corner tl" }),
            el("span", { className: "mila-bond-corner tr" }),
            el("span", { className: "mila-bond-corner bl" }),
            el("span", { className: "mila-bond-corner br" }),
            el("span", { className: "mila-bond-diamond top" }),
            el("span", { className: "mila-bond-diamond bottom" })
          ])
        );
        paper.appendChild(
          el("div", { className: "mila-bond-watermark", "aria-hidden": "true" }, [
            el("img", { src: logoSrc(), alt: "" }),
            el("span", { text: (b.name || "MILA HOSPITALITY CONSULTANT").toUpperCase() })
          ])
        );
      }

      const inner = el("div", { className: "mila-pdf-inner" });

      // Header Row
      inner.appendChild(
        el("div", { className: "mila-prop-header" }, [
          el("div", { className: "mila-prop-brand" }, [
            el("img", { className: "mila-prop-logo", src: logoSrc(), alt: "MILA Logo" }),
            el("div", {}, [
              el("div", { className: "mila-prop-bname serif", text: b.name || "MILA Hospitality Consultant" }),
              el("div", { className: "mila-prop-btag", text: b.tagline || "Luxury Hospitality Consultancy & Executive Recruitment" }),
              el("div", { className: "mila-prop-bcontact", text: [b.phone, b.email, b.website].filter(Boolean).join(" • ") })
            ])
          ]),
          el("div", { className: "mila-prop-badge" }, [
            el("div", { className: "mila-prop-badge-kicker", text: "CONSULTANCY PROPOSAL" }),
            el("div", { className: "mila-prop-badge-title serif", text: "SERVICE SELECTION LIST" }),
            el("div", { className: "mila-prop-badge-meta" }, [
              el("input", {
                className: "mila-prop-meta-in",
                type: "text",
                value: d.proposalNumber || "",
                onInput: (e) => { d.proposalNumber = e.target.value; persistDraft(); }
              }),
              el("input", {
                className: "mila-prop-meta-in",
                type: "date",
                value: d.date || todayIso(),
                onInput: (e) => { d.date = e.target.value; persistDraft(); }
              })
            ])
          ])
        ])
      );

      // Title & Subtitle
      inner.appendChild(
        el("div", { className: "mila-prop-titleblock" }, [
          el("input", {
            className: "mila-p-input mila-prop-title-in serif",
            type: "text",
            value: d.documentTitle || "",
            placeholder: "Proposal Document Heading",
            onInput: (e) => { d.documentTitle = e.target.value; persistDraft(); }
          }),
          el("input", {
            className: "mila-p-input mila-prop-sub-in",
            type: "text",
            value: d.subtitle || "",
            placeholder: "Subtitle for the venue owner",
            onInput: (e) => { d.subtitle = e.target.value; persistDraft(); }
          })
        ])
      );

      // Owner & Venture Details Box
      inner.appendChild(
        el("div", { className: "mila-prop-brief" }, [
          el("div", { className: "mila-prop-brief-head", text: "OWNER & VENTURE DETAILS (Optional — leave blank for a reusable master proposal PDF)" }),
          el("div", { className: "mila-prop-brief-grid" }, [
            briefField("Owner / Decision Maker", d.ownerName, "e.g., Mr. Arjun Mehta (or leave blank)", (v) => { d.ownerName = v; persistDraft(); }),
            briefField("Venture / Property Name", d.propertyName, "e.g., Velvet Lounge & Kitchen", (v) => { d.propertyName = v; persistDraft(); }),
            el("div", { className: "mila-prop-bfield" }, [
              el("label", { text: "Venue Type" }),
              el("select", {
                className: "mila-p-select",
                onChange: (e) => { d.venueType = e.target.value; persistDraft(); }
              }, VENUE_TYPE_OPTIONS.map((opt) =>
                el("option", { value: opt, text: opt || "— Any / Owner to specify —", selected: opt === (d.venueType || "") })
              ))
            ]),
            briefField("City / Location", d.city, "e.g., Bengaluru / Goa / Mumbai", (v) => { d.city = v; persistDraft(); }),
            briefField("Owner Phone / WhatsApp", d.ownerPhone, "e.g., +91 98xxx xxxxx", (v) => { d.ownerPhone = v; persistDraft(); }),
            briefField("Target Launch / Seating Scale", d.targetLaunch, "e.g., Q1 2027 • 120 Covers", (v) => { d.targetLaunch = v; persistDraft(); })
          ])
        ])
      );

      // Introductory Owner Note
      inner.appendChild(
        el("div", { className: "mila-prop-intro" }, [
          el("textarea", {
            className: "mila-p-textarea mila-prop-intro-ta",
            rows: 4,
            value: d.introNote || "",
            placeholder: "Message to the owner...",
            onInput: (e) => { d.introNote = e.target.value; persistDraft(); }
          })
        ])
      );

      // Service Categories & Checklists
      const visibleCategories = (d.categories || []).filter((c) => c.included !== false);
      if (!visibleCategories.length) {
        inner.appendChild(
          el("div", { className: "mila-inv-empty" }, [
            el("strong", { text: "No service divisions selected." }),
            el("p", { text: "Turn on at least one service division above using the category pills or Quick Owner Proposal Packs." })
          ])
        );
      } else {
        visibleCategories.forEach((cat) => {
          const catBox = el("section", { className: "mila-prop-cat" }, [
            el("div", { className: "mila-prop-cat-head" }, [
              el("span", { className: "mila-prop-cat-num", text: cat.code }),
              el("div", { className: "mila-prop-cat-titles" }, [
                el("input", {
                  className: "mila-prop-cat-title-in serif",
                  type: "text",
                  value: cat.title || "",
                  onInput: (e) => { cat.title = e.target.value; persistDraft(); }
                }),
                el("input", {
                  className: "mila-prop-cat-sub-in",
                  type: "text",
                  value: cat.subtitle || "",
                  onInput: (e) => { cat.subtitle = e.target.value; persistDraft(); }
                })
              ]),
              el("span", { className: "mila-prop-cat-count", text: `${(cat.items || []).length} ITEMS • TICK [ ]` })
            ])
          ]);

          const listWrap = el("div", { className: "mila-prop-items" });

          (cat.items || []).forEach((it, idx) => {
            const row = el("div", { className: "mila-prop-item" + (it.selected ? " is-selected" : "") }, [
              el("label", { className: "mila-prop-checkwrap", title: "Tick to mark owner selection" }, [
                el("input", {
                  type: "checkbox",
                  checked: Boolean(it.selected),
                  onChange: (e) => {
                    it.selected = e.target.checked;
                    persistDraft();
                    render();
                  }
                }),
                el("span", { className: "mila-prop-checkbox" })
              ]),
              el("div", { className: "mila-prop-item-body" }, [
                el("div", { className: "mila-prop-item-top" }, [
                  el("span", { className: "mila-prop-code", text: it.code || "" }),
                  el("input", {
                    className: "mila-p-input mila-prop-item-title",
                    type: "text",
                    value: it.title || "",
                    placeholder: "Service name",
                    onInput: (e) => { it.title = e.target.value; persistDraft(); }
                  })
                ]),
                el("input", {
                  className: "mila-p-input mila-prop-item-sum",
                  type: "text",
                  value: it.summary || "",
                  placeholder: "Short description of what this includes...",
                  onInput: (e) => { it.summary = e.target.value; persistDraft(); }
                })
              ]),
              !state.cleanPreview
                ? el("button", {
                    type: "button",
                    className: "mila-prop-delbtn editor-only",
                    title: "Remove service item",
                    text: "×",
                    onClick: () => {
                      cat.items.splice(idx, 1);
                      persistDraft();
                      render();
                    }
                  })
                : null
            ]);
            listWrap.appendChild(row);
          });

          if (!state.cleanPreview) {
            listWrap.appendChild(
              el("button", {
                type: "button",
                className: "mila-prop-addbtn editor-only",
                text: `+ Add Custom Service under ${cat.title}`,
                onClick: () => {
                  const nextNum = (cat.items || []).length + 1;
                  const prefix = parseInt(cat.code, 10) || 1;
                  cat.items.push({
                    id: uid(),
                    code: `${prefix}.${nextNum}`,
                    title: "Custom Hospitality Service",
                    summary: "Describe deliverable scope...",
                    selected: false
                  });
                  persistDraft();
                  render();
                }
              })
            );
          }

          catBox.appendChild(listWrap);
          inner.appendChild(catBox);
        });
      }

      // How to Proceed + Owner Notes Footer
      inner.appendChild(
        el("div", { className: "mila-prop-next" }, [
          el("div", { className: "mila-prop-next-title", text: "HOW TO RECEIVE YOUR CUSTOMISED QUOTATION" }),
          el("textarea", {
            className: "mila-prop-next-ta",
            rows: 4,
            value: d.nextStepsNote || DEFAULT_NEXT_STEPS,
            onInput: (e) => { d.nextStepsNote = e.target.value; persistDraft(); }
          })
        ])
      );

      inner.appendChild(
        el("div", { className: "mila-prop-signbox" }, [
          el("div", { className: "mila-prop-sign-lbl", text: "OWNER CUSTOM REQUIREMENTS / ADDITIONAL NOTES" }),
          el("textarea", {
            className: "mila-p-textarea mila-prop-notes-ta",
            rows: 3,
            value: d.ownerCustomNotes || "",
            placeholder: "Leave blank for owner to write notes on print, or type special requirements here...",
            onInput: (e) => { d.ownerCustomNotes = e.target.value; persistDraft(); }
          }),
          el("div", { className: "mila-prop-sign-grid" }, [
            el("div", { className: "mila-prop-sign-col" }, [
              el("strong", { text: "CLIENT / OWNER CONFIRMATION" }),
              el("div", { text: `Owner Name: ${d.ownerName || "_____________________________"}` }),
              el("div", { text: `Venture / City: ${[d.propertyName, d.city].filter(Boolean).join(", ") || "__________________________"}` }),
              el("div", { style: "margin-top:14px;", text: "Signature & Date: ________________________" })
            ]),
            el("div", { className: "mila-prop-sign-col" }, [
              el("strong", { text: "PREPARED BY MILA HOSPITALITY CONSULTANT" }),
              b.signatureDataUrl ? el("img", { src: b.signatureDataUrl, alt: "Signature", style: "max-height:46px;margin:4px 0;object-fit:contain;" }) : null,
              el("div", { text: b.signatoryName || "Authorized Signatory" }),
              el("div", { text: `${b.phone || "+91 91879 42421"} • ${b.email || "info@milahospitalityconsultant.in"}` })
            ])
          ])
        ])
      );

      paper.appendChild(inner);
      wrap.appendChild(paper);
    }

    function briefField(label, val, placeholder, onUpdate) {
      return el("div", { className: "mila-prop-bfield" }, [
        el("label", { text: label }),
        el("input", {
          className: "mila-p-input",
          type: "text",
          value: val || "",
          placeholder,
          onInput: (e) => onUpdate(e.target.value)
        })
      ]);
    }

    function renderSavedList(wrap) {
      const searchIn = el("input", {
        className: "mila-inv-search",
        type: "search",
        placeholder: "Search saved proposals by number, owner name, venue, or city...",
        value: state.search,
        onInput: (e) => { state.search = e.target.value; drawList(); }
      });
      wrap.appendChild(searchIn);

      const listHost = el("div", { className: "mila-inv-savedlist" });
      wrap.appendChild(listHost);

      function drawList() {
        clearNode(listHost);
        const q = (state.search || "").trim().toLowerCase();
        const filtered = (state.records || []).filter((r) => {
          if (!q) return true;
          return [r.proposalNumber, r.ownerName, r.propertyName, r.city, r.venueType]
            .filter(Boolean).join(" ").toLowerCase().includes(q);
        });

        if (!filtered.length) {
          listHost.appendChild(
            el("div", { className: "mila-inv-empty" }, [
              el("strong", { text: "No saved service proposals yet" }),
              el("p", { text: "Open the Proposal Checklist PDF tab, customize for an owner (or keep blank as a master pack), and tap Save Proposal." }),
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-gold",
                text: "Go to Proposal Checklist PDF",
                onClick: () => { state.view = "sheet"; render(); }
              })
            ])
          );
          return;
        }

        filtered.forEach((rec) => {
          const st = countStats(rec);
          listHost.appendChild(
            el("div", { className: "mila-inv-card" }, [
              el("div", { className: "mila-inv-card-top" }, [
                el("div", {}, [
                  el("div", { className: "mila-inv-num", text: `${rec.proposalNumber}  •  ${formatDisplayDate(rec.date)}` }),
                  el("div", { className: "mila-inv-client", text: rec.propertyName || rec.ownerName || "General Owner Service Checklist" }),
                  el("div", {
                    className: "mila-inv-sub",
                    text: [rec.ownerName, rec.venueType, rec.city, `${st.includedCategories} Divisions • ${st.totalItems} Services • ${st.selectedItems} Selected`].filter(Boolean).join(" • ")
                  })
                ]),
                el("div", { style: "display:flex;flex-wrap:wrap;gap:6px;" }, [
                  el("button", {
                    type: "button",
                    className: "mila-inv-btn mila-inv-btn-gold",
                    text: "Edit",
                    onClick: () => {
                      state.draft = JSON.parse(JSON.stringify(rec));
                      persistDraft();
                      state.view = "sheet";
                      render();
                    }
                  }),
                  el("button", {
                    type: "button",
                    className: "mila-inv-btn mila-inv-btn-outline",
                    text: "PDF",
                    onClick: () => downloadPdf(rec)
                  }),
                  el("button", {
                    type: "button",
                    className: "mila-inv-btn mila-inv-btn-wa",
                    text: "Share",
                    onClick: () => sharePdfWithClient(rec)
                  }),
                  el("button", {
                    type: "button",
                    className: "mila-inv-btn mila-inv-btn-danger",
                    text: "Delete",
                    onClick: () => deleteRecordById(rec.id, rec.proposalNumber)
                  })
                ])
              ])
            ])
          );
        });
      }

      drawList();
    }

    const active = loadJson(STORAGE_KEYS.ACTIVE_DRAFT, null);
    state.draft = active && Array.isArray(active.categories) && active.categories.length ? active : createBlankDraft();
    render();
  }

  window.MilaProposalStudio = {
    render: createProposalController,
    generateProposalPdfBlob,
    safePdfFileName
  };
})();
