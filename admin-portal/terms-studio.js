(() => {
  "use strict";

  const STORAGE_KEYS = {
    BUSINESS: "mila_invoice_business_v1",
    CLIENTS: "mila_invoice_clients_v1",
    TERMS_RECORDS: "mila_terms_records_v1",
    TERMS_SEQ: "mila_terms_seq_v1",
    ACTIVE_TERMS_DRAFT: "mila_terms_active_draft_v1",
    ACTIVE_AGREEMENT_DRAFT: "mila_service_agreement_draft_v1"
  };

  const DOC_TYPES = [
    { id: "SERVICE_AGREEMENT", label: "SERVICE AGREEMENT" },
    { id: "STAFFING_SERVICE_AGREEMENT", label: "HOSPITALITY STAFFING SERVICE AGREEMENT" },
    { id: "TERMS_CONDITIONS", label: "TERMS & CONDITIONS" },
    { id: "CONSULTANCY_AGREEMENT", label: "CONSULTANCY AGREEMENT" },
    { id: "RECRUITMENT_TERMS", label: "RECRUITMENT TERMS & CONDITIONS" },
    { id: "PRE_OPENING_TERMS", label: "PRE-OPENING AGREEMENT" },
    { id: "SERVICE_LEVEL_AGREEMENT", label: "SERVICE LEVEL AGREEMENT" },
    { id: "NDA_TERMS", label: "CONFIDENTIALITY & TERMS" }
  ];

  const AGREEMENT_DOC_TYPE_IDS = new Set(["SERVICE_AGREEMENT", "STAFFING_SERVICE_AGREEMENT"]);

  function isServiceAgreementDoc(doc) {
    return Boolean(doc && (doc.recordKind === "service_agreement" || AGREEMENT_DOC_TYPE_IDS.has(doc.docType)));
  }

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
    udyamNumber: "",
    signatoryName: "Authorized Signatory",
    signatoryRole: "MILA Hospitality Consultant",
    logoDataUrl: "",
    signatureDataUrl: "",
    udyamCertDataUrl: ""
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

  function buildPaymentClauseBody(feeLabel) {
    return (
      `1. Service Fee: The Client agrees to pay ${feeLabel} of each hired candidate as the professional placement service fee (applicable GST/taxes extra, if any).\n` +
      "2. Payment Schedule: The invoice shall be raised on the candidate's joining date, and the service fee must be paid in full within 15 days of the candidate's joining date.\n" +
      "3. Direct-Hire Protection: If any candidate introduced by MILA Hospitality Consultant is hired directly or indirectly by the Client (or its associate outlets) within 12 months of profile sharing, the full applicable service fee shall remain payable."
    );
  }

  const DEFAULT_SERVICE_AGREEMENT_INTRO =
    "This Service Agreement (\"Agreement\") is made on the Effective Date stated above, between MILA Hospitality Consultant (\"Service Provider\"), a pan-India hospitality consultancy and staffing firm, AND the Client organization named above (\"Client\"). Both Parties collectively agree to the following terms and conditions:";

  const DEFAULT_SERVICE_AGREEMENT_ACCEPTANCE =
    "By signing below, both Parties acknowledge their understanding and acceptance of the terms and conditions of this Agreement.";

  const SERVICE_AGREEMENT_CLAUSES = [
    {
      title: "Scope of Services",
      body:
        "The Service Provider agrees to provide end-to-end hospitality staffing and recruitment solutions to the Client, including but not limited to:\n" +
        "• Sourcing, screening, and skill-vetting candidates for FOH, Culinary, Bar/Mixology, Housekeeping, and Hospitality Leadership roles.\n" +
        "• Coordinating interviews, practical trials, offer alignment, and placement of selected candidates.\n" +
        "• Ensuring a transparent, confidential, and smooth hiring process for both Parties."
    },
    {
      title: "Payment Terms",
      body: buildPaymentClauseBody("6% of the annual salary (gross annual CTC)")
    },
    {
      title: "Replacement Guarantee",
      body:
        "1. The Service Provider provides a one-time free 3-month (90-day) replacement guarantee for any placed candidate who voluntarily leaves the Client's organization within 90 calendar days of joining, provided the original placement fee was paid within the agreed 15-day payment schedule and departure is notified in writing within 7 days.\n" +
        "2. Replacement will NOT be provided if:\n" +
        "• The candidate resigns due to delayed, reduced, or unpaid salary payments (monthly salary must be credited on or before the 10th of each month).\n" +
        "• The Client unilaterally changes the agreed job role, compensation, shift terms, or work location after joining.\n" +
        "• Separation results from business closure, downsizing, or unsafe workplace conditions."
    },
    {
      title: "Responsibilities & Liabilities",
      body:
        "1. The Service Provider acts strictly as a hospitality staffing intermediary and is NOT responsible for:\n" +
        "• Internal disputes between the Client and hired staff post-hiring.\n" +
        "• Any liabilities, financial damages, theft, negligence, or losses caused by the hired candidate.\n" +
        "• Workplace conflicts, employee misconduct, payroll disputes, or statutory compliance issues after hiring.\n" +
        "2. The Client is solely responsible for final hiring decisions, background verification if required, maintaining a healthy and safe work environment, timely salary credit, and compliance with applicable Indian labor laws."
    },
    {
      title: "Confidentiality & Candidate Privacy",
      body:
        "Both Parties agree to keep commercial fee terms, candidate CVs, salary figures, and operational details strictly confidential. Candidate profiles shared by MILA Hospitality Consultant are exclusively for the Client's internal hiring evaluation and shall not be circulated to third parties."
    },
    {
      title: "Duration & Termination",
      body:
        "1. This Agreement shall remain in effect for one (1) year from the date of signing and may be renewed upon mutual written agreement.\n" +
        "2. Either Party may terminate this Agreement by providing a 15-day written notice.\n" +
        "3. Termination shall not waive payment obligations for candidates already joined, offered, or actively introduced prior to the termination date."
    }
  ];

  const SERVICE_AGREEMENT_PRESETS = [
    {
      label: "+ Bulk Pre-Opening Hiring",
      title: "Bulk Pre-Opening Brigade Mobilization",
      body: "For multi-department pre-opening mandates (10+ hires across kitchen, bar, service, and leadership), a mutually agreed mobilization retainer may apply and shall be adjusted against final joining invoices upon team onboarding."
    },
    {
      label: "+ Candidate Travel & Trials",
      title: "Outstation Candidate Travel & Food Trials",
      body: "For outstation culinary trials, mixology tastings, or senior leadership interviews requested by the Client, candidate travel, food trial ingredients, and temporary lodging (if applicable) shall be arranged or reimbursed directly by the Client."
    },
    {
      label: "+ Governing Law (Bengaluru)",
      title: "Governing Law & Jurisdiction",
      body: "This Agreement shall be governed by and construed in accordance with the laws of India. Any dispute arising hereunder shall first be resolved amicably in good faith, failing which it shall be subject to the exclusive jurisdiction of competent courts in Bengaluru, Karnataka."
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

  function compressCertImageFile(file, maxEdge, quality) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith("image/")) {
        reject(new Error("Please select an image or screenshot of your Udyam Certificate (JPG / PNG)."));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read certificate image."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Invalid certificate image."));
        img.onload = () => {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          const limit = maxEdge || 1150;
          if (w > limit || h > limit) {
            const scale = limit / Math.max(w, h);
            w = Math.max(1, Math.round(w * scale));
            h = Math.max(1, Math.round(h * scale));
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const cctx = canvas.getContext("2d");
          cctx.fillStyle = "#ffffff";
          cctx.fillRect(0, 0, w, h);
          cctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/jpeg", quality || 0.82));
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
    const paperStyle = doc.paperStyle || (isServiceAgreementDoc(doc) ? "bond" : "white");
    const isBondPaper = paperStyle === "bond";
    const isStampPaper = paperStyle === "stamp";
    const SAFE_BOTTOM = isBondPaper ? H - FOOTER_H - 56 : H - FOOTER_H - 26;

    const [logoImg, sigImg, udyamCertImg] = await Promise.all([
      loadImageSafe(biz.logoDataUrl || defaultLogoPath || "./icon-192.png"),
      loadImageSafe(biz.signatureDataUrl || ""),
      loadImageSafe(biz.udyamCertDataUrl || "")
    ]);

    const canvases = [];
    let canvas, ctx, y;

    function startNewPage(isFirst) {
      canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      ctx = canvas.getContext("2d");
      canvases.push(canvas);

      // Paper Surface: Executive Bond Paper warm parchment vs Crisp White
      ctx.fillStyle = isBondPaper ? "#fdfaf2" : "#ffffff";
      ctx.fillRect(0, 0, W, H);

      if (isBondPaper) {
        // Executive Legal Bond Paper Double-Gold Frame + Corner Accents
        ctx.strokeStyle = "#b5945b";
        ctx.lineWidth = 3;
        ctx.strokeRect(24, 24, W - 48, H - 48);
        ctx.strokeStyle = "#dfd2b9";
        ctx.lineWidth = 1.4;
        ctx.strokeRect(34, 34, W - 68, H - 68);

        // Corner ornamental gold squares
        ctx.fillStyle = "#b5945b";
        const cSz = 10;
        [
          [24, 24],
          [W - 24 - cSz, 24],
          [24, H - 24 - cSz],
          [W - 24 - cSz, H - 24 - cSz]
        ].forEach(([cx, cy]) => ctx.fillRect(cx, cy, cSz, cSz));

        // Subtle Center Crest Watermark
        if (logoImg) {
          ctx.save();
          ctx.globalAlpha = 0.045;
          const wmSize = 360;
          ctx.drawImage(logoImg, (W - wmSize) / 2, (H - wmSize) / 2 - 20, wmSize, wmSize);
          ctx.restore();
        }
      } else if (!isStampPaper || !isFirst) {
        // Top Champagne Gold Ribbon
        const grad = ctx.createLinearGradient(0, 0, W, 0);
        grad.addColorStop(0, "#7e5f2d");
        grad.addColorStop(0.5, "#d6bd96");
        grad.addColorStop(1, "#7e5f2d");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, 16);
      }

      if (!isFirst) {
        // Subtle continuation header on page 2+
        const topOffset = isBondPaper ? 68 : 54;
        ctx.textAlign = "left";
        ctx.fillStyle = "#8f6f39";
        ctx.font = "bold 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(`${getDocLabel(doc.docType)}  —  ${biz.name || "MILA Hospitality Consultant"}`, M, topOffset);
        ctx.textAlign = "right";
        ctx.fillStyle = "#766d5f";
        ctx.font = "600 15.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(`Ref: ${doc.docNumber || "—"}`, W - M, topOffset);
        ctx.strokeStyle = "#e7decb";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(M, topOffset + 14);
        ctx.lineTo(W - M, topOffset + 14);
        ctx.stroke();
        y = topOffset + 50;
      } else if (isStampPaper) {
        // Leave clean top blank margin on Page 1 for printing directly on physical ₹100 / ₹200 Non-Judicial Stamp Paper
        y = 470;
      } else {
        y = isBondPaper ? 82 : 58;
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
    const seenMeta = new Set();
    const pushMetaUnique = (line) => {
      const clean = String(line || "").trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (seenMeta.has(key)) return;
      seenMeta.add(key);
      bizMetaLines.push(clean);
    };
    if (biz.address) wrapCanvasText(ctx, biz.address, 510).forEach(pushMetaUnique);
    const contactLine = [biz.phone, biz.email].filter(Boolean).join("   |   ");
    if (contactLine) pushMetaUnique(contactLine);
    if (biz.website) pushMetaUnique(biz.website);
    const cleanGstin = String(biz.gstin || "").trim();
    const validGstin = cleanGstin && !/@|\.in\b|\.com\b|http/i.test(cleanGstin) ? cleanGstin : "";
    const cleanPan = String(biz.pan || "").trim();
    const validPan = cleanPan && !/@|\.in\b|\.com\b|http/i.test(cleanPan) ? cleanPan : "";
    const taxLine = [
      validGstin ? `GSTIN: ${validGstin}` : "",
      validPan ? `PAN: ${validPan}` : ""
    ].filter(Boolean).join("   |   ");
    if (taxLine) pushMetaUnique(taxLine);
    bizMetaLines.slice(0, 4).forEach((ln) => {
      ctx.fillText(ln, brandTextX, leftY);
      leftY += 22;
    });
    if (biz.udyamNumber) {
      ctx.fillStyle = "#7c5e2b";
      ctx.font = "bold 16.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(`MSME / Udyam Reg. No: ${biz.udyamNumber}`, brandTextX, leftY + 2);
      leftY += 24;
    }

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
      doc.jurisdiction ? ["Jurisdiction:", doc.jurisdiction] : null,
      doc.stampRef ? ["e-Stamp / Bond Ref:", doc.stampRef] : null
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
      ctx.fillText("CLIENT DETAILS", M + 22, y + 26);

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
        ctx.fillText("SERVICE / SCOPE", W - M - 22, y + 26);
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
    const hasAcceptanceNote = Boolean(doc.acceptanceNote && doc.acceptanceNote.trim());
    const sigBlockH = hasAcceptanceNote ? 248 : 200;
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
    y += 28;

    if (hasAcceptanceNote) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#171410";
      ctx.font = "bold 20px Georgia, serif";
      ctx.fillText(`${clauses.length + 1}. Acceptance & Signatures`, M, y);
      y += 26;
      ctx.fillStyle = "#413b33";
      ctx.font = "17px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      const accLines = wrapCanvasText(ctx, doc.acceptanceNote.trim(), CW);
      accLines.forEach((ln) => {
        ctx.fillText(ln, M, y);
        y += 23;
      });
      y += 16;
    }

    ctx.textAlign = "left";
    ctx.fillStyle = "#8f6f39";
    ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(`FOR ${(biz.name || "MILA HOSPITALITY CONSULTANT").toUpperCase()}`, M, y);

    const rightColStart = W / 2 + 40;
    const rightColTitle = doc.clientCompany
      ? `FOR ${String(doc.clientCompany).trim().toUpperCase().slice(0, 34)}`
      : "FOR CLIENT COMPANY";
    ctx.fillText(rightColTitle, rightColStart, y);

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
    ctx.fillText(`Name: ${biz.signatoryName || "Authorized Signatory"}`, M, lineY + 26);
    ctx.fillText(`Name: ${doc.clientName || "___________________________"}`, rightColStart, lineY + 26);

    ctx.fillStyle = "#6e6558";
    ctx.font = "16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(`Designation: ${biz.signatoryRole || "Founder"}`, M, lineY + 50);
    ctx.fillText(
      `Designation: ${doc.clientDesignation || "______________________"}`,
      rightColStart,
      lineY + 50
    );

    // ---- OPTIONAL FINAL ANNEXURE PAGE: MSME / UDYAM REGISTRATION CERTIFICATE ----
    if (udyamCertImg && doc.includeUdyamCert !== false) {
      startNewPage(false);

      ctx.textAlign = "center";
      ctx.fillStyle = "#8f6f39";
      ctx.font = "bold 26px Georgia, serif";
      ctx.fillText("ANNEXURE — MSME / UDYAM REGISTRATION CERTIFICATE", W / 2, y + 6);
      y += 32;

      ctx.fillStyle = "#5c5346";
      ctx.font = "600 17px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      const subParts = [
        biz.name || "MILA Hospitality Consultant",
        "Government of India Registered MSME",
        biz.udyamNumber ? `Udyam Reg. No: ${biz.udyamNumber}` : ""
      ].filter(Boolean);
      ctx.fillText(subParts.join("   •   "), W / 2, y);
      y += 26;

      const frameTop = y;
      const frameH = Math.max(300, SAFE_BOTTOM - frameTop - 8);
      drawRoundedRect(ctx, M, frameTop, CW, frameH, 14);
      ctx.fillStyle = "#faf7f0";
      ctx.fill();
      ctx.strokeStyle = "#d5c4a1";
      ctx.lineWidth = 2;
      ctx.stroke();

      const pad = 22;
      const availW = CW - pad * 2;
      const availH = frameH - pad * 2;
      const iw = udyamCertImg.naturalWidth || udyamCertImg.width || 1;
      const ih = udyamCertImg.naturalHeight || udyamCertImg.height || 1;
      const scale = Math.min(availW / iw, availH / ih);
      const drawW = Math.round(iw * scale);
      const drawH = Math.round(ih * scale);
      const drawX = Math.round(M + (CW - drawW) / 2);
      const drawY = Math.round(frameTop + (frameH - drawH) / 2);

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(drawX - 4, drawY - 4, drawW + 8, drawH + 8);
      ctx.drawImage(udyamCertImg, drawX, drawY, drawW, drawH);
      ctx.strokeStyle = "#e7decb";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(drawX - 4, drawY - 4, drawW + 8, drawH + 8);
    }

    // ---- DRAW FOOTER COLOPHON + PAGE NUMBERS ON EVERY PAGE ----
    const totalPages = canvases.length;
    const colophonText = [
      biz.name,
      biz.udyamNumber ? `Udyam: ${biz.udyamNumber}` : "",
      biz.email,
      biz.phone,
      biz.website
    ].filter(Boolean).join("   •   ");

    const jpegPages = canvases.map((pgCanvas, idx) => {
      const pctx = pgCanvas.getContext("2d");
      if (isBondPaper) {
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
      biz.udyamNumber ? `• MSME / Udyam Reg. No: *${biz.udyamNumber}*` : "",
      doc.clientCompany || doc.clientName ? `• Prepared For: ${client}` : "",
      doc.projectTitle ? `• Project: ${doc.projectTitle}` : "",
      `• Effective Date: ${formatDisplayDate(doc.effectiveDate)}`,
      `• Clauses Included: ${(doc.clauses || []).length} sections`,
      biz.udyamCertDataUrl && doc.includeUdyamCert !== false
        ? "• Attached: MSME / Udyam Registration Certificate (PDF Annexure)"
        : "",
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
    const isAgreementMode = opts.mode === "service_agreement";
    const DRAFT_KEY = isAgreementMode ? STORAGE_KEYS.ACTIVE_AGREEMENT_DRAFT : STORAGE_KEYS.ACTIVE_TERMS_DRAFT;
    const SINGULAR = isAgreementMode ? "Service Agreement" : "Terms & Conditions";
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

    function getScopedRecords() {
      return state.records.filter((rec) =>
        isAgreementMode ? isServiceAgreementDoc(rec) : !isServiceAgreementDoc(rec)
      );
    }

    function nextDocNumber() {
      const prefix = (state.business.invoicePrefix || "MILA").trim().toUpperCase().replace(/[^A-Z0-9/-]/g, "") || "MILA";
      const code = isAgreementMode ? "SA" : "TC";
      return `${prefix}-${code}-${new Date().getFullYear()}-${String(state.seq).padStart(3, "0")}`;
    }

    function createBlankDraft() {
      if (isAgreementMode) {
        return {
          id: null,
          recordKind: "service_agreement",
          docType: "SERVICE_AGREEMENT",
          docNumber: nextDocNumber(),
          status: "DRAFT",
          effectiveDate: todayIso(),
          jurisdiction: "Bengaluru, India",
          clientCompany: "",
          clientName: "",
          clientDesignation: "",
          clientPhone: "",
          clientEmail: "",
          clientAddress: "",
          projectTitle: "Hospitality Staffing & Recruitment Services",
          paperStyle: "bond",
          stampRef: "",
          intro: DEFAULT_SERVICE_AGREEMENT_INTRO,
          acceptanceNote: DEFAULT_SERVICE_AGREEMENT_ACCEPTANCE,
          includeUdyamCert: true,
          clauses: SERVICE_AGREEMENT_CLAUSES.map((c) => ({ id: uid(), title: c.title, body: c.body }))
        };
      }
      return {
        id: null,
        recordKind: "terms",
        docType: "TERMS_CONDITIONS",
        docNumber: nextDocNumber(),
        status: "DRAFT",
        effectiveDate: todayIso(),
        jurisdiction: "India",
        clientCompany: "",
        clientName: "",
        clientDesignation: "",
        clientPhone: "",
        clientEmail: "",
        clientAddress: "",
        projectTitle: "",
        paperStyle: "white",
        stampRef: "",
        intro: "These Terms & Conditions govern the hospitality consultancy, advisory, training, and executive recruitment engagement between MILA Hospitality Consultant and the Client named above.",
        acceptanceNote: "",
        includeUdyamCert: true,
        clauses: DEFAULT_CLAUSES.map((c) => ({ id: uid(), title: c.title, body: c.body }))
      };
    }

    function logoSrc() {
      return state.business.logoDataUrl || defaultLogoPath;
    }

    function persistDraft() {
      if (!state.draft) return;
      if (isAgreementMode) {
        try {
          window.localStorage.setItem(DRAFT_KEY, JSON.stringify(state.draft));
        } catch {
          // ignore local quota errors
        }
      } else {
        saveJson(DRAFT_KEY, state.draft);
      }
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
      if (!window.confirm(`Delete ${SINGULAR} ${recNum || ""}? This cannot be undone.`)) return false;
      state.records = state.records.filter((x) => x.id !== recId);
      saveJson(STORAGE_KEYS.TERMS_RECORDS, state.records);
      if (state.draft && state.draft.id === recId) {
        state.draft = createBlankDraft();
        persistDraft();
      }
      notify(`${SINGULAR} deleted.`);
      render();
      return true;
    }

    async function downloadPdf(doc) {
      try {
        notify(`Generating ${SINGULAR} PDF...`);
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
        notify(`Preparing ${SINGULAR} PDF to share...`);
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
          notify(`${SINGULAR} PDF shared!`);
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

      const scopedCount = getScopedRecords().length;

      const topBar = el("div", { className: "mila-inv-bar" }, [
        el("div", { className: "mila-inv-bar-top" }, [
          el("div", {}, [
            el("div", {
              className: "mila-inv-kicker",
              text: isAgreementMode
                ? "MILA Hospitality Staffing & Commercial Contracts"
                : "MILA Hospitality Legal & Agreements"
            }),
            el("h2", {
              className: "serif mila-inv-heading",
              text: isAgreementMode ? "Service Agreement PDF Studio" : "Terms & Conditions PDF Studio"
            })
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
              text: `Saved (${scopedCount})`,
              onClick: () => { state.view = "saved"; render(); }
            })
          ])
        ]),
        state.view === "sheet"
          ? el("div", { className: "mila-inv-actions" }, [
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-emerald",
                text: isAgreementMode ? "Save Agreement" : "Save Terms",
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
              (() => {
                const curStyle = (state.draft && state.draft.paperStyle) || (isAgreementMode ? "bond" : "white");
                const labelMap = {
                  bond: "Paper: Bond Paper",
                  stamp: "Paper: ₹100 Stamp Print",
                  white: "Paper: Clean White"
                };
                const nextMap = { bond: "stamp", stamp: "white", white: "bond" };
                return el("button", {
                  type: "button",
                  className: "mila-inv-btn mila-inv-btn-outline" + (curStyle !== "white" ? " is-on" : ""),
                  text: labelMap[curStyle] || "Paper: Bond Paper",
                  title: "Switch between Executive Bond Paper, Physical ₹100 Stamp Paper Print Space, and Clean White",
                  onClick: () => {
                    if (!state.draft) return;
                    state.draft.paperStyle = nextMap[curStyle] || "bond";
                    persistDraft();
                    render();
                    notify(
                      state.draft.paperStyle === "bond"
                        ? "Executive Bond Paper border & watermark enabled!"
                        : state.draft.paperStyle === "stamp"
                        ? "Physical Stamp Paper mode ON — top space reserved on Page 1 for ₹100/₹200 Stamp Paper!"
                        : "Switched to Clean White Paper."
                    );
                  }
                });
              })(),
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
                text: isAgreementMode ? "+ New Agreement" : "+ New Terms",
                onClick: () => {
                  state.draft = createBlankDraft();
                  persistDraft();
                  state.cleanPreview = false;
                  render();
                  notify(`Started new ${SINGULAR} ${state.draft.docNumber}`);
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

      const paperStyle = d.paperStyle || (isAgreementMode ? "bond" : "white");
      const paper = el("article", {
        className: "mila-pdf-paper" + (state.cleanPreview ? " preview-clean" : ""),
        style:
          paperStyle === "bond"
            ? "background:#fdfaf2;border:3px double #b5945b;box-shadow:inset 0 0 0 6px #fdfaf2, inset 0 0 0 7px #dfd2b9, 0 18px 46px rgba(0,0,0,0.22);"
            : ""
      });
      paper.appendChild(el("div", { className: "mila-pdf-ribbon" }));
      if (paperStyle === "stamp") {
        paper.appendChild(
          el("div", {
            className: "editor-only",
            style:
              "margin:14px 20px 0;padding:12px 16px;border:1.5px dashed #b5945b;border-radius:10px;background:#faf6ed;color:#7c5e2b;font-size:12px;font-weight:600;text-align:center;",
            text: "₹100 / ₹200 Stamp Paper Print Mode Active — Page 1 of the downloaded PDF leaves blank top space so it prints cleanly below your physical Government Stamp Paper header."
          })
        );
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

      const udyamCertInput = el("input", {
        type: "file", accept: "image/*", className: "hidden",
        onChange: async (e) => {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          try {
            let compressed = await compressCertImageFile(f, 1150, 0.82);
            b.udyamCertDataUrl = compressed;
            if (!saveJson(STORAGE_KEYS.BUSINESS, state.business)) {
              compressed = await compressCertImageFile(f, 820, 0.7);
              b.udyamCertDataUrl = compressed;
              saveJson(STORAGE_KEYS.BUSINESS, state.business);
            }
            d.includeUdyamCert = true;
            persistDraft();
            render();
            notify("Udyam Registration Certificate saved! It will auto-attach as the final page of every PDF.");
          } catch (err) {
            notify(err.message || "Could not load Udyam Certificate image");
          }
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
            ]),
            pInput(
              {
                className: "mila-p-meta",
                style: "font-weight:700;color:#7c5e2b;",
                placeholder: "MSME / Udyam Reg. No. (e.g., UDYAM-KA-03-XXXXXXX)"
              },
              b.udyamNumber ? `MSME / Udyam Reg. No: ${b.udyamNumber}` : "",
              (v) => {
                b.udyamNumber = v.replace(/^MSME\s*\/\s*Udyam\s*Reg\.?\s*No:?\s*/i, "").trim().toUpperCase();
                persistBusiness();
              },
              true
            )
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
            ]),
            el("div", { className: "mila-p-meta-row" }, [
              el("span", { text: "e-Stamp Ref" }),
              pInput({ className: "mila-p-meta-val", placeholder: "Optional e-Stamp / Bond No." }, d.stampRef, (v) => { d.stampRef = v; persistDraft(); }, true)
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
            el("span", {
              className: "mila-p-kicker",
              text: isAgreementMode ? "Client Details (Hotel / Café / Restaurant)" : "Client Details (Optional)"
            }),
            clientPicker
          ]),
          pInput({ className: "mila-p-client-name", placeholder: "Client Hotel / Restaurant / Company Name" }, d.clientCompany, (v) => { d.clientCompany = v; persistDraft(); }, true),
          el("div", { className: "mila-p-grid2" }, [
            pInput({ className: "mila-p-meta", placeholder: "Authorized Person Name" }, d.clientName, (v) => { d.clientName = v; persistDraft(); }, true),
            pInput({ className: "mila-p-meta", placeholder: "Designation (e.g., Founder / Director)" }, d.clientDesignation, (v) => { d.clientDesignation = v; persistDraft(); }, true)
          ]),
          pTextarea({ className: "mila-p-meta", placeholder: "Client Registered Office / Property Address" }, d.clientAddress, (v) => { d.clientAddress = v; persistDraft(); }, true),
          el("div", { className: "mila-p-grid2" }, [
            pInput({ className: "mila-p-meta", type: "tel", placeholder: "Client Phone / WhatsApp" }, d.clientPhone, (v) => { d.clientPhone = v; persistDraft(); }, true),
            pInput({ className: "mila-p-meta", type: "email", placeholder: "Client Email" }, d.clientEmail, (v) => { d.clientEmail = v; persistDraft(); }, true)
          ])
        ]),
        el("div", { className: "mila-tc-projbox" }, [
          el("div", { className: "mila-p-kicker", text: "Service / Scope" }),
          pTextarea({ className: "mila-p-proj-input", placeholder: isAgreementMode ? "e.g., Hospitality Staffing & Recruitment Services" : "e.g., Full Pre-Opening Consultancy & Staff Hiring" }, d.projectTitle, (v) => { d.projectTitle = v; persistDraft(); }, true)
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

      function applyServiceFeePreset(feeLabel) {
        const payClause = (d.clauses || []).find((c) => /payment/i.test(c.title || ""));
        if (payClause) {
          payClause.body = buildPaymentClauseBody(feeLabel);
        } else {
          d.clauses.splice(1, 0, { id: uid(), title: "Payment Terms", body: buildPaymentClauseBody(feeLabel) });
        }
        persistDraft();
        renderClauses();
        notify(`Updated service fee to ${feeLabel}`);
      }

      const activePresets = isAgreementMode
        ? SERVICE_AGREEMENT_PRESETS.concat(CLAUSE_PRESETS.slice(0, 4))
        : CLAUSE_PRESETS;

      const presetsBar = el("div", { className: "mila-p-addbar editor-only" }, [
        el("button", {
          type: "button", className: "mila-p-addbtn", text: "+ Add Custom Clause",
          onClick: () => {
            d.clauses.push({ id: uid(), title: "Additional Clause", body: "" });
            persistDraft();
            renderClauses();
          }
        }),
        isAgreementMode
          ? el("div", { className: "mila-p-presets", style: "margin-bottom:6px;" }, [
              el("button", {
                type: "button", className: "mila-p-preset", text: "Fee: 6% Annual Salary",
                onClick: () => applyServiceFeePreset("6% of the annual salary (gross annual CTC)")
              }),
              el("button", {
                type: "button", className: "mila-p-preset", text: "Fee: 8.33% (1 Month Salary)",
                onClick: () => applyServiceFeePreset("8.33% of the annual salary (equivalent to 1 month's gross CTC)")
              }),
              el("button", {
                type: "button", className: "mila-p-preset", text: "Fee: 10% Executive Search",
                onClick: () => applyServiceFeePreset("10% of the annual salary (gross annual CTC)")
              }),
              el("button", {
                type: "button", className: "mila-p-preset", text: "Reset Standard Agreement",
                onClick: () => {
                  d.intro = DEFAULT_SERVICE_AGREEMENT_INTRO;
                  d.acceptanceNote = DEFAULT_SERVICE_AGREEMENT_ACCEPTANCE;
                  d.clauses = SERVICE_AGREEMENT_CLAUSES.map((c) => ({ id: uid(), title: c.title, body: c.body }));
                  persistDraft();
                  render();
                  notify("Loaded standard MILA Service Agreement format.");
                }
              })
            ])
          : null,
        el("div", { className: "mila-p-presets" }, activePresets.map((pr) =>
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

      // Acceptance Note (Shown cleanly above Signatures for Service Agreements)
      const acceptanceBlock = isAgreementMode || (d.acceptanceNote && d.acceptanceNote.trim())
        ? el("div", { className: "mila-tc-clause", style: "margin-top:10px;border-bottom:none;padding-bottom:4px;" }, [
            el("div", { className: "mila-tc-clause-head" }, [
              el("span", { className: "mila-tc-clause-num", text: `${(d.clauses || []).length + 1}.` }),
              el("div", { className: "mila-tc-clause-title", style: "font-weight:700;", text: "Acceptance & Signatures" })
            ]),
            pTextarea(
              { className: "mila-tc-clause-body", placeholder: "By signing below, both Parties acknowledge their understanding and acceptance of the terms of this Agreement." },
              d.acceptanceNote || DEFAULT_SERVICE_AGREEMENT_ACCEPTANCE,
              (v) => { d.acceptanceNote = v; persistDraft(); },
              false
            )
          ])
        : null;

      function openSignatureCreator() {
        if (window.MilaSignatureStudio && typeof window.MilaSignatureStudio.open === "function") {
          window.MilaSignatureStudio.open({
            initialName: b.signatoryName || "",
            currentDataUrl: b.signatureDataUrl || "",
            onSave: (dataUrl, typedName) => {
              b.signatureDataUrl = dataUrl;
              if (typedName && (!b.signatoryName || /^authorized signatory$/i.test(b.signatoryName.trim()))) {
                b.signatoryName = typedName;
              }
              persistBusiness();
              render();
              notify("Signature saved! Applied to all Invoices, Quotations & Agreements.");
            },
            onRemove: () => {
              b.signatureDataUrl = "";
              persistBusiness();
              render();
              notify("Signature removed.");
            }
          });
        } else {
          sigInput.click();
        }
      }

      // Dual Signature Block
      const dualSig = el("div", { className: "mila-tc-sigs" }, [
        el("div", { className: "mila-tc-sigcol" }, [
          el("div", { className: "mila-p-kicker", text: `For ${b.name || "MILA Hospitality Consultant"}` }),
          sigInput,
          el("button", {
            type: "button",
            className: "mila-p-sigbtn" + (b.signatureDataUrl ? "" : " editor-only"),
            onClick: () => { if (!state.cleanPreview) openSignatureCreator(); }
          }, b.signatureDataUrl ? [el("img", { src: b.signatureDataUrl, alt: "Signature" })] : [el("span", { text: "+ Tap to Create or Upload Signature" })]),
          b.signatureDataUrl
            ? el("div", { className: "editor-only", style: "display:flex;gap:6px;flex-wrap:wrap;" }, [
                el("button", { type: "button", className: "mila-p-preset", text: "Edit / Redraw", onClick: () => openSignatureCreator() }),
                el("button", { type: "button", className: "mila-p-preset", text: "Remove", onClick: () => { b.signatureDataUrl = ""; persistBusiness(); render(); } })
              ])
            : null,
          el("div", { className: "mila-tc-sigline" }, [
            pInput({ className: "mila-tc-signame", placeholder: "Name (e.g., Founder / Authorized Signatory)" }, b.signatoryName, (v) => { b.signatoryName = v; persistBusiness(); }, false),
            pInput({ className: "mila-tc-sigrole", placeholder: "Designation (e.g., Founder — MILA Hospitality Consultant)" }, b.signatoryRole, (v) => { b.signatoryRole = v; persistBusiness(); }, true)
          ])
        ]),
        el("div", { className: "mila-tc-sigcol" }, [
          el("div", { className: "mila-p-kicker", text: d.clientCompany ? `For ${d.clientCompany}` : "For Client Company" }),
          el("div", { className: "mila-tc-clientsigspace" }),
          el("div", { className: "mila-tc-sigline" }, [
            el("div", { className: "mila-tc-signame-static", text: `Name: ${d.clientName || "______________________"}` }),
            el("div", { className: "mila-tc-sigrole-static", text: `Designation: ${d.clientDesignation || "________________"}` })
          ])
        ])
      ]);

      const hasUdyamCert = Boolean(b.udyamCertDataUrl);
      const includeUdyamCert = d.includeUdyamCert !== false;

      const udyamAnnexureBlock = el(
        "div",
        {
          className:
            "mila-tc-udyam-box" + (!hasUdyamCert || !includeUdyamCert ? " editor-only" : ""),
          style:
            "margin-top:20px;padding:16px 18px;border:1.5px solid #dfd2b9;border-radius:12px;background:#faf7f0;"
        },
        [
          udyamCertInput,
          el(
            "div",
            {
              style:
                "display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;"
            },
            [
              el("div", {}, [
                el("div", {
                  className: "mila-p-kicker",
                  text: "ANNEXURE — MSME / UDYAM REGISTRATION CERTIFICATE"
                }),
                el("div", {
                  style: "font-size:12.5px;color:#5c5346;margin-top:2px;",
                  text: b.udyamNumber
                    ? `Government of India Registered MSME  •  Udyam Reg. No: ${b.udyamNumber}`
                    : "Government of India Registered MSME Enterprise (enter your Udyam Reg. No. above)"
                })
              ]),
              el(
                "div",
                {
                  className: "editor-only",
                  style: "display:flex;flex-wrap:wrap;align-items:center;gap:8px;"
                },
                [
                  hasUdyamCert
                    ? el(
                        "label",
                        {
                          style:
                            "display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#413b33;cursor:pointer;"
                        },
                        [
                          el("input", {
                            type: "checkbox",
                            checked: includeUdyamCert,
                            onChange: (e) => {
                              d.includeUdyamCert = Boolean(e.target.checked);
                              persistDraft();
                              render();
                            }
                          }),
                          "Attach to PDF"
                        ]
                      )
                    : null,
                  el("button", {
                    type: "button",
                    className: "mila-p-addbtn",
                    text: hasUdyamCert ? "Change Certificate" : "+ Upload Udyam Certificate Photo / Screenshot",
                    onClick: () => udyamCertInput.click()
                  }),
                  hasUdyamCert
                    ? el("button", {
                        type: "button",
                        className: "mila-p-preset",
                        text: "Remove",
                        onClick: () => {
                          b.udyamCertDataUrl = "";
                          persistBusiness();
                          render();
                          notify("Udyam Certificate removed.");
                        }
                      })
                    : null
                ]
              )
            ]
          ),
          hasUdyamCert
            ? el("div", { style: "text-align:center;" }, [
                el("img", {
                  src: b.udyamCertDataUrl,
                  alt: "MILA Hospitality Consultant MSME Udyam Registration Certificate",
                  style:
                    "max-width:100%;max-height:460px;object-fit:contain;border-radius:8px;border:1px solid #e7decb;background:#ffffff;padding:4px;"
                }),
                el("div", {
                  className: "editor-only",
                  style: "font-size:11.5px;color:#7c5e2b;margin-top:6px;font-weight:600;",
                  text: includeUdyamCert
                    ? "Auto-included as the final A4 Annexure page whenever you Download or Share this PDF."
                    : "Unchecked — will NOT be attached to this PDF until re-checked."
                })
              ])
            : el("div", {
                className: "editor-only",
                style: "font-size:12.5px;color:#6e6558;line-height:1.5;",
                text: "Upload a clear photo or screenshot of your MSME / Udyam Registration Certificate once. It saves to your MILA Cloud Vault and automatically attaches as the final page of every Service Agreement PDF you send to clients."
              })
        ]
      );

      const colophon = el("div", {
        className: "mila-p-colophon",
        text: [
          b.name,
          b.udyamNumber ? `MSME / Udyam: ${b.udyamNumber}` : "",
          b.email,
          b.phone,
          b.website
        ].filter(Boolean).join("  •  ")
      });

      const inner = el("div", { className: "mila-pdf-inner" }, [
        docTitleBanner,
        header,
        clientCard,
        introBox,
        clausesHost,
        presetsBar,
        acceptanceBlock,
        dualSig,
        udyamAnnexureBlock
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
          placeholder: isAgreementMode
            ? "Search saved Service Agreements by client, hotel, or ref #..."
            : "Search saved Terms & Conditions by client, project, or ref #...",
          onInput: (e) => { state.searchQuery = e.target.value; drawList(); }
        })
      );
      wrap.appendChild(listHost);

      function drawList() {
        clearNode(listHost);
        const q = state.searchQuery.trim().toLowerCase();
        const filtered = getScopedRecords().filter((rec) => {
          if (!q) return true;
          return [rec.docNumber, rec.clientCompany, rec.clientName, rec.projectTitle, getDocLabel(rec.docType)].join(" ").toLowerCase().includes(q);
        });

        if (!filtered.length) {
          listHost.appendChild(
            el("div", { className: "mila-inv-empty" }, [
              el("h3", { className: "serif", text: isAgreementMode ? "No Saved Service Agreements Yet" : "No Saved Terms & Conditions Yet" }),
              el("p", {
                text: isAgreementMode
                  ? "Customize your MILA Service Agreement on the Editable PDF tab and tap Save Agreement — every saved agreement syncs to cloud so you can edit, download PDF, or share anytime."
                  : "Customize your MILA Terms & Conditions on the Editable PDF tab and tap Save Terms — every saved document stays here to edit, delete, download, or share anytime."
              }),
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

    const active = loadJson(DRAFT_KEY, null);
    const matchesMode = active && Array.isArray(active.clauses) && active.clauses.length &&
      (isAgreementMode ? isServiceAgreementDoc(active) : !isServiceAgreementDoc(active));
    state.draft = matchesMode ? active : createBlankDraft();
    render();
  }

  window.MilaTermsStudio = {
    render: createTermsStudioController,
    generateTermsPdfBlob
  };
})();
