(() => {
  "use strict";

  const STORAGE_KEYS = {
    RECORDS: "mila_transformation_proposals_v1",
    ACTIVE_ID: "mila_transformation_proposal_active_id_v1"
  };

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

  // Parse lightweight **bold** and *italic* runs for crisp PDF & preview rendering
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
      slug: "SOL55_Transformation_Proposal_-_Mila_Hospitality",
      clientName: "SOL55 Community Bar, Koramangala",
      title: "SOL55 Community Bar, Koramangala — Transformation Proposal",
      dateText: "Jan 2, 2027",
      author: "Chef Seemanta Baruah ( Sam )",
      subtitle: "Prepared by Mila Hospitality for the management of SOL55 Community Bar.",
      status: "READY",
      updatedAt: new Date().toISOString(),
      blocks: []
    };
  }

  function createBlankProposal() {
    const today = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    return {
      id: uid("tp"),
      slug: "Mila_Hospitality_Proposal",
      clientName: "New Client Venue",
      title: "Hospitality Venue — Transformation Proposal",
      dateText: today,
      author: "Chef Seemanta Baruah ( Sam )",
      subtitle: "Prepared by Mila Hospitality for client management.",
      status: "DRAFT",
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

  // Word-wrap rich runs (**bold** / *italic*) to exact wrapped lines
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
          // trim trailing space
          while (currentLine.length && currentLine[currentLine.length - 1].isSpace) {
            currentLine.pop();
          }
          allLines.push(currentLine);
          currentLine = [tok];
          currentWidth = w;
        } else {
          currentLine.push(tok);
          currentWidth += w;
        }
      });

      while (currentLine.length && currentLine[currentLine.length - 1].isSpace) {
        currentLine.pop();
      }
      if (currentLine.length || paragraphs.length > 1) {
        allLines.push(currentLine);
      }
    });

    return allLines;
  }

  function drawRichLines(ctx, lines, x, startY, lineHeight, fontSize, fontFamily, color) {
    ctx.fillStyle = color || "#2a2a2a";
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
    const totalH = titleH + subH + 14 + headerH + rows.length * rowH + 18;

    const months = Array.isArray(block.months) && block.months.length ? block.months : ["Month 1", "Month 2", "Month 3", "Month 4", "Month 5", "Month 6"];
    const totalWeeks = Math.max(4, Number(block.totalWeeks) || 26);

    const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
    ctx.textBaseline = "top";

    ctx.fillStyle = "#1f1f1f";
    ctx.font = `700 20px ${SANS}`;
    ctx.fillText(block.title || "Engagement Timeline", x, y, width);

    ctx.fillStyle = "#666666";
    ctx.font = `400 15.5px ${SANS}`;
    ctx.fillText(block.subtitle || "", x, y + titleH + 2, width);

    const chartTop = y + titleH + subH + 16;
    const labelW = Math.round(width * 0.34);
    const gridX = x + labelW;
    const gridW = width - labelW - 12;
    const colW = gridW / months.length;

    // Month labels
    ctx.fillStyle = "#666666";
    ctx.font = `500 14.5px ${SANS}`;
    months.forEach((m, i) => {
      const mx = gridX + i * colW + colW / 2;
      ctx.textAlign = "center";
      ctx.fillText(m, mx, chartTop + 2);
    });
    ctx.textAlign = "left";

    const barsTop = chartTop + headerH;
    const barsBottom = barsTop + rows.length * rowH;

    // Header underline & vertical grid lines
    ctx.strokeStyle = "#b8b8b8";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(gridX, barsTop);
    ctx.lineTo(gridX + gridW, barsTop);
    ctx.stroke();

    ctx.strokeStyle = "#e2e2e2";
    ctx.lineWidth = 1.1;
    for (let i = 0; i <= months.length; i += 1) {
      const gx = gridX + i * colW;
      ctx.beginPath();
      ctx.moveTo(gx, barsTop);
      ctx.lineTo(gx, barsBottom);
      ctx.stroke();
    }

    // Milestone vertical dashed line
    const milestone = rows.find((r) => r.isMilestone);
    if (milestone) {
      const mx = gridX + ((Number(milestone.startWeek) - 0.5) / totalWeeks) * gridW;
      const my = barsTop + rows.indexOf(milestone) * rowH + rowH / 2;
      ctx.save();
      ctx.strokeStyle = "#2b7de9";
      ctx.lineWidth = 1.8;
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

      ctx.fillStyle = row.isMilestone ? "#111111" : "#222222";
      ctx.font = `${row.isMilestone ? "700" : "400"} 16px ${SANS}`;
      ctx.textBaseline = "middle";
      ctx.fillText(row.label || "", x, midY, labelW - 14);

      if (row.isMilestone) {
        const mx = gridX + ((Number(row.startWeek) - 0.5) / totalWeeks) * gridW;
        ctx.fillStyle = "#1967d2";
        ctx.beginPath();
        ctx.moveTo(mx, midY - 12);
        ctx.lineTo(mx + 12, midY);
        ctx.lineTo(mx, midY + 12);
        ctx.lineTo(mx - 12, midY);
        ctx.closePath();
        ctx.fill();

        if (row.note) {
          ctx.fillStyle = "#222222";
          ctx.font = `700 14.5px ${SANS}`;
          ctx.fillText(row.note, mx + 20, midY);
        }
      } else {
        const s = Math.max(0, Number(row.startWeek) - 0.8);
        const e = Math.min(totalWeeks, Number(row.endWeek));
        const bx = gridX + (s / totalWeeks) * gridW;
        const bw = Math.max(24, ((e - s) / totalWeeks) * gridW);
        const bh = 20;
        roundRectPath(ctx, bx, midY - bh / 2, bw, bh, 10);
        ctx.fillStyle = "#efefef";
        ctx.fill();
        ctx.strokeStyle = "#9aa0a6";
        ctx.lineWidth = 1.6;
        ctx.stroke();

        if (row.note) {
          ctx.fillStyle = "#5f6368";
          ctx.font = `400 14px ${SANS}`;
          const noteW = ctx.measureText(row.note).width;
          if (bx + bw + 10 + noteW <= gridX + gridW + 6) {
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

  function generateTransformationPdfBlob(doc) {
    // Clean A4 150-DPI editorial layout matching the original SOL55 PDF
    const W = 1240;
    const H = 1754;
    const M = 104;
    const CW = W - M * 2;
    const BOTTOM = H - 110;
    const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
    const SERIF = "Georgia, 'Times New Roman', serif";

    const canvases = [];
    let canvas = null;
    let ctx = null;
    let y = M;

    function newPage() {
      canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);
      canvases.push(canvas);
      y = M;
    }

    function ensureSpace(needed) {
      if (y + needed > BOTTOM) newPage();
    }

    newPage();

    // Cover Title Block (Page 1 top)
    const titleLines = wrapRichRuns(ctx, doc.title || "Transformation Proposal", CW, 48, SERIF);
    drawRichLines(ctx, titleLines, M, y, 58, 48, SERIF, "#1f1f1f");
    y += titleLines.length * 58 + 14;

    // Pills: Date · Author
    let px = M;
    ctx.font = `400 21px ${SANS}`;
    if (String(doc.dateText || "").trim()) {
      const tw = ctx.measureText(doc.dateText).width;
      const pw = tw + 30;
      roundRectPath(ctx, px, y, pw, 40, 20);
      ctx.fillStyle = "#f1f2f4";
      ctx.fill();
      ctx.fillStyle = "#222222";
      ctx.textBaseline = "middle";
      ctx.fillText(doc.dateText, px + 15, y + 20);
      px += pw + 10;
    }
    if (String(doc.dateText || "").trim() && String(doc.author || "").trim()) {
      ctx.fillStyle = "#555555";
      ctx.textBaseline = "middle";
      ctx.fillText("·", px, y + 20);
      px += 18;
    }
    if (String(doc.author || "").trim()) {
      const tw = ctx.measureText(doc.author).width;
      const pw = tw + 30;
      roundRectPath(ctx, px, y, pw, 40, 20);
      ctx.fillStyle = "#f1f2f4";
      ctx.fill();
      ctx.fillStyle = "#222222";
      ctx.textBaseline = "middle";
      ctx.fillText(doc.author, px + 15, y + 20);
    }
    ctx.textBaseline = "top";
    y += 58;

    if (String(doc.subtitle || "").trim()) {
      const subLines = wrapRichRuns(ctx, doc.subtitle, CW, 21.5, SANS);
      drawRichLines(ctx, subLines, M, y, 31, 21.5, SANS, "#333333");
      y += subLines.length * 31 + 26;
    }

    // Content Blocks
    const blocks = Array.isArray(doc.blocks) ? doc.blocks : [];
    blocks.forEach((b) => {
      if (!b || !b.type) return;

      if (b.type === "h2") {
        ensureSpace(120);
        y += 22;
        const lines = wrapRichRuns(ctx, b.text || "", CW, 32, SERIF);
        drawRichLines(ctx, lines, M, y, 42, 32, SERIF, "#222222");
        y += lines.length * 42 + 12;
      } else if (b.type === "h3") {
        ensureSpace(88);
        y += 14;
        const lines = wrapRichRuns(ctx, `**${stripMarkup(b.text || "")}**`, CW, 21.5, SANS);
        drawRichLines(ctx, lines, M, y, 31, 21.5, SANS, "#1f1f1f");
        y += lines.length * 31 + 8;
      } else if (b.type === "p") {
        const lines = wrapRichRuns(ctx, b.text || "", CW, 21.5, SANS);
        let idx = 0;
        while (idx < lines.length) {
          const avail = Math.floor((BOTTOM - y) / 31.5);
          if (avail <= 0) {
            newPage();
            continue;
          }
          const chunk = lines.slice(idx, idx + Math.max(1, avail));
          drawRichLines(ctx, chunk, M, y, 31.5, 21.5, SANS, "#2b2b2b");
          y += chunk.length * 31.5;
          idx += chunk.length;
          if (idx < lines.length) newPage();
        }
        y += 14;
      } else if (b.type === "bullets" || b.type === "numbered") {
        const items = Array.isArray(b.items) ? b.items : [];
        items.forEach((item, i) => {
          const marker = b.type === "numbered" ? `${i + 1}.` : "•";
          const indent = 38;
          const lines = wrapRichRuns(ctx, item, CW - indent, 21, SANS);
          const needed = Math.max(31, lines.length * 30.5 + 8);
          if (needed <= BOTTOM - M) ensureSpace(needed);
          ctx.fillStyle = "#222222";
          ctx.font = `600 21px ${SANS}`;
          ctx.textBaseline = "top";
          ctx.fillText(marker, M + (b.type === "numbered" ? 4 : 10), y);
          drawRichLines(ctx, lines, M + indent, y, 30.5, 21, SANS, "#2b2b2b");
          y += lines.length * 30.5 + 8;
        });
        y += 10;
      } else if (b.type === "checklist") {
        const items = Array.isArray(b.items) ? b.items : [];
        items.forEach((item) => {
          const txt = typeof item === "string" ? item : (item.text || "");
          const checked = typeof item === "object" && Boolean(item.checked);
          const indent = 38;
          const lines = wrapRichRuns(ctx, txt, CW - indent, 20.5, SANS);
          ensureSpace(Math.max(34, lines.length * 29.5 + 10));
          // Checkbox square
          roundRectPath(ctx, M + 2, y + 3, 21, 21, 4);
          ctx.fillStyle = checked ? "#1e2a44" : "#ffffff";
          ctx.fill();
          ctx.strokeStyle = checked ? "#1e2a44" : "#9aa0a6";
          ctx.lineWidth = 1.8;
          ctx.stroke();
          if (checked) {
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(M + 6.5, y + 13.5);
            ctx.lineTo(M + 10.5, y + 18);
            ctx.lineTo(M + 18.5, y + 8.5);
            ctx.stroke();
          }
          drawRichLines(ctx, lines, M + indent, y, 29.5, 20.5, SANS, "#2b2b2b");
          y += lines.length * 29.5 + 10;
        });
        y += 10;
      } else if (b.type === "table") {
        const cols = Array.isArray(b.columns) ? b.columns : [];
        const rows = Array.isArray(b.rows) ? b.rows : [];
        if (!cols.length) return;
        const pcts = Array.isArray(b.colWidths) && b.colWidths.length === cols.length
          ? b.colWidths
          : cols.map(() => 100 / cols.length);
        const sumPct = pcts.reduce((a, c) => a + (Number(c) || 1), 0);
        const widths = pcts.map((p) => ((Number(p) || 1) / sumPct) * CW);

        const padX = 18;
        const padY = 14;
        const fontSize = 19.5;
        const lineH = 28;

        const headerLines = cols.map((col, ci) => wrapRichRuns(ctx, col, widths[ci] - padX * 2, fontSize, SANS));
        const headerMaxLines = Math.max(1, ...headerLines.map((l) => l.length));
        const headerH = headerMaxLines * lineH + padY * 2;

        function drawHeader() {
          ctx.fillStyle = "#f2f2f2";
          ctx.fillRect(M, y, CW, headerH);
          ctx.strokeStyle = "#d4d4d4";
          ctx.lineWidth = 1.4;
          ctx.strokeRect(M, y, CW, headerH);
          let cx = M;
          cols.forEach((col, ci) => {
            if (ci > 0) {
              ctx.beginPath();
              ctx.moveTo(cx, y);
              ctx.lineTo(cx, y + headerH);
              ctx.stroke();
            }
            drawRichLines(ctx, headerLines[ci], cx + padX, y + padY, lineH, fontSize, SANS, "#5f6368");
            cx += widths[ci];
          });
          y += headerH;
        }

        // Measure first row to avoid orphaned table header
        const firstRowH = rows.length ? (() => {
          const rLines = cols.map((_, ci) => wrapRichRuns(ctx, rows[0][ci] || "", widths[ci] - padX * 2, fontSize, SANS));
          return Math.max(1, ...rLines.map((l) => l.length)) * lineH + padY * 2;
        })() : 0;

        y += 6;
        ensureSpace(headerH + firstRowH + 10);
        drawHeader();

        rows.forEach((row) => {
          const cellLines = cols.map((_, ci) => {
            const raw = String(row[ci] || "");
            const isHexCol = b.isColorTable && ci === 1 && isValidHex(raw);
            return wrapRichRuns(ctx, raw, widths[ci] - padX * 2 - (isHexCol ? 28 : 0), fontSize, SANS);
          });
          const maxL = Math.max(1, ...cellLines.map((l) => l.length));
          const rowH = maxL * lineH + padY * 2;

          if (y + rowH > BOTTOM) {
            newPage();
            drawHeader();
          }

          ctx.fillStyle = "#ffffff";
          ctx.fillRect(M, y, CW, rowH);
          ctx.strokeStyle = "#d4d4d4";
          ctx.lineWidth = 1.3;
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
              roundRectPath(ctx, cx + padX, y + padY + 3, 20, 20, 4);
              ctx.fillStyle = raw.trim();
              ctx.fill();
              ctx.strokeStyle = "rgba(0,0,0,0.18)";
              ctx.lineWidth = 1;
              ctx.stroke();
            }
            drawRichLines(ctx, cellLines[ci], cx + padX + (isHexCol ? 28 : 0), y + padY, lineH, fontSize, SANS, "#262626");
            cx += widths[ci];
          });
          y += rowH;
        });

        y += 20;
      } else if (b.type === "gantt") {
        const rows = Array.isArray(b.rows) ? b.rows : [];
        const estH = 80 + 30 + rows.length * 34 + 28;
        ensureSpace(estH);
        y += 8;
        const usedH = drawGanttCanvas(ctx, b, M, y, CW);
        y += usedH + 18;
      }
    });

    // Stamp page numbers ("1 / 16") bottom-right
    const totalPages = canvases.length;
    const pages = canvases.map((cv, i) => {
      const c = cv.getContext("2d");
      c.fillStyle = "#5f6368";
      c.font = `400 15.5px ${SANS}`;
      c.textAlign = "right";
      c.textBaseline = "bottom";
      c.fillText(`${i + 1} / ${totalPages}`, W - M, H - 56);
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

  // ---- HTML Gantt Preview Builder (Live Redraw) ----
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
      notify("Generating PDF (" + d.blocks.length + " blocks)...");
      draw();
      try {
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const { blob, pageCount } = generateTransformationPdfBlob(d);
        const file = new File([blob], fileName, { type: "application/pdf" });

        if (shareMode && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: d.title,
            text: `Hi, please find attached ${d.title} prepared by Mila Hospitality Consultant.`,
            files: [file]
          });
          notify(`Shared ${pageCount}-page PDF!`);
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
            const msg = encodeURIComponent(`Hi, please find attached *${d.title}* (${pageCount} pages) prepared by MILA Hospitality Consultant.`);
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
      const d = getActive();
      const root = el("div", { className: "mila-tp-root" });

      // Top Control Toolbar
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

      const bar = el("div", { className: "mila-tp-toolbar" }, [
        el("div", { className: "mila-tp-bar-group" }, [
          selector,
          el("button", {
            type: "button", className: "btn btn-outline btn-sm", text: "Save",
            onClick: () => { persist(); notify("Saved proposal changes."); }
          }),
          el("button", {
            type: "button", className: "btn btn-outline btn-sm", text: "Duplicate",
            onClick: () => {
              const copy = clone(d);
              copy.id = uid("tp");
              copy.clientName = (copy.clientName || "Proposal") + " (Copy)";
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
              notify("Created blank proposal.");
            }
          }),
          el("button", {
            type: "button", className: "btn btn-outline btn-sm", text: "Restore SOL55",
            title: "Add a fresh copy of the original 16-page SOL55 Transformation Proposal",
            onClick: () => {
              const fresh = getSol55Template();
              const existingIdx = records.findIndex((r) => r.id === fresh.id);
              if (existingIdx >= 0) {
                if (!confirm("Reset the original SOL55 proposal back to the exact PDF text? Your other copies will stay safe.")) return;
                records[existingIdx] = fresh;
              } else {
                records.unshift(fresh);
              }
              activeId = fresh.id;
              persist();
              draw();
              notify("Restored original SOL55 16-page proposal!");
            }
          }),
          el("button", {
            type: "button", className: "btn btn-danger btn-sm", text: "Delete",
            onClick: () => {
              if (!confirm(`Delete "${d.clientName || d.title}"?`)) return;
              records = records.filter((r) => r.id !== d.id);
              if (records.length === 0) {
                records = [createBlankProposal()];
              }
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
            type: "button", className: "btn btn-gold btn-sm",
            disabled: isExporting,
            text: isExporting ? "Generating..." : "Download PDF",
            onClick: () => exportPdf(false)
          }),
          el("button", {
            type: "button", className: "btn btn-outline btn-sm",
            disabled: isExporting,
            text: "Share PDF",
            onClick: () => exportPdf(true)
          })
        ])
      ]);
      root.appendChild(bar);

      // Subtle Client Label / Filename Bar (hidden in Clean Preview)
      if (!isPreviewClean) {
        root.appendChild(el("div", { className: "mila-tp-meta-bar" }, [
          el("label", { className: "mila-tp-meta-field" }, [
            el("span", { text: "Proposal Label:" }),
            bindInput({ placeholder: "Client / Venue name" }, d.clientName, (v) => { d.clientName = v; })
          ]),
          el("label", { className: "mila-tp-meta-field" }, [
            el("span", { text: "PDF Filename:" }),
            bindInput({ placeholder: "SOL55_Transformation_Proposal" }, d.slug, (v) => { d.slug = v; })
          ]),
          el("span", { className: "mila-tp-meta-hint", text: "Tip: Use **bold** or *italic* anywhere • All edits auto-save immediately." })
        ]));
      }

      // Main Crisp White Editorial Paper Sheet
      const paper = el("div", { className: "mila-tp-paper" + (isPreviewClean ? " preview-clean" : "") });

      // Title, Pills & Subtitle
      if (isPreviewClean) {
        paper.appendChild(el("h1", { className: "mila-tp-title", text: d.title || "" }));
        const pillRow = el("div", { className: "mila-tp-pills" });
        if (d.dateText) pillRow.appendChild(el("span", { className: "mila-tp-pill", text: d.dateText }));
        if (d.dateText && d.author) pillRow.appendChild(el("span", { className: "mila-tp-dot", text: "·" }));
        if (d.author) pillRow.appendChild(el("span", { className: "mila-tp-pill", text: d.author }));
        paper.appendChild(pillRow);
        if (d.subtitle) paper.appendChild(el("p", { className: "mila-tp-subtitle", text: d.subtitle }));
      } else {
        paper.appendChild(bindTextarea({ className: "mila-tp-title", placeholder: "Proposal Title..." }, d.title, (v) => { d.title = v; }));
        paper.appendChild(el("div", { className: "mila-tp-pills" }, [
          bindInput({ className: "mila-tp-pill", style: "width:140px;", placeholder: "Date" }, d.dateText, (v) => { d.dateText = v; }),
          el("span", { className: "mila-tp-dot", text: "·" }),
          bindInput({ className: "mila-tp-pill", style: "width:260px;", placeholder: "Author" }, d.author, (v) => { d.author = v; })
        ]));
        paper.appendChild(bindTextarea({ className: "mila-tp-subtitle", placeholder: "Prepared by..." }, d.subtitle, (v) => { d.subtitle = v; }));
      }

      // Render Each Block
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
          if (isPreviewClean) {
            wrap.appendChild(el("p", { className: "mila-tp-p" }, renderRichTextNode(b.text || "")));
          } else {
            wrap.appendChild(bindTextarea({ className: "mila-tp-p", placeholder: "Paragraph text..." }, b.text, (v) => { b.text = v; }));
          }
        } else if (b.type === "bullets" || b.type === "numbered") {
          const listTag = b.type === "numbered" ? "ol" : "ul";
          const list = el(listTag, { className: "mila-tp-list" });
          (b.items || []).forEach((item, i) => {
            if (isPreviewClean) {
              list.appendChild(el("li", {}, renderRichTextNode(item)));
            } else {
              list.appendChild(el("li", { className: "mila-tp-li-edit" }, [
                bindTextarea({ className: "mila-tp-p", placeholder: "List item..." }, item, (v) => { b.items[i] = v; }),
                el("button", {
                  type: "button", className: "mila-tp-mini-del", text: "×", title: "Remove item",
                  onClick: () => { b.items.splice(i, 1); persist(); draw(); }
                })
              ]));
            }
          });
          wrap.appendChild(list);
          if (!isPreviewClean) {
            wrap.appendChild(el("button", {
              type: "button", className: "mila-tp-inline-add", text: "+ Add item",
              onClick: () => { b.items.push(""); persist(); draw(); }
            }));
          }
        } else if (b.type === "checklist") {
          const box = el("div", { className: "mila-tp-checklist" });
          (b.items || []).forEach((item, i) => {
            const obj = typeof item === "string" ? { text: item, checked: false } : item;
            b.items[i] = obj;
            const cb = el("input", {
              type: "checkbox",
              checked: Boolean(obj.checked),
              className: "mila-tp-check",
              onChange: (e) => { obj.checked = e.target.checked; persist(); }
            });
            box.appendChild(el("div", { className: "mila-tp-check-row" }, [
              cb,
              isPreviewClean
                ? el("span", { className: "mila-tp-p", text: obj.text || "" })
                : bindTextarea({ className: "mila-tp-p", placeholder: "Checklist item..." }, obj.text, (v) => { obj.text = v; }),
              !isPreviewClean
                ? el("button", {
                    type: "button", className: "mila-tp-mini-del", text: "×", title: "Remove item",
                    onClick: () => { b.items.splice(i, 1); persist(); draw(); }
                  })
                : null
            ]));
          });
          wrap.appendChild(box);
          if (!isPreviewClean) {
            wrap.appendChild(el("button", {
              type: "button", className: "mila-tp-inline-add", text: "+ Add checklist item",
              onClick: () => { b.items.push({ text: "", checked: false }); persist(); draw(); }
            }));
          }
        } else if (b.type === "table") {
          const cols = Array.isArray(b.columns) ? b.columns : [];
          const rows = Array.isArray(b.rows) ? b.rows : [];
          const theadRow = el("tr");
          cols.forEach((col, ci) => {
            const w = Array.isArray(b.colWidths) && b.colWidths[ci] ? `width:${b.colWidths[ci]}%;` : "";
            theadRow.appendChild(el("th", { style: w }, [
              isPreviewClean
                ? el("span", { text: col })
                : bindInput({ className: "mila-tp-th-input", placeholder: "Header" }, col, (v) => { b.columns[ci] = v; })
            ]));
          });
          if (!isPreviewClean) theadRow.appendChild(el("th", { style: "width:34px;", text: "" }));

          const tbody = el("tbody");
          rows.forEach((row, ri) => {
            const tr = el("tr");
            cols.forEach((_, ci) => {
              const rawVal = row[ci] || "";
              const isHexCol = b.isColorTable && ci === 1;
              if (isHexCol) {
                const swatch = el("span", {
                  className: "mila-tp-swatch",
                  style: `background:${isValidHex(rawVal) ? rawVal.trim() : "#cccccc"};`
                });
                tr.appendChild(el("td", {}, [
                  el("div", { className: "mila-tp-hex-cell" }, [
                    swatch,
                    isPreviewClean
                      ? el("span", { text: rawVal })
                      : bindInput({ placeholder: "#C4552D" }, rawVal, (v) => {
                          b.rows[ri][ci] = v;
                          if (isValidHex(v)) swatch.style.background = v.trim();
                        })
                  ])
                ]));
              } else {
                tr.appendChild(el("td", {}, [
                  isPreviewClean
                    ? renderRichTextNode(rawVal)
                    : bindTextarea({ placeholder: "—" }, rawVal, (v) => { b.rows[ri][ci] = v; })
                ]));
              }
            });
            if (!isPreviewClean) {
              tr.appendChild(el("td", { style: "text-align:center;vertical-align:middle;" }, [
                el("button", {
                  type: "button", className: "mila-tp-mini-del", text: "×", title: "Delete row",
                  onClick: () => { b.rows.splice(ri, 1); persist(); draw(); }
                })
              ]));
            }
            tbody.appendChild(tr);
          });

          wrap.appendChild(el("div", { className: "mila-tp-tablewrap" }, [
            el("table", { className: "mila-tp-table" }, [el("thead", {}, theadRow), tbody])
          ]));
          if (!isPreviewClean) {
            wrap.appendChild(el("button", {
              type: "button", className: "mila-tp-inline-add", text: "+ Add table row",
              onClick: () => { b.rows.push(cols.map(() => "")); persist(); draw(); }
            }));
          }
        } else if (b.type === "gantt") {
          const previewHost = el("div");
          previewHost.appendChild(renderGanttPreview(b));
          wrap.appendChild(previewHost);

          if (!isPreviewClean) {
            const redrawGantt = () => {
              clearNode(previewHost);
              previewHost.appendChild(renderGanttPreview(b));
            };
            const editor = el("div", { className: "mila-tp-gantt-editor" }, [
              el("div", { className: "mila-tp-gantt-ed-row" }, [
                bindInput({ placeholder: "Chart title" }, b.title, (v) => { b.title = v; redrawGantt(); }),
                bindInput({ placeholder: "Chart subtitle" }, b.subtitle, (v) => { b.subtitle = v; redrawGantt(); })
              ])
            ]);
            (b.rows || []).forEach((row, ri) => {
              editor.appendChild(el("div", { className: "mila-tp-gantt-ed-item" }, [
                bindInput({ placeholder: "Label" }, row.label, (v) => { row.label = v; redrawGantt(); }),
                bindInput({ type: "number", min: "1", max: "26", step: "0.5", title: "Start week" }, String(row.startWeek), (v) => { row.startWeek = Number(v) || 1; redrawGantt(); }),
                bindInput({ type: "number", min: "1", max: "26", step: "0.5", title: "End week" }, String(row.endWeek), (v) => { row.endWeek = Number(v) || 1; redrawGantt(); }),
                bindInput({ placeholder: "Note" }, row.note, (v) => { row.note = v; redrawGantt(); }),
                el("button", {
                  type: "button", className: "mila-tp-mini-del", text: "×", title: "Delete timeline row",
                  onClick: () => { b.rows.splice(ri, 1); persist(); draw(); }
                })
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

      // Add Block Bar (Edit mode)
      if (!isPreviewClean) {
        paper.appendChild(el("div", { className: "mila-tp-addbar" }, [
          el("span", { text: "Add Section / Block:" }),
          ...[
            ["h2", "+ Heading"],
            ["h3", "+ Subheading"],
            ["p", "+ Paragraph"],
            ["bullets", "+ Bullets"],
            ["numbered", "+ Numbered"],
            ["checklist", "+ Checklist"],
            ["table", "+ Table"],
            ["color_table", "+ Colour Table"],
            ["gantt", "+ Gantt Chart"]
          ].map(([t, label]) => el("button", {
            type: "button", className: "btn btn-outline btn-sm", text: label,
            onClick: () => addBlock(t)
          }))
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
