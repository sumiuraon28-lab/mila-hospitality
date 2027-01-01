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
    tagline: "Luxury Hospitality Consultancy & Executive Recruitment",
    email: "info@milahospitalityconsultant.in",
    phone: "+91 91879 42421",
    website: "milahospitalityconsultant.in",
    address: "India — Pan-India Luxury Hospitality Advisory",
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
      label: "Pre-Opening & Advisory MOU",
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
      label: "Strategic Alliance / JV MOU",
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
        { name: "Founder Name", role: "Founder & Managing Director", email: "", phone: "", capitalInr: "6,00,000", equityPct: "60", vesting: "4 Years (1-Yr Cliff)", signatureDataUrl: "" },
        { name: "Co-Founder Name", role: "Co-Founder & Director — Operations", email: "", phone: "", capitalInr: "4,00,000", equityPct: "40", vesting: "4 Years (1-Yr Cliff)", signatureDataUrl: "" }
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
        { name: "Founder 1 Name", role: "Co-Founder & Designated Partner", email: "", phone: "", capitalInr: "5,00,000", equityPct: "50", vesting: "4 Years (1-Yr Cliff)", signatureDataUrl: "" },
        { name: "Founder 2 Name", role: "Co-Founder & Designated Partner", email: "", phone: "", capitalInr: "5,00,000", equityPct: "50", vesting: "4 Years (1-Yr Cliff)", signatureDataUrl: "" }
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
        { name: "Founder 1 Name", role: "Founder & CEO", email: "", phone: "", capitalInr: "5,00,000", equityPct: "50", vesting: "4 Years (1-Yr Cliff)", signatureDataUrl: "" },
        { name: "Founder 2 Name", role: "Co-Founder & COO", email: "", phone: "", capitalInr: "3,00,000", equityPct: "30", vesting: "4 Years (1-Yr Cliff)", signatureDataUrl: "" },
        { name: "Founder 3 Name", role: "Co-Founder & Head of Strategy", email: "", phone: "", capitalInr: "2,00,000", equityPct: "20", vesting: "4 Years (1-Yr Cliff)", signatureDataUrl: "" }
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

  // ---------- Helpers ----------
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
    const d = new Date(iso + (String(iso).length === 10 ? "T00:00:00" : ""));
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  }

  function formatLongDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso + (String(iso).length === 10 ? "T00:00:00" : ""));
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

  function safePdfFileName(doc, isFounder) {
    const rawNum = String(doc.docNumber || (isFounder ? "MILA-FND" : "MILA-MOU"));
    const cleanNum = rawNum.replace(/[^a-zA-Z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
    const partnerRaw = isFounder
      ? (doc.companyName || "Venture")
      : (doc.secondPartyName || doc.projectTitle || "Client");
    const cleanPartner = String(partnerRaw).replace(/[^a-zA-Z0-9]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 28);
    return `${cleanNum}${cleanPartner ? "-" + cleanPartner : ""}.pdf`;
  }

  function triggerBlobDownload(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1500);
  }

  function autoGrow(ta) {
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.max(ta.scrollHeight, 26) + "px";
  }

  // ---------- Styles (Reuses .mila-inv-* and .mila-pdf-paper from styles.css) ----------
  function injectStylesOnce() {
    if (document.getElementById("mila-legal-studio-v2-styles")) return;
    const style = document.createElement("style");
    style.id = "mila-legal-studio-v2-styles";
    style.textContent = `
      .mls2-presets {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
        padding-top: 8px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
      }
      .mls2-preset-lbl {
        font-size: 10.5px;
        color: var(--ivory-muted, #b8ac98);
        text-transform: uppercase;
        letter-spacing: 0.09em;
        font-weight: 700;
        margin-right: 2px;
      }
      .mls2-preset-chip {
        padding: 5px 11px;
        border-radius: 999px;
        border: 1px solid rgba(214, 189, 150, 0.28);
        background: rgba(214, 189, 150, 0.06);
        color: var(--ivory, #f5efe3);
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.15s, border-color 0.15s;
      }
      .mls2-preset-chip:hover {
        background: rgba(214, 189, 150, 0.18);
        border-color: rgba(214, 189, 150, 0.6);
      }
      .mls2-status.st-DRAFT { background: #f3f1ec; color: #5f584d; border-color: #d6cfc2; }
      .mls2-status.st-SENT { background: #edf5fd; color: #245c96; border-color: #b7d4f2; }
      .mls2-status.st-UNDER_REVIEW { background: #fdf5e7; color: #8c5c12; border-color: #ead09c; }
      .mls2-status.st-SIGNED { background: #eaf8f1; color: #1b6f47; border-color: #9dd8ba; }
      .mls2-status.st-ARCHIVED { background: #efeee9; color: #6c665d; border-color: #cfcac0; }

      .mls2-title-band {
        text-align: center;
        padding: 16px 8px 14px;
        border-bottom: 1px solid #ece3d1;
        margin-bottom: 16px;
      }
      .mls2-doc-title {
        font-family: Georgia, "Times New Roman", serif;
        font-size: 24px;
        font-weight: 700;
        color: #171410;
        letter-spacing: 0.05em;
        text-align: center;
        text-transform: uppercase;
      }
      .mls2-doc-sub {
        font-family: Georgia, "Times New Roman", serif;
        font-size: 13px;
        font-style: italic;
        color: #7c5f2b;
        text-align: center;
        margin-top: 4px;
      }
      .mls2-badge-row {
        display: flex;
        justify-content: center;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 10px;
      }
      .mls2-badge-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 12px;
        border-radius: 999px;
        border: 1px solid #cbb17d;
        background: #faf4e6;
        color: #6a501e;
        font-size: 11px;
        font-weight: 700;
        max-width: 100%;
      }
      .mls2-badge-pill .mila-p-select,
      .mls2-badge-pill .mila-p-input {
        width: auto;
        min-width: 140px;
        font-size: 11px;
        font-weight: 700;
        color: #6a501e;
        border-color: transparent;
        padding: 1px 4px;
      }
      .mls2-badge-pill .mila-p-select:hover,
      .mls2-badge-pill .mila-p-input:hover {
        border-color: rgba(143, 111, 57, 0.4);
      }

      /* Side-by-side Party Cards (matches Proposal PREPARED FOR box) */
      .mls2-parties {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px;
        margin-bottom: 14px;
      }
      .mls2-party-card {
        background: #f9f6ef;
        border: 1px solid #e6dcc8;
        border-radius: 10px;
        padding: 12px 14px;
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
      }
      .mls2-party-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 2px;
        flex-wrap: wrap;
      }
      .mls2-party-kicker {
        font-size: 10px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.09em;
        color: #8f6f39;
      }
      .mls2-autofill {
        font-size: 11px;
        font-weight: 600;
        color: #2b2419;
        background: #ffffff;
        border: 1px solid #d5c7ab;
        border-radius: 6px;
        padding: 3px 7px;
        max-width: 195px;
        cursor: pointer;
      }
      .mls2-party-name {
        font-family: Georgia, "Times New Roman", serif;
        font-size: 15px;
        font-weight: 700;
        color: #171410;
      }
      .mls2-party-line {
        font-size: 12px;
        color: #463e34;
      }
      .mls2-party-grid2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 5px;
      }

      /* 4-card KPI strip */
      .mls2-kpi-strip {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 9px;
        margin-bottom: 16px;
      }
      .mls2-kpi-card {
        background: #faf5e8;
        border: 1px solid #e1d4b8;
        border-radius: 9px;
        padding: 8px 10px;
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .mls2-kpi-card.is-ok {
        background: #edf9f2;
        border-color: #9bd6b5;
      }
      .mls2-kpi-card.is-warn {
        background: #fef7e6;
        border-color: #ead08c;
      }
      .mls2-kpi-lbl {
        font-size: 9.5px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #7c6844;
      }
      .mls2-kpi-val {
        font-size: 13px;
        font-weight: 700;
        color: #171410;
      }
      .mls2-kpi-big {
        font-family: Georgia, "Times New Roman", serif;
        font-size: 20px;
        font-weight: 700;
        color: #171410;
        line-height: 1.2;
      }
      .mls2-kpi-note {
        font-size: 10px;
        font-weight: 700;
      }
      .mls2-kpi-card.is-ok .mls2-kpi-note { color: #16653d; }
      .mls2-kpi-card.is-warn .mls2-kpi-note { color: #92600e; }

      /* Venture meta strip (Founder mode) */
      .mls2-venture-box {
        background: #f9f6ef;
        border: 1px solid #e6dcc8;
        border-radius: 10px;
        padding: 12px 14px;
        margin-bottom: 12px;
        display: grid;
        grid-template-columns: 1.5fr 1fr 1fr;
        gap: 10px;
        align-items: end;
      }
      .mls2-venture-fld label {
        display: block;
        font-size: 9.5px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #8f6f39;
        margin-bottom: 3px;
      }
      .mls2-venture-fld .mila-p-input,
      .mls2-venture-fld .mila-p-select {
        font-size: 13px;
        font-weight: 600;
        color: #171410;
      }

      /* Equity Cap-Table inside the paper */
      .mls2-sec-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding-bottom: 5px;
        margin: 14px 0 8px;
        border-bottom: 1.5px solid #e5d8bd;
        flex-wrap: wrap;
      }
      .mls2-sec-head h3 {
        margin: 0;
        font-family: Georgia, "Times New Roman", serif;
        font-size: 13px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #1b160e;
      }
      .mls2-table-wrap {
        width: 100%;
        overflow-x: auto;
        margin-bottom: 8px;
      }
      .mls2-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 11.8px;
        min-width: 620px;
      }
      .mls2-table th {
        background: #1b1711;
        color: #ead39c;
        text-align: left;
        padding: 8px 8px;
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        border: 1px solid #1b1711;
        white-space: nowrap;
      }
      .mls2-table td {
        padding: 6px 6px;
        border: 1px solid #dfd3ba;
        vertical-align: top;
        background: #fffefb;
      }
      .mls2-table td .mila-p-input {
        font-size: 11.8px;
        padding: 2px 5px;
      }
      .mls2-row-del {
        border: 1px solid rgba(180, 62, 48, 0.35);
        background: #fdf0ee;
        color: #a33827;
        border-radius: 6px;
        padding: 4px 7px;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        line-height: 1;
      }
      .mls2-row-del:hover { background: #fbe1dc; }
      .mls2-add-inline {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border-radius: 8px;
        border: 1px dashed #a8884f;
        background: #faf5e8;
        color: #6b501d;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
        margin-bottom: 12px;
      }
      .mls2-add-inline:hover { background: #f3e9cf; }

      /* Highlighted Summary / Commercial / Legal Note boxes */
      .mls2-note-box {
        background: #fbf6e8;
        border-left: 3.5px solid #9f7d40;
        border-radius: 0 8px 8px 0;
        padding: 10px 13px;
        margin: 12px 0;
      }
      .mls2-note-kicker {
        font-size: 10px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #8a682d;
        margin-bottom: 3px;
      }
      .mls2-note-text {
        font-size: 12px;
        color: #3a3124;
        line-height: 1.5;
      }

      /* Inline Clauses */
      .mls2-clause {
        margin-bottom: 12px;
        padding: 8px 10px;
        border-radius: 8px;
        border: 1px solid transparent;
        break-inside: avoid;
      }
      .mila-pdf-paper:not(.preview-clean) .mls2-clause:hover {
        background: #fdfaf2;
        border-color: #ebe2ce;
      }
      .mls2-clause-head {
        display: flex;
        align-items: center;
        gap: 8px;
        border-bottom: 1px solid #ece3cf;
        padding-bottom: 3px;
        margin-bottom: 5px;
      }
      .mls2-clause-title {
        flex: 1;
        font-family: Georgia, "Times New Roman", serif;
        font-size: 12.4px;
        font-weight: 700;
        color: #18130c;
        letter-spacing: 0.03em;
        text-transform: uppercase;
      }
      .mls2-clause-body {
        font-family: Georgia, "Times New Roman", serif;
        font-size: 12.2px;
        line-height: 1.58;
        color: #262018;
      }

      /* Signatures & Seal */
      .mls2-sig-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 16px;
        margin-top: 20px;
        break-inside: avoid;
      }
      .mls2-sig-card {
        border: 1px solid #e5dac2;
        background: #fdfaf3;
        border-radius: 10px;
        padding: 12px 14px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .mls2-sig-stage {
        min-height: 60px;
        display: flex;
        align-items: center;
        justify-content: flex-start;
        gap: 10px;
        padding: 4px 0;
        border-bottom: 1px solid #352d22;
        margin-bottom: 6px;
      }
      .mls2-sig-img {
        max-height: 54px;
        max-width: 175px;
        object-fit: contain;
        display: block;
      }
      .mls2-sig-btn {
        font-size: 11px;
        font-weight: 700;
        color: #7c5c22;
        background: #f5ebd4;
        border: 1px dashed #b5945b;
        border-radius: 6px;
        padding: 5px 10px;
        cursor: pointer;
      }
      .mls2-sig-btn:hover { background: #ecddb9; }
      .mls2-seal-row {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        gap: 14px;
        margin-top: 16px;
        flex-wrap: wrap;
        break-inside: avoid;
      }
      .mls2-seal-badge {
        border: 2.2px solid #15306b;
        color: #15306b;
        border-radius: 999px;
        width: 96px;
        height: 96px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        font-size: 8px;
        font-weight: 800;
        letter-spacing: 0.06em;
        padding: 6px;
        opacity: 0.88;
        box-shadow: inset 0 0 0 3px #fdfaf3, inset 0 0 0 4px #15306b;
      }
      .mls2-witness-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 18px;
        margin-top: 18px;
        padding-top: 12px;
        border-top: 1px dashed #cbbba0;
        break-inside: avoid;
      }
      .mls2-witness-line {
        border-top: 1px solid #3c3326;
        margin-top: 26px;
        padding-top: 4px;
      }

      /* Saved List Cards */
      .mls2-saved-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
        gap: 12px;
      }
      .mls2-saved-card {
        background: var(--bg-surface, #14120f);
        border: 1px solid var(--border, rgba(214, 189, 150, 0.25));
        border-radius: 14px;
        padding: 15px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .mls2-empty-card {
        background: var(--bg-surface, #14120f);
        border: 1px solid var(--border, rgba(214, 189, 150, 0.25));
        border-radius: 14px;
        padding: 28px 20px;
        text-align: center;
        color: var(--ivory-muted, #bfb39e);
        font-size: 13.5px;
      }

      .mila-pdf-paper.preview-clean .mls2-clause {
        padding-left: 0;
        padding-right: 0;
      }
      .mila-pdf-paper.preview-clean .mls2-sig-card {
        background: transparent;
        border-color: transparent;
        padding-left: 0;
        padding-right: 0;
      }

      @media (max-width: 760px) {
        .mila-pdf-inner { padding: 18px 14px; }
        .mila-p-header { flex-direction: column; }
        .mila-p-docmeta { width: 100%; align-items: flex-start; }
        .mila-p-meta-row span { text-align: left; }
        .mila-p-meta-val { text-align: left; }
        .mls2-parties { grid-template-columns: 1fr; }
        .mls2-kpi-strip { grid-template-columns: 1fr 1fr; }
        .mls2-venture-box { grid-template-columns: 1fr; }
        .mls2-sig-grid { grid-template-columns: 1fr; }
        .mls2-witness-grid { grid-template-columns: 1fr; }
      }

      @media print {
        body * { visibility: hidden !important; }
        .mls2-print-target, .mls2-print-target * { visibility: visible !important; }
        .mls2-print-target {
          position: fixed !important;
          left: 0 !important;
          top: 0 !important;
          width: 100% !important;
          max-width: none !important;
          margin: 0 !important;
          border-radius: 0 !important;
          box-shadow: none !important;
          background: #ffffff !important;
        }
        .mls2-print-target .editor-only { display: none !important; }
        .mls2-print-target .mila-p-input,
        .mls2-print-target .mila-p-textarea,
        .mls2-print-target .mila-p-select {
          border-color: transparent !important;
          background: transparent !important;
          padding-left: 0 !important;
          padding-right: 0 !important;
          appearance: none !important;
          -webkit-appearance: none !important;
        }
        @page { size: A4; margin: 8mm; }
      }
    `;
    document.head.appendChild(style);
  }

  // ---------- Pure-JS 150-DPI Multi-Page A4 PDF Generator ----------
  function loadImageSafe(src) {
    return new Promise((resolve) => {
      const s = safeImageSrc(src);
      if (!s) { resolve(null); return; }
      const img = new Image();
      let settled = false;
      const done = (val) => { if (!settled) { settled = true; resolve(val); } };
      const timer = setTimeout(() => done(null), 4000);
      img.onload = () => { clearTimeout(timer); done(img); };
      img.onerror = () => { clearTimeout(timer); done(null); };
      if (/^https:\/\//i.test(s)) img.crossOrigin = "anonymous";
      img.src = s;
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

  function renderOfficialSealDataUrl(opts) {
    const size = 260;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    const cx = size / 2;
    const cy = size / 2;
    const color = opts.colorHex || "#15306b";
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(cx, cy, 114, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 102, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, 66, 0, Math.PI * 2); ctx.stroke();

    const drawArcText = (text, radius, startAngle, endAngle, isBottom) => {
      const str = String(text || "").toUpperCase().slice(0, 34);
      if (!str.length) return;
      ctx.font = "bold 14.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const step = str.length > 1 ? (endAngle - startAngle) / (str.length - 1) : 0;
      for (let i = 0; i < str.length; i += 1) {
        const angle = startAngle + step * i;
        ctx.save();
        ctx.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
        ctx.rotate(isBottom ? angle - Math.PI / 2 : angle + Math.PI / 2);
        ctx.fillText(str[i], 0, 0);
        ctx.restore();
      }
    };
    drawArcText(opts.topText || "MILA HOSPITALITY CONSULTANT", 84, -Math.PI * 0.86, -Math.PI * 0.14, false);
    drawArcText(opts.bottomText || "BENGALURU • INDIA", 84, Math.PI * 0.78, Math.PI * 0.22, true);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 15px Georgia, serif";
    ctx.fillText("OFFICIAL SEAL", cx, cy - 12);
    ctx.font = "bold 11.5px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText((opts.centerSub || "EXECUTED COPY").slice(0, 20), cx, cy + 12);
    if (opts.regNo) {
      ctx.font = "700 9.5px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(String(opts.regNo).slice(0, 22), cx, cy + 32);
    }
    ctx.restore();
    return c.toDataURL("image/png");
  }

  function escapePdfStr(str) {
    return String(str || "")
      .replace(/[^\x20-\x7e]/g, " ")
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)")
      .trim();
  }

  function buildMultiPagePdfFromJpegs(pages, meta) {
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

    const infoObj = 3 + pages.length * 3;
    const title = escapePdfStr((meta && meta.title) || "MILA Legal Document");
    const author = escapePdfStr((meta && meta.author) || "MILA Hospitality Consultant");
    const subject = escapePdfStr((meta && meta.subject) || "MILA Hospitality Executive Document");
    offsets.push(offset);
    pushStr(`${infoObj} 0 obj\n<< /Title (${title}) /Author (${author}) /Subject (${subject}) /Creator (MILA Executive Admin Console) >>\nendobj\n`);

    const xrefStart = offset;
    pushStr(`xref\n0 ${offsets.length}\n`);
    pushStr("0000000000 65535 f \n");
    for (let i = 1; i < offsets.length; i += 1) {
      pushStr(String(offsets[i]).padStart(10, "0") + " 00000 n \n");
    }
    pushStr(`trailer\n<< /Size ${offsets.length} /Root 1 0 R /Info ${infoObj} 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`);

    const totalLen = chunks.reduce((s, c) => s + c.length, 0);
    const out = new Uint8Array(totalLen);
    let pos = 0;
    chunks.forEach((c) => { out.set(c, pos); pos += c.length; });
    return new Blob([out], { type: "application/pdf" });
  }

  async function generateLegalPdfBlob(mode, d, biz, defaultLogoPath) {
    const isFounder = mode === "founder";
    const W = 1240;
    const H = 1754;
    const M = 76;
    const CW = W - M * 2;
    const FOOTER_H = 70;
    const SAFE_BOTTOM = H - FOOTER_H - 36;

    const sealUrl = safeImageSrc(biz.sealDataUrl) || renderOfficialSealDataUrl({
      topText: biz.name || "MILA HOSPITALITY CONSULTANT",
      bottomText: d.place || "BENGALURU • INDIA",
      centerSub: isFounder ? "FOUNDER DEED" : "MOU COPY",
      regNo: biz.udyamNumber || ""
    });

    const sigPromises = isFounder
      ? (d.founders || []).map((f, i) => loadImageSafe(f.signatureDataUrl || (i === 0 && !f.sigRemoved ? biz.signatureDataUrl : "")))
      : [
          loadImageSafe(d.firstPartySignatureDataUrl || (!d.firstPartySigRemoved ? biz.signatureDataUrl : "") || ""),
          loadImageSafe(d.secondPartySignatureDataUrl || "")
        ];

    const [logoImg, sealImg, ...sigImgs] = await Promise.all([
      loadImageSafe(biz.logoDataUrl || defaultLogoPath || "./icon-192.png"),
      loadImageSafe(sealUrl),
      ...sigPromises
    ]);

    const canvases = [];
    let canvas, ctx, y;

    const startNewPage = (isFirst) => {
      canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      ctx = canvas.getContext("2d");
      canvases.push(canvas);

      // Crisp executive white paper with subtle gold top ribbon & delicate border
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);

      const grad = ctx.createLinearGradient(0, 0, W, 0);
      grad.addColorStop(0, "#7e5f2d");
      grad.addColorStop(0.5, "#d6bd96");
      grad.addColorStop(1, "#7e5f2d");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, 14);

      ctx.strokeStyle = "#e8dec8";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(24, 24, W - 48, H - 48);

      if (logoImg) {
        ctx.save();
        ctx.globalAlpha = 0.032;
        const wmSize = 360;
        ctx.drawImage(logoImg, (W - wmSize) / 2, (H - wmSize) / 2, wmSize, wmSize);
        ctx.restore();
      }

      if (!isFirst) {
        ctx.textAlign = "left";
        ctx.fillStyle = "#8a682d";
        ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(`${d.title || (isFounder ? "FOUNDERS' AGREEMENT" : "MEMORANDUM OF UNDERSTANDING")}  —  ${biz.name || "MILA Hospitality Consultant"}`, M, 62);
        ctx.textAlign = "right";
        ctx.fillStyle = "#6f6659";
        ctx.font = "600 14.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(`Ref: ${d.docNumber || "—"}`, W - M, 62);
        ctx.strokeStyle = "#e2d6bc";
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(M, 76); ctx.lineTo(W - M, 76); ctx.stroke();
        y = 108;
      } else {
        y = 58;
      }
    };

    const ensureSpace = (needed) => {
      if (y + needed > SAFE_BOTTOM) startNewPage(false);
    };

    startNewPage(true);

    // ---- MASTHEAD (matches Proposal & Quotation header) ----
    let brandX = M;
    if (logoImg) {
      ctx.save();
      drawRoundedRect(ctx, M, y, 88, 88, 14);
      ctx.fillStyle = "#141816";
      ctx.fill();
      ctx.clip();
      ctx.drawImage(logoImg, M, y, 88, 88);
      ctx.restore();
      ctx.strokeStyle = "#c9ac78";
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, M, y, 88, 88, 14);
      ctx.stroke();
      brandX = M + 106;
    }

    let leftY = y + 24;
    ctx.textAlign = "left";
    ctx.fillStyle = "#171410";
    ctx.font = "bold 26px Georgia, serif";
    const pdfOrgName = isFounder ? (d.companyName || biz.name || "MILA Hospitality Consultant") : (d.firstPartyName || biz.name || "MILA Hospitality Consultant");
    const pdfOrgTag = isFounder ? (d.entityType || "Hospitality Venture") : (biz.tagline || "");
    ctx.fillText(wrapCanvasText(ctx, pdfOrgName, 560)[0] || pdfOrgName, brandX, leftY);
    leftY += 20;

    if (pdfOrgTag) {
      ctx.fillStyle = "#8f6f39";
      ctx.font = "bold 11.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(wrapCanvasText(ctx, pdfOrgTag.toUpperCase(), 560)[0] || pdfOrgTag.toUpperCase(), brandX, leftY);
      leftY += 19;
    }

    ctx.fillStyle = "#4e473e";
    ctx.font = "14px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const infoLines = [
      biz.address,
      [biz.phone, biz.email].filter(Boolean).join("   •   "),
      biz.website,
      [biz.gstin ? `GSTIN: ${biz.gstin}` : "", biz.pan ? `PAN: ${biz.pan}` : ""].filter(Boolean).join("   |   ")
    ].filter(Boolean);
    infoLines.forEach((ln) => {
      wrapCanvasText(ctx, ln, 540).slice(0, 1).forEach((s) => {
        ctx.fillText(s, brandX, leftY);
        leftY += 18;
      });
    });
    if (biz.udyamNumber) {
      ctx.fillStyle = "#7c5f2b";
      ctx.font = "bold 13.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(`MSME / Udyam Reg. No: ${biz.udyamNumber}`, brandX, leftY + 1);
      leftY += 18;
    }

    // Right metadata block
    let rightY = y + 14;
    ctx.textAlign = "right";
    const stText = statusLabel(d.status).toUpperCase();
    ctx.font = "bold 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    const pillW = ctx.measureText(stText).width + 26;
    drawRoundedRect(ctx, W - M - pillW, rightY - 14, pillW, 24, 12);
    ctx.fillStyle = d.status === "SIGNED" ? "#eaf8f1" : "#f4f1ea";
    ctx.fill();
    ctx.strokeStyle = d.status === "SIGNED" ? "#8fd1b0" : "#d0c5b0";
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = d.status === "SIGNED" ? "#16653d" : "#5e5444";
    ctx.fillText(stText, W - M - 13, rightY + 2);
    rightY += 28;

    const metaPairs = [
      ["Ref No.", d.docNumber || "—"],
      ["Date", formatDisplayDate(d.effectiveDate)],
      ["Place", d.place || "Bengaluru, Karnataka"]
    ];
    if (!isFounder) metaPairs.push(["Validity", d.validityPeriod || "12 Months"]);
    metaPairs.forEach(([k, v]) => {
      ctx.fillStyle = "#766d5f";
      ctx.font = "600 13.5px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(k + ":", W - M - 185, rightY);
      ctx.fillStyle = "#171410";
      ctx.font = "bold 13.5px -apple-system, BlinkMacSystemFont, sans-serif";
      const valStr = wrapCanvasText(ctx, String(v), 178)[0] || String(v);
      ctx.fillText(valStr, W - M, rightY);
      rightY += 22;
    });

    y = Math.max(leftY, rightY, y + 98) + 16;
    ctx.strokeStyle = "#dfd4be";
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(M, y); ctx.lineTo(W - M, y); ctx.stroke();
    y += 30;

    // ---- TITLE BAND ----
    ctx.textAlign = "center";
    ctx.fillStyle = "#171410";
    ctx.font = "bold 30px Georgia, serif";
    wrapCanvasText(ctx, (d.title || (isFounder ? "FOUNDERS' AGREEMENT" : "MEMORANDUM OF UNDERSTANDING (MOU)")).toUpperCase(), CW - 40).forEach((ln) => {
      ctx.fillText(ln, W / 2, y);
      y += 36;
    });
    if (d.subtitle) {
      ctx.fillStyle = "#7c5f2b";
      ctx.font = "italic 17px Georgia, serif";
      wrapCanvasText(ctx, d.subtitle, CW - 60).forEach((ln) => {
        ctx.fillText(ln, W / 2, y);
        y += 22;
      });
    }
    const badgeStr = isFounder
      ? `${d.entityType || "Venture"}  •  ${d.registeredCity || "Bengaluru, India"}`
      : bindingLabel(d.bindingMode);
    const bText = badgeStr.toUpperCase();
    const maxPillW = CW - 36;
    let badgeFontSize = 12.5;
    ctx.font = `bold ${badgeFontSize}px -apple-system, BlinkMacSystemFont, sans-serif`;
    while (badgeFontSize > 9.5 && ctx.measureText(bText).width + 32 > maxPillW) {
      badgeFontSize -= 0.5;
      ctx.font = `bold ${badgeFontSize}px -apple-system, BlinkMacSystemFont, sans-serif`;
    }
    const bLines = wrapCanvasText(ctx, bText, maxPillW - 32);
    const bWidth = Math.min(maxPillW, Math.max(...bLines.map((ln) => ctx.measureText(ln).width)) + 34);
    const bHeight = bLines.length > 1 ? 16 + bLines.length * (badgeFontSize + 5) : 28;
    y += 8;
    drawRoundedRect(ctx, (W - bWidth) / 2, y, bWidth, bHeight, 14);
    ctx.fillStyle = "#faf4e6";
    ctx.fill();
    ctx.strokeStyle = "#c9ae74";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = "#6a501e";
    bLines.forEach((ln, bi) => {
      const ly = bLines.length > 1 ? y + 12 + badgeFontSize + bi * (badgeFontSize + 5) : y + 18;
      ctx.fillText(ln, W / 2, ly);
    });
    y += bHeight + 20;

    // ---- HELPER: Draw KPI Strip ----
    const drawKpiStrip = (items) => {
      ensureSpace(86);
      const gap = 14;
      const boxW = (CW - gap * (items.length - 1)) / items.length;
      items.forEach((it, idx) => {
        const bx = M + idx * (boxW + gap);
        drawRoundedRect(ctx, bx, y, boxW, 68, 8);
        ctx.fillStyle = it.bg || "#faf5e8";
        ctx.fill();
        ctx.strokeStyle = it.border || "#e1d4b8";
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.textAlign = "left";
        ctx.fillStyle = "#7c6844";
        ctx.font = "bold 10.5px -apple-system, BlinkMacSystemFont, sans-serif";
        ctx.fillText(it.label.toUpperCase(), bx + 14, y + 22);
        ctx.fillStyle = it.valColor || "#171410";
        ctx.font = "bold 16.5px Georgia, serif";
        const valLine = wrapCanvasText(ctx, String(it.value || "—"), boxW - 24)[0] || "—";
        ctx.fillText(valLine, bx + 14, y + 48);
      });
      y += 88;
    };

    // ---- HELPER: Draw Note Box ----
    const drawNoteBox = (kicker, text) => {
      if (!text || !String(text).trim()) return;
      ctx.font = "15px -apple-system, BlinkMacSystemFont, sans-serif";
      const lines = wrapCanvasText(ctx, text, CW - 44);
      const boxH = 38 + lines.length * 22;
      ensureSpace(boxH + 14);
      ctx.fillStyle = "#fbf6e8";
      ctx.fillRect(M, y, CW, boxH);
      ctx.fillStyle = "#9f7d40";
      ctx.fillRect(M, y, 5, boxH);
      ctx.textAlign = "left";
      ctx.fillStyle = "#8a682d";
      ctx.font = "bold 11.5px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(kicker.toUpperCase(), M + 18, y + 22);
      ctx.fillStyle = "#362e22";
      ctx.font = "14.5px -apple-system, BlinkMacSystemFont, sans-serif";
      let ly = y + 44;
      lines.forEach((ln) => {
        ctx.fillText(ln, M + 18, ly);
        ly += 22;
      });
      y += boxH + 18;
    };

    // ---- MODE-SPECIFIC SUMMARY SECTION ----
    if (isFounder) {
      const founders = Array.isArray(d.founders) ? d.founders : [];
      const totalPct = founders.reduce((acc, f) => acc + parsePct(f.equityPct), 0);
      const pctOk = Math.abs(totalPct - 100) < 0.01;
      drawKpiStrip([
        {
          label: "Total Equity",
          value: `${totalPct.toFixed(totalPct % 1 === 0 ? 0 : 2)}%${pctOk ? " (Balanced)" : " (!)"}`,
          bg: pctOk ? "#edf9f2" : "#fef7e6",
          border: pctOk ? "#9bd6b5" : "#ead08c",
          valColor: pctOk ? "#16653d" : "#92600e"
        },
        { label: "Vesting Period", value: d.vestingPeriod || "4 Years" },
        { label: "Cliff Period", value: d.cliffPeriod || "1 Year" },
        { label: "Lock-In Period", value: d.lockInPeriod || "2 Years" }
      ]);

      // Venture bar
      ensureSpace(64);
      drawRoundedRect(ctx, M, y, CW, 50, 8);
      ctx.fillStyle = "#f9f6ef";
      ctx.fill();
      ctx.strokeStyle = "#e5dbc5";
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.fillStyle = "#8a682d";
      ctx.font = "bold 10.5px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText("COMPANY / VENTURE:", M + 16, y + 20);
      ctx.fillStyle = "#171410";
      ctx.font = "bold 16px Georgia, serif";
      ctx.fillText(`${d.companyName || biz.name}   —   ${d.entityType || "Hospitality Venture"}`, M + 16, y + 40);
      y += 70;

      // Equity Cap-Table
      ensureSpace(120);
      ctx.textAlign = "left";
      ctx.fillStyle = "#1b160e";
      ctx.font = "bold 16px Georgia, serif";
      ctx.fillText("FOUNDERS & EQUITY CAP-TABLE SCHEDULE", M, y);
      y += 12;
      ctx.strokeStyle = "#b5945b";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(M, y); ctx.lineTo(W - M, y); ctx.stroke();
      y += 12;

      const cols = [
        { label: "#", w: 48 },
        { label: "FOUNDER NAME & CONTACT", w: 280 },
        { label: "ROLE / TITLE", w: 245 },
        { label: "CAPITAL (₹)", w: 155 },
        { label: "EQUITY %", w: 110 },
        { label: "VESTING", w: CW - 838 }
      ];

      // Header row
      let cx = M;
      ctx.fillStyle = "#1b1711";
      ctx.fillRect(M, y, CW, 36);
      ctx.fillStyle = "#ead39c";
      ctx.font = "bold 11.5px -apple-system, BlinkMacSystemFont, sans-serif";
      cols.forEach((col) => {
        ctx.fillText(col.label, cx + 10, y + 22);
        cx += col.w;
      });
      y += 36;

      founders.forEach((f, idx) => {
        ctx.font = "13.5px -apple-system, BlinkMacSystemFont, sans-serif";
        const nameLines = wrapCanvasText(ctx, `${f.name || "—"}${f.email ? "\n" + f.email : ""}`, cols[1].w - 18);
        const roleLines = wrapCanvasText(ctx, f.role || "—", cols[2].w - 18);
        const vestLines = wrapCanvasText(ctx, f.vesting || d.vestingPeriod || "—", cols[5].w - 18);
        const rowLines = Math.max(nameLines.length, roleLines.length, vestLines.length, 1);
        const rowH = Math.max(42, rowLines * 19 + 18);
        ensureSpace(rowH + 8);

        ctx.fillStyle = idx % 2 === 0 ? "#ffffff" : "#faf7f0";
        ctx.fillRect(M, y, CW, rowH);
        ctx.strokeStyle = "#dfd3ba";
        ctx.lineWidth = 1;
        ctx.strokeRect(M, y, CW, rowH);

        let rx = M;
        ctx.fillStyle = "#1c1710";
        ctx.font = "bold 13.5px -apple-system, BlinkMacSystemFont, sans-serif";
        ctx.fillText(String(idx + 1), rx + 12, y + 24);
        rx += cols[0].w;

        nameLines.forEach((ln, li) => {
          ctx.fillStyle = li === 0 ? "#171410" : "#6c604e";
          ctx.font = li === 0 ? "bold 13.5px -apple-system, BlinkMacSystemFont, sans-serif" : "12px -apple-system, BlinkMacSystemFont, sans-serif";
          ctx.fillText(ln, rx + 10, y + 24 + li * 18);
        });
        rx += cols[1].w;

        ctx.fillStyle = "#2b2419";
        ctx.font = "13px -apple-system, BlinkMacSystemFont, sans-serif";
        roleLines.forEach((ln, li) => ctx.fillText(ln, rx + 10, y + 24 + li * 18));
        rx += cols[2].w;

        ctx.fillStyle = "#171410";
        ctx.font = "600 13.5px -apple-system, BlinkMacSystemFont, sans-serif";
        ctx.fillText(f.capitalInr ? `₹${f.capitalInr}` : "—", rx + 10, y + 24);
        rx += cols[3].w;

        ctx.fillStyle = "#16653d";
        ctx.font = "bold 14.5px -apple-system, BlinkMacSystemFont, sans-serif";
        ctx.fillText(`${f.equityPct || "0"}%`, rx + 10, y + 24);
        rx += cols[4].w;

        ctx.fillStyle = "#3c3428";
        ctx.font = "12.5px -apple-system, BlinkMacSystemFont, sans-serif";
        vestLines.forEach((ln, li) => ctx.fillText(ln, rx + 10, y + 24 + li * 18));

        y += rowH;
      });
      y += 22;
    } else {
      // MOU: Side-by-side First & Second Party cards
      const gap = 18;
      const boxW = (CW - gap) / 2;
      const p1Lines = [
        { text: d.firstPartyName || biz.name, bold: true, size: 16 },
        { text: d.firstPartyAddress || biz.address },
        { text: `Rep: ${d.firstPartySignatory || "Authorized Signatory"}${d.firstPartyRole ? " (" + d.firstPartyRole + ")" : ""}` },
        d.firstPartyContact ? { text: d.firstPartyContact } : null
      ].filter(Boolean);
      const p2Lines = [
        { text: d.secondPartyName || "[Client / Partner Organization Name]", bold: true, size: 16 },
        { text: d.secondPartyAddress || "[Registered / Property Address]" },
        { text: `Rep: ${d.secondPartySignatory || "[Authorized Signatory]"}${d.secondPartyRole ? " (" + d.secondPartyRole + ")" : ""}` },
        d.secondPartyContact ? { text: d.secondPartyContact } : null
      ].filter(Boolean);

      ctx.font = "13.5px -apple-system, BlinkMacSystemFont, sans-serif";
      const calcBoxH = (arr) => {
        let h = 42;
        arr.forEach((it) => {
          ctx.font = (it.bold ? "bold " : "") + (it.size || 13.5) + "px -apple-system, BlinkMacSystemFont, sans-serif";
          h += wrapCanvasText(ctx, it.text, boxW - 28).length * ((it.size || 13.5) + 6) + 2;
        });
        return h + 14;
      };
      const partyH = Math.max(calcBoxH(p1Lines), calcBoxH(p2Lines), 130);
      ensureSpace(partyH + 16);

      const drawPartyCard = (bx, kicker, lines) => {
        drawRoundedRect(ctx, bx, y, boxW, partyH, 9);
        ctx.fillStyle = "#f9f6ef";
        ctx.fill();
        ctx.strokeStyle = "#e2d6be";
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.textAlign = "left";
        ctx.fillStyle = "#8f6f39";
        ctx.font = "bold 11px -apple-system, BlinkMacSystemFont, sans-serif";
        ctx.fillText(kicker.toUpperCase(), bx + 16, y + 24);
        let ly = y + 48;
        lines.forEach((it) => {
          const sz = it.size || 13.5;
          ctx.fillStyle = it.bold ? "#171410" : "#443c32";
          ctx.font = (it.bold ? "bold " : "") + sz + (it.bold ? "px Georgia, serif" : "px -apple-system, BlinkMacSystemFont, sans-serif");
          wrapCanvasText(ctx, it.text, boxW - 30).forEach((ln) => {
            ctx.fillText(ln, bx + 16, ly);
            ly += sz + 6;
          });
          ly += 2;
        });
      };
      drawPartyCard(M, "First Party", p1Lines);
      drawPartyCard(M + boxW + gap, "Second Party", p2Lines);
      y += partyH + 18;

      drawKpiStrip([
        { label: "Project / Mandate", value: d.projectTitle || "—" },
        { label: "Location", value: d.projectLocation || "—" },
        { label: "Validity Period", value: d.validityPeriod || "12 Months" },
        { label: "Effective Date", value: formatDisplayDate(d.effectiveDate) }
      ]);

      drawNoteBox("Executive Scope Summary", d.scopeSummary);
    }

    // ---- FORMAL NUMBERED CLAUSES ----
    (d.clauses || []).forEach((c) => {
      const heading = String(c.title || "CLAUSE").toUpperCase();
      ctx.font = "15px Georgia, serif";
      const bodyLines = wrapCanvasText(ctx, c.body || "", CW - 8);
      ensureSpace(74);

      ctx.textAlign = "left";
      ctx.fillStyle = "#18130c";
      ctx.font = "bold 15.5px Georgia, serif";
      ctx.fillText(heading, M, y + 14);
      y += 22;
      ctx.strokeStyle = "#e6dcc7";
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(M, y); ctx.lineTo(W - M, y); ctx.stroke();
      y += 18;

      ctx.fillStyle = "#241f18";
      ctx.font = "15px Georgia, serif";
      bodyLines.forEach((ln) => {
        if (y + 24 > SAFE_BOTTOM) startNewPage(false);
        if (ln === "") { y += 10; return; }
        ctx.fillText(ln, M, y);
        y += 23;
      });
      y += 16;
    });

    if (isFounder) {
      drawNoteBox(
        "Legal Note",
        "This Founders' Agreement draft is prepared for alignment and review. Independent legal counsel review and applicable Indian stamp duty, notarization, and ROC/LLP filings should be completed prior to statutory execution."
      );
    } else {
      drawNoteBox("Commercial / Quotation Reference", d.commercialTerms);
    }

    // ---- SIGNATURES ----
    const sigEntries = isFounder
      ? (d.founders || []).map((f, i) => ({
          title: f.name || `Founder ${i + 1}`,
          sub: `${f.role || "Founder"}  •  Equity: ${f.equityPct || "0"}%`,
          hint: "Signature & Date",
          img: sigImgs[i] || null
        }))
      : [
          {
            title: `For ${d.firstPartyName || biz.name}`,
            sub: `${d.firstPartySignatory || "Authorized Signatory"}${d.firstPartyRole ? " — " + d.firstPartyRole : ""}`,
            hint: "Authorized Signatory • Date & Stamp",
            img: sigImgs[0] || null
          },
          {
            title: `For ${d.secondPartyName || "Second Party"}`,
            sub: `${d.secondPartySignatory || "Authorized Signatory"}${d.secondPartyRole ? " — " + d.secondPartyRole : ""}`,
            hint: "Authorized Signatory • Date & Stamp",
            img: sigImgs[1] || null
          }
        ];

    const sigGap = 24;
    const sigW = (CW - sigGap) / 2;
    const sigRowH = 152;
    for (let i = 0; i < sigEntries.length; i += 2) {
      ensureSpace(sigRowH + 14);
      const row = sigEntries.slice(i, i + 2);
      row.forEach((se, j) => {
        const sx = M + j * (sigW + sigGap);
        drawRoundedRect(ctx, sx, y, sigW, sigRowH - 12, 8);
        ctx.fillStyle = "#fdfaf3";
        ctx.fill();
        ctx.strokeStyle = "#e3d7be";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        if (se.img) {
          const ratio = Math.min(200 / se.img.width, 54 / se.img.height, 1.5);
          const iw = se.img.width * ratio;
          const ih = se.img.height * ratio;
          ctx.drawImage(se.img, sx + 16, y + 66 - ih, iw, ih);
        }
        ctx.strokeStyle = "#2b2419";
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(sx + 16, y + 74); ctx.lineTo(sx + sigW - 16, y + 74); ctx.stroke();

        ctx.textAlign = "left";
        ctx.fillStyle = "#171410";
        ctx.font = "bold 14.5px Georgia, serif";
        ctx.fillText(wrapCanvasText(ctx, se.title, sigW - 32)[0] || "", sx + 16, y + 96);
        ctx.fillStyle = "#4b4235";
        ctx.font = "12.5px -apple-system, BlinkMacSystemFont, sans-serif";
        ctx.fillText(wrapCanvasText(ctx, se.sub, sigW - 32)[0] || "", sx + 16, y + 115);
        ctx.fillStyle = "#7a6f5f";
        ctx.font = "11px -apple-system, BlinkMacSystemFont, sans-serif";
        ctx.fillText(se.hint, sx + 16, y + 131);
      });
      y += sigRowH + 8;
    }

    // ---- SEAL + WITNESSES ----
    ensureSpace(195);
    if (sealImg) {
      const sRatio = Math.min(130 / sealImg.width, 130 / sealImg.height);
      const sw = sealImg.width * sRatio;
      const sh = sealImg.height * sRatio;
      ctx.drawImage(sealImg, W - M - sw, y, sw, sh);
    }
    ctx.textAlign = "left";
    ctx.fillStyle = "#7a6a4b";
    ctx.font = "italic 13px Georgia, serif";
    ctx.fillText(`Executed at ${d.place || "Bengaluru, Karnataka"} on ${formatLongDate(d.effectiveDate)}.`, M, y + 48);
    y += 126;

    ctx.strokeStyle = "#cbbba0";
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(M, y); ctx.lineTo(W - M, y); ctx.stroke();
    ctx.setLineDash([]);
    y += 22;

    const wGap = 36;
    const wCol = (CW - wGap) / 2;
    ["WITNESS 1:", "WITNESS 2:"].forEach((lbl, idx) => {
      const wx = M + idx * (wCol + wGap);
      const nm = idx === 0 ? d.witness1Name : d.witness2Name;
      ctx.fillStyle = "#8a682d";
      ctx.font = "bold 11.5px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(lbl, wx, y);
      ctx.strokeStyle = "#3a3226";
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(wx, y + 42); ctx.lineTo(wx + wCol, y + 42); ctx.stroke();
      ctx.fillStyle = "#3a3226";
      ctx.font = "13px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(nm ? String(nm) : "Name, Signature & Date", wx, y + 60);
    });

    // ---- STAMP PAGE FOOTERS ON ALL PAGES ----
    const totalPages = canvases.length;
    canvases.forEach((pg, idx) => {
      const pctx = pg.getContext("2d");
      const fy = H - 46;
      pctx.strokeStyle = "#e6dac4";
      pctx.lineWidth = 1.2;
      pctx.beginPath(); pctx.moveTo(M, fy - 18); pctx.lineTo(W - M, fy - 18); pctx.stroke();

      pctx.textAlign = "left";
      pctx.fillStyle = "#776d5d";
      pctx.font = "600 12.5px -apple-system, BlinkMacSystemFont, sans-serif";
      pctx.fillText(`${biz.name || "MILA Hospitality Consultant"}  •  Ref: ${d.docNumber || "—"}  •  Confidential`, M, fy + 2);

      pctx.textAlign = "right";
      pctx.fillStyle = "#8a682d";
      pctx.font = "bold 12.5px -apple-system, BlinkMacSystemFont, sans-serif";
      pctx.fillText(`Page ${idx + 1} of ${totalPages}`, W - M, fy + 2);
    });

    const jpegPages = canvases.map((pg) => {
      const dataUrl = pg.toDataURL("image/jpeg", 0.90);
      const b64 = dataUrl.split(",")[1];
      const binStr = atob(b64);
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i += 1) bytes[i] = binStr.charCodeAt(i);
      return { width: W, height: H, bytes };
    });

    return buildMultiPagePdfFromJpegs(jpegPages, {
      title: `${d.docNumber || "MILA"} — ${d.title || (isFounder ? "Founders' Agreement" : "MOU")}`,
      author: biz.name || "MILA Hospitality Consultant",
      subject: isFounder ? `Founders' Agreement — ${d.companyName || biz.name}` : `MOU — ${d.secondPartyName || d.projectTitle || "Client"}`
    });
  }

  // ---------- Draft Factories ----------
  function createMouDraft(biz, presetId) {
    const preset = MOU_PRESETS.find((p) => p.id === presetId) || MOU_PRESETS[0];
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
      firstPartySignatureDataUrl: "",
      secondPartyName: "",
      secondPartyAddress: "",
      secondPartySignatory: "",
      secondPartyRole: "Owner / Director / Authorized Signatory",
      secondPartyContact: "",
      secondPartyPhone: "",
      secondPartySignatureDataUrl: "",
      scopeSummary: preset.scopeSummary,
      commercialTerms: preset.commercialTerms,
      witness1Name: "",
      witness2Name: "",
      clauses: deepClone(preset.clauses || MOU_PRESETS[0].clauses),
      updatedAt: Date.now()
    };
  }

  function createFounderDraft(biz, presetId) {
    const preset = FOUNDER_PRESETS.find((p) => p.id === presetId) || FOUNDER_PRESETS[0];
    const founders = deepClone(preset.founders);
    if (founders[0] && biz.signatoryName && biz.signatoryName !== "Authorized Signatory") {
      founders[0].name = biz.signatoryName;
    }
    if (founders[0] && biz.email) founders[0].email = biz.email;
    if (founders[0] && biz.phone) founders[0].phone = biz.phone;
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

  // ---------- Main Renderer ----------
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
      cleanPreview: false,
      busyPdf: false,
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

    const downloadPdf = async (targetDoc) => {
      const doc = targetDoc || state.draft;
      if (state.busyPdf) return;
      state.busyPdf = true;
      showToast("Generating A4 PDF...");
      try {
        persistDraft();
        const blob = await generateLegalPdfBlob(mode, doc, biz, defaultLogoPath);
        const fileName = safePdfFileName(doc, isFounder);
        triggerBlobDownload(blob, fileName);
        showToast(`Downloaded ${fileName}`);
      } catch (err) {
        showToast((err && err.message) || "Could not generate PDF.");
      } finally {
        state.busyPdf = false;
      }
    };

    const sharePdf = async (targetDoc) => {
      const doc = targetDoc || state.draft;
      if (state.busyPdf) return;
      state.busyPdf = true;
      showToast("Preparing PDF to share...");
      try {
        persistDraft();
        const blob = await generateLegalPdfBlob(mode, doc, biz, defaultLogoPath);
        const fileName = safePdfFileName(doc, isFounder);
        const file = new File([blob], fileName, { type: "application/pdf" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: doc.title || (isFounder ? "Founders' Agreement" : "MOU"),
              text: buildPlainSummary(doc)
            });
            showToast("Shared PDF!");
            return;
          } catch (shareErr) {
            if (shareErr && shareErr.name === "AbortError") return;
          }
        }
        triggerBlobDownload(blob, fileName);
        const digits = String(doc.secondPartyPhone || "").replace(/\D/g, "");
        const waUrl = digits.length >= 10
          ? `https://wa.me/${digits.length === 10 ? "91" + digits : digits}?text=${encodeURIComponent(buildPlainSummary(doc))}`
          : `https://wa.me/?text=${encodeURIComponent(buildPlainSummary(doc))}`;
        window.open(waUrl, "_blank", "noopener");
        showToast(`Downloaded ${fileName} — attach it in WhatsApp!`);
      } catch (err) {
        showToast((err && err.message) || "Could not prepare PDF.");
      } finally {
        state.busyPdf = false;
      }
    };

    const printSheet = () => {
      const wasClean = state.cleanPreview;
      state.cleanPreview = true;
      render();
      setTimeout(() => {
        window.print();
        setTimeout(() => {
          state.cleanPreview = wasClean;
          render();
        }, 300);
      }, 120);
    };

    const openSigPad = (label, currentUrl, onApply, onClear) => {
      if (window.MilaSignatureStudio && typeof window.MilaSignatureStudio.open === "function") {
        window.MilaSignatureStudio.open({
          initialName: label || "",
          currentDataUrl: currentUrl || "",
          onSave: (dataUrl) => {
            onApply(dataUrl);
            persistDraft();
            render();
            showToast("Signature applied!");
          },
          onRemove: () => {
            onClear();
            persistDraft();
            render();
            showToast("Signature removed.");
          }
        });
      } else {
        showToast("Signature pad is loading — please try again.");
      }
    };

    const pInput = (value, onInput, cls, placeholder, type) => el("input", {
      type: type || "text",
      className: "mila-p-input " + (cls || ""),
      value: value == null ? "" : value,
      placeholder: placeholder || "",
      onInput: (e) => { onInput(e.target.value); persistDraft(); }
    });

    const pTextarea = (value, onInput, cls, placeholder) => {
      const ta = el("textarea", {
        className: "mila-p-textarea " + (cls || ""),
        rows: 1,
        value: value == null ? "" : value,
        placeholder: placeholder || "",
        onInput: (e) => {
          onInput(e.target.value);
          autoGrow(e.target);
          persistDraft();
        }
      });
      requestAnimationFrame(() => autoGrow(ta));
      return ta;
    };

    const render = () => {
      container.innerHTML = "";
      const root = el("div", { className: "mila-inv-root" });
      const d = state.draft;

      // ---------- TOP ACTION BAR (matches Proposal & Quotation .mila-inv-bar) ----------
      const topBar = el("div", { className: "mila-inv-bar" }, [
        el("div", { className: "mila-inv-bar-top" }, [
          el("div", {}, [
            el("div", { className: "mila-inv-kicker", text: isFounder ? "MILA Governance & Equity Studio" : "MILA Legal & Partnership Studio" }),
            el("div", { className: "serif mila-inv-heading", text: isFounder ? "Founder Agreement (PDF)" : "Memorandum of Understanding (PDF)" })
          ]),
          el("div", { className: "mila-inv-tabs" }, [
            el("button", { type: "button", className: "mila-inv-tab" + (state.view === "sheet" ? " active" : ""), text: "Editable PDF", onClick: () => { state.view = "sheet"; render(); } }),
            el("button", { type: "button", className: "mila-inv-tab" + (state.view === "saved" ? " active" : ""), text: `Saved (${state.records.length})`, onClick: () => { state.view = "saved"; render(); } })
          ])
        ]),
        el("div", { className: "mila-inv-actions" }, [
          el("button", { type: "button", className: "mila-inv-btn mila-inv-btn-emerald", text: isFounder ? "Save Agreement" : "Save MOU", onClick: saveCurrentRecord }),
          el("button", { type: "button", className: "mila-inv-btn mila-inv-btn-gold", text: "Download PDF", onClick: () => downloadPdf(d) }),
          el("button", { type: "button", className: "mila-inv-btn mila-inv-btn-wa", text: "Share PDF", onClick: () => sharePdf(d) }),
          el("button", {
            type: "button",
            className: "mila-inv-btn mila-inv-btn-outline" + (state.cleanPreview ? " is-on" : ""),
            text: state.cleanPreview ? "Edit Inline" : "Clean Preview",
            onClick: () => { state.cleanPreview = !state.cleanPreview; render(); }
          }),
          el("button", { type: "button", className: "mila-inv-btn mila-inv-btn-outline", text: "Print", onClick: printSheet }),
          el("button", {
            type: "button",
            className: "mila-inv-btn mila-inv-btn-outline",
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
            className: "mila-inv-btn mila-inv-btn-outline",
            text: "+ New",
            onClick: () => {
              state.draft = isFounder ? createFounderDraft(biz) : createMouDraft(biz);
              persistDraft();
              state.view = "sheet";
              state.cleanPreview = false;
              render();
              showToast(`Started new ${isFounder ? "Founder Agreement" : "MOU"}: ${state.draft.docNumber}`);
            }
          })
        ]),
        el("div", { className: "mls2-presets" }, [
          el("span", { className: "mls2-preset-lbl", text: "Templates:" }),
          ...(isFounder ? FOUNDER_PRESETS : MOU_PRESETS).map((preset) =>
            el("button", {
              type: "button",
              className: "mls2-preset-chip",
              text: preset.label,
              onClick: () => {
                state.draft = isFounder ? createFounderDraft(biz, preset.id) : createMouDraft(biz, preset.id);
                persistDraft();
                state.view = "sheet";
                render();
                showToast(`Loaded: ${preset.label}`);
              }
            })
          )
        ])
      ]);
      root.appendChild(topBar);

      // ---------- SAVED RECORDS VIEW ----------
      if (state.view === "saved") {
        if (!state.records.length) {
          root.appendChild(el("div", {
            className: "mls2-empty-card",
            text: `No saved ${isFounder ? "Founder Agreements" : "MOUs"} yet. Edit directly on the sheet and click "${isFounder ? "Save Agreement" : "Save MOU"}".`
          }));
        } else {
          root.appendChild(el("div", { className: "mls2-saved-grid" }, state.records.map((rec) =>
            el("div", { className: "mls2-saved-card" }, [
              el("div", { style: "display:flex;justify-content:space-between;align-items:center;gap:8px;" }, [
                el("strong", { style: "color:var(--gold-strong,#ead5b0);font-size:13.5px;", text: rec.docNumber || "—" }),
                el("span", { className: "mila-p-status mls2-status st-" + (rec.status || "DRAFT"), text: statusLabel(rec.status) })
              ]),
              el("div", { style: "font-weight:700;color:var(--ivory,#f6efe3);font-size:14.5px;", text: isFounder ? (rec.companyName || "Venture") : (rec.secondPartyName || rec.projectTitle || "Client MOU") }),
              el("div", { style: "font-size:12px;color:var(--ivory-muted,#b8ac98);", text: `${formatDisplayDate(rec.effectiveDate)} • ${isFounder ? rec.entityType : (rec.projectLocation || "")}` }),
              el("div", { style: "display:flex;gap:7px;flex-wrap:wrap;margin-top:6px;" }, [
                el("button", { type: "button", className: "mila-inv-btn mila-inv-btn-gold", text: "Open", onClick: () => { state.draft = deepClone(rec); persistDraft(); state.view = "sheet"; render(); } }),
                el("button", { type: "button", className: "mila-inv-btn mila-inv-btn-outline", text: "Download PDF", onClick: () => downloadPdf(rec) }),
                el("button", { type: "button", className: "mila-inv-btn mila-inv-btn-wa", text: "Share", onClick: () => sharePdf(rec) }),
                el("button", {
                  type: "button",
                  className: "mila-inv-btn mila-inv-btn-danger",
                  text: "Delete",
                  onClick: () => {
                    if (!window.confirm(`Delete ${rec.docNumber}?`)) return;
                    state.records = state.records.filter((x) => x.id !== rec.id);
                    saveJson(recordsKey, state.records);
                    render();
                  }
                })
              ])
            ])
          )));
        }
        container.appendChild(root);
        return;
      }

      // ---------- EDIT HINT STRIP ----------
      if (!state.cleanPreview) {
        root.appendChild(el("div", { className: "mila-inv-hint" }, [
          el("span", { text: "Click any dotted field directly on the A4 sheet below to edit — then tap Download PDF or Share PDF." }),
          el("span", { style: "opacity:.82;font-size:11px;", text: "Auto-saves draft" })
        ]));
      }

      // ---------- FULL-WIDTH INLINE-EDITABLE EXECUTIVE A4 PAPER ----------
      const logoSrc = safeImageSrc(biz.logoDataUrl) || defaultLogoPath;
      const paper = el("div", { className: "mila-pdf-paper mls2-print-target" + (state.cleanPreview ? " preview-clean" : "") });
      paper.appendChild(el("div", { className: "mila-pdf-ribbon" }));

      const inner = el("div", { className: "mila-pdf-inner" });

      // Header Masthead (exact Proposal & Quotation look)
      const header = el("div", { className: "mila-p-header" }, [
        el("div", { className: "mila-p-brand" }, [
          el("div", { className: "mila-p-logo-btn", style: "cursor:default;" }, [
            logoSrc ? el("img", { src: logoSrc, alt: "MILA Logo" }) : null
          ]),
          el("div", { className: "mila-p-company" }, [
            el("div", { className: "mila-p-company-name", text: isFounder ? (d.companyName || biz.name) : (d.firstPartyName || biz.name) }),
            el("div", { className: "mila-p-company-tag", text: isFounder ? (d.entityType || "Hospitality Venture") : (biz.tagline || "") }),
            el("div", { className: "mila-p-meta", text: biz.address || "" }),
            el("div", { className: "mila-p-meta", text: [biz.phone, biz.email].filter(Boolean).join("   •   ") }),
            el("div", { className: "mila-p-meta", text: [biz.website, biz.gstin ? `GSTIN: ${biz.gstin}` : ""].filter(Boolean).join("   •   ") }),
            biz.udyamNumber ? el("div", { className: "mila-p-meta", style: "font-weight:700;color:#7c5f2b;", text: `MSME / Udyam Reg. No: ${biz.udyamNumber}` }) : null
          ])
        ]),
        el("div", { className: "mila-p-docmeta" }, [
          el("select", {
            className: "mila-p-select mila-p-status mls2-status st-" + (d.status || "DRAFT"),
            value: d.status || "DRAFT",
            onChange: (e) => { d.status = e.target.value; persistDraft(); render(); }
          }, STATUS_OPTIONS.map((o) => el("option", { value: o.id, text: o.label, selected: d.status === o.id }))),
          el("div", { className: "mila-p-meta-rows" }, [
            el("div", { className: "mila-p-meta-row" }, [
              el("span", { text: "Ref No." }),
              pInput(d.docNumber, (v) => { d.docNumber = v; }, "mila-p-meta-val", "MILA/DOC/2026/001")
            ]),
            el("div", { className: "mila-p-meta-row" }, [
              el("span", { text: "Date" }),
              pInput(d.effectiveDate, (v) => { d.effectiveDate = v; }, "mila-p-meta-val", "", "date")
            ]),
            el("div", { className: "mila-p-meta-row" }, [
              el("span", { text: "Place" }),
              pInput(d.place, (v) => { d.place = v; }, "mila-p-meta-val", "Bengaluru, Karnataka")
            ]),
            !isFounder ? el("div", { className: "mila-p-meta-row" }, [
              el("span", { text: "Validity" }),
              pInput(d.validityPeriod, (v) => { d.validityPeriod = v; }, "mila-p-meta-val", "12 Months")
            ]) : null
          ])
        ])
      ]);
      inner.appendChild(header);

      // Title Band
      inner.appendChild(el("div", { className: "mls2-title-band" }, [
        pInput(d.title, (v) => { d.title = v; }, "mls2-doc-title", isFounder ? "FOUNDERS' AGREEMENT" : "MEMORANDUM OF UNDERSTANDING (MOU)"),
        pInput(d.subtitle, (v) => { d.subtitle = v; }, "mls2-doc-sub", "Subtitle / Legal Purpose"),
        el("div", { className: "mls2-badge-row" }, [
          isFounder
            ? el("span", { className: "mls2-badge-pill" }, [
                el("select", {
                  className: "mila-p-select",
                  value: d.entityType,
                  onChange: (e) => { d.entityType = e.target.value; persistDraft(); render(); }
                }, ENTITY_TYPES.map((t) => el("option", { value: t, text: t, selected: d.entityType === t })))
              ])
            : el("span", { className: "mls2-badge-pill" }, [
                el("select", {
                  className: "mila-p-select",
                  value: d.bindingMode,
                  onChange: (e) => { d.bindingMode = e.target.value; persistDraft(); }
                }, MOU_BINDING_OPTIONS.map((b) => el("option", { value: b.id, text: b.label, selected: d.bindingMode === b.id })))
              ])
        ])
      ]));

      // Mode-specific body sections
      if (isFounder) {
        const founders = Array.isArray(d.founders) ? d.founders : (d.founders = []);
        const totalPct = founders.reduce((acc, f) => acc + parsePct(f.equityPct), 0);
        const pctOk = Math.abs(totalPct - 100) < 0.01;

        // Venture details bar
        inner.appendChild(el("div", { className: "mls2-venture-box" }, [
          el("div", { className: "mls2-venture-fld" }, [
            el("label", { text: "Company / Venture Name" }),
            pInput(d.companyName, (v) => { d.companyName = v; }, "", "Company or Hospitality Venture Name")
          ]),
          el("div", { className: "mls2-venture-fld" }, [
            el("label", { text: "Registered City" }),
            pInput(d.registeredCity, (v) => { d.registeredCity = v; }, "", "Bengaluru, Karnataka, India")
          ]),
          el("div", { className: "mls2-venture-fld" }, [
            el("label", { text: "Arbitration Seat" }),
            pInput(d.arbitrationSeat, (v) => { d.arbitrationSeat = v; }, "", "Bengaluru, Karnataka")
          ])
        ]));

        // 4 KPI Cards (live equity validator)
        const equityCard = el("div", { className: "mls2-kpi-card " + (pctOk ? "is-ok" : "is-warn") }, [
          el("div", { className: "mls2-kpi-lbl", text: "Total Equity" }),
          el("div", { className: "mls2-kpi-big", text: `${totalPct.toFixed(totalPct % 1 === 0 ? 0 : 2)}%` }),
          el("div", { className: "mls2-kpi-note", text: pctOk ? "✓ Balanced at 100%" : "Should total 100%" })
        ]);
        const updateEquityBadge = () => {
          const t = (d.founders || []).reduce((acc, f) => acc + parsePct(f.equityPct), 0);
          const ok = Math.abs(t - 100) < 0.01;
          equityCard.className = "mls2-kpi-card " + (ok ? "is-ok" : "is-warn");
          equityCard.querySelector(".mls2-kpi-big").textContent = `${t.toFixed(t % 1 === 0 ? 0 : 2)}%`;
          equityCard.querySelector(".mls2-kpi-note").textContent = ok ? "✓ Balanced at 100%" : "Should total 100%";
        };

        inner.appendChild(el("div", { className: "mls2-kpi-strip" }, [
          equityCard,
          el("div", { className: "mls2-kpi-card" }, [
            el("div", { className: "mls2-kpi-lbl", text: "Vesting Period" }),
            pInput(d.vestingPeriod, (v) => { d.vestingPeriod = v; }, "mls2-kpi-val", "4 Years")
          ]),
          el("div", { className: "mls2-kpi-card" }, [
            el("div", { className: "mls2-kpi-lbl", text: "Cliff Period" }),
            pInput(d.cliffPeriod, (v) => { d.cliffPeriod = v; }, "mls2-kpi-val", "1 Year")
          ]),
          el("div", { className: "mls2-kpi-card" }, [
            el("div", { className: "mls2-kpi-lbl", text: "Lock-In Period" }),
            pInput(d.lockInPeriod, (v) => { d.lockInPeriod = v; }, "mls2-kpi-val", "2 Years")
          ])
        ]));

        // Inline Founders Cap-Table
        inner.appendChild(el("div", { className: "mls2-sec-head" }, [
          el("h3", { text: "Founders & Equity Cap-Table Schedule" })
        ]));
        inner.appendChild(el("div", { className: "mls2-table-wrap" }, [
          el("table", { className: "mls2-table" }, [
            el("thead", {}, el("tr", {}, [
              el("th", { style: "width:34px;", text: "#" }),
              el("th", { text: "Founder Name / Email" }),
              el("th", { text: "Role / Title" }),
              el("th", { style: "width:110px;", text: "Capital (₹)" }),
              el("th", { style: "width:80px;", text: "Equity %" }),
              el("th", { style: "width:138px;", text: "Vesting" }),
              el("th", { className: "editor-only", style: "width:38px;", text: "" })
            ])),
            el("tbody", {}, founders.map((f, idx) =>
              el("tr", {}, [
                el("td", { style: "font-weight:700;padding-top:9px;", text: String(idx + 1) }),
                el("td", {}, [
                  pInput(f.name, (v) => { f.name = v; }, "", "Full Name"),
                  pInput(f.email, (v) => { f.email = v; }, "", "Email (optional)", "email")
                ]),
                el("td", {}, [pInput(f.role, (v) => { f.role = v; }, "", "Founder / Director")]),
                el("td", {}, [pInput(f.capitalInr, (v) => { f.capitalInr = v; }, "", "5,00,000")]),
                el("td", {}, [
                  el("input", {
                    type: "text",
                    className: "mila-p-input",
                    style: "font-weight:700;color:#16653d;",
                    value: f.equityPct == null ? "" : f.equityPct,
                    placeholder: "50",
                    onInput: (e) => { f.equityPct = e.target.value; persistDraft(); updateEquityBadge(); }
                  })
                ]),
                el("td", {}, [pInput(f.vesting, (v) => { f.vesting = v; }, "", "4 Yrs (1-Yr Cliff)")]),
                el("td", { className: "editor-only", style: "text-align:center;" }, [
                  founders.length > 2
                    ? el("button", {
                        type: "button",
                        className: "mls2-row-del",
                        title: "Remove Founder",
                        text: "×",
                        onClick: () => { founders.splice(idx, 1); persistDraft(); render(); }
                      })
                    : null
                ])
              ])
            ))
          ])
        ]));
        inner.appendChild(el("button", {
          type: "button",
          className: "mls2-add-inline editor-only",
          text: "+ Add Co-Founder / Partner",
          onClick: () => {
            founders.push({ name: "", role: "Co-Founder & Director", email: "", phone: "", capitalInr: "0", equityPct: "0", vesting: d.vestingPeriod || "4 Years (1-Yr Cliff)", signatureDataUrl: "" });
            persistDraft();
            render();
          }
        }));
      } else {
        const knownClients = buildKnownClients();
        // Side-by-side FIRST & SECOND PARTY boxes (matches PREPARED FOR in Proposal & Quotation!)
        inner.appendChild(el("div", { className: "mls2-parties" }, [
          el("div", { className: "mls2-party-card" }, [
            el("div", { className: "mls2-party-head" }, [
              el("span", { className: "mls2-party-kicker", text: "First Party (Consultant)" })
            ]),
            pInput(d.firstPartyName, (v) => { d.firstPartyName = v; }, "mls2-party-name", "MILA Hospitality Consultant"),
            pInput(d.firstPartyAddress, (v) => { d.firstPartyAddress = v; }, "mls2-party-line", "Registered Office Address"),
            el("div", { className: "mls2-party-grid2" }, [
              pInput(d.firstPartySignatory, (v) => { d.firstPartySignatory = v; }, "mls2-party-line", "Authorized Signatory"),
              pInput(d.firstPartyRole, (v) => { d.firstPartyRole = v; }, "mls2-party-line", "Designation")
            ]),
            pInput(d.firstPartyContact, (v) => { d.firstPartyContact = v; }, "mls2-party-line", "Phone • Email")
          ]),
          el("div", { className: "mls2-party-card" }, [
            el("div", { className: "mls2-party-head" }, [
              el("span", { className: "mls2-party-kicker", text: "Second Party (Prepared For)" }),
              knownClients.length
                ? el("select", {
                    className: "mls2-autofill editor-only",
                    onChange: (e) => {
                      const chosen = knownClients[Number(e.target.value)];
                      if (!chosen) return;
                      d.secondPartyName = chosen.name;
                      d.secondPartySignatory = chosen.contact;
                      d.secondPartyPhone = chosen.phone;
                      d.secondPartyContact = chosen.phone || "";
                      d.secondPartyAddress = chosen.addr;
                      persistDraft();
                      render();
                      showToast(`Autofilled ${chosen.name}`);
                    }
                  }, [
                    el("option", { value: "", text: "Autofill Client / Lead..." }),
                    ...knownClients.map((c, idx) => el("option", { value: String(idx), text: c.name }))
                  ])
                : null
            ]),
            pInput(d.secondPartyName, (v) => { d.secondPartyName = v; }, "mls2-party-name", "Client Company / Hotel / Café"),
            pInput(d.secondPartyAddress, (v) => { d.secondPartyAddress = v; }, "mls2-party-line", "Property / Registered Address"),
            el("div", { className: "mls2-party-grid2" }, [
              pInput(d.secondPartySignatory, (v) => { d.secondPartySignatory = v; }, "mls2-party-line", "Signatory Name"),
              pInput(d.secondPartyRole, (v) => { d.secondPartyRole = v; }, "mls2-party-line", "Owner / Director")
            ]),
            pInput(d.secondPartyPhone || d.secondPartyContact, (v) => { d.secondPartyPhone = v; d.secondPartyContact = v; }, "mls2-party-line", "WhatsApp / Phone & Email")
          ])
        ]));

        // 4 KPI Terms Bar
        inner.appendChild(el("div", { className: "mls2-kpi-strip" }, [
          el("div", { className: "mls2-kpi-card" }, [
            el("div", { className: "mls2-kpi-lbl", text: "Project / Mandate" }),
            pInput(d.projectTitle, (v) => { d.projectTitle = v; }, "mls2-kpi-val", "Proposed Venture")
          ]),
          el("div", { className: "mls2-kpi-card" }, [
            el("div", { className: "mls2-kpi-lbl", text: "Location" }),
            pInput(d.projectLocation, (v) => { d.projectLocation = v; }, "mls2-kpi-val", "City / State")
          ]),
          el("div", { className: "mls2-kpi-card" }, [
            el("div", { className: "mls2-kpi-lbl", text: "Validity Period" }),
            pInput(d.validityPeriod, (v) => { d.validityPeriod = v; }, "mls2-kpi-val", "12 Months")
          ]),
          el("div", { className: "mls2-kpi-card" }, [
            el("div", { className: "mls2-kpi-lbl", text: "Effective Date" }),
            el("div", { className: "mls2-kpi-val", style: "padding:3px 2px;", text: formatDisplayDate(d.effectiveDate) })
          ])
        ]));

        // Executive Scope Summary
        inner.appendChild(el("div", { className: "mls2-note-box" }, [
          el("div", { className: "mls2-note-kicker", text: "Executive Scope Summary" }),
          pTextarea(d.scopeSummary, (v) => { d.scopeSummary = v; }, "mls2-note-text", "Brief overview of collaboration scope...")
        ]));
      }

      // ---- INLINE FORMAL CLAUSES ----
      inner.appendChild(el("div", { className: "mls2-sec-head" }, [
        el("h3", { text: "Terms & Formal Clauses" })
      ]));
      (d.clauses || []).forEach((c, idx) => {
        inner.appendChild(el("div", { className: "mls2-clause" }, [
          el("div", { className: "mls2-clause-head" }, [
            pInput(c.title, (v) => { c.title = v; }, "mls2-clause-title", `${idx + 1}. CLAUSE HEADING`),
            el("button", {
              type: "button",
              className: "mls2-row-del editor-only",
              title: "Remove Clause",
              text: "×",
              onClick: () => { d.clauses.splice(idx, 1); persistDraft(); render(); }
            })
          ]),
          pTextarea(c.body, (v) => { c.body = v; }, "mls2-clause-body", "Enter clause legal text...")
        ]));
      });
      inner.appendChild(el("button", {
        type: "button",
        className: "mls2-add-inline editor-only",
        text: "+ Add Custom Clause",
        onClick: () => {
          d.clauses.push({ title: `${(d.clauses || []).length + 1}. ADDITIONAL PROVISION`, body: "" });
          persistDraft();
          render();
        }
      }));

      // Legal Note / Commercial Reference Box
      if (isFounder) {
        inner.appendChild(el("div", { className: "mls2-note-box" }, [
          el("div", { className: "mls2-note-kicker", text: "Legal Note" }),
          el("div", {
            className: "mls2-note-text",
            text: "This Founders' Agreement draft is prepared for alignment and review. Independent legal counsel review and applicable Indian stamp duty, notarization, and ROC/LLP filings should be completed prior to statutory execution."
          })
        ]));
      } else {
        inner.appendChild(el("div", { className: "mls2-note-box" }, [
          el("div", { className: "mls2-note-kicker", text: "Commercial / Quotation Reference" }),
          pTextarea(d.commercialTerms, (v) => { d.commercialTerms = v; }, "mls2-note-text", "Commercial fees, taxes, and payment milestone reference...")
        ]));
      }

      // ---- SIGNATURES BLOCK (Hooked to MilaSignatureStudio) ----
      const sigGrid = el("div", { className: "mls2-sig-grid" });
      if (isFounder) {
        (d.founders || []).forEach((f, idx) => {
          const sigSrc = safeImageSrc(f.signatureDataUrl || (idx === 0 && !f.sigRemoved ? biz.signatureDataUrl : ""));
          sigGrid.appendChild(el("div", { className: "mls2-sig-card" }, [
            el("div", { className: "mls2-sig-stage" }, [
              sigSrc ? el("img", { src: sigSrc, alt: "Signature", className: "mls2-sig-img" }) : null,
              el("button", {
                type: "button",
                className: "mls2-sig-btn editor-only",
                text: sigSrc ? "Edit Sign" : "+ Add Signature",
                onClick: () => openSigPad(
                  f.name || `Founder ${idx + 1}`,
                  sigSrc,
                  (url) => { f.signatureDataUrl = url; f.sigRemoved = false; },
                  () => { f.signatureDataUrl = ""; f.sigRemoved = true; }
                )
              })
            ]),
            el("strong", { style: "font-family:Georgia,serif;font-size:13.5px;color:#171410;", text: f.name || `Founder ${idx + 1}` }),
            el("div", { style: "font-size:11.5px;color:#4e4538;", text: `${f.role || "Founder"} • Equity: ${f.equityPct || "0"}%` }),
            el("div", { style: "font-size:10.5px;color:#7a6f5f;", text: "Signature & Date" })
          ]));
        });
      } else {
        const s1 = safeImageSrc(d.firstPartySignatureDataUrl || (!d.firstPartySigRemoved ? biz.signatureDataUrl : ""));
        const s2 = safeImageSrc(d.secondPartySignatureDataUrl);
        sigGrid.appendChild(el("div", { className: "mls2-sig-card" }, [
          el("div", { className: "mls2-sig-stage" }, [
            s1 ? el("img", { src: s1, alt: "First Party Signature", className: "mls2-sig-img" }) : null,
            el("button", {
              type: "button",
              className: "mls2-sig-btn editor-only",
              text: s1 ? "Edit Sign" : "+ Add Signature",
              onClick: () => openSigPad(
                d.firstPartySignatory || biz.signatoryName,
                s1,
                (url) => { d.firstPartySignatureDataUrl = url; d.firstPartySigRemoved = false; },
                () => { d.firstPartySignatureDataUrl = ""; d.firstPartySigRemoved = true; }
              )
            })
          ]),
          el("strong", { style: "font-family:Georgia,serif;font-size:13.5px;color:#171410;", text: `For ${d.firstPartyName || biz.name}` }),
          el("div", { style: "font-size:11.5px;color:#4e4538;", text: `${d.firstPartySignatory || "Authorized Signatory"} — ${d.firstPartyRole || ""}` }),
          el("div", { style: "font-size:10.5px;color:#7a6f5f;", text: "Authorized Signatory • Date & Stamp" })
        ]));
        sigGrid.appendChild(el("div", { className: "mls2-sig-card" }, [
          el("div", { className: "mls2-sig-stage" }, [
            s2 ? el("img", { src: s2, alt: "Second Party Signature", className: "mls2-sig-img" }) : null,
            el("button", {
              type: "button",
              className: "mls2-sig-btn editor-only",
              text: s2 ? "Edit Sign" : "+ Add Signature",
              onClick: () => openSigPad(
                d.secondPartySignatory || d.secondPartyName,
                s2,
                (url) => { d.secondPartySignatureDataUrl = url; },
                () => { d.secondPartySignatureDataUrl = ""; }
              )
            })
          ]),
          el("strong", { style: "font-family:Georgia,serif;font-size:13.5px;color:#171410;", text: `For ${d.secondPartyName || "Second Party"}` }),
          el("div", { style: "font-size:11.5px;color:#4e4538;", text: `${d.secondPartySignatory || "Authorized Signatory"} — ${d.secondPartyRole || ""}` }),
          el("div", { style: "font-size:10.5px;color:#7a6f5f;", text: "Authorized Signatory • Date & Stamp" })
        ]));
      }
      inner.appendChild(sigGrid);

      // Seal + Execution line
      const sealSrc = safeImageSrc(biz.sealDataUrl);
      inner.appendChild(el("div", { className: "mls2-seal-row" }, [
        el("div", {
          style: "font-family:Georgia,serif;font-size:12px;font-style:italic;color:#6d5f47;",
          text: `Executed at ${d.place || "Bengaluru, Karnataka"} on ${formatLongDate(d.effectiveDate)}.`
        }),
        sealSrc
          ? el("img", { src: sealSrc, alt: "Official Seal", style: "max-height:84px;max-width:140px;object-fit:contain;" })
          : el("div", { className: "mls2-seal-badge" }, [
              el("div", { text: "OFFICIAL SEAL" }),
              el("div", { style: "margin:2px 0;font-size:9px;", text: "MILA" }),
              el("div", { text: "BENGALURU • IN" })
            ])
      ]));

      // Witnesses (inline editable)
      inner.appendChild(el("div", { className: "mls2-witness-grid" }, [
        el("div", {}, [
          el("div", { className: "mls2-party-kicker", text: "Witness 1" }),
          el("div", { className: "mls2-witness-line" }, [
            pInput(d.witness1Name, (v) => { d.witness1Name = v; }, "", "Witness 1 Name, Signature & Date")
          ])
        ]),
        el("div", {}, [
          el("div", { className: "mls2-party-kicker", text: "Witness 2" }),
          el("div", { className: "mls2-witness-line" }, [
            pInput(d.witness2Name, (v) => { d.witness2Name = v; }, "", "Witness 2 Name, Signature & Date")
          ])
        ])
      ]));

      paper.appendChild(inner);
      root.appendChild(paper);
      container.appendChild(root);
    };

    render();
  }

  window.MilaMouFounderStudio = {
    render: renderStudio,
    generateLegalPdfBlob
  };
})();
