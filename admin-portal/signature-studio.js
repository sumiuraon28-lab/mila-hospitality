(() => {
  "use strict";

  const INK_COLORS = [
    { id: "navy", label: "Executive Navy", hex: "#10234d" },
    { id: "black", label: "Jet Black", hex: "#141311" },
    { id: "bronze", label: "MILA Bronze", hex: "#5a421c" }
  ];

  const PEN_WEIGHTS = [
    { id: "fine", label: "Fine", width: 2.3 },
    { id: "medium", label: "Medium", width: 3.5 },
    { id: "bold", label: "Bold", width: 5.0 }
  ];

  const TYPE_STYLES = [
    { id: "great_vibes", label: "Executive Script", font: "'Great Vibes', cursive, Georgia, serif", size: 84, slant: 0 },
    { id: "allura", label: "Signature Flow", font: "'Allura', cursive, Georgia, serif", size: 82, slant: 0 },
    { id: "dancing", label: "Modern Founder", font: "'Dancing Script', cursive, Georgia, serif", size: 70, slant: 0 },
    { id: "alex_brush", label: "Classic Calligraphy", font: "'Alex Brush', cursive, Georgia, serif", size: 80, slant: 0 }
  ];

  function injectStylesOnce() {
    if (document.getElementById("milaSigStudioStyles")) return;
    const style = document.createElement("style");
    style.id = "milaSigStudioStyles";
    style.textContent = `
      .mila-sig-backdrop {
        position: fixed;
        inset: 0;
        z-index: 9999;
        background: rgba(11, 10, 9, 0.78);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 14px;
        overflow-y: auto;
      }
      .mila-sig-modal {
        width: 100%;
        max-width: 560px;
        background: #fcfaf5;
        color: #171410;
        border: 1.5px solid #dfd2b9;
        border-radius: 18px;
        box-shadow: 0 24px 70px rgba(0, 0, 0, 0.45);
        overflow: hidden;
        font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }
      .mila-sig-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 16px 20px;
        background: linear-gradient(135deg, #161513 0%, #242019 100%);
        color: #faf6ed;
        border-bottom: 2px solid #b5945b;
      }
      .mila-sig-kicker {
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: #d6bd96;
      }
      .mila-sig-title {
        margin: 2px 0 0;
        font-size: 18px;
        font-weight: 700;
        font-family: Georgia, serif;
        color: #ffffff;
      }
      .mila-sig-close {
        background: rgba(255, 255, 255, 0.12);
        color: #ffffff;
        border: 1px solid rgba(255, 255, 255, 0.22);
        border-radius: 999px;
        width: 34px;
        height: 34px;
        font-size: 20px;
        line-height: 1;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .mila-sig-tabs {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 6px;
        padding: 12px 16px 0;
        background: #f5efe3;
        border-bottom: 1px solid #e7decb;
      }
      .mila-sig-tab {
        border: 1px solid transparent;
        border-bottom: none;
        background: transparent;
        color: #6b6153;
        padding: 10px 8px;
        font-size: 12.5px;
        font-weight: 700;
        border-radius: 10px 10px 0 0;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .mila-sig-tab.active {
        background: #fcfaf5;
        color: #171410;
        border-color: #dfd2b9;
        box-shadow: 0 -2px 0 #b5945b inset;
      }
      .mila-sig-body {
        padding: 16px 18px;
      }
      .mila-sig-padwrap {
        position: relative;
        width: 100%;
        height: 210px;
        border: 1.5px dashed #cbb893;
        border-radius: 12px;
        background: #ffffff;
        overflow: hidden;
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
      }
      .mila-sig-padwrap canvas {
        width: 100%;
        height: 100%;
        display: block;
        cursor: crosshair;
        touch-action: none;
      }
      .mila-sig-baseline {
        position: absolute;
        left: 24px;
        right: 24px;
        bottom: 42px;
        border-bottom: 1px dashed #dfd2b9;
        pointer-events: none;
      }
      .mila-sig-placeholder {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 16px;
        font-size: 13px;
        color: #9b907f;
        pointer-events: none;
      }
      .mila-sig-controls {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-top: 12px;
      }
      .mila-sig-pillrow {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .mila-sig-swatch {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 10px;
        border-radius: 999px;
        border: 1.5px solid #e2d7c2;
        background: #ffffff;
        color: #3a342c;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
      }
      .mila-sig-swatch.active {
        border-color: #8f6f39;
        background: #faf3e4;
        color: #171410;
      }
      .mila-sig-dot {
        width: 11px;
        height: 11px;
        border-radius: 50%;
        display: inline-block;
      }
      .mila-sig-mini {
        padding: 6px 11px;
        border-radius: 8px;
        border: 1px solid #d7cab1;
        background: #ffffff;
        color: #3a342c;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .mila-sig-mini:hover {
        background: #f6efe2;
      }
      .mila-sig-input {
        width: 100%;
        padding: 11px 14px;
        border-radius: 10px;
        border: 1.5px solid #d8cbb2;
        background: #ffffff;
        color: #171410;
        font-size: 15px;
        font-weight: 600;
        box-sizing: border-box;
        margin-bottom: 12px;
      }
      .mila-sig-stylegrid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 10px;
        margin-bottom: 12px;
      }
      @media (max-width: 480px) {
        .mila-sig-stylegrid { grid-template-columns: 1fr; }
      }
      .mila-sig-stylecard {
        border: 1.5px solid #e2d7c2;
        border-radius: 12px;
        background: #ffffff;
        padding: 10px 12px 8px;
        text-align: center;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .mila-sig-stylecard.active {
        border-color: #9a763a;
        background: #fdf8ee;
        box-shadow: 0 0 0 2px rgba(181, 148, 91, 0.22);
      }
      .mila-sig-stylepreview {
        min-height: 54px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 34px;
        line-height: 1.15;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
      .mila-sig-stylelabel {
        font-size: 10.5px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #7c705f;
        margin-top: 4px;
      }
      .mila-sig-uploadbox {
        border: 1.5px dashed #cbb893;
        border-radius: 12px;
        background: #ffffff;
        padding: 16px;
        text-align: center;
      }
      .mila-sig-checker {
        margin: 12px auto 0;
        padding: 12px;
        border-radius: 10px;
        border: 1px solid #e5dac5;
        background-image:
          linear-gradient(45deg, #f3efe7 25%, transparent 25%),
          linear-gradient(-45deg, #f3efe7 25%, transparent 25%),
          linear-gradient(45deg, transparent 75%, #f3efe7 75%),
          linear-gradient(-45deg, transparent 75%, #f3efe7 75%);
        background-size: 14px 14px;
        background-position: 0 0, 0 7px, 7px -7px, -7px 0;
        min-height: 92px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .mila-sig-checker img {
        max-width: 100%;
        max-height: 140px;
        object-fit: contain;
      }
      .mila-sig-foot {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 14px 18px;
        background: #f5efe3;
        border-top: 1px solid #e7decb;
      }
      .mila-sig-btn {
        border-radius: 10px;
        padding: 10px 16px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        border: 1px solid transparent;
      }
      .mila-sig-btn-gold {
        background: linear-gradient(135deg, #9b773b 0%, #c7a66b 100%);
        color: #14120e;
        box-shadow: 0 4px 14px rgba(155, 119, 59, 0.28);
      }
      .mila-sig-btn-ghost {
        background: #ffffff;
        color: #413b33;
        border-color: #d7cab1;
      }
      .mila-sig-btn-danger {
        background: #fff1f1;
        color: #a62828;
        border-color: #ecc5c5;
      }
      .mila-sig-tip {
        font-size: 11.5px;
        color: #6b6153;
        margin-top: 10px;
        line-height: 1.45;
      }
    `;
    document.head.appendChild(style);
  }

  function trimTransparentCanvas(srcCanvas, padding, maxWidth) {
    const w = srcCanvas.width;
    const h = srcCanvas.height;
    const ctx = srcCanvas.getContext("2d");
    const data = ctx.getImageData(0, 0, w, h).data;

    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const alpha = data[(y * w + x) * 4 + 3];
        if (alpha > 10) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) return "";

    const pad = padding || 16;
    const cropX = Math.max(0, minX - pad);
    const cropY = Math.max(0, minY - pad);
    const cropW = Math.min(w - cropX, maxX - minX + 1 + pad * 2);
    const cropH = Math.min(h - cropY, maxY - minY + 1 + pad * 2);

    const limitW = maxWidth || 520;
    const scale = cropW > limitW ? limitW / cropW : 1;
    const outW = Math.max(1, Math.round(cropW * scale));
    const outH = Math.max(1, Math.round(cropH * scale));

    const out = document.createElement("canvas");
    out.width = outW;
    out.height = outH;
    out.getContext("2d").drawImage(srcCanvas, cropX, cropY, cropW, cropH, 0, 0, outW, outH);
    return out.toDataURL("image/png");
  }

  function processUploadedImage(img, removeWhiteBg, threshold) {
    const maxEdge = 540;
    let w = img.naturalWidth || img.width || 1;
    let h = img.naturalHeight || img.height || 1;
    if (w > maxEdge || h > maxEdge) {
      const s = maxEdge / Math.max(w, h);
      w = Math.max(1, Math.round(w * s));
      h = Math.max(1, Math.round(h * s));
    }
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0, w, h);

    if (removeWhiteBg) {
      const imgData = ctx.getImageData(0, 0, w, h);
      const d = imgData.data;
      const cut = Number(threshold) || 215;
      const soft = Math.max(20, cut - 42);
      for (let i = 0; i < d.length; i += 4) {
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        if (lum >= cut) {
          d[i + 3] = 0;
        } else if (lum > soft) {
          const factor = (cut - lum) / (cut - soft);
          d[i + 3] = Math.round(d[i + 3] * factor);
        } else {
          // Slightly deepen dark ink strokes for crisp A4 print
          d[i] = Math.round(d[i] * 0.82);
          d[i + 1] = Math.round(d[i + 1] * 0.82);
          d[i + 2] = Math.round(d[i + 2] * 0.82);
        }
      }
      ctx.putImageData(imgData, 0, 0);
      return trimTransparentCanvas(c, 12, 520) || c.toDataURL("image/png");
    }

    return c.toDataURL("image/png", 0.9);
  }

  function open(options) {
    injectStylesOnce();
    const opts = options || {};
    const onSave = typeof opts.onSave === "function" ? opts.onSave : () => {};
    const onRemove = typeof opts.onRemove === "function" ? opts.onRemove : null;

    const cleanInitialName =
      opts.initialName && !/^authorized signatory$/i.test(String(opts.initialName).trim())
        ? String(opts.initialName).trim()
        : "";

    const st = {
      tab: "draw", // "draw" | "type" | "upload"
      inkHex: INK_COLORS[0].hex,
      penWidth: PEN_WEIGHTS[1].width,
      strokes: [],
      typedName: cleanInitialName || "MILA Hospitality",
      styleId: TYPE_STYLES[0].id,
      uploadImg: null,
      uploadDataUrl: "",
      removeWhiteBg: true,
      bgThreshold: 215
    };

    const backdrop = document.createElement("div");
    backdrop.className = "mila-sig-backdrop";

    function close() {
      if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
    }

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });

    const modal = document.createElement("div");
    modal.className = "mila-sig-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Create Digital Signature");

    const head = document.createElement("div");
    head.className = "mila-sig-head";
    const headTitleWrap = document.createElement("div");
    const kickerEl = document.createElement("div");
    kickerEl.className = "mila-sig-kicker";
    kickerEl.textContent = "MILA Digital Signature Studio";
    const titleEl = document.createElement("h3");
    titleEl.className = "mila-sig-title";
    titleEl.textContent = "Create & Apply Signature";
    headTitleWrap.appendChild(kickerEl);
    headTitleWrap.appendChild(titleEl);
    head.appendChild(headTitleWrap);
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "mila-sig-close";
    closeBtn.setAttribute("aria-label", "Close");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", close);
    head.appendChild(closeBtn);

    const tabsBar = document.createElement("div");
    tabsBar.className = "mila-sig-tabs";

    const body = document.createElement("div");
    body.className = "mila-sig-body";

    const foot = document.createElement("div");
    foot.className = "mila-sig-foot";

    modal.appendChild(head);
    modal.appendChild(tabsBar);
    modal.appendChild(body);
    modal.appendChild(foot);
    backdrop.appendChild(modal);
    document.body.appendChild(backdrop);

    let activeDrawCanvas = null;

    function buildInkSwatches(onChange) {
      const row = document.createElement("div");
      row.className = "mila-sig-pillrow";
      INK_COLORS.forEach((c) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "mila-sig-swatch" + (st.inkHex === c.hex ? " active" : "");
        const dot = document.createElement("span");
        dot.className = "mila-sig-dot";
        dot.style.background = c.hex;
        b.appendChild(dot);
        b.appendChild(document.createTextNode(c.label));
        b.addEventListener("click", () => {
          st.inkHex = c.hex;
          onChange();
        });
        row.appendChild(b);
      });
      return row;
    }

    function renderDrawTab() {
      const wrap = document.createElement("div");
      wrap.className = "mila-sig-padwrap";

      const canvas = document.createElement("canvas");
      const dpr = Math.min(window.devicePixelRatio || 2, 2.5);
      const logicalW = 520;
      const logicalH = 210;
      canvas.width = Math.round(logicalW * dpr);
      canvas.height = Math.round(logicalH * dpr);
      activeDrawCanvas = canvas;

      const ctx = canvas.getContext("2d");
      ctx.scale(dpr, dpr);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      const baseline = document.createElement("div");
      baseline.className = "mila-sig-baseline";

      const placeholder = document.createElement("div");
      placeholder.className = "mila-sig-placeholder";
      placeholder.textContent = "Sign here with your finger or mouse";

      function redraw() {
        ctx.clearRect(0, 0, logicalW, logicalH);
        placeholder.style.display = st.strokes.length ? "none" : "flex";
        st.strokes.forEach((stroke) => {
          if (!stroke.points.length) return;
          ctx.strokeStyle = stroke.color;
          ctx.fillStyle = stroke.color;
          ctx.lineWidth = stroke.width;
          if (stroke.points.length === 1) {
            ctx.beginPath();
            ctx.arc(stroke.points[0].x, stroke.points[0].y, stroke.width / 2, 0, Math.PI * 2);
            ctx.fill();
            return;
          }
          ctx.beginPath();
          ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
          for (let i = 1; i < stroke.points.length - 1; i += 1) {
            const midX = (stroke.points[i].x + stroke.points[i + 1].x) / 2;
            const midY = (stroke.points[i].y + stroke.points[i + 1].y) / 2;
            ctx.quadraticCurveTo(stroke.points[i].x, stroke.points[i].y, midX, midY);
          }
          const last = stroke.points[stroke.points.length - 1];
          ctx.lineTo(last.x, last.y);
          ctx.stroke();
        });
      }

      let drawing = false;
      let currentStroke = null;

      function getPt(e) {
        const rect = canvas.getBoundingClientRect();
        return {
          x: ((e.clientX - rect.left) / rect.width) * logicalW,
          y: ((e.clientY - rect.top) / rect.height) * logicalH
        };
      }

      canvas.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        drawing = true;
        if (canvas.setPointerCapture) {
          try { canvas.setPointerCapture(e.pointerId); } catch {}
        }
        currentStroke = { color: st.inkHex, width: st.penWidth, points: [getPt(e)] };
        st.strokes.push(currentStroke);
        redraw();
      });

      canvas.addEventListener("pointermove", (e) => {
        if (!drawing || !currentStroke) return;
        e.preventDefault();
        const pt = getPt(e);
        const prev = currentStroke.points[currentStroke.points.length - 1];
        if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 1.2) {
          currentStroke.points.push(pt);
          redraw();
        }
      });

      function stopDraw() {
        drawing = false;
        currentStroke = null;
      }
      canvas.addEventListener("pointerup", stopDraw);
      canvas.addEventListener("pointercancel", stopDraw);

      wrap.appendChild(canvas);
      wrap.appendChild(baseline);
      wrap.appendChild(placeholder);
      body.appendChild(wrap);
      redraw();

      const ctrl1 = document.createElement("div");
      ctrl1.className = "mila-sig-controls";
      ctrl1.appendChild(buildInkSwatches(() => renderBody()));

      const actions = document.createElement("div");
      actions.className = "mila-sig-pillrow";
      const undoBtn = document.createElement("button");
      undoBtn.type = "button";
      undoBtn.className = "mila-sig-mini";
      undoBtn.textContent = "Undo";
      undoBtn.addEventListener("click", () => {
        st.strokes.pop();
        redraw();
      });
      const clearBtn = document.createElement("button");
      clearBtn.type = "button";
      clearBtn.className = "mila-sig-mini";
      clearBtn.textContent = "Clear";
      clearBtn.addEventListener("click", () => {
        st.strokes = [];
        redraw();
      });
      actions.appendChild(undoBtn);
      actions.appendChild(clearBtn);
      ctrl1.appendChild(actions);
      body.appendChild(ctrl1);

      const ctrl2 = document.createElement("div");
      ctrl2.className = "mila-sig-controls";
      const weightRow = document.createElement("div");
      weightRow.className = "mila-sig-pillrow";
      PEN_WEIGHTS.forEach((pw) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "mila-sig-swatch" + (st.penWidth === pw.width ? " active" : "");
        b.textContent = `Pen: ${pw.label}`;
        b.addEventListener("click", () => {
          st.penWidth = pw.width;
          renderBody();
        });
        weightRow.appendChild(b);
      });
      ctrl2.appendChild(weightRow);
      body.appendChild(ctrl2);

      const tip = document.createElement("div");
      tip.className = "mila-sig-tip";
      tip.textContent = "Tip: Prefer an instant calligraphy signature without drawing? Switch to the \"Type Signature\" tab above.";
      body.appendChild(tip);
    }

    function renderTypeTab() {
      const inp = document.createElement("input");
      inp.type = "text";
      inp.className = "mila-sig-input";
      inp.placeholder = "Type your full name or initials...";
      inp.value = st.typedName;
      body.appendChild(inp);

      const grid = document.createElement("div");
      grid.className = "mila-sig-stylegrid";

      const previewNodes = [];
      TYPE_STYLES.forEach((ts) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "mila-sig-stylecard" + (st.styleId === ts.id ? " active" : "");

        const prev = document.createElement("div");
        prev.className = "mila-sig-stylepreview";
        prev.style.fontFamily = ts.font;
        prev.style.color = st.inkHex;
        prev.textContent = st.typedName.trim() || "MILA Hospitality";
        previewNodes.push(prev);

        const lbl = document.createElement("div");
        lbl.className = "mila-sig-stylelabel";
        lbl.textContent = ts.label;

        card.appendChild(prev);
        card.appendChild(lbl);
        card.addEventListener("click", () => {
          st.styleId = ts.id;
          renderBody();
        });
        grid.appendChild(card);
      });

      inp.addEventListener("input", () => {
        st.typedName = inp.value;
        const txt = st.typedName.trim() || "MILA Hospitality";
        previewNodes.forEach((n) => { n.textContent = txt; });
      });

      body.appendChild(grid);

      const ctrl = document.createElement("div");
      ctrl.className = "mila-sig-controls";
      ctrl.appendChild(buildInkSwatches(() => renderBody()));
      body.appendChild(ctrl);

      const tip = document.createElement("div");
      tip.className = "mila-sig-tip";
      tip.textContent = "Creates a crisp, transparent-background signature PNG that sits cleanly above the line on every Invoice, Quotation & Service Agreement.";
      body.appendChild(tip);
    }

    function renderUploadTab() {
      const box = document.createElement("div");
      box.className = "mila-sig-uploadbox";

      const fileIn = document.createElement("input");
      fileIn.type = "file";
      fileIn.accept = "image/*";
      fileIn.style.display = "none";

      const pickBtn = document.createElement("button");
      pickBtn.type = "button";
      pickBtn.className = "mila-sig-btn mila-sig-btn-gold";
      pickBtn.textContent = st.uploadImg ? "Choose Another Photo" : "Upload Photo of Paper Signature";
      pickBtn.addEventListener("click", () => fileIn.click());

      const sub = document.createElement("div");
      sub.className = "mila-sig-tip";
      sub.textContent = "Sign on plain white paper with a dark pen, take a clear photo, and upload it here.";

      const previewWrap = document.createElement("div");
      previewWrap.className = "mila-sig-checker";

      function refreshUploadPreview() {
        previewWrap.innerHTML = "";
        if (!st.uploadImg) {
          const empty = document.createElement("span");
          empty.style.cssText = "font-size:12.5px;color:#8c8070;";
          empty.textContent = "No photo selected yet";
          previewWrap.appendChild(empty);
          return;
        }
        st.uploadDataUrl = processUploadedImage(st.uploadImg, st.removeWhiteBg, st.bgThreshold);
        const im = document.createElement("img");
        im.src = st.uploadDataUrl;
        im.alt = "Processed signature preview";
        previewWrap.appendChild(im);
      }

      fileIn.addEventListener("change", (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          const im = new Image();
          im.onload = () => {
            st.uploadImg = im;
            renderBody();
          };
          im.src = reader.result;
        };
        reader.readAsDataURL(f);
      });

      box.appendChild(fileIn);
      box.appendChild(pickBtn);
      box.appendChild(sub);
      box.appendChild(previewWrap);
      refreshUploadPreview();
      body.appendChild(box);

      const ctrl = document.createElement("div");
      ctrl.className = "mila-sig-controls";

      const chkLabel = document.createElement("label");
      chkLabel.style.cssText = "display:inline-flex;align-items:center;gap:7px;font-size:12.5px;font-weight:600;color:#2e2922;cursor:pointer;";
      const chk = document.createElement("input");
      chk.type = "checkbox";
      chk.checked = st.removeWhiteBg;
      chk.addEventListener("change", () => {
        st.removeWhiteBg = chk.checked;
        refreshUploadPreview();
      });
      chkLabel.appendChild(chk);
      chkLabel.appendChild(document.createTextNode("Remove White Paper Background"));
      ctrl.appendChild(chkLabel);

      if (st.uploadImg && st.removeWhiteBg) {
        const rangeWrap = document.createElement("label");
        rangeWrap.style.cssText = "display:inline-flex;align-items:center;gap:6px;font-size:12px;color:#5c5346;";
        rangeWrap.appendChild(document.createTextNode("Cleanliness"));
        const rng = document.createElement("input");
        rng.type = "range";
        rng.min = "155";
        rng.max = "242";
        rng.value = String(st.bgThreshold);
        rng.addEventListener("input", () => {
          st.bgThreshold = Number(rng.value);
          refreshUploadPreview();
        });
        rangeWrap.appendChild(rng);
        ctrl.appendChild(rangeWrap);
      }

      body.appendChild(ctrl);
    }

    function renderTypedToDataUrl() {
      const text = st.typedName.trim();
      if (!text) return "";
      const style = TYPE_STYLES.find((t) => t.id === st.styleId) || TYPE_STYLES[0];
      const c = document.createElement("canvas");
      c.width = 960;
      c.height = 280;
      const ctx = c.getContext("2d");
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.fillStyle = st.inkHex;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      let fontSize = style.size;
      ctx.font = `${fontSize}px ${style.font}`;
      let measured = ctx.measureText(text).width;
      if (measured > 860) {
        fontSize = Math.max(34, Math.floor((fontSize * 860) / measured));
        ctx.font = `${fontSize}px ${style.font}`;
      }
      ctx.fillText(text, c.width / 2, c.height / 2 + 6);
      return trimTransparentCanvas(c, 18, 520);
    }

    function handleSave() {
      let result = "";
      if (st.tab === "draw") {
        if (!st.strokes.length || !activeDrawCanvas) {
          window.alert("Please sign inside the white box first — or tap 'Type Signature' to auto-generate one.");
          return;
        }
        result = trimTransparentCanvas(activeDrawCanvas, 18, 520);
      } else if (st.tab === "type") {
        if (!st.typedName.trim()) {
          window.alert("Please type your name to generate a signature.");
          return;
        }
        result = renderTypedToDataUrl();
      } else if (st.tab === "upload") {
        if (!st.uploadDataUrl) {
          window.alert("Please upload a photo of your signature first.");
          return;
        }
        result = st.uploadDataUrl;
      }

      if (!result) {
        window.alert("Signature is empty. Please draw, type, or upload your signature.");
        return;
      }
      close();
      onSave(result, st.tab === "type" ? st.typedName.trim() : "");
    }

    function renderTabs() {
      tabsBar.innerHTML = "";
      [
        { id: "draw", label: "Draw Signature" },
        { id: "type", label: "Type Signature" },
        { id: "upload", label: "Upload Photo" }
      ].forEach((t) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "mila-sig-tab" + (st.tab === t.id ? " active" : "");
        b.textContent = t.label;
        b.addEventListener("click", () => {
          st.tab = t.id;
          renderTabs();
          renderBody();
        });
        tabsBar.appendChild(b);
      });
    }

    function renderBody() {
      body.innerHTML = "";
      activeDrawCanvas = null;
      if (st.tab === "draw") renderDrawTab();
      else if (st.tab === "type") renderTypeTab();
      else renderUploadTab();
    }

    function renderFoot() {
      foot.innerHTML = "";
      const left = document.createElement("div");
      left.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;";
      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "mila-sig-btn mila-sig-btn-ghost";
      cancelBtn.textContent = "Cancel";
      cancelBtn.addEventListener("click", close);
      left.appendChild(cancelBtn);

      if (opts.currentDataUrl && onRemove) {
        const remBtn = document.createElement("button");
        remBtn.type = "button";
        remBtn.className = "mila-sig-btn mila-sig-btn-danger";
        remBtn.textContent = "Remove Current";
        remBtn.addEventListener("click", () => {
          close();
          onRemove();
        });
        left.appendChild(remBtn);
      }

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "mila-sig-btn mila-sig-btn-gold";
      saveBtn.textContent = "Save Signature to All PDFs";
      saveBtn.addEventListener("click", handleSave);

      foot.appendChild(left);
      foot.appendChild(saveBtn);
    }

    renderTabs();
    renderBody();
    renderFoot();
  }

  window.MilaSignatureStudio = { open };
})();
