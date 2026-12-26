(() => {
  "use strict";

  const STARTER_PROMPTS = [
    "I have a new hospitality idea — where do I start?",
    "How can MILA help grow my property or brand?",
    "I want to elevate our menu, team, or guest experience",
    "I'd like to speak with a MILA consultant"
  ];

  function createSessionId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return "mila-ios-" + crypto.randomUUID();
    }
    return "mila-ios-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10);
  }

  function el(tag, props, children) {
    const node = document.createElement(tag);
    if (props) {
      Object.entries(props).forEach(([k, v]) => {
        if (v === null || v === undefined) return;
        if (k === "className") node.className = v;
        else if (k === "text") node.textContent = String(v);
        else if (k === "onClick") node.addEventListener("click", v);
        else if (k === "type" || k === "value" || k === "placeholder" || k === "disabled" || k === "src" || k === "alt") {
          node[k] = v;
        } else {
          node.setAttribute(k, String(v));
        }
      });
    }
    if (children) {
      (Array.isArray(children) ? children : [children]).forEach((c) => {
        if (c === null || c === undefined || c === false) return;
        node.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
      });
    }
    return node;
  }

  function clearNode(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }

  // Safely render plain text with lightweight **bold** emphasis using DOM text nodes only (zero innerHTML).
  function appendFormattedInline(parent, lineText) {
    const parts = String(lineText || "").split(/(\*\*[^*]+\*\*)/g);
    parts.forEach((segment) => {
      if (!segment) return;
      if (segment.startsWith("**") && segment.endsWith("**") && segment.length > 4) {
        parent.appendChild(el("strong", { text: segment.slice(2, -2) }));
      } else {
        parent.appendChild(document.createTextNode(segment));
      }
    });
  }

  function renderRichMessageText(rawText) {
    const container = el("div", { className: "ai-msg-body" });
    const lines = String(rawText || "").replace(/\r\n/g, "\n").split("\n");
    lines.forEach((rawLine) => {
      const trimmed = rawLine.trim();
      if (!trimmed) {
        container.appendChild(el("div", { className: "ai-msg-spacer" }));
        return;
      }
      if (/^[-•*]\s+/.test(trimmed)) {
        const bulletLine = el("div", { className: "ai-msg-bullet" }, [
          el("span", { className: "ai-msg-bullet-dot", text: "•" })
        ]);
        const textSpan = el("span", { className: "ai-msg-bullet-text" });
        appendFormattedInline(textSpan, trimmed.replace(/^[-•*]\s+/, ""));
        bulletLine.appendChild(textSpan);
        container.appendChild(bulletLine);
      } else {
        const p = el("p", { className: "ai-msg-para" });
        appendFormattedInline(p, trimmed);
        container.appendChild(p);
      }
    });
    return container;
  }

  const aiState = {
    isOpen: false,
    sessionId: createSessionId(),
    messages: [],
    isGenerating: false,
    errorMessage: "",
    lastFailedPrompt: ""
  };

  function getBridge() {
    return window.MILA_IOS_BRIDGE || null;
  }

  function syncVisibility() {
    const fab = document.getElementById("aiConciergeFab");
    const appShell = document.getElementById("appShell");
    if (!fab) return;
    const shellVisible = appShell && !appShell.classList.contains("hidden");
    fab.classList.toggle("hidden", !shellVisible || aiState.isOpen);
  }

  function openConcierge() {
    const modal = document.getElementById("aiConciergeModal");
    if (!modal) return;
    aiState.isOpen = true;
    modal.classList.remove("hidden");
    document.body.classList.add("ai-modal-open");
    syncVisibility();
    renderConciergeFeed();
    const input = document.getElementById("aiConciergeInput");
    if (input && aiState.messages.length > 0) {
      setTimeout(() => {
        try { input.focus(); } catch { /* ignore */ }
      }, 120);
    }
  }

  function closeConcierge() {
    const modal = document.getElementById("aiConciergeModal");
    if (!modal) return;
    aiState.isOpen = false;
    modal.classList.add("hidden");
    document.body.classList.remove("ai-modal-open");
    syncVisibility();
  }

  function resetSession() {
    if (aiState.isGenerating) return;
    aiState.sessionId = createSessionId();
    aiState.messages = [];
    aiState.errorMessage = "";
    aiState.lastFailedPrompt = "";
    renderConciergeFeed();
  }

  function scrollFeedToBottom() {
    const feed = document.getElementById("aiConciergeFeed");
    if (!feed) return;
    requestAnimationFrame(() => {
      feed.scrollTop = feed.scrollHeight;
    });
  }

  function renderErrorBanner() {
    const banner = document.getElementById("aiConciergeError");
    if (!banner) return;
    clearNode(banner);
    if (!aiState.errorMessage) {
      banner.classList.add("hidden");
      return;
    }
    banner.classList.remove("hidden");
    banner.appendChild(el("div", { className: "ai-error-text", text: aiState.errorMessage }));
    const actions = el("div", { className: "ai-error-actions" });
    if (aiState.lastFailedPrompt) {
      actions.appendChild(
        el("button", {
          type: "button",
          className: "ai-error-btn ai-error-retry",
          text: "Retry",
          onClick: () => sendPrompt(aiState.lastFailedPrompt)
        })
      );
    }
    actions.appendChild(
      el("button", {
        type: "button",
        className: "ai-error-btn",
        text: "WhatsApp Desk",
        onClick: () => {
          const bridge = getBridge();
          const note = aiState.lastFailedPrompt
            ? "Hello MILA Partner Desk, I have a hospitality enquiry:\n\n" + aiState.lastFailedPrompt
            : "Hello MILA Partner Desk, I would like to speak with a hospitality consultant.";
          if (bridge && typeof bridge.openWhatsApp === "function") {
            bridge.openWhatsApp(note);
          }
        }
      })
    );
    banner.appendChild(actions);
  }

  function syncComposerControls() {
    const input = document.getElementById("aiConciergeInput");
    const sendBtn = document.getElementById("aiConciergeSendBtn");
    const clearBtn = document.getElementById("aiConciergeClearBtn");
    if (clearBtn) {
      clearBtn.classList.toggle("hidden", aiState.messages.length === 0);
      clearBtn.disabled = aiState.isGenerating;
    }
    if (input) {
      input.disabled = aiState.isGenerating;
    }
    if (sendBtn) {
      const hasText = Boolean(input && input.value.trim().length > 0);
      sendBtn.disabled = aiState.isGenerating || !hasText;
      sendBtn.classList.toggle("is-loading", aiState.isGenerating);
      sendBtn.textContent = aiState.isGenerating ? "…" : "➤";
    }
  }

  function renderConciergeFeed() {
    const feed = document.getElementById("aiConciergeFeed");
    if (!feed) return;
    clearNode(feed);

    if (aiState.messages.length === 0) {
      const chipsWrap = el("div", { className: "ai-starter-chips" });
      STARTER_PROMPTS.forEach((prompt) => {
        chipsWrap.appendChild(
          el("button", {
            type: "button",
            className: "ai-starter-chip",
            text: prompt,
            onClick: () => sendPrompt(prompt)
          })
        );
      });

      const welcomeCard = el("div", { className: "ai-welcome-card" }, [
        el("div", { className: "ai-welcome-eyebrow", text: "✦ WELCOME TO MILA" }),
        el("h2", { className: "serif ai-welcome-title", text: "How can MILA assist your hospitality vision?" }),
        el("p", {
          className: "ai-welcome-body",
          text: "Ask about hotel pre-openings, restaurant & café launches, craft bar programs, staff training, operations, or hospitality careers."
        }),
        el("div", { className: "ai-welcome-divider" }),
        el("div", { className: "ai-welcome-label", text: "Start a Conversation" }),
        chipsWrap
      ]);
      feed.appendChild(welcomeCard);
    } else {
      aiState.messages.forEach((msg) => {
        const row = el("div", { className: "ai-bubble-row " + (msg.isUser ? "is-user" : "is-assistant") });
        const bubble = el("div", { className: "ai-bubble " + (msg.isUser ? "ai-bubble-user" : "ai-bubble-assistant") });

        if (!msg.isUser) {
          bubble.appendChild(el("div", { className: "ai-bubble-eyebrow", text: "✦ MILA AI CONCIERGE" }));
        }

        if (!msg.isUser && msg.isLoading) {
          bubble.appendChild(
            el("div", { className: "ai-typing-row" }, [
              el("span", { className: "ai-typing-dot" }),
              el("span", { className: "ai-typing-dot" }),
              el("span", { className: "ai-typing-dot" }),
              el("span", { className: "ai-typing-label", text: "Preparing your hospitality guidance…" })
            ])
          );
        } else if (msg.isUser) {
          bubble.appendChild(el("div", { className: "ai-user-text", text: msg.text }));
        } else {
          bubble.appendChild(renderRichMessageText(msg.text));
        }

        if (!msg.isUser && !msg.isLoading && msg.recommendedService && msg.recommendedService.label) {
          const svc = msg.recommendedService;
          bubble.appendChild(
            el("button", {
              type: "button",
              className: "ai-cta-btn",
              text: "Request Consultation • " + svc.label,
              onClick: () => {
                closeConcierge();
                const bridge = getBridge();
                if (bridge && typeof bridge.openEnquiry === "function") {
                  bridge.openEnquiry(svc.code || "HOSPITALITY_PRE_OPENING", svc.label);
                }
              }
            })
          );
        }

        row.appendChild(bubble);
        feed.appendChild(row);
      });
    }

    renderErrorBanner();
    syncComposerControls();
    scrollFeedToBottom();
  }

  async function sendPrompt(rawPrompt) {
    const trimmed = String(rawPrompt || "").trim();
    if (!trimmed || aiState.isGenerating) return;

    const bridge = getBridge();
    const cfg = bridge && typeof bridge.getConfig === "function" ? bridge.getConfig() : null;
    if (!cfg || !cfg.supabaseUrl || !cfg.supabaseAnonKey) {
      aiState.errorMessage = "MILA AI Concierge backend is not configured yet. Please tap WhatsApp Desk to speak directly with a partner.";
      aiState.lastFailedPrompt = trimmed;
      renderErrorBanner();
      return;
    }

    const lastMsg = aiState.messages[aiState.messages.length - 1];
    const isRetryingSameLastPrompt = Boolean(lastMsg && lastMsg.isUser && lastMsg.text === trimmed);

    // Build prior conversation history before appending the new user message
    const baseHistorySource = isRetryingSameLastPrompt
      ? aiState.messages.slice(0, -1)
      : aiState.messages;
    const history = baseHistorySource
      .filter((m) => !m.isLoading && m.text)
      .slice(-12)
      .map((m) => ({
        role: m.isUser ? "user" : "model",
        text: m.text
      }));

    const userMsgId = "u-" + Date.now();
    const botMsgId = "a-" + Date.now();

    if (!isRetryingSameLastPrompt) {
      aiState.messages.push({ id: userMsgId, isUser: true, text: trimmed, isLoading: false });
    }
    aiState.messages.push({ id: botMsgId, isUser: false, text: "", isLoading: true, recommendedService: null });
    aiState.isGenerating = true;
    aiState.errorMessage = "";
    aiState.lastFailedPrompt = "";
    renderConciergeFeed();

    const user = bridge && typeof bridge.getUser === "function" ? bridge.getUser() : null;
    const accessToken = bridge && typeof bridge.getAccessToken === "function" ? bridge.getAccessToken() : null;

    const headers = {
      apikey: cfg.supabaseAnonKey,
      Authorization: "Bearer " + (accessToken || cfg.supabaseAnonKey),
      "Content-Type": "application/json"
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 50_000);

    try {
      const res = await fetch(cfg.supabaseUrl + "/functions/v1/mila-ai-concierge", {
        method: "POST",
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          session_id: aiState.sessionId,
          message: trimmed,
          history,
          user_name: (user && user.fullName) || "",
          user_email: (user && user.email) || "",
          user_phone: (user && user.mobileNumber) || "",
          user_role: accessToken ? "CLIENT" : "IOS_WEB"
        })
      });

      const json = await res.json().catch(() => null);

      if (!res.ok || !json || !json.reply) {
        let errMsg = (json && json.error) || "";
        if (res.status === 404) {
          errMsg = "MILA AI Concierge is being activated on the server. Meanwhile, tap WhatsApp Desk to message our Partner Desk directly.";
        } else if (!errMsg) {
          errMsg = "Unable to reach MILA AI Concierge right now. Please tap Retry or message our Partner Desk.";
        }
        aiState.messages = aiState.messages.filter((m) => m.id !== botMsgId);
        aiState.isGenerating = false;
        aiState.errorMessage = errMsg;
        aiState.lastFailedPrompt = trimmed;
        renderConciergeFeed();
        return;
      }

      aiState.messages = aiState.messages.map((m) => {
        if (m.id !== botMsgId) return m;
        return {
          id: m.id,
          isUser: false,
          text: String(json.reply).trim(),
          isLoading: false,
          recommendedService: json.recommended_service || null
        };
      });
      aiState.isGenerating = false;
      aiState.errorMessage = "";
      aiState.lastFailedPrompt = "";
      renderConciergeFeed();
    } catch (err) {
      const isAbort = err && err.name === "AbortError";
      aiState.messages = aiState.messages.filter((m) => m.id !== botMsgId);
      aiState.isGenerating = false;
      aiState.errorMessage = isAbort
        ? "MILA AI took too long to respond. Please check your connection and tap Retry."
        : "Unable to connect to MILA AI Concierge right now. Please tap Retry or message our Partner Desk.";
      aiState.lastFailedPrompt = trimmed;
      renderConciergeFeed();
    } finally {
      clearTimeout(timeoutId);
    }
  }

  function handleComposerSubmit() {
    const input = document.getElementById("aiConciergeInput");
    if (!input || aiState.isGenerating) return;
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    input.style.height = "auto";
    sendPrompt(text);
  }

  function wireConciergeUi() {
    const fab = document.getElementById("aiConciergeFab");
    const backBtn = document.getElementById("aiConciergeBackBtn");
    const clearBtn = document.getElementById("aiConciergeClearBtn");
    const input = document.getElementById("aiConciergeInput");
    const sendBtn = document.getElementById("aiConciergeSendBtn");

    if (fab) fab.addEventListener("click", openConcierge);
    if (backBtn) backBtn.addEventListener("click", closeConcierge);
    if (clearBtn) clearBtn.addEventListener("click", resetSession);
    if (sendBtn) sendBtn.addEventListener("click", handleComposerSubmit);

    if (input) {
      input.addEventListener("input", () => {
        input.style.height = "auto";
        input.style.height = Math.min(input.scrollHeight, 112) + "px";
        syncComposerControls();
      });
      input.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" && !ev.shiftKey) {
          ev.preventDefault();
          handleComposerSubmit();
        }
      });
    }

    syncVisibility();
  }

  window.MILA_AI_CONCIERGE = {
    open: openConcierge,
    close: closeConcierge,
    syncVisibility
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", wireConciergeUi);
  } else {
    wireConciergeUi();
  }
})();
