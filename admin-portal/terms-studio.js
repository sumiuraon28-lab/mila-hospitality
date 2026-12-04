(() => {
  "use strict";

  const STORAGE_KEYS = {
    BUSINESS: "mila_invoice_business_v1",
    CLIENTS: "mila_invoice_clients_v1",
    TERMS_RECORDS: "mila_terms_records_v1",
    TERMS_SEQ: "mila_terms_seq_v1",
    ACTIVE_TERMS_DRAFT: "mila_terms_active_draft_v1"
  };

  const DOC_TYPES = [
    { id: "TERMS_CONDITIONS", label: "TERMS & CONDITIONS" },
    { id: "CONSULTANCY_AGREEMENT", label: "CONSULTANCY AGREEMENT" },
    { id: "RECRUITMENT_TERMS", label: "RECRUITMENT TERMS & CONDITIONS" },
    { id: "PRE_OPENING_TERMS", label: "PRE-OPENING AGREEMENT" },
    { id: "SERVICE_LEVEL_AGREEMENT", label: "SERVICE LEVEL AGREEMENT" },
    { id: "NDA_TERMS", label: "CONFIDENTIALITY & TERMS" }
  ];

  const STATUS_OPTIONS = [
    { id: "DRAFT", label: "Draft" },
    { id: "SENT", label: "Sent to Client" },
    { id: "ACTIVE", label: "Active" },
    { id: "SIGNED", label: "Signed" },
    { id: "ARCHIVED", label: "Archived" }
  ];

  const DEFAULT_BUSINESS = {
    name: "MILA Hospitality Consultant",
    tagline: "Luxury Hospitality Consultancy & Executive Recruitment",
    email: "info@milahospitalityconsultant.in",
    phone: "+91 91879 42421",
    website: "milahospitalityconsultant.in",
    address: "India — Pan-India Luxury Hospitality Advisory",
    gstin: "",
    pan: "",
    signatoryName: "Authorized Signatory",
    signatoryRole: "MILA Hospitality Consultant",
    logoDataUrl: "",
    signatureDataUrl: ""
  };

  const DEFAULT_CLAUSES = [
    {
      title: "Scope of Hospitality Services",
      body: "MILA Hospitality Consultant agrees to deliver the consultancy, pre-opening, culinary/mixology curation, training, or recruitment services strictly as outlined in the approved Proposal & Quotation. Any additional deliverables requested outside the agreed scope shall be quoted and approved separately in writing."
    },
    {
      title: "Fees, Advance & Payment Milestones",
      body: "A 50% mobilization advance is payable upon confirmation of engagement prior to project kickoff. Remaining milestone payments are due within 7 days of invoice issuance. Applicable GST and statutory taxes shall be charged in addition to consultancy fees."
    },
    {
      title: "Client Cooperation & Site Access",
      body: "The Client shall provide timely approvals, property access, floor plans, licenses, vendor details, and designated decision-makers required to keep the project on schedule. Delays in client feedback or site readiness will extend project timelines accordingly."
    },
    {
      title: "Travel, Accommodation & Out-of-Pocket Expenses",
      body: "For out-of-station site visits, pre-opening audits, or on-site staff training, economy air/rail travel, comfortable hotel accommodation, local transfers, and meals for MILA consultants shall be arranged or reimbursed at actuals by the Client."
    },
    {
      title: "Confidentiality & Intellectual Property",
      body: "Both parties agree to maintain strict confidentiality regarding proprietary business data, guest lists, financials, and operations. All custom SOP manuals, recipes, cocktail programs, and concept decks transfer for the Client's property use only upon full settlement of all dues."
    },
    {
      title: "Revisions, Timelines & Force Majeure",
      body: "Reasonable revisions within the original brief are included as specified in the quotation. Neither party shall be liable for delays caused by events beyond reasonable control including regulatory holds, force majeure, or third-party vendor delays."
    },
    {
      title: "Cancellation, Termination & Refund Policy",
      body: "Either party may terminate this engagement with 15 days' written notice. Mobilization advances and fees for completed milestones or work-in-progress are non-refundable once project execution or candidate sourcing has commenced."
    },
    {
      title: "Governing Law & Dispute Resolution",
      body: "These Terms & Conditions shall be governed by and construed in accordance with the laws of India. Any dispute arising out of this engagement shall first be resolved amicably in good faith, failing which it shall fall under the exclusive jurisdiction of competent courts in India."
    }
  ];

  const CLAUSE_PRESETS = [
    {
      label: "+ Pre-Opening Consultancy",
      title: "Hospitality Pre-Opening Consultancy Terms",
      body: "MILA Hospitality Consultant shall govern the pre-opening critical path, OS&E/FF&E specification advisory, departmental SOP manuals, manning guides, and mock-stay/dry-run readiness as scheduled. Final civil handover, statutory licenses, vendor purchase orders, and capital approvals remain the Client's responsibility; site delays will proportionally adjust launch milestones."
    },
    {
      label: "+ Restaurant & Café Dev",
      title: "Restaurant & Café Development Terms",
      body: "MILA shall deliver concept positioning, commercial kitchen and espresso bar workflow schematics, standardized costed recipes, menu engineering, vendor recommendations, and soft-launch calibration. Equipment procurement, civil/MEP execution, FSSAI/municipal permits, and raw ingredient sourcing costs are borne directly by the Client."
    },
    {
      label: "+ Bar & Beverage Consultancy",
      title: "Bar & Beverage Consultancy Terms",
      body: "MILA's beverage program covers signature cocktail and zero-proof recipe creation, ergonomic speed-bar layout, pour-cost controls, prep-lab SOPs, and bar team certification. Excise/liquor licenses, bar fabrication, glassware, and tasting stock remain the Client's responsibility. Bespoke cocktail recipes and costing matrices are licensed exclusively to the contracted outlet upon full settlement."
    },
    {
      label: "+ Hospitality Training",
      title: "Hospitality Training & Academy Terms",
      body: "On-property and pre-opening training academies cover front-of-house etiquette, fine-dining service choreography, barista/bartender technical labs, and supervisory coaching per the approved workshop calendar. The Client shall ensure staff attendance, training space, and demonstration supplies; rescheduling requires at least 5 days' prior written notice."
    },
    {
      label: "+ Operations Management",
      title: "Operations Management & Turnaround Terms",
      body: "MILA shall conduct P&L diagnostics, mystery audits, inventory/vendor restructuring, shift roster optimization, and KPI governance reviews under the agreed turnaround roadmap. Financial improvements depend on timely implementation of MILA's operational recommendations and full transparency of POS, inventory, and accounting records by the Client."
    },
    {
      label: "+ Recruitment & Talent",
      title: "Recruitment & Talent Acquisition Terms",
      body: "MILA Talent conducts discreet executive search, practical culinary/mixology trials, and pre-opening brigade mobilization. Placement fees are payable as per agreed milestones upon candidate joining. If a placed candidate resigns or is terminated for performance reasons within 60 days of joining (provided full placement fees were settled on time), MILA will provide one complimentary replacement search for the same role."
    },
    {
      label: "+ Business & Concept Dev",
      title: "Business & Concept Development Terms",
      body: "MILA shall deliver catchment feasibility research, competitive positioning, original hospitality concept narratives, functional space briefs, and CAPEX/OPEX financial projections. Financial models represent good-faith industry estimates based on current market assumptions and do not constitute guaranteed revenue or profit projections."
    },
    {
      label: "+ Management Solutions",
      title: "Hospitality Management Solutions Terms",
      body: "Under interim executive leadership, owner-representative asset stewardship, or monthly/quarterly advisory retainers, MILA provides strategic oversight, SOP compliance, and performance reporting while day-to-day statutory liabilities, payroll, vendor contracts, and insurance remain strictly with the property owner. Retainer fees are payable monthly in advance with 30 days' written notice for termination."
    },
    {
      label: "+ Non-Solicitation",
      title: "Non-Solicitation of Consultants",
      body: "During the engagement and for 12 months thereafter, the Client agrees not to directly hire or engage MILA's consultants, trainers, or associates outside MILA Hospitality Consultant without prior written approval."
    }
  ];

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
        else if (["type", "value", "placeholder", "checked", "disabled", "required", "rows", "accept", "src", "alt", "title"].includes(k)) {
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
    return "tc_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }

  function todayIso() {
    const d = new Date();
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
      if (window.MilaBillingCloudSync && typeof window.MilaBillingCloudSync.pushKey === "function") {
        window.MilaBillingCloudSync.pushKey(key, value);
      }
      return true;
    } catch {
      return false;
    }
  }

  function getDocLabel(id) {
    const found = DOC_TYPES.find((d) => d.id === id);
    return found ? found.label : "TERMS & CONDITIONS";
  }

  function getStatusLabel(id) {
    const found = STATUS_OPTIONS.find((s) => s.id === id);
    return found ? found.label : "Draft";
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

  // Multi-page PDF 1.4 binary builder (supports 1..N crisp A4 pages with zero external libs)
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

    const offsets = [0]; // obj 0
    // Object numbering:
    // 1 = Catalog, 2 = Pages
    // For page i (0-indexed):
    //   pageObj = 3 + i * 3
    //   imgObj  = 4 + i * 3
    //   cntObj  = 5 + i * 3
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

  async function generateTermsPdfBlob(doc, biz, defaultLogoPath) {
    const W = 1240;
    const H = 1754;
    const M = 76;
    const CW = W - M * 2;
    const FOOTER_H = 66;
    const SAFE_BOTTOM = H - FOOTER_H - 26;

    const [logoImg, sigImg] = await Promise.all([
      loadImageSafe(biz.logoDataUrl || defaultLogoPath || "./icon-192.png"),
      loadImageSafe(biz.signatureDataUrl || "")
    ]);

    const canvases = [];
    let canvas, ctx, y;

    function startNewPage(isFirst) {
      canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      ctx = canvas.getContext("2d");
      canvases.push(canvas);

      // Crisp White A4
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);

      // Top Champagne Gold Ribbon
      const grad = ctx.createLinearGradient(0, 0, W, 0);
      grad.addColorStop(0, "#7e5f2d");
      grad.addColorStop(0.5, "#d6bd96");
      grad.addColorStop(1, "#7e5f2d");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, 16);

      if (!isFirst) {
        // Subtle continuation header on page 2+
        ctx.textAlign = "left";
        ctx.fillStyle = "#8f6f39";
        ctx.font = "bold 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(`${getDocLabel(doc.docType)}  —  ${biz.name || "MILA Hospitality Consultant"}`, M, 54);
        ctx.textAlign = "right";
        ctx.fillStyle = "#766d5f";
        ctx.font = "600 15.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(`Ref: ${doc.docNumber || "—"}`, W - M, 54);
        ctx.strokeStyle = "#e7decb";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(M, 68);
        ctx.lineTo(W - M, 68);
        ctx.stroke();
        y = 104;
      } else {
        y = 58;
      }
    }

    startNewPage(true);

    // ---- TOP CENTERED DOCUMENT TITLE BANNER ----
    const docTitleText = getDocLabel(doc.docType);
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

    // ---- COMPANY & DOCUMENT META HEADER ----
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
    ctx.fillStyle = "#171410";
    ctx.font = "bold 30px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText(biz.name || "MILA Hospitality Consultant", brandTextX, leftY);
    leftY += 24;

    if (biz.tagline) {
      ctx.fillStyle = "#8f6f39";
      ctx.font = "bold 14.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(biz.tagline.toUpperCase(), brandTextX, leftY);
      leftY += 23;
    }

    ctx.fillStyle = "#4e473e";
    ctx.font = "17px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const bizMetaLines = [];
    if (biz.address) bizMetaLines.push(...wrapCanvasText(ctx, biz.address, 510));
    const contactLine = [biz.phone, biz.email].filter(Boolean).join("   |   ");
    if (contactLine) bizMetaLines.push(contactLine);
    if (biz.website) bizMetaLines.push(biz.website);
    bizMetaLines.slice(0, 3).forEach((ln) => {
      ctx.fillText(ln, brandTextX, leftY);
      leftY += 22;
    });

    // Right: Status & Meta
    const rightX = W - M;
    let rightY = y + 20;
    ctx.textAlign = "right";
    const statusText = getStatusLabel(doc.status).toUpperCase();
    ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const pillW = ctx.measureText(statusText).width + 28;
    const isPos = doc.status === "SIGNED" || doc.status === "ACTIVE";
    drawRoundedRect(ctx, rightX - pillW, rightY - 19, pillW, 28, 14);
    ctx.fillStyle = isPos ? "#eaf8f1" : "#faf6ed";
    ctx.fill();
    ctx.strokeStyle = isPos ? "#9dd8ba" : "#d5c4a1";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = isPos ? "#1b6f47" : "#7c5e2b";
    ctx.fillText(statusText, rightX - 14, rightY);
    rightY += 32;

    const metaPairs = [
      ["Document Ref:", doc.docNumber || "—"],
      ["Effective Date:", formatDisplayDate(doc.effectiveDate)],
      doc.jurisdiction ? ["Jurisdiction:", doc.jurisdiction] : null
    ].filter(Boolean);

    metaPairs.forEach(([k, v]) => {
      ctx.font = "600 17px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillStyle = "#766d5f";
      ctx.fillText(k, rightX - 210, rightY);
      ctx.font = "bold 17px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillStyle = "#171410";
      ctx.fillText(v, rightX, rightY);
      rightY += 25;
    });

    y = Math.max(leftY, rightY, y + 110) + 16;
    ctx.strokeStyle = "#e7decb";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(M, y);
    ctx.lineTo(W - M, y);
    ctx.stroke();
    y += 24;

    // ---- CLIENT / ENGAGEMENT CARD (if filled) ----
    const hasClient = Boolean((doc.clientCompany || doc.clientName || doc.projectTitle || "").trim());
    if (hasClient) {
      const clientLines = [];
      if (doc.clientName && doc.clientCompany) clientLines.push(doc.clientName);
      if (doc.clientAddress) clientLines.push(...wrapCanvasText(ctx, doc.clientAddress, 540));
      const cContact = [doc.clientPhone, doc.clientEmail].filter(Boolean).join("   |   ");
      if (cContact) clientLines.push(cContact);

      const cardH = Math.max(96, 56 + clientLines.length * 23);
      drawRoundedRect(ctx, M, y, CW, cardH, 12);
      ctx.fillStyle = "#faf7f0";
      ctx.fill();
      ctx.strokeStyle = "#e7decb";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = "#8f6f39";
      ctx.font = "bold 14.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText("PREPARED FOR / CLIENT PARTY", M + 22, y + 26);

      ctx.fillStyle = "#171410";
      ctx.font = "bold 23px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(doc.clientCompany || doc.clientName || "Valued Client", M + 22, y + 54);

      ctx.fillStyle = "#4e473e";
      ctx.font = "17px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      let cy = y + 78;
      clientLines.slice(0, 3).forEach((ln) => {
        ctx.fillText(ln, M + 22, cy);
        cy += 22;
      });

      if (doc.projectTitle) {
        ctx.textAlign = "right";
        ctx.fillStyle = "#8f6f39";
        ctx.font = "bold 14px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText("PROJECT / ENGAGEMENT", W - M - 22, y + 26);
        ctx.fillStyle = "#171410";
        ctx.font = "bold 19px Georgia, serif";
        wrapCanvasText(ctx, doc.projectTitle, 420).slice(0, 2).forEach((ln, idx) => {
          ctx.fillText(ln, W - M - 22, y + 54 + idx * 24);
        });
      }
      y += cardH + 24;
    }

    // ---- INTRO PREAMBLE ----
    if (doc.intro && doc.intro.trim()) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#3a342c";
      ctx.font = "italic 18px Georgia, serif";
      const introLines = wrapCanvasText(ctx, doc.intro.trim(), CW);
      introLines.forEach((ln) => {
        if (y > SAFE_BOTTOM) startNewPage(false);
        ctx.fillText(ln, M, y);
        y += 26;
      });
      y += 14;
    }

    // ---- CLAUSES / SECTIONS ----
    const clauses = Array.isArray(doc.clauses) ? doc.clauses : [];
    clauses.forEach((cl, idx) => {
      const heading = `${idx + 1}. ${(cl.title || "Clause").trim()}`;
      ctx.font = "bold 20px Georgia, serif";
      const headLines = wrapCanvasText(ctx, heading, CW - 28);
      ctx.font = "17.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      const bodyLines = wrapCanvasText(ctx, cl.body || "", CW - 28);

      const neededH = 18 + headLines.length * 26 + bodyLines.length * 24 + 22;
      if (y + Math.min(neededH, 160) > SAFE_BOTTOM) {
        startNewPage(false);
      }

      // Gold left accent bar + clause heading
      ctx.fillStyle = "#b5945b";
      ctx.fillRect(M, y - 16, 4, 22);

      ctx.textAlign = "left";
      ctx.fillStyle = "#171410";
      ctx.font = "bold 20px Georgia, serif";
      headLines.forEach((ln) => {
        if (y > SAFE_BOTTOM) startNewPage(false);
        ctx.fillText(ln, M + 16, y);
        y += 26;
      });

      y += 2;
      ctx.fillStyle = "#413b33";
      ctx.font = "17.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      bodyLines.forEach((ln) => {
        if (y > SAFE_BOTTOM) startNewPage(false);
        ctx.fillText(ln, M + 16, y);
        y += 24;
      });

      y += 16;
      ctx.strokeStyle = "#f1ebdf";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(M, y - 6);
      ctx.lineTo(W - M, y - 6);
      ctx.stroke();
      y += 12;
    });

    // ---- DUAL SIGNATURE BLOCK ----
    const sigBlockH = 200;
    if (y + sigBlockH > SAFE_BOTTOM) {
      startNewPage(false);
    }
    y += 14;
    ctx.strokeStyle = "#e7decb";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(M, y);
    ctx.lineTo(W - M, y);
    ctx.stroke();
    y += 30;

    ctx.textAlign = "left";
    ctx.fillStyle = "#8f6f39";
    ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText("FOR MILA HOSPITALITY CONSULTANT", M, y);

    const rightColStart = W / 2 + 40;
    ctx.fillText("CLIENT ACCEPTANCE & SIGNATURE", rightColStart, y);

    const lineY = y + 96;
    if (sigImg) {
      const maxSigW = 240;
      const maxSigH = 72;
      const ratio = Math.min(maxSigW / (sigImg.naturalWidth || 1), maxSigH / (sigImg.naturalHeight || 1), 1);
      const sw = (sigImg.naturalWidth || 160) * ratio;
      const sh = (sigImg.naturalHeight || 60) * ratio;
      ctx.drawImage(sigImg, M, lineY - sh - 10, sw, sh);
    }

    ctx.strokeStyle = "#b5a892";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(M, lineY);
    ctx.lineTo(M + 340, lineY);
    ctx.moveTo(rightColStart, lineY);
    ctx.lineTo(W - M, lineY);
    ctx.stroke();

    ctx.fillStyle = "#171410";
    ctx.font = "bold 18px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(biz.signatoryName || "Authorized Signatory", M, lineY + 26);
    ctx.fillText(doc.clientName || doc.clientCompany || "Client Authorized Signatory", rightColStart, lineY + 26);

    ctx.fillStyle = "#6e6558";
    ctx.font = "16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(biz.signatoryRole || biz.name || "", M, lineY + 49);
    ctx.fillText(
      [doc.clientCompany && doc.clientName ? doc.clientCompany : "", "Date: _____________________"].filter(Boolean).join("   |   "),
      rightColStart,
      lineY + 49
    );

    // ---- DRAW FOOTER COLOPHON + PAGE NUMBERS ON EVERY PAGE ----
    const totalPages = canvases.length;
    const colophonText = [biz.name, biz.email, biz.phone, biz.website].filter(Boolean).join("   •   ");

    const jpegPages = canvases.map((pgCanvas, idx) => {
      const pctx = pgCanvas.getContext("2d");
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

      const jpegDataUrl = pgCanvas.toDataURL("image/jpeg", 0.92);
      const b64 = jpegDataUrl.split(",")[1];
      const binStr = atob(b64);
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i += 1) {
        bytes[i] = binStr.charCodeAt(i);
      }
      return { width: W, height: H, bytes };
    });

    return buildMultiPagePdfFromJpegs(jpegPages);
  }

  function safePdfFileName(doc) {
    const num = String(doc.docNumber || "MILA_Terms").replace(/[^a-zA-Z0-9_-]+/g, "_");
    const client = String(doc.clientCompany || doc.clientName || "General")
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 28);
    return `${num}_${client || "Terms"}.pdf`;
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

  function buildShareMessage(doc, biz) {
    const client = doc.clientCompany || doc.clientName || "Valued Client";
    const lines = [
      `Greetings from *${biz.name}*,`,
      "",
      `Please find our *${getDocLabel(doc.docType)}* document:`,
      `• Ref No: *${doc.docNumber}*`,
      doc.clientCompany || doc.clientName ? `• Prepared For: ${client}` : "",
      doc.projectTitle ? `• Project: ${doc.projectTitle}` : "",
      `• Effective Date: ${formatDisplayDate(doc.effectiveDate)}`,
      `• Clauses Included: ${(doc.clauses || []).length} sections`,
      `• Status: *${getStatusLabel(doc.status).toUpperCase()}*`,
      "",
      "Please review and let us know if you need any modifications before signing.",
      `Contact: ${biz.phone || biz.email}`,
      `— ${biz.name}`
    ];
    return lines.filter((l, i, arr) => !(l === "" && arr[i - 1] === "")).join("\n");
  }

  function createTermsStudioController(container, options) {
    const opts = options || {};
    const notify = typeof opts.showToast === "function" ? opts.showToast : () => {};
    const defaultLogoPath = opts.defaultLogoPath || "./icon-192.png";
    const adminClients = Array.isArray(opts.adminClients) ? opts.adminClients : [];
    const adminEnquiries = Array.isArray(opts.adminEnquiries) ? opts.adminEnquiries : [];

    const state = {
      view: "sheet", // "sheet" | "saved"
      cleanPreview: false,
      business: Object.assign({}, DEFAULT_BUSINESS, loadJson(STORAGE_KEYS.BUSINESS, {})),
      records: loadJson(STORAGE_KEYS.TERMS_RECORDS, []),
      clients: loadJson(STORAGE_KEYS.CLIENTS, []),
      seq: Number(loadJson(STORAGE_KEYS.TERMS_SEQ, 1)) || 1,
      searchQuery: "",
      draft: null
    };

    function nextDocNumber() {
      const prefix = (state.business.invoicePrefix || "MILA").trim().toUpperCase().replace(/[^A-Z0-9/-]/g, "") || "MILA";
      return `${prefix}-TC-${new Date().getFullYear()}-${String(state.seq).padStart(3, "0")}`;
    }

    function createBlankDraft() {
      return {
        id: null,
        docType: "TERMS_CONDITIONS",
        docNumber: nextDocNumber(),
        status: "DRAFT",
        effectiveDate: todayIso(),
        jurisdiction: "India",
        clientCompany: "",
        clientName: "",
        clientPhone: "",
        clientEmail: "",
        clientAddress: "",
        projectTitle: "",
        intro: "These Terms & Conditions govern the hospitality consultancy, advisory, training, and executive recruitment engagement between MILA Hospitality Consultant and the Client named above.",
        clauses: DEFAULT_CLAUSES.map((c) => ({ id: uid(), title: c.title, body: c.body }))
      };
    }

    function logoSrc() {
      return state.business.logoDataUrl || defaultLogoPath;
    }

    function persistDraft() {
      if (state.draft) saveJson(STORAGE_KEYS.ACTIVE_TERMS_DRAFT, state.draft);
    }

    function persistBusiness() {
      saveJson(STORAGE_KEYS.BUSINESS, state.business);
    }

    function getCombinedClientChoices() {
      const list = [];
      const seen = new Set();
      function addChoice(sourceLabel, obj) {
        const label = (obj.company || obj.name || "").trim();
        if (!label) return;
        const k = label.toLowerCase();
        if (seen.has(k)) return;
        seen.add(k);
        list.push(Object.assign({ choiceId: "tc_c_" + list.length, label: `${label} (${sourceLabel})` }, obj));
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

    function saveCurrentDoc(silent) {
      const d = state.draft;
      if (!d) return null;
      if (!String(d.docNumber || "").trim()) d.docNumber = nextDocNumber();

      const now = new Date().toISOString();
      let saved;
      if (d.id) {
        const idx = state.records.findIndex((x) => x.id === d.id);
        saved = Object.assign({}, JSON.parse(JSON.stringify(d)), { updatedAt: now });
        if (idx >= 0) state.records[idx] = saved;
        else state.records.unshift(saved);
      } else {
        d.id = uid();
        saved = Object.assign({}, JSON.parse(JSON.stringify(d)), { createdAt: now, updatedAt: now });
        state.records.unshift(saved);
        state.seq += 1;
        saveJson(STORAGE_KEYS.TERMS_SEQ, state.seq);
      }

      saveJson(STORAGE_KEYS.TERMS_RECORDS, state.records);
      persistDraft();
      if (!silent) notify(`Saved ${saved.docNumber}! Edit, delete, download, or share anytime.`);
      return saved;
    }

    function deleteRecordById(recId, recNum) {
      if (!window.confirm(`Delete Terms & Conditions ${recNum || ""}? This cannot be undone.`)) return false;
      state.records = state.records.filter((x) => x.id !== recId);
      saveJson(STORAGE_KEYS.TERMS_RECORDS, state.records);
      if (state.draft && state.draft.id === recId) {
        state.draft = createBlankDraft();
        persistDraft();
      }
      notify("Terms & Conditions deleted.");
      render();
      return true;
    }

    async function downloadPdf(doc) {
      try {
        notify("Generating Terms & Conditions PDF...");
        if (doc === state.draft) saveCurrentDoc(true);
        const blob = await generateTermsPdfBlob(doc, state.business, defaultLogoPath);
        const fileName = safePdfFileName(doc);
        triggerBlobDownload(blob, fileName);
        notify(`Downloaded ${fileName}`);
      } catch (err) {
        notify("PDF download failed: " + (err && err.message ? err.message : "try again"));
      }
    }

    async function sharePdfWithClient(doc) {
      try {
        notify("Preparing Terms PDF to share...");
        if (doc === state.draft) saveCurrentDoc(true);
        const blob = await generateTermsPdfBlob(doc, state.business, defaultLogoPath);
        const fileName = safePdfFileName(doc);
        const file = new File([blob], fileName, { type: "application/pdf" });
        const summary = buildShareMessage(doc, state.business).replace(/\*/g, "");

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `${getDocLabel(doc.docType)} ${doc.docNumber}`,
            text: summary
          });
          notify("Terms & Conditions PDF shared!");
          return;
        }
        triggerBlobDownload(blob, fileName);
        shareWhatsApp(doc);
        notify(`PDF downloaded (${fileName}) & WhatsApp opened — attach the PDF!`);
      } catch (err) {
        if (err && err.name === "AbortError") return;
        shareWhatsApp(doc);
      }
    }

    function shareWhatsApp(doc) {
      const msg = buildShareMessage(doc, state.business);
      const digits = String(doc.clientPhone || "").replace(/\D/g, "");
      const phone = digits.length === 10 ? "91" + digits : (digits.length > 10 ? digits : "");
      const url = phone
        ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
        : `https://wa.me/?text=${encodeURIComponent(msg)}`;
      window.open(url, "_blank", "noopener,noreferrer");
    }

    function shareEmail(doc) {
      const subject = `${getDocLabel(doc.docType)} ${doc.docNumber} — ${state.business.name}`;
      const body = buildShareMessage(doc, state.business).replace(/\*/g, "");
      window.location.href = `mailto:${encodeURIComponent((doc.clientEmail || "").trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }

    function render() {
      clearNode(container);
      const wrap = el("div", { className: "mila-inv-root" });

      const topBar = el("div", { className: "mila-inv-bar" }, [
        el("div", { className: "mila-inv-bar-top" }, [
          el("div", {}, [
            el("div", { className: "mila-inv-kicker", text: "MILA Hospitality Legal & Agreements" }),
            el("h2", { className: "serif mila-inv-heading", text: "Terms & Conditions PDF Studio" })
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
                text: "Save Terms",
                onClick: () => {
                  const saved = saveCurrentDoc(false);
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
                text: "+ New Terms",
                onClick: () => {
                  state.draft = createBlankDraft();
                  persistDraft();
                  state.cleanPreview = false;
                  render();
                  notify(`Started new Terms & Conditions ${state.draft.docNumber}`);
                }
              }),
              state.draft && state.draft.id
                ? el("button", {
                    type: "button",
                    className: "mila-inv-btn mila-inv-btn-danger",
                    text: "Delete",
                    onClick: () => deleteRecordById(state.draft.id, state.draft.docNumber)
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

      if (!state.cleanPreview) {
        wrap.appendChild(
          el("div", { className: "mila-inv-hint" }, [
            el("span", {
              text: "Tap any clause heading, paragraph, client detail, or signature on the white document to customize it for your client. Add/reorder/delete clauses, then Download or Share PDF!"
            }),
            el("strong", { text: d.id ? `Editing: ${d.docNumber}` : "Auto-Saved Draft" })
          ])
        );
      }

      const paper = el("article", {
        className: "mila-pdf-paper" + (state.cleanPreview ? " preview-clean" : "")
      });
      paper.appendChild(el("div", { className: "mila-pdf-ribbon" }));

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

      // Top Centered Document Title Banner
      const docTitleBanner = el("div", { className: "mila-p-topbanner" }, [
        el("span", { className: "mila-p-topbanner-rule", "aria-hidden": "true" }),
        el("select", {
          className: "mila-p-select mila-p-doctype",
          value: d.docType,
          onChange: (e) => { d.docType = e.target.value; persistDraft(); }
        }, DOC_TYPES.map((dt) => el("option", { value: dt.id, text: dt.label, selected: d.docType === dt.id ? "selected" : null }))),
        el("span", { className: "mila-p-topbanner-rule", "aria-hidden": "true" })
      ]);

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
            pInput({ className: "mila-p-company-name", placeholder: "Business Name" }, b.name, (v) => { b.name = v; persistBusiness(); }, false),
            pInput({ className: "mila-p-company-tag", placeholder: "Tagline" }, b.tagline, (v) => { b.tagline = v; persistBusiness(); }, true),
            pTextarea({ className: "mila-p-meta", placeholder: "Office Address" }, b.address, (v) => { b.address = v; persistBusiness(); }, true),
            el("div", { className: "mila-p-grid2" }, [
              pInput({ className: "mila-p-meta", type: "tel", placeholder: "Phone" }, b.phone, (v) => { b.phone = v; persistBusiness(); }, true),
              pInput({ className: "mila-p-meta", type: "email", placeholder: "Email" }, b.email, (v) => { b.email = v; persistBusiness(); }, true)
            ])
          ])
        ]),
        el("div", { className: "mila-p-docmeta" }, [
          (() => {
            const stSel = el("select", {
              className: `mila-p-select mila-p-status st-${d.status === "SIGNED" || d.status === "ACTIVE" ? "APPROVED" : d.status}`,
              value: d.status,
              onChange: (e) => {
                d.status = e.target.value;
                stSel.className = `mila-p-select mila-p-status st-${d.status === "SIGNED" || d.status === "ACTIVE" ? "APPROVED" : d.status}`;
                persistDraft();
              }
            }, STATUS_OPTIONS.map((s) => el("option", { value: s.id, text: s.label, selected: d.status === s.id ? "selected" : null })));
            return stSel;
          })(),
          el("div", { className: "mila-p-meta-rows" }, [
            el("div", { className: "mila-p-meta-row" }, [
              el("span", { text: "Doc Ref" }),
              pInput({ className: "mila-p-meta-val", placeholder: "MILA-TC-2026-001" }, d.docNumber, (v) => { d.docNumber = v; persistDraft(); }, false)
            ]),
            el("div", { className: "mila-p-meta-row" }, [
              el("span", { text: "Effective" }),
              el("input", { type: "date", className: "mila-p-input mila-p-meta-val", value: d.effectiveDate || "", onChange: (e) => { d.effectiveDate = e.target.value; persistDraft(); } })
            ]),
            el("div", { className: "mila-p-meta-row" }, [
              el("span", { text: "Jurisdiction" }),
              pInput({ className: "mila-p-meta-val", placeholder: "India" }, d.jurisdiction, (v) => { d.jurisdiction = v; persistDraft(); }, true)
            ])
          ])
        ])
      ]);

      // Client / Party Box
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

      const clientCard = el("div", { className: "mila-tc-clientcard" }, [
        el("div", {}, [
          el("div", { className: "mila-p-kicker-row" }, [
            el("span", { className: "mila-p-kicker", text: "Prepared For (Optional Client Details)" }),
            clientPicker
          ]),
          pInput({ className: "mila-p-client-name", placeholder: "Client Hotel / Restaurant / Company Name" }, d.clientCompany, (v) => { d.clientCompany = v; persistDraft(); }, true),
          pInput({ className: "mila-p-meta", placeholder: "Contact Person Name" }, d.clientName, (v) => { d.clientName = v; persistDraft(); }, true),
          pTextarea({ className: "mila-p-meta", placeholder: "Client Property / Billing Address" }, d.clientAddress, (v) => { d.clientAddress = v; persistDraft(); }, true),
          el("div", { className: "mila-p-grid2" }, [
            pInput({ className: "mila-p-meta", type: "tel", placeholder: "Client Phone / WhatsApp" }, d.clientPhone, (v) => { d.clientPhone = v; persistDraft(); }, true),
            pInput({ className: "mila-p-meta", type: "email", placeholder: "Client Email" }, d.clientEmail, (v) => { d.clientEmail = v; persistDraft(); }, true)
          ])
        ]),
        el("div", { className: "mila-tc-projbox" }, [
          el("div", { className: "mila-p-kicker", text: "Project / Service Engagement" }),
          pTextarea({ className: "mila-p-proj-input", placeholder: "e.g., Full Pre-Opening Consultancy & Staff Hiring" }, d.projectTitle, (v) => { d.projectTitle = v; persistDraft(); }, true)
        ])
      ]);

      // Intro Preamble
      const introBox = el("div", { className: "mila-tc-intro hide-empty" }, [
        pTextarea({ className: "mila-tc-intro-ta", placeholder: "Opening introduction statement..." }, d.intro, (v) => {
          d.intro = v;
          markEmptyClass(introBox, v);
          persistDraft();
        }, false)
      ]);
      markEmptyClass(introBox, d.intro);

      // Clauses Container
      const clausesHost = el("div", { className: "mila-tc-clauses" });
      function renderClauses() {
        clearNode(clausesHost);
        (d.clauses || []).forEach((cl, idx) => {
          clausesHost.appendChild(
            el("div", { className: "mila-tc-clause" }, [
              el("div", { className: "mila-tc-clause-head" }, [
                el("span", { className: "mila-tc-clause-num", text: `${idx + 1}.` }),
                pInput({ className: "mila-tc-clause-title", placeholder: "Clause Heading..." }, cl.title, (v) => { cl.title = v; persistDraft(); }, false),
                el("div", { className: "mila-tc-clause-tools editor-only" }, [
                  idx > 0
                    ? el("button", {
                        type: "button", className: "mila-tc-mini", title: "Move up", text: "↑",
                        onClick: () => {
                          const tmp = d.clauses[idx - 1];
                          d.clauses[idx - 1] = d.clauses[idx];
                          d.clauses[idx] = tmp;
                          persistDraft();
                          renderClauses();
                        }
                      })
                    : null,
                  idx < d.clauses.length - 1
                    ? el("button", {
                        type: "button", className: "mila-tc-mini", title: "Move down", text: "↓",
                        onClick: () => {
                          const tmp = d.clauses[idx + 1];
                          d.clauses[idx + 1] = d.clauses[idx];
                          d.clauses[idx] = tmp;
                          persistDraft();
                          renderClauses();
                        }
                      })
                    : null,
                  d.clauses.length > 1
                    ? el("button", {
                        type: "button", className: "mila-p-delrow", title: "Delete clause", text: "×",
                        onClick: () => {
                          d.clauses.splice(idx, 1);
                          persistDraft();
                          renderClauses();
                        }
                      })
                    : null
                ])
              ]),
              pTextarea({ className: "mila-tc-clause-body", placeholder: "Enter terms & condition details..." }, cl.body, (v) => { cl.body = v; persistDraft(); }, false)
            ])
          );
        });
      }
      renderClauses();

      const presetsBar = el("div", { className: "mila-p-addbar editor-only" }, [
        el("button", {
          type: "button", className: "mila-p-addbtn", text: "+ Add Custom Clause",
          onClick: () => {
            d.clauses.push({ id: uid(), title: "Additional Term", body: "" });
            persistDraft();
            renderClauses();
          }
        }),
        el("div", { className: "mila-p-presets" }, CLAUSE_PRESETS.map((pr) =>
          el("button", {
            type: "button", className: "mila-p-preset", text: pr.label,
            onClick: () => {
              d.clauses.push({ id: uid(), title: pr.title, body: pr.body });
              persistDraft();
              renderClauses();
              notify(`Added "${pr.title}"`);
            }
          })
        ))
      ]);

      // Dual Signature Block
      const dualSig = el("div", { className: "mila-tc-sigs" }, [
        el("div", { className: "mila-tc-sigcol" }, [
          el("div", { className: "mila-p-kicker", text: "For MILA Hospitality Consultant" }),
          sigInput,
          el("button", {
            type: "button",
            className: "mila-p-sigbtn" + (b.signatureDataUrl ? "" : " editor-only"),
            onClick: () => { if (!state.cleanPreview) sigInput.click(); }
          }, b.signatureDataUrl ? [el("img", { src: b.signatureDataUrl, alt: "Signature" })] : [el("span", { text: "+ Tap to Upload Signature" })]),
          b.signatureDataUrl
            ? el("button", { type: "button", className: "mila-p-preset editor-only", text: "Remove Signature", onClick: () => { b.signatureDataUrl = ""; persistBusiness(); render(); } })
            : null,
          el("div", { className: "mila-tc-sigline" }, [
            pInput({ className: "mila-tc-signame", placeholder: "Authorized Signatory" }, b.signatoryName, (v) => { b.signatoryName = v; persistBusiness(); }, false),
            pInput({ className: "mila-tc-sigrole", placeholder: "MILA Hospitality Consultant" }, b.signatoryRole, (v) => { b.signatoryRole = v; persistBusiness(); }, true)
          ])
        ]),
        el("div", { className: "mila-tc-sigcol" }, [
          el("div", { className: "mila-p-kicker", text: "Client Acceptance & Signature" }),
          el("div", { className: "mila-tc-clientsigspace" }),
          el("div", { className: "mila-tc-sigline" }, [
            el("div", { className: "mila-tc-signame-static", text: d.clientName || d.clientCompany || "Client Authorized Signatory" }),
            el("div", { className: "mila-tc-sigrole-static", text: "Signature & Date" })
          ])
        ])
      ]);

      const colophon = el("div", {
        className: "mila-p-colophon",
        text: [b.name, b.email, b.phone, b.website].filter(Boolean).join("  •  ")
      });

      const inner = el("div", { className: "mila-pdf-inner" }, [
        docTitleBanner,
        header,
        clientCard,
        introBox,
        clausesHost,
        presetsBar,
        dualSig
      ]);

      paper.appendChild(inner);
      paper.appendChild(colophon);
      wrap.appendChild(paper);
    }

    function renderSavedList(wrap) {
      const listHost = el("div", { className: "mila-inv-savedlist" });
      wrap.appendChild(
        el("input", {
          type: "search",
          className: "mila-inv-search",
          value: state.searchQuery,
          placeholder: "Search saved Terms & Conditions by client, project, or ref #...",
          onInput: (e) => { state.searchQuery = e.target.value; drawList(); }
        })
      );
      wrap.appendChild(listHost);

      function drawList() {
        clearNode(listHost);
        const q = state.searchQuery.trim().toLowerCase();
        const filtered = state.records.filter((rec) => {
          if (!q) return true;
          return [rec.docNumber, rec.clientCompany, rec.clientName, rec.projectTitle, getDocLabel(rec.docType)].join(" ").toLowerCase().includes(q);
        });

        if (!filtered.length) {
          listHost.appendChild(
            el("div", { className: "mila-inv-empty" }, [
              el("h3", { className: "serif", text: "No Saved Terms & Conditions Yet" }),
              el("p", { text: "Customize your MILA Terms & Conditions on the Editable PDF tab and tap Save Terms — every saved document stays here to edit, delete, download, or share anytime." }),
              el("button", { type: "button", className: "mila-inv-btn mila-inv-btn-gold", text: "Go to Editable PDF", onClick: () => { state.view = "sheet"; render(); } })
            ])
          );
          return;
        }

        filtered.forEach((rec) => {
          const isSigned = rec.status === "SIGNED" || rec.status === "ACTIVE";
          listHost.appendChild(
            el("div", { className: "mila-inv-card" }, [
              el("div", { className: "mila-inv-card-top" }, [
                el("div", {}, [
                  el("div", { className: "mila-inv-num", text: `${rec.docNumber}  •  ${getDocLabel(rec.docType)}  •  ${getStatusLabel(rec.status)}` }),
                  el("div", { className: "mila-inv-client", text: rec.clientCompany || rec.clientName || "General MILA Terms & Conditions" }),
                  el("div", { className: "mila-inv-sub", text: `${rec.projectTitle ? rec.projectTitle + " • " : ""}${(rec.clauses || []).length} clauses • ${formatDisplayDate(rec.effectiveDate)}` })
                ]),
                el("div", { style: "text-align:right;" }, [
                  el("div", { className: "mila-inv-due" + (isSigned ? " paid" : ""), text: getStatusLabel(rec.status) })
                ])
              ]),
              el("div", { className: "mila-inv-actions" }, [
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-gold", text: "Edit PDF",
                  onClick: () => { state.draft = JSON.parse(JSON.stringify(rec)); persistDraft(); state.view = "sheet"; state.cleanPreview = false; render(); }
                }),
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-emerald", text: "Download PDF",
                  onClick: () => downloadPdf(rec)
                }),
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-wa", text: "Share PDF",
                  onClick: () => sharePdfWithClient(rec)
                }),
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-outline", text: "WhatsApp Text",
                  onClick: () => shareWhatsApp(rec)
                }),
                rec.status !== "SIGNED"
                  ? el("button", {
                      type: "button", className: "mila-inv-btn mila-inv-btn-outline", text: "Mark Signed",
                      onClick: () => { rec.status = "SIGNED"; saveJson(STORAGE_KEYS.TERMS_RECORDS, state.records); notify("Marked as Signed!"); render(); }
                    })
                  : null,
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-outline", text: "Duplicate",
                  onClick: () => {
                    const copy = JSON.parse(JSON.stringify(rec));
                    copy.id = null; copy.docNumber = nextDocNumber(); copy.status = "DRAFT"; copy.effectiveDate = todayIso();
                    state.draft = copy; persistDraft(); state.view = "sheet"; state.cleanPreview = false; render();
                    notify("Duplicated as new editable Terms PDF!");
                  }
                }),
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-danger", text: "Delete",
                  onClick: () => deleteRecordById(rec.id, rec.docNumber)
                })
              ])
            ])
          );
        });
      }

      drawList();
    }

    const active = loadJson(STORAGE_KEYS.ACTIVE_TERMS_DRAFT, null);
    state.draft = active && Array.isArray(active.clauses) && active.clauses.length ? active : createBlankDraft();
    render();
  }

  window.MilaTermsStudio = {
    render: createTermsStudioController,
    generateTermsPdfBlob
  };
})();
