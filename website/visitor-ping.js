(() => {
  "use strict";

  const path = String(window.location.pathname || "/");
  // Never track internal admin portal or catalog utility pages
  if (
    path.startsWith("/admin-portal") ||
    path.startsWith("/whatsapp-catalog") ||
    path.startsWith("/invoice")
  ) {
    return;
  }

  // Skip automated crawler bots so visitor counts stay genuine
  const ua = String(navigator.userAgent || "");
  if (/bot|crawl|spider|slurp|googlebot|bingbot|headless|lighthouse/i.test(ua)) {
    return;
  }

  const GEO_STORAGE_KEY = "mila_visit_geo_v1";

  function getConfig() {
    const c = window.MILA_SITE_CONFIG || window.MILA_IOS_CONFIG || {};
    return {
      url: String(c.supabaseUrl || "").trim().replace(/\/+$/, ""),
      key: String(c.supabaseAnonKey || "").trim()
    };
  }

  function getSessionId() {
    const storageKey = "mila_visit_sid_v1";
    try {
      let sid = sessionStorage.getItem(storageKey);
      if (sid && sid.length >= 8) return sid.slice(0, 64);
      const rand =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : "s_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
      sessionStorage.setItem(storageKey, rand);
      return rand.slice(0, 64);
    } catch (_) {
      return ("s_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8)).slice(0, 64);
    }
  }

  function detectDevice() {
    const w = window.innerWidth || (screen && screen.width) || 0;
    if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) {
      return "Tablet";
    }
    if (/Mobi|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) || (w > 0 && w <= 768)) {
      return "Mobile";
    }
    return "Desktop";
  }

  function detectOs() {
    if (/Android/i.test(ua)) return "Android";
    if (/iPhone|iPod/i.test(ua)) return "iPhone";
    if (/iPad/i.test(ua)) return "iPad";
    if (/Windows/i.test(ua)) return "Windows";
    if (/Mac OS X|Macintosh/i.test(ua)) return "macOS";
    if (/Linux/i.test(ua)) return "Linux";
    return "Other";
  }

  function getUtmSource() {
    try {
      const params = new URLSearchParams(window.location.search || "");
      return String(params.get("utm_source") || params.get("ref") || "").trim().slice(0, 60);
    } catch (_) {
      return "";
    }
  }

  function parseReferrer() {
    const utm = getUtmSource().toLowerCase();
    let refHost = "";
    try {
      if (document.referrer) {
        const u = new URL(document.referrer);
        if (u.hostname && u.hostname !== window.location.hostname) {
          refHost = u.hostname.replace(/^www\./i, "").toLowerCase().slice(0, 120);
        }
      }
    } catch (_) {}

    const check = (utm + " " + refHost).trim();
    let sourceLabel = "Direct";
    if (/google\./i.test(check) || utm === "google" || /gclid=/i.test(window.location.search || "")) {
      sourceLabel = "Google Search";
    } else if (/whatsapp|wa\.me/i.test(check)) {
      sourceLabel = "WhatsApp";
    } else if (/instagram|l\.instagram/i.test(check)) {
      sourceLabel = "Instagram";
    } else if (/facebook|fb\.|l\.facebook|m\.facebook/i.test(check) || /fbclid=/i.test(window.location.search || "")) {
      sourceLabel = "Facebook / Meta Ad";
    } else if (/justdial/i.test(check)) {
      sourceLabel = "Justdial";
    } else if (/linkedin|lnkd\.in/i.test(check)) {
      sourceLabel = "LinkedIn";
    } else if (/sulekha/i.test(check)) {
      sourceLabel = "Sulekha";
    } else if (/youtube|youtu\.be/i.test(check)) {
      sourceLabel = "YouTube";
    } else if (/bing\.|duckduckgo|yahoo\./i.test(check)) {
      sourceLabel = "Other Search";
    } else if (refHost) {
      sourceLabel = refHost.slice(0, 60);
    }

    return { sourceLabel, refHost, utmSource: getUtmSource() };
  }

  function cleanGeoPart(val) {
    return String(val || "")
      .replace(/[|\r\n]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 28);
  }

  function readCachedGeo() {
    try {
      const raw = sessionStorage.getItem(GEO_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && (parsed.state || parsed.city || parsed.country)) {
        return {
          city: cleanGeoPart(parsed.city),
          state: cleanGeoPart(parsed.state),
          country: cleanGeoPart(parsed.country)
        };
      }
    } catch (_) {}
    return null;
  }

  function saveCachedGeo(geo) {
    try {
      if (geo && (geo.state || geo.city || geo.country)) {
        sessionStorage.setItem(GEO_STORAGE_KEY, JSON.stringify(geo));
      }
    } catch (_) {}
  }

  function fetchJsonWithTimeout(url, timeoutMs) {
    return new Promise((resolve) => {
      let done = false;
      const finish = (val) => {
        if (done) return;
        done = true;
        resolve(val);
      };
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = setTimeout(() => {
        try {
          if (ctrl) ctrl.abort();
        } catch (_) {}
        finish(null);
      }, timeoutMs);

      try {
        fetch(url, {
          method: "GET",
          signal: ctrl ? ctrl.signal : undefined,
          headers: { Accept: "application/json" }
        })
          .then((res) => (res && res.ok ? res.json() : null))
          .then((data) => {
            clearTimeout(timer);
            finish(data);
          })
          .catch(() => {
            clearTimeout(timer);
            finish(null);
          });
      } catch (_) {
        clearTimeout(timer);
        finish(null);
      }
    });
  }

  let geoPromise = null;

  function resolveVisitorGeo() {
    const cached = readCachedGeo();
    if (cached) return Promise.resolve(cached);
    if (geoPromise) return geoPromise;

    geoPromise = (async () => {
      // Primary: ipwho.is (HTTPS, CORS-enabled, accurate Indian state & city)
      const primary = await fetchJsonWithTimeout(
        "https://ipwho.is/?fields=success,city,region,country",
        1800
      );
      if (primary && primary.success !== false && (primary.region || primary.city || primary.country)) {
        const geo = {
          city: cleanGeoPart(primary.city),
          state: cleanGeoPart(primary.region),
          country: cleanGeoPart(primary.country)
        };
        saveCachedGeo(geo);
        return geo;
      }

      // Fallback: get.geojs.io (HTTPS, CORS-enabled)
      const fallback = await fetchJsonWithTimeout("https://get.geojs.io/v1/ip/geo.json", 1800);
      if (fallback && (fallback.region || fallback.city || fallback.country)) {
        const geo = {
          city: cleanGeoPart(fallback.city),
          state: cleanGeoPart(fallback.region),
          country: cleanGeoPart(fallback.country)
        };
        saveCachedGeo(geo);
        return geo;
      }

      return { city: "", state: "", country: "" };
    })();

    return geoPromise;
  }

  function buildEventLabel(baseLabel, geo) {
    const cleanBase = String(baseLabel || "").replace(/\s+/g, " ").trim();
    const hasGeo = geo && (geo.city || geo.state || geo.country);
    if (!hasGeo) return cleanBase.slice(0, 120);

    const locTag = "LOC:" + [geo.city || "", geo.state || "", geo.country || ""].join("|");
    if (!cleanBase) return locTag.slice(0, 120);

    const sep = " || ";
    const maxBaseLen = Math.max(0, 120 - sep.length - locTag.length);
    if (maxBaseLen < 6) return locTag.slice(0, 120);
    return (cleanBase.slice(0, maxBaseLen).trim() + sep + locTag).slice(0, 120);
  }

  function postVisit(eventType, eventLabel, geo) {
    const cfg = getConfig();
    if (!cfg.url || !cfg.key) return;

    const ref = parseReferrer();
    const cleanPath = (path || "/").slice(0, 260);
    const cleanTitle = String(document.title || cleanPath).trim().slice(0, 180);
    const screenSize = (window.innerWidth || 0) + "x" + (window.innerHeight || 0);

    const payload = {
      session_id: getSessionId(),
      event_type: eventType,
      page_path: cleanPath,
      page_title: cleanTitle,
      device_type: detectDevice(),
      os_name: detectOs(),
      source_label: ref.sourceLabel.slice(0, 60),
      referrer_host: ref.refHost.slice(0, 120),
      utm_source: ref.utmSource.slice(0, 60),
      event_label: buildEventLabel(eventLabel, geo),
      screen_size: screenSize.slice(0, 24)
    };

    try {
      fetch(cfg.url + "/rest/v1/website_visits", {
        method: "POST",
        keepalive: true,
        headers: {
          "Content-Type": "application/json",
          apikey: cfg.key,
          Authorization: "Bearer " + cfg.key,
          Prefer: "return=minimal"
        },
        body: JSON.stringify(payload)
      }).catch(() => {});
    } catch (_) {}
  }

  function sendEvent(eventType, eventLabel, waitForGeo) {
    const cached = readCachedGeo();
    if (cached || !waitForGeo) {
      postVisit(eventType, eventLabel, cached);
      return;
    }
    resolveVisitorGeo().then((geo) => {
      postVisit(eventType, eventLabel, geo);
    });
  }

  // Record initial page view with approximate State/City/Country once DOM is ready
  const triggerPageView = () => sendEvent("page_view", "", true);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", triggerPageView, { once: true });
  } else {
    triggerPageView();
  }

  // Track high-intent WhatsApp, Phone Call & Play Store App button clicks across all pages
  document.addEventListener(
    "click",
    (ev) => {
      const target = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null;
      if (!target) return;
      const href = String(target.getAttribute("href") || "");
      const label = String(target.textContent || "").trim().replace(/\s+/g, " ").slice(0, 64);
      if (/wa\.me|api\.whatsapp\.com/i.test(href)) {
        sendEvent("whatsapp_click", label || "WhatsApp Partner Desk", false);
      } else if (/^tel:/i.test(href)) {
        sendEvent("call_click", label || "Call Partner Desk", false);
      } else if (/play\.google\.com\/store\/apps|\/app\/?($|\?)/i.test(href)) {
        sendEvent("enquiry_click", "Play Store App", false);
      }
    },
    { passive: true }
  );
})();
