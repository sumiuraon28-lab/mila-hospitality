(() => {
  "use strict";

  const WHATSAPP_NUMBER = "919187942421";
  const DISPLAY_NUMBER = "+91 91879 42421";
  const DELAY_MS = 60 * 1000; // 1 minute
  const SESSION_KEY = "mila_wa_popup_dismissed_v1";

  if (typeof window === "undefined" || window.__milaWaPopupLoaded) return;
  window.__milaWaPopupLoaded = true;

  try {
    if (window.sessionStorage && window.sessionStorage.getItem(SESSION_KEY) === "1") {
      return;
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }

  const TOPICS = [
    {
      label: "New Restaurant / Café",
      msg: "Hello MILA Hospitality Consultant, I am planning to open a new restaurant or café and would love your guidance."
    },
    {
      label: "Bar / Microbrewery",
      msg: "Hello MILA Hospitality Consultant, I need help setting up a bar, pub, lounge, or microbrewery."
    },
    {
      label: "Menu & Revamp",
      msg: "Hello MILA Hospitality Consultant, I want help with menu engineering, kitchen revamp, or turnaround for my existing venue."
    },
    {
      label: "Staff Hiring",
      msg: "Hello MILA Hospitality Consultant, I am looking to hire vetted hospitality staff or an opening brigade."
    }
  ];

  function resolvePhoneDigits() {
    const phoneEl = document.getElementById("contact-phone-link") || document.getElementById("floating-concierge");
    if (phoneEl && phoneEl.href && phoneEl.href.includes("wa.me/")) {
      const m = phoneEl.href.match(/wa\.me\/(\d{7,15})/);
      if (m) return m[1];
    }
    if (phoneEl && phoneEl.textContent) {
      const digits = phoneEl.textContent.replace(/[^\d]/g, "");
      if (digits.length >= 10) return digits;
    }
    return WHATSAPP_NUMBER;
  }

  function injectStyles() {
    if (document.getElementById("mila-wa-popup-style")) return;
    const style = document.createElement("style");
    style.id = "mila-wa-popup-style";
    style.textContent = `
      .mila-wa-overlay {
        position: fixed;
        inset: 0;
        z-index: 9999;
        background: rgba(8, 8, 8, 0.76);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 18px;
        opacity: 0;
        transition: opacity 0.25s ease;
      }
      .mila-wa-overlay.is-open {
        opacity: 1;
      }
      .mila-wa-card {
        position: relative;
        width: 100%;
        max-width: 440px;
        background: #171717;
        color: #ffffff;
        border: 2px solid #fcbd14;
        border-radius: 18px;
        padding: 28px 24px 22px;
        box-shadow: 0 28px 70px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(252, 189, 20, 0.22);
        font-family: "Lato", "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif;
        transform: translateY(14px) scale(0.98);
        transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .mila-wa-overlay.is-open .mila-wa-card {
        transform: translateY(0) scale(1);
      }
      .mila-wa-close {
        position: absolute;
        top: 12px;
        right: 12px;
        width: 38px;
        height: 38px;
        border-radius: 999px;
        border: 1px solid rgba(252, 189, 20, 0.35);
        background: #232323;
        color: #ffe3a3;
        font-size: 22px;
        line-height: 1;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .mila-wa-close:hover {
        background: #fcbd14;
        color: #10100f;
      }
      .mila-wa-head {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 14px;
        padding-right: 36px;
      }
      .mila-wa-avatar {
        width: 48px;
        height: 48px;
        border-radius: 999px;
        border: 2px solid #fcbd14;
        object-fit: cover;
        background: #10100f;
        flex-shrink: 0;
      }
      .mila-wa-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: #25d366;
      }
      .mila-wa-dot {
        width: 8px;
        height: 8px;
        border-radius: 999px;
        background: #25d366;
        box-shadow: 0 0 0 3px rgba(37, 211, 102, 0.25);
      }
      .mila-wa-title {
        margin: 4px 0 0;
        font-family: "DM Serif Display", Georgia, serif;
        font-size: 24px;
        font-weight: 400;
        line-height: 1.15;
        color: #ffe3a3;
      }
      .mila-wa-copy {
        margin: 0 0 16px;
        font-size: 14px;
        line-height: 1.55;
        color: #d8d5ce;
      }
      .mila-wa-topics {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 14px;
      }
      .mila-wa-chip {
        border: 1px solid rgba(252, 189, 20, 0.36);
        background: #222222;
        color: #f5efe0;
        border-radius: 999px;
        padding: 7px 12px;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.18s ease;
      }
      .mila-wa-chip:hover,
      .mila-wa-chip.is-selected {
        background: #fcbd14;
        color: #10100f;
        border-color: #fcbd14;
      }
      .mila-wa-input {
        width: 100%;
        box-sizing: border-box;
        background: #10100f;
        color: #ffffff;
        border: 1px solid rgba(252, 189, 20, 0.35);
        border-radius: 10px;
        padding: 11px 13px;
        font-size: 14px;
        font-family: inherit;
        margin-bottom: 14px;
        resize: none;
      }
      .mila-wa-input:focus {
        outline: none;
        border-color: #fcbd14;
      }
      .mila-wa-cta {
        width: 100%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 9px;
        background: #25d366;
        color: #0b1f13 !important;
        border: none;
        border-radius: 12px;
        padding: 14px 18px;
        font-size: 15px;
        font-weight: 800;
        letter-spacing: 0.02em;
        text-decoration: none;
        cursor: pointer;
        transition: transform 0.16s ease, filter 0.16s ease;
      }
      .mila-wa-cta:hover {
        filter: brightness(1.06);
        transform: translateY(-1px);
      }
      .mila-wa-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-top: 12px;
        font-size: 12px;
        color: #a9a59c;
      }
      .mila-wa-later {
        background: none;
        border: none;
        color: #c9c4b8;
        font-size: 12px;
        text-decoration: underline;
        cursor: pointer;
        padding: 4px;
      }
      .mila-wa-later:hover {
        color: #fcbd14;
      }
    `;
    document.head.appendChild(style);
  }

  function markDismissed() {
    try {
      if (window.sessionStorage) window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Ignore storage error
    }
  }

  function openWhatsAppPopup() {
    if (document.getElementById("mila-wa-popup-overlay")) return;
    injectStyles();

    const digits = resolvePhoneDigits();
    const isSubdir = /\/(services|guides|tools)\//.test(window.location.pathname);
    const crestSrc = isSubdir ? "../assets/mila-crest.jpg" : "./assets/mila-crest.jpg";
    let activeMsg = TOPICS[0].msg;

    const overlay = document.createElement("div");
    overlay.id = "mila-wa-popup-overlay";
    overlay.className = "mila-wa-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "mila-wa-popup-heading");

    const card = document.createElement("div");
    card.className = "mila-wa-card";

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "mila-wa-close";
    closeBtn.setAttribute("aria-label", "Close WhatsApp popup");
    closeBtn.innerHTML = "&times;";

    const head = document.createElement("div");
    head.className = "mila-wa-head";
    const avatar = document.createElement("img");
    avatar.src = crestSrc;
    avatar.alt = "MILA Hospitality Consultant";
    avatar.className = "mila-wa-avatar";
    const headText = document.createElement("div");
    headText.innerHTML =
      '<div class="mila-wa-badge"><span class="mila-wa-dot"></span><span>Direct WhatsApp Desk</span></div>' +
      '<h3 class="mila-wa-title" id="mila-wa-popup-heading">Need Help With Your Venue?</h3>';
    head.appendChild(avatar);
    head.appendChild(headText);

    const copy = document.createElement("p");
    copy.className = "mila-wa-copy";
    copy.textContent =
      "You have been exploring MILA Hospitality. Tap a topic below or send a quick message directly on WhatsApp — our partner desk replies personally.";

    const topicsWrap = document.createElement("div");
    topicsWrap.className = "mila-wa-topics";

    const input = document.createElement("textarea");
    input.className = "mila-wa-input";
    input.rows = 2;
    input.value = activeMsg;
    input.setAttribute("aria-label", "Your WhatsApp message");

    const cta = document.createElement("a");
    cta.className = "mila-wa-cta";
    cta.target = "_blank";
    cta.rel = "noopener noreferrer";
    cta.innerHTML =
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
      '<path d="M20.52 3.48A11.86 11.86 0 0012.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.6 5.95L0 24l6.33-1.66a11.86 11.86 0 005.73 1.46h.01c6.55 0 11.89-5.34 11.89-11.9 0-3.18-1.24-6.16-3.44-8.42zM12.07 21.8h-.01a9.87 9.87 0 01-5.03-1.38l-.36-.21-3.76.98 1-3.66-.24-.38a9.86 9.86 0 01-1.51-5.25c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 7 2.9a9.84 9.84 0 012.9 7c0 5.46-4.44 9.89-9.89 9.89zm5.42-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.47-1.75-1.65-2.05-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.91-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35z"/>' +
      "</svg><span>Message Us on WhatsApp</span>";

    function updateWaHref() {
      const text = (input.value || activeMsg).trim();
      cta.href = "https://wa.me/" + digits + "?text=" + encodeURIComponent(text);
    }

    TOPICS.forEach((topic, idx) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "mila-wa-chip" + (idx === 0 ? " is-selected" : "");
      chip.textContent = topic.label;
      chip.addEventListener("click", () => {
        activeMsg = topic.msg;
        input.value = topic.msg;
        topicsWrap.querySelectorAll(".mila-wa-chip").forEach((c) => c.classList.remove("is-selected"));
        chip.classList.add("is-selected");
        updateWaHref();
      });
      topicsWrap.appendChild(chip);
    });

    input.addEventListener("input", updateWaHref);
    updateWaHref();

    const footer = document.createElement("div");
    footer.className = "mila-wa-footer";
    const numSpan = document.createElement("span");
    numSpan.textContent = "Partner Desk: " + DISPLAY_NUMBER;
    const laterBtn = document.createElement("button");
    laterBtn.type = "button";
    laterBtn.className = "mila-wa-later";
    laterBtn.textContent = "Maybe later";
    footer.appendChild(numSpan);
    footer.appendChild(laterBtn);

    function closePopup() {
      markDismissed();
      overlay.classList.remove("is-open");
      window.removeEventListener("keydown", onKey);
      setTimeout(() => overlay.remove(), 220);
    }

    function onKey(e) {
      if (e.key === "Escape") closePopup();
    }

    closeBtn.addEventListener("click", closePopup);
    laterBtn.addEventListener("click", closePopup);
    cta.addEventListener("click", () => {
      markDismissed();
      setTimeout(() => overlay.remove(), 350);
    });
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closePopup();
    });
    window.addEventListener("keydown", onKey);

    card.appendChild(closeBtn);
    card.appendChild(head);
    card.appendChild(copy);
    card.appendChild(topicsWrap);
    card.appendChild(input);
    card.appendChild(cta);
    card.appendChild(footer);
    overlay.appendChild(card);
    document.body.appendChild(overlay);

    requestAnimationFrame(() => {
      overlay.classList.add("is-open");
    });
  }

  let elapsedMs = 0;
  let lastTick = Date.now();
  const intervalId = window.setInterval(() => {
    const now = Date.now();
    const delta = Math.min(now - lastTick, 5000);
    lastTick = now;
    if (document.visibilityState === "visible") {
      elapsedMs += delta;
    }
    if (elapsedMs >= DELAY_MS) {
      window.clearInterval(intervalId);
      openWhatsAppPopup();
    }
  }, 1000);
})();
