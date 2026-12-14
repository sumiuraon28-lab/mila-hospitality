(() => {
  "use strict";

  const STORAGE_KEYS = {
    BUSINESS: "mila_invoice_business_v1",
    RECORDS: "mila_shareholder_records_v1",
    SEQ: "mila_shareholder_seq_v1",
    ACTIVE_DRAFT: "mila_shareholder_active_draft_v2"
  };

  const DOC_TYPES = [
    { id: "LLP_INVESTMENT_PARTNERSHIP", label: "LLP INVESTMENT & PARTNERSHIP AGREEMENT" },
    { id: "SHAREHOLDER_PARTNERSHIP", label: "SHAREHOLDER & PARTNERSHIP AGREEMENT" },
    { id: "PARTNERSHIP_DEED", label: "PARTNERSHIP DEED & EQUITY AGREEMENT" },
    { id: "EQUITY_PROFIT_SHARING", label: "EQUITY SHAREHOLDING & PROFIT-SHARING AGREEMENT" },
    { id: "COFOUNDER_AGREEMENT", label: "CO-FOUNDER & PARTNER AGREEMENT" },
    { id: "INVESTOR_PARTNER", label: "INVESTOR & SILENT PARTNER AGREEMENT" },
    { id: "JOINT_VENTURE", label: "JOINT VENTURE PARTNERSHIP AGREEMENT" }
  ];

  const STATUS_OPTIONS = [
    { id: "DRAFT", label: "Draft" },
    { id: "SHARED", label: "Shared with Partner" },
    { id: "UNDER_REVIEW", label: "Under Review" },
    { id: "SIGNED", label: "Executed & Signed" },
    { id: "ARCHIVED", label: "Archived" }
  ];

  const SEAL_COLORS = [
    { id: "navy", label: "Official Navy Seal", hex: "#15306b" },
    { id: "gold", label: "Royal Bronze Seal", hex: "#85622a" },
    { id: "crimson", label: "Classic Crimson Seal", hex: "#7e1d1d" }
  ];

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
    sealDataUrl: "",
    udyamCertDataUrl: ""
  };

  const LLP_LEGAL_NOTE =
    "NOTE: This is a draft proposal subject to legal review. It does not itself create an LLP partnership or confer ownership in the existing proprietorship. The final LLP agreement and statutory formalities must be completed before the Investor becomes a legal partner.";

  const LLP_EXECUTION_DECLARATION =
    "IN WITNESS WHEREOF, the Promoter / Existing Proprietor and the Investor / Incoming Partner have executed this LLP Investment & Partnership Agreement on the date first written above in the presence of the undersigned witnesses.";

  const LLP_2PCT_CLAUSES = [
    {
      title: "INVESTMENT & OWNERSHIP",
      body:
        "The Investor agrees to contribute ₹1,00,000 (Rupees One Lakh Only) towards the proposed Mila Hospitality Consultant LLP.\n" +
        "In consideration of this investment, the Investor shall be entitled to a 2% partnership interest in the LLP, subject to incorporation, valuation, admission and execution of the definitive LLP agreement.\n" +
        "The agreed 2% interest shall be formally recorded in the LLP agreement and relevant statutory records."
    },
    {
      title: "PROFIT-SHARING RIGHTS",
      body:
        "1. The Investor shall be entitled to 2% of the distributable profits of Mila Hospitality Consultant LLP.\n" +
        "2. Profit distribution shall be subject to the company's financial performance, statutory obligations, expenses, taxes and working capital requirements.\n" +
        "3. There shall be no guaranteed monthly income or fixed return on investment.\n" +
        "4. The remaining 98% of distributable profits shall be allocated to the other partners according to their agreed profit-sharing ratios."
    },
    {
      title: "LONG-TERM PARTNERSHIP",
      body:
        "The Investor shall remain a valued partner of Mila Hospitality Consultant LLP for the long term.\n" +
        "The 2% partnership interest shall continue unless transferred, surrendered or otherwise terminated in accordance with the LLP agreement and applicable law.\n" +
        "The intention of both parties is to establish a lasting professional association and participate in the long-term growth and success of Mila Hospitality Consultant."
    },
    {
      title: "MANAGEMENT & OPERATIONAL RIGHTS",
      body:
        "1. Day-to-day business operations shall remain under the control of the designated management team.\n" +
        "2. The Investor shall not interfere in routine operational decisions.\n" +
        "3. The Investor shall not independently enter into contracts, make financial commitments or represent the LLP without written authorisation.\n" +
        "4. The Investor shall be entitled to receive agreed financial updates and business performance reports.\n" +
        "5. Voting and reserved decision-making rights shall be governed by the definitive LLP agreement."
    },
    {
      title: "CONFIDENTIALITY",
      body:
        "The Investor agrees to maintain confidentiality regarding all business strategies, client details, financial records, staffing networks, consulting proposals, operational systems and internal documents.\n" +
        "No confidential information shall be disclosed to unauthorised third parties."
    },
    {
      title: "FUTURE EXPANSION",
      body:
        "The Investor's agreed partnership interest shall be governed by the LLP agreement in the event of business expansion, additional investments, new locations or new service divisions.\n" +
        "Any dilution or alteration of the Investor's agreed 2% interest shall follow the procedures and protections specified in the LLP agreement and applicable law."
    },
    {
      title: "TRANSFER & EXIT POLICY",
      body:
        "1. The Investor shall not transfer or sell the partnership interest without following the agreed legal transfer procedure.\n" +
        "2. Existing partners shall have the agreed first opportunity to purchase the interest, subject to applicable law.\n" +
        "3. Any exit or withdrawal shall be documented in writing.\n" +
        "4. The value of the partnership interest shall be determined through a mutually agreed valuation process.\n" +
        "5. There shall be no automatic guarantee of investment refund or buyback.\n" +
        "6. Settlement shall be made in accordance with the LLP agreement and applicable law."
    },
    {
      title: "DEATH & SUCCESSION",
      body:
        "In the event of the Investor's death, financial entitlements shall be handled according to applicable law and the LLP agreement.\n" +
        "Legal heirs shall not automatically receive management rights or partner status unless admitted through the applicable legal process."
    },
    {
      title: "DISPUTE RESOLUTION",
      body:
        "Both parties shall initially attempt to resolve disputes through mutual discussion.\n" +
        "If a dispute remains unresolved, it shall be referred to arbitration under the Arbitration and Conciliation Act, 1996, as amended.\n" +
        "The seat of arbitration shall be Bengaluru, Karnataka, and proceedings shall be conducted in English."
    },
    {
      title: "LEGAL CONDITIONS",
      body:
        "1. Mila Hospitality Consultant currently operates as a sole proprietorship.\n" +
        "2. A sole proprietorship cannot legally issue a 2% shareholder interest.\n" +
        "3. The parties intend to establish Mila Hospitality Consultant LLP and formally admit the Investor as a partner.\n" +
        "4. This agreement shall become effective as a partnership agreement only after the LLP is incorporated and the necessary legal documents are executed.\n" +
        "5. The existing business, its assets, goodwill, contracts and liabilities shall be transferred or dealt with separately through appropriate legal documentation.\n" +
        "6. The definitive LLP agreement shall specify capital contributions, profit-sharing ratios, management rights, liabilities and exit conditions.\n" +
        "7. All applicable statutory filings, taxes and registration requirements shall be completed."
    },
    {
      title: "FINAL DECLARATION",
      body:
        "Mila Hospitality Consultant welcomes the Investor as a valued part of its long-term business journey.\n" +
        "The investment of ₹1,00,000 represents a proposed 2% partnership interest in the LLP.\n" +
        "Both parties acknowledge that the purpose of this arrangement is to build a long-term professional relationship based on trust, transparency, mutual respect and shared business growth.\n" +
        "At Mila, we believe in building partnerships, not just business relationships. Your investment makes you a part of our journey, and we look forward to growing together."
    }
  ];

  const DEFAULT_PREAMBLE =
    "THIS SHAREHOLDER & PARTNERSHIP AGREEMENT (\"Agreement\") is made and entered into on the Effective Date stated above at Bengaluru, Karnataka, India, by and between the Founder / Managing Partner representing MILA Hospitality Consultant (\"First Party\") and the Partner / Shareholder(s) detailed in the Equity & Capital Schedule below (\"Second Party\").\n\n" +
    "WHEREAS the Parties wish to formalize their equity shareholding, capital contribution, profit and loss sharing, governance rights, operational responsibilities, confidentiality, and exit terms in a transparent, legally binding manner; NOW THEREFORE, in consideration of the mutual covenants herein contained, the Parties hereby agree as follows:";

  const DEFAULT_EXECUTION_DECLARATION =
    "IN WITNESS WHEREOF, the Parties hereto have set their respective hands, signatures, and official company seal on this Executive Legal Bond Sheet on the date and place first written above, in the presence of the undersigned witnesses, confirming full understanding and binding acceptance of all clauses herein.";

  const DEFAULT_CLAUSES = [
    {
      title: "Business Name, Nature & Principal Office",
      body:
        "The Partnership / Venture shall operate under the trade name and style stated in this Agreement, engaged in Hospitality Consultancy, Turnkey Pre-Opening Advisory, Bar & Beverage Engineering, Menu & SOP Development, Training Academies, and Hospitality Recruitment across India. The principal place of business shall be in Bengaluru, Karnataka, or such other locations as mutually agreed in writing."
    },
    {
      title: "Capital Contribution & Shareholding Structure",
      body:
        "Each Partner / Shareholder shall contribute the capital amount and hold the exact Equity Shareholding Percentage set out in the Equity & Capital Schedule above. Any additional capital infusion required for expansion shall be mutually approved in writing, and equity dilution (if any) shall be proportionate unless otherwise agreed by unanimous written consent."
    },
    {
      title: "Profit & Loss Distribution and Drawings",
      body:
        "Net distributable profits (after deducting operating expenses, salaries, taxes, vendor payables, and an agreed working-capital reserve) and net losses shall be shared strictly in accordance with the Profit / Loss Share percentages listed in the Schedule. Profit distributions shall be settled quarterly or annually upon reconciliation of books of accounts."
    },
    {
      title: "Roles, Management Authority & Banking",
      body:
        "Day-to-day strategic leadership, client contracting, brand representation, and consultancy execution shall be managed in accordance with each Partner's designated role. Bank accounts shall be operated in the name of the firm/venture, with single or joint signing limits established by written Partner resolution. No Partner shall pledge firm credit, take loans, or execute personal guarantees in the firm's name without prior written consent of all Partners."
    },
    {
      title: "Voting Rights & Reserved Matters",
      body:
        "Routine operational decisions shall be taken by the Managing Partner(s). However, the following Reserved Matters shall require unanimous written consent of all Shareholders / Partners: (a) issuing new shares or admitting a new partner; (b) taking institutional debt or creating security over firm assets; (c) selling, licensing, or transferring core brand intellectual property; (d) changing profit-sharing ratios; or (e) dissolving or merging the venture."
    },
    {
      title: "Lock-In Period, Transfer of Shares & Right of First Refusal",
      body:
        "All Partners agree to honor the Lock-In Period stated above during which equity shall not be transferred to any third party. Thereafter, if any Shareholder desires to sell or exit, they shall first offer their shares in writing to the existing Partner(s) (Right of First Refusal) at fair market value mutually agreed or certified by an independent Chartered Accountant. No external third party may be inducted without unanimous written approval."
    },
    {
      title: "Confidentiality, Non-Compete & Intellectual Property",
      body:
        "All client lists, financial models, SOP manuals, cocktail/culinary recipes, pricing proposals, candidate databases, digital platforms, and brand trademarks developed for or under MILA Hospitality Consultant remain exclusive intellectual property of the firm. During the partnership and for twenty-four (24) months following exit, no departing Partner shall solicit active clients/staff or disclose confidential trade secrets."
    },
    {
      title: "Books of Accounts, Audit & Transparency",
      body:
        "Proper books of accounts, GST/tax filings, bank statements, and client invoicing records shall be maintained accurately at the principal office and made open to inspection by every Shareholder / Partner upon reasonable notice. Annual financial statements shall be reviewed by a qualified Chartered Accountant."
    },
    {
      title: "Exit, Buyout, Retirement & Termination",
      body:
        "A Partner wishing to retire or exit post lock-in shall provide sixty (60) days' prior written notice. In the event of voluntary exit, material breach, gross misconduct, or incapacity, the continuing Partner(s) shall have the option to buy out the outgoing Partner's share as per fair audited valuation settled in mutually agreed tranches, without disrupting ongoing client commitments."
    },
    {
      title: "Governing Law, Arbitration & Jurisdiction",
      body:
        "This Agreement shall be governed by and construed in accordance with the laws of India (including the Indian Partnership Act, 1932 / Companies Act, 2013 as applicable). Any dispute arising hereunder shall first be resolved amicably within thirty (30) days, failing which it shall be referred to sole arbitration under the Arbitration and Conciliation Act, 1996, seated in Bengaluru, Karnataka, with courts at Bengaluru having exclusive jurisdiction."
    }
  ];

  const CLAUSE_PRESETS = [
    {
      label: "+ Partner Monthly Remuneration",
      title: "Working Partner Salary & Remuneration",
      body: "Active working Partner(s) dedicating full-time operational involvement to the venture shall be entitled to a mutually agreed monthly remuneration / consultancy draw, reviewed annually based on firm revenue and profitability, prior to distribution of residual net profits."
    },
    {
      label: "+ Sweat Equity & Vesting",
      title: "Sweat Equity & 36-Month Vesting Schedule",
      body: "Equity allotted against active contribution or advisory effort shall vest over thirty-six (36) months with a twelve (12) month initial cliff (one-third vesting upon completion of 12 continuous months, and the balance vesting evenly on a quarterly basis). Unvested shares upon early departure shall revert back to the firm at nominal face value."
    },
    {
      label: "+ Silent / Financial Investor",
      title: "Silent / Financial Partner Rights & Non-Interference",
      body: "The Investor / Silent Partner contributes agreed financial capital and receives scheduled quarterly MIS financial updates and agreed profit distributions, without day-to-day operational interference. Operational control, hiring, vendor negotiation, and client execution remain exclusively with the Managing Partner."
    },
    {
      label: "+ Deadlock Resolution",
      title: "Deadlock Resolution Mechanism",
      body: "In the event of an unresolved deadlock on any Reserved Matter lasting beyond thirty (30) days, the Parties shall appoint a neutral independent mediator or Chartered Accountant within fifteen (15) days to facilitate resolution or fair buyout valuation."
    },
    {
      label: "+ Dissolution & Settlement",
      title: "Dissolution & Distribution of Assets",
      body: "Upon mutual written decision to dissolve the venture, all statutory dues, employee salaries, and third-party vendor liabilities shall be settled first, followed by repayment of Partner capital accounts, and any surplus assets shall be distributed strictly in proportion to the Partners' Equity Shareholding."
    }
  ];

  function uid(prefix) {
    return (prefix || "sha") + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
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

  function formatInr(val) {
    const raw = String(val || "").replace(/[^0-9.]/g, "");
    const num = Number(raw);
    if (!raw || Number.isNaN(num)) return String(val || "—");
    try {
      return "₹" + num.toLocaleString("en-IN", { maximumFractionDigits: 2 });
    } catch {
      return "₹" + num;
    }
  }

  function parseNum(val) {
    const n = Number(String(val || "").replace(/[^0-9.]/g, ""));
    return Number.isFinite(n) ? n : 0;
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
      if (
        key === STORAGE_KEYS.BUSINESS &&
        window.MilaBillingCloudSync &&
        typeof window.MilaBillingCloudSync.pushKey === "function"
      ) {
        window.MilaBillingCloudSync.pushKey(key, value);
      }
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

  function getDocLabel(id) {
    const found = DOC_TYPES.find((d) => d.id === id);
    return found ? found.label : "SHAREHOLDER & PARTNERSHIP AGREEMENT";
  }

  function getStatusLabel(id) {
    const found = STATUS_OPTIONS.find((s) => s.id === id);
    return found ? found.label : "Draft";
  }

  function getSealColorHex(id) {
    const found = SEAL_COLORS.find((c) => c.id === id);
    return found ? found.hex : SEAL_COLORS[0].hex;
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

  function compressStampFile(file, maxEdge) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith("image/")) {
        reject(new Error("Please choose a clear photo of your company rubber stamp (JPG/PNG)."));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read image."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Invalid image file."));
        img.onload = () => {
          let w = img.naturalWidth || img.width || 1;
          let h = img.naturalHeight || img.height || 1;
          const limit = maxEdge || 420;
          if (w > limit || h > limit) {
            const s = limit / Math.max(w, h);
            w = Math.max(1, Math.round(w * s));
            h = Math.max(1, Math.round(h * s));
          }
          const c = document.createElement("canvas");
          c.width = w;
          c.height = h;
          const ctx = c.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          // Clean white paper background into transparent rubber stamp
          const imgData = ctx.getImageData(0, 0, w, h);
          const d = imgData.data;
          for (let i = 0; i < d.length; i += 4) {
            const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            if (lum > 218) {
              d[i + 3] = 0;
            } else if (lum > 176) {
              d[i + 3] = Math.round(d[i + 3] * ((218 - lum) / 42));
            }
          }
          ctx.putImageData(imgData, 0, 0);
          resolve(c.toDataURL("image/png"));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function compressLogoFile(file, maxEdge) {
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
            const s = maxEdge / Math.max(w, h);
            w = Math.max(1, Math.round(w * s));
            h = Math.max(1, Math.round(h * s));
          }
          const c = document.createElement("canvas");
          c.width = w;
          c.height = h;
          c.getContext("2d").drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL("image/png", 0.9));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // =========================================================================
  // OFFICIAL CIRCULAR MILA COMPANY SEAL RENDERER (Canvas — for both Preview & PDF)
  // =========================================================================
  function drawCurvedArcText(ctx, text, cx, cy, radius, startAngle, endAngle, isBottom) {
    const str = String(text || "").trim().toUpperCase();
    if (!str) return;
    const chars = str.split("");
    const totalSpan = endAngle - startAngle;
    const step = chars.length > 1 ? totalSpan / (chars.length - 1) : 0;

    chars.forEach((ch, idx) => {
      const angle = isBottom
        ? endAngle - idx * step
        : startAngle + idx * step;
      ctx.save();
      ctx.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
      ctx.rotate(isBottom ? angle - Math.PI / 2 : angle + Math.PI / 2);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    });
  }

  function renderOfficialSealDataUrl(opts) {
    const size = 340;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");
    const cx = size / 2;
    const cy = size / 2;
    const color = opts.colorHex || "#15306b";
    const topText = (opts.topText || "MILA HOSPITALITY CONSULTANT").trim().toUpperCase();
    const bottomText = (opts.bottomText || "BENGALURU • INDIA").trim().toUpperCase();
    const centerTitle = (opts.centerTitle || "OFFICIAL SEAL").trim().toUpperCase();
    const centerSub = (opts.centerSub || "PARTNER AGREEMENT").trim().toUpperCase();
    const regNo = (opts.regNo || "").trim().toUpperCase();

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.88;

    // Outer heavy ring
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 152, 0, Math.PI * 2);
    ctx.stroke();

    // Fine inner ring 1
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, 143, 0, Math.PI * 2);
    ctx.stroke();

    // Inner text track boundary ring
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 102, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle dashed decorative inner ring
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(cx, cy, 95, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Side stars
    ctx.font = "bold 18px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("★", cx - 122, cy + 2);
    ctx.fillText("★", cx + 122, cy + 2);

    // Top curved text
    const topFontSize = topText.length > 26 ? 15 : 17.5;
    ctx.font = `bold ${topFontSize}px 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`;
    const topHalfSpan = Math.min(Math.PI * 0.43, Math.max(Math.PI * 0.24, topText.length * 0.047));
    drawCurvedArcText(ctx, topText, cx, cy, 123, -Math.PI / 2 - topHalfSpan, -Math.PI / 2 + topHalfSpan, false);

    // Bottom curved text
    const botFontSize = bottomText.length > 22 ? 14 : 16;
    ctx.font = `bold ${botFontSize}px 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`;
    const botHalfSpan = Math.min(Math.PI * 0.38, Math.max(Math.PI * 0.2, bottomText.length * 0.048));
    drawCurvedArcText(ctx, bottomText, cx, cy, 124, Math.PI / 2 - botHalfSpan, Math.PI / 2 + botHalfSpan, true);

    // Center MILA Monogram + Official Seal label
    ctx.font = "bold 30px Georgia, serif";
    ctx.fillText("MILA", cx, cy - 30);

    // Thin horizontal gold/ink dividers
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - 64, cy - 11);
    ctx.lineTo(cx + 64, cy - 11);
    ctx.moveTo(cx - 64, cy + 26);
    ctx.lineTo(cx + 64, cy + 26);
    ctx.stroke();

    ctx.font = "bold 14.5px 'Plus Jakarta Sans', -apple-system, sans-serif";
    ctx.fillText(centerTitle, cx, cy + 8);

    ctx.font = "700 10.5px 'Plus Jakarta Sans', -apple-system, sans-serif";
    ctx.fillText(regNo ? regNo.slice(0, 22) : centerSub.slice(0, 22), cx, cy + 42);

    ctx.restore();
    return c.toDataURL("image/png");
  }

  // =========================================================================
  // PURE-JS 150-DPI MULTI-PAGE A4 PDF GENERATOR (Executive Bond Paper + Seal)
  // =========================================================================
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

  function drawBondPaperTexture(ctx, W, H) {
    // Rich warm Executive Legal Bond Paper base
    ctx.fillStyle = "#fbf6e9";
    ctx.fillRect(0, 0, W, H);

    // Subtle woven bond-paper linen cross-lines
    ctx.save();
    ctx.strokeStyle = "rgba(164, 134, 82, 0.055)";
    ctx.lineWidth = 1;
    for (let x = 28; x < W - 28; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 28);
      ctx.lineTo(x, H - 28);
      ctx.stroke();
    }
    for (let y = 28; y < H - 28; y += 24) {
      ctx.beginPath();
      ctx.moveTo(28, y);
      ctx.lineTo(W - 28, y);
      ctx.stroke();
    }

    // Subtle parchment edge vignette
    const vGrad = ctx.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, H * 0.72);
    vGrad.addColorStop(0, "rgba(255, 253, 248, 0.22)");
    vGrad.addColorStop(1, "rgba(181, 148, 91, 0.08)");
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, W, H);

    // Double Ornamental Legal Gold Frame
    ctx.strokeStyle = "#9f7d40";
    ctx.lineWidth = 3.2;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    ctx.strokeStyle = "#d8c49e";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(35, 35, W - 70, H - 70);

    // Classic Corner Brackets + Gold Medallion Squares
    ctx.fillStyle = "#9f7d40";
    const cSz = 11;
    [
      [24, 24],
      [W - 24 - cSz, 24],
      [24, H - 24 - cSz],
      [W - 24 - cSz, H - 24 - cSz]
    ].forEach(([cx, cy]) => ctx.fillRect(cx, cy, cSz, cSz));

    ctx.strokeStyle = "#8a682d";
    ctx.lineWidth = 2.4;
    const bLen = 28;
    // Top-left bracket
    ctx.beginPath(); ctx.moveTo(42, 42 + bLen); ctx.lineTo(42, 42); ctx.lineTo(42 + bLen, 42); ctx.stroke();
    // Top-right bracket
    ctx.beginPath(); ctx.moveTo(W - 42 - bLen, 42); ctx.lineTo(W - 42, 42); ctx.lineTo(W - 42, 42 + bLen); ctx.stroke();
    // Bottom-left bracket
    ctx.beginPath(); ctx.moveTo(42, H - 42 - bLen); ctx.lineTo(42, H - 42); ctx.lineTo(42 + bLen, H - 42); ctx.stroke();
    // Bottom-right bracket
    ctx.beginPath(); ctx.moveTo(W - 42 - bLen, H - 42); ctx.lineTo(W - 42, H - 42); ctx.lineTo(W - 42, H - 42 - bLen); ctx.stroke();

    ctx.restore();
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
    const title = escapePdfStr((meta && meta.title) || "MILA Shareholder & Partnership Agreement");
    const author = escapePdfStr((meta && meta.author) || "MILA Hospitality Consultant");
    const subject = escapePdfStr((meta && meta.subject) || "Executive Shareholder & Partnership Agreement (A4 Bond Paper)");
    offsets.push(offset);
    pushStr(
      `${infoObj} 0 obj\n<< /Title (${title}) /Author (${author}) /Subject (${subject}) /Creator (MILA Executive Admin Console) >>\nendobj\n`
    );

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
    chunks.forEach((c) => {
      out.set(c, pos);
      pos += c.length;
    });
    return new Blob([out], { type: "application/pdf" });
  }

  async function generateShareholderPdfBlob(doc, biz, defaultLogoPath) {
    const W = 1240;
    const H = 1754;
    const M = 78;
    const CW = W - M * 2;
    const FOOTER_H = 66;
    const paperStyle = doc.paperStyle || "bond";
    const isBondPaper = paperStyle === "bond";
    const isStampPaper = paperStyle === "stamp";
    const SAFE_BOTTOM = isBondPaper ? H - FOOTER_H - 58 : H - FOOTER_H - 28;

    const sealDataUrl = doc.showSeal !== false
      ? (doc.sealMode === "custom" && biz.sealDataUrl
          ? biz.sealDataUrl
          : renderOfficialSealDataUrl({
              colorHex: getSealColorHex(doc.sealColor),
              topText: doc.sealTopText || biz.name || "MILA HOSPITALITY CONSULTANT",
              bottomText: doc.sealBottomText || doc.executionPlace || "BENGALURU • INDIA",
              centerTitle: doc.sealCenterTitle || "OFFICIAL SEAL",
              centerSub: "PARTNER COPY",
              regNo: biz.udyamNumber || ""
            }))
      : "";

    const partners = Array.isArray(doc.partners) ? doc.partners : [];
    const partnerSigPromises = partners.map((p) => loadImageSafe(p.signatureDataUrl || ""));

    const [logoImg, founderSigImg, sealImg, udyamCertImg, ...partnerSigImgs] = await Promise.all([
      loadImageSafe(biz.logoDataUrl || defaultLogoPath || "./icon-192.png"),
      loadImageSafe(biz.signatureDataUrl || ""),
      loadImageSafe(sealDataUrl),
      loadImageSafe(biz.udyamCertDataUrl || ""),
      ...partnerSigPromises
    ]);

    const canvases = [];
    let canvas, ctx, y;

    function startNewPage(isFirst) {
      canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      ctx = canvas.getContext("2d");
      canvases.push(canvas);

      if (isBondPaper) {
        drawBondPaperTexture(ctx, W, H);
        if (logoImg) {
          ctx.save();
          ctx.globalAlpha = 0.045;
          const wmSize = 370;
          ctx.drawImage(logoImg, (W - wmSize) / 2, (H - wmSize) / 2 - 16, wmSize, wmSize);
          ctx.restore();
        }
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, W, H);
        if (!isStampPaper || !isFirst) {
          const grad = ctx.createLinearGradient(0, 0, W, 0);
          grad.addColorStop(0, "#7e5f2d");
          grad.addColorStop(0.5, "#d6bd96");
          grad.addColorStop(1, "#7e5f2d");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, W, 16);
        }
      }

      if (!isFirst) {
        const topOffset = isBondPaper ? 70 : 54;
        ctx.textAlign = "left";
        ctx.fillStyle = "#8a682d";
        ctx.font = "bold 15.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(`${getDocLabel(doc.docType)}  —  ${biz.name || "MILA Hospitality Consultant"}`, M, topOffset);
        ctx.textAlign = "right";
        ctx.fillStyle = "#766d5f";
        ctx.font = "600 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(`Ref: ${doc.docNumber || "—"}`, W - M, topOffset);
        ctx.strokeStyle = "#dfd0b4";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(M, topOffset + 14);
        ctx.lineTo(W - M, topOffset + 14);
        ctx.stroke();
        y = topOffset + 52;
      } else if (isStampPaper) {
        // Blank top region on Page 1 for physical ₹100 / ₹200 Non-Judicial Stamp Paper header
        y = 470;
      } else {
        y = isBondPaper ? 78 : 56;
      }
    }

    startNewPage(true);

    // ---- EXECUTIVE LETTERHEAD MASTHEAD (Sized cleanly for A4 Bond Paper) ----
    let brandTextX = M;
    if (logoImg) {
      ctx.save();
      drawRoundedRect(ctx, M, y, 88, 88, 14);
      ctx.fillStyle = "#141816";
      ctx.fill();
      ctx.clip();
      ctx.drawImage(logoImg, M, y, 88, 88);
      ctx.restore();
      ctx.strokeStyle = "#b5945b";
      ctx.lineWidth = 2.2;
      drawRoundedRect(ctx, M, y, 88, 88, 14);
      ctx.stroke();
      brandTextX = M + 106;
    }

    let leftY = y + 24;
    ctx.textAlign = "left";
    ctx.fillStyle = "#161411";
    ctx.font = "bold 26px Georgia, serif";
    ctx.fillText((biz.name || "MILA HOSPITALITY CONSULTANT").toUpperCase(), brandTextX, leftY);
    leftY += 20;

    if (biz.tagline) {
      ctx.fillStyle = "#8a682d";
      ctx.font = "bold 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(biz.tagline.toUpperCase(), brandTextX, leftY);
      leftY += 18;
    }

    ctx.fillStyle = "#4c453c";
    ctx.font = "14.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const metaLines = [];
    if (biz.address) metaLines.push(...wrapCanvasText(ctx, biz.address, 500));
    const contactLine = [biz.phone, biz.email].filter(Boolean).join("   |   ");
    if (contactLine) metaLines.push(contactLine);
    if (biz.website) metaLines.push(biz.website);
    const taxParts = [
      biz.gstin ? `GSTIN: ${biz.gstin}` : "",
      biz.pan ? `PAN: ${biz.pan}` : ""
    ].filter(Boolean);
    if (taxParts.length) metaLines.push(taxParts.join("   |   "));
    metaLines.slice(0, 3).forEach((ln) => {
      ctx.fillText(ln, brandTextX, leftY);
      leftY += 18;
    });
    if (biz.udyamNumber) {
      ctx.fillStyle = "#7c5e2b";
      ctx.font = "bold 14px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(`MSME / Udyam Reg. No: ${biz.udyamNumber}`, brandTextX, leftY + 1);
      leftY += 18;
    }

    // Right side: Executive Document Badge + Meta
    const rightX = W - M;
    let rightY = y + 16;
    ctx.textAlign = "right";
    const statusText = getStatusLabel(doc.status).toUpperCase();
    ctx.font = "bold 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    const pillW = ctx.measureText(statusText).width + 24;
    const isSigned = doc.status === "SIGNED";
    drawRoundedRect(ctx, rightX - pillW, rightY - 16, pillW, 24, 12);
    ctx.fillStyle = isSigned ? "#e8f7ef" : "#181613";
    ctx.fill();
    ctx.strokeStyle = isSigned ? "#8fd1b0" : "#b5945b";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = isSigned ? "#16653d" : "#e5cb9f";
    ctx.fillText(statusText, rightX - 12, rightY);
    rightY += 27;

    const formattedDate = doc.effectiveDate ? formatDisplayDate(doc.effectiveDate) : "__________________";
    const metaPairs = [
      ["Agreement Ref:", doc.docNumber || "—"],
      ["Date:", formattedDate],
      ["Place:", doc.executionPlace || "Bengaluru, Karnataka"],
      doc.stampRef ? ["e-Stamp / Bond No:", doc.stampRef] : null
    ].filter(Boolean);

    metaPairs.forEach(([k, v]) => {
      ctx.font = "600 14px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillStyle = "#766d5f";
      ctx.fillText(k, rightX - 190, rightY);
      ctx.font = "bold 14px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillStyle = "#171410";
      ctx.fillText(v, rightX, rightY);
      rightY += 20;
    });

    y = Math.max(leftY, rightY, y + 96) + 12;

    // Double gold divider under letterhead
    ctx.strokeStyle = "#b5945b";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(M, y); ctx.lineTo(W - M, y); ctx.stroke();
    ctx.strokeStyle = "#e6d8be";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(M, y + 4); ctx.lineTo(W - M, y + 4); ctx.stroke();
    y += 32;

    // ---- CENTERED FORMAL DEED TITLE + SUBTITLE BADGE ----
    const docTitleText = getDocLabel(doc.docType);
    ctx.textAlign = "center";
    ctx.fillStyle = "#171410";
    ctx.font = "bold 25px Georgia, serif";
    ctx.fillText(docTitleText, W / 2, y);
    y += 14;

    if (doc.docSubtitle && doc.docSubtitle.trim()) {
      const subText = doc.docSubtitle.trim().toUpperCase();
      ctx.font = "bold 14.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      const subW = Math.min(CW - 60, ctx.measureText(subText).width + 38);
      drawRoundedRect(ctx, W / 2 - subW / 2, y, subW, 28, 14);
      ctx.fillStyle = "#f4e8ce";
      ctx.fill();
      ctx.strokeStyle = "#b5945b";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = "#745420";
      ctx.fillText(subText, W / 2, y + 19);
      y += 40;
    } else {
      ctx.strokeStyle = "#b5945b";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 170, y);
      ctx.lineTo(W / 2 + 170, y);
      ctx.stroke();
      y += 20;
    }

    // ---- VENTURE / PROPOSED LLP SUMMARY BOX ----
    const isLlpMode = doc.docType === "LLP_INVESTMENT_PARTNERSHIP";
    const ventureLines = [
      [isLlpMode ? "PROPOSED LLP NAME" : "VENTURE / ENTITY NAME", doc.entityName || "Mila Hospitality Consultant LLP"],
      ["BUSINESS SCOPE", doc.ventureScope || "Hospitality Consultancy, Pre-Opening & Recruitment"],
      [isLlpMode ? "INVESTOR CONTRIBUTION" : "TOTAL CAPITAL POOL", doc.totalCapital ? formatInr(doc.totalCapital) : "As per Schedule Below"],
      [isLlpMode ? "INTEREST & TERM" : "LOCK-IN / TERM", [doc.lockInPeriod || "", doc.agreementTerm || ""].filter(Boolean).join(" • ") || "Long-Term Partnership"]
    ];
    const boxH = 98;
    drawRoundedRect(ctx, M, y, CW, boxH, 9);
    ctx.fillStyle = isBondPaper ? "rgba(255, 252, 245, 0.86)" : "#faf7f0";
    ctx.fill();
    ctx.strokeStyle = "#d5c19c";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const halfW = CW / 2;
    ctx.strokeStyle = "#e6d8be";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(M + halfW, y + 10);
    ctx.lineTo(M + halfW, y + boxH - 10);
    ctx.moveTo(M + 12, y + boxH / 2);
    ctx.lineTo(W - M - 12, y + boxH / 2);
    ctx.stroke();

    ventureLines.forEach(([lbl, val], idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cellX = M + col * halfW + 16;
      const cellY = y + row * (boxH / 2) + 19;
      ctx.textAlign = "left";
      ctx.fillStyle = "#8a682d";
      ctx.font = "bold 11.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(lbl, cellX, cellY);
      ctx.fillStyle = "#171410";
      ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      const clipped = wrapCanvasText(ctx, val, halfW - 30)[0] || "—";
      ctx.fillText(clipped, cellX, cellY + 19);
    });
    y += boxH + 18;

    // ---- BETWEEN: PARTIES SUMMARY CARDS (Promoter & Investor / Partners) ----
    if (partners.length >= 2) {
      if (y + 132 > SAFE_BOTTOM) startNewPage(false);
      ctx.textAlign = "left";
      ctx.fillStyle = "#8a682d";
      ctx.font = "bold 12.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText("BETWEEN THE FOLLOWING PARTIES", M, y);
      y += 12;

      const pGap = 24;
      const pCardW = (CW - pGap) / 2;
      const pCardH = 104;
      [partners[0], partners[1]].forEach((pt, pIdx) => {
        const px = M + pIdx * (pCardW + pGap);
        drawRoundedRect(ctx, px, y, pCardW, pCardH, 8);
        ctx.fillStyle = isBondPaper ? "rgba(255, 253, 248, 0.9)" : "#faf7f0";
        ctx.fill();
        ctx.strokeStyle = "#d5c19c";
        ctx.lineWidth = 1.3;
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.fillStyle = "#8a682d";
        ctx.font = "bold 11.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        const roleHeading = (pt.role || (pIdx === 0 ? "PROMOTER / EXISTING PROPRIETOR" : "INVESTOR / INCOMING PARTNER")).toUpperCase();
        ctx.fillText(wrapCanvasText(ctx, roleHeading, pCardW - 24)[0] || roleHeading, px + 14, y + 21);

        ctx.fillStyle = "#171410";
        ctx.font = "bold 15.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        const displayName = pt.name && pt.name.trim() ? pt.name.trim() : "______________________________";
        ctx.fillText(`Name: ${wrapCanvasText(ctx, displayName, pCardW - 86)[0] || displayName}`, px + 14, y + 48);

        ctx.fillStyle = "#463f35";
        ctx.font = "14px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        const displayAddr = pt.address && pt.address.trim() ? pt.address.trim() : "______________________________";
        ctx.fillText(`Address: ${wrapCanvasText(ctx, displayAddr, pCardW - 96)[0] || displayAddr}`, px + 14, y + 72);

        const rightStat = [
          pt.capital ? `Contribution: ${formatInr(pt.capital)}` : "",
          `Interest: ${parseNum(pt.equityPct)}%`,
          pt.idNumber ? `PAN/ID: ${pt.idNumber}` : ""
        ].filter(Boolean).join("   •   ");
        ctx.fillStyle = "#7c5e2b";
        ctx.font = "bold 12.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(wrapCanvasText(ctx, rightStat, pCardW - 28)[0] || rightStat, px + 14, y + 93);
      });
      y += pCardH + 18;
    }

    // ---- PREAMBLE (Optional — hidden cleanly if blank) ----
    if (doc.preamble && doc.preamble.trim()) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#363028";
      ctx.font = "italic 15.5px Georgia, serif";
      const preLines = wrapCanvasText(ctx, doc.preamble.trim(), CW);
      preLines.forEach((ln) => {
        if (y > SAFE_BOTTOM) startNewPage(false);
        ctx.fillText(ln, M, y);
        y += 22;
      });
      y += 12;
    }

    // ---- PARTNERS & SHAREHOLDING SCHEDULE TABLE (Shown for 3+ partners or General Shareholder Deed) ----
    if (partners.length > 2 || (!isLlpMode && partners.length > 0)) {
      if (y + 150 > SAFE_BOTTOM) startNewPage(false);
      ctx.textAlign = "left";
      ctx.fillStyle = "#8a682d";
      ctx.font = "bold 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText("SCHEDULE I — SHAREHOLDERS / PARTNERS & EQUITY STRUCTURE", M, y);
      y += 12;

      const cols = [
        { x: M, w: 330, label: "PARTNER / SHAREHOLDER" },
        { x: M + 330, w: 230, label: "ROLE & ID / PAN" },
        { x: M + 560, w: 200, label: "CAPITAL (₹)", align: "right" },
        { x: M + 760, w: 162, label: "EQUITY %", align: "right" },
        { x: M + 922, w: 162, label: "PROFIT %", align: "right" }
      ];

      drawRoundedRect(ctx, M, y, CW, 34, 6);
      ctx.fillStyle = "#181613";
      ctx.fill();
      ctx.fillStyle = "#e8d1a7";
      ctx.font = "bold 12.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      cols.forEach((c) => {
        ctx.textAlign = c.align || "left";
        const tx = c.align === "right" ? c.x + c.w - 14 : c.x + 14;
        ctx.fillText(c.label, tx, y + 21);
      });
      y += 35;

      let totalCap = 0;
      let totalEq = 0;
      let totalPr = 0;

      partners.forEach((p, idx) => {
        totalCap += parseNum(p.capital);
        totalEq += parseNum(p.equityPct);
        totalPr += parseNum(p.profitPct);

        const nameLine = p.name || `Partner ${idx + 1}`;
        const contactMeta = [p.address, p.phone].filter(Boolean).join(" • ");
        const roleLine = p.role || "Partner / Shareholder";
        const idLine = p.idNumber ? `PAN/ID: ${p.idNumber}` : "";
        const rowH = contactMeta || idLine ? 56 : 42;

        if (y + rowH > SAFE_BOTTOM) startNewPage(false);

        ctx.fillStyle = idx % 2 === 0 ? "rgba(255,255,255,0.72)" : "rgba(246,238,221,0.72)";
        ctx.fillRect(M, y, CW, rowH);
        ctx.strokeStyle = "#e2d4b8";
        ctx.lineWidth = 1;
        ctx.strokeRect(M, y, CW, rowH);

        ctx.textAlign = "left";
        ctx.fillStyle = "#171410";
        ctx.font = "bold 15.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(wrapCanvasText(ctx, nameLine, 305)[0] || nameLine, cols[0].x + 14, y + 22);
        if (contactMeta) {
          ctx.fillStyle = "#62594c";
          ctx.font = "13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
          ctx.fillText(wrapCanvasText(ctx, contactMeta, 305)[0] || "", cols[0].x + 14, y + 42);
        }

        ctx.fillStyle = "#2f2a23";
        ctx.font = "600 14.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(wrapCanvasText(ctx, roleLine, 210)[0] || roleLine, cols[1].x + 12, y + 22);
        if (idLine) {
          ctx.fillStyle = "#7c5e2b";
          ctx.font = "600 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
          ctx.fillText(idLine.slice(0, 26), cols[1].x + 12, y + 42);
        }

        ctx.textAlign = "right";
        ctx.fillStyle = "#171410";
        ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(p.capital ? formatInr(p.capital) : "—", cols[2].x + cols[2].w - 14, y + 30);
        ctx.fillStyle = "#8a682d";
        ctx.fillText(`${parseNum(p.equityPct)}%`, cols[3].x + cols[3].w - 14, y + 30);
        ctx.fillStyle = "#171410";
        ctx.fillText(`${parseNum(p.profitPct)}%`, cols[4].x + cols[4].w - 14, y + 30);

        y += rowH;
      });

      ctx.fillStyle = "#efe5cf";
      ctx.fillRect(M, y, CW, 34);
      ctx.strokeStyle = "#b5945b";
      ctx.lineWidth = 1.4;
      ctx.strokeRect(M, y, CW, 34);
      ctx.textAlign = "left";
      ctx.fillStyle = "#171410";
      ctx.font = "bold 14px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(`TOTAL (${partners.length} PARTNERS / SHAREHOLDERS)`, M + 14, y + 22);
      ctx.textAlign = "right";
      ctx.fillText(totalCap > 0 ? formatInr(totalCap) : "—", cols[2].x + cols[2].w - 14, y + 22);
      ctx.fillStyle = Math.abs(totalEq - 100) < 0.01 ? "#16653d" : "#9c5512";
      ctx.fillText(`${Math.round(totalEq * 100) / 100}%`, cols[3].x + cols[3].w - 14, y + 22);
      ctx.fillStyle = Math.abs(totalPr - 100) < 0.01 ? "#16653d" : "#9c5512";
      ctx.fillText(`${Math.round(totalPr * 100) / 100}%`, cols[4].x + cols[4].w - 14, y + 22);
      y += 50;
    }

    // ---- NUMBERED LEGAL CLAUSES (Sized cleanly for A4 Bond Paper with sub-point indents) ----
    const clauses = Array.isArray(doc.clauses) ? doc.clauses : [];
    clauses.forEach((cl, idx) => {
      const heading = `${idx + 1}. ${(cl.title || "Clause").trim()}`;
      ctx.font = "bold 17.5px Georgia, serif";
      const headLines = wrapCanvasText(ctx, heading, CW - 22);

      // Parse each paragraph separately so numbered points (1., 2., 3.) indent cleanly
      ctx.font = "15.2px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      const rawParas = String(cl.body || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      const renderedRows = [];
      rawParas.forEach((para) => {
        const isSubPoint = /^\d+\.\s+/.test(para);
        const indent = isSubPoint ? 28 : 16;
        const lines = wrapCanvasText(ctx, para, CW - indent - 6);
        lines.forEach((ln, li) => {
          renderedRows.push({ text: ln, indent: isSubPoint && li > 0 ? 46 : indent, paraBreak: li === lines.length - 1 });
        });
      });

      const estimatedFirstChunk = 24 + headLines.length * 23 + Math.min(renderedRows.length, 3) * 21.5;
      if (y + estimatedFirstChunk > SAFE_BOTTOM) {
        startNewPage(false);
      }

      ctx.fillStyle = "#b5945b";
      ctx.fillRect(M, y - 14, 3.5, 19);

      ctx.textAlign = "left";
      ctx.fillStyle = "#171410";
      ctx.font = "bold 17.5px Georgia, serif";
      headLines.forEach((ln) => {
        if (y > SAFE_BOTTOM) startNewPage(false);
        ctx.fillText(ln, M + 14, y);
        y += 23;
      });

      y += 2;
      ctx.fillStyle = "#332d26";
      ctx.font = "15.2px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      renderedRows.forEach((row) => {
        if (y > SAFE_BOTTOM) startNewPage(false);
        ctx.fillText(row.text, M + row.indent, y);
        y += row.paraBreak ? 24 : 21;
      });

      y += 8;
      ctx.strokeStyle = "#ece0c8";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(M, y - 3);
      ctx.lineTo(W - M, y - 3);
      ctx.stroke();
      y += 14;
    });

    // ---- EXECUTION DECLARATION, SIGNATURES, OFFICIAL SEAL & WITNESSES ----
    const sigRowsCount = Math.max(1, Math.ceil(Math.max(2, partners.length) / 2));
    const neededExecH = 95 + sigRowsCount * 204 + (doc.includeWitnesses !== false ? 140 : 0) + (doc.legalNote ? 95 : 0);
    if (y + Math.min(neededExecH, 460) > SAFE_BOTTOM) {
      startNewPage(false);
    }

    ctx.strokeStyle = "#b5945b";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(M, y);
    ctx.lineTo(W - M, y);
    ctx.stroke();
    y += 26;

    ctx.textAlign = "left";
    ctx.fillStyle = "#171410";
    ctx.font = "bold 19px Georgia, serif";
    ctx.fillText("SIGNATURES & OFFICIAL COMPANY SEAL", M, y);
    y += 24;

    if (doc.executionDeclaration && doc.executionDeclaration.trim()) {
      ctx.fillStyle = "#3f3830";
      ctx.font = "italic 15px Georgia, serif";
      wrapCanvasText(ctx, doc.executionDeclaration.trim(), CW).forEach((ln) => {
        if (y > SAFE_BOTTOM) startNewPage(false);
        ctx.fillText(ln, M, y);
        y += 21;
      });
      y += 14;
    }

    // Build signature slots (Party 1 uses MILA Promoter signature + official circular seal)
    const sigSlots = partners.length
      ? partners.map((p, idx) => ({
          kicker: idx === 0
            ? `FOR ${(biz.name || "MILA HOSPITALITY CONSULTANT").toUpperCase()}`
            : (isLlpMode && idx === 1
                ? "INVESTOR / INCOMING PARTNER"
                : `PARTY ${idx + 1} — PARTNER / SHAREHOLDER (${parseNum(p.equityPct)}% EQUITY)`),
          nameLabel: idx === 0 && isLlpMode ? "Promoter's Name" : "Name",
          name: p.name && p.name.trim() ? p.name.trim() : "___________________________",
          role: p.role || (idx === 0 ? "Promoter / Existing Proprietor" : "Investor / Incoming Partner"),
          idNumber: p.idNumber || "",
          sigImg: idx === 0 ? (partnerSigImgs[0] || founderSigImg) : partnerSigImgs[idx],
          showSealHere: idx === 0 && Boolean(sealImg)
        }))
      : [
          {
            kicker: `FOR ${(biz.name || "MILA HOSPITALITY CONSULTANT").toUpperCase()}`,
            nameLabel: "Promoter's Name",
            name: "___________________________",
            role: "Promoter / Existing Proprietor",
            idNumber: biz.pan || "",
            sigImg: founderSigImg,
            showSealHere: Boolean(sealImg)
          },
          {
            kicker: "INVESTOR / INCOMING PARTNER",
            nameLabel: "Name",
            name: "___________________________",
            role: "Investor / Incoming Partner",
            idNumber: "",
            sigImg: null,
            showSealHere: false
          }
        ];

    const colGap = 36;
    const slotW = (CW - colGap) / 2;

    for (let i = 0; i < sigSlots.length; i += 2) {
      if (y + 200 > SAFE_BOTTOM) startNewPage(false);
      const rowSlots = [sigSlots[i], sigSlots[i + 1]].filter(Boolean);
      rowSlots.forEach((slot, colIdx) => {
        const sx = M + colIdx * (slotW + colGap);
        drawRoundedRect(ctx, sx, y, slotW, 188, 9);
        ctx.fillStyle = isBondPaper ? "rgba(255, 253, 248, 0.88)" : "#faf7f0";
        ctx.fill();
        ctx.strokeStyle = "#d5c19c";
        ctx.lineWidth = 1.3;
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.fillStyle = "#8a682d";
        ctx.font = "bold 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(wrapCanvasText(ctx, slot.kicker, slotW - 28)[0] || slot.kicker, sx + 16, y + 22);

        const lineY = y + 106;
        if (slot.sigImg) {
          const maxSigW = 200;
          const maxSigH = 62;
          const ratio = Math.min(maxSigW / (slot.sigImg.naturalWidth || 1), maxSigH / (slot.sigImg.naturalHeight || 1), 1);
          const sw = (slot.sigImg.naturalWidth || 150) * ratio;
          const sh = (slot.sigImg.naturalHeight || 55) * ratio;
          ctx.drawImage(slot.sigImg, sx + 16, lineY - sh - 6, sw, sh);
        }

        // Draw Official Circular MILA Seal overlapping cleanly on the right side of First Party box
        if (slot.showSealHere && sealImg) {
          ctx.save();
          const sealSz = 128;
          const sealCx = sx + slotW - 78;
          const sealCy = y + 92;
          ctx.translate(sealCx, sealCy);
          ctx.rotate((-7 * Math.PI) / 180);
          ctx.globalAlpha = 0.88;
          ctx.drawImage(sealImg, -sealSz / 2, -sealSz / 2, sealSz, sealSz);
          ctx.restore();
        }

        ctx.strokeStyle = "#9f8c6e";
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(sx + 16, lineY);
        ctx.lineTo(sx + slotW - 16, lineY);
        ctx.stroke();

        ctx.fillStyle = "#171410";
        ctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(`${slot.nameLabel}: ${slot.name}`, sx + 16, lineY + 23);

        ctx.fillStyle = "#5c5346";
        ctx.font = "13.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(`Signature: ________________________`, sx + 16, lineY + 44);

        const idDateLine = [
          `Date: ${formattedDate}`,
          slot.idNumber ? `PAN/ID: ${slot.idNumber}` : ""
        ].filter(Boolean).join("   |   ");
        ctx.fillStyle = "#766d5f";
        ctx.font = "13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(idDateLine, sx + 16, lineY + 65);
      });
      y += 202;
    }

    // ---- WITNESSES BLOCK ----
    if (doc.includeWitnesses !== false) {
      if (y + 135 > SAFE_BOTTOM) startNewPage(false);
      y += 4;
      ctx.textAlign = "left";
      ctx.fillStyle = "#8a682d";
      ctx.font = "bold 12.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText("IN THE PRESENCE OF WITNESSES", M, y);
      y += 12;

      const witnesses = [
        { label: "WITNESS 1", name: doc.witness1Name || "", detail: doc.witness1Detail || "" },
        { label: "WITNESS 2", name: doc.witness2Name || "", detail: doc.witness2Detail || "" }
      ];

      witnesses.forEach((wt, colIdx) => {
        const wx = M + colIdx * (slotW + colGap);
        drawRoundedRect(ctx, wx, y, slotW, 108, 8);
        ctx.fillStyle = isBondPaper ? "rgba(255, 253, 248, 0.78)" : "#faf7f0";
        ctx.fill();
        ctx.strokeStyle = "#e2d4b8";
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = "#8a682d";
        ctx.font = "bold 11.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(wt.label, wx + 14, y + 20);

        ctx.fillStyle = "#171410";
        ctx.font = "600 14px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(`Name: ${wt.name || "___________________________"}`, wx + 14, y + 46);

        ctx.fillStyle = "#5c5346";
        ctx.font = "13.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        ctx.fillText(`Signature: ________________________`, wx + 14, y + 72);

        if (wt.detail) {
          ctx.fillStyle = "#6e6558";
          ctx.font = "12.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
          ctx.fillText(`Address / ID: ${wt.detail}`, wx + 14, y + 94);
        }
      });
      y += 122;
    }

    // ---- LEGAL DISCLAIMER / NOTE BOX ----
    if (doc.legalNote && doc.legalNote.trim()) {
      ctx.font = "italic 13.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      const noteLines = wrapCanvasText(ctx, doc.legalNote.trim(), CW - 32);
      const noteBoxH = 26 + noteLines.length * 19;
      if (y + noteBoxH > SAFE_BOTTOM) startNewPage(false);
      drawRoundedRect(ctx, M, y, CW, noteBoxH, 8);
      ctx.fillStyle = isBondPaper ? "rgba(241, 229, 203, 0.72)" : "#f6f2ea";
      ctx.fill();
      ctx.strokeStyle = "#cbb488";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = "#534632";
      let ny = y + 22;
      noteLines.forEach((ln) => {
        ctx.fillText(ln, M + 16, ny);
        ny += 19;
      });
      y += noteBoxH + 10;
    }

    // ---- OPTIONAL ANNEXURE: MSME / UDYAM REGISTRATION CERTIFICATE ----
    if (udyamCertImg && doc.includeUdyamCert) {
      startNewPage(false);
      ctx.textAlign = "center";
      ctx.fillStyle = "#8a682d";
      ctx.font = "bold 24px Georgia, serif";
      ctx.fillText("ANNEXURE — MSME / UDYAM REGISTRATION CERTIFICATE", W / 2, y + 6);
      y += 32;
      ctx.fillStyle = "#5c5346";
      ctx.font = "600 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
      ctx.fillText(
        [biz.name || "MILA Hospitality Consultant", biz.udyamNumber ? `Udyam Reg. No: ${biz.udyamNumber}` : ""].filter(Boolean).join("   •   "),
        W / 2,
        y
      );
      y += 24;

      const frameH = Math.max(300, SAFE_BOTTOM - y - 10);
      drawRoundedRect(ctx, M, y, CW, frameH, 12);
      ctx.fillStyle = "#faf7f0";
      ctx.fill();
      ctx.strokeStyle = "#d5c19c";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      const pad = 22;
      const iw = udyamCertImg.naturalWidth || udyamCertImg.width || 1;
      const ih = udyamCertImg.naturalHeight || udyamCertImg.height || 1;
      const scale = Math.min((CW - pad * 2) / iw, (frameH - pad * 2) / ih);
      const dw = Math.round(iw * scale);
      const dh = Math.round(ih * scale);
      ctx.drawImage(udyamCertImg, Math.round(M + (CW - dw) / 2), Math.round(y + (frameH - dh) / 2), dw, dh);
    }

    // ---- FOOTER COLOPHON + PAGE NUMBERS ON EVERY PAGE ----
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
        const fTop = H - FOOTER_H - 34;
        pctx.fillStyle = "#f4ebd7";
        pctx.fillRect(36, fTop, W - 72, FOOTER_H - 6);
        pctx.strokeStyle = "#d8c49e";
        pctx.lineWidth = 1.4;
        pctx.beginPath();
        pctx.moveTo(36, fTop);
        pctx.lineTo(W - 36, fTop);
        pctx.stroke();

        pctx.textAlign = "left";
        pctx.fillStyle = "#6e6558";
        pctx.font = "14.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        pctx.fillText(colophonText, M, H - 58);

        pctx.textAlign = "right";
        pctx.fillStyle = "#8a682d";
        pctx.font = "bold 14.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        pctx.fillText(`Page ${idx + 1} of ${totalPages}`, W - M, H - 58);
      } else {
        pctx.fillStyle = "#faf7f0";
        pctx.fillRect(0, H - FOOTER_H, W, FOOTER_H);
        pctx.strokeStyle = "#e8dfc9";
        pctx.lineWidth = 1.3;
        pctx.beginPath();
        pctx.moveTo(0, H - FOOTER_H);
        pctx.lineTo(W, H - FOOTER_H);
        pctx.stroke();

        pctx.textAlign = "left";
        pctx.fillStyle = "#6e6558";
        pctx.font = "15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        pctx.fillText(colophonText, M, H - 26);

        pctx.textAlign = "right";
        pctx.fillStyle = "#8a682d";
        pctx.font = "bold 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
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

    const partner2 = partners[1] && partners[1].name ? partners[1].name : "Partner";
    return buildMultiPagePdfFromJpegs(jpegPages, {
      title: `${doc.docNumber || "MILA-SHA"} — ${getDocLabel(doc.docType)} (${partner2})`,
      author: biz.name || "MILA Hospitality Consultant",
      subject: `${getDocLabel(doc.docType)} — ${doc.entityName || biz.name}`
    });
  }

  function safePdfFileName(doc) {
    const num = String(doc.docNumber || "MILA-SHA").replace(/[^a-zA-Z0-9-]+/g, "-").replace(/^-|-$/g, "");
    const partner = Array.isArray(doc.partners) && doc.partners[1] && doc.partners[1].name
      ? doc.partners[1].name
      : (doc.entityName || "Partner");
    const cleanPartner = String(partner)
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 26);
    return cleanPartner ? `${num}_${cleanPartner}.pdf` : `${num}.pdf`;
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
    const partners = Array.isArray(doc.partners) ? doc.partners : [];
    const partner2 = partners[1] && partners[1].name ? partners[1].name : "Partner";
    const lines = [
      `Greetings from *${biz.name || "MILA Hospitality Consultant"}*,`,
      "",
      `Please find attached our *${getDocLabel(doc.docType)}* on A4 Executive Bond Paper:`,
      `• Agreement Ref: *${doc.docNumber}*`,
      `• Venture / Firm: ${doc.entityName || biz.name}`,
      `• Partner / Shareholder: ${partner2}`,
      doc.totalCapital ? `• Total Capital Pool: ${formatInr(doc.totalCapital)}` : "",
      `• Effective Date: ${formatDisplayDate(doc.effectiveDate)}`,
      `• Place of Execution: ${doc.executionPlace || "Bengaluru, Karnataka"}`,
      "",
      "Kindly review the equity schedule and clauses before we complete signing and sealing.",
      `Contact: ${biz.phone || "+91 91879 42421"} | ${biz.email || "info@milahospitalityconsultant.in"}`,
      `— ${biz.name || "MILA Hospitality Consultant"}`
    ];
    return lines.filter(Boolean).join("\n");
  }

  // =========================================================================
  // MAIN STUDIO CONTROLLER
  // =========================================================================
  function createShareholderStudioController(container, options) {
    const opts = options || {};
    const notify = typeof opts.showToast === "function" ? opts.showToast : () => {};
    const defaultLogoPath = opts.defaultLogoPath || "./icon-192.png";

    const state = {
      business: Object.assign({}, DEFAULT_BUSINESS, loadJson(STORAGE_KEYS.BUSINESS, {})),
      records: loadJson(STORAGE_KEYS.RECORDS, []),
      view: "sheet", // "sheet" | "saved"
      cleanPreview: false,
      searchQuery: "",
      draft: null
    };

    function nextDocNumber() {
      const yr = new Date().getFullYear();
      const seq = Number(loadJson(STORAGE_KEYS.SEQ, 0)) + 1;
      saveJson(STORAGE_KEYS.SEQ, seq);
      return `MILA-SHA-${yr}-${String(seq).padStart(3, "0")}`;
    }

    function createBlankDraft(templateMode) {
      const b = state.business;
      const seqPreview = Number(loadJson(STORAGE_KEYS.SEQ, 0)) + 1;
      const yr = new Date().getFullYear();
      const mode = templateMode || "llp_2pct";

      if (mode === "general") {
        return {
          id: null,
          templateId: "general",
          docType: "SHAREHOLDER_PARTNERSHIP",
          docSubtitle: "",
          docNumber: `MILA-SHA-${yr}-${String(seqPreview).padStart(3, "0")}`,
          status: "DRAFT",
          paperStyle: "bond",
          effectiveDate: todayIso(),
          executionPlace: "Bengaluru, Karnataka",
          stampRef: "",
          entityName: b.name || "MILA Hospitality Consultant",
          ventureScope: "Hospitality Consultancy, Turnkey Bar & Pre-Opening Advisory & Talent Recruitment",
          totalCapital: "1000000",
          lockInPeriod: "24 Months",
          agreementTerm: "Perpetual (Until Mutual Written Dissolution)",
          preamble: DEFAULT_PREAMBLE,
          partners: [
            {
              id: uid("pt"),
              name: b.signatoryName && !/^authorized signatory$/i.test(b.signatoryName) ? b.signatoryName : "",
              role: "Founder & Managing Partner",
              idNumber: b.pan || "",
              address: "Bengaluru, Karnataka",
              phone: b.phone || "+91 91879 42421",
              capital: "600000",
              equityPct: "60",
              profitPct: "60",
              signatureDataUrl: ""
            },
            {
              id: uid("pt"),
              name: "",
              role: "Equity Partner / Shareholder",
              idNumber: "",
              address: "",
              phone: "",
              capital: "400000",
              equityPct: "40",
              profitPct: "40",
              signatureDataUrl: ""
            }
          ],
          clauses: DEFAULT_CLAUSES.map((c) => ({ id: uid("cl"), title: c.title, body: c.body })),
          executionDeclaration: DEFAULT_EXECUTION_DECLARATION,
          legalNote: "",
          showSeal: true,
          sealMode: "generated",
          sealColor: "navy",
          sealTopText: (b.name || "MILA HOSPITALITY CONSULTANT").toUpperCase(),
          sealBottomText: "BENGALURU • INDIA",
          sealCenterTitle: "OFFICIAL SEAL",
          includeWitnesses: true,
          witness1Name: "",
          witness1Detail: "",
          witness2Name: "",
          witness2Detail: "",
          includeUdyamCert: false
        };
      }

      // Default: Exact LLP Investment & Partnership Agreement (2% Partnership Interest)
      return {
        id: null,
        templateId: "llp_2pct",
        docType: "LLP_INVESTMENT_PARTNERSHIP",
        docSubtitle: "2% PARTNERSHIP INTEREST",
        docNumber: `MILA-LLP-${yr}-${String(seqPreview).padStart(3, "0")}`,
        status: "DRAFT",
        paperStyle: "bond",
        effectiveDate: todayIso(),
        executionPlace: "Bengaluru, Karnataka",
        stampRef: "",
        entityName: "Mila Hospitality Consultant LLP",
        ventureScope: "Hospitality Consultancy, Pre-Opening Advisory & Executive Recruitment",
        totalCapital: "100000",
        lockInPeriod: "2% Partnership Interest",
        agreementTerm: "Long-Term LLP Association",
        preamble: "",
        partners: [
          {
            id: uid("pt"),
            name: b.signatoryName && !/^authorized signatory$/i.test(b.signatoryName) ? b.signatoryName : "",
            role: "Promoter / Existing Proprietor",
            idNumber: b.pan || "",
            address: "Bengaluru, Karnataka",
            phone: b.phone || "+91 91879 42421",
            capital: "",
            equityPct: "98",
            profitPct: "98",
            signatureDataUrl: ""
          },
          {
            id: uid("pt"),
            name: "",
            role: "Investor / Incoming Partner",
            idNumber: "",
            address: "",
            phone: "",
            capital: "100000",
            equityPct: "2",
            profitPct: "2",
            signatureDataUrl: ""
          }
        ],
        clauses: LLP_2PCT_CLAUSES.map((c) => ({ id: uid("cl"), title: c.title, body: c.body })),
        executionDeclaration: LLP_EXECUTION_DECLARATION,
        legalNote: LLP_LEGAL_NOTE,
        showSeal: true,
        sealMode: "generated",
        sealColor: "navy",
        sealTopText: (b.name || "MILA HOSPITALITY CONSULTANT").toUpperCase(),
        sealBottomText: "BENGALURU • INDIA",
        sealCenterTitle: "OFFICIAL SEAL",
        includeWitnesses: true,
        witness1Name: "",
        witness1Detail: "",
        witness2Name: "",
        witness2Detail: "",
        includeUdyamCert: false
      };
    }

    function persistBusiness() {
      saveJson(STORAGE_KEYS.BUSINESS, state.business);
    }

    function persistDraft() {
      saveJson(STORAGE_KEYS.ACTIVE_DRAFT, state.draft);
    }

    function logoSrc() {
      return state.business.logoDataUrl || defaultLogoPath || "./icon-192.png";
    }

    function saveCurrentRecord() {
      const d = state.draft;
      if (!d.docNumber || !d.docNumber.trim()) {
        d.docNumber = nextDocNumber();
      }
      const now = new Date().toISOString();
      if (!d.id) {
        d.id = uid("sha");
        d.createdAt = now;
        const seqNum = Number(String(d.docNumber).split("-").pop());
        const currentSeq = Number(loadJson(STORAGE_KEYS.SEQ, 0));
        if (!Number.isNaN(seqNum) && seqNum > currentSeq) {
          saveJson(STORAGE_KEYS.SEQ, seqNum);
        }
      }
      d.updatedAt = now;
      const copy = JSON.parse(JSON.stringify(d));
      const idx = state.records.findIndex((r) => r.id === copy.id);
      if (idx >= 0) state.records[idx] = copy;
      else state.records.unshift(copy);
      saveJson(STORAGE_KEYS.RECORDS, state.records);
      persistDraft();
      notify(`Saved ${d.docNumber} to Shareholder Agreements!`);
      render();
    }

    function deleteRecordById(id, num) {
      if (!window.confirm(`Delete saved agreement ${num || ""}? This cannot be undone.`)) return;
      state.records = state.records.filter((r) => r.id !== id);
      saveJson(STORAGE_KEYS.RECORDS, state.records);
      notify(`Deleted ${num || "agreement"}.`);
      render();
    }

    async function downloadPdf(targetDoc) {
      const doc = targetDoc || state.draft;
      notify("Generating A4 Bond Paper PDF with Letterhead & Seal...");
      try {
        const blob = await generateShareholderPdfBlob(doc, state.business, defaultLogoPath);
        const fileName = safePdfFileName(doc);
        triggerBlobDownload(blob, fileName);
        notify(`Downloaded ${fileName} (A4 Ready to Print / Share)`);
      } catch (err) {
        notify((err && err.message) || "Could not build PDF.");
      }
    }

    async function shareWhatsApp(targetDoc) {
      const doc = targetDoc || state.draft;
      notify("Preparing A4 Bond Paper PDF for WhatsApp...");
      try {
        const blob = await generateShareholderPdfBlob(doc, state.business, defaultLogoPath);
        const fileName = safePdfFileName(doc);
        triggerBlobDownload(blob, fileName);

        const partner2Phone = (Array.isArray(doc.partners) && doc.partners[1] && doc.partners[1].phone) || "";
        const digits = String(partner2Phone).replace(/\D/g, "");
        const waPhone = digits.length === 10 ? "91" + digits : digits;
        const text = encodeURIComponent(buildShareMessage(doc, state.business));
        const waUrl = waPhone ? `https://wa.me/${waPhone}?text=${text}` : `https://wa.me/?text=${text}`;
        window.open(waUrl, "_blank", "noopener");
        notify(`Saved ${fileName} — attach it via 📎 Document in WhatsApp!`);
      } catch (err) {
        notify((err && err.message) || "Could not prepare WhatsApp share.");
      }
    }

    function printA4Sheet() {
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
    }

    function openSignatureCreator(targetPartnerIdx) {
      const b = state.business;
      const d = state.draft;
      const isFounder = targetPartnerIdx === 0;
      const partner = d.partners[targetPartnerIdx];
      const currentSig = isFounder
        ? (partner && partner.signatureDataUrl) || b.signatureDataUrl || ""
        : (partner && partner.signatureDataUrl) || "";
      const initialName = (partner && partner.name) || (isFounder ? b.signatoryName : "");

      if (window.MilaSignatureStudio && typeof window.MilaSignatureStudio.open === "function") {
        window.MilaSignatureStudio.open({
          initialName,
          currentDataUrl: currentSig,
          onSave: (dataUrl, typedName) => {
            if (isFounder) {
              b.signatureDataUrl = dataUrl;
              if (typedName && (!b.signatoryName || /^authorized signatory$/i.test(b.signatoryName.trim()))) {
                b.signatoryName = typedName;
              }
              if (partner) partner.signatureDataUrl = dataUrl;
              persistBusiness();
            } else if (partner) {
              partner.signatureDataUrl = dataUrl;
              if (typedName && !partner.name.trim()) partner.name = typedName;
            }
            persistDraft();
            render();
            notify(isFounder ? "Founder signature applied!" : "Partner signature applied!");
          },
          onRemove: () => {
            if (isFounder) {
              b.signatureDataUrl = "";
              if (partner) partner.signatureDataUrl = "";
              persistBusiness();
            } else if (partner) {
              partner.signatureDataUrl = "";
            }
            persistDraft();
            render();
            notify("Signature cleared (left blank for wet-ink pen signing).");
          }
        });
      } else {
        notify("Signature Studio is unavailable. Please reload the page.");
      }
    }

    function render() {
      clearNode(container);
      const root = el("div", { className: "mila-inv-root mila-sha-root" });

      // Top Mode Tabs + Actions Toolbar (Editor-Only)
      const toolbar = el("div", { className: "mila-inv-toolbar editor-only" }, [
        el("div", { className: "mila-inv-tabs" }, [
          el("button", {
            type: "button",
            className: "mila-inv-tab" + (state.view === "sheet" ? " active" : ""),
            text: "A4 Bond Paper Agreement",
            onClick: () => { state.view = "sheet"; render(); }
          }),
          el("button", {
            type: "button",
            className: "mila-inv-tab" + (state.view === "saved" ? " active" : ""),
            text: `Saved Agreements (${state.records.length})`,
            onClick: () => { state.view = "saved"; render(); }
          })
        ]),
        el("div", { className: "mila-inv-actions" }, [
          el("button", {
            type: "button",
            className: "mila-inv-btn mila-inv-btn-outline",
            text: "+ New Agreement",
            onClick: () => {
              state.draft = createBlankDraft();
              persistDraft();
              state.view = "sheet";
              state.cleanPreview = false;
              render();
              notify("Started fresh A4 Shareholder & Partnership Agreement.");
            }
          }),
          el("button", {
            type: "button",
            className: "mila-inv-btn mila-inv-btn-outline",
            text: state.cleanPreview ? "Back to Edit Mode" : "Clean A4 Preview",
            onClick: () => { state.cleanPreview = !state.cleanPreview; render(); }
          }),
          el("button", {
            type: "button",
            className: "mila-inv-btn mila-inv-btn-gold",
            text: "Save Agreement",
            onClick: () => saveCurrentRecord()
          }),
          el("button", {
            type: "button",
            className: "mila-inv-btn mila-inv-btn-emerald",
            text: "Download A4 PDF",
            onClick: () => downloadPdf()
          }),
          el("button", {
            type: "button",
            className: "mila-inv-btn mila-inv-btn-outline",
            text: "Print A4 Sheet",
            onClick: () => printA4Sheet()
          }),
          el("button", {
            type: "button",
            className: "mila-inv-btn mila-inv-btn-wa",
            text: "Send on WhatsApp (MILA-SHA)",
            onClick: () => shareWhatsApp()
          })
        ])
      ]);

      root.appendChild(toolbar);

      if (state.view === "saved") {
        renderSavedList(root);
      } else {
        renderSheetEditor(root);
      }

      container.appendChild(root);
    }

    function renderSheetEditor(wrap) {
      const d = state.draft;
      const b = state.business;

      // Paper Style & Official Seal Control Strip (Editor-Only)
      const sealUploadInput = el("input", {
        type: "file",
        accept: "image/*",
        className: "hidden",
        onChange: async (e) => {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          try {
            b.sealDataUrl = await compressStampFile(f, 420);
            d.sealMode = "custom";
            d.showSeal = true;
            persistBusiness();
            persistDraft();
            render();
            notify("Custom MILA Rubber Stamp uploaded & cleaned!");
          } catch (err) {
            notify((err && err.message) || "Could not process stamp photo.");
          }
        }
      });

      const controlStrip = el("div", { className: "mila-sha-controls editor-only" }, [
        sealUploadInput,
        el("div", { className: "mila-sha-ctrl-group" }, [
          el("span", { className: "mila-sha-ctrl-lbl", text: "Agreement Template:" }),
          el("button", {
            type: "button",
            className: "mila-sha-chip" + (d.docType === "LLP_INVESTMENT_PARTNERSHIP" ? " active" : ""),
            text: "LLP 2% Investment Agreement (₹1 Lakh)",
            onClick: () => {
              state.draft = createBlankDraft("llp_2pct");
              persistDraft();
              render();
              notify("Loaded LLP 2% Investment & Partnership Agreement on A4 Bond Paper.");
            }
          }),
          el("button", {
            type: "button",
            className: "mila-sha-chip" + (d.docType !== "LLP_INVESTMENT_PARTNERSHIP" ? " active" : ""),
            text: "General Shareholder Deed (60/40)",
            onClick: () => {
              state.draft = createBlankDraft("general");
              persistDraft();
              render();
              notify("Loaded General Shareholder & Partnership Deed.");
            }
          })
        ]),
        el("div", { className: "mila-sha-ctrl-group" }, [
          el("span", { className: "mila-sha-ctrl-lbl", text: "A4 Paper Sheet:" }),
          ...[
            { id: "bond", label: "Executive Bond Paper (A4)" },
            { id: "stamp", label: "₹100 / ₹200 Stamp Paper Print" },
            { id: "white", label: "Crisp White Letterhead" }
          ].map((ps) =>
            el("button", {
              type: "button",
              className: "mila-sha-chip" + ((d.paperStyle || "bond") === ps.id ? " active" : ""),
              text: ps.label,
              onClick: () => { d.paperStyle = ps.id; persistDraft(); render(); }
            })
          )
        ]),
        el("div", { className: "mila-sha-ctrl-group" }, [
          el("span", { className: "mila-sha-ctrl-lbl", text: "Official Seal (Stamp):" }),
          el("label", { className: "mila-sha-toggle" }, [
            el("input", {
              type: "checkbox",
              checked: d.showSeal !== false,
              onChange: (e) => { d.showSeal = Boolean(e.target.checked); persistDraft(); render(); }
            }),
            "Show MILA Seal"
          ]),
          ...SEAL_COLORS.map((sc) =>
            el("button", {
              type: "button",
              className: "mila-sha-chip" + (d.sealMode !== "custom" && d.sealColor === sc.id ? " active" : ""),
              text: sc.label,
              onClick: () => {
                d.showSeal = true;
                d.sealMode = "generated";
                d.sealColor = sc.id;
                persistDraft();
                render();
              }
            })
          ),
          el("button", {
            type: "button",
            className: "mila-sha-chip" + (d.sealMode === "custom" && b.sealDataUrl ? " active" : ""),
            text: b.sealDataUrl ? "Use Uploaded Stamp" : "+ Upload Physical Stamp Photo",
            onClick: () => {
              if (b.sealDataUrl && d.sealMode !== "custom") {
                d.sealMode = "custom";
                d.showSeal = true;
                persistDraft();
                render();
              } else {
                sealUploadInput.click();
              }
            }
          }),
          b.sealDataUrl
            ? el("button", {
                type: "button",
                className: "mila-sha-chip",
                text: "Replace Stamp Photo",
                onClick: () => sealUploadInput.click()
              })
            : null,
          el("label", { className: "mila-sha-toggle" }, [
            el("input", {
              type: "checkbox",
              checked: d.includeWitnesses !== false,
              onChange: (e) => { d.includeWitnesses = Boolean(e.target.checked); persistDraft(); render(); }
            }),
            "2 Witness Lines"
          ])
        ])
      ]);
      wrap.appendChild(controlStrip);

      // A4 Bond Paper Sheet
      const paperStyle = d.paperStyle || "bond";
      const paper = el("article", {
        className:
          "mila-pdf-paper mila-sha-paper" +
          (paperStyle === "bond" ? " is-bond-sheet" : paperStyle === "stamp" ? " is-stamp-sheet" : "") +
          (state.cleanPreview ? " preview-clean" : "")
      });

      if (paperStyle === "bond") {
        paper.appendChild(el("div", { className: "mila-sha-bond-watermark" }, [
          el("img", { src: logoSrc(), alt: "" })
        ]));
      } else {
        paper.appendChild(el("div", { className: "mila-pdf-ribbon" }));
      }

      if (paperStyle === "stamp") {
        paper.appendChild(
          el("div", {
            className: "editor-only mila-sha-stamp-notice",
            text: "₹100 / ₹200 Physical Non-Judicial Stamp Paper Mode — Page 1 of the downloaded PDF leaves blank top space so your agreement prints cleanly below the physical Government Stamp Paper header."
          })
        );
      }

      const logoInput = el("input", {
        type: "file",
        accept: "image/*",
        className: "hidden",
        onChange: async (e) => {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          try {
            b.logoDataUrl = await compressLogoFile(f, 360);
            persistBusiness();
            render();
            notify("MILA Letterhead Logo updated!");
          } catch (err) {
            notify((err && err.message) || "Could not load logo.");
          }
        }
      });

      function pInput(props, val, onUpd, hideEmpty) {
        const node = el("input", Object.assign({ value: val || "" }, props, {
          className: "mila-p-input " + (props.className || "") + (hideEmpty ? " hide-empty" : ""),
          onInput: (e) => {
            onUpd(e.target.value);
            if (hideEmpty) markEmptyClass(node, e.target.value);
          }
        }));
        if (hideEmpty) markEmptyClass(node, val);
        return node;
      }

      function pTextarea(props, val, onUpd, hideEmpty) {
        const node = el("textarea", Object.assign({ rows: 1, value: val || "" }, props, {
          className: "mila-p-textarea " + (props.className || "") + (hideEmpty ? " hide-empty" : ""),
          onInput: (e) => {
            onUpd(e.target.value);
            autoGrow(node);
            if (hideEmpty) markEmptyClass(node, e.target.value);
          }
        }));
        if (hideEmpty) markEmptyClass(node, val);
        requestAnimationFrame(() => autoGrow(node));
        return node;
      }

      // ---- LETTERHEAD HEADER ----
      const header = el("div", { className: "mila-p-header mila-sha-letterhead" }, [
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
            pInput({ className: "mila-p-company-name", placeholder: "Company / Consultancy Name" }, b.name, (v) => { b.name = v; persistBusiness(); }, false),
            pInput({ className: "mila-p-company-tag", placeholder: "Executive Tagline" }, b.tagline, (v) => { b.tagline = v; persistBusiness(); }, true),
            pTextarea({ className: "mila-p-meta", placeholder: "Head Office Address" }, b.address, (v) => { b.address = v; persistBusiness(); }, true),
            el("div", { className: "mila-p-grid2" }, [
              pInput({ className: "mila-p-meta", type: "tel", placeholder: "+91 91879 42421" }, b.phone, (v) => { b.phone = v; persistBusiness(); }, true),
              pInput({ className: "mila-p-meta", type: "email", placeholder: "info@milahospitalityconsultant.in" }, b.email, (v) => { b.email = v; persistBusiness(); }, true)
            ]),
            el("div", { className: "mila-p-grid2" }, [
              pInput({ className: "mila-p-meta", placeholder: "Website" }, b.website, (v) => { b.website = v; persistBusiness(); }, true),
              pInput(
                { className: "mila-p-meta", style: "font-weight:700;color:#7c5e2b;", placeholder: "MSME / Udyam Reg. No." },
                b.udyamNumber ? `Udyam: ${b.udyamNumber}` : "",
                (v) => { b.udyamNumber = v.replace(/^Udyam:?\s*/i, "").trim().toUpperCase(); persistBusiness(); },
                true
              )
            ])
          ])
        ]),
        el("div", { className: "mila-p-docmeta" }, [
          (() => {
            const stSel = el("select", {
              className: `mila-p-select mila-p-status st-${d.status === "SIGNED" ? "APPROVED" : d.status}`,
              value: d.status,
              onChange: (e) => {
                d.status = e.target.value;
                stSel.className = `mila-p-select mila-p-status st-${d.status === "SIGNED" ? "APPROVED" : d.status}`;
                persistDraft();
              }
            }, STATUS_OPTIONS.map((s) => el("option", { value: s.id, text: s.label, selected: d.status === s.id ? "selected" : null })));
            return stSel;
          })(),
          el("div", { className: "mila-p-meta-rows" }, [
            el("div", { className: "mila-p-meta-row" }, [
              el("span", { text: "Ref No." }),
              pInput({ className: "mila-p-meta-val", placeholder: "MILA-SHA-2026-001" }, d.docNumber, (v) => { d.docNumber = v; persistDraft(); }, false)
            ]),
            el("div", { className: "mila-p-meta-row" }, [
              el("span", { text: "Effective" }),
              el("input", {
                type: "date",
                className: "mila-p-input mila-p-meta-val",
                value: d.effectiveDate || "",
                onChange: (e) => { d.effectiveDate = e.target.value; persistDraft(); }
              })
            ]),
            el("div", { className: "mila-p-meta-row" }, [
              el("span", { text: "Place" }),
              pInput({ className: "mila-p-meta-val", placeholder: "Bengaluru, Karnataka" }, d.executionPlace, (v) => { d.executionPlace = v; persistDraft(); }, false)
            ]),
            el("div", { className: "mila-p-meta-row" }, [
              el("span", { text: "e-Stamp No." }),
              pInput({ className: "mila-p-meta-val", placeholder: "Optional Bond / e-Stamp Ref" }, d.stampRef, (v) => { d.stampRef = v; persistDraft(); }, true)
            ])
          ])
        ])
      ]);

      // ---- CENTERED AGREEMENT TITLE BANNER + SUBTITLE BADGE ----
      const titleBanner = el("div", { className: "mila-p-topbanner mila-sha-titlebanner" }, [
        el("span", { className: "mila-p-topbanner-rule", "aria-hidden": "true" }),
        el("select", {
          className: "mila-p-select mila-p-doctype",
          value: d.docType,
          onChange: (e) => { d.docType = e.target.value; persistDraft(); }
        }, DOC_TYPES.map((dt) => el("option", { value: dt.id, text: dt.label, selected: d.docType === dt.id ? "selected" : null }))),
        el("span", { className: "mila-p-topbanner-rule", "aria-hidden": "true" })
      ]);

      const subtitleRow = el("div", { className: "mila-sha-subbadge-row hide-empty" }, [
        pInput(
          { className: "mila-sha-subbadge-input", placeholder: "Optional Subtitle (e.g., 2% PARTNERSHIP INTEREST)" },
          d.docSubtitle || "",
          (v) => { d.docSubtitle = v; markEmptyClass(subtitleRow, v); persistDraft(); },
          false
        )
      ]);
      markEmptyClass(subtitleRow, d.docSubtitle || "");

      // ---- VENTURE / PROPOSED LLP SUMMARY BOX ----
      const isLlpMode = d.docType === "LLP_INVESTMENT_PARTNERSHIP";
      const ventureCard = el("div", { className: "mila-sha-venture-grid" }, [
        el("div", { className: "mila-sha-vcell" }, [
          el("div", { className: "mila-p-kicker", text: isLlpMode ? "PROPOSED LLP NAME" : "VENTURE / ENTITY NAME" }),
          pInput({ className: "mila-sha-vinput", placeholder: "e.g., Mila Hospitality Consultant LLP" }, d.entityName, (v) => { d.entityName = v; persistDraft(); }, false)
        ]),
        el("div", { className: "mila-sha-vcell" }, [
          el("div", { className: "mila-p-kicker", text: "BUSINESS SCOPE / PURPOSE" }),
          pInput({ className: "mila-sha-vinput", placeholder: "Hospitality Consultancy, Pre-Opening & Recruitment" }, d.ventureScope, (v) => { d.ventureScope = v; persistDraft(); }, false)
        ]),
        el("div", { className: "mila-sha-vcell" }, [
          el("div", { className: "mila-p-kicker", text: isLlpMode ? "INVESTOR CONTRIBUTION (₹)" : "TOTAL CAPITAL POOL (₹)" }),
          pInput({ className: "mila-sha-vinput", placeholder: "e.g., 100000" }, d.totalCapital, (v) => { d.totalCapital = v; persistDraft(); }, false)
        ]),
        el("div", { className: "mila-sha-vcell" }, [
          el("div", { className: "mila-p-kicker", text: isLlpMode ? "PARTNERSHIP INTEREST & TERM" : "LOCK-IN PERIOD & TERM" }),
          el("div", { className: "mila-p-grid2" }, [
            pInput({ className: "mila-sha-vinput", placeholder: "2% Partnership Interest" }, d.lockInPeriod, (v) => { d.lockInPeriod = v; persistDraft(); }, false),
            pInput({ className: "mila-sha-vinput", placeholder: "Long-Term LLP Association" }, d.agreementTerm, (v) => { d.agreementTerm = v; persistDraft(); }, false)
          ])
        ])
      ]);

      // ---- PREAMBLE ----
      const preambleBox = el("div", { className: "mila-tc-intro hide-empty" }, [
        pTextarea({ className: "mila-tc-intro-ta", placeholder: "Agreement preamble..." }, d.preamble, (v) => {
          d.preamble = v;
          markEmptyClass(preambleBox, v);
          persistDraft();
        }, false)
      ]);
      markEmptyClass(preambleBox, d.preamble);

      // ---- SCHEDULE I: PARTNERS / SHAREHOLDERS EQUITY TABLE ----
      const equityHost = el("div", { className: "mila-sha-equity-sec" });

      function renderEquitySchedule() {
        clearNode(equityHost);
        const partners = Array.isArray(d.partners) ? d.partners : [];
        const totalCap = partners.reduce((s, p) => s + parseNum(p.capital), 0);
        const totalEq = Math.round(partners.reduce((s, p) => s + parseNum(p.equityPct), 0) * 100) / 100;
        const totalPr = Math.round(partners.reduce((s, p) => s + parseNum(p.profitPct), 0) * 100) / 100;
        const eqOk = Math.abs(totalEq - 100) < 0.01;
        const prOk = Math.abs(totalPr - 100) < 0.01;

        equityHost.appendChild(
          el("div", { className: "mila-sha-sec-head" }, [
            el("div", {
              className: "mila-p-kicker",
              text: isLlpMode
                ? "BETWEEN — PROMOTER / EXISTING PROPRIETOR & INVESTOR / INCOMING PARTNER"
                : "SCHEDULE I — SHAREHOLDERS / PARTNERS & EQUITY STRUCTURE"
            }),
            el("span", {
              className: "mila-sha-balance-pill " + (eqOk && prOk ? "ok" : "warn"),
              text: eqOk && prOk
                ? `Interest: 100% • Profit Share: 100% Balanced`
                : `Check Totals — Interest: ${totalEq}% • Profit: ${totalPr}%`
            })
          ])
        );

        const tableWrap = el("div", { className: "mila-sha-table-wrap" });
        const table = el("table", { className: "mila-sha-table" }, [
          el("thead", {}, [
            el("tr", {}, [
              el("th", { text: "Party Name & Address (Write Name Here)" }),
              el("th", { text: "Role & PAN / ID No." }),
              el("th", { className: "num", text: "Contribution (₹)" }),
              el("th", { className: "num", text: "Interest %" }),
              el("th", { className: "num", text: "Profit %" }),
              el("th", { className: "editor-only", style: "width:34px;", text: "" })
            ])
          ]),
          el("tbody", {}, partners.map((p, idx) =>
            el("tr", {}, [
              el("td", {}, [
                pInput({ className: "mila-sha-td-bold", placeholder: idx === 0 ? "Type Promoter / Proprietor Name *" : "Type Investor / Incoming Partner Name *" }, p.name, (v) => { p.name = v; persistDraft(); refreshSignatureNames(); }, false),
                pInput({ className: "mila-sha-td-sub", placeholder: "Full Residential / Business Address" }, p.address, (v) => { p.address = v; persistDraft(); }, true),
                pInput({ className: "mila-sha-td-sub", type: "tel", placeholder: "Mobile / WhatsApp (Optional)" }, p.phone, (v) => { p.phone = v; persistDraft(); }, true)
              ]),
              el("td", {}, [
                pInput({ className: "mila-sha-td-role", placeholder: idx === 0 ? "Promoter / Existing Proprietor" : "Investor / Incoming Partner" }, p.role, (v) => { p.role = v; persistDraft(); refreshSignatureNames(); }, false),
                pInput({ className: "mila-sha-td-id", placeholder: "PAN / Aadhaar (Optional)" }, p.idNumber, (v) => { p.idNumber = v.toUpperCase(); persistDraft(); refreshSignatureNames(); }, true)
              ]),
              el("td", { className: "num" }, [
                pInput({ className: "mila-sha-td-num", placeholder: "500000" }, p.capital, (v) => { p.capital = v; persistDraft(); updateEquityTotalsOnly(); }, false)
              ]),
              el("td", { className: "num" }, [
                pInput({ className: "mila-sha-td-num gold", placeholder: "50" }, p.equityPct, (v) => { p.equityPct = v; persistDraft(); updateEquityTotalsOnly(); }, false)
              ]),
              el("td", { className: "num" }, [
                pInput({ className: "mila-sha-td-num", placeholder: "50" }, p.profitPct, (v) => { p.profitPct = v; persistDraft(); updateEquityTotalsOnly(); }, false)
              ]),
              el("td", { className: "editor-only" }, [
                partners.length > 2
                  ? el("button", {
                      type: "button",
                      className: "mila-p-delrow",
                      title: "Remove partner",
                      text: "×",
                      onClick: () => {
                        d.partners.splice(idx, 1);
                        persistDraft();
                        render();
                      }
                    })
                  : null
              ])
            ])
          )),
          el("tfoot", {}, [
            el("tr", { className: "mila-sha-tfoot-row" }, [
              el("td", { colspan: "2", id: "milaShaTotalLabel", text: `TOTAL (${partners.length} PARTNERS / SHAREHOLDERS)` }),
              el("td", { className: "num", id: "milaShaTotalCap", text: totalCap > 0 ? formatInr(totalCap) : "—" }),
              el("td", { className: "num " + (eqOk ? "ok" : "warn"), id: "milaShaTotalEq", text: `${totalEq}%` }),
              el("td", { className: "num " + (prOk ? "ok" : "warn"), id: "milaShaTotalPr", text: `${totalPr}%` }),
              el("td", { className: "editor-only" })
            ])
          ])
        ]);

        tableWrap.appendChild(table);
        equityHost.appendChild(tableWrap);

        equityHost.appendChild(
          el("div", { className: "editor-only", style: "margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;" }, [
            el("button", {
              type: "button",
              className: "mila-p-addbtn",
              text: "+ Add Partner / Shareholder",
              onClick: () => {
                d.partners.push({
                  id: uid("pt"),
                  name: "",
                  role: "Equity Partner / Shareholder",
                  idNumber: "",
                  address: "",
                  phone: "",
                  capital: "",
                  equityPct: "0",
                  profitPct: "0",
                  signatureDataUrl: ""
                });
                persistDraft();
                render();
              }
            }),
            el("button", {
              type: "button",
              className: "mila-p-preset",
              text: "Split 98% / 2%",
              onClick: () => {
                if (d.partners.length >= 2) {
                  d.partners[0].equityPct = "98"; d.partners[0].profitPct = "98";
                  d.partners[1].equityPct = "2"; d.partners[1].profitPct = "2";
                  for (let k = 2; k < d.partners.length; k += 1) { d.partners[k].equityPct = "0"; d.partners[k].profitPct = "0"; }
                  persistDraft();
                  render();
                }
              }
            }),
            el("button", {
              type: "button",
              className: "mila-p-preset",
              text: "Split 50% / 50%",
              onClick: () => {
                if (d.partners.length >= 2) {
                  d.partners[0].equityPct = "50"; d.partners[0].profitPct = "50";
                  d.partners[1].equityPct = "50"; d.partners[1].profitPct = "50";
                  for (let k = 2; k < d.partners.length; k += 1) { d.partners[k].equityPct = "0"; d.partners[k].profitPct = "0"; }
                  persistDraft();
                  render();
                }
              }
            }),
            el("button", {
              type: "button",
              className: "mila-p-preset",
              text: "Split 60% / 40%",
              onClick: () => {
                if (d.partners.length >= 2) {
                  d.partners[0].equityPct = "60"; d.partners[0].profitPct = "60";
                  d.partners[1].equityPct = "40"; d.partners[1].profitPct = "40";
                  for (let k = 2; k < d.partners.length; k += 1) { d.partners[k].equityPct = "0"; d.partners[k].profitPct = "0"; }
                  persistDraft();
                  render();
                }
              }
            }),
            el("button", {
              type: "button",
              className: "mila-p-preset",
              text: "Split 70% / 30%",
              onClick: () => {
                if (d.partners.length >= 2) {
                  d.partners[0].equityPct = "70"; d.partners[0].profitPct = "70";
                  d.partners[1].equityPct = "30"; d.partners[1].profitPct = "30";
                  for (let k = 2; k < d.partners.length; k += 1) { d.partners[k].equityPct = "0"; d.partners[k].profitPct = "0"; }
                  persistDraft();
                  render();
                }
              }
            })
          ])
        );
      }

      function updateEquityTotalsOnly() {
        const partners = Array.isArray(d.partners) ? d.partners : [];
        const totalCap = partners.reduce((s, p) => s + parseNum(p.capital), 0);
        const totalEq = Math.round(partners.reduce((s, p) => s + parseNum(p.equityPct), 0) * 100) / 100;
        const totalPr = Math.round(partners.reduce((s, p) => s + parseNum(p.profitPct), 0) * 100) / 100;
        const eqOk = Math.abs(totalEq - 100) < 0.01;
        const prOk = Math.abs(totalPr - 100) < 0.01;

        const capEl = equityHost.querySelector("#milaShaTotalCap");
        const eqEl = equityHost.querySelector("#milaShaTotalEq");
        const prEl = equityHost.querySelector("#milaShaTotalPr");
        const pill = equityHost.querySelector(".mila-sha-balance-pill");
        if (capEl) capEl.textContent = totalCap > 0 ? formatInr(totalCap) : "—";
        if (eqEl) { eqEl.textContent = `${totalEq}%`; eqEl.className = "num " + (eqOk ? "ok" : "warn"); }
        if (prEl) { prEl.textContent = `${totalPr}%`; prEl.className = "num " + (prOk ? "ok" : "warn"); }
        if (pill) {
          pill.className = "mila-sha-balance-pill " + (eqOk && prOk ? "ok" : "warn");
          pill.textContent = eqOk && prOk
            ? "Equity: 100% • Profit Share: 100% Balanced"
            : `Check Totals — Equity: ${totalEq}% • Profit: ${totalPr}%`;
        }
        refreshSignatureNames();
      }

      // ---- CLAUSES ----
      const clausesHost = el("div", { className: "mila-tc-clauses" });
      function renderClauses() {
        clearNode(clausesHost);
        (d.clauses || []).forEach((cl, idx) => {
          clausesHost.appendChild(
            el("div", { className: "mila-tc-clause" }, [
              el("div", { className: "mila-tc-clause-head" }, [
                el("span", { className: "mila-tc-clause-num", text: `${idx + 1}.` }),
                pInput({ className: "mila-tc-clause-title", placeholder: "Clause Title..." }, cl.title, (v) => { cl.title = v; persistDraft(); }, false),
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
              pTextarea({ className: "mila-tc-clause-body", placeholder: "Clause terms..." }, cl.body, (v) => { cl.body = v; persistDraft(); }, false)
            ])
          );
        });
      }
      renderClauses();

      const presetsBar = el("div", { className: "mila-p-addbar editor-only" }, [
        el("button", {
          type: "button",
          className: "mila-p-addbtn",
          text: "+ Add Custom Clause",
          onClick: () => {
            d.clauses.push({ id: uid("cl"), title: "Additional Covenant", body: "" });
            persistDraft();
            renderClauses();
          }
        }),
        el("div", { className: "mila-p-presets" }, [
          ...CLAUSE_PRESETS.map((pr) =>
            el("button", {
              type: "button",
              className: "mila-p-preset",
              text: pr.label,
              onClick: () => {
                d.clauses.push({ id: uid("cl"), title: pr.title, body: pr.body });
                persistDraft();
                renderClauses();
                notify(`Added "${pr.title}"`);
              }
            })
          ),
          el("button", {
            type: "button",
            className: "mila-p-preset",
            text: "Reset 11 LLP 2% Clauses",
            onClick: () => {
              d.clauses = LLP_2PCT_CLAUSES.map((c) => ({ id: uid("cl"), title: c.title, body: c.body }));
              persistDraft();
              renderClauses();
              notify("Restored all 11 LLP 2% Partnership Agreement clauses.");
            }
          }),
          el("button", {
            type: "button",
            className: "mila-p-preset",
            text: "Load 10 General Equity Clauses",
            onClick: () => {
              d.clauses = DEFAULT_CLAUSES.map((c) => ({ id: uid("cl"), title: c.title, body: c.body }));
              persistDraft();
              renderClauses();
              notify("Loaded 10 standard Indian Shareholder & Partnership clauses.");
            }
          })
        ])
      ]);

      // ---- EXECUTION, OFFICIAL SEAL & MULTI-PARTNER SIGNATURES ----
      const execSection = el("div", { className: "mila-sha-exec-sec" });
      const sigGridHost = el("div", { className: "mila-sha-sig-grid" });

      const activeSealUrl = d.showSeal !== false
        ? (d.sealMode === "custom" && b.sealDataUrl
            ? b.sealDataUrl
            : renderOfficialSealDataUrl({
                colorHex: getSealColorHex(d.sealColor),
                topText: d.sealTopText || b.name || "MILA HOSPITALITY CONSULTANT",
                bottomText: d.sealBottomText || d.executionPlace || "BENGALURU • INDIA",
                centerTitle: d.sealCenterTitle || "OFFICIAL SEAL",
                centerSub: "PARTNER COPY",
                regNo: b.udyamNumber || ""
              }))
        : "";

      function refreshSignatureNames() {
        renderSignatureGrid();
      }

      function renderSignatureGrid() {
        clearNode(sigGridHost);
        const partners = Array.isArray(d.partners) ? d.partners : [];
        partners.forEach((p, idx) => {
          const isFounder = idx === 0;
          const sigSrc = isFounder ? (p.signatureDataUrl || b.signatureDataUrl || "") : (p.signatureDataUrl || "");

          sigGridHost.appendChild(
            el("div", { className: "mila-sha-sigcard" }, [
              el("div", {
                className: "mila-p-kicker",
                text: isFounder
                  ? `FOR ${(b.name || "MILA HOSPITALITY CONSULTANT").toUpperCase()}`
                  : (isLlpMode && idx === 1
                      ? "INVESTOR / INCOMING PARTNER"
                      : `PARTY ${idx + 1} — PARTNER / SHAREHOLDER (${parseNum(p.equityPct)}% EQUITY)`)
              }),
              el("div", { className: "mila-sha-sigstage" }, [
                el("button", {
                  type: "button",
                  className: "mila-p-sigbtn" + (sigSrc ? "" : " editor-only"),
                  onClick: () => { if (!state.cleanPreview) openSignatureCreator(idx); }
                }, sigSrc
                  ? [el("img", { src: sigSrc, alt: "Signature" })]
                  : [el("span", { text: isFounder ? "+ Tap to Sign (Promoter / MILA)" : "+ Tap to Sign Digitally (or leave blank for pen)" })]
                ),
                isFounder && activeSealUrl
                  ? el("img", {
                      src: activeSealUrl,
                      alt: "MILA Hospitality Official Company Seal",
                      className: "mila-sha-seal-img"
                    })
                  : null
              ]),
              sigSrc
                ? el("div", { className: "editor-only", style: "display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;" }, [
                    el("button", { type: "button", className: "mila-p-preset", text: "Edit / Redraw", onClick: () => openSignatureCreator(idx) }),
                    el("button", {
                      type: "button",
                      className: "mila-p-preset",
                      text: "Leave Blank for Pen",
                      onClick: () => {
                        if (isFounder) { b.signatureDataUrl = ""; persistBusiness(); }
                        p.signatureDataUrl = "";
                        persistDraft();
                        render();
                      }
                    })
                  ])
                : null,
              el("div", { className: "mila-tc-sigline" }, [
                el("div", {
                  className: "mila-tc-signame-static",
                  text: `${isFounder && isLlpMode ? "Promoter's Name" : "Name"}: ${p.name && p.name.trim() ? p.name.trim() : "___________________________"}`
                }),
                el("div", {
                  className: "mila-tc-sigrole-static",
                  text: `Role: ${p.role || (isFounder ? "Promoter / Existing Proprietor" : "Investor / Incoming Partner")}`
                }),
                el("div", {
                  className: "mila-sha-sigmeta",
                  text: [
                    `Date: ${d.effectiveDate ? formatDisplayDate(d.effectiveDate) : "__________________"}`,
                    p.idNumber ? `PAN/ID: ${p.idNumber}` : ""
                  ].filter(Boolean).join("   •   ")
                })
              ])
            ])
          );
        });
      }

      renderEquitySchedule();
      renderSignatureGrid();

      execSection.appendChild(el("div", { className: "mila-sha-exec-title", text: "EXECUTION, OFFICIAL SEAL & SIGNATURES" }));
      execSection.appendChild(
        pTextarea(
          { className: "mila-tc-intro-ta", placeholder: "Execution declaration..." },
          d.executionDeclaration || DEFAULT_EXECUTION_DECLARATION,
          (v) => { d.executionDeclaration = v; persistDraft(); },
          false
        )
      );

      // Editable Seal Text Controls (when generated seal is active)
      if (d.showSeal !== false && d.sealMode !== "custom") {
        execSection.appendChild(
          el("div", { className: "mila-sha-seal-editor editor-only" }, [
            el("span", { className: "mila-sha-ctrl-lbl", text: "Customize Official Seal Ring:" }),
            el("div", { className: "mila-sha-seal-fields" }, [
              el("input", {
                type: "text",
                className: "mila-sha-mini-input",
                value: d.sealTopText || "",
                placeholder: "Top Ring (e.g., MILA HOSPITALITY CONSULTANT)",
                onChange: (e) => { d.sealTopText = e.target.value; persistDraft(); render(); }
              }),
              el("input", {
                type: "text",
                className: "mila-sha-mini-input",
                value: d.sealBottomText || "",
                placeholder: "Bottom Ring (e.g., BENGALURU • INDIA)",
                onChange: (e) => { d.sealBottomText = e.target.value; persistDraft(); render(); }
              }),
              el("input", {
                type: "text",
                className: "mila-sha-mini-input",
                value: d.sealCenterTitle || "",
                placeholder: "Center Text (e.g., OFFICIAL SEAL)",
                onChange: (e) => { d.sealCenterTitle = e.target.value; persistDraft(); render(); }
              })
            ])
          ])
        );
      }

      execSection.appendChild(sigGridHost);

      // Witnesses Block
      if (d.includeWitnesses !== false) {
        execSection.appendChild(
          el("div", { className: "mila-sha-witness-sec" }, [
            el("div", { className: "mila-p-kicker", style: "margin-bottom:8px;", text: "IN THE PRESENCE OF WITNESSES" }),
            el("div", { className: "mila-sha-sig-grid" }, [
              el("div", { className: "mila-sha-witness-card" }, [
                el("div", { className: "mila-p-kicker", text: "WITNESS 1" }),
                el("div", { className: "mila-sha-witness-space" }),
                pInput({ className: "mila-tc-signame", placeholder: "Witness 1 Full Name (leave blank for pen)" }, d.witness1Name, (v) => { d.witness1Name = v; persistDraft(); }, false),
                pInput({ className: "mila-tc-sigrole", placeholder: "Address / PAN / Phone" }, d.witness1Detail, (v) => { d.witness1Detail = v; persistDraft(); }, false)
              ]),
              el("div", { className: "mila-sha-witness-card" }, [
                el("div", { className: "mila-p-kicker", text: "WITNESS 2" }),
                el("div", { className: "mila-sha-witness-space" }),
                pInput({ className: "mila-tc-signame", placeholder: "Witness 2 Full Name (leave blank for pen)" }, d.witness2Name, (v) => { d.witness2Name = v; persistDraft(); }, false),
                pInput({ className: "mila-tc-sigrole", placeholder: "Address / PAN / Phone" }, d.witness2Detail, (v) => { d.witness2Detail = v; persistDraft(); }, false)
              ])
            ])
          ])
        );
      }

      // Legal Note / Disclaimer Box
      const legalNoteBox = el("div", { className: "mila-sha-legalnote hide-empty" }, [
        pTextarea(
          { className: "mila-sha-legalnote-ta", placeholder: "Optional legal review note..." },
          d.legalNote || "",
          (v) => { d.legalNote = v; markEmptyClass(legalNoteBox, v); persistDraft(); },
          false
        )
      ]);
      markEmptyClass(legalNoteBox, d.legalNote || "");

      // Optional MSME Udyam Certificate Toggle (if uploaded in business settings)
      const udyamToggleBar = b.udyamCertDataUrl
        ? el("div", { className: "editor-only mila-sha-udyam-toggle" }, [
            el("label", { className: "mila-sha-toggle" }, [
              el("input", {
                type: "checkbox",
                checked: Boolean(d.includeUdyamCert),
                onChange: (e) => { d.includeUdyamCert = Boolean(e.target.checked); persistDraft(); render(); }
              }),
              `Attach Saved MSME / Udyam Registration Certificate (${b.udyamNumber || "Uploaded"}) as Final A4 Annexure Page`
            ])
          ])
        : null;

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

      const inner = el("div", { className: "mila-pdf-inner mila-sha-inner" }, [
        header,
        titleBanner,
        subtitleRow,
        ventureCard,
        preambleBox,
        equityHost,
        clausesHost,
        presetsBar,
        execSection,
        legalNoteBox,
        udyamToggleBar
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
          placeholder: "Search saved Shareholder / Partnership Agreements by partner, venture, or ref #...",
          onInput: (e) => { state.searchQuery = e.target.value; drawList(); }
        })
      );
      wrap.appendChild(listHost);

      function drawList() {
        clearNode(listHost);
        const q = state.searchQuery.trim().toLowerCase();
        const filtered = (state.records || []).filter((rec) => {
          if (!q) return true;
          const names = (rec.partners || []).map((p) => p.name).join(" ");
          return [rec.docNumber, rec.entityName, names, getDocLabel(rec.docType)].join(" ").toLowerCase().includes(q);
        });

        if (!filtered.length) {
          listHost.appendChild(
            el("div", { className: "mila-inv-empty" }, [
              el("h3", { className: "serif", text: "No Saved Shareholder Agreements Yet" }),
              el("p", { text: "Customize your A4 Bond Paper Shareholder / Partnership Agreement with equity split, official MILA seal, and signatures, then tap Save Agreement." }),
              el("button", {
                type: "button",
                className: "mila-inv-btn mila-inv-btn-gold",
                text: "Open A4 Bond Paper Editor",
                onClick: () => { state.view = "sheet"; render(); }
              })
            ])
          );
          return;
        }

        filtered.forEach((rec) => {
          const isSigned = rec.status === "SIGNED";
          const partnerSummary = (rec.partners || [])
            .map((p) => `${p.name || "Partner"} (${parseNum(p.equityPct)}%)`)
            .join("  •  ");
          listHost.appendChild(
            el("div", { className: "mila-inv-card" }, [
              el("div", { className: "mila-inv-card-top" }, [
                el("div", {}, [
                  el("div", { className: "mila-inv-num", text: `${rec.docNumber}  •  ${getDocLabel(rec.docType)}` }),
                  el("div", { className: "mila-inv-client", text: rec.entityName || "MILA Hospitality Consultant" }),
                  el("div", { className: "mila-inv-sub", text: `${partnerSummary || "2 Partners"} • ${formatDisplayDate(rec.effectiveDate)}` })
                ]),
                el("div", { style: "text-align:right;" }, [
                  el("div", { className: "mila-inv-due" + (isSigned ? " paid" : ""), text: getStatusLabel(rec.status) })
                ])
              ]),
              el("div", { className: "mila-inv-actions" }, [
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-gold", text: "Edit A4 Sheet",
                  onClick: () => {
                    state.draft = JSON.parse(JSON.stringify(rec));
                    persistDraft();
                    state.view = "sheet";
                    state.cleanPreview = false;
                    render();
                  }
                }),
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-emerald", text: "Download A4 PDF",
                  onClick: () => downloadPdf(rec)
                }),
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-wa", text: "Send on WhatsApp",
                  onClick: () => shareWhatsApp(rec)
                }),
                rec.status !== "SIGNED"
                  ? el("button", {
                      type: "button", className: "mila-inv-btn mila-inv-btn-outline", text: "Mark Executed",
                      onClick: () => {
                        rec.status = "SIGNED";
                        saveJson(STORAGE_KEYS.RECORDS, state.records);
                        notify("Marked as Executed & Signed!");
                        render();
                      }
                    })
                  : null,
                el("button", {
                  type: "button", className: "mila-inv-btn mila-inv-btn-outline", text: "Duplicate",
                  onClick: () => {
                    const copy = JSON.parse(JSON.stringify(rec));
                    copy.id = null;
                    copy.docNumber = nextDocNumber();
                    copy.status = "DRAFT";
                    copy.effectiveDate = todayIso();
                    state.draft = copy;
                    persistDraft();
                    state.view = "sheet";
                    state.cleanPreview = false;
                    render();
                    notify("Duplicated as new Shareholder Agreement!");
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

    const savedDraft = loadJson(STORAGE_KEYS.ACTIVE_DRAFT, null);
    state.draft = savedDraft && Array.isArray(savedDraft.clauses) && Array.isArray(savedDraft.partners)
      ? savedDraft
      : createBlankDraft();
    render();
  }

  window.MilaShareholderStudio = {
    render: createShareholderStudioController,
    generateShareholderPdfBlob,
    renderOfficialSealDataUrl
  };
})();
