(() => {
  "use strict";

  const ALERT_PREFS_KEY = "mila_admin_alert_prefs_v1";
  const INVOICES_KEY = "mila_invoice_records_v1";
  const QUOTATIONS_KEY = "mila_quotation_records_v1";
  const FIREBASE_MESSAGING_URL = "https://console.firebase.google.com/project/gen-lang-client-0603040212/messaging";
  const DEFAULT_ALERT_PREFS = {
    adminEmail: "info@milahospitalityconsultant.in",
    whatsappNumber: "+916363262421",
    autoPushOnVacancy: true,
    autoEmailOnStatusChange: true,
    defaultMeetingMode: "Google Meet / Phone Call"
  };

  function loadAlertPrefs() {
    try {
      const raw = localStorage.getItem(ALERT_PREFS_KEY);
      if (!raw) return { ...DEFAULT_ALERT_PREFS };
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_ALERT_PREFS, ...(parsed && typeof parsed === "object" ? parsed : {}) };
    } catch (_) {
      return { ...DEFAULT_ALERT_PREFS };
    }
  }

  function saveAlertPrefs(prefs) {
    const clean = {
      adminEmail: String(prefs.adminEmail || DEFAULT_ALERT_PREFS.adminEmail).trim(),
      whatsappNumber: String(prefs.whatsappNumber || DEFAULT_ALERT_PREFS.whatsappNumber).trim(),
      autoPushOnVacancy: Boolean(prefs.autoPushOnVacancy),
      autoEmailOnStatusChange: Boolean(prefs.autoEmailOnStatusChange),
      defaultMeetingMode: String(prefs.defaultMeetingMode || DEFAULT_ALERT_PREFS.defaultMeetingMode).trim()
    };
    try {
      localStorage.setItem(ALERT_PREFS_KEY, JSON.stringify(clean));
    } catch (_) {}
    return clean;
  }

  // Normalize Indian / international phone into wa.me digits
  function normalizeWhatsAppDigits(rawPhone) {
    const digits = String(rawPhone || "").replace(/\D+/g, "");
    if (!digits) return "";
    if (digits.length === 10) return "91" + digits;
    if (digits.length === 11 && digits.startsWith("0")) return "91" + digits.slice(1);
    return digits;
  }

  function openWhatsApp(rawPhone, message, showToast) {
    const digits = normalizeWhatsAppDigits(rawPhone);
    if (!digits) {
      if (showToast) showToast("No valid phone number saved on this record.");
      return;
    }
    const url = "https://wa.me/" + encodeURIComponent(digits) + "?text=" + encodeURIComponent(String(message || ""));
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function openEmailDraft(rawEmail, subject, body, showToast) {
    const email = String(rawEmail || "").trim();
    if (!email || !email.includes("@")) {
      if (showToast) showToast("No valid email address saved on this record.");
      return;
    }
    const url =
      "mailto:" +
      encodeURIComponent(email) +
      "?subject=" +
      encodeURIComponent(String(subject || "")) +
      "&body=" +
      encodeURIComponent(String(body || ""));
    window.location.href = url;
  }

  // Build tailored MILA WhatsApp & Email messages
  function buildEnquiryWhatsAppMessage(enq) {
    const name = enq.contact_name || "there";
    const prop = enq.property_name || "your hospitality project";
    const city = enq.city ? " in " + enq.city : "";
    const svc = (enq.service_type || "Hospitality Consultancy").replace(/_/g, " ");
    return (
      "Hello " + name + ",\n\n" +
      "Thank you for reaching out to MILA Hospitality Consultant regarding " + prop + city + " (" + svc + ").\n\n" +
      "We would love to schedule a brief 20-minute discovery call to understand your timeline and goals. What time works best for you today or tomorrow?\n\n" +
      "Warm regards,\nMILA Hospitality Consultant\nhttps://milahospitalityconsultant.in"
    );
  }

  function buildEnquiryEmail(enq) {
    const prop = enq.property_name || "Your Hospitality Project";
    const ref = enq.reference_code ? " [" + enq.reference_code + "]" : "";
    return {
      subject: "MILA Hospitality Consultant — Discovery Call for " + prop + ref,
      body: buildEnquiryWhatsAppMessage(enq)
    };
  }

  function buildApplicationWhatsAppMessage(app) {
    const name = app.candidate_name || "Candidate";
    const role = app.role_title || "Hospitality Role";
    const status = (app.status || "UNDER_REVIEW").replace(/_/g, " ");
    return (
      "Hello " + name + ",\n\n" +
      "Greetings from MILA Hospitality Talent! Regarding your application for " + role +
      (app.location ? " (" + app.location + ")" : "") +
      " — your current stage is: " + status + ".\n\n" +
      "Please reply with your availability for a quick screening call.\n\n" +
      "Best regards,\nMILA Talent Desk"
    );
  }

  function buildCandidateWhatsAppMessage(cand) {
    const name = cand.full_name || "Candidate";
    const desig = cand.current_designation || "Hospitality Professional";
    return (
      "Hello " + name + ",\n\n" +
      "Greetings from MILA Hospitality Talent! We came across your profile (" + desig +
      ") and have an active hospitality opening that matches your background.\n\n" +
      "Are you currently open to exploring new opportunities?\n\n" +
      "Best regards,\nMILA Talent Desk\nhttps://milahospitalityconsultant.in"
    );
  }

  // CSV formula-injection neutralization + UTF-8 BOM for clean Excel opening
  function sanitizeCsvCell(val) {
    let s = val == null ? "" : String(val);
    s = s.replace(/\r\n|\r|\n/g, " ");
    if (/^[=+\-@\t\r]/.test(s)) {
      s = "'" + s;
    }
    if (/[",]/.test(s)) {
      s = '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  function downloadCsv(filename, headers, rows, showToast) {
    const lines = [headers.map(sanitizeCsvCell).join(",")];
    rows.forEach((r) => lines.push(r.map(sanitizeCsvCell).join(",")));
    const csvContent = "\uFEFF" + lines.join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 500);
    if (showToast) showToast("Downloaded " + filename + " (" + rows.length + " rows).");
  }

  function todayStamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function exportEnquiriesCsv(enquiries, showToast) {
    const headers = [
      "Reference", "Date", "Status", "Property Name", "City",
      "Service Type", "Contact Name", "Email", "Phone", "Scale", "Brief", "Consultant Notes"
    ];
    const rows = (enquiries || []).map((e) => [
      e.reference_code || "",
      (e.created_at || "").slice(0, 10),
      e.status || "",
      e.property_name || "",
      e.city || "",
      (e.service_type || "").replace(/_/g, " "),
      e.contact_name || "",
      e.contact_email || "",
      e.contact_phone || "",
      e.scale_summary || "",
      e.brief_notes || "",
      e.consultant_notes || ""
    ]);
    downloadCsv("MILA-Service-Enquiries-" + todayStamp() + ".csv", headers, rows, showToast);
  }

  function exportApplicationsCsv(applications, showToast) {
    const headers = [
      "Date", "Status", "Candidate Name", "Role Title", "Location",
      "Experience (Yrs)", "Current Property", "Email", "Phone", "CV File"
    ];
    const rows = (applications || []).map((a) => [
      (a.created_at || "").slice(0, 10),
      a.status || "",
      a.candidate_name || "",
      a.role_title || "",
      a.location || "",
      a.years_experience ?? 0,
      a.current_property || "",
      a.candidate_email || "",
      a.candidate_phone || "",
      a.cv_file_name || ""
    ]);
    downloadCsv("MILA-Job-Applications-" + todayStamp() + ".csv", headers, rows, showToast);
  }

  function exportCandidatesCsv(candidates, showToast) {
    const headers = [
      "Full Name", "Designation", "Department", "Experience (Yrs)", "Location",
      "Preferred Locations", "Expected Salary", "Notice Period", "Availability",
      "Current Employer", "Email", "Mobile", "Skills", "CV File"
    ];
    const rows = (candidates || []).map((c) => [
      c.full_name || "",
      c.current_designation || "",
      (c.department || "").replace(/_/g, " "),
      c.total_experience_years ?? 0,
      c.location || "",
      c.preferred_job_locations || "",
      c.expected_salary || "",
      c.notice_period || "",
      (c.availability || "").replace(/_/g, " "),
      c.current_employer || "",
      c.email || "",
      c.mobile_number || "",
      c.skills || "",
      c.cv_file_name || ""
    ]);
    downloadCsv("MILA-Candidates-TalentBank-" + todayStamp() + ".csv", headers, rows, showToast);
  }

  function exportVacanciesCsv(vacancies, showToast) {
    const headers = [
      "Published", "Urgent", "Job Title", "Category", "Property Tier",
      "Location", "Region", "Compensation", "Experience", "Created"
    ];
    const rows = (vacancies || []).map((v) => [
      v.published ? "LIVE" : "DRAFT",
      v.is_urgent ? "YES" : "NO",
      v.title || "",
      (v.category || "").replace(/_/g, " "),
      v.property_tier || "",
      v.location || "",
      v.city_region || "",
      v.compensation || "",
      v.experience_required || "",
      (v.created_at || "").slice(0, 10)
    ]);
    downloadCsv("MILA-Job-Vacancies-" + todayStamp() + ".csv", headers, rows, showToast);
  }

  // Monthly Revenue Calculation from MILA Invoice & Quotation Studio records
  function computeRecordTotal(rec) {
    const items = Array.isArray(rec && rec.items) ? rec.items : [];
    const subtotal = items.reduce((sum, it) => sum + (Number(it.qty) || 0) * (Number(it.rate) || 0), 0);
    let discountAmt = 0;
    if (rec && rec.discountType === "PERCENT") {
      discountAmt = subtotal * ((Number(rec.discountValue) || 0) / 100);
    } else if (rec && rec.discountType === "FLAT") {
      discountAmt = Math.min(subtotal, Math.max(0, Number(rec.discountValue) || 0));
    } else if (rec && rec.discountPercent) {
      discountAmt = subtotal * ((Number(rec.discountPercent) || 0) / 100);
    }
    const taxable = Math.max(0, subtotal - discountAmt);
    const taxMode = String((rec && rec.taxMode) || "").toUpperCase();
    const taxRate = taxMode === "NONE" ? 0 : (Number(rec && rec.taxRate) || 0);
    const taxAmount = taxable * (taxRate / 100);
    const grandTotal = taxable + taxAmount;
    const amountPaid = rec && rec.status === "PAID" ? grandTotal : Math.max(0, Number(rec && rec.amountPaid) || 0);
    const balanceDue = Math.max(0, grandTotal - amountPaid);
    return { subtotal, taxAmount, grandTotal, amountPaid, balanceDue };
  }

  function readStoredRecords(key) {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function formatInr(amount) {
    const num = Number(amount) || 0;
    try {
      return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(num);
    } catch (_) {
      return "₹" + Math.round(num).toLocaleString("en-IN");
    }
  }

  function computeMonthlyRevenueSummary() {
    const invoices = readStoredRecords(INVOICES_KEY);
    const quotes = readStoredRecords(QUOTATIONS_KEY);
    const months = new Map();
    let totalBilled = 0;
    let totalCollected = 0;
    let totalPending = 0;
    let totalTax = 0;
    let approvedQuotesValue = 0;
    let approvedQuotesCount = 0;

    invoices.forEach((inv) => {
      const t = computeRecordTotal(inv);
      const dateStr = String(inv.date || inv.issueDate || inv.createdAt || todayStamp()).slice(0, 10);
      const ym = /^\d{4}-\d{2}/.test(dateStr) ? dateStr.slice(0, 7) : todayStamp().slice(0, 7);
      if (!months.has(ym)) {
        months.set(ym, { month: ym, count: 0, paidCount: 0, billed: 0, collected: 0, pending: 0, tax: 0 });
      }
      const bucket = months.get(ym);
      bucket.count += 1;
      bucket.billed += t.grandTotal;
      bucket.collected += t.amountPaid;
      bucket.pending += t.balanceDue;
      bucket.tax += t.taxAmount;
      if (inv.status === "PAID") bucket.paidCount += 1;

      totalBilled += t.grandTotal;
      totalCollected += t.amountPaid;
      totalPending += t.balanceDue;
      totalTax += t.taxAmount;
    });

    quotes.forEach((q) => {
      if (q.status === "APPROVED") {
        approvedQuotesValue += computeRecordTotal(q).grandTotal;
        approvedQuotesCount += 1;
      }
    });

    const monthlyRows = Array.from(months.values()).sort((a, b) => b.month.localeCompare(a.month));
    return {
      invoices,
      quotes,
      monthlyRows,
      totalBilled,
      totalCollected,
      totalPending,
      totalTax,
      approvedQuotesValue,
      approvedQuotesCount
    };
  }

  function exportMonthlyRevenueCsv(showToast) {
    const summary = computeMonthlyRevenueSummary();
    const headers = ["Month", "Invoices Count", "Paid Count", "Total Billed (INR)", "Collected (INR)", "Pending Balance (INR)", "GST / Tax (INR)"];
    const rows = summary.monthlyRows.map((m) => [
      m.month,
      m.count,
      m.paidCount,
      Math.round(m.billed),
      Math.round(m.collected),
      Math.round(m.pending),
      Math.round(m.tax)
    ]);
    downloadCsv("MILA-Monthly-Revenue-" + todayStamp() + ".csv", headers, rows, showToast);
  }

  function exportInvoicesLedgerCsv(showToast) {
    const invoices = readStoredRecords(INVOICES_KEY);
    const headers = [
      "Invoice No", "Date", "Due Date", "Status", "Client Name", "Client Property",
      "Client Email", "Client Phone", "Subtotal", "GST / Tax", "Grand Total", "Amount Paid", "Balance Due"
    ];
    const rows = invoices.map((inv) => {
      const t = computeRecordTotal(inv);
      return [
        inv.invoiceNumber || inv.number || "",
        inv.date || inv.issueDate || "",
        inv.dueDate || "",
        inv.status || "DRAFT",
        (inv.client && inv.client.name) || inv.clientName || "",
        (inv.client && inv.client.company) || inv.clientCompany || "",
        (inv.client && inv.client.email) || inv.clientEmail || "",
        (inv.client && inv.client.phone) || inv.clientPhone || "",
        Math.round(t.subtotal),
        Math.round(t.taxAmount),
        Math.round(t.grandTotal),
        Math.round(t.amountPaid),
        Math.round(t.balanceDue)
      ];
    });
    downloadCsv("MILA-Invoice-Ledger-" + todayStamp() + ".csv", headers, rows, showToast);
  }

  // Discovery Call Scheduler (Google Calendar + .ics + WhatsApp Invite + Save to Enquiry Notes)
  function formatCalendarStamp(dateStr, timeStr, addMinutes) {
    const parts = (dateStr || todayStamp()).split("-").map(Number);
    const tParts = (timeStr || "11:00").split(":").map(Number);
    const dt = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1, tParts[0] || 11, tParts[1] || 0, 0);
    if (addMinutes) dt.setMinutes(dt.getMinutes() + addMinutes);
    const pad = (n) => String(n).padStart(2, "0");
    return (
      dt.getFullYear() +
      pad(dt.getMonth() + 1) +
      pad(dt.getDate()) +
      "T" +
      pad(dt.getHours()) +
      pad(dt.getMinutes()) +
      "00"
    );
  }

  function downloadIcsInvite(title, startStamp, endStamp, location, description, showToast) {
    const uid = "mila-call-" + Date.now() + "@milahospitalityconsultant.in";
    const esc = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//MILA Hospitality Consultant//Discovery Call//EN",
      "BEGIN:VEVENT",
      "UID:" + uid,
      "DTSTART:" + startStamp,
      "DTEND:" + endStamp,
      "SUMMARY:" + esc(title),
      "LOCATION:" + esc(location),
      "DESCRIPTION:" + esc(description),
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "MILA-Discovery-Call-" + todayStamp() + ".ics";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 500);
    if (showToast) showToast("Calendar invite (.ics) downloaded.");
  }

  function openDiscoveryCallModal(enquiry, ctx) {
    const { el, buildFormField, openModal, closeModal, showToast, mutateTable, refreshAllData } = ctx;
    const prefs = loadAlertPrefs();
    const tomorrow = new Date(Date.now() + 86400000);
    const pad = (n) => String(n).padStart(2, "0");
    const defaultDate = tomorrow.getFullYear() + "-" + pad(tomorrow.getMonth() + 1) + "-" + pad(tomorrow.getDate());

    const fClientName = el("input", { value: (enquiry && enquiry.contact_name) || "", placeholder: "Client full name" });
    const fProperty = el("input", { value: (enquiry && enquiry.property_name) || "", placeholder: "Hotel / Restaurant / Cafe name" });
    const fEmail = el("input", { type: "email", value: (enquiry && enquiry.contact_email) || "", placeholder: "client@hotel.com" });
    const fPhone = el("input", { value: (enquiry && enquiry.contact_phone) || "", placeholder: "+91 98..." });
    const fDate = el("input", { type: "date", value: defaultDate });
    const fTime = el("input", { type: "time", value: "11:30" });
    const fDuration = el("select", {}, [
      el("option", { value: "30", text: "30 Minutes" }),
      el("option", { value: "45", text: "45 Minutes" }),
      el("option", { value: "60", text: "60 Minutes" })
    ]);
    const fLocation = el("input", { value: prefs.defaultMeetingMode || "Google Meet / Phone Call", placeholder: "Google Meet link, Phone, or Property Address" });
    const fAgenda = el("textarea", {
      value:
        "Discovery Call with MILA Hospitality Consultant" +
        (enquiry && enquiry.service_type ? " — " + enquiry.service_type.replace(/_/g, " ") : "") +
        "\n• Property scope, launch timeline & key goals\n• Recommended MILA roadmap & deliverables"
    });

    function buildDetails() {
      const client = fClientName.value.trim() || "Client";
      const prop = fProperty.value.trim() || "Hospitality Project";
      const title = "MILA Discovery Call: " + prop + " (" + client + ")";
      const startStamp = formatCalendarStamp(fDate.value, fTime.value, 0);
      const endStamp = formatCalendarStamp(fDate.value, fTime.value, Number(fDuration.value) || 30);
      const loc = fLocation.value.trim() || "Phone / Google Meet";
      const agenda = fAgenda.value.trim();
      const desc = agenda + (fPhone.value.trim() ? "\nClient Phone: " + fPhone.value.trim() : "") + "\nHost: MILA Hospitality Consultant (" + prefs.adminEmail + ")";
      return { client, prop, title, startStamp, endStamp, loc, desc, date: fDate.value, time: fTime.value, mins: fDuration.value };
    }

    async function persistCallNote(details) {
      if (!enquiry || !enquiry.id || typeof mutateTable !== "function") return;
      const stampLine = "Discovery Call Scheduled: " + details.date + " at " + details.time + " (" + details.mins + "m) via " + details.loc;
      const mergedNotes = enquiry.consultant_notes ? enquiry.consultant_notes + "\n" + stampLine : stampLine;
      const nextStatus = enquiry.status === "SUBMITTED" ? "UNDER_REVIEW" : (enquiry.status || "UNDER_REVIEW");
      try {
        await mutateTable(
          "PATCH",
          "/rest/v1/service_enquiries?id=eq." + encodeURIComponent(enquiry.id),
          { status: nextStatus, consultant_notes: mergedNotes },
          { module: "CLIENT_ENQUIRIES", action: "SCHEDULE_CALL", targetId: enquiry.id, summary: stampLine }
        );
        if (refreshAllData) refreshAllData(false);
      } catch (_) {}
    }

    openModal(
      "Schedule Discovery Call",
      [
        buildFormField("Client Name", fClientName),
        buildFormField("Property / Brand", fProperty),
        buildFormField("Client Email (for Google Calendar invite)", fEmail),
        buildFormField("Client WhatsApp / Phone", fPhone),
        el("div", { className: "hub-grid-2" }, [
          buildFormField("Call Date", fDate),
          buildFormField("Start Time", fTime)
        ]),
        el("div", { className: "hub-grid-2" }, [
          buildFormField("Duration", fDuration),
          buildFormField("Call Mode / Link", fLocation)
        ]),
        buildFormField("Call Agenda", fAgenda)
      ],
      [
        el("button", { className: "btn btn-ghost", type: "button", text: "Close", onClick: closeModal }),
        el("button", {
          className: "btn btn-outline",
          type: "button",
          text: "Download .ics",
          onClick: async () => {
            const d = buildDetails();
            downloadIcsInvite(d.title, d.startStamp, d.endStamp, d.loc, d.desc, showToast);
            await persistCallNote(d);
          }
        }),
        el("button", {
          className: "btn btn-whatsapp",
          type: "button",
          text: "WhatsApp Invite",
          onClick: async () => {
            const d = buildDetails();
            const waMsg =
              "Hello " + d.client + ",\n\n" +
              "Your MILA Hospitality Discovery Call is confirmed:\n" +
              "• Property: " + d.prop + "\n" +
              "• Date: " + d.date + "\n" +
              "• Time: " + d.time + " IST (" + d.mins + " mins)\n" +
              "• Mode: " + d.loc + "\n\n" +
              "Looking forward to speaking with you!\n— MILA Hospitality Consultant";
            openWhatsApp(fPhone.value.trim(), waMsg, showToast);
            await persistCallNote(d);
          }
        }),
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "Add to Google Calendar",
          onClick: async () => {
            const d = buildDetails();
            const gcalUrl =
              "https://calendar.google.com/calendar/render?action=TEMPLATE" +
              "&text=" + encodeURIComponent(d.title) +
              "&dates=" + encodeURIComponent(d.startStamp + "/" + d.endStamp) +
              "&details=" + encodeURIComponent(d.desc) +
              "&location=" + encodeURIComponent(d.loc) +
              (fEmail.value.trim() ? "&add=" + encodeURIComponent(fEmail.value.trim()) : "");
            window.open(gcalUrl, "_blank", "noopener,noreferrer");
            await persistCallNote(d);
            showToast("Opened Google Calendar & updated enquiry status.");
            closeModal();
          }
        })
      ]
    );
  }

  // Server-side Supabase Edge Function dispatcher (Android Push + Email Alerts)
  async function invokeDispatchEdgeFunction(payload, ctx) {
    const { state } = ctx;
    const token = (state && (state.token || state.accessToken)) || "";
    if (!state || !state.supabaseUrl || !token) {
      return { ok: false, error: "Admin session not ready." };
    }
    try {
      const url = state.supabaseUrl.replace(/\/+$/, "") + "/functions/v1/dispatch-job-notifications";
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: state.supabaseAnonKey,
          Authorization: "Bearer " + token
        },
        body: JSON.stringify(payload)
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, status: res.status, error: json.error || json.message || "Edge function returned HTTP " + res.status };
      }
      return { ok: true, data: json };
    } catch (err) {
      return { ok: false, error: err && err.message ? err.message : "Network error invoking dispatcher." };
    }
  }

  async function triggerAutoStatusNotification(app, newStage, ctx) {
    const prefs = loadAlertPrefs();
    if (!prefs.autoEmailOnStatusChange) return;
    await invokeDispatchEdgeFunction(
      {
        eventType: "APPLICATION_STATUS_CHANGED",
        applicationId: app.id,
        userId: app.user_id || "",
        candidateEmail: app.candidate_email || "",
        candidateName: app.candidate_name || "",
        roleTitle: app.role_title || "",
        newStatus: newStage,
        adminEmail: prefs.adminEmail
      },
      ctx
    );
  }

  async function dispatchVacancyPushAlert(job, ctx) {
    const { state, mutateTable, showToast, refreshAllData } = ctx;
    const title = (job.is_urgent ? "Urgent Hiring: " : "New Opening: ") + (job.title || "Hospitality Role");
    const msg =
      (job.location || "India") +
      (job.property_tier ? " • " + job.property_tier : "") +
      (job.compensation ? " • " + job.compensation : "") +
      ". Open MILA Hospitality to apply.";

    // 1. Trigger Edge Function for real Android FCM push + Email alerts
    const edgeRes = await invokeDispatchEdgeFunction(
      {
        eventType: "VACANCY_PUBLISHED",
        vacancyId: job.id,
        title: job.title,
        department: job.category || "PRE_OPENING",
        location: job.location || "India",
        cityRegion: job.city_region || "Bengaluru",
        compensation: job.compensation || "",
        summary: msg
      },
      ctx
    );

    if (edgeRes.ok) {
      showToast("Android Push & Job Alerts dispatched for " + job.title + "!");
      if (refreshAllData) await refreshAllData(false);
      return;
    }

    // 2. Fallback: write in-app alerts to all active candidates + copy message for 1-tap Firebase Broadcast
    const candidates = (state.data && state.data.candidates) || [];
    let deliveredInApp = 0;
    for (const c of candidates.slice(0, 40)) {
      if (!c.user_id) continue;
      try {
        await mutateTable("POST", "/rest/v1/notifications", {
          user_id: c.user_id,
          role_id: job.id || "vacancy_broadcast",
          title,
          message: msg,
          department: (job.category || "MILA Talent").replace(/_/g, " "),
          location: job.location || "India",
          is_read: false
        });
        deliveredInApp += 1;
      } catch (_) {}
    }

    try {
      await navigator.clipboard.writeText(title + "\n" + msg);
    } catch (_) {}
    showToast(
      "Sent " + deliveredInApp + " in-app alerts & copied alert text! Opening Firebase Messaging for instant lock-screen push..."
    );
    window.open(FIREBASE_MESSAGING_URL, "_blank", "noopener,noreferrer");
    if (refreshAllData) await refreshAllData(false);
  }

  function openPushBroadcastModal(ctx, preset) {
    const { el, state, buildFormField, openModal, closeModal, mutateTable, showToast, refreshAllData } = ctx;
    const fTitle = el("input", {
      value: (preset && preset.title) || "Urgent Hospitality Hiring — Bengaluru & India",
      placeholder: "Notification title (max 60 chars)"
    });
    const fBody = el("textarea", {
      value:
        (preset && preset.body) ||
        "New Executive Chef, CDP, Barista & Mixologist roles just opened on MILA Hospitality. Tap to apply with your CV."
    });
    const fDept = el("input", { value: (preset && preset.department) || "All Departments", placeholder: "e.g., Culinary, Mixology, All Departments" });
    const fCity = el("input", { value: (preset && preset.location) || "Bengaluru / Pan-India", placeholder: "e.g., Bengaluru, Mumbai, Goa" });
    const candidateCount = ((state.data && state.data.candidates) || []).filter((c) => c.user_id).length;

    openModal(
      "Android Push Broadcast Center",
      [
        el("div", {
          className: "info-box",
          text:
            "Dispatches live in-app alerts to " + candidateCount +
            " registered candidates and triggers Android FCM Push via your Supabase dispatcher (or opens Firebase Messaging with text pre-copied)."
        }),
        buildFormField("Push Notification Title *", fTitle),
        buildFormField("Alert Message *", fBody),
        el("div", { className: "hub-grid-2" }, [
          buildFormField("Target Department", fDept),
          buildFormField("Target City / Region", fCity)
        ])
      ],
      [
        el("button", { className: "btn btn-ghost", type: "button", text: "Cancel", onClick: closeModal }),
        el("button", {
          className: "btn btn-outline",
          type: "button",
          text: "Copy & Open Firebase Push",
          onClick: async () => {
            const txt = fTitle.value.trim() + "\n" + fBody.value.trim();
            try { await navigator.clipboard.writeText(txt); } catch (_) {}
            showToast("Push title & message copied! Paste in Firebase Messaging.");
            window.open(FIREBASE_MESSAGING_URL, "_blank", "noopener,noreferrer");
          }
        }),
        el("button", {
          className: "btn btn-gold",
          type: "button",
          text: "Broadcast to Candidates",
          onClick: async () => {
            const title = fTitle.value.trim();
            const message = fBody.value.trim();
            if (!title || !message) {
              showToast("Enter both title and message.");
              return;
            }
            const edgeRes = await invokeDispatchEdgeFunction(
              {
                eventType: "ADMIN_BROADCAST",
                title,
                body: message,
                department: fDept.value.trim() || "MILA Talent",
                location: fCity.value.trim() || "India"
              },
              ctx
            );

            const targets = ((state.data && state.data.candidates) || []).filter((c) => c.user_id);
            let sent = 0;
            for (const c of targets.slice(0, 50)) {
              try {
                await mutateTable("POST", "/rest/v1/notifications", {
                  user_id: c.user_id,
                  role_id: "admin_push_broadcast",
                  title,
                  message,
                  department: fDept.value.trim() || "MILA Talent",
                  location: fCity.value.trim() || "India",
                  is_read: false
                });
                sent += 1;
              } catch (_) {}
            }
            closeModal();
            if (edgeRes.ok) {
              showToast("Android Push & " + sent + " in-app alerts sent!");
            } else {
              try { await navigator.clipboard.writeText(title + "\n" + message); } catch (_) {}
              showToast("Sent " + sent + " in-app alerts. For lock-screen push, use 'Copy & Open Firebase Push'.");
            }
            if (refreshAllData) await refreshAllData(false);
          }
        })
      ]
    );
  }

  // Dedicated Executive Growth, Alerts & Revenue Hub Module
  function renderGrowthHub(container, ctx) {
    const { el, pill, state, renderModuleHeader, showToast, setModule } = ctx;
    const prefs = loadAlertPrefs();
    const rev = computeMonthlyRevenueSummary();

    const headerAction = el("button", {
      className: "btn btn-gold",
      type: "button",
      text: "Send Android Push",
      onClick: () => openPushBroadcastModal(ctx)
    });

    container.appendChild(
      renderModuleHeader(
        "Growth, Alerts & Revenue Hub",
        "Monthly revenue summary, 1-click Excel exports, WhatsApp & email alert automation, Android push broadcasts, and discovery call scheduling.",
        headerAction
      )
    );

    // 1. Monthly Revenue Summary Panel
    const revCard = el("div", { className: "hub-panel" }, [
      el("div", { className: "hub-panel-head" }, [
        el("div", {}, [
          el("div", { className: "eyebrow", text: "Financial Snapshot" }),
          el("h3", { className: "serif hub-title", text: "Monthly Revenue Summary" })
        ]),
        el("div", { className: "hub-actions-row" }, [
          el("button", {
            className: "btn btn-gold btn-sm",
            type: "button",
            text: "Export Monthly Excel",
            onClick: () => exportMonthlyRevenueCsv(showToast)
          }),
          el("button", {
            className: "btn btn-outline btn-sm",
            type: "button",
            text: "Export Full Invoice Ledger",
            onClick: () => exportInvoicesLedgerCsv(showToast)
          })
        ])
      ]),
      el("div", { className: "hub-kpi-grid" }, [
        el("div", { className: "hub-kpi" }, [
          el("div", { className: "hub-kpi-label", text: "Total Billed" }),
          el("div", { className: "hub-kpi-val serif", text: formatInr(rev.totalBilled) }),
          el("div", { className: "hub-kpi-sub", text: rev.invoices.length + " saved invoices" })
        ]),
        el("div", { className: "hub-kpi" }, [
          el("div", { className: "hub-kpi-label", text: "Collected (Paid)" }),
          el("div", { className: "hub-kpi-val serif hub-emerald", text: formatInr(rev.totalCollected) }),
          el("div", { className: "hub-kpi-sub", text: "Received payments" })
        ]),
        el("div", { className: "hub-kpi" }, [
          el("div", { className: "hub-kpi-label", text: "Pending Balance" }),
          el("div", { className: "hub-kpi-val serif hub-gold", text: formatInr(rev.totalPending) }),
          el("div", { className: "hub-kpi-sub", text: "GST total: " + formatInr(rev.totalTax) })
        ]),
        el("div", { className: "hub-kpi" }, [
          el("div", { className: "hub-kpi-label", text: "Approved Quotes" }),
          el("div", { className: "hub-kpi-val serif", text: formatInr(rev.approvedQuotesValue) }),
          el("div", { className: "hub-kpi-sub", text: rev.approvedQuotesCount + " approved of " + rev.quotes.length })
        ])
      ])
    ]);

    if (rev.monthlyRows.length) {
      const tableWrap = el("div", { className: "hub-table-wrap" });
      const tbl = el("table", { className: "hub-table" }, [
        el("thead", {}, [
          el("tr", {}, [
            el("th", { text: "Month" }),
            el("th", { text: "Invoices" }),
            el("th", { text: "Billed" }),
            el("th", { text: "Collected" }),
            el("th", { text: "Pending" })
          ])
        ]),
        el(
          "tbody",
          {},
          rev.monthlyRows.map((m) =>
            el("tr", {}, [
              el("td", { text: m.month }),
              el("td", { text: m.paidCount + " paid / " + m.count }),
              el("td", { text: formatInr(m.billed) }),
              el("td", { className: "hub-emerald", text: formatInr(m.collected) }),
              el("td", { className: "hub-gold", text: formatInr(m.pending) })
            ])
          )
        )
      ]);
      tableWrap.appendChild(tbl);
      revCard.appendChild(tableWrap);
    } else {
      revCard.appendChild(
        el("div", { className: "hub-empty-inline" }, [
          el("span", { text: "No invoices saved on this device yet. Create an invoice in Client Invoices (PDF) and it will automatically calculate here." }),
          el("button", { className: "btn btn-outline btn-sm", type: "button", text: "Open Invoices", onClick: () => setModule("invoices") })
        ])
      );
    }
    container.appendChild(revCard);

    // 2. One-Click Excel / CSV Export Center
    const d = state.data || {};
    container.appendChild(
      el("div", { className: "hub-panel" }, [
        el("div", { className: "hub-panel-head" }, [
          el("div", {}, [
            el("div", { className: "eyebrow", text: "CA & Client Reporting" }),
            el("h3", { className: "serif hub-title", text: "1-Click Excel / CSV Export Center" })
          ])
        ]),
        el("div", { className: "hub-export-grid" }, [
          el("button", {
            className: "btn btn-outline",
            type: "button",
            text: "Export Enquiries (" + (d.enquiries || []).length + ")",
            onClick: () => exportEnquiriesCsv(d.enquiries, showToast)
          }),
          el("button", {
            className: "btn btn-outline",
            type: "button",
            text: "Export Applications (" + (d.applications || []).length + ")",
            onClick: () => exportApplicationsCsv(d.applications, showToast)
          }),
          el("button", {
            className: "btn btn-outline",
            type: "button",
            text: "Export Candidates (" + (d.candidates || []).length + ")",
            onClick: () => exportCandidatesCsv(d.candidates, showToast)
          }),
          el("button", {
            className: "btn btn-outline",
            type: "button",
            text: "Export Vacancies (" + (d.vacancies || []).length + ")",
            onClick: () => exportVacanciesCsv(d.vacancies, showToast)
          }),
          el("button", {
            className: "btn btn-gold",
            type: "button",
            text: "Export Monthly Revenue",
            onClick: () => exportMonthlyRevenueCsv(showToast)
          }),
          el("button", {
            className: "btn btn-outline",
            type: "button",
            text: "Schedule Discovery Call",
            onClick: () => openDiscoveryCallModal(null, ctx)
          })
        ])
      ])
    );

    // 3. Automatic Email Alerts & Android Push Broadcast Configuration
    const fAdminEmail = el("input", { type: "email", value: prefs.adminEmail, placeholder: "info@milahospitalityconsultant.in" });
    const fWaNum = el("input", { value: prefs.whatsappNumber, placeholder: "+916363262421" });
    const fMeetMode = el("input", { value: prefs.defaultMeetingMode, placeholder: "Google Meet / Phone Call" });
    const fAutoPush = el("input", { type: "checkbox", checked: prefs.autoPushOnVacancy });
    const fAutoEmail = el("input", { type: "checkbox", checked: prefs.autoEmailOnStatusChange });

    container.appendChild(
      el("div", { className: "hub-panel" }, [
        el("div", { className: "hub-panel-head" }, [
          el("div", {}, [
            el("div", { className: "eyebrow", text: "Automation & Messaging" }),
            el("h3", { className: "serif hub-title", text: "Automatic Email Alerts & Android Push" })
          ]),
          pill("info@milahospitalityconsultant.in", "emerald")
        ]),
        el("div", { className: "hub-grid-2" }, [
          ctx.buildFormField("Admin Alert Email Address", fAdminEmail),
          ctx.buildFormField("MILA WhatsApp Business Number", fWaNum)
        ]),
        ctx.buildFormField("Default Discovery Call Mode / Link", fMeetMode),
        el("label", { className: "checkbox-row" }, [fAutoPush, "Auto-trigger Android Push & In-App Alerts when a new Job Vacancy is published"]),
        el("label", { className: "checkbox-row" }, [fAutoEmail, "Auto-trigger Email & In-App Alert when a candidate's Hiring Stage changes"]),
        el("div", { className: "hub-actions-row", style: "margin-top:14px;" }, [
          el("button", {
            className: "btn btn-gold",
            type: "button",
            text: "Save Alert Settings",
            onClick: () => {
              saveAlertPrefs({
                adminEmail: fAdminEmail.value,
                whatsappNumber: fWaNum.value,
                defaultMeetingMode: fMeetMode.value,
                autoPushOnVacancy: fAutoPush.checked,
                autoEmailOnStatusChange: fAutoEmail.checked
              });
              showToast("Alert & automation preferences saved.");
            }
          }),
          el("button", {
            className: "btn btn-outline",
            type: "button",
            text: "Send Android Push Broadcast",
            onClick: () => openPushBroadcastModal(ctx)
          }),
          el("button", {
            className: "btn btn-ghost",
            type: "button",
            text: "Open Firebase Messaging",
            onClick: () => window.open(FIREBASE_MESSAGING_URL, "_blank", "noopener,noreferrer")
          })
        ])
      ])
    );
  }

  window.MilaAdminIntegrations = {
    loadAlertPrefs,
    saveAlertPrefs,
    openWhatsApp,
    openEmailDraft,
    buildEnquiryWhatsAppMessage,
    buildEnquiryEmail,
    buildApplicationWhatsAppMessage,
    buildCandidateWhatsAppMessage,
    exportEnquiriesCsv,
    exportApplicationsCsv,
    exportCandidatesCsv,
    exportVacanciesCsv,
    exportMonthlyRevenueCsv,
    exportInvoicesLedgerCsv,
    openDiscoveryCallModal,
    openPushBroadcastModal,
    dispatchVacancyPushAlert,
    triggerAutoStatusNotification,
    renderGrowthHub
  };
})();
