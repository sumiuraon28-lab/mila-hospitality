(() => {
  "use strict";

  const STORAGE_KEYS = {
    BUSINESS: "mila_invoice_business_v1",
    CLIENTS: "mila_invoice_clients_v1",
    MOU_RECORDS: "mila_mou_records_v1",
    MOU_SEQ: "mila_mou_seq_v1",
    MOU_DRAFT: "mila_mou_active_draft_v1",
    FOUNDER_RECORDS: "mila_founder_records_v1",
    FOUNDER_SEQ: "mila_founder_seq_v1",
    FOUNDER_DRAFT: "mila_founder_active_draft_v1"
  };

  const DEFAULT_BUSINESS = {
    name: "MILA Hospitality Consultant",
    tagline: "Turnkey Hospitality Consultancy, Pre-Opening & Executive Recruitment",
    email: "info@milahospitalityconsultant.in",
    phone: "+91 91879 42421",
    website: "milahospitalityconsultant.in",
    address: "Bengaluru, Karnataka — Pan-India Hospitality Advisory",
    gstin: "",
    pan: "",
    udyamNumber: "",
    signatoryName: "Authorized Signatory",
    signatoryRole: "Founder & Managing Partner",
    logoDataUrl: "",
    signatureDataUrl: "",
    sealDataUrl: ""
  };

  const STATUS_OPTIONS = [
    { id: "DRAFT", label: "Draft" },
    { id: "SENT", label: "Sent for Review" },
    { id: "UNDER_REVIEW", label: "Under Review" },
    { id: "SIGNED", label: "Executed & Signed" },
    { id: "ARCHIVED", label: "Archived" }
  ];

  const MOU_BINDING_OPTIONS = [
    { id: "PARTIALLY_BINDING", label: "Partially Binding (Confidentiality, IP & Exclusivity Binding)" },
    { id: "NON_BINDING", label: "Non-Binding (Expression of Intent Pending Definitive Agreement)" },
    { id: "BINDING", label: "Legally Binding Memorandum of Understanding" }
  ];

  const ENTITY_TYPES = [
    "Proposed Private Limited Company",
    "Private Limited Company (Pvt. Ltd.)",
    "Limited Liability Partnership (LLP)",
    "Partnership Firm",
    "Hospitality Joint Venture"
  ];

  const MOU_PRESETS = [
    {
      id: "pre_opening",
      label: "Pre-Opening & Turnkey Advisory MOU",
      title: "MEMORANDUM OF UNDERSTANDING (MOU)",
      subtitle: "Turnkey Hospitality Pre-Opening & Advisory Collaboration",
      scopeSummary: "End-to-end hospitality advisory covering concept development, kitchen/bar flow, SOP manuals, vendor coordination, opening readiness, and launch supervision.",
      commercialTerms: "Consultancy fees, reimbursable site-visit travel, and payment milestones shall be finalized in the attached Commercial Quotation / Definitive Services Agreement.",
      validityMonths: "12 Months",
      clauses: [
        {
          title: "1. PURPOSE & BACKGROUND (RECITALS)",
          body: "This Memorandum of Understanding (\"MOU\") sets out the mutual understanding and framework of cooperation between the First Party (MILA Hospitality Consultant) and the Second Party for the proposed hospitality venture identified above. Both Parties desire to collaborate constructively toward planning, structuring, and executing the project in accordance with mutually agreed professional standards."
        },
        {
          title: "2. SCOPE OF COLLABORATION & DELIVERABLES",
          body: "The Parties intend to collaborate on the following core workstreams:\n• Concept positioning, space flow guidance, and operational blueprint.\n• Back-of-house (BOH) kitchen and bar layout coordination.\n• Departmental Standard Operating Procedures (SOPs), recipe/menu engineering, and costing matrices.\n• Pre-opening recruitment planning, training workshops, and soft-launch readiness audits.\nExact deliverables and sign-off schedules shall be detailed in the accompanying Quotation or Statement of Work (SOW)."
        },
        {
          title: "3. ROLES & RESPONSIBILITIES",
          body: "First Party (MILA Hospitality Consultant):\n• Provide qualified advisory leadership, structured documentation, and scheduled progress reviews.\n• Act professionally in the best commercial interest of the project.\n\nSecond Party (Client / Partner):\n• Provide timely site access, architectural drawings, statutory information, and management approvals.\n• Appoint a single authorized point of contact and honor agreed payment timelines."
        },
        {
          title: "4. COMMERCIAL UNDERSTANDING & PAYMENT MILESTONES",
          body: "All consultancy fees, retainers, out-of-pocket site travel, accommodation, and applicable statutory taxes (GST) shall be governed by the approved Commercial Quotation or Definitive Agreement signed between the Parties. No financial commitment beyond agreed written milestones shall bind either Party."
        },
        {
          title: "5. TERM, VALIDITY & RENEWAL",
          body: "This MOU shall commence on the Effective Date stated above and remain valid for the Validity Period specified herein, unless extended in writing by mutual consent or superseded earlier by a Definitive Agreement."
        },
        {
          title: "6. CONFIDENTIALITY & NON-DISCLOSURE",
          body: "Both Parties shall hold in strict confidence all proprietary information, business plans, pricing, financial projections, recipes, SOP manuals, client lists, and candidate profiles exchanged under this MOU. Neither Party shall disclose such information to any third party without prior written consent, except where required by law. This clause survives expiry or termination for three (3) years."
        },
        {
          title: "7. INTELLECTUAL PROPERTY RIGHTS",
          body: "Pre-existing methodologies, templates, training curricula, and proprietary frameworks of MILA Hospitality Consultant remain the exclusive property of MILA. Custom deliverables created specifically for the Second Party shall vest in or be licensed to the Second Party only upon full receipt of all agreed fees."
        },
        {
          title: "8. EXCLUSIVITY & NON-SOLICITATION",
          body: "During the Term and for twelve (12) months thereafter, neither Party shall directly solicit or poach the other Party's employees, key consultants, or introduced candidates without prior written consent and applicable placement fee settlement."
        },
        {
          title: "9. BINDING EFFECT",
          body: "Except for the Clauses relating to Confidentiality, Intellectual Property, Non-Solicitation, Dispute Resolution, and Governing Law — which are legally binding upon execution — this MOU records the good-faith intent of the Parties pending execution of a Definitive Agreement where required."
        },
        {
          title: "10. TERMINATION & NOTICE PERIOD",
          body: "Either Party may terminate this MOU by giving thirty (30) days' prior written notice to the other Party. Upon termination, the Second Party shall settle all fees and approved expenses accrued for work performed up to the effective date of termination, and both Parties shall return or destroy confidential materials upon request."
        },
        {
          title: "11. DISPUTE RESOLUTION & GOVERNING LAW",
          body: "This MOU shall be governed by the laws of India. Any dispute arising out of or in connection with this MOU shall first be addressed through amicable executive discussion within thirty (30) days, failing which it shall be referred to sole arbitration under the Arbitration and Conciliation Act, 1996, seated at Bengaluru, Karnataka. Courts in Bengaluru shall have exclusive jurisdiction."
        },
        {
          title: "12. GENERAL PROVISIONS & ENTIRE UNDERSTANDING",
          body: "No amendment to this MOU shall be valid unless made in writing and signed by authorized representatives of both Parties. This document represents the complete understanding between the Parties regarding its subject matter as of the Effective Date."
        }
      ]
    },
    {
      id: "cafe_bar_setup",
      label: "Restaurant, Café & Bar Setup MOU",
      title: "MEMORANDUM OF UNDERSTANDING (MOU)",
      subtitle: "Restaurant, Café, Bar & Mixology Program Setup",
      scopeSummary: "Turnkey concept creation, kitchen & speed-bar ergonomics, signature food & cocktail menu engineering, costing sheets, vendor sourcing, and opening team training.",
      commercialTerms: "Milestone-based turnkey fee payable per approved Quotation: booking mobilization, layout/menu sign-off, training phase, and pre-opening launch completion.",
      validityMonths: "9 Months",
      clauses: null
    },
    {
      id: "recruitment_mou",
      label: "Recruitment & Staffing Mandate MOU",
      title: "MEMORANDUM OF UNDERSTANDING (MOU)",
      subtitle: "Hospitality Executive Search & Manpower Supply",
      scopeSummary: "Sourcing, screening, trade-testing, and placement of leadership, culinary, bar, F&B service, and front-office hospitality professionals across India.",
      commercialTerms: "Placement fees, GST, replacement guarantee window (subject to agreed service terms), and settlement timelines shall match the approved Quotation / Staffing Agreement.",
      validityMonths: "12 Months",
      clauses: null
    },
    {
      id: "jv_alliance",
      label: "Strategic Alliance / Joint Venture MOU",
      title: "MEMORANDUM OF UNDERSTANDING (MOU)",
      subtitle: "Strategic Hospitality Alliance & Joint Collaboration",
      scopeSummary: "Joint exploration, brand co-development, market expansion, and shared operational excellence across targeted hospitality assets and regions.",
      commercialTerms: "Revenue-sharing, cost allocation, equity participation (if any), and capital schedules shall be finalized under a separate Definitive Joint Venture / Shareholder Agreement.",
      validityMonths: "18 Months",
      clauses: null
    }
  ];

  const FOUNDER_PRESETS = [
    {
      id: "two_60_40",
      label: "2 Founders (60% / 40%)",
      entityType: "Proposed Private Limited Company",
      vestingPeriod: "4 Years",
      cliffPeriod: "1 Year",
      lockInPeriod: "2 Years",
      founders: [
        { name: "Founder Name", role: "Founder & Managing Director", email: "", phone: "", capitalInr: "6,00,000", equityPct: "60", vesting: "4 Years (1-Yr Cliff)" },
        { name: "Co-Founder Name", role: "Co-Founder & Director — Operations", email: "", phone: "", capitalInr: "4,00,000", equityPct: "40", vesting: "4 Years (1-Yr Cliff)" }
      ]
    },
    {
      id: "two_50_50",
      label: "Equal Co-Founders (50% / 50%)",
      entityType: "Limited Liability Partnership (LLP)",
      vestingPeriod: "4 Years",
      cliffPeriod: "1 Year",
      lockInPeriod: "2 Years",
      founders: [
        { name: "Founder 1 Name", role: "Co-Founder & Designated Partner", email: "", phone: "", capitalInr: "5,00,000", equityPct: "50", vesting: "4 Years (1-Yr Cliff)" },
        { name: "Founder 2 Name", role: "Co-Founder & Designated Partner", email: "", phone: "", capitalInr: "5,00,000", equityPct: "50", vesting: "4 Years (1-Yr Cliff)" }
      ]
    },
    {
      id: "three_50_30_20",
      label: "3 Founders (50% / 30% / 20%)",
      entityType: "Private Limited Company (Pvt. Ltd.)",
      vestingPeriod: "4 Years",
      cliffPeriod: "1 Year",
      lockInPeriod: "3 Years",
      founders: [
        { name: "Founder 1 Name", role: "Founder & CEO", email: "", phone: "", capitalInr: "5,00,000", equityPct: "50", vesting: "4 Years (1-Yr Cliff)" },
        { name: "Founder 2 Name", role: "Co-Founder & COO", email: "", phone: "", capitalInr: "3,00,000", equityPct: "30", vesting: "4 Years (1-Yr Cliff)" },
        { name: "Founder 3 Name", role: "Co-Founder & Head of Strategy", email: "", phone: "", capitalInr: "2,00,000", equityPct: "20", vesting: "4 Years (1-Yr Cliff)" }
      ]
    }
  ];

  const DEFAULT_FOUNDER_CLAUSES = [
    {
      title: "1. VENTURE PURPOSE, NAME & BUSINESS SCOPE",
      body: "The Founders enter into this Founders' Agreement (\"Agreement\") to establish, govern, and grow the hospitality venture identified above (the \"Company\"), engaged in hospitality consultancy, pre-opening advisory, F&B/bar development, training, recruitment, and allied business activities across India and internationally."
    },
    {
      title: "2. EQUITY OWNERSHIP, CAP TABLE & CAPITAL CONTRIBUTION",
      body: "Each Founder shall hold the Equity Ownership Percentage and contribute the Initial Capital specified in the Founders & Equity Cap-Table Schedule above. Any subsequent capital infusion, external investment, or ESOP pool creation shall be approved in writing as a Reserved Matter, and dilution (if any) shall apply proportionately across all Founders unless unanimously agreed otherwise."
    },
    {
      title: "3. ROLES, DUTIES, TIME COMMITMENT & COMPENSATION",
      body: "Each Founder shall faithfully discharge the role and responsibilities assigned above and devote requisite time, skill, and diligence to the Company's growth. Founder salaries, drawings, or consulting retainers shall only be payable once approved by the Board / Founders in line with Company cash flows and profitability."
    },
    {
      title: "4. VESTING SCHEDULE, CLIFF & LEAVER BUYBACK",
      body: "Unless expressly exempted in writing, each Founder's equity shall vest over the Vesting Period stated above subject to the Cliff Period (0% vests prior to completing the Cliff; 25% vests upon Cliff completion; remaining balance vests monthly/quarterly pro rata). If a Founder exits before full vesting:\n• Good Leaver (death, permanent disability, or mutual written exit): May retain vested shares or sell them back at Fair Market Value determined by an independent Chartered Accountant.\n• Bad Leaver (fraud, gross misconduct, willful breach, or unapproved competition): Unvested shares are forfeited immediately, and the Company / remaining Founders hold a call option to purchase vested shares at face value or discounted valuation per law."
    },
    {
      title: "5. DECISION-MAKING, VOTING & RESERVED MATTERS",
      body: "Day-to-day operational decisions shall be taken by the designated Managing Founder / CEO in line with approved budgets. The following Reserved Matters require unanimous written consent of all active Founders:\n• Issuance of new equity, admission of a new partner/investor, or debt above mutually agreed thresholds.\n• Sale, assignment, or licensing of core brand IP, trademarks, or domain names.\n• Amendment of profit-sharing ratios, Founder compensation, or Company dissolution/merger."
    },
    {
      title: "6. PROFIT DISTRIBUTION, REINVESTMENT & ACCOUNTS",
      body: "Proper books of accounts, bank records, GST/tax filings, and statutory registers shall be maintained transparently and made open for inspection by every Founder. Net distributable profits (after taxes, statutory reserves, and working capital) shall be allocated in proportion to vested equity ownership, subject to written approval."
    },
    {
      title: "7. INTELLECTUAL PROPERTY ASSIGNMENT",
      body: "All brands, logos, trademarks, SOP manuals, menu/cocktail recipes, software code, client databases, websites, mobile applications, designs, and creative assets developed for or related to the Company (whether before or after the Effective Date) are irrevocably assigned to the Company. Each Founder agrees to sign any additional filings needed to record the Company's sole ownership."
    },
    {
      title: "8. CONFIDENTIALITY & NON-DISCLOSURE",
      body: "Every Founder shall protect and keep confidential all non-public financial data, business strategies, pricing, vendor lists, client briefs, recipes, talent databases, and trade secrets. This obligation continues during association with the Company and for five (5) years following any exit."
    },
    {
      title: "9. NON-COMPETE & NON-SOLICITATION",
      body: "While holding equity or office in the Company (and for twenty-four (24) months post-exit, to the extent enforceable under Indian law), no Founder shall establish, assist, or divert opportunities to a directly competing venture, nor solicit clients, employees, consultants, or candidates away from the Company."
    },
    {
      title: "10. LOCK-IN, SHARE TRANSFER & RIGHT OF FIRST REFUSAL (ROFR)",
      body: "No Founder may transfer, pledge, or encumber their equity during the Lock-In Period without unanimous written consent. Thereafter, any Founder wishing to sell equity must first offer it in writing to existing Founders (Right of First Refusal) at the same bona fide price and terms for thirty (30) days before approaching any external buyer."
    },
    {
      title: "11. DEADLOCK, DISPUTE RESOLUTION & EXIT",
      body: "In case of a material deadlock or dispute, Founders shall negotiate in good faith for thirty (30) days, followed by mediation if desired. Unresolved disputes shall be referred to binding sole arbitration under the Arbitration and Conciliation Act, 1996, seated at Bengaluru, Karnataka, conducted in English."
    },
    {
      title: "12. GOVERNING LAW, AMENDMENT & LEGAL REVIEW",
      body: "This Agreement shall be governed by the laws of India (Companies Act, 2013 / LLP Act, 2008 / Indian Contract Act, 1872 as applicable), with exclusive jurisdiction of courts at Bengaluru, Karnataka. Amendments require written consent signed by all Founders. If any clause is held unenforceable, the remaining clauses continue in full force."
    }
  ];

  // ---------- Utilities ----------
  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === "className") node.className = v;
        else if (k === "text") node.textContent = String(v);
        else if (k === "value") node.value = v;
        else if (k === "checked") node.checked = Boolean(v);
        else if (k === "disabled") node.disabled = Boolean(v);
        else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
        else node.setAttribute(k, v === true ? "" : String(v));
      }
    }
    if (children) {
      (Array.isArray(children) ? children : [children]).forEach((c) => {
        if (c == null || c === false) return;
        node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
      });
    }
    return node;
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

  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  function formatDisplayDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso + (iso.length === 10 ? "T00:00:00" : ""));
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
  }

  function loadBusiness() {
    return Object.assign({}, DEFAULT_BUSINESS, loadJson(STORAGE_KEYS.BUSINESS, {}) || {});
  }

  function nextDocNumber(prefix, seqKey) {
    const seq = Number(loadJson(seqKey, 0) || 0) + 1;
    saveJson(seqKey, seq);
    const yr = new Date().getFullYear();
    return `MILA/${prefix}/${yr}/${String(seq).padStart(3, "0")}`;
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function statusLabel(id) {
    const found = STATUS_OPTIONS.find((s) => s.id === id);
    return found ? found.label : id || "Draft";
  }

  function bindingLabel(id) {
    const found = MOU_BINDING_OPTIONS.find((b) => b.id === id);
    return found ? found.label : MOU_BINDING_OPTIONS[0].label;
  }

  function parsePct(str) {
    const n = parseFloat(String(str || "0").replace(/[^0-9.\-]/g, ""));
    return Number.isFinite(n) ? n : 0;
  }

  function safeImageSrc(url) {
    const s = String(url || "").trim();
    if (!s) return "";
    if (s.startsWith("data:image/")) return s;
    if (s.startsWith("./") || s.startsWith("/") || /^https:\/\//i.test(s)) return s;
    return "";
  }

  function injectStylesOnce() {
    if (document.getElementById("mila-legal-studio-styles")) return;
    const style = document.createElement("style");
    style.id = "mila-legal-studio-styles";
    style.textContent = `
      .mls-wrap { display: flex; flex-direction: column; gap: 16px; }
      .mls-bar { background: linear-gradient(145deg, rgba(26,22,17,.96), rgba(14,12,10,.96)); border: 1px solid rgba(212,175,55,.28); border-radius: 16px; padding: 16px; display: flex; flex-direction: column; gap: 12px; }
      .mls-bar-top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; }
      .mls-kicker { font-size: 11px; text-transform: uppercase; letter-spacing: .16em; color: #d4af37; font-weight: 700; }
      .mls-title { margin: 2px 0 0; font-size: 22px; color: #f6efe3; }
      .mls-tabs { display: flex; gap: 8px; flex-wrap: wrap; }
      .mls-tab { padding: 8px 14px; border-radius: 999px; border: 1px solid rgba(212,175,55,.32); background: rgba(255,255,255,.04); color: #d8cdb8; font-weight: 600; font-size: 12px; cursor: pointer; }
      .mls-tab.active { background: #d4af37; color: #120f0a; border-color: #d4af37; }
      .mls-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
      .mls-btn { padding: 9px 14px; border-radius: 10px; border: 1px solid rgba(212,175,55,.35); background: rgba(255,255,255,.05); color: #f5efe3; font-size: 12px; font-weight: 700; cursor: pointer; }
      .mls-btn:hover { background: rgba(212,175,55,.16); }
      .mls-btn-gold { background: linear-gradient(135deg, #e7ca88, #c49b44); color: #110d08; border-color: #e7ca88; }
      .mls-btn-emerald { background: linear-gradient(135deg, #1d6f52, #144d39); color: #eefbf5; border-color: rgba(76,194,140,.45); }
      .mls-btn-wa { background: linear-gradient(135deg, #1d8a4b, #146335); color: #f2fff7; border-color: rgba(37,211,102,.45); }
      .mls-btn-danger { background: rgba(168,48,48,.22); color: #ffb3b3; border-color: rgba(220,88,88,.45); }
      .mls-presets { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding-top: 8px; border-top: 1px solid rgba(255,255,255,.08); }
      .mls-preset-lbl { font-size: 11px; color: #b8ac98; text-transform: uppercase; letter-spacing: .08em; font-weight: 700; }
      .mls-layout { display: grid; grid-template-columns: minmax(320px, 460px) minmax(0, 1fr); gap: 18px; align-items: start; }
      @media (max-width: 1120px) { .mls-layout { grid-template-columns: 1fr; } }
      .mls-panel { background: #14120f; border: 1px solid rgba(212,175,55,.22); border-radius: 14px; padding: 14px; display: flex; flex-direction: column; gap: 12px; }
      .mls-section { border: 1px solid rgba(255,255,255,.08); border-radius: 12px; padding: 12px; background: rgba(255,255,255,.02); display: flex; flex-direction: column; gap: 10px; }
      .mls-sec-title { font-size: 12px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: #e2c276; display: flex; justify-content: space-between; align-items: center; gap: 8px; }
      .mls-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
      @media (max-width: 600px) { .mls-grid-2 { grid-template-columns: 1fr; } }
      .mls-field { display: flex; flex-direction: column; gap: 4px; }
      .mls-field label { font-size: 11px; color: #bfb39e; font-weight: 600; }
      .mls-field input, .mls-field select, .mls-field textarea { width: 100%; background: #0c0b09; border: 1px solid rgba(212,175,55,.22); color: #f6efe3; border-radius: 8px; padding: 8px 10px; font-size: 13px; font-family: inherit; box-sizing: border-box; }
      .mls-field textarea { min-height: 76px; resize: vertical; line-height: 1.45; }
      .mls-card-row { border: 1px solid rgba(212,175,55,.18); background: rgba(0,0,0,.22); border-radius: 10px; padding: 10px; display: flex; flex-direction: column; gap: 8px; }
      .mls-equity-pill { padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; }
      .mls-equity-ok { background: rgba(34,197,94,.16); color: #86efac; border: 1px solid rgba(34,197,94,.38); }
      .mls-equity-warn { background: rgba(234,179,8,.18); color: #fde047; border: 1px solid rgba(234,179,8,.42); }
      .mls-saved-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 12px; }
      .mls-saved-card { background: #14120f; border: 1px solid rgba(212,175,55,.25); border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 8px; }

      /* Formal A4 Bond-Paper Preview */
      .mls-paper-scroll { width: 100%; overflow-x: auto; }
      .mls-paper { width: 100%; max-width: 820px; margin: 0 auto; background: #fffdf8; color: #191612; border: 1px solid #d9cbb0; border-radius: 6px; padding: 40px 44px; box-shadow: 0 18px 44px rgba(0,0,0,.45); font-family: Georgia, "Times New Roman", serif; line-height: 1.55; box-sizing: border-box; }
      .mls-paper-frame { border: 2px double #8a6d30; padding: 26px 28px; }
      .mls-paper-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; padding-bottom: 14px; border-bottom: 1.5px solid #8a6d30; margin-bottom: 18px; }
      .mls-paper-brand { display: flex; gap: 12px; align-items: center; }
      .mls-paper-logo { width: 54px; height: 54px; border-radius: 8px; object-fit: cover; border: 1px solid #b8984c; }
      .mls-paper-org { font-size: 18px; font-weight: 700; letter-spacing: .04em; color: #18130c; }
      .mls-paper-sub { font-size: 11px; color: #5c4f38; font-family: "Plus Jakarta Sans", sans-serif; }
      .mls-paper-meta { text-align: right; font-size: 11px; color: #3d3528; font-family: "Plus Jakarta Sans", sans-serif; line-height: 1.5; }
      .mls-paper-title { text-align: center; margin: 14px 0 6px; font-size: 22px; font-weight: 700; letter-spacing: .08em; color: #1c160c; }
      .mls-paper-subtitle { text-align: center; font-size: 13px; color: #6c5525; font-style: italic; margin-bottom: 16px; }
      .mls-paper-badge { display: inline-block; margin: 0 auto 14px; padding: 4px 12px; border: 1px solid #9d7e39; background: #faf3e2; color: #5d4614; font-family: "Plus Jakarta Sans", sans-serif; font-size: 10px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; border-radius: 999px; }
      .mls-parties { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin: 14px 0 18px; }
      .mls-party-box { border: 1px solid #d9cbb0; background: #fcf8ef; padding: 12px 14px; border-radius: 4px; font-family: "Plus Jakarta Sans", sans-serif; font-size: 11.5px; line-height: 1.5; }
      .mls-party-kicker { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: .08em; color: #7e6122; margin-bottom: 4px; }
      .mls-kpi-strip { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 14px 0 18px; }
      .mls-kpi { border: 1px solid #d9cbb0; background: #faf4e6; padding: 8px 10px; text-align: center; font-family: "Plus Jakarta Sans", sans-serif; }
      .mls-kpi-lbl { font-size: 9.5px; text-transform: uppercase; letter-spacing: .06em; color: #6d5b3b; font-weight: 700; }
      .mls-kpi-val { font-size: 12.5px; font-weight: 800; color: #1a140b; margin-top: 2px; }
      .mls-table { width: 100%; border-collapse: collapse; margin: 12px 0 18px; font-family: "Plus Jakarta Sans", sans-serif; font-size: 11px; }
      .mls-table th { background: #1e1912; color: #ecd08b; text-align: left; padding: 8px 9px; font-size: 10px; letter-spacing: .05em; text-transform: uppercase; border: 1px solid #1e1912; }
      .mls-table td { padding: 8px 9px; border: 1px solid #d5c6a8; vertical-align: top; color: #1f1a13; }
      .mls-clause { margin-bottom: 13px; break-inside: avoid; }
      .mls-clause h4 { margin: 0 0 4px; font-size: 12px; font-weight: 700; letter-spacing: .04em; color: #1d160b; text-transform: uppercase; border-bottom: 1px solid #e6dac2; padding-bottom: 2px; }
      .mls-clause p { margin: 0; font-size: 12px; color: #241f18; white-space: pre-line; text-align: justify; }
      .mls-note { margin: 14px 0; padding: 9px 12px; border-left: 3px solid #9e7b2f; background: #fbf4e2; font-family: "Plus Jakarta Sans", sans-serif; font-size: 10.5px; color: #4f4128; }
      .mls-sig-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 18px; margin-top: 22px; break-inside: avoid; }
      .mls-sig-box { border-top: 1px solid #2b2419; padding-top: 8px; margin-top: 38px; font-family: "Plus Jakarta Sans", sans-serif; font-size: 11px; line-height: 1.45; }
      .mls-sig-box.has-img { margin-top: 6px; border-top: none; }
      .mls-sig-img { max-height: 52px; max-width: 170px; display: block; margin-bottom: 4px; object-fit: contain; }
      .mls-sig-line { border-top: 1px solid #2b2419; padding-top: 6px; }
      .mls-seal-wrap { display: flex; justify-content: flex-end; margin-top: 14px; }
      .mls-seal-badge { border: 2px solid #15306b; color: #15306b; border-radius: 999px; width: 92px; height: 92px; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; font-family: "Plus Jakarta Sans", sans-serif; font-size: 8px; font-weight: 800; letter-spacing: .06em; padding: 6px; opacity: .88; }
      .mls-witness-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-top: 24px; padding-top: 12px; border-top: 1px dashed #c8b896; font-family: "Plus Jakarta Sans", sans-serif; font-size: 11px; break-inside: avoid; }
      @media print {
        body * { visibility: hidden !important; }
        .mls-paper-print-target, .mls-paper-print-target * { visibility: visible !important; }
        .mls-paper-print-target { position: fixed !important; left: 0 !important; top: 0 !important; width: 100% !important; max-width: none !important; margin: 0 !important; padding: 14mm !important; border: none !important; box-shadow: none !important; background: #fff !important; }
        .mls-paper-frame { padding: 16px 20px !important; }
        @page { size: A4; margin: 8mm; }
      }
    `;
    document.head.appendChild(style);
  }

  function createMouDraft(biz, presetId) {
    const preset = MOU_PRESETS.find((p) => p.id === presetId) || MOU_PRESETS[0];
    const baseClauses = MOU_PRESETS[0].clauses;
    return {
      id: "mou_" + Date.now(),
      docNumber: nextDocNumber("MOU", STORAGE_KEYS.MOU_SEQ),
      effectiveDate: todayIso(),
      place: "Bengaluru, Karnataka",
      validityPeriod: preset.validityMonths || "12 Months",
      status: "DRAFT",
      bindingMode: "PARTIALLY_BINDING",
      title: preset.title,
      subtitle: preset.subtitle,
      projectTitle: "Proposed Hospitality Venture",
      projectLocation: "Bengaluru, Karnataka",
      firstPartyName: biz.name || "MILA Hospitality Consultant",
      firstPartyAddress: biz.address || "Bengaluru, Karnataka — India",
      firstPartySignatory: biz.signatoryName || "Authorized Signatory",
      firstPartyRole: biz.signatoryRole || "Founder & Managing Partner",
      firstPartyContact: [biz.phone, biz.email].filter(Boolean).join(" • "),
      secondPartyName: "",
      secondPartyAddress: "",
      secondPartySignatory: "",
      secondPartyRole: "Owner / Director / Authorized Signatory",
      secondPartyContact: "",
      secondPartyPhone: "",
      scopeSummary: preset.scopeSummary,
      commercialTerms: preset.commercialTerms,
      witness1Name: "",
      witness2Name: "",
      clauses: deepClone(preset.clauses || baseClauses),
      updatedAt: Date.now()
    };
  }

  function createFounderDraft(biz, presetId) {
    const preset = FOUNDER_PRESETS.find((p) => p.id === presetId) || FOUNDER_PRESETS[0];
    const founders = deepClone(preset.founders);
    if (founders[0] && biz.signatoryName && biz.signatoryName !== "Authorized Signatory") {
      founders[0].name = biz.signatoryName;
    }
    if (founders[0] && biz.email) {
      founders[0].email = biz.email;
    }
    if (founders[0] && biz.phone) {
      founders[0].phone = biz.phone;
    }
    return {
      id: "fnd_" + Date.now(),
      docNumber: nextDocNumber("FND", STORAGE_KEYS.FOUNDER_SEQ),
      effectiveDate: todayIso(),
      place: "Bengaluru, Karnataka",
      status: "DRAFT",
      title: "FOUNDERS' AGREEMENT",
      subtitle: "Equity Ownership, Vesting, Governance & IP Protection Deed",
      companyName: biz.name || "MILA Hospitality Consultant",
      entityType: preset.entityType,
      registeredCity: "Bengaluru, Karnataka, India",
      vestingPeriod: preset.vestingPeriod,
      cliffPeriod: preset.cliffPeriod,
      lockInPeriod: preset.lockInPeriod,
      arbitrationSeat: "Bengaluru, Karnataka",
      founders,
      witness1Name: "",
      witness2Name: "",
      clauses: deepClone(DEFAULT_FOUNDER_CLAUSES),
      updatedAt: Date.now()
    };
  }

  function renderStudio(container, options) {
    injectStylesOnce();
    const opts = options || {};
    const mode = opts.mode === "founder" ? "founder" : "mou";
    const isFounder = mode === "founder";
    const showToast = typeof opts.showToast === "function" ? opts.showToast : () => {};
    const defaultLogoPath = opts.defaultLogoPath || "./icon-192.png";
    const biz = loadBusiness();

    const recordsKey = isFounder ? STORAGE_KEYS.FOUNDER_RECORDS : STORAGE_KEYS.MOU_RECORDS;
    const draftKey = isFounder ? STORAGE_KEYS.FOUNDER_DRAFT : STORAGE_KEYS.MOU_DRAFT;

    const state = {
      view: "sheet", // sheet | saved
      records: Array.isArray(loadJson(recordsKey, [])) ? loadJson(recordsKey, []) : [],
      draft: loadJson(draftKey, null) || (isFounder ? createFounderDraft(biz) : createMouDraft(biz))
    };

    const persistDraft = () => {
      state.draft.updatedAt = Date.now();
      saveJson(draftKey, state.draft);
    };

    const saveCurrentRecord = () => {
      persistDraft();
      const rec = deepClone(state.draft);
      const idx = state.records.findIndex((r) => r.id === rec.id);
      if (idx >= 0) state.records[idx] = rec;
      else state.records.unshift(rec);
      saveJson(recordsKey, state.records);
      showToast(`Saved ${rec.docNumber} to ${isFounder ? "Founder Agreements" : "MOUs"}!`);
      render();
    };

    const buildPlainSummary = (d) => {
      if (isFounder) {
        const capLines = (d.founders || []).map((f, i) => `  ${i + 1}. ${f.name || "Founder"} — ${f.role || ""} (${f.equityPct || 0}% | ₹${f.capitalInr || "0"})`);
        return [
          `*${d.title}*`,
          `Ref: ${d.docNumber} | Date: ${formatDisplayDate(d.effectiveDate)}`,
          `Venture: ${d.companyName} (${d.entityType})`,
          `Vesting: ${d.vestingPeriod} • Cliff: ${d.cliffPeriod} • Lock-In: ${d.lockInPeriod}`,
          "",
          "*Founders & Equity Schedule:*",
          ...capLines,
          "",
          `Seat of Arbitration: ${d.arbitrationSeat || "Bengaluru, Karnataka"}`,
          `Status: ${statusLabel(d.status)}`
        ].join("\n");
      }
      return [
        `*${d.title}*`,
        `${d.subtitle || ""}`,
        `Ref: ${d.docNumber} | Date: ${formatDisplayDate(d.effectiveDate)}`,
        `Project: ${d.projectTitle || "—"} (${d.projectLocation || "—"})`,
        `First Party: ${d.firstPartyName} (${d.firstPartySignatory})`,
        `Second Party: ${d.secondPartyName || "—"} (${d.secondPartySignatory || "—"})`,
        `Validity: ${d.validityPeriod || "12 Months"} | Binding: ${bindingLabel(d.bindingMode)}`,
        "",
        `Scope: ${d.scopeSummary || ""}`,
        `Contact: ${biz.phone} | ${biz.email}`
      ].join("\n");
    };

    const buildKnownClients = () => {
      const list = [];
      const seen = new Set();
      const push = (name, contact, phone, addr) => {
        const k = String(name || "").trim().toLowerCase();
        if (!k || seen.has(k)) return;
        seen.add(k);
        list.push({ name: String(name).trim(), contact: contact || "", phone: phone || "", addr: addr || "" });
      };
      const localClients = loadJson(STORAGE_KEYS.CLIENTS, []);
      if (Array.isArray(localClients)) {
        localClients.forEach((c) => push(c.company || c.name, c.name || "", c.phone || "", c.address || ""));
      }
      if (Array.isArray(opts.adminClients)) {
        opts.adminClients.forEach((c) => push(c.company_name || c.full_name, c.full_name || "", c.mobile_number || "", c.city || ""));
      }
      if (Array.isArray(opts.adminEnquiries)) {
        opts.adminEnquiries.forEach((e) => push(e.company_name || e.contact_name, e.contact_name || "", e.contact_phone || "", e.city || ""));
      }
      return list.slice(0, 30);
    };

    const renderPreviewPaper = (d) => {
      const logoSrc = safeImageSrc(biz.logoDataUrl) || defaultLogoPath;
      const sigSrc = safeImageSrc(biz.signatureDataUrl);
      const sealSrc = safeImageSrc(biz.sealDataUrl);

      const header = el("div", { className: "mls-paper-head" }, [
        el("div", { className: "mls-paper-brand" }, [
          logoSrc ? el("img", { src: logoSrc, alt: "MILA Logo", className: "mls-paper-logo" }) : null,
          el("div", {}, [
            el("div", { className: "mls-paper-org", text: isFounder ? (d.companyName || biz.name) : (d.firstPartyName || biz.name) }),
            el("div", { className: "mls-paper-sub", text: isFounder ? (d.entityType || "Hospitality Venture") : (biz.tagline || "") }),
            el("div", { className: "mls-paper-sub", text: [biz.phone, biz.email, biz.website].filter(Boolean).join(" • ") })
          ])
        ]),
        el("div", { className: "mls-paper-meta" }, [
          el("div", { text: `Ref: ${d.docNumber}` }),
          el("div", { text: `Date: ${formatDisplayDate(d.effectiveDate)}` }),
          el("div", { text: `Place: ${d.place || "Bengaluru, Karnataka"}` }),
          el("div", { text: `Status: ${statusLabel(d.status)}` })
        ])
      ]);

      let bodyContent = [];
      if (isFounder) {
        const totalPct = (d.founders || []).reduce((acc, f) => acc + parsePct(f.equityPct), 0);
        bodyContent = [
          el("div", { style: "text-align:center;" }, [
            el("h1", { className: "mls-paper-title", text: d.title || "FOUNDERS' AGREEMENT" }),
            el("div", { className: "mls-paper-subtitle", text: d.subtitle || "" }),
            el("div", { className: "mls-paper-badge", text: `${d.entityType || "Venture"} • ${d.registeredCity || "Bengaluru, India"}` })
          ]),
          el("div", { className: "mls-kpi-strip" }, [
            el("div", { className: "mls-kpi" }, [el("div", { className: "mls-kpi-lbl", text: "Total Equity" }), el("div", { className: "mls-kpi-val", text: `${totalPct.toFixed(totalPct % 1 === 0 ? 0 : 2)}%` })]),
            el("div", { className: "mls-kpi" }, [el("div", { className: "mls-kpi-lbl", text: "Vesting Period" }), el("div", { className: "mls-kpi-val", text: d.vestingPeriod || "4 Years" })]),
            el("div", { className: "mls-kpi" }, [el("div", { className: "mls-kpi-lbl", text: "Cliff Period" }), el("div", { className: "mls-kpi-val", text: d.cliffPeriod || "1 Year" })]),
            el("div", { className: "mls-kpi" }, [el("div", { className: "mls-kpi-lbl", text: "Lock-In Period" }), el("div", { className: "mls-kpi-val", text: d.lockInPeriod || "2 Years" })])
          ]),
          el("div", { className: "mls-clause" }, [
            el("h4", { text: "FOUNDERS & EQUITY CAP-TABLE SCHEDULE" }),
            el("table", { className: "mls-table" }, [
              el("thead", {}, el("tr", {}, [
                el("th", { text: "#" }),
                el("th", { text: "Founder Name" }),
                el("th", { text: "Role / Title" }),
                el("th", { text: "Capital (₹)" }),
                el("th", { text: "Equity %" }),
                el("th", { text: "Vesting" })
              ])),
              el("tbody", {}, (d.founders || []).map((f, i) =>
                el("tr", {}, [
                  el("td", { text: String(i + 1) }),
                  el("td", {}, [el("strong", { text: f.name || "—" }), f.email ? el("div", { style: "font-size:9.5px;color:#5c4f38;", text: f.email }) : null]),
                  el("td", { text: f.role || "—" }),
                  el("td", { text: f.capitalInr ? `₹${f.capitalInr}` : "—" }),
                  el("td", { style: "font-weight:700;", text: `${f.equityPct || "0"}%` }),
                  el("td", { text: f.vesting || d.vestingPeriod || "—" })
                ])
              ))
            ])
          ]),
          ...(d.clauses || []).map((c) =>
            el("div", { className: "mls-clause" }, [
              el("h4", { text: c.title || "CLAUSE" }),
              el("p", { text: c.body || "" })
            ])
          ),
          el("div", { className: "mls-note", text: "LEGAL NOTE: This Founders' Agreement draft is prepared for alignment and review. Independent legal counsel review and applicable Indian stamp duty / notary / ROC or LLP filings should be completed prior to final statutory execution." }),
          el("div", { className: "mls-sig-grid" }, (d.founders || []).map((f, i) =>
            el("div", { className: "mls-sig-box" + (i === 0 && sigSrc ? " has-img" : "") }, [
              i === 0 && sigSrc ? el("img", { src: sigSrc, alt: "Signature", className: "mls-sig-img" }) : null,
              el("div", { className: i === 0 && sigSrc ? "mls-sig-line" : "" }, [
                el("strong", { text: f.name || `Founder ${i + 1}` }),
                el("div", { text: `${f.role || "Founder"} • Equity: ${f.equityPct || "0"}%` }),
                el("div", { style: "color:#5c4f38;font-size:10px;", text: `Signature & Date` })
              ])
            ])
          ))
        ];
      } else {
        bodyContent = [
          el("div", { style: "text-align:center;" }, [
            el("h1", { className: "mls-paper-title", text: d.title || "MEMORANDUM OF UNDERSTANDING (MOU)" }),
            el("div", { className: "mls-paper-subtitle", text: d.subtitle || "" }),
            el("div", { className: "mls-paper-badge", text: `${bindingLabel(d.bindingMode)}` })
          ]),
          el("div", { className: "mls-parties" }, [
            el("div", { className: "mls-party-box" }, [
              el("div", { className: "mls-party-kicker", text: "First Party" }),
              el("strong", { text: d.firstPartyName || biz.name }),
              el("div", { text: d.firstPartyAddress || biz.address }),
              el("div", { text: `Rep: ${d.firstPartySignatory || "Authorized Signatory"} (${d.firstPartyRole || ""})` }),
              d.firstPartyContact ? el("div", { text: d.firstPartyContact }) : null
            ]),
            el("div", { className: "mls-party-box" }, [
              el("div", { className: "mls-party-kicker", text: "Second Party" }),
              el("strong", { text: d.secondPartyName || "[Client / Partner Organization Name]" }),
              el("div", { text: d.secondPartyAddress || "[Registered / Property Address]" }),
              el("div", { text: `Rep: ${d.secondPartySignatory || "[Authorized Signatory]"} (${d.secondPartyRole || ""})` }),
              d.secondPartyContact ? el("div", { text: d.secondPartyContact }) : null
            ])
          ]),
          el("div", { className: "mls-kpi-strip" }, [
            el("div", { className: "mls-kpi" }, [el("div", { className: "mls-kpi-lbl", text: "Project / Mandate" }), el("div", { className: "mls-kpi-val", text: d.projectTitle || "—" })]),
            el("div", { className: "mls-kpi" }, [el("div", { className: "mls-kpi-lbl", text: "Location" }), el("div", { className: "mls-kpi-val", text: d.projectLocation || "—" })]),
            el("div", { className: "mls-kpi" }, [el("div", { className: "mls-kpi-lbl", text: "Validity Period" }), el("div", { className: "mls-kpi-val", text: d.validityPeriod || "12 Months" })]),
            el("div", { className: "mls-kpi" }, [el("div", { className: "mls-kpi-lbl", text: "Effective Date" }), el("div", { className: "mls-kpi-val", text: formatDisplayDate(d.effectiveDate) })])
          ]),
          d.scopeSummary
            ? el("div", { className: "mls-note" }, [el("strong", { text: "Executive Summary: " }), document.createTextNode(d.scopeSummary)])
            : null,
          ...(d.clauses || []).map((c) =>
            el("div", { className: "mls-clause" }, [
              el("h4", { text: c.title || "CLAUSE" }),
              el("p", { text: c.body || "" })
            ])
          ),
          d.commercialTerms
            ? el("div", { className: "mls-note" }, [el("strong", { text: "Commercial Reference: " }), document.createTextNode(d.commercialTerms)])
            : null,
          el("div", { className: "mls-sig-grid" }, [
            el("div", { className: "mls-sig-box" + (sigSrc ? " has-img" : "") }, [
              sigSrc ? el("img", { src: sigSrc, alt: "MILA Signature", className: "mls-sig-img" }) : null,
              el("div", { className: sigSrc ? "mls-sig-line" : "" }, [
                el("strong", { text: `For ${d.firstPartyName || biz.name}` }),
                el("div", { text: `${d.firstPartySignatory || "Authorized Signatory"} — ${d.firstPartyRole || ""}` }),
                el("div", { style: "color:#5c4f38;font-size:10px;", text: "Authorized Signatory • Date & Stamp" })
              ])
            ]),
            el("div", { className: "mls-sig-box" }, [
              el("strong", { text: `For ${d.secondPartyName || "Second Party"}` }),
              el("div", { text: `${d.secondPartySignatory || "Authorized Signatory"} — ${d.secondPartyRole || ""}` }),
              el("div", { style: "color:#5c4f38;font-size:10px;", text: "Authorized Signatory • Date & Stamp" })
            ])
          ])
        ];
      }

      const sealBlock = el("div", { className: "mls-seal-wrap" }, [
        sealSrc
          ? el("img", { src: sealSrc, alt: "Company Seal", style: "max-height:74px;max-width:140px;object-fit:contain;" })
          : el("div", { className: "mls-seal-badge" }, [
              el("div", { text: "OFFICIAL SEAL" }),
              el("div", { style: "margin:2px 0;font-size:9px;", text: "MILA" }),
              el("div", { text: "BENGALURU • IN" })
            ])
      ]);

      const witnesses = el("div", { className: "mls-witness-grid" }, [
        el("div", {}, [
          el("div", { style: "margin-bottom:26px;", text: "WITNESS 1:" }),
          el("div", { style: "border-top:1px solid #3b3224;padding-top:4px;", text: d.witness1Name || "Name, Signature & Date" })
        ]),
        el("div", {}, [
          el("div", { style: "margin-bottom:26px;", text: "WITNESS 2:" }),
          el("div", { style: "border-top:1px solid #3b3224;padding-top:4px;", text: d.witness2Name || "Name, Signature & Date" })
        ])
      ]);

      return el("div", { className: "mls-paper-scroll" }, [
        el("div", { className: "mls-paper mls-paper-print-target" }, [
          el("div", { className: "mls-paper-frame" }, [header, ...bodyContent, sealBlock, witnesses])
        ])
      ]);
    };

    const renderField = (label, value, onInput, type, placeholder) => {
      const tag = type === "textarea" ? "textarea" : "input";
      const attrs = {
        value: value == null ? "" : value,
        placeholder: placeholder || "",
        onInput: (e) => {
          onInput(e.target.value);
          persistDraft();
          refreshPreviewOnly();
        }
      };
      if (tag === "input") attrs.type = type || "text";
      return el("div", { className: "mls-field" }, [el("label", { text: label }), el(tag, attrs)]);
    };

    let previewHost = null;
    const refreshPreviewOnly = () => {
      if (!previewHost) return;
      previewHost.innerHTML = "";
      previewHost.appendChild(renderPreviewPaper(state.draft));
    };

    const render = () => {
      container.innerHTML = "";
      const root = el("div", { className: "mls-wrap" });
      const d = state.draft;

      const topBar = el("div", { className: "mls-bar" }, [
        el("div", { className: "mls-bar-top" }, [
          el("div", {}, [
            el("div", { className: "mls-kicker", text: isFounder ? "MILA Governance & Equity Studio" : "MILA Client Quotation & Legal Studio" }),
            el("h2", { className: "serif mls-title", text: isFounder ? "Founder Agreement (PDF)" : "Memorandum of Understanding — MOU (PDF)" })
          ]),
          el("div", { className: "mls-tabs" }, [
            el("button", { type: "button", className: "mls-tab" + (state.view === "sheet" ? " active" : ""), text: "Edit & Preview A4", onClick: () => { state.view = "sheet"; render(); } }),
            el("button", { type: "button", className: "mls-tab" + (state.view === "saved" ? " active" : ""), text: `Saved (${state.records.length})`, onClick: () => { state.view = "saved"; render(); } })
          ])
        ]),
        el("div", { className: "mls-actions" }, [
          el("button", { type: "button", className: "mls-btn mls-btn-emerald", text: isFounder ? "Save Agreement" : "Save MOU", onClick: saveCurrentRecord }),
          el("button", { type: "button", className: "mls-btn mls-btn-gold", text: "Print / Save as PDF", onClick: () => { persistDraft(); window.print(); } }),
          el("button", {
            type: "button",
            className: "mls-btn mls-btn-wa",
            text: "Share via WhatsApp",
            onClick: () => {
              const summary = buildPlainSummary(d);
              const digits = String(d.secondPartyPhone || "").replace(/\D/g, "");
              const waUrl = digits.length >= 10
                ? `https://wa.me/${digits.length === 10 ? "91" + digits : digits}?text=${encodeURIComponent(summary)}`
                : `https://wa.me/?text=${encodeURIComponent(summary)}`;
              window.open(waUrl, "_blank", "noopener");
            }
          }),
          el("button", {
            type: "button",
            className: "mls-btn",
            text: "Copy Summary",
            onClick: async () => {
              try {
                await navigator.clipboard.writeText(buildPlainSummary(d));
                showToast("Summary copied to clipboard.");
              } catch {
                showToast("Could not copy automatically.");
              }
            }
          }),
          el("button", {
            type: "button",
            className: "mls-btn",
            text: "+ New Blank",
            onClick: () => {
              state.draft = isFounder ? createFounderDraft(biz) : createMouDraft(biz);
              persistDraft();
              state.view = "sheet";
              render();
              showToast(`Started new ${isFounder ? "Founder Agreement" : "MOU"}: ${state.draft.docNumber}`);
            }
          })
        ]),
        el("div", { className: "mls-presets" }, [
          el("span", { className: "mls-preset-lbl", text: "Quick Templates:" }),
          ...(isFounder ? FOUNDER_PRESETS : MOU_PRESETS).map((preset) =>
            el("button", {
              type: "button",
              className: "mls-btn",
              text: preset.label,
              onClick: () => {
                state.draft = isFounder ? createFounderDraft(biz, preset.id) : createMouDraft(biz, preset.id);
                persistDraft();
                state.view = "sheet";
                render();
                showToast(`Loaded template: ${preset.label}`);
              }
            })
          )
        ])
      ]);
      root.appendChild(topBar);

      if (state.view === "saved") {
        if (!state.records.length) {
          root.appendChild(el("div", { className: "mls-panel", text: `No saved ${isFounder ? "Founder Agreements" : "MOUs"} yet. Edit the draft and click Save.` }));
        } else {
          root.appendChild(el("div", { className: "mls-saved-list" }, state.records.map((rec) =>
            el("div", { className: "mls-saved-card" }, [
              el("div", { style: "display:flex;justify-content:space-between;align-items:center;gap:8px;" }, [
                el("strong", { style: "color:#e7ca88;", text: rec.docNumber || "—" }),
                el("span", { className: "mls-equity-pill mls-equity-ok", text: statusLabel(rec.status) })
              ]),
              el("div", { style: "font-weight:700;color:#f6efe3;", text: isFounder ? (rec.companyName || "Venture") : (rec.secondPartyName || rec.projectTitle || "Client MOU") }),
              el("div", { style: "font-size:12px;color:#b8ac98;", text: `${formatDisplayDate(rec.effectiveDate)} • ${isFounder ? rec.entityType : (rec.projectLocation || "")}` }),
              el("div", { style: "display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;" }, [
                el("button", { type: "button", className: "mls-btn mls-btn-gold", text: "Open / Edit", onClick: () => { state.draft = deepClone(rec); persistDraft(); state.view = "sheet"; render(); } }),
                el("button", { type: "button", className: "mls-btn mls-btn-danger", text: "Delete", onClick: () => {
                  if (!window.confirm(`Delete ${rec.docNumber}?`)) return;
                  state.records = state.records.filter((x) => x.id !== rec.id);
                  saveJson(recordsKey, state.records);
                  render();
                } })
              ])
            ])
          )));
        }
        container.appendChild(root);
        return;
      }

      // Editor Panel
      const panel = el("div", { className: "mls-panel" });

      // Section: Document Details
      panel.appendChild(el("div", { className: "mls-section" }, [
        el("div", { className: "mls-sec-title", text: "Document Header & Status" }),
        el("div", { className: "mls-grid-2" }, [
          renderField("Reference No.", d.docNumber, (v) => { d.docNumber = v; }),
          renderField("Effective Date", d.effectiveDate, (v) => { d.effectiveDate = v; }, "date"),
          renderField("Execution Place", d.place, (v) => { d.place = v; }),
          el("div", { className: "mls-field" }, [
            el("label", { text: "Status" }),
            el("select", { value: d.status, onChange: (e) => { d.status = e.target.value; persistDraft(); refreshPreviewOnly(); } },
              STATUS_OPTIONS.map((o) => el("option", { value: o.id, text: o.label, selected: d.status === o.id })))
          ])
        ]),
        renderField("Document Title", d.title, (v) => { d.title = v; }),
        renderField("Subtitle", d.subtitle, (v) => { d.subtitle = v; })
      ]));

      if (isFounder) {
        const totalPct = (d.founders || []).reduce((acc, f) => acc + parsePct(f.equityPct), 0);
        const pctOk = Math.abs(totalPct - 100) < 0.01;
        panel.appendChild(el("div", { className: "mls-section" }, [
          el("div", { className: "mls-sec-title", text: "Company / Venture Terms" }),
          renderField("Company / Venture Name", d.companyName, (v) => { d.companyName = v; }),
          el("div", { className: "mls-grid-2" }, [
            el("div", { className: "mls-field" }, [
              el("label", { text: "Entity Structure" }),
              el("select", { value: d.entityType, onChange: (e) => { d.entityType = e.target.value; persistDraft(); refreshPreviewOnly(); } },
                ENTITY_TYPES.map((t) => el("option", { value: t, text: t, selected: d.entityType === t })))
            ]),
            renderField("Registered City", d.registeredCity, (v) => { d.registeredCity = v; }),
            renderField("Vesting Period", d.vestingPeriod, (v) => { d.vestingPeriod = v; }),
            renderField("Cliff Period", d.cliffPeriod, (v) => { d.cliffPeriod = v; }),
            renderField("Lock-In Period", d.lockInPeriod, (v) => { d.lockInPeriod = v; }),
            renderField("Arbitration Seat", d.arbitrationSeat, (v) => { d.arbitrationSeat = v; })
          ])
        ]));

        const capSec = el("div", { className: "mls-section" }, [
          el("div", { className: "mls-sec-title" }, [
            el("span", { text: "Founders & Equity Cap-Table" }),
            el("span", { className: "mls-equity-pill " + (pctOk ? "mls-equity-ok" : "mls-equity-warn"), text: `Total: ${totalPct.toFixed(totalPct % 1 === 0 ? 0 : 2)}%${pctOk ? " ✓" : " (Should = 100%)"}` })
          ])
        ]);
        (d.founders || []).forEach((f, idx) => {
          capSec.appendChild(el("div", { className: "mls-card-row" }, [
            el("div", { style: "display:flex;justify-content:space-between;align-items:center;" }, [
              el("strong", { style: "font-size:12px;color:#e7ca88;", text: `Founder ${idx + 1}` }),
              (d.founders || []).length > 2
                ? el("button", { type: "button", className: "mls-btn mls-btn-danger", style: "padding:4px 8px;font-size:11px;", text: "Remove", onClick: () => { d.founders.splice(idx, 1); persistDraft(); render(); } })
                : null
            ]),
            el("div", { className: "mls-grid-2" }, [
              renderField("Full Name", f.name, (v) => { f.name = v; }),
              renderField("Role / Designation", f.role, (v) => { f.role = v; }),
              renderField("Equity %", f.equityPct, (v) => { f.equityPct = v; render(); }, "text", "e.g. 50"),
              renderField("Capital Contribution (₹)", f.capitalInr, (v) => { f.capitalInr = v; }),
              renderField("Vesting Schedule", f.vesting, (v) => { f.vesting = v; }),
              renderField("Email", f.email, (v) => { f.email = v; }, "email")
            ])
          ]));
        });
        capSec.appendChild(el("button", {
          type: "button",
          className: "mls-btn",
          text: "+ Add Co-Founder / Partner",
          onClick: () => {
            d.founders.push({ name: "", role: "Co-Founder & Director", email: "", phone: "", capitalInr: "0", equityPct: "0", vesting: d.vestingPeriod || "4 Years (1-Yr Cliff)" });
            persistDraft();
            render();
          }
        }));
        panel.appendChild(capSec);
      } else {
        const knownClients = buildKnownClients();
        panel.appendChild(el("div", { className: "mls-section" }, [
          el("div", { className: "mls-sec-title", text: "MOU Scope & Binding Mode" }),
          el("div", { className: "mls-grid-2" }, [
            renderField("Project / Mandate Name", d.projectTitle, (v) => { d.projectTitle = v; }),
            renderField("Project Location", d.projectLocation, (v) => { d.projectLocation = v; }),
            renderField("Validity Period", d.validityPeriod, (v) => { d.validityPeriod = v; }),
            el("div", { className: "mls-field" }, [
              el("label", { text: "Legal Binding Nature" }),
              el("select", { value: d.bindingMode, onChange: (e) => { d.bindingMode = e.target.value; persistDraft(); refreshPreviewOnly(); } },
                MOU_BINDING_OPTIONS.map((b) => el("option", { value: b.id, text: b.label, selected: d.bindingMode === b.id })))
            ])
          ]),
          renderField("Executive Scope Summary", d.scopeSummary, (v) => { d.scopeSummary = v; }, "textarea"),
          renderField("Commercial / Quotation Reference", d.commercialTerms, (v) => { d.commercialTerms = v; }, "textarea")
        ]));

        const partiesSec = el("div", { className: "mls-section" }, [
          el("div", { className: "mls-sec-title", text: "First Party (MILA) & Second Party (Client)" }),
          knownClients.length
            ? el("div", { className: "mls-field" }, [
                el("label", { text: "Auto-Fill Client from Quotations / Enquiries" }),
                el("select", {
                  onChange: (e) => {
                    const chosen = knownClients[Number(e.target.value)];
                    if (!chosen) return;
                    d.secondPartyName = chosen.name;
                    d.secondPartySignatory = chosen.contact;
                    d.secondPartyPhone = chosen.phone;
                    d.secondPartyContact = [chosen.phone].filter(Boolean).join(" • ");
                    d.secondPartyAddress = chosen.addr;
                    persistDraft();
                    render();
                  }
                }, [
                  el("option", { value: "", text: "Select saved client to autofill..." }),
                  ...knownClients.map((c, idx) => el("option", { value: String(idx), text: c.name }))
                ])
              ])
            : null,
          el("div", { className: "mls-grid-2" }, [
            renderField("First Party Name", d.firstPartyName, (v) => { d.firstPartyName = v; }),
            renderField("First Party Signatory", d.firstPartySignatory, (v) => { d.firstPartySignatory = v; }),
            renderField("Second Party Org / Property", d.secondPartyName, (v) => { d.secondPartyName = v; }, "text", "Client Company / Hotel / Café"),
            renderField("Second Party Signatory", d.secondPartySignatory, (v) => { d.secondPartySignatory = v; }),
            renderField("Second Party Designation", d.secondPartyRole, (v) => { d.secondPartyRole = v; }),
            renderField("Second Party WhatsApp / Phone", d.secondPartyPhone, (v) => { d.secondPartyPhone = v; d.secondPartyContact = v; })
          ]),
          renderField("Second Party Address", d.secondPartyAddress, (v) => { d.secondPartyAddress = v; })
        ]);
        panel.appendChild(partiesSec);
      }

      // Clauses Editor
      const clausesSec = el("div", { className: "mls-section" }, [
        el("div", { className: "mls-sec-title", text: `Formal Clauses (${(d.clauses || []).length})` })
      ]);
      (d.clauses || []).forEach((c, idx) => {
        clausesSec.appendChild(el("div", { className: "mls-card-row" }, [
          el("div", { style: "display:flex;justify-content:space-between;align-items:center;gap:6px;" }, [
            el("span", { style: "font-size:11px;color:#e7ca88;font-weight:700;", text: `Clause ${idx + 1}` }),
            el("button", { type: "button", className: "mls-btn mls-btn-danger", style: "padding:3px 8px;font-size:10px;", text: "Remove", onClick: () => { d.clauses.splice(idx, 1); persistDraft(); render(); } })
          ]),
          renderField("Heading", c.title, (v) => { c.title = v; }),
          renderField("Legal Text", c.body, (v) => { c.body = v; }, "textarea")
        ]));
      });
      clausesSec.appendChild(el("button", {
        type: "button",
        className: "mls-btn",
        text: "+ Add Custom Clause",
        onClick: () => {
          d.clauses.push({ title: `${(d.clauses || []).length + 1}. ADDITIONAL PROVISION`, body: "" });
          persistDraft();
          render();
        }
      }));
      panel.appendChild(clausesSec);

      // Witnesses
      panel.appendChild(el("div", { className: "mls-section" }, [
        el("div", { className: "mls-sec-title", text: "Witnesses" }),
        el("div", { className: "mls-grid-2" }, [
          renderField("Witness 1 Name", d.witness1Name, (v) => { d.witness1Name = v; }),
          renderField("Witness 2 Name", d.witness2Name, (v) => { d.witness2Name = v; })
        ])
      ]));

      previewHost = el("div");
      previewHost.appendChild(renderPreviewPaper(d));

      root.appendChild(el("div", { className: "mls-layout" }, [panel, previewHost]));
      container.appendChild(root);
    };

    render();
  }

  window.MilaMouFounderStudio = {
    render: renderStudio
  };
})();
