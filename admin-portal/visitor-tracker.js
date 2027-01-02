(() => {
  "use strict";

  const SETUP_SQL = [
    "CREATE TABLE IF NOT EXISTS public.website_visits (",
    "  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),",
    "  session_id text NOT NULL CHECK (char_length(session_id) BETWEEN 4 AND 80),",
    "  event_type text NOT NULL DEFAULT 'page_view'",
    "    CHECK (event_type IN ('page_view', 'whatsapp_click', 'call_click', 'enquiry_click')),",
    "  page_path text NOT NULL CHECK (char_length(page_path) BETWEEN 1 AND 260),",
    "  page_title text NOT NULL DEFAULT '' CHECK (char_length(page_title) <= 180),",
    "  device_type text NOT NULL DEFAULT 'Mobile'",
    "    CHECK (device_type IN ('Mobile', 'Tablet', 'Desktop')),",
    "  os_name text NOT NULL DEFAULT 'Unknown' CHECK (char_length(os_name) <= 40),",
    "  source_label text NOT NULL DEFAULT 'Direct' CHECK (char_length(source_label) <= 60),",
    "  referrer_host text NOT NULL DEFAULT '' CHECK (char_length(referrer_host) <= 120),",
    "  utm_source text NOT NULL DEFAULT '' CHECK (char_length(utm_source) <= 60),",
    "  event_label text NOT NULL DEFAULT '' CHECK (char_length(event_label) <= 120),",
    "  screen_size text NOT NULL DEFAULT '' CHECK (char_length(screen_size) <= 24),",
    "  visitor_city text NOT NULL DEFAULT '' CHECK (char_length(visitor_city) <= 60),",
    "  visitor_state text NOT NULL DEFAULT '' CHECK (char_length(visitor_state) <= 60),",
    "  visitor_country text NOT NULL DEFAULT '' CHECK (char_length(visitor_country) <= 60),",
    "  created_at timestamptz NOT NULL DEFAULT now()",
    ");",
    "CREATE INDEX IF NOT EXISTS idx_website_visits_created_desc ON public.website_visits (created_at DESC);",
    "CREATE INDEX IF NOT EXISTS idx_website_visits_event_created ON public.website_visits (event_type, created_at DESC);",
    "CREATE INDEX IF NOT EXISTS idx_website_visits_page_path ON public.website_visits (page_path);",
    "ALTER TABLE public.website_visits ENABLE ROW LEVEL SECURITY;",
    "REVOKE ALL ON public.website_visits FROM PUBLIC;",
    "GRANT INSERT ON public.website_visits TO anon, authenticated;",
    "GRANT SELECT, DELETE ON public.website_visits TO authenticated;",
    "DROP POLICY IF EXISTS website_visits_public_insert ON public.website_visits;",
    "CREATE POLICY website_visits_public_insert ON public.website_visits FOR INSERT TO anon, authenticated",
    "  WITH CHECK (char_length(page_path) BETWEEN 1 AND 260 AND char_length(session_id) BETWEEN 4 AND 80 AND event_type IN ('page_view', 'whatsapp_click', 'call_click', 'enquiry_click') AND device_type IN ('Mobile', 'Tablet', 'Desktop'));",
    "DROP POLICY IF EXISTS website_visits_admin_select ON public.website_visits;",
    "CREATE POLICY website_visits_admin_select ON public.website_visits FOR SELECT TO authenticated",
    "  USING (public.is_admin_with_role(ARRAY['SUPER_ADMIN', 'CONSULTANT', 'REPORTING_ADMIN']));",
    "DROP POLICY IF EXISTS website_visits_admin_delete ON public.website_visits;",
    "CREATE POLICY website_visits_admin_delete ON public.website_visits FOR DELETE TO authenticated",
    "  USING (public.is_admin_with_role(ARRAY['SUPER_ADMIN']));"
  ].join("\n");

  const FRIENDLY_PAGES = {
    "/": "Homepage (MILA Flagship)",
    "/index.html": "Homepage (MILA Flagship)",
    "/app/": "App Download Hub (Play Store / iPhone)",
    "/app/index.html": "App Download Hub (Play Store / iPhone)",
    "/links/": "Official MILA Links Hub",
    "/links/index.html": "Official MILA Links Hub",
    "/profile/": "MILA Executive Company Profile",
    "/profile/index.html": "MILA Executive Company Profile",
    "/ios-app/": "iOS / Web Client App",
    "/tools/hospitality-feasibility-blueprint-india.html": "Tool: 2026 India Cost & ROI Blueprint",
    "/services/hospitality-consultant-india.html": "Hub: Pan-India Hospitality Consultant",
    "/services/hospitality-consultant-bangalore.html": "City: Bengaluru & Karnataka",
    "/services/cafe-restaurant-setup-bangalore.html": "Service: Café & Restaurant Setup (BLR)",
    "/services/cafe-development-consultant-india.html": "Service: Café Development Consultant (India)",
    "/services/hospitality-concept-development-consultant-india.html": "Service: Concept Development (India)",
    "/services/hotel-pre-opening-consultant-india.html": "Service: Pre-Opening Consultant (India)",
    "/services/bar-nightlife-setup-consultant.html": "Service: Bar & Nightlife Setup (India)",
    "/services/menu-mixology-consultant.html": "Service: Food & Bar Menu Engineering (India)",
    "/services/hospitality-staff-hiring-bangalore.html": "Service: Hospitality Staff Hiring (BLR)",
    "/services/pan-india-hospitality-recruitment-consultant.html": "Service: Pan-India Hospitality Manpower",
    "/services/hospitality-consultant-mumbai-pune.html": "State: Mumbai, Pune & Maharashtra",
    "/services/hospitality-consultant-delhi-ncr.html": "State: Delhi NCR & North India",
    "/services/hospitality-consultant-goa.html": "State: Goa (North & South)",
    "/services/hospitality-consultant-guwahati-northeast.html": "State: Guwahati & Northeast India",
    "/services/hospitality-consultant-hyderabad.html": "State: Hyderabad & Telangana",
    "/services/hospitality-consultant-visakhapatnam-andhra-pradesh.html": "State: Visakhapatnam & Andhra Pradesh",
    "/services/hospitality-consultant-ranchi-jharkhand.html": "State: Ranchi & Jharkhand",
    "/services/hospitality-consultant-kolkata-east-india.html": "State: Kolkata & East India",
    "/services/hospitality-consultant-chennai-kochi-south-india.html": "State: Chennai, Kochi & South India",
    "/services/hospitality-consultant-rajasthan.html": "State: Jaipur, Udaipur & Rajasthan",
    "/services/hospitality-consultant-gujarat.html": "State: Ahmedabad, Surat & Gujarat",
    "/services/hospitality-consultant-uttarakhand-himachal.html": "State: Uttarakhand & Himachal Pradesh",
    "/services/hospitality-consultant-punjab-chandigarh.html": "State: Punjab & Chandigarh",
    "/services/hospitality-consultant-uttar-pradesh.html": "State: Lucknow, Agra & Uttar Pradesh",
    "/services/hospitality-consultant-madhya-pradesh.html": "State: Indore, Bhopal & Madhya Pradesh",
    "/guides/top-10-hospitality-consultants-in-india.html": "Guide: Top 10 Hospitality Consultants India",
    "/guides/cost-to-open-cafe-restaurant-bangalore.html": "Guide: Bengaluru Setup Cost (2026)",
    "/guides/bar-pub-license-setup-cost-bangalore.html": "Guide: Bar & Pub License Cost",
    "/guides/boutique-hotel-resort-setup-cost-india.html": "Guide: Boutique Hotel & Resort Cost",
    "/guides/commercial-kitchen-equipment-cost-india.html": "Guide: Commercial Kitchen Cost",
    "/guides/restaurant-staff-hiring-salary-guide-bangalore.html": "Guide: Bengaluru Staff Salary",
    "/guides/restaurant-menu-engineering-food-cost-guide.html": "Guide: Menu & Food Cost Control"
  };

  let uiRange = "7d";
  let uiDevice = "ALL";
  let uiEvent = "ALL";
  let uiState = "ALL";

  function friendlyPageName(path, fallbackTitle) {
    const clean = String(path || "/").split("?")[0];
    if (FRIENDLY_PAGES[clean]) return FRIENDLY_PAGES[clean];
    if (fallbackTitle) return String(fallbackTitle).slice(0, 64);
    return clean;
  }

  function extractLocation(row) {
    let city = String((row && row.visitor_city) || "").trim();
    let state = String((row && row.visitor_state) || "").trim();
    let country = String((row && row.visitor_country) || "").trim();
    const rawLabel = String((row && row.event_label) || "").trim();
    let displayLabel = rawLabel;

    const match = rawLabel.match(/(?:^|\s*\|\|\s*)LOC:([^|]*)\|([^|]*)\|([^|]*)$/);
    if (match) {
      if (!city) city = String(match[1] || "").trim();
      if (!state) state = String(match[2] || "").trim();
      if (!country) country = String(match[3] || "").trim();
      displayLabel = rawLabel.slice(0, match.index).trim();
    }

    const stateLabel = state
      ? (country && country.toLowerCase() !== "india" ? state + ", " + country : state)
      : (country || "");

    const cityLabel = city
      ? (state ? city + ", " + state : (country ? city + ", " + country : city))
      : stateLabel;

    return {
      city,
      state,
      country,
      stateLabel,
      cityLabel,
      displayLabel,
      hasGeo: Boolean(city || state || country)
    };
  }

  function formatIstTime(iso) {
    if (!iso) return "—";
    try {
      const d = new Date(iso);
      return d.toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
      });
    } catch (_) {
      return String(iso).slice(0, 16);
    }
  }

  function isSameIstDay(iso, nowDate) {
    try {
      const fmt = { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" };
      return new Date(iso).toLocaleDateString("en-IN", fmt) === nowDate.toLocaleDateString("en-IN", fmt);
    } catch (_) {
      return false;
    }
  }

  function filterByRangeDeviceEvent(rows) {
    const now = new Date();
    const nowMs = now.getTime();
    return (rows || []).filter((r) => {
      const t = new Date(r.created_at || 0).getTime();
      if (uiRange === "today" && !isSameIstDay(r.created_at, now)) return false;
      if (uiRange === "7d" && nowMs - t > 7 * 86400000) return false;
      if (uiRange === "30d" && nowMs - t > 30 * 86400000) return false;
      if (uiDevice !== "ALL" && String(r.device_type || "") !== uiDevice) return false;
      if (uiEvent !== "ALL" && String(r.event_type || "") !== uiEvent) return false;
      return true;
    });
  }

  function filterRows(rows) {
    const base = filterByRangeDeviceEvent(rows);
    if (uiState === "ALL") return base;
    return base.filter((r) => extractLocation(r).stateLabel === uiState);
  }

  function topCounts(list, keyFn) {
    const map = new Map();
    list.forEach((item) => {
      const k = keyFn(item);
      if (!k) return;
      map.set(k, (map.get(k) || 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }

  function renderBreakdownCard(el, title, subtitle, entries, total, emptyMsg, onRowClick) {
    const card = el("div", { className: "record-card", style: "padding:18px;" });
    card.appendChild(el("h3", { className: "serif", text: title, style: "margin:0 0 4px;" }));
    card.appendChild(el("p", { className: "record-small", text: subtitle, style: "margin:0 0 14px;" }));

    if (!entries.length) {
      card.appendChild(
        el("p", {
          className: "record-small",
          text: emptyMsg || "No visits recorded in this window yet."
        })
      );
      return card;
    }

    entries.slice(0, 8).forEach(([label, count]) => {
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      const row = el("div", {
        style:
          "margin-bottom:12px;" +
          (onRowClick ? "cursor:pointer;padding:4px 6px;border-radius:8px;transition:background .15s;" : "")
      });
      if (onRowClick) {
        row.addEventListener("click", () => onRowClick(label));
      }
      const topLine = el("div", {
        style: "display:flex;justify-content:space-between;gap:10px;font-size:0.86rem;margin-bottom:5px;"
      });
      topLine.appendChild(el("span", { text: label, style: "color:var(--ivory,#f6f1e8);font-weight:500;" }));
      topLine.appendChild(
        el("span", {
          text: count + " (" + pct + "%)",
          style: "color:var(--gold-bright,#ead09f);font-weight:600;white-space:nowrap;"
        })
      );
      const barTrack = el("div", {
        style: "height:6px;border-radius:999px;background:rgba(212,180,122,0.14);overflow:hidden;"
      });
      barTrack.appendChild(
        el("div", {
          style:
            "height:100%;width:" +
            Math.max(4, pct) +
            "%;background:linear-gradient(90deg,#ad884b,#ead09f);border-radius:999px;"
        })
      );
      row.appendChild(topLine);
      row.appendChild(barTrack);
      card.appendChild(row);
    });
    return card;
  }

  function renderSetupRequired(container, ctx) {
    const { el, renderModuleHeader, showToast, refreshAllData } = ctx;
    container.appendChild(
      renderModuleHeader(
        "Live Website Visitors",
        "One-time 30-second Supabase activation required to start logging real-time State & City visitors.",
        [
          el("button", {
            className: "btn btn-gold btn-sm",
            type: "button",
            text: "Verify & Reload",
            onClick: () => refreshAllData(true)
          })
        ]
      )
    );

    const card = el("div", { className: "record-card", style: "padding:22px;max-width:860px;" });
    card.appendChild(
      el("h3", {
        className: "serif",
        text: "Step 1: Run This 1-Time SQL in Your Supabase SQL Editor",
        style: "margin:0 0 8px;"
      })
    );
    card.appendChild(
      el("p", {
        className: "record-small",
        text: "Your website tracker script is already live across all MILA pages. Tap Copy SQL below, paste it into Supabase → SQL Editor → Run, and then tap Verify & Reload.",
        style: "margin:0 0 14px;"
      })
    );

    const btnRow = el("div", { style: "display:flex;flex-wrap:wrap;gap:10px;margin-bottom:14px;" });
    btnRow.appendChild(
      el("button", {
        className: "btn btn-gold btn-sm",
        type: "button",
        text: "Copy SQL for Supabase",
        onClick: () => {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(SETUP_SQL).then(
              () => showToast("SQL copied! Paste in Supabase SQL Editor and tap Run."),
              () => showToast("Select and copy the SQL box below.")
            );
          } else {
            showToast("Select and copy the SQL box below.");
          }
        }
      })
    );
    btnRow.appendChild(
      el("button", {
        className: "btn btn-outline btn-sm",
        type: "button",
        text: "I Ran It — Check Now",
        onClick: () => refreshAllData(true)
      })
    );
    card.appendChild(btnRow);

    const pre = el("textarea", {
      style:
        "width:100%;min-height:220px;font-family:monospace;font-size:12px;padding:12px;border-radius:10px;background:#090807;color:#ead09f;border:1px solid rgba(212,180,122,0.3);"
    });
    pre.readOnly = true;
    pre.value = SETUP_SQL;
    card.appendChild(pre);
    container.appendChild(card);
  }

  function renderWebsiteVisitors(container, ctx) {
    const { state, el, pill, renderModuleHeader, refreshAllData } = ctx;
    if (state.websiteVisitsTableReady === false) {
      renderSetupRequired(container, ctx);
      return;
    }

    const allRows = Array.isArray(state.data.websiteVisits) ? state.data.websiteVisits : [];
    const totalPageViews = allRows.filter((r) => (r.event_type || "page_view") === "page_view").length;
    const totalTapEvents = Math.max(0, allRows.length - totalPageViews);
    const bellBadge = document.getElementById("topbarBellBadge");
    const bellBtn = document.getElementById("topbarBellBtn");
    if (bellBadge) {
      bellBadge.textContent = String(totalPageViews);
    }
    if (bellBtn) {
      bellBtn.title = totalTapEvents > 0
        ? "Live Website Visitors: " + totalPageViews + " page views • " + totalTapEvents + " WhatsApp/Call/App taps (" + allRows.length + " total)"
        : "Live Website Visitors: " + totalPageViews + " page views";
    }
    const baseFiltered = filterByRangeDeviceEvent(allRows);
    const availableStates = topCounts(
      baseFiltered.filter((r) => (r.event_type || "page_view") === "page_view"),
      (r) => extractLocation(r).stateLabel
    );
    if (uiState !== "ALL" && !availableStates.some(([st]) => st === uiState)) {
      uiState = "ALL";
    }

    const filtered = filterRows(allRows);
    const pageViews = filtered.filter((r) => (r.event_type || "page_view") === "page_view");
    const uniqueSessions = new Set(filtered.map((r) => r.session_id).filter(Boolean)).size;
    const mobileCount = pageViews.filter((r) => r.device_type === "Mobile").length;
    const mobilePct = pageViews.length ? Math.round((mobileCount / pageViews.length) * 100) : 0;
    const waClicks = filtered.filter((r) => r.event_type === "whatsapp_click").length;
    const callClicks = filtered.filter((r) => r.event_type === "call_click").length;
    const appClicks = filtered.filter((r) => r.event_type === "enquiry_click").length;
    const todayViews = allRows.filter(
      (r) => (r.event_type || "page_view") === "page_view" && isSameIstDay(r.created_at, new Date())
    ).length;

    const geoViews = pageViews.filter((r) => extractLocation(r).hasGeo);
    const stateCounts = topCounts(geoViews, (r) => extractLocation(r).stateLabel);
    const cityCounts = topCounts(geoViews, (r) => extractLocation(r).cityLabel);
    const topStateName = stateCounts.length ? stateCounts[0][0] : "Awaiting Geo";
    const distinctStatesCount = stateCounts.length;
    const distinctCitiesCount = cityCounts.length;

    const headerActions = [
      el("a", {
        className: "btn btn-outline btn-sm",
        href: "https://milahospitalityconsultant.in/",
        target: "_blank",
        rel: "noopener noreferrer",
        text: "Open Live Website"
      }),
      el("button", {
        className: "btn btn-gold btn-sm",
        type: "button",
        text: "Refresh Live Visitors",
        onClick: () => refreshAllData(true)
      })
    ];
    container.appendChild(
      renderModuleHeader(
        "Live Website Visitors",
        "Real-time Pan-India State & City locations, traffic sources, and WhatsApp/Call/App taps across milahospitalityconsultant.in.",
        headerActions
      )
    );

    // Filter Controls Bar
    const filterBar = el("div", {
      className: "record-card",
      style:
        "padding:14px 16px;margin-bottom:18px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;"
    });
    const rangeWrap = el("div", { style: "display:flex;flex-wrap:wrap;gap:8px;" });
    const allRangeLabel = totalTapEvents > 0
      ? "All (" + totalPageViews + " views + " + totalTapEvents + " taps)"
      : "All (" + totalPageViews + ")";
    [
      ["today", "Today", "Filter to visits from midnight IST today"],
      ["7d", "Last 7 Days", "Filter to the last 7 days"],
      ["30d", "Last 30 Days", "Filter to the last 30 days"],
      ["all", allRangeLabel, totalTapEvents > 0
        ? totalPageViews + " page views + " + totalTapEvents + " WhatsApp/Call/App button taps = " + allRows.length + " total logged events"
        : totalPageViews + " total page views"]
    ].forEach(([val, label, tip]) => {
      rangeWrap.appendChild(
        el("button", {
          type: "button",
          className: uiRange === val ? "btn btn-gold btn-sm" : "btn btn-outline btn-sm",
          text: label,
          title: tip,
          onClick: () => {
            uiRange = val;
            container.replaceChildren();
            renderWebsiteVisitors(container, ctx);
          }
        })
      );
    });

    const rightFilters = el("div", { style: "display:flex;flex-wrap:wrap;gap:8px;align-items:center;" });
    if (availableStates.length > 0) {
      const stateSelect = el("select", {
        style:
          "height:34px;padding:0 10px;border-radius:8px;background:#14120f;color:#ead09f;border:1px solid rgba(212,180,122,0.35);font-size:0.82rem;"
      });
      stateSelect.appendChild(el("option", { value: "ALL", text: "All States (" + availableStates.length + ")" }));
      availableStates.forEach(([st, cnt]) => {
        const opt = el("option", { value: st, text: st + " (" + cnt + ")" });
        if (uiState === st) opt.selected = true;
        stateSelect.appendChild(opt);
      });
      stateSelect.addEventListener("change", () => {
        uiState = stateSelect.value || "ALL";
        container.replaceChildren();
        renderWebsiteVisitors(container, ctx);
      });
      rightFilters.appendChild(stateSelect);
    }

    [
      ["ALL", "All Devices"],
      ["Mobile", "Mobile Only"],
      ["Desktop", "Desktop Only"]
    ].forEach(([val, label]) => {
      rightFilters.appendChild(
        el("button", {
          type: "button",
          className: uiDevice === val ? "btn btn-gold btn-sm" : "btn btn-ghost btn-sm",
          text: label,
          onClick: () => {
            uiDevice = val;
            container.replaceChildren();
            renderWebsiteVisitors(container, ctx);
          }
        })
      );
    });
    [
      ["ALL", "All Events"],
      ["whatsapp_click", "WhatsApp Taps"],
      ["call_click", "Call Taps"],
      ["enquiry_click", "App Taps"]
    ].forEach(([val, label]) => {
      rightFilters.appendChild(
        el("button", {
          type: "button",
          className: uiEvent === val ? "btn btn-gold btn-sm" : "btn btn-ghost btn-sm",
          text: label,
          onClick: () => {
            uiEvent = val;
            container.replaceChildren();
            renderWebsiteVisitors(container, ctx);
          }
        })
      );
    });

    filterBar.appendChild(rangeWrap);
    filterBar.appendChild(rightFilters);
    container.appendChild(filterBar);

    // 4 Executive KPI Cards (Including Top State & Cities Reached)
    const kpiGrid = el("div", {
      style: "display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px;margin-bottom:18px;"
    });
    [
      { label: "Page Views (Selected)", value: String(pageViews.length), sub: uniqueSessions + " unique sessions" },
      { label: "Today's Visits (IST)", value: String(todayViews), sub: "Live since midnight IST" },
      {
        label: "Top Visitor State",
        value: topStateName,
        sub: distinctStatesCount
          ? distinctStatesCount + " states • " + distinctCitiesCount + " cities"
          : "New visits log State & City live"
      },
      {
        label: "WhatsApp, Call & App",
        value: String(waClicks + callClicks + appClicks),
        sub: waClicks + " WA • " + callClicks + " Calls • " + appClicks + " App"
      }
    ].forEach((k) => {
      const box = el("div", { className: "kpi-card", style: "padding:18px;" });
      box.appendChild(el("div", { className: "eyebrow", text: k.label }));
      box.appendChild(
        el("div", {
          className: "serif",
          text: k.value,
          style:
            "font-size:" +
            (k.value.length > 12 ? "1.35rem" : "2rem") +
            ";color:var(--gold-bright,#ead09f);line-height:1.2;margin:6px 0 4px;"
        })
      );
      box.appendChild(el("div", { className: "record-small", text: k.sub }));
      kpiGrid.appendChild(box);
    });
    container.appendChild(kpiGrid);

    // Full-Width State-Wise Visitors Breakdown (Primary View)
    const stateCard = el("div", { className: "record-card", style: "padding:18px;margin-bottom:18px;" });
    const stateHead = el("div", {
      style: "display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;"
    });
    const stateTitleWrap = el("div");
    stateTitleWrap.appendChild(el("h3", { className: "serif", text: "State-Wise Website Visitors", style: "margin:0 0 4px;" }));
    stateTitleWrap.appendChild(
      el("p", {
        className: "record-small",
        text: "Exact visits, unique sessions, and WhatsApp/Call taps from each Indian state (tap any state to filter).",
        style: "margin:0;"
      })
    );
    stateHead.appendChild(stateTitleWrap);
    if (uiState !== "ALL") {
      stateHead.appendChild(
        el("button", {
          type: "button",
          className: "btn btn-outline btn-sm",
          text: "Show All States",
          onClick: () => {
            uiState = "ALL";
            container.replaceChildren();
            renderWebsiteVisitors(container, ctx);
          }
        })
      );
    }
    stateCard.appendChild(stateHead);

    const stateStatsMap = new Map();
    let totalStateViews = 0;
    baseFiltered.forEach((r) => {
      const loc = extractLocation(r);
      if (!loc.stateLabel) return;
      if (!stateStatsMap.has(loc.stateLabel)) {
        stateStatsMap.set(loc.stateLabel, { views: 0, leads: 0, sessions: new Set() });
      }
      const entry = stateStatsMap.get(loc.stateLabel);
      if ((r.event_type || "page_view") === "page_view") {
        entry.views += 1;
        totalStateViews += 1;
      }
      if (r.event_type === "whatsapp_click" || r.event_type === "call_click") entry.leads += 1;
      if (r.session_id) entry.sessions.add(r.session_id);
    });
    const stateRows = Array.from(stateStatsMap.entries()).sort((a, b) => b[1].views - a[1].views);

    if (!stateRows.length) {
      stateCard.appendChild(
        el("p", {
          className: "record-small",
          text: "State-wise tracking is active now. Every new visitor after deployment will appear here grouped by Indian State (e.g., Karnataka, Maharashtra, Delhi, Goa, Rajasthan)."
        })
      );
    } else {
      stateRows.forEach(([stateName, stats]) => {
        const pct = totalStateViews > 0 ? Math.round((stats.views / totalStateViews) * 100) : 0;
        const row = el("div", {
          style:
            "margin-bottom:12px;cursor:pointer;padding:8px 10px;border-radius:10px;background:" +
            (uiState === stateName ? "rgba(212,180,122,0.16)" : "rgba(255,255,255,0.02)") +
            ";border:1px solid rgba(212,180,122," +
            (uiState === stateName ? "0.45" : "0.12") +
            ");"
        });
        row.addEventListener("click", () => {
          uiState = uiState === stateName ? "ALL" : stateName;
          container.replaceChildren();
          renderWebsiteVisitors(container, ctx);
        });
        const topLine = el("div", {
          style: "display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;font-size:0.9rem;margin-bottom:6px;"
        });
        topLine.appendChild(el("strong", { text: stateName, style: "color:var(--ivory,#f6f1e8);" }));
        topLine.appendChild(
          el("span", {
            text:
              stats.views +
              " views (" +
              pct +
              "%) • " +
              stats.sessions.size +
              " visitors" +
              (stats.leads ? " • " + stats.leads + " WA/Calls" : ""),
            style: "color:var(--gold-bright,#ead09f);font-weight:600;"
          })
        );
        const barTrack = el("div", {
          style: "height:6px;border-radius:999px;background:rgba(212,180,122,0.14);overflow:hidden;"
        });
        barTrack.appendChild(
          el("div", {
            style:
              "height:100%;width:" +
              Math.max(4, pct) +
              "%;background:linear-gradient(90deg,#ad884b,#ead09f);border-radius:999px;"
          })
        );
        row.appendChild(topLine);
        row.appendChild(barTrack);
        stateCard.appendChild(row);
      });
    }
    container.appendChild(stateCard);

    // 2-Column Top Pages & Traffic Sources
    const splitGrid = el("div", {
      style: "display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:16px;margin-bottom:20px;"
    });
    const pageCounts = topCounts(pageViews, (r) => friendlyPageName(r.page_path, r.page_title));
    const sourceCounts = topCounts(pageViews, (r) => r.source_label || "Direct");
    splitGrid.appendChild(
      renderBreakdownCard(el, "Top Visited Pages", "Which MILA pages people open most", pageCounts, pageViews.length)
    );
    splitGrid.appendChild(
      renderBreakdownCard(el, "Traffic Sources", "Where your website visitors came from", sourceCounts, pageViews.length)
    );
    container.appendChild(splitGrid);

    // Recent Live Visits Feed
    const feedCard = el("div", { className: "record-card", style: "padding:18px;" });
    feedCard.appendChild(el("h3", { className: "serif", text: "Recent Live Visits & Button Taps", style: "margin:0 0 4px;" }));
    feedCard.appendChild(
      el("p", {
        className: "record-small",
        text:
          "Showing latest " +
          Math.min(filtered.length, 80) +
          " matching events (IST time)" +
          (uiState !== "ALL" ? " • Filtered by State: " + uiState : "") +
          ". Tap Refresh anytime for new visits.",
        style: "margin:0 0 14px;"
      })
    );

    if (!filtered.length) {
      feedCard.appendChild(
        el("p", {
          className: "record-small",
          text: "No visits match this filter yet. Open https://milahospitalityconsultant.in on your phone and tap Refresh Live Visitors to see your live State & City appear!"
        })
      );
    } else {
      const list = el("div", { style: "display:grid;gap:10px;" });
      filtered.slice(0, 80).forEach((r) => {
        const loc = extractLocation(r);
        const item = el("div", {
          className: "vt-feed-row"
        });

        const left = el("div", { style: "min-width:200px;flex:1;" });
        const titleRow = el("div", { style: "display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:4px;" });
        const evType = String(r.event_type || "page_view");
        if (evType === "whatsapp_click") {
          titleRow.appendChild(pill("WhatsApp Tap", "emerald"));
        } else if (evType === "call_click") {
          titleRow.appendChild(pill("Call Tap", "gold"));
        } else if (evType === "enquiry_click") {
          titleRow.appendChild(pill("App / Enquiry", "gold"));
        } else {
          titleRow.appendChild(pill("Page View", "muted"));
        }

        if (loc.cityLabel) {
          titleRow.appendChild(pill(loc.cityLabel, "emerald"));
        }

        titleRow.appendChild(
          el("strong", {
            text: friendlyPageName(r.page_path, r.page_title),
            style: "font-size:0.92rem;color:var(--ivory,#f6f1e8);"
          })
        );
        left.appendChild(titleRow);

        const metaText =
          (r.device_type || "Mobile") +
          (r.os_name && r.os_name !== "Other" ? " (" + r.os_name + ")" : "") +
          " • Source: " +
          (r.source_label || "Direct") +
          (loc.cityLabel ? " • Location: " + loc.cityLabel : "") +
          (loc.displayLabel ? " • " + loc.displayLabel : "");
        left.appendChild(el("div", { className: "record-small", text: metaText }));

        const right = el("div", {
          className: "record-small",
          text: formatIstTime(r.created_at),
          style: "white-space:nowrap;color:var(--gold-bright,#ead09f);font-weight:500;"
        });

        item.appendChild(left);
        item.appendChild(right);
        list.appendChild(item);
      });
      feedCard.appendChild(list);
    }

    container.appendChild(feedCard);
  }

  window.MilaVisitorTracker = {
    SETUP_SQL,
    renderWebsiteVisitors
  };
})();
