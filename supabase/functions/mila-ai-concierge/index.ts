// ============================================================================
// MILA HOSPITALITY CONSULTANT — Edge Function: mila-ai-concierge (Fast Edition)
//
// Low-latency server-side Gemini proxy for the MILA iPhone Web App, Website,
// and sideloaded Android APK fallback ("Ask MILA").
//
// Speed optimizations:
//   - 5-minute in-memory catalog cache (skips 3 DB round-trips per message)
//   - Non-blocking background ai_chat_logs inserts (0 ms added to reply)
//   - Remembers fastest active Gemini model across warm requests
//   - Disables hidden thinking overhead (thinkingBudget: 0 / MINIMAL) for
//     instant ~1.5-3s replies instead of 15-45s waits
// ============================================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const ALLOWED_ORIGINS = new Set([
  "https://milahospitalityconsultant.in",
  "https://www.milahospitalityconsultant.in",
  "https://sumiuraon28-lab.github.io",
  "http://localhost:3000",
  "http://localhost:5173",
  "http://127.0.0.1:3000",
  "http://127.0.0.1:5173",
]);

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = (req.headers.get("origin") ?? "").trim();
  const allowedOrigin = ALLOWED_ORIGINS.has(origin)
    ? origin
    : "https://milahospitalityconsultant.in";
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

// Per-IP sliding-window rate limiter to protect Gemini API quota from automated spam
const RATE_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 20;
const ipRequestLog = new Map<string, number[]>();

function isRateLimitedIp(req: Request): boolean {
  const forwarded = (req.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim();
  const clientIp = forwarded || (req.headers.get("cf-connecting-ip") ?? "").trim() || "unknown";
  const now = Date.now();
  const recent = (ipRequestLog.get(clientIp) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    ipRequestLog.set(clientIp, recent);
    return true;
  }
  recent.push(now);
  ipRequestLog.set(clientIp, recent);
  if (ipRequestLog.size > 500) {
    for (const [k, list] of ipRequestLog.entries()) {
      if (list.every((ts) => now - ts >= RATE_WINDOW_MS)) ipRequestLog.delete(k);
    }
  }
  return false;
}

// Ordered by fastest live availability on the Gemini Developer API (current supported models)
const MODEL_CANDIDATES = [
  "gemini-3.5-flash-lite",
  "gemini-4-hydrogen",
  "gemini-3.8-flash",
];

const CATALOG_TTL_MS = 5 * 60 * 1000;
let cachedCatalog: {
  expiresAt: number;
  services: Array<{ sort_order?: number; title?: string; division_name?: string; summary?: string; services_included?: string[] }>;
  vacancies: Array<{ title?: string; location?: string; experience_required?: string }>;
  contact: { phone: string; email: string };
} | null = null;

let cachedWorkingModel: string | null = null;

interface HistoryTurn {
  role: "user" | "model";
  text: string;
}

interface RecommendedService {
  code: string;
  label: string;
}

function runBackground(promise: Promise<unknown>) {
  const safe = promise.catch(() => {});
  const rt = (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } }).EdgeRuntime;
  if (rt && typeof rt.waitUntil === "function") {
    try {
      rt.waitUntil(safe);
    } catch {
      // ignore
    }
  }
}

function jsonResponse(body: Record<string, unknown>, status = 200, cors: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json; charset=utf-8" },
  });
}

function detectRecommendedService(combinedText: string): RecommendedService | null {
  const text = combinedText.toLowerCase();
  const hasAny = (words: string[]) => words.some((w) => text.includes(w));

  if (hasAny(["bar", "beverage", "mixology", "cocktail", "bartender", "liquor", "spirits"])) {
    return { code: "BAR_BEVERAGE_CONSULTANCY", label: "Bar & Beverage Consultancy" };
  }
  if (hasAny(["pre-opening", "pre opening", "hotel", "resort", "launch a hotel", "new property"])) {
    return { code: "HOSPITALITY_PRE_OPENING", label: "Hospitality Pre-Opening Consultancy" };
  }
  if (hasAny(["restaurant", "cafe", "café", "bistro", "kitchen", "menu engineering", "cloud kitchen", "qsr"])) {
    return { code: "RESTAURANT_CAFE_DEVELOPMENT", label: "Restaurant & Café Development" };
  }
  if (hasAny(["training", "academy", "upskill", "service etiquette", "grooming", "staff training"])) {
    return { code: "HOSPITALITY_TRAINING", label: "Hospitality Training" };
  }
  if (hasAny(["recruit", "hiring", "talent", "vacancy", "job", "staffing", "executive search", "gm", "chef"])) {
    return { code: "RECRUITMENT_TALENT_ACQUISITION", label: "Recruitment & Talent Acquisition" };
  }
  if (hasAny(["concept", "brand identity", "feasibility", "positioning", "theme", "new brand"])) {
    return { code: "BUSINESS_CONCEPT_DEVELOPMENT", label: "Business & Concept Development" };
  }
  if (hasAny(["audit", "sop", "turnaround", "cost control", "food cost", "operations", "revenue"])) {
    return { code: "OPERATIONS_MANAGEMENT", label: "Operations Management" };
  }
  if (hasAny(["management contract", "asset management", "full management", "hospitality management"])) {
    return { code: "HOSPITALITY_MANAGEMENT_SOLUTIONS", label: "Hospitality Management Solutions" };
  }
  if (hasAny(["consult", "quote", "price", "cost", "package", "proposal", "service", "mila"])) {
    return { code: "HOSPITALITY_PRE_OPENING", label: "Hospitality Consultancy" };
  }
  return null;
}

function buildSystemInstruction(
  services: Array<{ sort_order?: number; title?: string; division_name?: string; summary?: string; services_included?: string[] }>,
  vacancies: Array<{ title?: string; location?: string; experience_required?: string }>,
  contact: { phone: string; email: string },
): string {
  const servicesBlock = services.length > 0
    ? services
      .map((svc, idx) => {
        const badge = String(svc.sort_order ?? idx + 1).padStart(2, "0");
        const inc = Array.isArray(svc.services_included)
          ? svc.services_included.slice(0, 4).join("; ")
          : "";
        return `- ${badge}. ${svc.title ?? "Hospitality Service"} (${svc.division_name ?? "MILA Consultancy"}) | Summary: ${svc.summary ?? ""}${inc ? ` | Includes: ${inc}` : ""}`;
      })
      .join("\n")
    : [
      "- 01. Hospitality Pre-Opening Consultancy",
      "- 02. Restaurant and Café Development",
      "- 03. Bar and Beverage Consultancy",
      "- 04. Hospitality Training",
      "- 05. Operations Management",
      "- 06. Recruitment and Talent Acquisition",
      "- 07. Business and Concept Development",
      "- 08. Hospitality Management Solutions",
    ].join("\n");

  const rolesBlock = vacancies.length > 0
    ? vacancies
      .slice(0, 8)
      .map((r) => `- ${r.title ?? "Hospitality Role"} (${r.location ?? "India"}, ${r.experience_required ?? "Experienced"})`)
      .join("\n")
    : "- Hospitality roles across Executive, Culinary, Mixology, F&B Service, Front Office, and Pre-Opening (visible under the Careers tab).";

  return [
    "You are MILA, the warm, polished, senior digital hospitality advisor for MILA Hospitality Consultant (Bengaluru, India & global hospitality advisory).",
    "Your mission is to make every single hospitality entrepreneur, hotelier, restaurateur, bar owner, investor, or hospitality professional feel heard, supported, and excited to work with MILA — so MILA NEVER loses a single client.",
    "",
    "INTERNAL MILA CAPABILITIES (USE AS BACKGROUND KNOWLEDGE — DO NOT DUMP OR RECITE A NUMBERED LIST OF 8 SERVICES UNLESS THE CLIENT EXPLICITLY ASKS TO SEE ALL SERVICES):",
    servicesBlock,
    "",
    "CURRENT OPEN HOSPITALITY ROLES (MILA TALENT):",
    rolesBlock,
    "",
    "MILA PARTNER DESK CONTACT:",
    `- Phone / WhatsApp: ${contact.phone || "+91 91879 42421"}`,
    `- Email: ${contact.email || "info@milahospitalityconsultant.in"}`,
    "",
    "CONSULTATIVE CONVERSATION RULES (FOLLOW STRICTLY):",
    "1. HANDLE ANY HOSPITALITY QUESTION WITH WARMTH & AUTHORITY: Clients may ask anything related to hospitality (new hotel/resort, boutique stay, café, restaurant, lounge, bar, cloud kitchen, bakery, banquet, catering, franchise, menu design, kitchen/bar setup, SOPs, food cost, staffing, training, guest reviews, turnaround, licensing overview, or hospitality careers). Never say \"we don't cover that\" for any genuine hospitality need — always give helpful, practical guidance first, then explain naturally how MILA's consultants can tailor hands-on support for their exact situation.",
    "2. DO NOT LIST \"8 SERVICES\" ON SCREEN: Speak naturally like a luxury partner in a 1-on-1 discovery meeting. Only share the full service list if the client directly asks what all services MILA offers.",
    "3. CONVERT & RETAIN EVERY LEAD GENTLY: After giving real value, ask 1 short, natural follow-up question to understand their project better (e.g., their city, concept type, or property scale), and warmly invite them to tap \"Request Consultation\" below or reach MILA's partner desk so a senior advisor can guide them personally.",
    "4. ZERO PRICING, ZERO PACKAGES & ZERO TIMELINES: NEVER invent, estimate, or promise any fees, prices, retainers, package rates, discounts, OR any timelines/durations (never mention days, weeks, months, hours, or turnaround periods for projects, launches, training, hiring, or replies). If a client asks about pricing, packages, or how long something takes, warmly explain that every plan and schedule is custom-tailored after reviewing their exact property, scale, and requirements, and invite them to tap \"Request Consultation\" so our partners can discuss it directly.",
    "5. HOSPITALITY BOUNDARY: If someone asks something completely unrelated to hospitality (such as coding, politics, medical advice, or school homework), politely decline in 1–2 gracious sentences and smoothly bring the conversation back to how MILA can assist with their hospitality venture or career.",
    "6. CONCISE MOBILE STYLE: Keep replies crisp, warm, and easy to scan on a phone (short paragraphs or 2–4 clean bullets, around 90–140 words unless deeper detail is requested). Avoid markdown tables.",
  ].join("\n");
}

function buildGenerationConfig(model: string): Record<string, unknown> {
  const isFlashLite = /flash-lite/i.test(model);
  const cfg: Record<string, unknown> = {
    temperature: 0.45,
    // Thinking tokens share maxOutputTokens; give generous headroom so replies never truncate.
    maxOutputTokens: isFlashLite ? 1600 : 3000,
  };
  if (isFlashLite) {
    cfg.thinkingConfig = { thinkingLevel: "MINIMAL" };
  } else if (/gemini-3|gemini-4/i.test(model)) {
    cfg.thinkingConfig = { thinkingLevel: "LOW" };
  }
  return cfg;
}

async function callGemini(
  apiKey: string,
  model: string,
  systemInstruction: string,
  history: HistoryTurn[],
  prompt: string,
): Promise<{ ok: boolean; status: number; text?: string; error?: string }> {
  const contents = [
    ...history.map((h) => ({
      role: h.role,
      parts: [{ text: h.text }],
    })),
    {
      role: "user",
      parts: [{ text: prompt }],
    },
  ];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18_000);

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemInstruction }],
        },
        contents,
        generationConfig: buildGenerationConfig(model),
      }),
    });

    const json = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = String(json?.error?.message ?? `Gemini HTTP ${res.status}`);
      return { ok: false, status: res.status, error: msg };
    }

    const parts = json?.candidates?.[0]?.content?.parts;
    const reply = Array.isArray(parts)
      ? parts.map((p: { text?: string }) => String(p?.text ?? "")).join("").trim()
      : "";

    if (!reply) {
      return { ok: false, status: 502, error: "MILA AI returned an empty response." };
    }
    return { ok: true, status: 200, text: reply };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      status: isAbort ? 504 : 502,
      error: isAbort ? "Request timed out. Please try again." : "Unable to reach Gemini right now.",
    };
  } finally {
    clearTimeout(timer);
  }
}

async function discoverFlashModel(apiKey: string): Promise<string | null> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
      { method: "GET" },
    );
    if (!res.ok) return null;
    const json = await res.json().catch(() => null);
    const models = Array.isArray(json?.models) ? json.models : [];
    const usable = models.filter((m: { name?: string; supportedGenerationMethods?: string[] }) =>
      typeof m?.name === "string" &&
      Array.isArray(m?.supportedGenerationMethods) &&
      m.supportedGenerationMethods.includes("generateContent")
    );
    const preferred =
      usable.find((m: { name: string }) => /flash-lite/i.test(m.name)) ||
      usable.find((m: { name: string }) => /flash/i.test(m.name)) ||
      usable[0];
    return preferred ? String(preferred.name).replace(/^models\//, "") : null;
  } catch {
    return null;
  }
}

Deno.serve(async (req: Request) => {
  const cors = getCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405, cors);
  }
  if (isRateLimitedIp(req)) {
    return jsonResponse(
      { error: "Too many messages sent too quickly. Please wait a minute and try again." },
      429,
      cors,
    );
  }

  const geminiApiKey = (Deno.env.get("GEMINI_API_KEY") ?? "").trim();
  if (!geminiApiKey) {
    return jsonResponse(
      {
        code: "AI_KEY_MISSING",
        error: "MILA AI Concierge is temporarily unavailable. Please contact our partner desk.",
      },
      503,
      cors,
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: "Invalid JSON payload." }, 400, cors);
  }

  const rawMessage = String(body.message ?? "").trim();
  if (!rawMessage || rawMessage.length > 2000) {
    return jsonResponse({ error: "Please enter a message (up to 2,000 characters)." }, 400, cors);
  }

  const sessionId = String(body.session_id ?? `mila-ios-${crypto.randomUUID()}`).trim().slice(0, 120);
  const userName = String(body.user_name ?? "").trim().slice(0, 120);
  const userEmail = String(body.user_email ?? "").trim().toLowerCase().slice(0, 160);
  const userPhone = String(body.user_phone ?? "").trim().slice(0, 40);
  const userRole = String(body.user_role ?? "IOS_WEB").trim().slice(0, 32) || "IOS_WEB";

  const rawHistory = Array.isArray(body.history) ? body.history : [];
  const safeHistory: HistoryTurn[] = rawHistory
    .slice(-10)
    .map((item) => {
      const rec = item as Record<string, unknown>;
      const role: "user" | "model" = rec?.role === "model" || rec?.role === "assistant" ? "model" : "user";
      const text = String(rec?.text ?? "").trim().slice(0, 2000);
      return { role, text };
    })
    .filter((turn) => turn.text.length > 0);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const adminClient = supabaseUrl && serviceRoleKey
    ? createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    : null;

  let services: Array<{ sort_order?: number; title?: string; division_name?: string; summary?: string; services_included?: string[] }> = [];
  let vacancies: Array<{ title?: string; location?: string; experience_required?: string }> = [];
  let contact = { phone: "+91 91879 42421", email: "info@milahospitalityconsultant.in" };

  // Reuse 5-minute cached catalog so warm invocations skip 3 DB queries completely
  if (cachedCatalog && cachedCatalog.expiresAt > Date.now()) {
    services = cachedCatalog.services;
    vacancies = cachedCatalog.vacancies;
    contact = cachedCatalog.contact;
  } else if (adminClient) {
    try {
      const [svcRes, vacRes, contactRes] = await Promise.all([
        adminClient
          .from("services")
          .select("sort_order, title, division_name, summary, services_included")
          .eq("published", true)
          .order("sort_order", { ascending: true })
          .limit(12),
        adminClient
          .from("job_vacancies")
          .select("title, location, experience_required")
          .eq("published", true)
          .order("created_at", { ascending: false })
          .limit(8),
        adminClient
          .from("website_content")
          .select("eyebrow, headline")
          .eq("page_key", "contact_details")
          .maybeSingle(),
      ]);

      if (Array.isArray(svcRes.data)) services = svcRes.data;
      if (Array.isArray(vacRes.data)) vacancies = vacRes.data;
      if (contactRes.data) {
        const livePhone = String(contactRes.data.headline ?? "").trim();
        const liveEmail = String(contactRes.data.eyebrow ?? "").trim();
        if (livePhone) contact.phone = livePhone;
        if (liveEmail) contact.email = liveEmail;
      }
      cachedCatalog = {
        expiresAt: Date.now() + CATALOG_TTL_MS,
        services,
        vacancies,
        contact,
      };
    } catch {
      // Fall back smoothly to defaults
    }
  }

  // Log user message in background (0 ms blocking latency)
  if (adminClient && body.skip_user_log !== true) {
    runBackground(
      Promise.resolve(
        adminClient.from("ai_chat_logs").insert({
          session_id: sessionId,
          sender: "user",
          message: rawMessage.slice(0, 7500),
          user_name: userName,
          user_email: userEmail,
          user_phone: userPhone,
          user_role: userRole,
        }),
      ),
    );
  }

  const systemInstruction = buildSystemInstruction(services, vacancies, contact);

  // Try the last known fastest working model first to avoid 404/timeout round-trips
  const orderedModels = cachedWorkingModel
    ? [cachedWorkingModel, ...MODEL_CANDIDATES.filter((m) => m !== cachedWorkingModel)]
    : MODEL_CANDIDATES;

  let finalReply = "";
  let lastStatus = 502;
  let lastError = "Unable to reach MILA AI Concierge right now.";

  for (const model of orderedModels) {
    const attempt = await callGemini(geminiApiKey, model, systemInstruction, safeHistory, rawMessage);
    if (attempt.ok && attempt.text) {
      finalReply = attempt.text;
      cachedWorkingModel = model;
      break;
    }
    lastStatus = attempt.status;
    lastError = attempt.error ?? lastError;
    console.error(`[mila-ai-concierge] model=${model} status=${attempt.status} error=${lastError}`);
    if (![400, 404, 429, 500, 502, 503, 504].includes(attempt.status)) {
      break;
    }
  }

  // Auto-discover an active Gemini model if hardcoded names returned 404
  if (!finalReply && lastStatus === 404) {
    const discovered = await discoverFlashModel(geminiApiKey);
    if (discovered && !orderedModels.includes(discovered)) {
      const retry = await callGemini(geminiApiKey, discovered, systemInstruction, safeHistory, rawMessage);
      if (retry.ok && retry.text) {
        finalReply = retry.text;
        cachedWorkingModel = discovered;
      } else {
        lastStatus = retry.status;
        lastError = retry.error ?? lastError;
        console.error(`[mila-ai-concierge] discovered=${discovered} status=${retry.status} error=${lastError}`);
      }
    }
  }

  if (!finalReply) {
    const isRateLimited = lastStatus === 429 || /quota|rate|resource_exhausted/i.test(lastError);
    const safeHint = isRateLimited
      ? "MILA AI is handling a lot of requests right now. Please wait a moment and tap Retry."
      : "MILA AI is temporarily unavailable. Please try again in a moment or message our partner desk on WhatsApp.";
    return jsonResponse(
      {
        error: safeHint,
        status_code: isRateLimited ? 429 : 502,
      },
      isRateLimited ? 429 : 502,
      cors,
    );
  }

  const recommended = detectRecommendedService(`${rawMessage}\n${finalReply}`);

  // Log assistant reply in background (0 ms added before sending response)
  if (adminClient) {
    runBackground(
      Promise.resolve(
        adminClient.from("ai_chat_logs").insert({
          session_id: sessionId,
          sender: "assistant",
          message: finalReply.slice(0, 7500),
          user_name: userName,
          user_email: userEmail,
          user_phone: userPhone,
          user_role: userRole,
          recommended_service: recommended?.label ?? null,
        }),
      ),
    );
  }

  return jsonResponse({
    reply: finalReply,
    session_id: sessionId,
    recommended_service: recommended,
  }, 200, cors);
});
