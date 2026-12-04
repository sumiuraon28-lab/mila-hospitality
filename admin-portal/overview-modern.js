(() => {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  let chartRange = "7d";
  let showVisitors = true;
  let showEnquiries = true;
  let showApplications = true;

  function getThemePalette() {
    const isLight = document.body.classList.contains("theme-modern");
    return isLight
      ? {
          primary: "#4E22C5",
          secondary: "#17C964",
          tertiary: "#F53D5C",
          ring1: "#FF9F1C",
          ring2: "#17C964",
          ring3: "#14B8A6",
          avatarTrack: "rgba(64, 24, 157, 0.14)",
          dotFill: "#ffffff",
          iconBg1: "linear-gradient(135deg,#FF8A1E,#FF6229)",
          iconBg2: "linear-gradient(135deg,#4B18AB,#7B3FE4)",
          iconBg3: "linear-gradient(135deg,#13C57B,#1FD98C)"
        }
      : {
          primary: "#D6BD96",
          secondary: "#48B885",
          tertiary: "#E06D5B",
          ring1: "#E2C48B",
          ring2: "#48B885",
          ring3: "#C89452",
          avatarTrack: "rgba(214, 189, 150, 0.18)",
          dotFill: "#191713",
          iconBg1: "linear-gradient(135deg,#C7A46B,#8B6935)",
          iconBg2: "linear-gradient(135deg,#5E4425,#3B2915)",
          iconBg3: "linear-gradient(135deg,#1B4D3A,#113326)"
        };
  }

  function svgEl(tag, attrs, children) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.entries(attrs).forEach(([k, v]) => {
        if (v !== null && v !== undefined) node.setAttribute(k, String(v));
      });
    }
    if (Array.isArray(children)) {
      children.forEach((c) => {
        if (c) node.appendChild(c);
      });
    }
    return node;
  }

  function relativeTime(iso) {
    if (!iso) return "Just now";
    const t = new Date(iso).getTime();
    if (!t || Number.isNaN(t)) return "Recently";
    const diffSec = Math.max(0, Math.floor((Date.now() - t) / 1000));
    if (diffSec < 60) return "Just now";
    if (diffSec < 3600) return Math.floor(diffSec / 60) + "m ago";
    if (diffSec < 86400) return Math.floor(diffSec / 3600) + "h ago";
    const days = Math.floor(diffSec / 86400);
    return days === 1 ? "1d ago" : days + "d ago";
  }

  function buildDonutRing(el, pct, color, label) {
    const safePct = Math.max(0, Math.min(100, Math.round(pct || 0)));
    const r = 25;
    const circ = 2 * Math.PI * r;
    const dashOffset = circ * (1 - safePct / 100);

    const svg = svgEl("svg", { viewBox: "0 0 62 62", "aria-hidden": "true" }, [
      svgEl("circle", {
        cx: 31,
        cy: 31,
        r,
        fill: "none",
        stroke: "rgba(130, 138, 158, 0.18)",
        "stroke-width": 6
      }),
      svgEl("circle", {
        cx: 31,
        cy: 31,
        r,
        fill: "none",
        stroke: color,
        "stroke-width": 6,
        "stroke-linecap": "round",
        "stroke-dasharray": circ.toFixed(1),
        "stroke-dashoffset": dashOffset.toFixed(1)
      })
    ]);

    const wrap = el("div", { className: "mj-donut-wrap" });
    wrap.appendChild(svg);
    wrap.appendChild(el("span", { className: "mj-donut-val", text: safePct + "%" }));

    return el("div", { className: "mj-ring-item" }, [
      wrap,
      el("span", { className: "mj-ring-label", text: label })
    ]);
  }

  function buildTimeBuckets(data, rangeKey) {
    const now = new Date();
    const buckets = [];

    if (rangeKey === "7d") {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const start = d.getTime();
        const end = start + 86400000;
        const label = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
        buckets.push({ label, start, end, visitors: 0, enquiries: 0, applications: 0 });
      }
    } else if (rangeKey === "30d") {
      for (let i = 9; i >= 0; i--) {
        const end = now.getTime() - i * 3 * 86400000;
        const start = end - 3 * 86400000;
        const d = new Date(end);
        const label = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
        buckets.push({ label, start, end, visitors: 0, enquiries: 0, applications: 0 });
      }
    } else {
      for (let i = 7; i >= 0; i--) {
        const end = now.getTime() - i * 7 * 86400000;
        const start = end - 7 * 86400000;
        buckets.push({ label: "W" + (8 - i), start, end, visitors: 0, enquiries: 0, applications: 0 });
      }
    }

    const addCount = (rows, key, filterFn) => {
      (rows || []).forEach((row) => {
        if (filterFn && !filterFn(row)) return;
        const t = new Date(row.created_at || row.updated_at || 0).getTime();
        if (!t) return;
        for (let i = 0; i < buckets.length; i++) {
          if (t >= buckets[i].start && t < buckets[i].end) {
            buckets[i][key] += 1;
            break;
          }
        }
      });
    };

    addCount(data.websiteVisits, "visitors", (v) => (v.event_type || "page_view") === "page_view");
    addCount(data.enquiries, "enquiries");
    addCount(data.applications, "applications");

    return buckets;
  }

  function smoothPath(points) {
    if (!points.length) return "";
    if (points.length === 1) return "M " + points[0].x + " " + points[0].y;
    let d = "M " + points[0].x.toFixed(1) + " " + points[0].y.toFixed(1);
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cx = ((p0.x + p1.x) / 2).toFixed(1);
      d += " C " + cx + " " + p0.y.toFixed(1) + ", " + cx + " " + p1.y.toFixed(1) + ", " + p1.x.toFixed(1) + " " + p1.y.toFixed(1);
    }
    return d;
  }

  function buildSplineChartSvg(buckets) {
    const W = 680;
    const H = 238;
    const padL = 40;
    const padR = 18;
    const padT = 18;
    const padB = 32;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    let maxVal = 4;
    buckets.forEach((b) => {
      if (showVisitors && b.visitors > maxVal) maxVal = b.visitors;
      if (showEnquiries && b.enquiries > maxVal) maxVal = b.enquiries;
      if (showApplications && b.applications > maxVal) maxVal = b.applications;
    });
    const niceMax = Math.ceil(maxVal / 4) * 4;

    const svg = svgEl("svg", {
      class: "mj-chart-svg",
      viewBox: "0 0 " + W + " " + H,
      role: "img",
      "aria-label": "MILA Activity Trend Chart"
    });

    const pal = getThemePalette();
    // Subtle soft gradient fills for waves
    const defs = svgEl("defs", null, [
      svgEl("linearGradient", { id: "mjGradViolet", x1: "0", y1: "0", x2: "0", y2: "1" }, [
        svgEl("stop", { offset: "0%", "stop-color": pal.primary, "stop-opacity": "0.24" }),
        svgEl("stop", { offset: "100%", "stop-color": pal.primary, "stop-opacity": "0.0" })
      ]),
      svgEl("linearGradient", { id: "mjGradEmerald", x1: "0", y1: "0", x2: "0", y2: "1" }, [
        svgEl("stop", { offset: "0%", "stop-color": pal.secondary, "stop-opacity": "0.18" }),
        svgEl("stop", { offset: "100%", "stop-color": pal.secondary, "stop-opacity": "0.0" })
      ])
    ]);
    svg.appendChild(defs);

    // Horizontal grid lines & Y-axis labels
    const ticks = 4;
    for (let i = 0; i <= ticks; i++) {
      const val = Math.round((niceMax / ticks) * (ticks - i));
      const y = padT + (plotH / ticks) * i;
      svg.appendChild(
        svgEl("line", {
          x1: padL,
          y1: y.toFixed(1),
          x2: W - padR,
          y2: y.toFixed(1),
          stroke: "rgba(130, 138, 158, 0.18)",
          "stroke-width": 1
        })
      );
      const tNode = svgEl("text", {
        x: padL - 10,
        y: (y + 4).toFixed(1),
        "text-anchor": "end",
        fill: "#828a9e",
        "font-size": "11",
        "font-weight": "600"
      });
      tNode.textContent = String(val);
      svg.appendChild(tNode);
    }

    // X-axis labels
    const stepX = buckets.length > 1 ? plotW / (buckets.length - 1) : plotW;
    buckets.forEach((b, idx) => {
      const x = padL + stepX * idx;
      const lbl = svgEl("text", {
        x: x.toFixed(1),
        y: (H - 8).toFixed(1),
        "text-anchor": "middle",
        fill: "#828a9e",
        "font-size": "11",
        "font-weight": "600"
      });
      lbl.textContent = b.label;
      svg.appendChild(lbl);
    });

    const drawSeries = (key, strokeColor, fillUrl) => {
      const pts = buckets.map((b, idx) => ({
        x: padL + stepX * idx,
        y: padT + plotH - (b[key] / niceMax) * plotH,
        val: b[key],
        label: b.label
      }));
      const lineD = smoothPath(pts);
      if (fillUrl && pts.length > 1) {
        const areaD =
          lineD +
          " L " +
          pts[pts.length - 1].x.toFixed(1) +
          " " +
          (padT + plotH).toFixed(1) +
          " L " +
          pts[0].x.toFixed(1) +
          " " +
          (padT + plotH).toFixed(1) +
          " Z";
        svg.appendChild(svgEl("path", { d: areaD, fill: fillUrl }));
      }
      svg.appendChild(
        svgEl("path", {
          d: lineD,
          fill: "none",
          stroke: strokeColor,
          "stroke-width": 3.2,
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        })
      );
      pts.forEach((p) => {
        const c = svgEl("circle", {
          cx: p.x.toFixed(1),
          cy: p.y.toFixed(1),
          r: 4,
          fill: pal.dotFill,
          stroke: strokeColor,
          "stroke-width": 2.4
        });
        const title = svgEl("title");
        title.textContent = p.label + ": " + p.val;
        c.appendChild(title);
        svg.appendChild(c);
      });
    };

    if (showVisitors) drawSeries("visitors", pal.primary, "url(#mjGradViolet)");
    if (showEnquiries) drawSeries("enquiries", pal.secondary, "url(#mjGradEmerald)");
    if (showApplications) drawSeries("applications", pal.tertiary, null);

    return svg;
  }

  function buildRecentActivities(d, allowedIds) {
    const items = [];
    (d.websiteVisits || []).slice(0, 4).forEach((v) => {
      const isWa = v.event_type === "whatsapp_click";
      const isCall = v.event_type === "call_click";
      items.push({
        time: v.created_at,
        mod: "website_visitors",
        icon: "chart",
        title: isWa
          ? "WhatsApp button tapped on website (" + (v.device_type || "Mobile") + ")"
          : isCall
          ? "Direct Call tapped on website (" + (v.device_type || "Mobile") + ")"
          : "Website visitor from " + (v.source_label || "Direct") + " (" + (v.device_type || "Mobile") + ")"
      });
    });
    (d.enquiries || []).slice(0, 4).forEach((e) => {
      items.push({
        time: e.created_at,
        mod: "enquiries",
        icon: "inbox",
        title: "New enquiry from " + (e.client_name || "Client") + " — " + (e.service_interest || "Hospitality")
      });
    });
    (d.applications || []).slice(0, 4).forEach((a) => {
      items.push({
        time: a.created_at,
        mod: "applications",
        icon: "clipboard",
        title: (a.candidate_name || "Candidate") + " applied for " + (a.vacancy_title || "Hospitality Role")
      });
    });
    (d.logs || []).slice(0, 3).forEach((l) => {
      items.push({
        time: l.created_at,
        mod: "activity",
        icon: "layers",
        title: l.summary || ((l.action || "UPDATE") + " in " + (l.module || "Portal"))
      });
    });

    items.sort((a, b) => new Date(b.time || 0).getTime() - new Date(a.time || 0).getTime());
    return items.filter((it) => allowedIds.has(it.mod)).slice(0, 5);
  }

  function renderModernOverview(container, ctx) {
    const {
      state,
      el,
      svgIcon,
      setModule,
      allowedModules,
      moduleCount,
      MODULES,
      ROLE_LABELS,
      canWrite,
      openVacancyModal,
      openBannerModal,
      buildAppUsersDirectory,
      getPromoBanners
    } = ctx;

    const d = state.data;
    const allowedList = allowedModules();
    const allowedIds = new Set(allowedList.map((m) => m.id));
    const pageViews = (d.websiteVisits || []).filter((v) => (v.event_type || "page_view") === "page_view");
    const mobileViews = pageViews.filter((v) => v.device_type === "Mobile").length;
    const publishedVacancies = (d.vacancies || []).filter((v) => v.published);
    const cvCount = (d.candidates || []).filter((c) => c.cv_file_name && c.cv_storage_path).length;
    const promoBanners = getPromoBanners();
    const appUsers = buildAppUsersDirectory();

    const rerender = () => {
      container.replaceChildren();
      renderModernOverview(container, ctx);
    };

    // ------------------------------------------------------------------
    // 1. TOP ROW: 4 Vivid Full-Color KPI Cards (Exact Reference Match!)
    // ------------------------------------------------------------------
    const topStats = [
      {
        label: "Website Visitors",
        value: pageViews.length,
        mod: "website_visitors",
        icon: "chart",
        tone: "mj-stat-violet"
      },
      {
        label: "Service Enquiries",
        value: (d.enquiries || []).length,
        mod: "enquiries",
        icon: "inbox",
        tone: "mj-stat-blue"
      },
      {
        label: "Job Applications",
        value: (d.applications || []).length,
        mod: "applications",
        icon: "userCheck",
        tone: "mj-stat-emerald"
      },
      {
        label: "Open Vacancies",
        value: publishedVacancies.length,
        mod: "vacancies",
        icon: "briefcase",
        tone: "mj-stat-lime"
      }
    ];

    const kpiGrid = el("div", { className: "mj-kpi-grid" });
    topStats.forEach((s) => {
      const clickable = allowedIds.has(s.mod);
      kpiGrid.appendChild(
        el(
          "button",
          {
            type: "button",
            className: "mj-stat-card " + s.tone,
            onClick: clickable ? () => setModule(s.mod) : null
          },
          [
            el("span", { className: "mj-stat-icon-box" }, [svgIcon(s.icon, 24)]),
            el("span", { className: "mj-stat-copy" }, [
              el("div", { className: "mj-stat-label", text: s.label }),
              el("div", { className: "mj-stat-value", text: String(s.value) })
            ])
          ]
        )
      );
    });
    container.appendChild(kpiGrid);

    // ------------------------------------------------------------------
    // 2. MIDDLE SPLIT: Left Profile & Activities | Right Chart & Featured
    // ------------------------------------------------------------------
    const mainSplit = el("div", { className: "mj-main-split" });

    // LEFT COLUMN CARD
    const profileCard = el("div", { className: "mj-profile-card" });

    const pal = getThemePalette();
    const avatarRingWrap = el("div", { className: "mj-avatar-ring" });
    avatarRingWrap.appendChild(
      svgEl("svg", { viewBox: "0 0 96 96", "aria-hidden": "true" }, [
        svgEl("circle", {
          cx: 48,
          cy: 48,
          r: 43,
          fill: "none",
          stroke: pal.avatarTrack,
          "stroke-width": 5
        }),
        svgEl("circle", {
          cx: 48,
          cy: 48,
          r: 43,
          fill: "none",
          stroke: pal.primary,
          "stroke-width": 5,
          "stroke-linecap": "round",
          "stroke-dasharray": "270",
          "stroke-dashoffset": "54"
        })
      ])
    );
    avatarRingWrap.appendChild(
      el("div", { className: "mj-avatar-inner" }, [
        el("img", { src: "./icon-192.png", alt: "MILA Hospitality Logo" })
      ])
    );

    const mobilePct = pageViews.length
      ? Math.round((mobileViews / pageViews.length) * 100)
      : (d.services || []).length
      ? Math.round(((d.services || []).filter((s) => s.published).length / d.services.length) * 100)
      : 100;
    const mobileRingLabel = pageViews.length ? "Mobile" : "Services";

    const jobsPct = (d.vacancies || []).length
      ? Math.round((publishedVacancies.length / d.vacancies.length) * 100)
      : 0;
    const cvPct = (d.candidates || []).length
      ? Math.round((cvCount / d.candidates.length) * 100)
      : 0;

    const adminName = (state.admin && state.admin.displayName) || "MILA Admin";
    const adminRole = (state.admin && (ROLE_LABELS[state.admin.role] || state.admin.role)) || "Super Admin";

    profileCard.appendChild(
      el("div", { className: "mj-profile-top" }, [
        avatarRingWrap,
        el("div", { className: "mj-profile-name", text: adminName }),
        el("div", { className: "mj-profile-role", text: adminRole + " • MILA Hospitality" }),
        el("div", { className: "mj-rings-row" }, [
          buildDonutRing(el, mobilePct, pal.ring1, mobileRingLabel),
          buildDonutRing(el, jobsPct, pal.ring2, "Live Jobs"),
          buildDonutRing(el, cvPct, pal.ring3, "CVs Ready")
        ])
      ])
    );

    // Recent Activities inside Left Column Card
    const activitiesBox = el("div", { className: "mj-activities-box" });
    activitiesBox.appendChild(el("div", { className: "mj-box-heading", text: "Recent Activities" }));
    const recentItems = buildRecentActivities(d, allowedIds);
    const actList = el("div", { className: "mj-activity-list" });
    if (!recentItems.length) {
      actList.appendChild(
        el("div", {
          className: "record-small",
          text: "Live website visits, client enquiries, and candidate applications will appear here automatically."
        })
      );
    } else {
      recentItems.forEach((it) => {
        actList.appendChild(
          el(
            "div",
            {
              className: "mj-activity-item",
              onClick: () => setModule(it.mod)
            },
            [
              el("span", { className: "mj-activity-icon" }, [svgIcon(it.icon, 16)]),
              el("div", { style: "min-width:0;flex:1;" }, [
                el("div", { className: "mj-activity-title", text: it.title }),
                el("div", { className: "mj-activity-time", text: relativeTime(it.time) })
              ])
            ]
          )
        );
      });
    }
    activitiesBox.appendChild(actList);
    profileCard.appendChild(activitiesBox);
    mainSplit.appendChild(profileCard);

    // RIGHT COLUMN STACK
    const rightStack = el("div", { className: "mj-right-stack" });

    // A) Interactive Wave Stats Card
    const chartCard = el("div", { className: "mj-chart-card" });

    const makeToggle = (labelText, isOn, onClass, onToggle) =>
      el(
        "label",
        {
          className: "mj-switch-label",
          onClick: (ev) => {
            ev.preventDefault();
            onToggle();
            rerender();
          }
        },
        [
          el("span", { text: labelText }),
          el("span", { className: "mj-switch-pill" + (isOn ? " " + onClass : "") })
        ]
      );

    const rangeSelect = el(
      "select",
      {
        className: "mj-range-select",
        "aria-label": "Select timeframe",
        onChange: (ev) => {
          chartRange = ev.target.value;
          rerender();
        }
      },
      [
        el("option", { value: "7d", text: "Last 7 Days", selected: chartRange === "7d" }),
        el("option", { value: "30d", text: "Last 30 Days", selected: chartRange === "30d" }),
        el("option", { value: "8w", text: "Last 8 Weeks", selected: chartRange === "8w" })
      ]
    );
    rangeSelect.value = chartRange;

    chartCard.appendChild(
      el("div", { className: "mj-chart-head" }, [
        el("div", { className: "mj-chart-title", text: "MILA Live Stats" }),
        el("div", { className: "mj-chart-controls" }, [
          makeToggle("Visitors", showVisitors, "on-violet", () => {
            showVisitors = !showVisitors;
          }),
          makeToggle("Enquiries", showEnquiries, "on-emerald", () => {
            showEnquiries = !showEnquiries;
          }),
          makeToggle("Applications", showApplications, "on-coral", () => {
            showApplications = !showApplications;
          }),
          rangeSelect
        ])
      ])
    );

    const buckets = buildTimeBuckets(d, chartRange);
    const chartWrap = el("div", { className: "mj-chart-canvas-wrap" });
    chartWrap.appendChild(buildSplineChartSvg(buckets));
    chartCard.appendChild(chartWrap);

    chartCard.appendChild(
      el("div", { className: "mj-chart-legend" }, [
        el("span", { className: "mj-legend-item" }, [
          el("span", { className: "mj-legend-dot", style: "background:" + pal.primary + ";" }),
          el("span", { text: "Website Visitors" })
        ]),
        el("span", { className: "mj-legend-item" }, [
          el("span", { className: "mj-legend-dot", style: "background:" + pal.secondary + ";" }),
          el("span", { text: "Service Enquiries" })
        ]),
        el("span", { className: "mj-legend-item" }, [
          el("span", { className: "mj-legend-dot", style: "background:" + pal.tertiary + ";" }),
          el("span", { text: "Job Applications" })
        ])
      ])
    );
    rightStack.appendChild(chartCard);

    // B) Featured 2-Column Cards ("Active Vacancies & Quick Studios")
    const featuredHeadActions = el("div", { style: "display:flex;gap:8px;flex-wrap:wrap;" });
    if (allowedIds.has("invoices")) {
      featuredHeadActions.appendChild(
        el("button", {
          type: "button",
          className: "btn btn-gold btn-sm",
          text: "+ New Invoice",
          onClick: () => setModule("invoices")
        })
      );
    }
    if (canWrite("vacancies")) {
      featuredHeadActions.appendChild(
        el("button", {
          type: "button",
          className: "btn btn-outline btn-sm",
          text: "+ Post Vacancy",
          onClick: () => openVacancyModal(null)
        })
      );
    }

    rightStack.appendChild(
      el("div", { className: "mj-featured-head" }, [
        el("div", {
          className: "mj-featured-title",
          text: publishedVacancies.length ? "Active Hospitality Vacancies" : "Quick Executive Studios"
        }),
        featuredHeadActions
      ])
    );

    const featuredGrid = el("div", { className: "mj-featured-grid" });
    const featureCardsData = [];

    publishedVacancies.slice(0, 2).forEach((job, idx) => {
      featureCardsData.push({
        sub: job.division_name || job.property_type || "MILA Recruitment",
        title: job.title || "Hospitality Position",
        highlight: job.compensation_range || job.experience_level || "Competitive Package",
        desc: job.summary || job.responsibilities || "Live hospitality opening published on MILA Careers.",
        pill: job.employment_type || "FULL-TIME",
        loc: job.location || "Bengaluru / Pan-India",
        iconBg: idx === 0 ? pal.iconBg1 : pal.iconBg2,
        icon: "briefcase",
        onClick: () => setModule("vacancies")
      });
    });

    if (featureCardsData.length < 2 && allowedIds.has("invoices")) {
      featureCardsData.push({
        sub: "MILA Billing Suite",
        title: "Client Invoices & Quotations",
        highlight: "Instant Luxury Branded PDF",
        desc: "Create editable hospitality consultancy invoices, quotations, and terms PDFs ready to share on WhatsApp.",
        pill: "PDF STUDIO",
        loc: "WhatsApp Ready",
        iconBg: pal.iconBg1,
        icon: "layers",
        onClick: () => setModule("invoices")
      });
    }

    if (featureCardsData.length < 2 && allowedIds.has("website_visitors")) {
      featureCardsData.push({
        sub: "milahospitalityconsultant.in",
        title: "Live Website Visitors Tracker",
        highlight: pageViews.length + " Page Views Tracked",
        desc: "Monitor live mobile & desktop visitors, Google Search / Instagram sources, and instant WhatsApp button taps.",
        pill: "REAL-TIME",
        loc: "All 9 Pages",
        iconBg: pal.iconBg3,
        icon: "chart",
        onClick: () => setModule("website_visitors")
      });
    }

    featureCardsData.slice(0, 2).forEach((fc) => {
      featuredGrid.appendChild(
        el("div", { className: "mj-feature-card", onClick: fc.onClick }, [
          el("div", { className: "mj-feature-top" }, [
            el("div", { style: "min-width:0;" }, [
              el("div", { className: "mj-feature-sub", text: fc.sub }),
              el("div", { className: "mj-feature-name", text: fc.title })
            ]),
            el("span", { className: "mj-feature-badge-icon", style: "background:" + fc.iconBg + ";" }, [
              svgIcon(fc.icon, 20)
            ])
          ]),
          el("div", { className: "mj-feature-highlight", text: fc.highlight }),
          el("div", { className: "mj-feature-desc", text: fc.desc }),
          el("div", { className: "mj-feature-foot" }, [
            el("span", { className: "mj-feature-pill", text: fc.pill }),
            el("span", { className: "mj-feature-loc", text: fc.loc })
          ])
        ])
      );
    });
    rightStack.appendChild(featuredGrid);

    mainSplit.appendChild(rightStack);
    container.appendChild(mainSplit);

    // ------------------------------------------------------------------
    // 3. QUICK EXECUTIVE SHORTCUTS BAR
    // ------------------------------------------------------------------
    const quickBar = el("div", { className: "mj-quick-bar" });
    const shortcuts = [
      { id: "invoices", label: "Invoices (PDF)", cls: "btn btn-gold btn-sm" },
      { id: "quotations", label: "Quotations (PDF)", cls: "btn btn-outline btn-sm" },
      { id: "terms_pdf", label: "Terms & Conditions (PDF)", cls: "btn btn-outline btn-sm" },
      { id: "growth_hub", label: "Growth & Revenue Hub", cls: "btn btn-outline btn-sm" },
      { id: "website_visitors", label: "Live Website Visitors", cls: "btn btn-outline btn-sm" },
      { id: "ai_chats", label: "AI Concierge Chats", cls: "btn btn-ghost btn-sm" },
      { id: "frontend_builder", label: "Edit App Home", cls: "btn btn-ghost btn-sm" }
    ];
    shortcuts.forEach((sc) => {
      if (!allowedIds.has(sc.id)) return;
      quickBar.appendChild(
        el("button", {
          type: "button",
          className: sc.cls,
          text: sc.label,
          onClick: () => setModule(sc.id)
        })
      );
    });
    if (canWrite("banners")) {
      quickBar.appendChild(
        el("button", {
          type: "button",
          className: "btn btn-ghost btn-sm",
          text: "+ New Top Banner (" + promoBanners.filter((b) => b.published).length + ")",
          onClick: () => openBannerModal(null)
        })
      );
    }
    if (allowedIds.has("users")) {
      quickBar.appendChild(
        el("button", {
          type: "button",
          className: "btn btn-ghost btn-sm",
          text: "Logged-In Users (" + appUsers.length + ")",
          onClick: () => setModule("users")
        })
      );
    }
    container.appendChild(quickBar);

    // ------------------------------------------------------------------
    // 4. COMPLETE MILA CONTROL HUB (All 20+ Tools Organized Below)
    // ------------------------------------------------------------------
    const hubSections = [
      {
        eyebrow: "Home Screen",
        title: "Front-End & Home Design",
        ids: ["frontend_builder", "home_hero", "track_record", "divisions", "mixology_spotlight", "banners", "contact_info"]
      },
      {
        eyebrow: "All 6 App Sections",
        title: "App Pages & Catalog",
        ids: ["cms_about", "cms_services_page", "cms_industries", "cms_expertise", "cms_portfolio_page", "cms_careers_page", "services", "portfolio", "testimonials"]
      },
      {
        eyebrow: "Daily Operations",
        title: "Revenue, Leads & Recruitment",
        ids: ["website_visitors", "growth_hub", "invoices", "quotations", "terms_pdf", "enquiries", "users", "vacancies", "applications", "candidates", "cvs"]
      }
    ];

    const visibleHubs = hubSections
      .map((sec) => ({
        ...sec,
        mods: sec.ids
          .filter((id) => allowedIds.has(id))
          .map((id) => MODULES.find((m) => m.id === id))
          .filter(Boolean)
      }))
      .filter((sec) => sec.mods.length > 0);

    if (visibleHubs.length > 0) {
      container.appendChild(
        el("div", { className: "section-kicker-row" }, [
          el("h3", { className: "serif", text: "All MILA Control Tools" }),
          el("span", { className: "record-small", text: "1-tap access to every section of your app & website" })
        ])
      );

      const hubGrid = el("div", { className: "control-hub-grid" });
      visibleHubs.forEach((sec) => {
        const itemsWrap = el("div", { className: "hub-items" });
        sec.mods.forEach((mod) => {
          const cnt = moduleCount(mod.id);
          itemsWrap.appendChild(
            el(
              "button",
              {
                type: "button",
                className: "hub-link",
                onClick: () => setModule(mod.id)
              },
              [
                el("span", { className: "hub-link-left" }, [
                  el("span", { className: "hub-link-icon" }, [svgIcon(mod.icon || "grid", 16)]),
                  el("span", { className: "hub-link-text" }, [
                    el("span", { className: "hub-link-title", text: mod.label }),
                    mod.desc ? el("span", { className: "hub-link-sub", text: mod.desc }) : null
                  ])
                ]),
                el("span", { className: "hub-link-right" }, [
                  cnt !== null ? el("span", { className: "nav-count", text: cnt }) : null,
                  el("span", { style: "color:var(--stone);display:inline-flex;" }, [svgIcon("chevronRight", 14)])
                ])
              ]
            )
          );
        });

        hubGrid.appendChild(
          el("div", { className: "hub-card" }, [
            el("div", { className: "hub-card-head" }, [
              el("div", null, [
                el("div", { className: "eyebrow", text: sec.eyebrow }),
                el("div", { className: "hub-card-title", text: sec.title })
              ])
            ]),
            itemsWrap
          ])
        );
      });
      container.appendChild(hubGrid);
    }
  }

  window.MilaModernOverview = {
    renderModernOverview
  };
})();
