(() => {
  "use strict";

  const STORAGE_KEYS = {
    BUSINESS: "mila_invoice_business_v1",
    RECORDS: "mila_transformation_proposals_v1",
    ACTIVE_ID: "mila_transformation_proposal_active_id_v1"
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
    signatoryRole: "MILA Hospitality Consultant",
    logoDataUrl: "",
    signatureDataUrl: "",
    sealDataUrl: ""
  };

  const DEFAULT_ACCEPTANCE_NOTE =
    "We have reviewed and approved the above Proposal, Scope of Work, and Deliverables. Please proceed to share the commercial quotation.";

  function uid(prefix) {
    return (prefix || "tp") + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch {
      return false;
    }
  }

  function loadBusiness() {
    return Object.assign({}, DEFAULT_BUSINESS, loadJson(STORAGE_KEYS.BUSINESS, {}));
  }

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
        else if (k === "type" || k === "value" || k === "placeholder" || k === "checked" || k === "disabled" || k === "rows" || k === "min" || k === "max" || k === "step") {
          node[k] = v;
        } else {
          node.setAttribute(k, String(v));
        }
      });
    }
    if (children !== undefined && children !== null) {
      const append = (c) => {
        if (c === null || c === undefined || c === false) return;
        if (Array.isArray(c)) c.forEach(append);
        else if (typeof c === "string" || typeof c === "number") node.appendChild(document.createTextNode(String(c)));
        else node.appendChild(c);
      };
      append(children);
    }
    return node;
  }

  function clearNode(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }

  function autoGrow(ta) {
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.max(24, ta.scrollHeight) + "px";
  }

  function sanitizeFilename(name) {
    return String(name || "Transformation_Proposal")
      .replace(/[^a-zA-Z0-9_\- ]+/g, "")
      .trim()
      .replace(/\s+/g, "_")
      .slice(0, 80) || "Transformation_Proposal";
  }

  function isValidHex(str) {
    return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(String(str || "").trim());
  }

  function formatDisplayDate(iso) {
    if (!iso) return "";
    const parts = String(iso).split("-");
    if (parts.length !== 3) return iso;
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const m = months[Number(parts[1]) - 1];
    return m ? `${parts[2]} ${m} ${parts[0]}` : iso;
  }

  function loadImageSafe(src) {
    return new Promise((resolve) => {
      if (!src) { resolve(null); return; }
      const img = new Image();
      img.crossOrigin = "anonymous";
      const timer = setTimeout(() => resolve(null), 4000);
      img.onload = () => { clearTimeout(timer); resolve(img); };
      img.onerror = () => { clearTimeout(timer); resolve(null); };
      img.src = src;
    });
  }

  // Parse lightweight **bold** and *italic* runs
  function parseInlineRuns(text) {
    const src = String(text || "");
    const runs = [];
    const re = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
    let last = 0;
    let match;
    while ((match = re.exec(src)) !== null) {
      if (match.index > last) {
        runs.push({ text: src.slice(last, match.index), bold: false, italic: false });
      }
      const token = match[0];
      if (token.startsWith("**")) {
        runs.push({ text: token.slice(2, -2), bold: true, italic: false });
      } else {
        runs.push({ text: token.slice(1, -1), bold: false, italic: true });
      }
      last = match.index + token.length;
    }
    if (last < src.length) {
      runs.push({ text: src.slice(last), bold: false, italic: false });
    }
    return runs.length ? runs : [{ text: "", bold: false, italic: false }];
  }

  function stripMarkup(text) {
    return String(text || "")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/\*([^*]+)\*/g, "$1");
  }

  function getSol55Template() {
    if (window.MILA_SOL55_PROPOSAL_TEMPLATE) {
      return clone(window.MILA_SOL55_PROPOSAL_TEMPLATE);
    }
    return {
      id: "sol55_transformation_proposal_v1",
      slug: "SOL55_Transformation_Proposal_-_MILA_Hospitality_Consultant",
      proposalNumber: "MILA-PR-2027-055",
      clientName: "SOL55 Community Bar, Koramangala",
      clientContact: "Management Team",
      clientAddress: "749, 10th Main Road, 80 Feet Road, 4th Block, Koramangala, Bengaluru 560034",
      clientPhone: "",
      clientEmail: "",
      engagementLabel: "6-Month Transformation Engagement",
      title: "SOL55 Community Bar, Koramangala — Transformation Proposal",
      dateText: "Jan 2, 2027",
      validUntil: "2027-01-31",
      author: "Chef Seemanta Baruah ( Sam )",
      subtitle: "Prepared by MILA Hospitality Consultant for the management of SOL55 Community Bar.",
      status: "READY",
      acceptanceNote: DEFAULT_ACCEPTANCE_NOTE,
      acceptName: "",
      acceptDesignation: "",
      acceptDate: "",
      updatedAt: new Date().toISOString(),
      blocks: []
    };
  }

  function createBlankProposal() {
    const today = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    return {
      id: uid("tp"),
      slug: "MILA_Hospitality_Proposal",
      proposalNumber: "MILA-PR-2027-" + String(Math.floor(100 + Math.random() * 899)),
      clientName: "New Client Venue",
      clientContact: "Management Team",
      clientAddress: "",
      clientPhone: "",
      clientEmail: "",
      engagementLabel: "Hospitality Transformation Engagement",
      title: "Hospitality Venue — Transformation Proposal",
      dateText: today,
      validUntil: "",
      author: "Chef Seemanta Baruah ( Sam )",
      subtitle: "Prepared by MILA Hospitality Consultant for client management.",
      status: "DRAFT",
      acceptanceNote: DEFAULT_ACCEPTANCE_NOTE,
      acceptName: "",
      acceptDesignation: "",
      acceptDate: "",
      updatedAt: new Date().toISOString(),
      blocks: [
        { id: uid("b"), type: "h2", text: "Executive summary" },
        { id: uid("b"), type: "p", text: "Add your executive overview and key transformation recommendation here." },
        { id: uid("b"), type: "h3", text: "What changes" },
        { id: uid("b"), type: "bullets", items: ["**Story:** Define the new positioning and guest promise.", "**Food & Drinks:** Outline the focused menu and beverage strategy."] },
        { id: uid("b"), type: "h2", text: "Scope and deliverables" },
        { id: uid("b"), type: "table", columns: ["Workstream", "Deliverables"], colWidths: [30, 70], rows: [["Audit", "Site walk-through, menu and pricing review, zone plan"]] }
      ]
    };
  }

  // ---- Pure-JS Multi-Page A4 PDF Builder (JPEG-in-PDF, crisp 150 DPI) ----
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

    const xrefOffset = offset;
    pushStr(`xref\n0 ${offsets.length}\n`);
    pushStr("0000000000 65535 f \n");
    for (let i = 1; i < offsets.length; i += 1) {
      pushStr(String(offsets[i]).padStart(10, "0") + " 00000 n \n");
    }
    pushStr(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);
    return new Blob(chunks, { type: "application/pdf" });
  }

  function dataUrlToUint8Array(dataUrl) {
    const base64 = dataUrl.split(",")[1] || "";
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function wrapRichRuns(ctx, text, maxWidth, fontSize, fontFamily) {
    const paragraphs = String(text || "").split(/\r?\n/);
    const allLines = [];

    function setFont(bold, italic) {
      const style = italic ? "italic " : "";
      const weight = bold ? "700 " : "400 ";
      ctx.font = `${style}${weight}${fontSize}px ${fontFamily}`;
    }

    paragraphs.forEach((para) => {
      const runs = parseInlineRuns(para);
      const tokens = [];
      runs.forEach((run) => {
        const parts = run.text.split(/(\s+)/);
        parts.forEach((part) => {
          if (!part) return;
          tokens.push({ text: part, bold: run.bold, italic: run.italic, isSpace: /^\s+$/.test(part) });
        });
      });

      let currentLine = [];
      let currentWidth = 0;

      tokens.forEach((tok) => {
        setFont(tok.bold, tok.italic);
        const w = ctx.measureText(tok.text).width;
        if (tok.isSpace && currentLine.length === 0) return;
        if (!tok.isSpace && currentWidth + w > maxWidth && currentLine.length > 0) {
          while (currentLine.length && currentLine[currentLine.length - 1].isSpace) currentLine.pop();
          allLines.push(currentLine);
          currentLine = [tok];
          currentWidth = w;
        } else {
          currentLine.push(tok);
          currentWidth += w;
        }
      });

      while (currentLine.length && currentLine[currentLine.length - 1].isSpace) currentLine.pop();
      if (currentLine.length || paragraphs.length > 1) allLines.push(currentLine);
    });

    return allLines;
  }

  function drawRichLines(ctx, lines, x, startY, lineHeight, fontSize, fontFamily, color) {
    ctx.fillStyle = color || "#2c261f";
    ctx.textBaseline = "top";
    lines.forEach((tokens, idx) => {
      let cx = x;
      const cy = startY + idx * lineHeight;
      tokens.forEach((tok) => {
        const style = tok.italic ? "italic " : "";
        const weight = tok.bold ? "700 " : "400 ";
        ctx.font = `${style}${weight}${fontSize}px ${fontFamily}`;
        ctx.fillText(tok.text, cx, cy);
        cx += ctx.measureText(tok.text).width;
      });
    });
  }

  function drawGanttCanvas(ctx, block, x, y, width) {
    const titleH = 26;
    const subH = 20;
    const headerH = 30;
    const rowH = 34;
    const rows = Array.isArray(block.rows) ? block.rows : [];
    const totalH = titleH + subH + 24 + headerH + rows.length * rowH + 20;

    // Cream card frame matching MILA theme
    roundRectPath(ctx, x, y, width, totalH, 12);
    ctx.fillStyle = "#faf7f0";
    ctx.fill();
    ctx.strokeStyle = "#e7decb";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const ix = x + 22;
    const iw = width - 44;
    let iy = y + 18;

    const months = Array.isArray(block.months) && block.months.length ? block.months : ["Month 1", "Month 2", "Month 3", "Month 4", "Month 5", "Month 6"];
    const totalWeeks = Math.max(4, Number(block.totalWeeks) || 26);

    const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
    const SERIF = "Georgia, 'Times New Roman', serif";
    ctx.textBaseline = "top";

    ctx.fillStyle = "#171410";
    ctx.font = `700 20px ${SERIF}`;
    ctx.fillText(block.title || "Engagement Timeline", ix, iy, iw);

    ctx.fillStyle = "#6e6558";
    ctx.font = `400 15px ${SANS}`;
    ctx.fillText(block.subtitle || "", ix, iy + titleH + 2, iw);

    const chartTop = iy + titleH + subH + 10;
    const labelW = Math.round(iw * 0.34);
    const gridX = ix + labelW;
    const gridW = iw - labelW - 10;
    const colW = gridW / months.length;

    ctx.fillStyle = "#8f6f39";
    ctx.font = `700 13.5px ${SANS}`;
    months.forEach((m, i) => {
      const mx = gridX + i * colW + colW / 2;
      ctx.textAlign = "center";
      ctx.fillText(m.toUpperCase(), mx, chartTop + 4);
    });
    ctx.textAlign = "left";

    const barsTop = chartTop + headerH;
    const barsBottom = barsTop + rows.length * rowH;

    ctx.strokeStyle = "#c9ac78";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(gridX, barsTop);
    ctx.lineTo(gridX + gridW, barsTop);
    ctx.stroke();

    ctx.strokeStyle = "#e7decb";
    ctx.lineWidth = 1.1;
    for (let i = 0; i <= months.length; i += 1) {
      const gx = gridX + i * colW;
      ctx.beginPath();
      ctx.moveTo(gx, barsTop);
      ctx.lineTo(gx, barsBottom);
      ctx.stroke();
    }

    const milestone = rows.find((r) => r.isMilestone);
    if (milestone) {
      const mx = gridX + ((Number(milestone.startWeek) - 0.5) / totalWeeks) * gridW;
      const my = barsTop + rows.indexOf(milestone) * rowH + rowH / 2;
      ctx.save();
      ctx.strokeStyle = "#b5945b";
      ctx.lineWidth = 1.9;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx, barsBottom);
      ctx.stroke();
      ctx.restore();
    }

    rows.forEach((row, idx) => {
      const ry = barsTop + idx * rowH;
      const midY = ry + rowH / 2;

      ctx.fillStyle = row.isMilestone ? "#171410" : "#3a332b";
      ctx.font = `${row.isMilestone ? "700" : "500"} 15.5px ${SANS}`;
      ctx.textBaseline = "middle";
      ctx.fillText(row.label || "", ix, midY, labelW - 14);

      if (row.isMilestone) {
        const mx = gridX + ((Number(row.startWeek) - 0.5) / totalWeeks) * gridW;
        ctx.fillStyle = "#171511";
        ctx.strokeStyle = "#c9ac78";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mx, midY - 12);
        ctx.lineTo(mx + 12, midY);
        ctx.lineTo(mx, midY + 12);
        ctx.lineTo(mx - 12, midY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (row.note) {
          ctx.fillStyle = "#8f6f39";
          ctx.font = `700 14px ${SANS}`;
          ctx.fillText(row.note, mx + 20, midY);
        }
      } else {
        const s = Math.max(0, Number(row.startWeek) - 0.8);
        const e = Math.min(totalWeeks, Number(row.endWeek));
        const bx = gridX + (s / totalWeeks) * gridW;
        const bw = Math.max(24, ((e - s) / totalWeeks) * gridW);
        const bh = 20;
        const grad = ctx.createLinearGradient(bx, midY, bx + bw, midY);
        grad.addColorStop(0, "#ad884b");
        grad.addColorStop(1, "#e6cea0");
        roundRectPath(ctx, bx, midY - bh / 2, bw, bh, 10);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = "#8f6f39";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        if (row.note) {
          ctx.fillStyle = "#5b5449";
          ctx.font = `500 13.5px ${SANS}`;
          const noteW = ctx.measureText(row.note).width;
          if (bx + bw + 10 + noteW <= gridX + gridW + 8) {
            ctx.fillText(row.note, bx + bw + 10, midY);
          } else {
            ctx.fillText(row.note, Math.max(gridX + 4, bx - noteW - 10), midY);
          }
        }
      }
    });

    ctx.textBaseline = "top";
    return totalH;
  }

  async function generateTransformationPdfBlob(doc, defaultLogoPath) {
    const biz = loadBusiness();
    const [logoImg, sigImg, sealImg] = await Promise.all([
      loadImageSafe(biz.logoDataUrl || defaultLogoPath || "./icon-192.png"),
      loadImageSafe(biz.signatureDataUrl || ""),
      loadImageSafe(biz.sealDataUrl || "")
    ]);

    // A4 150-DPI MILA Luxury Bond Paper Layout (1240 x 1754)
    const W = 1240;
    const H = 1754;
    const M = 76;
    const CW = W - M * 2;
    const BOTTOM = H - 96;
    const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
    const SERIF = "Georgia, 'Times New Roman', serif";

    const canvases = [];
    let canvas = null;
    let ctx = null;
    let y = M;

    function drawTopRibbon() {
      const grad = ctx.createLinearGradient(0, 0, W, 0);
      grad.addColorStop(0, "#171511");
      grad.addColorStop(0.32, "#8f6f39");
      grad.addColorStop(0.55, "#e6cfa0");
      grad.addColorStop(0.8, "#8f6f39");
      grad.addColorStop(1, "#171511");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, 12);
    }

    function newPage(isContinuation) {
      canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);
      // Subtle luxury border frame
      ctx.strokeStyle = "#ece3d2";
      ctx.lineWidth = 2;
      ctx.strokeRect(26, 26, W - 52, H - 52);
      drawTopRibbon();
      canvases.push(canvas);
      y = 66;
      if (isContinuation) {
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#8f6f39";
        ctx.font = `700 13.5px ${SANS}`;
        ctx.textAlign = "left";
        ctx.fillText((biz.name || "MILA HOSPITALITY CONSULTANT").toUpperCase(), M, y);
        ctx.fillStyle = "#766d5f";
        ctx.font = `500 13.5px ${SANS}`;
        ctx.textAlign = "right";
        ctx.fillText([doc.proposalNumber, doc.clientName].filter(Boolean).join("  •  "), W - M, y);
        ctx.textAlign = "left";
        ctx.strokeStyle = "#e7decb";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(M, y + 18);
        ctx.lineTo(W - M, y + 18);
        ctx.stroke();
        ctx.textBaseline = "top";
        y += 40;
      }
    }

    function ensureSpace(needed) {
      if (y + needed > BOTTOM) newPage(true);
    }

    // ---- PAGE 1: OFFICIAL MILA LETTERHEAD ----
    newPage(false);

    let brandTextX = M;
    if (logoImg) {
      ctx.save();
      roundRectPath(ctx, M, y, 100, 100, 16);
      ctx.fillStyle = "#141816";
      ctx.fill();
      ctx.clip();
      ctx.drawImage(logoImg, M, y, 100, 100);
      ctx.restore();
      ctx.strokeStyle = "#c9ac78";
      ctx.lineWidth = 2.4;
      roundRectPath(ctx, M, y, 100, 100, 16);
      ctx.stroke();
      brandTextX = M + 120;
    }

    let leftY = y + 6;
    ctx.textBaseline = "top";
    ctx.fillStyle = "#171410";
    ctx.font = `700 30px ${SERIF}`;
    ctx.fillText(biz.name || "MILA Hospitality Consultant", brandTextX, leftY);
    leftY += 35;

    if (biz.tagline) {
      ctx.fillStyle = "#8f6f39";
      ctx.font = `700 13.5px ${SANS}`;
      ctx.fillText(biz.tagline.toUpperCase(), brandTextX, leftY);
      leftY += 22;
    }

    ctx.fillStyle = "#4e473e";
    ctx.font = `400 16px ${SANS}`;
    const metaLines = [];
    if (biz.address) metaLines.push(biz.address);
    const contactLine = [biz.phone, biz.email].filter(Boolean).join("   |   ");
    if (contactLine) metaLines.push(contactLine);
    if (biz.website) metaLines.push(biz.website);
    if (biz.udyamNumber) metaLines.push(`MSME / Udyam Reg. No: ${biz.udyamNumber}`);
    metaLines.slice(0, 4).forEach((ln) => {
      ctx.fillText(ln, brandTextX, leftY);
      leftY += 21;
    });

    // Right side status pill & proposal meta
    const rightX = W - M;
    ctx.textAlign = "right";
    const statusText = String(doc.status || "READY").toUpperCase();
    ctx.font = `700 13px ${SANS}`;
    const pillW = ctx.measureText(statusText).width + 26;
    roundRectPath(ctx, rightX - pillW, y, pillW, 26, 13);
    ctx.fillStyle = "#faf6ed";
    ctx.fill();
    ctx.strokeStyle = "#d5c4a1";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = "#7c5e2b";
    ctx.textBaseline = "middle";
    ctx.fillText(statusText, rightX - 13, y + 13);

    ctx.textBaseline = "top";
    ctx.fillStyle = "#171410";
    ctx.font = `700 22px ${SERIF}`;
    ctx.fillText("PROPOSAL", rightX, y + 36);

    ctx.font = `500 15px ${SANS}`;
    ctx.fillStyle = "#5b5449";
    let ry = y + 66;
    if (doc.proposalNumber) { ctx.fillText(`Proposal No: ${doc.proposalNumber}`, rightX, ry); ry += 21; }
    if (doc.dateText) { ctx.fillText(`Date: ${doc.dateText}`, rightX, ry); ry += 21; }
    if (doc.author) { ctx.fillText(`Prepared By: ${doc.author}`, rightX, ry); ry += 21; }
    ctx.textAlign = "left";

    y = Math.max(leftY, ry, y + 110) + 16;

    // Gold double divider
    ctx.strokeStyle = "#c9ac78";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(M, y);
    ctx.lineTo(W - M, y);
    ctx.stroke();
    ctx.strokeStyle = "#efe6d5";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(M, y + 5);
    ctx.lineTo(W - M, y + 5);
    ctx.stroke();
    y += 24;

    // Cream Prepared For / Engagement Proposal Summary Card
    const cardH = 128;
    const leftW = Math.round(CW * 0.58);
    roundRectPath(ctx, M, y, leftW - 14, cardH, 12);
    ctx.fillStyle = "#faf7f0";
    ctx.fill();
    ctx.strokeStyle = "#e7decb";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = "#8f6f39";
    ctx.font = `700 13px ${SANS}`;
    ctx.fillText("PREPARED FOR", M + 20, y + 16);
    ctx.fillStyle = "#171410";
    ctx.font = `700 22px ${SERIF}`;
    ctx.fillText(doc.clientName || "Client Organization", M + 20, y + 36, leftW - 50);
    ctx.fillStyle = "#5b5449";
    ctx.font = `400 15px ${SANS}`;
    let cy = y + 66;
    if (doc.clientContact) { ctx.fillText(doc.clientContact, M + 20, cy, leftW - 50); cy += 20; }
    if (doc.clientAddress) {
      wrapRichRuns(ctx, doc.clientAddress, leftW - 50, 14.5, SANS).slice(0, 2).forEach((ln) => {
        drawRichLines(ctx, [ln], M + 20, cy, 19, 14.5, SANS, "#6e6558");
        cy += 19;
      });
    }

    const rBoxX = M + leftW;
    const rBoxW = CW - leftW;
    roundRectPath(ctx, rBoxX, y, rBoxW, cardH, 12);
    ctx.fillStyle = "#faf7f0";
    ctx.fill();
    ctx.strokeStyle = "#e7decb";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "#b5945b";
    ctx.fillRect(rBoxX, y + 16, 4.5, cardH - 32);

    ctx.fillStyle = "#8f6f39";
    ctx.font = `700 13px ${SANS}`;
    ctx.fillText("ENGAGEMENT PROPOSAL", rBoxX + 20, y + 16);
    ctx.fillStyle = "#171410";
    ctx.font = `700 19.5px ${SERIF}`;
    const engLines = wrapRichRuns(ctx, doc.engagementLabel || "Transformation Proposal", rBoxW - 36, 19.5, SERIF).slice(0, 2);
    drawRichLines(ctx, engLines, rBoxX + 20, y + 40, 25, 19.5, SERIF, "#171410");
    ctx.fillStyle = "#6e6558";
    ctx.font = `400 14.5px ${SANS}`;
    const validStr = doc.validUntil ? `Scope & Deliverables  •  Valid until ${formatDisplayDate(doc.validUntil)}` : "Scope of Work & Deliverables Only";
    ctx.fillText(validStr, rBoxX + 20, y + 98, rBoxW - 36);

    y += cardH + 26;

    // Document Title Headline + Gold underline
    const titleLines = wrapRichRuns(ctx, doc.title || "Transformation Proposal", CW, 34, SERIF);
    drawRichLines(ctx, titleLines, M, y, 42, 34, SERIF, "#171410");
    y += titleLines.length * 42 + 8;
    ctx.fillStyle = "#b5945b";
    ctx.fillRect(M, y, 88, 4);
    y += 16;

    if (String(doc.subtitle || "").trim()) {
      const subLines = wrapRichRuns(ctx, doc.subtitle, CW, 17.5, SANS);
      drawRichLines(ctx, subLines, M, y, 25, 17.5, SANS, "#5b5449");
      y += subLines.length * 25 + 16;
    }

    // ---- RENDER ALL BLOCKS ----
    const blocks = Array.isArray(doc.blocks) ? doc.blocks : [];
    blocks.forEach((b) => {
      if (!b || !b.type) return;

      if (b.type === "h2") {
        ensureSpace(110);
        y += 18;
        const lines = wrapRichRuns(ctx, b.text || "", CW, 27, SERIF);
        drawRichLines(ctx, lines, M, y, 35, 27, SERIF, "#171410");
        y += lines.length * 35 + 4;
        ctx.fillStyle = "#c9ac78";
        ctx.fillRect(M, y, CW, 1.8);
        y += 12;
      } else if (b.type === "h3") {
        ensureSpace(76);
        y += 10;
        const lines = wrapRichRuns(ctx, `**${stripMarkup(b.text || "")}**`, CW, 19.5, SANS);
        drawRichLines(ctx, lines, M, y, 28, 19.5, SANS, "#8f6f39");
        y += lines.length * 28 + 6;
      } else if (b.type === "p") {
        const lines = wrapRichRuns(ctx, b.text || "", CW, 18.5, SANS);
        let idx = 0;
        while (idx < lines.length) {
          const avail = Math.floor((BOTTOM - y) / 27);
          if (avail <= 0) { newPage(true); continue; }
          const chunk = lines.slice(idx, idx + Math.max(1, avail));
          drawRichLines(ctx, chunk, M, y, 27, 18.5, SANS, "#2f2922");
          y += chunk.length * 27;
          idx += chunk.length;
          if (idx < lines.length) newPage(true);
        }
        y += 12;
      } else if (b.type === "bullets" || b.type === "numbered") {
        const items = Array.isArray(b.items) ? b.items : [];
        items.forEach((item, i) => {
          const marker = b.type === "numbered" ? `${i + 1}.` : "•";
          const indent = 32;
          const lines = wrapRichRuns(ctx, item, CW - indent, 18.5, SANS);
          const needed = Math.max(27, lines.length * 26.5 + 7);
          if (needed <= BOTTOM - M) ensureSpace(needed);
          ctx.fillStyle = "#8f6f39";
          ctx.font = `700 18.5px ${SANS}`;
          ctx.textBaseline = "top";
          ctx.fillText(marker, M + (b.type === "numbered" ? 2 : 8), y);
          drawRichLines(ctx, lines, M + indent, y, 26.5, 18.5, SANS, "#2f2922");
          y += lines.length * 26.5 + 7;
        });
        y += 8;
      } else if (b.type === "checklist") {
        const items = Array.isArray(b.items) ? b.items : [];
        items.forEach((item) => {
          const txt = typeof item === "string" ? item : (item.text || "");
          const checked = typeof item === "object" && Boolean(item.checked);
          const indent = 34;
          const lines = wrapRichRuns(ctx, txt, CW - indent, 18, SANS);
          ensureSpace(Math.max(30, lines.length * 26 + 8));
          roundRectPath(ctx, M + 2, y + 3, 19, 19, 4);
          ctx.fillStyle = checked ? "#171511" : "#faf7f0";
          ctx.fill();
          ctx.strokeStyle = checked ? "#171511" : "#b5945b";
          ctx.lineWidth = 1.6;
          ctx.stroke();
          if (checked) {
            ctx.strokeStyle = "#ead5b0";
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(M + 6, y + 12.5);
            ctx.lineTo(M + 9.5, y + 16.5);
            ctx.lineTo(M + 17, y + 8);
            ctx.stroke();
          }
          drawRichLines(ctx, lines, M + indent, y, 26, 18, SANS, "#2f2922");
          y += lines.length * 26 + 8;
        });
        y += 8;
      } else if (b.type === "table") {
        const cols = Array.isArray(b.columns) ? b.columns : [];
        const rows = Array.isArray(b.rows) ? b.rows : [];
        if (!cols.length) return;
        const pcts = Array.isArray(b.colWidths) && b.colWidths.length === cols.length
          ? b.colWidths
          : cols.map(() => 100 / cols.length);
        const sumPct = pcts.reduce((a, c) => a + (Number(c) || 1), 0);
        const widths = pcts.map((p) => ((Number(p) || 1) / sumPct) * CW);

        const padX = 16;
        const padY = 12;
        const fontSize = 17.5;
        const lineH = 24.5;

        const headerLines = cols.map((col, ci) => wrapRichRuns(ctx, String(col || "").toUpperCase(), widths[ci] - padX * 2, 14.5, SANS));
        const headerMaxLines = Math.max(1, ...headerLines.map((l) => l.length));
        const headerH = headerMaxLines * 20 + padY * 2;

        function drawHeader() {
          ctx.fillStyle = "#171511";
          ctx.fillRect(M, y, CW, headerH);
          let cx = M;
          cols.forEach((_, ci) => {
            if (ci > 0) {
              ctx.strokeStyle = "rgba(234,213,176,0.22)";
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(cx, y + 6);
              ctx.lineTo(cx, y + headerH - 6);
              ctx.stroke();
            }
            drawRichLines(ctx, headerLines[ci], cx + padX, y + padY, 20, 14.5, SANS, "#ead5b0");
            cx += widths[ci];
          });
          y += headerH;
        }

        const firstRowH = rows.length ? (() => {
          const rLines = cols.map((_, ci) => wrapRichRuns(ctx, rows[0][ci] || "", widths[ci] - padX * 2, fontSize, SANS));
          return Math.max(1, ...rLines.map((l) => l.length)) * lineH + padY * 2;
        })() : 0;

        y += 6;
        ensureSpace(headerH + firstRowH + 8);
        drawHeader();

        rows.forEach((row, rIdx) => {
          const cellLines = cols.map((_, ci) => {
            const raw = String(row[ci] || "");
            const isHexCol = b.isColorTable && ci === 1 && isValidHex(raw);
            return wrapRichRuns(ctx, raw, widths[ci] - padX * 2 - (isHexCol ? 28 : 0), fontSize, SANS);
          });
          const maxL = Math.max(1, ...cellLines.map((l) => l.length));
          const rowH = maxL * lineH + padY * 2;

          if (y + rowH > BOTTOM) {
            newPage(true);
            drawHeader();
          }

          ctx.fillStyle = rIdx % 2 === 1 ? "#fcfaf6" : "#ffffff";
          ctx.fillRect(M, y, CW, rowH);
          ctx.strokeStyle = "#e7decb";
          ctx.lineWidth = 1.2;
          ctx.strokeRect(M, y, CW, rowH);

          let cx = M;
          cols.forEach((_, ci) => {
            if (ci > 0) {
              ctx.beginPath();
              ctx.moveTo(cx, y);
              ctx.lineTo(cx, y + rowH);
              ctx.stroke();
            }
            const raw = String(row[ci] || "");
            const isHexCol = b.isColorTable && ci === 1 && isValidHex(raw);
            if (isHexCol) {
              roundRectPath(ctx, cx + padX, y + padY + 2, 19, 19, 4);
              ctx.fillStyle = raw.trim();
              ctx.fill();
              ctx.strokeStyle = "rgba(0,0,0,0.22)";
              ctx.lineWidth = 1;
              ctx.stroke();
            }
            drawRichLines(ctx, cellLines[ci], cx + padX + (isHexCol ? 28 : 0), y + padY, lineH, fontSize, SANS, "#26221c");
            cx += widths[ci];
          });
          y += rowH;
        });

        y += 18;
      } else if (b.type === "gantt") {
        const rows = Array.isArray(b.rows) ? b.rows : [];
        const estH = 100 + 30 + rows.length * 34 + 28;
        ensureSpace(estH);
        y += 8;
        const usedH = drawGanttCanvas(ctx, b, M, y, CW);
        y += usedH + 18;
      }
    });

    // ---- FINAL BLOCK: MILA AUTHORIZED SIGNATORY + ACCEPTANCE & CONFIRMATION CARD ----
    const milaSigH = 132;
    const acceptBoxH = 228;
    ensureSpace(milaSigH + acceptBoxH + 24);
    y += 14;

    // For & On Behalf Of (Right-aligned)
    ctx.textAlign = "right";
    ctx.fillStyle = "#8f6f39";
    ctx.font = `700 13px ${SANS}`;
    ctx.fillText("FOR & ON BEHALF OF", W - M, y);
    ctx.fillStyle = "#171410";
    ctx.font = `700 19px ${SERIF}`;
    ctx.fillText(biz.name || "MILA Hospitality Consultant", W - M, y + 20);

    const sigLineY = y + 86;
    if (sigImg) {
      const ratio = Math.min(200 / (sigImg.naturalWidth || 200), 46 / (sigImg.naturalHeight || 46));
      const sw = (sigImg.naturalWidth || 160) * ratio;
      const sh = (sigImg.naturalHeight || 46) * ratio;
      ctx.drawImage(sigImg, W - M - sw, sigLineY - sh - 6, sw, sh);
    }
    ctx.strokeStyle = "#b5a892";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(W - M - 260, sigLineY);
    ctx.lineTo(W - M, sigLineY);
    ctx.stroke();
    ctx.fillStyle = "#171410";
    ctx.font = `700 15.5px ${SANS}`;
    ctx.fillText(biz.signatoryName || "Authorized Signatory", W - M, sigLineY + 8);
    ctx.fillStyle = "#6e6558";
    ctx.font = `400 14px ${SANS}`;
    ctx.fillText(biz.signatoryRole || biz.name || "", W - M, sigLineY + 27);
    ctx.textAlign = "left";

    // Official Seal on Left if uploaded
    if (sealImg) {
      const sRatio = Math.min(110 / (sealImg.naturalWidth || 110), 110 / (sealImg.naturalHeight || 110));
      ctx.drawImage(sealImg, M + 12, y + 10, (sealImg.naturalWidth || 110) * sRatio, (sealImg.naturalHeight || 110) * sRatio);
    }

    const accY = y + milaSigH + 8;
    roundRectPath(ctx, M, accY, CW, acceptBoxH, 12);
    ctx.fillStyle = "#faf7f0";
    ctx.fill();
    ctx.strokeStyle = "#d9c9a9";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "#b5945b";
    ctx.fillRect(M, accY + 14, 5, acceptBoxH - 28);

    ctx.fillStyle = "#8f6f39";
    ctx.font = `700 16.5px ${SERIF}`;
    ctx.fillText("ACCEPTANCE & CONFIRMATION", M + 22, accY + 18);

    const accStatement = String(doc.acceptanceNote || DEFAULT_ACCEPTANCE_NOTE).trim();
    ctx.font = `italic 15px ${SERIF}`;
    const accLines = wrapRichRuns(ctx, `*${accStatement}*`, CW - 44, 15, SERIF).slice(0, 2);
    drawRichLines(ctx, accLines, M + 22, accY + 46, 20, 15, SERIF, "#413b33");

    function drawAccField(fx, lineY, fw, label, val) {
      if (val && String(val).trim()) {
        ctx.fillStyle = "#171410";
        ctx.font = `700 15px ${SANS}`;
        ctx.fillText(String(val).trim(), fx + 2, lineY - 22, fw - 6);
      }
      ctx.strokeStyle = "#b5a892";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(fx, lineY);
      ctx.lineTo(fx + fw, lineY);
      ctx.stroke();
      ctx.fillStyle = "#766d5f";
      ctx.font = `700 12px ${SANS}`;
      ctx.fillText(label, fx, lineY + 6);
    }

    drawAccField(M + 22, accY + 128, 340, "CLIENT NAME / AUTHORIZED PERSON", doc.acceptName || "");
    drawAccField(M + 390, accY + 128, 340, "DESIGNATION", doc.acceptDesignation || "");
    drawAccField(M + 22, accY + 190, 340, "SIGNATURE", "");
    drawAccField(M + 390, accY + 190, 340, "DATE", doc.acceptDate ? formatDisplayDate(doc.acceptDate) : "");

    const sealX = W - M - 256;
    const sealY = accY + 86;
    ctx.save();
    ctx.setLineDash([6, 4]);
    roundRectPath(ctx, sealX, sealY, 236, 114, 10);
    ctx.strokeStyle = "#c9ac78";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
    ctx.textAlign = "center";
    ctx.fillStyle = "#8f6f39";
    ctx.font = `700 12px ${SANS}`;
    ctx.fillText("COMPANY SEAL / STAMP", sealX + 118, sealY + 50);
    ctx.textAlign = "left";

    // Stamp MILA colophon footer + "Page X of Y" on every page
    const totalPages = canvases.length;
    const colophon = [biz.name, biz.email, biz.phone, biz.website].filter(Boolean).join("  •  ");
    const pages = canvases.map((cv, i) => {
      const c = cv.getContext("2d");
      c.strokeStyle = "#e7decb";
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(M, H - 72);
      c.lineTo(W - M, H - 72);
      c.stroke();
      c.textBaseline = "middle";
      c.fillStyle = "#766d5f";
      c.font = `400 13px ${SANS}`;
      c.textAlign = "left";
      c.fillText(colophon, M, H - 52, CW - 140);
      c.fillStyle = "#8f6f39";
      c.font = `700 13px ${SANS}`;
      c.textAlign = "right";
      c.fillText(`Page ${i + 1} of ${totalPages}`, W - M, H - 52);
      c.textAlign = "left";
      return {
        width: cv.width,
        height: cv.height,
        bytes: dataUrlToUint8Array(cv.toDataURL("image/jpeg", 0.88))
      };
    });

    return {
      blob: buildMultiPagePdfFromJpegs(pages),
      pageCount: totalPages
    };
  }

  function renderGanttPreview(block) {
    const months = Array.isArray(block.months) && block.months.length ? block.months : ["Month 1", "Month 2", "Month 3", "Month 4", "Month 5", "Month 6"];
    const totalWeeks = Math.max(4, Number(block.totalWeeks) || 26);
    const rows = Array.isArray(block.rows) ? block.rows : [];

    const head = el("div", { className: "mila-tp-gantt-head" }, [
      el("div", { className: "mila-tp-gantt-spacer" }),
      el("div", { className: "mila-tp-gantt-months" }, months.map((m) => el("span", { text: m })))
    ]);

    const body = el("div", { className: "mila-tp-gantt-body" });
    rows.forEach((row) => {
      const s = Math.max(0, Number(row.startWeek) - 0.8);
      const e = Math.min(totalWeeks, Number(row.endWeek));
      const leftPct = Math.max(0, Math.min(96, (s / totalWeeks) * 100));
      const widthPct = Math.max(3, Math.min(100 - leftPct, ((e - s) / totalWeeks) * 100));
      const milePct = Math.max(2, Math.min(98, ((Number(row.startWeek) - 0.5) / totalWeeks) * 100));

      const track = el("div", { className: "mila-tp-gantt-track" });
      for (let i = 1; i < months.length; i += 1) {
        track.appendChild(el("span", { className: "mila-tp-gantt-grid", style: `left:${(i / months.length) * 100}%;` }));
      }

      if (row.isMilestone) {
        track.appendChild(el("span", { className: "mila-tp-gantt-mileline", style: `left:${milePct}%;` }));
        track.appendChild(el("span", { className: "mila-tp-gantt-diamond", style: `left:${milePct}%;` }));
        if (row.note) {
          track.appendChild(el("span", { className: "mila-tp-gantt-note mila-tp-gantt-note-bold", style: `left:calc(${milePct}% + 14px);`, text: row.note }));
        }
      } else {
        track.appendChild(el("span", { className: "mila-tp-gantt-bar", style: `left:${leftPct}%;width:${widthPct}%;` }));
        if (row.note) {
          const placeLeft = leftPct + widthPct > 74;
          track.appendChild(el("span", {
            className: "mila-tp-gantt-note",
            style: placeLeft ? `right:calc(${100 - leftPct}% + 8px);text-align:right;` : `left:calc(${leftPct + widthPct}% + 8px);`,
            text: row.note
          }));
        }
      }

      body.appendChild(el("div", { className: "mila-tp-gantt-row" }, [
        el("div", { className: "mila-tp-gantt-label" + (row.isMilestone ? " is-bold" : ""), text: row.label || "" }),
        track
      ]));
    });

    return el("div", { className: "mila-tp-gantt-box" }, [
      el("div", { className: "mila-tp-gantt-title", text: block.title || "" }),
      el("div", { className: "mila-tp-gantt-sub", text: block.subtitle || "" }),
      head,
      body
    ]);
  }

  function renderRichTextNode(text, className) {
    const p = el("span", { className: className || "" });
    parseInlineRuns(text).forEach((run) => {
      if (run.bold) p.appendChild(el("strong", { text: run.text }));
      else if (run.italic) p.appendChild(el("em", { text: run.text }));
      else p.appendChild(document.createTextNode(run.text));
    });
    return p;
  }

  function render(host, opts) {
    const showToast = (opts && opts.showToast) || (() => {});
    const defaultLogoPath = (opts && opts.defaultLogoPath) || "./icon-192.png";
    const notify = (msg) => { try { showToast(msg); } catch { /* noop */ } };

    let records = loadJson(STORAGE_KEYS.RECORDS, null);
    if (!Array.isArray(records) || records.length === 0) {
      records = [getSol55Template()];
      saveJson(STORAGE_KEYS.RECORDS, records);
    }

    let activeId = loadJson(STORAGE_KEYS.ACTIVE_ID, records[0].id);
    if (!records.some((r) => r.id === activeId)) {
      activeId = records[0].id;
      saveJson(STORAGE_KEYS.ACTIVE_ID, activeId);
    }

    let isPreviewClean = false;
    let isExporting = false;

    function getActive() {
      return records.find((r) => r.id === activeId) || records[0];
    }

    function persist() {
      const d = getActive();
      if (d) d.updatedAt = new Date().toISOString();
      saveJson(STORAGE_KEYS.RECORDS, records);
      saveJson(STORAGE_KEYS.ACTIVE_ID, activeId);
    }

    function bindInput(props, value, onChange) {
      return el("input", Object.assign({ value: value || "" }, props, {
        className: "mila-tp-input " + (props.className || ""),
        onInput: (e) => { onChange(e.target.value); persist(); }
      }));
    }

    function bindTextarea(props, value, onChange) {
      const ta = el("textarea", Object.assign({ rows: 1, value: value || "" }, props, {
        className: "mila-tp-textarea " + (props.className || ""),
        onInput: (e) => {
          onChange(e.target.value);
          autoGrow(ta);
          persist();
        }
      }));
      requestAnimationFrame(() => autoGrow(ta));
      return ta;
    }

    function moveBlock(idx, delta) {
      const d = getActive();
      const target = idx + delta;
      if (target < 0 || target >= d.blocks.length) return;
      const tmp = d.blocks[idx];
      d.blocks[idx] = d.blocks[target];
      d.blocks[target] = tmp;
      persist();
      draw();
    }

    function deleteBlock(idx) {
      const d = getActive();
      if (!confirm("Delete this section/block from the proposal?")) return;
      d.blocks.splice(idx, 1);
      persist();
      draw();
      notify("Block deleted.");
    }

    function addBlock(type) {
      const d = getActive();
      let blk;
      if (type === "h2") blk = { id: uid("b"), type: "h2", text: "New Section Heading" };
      else if (type === "h3") blk = { id: uid("b"), type: "h3", text: "New Subheading" };
      else if (type === "p") blk = { id: uid("b"), type: "p", text: "Write your paragraph here. Use **bold** for emphasis." };
      else if (type === "bullets") blk = { id: uid("b"), type: "bullets", items: ["**Key point:** Description"] };
      else if (type === "numbered") blk = { id: uid("b"), type: "numbered", items: ["First step"] };
      else if (type === "checklist") blk = { id: uid("b"), type: "checklist", items: [{ text: "Required item from client", checked: false }] };
      else if (type === "table") blk = { id: uid("b"), type: "table", columns: ["Item", "Details"], colWidths: [32, 68], rows: [["Phase 1", "Deliverable description"]] };
      else if (type === "color_table") blk = { id: uid("b"), type: "table", isColorTable: true, columns: ["Colour", "Hex", "Where it goes"], colWidths: [28, 20, 52], rows: [["Warm Gold", "#C9A25B", "Logo & highlights"]] };
      else if (type === "gantt") blk = {
        id: uid("b"),
        type: "gantt",
        title: "Six-month engagement timeline",
        subtitle: "By week from sign-off",
        totalWeeks: 26,
        months: ["Month 1", "Month 2", "Month 3", "Month 4", "Month 5", "Month 6"],
        rows: [
          { label: "Diagnosis", startWeek: 1, endWeek: 3, note: "Weeks 1 to 2", isMilestone: false },
          { label: "Relaunch", startWeek: 9, endWeek: 9, note: "Week 9", isMilestone: true }
        ]
      };
      if (!blk) return;
      d.blocks.push(blk);
      persist();
      draw();
      notify("Added new block at bottom.");
    }

    async function exportPdf(shareMode) {
      if (isExporting) return;
      isExporting = true;
      const d = getActive();
      const fileName = sanitizeFilename(d.slug || d.title) + ".pdf";
      notify("Generating MILA-branded PDF...");
      draw();
      try {
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const { blob, pageCount } = await generateTransformationPdfBlob(d, defaultLogoPath);
        const file = new File([blob], fileName, { type: "application/pdf" });

        if (shareMode && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: d.title,
            text: `Hi, please find attached *${d.title}* (${d.proposalNumber || ""}) prepared by MILA Hospitality Consultant.`,
            files: [file]
          });
          notify(`Shared ${pageCount}-page MILA PDF!`);
        } else {
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          if (shareMode) {
            const biz = loadBusiness();
            const msg = encodeURIComponent(
              `Dear ${d.clientContact || d.clientName || "Team"},\n\nPlease find attached our official Proposal *${d.title}* (${d.proposalNumber || "MILA Proposal"}, ${pageCount} pages).\n\nWarm regards,\n${biz.signatoryName || "MILA Hospitality Consultant"}\n${biz.name}\n${biz.phone || ""}`
            );
            window.open(`https://wa.me/?text=${msg}`, "_blank", "noopener");
            notify(`Downloaded ${fileName} (${pageCount} pages) — attach it in WhatsApp!`);
          } else {
            notify(`Downloaded ${fileName} (${pageCount} pages)!`);
          }
        }
      } catch (err) {
        notify("PDF export failed: " + (err && err.message ? err.message : "Unknown error"));
      } finally {
        isExporting = false;
        draw();
      }
    }

    function draw() {
      clearNode(host);
      const biz = loadBusiness();
      const d = getActive();
      const root = el("div", { className: "mila-tp-root" });

      const selector = el("select", {
        className: "mila-tp-select",
        "aria-label": "Select saved proposal",
        onChange: (e) => {
          activeId = e.target.value;
          saveJson(STORAGE_KEYS.ACTIVE_ID, activeId);
          draw();
        }
      }, records.map((r) => {
        const opt = el("option", { value: r.id, text: (r.clientName || r.title || "Proposal").slice(0, 44) });
        if (r.id === activeId) opt.selected = true;
        return opt;
      }));

      root.appendChild(el("div", { className: "mila-tp-toolbar" }, [
        el("div", { className: "mila-tp-bar-group" }, [
          selector,
          el("button", { type: "button", className: "btn btn-outline btn-sm", text: "Save", onClick: () => { persist(); notify("Saved proposal changes."); } }),
          el("button", {
            type: "button", className: "btn btn-outline btn-sm", text: "Duplicate",
            onClick: () => {
              const copy = clone(d);
              copy.id = uid("tp");
              copy.clientName = (copy.clientName || "Proposal") + " (Copy)";
              copy.proposalNumber = "MILA-PR-2027-" + String(Math.floor(100 + Math.random() * 899));
              copy.slug = sanitizeFilename(copy.clientName) + "_Proposal";
              copy.updatedAt = new Date().toISOString();
              records.unshift(copy);
              activeId = copy.id;
              persist();
              draw();
              notify("Duplicated proposal!");
            }
          }),
          el("button", {
            type: "button", className: "btn btn-outline btn-sm", text: "+ New",
            onClick: () => {
              const blank = createBlankProposal();
              records.unshift(blank);
              activeId = blank.id;
              persist();
              draw();
              notify("Created blank MILA proposal.");
            }
          }),
          el("button", {
            type: "button", className: "btn btn-outline btn-sm", text: "Restore SOL55",
            onClick: () => {
              const fresh = getSol55Template();
              const idx = records.findIndex((r) => r.id === fresh.id);
              if (idx >= 0) {
                if (!confirm("Reset the original SOL55 proposal back to the exact PDF text? Your other copies stay safe.")) return;
                records[idx] = fresh;
              } else {
                records.unshift(fresh);
              }
              activeId = fresh.id;
              persist();
              draw();
              notify("Restored SOL55 Transformation Proposal!");
            }
          }),
          el("button", {
            type: "button", className: "btn btn-danger btn-sm", text: "Delete",
            onClick: () => {
              if (!confirm(`Delete "${d.clientName || d.title}"?`)) return;
              records = records.filter((r) => r.id !== d.id);
              if (records.length === 0) records = [createBlankProposal()];
              activeId = records[0].id;
              persist();
              draw();
              notify("Proposal deleted.");
            }
          })
        ]),
        el("div", { className: "mila-tp-bar-group" }, [
          el("button", {
            type: "button",
            className: isPreviewClean ? "btn btn-gold btn-sm" : "btn btn-outline btn-sm",
            text: isPreviewClean ? "Edit Mode" : "Clean Preview",
            onClick: () => { isPreviewClean = !isPreviewClean; draw(); }
          }),
          el("button", {
            type: "button", className: "btn btn-gold btn-sm", disabled: isExporting,
            text: isExporting ? "Generating..." : "Download PDF",
            onClick: () => exportPdf(false)
          }),
          el("button", {
            type: "button", className: "btn btn-outline btn-sm", disabled: isExporting,
            text: "Share PDF",
            onClick: () => exportPdf(true)
          })
        ])
      ]));

      if (!isPreviewClean) {
        root.appendChild(el("div", { className: "mila-tp-meta-bar" }, [
          el("label", { className: "mila-tp-meta-field" }, [
            el("span", { text: "PDF Filename:" }),
            bindInput({ placeholder: "SOL55_Transformation_Proposal" }, d.slug, (v) => { d.slug = v; })
          ]),
          el("span", { className: "mila-tp-meta-hint", text: "Uses your live MILA logo, letterhead, MSME, signature & seal automatically • **bold** / *italic* supported." })
        ]));
      }

      // Main MILA Executive Bond Paper Sheet
      const paper = el("div", { className: "mila-tp-paper mila-tp-branded" + (isPreviewClean ? " preview-clean" : "") });
      paper.appendChild(el("div", { className: "mila-tp-top-ribbon" }));

      // Official MILA Letterhead Header
      const header = el("div", { className: "mila-tp-letterhead" }, [
        el("div", { className: "mila-tp-brand-left" }, [
          el("div", { className: "mila-tp-logo-wrap" }, [
            el("img", { src: biz.logoDataUrl || defaultLogoPath, alt: biz.name || "MILA Logo" })
          ]),
          el("div", { className: "mila-tp-brand-text" }, [
            el("div", { className: "mila-tp-brand-name", text: biz.name || "MILA Hospitality Consultant" }),
            biz.tagline ? el("div", { className: "mila-tp-brand-tag", text: biz.tagline.toUpperCase() }) : null,
            biz.address ? el("div", { className: "mila-tp-brand-meta", text: biz.address }) : null,
            el("div", { className: "mila-tp-brand-meta", text: [biz.phone, biz.email].filter(Boolean).join("  |  ") }),
            biz.website ? el("div", { className: "mila-tp-brand-meta", text: biz.website }) : null,
            biz.udyamNumber ? el("div", { className: "mila-tp-brand-udyam", text: `MSME / Udyam Reg. No: ${biz.udyamNumber}` }) : null
          ])
        ]),
        el("div", { className: "mila-tp-brand-right" }, [
          el("div", { className: "mila-tp-status-pill", text: (d.status || "READY").toUpperCase() }),
          el("div", { className: "mila-tp-doc-kicker", text: "PROPOSAL" }),
          el("div", { className: "mila-tp-meta-grid" }, [
            el("span", { text: "Proposal No" }),
            isPreviewClean ? el("strong", { text: d.proposalNumber || "—" }) : bindInput({ className: "mila-tp-meta-val", placeholder: "MILA-PR-2027-055" }, d.proposalNumber, (v) => { d.proposalNumber = v; }),
            el("span", { text: "Date" }),
            isPreviewClean ? el("strong", { text: d.dateText || "—" }) : bindInput({ className: "mila-tp-meta-val", placeholder: "Jan 2, 2027" }, d.dateText, (v) => { d.dateText = v; }),
            el("span", { text: "Prepared By" }),
            isPreviewClean ? el("strong", { text: d.author || "—" }) : bindInput({ className: "mila-tp-meta-val", placeholder: "Chef / Consultant" }, d.author, (v) => { d.author = v; })
          ])
        ])
      ]);
      paper.appendChild(header);
      paper.appendChild(el("div", { className: "mila-tp-gold-rule" }));

      // Prepared For / Engagement Summary Cream Cards
      paper.appendChild(el("div", { className: "mila-tp-party-row" }, [
        el("div", { className: "mila-tp-party-card" }, [
          el("div", { className: "mila-tp-kicker", text: "PREPARED FOR" }),
          isPreviewClean
            ? el("div", { className: "mila-tp-client-name", text: d.clientName || "" })
            : bindInput({ className: "mila-tp-client-name", placeholder: "Client / Venue Name" }, d.clientName, (v) => { d.clientName = v; }),
          isPreviewClean
            ? (d.clientContact ? el("div", { className: "mila-tp-party-meta", text: d.clientContact }) : null)
            : bindInput({ className: "mila-tp-party-meta", placeholder: "Contact Person / Team" }, d.clientContact, (v) => { d.clientContact = v; }),
          isPreviewClean
            ? (d.clientAddress ? el("div", { className: "mila-tp-party-meta", text: d.clientAddress }) : null)
            : bindTextarea({ className: "mila-tp-party-meta", placeholder: "Client Property Address" }, d.clientAddress, (v) => { d.clientAddress = v; })
        ]),
        el("div", { className: "mila-tp-party-card mila-tp-summary-card" }, [
          el("div", { className: "mila-tp-kicker", text: "ENGAGEMENT PROPOSAL" }),
          isPreviewClean
            ? el("div", { className: "mila-tp-summary-big", text: d.engagementLabel || "Transformation Proposal" })
            : bindInput({ className: "mila-tp-summary-big", placeholder: "6-Month Transformation Engagement" }, d.engagementLabel, (v) => { d.engagementLabel = v; }),
          el("div", { className: "mila-tp-party-meta", text: d.validUntil ? `Scope & Deliverables  •  Valid until ${formatDisplayDate(d.validUntil)}` : "Scope of Work & Deliverables Only" }),
          !isPreviewClean
            ? el("label", { className: "mila-tp-valid-row" }, [
                el("span", { text: "Valid Until:" }),
                bindInput({ type: "date" }, d.validUntil, (v) => { d.validUntil = v; })
              ])
            : null
        ])
      ]));

      // Document Title + Gold Accent Bar + Subtitle
      paper.appendChild(isPreviewClean
        ? el("h1", { className: "mila-tp-title", text: d.title || "" })
        : bindTextarea({ className: "mila-tp-title", placeholder: "Proposal Title..." }, d.title, (v) => { d.title = v; }));
      paper.appendChild(el("div", { className: "mila-tp-title-bar" }));
      paper.appendChild(isPreviewClean
        ? (d.subtitle ? el("p", { className: "mila-tp-subtitle", text: d.subtitle }) : null)
        : bindTextarea({ className: "mila-tp-subtitle", placeholder: "Prepared by..." }, d.subtitle, (v) => { d.subtitle = v; }));

      // Content Blocks
      d.blocks.forEach((b, idx) => {
        const wrap = el("div", { className: "mila-tp-block" });

        if (!isPreviewClean) {
          wrap.appendChild(el("div", { className: "mila-tp-block-ctrl" }, [
            el("button", { type: "button", text: "↑", title: "Move up", disabled: idx === 0, onClick: () => moveBlock(idx, -1) }),
            el("button", { type: "button", text: "↓", title: "Move down", disabled: idx === d.blocks.length - 1, onClick: () => moveBlock(idx, 1) }),
            el("button", { type: "button", className: "is-del", text: "×", title: "Delete block", onClick: () => deleteBlock(idx) })
          ]));
        }

        if (b.type === "h2") {
          wrap.appendChild(isPreviewClean
            ? el("h2", { className: "mila-tp-h2", text: b.text || "" })
            : bindInput({ className: "mila-tp-h2", placeholder: "Section heading..." }, b.text, (v) => { b.text = v; }));
        } else if (b.type === "h3") {
          wrap.appendChild(isPreviewClean
            ? el("h3", { className: "mila-tp-h3", text: stripMarkup(b.text || "") })
            : bindInput({ className: "mila-tp-h3", placeholder: "Subheading..." }, b.text, (v) => { b.text = v; }));
        } else if (b.type === "p") {
          wrap.appendChild(isPreviewClean
            ? el("p", { className: "mila-tp-p" }, renderRichTextNode(b.text || ""))
            : bindTextarea({ className: "mila-tp-p", placeholder: "Paragraph text..." }, b.text, (v) => { b.text = v; }));
        } else if (b.type === "bullets" || b.type === "numbered") {
          const list = el(b.type === "numbered" ? "ol" : "ul", { className: "mila-tp-list" });
          (b.items || []).forEach((item, i) => {
            if (isPreviewClean) list.appendChild(el("li", {}, renderRichTextNode(item)));
            else {
              list.appendChild(el("li", { className: "mila-tp-li-edit" }, [
                bindTextarea({ className: "mila-tp-p", placeholder: "List item..." }, item, (v) => { b.items[i] = v; }),
                el("button", { type: "button", className: "mila-tp-mini-del", text: "×", onClick: () => { b.items.splice(i, 1); persist(); draw(); } })
              ]));
            }
          });
          wrap.appendChild(list);
          if (!isPreviewClean) {
            wrap.appendChild(el("button", { type: "button", className: "mila-tp-inline-add", text: "+ Add item", onClick: () => { b.items.push(""); persist(); draw(); } }));
          }
        } else if (b.type === "checklist") {
          const box = el("div", { className: "mila-tp-checklist" });
          (b.items || []).forEach((item, i) => {
            const obj = typeof item === "string" ? { text: item, checked: false } : item;
            b.items[i] = obj;
            box.appendChild(el("div", { className: "mila-tp-check-row" }, [
              el("input", { type: "checkbox", checked: Boolean(obj.checked), className: "mila-tp-check", onChange: (e) => { obj.checked = e.target.checked; persist(); } }),
              isPreviewClean ? el("span", { className: "mila-tp-p", text: obj.text || "" }) : bindTextarea({ className: "mila-tp-p", placeholder: "Checklist item..." }, obj.text, (v) => { obj.text = v; }),
              !isPreviewClean ? el("button", { type: "button", className: "mila-tp-mini-del", text: "×", onClick: () => { b.items.splice(i, 1); persist(); draw(); } }) : null
            ]));
          });
          wrap.appendChild(box);
          if (!isPreviewClean) {
            wrap.appendChild(el("button", { type: "button", className: "mila-tp-inline-add", text: "+ Add checklist item", onClick: () => { b.items.push({ text: "", checked: false }); persist(); draw(); } }));
          }
        } else if (b.type === "table") {
          const cols = Array.isArray(b.columns) ? b.columns : [];
          const rows = Array.isArray(b.rows) ? b.rows : [];
          const theadRow = el("tr");
          cols.forEach((col, ci) => {
            const w = Array.isArray(b.colWidths) && b.colWidths[ci] ? `width:${b.colWidths[ci]}%;` : "";
            theadRow.appendChild(el("th", { style: w }, [
              isPreviewClean ? el("span", { text: col }) : bindInput({ className: "mila-tp-th-input", placeholder: "Header" }, col, (v) => { b.columns[ci] = v; })
            ]));
          });
          if (!isPreviewClean) theadRow.appendChild(el("th", { style: "width:34px;", text: "" }));

          const tbody = el("tbody");
          rows.forEach((row, ri) => {
            const tr = el("tr");
            cols.forEach((_, ci) => {
              const rawVal = row[ci] || "";
              if (b.isColorTable && ci === 1) {
                const swatch = el("span", { className: "mila-tp-swatch", style: `background:${isValidHex(rawVal) ? rawVal.trim() : "#ccc"};` });
                tr.appendChild(el("td", {}, [
                  el("div", { className: "mila-tp-hex-cell" }, [
                    swatch,
                    isPreviewClean ? el("span", { text: rawVal }) : bindInput({ placeholder: "#C4552D" }, rawVal, (v) => {
                      b.rows[ri][ci] = v;
                      if (isValidHex(v)) swatch.style.background = v.trim();
                    })
                  ])
                ]));
              } else {
                tr.appendChild(el("td", {}, [
                  isPreviewClean ? renderRichTextNode(rawVal) : bindTextarea({ placeholder: "—" }, rawVal, (v) => { b.rows[ri][ci] = v; })
                ]));
              }
            });
            if (!isPreviewClean) {
              tr.appendChild(el("td", { style: "text-align:center;vertical-align:middle;" }, [
                el("button", { type: "button", className: "mila-tp-mini-del", text: "×", onClick: () => { b.rows.splice(ri, 1); persist(); draw(); } })
              ]));
            }
            tbody.appendChild(tr);
          });

          wrap.appendChild(el("div", { className: "mila-tp-tablewrap" }, [
            el("table", { className: "mila-tp-table" }, [el("thead", {}, theadRow), tbody])
          ]));
          if (!isPreviewClean) {
            wrap.appendChild(el("button", { type: "button", className: "mila-tp-inline-add", text: "+ Add table row", onClick: () => { b.rows.push(cols.map(() => "")); persist(); draw(); } }));
          }
        } else if (b.type === "gantt") {
          const previewHost = el("div");
          previewHost.appendChild(renderGanttPreview(b));
          wrap.appendChild(previewHost);

          if (!isPreviewClean) {
            const redrawGantt = () => { clearNode(previewHost); previewHost.appendChild(renderGanttPreview(b)); };
            const editor = el("div", { className: "mila-tp-gantt-editor" }, [
              el("div", { className: "mila-tp-gantt-ed-row" }, [
                bindInput({ placeholder: "Chart title" }, b.title, (v) => { b.title = v; redrawGantt(); }),
                bindInput({ placeholder: "Chart subtitle" }, b.subtitle, (v) => { b.subtitle = v; redrawGantt(); })
              ])
            ]);
            (b.rows || []).forEach((row, ri) => {
              editor.appendChild(el("div", { className: "mila-tp-gantt-ed-item" }, [
                bindInput({ placeholder: "Label" }, row.label, (v) => { row.label = v; redrawGantt(); }),
                bindInput({ type: "number", min: "1", max: "26", step: "0.5" }, String(row.startWeek), (v) => { row.startWeek = Number(v) || 1; redrawGantt(); }),
                bindInput({ type: "number", min: "1", max: "26", step: "0.5" }, String(row.endWeek), (v) => { row.endWeek = Number(v) || 1; redrawGantt(); }),
                bindInput({ placeholder: "Note" }, row.note, (v) => { row.note = v; redrawGantt(); }),
                el("button", { type: "button", className: "mila-tp-mini-del", text: "×", onClick: () => { b.rows.splice(ri, 1); persist(); draw(); } })
              ]));
            });
            editor.appendChild(el("button", {
              type: "button", className: "mila-tp-inline-add", text: "+ Add timeline bar",
              onClick: () => { b.rows.push({ label: "New Phase", startWeek: 1, endWeek: 4, note: "Weeks 1 to 4", isMilestone: false }); persist(); draw(); }
            }));
            wrap.appendChild(editor);
          }
        }

        paper.appendChild(wrap);
      });

      // Official MILA Signatory + Acceptance & Confirmation Block
      paper.appendChild(el("div", { className: "mila-tp-sign-row" }, [
        el("div", { className: "mila-tp-seal-preview" }, [
          biz.sealDataUrl ? el("img", { src: biz.sealDataUrl, alt: "Official Seal" }) : null
        ]),
        el("div", { className: "mila-tp-sig-right" }, [
          el("div", { className: "mila-tp-kicker", text: "FOR & ON BEHALF OF" }),
          el("div", { className: "mila-tp-sig-company", text: biz.name || "MILA Hospitality Consultant" }),
          biz.signatureDataUrl ? el("img", { className: "mila-tp-sig-img", src: biz.signatureDataUrl, alt: "Signature" }) : el("div", { className: "mila-tp-sig-spacer" }),
          el("div", { className: "mila-tp-sig-line" }),
          el("div", { className: "mila-tp-sig-name", text: biz.signatoryName || "Authorized Signatory" }),
          el("div", { className: "mila-tp-sig-role", text: biz.signatoryRole || biz.name || "" })
        ])
      ]));

      paper.appendChild(el("div", { className: "mila-tp-accept-card" }, [
        el("div", { className: "mila-tp-accept-title", text: "ACCEPTANCE & CONFIRMATION" }),
        isPreviewClean
          ? el("p", { className: "mila-tp-accept-note", text: d.acceptanceNote || DEFAULT_ACCEPTANCE_NOTE })
          : bindTextarea({ className: "mila-tp-accept-note" }, d.acceptanceNote !== undefined ? d.acceptanceNote : DEFAULT_ACCEPTANCE_NOTE, (v) => { d.acceptanceNote = v; }),
        el("div", { className: "mila-tp-accept-grid" }, [
          el("div", { className: "mila-tp-accept-fields" }, [
            el("div", {}, [
              isPreviewClean ? el("div", { className: "mila-tp-af-val", text: d.acceptName || " " }) : bindInput({ placeholder: "Client Name" }, d.acceptName, (v) => { d.acceptName = v; }),
              el("div", { className: "mila-tp-af-lbl", text: "CLIENT NAME / AUTHORIZED PERSON" })
            ]),
            el("div", {}, [
              isPreviewClean ? el("div", { className: "mila-tp-af-val", text: d.acceptDesignation || " " }) : bindInput({ placeholder: "Designation" }, d.acceptDesignation, (v) => { d.acceptDesignation = v; }),
              el("div", { className: "mila-tp-af-lbl", text: "DESIGNATION" })
            ]),
            el("div", {}, [
              el("div", { className: "mila-tp-af-val", text: " " }),
              el("div", { className: "mila-tp-af-lbl", text: "SIGNATURE" })
            ]),
            el("div", {}, [
              isPreviewClean ? el("div", { className: "mila-tp-af-val", text: d.acceptDate ? formatDisplayDate(d.acceptDate) : " " }) : bindInput({ type: "date" }, d.acceptDate, (v) => { d.acceptDate = v; }),
              el("div", { className: "mila-tp-af-lbl", text: "DATE" })
            ])
          ]),
          el("div", { className: "mila-tp-seal-box", text: "COMPANY SEAL / STAMP" })
        ])
      ]));

      paper.appendChild(el("div", {
        className: "mila-tp-colophon",
        text: [biz.name, biz.email, biz.phone, biz.website].filter(Boolean).join("  •  ")
      }));

      if (!isPreviewClean) {
        paper.appendChild(el("div", { className: "mila-tp-addbar" }, [
          el("span", { text: "Add Section / Block:" }),
          ...[
            ["h2", "+ Heading"], ["h3", "+ Subheading"], ["p", "+ Paragraph"],
            ["bullets", "+ Bullets"], ["numbered", "+ Numbered"], ["checklist", "+ Checklist"],
            ["table", "+ Table"], ["color_table", "+ Colour Table"], ["gantt", "+ Gantt Chart"]
          ].map(([t, label]) => el("button", { type: "button", className: "btn btn-outline btn-sm", text: label, onClick: () => addBlock(t) }))
        ]));
      }

      root.appendChild(paper);
      host.appendChild(root);
    }

    draw();
  }

  window.MilaTransformationProposalStudio = {
    render,
    generateTransformationPdfBlob,
    getSol55Template
  };
})();
