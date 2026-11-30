(() => {
  "use strict";

  const STORAGE_KEYS = {
    BUSINESS: "mila_invoice_business_v1",
    INVOICES: "mila_invoice_records_v1",
    CLIENTS: "mila_invoice_clients_v1",
    SEQ: "mila_invoice_seq_v1",
    ACTIVE_DRAFT: "mila_invoice_active_draft_v1"
  };

  const DOC_TYPES = [
    { id: "TAX_INVOICE", label: "TAX INVOICE" },
    { id: "PROFORMA", label: "PROFORMA INVOICE" },
    { id: "QUOTATION", label: "QUOTATION" },
    { id: "RECEIPT", label: "PAYMENT RECEIPT" }
  ];

  const STATUS_OPTIONS = [
    { id: "DRAFT", label: "Draft" },
    { id: "SENT", label: "Sent" },
    { id: "PARTIAL", label: "Partially Paid" },
    { id: "PAID", label: "Paid" },
    { id: "OVERDUE", label: "Overdue" }
  ];

  const CURRENCIES = [
    { code: "INR", symbol: "₹", locale: "en-IN", major: "Rupees", minor: "Paise" },
    { code: "USD", symbol: "$", locale: "en-US", major: "Dollars", minor: "Cents" },
    { code: "EUR", symbol: "€", locale: "en-IE", major: "Euros", minor: "Cents" },
    { code: "GBP", symbol: "£", locale: "en-GB", major: "Pounds", minor: "Pence" },
    { code: "AED", symbol: "AED ", locale: "en-AE", major: "Dirhams", minor: "Fils" }
  ];

  const TAX_MODES = [
    { id: "NONE", label: "No Tax" },
    { id: "CGST_SGST", label: "CGST + SGST" },
    { id: "IGST", label: "IGST" },
    { id: "CUSTOM", label: "Tax / VAT" }
  ];

  const HOSPITALITY_PRESETS = [
    {
      label: "+ Pre-Opening Consultancy",
      title: "Pre-Opening Hospitality Consultancy",
      description: "Concept positioning, operational blueprint, pre-opening roadmap & launch readiness.",
      sac: "998311",
      qty: 1,
      rate: 150000
    },
    {
      label: "+ Restaurant & Bar Concept",
      title: "Restaurant & Bar Concept Development",
      description: "Spatial flow planning, F&B positioning, menu architecture & guest experience design.",
      sac: "998311",
      qty: 1,
      rate: 120000
    },
    {
      label: "+ Mixology Program",
      title: "Signature Mixology & Beverage Program",
      description: "Bespoke cocktail curation, costing sheets, glassware specs & bar team training.",
      sac: "998311",
      qty: 1,
      rate: 75000
    },
    {
      label: "+ Executive Recruitment",
      title: "Executive Hospitality Recruitment Fee",
      description: "Sourcing, screening & placement of senior hospitality / culinary / F&B leadership.",
      sac: "998511",
      qty: 1,
      rate: 60000
    },
    {
      label: "+ Staff Training & SOPs",
      title: "Hospitality Staff Training & SOP Manual",
      description: "Service excellence workshops, grooming standards & department SOP manuals.",
      sac: "999293",
      qty: 1,
      rate: 45000
    },
    {
      label: "+ Monthly Retainer",
      title: "Monthly Operational Advisory Retainer",
      description: "Ongoing quality audits, P&L review, vendor optimization & management support.",
      sac: "998311",
      qty: 1,
      rate: 50000
    }
  ];

  const DEFAULT_BUSINESS = {
    name: "MILA Hospitality Consultant",
    tagline: "Luxury Hospitality Consultancy & Executive Recruitment",
    email: "info@milahospitalityconsultant.in",
    phone: "+91 63632 62421",
    website: "milahospitalityconsultant.in",
    address: "India — Pan-India Luxury Hospitality Advisory",
    gstin: "",
    pan: "",
    bankName: "",
    accountName: "MILA Hospitality Consultant",
    accountNumber: "",
    ifsc: "",
    upiId: "",
    signatoryName: "Authorized Signatory",
    signatoryRole: "MILA Hospitality Consultant",
    logoDataUrl: "",
    signatureDataUrl: "",
    invoicePrefix: "MILA",
    defaultCurrency: "INR",
    defaultTaxMode: "NONE",
    defaultTaxRate: 18,
    defaultTerms:
      "1. Payment is due within 7 days of invoice date unless otherwise agreed in writing.\n" +
      "2. Please quote the Invoice Number when paying via NEFT / IMPS / UPI.\n" +
      "3. All consultancy deliverables remain subject to MILA Hospitality Consultant terms."
  };

  function el(tag, props, children) {
    const node = document.createElement(tag);
    if (props) {
      Object.entries(props).forEach(([k, v]) => {
        if (v === null || v === undefined) return;
        if (k === "className") node.className = v;
        else if (k === "text") node.textContent = String(v);
        else if (k === "onClick") node.addEventListener("click", v);
        else if (k === "onInput") node.addEventListener("input", v);
        else if (k === "onChange") node.addEventListener("change", v);
        else if (["type", "value", "placeholder", "checked", "disabled", "required", "min", "max", "step", "rows", "accept", "src", "alt", "title"].includes(k)) {
          node[k] = v;
        } else {
          node.setAttribute(k, String(v));
        }
      });
    }
    if (children !== undefined && children !== null) {
      const appendSafe = (child) => {
        if (child === null || child === undefined || child === false) return;
        if (Array.isArray(child)) child.forEach(appendSafe);
        else if (typeof child === "string" || typeof child === "number") node.appendChild(document.createTextNode(String(child)));
        else node.appendChild(child);
      };
      appendSafe(children);
    }
    return node;
  }

  function clearNode(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }

  function uid() {
    return "inv_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }

  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function addDaysIso(iso, days) {
    const d = iso ? new Date(iso + "T00:00:00") : new Date();
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function formatDisplayDate(iso) {
    if (!iso) return "—";
    try {
      const d = new Date(iso + "T00:00:00");
      if (Number.isNaN(d.getTime())) return iso;
      return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    } catch {
      return iso;
    }
  }

  function loadJson(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      showToast("Browser storage full — download a JSON backup in Saved tab.");
      return false;
    }
  }

  function getCurrencyMeta(code) {
    return CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];
  }

  function formatMoney(amount, currencyCode) {
    const meta = getCurrencyMeta(currencyCode || "INR");
    const num = Number(amount) || 0;
    const formatted = Math.abs(num).toLocaleString(meta.locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return (num < 0 ? "-" : "") + meta.symbol + formatted;
  }

  function numberToWords(amount, currencyCode) {
    const meta = getCurrencyMeta(currencyCode || "INR");
    const safe = Math.max(0, Math.round((Number(amount) || 0) * 100) / 100);
    const whole = Math.floor(safe);
    const fraction = Math.round((safe - whole) * 100);

    const ones = [
      "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
      "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
      "Seventeen", "Eighteen", "Nineteen"
    ];
    const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

    function twoDigits(n) {
      if (n === 0) return "";
      if (n < 20) return ones[n];
      return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
    }

    function threeDigits(n) {
      const h = Math.floor(n / 100);
      const r = n % 100;
      let out = "";
      if (h) out += ones[h] + " Hundred";
      if (r) out += (out ? " " : "") + twoDigits(r);
      return out;
    }

    function convertIndian(n) {
      if (n === 0) return "Zero";
      const parts = [];
      const crore = Math.floor(n / 10000000);
      n %= 10000000;
      const lakh = Math.floor(n / 100000);
      n %= 100000;
      const thousand = Math.floor(n / 1000);
      n %= 1000;
      if (crore) parts.push(convertIndian(crore) + " Crore");
      if (lakh) parts.push(twoDigits(lakh) + " Lakh");
      if (thousand) parts.push(twoDigits(thousand) + " Thousand");
      if (n) parts.push(threeDigits(n));
      return parts.join(" ");
    }

    function convertIntl(n) {
      if (n === 0) return "Zero";
      const scales = ["", "Thousand", "Million", "Billion"];
      const parts = [];
      let i = 0;
      while (n > 0 && i < scales.length) {
        const chunk = n % 1000;
        if (chunk) parts.unshift(threeDigits(chunk) + (scales[i] ? " " + scales[i] : ""));
        n = Math.floor(n / 1000);
        i += 1;
      }
      return parts.join(" ");
    }

    const words = meta.code === "INR" ? convertIndian(whole) : convertIntl(whole);
    let result = `${meta.major} ${words}`;
    if (fraction > 0) result += ` and ${twoDigits(fraction)} ${meta.minor}`;
    return result + " Only";
  }

  function calculateTotals(inv) {
    const items = Array.isArray(inv.items) ? inv.items : [];
    const subtotal = items.reduce((sum, it) => sum + (Math.max(0, Number(it.qty) || 0) * Math.max(0, Number(it.rate) || 0)), 0);
    const discVal = Math.max(0, Number(inv.discountValue) || 0);
    const discountAmount = inv.discountType === "PERCENT"
      ? subtotal * (Math.min(100, discVal) / 100)
      : Math.min(subtotal, discVal);
    const taxable = Math.max(0, subtotal - discountAmount);
    const taxRate = inv.taxMode === "NONE" ? 0 : Math.max(0, Math.min(100, Number(inv.taxRate) || 0));
    const taxAmount = taxable * (taxRate / 100);
    const grandTotal = taxable + taxAmount;
    const amountPaid = Math.max(0, Number(inv.amountPaid) || 0);
    const balanceDue = Math.max(0, grandTotal - amountPaid);
    return {
      subtotal,
      discountAmount,
      taxRate,
      taxAmount,
      cgstAmount: inv.taxMode === "CGST_SGST" ? taxAmount / 2 : 0,
      sgstAmount: inv.taxMode === "CGST_SGST" ? taxAmount / 2 : 0,
      igstAmount: inv.taxMode === "IGST" ? taxAmount : 0,
      grandTotal,
      amountPaid,
      balanceDue
    };
  }

  function getDocLabel(id) {
    const found = DOC_TYPES.find((d) => d.id === id);
    return found ? found.label : "TAX INVOICE";
  }

  function autoGrow(ta) {
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.max(24, ta.scrollHeight) + "px";
  }

  function markEmptyClass(node, val) {
    if (!node) return;
    if (String(val || "").trim()) node.classList.remove("is-empty");
    else node.classList.add("is-empty");
  }

  let toastTimer = null;
  function showToast(msg) {
    const t = document.getElementById("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add("hidden"), 2600);
  }

  function compressImageFile(file, maxEdge) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith("image/")) {
        reject(new Error("Please select an image file."));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read image."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Invalid image."));
        img.onload = () => {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxEdge || h > maxEdge) {
            const scale = maxEdge / Math.max(w, h);
            w = Math.max(1, Math.round(w * scale));
            h = Math.max(1, Math.round(h * scale));
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          canvas.getContext("2d").drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/png", 0.88));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // App State
  const state = {
    view: "sheet", // "sheet" | "saved"
    cleanPreview: false,
    business: Object.assign({}, DEFAULT_BUSINESS, loadJson(STORAGE_KEYS.BUSINESS, {})),
    invoices: loadJson(STORAGE_KEYS.INVOICES, []),
    clients: loadJson(STORAGE_KEYS.CLIENTS, []),
    seq: Number(loadJson(STORAGE_KEYS.SEQ, 1)) || 1,
    searchQuery: "",
    statusFilter: "ALL",
    draft: null
  };

  function nextInvoiceNumber() {
    const prefix = (state.business.invoicePrefix || "MILA").trim().toUpperCase().replace(/[^A-Z0-9/-]/g, "") || "MILA";
    return `${prefix}-${new Date().getFullYear()}-${String(state.seq).padStart(3, "0")}`;
  }

  function createBlankDraft(prefill) {
    const p = prefill || {};
    const issue = todayIso();
    return {
      id: null,
      docType: p.docType || "TAX_INVOICE",
      invoiceNumber: nextInvoiceNumber(),
      status: "DRAFT",
      issueDate: issue,
      dueDate: addDaysIso(issue, 7),
      currency: state.business.defaultCurrency || "INR",
      clientCompany: p.clientCompany || "",
      clientName: p.clientName || "",
      clientPhone: p.clientPhone || "",
      clientEmail: p.clientEmail || "",
      clientGstin: p.clientGstin || "",
      clientAddress: p.clientAddress || "",
      projectTitle: p.projectTitle || "",
      items: [
        {
          id: uid(),
          title: "Pre-Opening Hospitality Consultancy",
          description: "End-to-end hotel / restaurant advisory, concept planning & operational guidance.",
          sac: "998311",
          qty: 1,
          rate: 0
        }
      ],
      discountType: "FLAT",
      discountValue: 0,
      taxMode: state.business.defaultTaxMode || "NONE",
      taxRate: Number(state.business.defaultTaxRate) || 18,
      amountPaid: 0,
      notes: "Thank you for partnering with MILA Hospitality Consultant.",
      terms: state.business.defaultTerms || DEFAULT_BUSINESS.defaultTerms
    };
  }

  function logoSrc() {
    return state.business.logoDataUrl || "../assets/mila-crest.jpg";
  }

  function persistWorkingDraft() {
    if (state.draft) saveJson(STORAGE_KEYS.ACTIVE_DRAFT, state.draft);
  }

  function persistBusiness() {
    saveJson(STORAGE_KEYS.BUSINESS, state.business);
    const topLogo = document.getElementById("topbarLogo");
    if (topLogo) topLogo.src = state.business.logoDataUrl || "./icon-192.png";
  }

  function upsertClient(inv) {
    const keyName = (inv.clientCompany || inv.clientName || "").trim();
    if (!keyName) return;
    const lower = keyName.toLowerCase();
    const idx = state.clients.findIndex((c) => (c.company || c.name || "").trim().toLowerCase() === lower);
    const rec = {
      id: idx >= 0 ? state.clients[idx].id : uid(),
      company: (inv.clientCompany || "").trim(),
      name: (inv.clientName || "").trim(),
      phone: (inv.clientPhone || "").trim(),
      email: (inv.clientEmail || "").trim(),
      gstin: (inv.clientGstin || "").trim(),
      address: (inv.clientAddress || "").trim(),
      updatedAt: new Date().toISOString()
    };
    if (idx >= 0) state.clients[idx] = rec;
    else state.clients.unshift(rec);
    saveJson(STORAGE_KEYS.CLIENTS, state.clients);
  }

  function saveCurrentInvoice(silent) {
    const d = state.draft;
    if (!d) return null;
    if (!(d.clientCompany || d.clientName).trim()) {
      if (!silent) showToast("Tap 'Billed To' on the invoice and enter the Client / Hotel Name first.");
      return null;
    }
    if (!String(d.invoiceNumber || "").trim()) d.invoiceNumber = nextInvoiceNumber();

    const t = calculateTotals(d);
    if (t.grandTotal > 0 && t.balanceDue <= 0.009 && d.status !== "PAID") d.status = "PAID";
    else if (t.amountPaid > 0 && t.balanceDue > 0.009 && d.status === "DRAFT") d.status = "PARTIAL";

    const now = new Date().toISOString();
    let saved;
    if (d.id) {
      const idx = state.invoices.findIndex((x) => x.id === d.id);
      saved = Object.assign({}, JSON.parse(JSON.stringify(d)), { updatedAt: now });
      if (idx >= 0) state.invoices[idx] = saved;
      else state.invoices.unshift(saved);
    } else {
      d.id = uid();
      saved = Object.assign({}, JSON.parse(JSON.stringify(d)), { createdAt: now, updatedAt: now });
      state.invoices.unshift(saved);
      state.seq += 1;
      saveJson(STORAGE_KEYS.SEQ, state.seq);
    }

    saveJson(STORAGE_KEYS.INVOICES, state.invoices);
    persistWorkingDraft();
    upsertClient(saved);
    updateHeaderUI();
    if (!silent) showToast(`Saved ${saved.invoiceNumber} — you can edit it anytime!`);
    return saved;
  }

  function buildShareMessage(inv) {
    const t = calculateTotals(inv);
    const biz = state.business;
    const client = inv.clientCompany || inv.clientName || "Valued Client";
    const lines = [
      `Greetings from *${biz.name}*,`,
      "",
      `Please find your *${getDocLabel(inv.docType)}* details:`,
      `• Document No: *${inv.invoiceNumber}*`,
      `• Client: ${client}`,
      inv.projectTitle ? `• Project: ${inv.projectTitle}` : "",
      `• Date: ${formatDisplayDate(inv.issueDate)}`,
      inv.dueDate ? `• Due Date: ${formatDisplayDate(inv.dueDate)}` : "",
      `• Grand Total: *${formatMoney(t.grandTotal, inv.currency)}*`,
      t.amountPaid > 0 ? `• Paid / Advance: ${formatMoney(t.amountPaid, inv.currency)}` : "",
      t.balanceDue > 0 ? `• Balance Due: *${formatMoney(t.balanceDue, inv.currency)}*` : "• Status: *PAID IN FULL*",
      ""
    ];
    if (biz.upiId || biz.accountNumber) {
      lines.push("*Payment Details:*");
      if (biz.accountName) lines.push(`Account Name: ${biz.accountName}`);
      if (biz.bankName) lines.push(`Bank: ${biz.bankName}`);
      if (biz.accountNumber) lines.push(`A/C No: ${biz.accountNumber}`);
      if (biz.ifsc) lines.push(`IFSC: ${biz.ifsc}`);
      if (biz.upiId) lines.push(`UPI ID: ${biz.upiId}`);
      lines.push("");
    }
    lines.push(`Contact: ${biz.phone || biz.email}`);
    lines.push(`— ${biz.name}`);
    return lines.filter((l, i, arr) => !(l === "" && arr[i - 1] === "")).join("\n");
  }

  function shareWhatsApp(inv) {
    const msg = buildShareMessage(inv);
    const digits = String(inv.clientPhone || "").replace(/\D/g, "");
    const phone = digits.length === 10 ? "91" + digits : (digits.length > 10 ? digits : "");
    const url = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function shareEmail(inv) {
    const subject = `${getDocLabel(inv.docType)} ${inv.invoiceNumber} — ${state.business.name}`;
    const body = buildShareMessage(inv).replace(/\*/g, "");
    window.location.href = `mailto:${encodeURIComponent((inv.clientEmail || "").trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  function triggerPdfDownload(inv) {
    const prevTitle = document.title;
    const safeClient = (inv.clientCompany || inv.clientName || "Client")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 32);
    document.title = `${inv.invoiceNumber || "MILA_Invoice"}_${safeClient}`;
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 900);
  }

  function updateHeaderUI() {
    const countBadge = document.getElementById("savedCountBadge");
    if (countBadge) countBadge.textContent = String(state.invoices.length);

    document.getElementById("tabSheetBtn").classList.toggle("active", state.view === "sheet");
    document.getElementById("tabSavedBtn").classList.toggle("active", state.view === "saved");
    document.getElementById("sheetToolbarActions").classList.toggle("hidden", state.view !== "sheet");

    const toggleBtn = document.getElementById("togglePreviewBtn");
    if (toggleBtn) {
      toggleBtn.textContent = state.cleanPreview ? "Edit PDF" : "Clean PDF View";
      toggleBtn.classList.toggle("is-on", state.cleanPreview);
    }

    const topLogo = document.getElementById("topbarLogo");
    if (topLogo) topLogo.src = state.business.logoDataUrl || "./icon-192.png";
  }

  // =========================================================
  // RENDER VIEW 1: DIRECT LIVE-EDITABLE A4 PDF SHEET
  // =========================================================
  function renderPdfSheetView(stage) {
    if (!state.draft) state.draft = createBlankDraft();
    const d = state.draft;
    const b = state.business;

    // Gentle helper strip above the paper
    if (!state.cleanPreview) {
      stage.appendChild(
        el("div", { className: "edit-hint-banner editor-only" }, [
          el("span", { text: "Tap anywhere on the invoice below to edit text, logo, client, rates, GST, bank/UPI, or signature directly." }),
          el("span", { style: "font-weight:700;", text: d.id ? `Editing Saved: ${d.invoiceNumber}` : "Live Draft (Auto-Saved)" })
        ])
      );
    }

    const paper = el("article", {
      className: "pdf-paper" + (state.cleanPreview ? " preview-clean" : "")
    });
    paper.appendChild(el("div", { className: "paper-gold-ribbon" }));

    // Live-updating UI refs so typing updates totals instantly without losing cursor focus!
    const liveRefs = {
      summaryLabel: null,
      summaryBig: null,
      summarySub: null,
      wordsText: null,
      totalsHost: null,
      colophon: null
    };

    function refreshLiveTotals() {
      const t = calculateTotals(d);
      if (liveRefs.summaryLabel) {
        liveRefs.summaryLabel.textContent = d.status === "PAID"
          ? "Amount Paid"
          : (t.amountPaid > 0 ? "Balance Due" : "Total Payable");
      }
      if (liveRefs.summaryBig) {
        liveRefs.summaryBig.textContent = formatMoney(d.status === "PAID" ? t.grandTotal : t.balanceDue, d.currency);
      }
      if (liveRefs.summarySub) {
        liveRefs.summarySub.textContent = d.status === "PAID"
          ? "Settled in full — Thank you"
          : (d.dueDate ? `Payable by ${formatDisplayDate(d.dueDate)}` : "Payable upon receipt");
      }
      if (liveRefs.wordsText) {
        liveRefs.wordsText.textContent = numberToWords(t.grandTotal, d.currency);
      }
      if (liveRefs.colophon) {
        liveRefs.colophon.textContent = [b.name, b.email, b.phone, b.website].filter(Boolean).join("  •  ");
      }
      renderTotalsRows(t);
    }

    // Hidden file inputs for Logo & Signature
    const logoFileInput = el("input", {
      type: "file",
      accept: "image/*",
      className: "hidden",
      onChange: async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        try {
          b.logoDataUrl = await compressImageFile(f, 360);
          persistBusiness();
          renderStage();
          showToast("Logo updated on invoice!");
        } catch (err) {
          showToast(err.message || "Could not upload logo.");
        }
      }
    });

    const sigFileInput = el("input", {
      type: "file",
      accept: "image/*",
      className: "hidden",
      onChange: async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        try {
          b.signatureDataUrl = await compressImageFile(f, 480);
          persistBusiness();
          renderStage();
          showToast("Signature added to invoice!");
        } catch (err) {
          showToast(err.message || "Could not upload signature.");
        }
      }
    });

    // Helper for inline input that updates empty class
    function paperInput(props, initialVal, onUpdate, hideIfEmpty) {
      const node = el("input", Object.assign({ value: initialVal || "" }, props, {
        className: "paper-input " + (props.className || "") + (hideIfEmpty ? " hide-when-empty" : ""),
        onInput: (e) => {
          onUpdate(e.target.value);
          if (hideIfEmpty) markEmptyClass(node, e.target.value);
        }
      }));
      if (hideIfEmpty) markEmptyClass(node, initialVal);
      return node;
    }

    function paperTextarea(props, initialVal, onUpdate, hideIfEmpty) {
      const node = el("textarea", Object.assign({ rows: 1, value: initialVal || "" }, props, {
        className: "paper-textarea " + (props.className || "") + (hideIfEmpty ? " hide-when-empty" : ""),
        onInput: (e) => {
          onUpdate(e.target.value);
          autoGrow(node);
          if (hideIfEmpty) markEmptyClass(node, e.target.value);
        }
      }));
      if (hideIfEmpty) markEmptyClass(node, initialVal);
      requestAnimationFrame(() => autoGrow(node));
      return node;
    }

    // ---- 1. HEADER: MILA Brand (Left) & Document Meta (Right) ----
    const logoBtn = el("button", {
      type: "button",
      className: "paper-logo-btn",
      title: "Tap to change logo",
      onClick: () => { if (!state.cleanPreview) logoFileInput.click(); }
    }, [
      el("img", { src: logoSrc(), alt: b.name || "MILA Logo" }),
      el("span", { className: "paper-logo-overlay editor-only", text: "Logo" })
    ]);

    const companyBlock = el("div", { className: "paper-brand" }, [
      logoFileInput,
      logoBtn,
      el("div", { className: "paper-company-fields" }, [
        paperInput({ className: "company-name-input", placeholder: "Your Business Name" }, b.name, (v) => {
          b.name = v;
          persistBusiness();
          refreshLiveTotals();
        }, false),
        paperInput({ className: "company-tagline-input", placeholder: "Business Tagline" }, b.tagline, (v) => {
          b.tagline = v;
          persistBusiness();
        }, true),
        paperTextarea({ className: "company-meta-input", placeholder: "Office Address" }, b.address, (v) => {
          b.address = v;
          persistBusiness();
        }, true),
        el("div", { className: "company-meta-grid" }, [
          paperInput({ className: "company-meta-input", type: "tel", placeholder: "Phone number" }, b.phone, (v) => {
            b.phone = v;
            persistBusiness();
            refreshLiveTotals();
          }, true),
          paperInput({ className: "company-meta-input", type: "email", placeholder: "Official email" }, b.email, (v) => {
            b.email = v;
            persistBusiness();
            refreshLiveTotals();
          }, true),
          paperInput({ className: "company-meta-input", placeholder: "GSTIN (optional)" }, b.gstin, (v) => {
            b.gstin = v.toUpperCase();
            persistBusiness();
          }, true),
          paperInput({ className: "company-meta-input", placeholder: "PAN / Website (optional)" }, b.pan || b.website, (v) => {
            b.pan = v;
            persistBusiness();
          }, true)
        ])
      ])
    ]);

    const statusSelect = el("select", {
      className: `paper-select status-select status-${d.status}`,
      value: d.status,
      onChange: (e) => {
        d.status = e.target.value;
        statusSelect.className = `paper-select status-select status-${d.status}`;
        persistWorkingDraft();
        refreshLiveTotals();
      }
    }, STATUS_OPTIONS.map((s) => el("option", { value: s.id, text: s.label, selected: d.status === s.id ? "selected" : null })));

    const docBlock = el("div", { className: "paper-doc-block" }, [
      el("select", {
        className: "paper-select doc-type-select",
        value: d.docType,
        onChange: (e) => {
          d.docType = e.target.value;
          persistWorkingDraft();
        }
      }, DOC_TYPES.map((dt) => el("option", { value: dt.id, text: dt.label, selected: d.docType === dt.id ? "selected" : null }))),
      statusSelect,
      el("div", { className: "doc-meta-rows" }, [
        el("div", { className: "doc-meta-row" }, [
          el("span", { className: "doc-meta-label", text: "Invoice No" }),
          paperInput({ className: "doc-meta-input", placeholder: "MILA-2026-001" }, d.invoiceNumber, (v) => {
            d.invoiceNumber = v;
            persistWorkingDraft();
          }, false)
        ]),
        el("div", { className: "doc-meta-row" }, [
          el("span", { className: "doc-meta-label", text: "Issue Date" }),
          el("input", {
            type: "date",
            className: "paper-input doc-meta-input",
            value: d.issueDate || "",
            onChange: (e) => {
              d.issueDate = e.target.value;
              persistWorkingDraft();
            }
          })
        ]),
        el("div", { className: "doc-meta-row" }, [
          el("span", { className: "doc-meta-label", text: "Due Date" }),
          el("input", {
            type: "date",
            className: "paper-input doc-meta-input",
            value: d.dueDate || "",
            onChange: (e) => {
              d.dueDate = e.target.value;
              persistWorkingDraft();
              refreshLiveTotals();
            }
          })
        ]),
        el("div", { className: "doc-meta-row editor-only" }, [
          el("span", { className: "doc-meta-label", text: "Currency" }),
          el("select", {
            className: "paper-select doc-meta-input",
            value: d.currency,
            onChange: (e) => {
              d.currency = e.target.value;
              b.defaultCurrency = d.currency;
              persistBusiness();
              persistWorkingDraft();
              renderStage();
            }
          }, CURRENCIES.map((c) => el("option", { value: c.code, text: `${c.code} (${c.symbol.trim()})`, selected: d.currency === c.code ? "selected" : null })))
        ])
      ])
    ]);

    const header = el("div", { className: "paper-header" }, [companyBlock, docBlock]);

    // ---- 2. BILLED TO + LIVE PAYABLE CARD ----
    const clientPicker = state.clients.length
      ? el("select", {
          className: "client-picker-select editor-only",
          onChange: (e) => {
            const c = state.clients.find((x) => x.id === e.target.value);
            if (!c) return;
            d.clientCompany = c.company || "";
            d.clientName = c.name || "";
            d.clientPhone = c.phone || "";
            d.clientEmail = c.email || "";
            d.clientGstin = c.gstin || "";
            d.clientAddress = c.address || "";
            persistWorkingDraft();
            renderStage();
            showToast(`Loaded client: ${c.company || c.name}`);
          }
        }, [el("option", { value: "", text: "Pick Saved Client..." })].concat(
          state.clients.map((c) => el("option", { value: c.id, text: c.company || c.name }))
        ))
      : null;

    const billToBlock = el("div", {}, [
      el("div", { className: "section-kicker-row" }, [
        el("span", { className: "section-kicker", text: "Billed To" }),
        clientPicker
      ]),
      paperInput({ className: "client-company-input", placeholder: "Client Hotel / Restaurant / Company Name *" }, d.clientCompany, (v) => {
        d.clientCompany = v;
        persistWorkingDraft();
      }, false),
      paperInput({ className: "client-detail-input", placeholder: "Contact Person (e.g., Mr. Rajesh Mehta)" }, d.clientName, (v) => {
        d.clientName = v;
        persistWorkingDraft();
      }, true),
      paperTextarea({ className: "client-detail-input", placeholder: "Client Billing Address (City, State, PIN)" }, d.clientAddress, (v) => {
        d.clientAddress = v;
        persistWorkingDraft();
      }, true),
      el("div", { className: "client-sub-grid" }, [
        paperInput({ className: "client-detail-input", type: "tel", placeholder: "Client Phone / WhatsApp" }, d.clientPhone, (v) => {
          d.clientPhone = v;
          persistWorkingDraft();
        }, true),
        paperInput({ className: "client-detail-input", type: "email", placeholder: "Client Email" }, d.clientEmail, (v) => {
          d.clientEmail = v;
          persistWorkingDraft();
        }, true),
        paperInput({ className: "client-detail-input", placeholder: "Client GSTIN (optional)" }, d.clientGstin, (v) => {
          d.clientGstin = v.toUpperCase();
          persistWorkingDraft();
        }, true)
      ])
    ]);

    liveRefs.summaryLabel = el("div", { className: "section-kicker", text: "Total Payable" });
    liveRefs.summaryBig = el("div", { className: "summary-payable-amount", text: formatMoney(0, d.currency) });
    liveRefs.summarySub = el("div", { className: "summary-payable-sub", text: "" });

    const projectWrap = el("div", { className: "project-inline-wrap hide-when-empty" }, [
      el("span", { className: "section-kicker", text: "Project / Engagement" }),
      paperInput({ className: "project-inline-input", placeholder: "e.g., Pre-Opening Bar & Kitchen Launch" }, d.projectTitle, (v) => {
        d.projectTitle = v;
        markEmptyClass(projectWrap, v);
        persistWorkingDraft();
      }, false)
    ]);
    markEmptyClass(projectWrap, d.projectTitle);

    const summaryCard = el("div", { className: "paper-summary-box" }, [
      el("div", {}, [liveRefs.summaryLabel, liveRefs.summaryBig, liveRefs.summarySub]),
      projectWrap
    ]);

    const parties = el("div", { className: "paper-parties" }, [billToBlock, summaryCard]);

    // ---- 3. DIRECTLY EDITABLE SERVICES TABLE ----
    const tbody = el("tbody");

    function renderItemRows() {
      clearNode(tbody);
      d.items.forEach((item, idx) => {
        const lineTotalCell = el("td", {
          className: "num item-line-total",
          text: formatMoney((Number(item.qty) || 0) * (Number(item.rate) || 0), d.currency)
        });

        const row = el("tr", {}, [
          el("td", { className: "center", style: "width:34px;color:#766d5f;font-weight:700;", text: String(idx + 1) }),
          el("td", {}, [
            paperInput({ className: "item-title-input", placeholder: "Service title..." }, item.title, (v) => {
              item.title = v;
              persistWorkingDraft();
            }, false),
            paperTextarea({ className: "item-desc-input", placeholder: "Optional scope description..." }, item.description, (v) => {
              item.description = v;
              persistWorkingDraft();
            }, true)
          ]),
          el("td", { className: "center", style: "width:76px;" }, [
            paperInput({ className: "item-sac-input", placeholder: "998311" }, item.sac, (v) => {
              item.sac = v;
              persistWorkingDraft();
            }, true)
          ]),
          el("td", { className: "num", style: "width:64px;" }, [
            el("input", {
              type: "number",
              min: "0",
              step: "any",
              className: "paper-input item-num-input",
              value: item.qty,
              onInput: (e) => {
                item.qty = Number(e.target.value) || 0;
                lineTotalCell.textContent = formatMoney(item.qty * (Number(item.rate) || 0), d.currency);
                persistWorkingDraft();
                refreshLiveTotals();
              }
            })
          ]),
          el("td", { className: "num", style: "width:108px;" }, [
            el("input", {
              type: "number",
              min: "0",
              step: "any",
              className: "paper-input item-num-input",
              value: item.rate,
              onInput: (e) => {
                item.rate = Number(e.target.value) || 0;
                lineTotalCell.textContent = formatMoney((Number(item.qty) || 0) * item.rate, d.currency);
                persistWorkingDraft();
                refreshLiveTotals();
              }
            })
          ]),
          lineTotalCell,
          el("td", { className: "center editor-only", style: "width:32px;" }, [
            d.items.length > 1
              ? el("button", {
                  type: "button",
                  className: "row-delete-btn",
                  title: "Remove row",
                  text: "×",
                  onClick: () => {
                    d.items.splice(idx, 1);
                    persistWorkingDraft();
                    renderItemRows();
                    refreshLiveTotals();
                  }
                })
              : null
          ])
        ]);
        tbody.appendChild(row);
      });
    }

    const table = el("table", { className: "paper-table" }, [
      el("thead", {}, [
        el("tr", {}, [
          el("th", { className: "center", style: "width:34px;", text: "#" }),
          el("th", { text: "Service / Description" }),
          el("th", { className: "center", style: "width:76px;", text: "SAC" }),
          el("th", { className: "num", style: "width:64px;", text: "Qty" }),
          el("th", { className: "num", style: "width:108px;", text: `Rate (${getCurrencyMeta(d.currency).symbol.trim()})` }),
          el("th", { className: "num", style: "width:118px;", text: "Amount" }),
          el("th", { className: "center editor-only", style: "width:32px;", text: "" })
        ])
      ]),
      tbody
    ]);

    const tableEditorBar = el("div", { className: "table-editor-bar editor-only" }, [
      el("div", { className: "table-editor-top" }, [
        el("button", {
          type: "button",
          className: "paper-add-btn",
          text: "+ Add Service Row",
          onClick: () => {
            d.items.push({ id: uid(), title: "", description: "", sac: "998311", qty: 1, rate: 0 });
            persistWorkingDraft();
            renderItemRows();
          }
        })
      ]),
      el("div", { className: "preset-strip" }, HOSPITALITY_PRESETS.map((preset) =>
        el("button", {
          type: "button",
          className: "preset-pill",
          text: preset.label,
          onClick: () => {
            if (d.items.length === 1 && Number(d.items[0].rate) === 0) {
              d.items[0] = Object.assign({ id: uid() }, preset);
            } else {
              d.items.push(Object.assign({ id: uid() }, preset));
            }
            persistWorkingDraft();
            renderItemRows();
            refreshLiveTotals();
            showToast(`Added: ${preset.title}`);
          }
        })
      ))
    ]);

    renderItemRows();

    // ---- 4. BOTTOM GRID: AMOUNT IN WORDS + BANK/UPI (LEFT) & TOTALS/GST (RIGHT) ----
    liveRefs.wordsText = el("span", { text: "" });
    const wordsStrip = el("div", { className: "words-strip" }, [
      el("strong", { text: "Amount in Words: " }),
      liveRefs.wordsText
    ]);

    function bankRow(label, key, placeholder, upper) {
      const row = el("div", { className: "bank-row hide-when-empty" }, [
        el("span", { className: "bank-row-label", text: label }),
        paperInput({ className: "bank-row-input", placeholder }, b[key], (v) => {
          b[key] = upper ? v.toUpperCase() : v;
          markEmptyClass(row, b[key]);
          markEmptyClass(bankCard, hasAnyBankInfo());
          persistBusiness();
        }, false)
      ]);
      markEmptyClass(row, b[key]);
      return row;
    }

    function hasAnyBankInfo() {
      return Boolean((b.bankName || b.accountNumber || b.ifsc || b.upiId || "").trim());
    }

    const bankCard = el("div", { className: "bank-card hide-when-empty" }, [
      el("div", { className: "section-kicker", style: "margin-bottom:2px;", text: "Bank & UPI Payment Details" }),
      bankRow("Account Name", "accountName", "MILA Hospitality Consultant", false),
      bankRow("Bank Name", "bankName", "e.g., HDFC Bank", false),
      bankRow("Account No.", "accountNumber", "Enter account number", false),
      bankRow("IFSC / SWIFT", "ifsc", "e.g., HDFC0001234", true),
      bankRow("UPI ID", "upiId", "e.g., mila@okhdfcbank", false)
    ]);
    markEmptyClass(bankCard, hasAnyBankInfo());

    const leftBottom = el("div", {}, [wordsStrip, bankCard]);

    // Interactive Totals Card
    liveRefs.totalsHost = el("div", { className: "totals-card" });

    function renderTotalsRows(t) {
      const host = liveRefs.totalsHost;
      if (!host) return;
      // Preserve focus if user is currently typing inside discount/tax/advance inputs
      const activeId = document.activeElement && document.activeElement.id;
      const selStart = document.activeElement && document.activeElement.selectionStart;
      clearNode(host);

      // Subtotal
      host.appendChild(
        el("div", { className: "t-row" }, [
          el("span", { text: "Subtotal" }),
          el("strong", { text: formatMoney(t.subtotal, d.currency) })
        ])
      );

      // Discount Row (editable inline, hides in Clean PDF/Print when 0)
      const discRow = el("div", { className: "t-row hide-when-empty" + (t.discountAmount <= 0 ? " is-empty" : "") }, [
        el("div", { className: "t-row-controls" }, [
          el("span", { text: "Discount" }),
          el("select", {
            className: "paper-select t-mini-select editor-only",
            value: d.discountType,
            onChange: (e) => {
              d.discountType = e.target.value;
              persistWorkingDraft();
              refreshLiveTotals();
            }
          }, [
            el("option", { value: "FLAT", text: getCurrencyMeta(d.currency).symbol.trim(), selected: d.discountType === "FLAT" ? "selected" : null }),
            el("option", { value: "PERCENT", text: "%", selected: d.discountType === "PERCENT" ? "selected" : null })
          ]),
          el("input", {
            id: "inlineDiscountInput",
            type: "number",
            min: "0",
            step: "any",
            className: "paper-input t-mini-input editor-only",
            value: d.discountValue,
            onInput: (e) => {
              d.discountValue = Number(e.target.value) || 0;
              persistWorkingDraft();
              refreshLiveTotals();
            }
          })
        ]),
        el("strong", { text: t.discountAmount > 0 ? "-" + formatMoney(t.discountAmount, d.currency) : formatMoney(0, d.currency) })
      ]);
      host.appendChild(discRow);

      // GST / Tax Controls Row (Editor only)
      host.appendChild(
        el("div", { className: "t-row editor-only" }, [
          el("div", { className: "t-row-controls" }, [
            el("select", {
              className: "paper-select t-mini-select",
              value: d.taxMode,
              onChange: (e) => {
                d.taxMode = e.target.value;
                b.defaultTaxMode = d.taxMode;
                persistBusiness();
                persistWorkingDraft();
                refreshLiveTotals();
              }
            }, TAX_MODES.map((tm) => el("option", { value: tm.id, text: tm.label, selected: d.taxMode === tm.id ? "selected" : null }))),
            d.taxMode !== "NONE"
              ? el("input", {
                  id: "inlineTaxRateInput",
                  type: "number",
                  min: "0",
                  max: "100",
                  step: "any",
                  className: "paper-input t-mini-input",
                  value: d.taxRate,
                  onInput: (e) => {
                    d.taxRate = Number(e.target.value) || 0;
                    b.defaultTaxRate = d.taxRate;
                    persistBusiness();
                    persistWorkingDraft();
                    refreshLiveTotals();
                  }
                })
              : null,
            d.taxMode !== "NONE" ? el("span", { text: "%" }) : null
          ]),
          el("strong", { text: formatMoney(t.taxAmount, d.currency) })
        ])
      );

      // Crisp Tax Breakdown Rows (always visible when tax > 0, including PDF/Print!)
      if (d.taxMode === "CGST_SGST" && t.taxRate > 0) {
        host.appendChild(
          el("div", { className: "t-row" }, [
            el("span", { text: `CGST (${t.taxRate / 2}%)` }),
            el("strong", { text: formatMoney(t.cgstAmount, d.currency) })
          ])
        );
        host.appendChild(
          el("div", { className: "t-row" }, [
            el("span", { text: `SGST (${t.taxRate / 2}%)` }),
            el("strong", { text: formatMoney(t.sgstAmount, d.currency) })
          ])
        );
      } else if (d.taxMode === "IGST" && t.taxRate > 0) {
        host.appendChild(
          el("div", { className: "t-row" }, [
            el("span", { text: `IGST (${t.taxRate}%)` }),
            el("strong", { text: formatMoney(t.igstAmount, d.currency) })
          ])
        );
      } else if (d.taxMode === "CUSTOM" && t.taxRate > 0) {
        host.appendChild(
          el("div", { className: "t-row" }, [
            el("span", { text: `Tax (${t.taxRate}%)` }),
            el("strong", { text: formatMoney(t.taxAmount, d.currency) })
          ])
        );
      }

      // Grand Total
      host.appendChild(
        el("div", { className: "t-row grand" }, [
          el("span", { text: "Grand Total" }),
          el("strong", { text: formatMoney(t.grandTotal, d.currency) })
        ])
      );

      // Advance / Paid Row (inline editable, hidden in Clean PDF/Print when 0)
      host.appendChild(
        el("div", { className: "t-row hide-when-empty" + (t.amountPaid <= 0 ? " is-empty" : "") }, [
          el("div", { className: "t-row-controls" }, [
            el("span", { text: "Advance / Paid" }),
            el("input", {
              id: "inlineAdvanceInput",
              type: "number",
              min: "0",
              step: "any",
              className: "paper-input t-mini-input editor-only",
              value: d.amountPaid,
              onInput: (e) => {
                d.amountPaid = Number(e.target.value) || 0;
                persistWorkingDraft();
                refreshLiveTotals();
              }
            })
          ]),
          el("strong", { text: t.amountPaid > 0 ? "-" + formatMoney(t.amountPaid, d.currency) : formatMoney(0, d.currency) })
        ])
      );

      if (t.amountPaid > 0) {
        host.appendChild(
          el("div", { className: "t-row balance" }, [
            el("span", { text: "Balance Due" }),
            el("strong", { text: formatMoney(t.balanceDue, d.currency) })
          ])
        );
      }

      // Restore cursor focus smoothly if user is actively typing a number
      if (activeId && ["inlineDiscountInput", "inlineTaxRateInput", "inlineAdvanceInput"].includes(activeId)) {
        const elBack = document.getElementById(activeId);
        if (elBack) {
          elBack.focus();
          try {
            if (typeof selStart === "number") elBack.setSelectionRange(selStart, selStart);
          } catch {
            // number inputs may not support setSelectionRange in all browsers
          }
        }
      }
    }

    const bottomGrid = el("div", { className: "paper-bottom-grid" }, [leftBottom, liveRefs.totalsHost]);

    // ---- 5. FOOTER: NOTES, TERMS & SIGNATURE ----
    const notesGroup = el("div", { className: "hide-when-empty" }, [
      el("div", { className: "section-kicker", style: "margin-bottom:3px;", text: "Notes" }),
      paperTextarea({ className: "footer-text-input", placeholder: "Add a personal note for the client..." }, d.notes, (v) => {
        d.notes = v;
        markEmptyClass(notesGroup, v);
        persistWorkingDraft();
      }, false)
    ]);
    markEmptyClass(notesGroup, d.notes);

    const termsGroup = el("div", { className: "hide-when-empty" }, [
      el("div", { className: "section-kicker", style: "margin-bottom:3px;", text: "Terms & Conditions" }),
      paperTextarea({ className: "footer-text-input", placeholder: "Add payment terms & conditions..." }, d.terms, (v) => {
        d.terms = v;
        b.defaultTerms = v;
        markEmptyClass(termsGroup, v);
        persistBusiness();
        persistWorkingDraft();
      }, false)
    ]);
    markEmptyClass(termsGroup, d.terms);

    const sigBtn = el("button", {
      type: "button",
      className: "signature-pad-btn" + (b.signatureDataUrl ? "" : " editor-only"),
      title: "Tap to upload digital signature",
      onClick: () => { if (!state.cleanPreview) sigFileInput.click(); }
    }, b.signatureDataUrl
      ? [el("img", { src: b.signatureDataUrl, alt: "Authorized Signature" })]
      : [el("span", { text: "+ Tap to Upload Signature" })]
    );

    const signatureBlock = el("div", { className: "signature-block" }, [
      sigFileInput,
      sigBtn,
      b.signatureDataUrl
        ? el("button", {
            type: "button",
            className: "preset-pill editor-only",
            text: "Remove Signature",
            onClick: () => {
              b.signatureDataUrl = "";
              persistBusiness();
              renderStage();
            }
          })
        : null,
      el("div", { className: "signature-line" }, [
        paperInput({ className: "sig-name-input", placeholder: "Authorized Signatory" }, b.signatoryName, (v) => {
          b.signatoryName = v;
          persistBusiness();
        }, false),
        paperInput({ className: "sig-role-input", placeholder: "MILA Hospitality Consultant" }, b.signatoryRole, (v) => {
          b.signatoryRole = v;
          persistBusiness();
        }, true)
      ])
    ]);

    const footer = el("div", { className: "paper-footer" }, [
      el("div", {}, [notesGroup, termsGroup]),
      signatureBlock
    ]);

    const paperInner = el("div", { className: "paper-inner" }, [
      header,
      parties,
      el("div", { className: "paper-table-wrap" }, table),
      tableEditorBar,
      bottomGrid,
      footer
    ]);

    liveRefs.colophon = el("div", { className: "paper-colophon" });

    paper.appendChild(paperInner);
    paper.appendChild(liveRefs.colophon);
    stage.appendChild(paper);

    refreshLiveTotals();
  }

  // =========================================================
  // RENDER VIEW 2: SAVED INVOICES HISTORY & BACKUP
  // =========================================================
  function renderSavedView(stage) {
    const shell = el("div", { className: "saved-shell" });
    const primaryCurrency = state.business.defaultCurrency || "INR";

    let totalBilled = 0;
    let totalCollected = 0;
    let totalPending = 0;
    let paidCount = 0;
    state.invoices.forEach((inv) => {
      if (inv.docType === "QUOTATION") return;
      const t = calculateTotals(inv);
      totalBilled += t.grandTotal;
      if (inv.status === "PAID") {
        totalCollected += t.grandTotal;
        paidCount += 1;
      } else {
        totalCollected += t.amountPaid;
        totalPending += t.balanceDue;
      }
    });

    shell.appendChild(
      el("section", { className: "kpi-grid" }, [
        el("div", { className: "kpi-card" }, [
          el("div", { className: "kpi-label", text: "Total Billed" }),
          el("div", { className: "kpi-val gold", text: formatMoney(totalBilled, primaryCurrency) }),
          el("div", { className: "kpi-sub", text: `${state.invoices.length} saved invoice${state.invoices.length === 1 ? "" : "s"}` })
        ]),
        el("div", { className: "kpi-card" }, [
          el("div", { className: "kpi-label", text: "Collected" }),
          el("div", { className: "kpi-val emerald", text: formatMoney(totalCollected, primaryCurrency) }),
          el("div", { className: "kpi-sub", text: `${paidCount} paid in full` })
        ]),
        el("div", { className: "kpi-card" }, [
          el("div", { className: "kpi-label", text: "Pending Balance" }),
          el("div", { className: "kpi-val amber", text: formatMoney(totalPending, primaryCurrency) }),
          el("div", { className: "kpi-sub", text: "Excludes quotations" })
        ])
      ])
    );

    const searchInput = el("input", {
      type: "search",
      className: "dark-input",
      value: state.searchQuery,
      placeholder: "Search saved invoices by client, hotel, invoice #, or project...",
      onInput: (e) => {
        state.searchQuery = e.target.value;
        renderFilteredList();
      }
    });

    const chipRow = el("div", { className: "chip-row" });
    [{ id: "ALL", label: "All" }].concat(STATUS_OPTIONS).forEach((st) => {
      chipRow.appendChild(
        el("button", {
          type: "button",
          className: "chip" + (state.statusFilter === st.id ? " active" : ""),
          text: st.label,
          onClick: () => {
            state.statusFilter = st.id;
            renderStage();
          }
        })
      );
    });

    shell.appendChild(el("div", { className: "saved-toolbar" }, [searchInput, chipRow]));

    const listHost = el("div");
    shell.appendChild(listHost);

    function renderFilteredList() {
      clearNode(listHost);
      const q = state.searchQuery.trim().toLowerCase();
      const filtered = state.invoices.filter((inv) => {
        if (state.statusFilter !== "ALL" && inv.status !== state.statusFilter) return false;
        if (!q) return true;
        return [inv.invoiceNumber, inv.clientCompany, inv.clientName, inv.projectTitle, inv.clientPhone]
          .join(" ")
          .toLowerCase()
          .includes(q);
      });

      if (!filtered.length) {
        listHost.appendChild(
          el("div", { className: "empty-box" }, [
            el("h3", { className: "serif", text: state.invoices.length ? "No Matching Invoices" : "No Saved Invoices Yet" }),
            el("p", {
              text: state.invoices.length
                ? "Try clearing your search or status filter."
                : "Edit your live MILA invoice on the PDF Sheet tab and tap Save — it will stay here so you can reopen and edit anytime."
            }),
            el("button", {
              type: "button",
              className: "btn btn-gold",
              text: "Go to PDF Sheet",
              onClick: () => {
                state.view = "sheet";
                state.cleanPreview = false;
                updateHeaderUI();
                renderStage();
              }
            })
          ])
        );
        return;
      }

      const list = el("div", { className: "saved-list" });
      filtered.forEach((inv) => {
        const t = calculateTotals(inv);
        const settled = inv.status === "PAID" || t.balanceDue <= 0.009;
        list.appendChild(
          el("article", { className: "saved-card" }, [
            el("div", { className: "saved-card-top" }, [
              el("div", {}, [
                el("div", { style: "display:flex;align-items:center;gap:7px;flex-wrap:wrap;" }, [
                  el("span", { className: "saved-num", text: inv.invoiceNumber }),
                  el("span", { className: `pill pill-${inv.status}`, text: inv.status }),
                  el("span", { className: "pill pill-gold", text: getDocLabel(inv.docType) })
                ]),
                el("div", { className: "saved-client", text: inv.clientCompany || inv.clientName || "Client" }),
                el("div", {
                  className: "saved-meta",
                  text: `${inv.projectTitle ? inv.projectTitle + " • " : ""}${formatDisplayDate(inv.issueDate)}`
                })
              ]),
              el("div", { className: "saved-amt" }, [
                el("div", { className: "saved-total", text: formatMoney(t.grandTotal, inv.currency) }),
                el("div", {
                  className: "saved-due" + (settled ? " paid" : ""),
                  text: settled ? "Paid in full" : `Due: ${formatMoney(t.balanceDue, inv.currency)}`
                })
              ])
            ]),
            el("div", { className: "saved-actions" }, [
              el("button", {
                type: "button",
                className: "btn btn-gold",
                text: "Open & Edit PDF",
                onClick: () => {
                  state.draft = JSON.parse(JSON.stringify(inv));
                  persistWorkingDraft();
                  state.view = "sheet";
                  state.cleanPreview = false;
                  updateHeaderUI();
                  renderStage();
                }
              }),
              el("button", {
                type: "button",
                className: "btn btn-outline",
                text: "Download PDF",
                onClick: () => {
                  state.draft = JSON.parse(JSON.stringify(inv));
                  state.view = "sheet";
                  state.cleanPreview = true;
                  updateHeaderUI();
                  renderStage();
                  setTimeout(() => triggerPdfDownload(inv), 180);
                }
              }),
              el("button", {
                type: "button",
                className: "btn btn-whatsapp",
                text: "WhatsApp",
                onClick: () => shareWhatsApp(inv)
              }),
              inv.status !== "PAID"
                ? el("button", {
                    type: "button",
                    className: "btn btn-emerald",
                    text: "Mark Paid",
                    onClick: () => {
                      inv.status = "PAID";
                      inv.amountPaid = t.grandTotal;
                      inv.updatedAt = new Date().toISOString();
                      saveJson(STORAGE_KEYS.INVOICES, state.invoices);
                      showToast(`${inv.invoiceNumber} marked Paid`);
                      renderStage();
                    }
                  })
                : null,
              el("button", {
                type: "button",
                className: "btn btn-outline",
                text: "Duplicate",
                onClick: () => {
                  const copy = JSON.parse(JSON.stringify(inv));
                  copy.id = null;
                  copy.invoiceNumber = nextInvoiceNumber();
                  copy.status = "DRAFT";
                  copy.issueDate = todayIso();
                  copy.dueDate = addDaysIso(copy.issueDate, 7);
                  copy.amountPaid = 0;
                  state.draft = copy;
                  persistWorkingDraft();
                  state.view = "sheet";
                  state.cleanPreview = false;
                  updateHeaderUI();
                  renderStage();
                  showToast("Duplicated as a fresh editable PDF!");
                }
              }),
              el("button", {
                type: "button",
                className: "btn btn-danger",
                text: "Delete",
                onClick: () => {
                  if (!window.confirm(`Delete ${inv.invoiceNumber}?`)) return;
                  state.invoices = state.invoices.filter((x) => x.id !== inv.id);
                  saveJson(STORAGE_KEYS.INVOICES, state.invoices);
                  updateHeaderUI();
                  renderStage();
                  showToast("Deleted");
                }
              })
            ])
          ])
        );
      });
      listHost.appendChild(list);
    }

    renderFilteredList();

    // Backup & Restore Bar
    const restoreInput = el("input", {
      type: "file",
      accept: "application/json",
      className: "hidden",
      onChange: (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          try {
            const p = JSON.parse(String(r.result || "{}"));
            if (p.business) state.business = Object.assign({}, DEFAULT_BUSINESS, p.business);
            if (Array.isArray(p.invoices)) state.invoices = p.invoices;
            if (Array.isArray(p.clients)) state.clients = p.clients;
            if (Number(p.seq)) state.seq = Number(p.seq);
            persistBusiness();
            saveJson(STORAGE_KEYS.INVOICES, state.invoices);
            saveJson(STORAGE_KEYS.CLIENTS, state.clients);
            saveJson(STORAGE_KEYS.SEQ, state.seq);
            updateHeaderUI();
            renderStage();
            showToast("Backup restored!");
          } catch {
            showToast("Invalid backup file.");
          }
        };
        r.readAsText(f);
      }
    });

    shell.appendChild(
      el("div", { className: "backup-bar" }, [
        el("div", {}, [
          el("strong", { text: "Backup & Transfer Invoices" }),
          el("div", { className: "saved-meta", text: "Saved privately on your device (100% free). Export JSON anytime." })
        ]),
        el("div", { style: "display:flex;gap:8px;flex-wrap:wrap;" }, [
          el("button", {
            type: "button",
            className: "btn btn-outline",
            text: "Download Backup",
            onClick: () => {
              const payload = {
                exportedAt: new Date().toISOString(),
                business: state.business,
                invoices: state.invoices,
                clients: state.clients,
                seq: state.seq
              };
              const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
              const a = document.createElement("a");
              a.href = URL.createObjectURL(blob);
              a.download = `MILA_Invoices_Backup_${todayIso()}.json`;
              a.click();
              URL.revokeObjectURL(a.href);
              showToast("Backup downloaded!");
            }
          }),
          restoreInput,
          el("button", {
            type: "button",
            className: "btn btn-outline",
            text: "Restore Backup",
            onClick: () => restoreInput.click()
          })
        ])
      ])
    );

    stage.appendChild(shell);
  }

  function renderStage() {
    const stage = document.getElementById("studioStage");
    clearNode(stage);
    if (state.view === "sheet") renderPdfSheetView(stage);
    else renderSavedView(stage);
  }

  // Handle Admin Portal handoff (?new=1&company=...&name=...&phone=...&email=...)
  function initDraft() {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("new") === "1") {
        state.draft = createBlankDraft({
          clientCompany: params.get("company") || "",
          clientName: params.get("name") || "",
          clientPhone: params.get("phone") || "",
          clientEmail: params.get("email") || "",
          projectTitle: params.get("project") || ""
        });
        persistWorkingDraft();
        if (window.history && window.history.replaceState) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
        return;
      }
    } catch {
      // ignore
    }
    const savedActive = loadJson(STORAGE_KEYS.ACTIVE_DRAFT, null);
    state.draft = savedActive && Array.isArray(savedActive.items) ? savedActive : createBlankDraft();
  }

  // Toolbar Bindings
  document.getElementById("tabSheetBtn").addEventListener("click", () => {
    state.view = "sheet";
    updateHeaderUI();
    renderStage();
  });

  document.getElementById("tabSavedBtn").addEventListener("click", () => {
    state.view = "saved";
    updateHeaderUI();
    renderStage();
  });

  document.getElementById("saveInvoiceBtn").addEventListener("click", () => {
    saveCurrentInvoice(false);
  });

  document.getElementById("downloadPdfBtn").addEventListener("click", () => {
    if (state.draft && (state.draft.clientCompany || state.draft.clientName).trim()) {
      saveCurrentInvoice(true);
    }
    triggerPdfDownload(state.draft || createBlankDraft());
  });

  document.getElementById("togglePreviewBtn").addEventListener("click", () => {
    state.cleanPreview = !state.cleanPreview;
    updateHeaderUI();
    renderStage();
  });

  document.getElementById("shareWhatsAppBtn").addEventListener("click", () => {
    if (state.draft) shareWhatsApp(state.draft);
  });

  document.getElementById("shareEmailBtn").addEventListener("click", () => {
    if (state.draft) shareEmail(state.draft);
  });

  document.getElementById("newInvoiceBtn").addEventListener("click", () => {
    state.draft = createBlankDraft();
    persistWorkingDraft();
    state.cleanPreview = false;
    state.view = "sheet";
    updateHeaderUI();
    renderStage();
    showToast(`Started new invoice ${state.draft.invoiceNumber}`);
  });

  // Service worker registration
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").then((reg) => {
        if (reg && typeof reg.update === "function") reg.update().catch(() => {});
      }).catch(() => {});
    });
  }

  initDraft();
  updateHeaderUI();
  renderStage();
})();
