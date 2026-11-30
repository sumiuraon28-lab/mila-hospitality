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
    { code: "INR", symbol: "₹", pdfSymbol: "Rs. ", locale: "en-IN", major: "Rupees", minor: "Paise" },
    { code: "USD", symbol: "$", pdfSymbol: "$", locale: "en-US", major: "Dollars", minor: "Cents" },
    { code: "EUR", symbol: "€", pdfSymbol: "EUR ", locale: "en-IE", major: "Euros", minor: "Cents" },
    { code: "GBP", symbol: "£", pdfSymbol: "GBP ", locale: "en-GB", major: "Pounds", minor: "Pence" },
    { code: "AED", symbol: "AED ", pdfSymbol: "AED ", locale: "en-AE", major: "Dirhams", minor: "Fils" }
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

  // =========================================================================
  // REAL A4 PDF FILE GENERATOR (Pure JS — Zero external CDN, 100% offline-safe)
  // Renders a crisp 150-DPI luxury MILA A4 canvas & wraps it as valid PDF 1.4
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

  function buildPdfFromJpegBytes(jpegBytes, imgWidth, imgHeight) {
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

    // PDF 1.4 Header + binary marker
    pushStr("%PDF-1.4\n");
    pushBytes(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

    const offsets = [0]; // obj 0 free entry

    // 1: Catalog
    offsets.push(offset);
    pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

    // 2: Pages
    offsets.push(offset);
    pushStr("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

    // 3: Page (A4 = 595.28 x 841.89 pt)
    offsets.push(offset);
    pushStr("3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n");

    // 4: Image XObject (JPEG DCTDecode)
    offsets.push(offset);
    pushStr(
      `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushStr("\nendstream\nendobj\n");

    // 5: Page Content Stream
    const contentStream = "q 595.28 0 0 841.89 0 0 cm /Im0 Do Q\n";
    offsets.push(offset);
    pushStr(`5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);

    // xref table
    const xrefStart = offset;
    pushStr(`xref\n0 ${offsets.length}\n`);
    pushStr("0000000000 65535 f \n");
    for (let i = 1; i < offsets.length; i += 1) {
      pushStr(String(offsets[i]).padStart(10, "0") + " 00000 n \n");
    }

    // trailer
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

  async function generateInvoicePdfBlob(inv, biz, defaultLogoPath) {
    const W = 1240;
    const H = 1754;
    const M = 76;
    const CW = W - M * 2;
    const t = calculateTotals(inv);

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // Crisp White A4 background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    // Top Champagne Gold Ribbon
    const grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, "#7e5f2d");
    grad.addColorStop(0.5, "#d6bd96");
    grad.addColorStop(1, "#7e5f2d");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, 16);

    const [logoImg, sigImg] = await Promise.all([
      loadImageSafe(biz.logoDataUrl || defaultLogoPath || "./icon-192.png"),
      loadImageSafe(biz.signatureDataUrl || "")
    ]);

    // ---- HEADER ----
    let y = 62;
    let brandTextX = M;
    if (logoImg) {
      ctx.save();
      drawRoundedRect(ctx, M, y, 108, 108, 18);
      ctx.fillStyle = "#141816";
      ctx.fill();
      ctx.clip();
      ctx.drawImage(logoImg, M, y, 108, 108);
      ctx.restore();
      ctx.strokeStyle = "#c9ac78";
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, M, y, 108, 108, 18);
      ctx.stroke();
      brandTextX = M + 130;
    }

    // Left: Company Details
    let leftY = y + 32;
    ctx.fillStyle = "#171410";
    ctx.font = "bold 33px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText(biz.name || "MILA Hospitality Consultant", brandTextX, leftY);
    leftY += 26;

    if (biz.tagline) {
      ctx.fillStyle = "#8f6f39";
      ctx.font = "bold 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(biz.tagline.toUpperCase(), brandTextX, leftY);
      leftY += 26;
    }

    ctx.fillStyle = "#4e473e";
    ctx.font = "18px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const bizMetaLines = [];
    if (biz.address) bizMetaLines.push(...wrapCanvasText(ctx, biz.address, 520));
    const contactLine = [biz.phone, biz.email].filter(Boolean).join("   |   ");
    if (contactLine) bizMetaLines.push(contactLine);
    const regLine = [biz.gstin ? `GSTIN: ${biz.gstin}` : "", biz.pan ? `PAN: ${biz.pan}` : (biz.website || "")].filter(Boolean).join("   |   ");
    if (regLine) bizMetaLines.push(regLine);

    bizMetaLines.slice(0, 4).forEach((line) => {
      ctx.fillText(line, brandTextX, leftY);
      leftY += 24;
    });

    // Right: Document Title & Meta
    const rightX = W - M;
    let rightY = y + 32;
    ctx.textAlign = "right";
    ctx.fillStyle = "#8f6f39";
    ctx.font = "bold 36px Georgia, serif";
    ctx.fillText(getDocLabel(inv.docType), rightX, rightY);
    rightY += 32;

    // Status pill
    const statusText = (STATUS_OPTIONS.find((s) => s.id === inv.status) || STATUS_OPTIONS[0]).label.toUpperCase();
    ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const pillW = ctx.measureText(statusText).width + 28;
    const pillBg = inv.status === "PAID" ? "#eaf8f1" : (inv.status === "OVERDUE" ? "#fdf0ee" : "#faf6ed");
    const pillBorder = inv.status === "PAID" ? "#9dd8ba" : (inv.status === "OVERDUE" ? "#e9aca2" : "#d5c4a1");
    const pillInk = inv.status === "PAID" ? "#1b6f47" : (inv.status === "OVERDUE" ? "#a33827" : "#7c5e2b");
    drawRoundedRect(ctx, rightX - pillW, rightY - 19, pillW, 28, 14);
    ctx.fillStyle = pillBg;
    ctx.fill();
    ctx.strokeStyle = pillBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = pillInk;
    ctx.fillText(statusText, rightX - 14, rightY);
    rightY += 32;

    const metaPairs = [
      ["Invoice No:", inv.invoiceNumber || "—"],
      ["Issue Date:", formatDisplayDate(inv.issueDate)],
      inv.dueDate ? ["Due Date:", formatDisplayDate(inv.dueDate)] : null
    ].filter(Boolean);

    metaPairs.forEach(([k, v]) => {
      ctx.font = "600 18px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillStyle = "#766d5f";
      ctx.fillText(k, rightX - 175, rightY);
      ctx.font = "bold 18px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillStyle = "#171410";
      ctx.fillText(v, rightX, rightY);
      rightY += 26;
    });

    y = Math.max(leftY, rightY, y + 120) + 18;
    ctx.strokeStyle = "#e7decb";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(M, y);
    ctx.lineTo(W - M, y);
    ctx.stroke();

    // ---- BILLED TO & SUMMARY BOX ----
    y += 30;
    const partyStartY = y;
    ctx.textAlign = "left";
    ctx.fillStyle = "#8f6f39";
    ctx.font = "bold 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText("BILLED TO", M, y);
    y += 30;

    ctx.fillStyle = "#171410";
    ctx.font = "bold 25px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(inv.clientCompany || inv.clientName || "Valued Client", M, y);
    y += 28;

    ctx.fillStyle = "#4e473e";
    ctx.font = "19px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const clientDetails = [];
    if (inv.clientName && inv.clientCompany) clientDetails.push(`Attn: ${inv.clientName}`);
    if (inv.clientAddress) clientDetails.push(...wrapCanvasText(ctx, inv.clientAddress, 560));
    const cContact = [inv.clientPhone, inv.clientEmail].filter(Boolean).join("   |   ");
    if (cContact) clientDetails.push(cContact);
    if (inv.clientGstin) clientDetails.push(`GSTIN: ${inv.clientGstin}`);

    clientDetails.slice(0, 5).forEach((line) => {
      ctx.fillText(line, M, y);
      y += 26;
    });

    // Right Summary Card
    const boxW = 420;
    const boxX = W - M - boxW;
    const boxH = inv.projectTitle ? 156 : 114;
    drawRoundedRect(ctx, boxX, partyStartY - 12, boxW, boxH, 14);
    ctx.fillStyle = "#faf7f0";
    ctx.fill();
    ctx.strokeStyle = "#e7decb";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = "#8f6f39";
    ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const payableTitle = inv.status === "PAID" ? "AMOUNT PAID" : (t.amountPaid > 0 ? "BALANCE DUE" : "TOTAL PAYABLE");
    ctx.fillText(payableTitle, boxX + 22, partyStartY + 18);

    ctx.fillStyle = "#171410";
    ctx.font = "bold 36px Georgia, serif";
    ctx.fillText(formatMoney(inv.status === "PAID" ? t.grandTotal : t.balanceDue, inv.currency), boxX + 22, partyStartY + 62);

    ctx.fillStyle = "#6e6558";
    ctx.font = "17px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const dueCaption = inv.status === "PAID"
      ? "Settled in full — Thank you"
      : (inv.dueDate ? `Payable by ${formatDisplayDate(inv.dueDate)}` : "Payable upon receipt");
    ctx.fillText(dueCaption, boxX + 22, partyStartY + 88);

    if (inv.projectTitle) {
      ctx.strokeStyle = "#e7decb";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(boxX + 20, partyStartY + 104);
      ctx.lineTo(boxX + boxW - 20, partyStartY + 104);
      ctx.stroke();
      ctx.fillStyle = "#171410";
      ctx.font = "bold 17px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      const projLine = wrapCanvasText(ctx, `Project: ${inv.projectTitle}`, boxW - 44)[0] || "";
      ctx.fillText(projLine, boxX + 22, partyStartY + 130);
    }

    y = Math.max(y, partyStartY + boxH) + 28;

    // ---- LINE ITEMS TABLE ----
    const colNumX = M + 24;
    const colDescX = M + 66;
    const colSacX = M + 635;
    const colQtyX = M + 740;
    const colRateX = M + 900;
    const colAmtX = W - M - 16;

    // Table Header Bar
    ctx.fillStyle = "#171511";
    drawRoundedRect(ctx, M, y, CW, 48, 8);
    ctx.fill();

    ctx.fillStyle = "#ead5b0";
    ctx.font = "bold 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("#", colNumX, y + 30);
    ctx.textAlign = "left";
    ctx.fillText("SERVICE / DESCRIPTION", colDescX, y + 30);
    ctx.textAlign = "center";
    ctx.fillText("SAC", colSacX, y + 30);
    ctx.textAlign = "right";
    ctx.fillText("QTY", colQtyX, y + 30);
    ctx.fillText("RATE", colRateX, y + 30);
    ctx.fillText("AMOUNT", colAmtX, y + 30);

    y += 52;
    const items = Array.isArray(inv.items) ? inv.items : [];
    items.forEach((item, idx) => {
      ctx.font = "bold 19px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      const titleLines = wrapCanvasText(ctx, item.title || "Consultancy Service", 510);
      ctx.font = "16.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      const descLines = item.description ? wrapCanvasText(ctx, item.description, 510) : [];
      const rowHeight = Math.max(54, 24 + titleLines.length * 24 + descLines.length * 21 + 12);

      if (idx % 2 === 1) {
        ctx.fillStyle = "#fcfaf6";
        ctx.fillRect(M, y, CW, rowHeight);
      }

      ctx.textAlign = "center";
      ctx.fillStyle = "#766d5f";
      ctx.font = "bold 18px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(String(idx + 1), colNumX, y + 32);

      ctx.textAlign = "left";
      let ty = y + 32;
      ctx.fillStyle = "#171410";
      ctx.font = "bold 19px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      titleLines.forEach((ln) => {
        ctx.fillText(ln, colDescX, ty);
        ty += 24;
      });
      ctx.fillStyle = "#5b5449";
      ctx.font = "16.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      descLines.forEach((ln) => {
        ctx.fillText(ln, colDescX, ty);
        ty += 21;
      });

      ctx.textAlign = "center";
      ctx.fillStyle = "#5b5449";
      ctx.font = "17px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(item.sac || "—", colSacX, y + 32);

      const qty = Number(item.qty) || 0;
      const rate = Number(item.rate) || 0;
      ctx.textAlign = "right";
      ctx.fillStyle = "#171410";
      ctx.font = "600 18px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(String(qty), colQtyX, y + 32);
      ctx.fillText(formatMoney(rate, inv.currency), colRateX, y + 32);
      ctx.font = "bold 18.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(formatMoney(qty * rate, inv.currency), colAmtX, y + 32);

      y += rowHeight;
      ctx.strokeStyle = "#ece5d8";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(M, y);
      ctx.lineTo(W - M, y);
      ctx.stroke();
    });

    // ---- BOTTOM: WORDS + BANK/UPI (LEFT) & TOTALS (RIGHT) ----
    y += 28;
    const bottomTopY = y;
    const leftColW = 580;
    const rightColW = 460;
    const rightColX = W - M - rightColW;

    // Words Box
    ctx.font = "17.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const wordsLines = wrapCanvasText(ctx, `Amount in Words: ${numberToWords(t.grandTotal, inv.currency)}`, leftColW - 34);
    const wordsBoxH = 22 + wordsLines.length * 24;
    ctx.fillStyle = "#faf7f0";
    ctx.fillRect(M, y, leftColW, wordsBoxH);
    ctx.fillStyle = "#b5945b";
    ctx.fillRect(M, y, 5, wordsBoxH);
    ctx.textAlign = "left";
    ctx.fillStyle = "#2d2821";
    let wy = y + 28;
    wordsLines.forEach((ln) => {
      ctx.fillText(ln, M + 18, wy);
      wy += 24;
    });
    let leftBottomY = y + wordsBoxH + 18;

    // Bank & UPI Card
    const bankRows = [];
    if (biz.accountName && (biz.bankName || biz.accountNumber || biz.upiId)) bankRows.push(["Account Name", biz.accountName]);
    if (biz.bankName) bankRows.push(["Bank", biz.bankName]);
    if (biz.accountNumber) bankRows.push(["Account No.", biz.accountNumber]);
    if (biz.ifsc) bankRows.push(["IFSC / SWIFT", biz.ifsc]);
    if (biz.upiId) bankRows.push(["UPI ID", biz.upiId]);

    if (bankRows.length) {
      const bankH = 44 + bankRows.length * 28 + 12;
      drawRoundedRect(ctx, M, leftBottomY, leftColW, bankH, 12);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#e7decb";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = "#8f6f39";
      ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("BANK & UPI PAYMENT DETAILS", M + 18, leftBottomY + 28);

      let by = leftBottomY + 56;
      bankRows.forEach(([k, v]) => {
        ctx.textAlign = "left";
        ctx.fillStyle = "#766d5f";
        ctx.font = "600 17px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(k, M + 18, by);
        ctx.textAlign = "right";
        ctx.fillStyle = "#171410";
        ctx.font = "bold 17.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(v, M + leftColW - 18, by);
        by += 28;
      });
      leftBottomY += bankH;
    }

    // Right Totals Table
    const totalRows = [
      { label: "Subtotal", val: formatMoney(t.subtotal, inv.currency), kind: "normal" }
    ];
    if (t.discountAmount > 0) {
      totalRows.push({
        label: inv.discountType === "PERCENT" ? `Discount (${inv.discountValue}%)` : "Discount",
        val: "-" + formatMoney(t.discountAmount, inv.currency),
        kind: "normal"
      });
    }
    if (inv.taxMode === "CGST_SGST" && t.taxRate > 0) {
      totalRows.push({ label: `CGST (${t.taxRate / 2}%)`, val: formatMoney(t.cgstAmount, inv.currency), kind: "normal" });
      totalRows.push({ label: `SGST (${t.taxRate / 2}%)`, val: formatMoney(t.sgstAmount, inv.currency), kind: "normal" });
    } else if (inv.taxMode === "IGST" && t.taxRate > 0) {
      totalRows.push({ label: `IGST (${t.taxRate}%)`, val: formatMoney(t.igstAmount, inv.currency), kind: "normal" });
    } else if (inv.taxMode === "CUSTOM" && t.taxRate > 0) {
      totalRows.push({ label: `Tax (${t.taxRate}%)`, val: formatMoney(t.taxAmount, inv.currency), kind: "normal" });
    }
    totalRows.push({ label: "Grand Total", val: formatMoney(t.grandTotal, inv.currency), kind: "grand" });
    if (t.amountPaid > 0) {
      totalRows.push({ label: "Advance / Paid", val: "-" + formatMoney(t.amountPaid, inv.currency), kind: "normal" });
      totalRows.push({ label: "Balance Due", val: formatMoney(t.balanceDue, inv.currency), kind: "balance" });
    }

    let ry = bottomTopY;
    const totalBoxH = totalRows.reduce((sum, r) => sum + (r.kind === "grand" ? 54 : 42), 0);
    ctx.save();
    drawRoundedRect(ctx, rightColX, ry, rightColW, totalBoxH, 12);
    ctx.clip();

    totalRows.forEach((r) => {
      const rh = r.kind === "grand" ? 54 : 42;
      if (r.kind === "grand") {
        ctx.fillStyle = "#171511";
        ctx.fillRect(rightColX, ry, rightColW, rh);
        ctx.fillStyle = "#ead5b0";
        ctx.font = "bold 22px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      } else if (r.kind === "balance") {
        ctx.fillStyle = "#faf6ed";
        ctx.fillRect(rightColX, ry, rightColW, rh);
        ctx.fillStyle = "#7a5b26";
        ctx.font = "bold 19px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(rightColX, ry, rightColW, rh);
        ctx.fillStyle = "#4e473e";
        ctx.font = "600 18px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      }
      ctx.textAlign = "left";
      ctx.fillText(r.label, rightColX + 20, ry + (r.kind === "grand" ? 34 : 27));
      ctx.textAlign = "right";
      if (r.kind === "normal") {
        ctx.fillStyle = "#171410";
        ctx.font = "bold 18px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      } else if (r.kind === "grand") {
        ctx.fillStyle = "#f9eed9";
      }
      ctx.fillText(r.val, rightColX + rightColW - 20, ry + (r.kind === "grand" ? 34 : 27));

      ry += rh;
      if (r.kind === "normal") {
        ctx.strokeStyle = "#f0eadf";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(rightColX, ry);
        ctx.lineTo(rightColX + rightColW, ry);
        ctx.stroke();
      }
    });
    ctx.restore();
    ctx.strokeStyle = "#e7decb";
    ctx.lineWidth = 1.6;
    drawRoundedRect(ctx, rightColX, bottomTopY, rightColW, totalBoxH, 12);
    ctx.stroke();

    // ---- FOOTER: NOTES, TERMS & SIGNATURE ----
    const footerY = Math.max(leftBottomY, bottomTopY + totalBoxH) + 34;
    const clampedFooterY = Math.min(footerY, H - 300);
    ctx.strokeStyle = "#e7decb";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(M, clampedFooterY);
    ctx.lineTo(W - M, clampedFooterY);
    ctx.stroke();

    let fy = clampedFooterY + 28;
    ctx.textAlign = "left";
    if (inv.notes) {
      ctx.fillStyle = "#8f6f39";
      ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText("NOTES", M, fy);
      fy += 22;
      ctx.fillStyle = "#4e473e";
      ctx.font = "16.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      wrapCanvasText(ctx, inv.notes, 660).slice(0, 3).forEach((ln) => {
        ctx.fillText(ln, M, fy);
        fy += 21;
      });
      fy += 10;
    }
    if (inv.terms) {
      ctx.fillStyle = "#8f6f39";
      ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText("TERMS & CONDITIONS", M, fy);
      fy += 22;
      ctx.fillStyle = "#4e473e";
      ctx.font = "16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      wrapCanvasText(ctx, inv.terms, 660).slice(0, 5).forEach((ln) => {
        ctx.fillText(ln, M, fy);
        fy += 21;
      });
    }

    // Right: Signature block
    const sigBaseY = Math.max(clampedFooterY + 132, Math.min(H - 125, fy - 12));
    if (sigImg) {
      const maxSigW = 240;
      const maxSigH = 78;
      const ratio = Math.min(maxSigW / (sigImg.naturalWidth || 1), maxSigH / (sigImg.naturalHeight || 1), 1);
      const sw = (sigImg.naturalWidth || 160) * ratio;
      const sh = (sigImg.naturalHeight || 60) * ratio;
      ctx.drawImage(sigImg, W - M - sw, sigBaseY - sh - 16, sw, sh);
    }
    ctx.strokeStyle = "#b5a892";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(W - M - 260, sigBaseY);
    ctx.lineTo(W - M, sigBaseY);
    ctx.stroke();

    ctx.textAlign = "right";
    ctx.fillStyle = "#171410";
    ctx.font = "bold 18px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(biz.signatoryName || "Authorized Signatory", W - M, sigBaseY + 26);
    ctx.fillStyle = "#6e6558";
    ctx.font = "16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(biz.signatoryRole || biz.name || "", W - M, sigBaseY + 48);

    // Bottom Colophon Bar
    ctx.fillStyle = "#faf7f0";
    ctx.fillRect(0, H - 56, W, 56);
    ctx.strokeStyle = "#ece5d8";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, H - 56);
    ctx.lineTo(W, H - 56);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#766d5f";
    ctx.font = "16.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const colophonText = [biz.name, biz.email, biz.phone, biz.website].filter(Boolean).join("   •   ");
    ctx.fillText(colophonText, W / 2, H - 22);

    // Encode canvas as high-quality JPEG -> embed in real PDF 1.4 Blob
    const jpegDataUrl = canvas.toDataURL("image/jpeg", 0.92);
    const b64 = jpegDataUrl.split(",")[1];
    const binStr = atob(b64);
    const jpegBytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i += 1) {
      jpegBytes[i] = binStr.charCodeAt(i);
    }
    return buildPdfFromJpegBytes(jpegBytes, W, H);
  }

  function safePdfFileName(inv) {
    const num = String(inv.invoiceNumber || "MILA_Invoice").replace(/[^a-zA-Z0-9_-]+/g, "_");
    const client = String(inv.clientCompany || inv.clientName || "Client")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 28);
    return `${num}_${client || "Client"}.pdf`;
  }

  function triggerBlobDownload(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function buildShareMessage(inv, biz) {
    const t = calculateTotals(inv);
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

  // =========================================================================
  // MAIN MOUNTABLE STUDIO (Works inside Admin Portal AND standalone /invoice/)
  // =========================================================================
  function createStudioController(container, options) {
    const opts = options || {};
    const notify = typeof opts.showToast === "function" ? opts.showToast : () => {};
    const defaultLogoPath = opts.defaultLogoPath || "./icon-192.png";
    const adminClients = Array.isArray(opts.adminClients) ? opts.adminClients : [];
    const adminEnquiries = Array.isArray(opts.adminEnquiries) ? opts.adminEnquiries : [];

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
      return state.business.logoDataUrl || defaultLogoPath;
    }

    function persistDraft() {
      if (state.draft) saveJson(STORAGE_KEYS.ACTIVE_DRAFT, state.draft);
    }

    function persistBusiness() {
      saveJson(STORAGE_KEYS.BUSINESS, state.business);
    }

    function upsertLocalClient(inv) {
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

    // Combine saved invoice clients + live Admin Portal clients & enquiries for 1-tap autofill
    function getCombinedClientChoices() {
      const list = [];
      const seen = new Set();
      function addChoice(sourceLabel, obj) {
        const label = (obj.company || obj.name || "").trim();
        if (!label) return;
        const k = label.toLowerCase();
        if (seen.has(k)) return;
        seen.add(k);
        list.push(Object.assign({ choiceId: "c_" + list.length, label: `${label} (${sourceLabel})` }, obj));
      }
      state.clients.forEach((c) => addChoice("Saved", c));
      adminEnquiries.forEach((e) => addChoice("Enquiry", {
        company: e.company_name || e.business_name || "",
        name: e.contact_name || e.full_name || "",
        phone: e.phone || e.mobile || "",
        email: e.email || "",
        project: e.service_interest || e.subject || ""
      }));
      adminClients.forEach((c) => addChoice("Client", {
        company: c.company_name || c.business_name || c.property_name || "",
        name: c.contact_name || c.full_name || "",
        phone: c.phone || c.mobile || "",
        email: c.email || "",
        address: c.city || c.location || ""
      }));
      return list;
    }

    function saveCurrentInvoice(silent) {
      const d = state.draft;
      if (!d) return null;
      if (!(d.clientCompany || d.clientName).trim()) {
        if (!silent) notify("Enter the Client or Hotel Name in 'Billed To' before saving.");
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
      persistDraft();
      upsertLocalClient(saved);
      if (!silent) notify(`Saved ${saved.invoiceNumber}! You can download, share, or edit anytime.`);
      return saved;
    }

    async function downloadPdf(inv) {
      try {
        notify("Generating A4 PDF...");
        if (inv === state.draft && (inv.clientCompany || inv.clientName).trim()) {
          saveCurrentInvoice(true);
        }
        const blob = await generateInvoicePdfBlob(inv, state.business, defaultLogoPath);
        const fileName = safePdfFileName(inv);
        triggerBlobDownload(blob, fileName);
        notify(`Downloaded ${fileName}`);
      } catch (err) {
        notify("PDF download failed: " + (err && err.message ? err.message : "try again"));
      }
    }

    async function sharePdfWithClient(inv) {
      try {
        notify("Preparing PDF to share...");
        if (inv === state.draft && (inv.clientCompany || inv.clientName).trim()) {
          saveCurrentInvoice(true);
        }
        const blob = await generateInvoicePdfBlob(inv, state.business, defaultLogoPath);
        const fileName = safePdfFileName(inv);
        const file = new File([blob], fileName, { type: "application/pdf" });
        const summary = buildShareMessage(inv, state.business).replace(/\*/g, "");

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `${getDocLabel(inv.docType)} ${inv.invoiceNumber}`,
            text: summary
          });
          notify("Invoice PDF shared!");
          return;
        }
        // Fallback: download the PDF AND open WhatsApp with the billing summary
        triggerBlobDownload(blob, fileName);
        shareWhatsApp(inv);
        notify(`PDF downloaded (${fileName}) & WhatsApp opened — attach the PDF!`);
      } catch (err) {
        if (err && err.name === "AbortError") return;
        shareWhatsApp(inv);
      }
    }

    function shareWhatsApp(inv) {
      const msg = buildShareMessage(inv, state.business);
      const digits = String(inv.clientPhone || "").replace(/\D/g, "");
      const phone = digits.length === 10 ? "91" + digits : (digits.length > 10 ? digits : "");
      const url = phone
        ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
        : `https://wa.me/?text=${encodeURIComponent(msg)}`;
      window.open(url, "_blank", "noopener,noreferrer");
    }

    function shareEmail(inv) {
      const subject = `${getDocLabel(inv.docType)} ${inv.invoiceNumber} — ${state.business.name}`;
      const body = buildShareMessage(inv, state.business).replace(/\*/g, "");
      window.location.href = `mailto:${encodeURIComponent((inv.clientEmail || "").trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }

    function render() {
      clearNode(container);
      const wrap = el("div", { className: "mila-inv-root" });

      // Studio Top Controls Bar
      const topBar = el("div", { className: "mila-inv-bar" }, [
        el("div", { className: "mila-inv-bar-top" }, [
          el("div", {}, [
            el("div", { className: "mila-inv-kicker", text: "MILA Hospitality Billing" }),
            el("h2", { className: "serif mila-inv-heading", text: "Client Invoice PDF Studio" })
          ]),
          el("div", { className: "mila-inv-tabs" }, [
            el("button", {
              type: "button",
              className: "mila-inv-tab" + (state.view === "sheet" ? " active" : ""),
              text: "Editable PDF",
              onClick: () => { state.view = "sheet"; render(); }
            }),
            el("button", {
              type: "button",
              className: "mila-inv-tab" + (state.view === "saved" ? " active" : ""),
              text: `Saved (${state.invoices.length})`,
              onClick: () => { state.view = "saved"; render(); }
            })
          ])
        ]),
        state.view === "sheet"
          ? el("div", { className: "mila-inv-actions" }, [
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-emerald",
                text: "Save Invoice",
                onClick: () => {
                  const saved = saveCurrentInvoice(false);
                  if (saved) render();
                }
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
                text: "Share PDF to Client",
                onClick: () => sharePdfWithClient(state.draft)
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
                text: "+ New",
                onClick: () => {
                  state.draft = createBlankDraft();
                  persistDraft();
                  state.cleanPreview = false;
                  render();
                  notify(`Started new invoice ${state.draft.invoiceNumber}`);
                }
              })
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

      if (!state.cleanPreview) {
        wrap.appendChild(
          el("div", { className: "mila-inv-hint" }, [
            el("span", { text: "Tap anywhere on the white invoice page to edit text, logo, client, rates, GST, bank/UPI, or signature. Save, Download PDF, or Share directly to WhatsApp!" }),
            el("strong", { text: d.id ? `Editing: ${d.invoiceNumber}` : "Auto-Saved Draft" })
          ])
        );
      }

      const paper = el("article", {
        className: "mila-pdf-paper" + (state.cleanPreview ? " preview-clean" : "")
      });
      paper.appendChild(el("div", { className: "mila-pdf-ribbon" }));

      const live = { summaryLabel: null, summaryBig: null, summarySub: null, wordsText: null, totalsHost: null, colophon: null };

      function refreshLive() {
        const t = calculateTotals(d);
        if (live.summaryLabel) live.summaryLabel.textContent = d.status === "PAID" ? "Amount Paid" : (t.amountPaid > 0 ? "Balance Due" : "Total Payable");
        if (live.summaryBig) live.summaryBig.textContent = formatMoney(d.status === "PAID" ? t.grandTotal : t.balanceDue, d.currency);
        if (live.summarySub) live.summarySub.textContent = d.status === "PAID" ? "Settled in full — Thank you" : (d.dueDate ? `Payable by ${formatDisplayDate(d.dueDate)}` : "Payable upon receipt");
        if (live.wordsText) live.wordsText.textContent = numberToWords(t.grandTotal, d.currency);
        if (live.colophon) live.colophon.textContent = [b.name, b.email, b.phone, b.website].filter(Boolean).join("  •  ");
        renderTotals(t);
      }

      const logoInput = el("input", {
        type: "file", accept: "image/*", className: "hidden",
        onChange: async (e) => {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          try { b.logoDataUrl = await compressImageFile(f, 360); persistBusiness(); render(); notify("Logo updated!"); }
          catch (err) { notify(err.message || "Could not load logo"); }
        }
      });

      const sigInput = el("input", {
        type: "file", accept: "image/*", className: "hidden",
        onChange: async (e) => {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          try { b.signatureDataUrl = await compressImageFile(f, 480); persistBusiness(); render(); notify("Signature added!"); }
          catch (err) { notify(err.message || "Could not load signature"); }
        }
      });

      function pInput(props, val, onUpd, hideEmpty) {
        const node = el("input", Object.assign({ value: val || "" }, props, {
          className: "mila-p-input " + (props.className || "") + (hideEmpty ? " hide-empty" : ""),
          onInput: (e) => { onUpd(e.target.value); if (hideEmpty) markEmptyClass(node, e.target.value); }
        }));
        if (hideEmpty) markEmptyClass(node, val);
        return node;
      }

      function pTextarea(props, val, onUpd, hideEmpty) {
        const node = el("textarea", Object.assign({ rows: 1, value: val || "" }, props, {
          className: "mila-p-textarea " + (props.className || "") + (hideEmpty ? " hide-empty" : ""),
          onInput: (e) => { onUpd(e.target.value); autoGrow(node); if (hideEmpty) markEmptyClass(node, e.target.value); }
        }));
        if (hideEmpty) markEmptyClass(node, val);
        requestAnimationFrame(() => autoGrow(node));
        return node;
      }

      // Header
      const header = el("div", { className: "mila-p-header" }, [
        el("div", { className: "mila-p-brand" }, [
          logoInput,
          el("button", {
            type: "button",
            className: "mila-p-logo-btn",
            onClick: () => { if (!state.cleanPreview) logoInput.click(); }
          }, [
            el("img", { src: logoSrc(), alt: b.name || "MILA" }),
            el("span", { className: "mila-p-logo-tag editor-only", text: "Logo" })
          ]),
          el("div", { className: "mila-p-company" }, [
            pInput({ className: "mila-p-company-name", placeholder: "Business Name" }, b.name, (v) => { b.name = v; persistBusiness(); refreshLive(); }, false),
            pInput({ className: "mila-p-company-tag", placeholder: "Tagline" }, b.tagline, (v) => { b.tagline = v; persistBusiness(); }, true),
            pTextarea({ className: "mila-p-meta", placeholder: "Office Address" }, b.address, (v) => { b.address = v; persistBusiness(); }, true),
            el("div", { className: "mila-p-grid2" }, [
              pInput({ className: "mila-p-meta", type: "tel", placeholder: "Phone" }, b.phone, (v) => { b.phone = v; persistBusiness(); refreshLive(); }, true),
              pInput({ className: "mila-p-meta", type: "email", placeholder: "Email" }, b.email, (v) => { b.email = v; persistBusiness(); refreshLive(); }, true),
              pInput({ className: "mila-p-meta", placeholder: "GSTIN (optional)" }, b.gstin, (v) => { b.gstin = v.toUpperCase(); persistBusiness(); }, true),
              pInput({ className: "mila-p-meta", placeholder: "PAN / Website" }, b.pan || b.website, (v) => { b.pan = v; persistBusiness(); }, true)
            ])
          ])
        ]),
        el("div", { className: "mila-p-docmeta" }, [
          el("select", {
            className: "mila-p-select mila-p-doctype",
            value: d.docType,
            onChange: (e) => { d.docType = e.target.value; persistDraft(); }
          }, DOC_TYPES.map((dt) => el("option", { value: dt.id, text: dt.label, selected: d.docType === dt.id ? "selected" : null }))),
          (() => {
            const stSel = el("select", {
              className: `mila-p-select mila-p-status st-${d.status}`,
              value: d.status,
              onChange: (e) => {
                d.status = e.target.value;
                stSel.className = `mila-p-select mila-p-status st-${d.status}`;
                persistDraft();
                refreshLive();
              }
            }, STATUS_OPTIONS.map((s) => el("option", { value: s.id, text: s.label, selected: d.status === s.id ? "selected" : null })));
            return stSel;
          })(),
          el("div", { className: "mila-p-meta-rows" }, [
            el("div", { className: "mila-p-meta-row" }, [
              el("span", { text: "Invoice No" }),
              pInput({ className: "mila-p-meta-val", placeholder: "MILA-2026-001" }, d.invoiceNumber, (v) => { d.invoiceNumber = v; persistDraft(); }, false)
            ]),
            el("div", { className: "mila-p-meta-row" }, [
              el("span", { text: "Issue Date" }),
              el("input", { type: "date", className: "mila-p-input mila-p-meta-val", value: d.issueDate || "", onChange: (e) => { d.issueDate = e.target.value; persistDraft(); } })
            ]),
            el("div", { className: "mila-p-meta-row" }, [
              el("span", { text: "Due Date" }),
              el("input", { type: "date", className: "mila-p-input mila-p-meta-val", value: d.dueDate || "", onChange: (e) => { d.dueDate = e.target.value; persistDraft(); refreshLive(); } })
            ]),
            el("div", { className: "mila-p-meta-row editor-only" }, [
              el("span", { text: "Currency" }),
              el("select", {
                className: "mila-p-select mila-p-meta-val",
                value: d.currency,
                onChange: (e) => { d.currency = e.target.value; b.defaultCurrency = d.currency; persistBusiness(); persistDraft(); render(); }
              }, CURRENCIES.map((c) => el("option", { value: c.code, text: `${c.code} (${c.symbol.trim()})`, selected: d.currency === c.code ? "selected" : null })))
            ])
          ])
        ])
      ]);

      // Billed To + Summary Card
      const clientChoices = getCombinedClientChoices();
      const clientPicker = clientChoices.length
        ? el("select", {
            className: "mila-p-picker editor-only",
            onChange: (e) => {
              const c = clientChoices.find((x) => x.choiceId === e.target.value);
              if (!c) return;
              d.clientCompany = c.company || "";
              d.clientName = c.name || "";
              d.clientPhone = c.phone || "";
              d.clientEmail = c.email || "";
              d.clientGstin = c.gstin || "";
              d.clientAddress = c.address || "";
              if (c.project) d.projectTitle = c.project;
              persistDraft();
              render();
              notify(`Loaded ${c.company || c.name}`);
            }
          }, [el("option", { value: "", text: "Autofill Client / Lead..." })].concat(
            clientChoices.map((c) => el("option", { value: c.choiceId, text: c.label }))
          ))
        : null;

      live.summaryLabel = el("div", { className: "mila-p-kicker", text: "Total Payable" });
      live.summaryBig = el("div", { className: "mila-p-bigamt" });
      live.summarySub = el("div", { className: "mila-p-subcap" });

      const projWrap = el("div", { className: "mila-p-proj hide-empty" }, [
        el("div", { className: "mila-p-kicker", text: "Project / Engagement" }),
        pInput({ className: "mila-p-proj-input", placeholder: "e.g., Pre-Opening Bar & Kitchen Launch" }, d.projectTitle, (v) => {
          d.projectTitle = v; markEmptyClass(projWrap, v); persistDraft();
        }, false)
      ]);
      markEmptyClass(projWrap, d.projectTitle);

      const parties = el("div", { className: "mila-p-parties" }, [
        el("div", {}, [
          el("div", { className: "mila-p-kicker-row" }, [
            el("span", { className: "mila-p-kicker", text: "Billed To" }),
            clientPicker
          ]),
          pInput({ className: "mila-p-client-name", placeholder: "Client Hotel / Restaurant / Company Name *" }, d.clientCompany, (v) => { d.clientCompany = v; persistDraft(); }, false),
          pInput({ className: "mila-p-meta", placeholder: "Contact Person Name" }, d.clientName, (v) => { d.clientName = v; persistDraft(); }, true),
          pTextarea({ className: "mila-p-meta", placeholder: "Client Billing Address" }, d.clientAddress, (v) => { d.clientAddress = v; persistDraft(); }, true),
          el("div", { className: "mila-p-grid2" }, [
            pInput({ className: "mila-p-meta", type: "tel", placeholder: "Client Phone / WhatsApp" }, d.clientPhone, (v) => { d.clientPhone = v; persistDraft(); }, true),
            pInput({ className: "mila-p-meta", type: "email", placeholder: "Client Email" }, d.clientEmail, (v) => { d.clientEmail = v; persistDraft(); }, true),
            pInput({ className: "mila-p-meta", placeholder: "Client GSTIN (optional)" }, d.clientGstin, (v) => { d.clientGstin = v.toUpperCase(); persistDraft(); }, true)
          ])
        ]),
        el("div", { className: "mila-p-summary" }, [
          el("div", {}, [live.summaryLabel, live.summaryBig, live.summarySub]),
          projWrap
        ])
      ]);

      // Table
      const tbody = el("tbody");
      function renderRows() {
        clearNode(tbody);
        d.items.forEach((item, idx) => {
          const lineCell = el("td", {
            className: "num mila-p-linetotal",
            text: formatMoney((Number(item.qty) || 0) * (Number(item.rate) || 0), d.currency)
          });
          tbody.appendChild(
            el("tr", {}, [
              el("td", { className: "center", style: "width:34px;color:#766d5f;font-weight:700;", text: String(idx + 1) }),
              el("td", {}, [
                pInput({ className: "mila-p-item-title", placeholder: "Service title..." }, item.title, (v) => { item.title = v; persistDraft(); }, false),
                pTextarea({ className: "mila-p-item-desc", placeholder: "Optional scope description..." }, item.description, (v) => { item.description = v; persistDraft(); }, true)
              ]),
              el("td", { className: "center", style: "width:74px;" }, [
                pInput({ className: "mila-p-item-sac", placeholder: "998311" }, item.sac, (v) => { item.sac = v; persistDraft(); }, true)
              ]),
              el("td", { className: "num", style: "width:62px;" }, [
                el("input", {
                  type: "number", min: "0", step: "any", className: "mila-p-input mila-p-num", value: item.qty,
                  onInput: (e) => {
                    item.qty = Number(e.target.value) || 0;
                    lineCell.textContent = formatMoney(item.qty * (Number(item.rate) || 0), d.currency);
                    persistDraft(); refreshLive();
                  }
                })
              ]),
              el("td", { className: "num", style: "width:106px;" }, [
                el("input", {
                  type: "number", min: "0", step: "any", className: "mila-p-input mila-p-num", value: item.rate,
                  onInput: (e) => {
                    item.rate = Number(e.target.value) || 0;
                    lineCell.textContent = formatMoney((Number(item.qty) || 0) * item.rate, d.currency);
                    persistDraft(); refreshLive();
                  }
                })
              ]),
              lineCell,
              el("td", { className: "center editor-only", style: "width:32px;" }, [
                d.items.length > 1
                  ? el("button", {
                      type: "button", className: "mila-p-delrow", text: "×",
                      onClick: () => { d.items.splice(idx, 1); persistDraft(); renderRows(); refreshLive(); }
                    })
                  : null
              ])
            ])
          );
        });
      }

      const table = el("table", { className: "mila-p-table" }, [
        el("thead", {}, [
          el("tr", {}, [
            el("th", { className: "center", text: "#" }),
            el("th", { text: "Service / Description" }),
            el("th", { className: "center", text: "SAC" }),
            el("th", { className: "num", text: "Qty" }),
            el("th", { className: "num", text: `Rate (${getCurrencyMeta(d.currency).symbol.trim()})` }),
            el("th", { className: "num", text: "Amount" }),
            el("th", { className: "center editor-only", text: "" })
          ])
        ]),
        tbody
      ]);
      renderRows();

      const presetsBar = el("div", { className: "mila-p-addbar editor-only" }, [
        el("button", {
          type: "button", className: "mila-p-addbtn", text: "+ Add Service Row",
          onClick: () => { d.items.push({ id: uid(), title: "", description: "", sac: "998311", qty: 1, rate: 0 }); persistDraft(); renderRows(); }
        }),
        el("div", { className: "mila-p-presets" }, HOSPITALITY_PRESETS.map((pr) =>
          el("button", {
            type: "button", className: "mila-p-preset", text: pr.label,
            onClick: () => {
              if (d.items.length === 1 && Number(d.items[0].rate) === 0) d.items[0] = Object.assign({ id: uid() }, pr);
              else d.items.push(Object.assign({ id: uid() }, pr));
              persistDraft(); renderRows(); refreshLive(); notify(`Added ${pr.title}`);
            }
          })
        ))
      ]);

      // Bottom Left: Words + Bank/UPI
      live.wordsText = el("span");
      const wordsBox = el("div", { className: "mila-p-words" }, [el("strong", { text: "Amount in Words: " }), live.wordsText]);

      function hasBank() { return Boolean((b.bankName || b.accountNumber || b.ifsc || b.upiId || "").trim()); }
      const bankCard = el("div", { className: "mila-p-bank hide-empty" }, [
        el("div", { className: "mila-p-kicker", text: "Bank & UPI Payment Details" })
      ]);
      [
        ["Account Name", "accountName", "MILA Hospitality Consultant", false],
        ["Bank Name", "bankName", "e.g., HDFC Bank", false],
        ["Account No.", "accountNumber", "Enter account number", false],
        ["IFSC / SWIFT", "ifsc", "e.g., HDFC0001234", true],
        ["UPI ID", "upiId", "e.g., mila@okhdfcbank", false]
      ].forEach(([lbl, key, ph, up]) => {
        const row = el("div", { className: "mila-p-bank-row hide-empty" }, [
          el("span", { text: lbl }),
          pInput({ className: "mila-p-bank-val", placeholder: ph }, b[key], (v) => {
            b[key] = up ? v.toUpperCase() : v;
            markEmptyClass(row, b[key]);
            markEmptyClass(bankCard, hasBank());
            persistBusiness();
          }, false)
        ]);
        markEmptyClass(row, b[key]);
        bankCard.appendChild(row);
      });
      markEmptyClass(bankCard, hasBank());

      // Bottom Right: Totals
      live.totalsHost = el("div", { className: "mila-p-totals" });

      function renderTotals(t) {
        const host = live.totalsHost;
        if (!host) return;
        const activeId = document.activeElement && document.activeElement.id;
        clearNode(host);

        host.appendChild(el("div", { className: "mila-pt-row" }, [el("span", { text: "Subtotal" }), el("strong", { text: formatMoney(t.subtotal, d.currency) })]));

        host.appendChild(
          el("div", { className: "mila-pt-row hide-empty" + (t.discountAmount <= 0 ? " is-empty" : "") }, [
            el("div", { className: "mila-pt-ctrl" }, [
              el("span", { text: "Discount" }),
              el("select", {
                className: "mila-p-select mila-pt-sel editor-only",
                value: d.discountType,
                onChange: (e) => { d.discountType = e.target.value; persistDraft(); refreshLive(); }
              }, [
                el("option", { value: "FLAT", text: getCurrencyMeta(d.currency).symbol.trim(), selected: d.discountType === "FLAT" ? "selected" : null }),
                el("option", { value: "PERCENT", text: "%", selected: d.discountType === "PERCENT" ? "selected" : null })
              ]),
              el("input", {
                id: "milaInvDiscIn", type: "number", min: "0", step: "any", className: "mila-p-input mila-pt-in editor-only", value: d.discountValue,
                onInput: (e) => { d.discountValue = Number(e.target.value) || 0; persistDraft(); refreshLive(); }
              })
            ]),
            el("strong", { text: t.discountAmount > 0 ? "-" + formatMoney(t.discountAmount, d.currency) : formatMoney(0, d.currency) })
          ])
        );

        host.appendChild(
          el("div", { className: "mila-pt-row editor-only" }, [
            el("div", { className: "mila-pt-ctrl" }, [
              el("select", {
                className: "mila-p-select mila-pt-sel",
                value: d.taxMode,
                onChange: (e) => { d.taxMode = e.target.value; b.defaultTaxMode = d.taxMode; persistBusiness(); persistDraft(); refreshLive(); }
              }, TAX_MODES.map((tm) => el("option", { value: tm.id, text: tm.label, selected: d.taxMode === tm.id ? "selected" : null }))),
              d.taxMode !== "NONE"
                ? el("input", {
                    id: "milaInvTaxIn", type: "number", min: "0", max: "100", step: "any", className: "mila-p-input mila-pt-in", value: d.taxRate,
                    onInput: (e) => { d.taxRate = Number(e.target.value) || 0; b.defaultTaxRate = d.taxRate; persistBusiness(); persistDraft(); refreshLive(); }
                  })
                : null,
              d.taxMode !== "NONE" ? el("span", { text: "%" }) : null
            ]),
            el("strong", { text: formatMoney(t.taxAmount, d.currency) })
          ])
        );

        if (d.taxMode === "CGST_SGST" && t.taxRate > 0) {
          host.appendChild(el("div", { className: "mila-pt-row" }, [el("span", { text: `CGST (${t.taxRate / 2}%)` }), el("strong", { text: formatMoney(t.cgstAmount, d.currency) })]));
          host.appendChild(el("div", { className: "mila-pt-row" }, [el("span", { text: `SGST (${t.taxRate / 2}%)` }), el("strong", { text: formatMoney(t.sgstAmount, d.currency) })]));
        } else if (d.taxMode === "IGST" && t.taxRate > 0) {
          host.appendChild(el("div", { className: "mila-pt-row" }, [el("span", { text: `IGST (${t.taxRate}%)` }), el("strong", { text: formatMoney(t.igstAmount, d.currency) })]));
        } else if (d.taxMode === "CUSTOM" && t.taxRate > 0) {
          host.appendChild(el("div", { className: "mila-pt-row" }, [el("span", { text: `Tax (${t.taxRate}%)` }), el("strong", { text: formatMoney(t.taxAmount, d.currency) })]));
        }

        host.appendChild(el("div", { className: "mila-pt-row grand" }, [el("span", { text: "Grand Total" }), el("strong", { text: formatMoney(t.grandTotal, d.currency) })]));

        host.appendChild(
          el("div", { className: "mila-pt-row hide-empty" + (t.amountPaid <= 0 ? " is-empty" : "") }, [
            el("div", { className: "mila-pt-ctrl" }, [
              el("span", { text: "Advance / Paid" }),
              el("input", {
                id: "milaInvAdvIn", type: "number", min: "0", step: "any", className: "mila-p-input mila-pt-in editor-only", value: d.amountPaid,
                onInput: (e) => { d.amountPaid = Number(e.target.value) || 0; persistDraft(); refreshLive(); }
              })
            ]),
            el("strong", { text: t.amountPaid > 0 ? "-" + formatMoney(t.amountPaid, d.currency) : formatMoney(0, d.currency) })
          ])
        );

        if (t.amountPaid > 0) {
          host.appendChild(el("div", { className: "mila-pt-row balance" }, [el("span", { text: "Balance Due" }), el("strong", { text: formatMoney(t.balanceDue, d.currency) })]));
        }

        if (activeId && ["milaInvDiscIn", "milaInvTaxIn", "milaInvAdvIn"].includes(activeId)) {
          const back = document.getElementById(activeId);
          if (back) back.focus();
        }
      }

      // Footer
      const notesGrp = el("div", { className: "hide-empty" }, [
        el("div", { className: "mila-p-kicker", text: "Notes" }),
        pTextarea({ className: "mila-p-foottext", placeholder: "Optional client note..." }, d.notes, (v) => { d.notes = v; markEmptyClass(notesGrp, v); persistDraft(); }, false)
      ]);
      markEmptyClass(notesGrp, d.notes);

      const termsGrp = el("div", { className: "hide-empty" }, [
        el("div", { className: "mila-p-kicker", text: "Terms & Conditions" }),
        pTextarea({ className: "mila-p-foottext", placeholder: "Payment terms..." }, d.terms, (v) => { d.terms = v; b.defaultTerms = v; markEmptyClass(termsGrp, v); persistBusiness(); persistDraft(); }, false)
      ]);
      markEmptyClass(termsGrp, d.terms);

      const sigBlock = el("div", { className: "mila-p-sigblock" }, [
        sigInput,
        el("button", {
          type: "button",
          className: "mila-p-sigbtn" + (b.signatureDataUrl ? "" : " editor-only"),
          onClick: () => { if (!state.cleanPreview) sigInput.click(); }
        }, b.signatureDataUrl ? [el("img", { src: b.signatureDataUrl, alt: "Signature" })] : [el("span", { text: "+ Tap to Upload Signature" })]),
        b.signatureDataUrl
          ? el("button", { type: "button", className: "mila-p-preset editor-only", text: "Remove Signature", onClick: () => { b.signatureDataUrl = ""; persistBusiness(); render(); } })
          : null,
        el("div", { className: "mila-p-sigline" }, [
          pInput({ className: "mila-p-signame", placeholder: "Authorized Signatory" }, b.signatoryName, (v) => { b.signatoryName = v; persistBusiness(); }, false),
          pInput({ className: "mila-p-sigrole", placeholder: "MILA Hospitality Consultant" }, b.signatoryRole, (v) => { b.signatoryRole = v; persistBusiness(); }, true)
        ])
      ]);

      const inner = el("div", { className: "mila-pdf-inner" }, [
        header,
        parties,
        el("div", { className: "mila-p-tablewrap" }, table),
        presetsBar,
        el("div", { className: "mila-p-bottom" }, [el("div", {}, [wordsBox, bankCard]), live.totalsHost]),
        el("div", { className: "mila-p-footer" }, [el("div", {}, [notesGrp, termsGrp]), sigBlock])
      ]);

      live.colophon = el("div", { className: "mila-p-colophon" });
      paper.appendChild(inner);
      paper.appendChild(live.colophon);
      wrap.appendChild(paper);
      refreshLive();
    }

    function renderSavedList(wrap) {
      const cur = state.business.defaultCurrency || "INR";
      let billed = 0, collected = 0, pending = 0, paidCnt = 0;
      state.invoices.forEach((inv) => {
        if (inv.docType === "QUOTATION") return;
        const t = calculateTotals(inv);
        billed += t.grandTotal;
        if (inv.status === "PAID") { collected += t.grandTotal; paidCnt += 1; }
        else { collected += t.amountPaid; pending += t.balanceDue; }
      });

      wrap.appendChild(
        el("div", { className: "mila-inv-kpis" }, [
          el("div", { className: "mila-inv-kpi" }, [el("div", { className: "lbl", text: "Total Billed" }), el("div", { className: "val gold", text: formatMoney(billed, cur) })]),
          el("div", { className: "mila-inv-kpi" }, [el("div", { className: "lbl", text: "Collected" }), el("div", { className: "val emerald", text: formatMoney(collected, cur) }), el("div", { className: "sub", text: `${paidCnt} paid` })]),
          el("div", { className: "mila-inv-kpi" }, [el("div", { className: "lbl", text: "Pending" }), el("div", { className: "val amber", text: formatMoney(pending, cur) })])
        ])
      );

      const listHost = el("div", { className: "mila-inv-savedlist" });
      wrap.appendChild(
        el("input", {
          type: "search",
          className: "mila-inv-search",
          value: state.searchQuery,
          placeholder: "Search saved invoices by client, hotel, or invoice #...",
          onInput: (e) => { state.searchQuery = e.target.value; drawList(); }
        })
      );
      wrap.appendChild(listHost);

      function drawList() {
        clearNode(listHost);
        const q = state.searchQuery.trim().toLowerCase();
        const filtered = state.invoices.filter((inv) => {
          if (!q) return true;
          return [inv.invoiceNumber, inv.clientCompany, inv.clientName, inv.projectTitle, inv.clientPhone].join(" ").toLowerCase().includes(q);
        });

        if (!filtered.length) {
          listHost.appendChild(
            el("div", { className: "mila-inv-empty" }, [
              el("h3", { className: "serif", text: "No Saved Invoices Yet" }),
              el("p", { text: "Edit your MILA invoice on the Editable PDF tab and tap Save Invoice — every saved invoice stays here to download, share, or edit again anytime." }),
              el("button", { type: "button", className: "mila-inv-btn mila-inv-btn-gold", text: "Go to Editable PDF", onClick: () => { state.view = "sheet"; render(); } })
            ])
          );
          return;
        }

        filtered.forEach((inv) => {
          const t = calculateTotals(inv);
          const settled = inv.status === "PAID" || t.balanceDue <= 0.009;
          listHost.appendChild(
            el("div", { className: "mila-inv-card" }, [
              el("div", { className: "mila-inv-card-top" }, [
                el("div", {}, [
                  el("div", { className: "mila-inv-num", text: `${inv.invoiceNumber}  •  ${getDocLabel(inv.docType)}  •  ${inv.status}` }),
                  el("div", { className: "mila-inv-client", text: inv.clientCompany || inv.clientName || "Client" }),
                  el("div", { className: "mila-inv-sub", text: `${inv.projectTitle ? inv.projectTitle + " • " : ""}${formatDisplayDate(inv.issueDate)}` })
                ]),
                el("div", { style: "text-align:right;" }, [
                  el("div", { className: "mila-inv-amt", text: formatMoney(t.grandTotal, inv.currency) }),
                  el("div", { className: "mila-inv-due" + (settled ? " paid" : ""), text: settled ? "Paid in full" : `Due: ${formatMoney(t.balanceDue, inv.currency)}` })
                ])
              ]),
              el("div", { className: "mila-inv-actions" }, [
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-gold", text: "Edit PDF",
                  onClick: () => { state.draft = JSON.parse(JSON.stringify(inv)); persistDraft(); state.view = "sheet"; state.cleanPreview = false; render(); }
                }),
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-emerald", text: "Download PDF",
                  onClick: () => downloadPdf(inv)
                }),
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-wa", text: "Share PDF",
                  onClick: () => sharePdfWithClient(inv)
                }),
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-outline", text: "WhatsApp Text",
                  onClick: () => shareWhatsApp(inv)
                }),
                inv.status !== "PAID"
                  ? el("button", {
                      type: "button", className: "mila-inv-btn mila-inv-btn-outline", text: "Mark Paid",
                      onClick: () => { inv.status = "PAID"; inv.amountPaid = t.grandTotal; saveJson(STORAGE_KEYS.INVOICES, state.invoices); notify("Marked as Paid"); render(); }
                    })
                  : null,
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-outline", text: "Duplicate",
                  onClick: () => {
                    const copy = JSON.parse(JSON.stringify(inv));
                    copy.id = null; copy.invoiceNumber = nextInvoiceNumber(); copy.status = "DRAFT";
                    copy.issueDate = todayIso(); copy.dueDate = addDaysIso(copy.issueDate, 7); copy.amountPaid = 0;
                    state.draft = copy; persistDraft(); state.view = "sheet"; state.cleanPreview = false; render();
                    notify("Duplicated as new editable PDF!");
                  }
                }),
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-danger", text: "Delete",
                  onClick: () => {
                    if (!window.confirm(`Delete ${inv.invoiceNumber}?`)) return;
                    state.invoices = state.invoices.filter((x) => x.id !== inv.id);
                    saveJson(STORAGE_KEYS.INVOICES, state.invoices);
                    notify("Invoice deleted");
                    render();
                  }
                })
              ])
            ])
          );
        });
      }

      drawList();

      // Backup / Restore JSON
      const restoreIn = el("input", {
        type: "file", accept: "application/json", className: "hidden",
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
              notify("Invoice backup restored!");
              render();
            } catch { notify("Invalid backup file."); }
          };
          r.readAsText(f);
        }
      });

      wrap.appendChild(
        el("div", { className: "mila-inv-backup" }, [
          el("div", {}, [
            el("strong", { text: "Backup & Transfer Saved Invoices" }),
            el("div", { className: "mila-inv-sub", text: "Export or restore all your invoices, clients, and bank details." })
          ]),
          el("div", { style: "display:flex;gap:8px;flex-wrap:wrap;" }, [
            el("button", {
              type: "button", className: "mila-inv-btn mila-inv-btn-outline", text: "Export Backup",
              onClick: () => {
                const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), business: state.business, invoices: state.invoices, clients: state.clients, seq: state.seq }, null, 2)], { type: "application/json" });
                triggerBlobDownload(blob, `MILA_Invoices_Backup_${todayIso()}.json`);
                notify("Backup exported!");
              }
            }),
            restoreIn,
            el("button", { type: "button", className: "mila-inv-btn mila-inv-btn-outline", text: "Import Backup", onClick: () => restoreIn.click() })
          ])
        ])
      );
    }

    // Initialize draft
    const active = loadJson(STORAGE_KEYS.ACTIVE_DRAFT, null);
    state.draft = active && Array.isArray(active.items) ? active : createBlankDraft();
    render();
  }

  window.MilaInvoiceStudio = {
    render: createStudioController,
    generateInvoicePdfBlob,
    safePdfFileName,
    triggerBlobDownload
  };
})();
