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
        (typeof crypto !== "undefined" && crypto.randomUUID)
          ? crypto.randomUUID()
          : ("s_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10));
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
    } else if (/bing\.|duckduckgo|yahoo\./i.test(check)) {
      sourceLabel = "Other Search";
    } else if (refHost) {
      sourceLabel = refHost.slice(0, 60);
    }

    return { sourceLabel, refHost, utmSource: getUtmSource() };
  }

  function sendEvent(eventType, eventLabel) {
    const cfg = getConfig();
    if (!cfg.url || !cfg.key) return;

    const ref = parseReferrer();
    const cleanPath = (path || "/").slice(0, 260);
    const cleanTitle = String(document.title || cleanPath).trim().slice(0, 180);
    const screenSize =
      (window.innerWidth || 0) + "x" + (window.innerHeight || 0);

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
      event_label: String(eventLabel || "").trim().slice(0, 120),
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

  // Record initial page view once DOM is ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => sendEvent("page_view", ""), { once: true });
  } else {
    sendEvent("page_view", "");
  }

  // Track high-intent WhatsApp & Phone Call button clicks across all pages
  document.addEventListener(
    "click",
    (ev) => {
      const target = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null;
      if (!target) return;
      const href = String(target.getAttribute("href") || "");
      const label = String(target.textContent || "").trim().replace(/\s+/g, " ").slice(0, 100);
      if (/wa\.me|api\.whatsapp\.com/i.test(href)) {
        sendEvent("whatsapp_click", label || "WhatsApp Partner Desk");
      } else if (/^tel:/i.test(href)) {
        sendEvent("call_click", label || "Call Partner Desk");
      }
    },
    { passive: true }
  );
})();
