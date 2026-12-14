(() => {
  "use strict";

  const STORAGE_KEYS = {
    BUSINESS: "mila_invoice_business_v1",
    PROPOSALS: "mila_service_proposal_records_v2",
    SEQ: "mila_service_proposal_seq_v1",
    ACTIVE_DRAFT: "mila_service_proposal_active_draft_v2",
    ACTIVE_QUOTE_DRAFT: "mila_quotation_active_draft_v1"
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
    paperStyle: "bond",
    logoDataUrl: "",
    signatureDataUrl: "",
    signatoryName: "Authorized Signatory",
    signatoryRole: "MILA Hospitality Consultant"
  };

  const DEFAULT_INTRO_NOTE =
    "Thank you for connecting with MILA Hospitality Consultant. Below is our detailed Scope of Work & Service Selection Proposal covering each numbered work section and its complete deliverables.\n\n" +
    "Kindly review the work list and tick (✓) the checkboxes for the sections you require for your venture — or reply with the work numbers on WhatsApp (+91 91879 42421) or Email (info@milahospitalityconsultant.in). Based on your exact selection, we will prepare a customised commercial quotation.";

  const DEFAULT_NEXT_STEPS =
    "1. Review the numbered headlines and detailed work list above, and tick (✓) the services you require.\n" +
    "2. Add any custom requirements, seating capacity, or target launch date in the Owner Notes section below.\n" +
    "3. Share your marked proposal back via WhatsApp (+91 91879 42421) or Email (info@milahospitalityconsultant.in).\n" +
    "4. MILA Hospitality Consultant will send a tailored quotation strictly for the services you have chosen.";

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

  const CATEGORY_META = [
    {
      key: "bar_preopening",
      code: "01",
      shortLabel: "Pre-Opening: Complete Bar (11 Works)",
      title: "COMPLETE BAR PRE-OPENING CONSULTANCY",
      subtitle: "From Concept to Grand Opening — We Make It Happen",
      sac: "998311"
    },
    {
      key: "restaurant_cafe",
      code: "02",
      shortLabel: "Restaurant & Café Dev (13 Works)",
      title: "RESTAURANT & CAFÉ DEVELOPMENT CONSULTANCY",
      subtitle: "From Concept Development to Grand Opening",
      sac: "998311"
    },
    {
      key: "bar_beverage",
      code: "03",
      shortLabel: "Bar & Beverage Consultancy (14 Works)",
      title: "BAR & BEVERAGE CONSULTANCY",
      subtitle: "Crafting Exceptional Beverage Experiences & Profitable Bar Operations",
      sac: "998311"
    },
    {
      key: "hospitality_training",
      code: "04",
      shortLabel: "Hospitality Training (13 Works)",
      title: "HOSPITALITY TRAINING & STAFF DEVELOPMENT",
      subtitle: "Developing People & Elevating Hospitality Standards",
      sac: "999293"
    },
    {
      key: "operations_management",
      code: "05",
      shortLabel: "Operations Management (10 Works)",
      title: "HOSPITALITY OPERATIONS MANAGEMENT",
      subtitle: "Structured Systems, Trained Teams, Controlled Costs & Sustainable Profitability",
      sac: "998311"
    },
    {
      key: "recruitment_talent",
      code: "06",
      shortLabel: "Recruitment & Talent (7 Works)",
      title: "RECRUITMENT & TALENT ACQUISITION SERVICES",
      subtitle: "End-to-End Hospitality Hiring Across Kitchen, Bar, Service & Management",
      sac: "998511"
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
      // ignore storage quota errors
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

  function getSourceTemplates() {
    if (window.MilaInvoiceStudio && window.MilaInvoiceStudio.CONSULTANCY_TEMPLATES) {
      return window.MilaInvoiceStudio.CONSULTANCY_TEMPLATES;
    }
    return {};
  }

  function buildItemsForCategory(catKey) {
    const src = getSourceTemplates();
    const tpl = src[catKey];
    const rawItems = tpl && Array.isArray(tpl.items) ? tpl.items : [];
    return rawItems.map((it, idx) => ({
      id: uid(),
      num: idx + 1,
      title: it.title || `${idx + 1}. Service Item`,
      description: it.description || "",
      selected: false,
      hidden: false
    }));
  }

  function buildCategoriesFromTemplates(enabledKeys) {
    const set = Array.isArray(enabledKeys) && enabledKeys.length ? new Set(enabledKeys) : null;
    return CATEGORY_META.map((meta) => ({
      id: uid(),
      key: meta.key,
      code: meta.code,
      title: meta.title,
      subtitle: meta.subtitle,
      sac: meta.sac,
      included: set ? set.has(meta.key) : true,
      items: buildItemsForCategory(meta.key)
    }));
  }

  function formatDisplayHeadline(rawTitle, displayNum) {
    const cleaned = String(rawTitle || "").trim().replace(/^\d+\.\s*/, "");
    return cleaned ? `${displayNum}. ${cleaned}` : `${displayNum}. Scope Item`;
  }

  function countStats(draft) {
    const cats = Array.isArray(draft.categories) ? draft.categories : [];
    const includedCats = cats.filter((c) => c.included !== false);
    let totalWorks = 0;
    let hiddenWorks = 0;
    let selectedWorks = 0;
    includedCats.forEach((c) => {
      const items = Array.isArray(c.items) ? c.items : [];
      items.forEach((it) => {
        if (it.hidden) {
          hiddenWorks += 1;
        } else {
          totalWorks += 1;
          if (it.selected) selectedWorks += 1;
        }
      });
    });
    return {
      includedCategories: includedCats.length,
      totalCategories: cats.length,
      totalWorks,
      hiddenWorks,
      selectedWorks
    };
  }

  function autoSizeTextarea(ta, minHeight) {
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.max(minHeight || 48, ta.scrollHeight + 2) + "px";
  }

  // =========================================================================
  // PURE-JS 150-DPI MULTI-PAGE A4 PDF GENERATOR (Executive Bond Paper)
  // Matches the exact MILA Quotation layout: # | HEADLINE & BULLET WORK LIST | SELECT [ ]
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
      const trimmed = raw.trim();
      if (!trimmed) { out.push(""); return; }
      const isBullet = /^[•\-*]/.test(trimmed);
      const words = trimmed.split(/\s+/).filter(Boolean);
      let line = words[0];
      for (let i = 1; i < words.length; i += 1) {
        const candidate = line + " " + words[i];
        if (ctx.measureText(candidate).width <= maxWidth) {
          line = candidate;
        } else {
          out.push(line);
          line = (isBullet ? "   " : "") + words[i];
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

  function pdfEscapeAscii(str) {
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

    let infoRef = "";
    if (meta && (meta.title || meta.author || meta.subject)) {
      const infoObj = 3 + pages.length * 3;
      const infoFields = [];
      if (meta.title) infoFields.push(`/Title (${pdfEscapeAscii(meta.title)})`);
      if (meta.author) infoFields.push(`/Author (${pdfEscapeAscii(meta.author)})`);
      if (meta.subject) infoFields.push(`/Subject (${pdfEscapeAscii(meta.subject)})`);
      infoFields.push(`/Creator (${pdfEscapeAscii(meta.author || "MILA Hospitality Consultant")})`);
      offsets.push(offset);
      pushStr(`${infoObj} 0 obj\n<< ${infoFields.join(" ")} >>\nendobj\n`);
      infoRef = ` /Info ${infoObj} 0 R`;
    }

    const xrefStart = offset;
    pushStr(`xref\n0 ${offsets.length}\n`);
    pushStr("0000000000 65535 f \n");
    for (let i = 1; i < offsets.length; i += 1) {
      pushStr(String(offsets[i]).padStart(10, "0") + " 00000 n \n");
    }

    pushStr(`trailer\n<< /Size ${offsets.length} /Root 1 0 R${infoRef} >>\nstartxref\n${xrefStart}\n%%EOF\n`);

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
    const ref = String(prop.proposalNumber || "MILA-PROP")
      .trim()
      .replace(/[^A-Za-z0-9-]+/g, "_")
      .replace(/^_+|_+$/g, "") || "MILA-PROP";
    const target = String(prop.propertyName || prop.ownerName || "Service_Proposal")
      .trim()
      .replace(/[^A-Za-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 28);
    return `${ref}_${target || "Service_Proposal"}.pdf`;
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
    }, 4000);
  }

  function toExecutiveTitleCase(str) {
    const small = new Set(["and", "of", "the", "for", "to", "in", "&"]);
    return String(str || "")
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .map((w, idx) => (idx > 0 && small.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
      .join(" ");
  }

  function getProposalScopeLabel(prop) {
    const activeCats = (prop.categories || []).filter((c) => c.included !== false);
    if (activeCats.length === 1 && activeCats[0].title) {
      return toExecutiveTitleCase(activeCats[0].title);
    }
    const cleanedTitle = String(prop.documentTitle || "")
      .replace(/\s*[—–-]\s*SERVICE SELECTION PROPOSAL\s*$/i, "")
      .trim();
    if (cleanedTitle && !/^HOSPITALITY CONSULTANCY SERVICE SELECTION PROPOSAL$/i.test(cleanedTitle)) {
      return toExecutiveTitleCase(cleanedTitle);
    }
    return "Hospitality Consultancy & Service Proposal";
  }

  async function generateProposalPdfBlob(prop, biz, defaultLogoPath) {
    const W = 1240;
    const H = 1754;
    const isBond = !biz || biz.paperStyle !== "classic";
    const M = 76;
    const CW = W - M * 2;
    const FOOTER_H = 66;
    const BOTTOM_LIMIT = isBond ? H - FOOTER_H - 56 : H - FOOTER_H - 26;

    const logoImg = await loadImageSafe((biz && biz.logoDataUrl) || defaultLogoPath || "./icon-192.png");
    const sigImg = await loadImageSafe(biz && biz.signatureDataUrl);

    const canvases = [];
    let canvas = null;
    let ctx = null;
    let y = 0;

    function drawBondBackdrop(c) {
      // Crisp Executive Bond Paper surface matching MILA Service Agreement PDF
      c.fillStyle = "#fdfaf2";
      c.fillRect(0, 0, W, H);

      c.save();
      c.strokeStyle = "#b5945b";
      c.lineWidth = 3;
      c.strokeRect(24, 24, W - 48, H - 48);
      c.strokeStyle = "#dfd2b9";
      c.lineWidth = 1.4;
      c.strokeRect(34, 34, W - 68, H - 68);

      // Corner ornamental gold squares
      c.fillStyle = "#b5945b";
      const cSz = 10;
      [
        [24, 24],
        [W - 24 - cSz, 24],
        [24, H - 24 - cSz],
        [W - 24 - cSz, H - 24 - cSz]
      ].forEach(([cx, cy]) => c.fillRect(cx, cy, cSz, cSz));

      if (logoImg) {
        c.globalAlpha = 0.045;
        const wmSize = 360;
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
        const grad = ctx.createLinearGradient(0, 0, W, 0);
        grad.addColorStop(0, "#7e5f2d");
        grad.addColorStop(0.5, "#d6bd96");
        grad.addColorStop(1, "#7e5f2d");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, 16);
      }

      if (isContinuation) {
        const topOffset = isBond ? 68 : 54;
        ctx.save();
        ctx.textAlign = "left";
        ctx.fillStyle = "#8f6f39";
        ctx.font = "bold 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(`SERVICE PROPOSAL  —  ${(biz && biz.name) || "MILA Hospitality Consultant"}`, M, topOffset);
        ctx.textAlign = "right";
        ctx.fillStyle = "#766d5f";
        ctx.font = "600 15.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(`Ref: ${prop.proposalNumber || "MILA-PROP"}`, W - M, topOffset);
        ctx.strokeStyle = "#e7decb";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(M, topOffset + 14);
        ctx.lineTo(W - M, topOffset + 14);
        ctx.stroke();
        ctx.restore();
        y = topOffset + 44;
      } else {
        y = isBond ? 82 : 58;
      }
    }

    function ensureSpace(neededHeight) {
      if (y + neededHeight > BOTTOM_LIMIT) {
        createFreshPage(true);
      }
    }

    function drawTableHeaderBar() {
      const h = 38;
      ctx.save();
      drawRoundedRect(ctx, M, y, CW, h, 7);
      ctx.fillStyle = "#171614";
      ctx.fill();
      ctx.strokeStyle = "#c9a86a";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = "#e8cea0";
      ctx.font = "700 12.5px 'Plus Jakarta Sans', Arial, sans-serif";
      ctx.fillText("#", M + 22, y + 24);
      ctx.fillText("HEADLINE & DETAILED SCOPE OF WORK", M + 74, y + 24);
      ctx.textAlign = "right";
      ctx.fillText("SELECT [ ✓ ]", W - M - 18, y + 24);
      ctx.textAlign = "left";
      ctx.restore();
      y += h + 6;
    }

    // ---- PAGE 1: EXECUTIVE TOP-HALF LETTERHEAD (Matches MILA Service Agreement WhatsApp Preview) ----
    createFreshPage(false);

    // 1. Centered Gold Serif Document Title Banner
    const docTitleText = "SERVICE PROPOSAL";
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = "#8f6f39";
    ctx.font = "bold 32px Georgia, serif";
    const titleMetrics = ctx.measureText(docTitleText);
    const halfTitleW = Math.min(CW / 2 - 40, titleMetrics.width / 2 + 24);
    ctx.strokeStyle = "#dfd2b9";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(M, y - 10);
    ctx.lineTo(W / 2 - halfTitleW, y - 10);
    ctx.moveTo(W / 2 + halfTitleW, y - 10);
    ctx.lineTo(W - M, y - 10);
    ctx.stroke();
    ctx.fillText(docTitleText, W / 2, y);

    y += 22;
    ctx.strokeStyle = "#efe8da";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(M, y);
    ctx.lineTo(W - M, y);
    ctx.stroke();
    ctx.restore();

    // 2. Company Brand Left + Proposal Ref / Status Meta Right
    y += 22;
    let brandTextX = M;
    if (logoImg) {
      ctx.save();
      drawRoundedRect(ctx, M, y, 102, 102, 18);
      ctx.fillStyle = "#141816";
      ctx.fill();
      ctx.clip();
      ctx.drawImage(logoImg, M, y, 102, 102);
      ctx.restore();
      ctx.strokeStyle = "#c9ac78";
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, M, y, 102, 102, 18);
      ctx.stroke();
      brandTextX = M + 122;
    }

    let leftY = y + 28;
    ctx.textAlign = "left";
    ctx.fillStyle = "#171410";
    ctx.font = "bold 30px Georgia, serif";
    ctx.fillText((biz && biz.name) || "MILA Hospitality Consultant", brandTextX, leftY);
    leftY += 24;

    const tagline = (biz && biz.tagline) || "Luxury Hospitality Consultancy & Executive Recruitment";
    if (tagline) {
      ctx.fillStyle = "#8f6f39";
      ctx.font = "bold 14.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(tagline.toUpperCase(), brandTextX, leftY);
      leftY += 23;
    }

    ctx.fillStyle = "#4e473e";
    ctx.font = "17px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const bizMetaLines = [];
    const seenMeta = new Set();
    const pushMetaUnique = (line) => {
      const clean = String(line || "").trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (seenMeta.has(key)) return;
      seenMeta.add(key);
      bizMetaLines.push(clean);
    };
    const addrText = (biz && biz.address) || "India — Pan-India Luxury Hospitality Advisory";
    if (addrText) wrapCanvasText(ctx, addrText, 510).forEach(pushMetaUnique);
    const contactLine = [
      (biz && biz.phone) || "+91 91879 42421",
      (biz && biz.email) || "info@milahospitalityconsultant.in"
    ].filter(Boolean).join("   |   ");
    if (contactLine) pushMetaUnique(contactLine);
    const webLine = (biz && biz.website) || "milahospitalityconsultant.in";
    if (webLine) pushMetaUnique(webLine);
    bizMetaLines.slice(0, 4).forEach((ln) => {
      ctx.fillText(ln, brandTextX, leftY);
      leftY += 22;
    });
    if (biz && biz.udyamNumber) {
      ctx.fillStyle = "#7c5e2b";
      ctx.font = "bold 16.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(`MSME / Udyam Reg. No: ${biz.udyamNumber}`, brandTextX, leftY + 2);
      leftY += 24;
    }

    // Right: Crisp Status Pill + Proposal Ref / Date / Location
    const rightX = W - M;
    let rightY = y + 20;
    ctx.save();
    ctx.textAlign = "right";
    const statusText = "PROPOSAL";
    ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const pillW = ctx.measureText(statusText).width + 28;
    drawRoundedRect(ctx, rightX - pillW, rightY - 19, pillW, 28, 14);
    ctx.fillStyle = "#eaf8f1";
    ctx.fill();
    ctx.strokeStyle = "#9dd8ba";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#1b6f47";
    ctx.fillText(statusText, rightX - 14, rightY);
    rightY += 32;

    const metaPairs = [
      ["Proposal Ref:", prop.proposalNumber || "MILA-PROP"],
      ["Proposal Date:", formatDisplayDate(prop.date) || "—"],
      ["Location:", (prop.city || "").trim() || "Bengaluru, India"],
      prop.venueType ? ["Venue Type:", prop.venueType] : null
    ].filter(Boolean);

    metaPairs.forEach(([k, v]) => {
      ctx.font = "600 17px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillStyle = "#766d5f";
      ctx.fillText(k, rightX - 210, rightY);
      ctx.font = "bold 17px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillStyle = "#171410";
      ctx.fillText(String(v).slice(0, 24), rightX, rightY);
      rightY += 25;
    });
    ctx.restore();

    y = Math.max(leftY, rightY, y + 110) + 16;
    ctx.strokeStyle = "#e7decb";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(M, y);
    ctx.lineTo(W - M, y);
    ctx.stroke();
    y += 22;

    // 3. Clean Cream-Tinted CLIENT DETAILS & SERVICE / SCOPE Card (Visible cleanly in WhatsApp Half Preview!)
    const clientSubLines = [];
    if (prop.ownerName && prop.propertyName) clientSubLines.push(prop.ownerName.trim());
    const cContact = [prop.ownerPhone, prop.ownerEmail].filter(Boolean).join("   |   ");
    if (cContact) clientSubLines.push(cContact);
    const launchMeta = [prop.targetLaunch, prop.seatingScale].filter(Boolean).join("  •  ");
    if (launchMeta) clientSubLines.push(launchMeta);
    if (!clientSubLines.length && !(prop.propertyName || prop.ownerName)) {
      clientSubLines.push("Hospitality Venture — Tick your required works below");
    }

    const scopeLabel = getProposalScopeLabel(prop);
    ctx.font = "bold 19px Georgia, serif";
    const scopeLines = wrapCanvasText(ctx, scopeLabel, 450).slice(0, 2);
    const stats = countStats(prop);

    const cardH = Math.max(104, 62 + Math.max(clientSubLines.slice(0, 3).length, scopeLines.length + 1) * 22);
    ctx.save();
    drawRoundedRect(ctx, M, y, CW, cardH, 12);
    ctx.fillStyle = "#faf7f0";
    ctx.fill();
    ctx.strokeStyle = "#e7decb";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#8f6f39";
    ctx.font = "bold 14.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText("CLIENT DETAILS", M + 22, y + 26);

    ctx.fillStyle = "#171410";
    ctx.font = "bold 23px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText((prop.propertyName || prop.ownerName || "Valued Hospitality Partner").trim().slice(0, 38), M + 22, y + 54);

    ctx.fillStyle = "#4e473e";
    ctx.font = "17px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    let cy = y + 78;
    clientSubLines.slice(0, 3).forEach((ln) => {
      ctx.fillText(ln.slice(0, 56), M + 22, cy);
      cy += 22;
    });

    ctx.textAlign = "right";
    ctx.fillStyle = "#8f6f39";
    ctx.font = "bold 14px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText("SERVICE / SCOPE", W - M - 22, y + 26);

    ctx.fillStyle = "#171410";
    ctx.font = "bold 19px Georgia, serif";
    scopeLines.forEach((ln, idx) => {
      ctx.fillText(ln, W - M - 22, y + 54 + idx * 24);
    });

    ctx.fillStyle = "#6e6558";
    ctx.font = "600 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(
      `${stats.includedCategories} Division${stats.includedCategories === 1 ? "" : "s"}  •  ${stats.totalWorks} Numbered Works  •  Selection Proposal`,
      W - M - 22,
      y + 54 + scopeLines.length * 24 + 4
    );
    ctx.restore();
    y += cardH + 22;

    // 4. Clean Editorial Intro Note
    if ((prop.introNote || "").trim()) {
      ctx.save();
      ctx.textAlign = "left";
      ctx.fillStyle = "#3a342c";
      ctx.font = "italic 16.5px Georgia, serif";
      const introLines = wrapCanvasText(ctx, prop.introNote.trim(), CW - 16);
      introLines.forEach((ln) => {
        if (y > BOTTOM_LIMIT) createFreshPage(true);
        if (ln) ctx.fillText(ln, M, y);
        y += ln ? 23 : 11;
      });
      ctx.restore();
      y += 14;
    }

    // ---- RENDER EACH INCLUDED DIVISION WITH NUMBERED HEADLINES + FULL BULLET WORK LIST ----
    const activeCategories = (prop.categories || []).filter((c) => c.included !== false);

    activeCategories.forEach((cat, catIdx) => {
      const catItems = (Array.isArray(cat.items) ? cat.items : []).filter((it) => !it.hidden);
      if (!catItems.length) return;

      ensureSpace(170);

      // Division Banner
      const catBarH = cat.subtitle ? 58 : 44;
      ctx.save();
      drawRoundedRect(ctx, M, y, CW, catBarH, 9);
      ctx.fillStyle = "#221f1b";
      ctx.fill();
      ctx.strokeStyle = "#c9a86a";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      drawRoundedRect(ctx, M + 12, y + 10, 44, catBarH - 20, 6);
      ctx.fillStyle = "#c9a86a";
      ctx.fill();
      ctx.fillStyle = "#161513";
      ctx.font = "800 15px 'Plus Jakarta Sans', Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(cat.code || String(catIdx + 1).padStart(2, "0")), M + 34, y + catBarH / 2 + 5);
      ctx.textAlign = "left";

      ctx.fillStyle = "#f4e4c1";
      ctx.font = "700 17.5px Georgia, serif";
      ctx.fillText(String(cat.title || "").toUpperCase(), M + 68, y + (cat.subtitle ? 26 : 28));

      if (cat.subtitle) {
        ctx.fillStyle = "#d5cab6";
        ctx.font = "400 12.5px 'Plus Jakarta Sans', Arial, sans-serif";
        ctx.fillText(String(cat.subtitle).slice(0, 102), M + 68, y + 46);
      }

      ctx.textAlign = "right";
      ctx.fillStyle = "#dfc28d";
      ctx.font = "700 11.5px 'Plus Jakarta Sans', Arial, sans-serif";
      ctx.fillText(`${catItems.length} WORKS`, W - M - 16, y + 26);
      ctx.textAlign = "left";
      ctx.restore();

      y += catBarH + 8;

      // Table Column Header Bar (# | HEADLINE & DETAILED SCOPE OF WORK | SELECT [ ✓ ])
      drawTableHeaderBar();

      const textColX = M + 74;
      const textColW = CW - 166; // Leaves 74px on left for work # and 92px on right for checkbox

      catItems.forEach((it, itemIdx) => {
        const workNum = itemIdx + 1;
        ctx.font = "700 16px 'Plus Jakarta Sans', Arial, sans-serif";
        const headLines = wrapCanvasText(ctx, formatDisplayHeadline(it.title, workNum), textColW);

        ctx.font = "400 14px 'Plus Jakarta Sans', Arial, sans-serif";
        const descLines = (it.description || "").trim()
          ? wrapCanvasText(ctx, it.description.trim(), textColW)
          : [];

        const headH = headLines.length * 22;
        const bodyH = descLines.length * 21;
        const rowH = Math.max(58, 20 + headH + (descLines.length ? 8 + bodyH : 0) + 16);

        // If full row doesn't fit on current page, start fresh page & re-draw table header
        if (y + rowH > BOTTOM_LIMIT && y > 220) {
          createFreshPage(true);
          drawTableHeaderBar();
        }

        // Draw row background (alternating crisp white & warm parchment, just like screenshot!)
        const isEven = itemIdx % 2 === 0;
        ctx.save();
        drawRoundedRect(ctx, M, y, CW, rowH, 6);
        ctx.fillStyle = it.selected
          ? "rgba(201, 168, 106, 0.16)"
          : (isEven ? "rgba(255, 255, 255, 0.88)" : (isBond ? "rgba(246, 239, 224, 0.55)" : "#f9f7f2"));
        ctx.fill();
        ctx.strokeStyle = it.selected ? "#b58d47" : "#e5dac6";
        ctx.lineWidth = it.selected ? 1.5 : 1;
        ctx.stroke();

        // Left Serial Number (#) — exact visual match to screenshot
        ctx.fillStyle = "#7a684c";
        ctx.font = "700 16px 'Plus Jakarta Sans', Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(String(workNum), M + 32, y + 34);
        ctx.textAlign = "left";

        // Bold Headline
        let ty = y + 34;
        ctx.fillStyle = "#161513";
        ctx.font = "700 16px 'Plus Jakarta Sans', Arial, sans-serif";
        headLines.forEach((ln) => {
          ctx.fillText(ln, textColX, ty);
          ty += 22;
        });

        // Full Bullet List of Work
        if (descLines.length) {
          ty += 6;
          ctx.fillStyle = "#484239";
          ctx.font = "400 14px 'Plus Jakarta Sans', Arial, sans-serif";
          descLines.forEach((ln) => {
            ctx.fillText(ln, textColX, ty);
            ty += 21;
          });
        }

        // Right Printable Selection Checkbox [ ] / [✓]
        const cbSize = 26;
        const cbX = W - M - 48;
        const cbY = y + 18;
        drawRoundedRect(ctx, cbX, cbY, cbSize, cbSize, 5);
        ctx.fillStyle = it.selected ? "#171614" : "#ffffff";
        ctx.fill();
        ctx.strokeStyle = it.selected ? "#b58d47" : "#8c744c";
        ctx.lineWidth = 2.2;
        ctx.stroke();

        if (it.selected) {
          ctx.strokeStyle = "#ebd09c";
          ctx.lineWidth = 3;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.beginPath();
          ctx.moveTo(cbX + 6, cbY + 13.5);
          ctx.lineTo(cbX + 11, cbY + 18.5);
          ctx.lineTo(cbX + 20, cbY + 7.5);
          ctx.stroke();
        }
        ctx.restore();

        y += rowH + 6;
      });

      y += 18;
    });

    // ---- HOW TO PROCEED & OWNER SIGN-OFF ----
    ctx.font = "400 13.5px 'Plus Jakarta Sans', Arial, sans-serif";
    const nextLines = wrapCanvasText(ctx, (prop.nextStepsNote || DEFAULT_NEXT_STEPS).trim(), CW - 36);
    const nextBoxH = nextLines.length * 19.5 + 46;
    const ownerSignBoxH = 256;

    ensureSpace(nextBoxH + ownerSignBoxH + 24);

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
      ny += 19.5;
    });
    ctx.restore();
    y += nextBoxH + 16;

    ctx.save();
    drawRoundedRect(ctx, M, y, CW, ownerSignBoxH, 10);
    ctx.fillStyle = isBond ? "rgba(255,255,255,0.85)" : "#faf8f3";
    ctx.fill();
    ctx.strokeStyle = "#b59562";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = "#8a6d3b";
    ctx.font = "700 12.5px 'Plus Jakarta Sans', Arial, sans-serif";
    ctx.fillText("OWNER CUSTOM REQUIREMENTS / ADDITIONAL NOTES", M + 18, y + 26);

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

    ctx.strokeStyle = "#dfd2bc";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(M + 18, y + 130);
    ctx.lineTo(W - M - 18, y + 130);
    ctx.stroke();

    const halfW = (CW - 56) / 2;
    const lx = M + 18;
    const rx = M + 38 + halfW;

    ctx.fillStyle = "#181613";
    ctx.font = "700 13px 'Plus Jakarta Sans', Arial, sans-serif";
    ctx.fillText("CLIENT / OWNER CONFIRMATION", lx, y + 154);
    ctx.fillText("PREPARED BY MILA HOSPITALITY CONSULTANT", rx, y + 154);

    ctx.fillStyle = "#524a3f";
    ctx.font = "500 12.5px 'Plus Jakarta Sans', Arial, sans-serif";
    ctx.fillText(`Owner Name: ${prop.ownerName || "_______________________________"}`, lx, y + 180);
    ctx.fillText(`Venture / City: ${[prop.propertyName, prop.city].filter(Boolean).join(", ") || "____________________________"}`, lx, y + 204);
    ctx.fillText("Signature & Date: __________________________", lx, y + 234);

    if (sigImg) ctx.drawImage(sigImg, rx, y + 160, 145, 50);
    ctx.fillStyle = "#181613";
    ctx.font = "700 13px 'Plus Jakarta Sans', Arial, sans-serif";
    ctx.fillText(biz.signatoryName || "Authorized Signatory", rx, y + 222);
    ctx.fillStyle = "#6e5c42";
    ctx.font = "500 12px 'Plus Jakarta Sans', Arial, sans-serif";
    ctx.fillText(`${biz.phone || "+91 91879 42421"}  •  ${biz.email || "info@milahospitalityconsultant.in"}`, rx, y + 240);
    ctx.restore();

    // ---- PAGE NUMBERS & FOOTER COLOPHON (Matches MILA Service Agreement) ----
    const totalPages = canvases.length;
    const colophonText = [
      (biz && biz.name) || "MILA Hospitality Consultant",
      biz && biz.udyamNumber ? `Udyam: ${biz.udyamNumber}` : "",
      (biz && biz.email) || "info@milahospitalityconsultant.in",
      (biz && biz.phone) || "+91 91879 42421",
      (biz && biz.website) || "milahospitalityconsultant.in"
    ].filter(Boolean).join("   •   ");

    canvases.forEach((pgCanvas, idx) => {
      const pctx = pgCanvas.getContext("2d");
      pctx.save();
      if (isBond) {
        const fTop = H - FOOTER_H - 32;
        pctx.fillStyle = "#f7f1e3";
        pctx.fillRect(36, fTop, W - 72, FOOTER_H - 4);
        pctx.strokeStyle = "#dfd2b9";
        pctx.lineWidth = 1.4;
        pctx.beginPath();
        pctx.moveTo(36, fTop);
        pctx.lineTo(W - 36, fTop);
        pctx.stroke();

        pctx.textAlign = "left";
        pctx.fillStyle = "#766d5f";
        pctx.font = "15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        pctx.fillText(colophonText, M, H - 56);

        pctx.textAlign = "right";
        pctx.fillStyle = "#8f6f39";
        pctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        pctx.fillText(`Page ${idx + 1} of ${totalPages}`, W - M, H - 56);
      } else {
        pctx.fillStyle = "#faf7f0";
        pctx.fillRect(0, H - FOOTER_H, W, FOOTER_H);
        pctx.strokeStyle = "#ece5d8";
        pctx.lineWidth = 1.4;
        pctx.beginPath();
        pctx.moveTo(0, H - FOOTER_H);
        pctx.lineTo(W, H - FOOTER_H);
        pctx.stroke();

        pctx.textAlign = "left";
        pctx.fillStyle = "#766d5f";
        pctx.font = "15.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        pctx.fillText(colophonText, M, H - 26);

        pctx.textAlign = "right";
        pctx.fillStyle = "#8f6f39";
        pctx.font = "bold 15.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        pctx.fillText(`Page ${idx + 1} of ${totalPages}`, W - M, H - 26);
      }
      pctx.restore();
    });

    const pages = canvases.map((c) => ({
      width: c.width,
      height: c.height,
      bytes: canvasToJpegBytes(c)
    }));
    const docBaseName = safePdfFileName(prop).replace(/\.pdf$/i, "");
    return buildMultiPagePdfFromJpegs(pages, {
      title: docBaseName,
      author: (biz && biz.name) || "MILA Hospitality Consultant",
      subject: "MILA Service Selection Proposal"
    });
  }

  function buildShareMessage(prop, biz) {
    const stats = countStats(prop);
    const greet = prop.ownerName ? `Dear ${prop.ownerName},` : "Dear Hospitality Partner,";
    const venue = prop.propertyName ? ` for *${prop.propertyName}*` : "";
    return (
      `${greet}\n\n` +
      `Greetings from *${biz.name || "MILA Hospitality Consultant"}*.\n\n` +
      `Please find attached our *Detailed Service Selection Proposal (${prop.proposalNumber})*${venue} covering *${stats.includedCategories} service division(s) — ${stats.totalWorks} numbered scope sections* with full deliverables.\n\n` +
      `Kindly review the work list and tick the numbered sections you require (or reply with the section numbers). Based on your exact selection, we will prepare a customised commercial quotation.\n\n` +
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

    function createBlankDraft(enabledKeys, customTitle, customSub) {
      return {
        id: null,
        proposalNumber: nextProposalNumber(),
        date: todayIso(),
        documentTitle: customTitle || "HOSPITALITY CONSULTANCY SERVICE SELECTION PROPOSAL",
        subtitle: customSub || "Detailed Scope of Work — Choose the numbered services you require for a tailored quotation",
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
        categories: buildCategoriesFromTemplates(enabledKeys)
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

    function selectSingleDivision(catKey) {
      const meta = CATEGORY_META.find((m) => m.key === catKey);
      if (!state.draft) {
        state.draft = createBlankDraft([catKey]);
      } else {
        // Always restore a fresh, complete list of all works for the selected division so nothing stays missing/hidden
        state.draft.categories = buildCategoriesFromTemplates([catKey]);
      }
      if (meta) {
        state.draft.documentTitle = `${meta.title} — SERVICE SELECTION PROPOSAL`;
        state.draft.subtitle = `${meta.subtitle} — Tick required work sections to receive your tailored quotation`;
      }
      persistDraft();
      render();
      const loadedCat = state.draft.categories.find((c) => c.key === catKey);
      const count = loadedCat && Array.isArray(loadedCat.items) ? loadedCat.items.length : 0;
      notify(`Loaded all ${count} works for ${meta ? meta.title : "service list"}!`);
    }

    function selectAllDivisions() {
      if (!state.draft) {
        state.draft = createBlankDraft();
      } else {
        state.draft.categories = buildCategoriesFromTemplates();
      }
      state.draft.documentTitle = "HOSPITALITY CONSULTANCY SERVICE SELECTION PROPOSAL";
      state.draft.subtitle = "Complete Master Service List (All 6 Divisions) — Tick required sections to receive your tailored quotation";
      persistDraft();
      render();
      notify("Loaded all 6 MILA Consultancy Divisions (68 full numbered work sections)!");
    }

    function showAllHiddenWorks() {
      if (!state.draft) return;
      (state.draft.categories || []).forEach((cat) => {
        const fresh = buildItemsForCategory(cat.key);
        if (fresh.length && (cat.items || []).length < fresh.length) {
          cat.items = fresh;
        } else {
          (cat.items || []).forEach((it) => { it.hidden = false; });
        }
      });
      persistDraft();
      render();
      notify("All hidden works restored and visible on the proposal!");
    }

    function clearAllTicks() {
      if (!state.draft) return;
      state.draft.categories.forEach((cat) => {
        (cat.items || []).forEach((it) => { it.selected = false; });
      });
      persistDraft();
      render();
      notify("Cleared all ticks — checkboxes are now blank for the owner to choose.");
    }

    function convertSelectedToQuotation() {
      const d = state.draft;
      if (!d) return;
      const selectedItems = [];
      (d.categories || []).forEach((cat) => {
        if (cat.included === false) return;
        (cat.items || []).forEach((it) => {
          if (!it.hidden && it.selected) {
            selectedItems.push({
              id: "item_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6),
              title: it.title || "Consultancy Work",
              description: it.description || "",
              sac: cat.sac || "998311",
              qty: 1,
              rate: 0
            });
          }
        });
      });

      if (!selectedItems.length) {
        notify("Tick at least one numbered work section that the owner chose, then tap Create Quotation.");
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
        notes: `Prepared strictly for the ${selectedItems.length} work section(s) selected by the owner from Proposal ${d.proposalNumber}.`,
        items: selectedItems
      });

      saveJson(STORAGE_KEYS.ACTIVE_QUOTE_DRAFT, nextQuoteDraft);
      notify(`Created Quotation draft with ${selectedItems.length} selected work sections & full bullet points!`);
      if (typeof opts.onOpenQuotation === "function") opts.onOpenQuotation();
    }

    async function downloadPdf(prop) {
      try {
        notify("Generating MILA Proposal A4 PDF...");
        const blob = await generateProposalPdfBlob(prop, state.business, defaultLogoPath);
        const fileName = safePdfFileName(prop);
        triggerBlobDownload(blob, fileName);
        notify(`Downloaded ${fileName} — attach via WhatsApp 📎 Document for MILA-PROP name & half-page preview!`);
      } catch (err) {
        notify("PDF download failed: " + (err && err.message ? err.message : "try again"));
      }
    }

    async function sendPdfOnWhatsApp(prop) {
      try {
        notify("Saving clean MILA-PROP PDF for WhatsApp...");
        const blob = await generateProposalPdfBlob(prop, state.business, defaultLogoPath);
        const fileName = safePdfFileName(prop);
        triggerBlobDownload(blob, fileName);
        const text = buildShareMessage(prop, state.business);
        const digits = String(prop.ownerPhone || "").replace(/\D/g, "");
        const phone = digits.length === 10 ? "91" + digits : (digits.length > 10 ? digits : "");
        const waUrl = phone
          ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
          : `https://wa.me/?text=${encodeURIComponent(text)}`;
        setTimeout(() => {
          window.open(waUrl, "_blank", "noopener,noreferrer");
        }, 350);
        notify(`Saved ${fileName}! In WhatsApp tap 📎 → Document → pick ${fileName} so it shows MILA-PROP & half-page preview.`);
      } catch (err) {
        notify("Could not prepare PDF: " + (err && err.message ? err.message : "try again"));
      }
    }

    async function sharePdfWithClient(prop) {
      try {
        notify("Preparing MILA-PROP PDF to share...");
        const blob = await generateProposalPdfBlob(prop, state.business, defaultLogoPath);
        const fileName = safePdfFileName(prop);
        const file = new File([blob], fileName, { type: "application/pdf" });
        const summary = buildShareMessage(prop, state.business).replace(/\*/g, "");

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: fileName.replace(/\.pdf$/i, ""),
            text: summary
          });
          notify(`Shared ${fileName}!`);
          return;
        }
        await sendPdfOnWhatsApp(prop);
      } catch (err) {
        if (err && err.name === "AbortError") return;
        notify("Share cancelled — tap Send on WhatsApp (MILA-PROP) or Download PDF.");
      }
    }

    function shareWhatsApp(prop) {
      const text = buildShareMessage(prop, state.business);
      const digits = String(prop.ownerPhone || "").replace(/\D/g, "");
      const phone = digits.length === 10 ? "91" + digits : (digits.length > 10 ? digits : "");
      const waUrl = phone
        ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
        : `https://wa.me/?text=${encodeURIComponent(text)}`;
      window.open(waUrl, "_blank", "noopener,noreferrer");
    }

    function shareEmail(prop) {
      const subject = `Detailed Hospitality Service Selection Proposal (${prop.proposalNumber}) — ${state.business.name}`;
      const body = buildShareMessage(prop, state.business).replace(/\*/g, "");
      window.location.href = `mailto:${encodeURIComponent((prop.ownerEmail || "").trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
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
                text: "Send on WhatsApp (MILA-PROP)",
                title: "Saves clean MILA-PROP PDF & opens WhatsApp so it displays MILA-PROP filename + half-page preview (not DOC-WA)",
                onClick: () => sendPdfOnWhatsApp(state.draft)
              }),
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-outline",
                text: "Quick Share",
                onClick: () => sharePdfWithClient(state.draft)
              }),
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-gold",
                text: stats.selectedWorks > 0 ? `Create Quotation (${stats.selectedWorks} Selected) →` : "Create Quotation from Selected →",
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
              text: "Exact detailed bullet-point work list (No prices, no GST, no invoice totals). Pick 1 division or combine all 6, send PDF to the owner, then tick their chosen work numbers to build a Quotation in 1 click."
            }),
            el("strong", {
              text: `${stats.includedCategories}/${stats.totalCategories} Divisions  •  ${stats.totalWorks} Visible Works` +
                (stats.hiddenWorks > 0 ? ` (${stats.hiddenWorks} Hidden)` : "") +
                `  •  ${stats.selectedWorks} Ticked`
            })
          ])
        );

        // Quick 1-Division or All-6 Loader Strip
        wrap.appendChild(
          el("div", {
            className: "mila-inv-hint",
            style: "margin-top:8px;border:1px solid rgba(212,175,122,0.55);background:rgba(212,175,122,0.08);flex-wrap:wrap;gap:8px;"
          }, [
            el("span", { style: "font-weight:700;color:#d6bd96;", text: "LOAD PROPOSAL SCOPE:" }),
            el("div", { style: "display:flex;flex-wrap:wrap;gap:8px;" }, [
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-emerald",
                text: "All 6 Divisions Combined (68 Works)",
                onClick: selectAllDivisions
              }),
              ...CATEGORY_META.map((m) =>
                el("button", {
                  type: "button",
                  className: "btn btn-gold btn-sm",
                  text: m.shortLabel,
                  onClick: () => selectSingleDivision(m.key)
                })
              )
            ])
          ])
        );

        // Mix-and-Match Category Toggle Pills
        wrap.appendChild(
          el("div", { className: "mila-prop-catbar" }, [
            el("span", { className: "mila-prop-catbar-lbl", text: "MIX & MATCH DIVISIONS IN PDF:" }),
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

      // Top Centered Executive Document Title Banner (Matches Service Agreement PDF)
      inner.appendChild(
        el("div", { className: "mila-p-topbanner mila-prop-topbanner" }, [
          el("span", { className: "mila-p-topbanner-rule", "aria-hidden": "true" }),
          el("span", { className: "mila-prop-topbanner-title serif", text: "SERVICE PROPOSAL" }),
          el("span", { className: "mila-p-topbanner-rule", "aria-hidden": "true" })
        ])
      );

      // Header Row (Exact Match to Service Agreement Executive Letterhead)
      inner.appendChild(
        el("div", { className: "mila-prop-header" }, [
          el("div", { className: "mila-prop-brand" }, [
            el("img", { className: "mila-prop-logo", src: logoSrc(), alt: "MILA Logo" }),
            el("div", {}, [
              el("div", { className: "mila-prop-bname serif", text: b.name || "MILA Hospitality Consultant" }),
              el("div", { className: "mila-prop-btag", text: b.tagline || "Luxury Hospitality Consultancy & Executive Recruitment" }),
              el("div", { className: "mila-prop-bcontact", text: b.address || "India — Pan-India Luxury Hospitality Advisory" }),
              el("div", { className: "mila-prop-bcontact", text: [b.phone, b.email].filter(Boolean).join(" | ") }),
              el("div", { className: "mila-prop-bcontact", text: b.website || "milahospitalityconsultant.in" }),
              b.udyamNumber
                ? el("div", { className: "mila-prop-budyam", text: `MSME / Udyam Reg. No: ${b.udyamNumber}` })
                : null
            ])
          ]),
          el("div", { className: "mila-prop-docmeta" }, [
            el("span", { className: "mila-prop-statuspill", text: "PROPOSAL" }),
            el("div", { className: "mila-prop-metarow" }, [
              el("span", { text: "Proposal Ref" }),
              el("input", {
                className: "mila-prop-meta-val",
                type: "text",
                value: d.proposalNumber || "",
                onInput: (e) => { d.proposalNumber = e.target.value; persistDraft(); }
              })
            ]),
            el("div", { className: "mila-prop-metarow" }, [
              el("span", { text: "Proposal Date" }),
              el("input", {
                className: "mila-prop-meta-val",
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

      // Owner & Venture Details
      inner.appendChild(
        el("div", { className: "mila-prop-brief" }, [
          el("div", { className: "mila-prop-brief-head", text: "OWNER & VENTURE DETAILS (Optional — leave blank for a general master proposal PDF)" }),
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

      // Intro Note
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

      // Detailed Numbered Work Sections (Exact Match to Screenshot Layout!)
      const visibleCategories = (d.categories || []).filter((c) => c.included !== false);
      if (!visibleCategories.length) {
        inner.appendChild(
          el("div", { className: "mila-inv-empty" }, [
            el("strong", { text: "No service divisions enabled." }),
            el("p", { text: "Tap any button under LOAD PROPOSAL SCOPE or toggle divisions above." })
          ])
        );
      } else {
        visibleCategories.forEach((cat) => {
          const allItems = Array.isArray(cat.items) ? cat.items : [];
          const visibleItems = allItems.filter((it) => !it.hidden);
          const hiddenItems = allItems.filter((it) => it.hidden);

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
              el("span", { className: "mila-prop-cat-count", text: `${visibleItems.length} WORKS` })
            ]),
            // Table Header Strip matching PDF
            el("div", { className: "mila-prop-tblhead" }, [
              el("span", { className: "mila-prop-th-num", text: "#" }),
              el("span", { className: "mila-prop-th-work", text: "HEADLINE & DETAILED SCOPE OF WORK" }),
              el("span", { className: "mila-prop-th-sel", text: "SELECT [✓]" })
            ])
          ]);

          const listWrap = el("div", { className: "mila-prop-items" });

          visibleItems.forEach((it, idx) => {
            const displayNum = idx + 1;
            const titleTa = el("textarea", {
              className: "mila-p-textarea mila-prop-work-title",
              rows: 1,
              value: formatDisplayHeadline(it.title, displayNum),
              placeholder: `${displayNum}. WORK SECTION HEADLINE`,
              onInput: (e) => {
                it.title = e.target.value;
                autoSizeTextarea(e.target, 28);
                persistDraft();
              }
            });

            const descTa = el("textarea", {
              className: "mila-p-textarea mila-prop-work-desc",
              rows: Math.max(3, String(it.description || "").split("\n").length),
              value: it.description || "",
              placeholder: "• Enter bullet points of work...",
              onInput: (e) => {
                it.description = e.target.value;
                autoSizeTextarea(e.target, 48);
                persistDraft();
              }
            });

            const row = el("div", {
              className: "mila-prop-workrow" + (idx % 2 === 1 ? " is-alt" : "") + (it.selected ? " is-selected" : "")
            }, [
              el("div", { className: "mila-prop-worknum", text: String(displayNum) }),
              el("div", { className: "mila-prop-workbody" }, [
                titleTa,
                descTa
              ]),
              el("div", { className: "mila-prop-workright" }, [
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
                !state.cleanPreview
                  ? el("button", {
                      type: "button",
                      className: "mila-prop-hidebtn editor-only",
                      title: "Hide this work from the paper & PDF (can be restored anytime)",
                      text: "Hide",
                      onClick: () => {
                        it.hidden = true;
                        it.selected = false;
                        persistDraft();
                        render();
                        notify("Hidden from paper & PDF — tap it below anytime to restore, or reload division for all works.");
                      }
                    })
                  : null
              ])
            ]);
            listWrap.appendChild(row);
            requestAnimationFrame(() => {
              autoSizeTextarea(titleTa, 28);
              autoSizeTextarea(descTa, 48);
            });
          });

          if (!state.cleanPreview && hiddenItems.length > 0) {
            listWrap.appendChild(
              el("div", { className: "mila-prop-hiddenbar editor-only" }, [
                el("div", { className: "mila-prop-hiddenbar-top" }, [
                  el("span", {
                    className: "mila-prop-hiddenbar-lbl",
                    text: `Hidden from Paper & PDF (${hiddenItems.length}) — Tap any item to bring it back:`
                  }),
                  el("button", {
                    type: "button",
                    className: "mila-prop-restoreall-btn",
                    text: `Show All ${allItems.length} Works`,
                    onClick: () => {
                      allItems.forEach((h) => { h.hidden = false; });
                      persistDraft();
                      render();
                      notify(`Restored all ${allItems.length} works under ${cat.title}!`);
                    }
                  })
                ]),
                el("div", { className: "mila-prop-hiddenchips" }, hiddenItems.map((h) =>
                  el("button", {
                    type: "button",
                    className: "mila-prop-hiddenchip",
                    text: `+ Show: ${String(h.title || "Work").slice(0, 44)}`,
                    onClick: () => {
                      h.hidden = false;
                      persistDraft();
                      render();
                    }
                  })
                ))
              ])
            );
          }

          if (!state.cleanPreview) {
            listWrap.appendChild(
              el("button", {
                type: "button",
                className: "mila-prop-addbtn editor-only",
                text: `+ Add New Work Section under ${cat.title}`,
                onClick: () => {
                  const nextNum = visibleItems.length + 1;
                  cat.items.push({
                    id: uid(),
                    num: nextNum,
                    title: `${nextNum}. CUSTOM WORK SECTION`,
                    description: "• Deliverable item 1.\n• Deliverable item 2.",
                    selected: false,
                    hidden: false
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
              el("p", { text: "Open the Proposal Checklist PDF tab, choose your divisions, and tap Save Proposal." }),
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
                  el("div", { className: "mila-inv-client", text: rec.propertyName || rec.ownerName || "Detailed Service Selection Proposal" }),
                  el("div", {
                    className: "mila-inv-sub",
                    text: [rec.ownerName, rec.venueType, rec.city, `${st.includedCategories} Division(s) • ${st.totalWorks} Works • ${st.selectedWorks} Selected`].filter(Boolean).join(" • ")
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
                    text: "WhatsApp PDF",
                    onClick: () => sendPdfOnWhatsApp(rec)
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
    const hasDetailedItems = active && Array.isArray(active.categories) && active.categories.some((c) => Array.isArray(c.items) && c.items.length > 0 && typeof c.items[0].description === "string");
    if (hasDetailedItems) {
      // Auto-heal any standard division that previously had items permanently deleted via old × button
      active.categories.forEach((cat) => {
        const masterItems = buildItemsForCategory(cat.key);
        if (masterItems.length && (!Array.isArray(cat.items) || cat.items.length < masterItems.length)) {
          cat.items = masterItems;
        }
      });
      state.draft = active;
      persistDraft();
    } else {
      state.draft = createBlankDraft();
    }
    render();
  }

  window.MilaProposalStudio = {
    render: createProposalController,
    generateProposalPdfBlob,
    safePdfFileName
  };
})();
