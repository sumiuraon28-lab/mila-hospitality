(() => {
  "use strict";

  const ALLOWED_KEYS = [
    "mila_invoice_business_v1",
    "mila_invoice_records_v1",
    "mila_quotation_records_v1",
    "mila_invoice_clients_v1",
    "mila_invoice_seq_v1",
    "mila_quotation_seq_v1",
    "mila_terms_records_v1",
    "mila_terms_seq_v1",
    "mila_invoice_active_draft_v1",
    "mila_quotation_active_draft_v1",
    "mila_terms_active_draft_v1"
  ];

  const ARRAY_MERGE_KEYS = new Set([
    "mila_invoice_records_v1",
    "mila_quotation_records_v1",
    "mila_terms_records_v1",
    "mila_invoice_clients_v1"
  ]);

  const COUNTER_KEYS = new Set([
    "mila_invoice_seq_v1",
    "mila_quotation_seq_v1",
    "mila_terms_seq_v1"
  ]);

  const MIGRATION_SQL = `-- MILA Hospitality Consultant — Admin Billing Cloud Vault
CREATE TABLE IF NOT EXISTS public.admin_billing_vault (
  storage_key text PRIMARY KEY CHECK (
    storage_key IN (
      'mila_invoice_business_v1',
      'mila_invoice_records_v1',
      'mila_quotation_records_v1',
      'mila_invoice_clients_v1',
      'mila_invoice_seq_v1',
      'mila_quotation_seq_v1',
      'mila_terms_records_v1',
      'mila_terms_seq_v1',
      'mila_invoice_active_draft_v1',
      'mila_quotation_active_draft_v1',
      'mila_terms_active_draft_v1'
    )
  ),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_billing_vault_updated_at
  ON public.admin_billing_vault (updated_at DESC);

ALTER TABLE public.admin_billing_vault ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.admin_billing_vault FROM PUBLIC;
REVOKE ALL ON public.admin_billing_vault FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_billing_vault TO authenticated;

DROP POLICY IF EXISTS admin_billing_vault_select ON public.admin_billing_vault;
CREATE POLICY admin_billing_vault_select
  ON public.admin_billing_vault FOR SELECT TO authenticated
  USING (public.is_admin_with_role(ARRAY['SUPER_ADMIN', 'CONSULTANT', 'REPORTING_ADMIN']));

DROP POLICY IF EXISTS admin_billing_vault_insert ON public.admin_billing_vault;
CREATE POLICY admin_billing_vault_insert
  ON public.admin_billing_vault FOR INSERT TO authenticated
  WITH CHECK (public.is_admin_with_role(ARRAY['SUPER_ADMIN', 'CONSULTANT']));

DROP POLICY IF EXISTS admin_billing_vault_update ON public.admin_billing_vault;
CREATE POLICY admin_billing_vault_update
  ON public.admin_billing_vault FOR UPDATE TO authenticated
  USING (public.is_admin_with_role(ARRAY['SUPER_ADMIN', 'CONSULTANT']))
  WITH CHECK (public.is_admin_with_role(ARRAY['SUPER_ADMIN', 'CONSULTANT']));

DROP POLICY IF EXISTS admin_billing_vault_delete ON public.admin_billing_vault;
CREATE POLICY admin_billing_vault_delete
  ON public.admin_billing_vault FOR DELETE TO authenticated
  USING (public.is_admin_with_role(ARRAY['SUPER_ADMIN']));`;

  const syncState = {
    apiFetch: null,
    admin: null,
    showToast: null,
    onCloudUpdated: null,
    status: "idle", // idle | syncing | synced | setup_required | error
    lastSyncedAt: null,
    lastError: "",
    timers: Object.create(null)
  };

  function readLocal(key) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function writeLocalOnly(key, val) {
    try {
      window.localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // ignore storage quota errors
    }
  }

  function recordTimestamp(rec) {
    if (!rec || typeof rec !== "object") return 0;
    const raw = rec.updatedAt || rec.savedAt || rec.createdAt || rec.date || 0;
    if (typeof raw === "number") return raw;
    const t = new Date(raw).getTime();
    return Number.isNaN(t) ? 0 : t;
  }

  function recordKey(rec, fallbackIdx) {
    if (!rec || typeof rec !== "object") return "idx_" + fallbackIdx;
    return String(
      rec.id ||
        rec.invoiceNumber ||
        rec.quotationNumber ||
        rec.docNumber ||
        rec.email ||
        rec.phone ||
        rec.name ||
        "idx_" + fallbackIdx
    );
  }

  function mergeRecordArrays(localArr, cloudArr) {
    const map = new Map();
    (Array.isArray(cloudArr) ? cloudArr : []).forEach((item, idx) => {
      map.set(recordKey(item, idx), item);
    });
    (Array.isArray(localArr) ? localArr : []).forEach((item, idx) => {
      const k = recordKey(item, idx);
      const existing = map.get(k);
      if (!existing || recordTimestamp(item) >= recordTimestamp(existing)) {
        map.set(k, item);
      }
    });
    return Array.from(map.values()).sort((a, b) => recordTimestamp(b) - recordTimestamp(a));
  }

  function canWriteCloud() {
    return Boolean(
      syncState.apiFetch &&
        syncState.admin &&
        ["SUPER_ADMIN", "CONSULTANT"].includes(syncState.admin.role)
    );
  }

  function isMissingTableError(err) {
    const msg = String((err && err.message) || err || "").toLowerCase();
    return (
      msg.includes("admin_billing_vault") ||
      msg.includes("404") ||
      msg.includes("pgrst205") ||
      msg.includes("relation") ||
      msg.includes("does not exist") ||
      msg.includes("schema cache")
    );
  }

  function configure(opts) {
    if (!opts) return;
    if (typeof opts.apiFetch === "function") syncState.apiFetch = opts.apiFetch;
    if (opts.admin !== undefined) syncState.admin = opts.admin;
    if (typeof opts.showToast === "function") syncState.showToast = opts.showToast;
    if (typeof opts.onCloudUpdated === "function") syncState.onCloudUpdated = opts.onCloudUpdated;
  }

  async function upsertRowNow(key, value) {
    if (!canWriteCloud() || !ALLOWED_KEYS.includes(key)) return false;
    try {
      await syncState.apiFetch("/rest/v1/admin_billing_vault?on_conflict=storage_key", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=minimal"
        },
        body: JSON.stringify({
          storage_key: key,
          payload: value !== undefined && value !== null ? value : {},
          updated_by: syncState.admin && syncState.admin.userId ? syncState.admin.userId : null,
          updated_at: new Date().toISOString()
        })
      });
      syncState.status = "synced";
      syncState.lastSyncedAt = new Date().toISOString();
      syncState.lastError = "";
      return true;
    } catch (err) {
      if (isMissingTableError(err)) {
        syncState.status = "setup_required";
      } else {
        syncState.status = "error";
        syncState.lastError = (err && err.message) || "Cloud sync failed";
      }
      return false;
    }
  }

  function pushKey(key, value) {
    if (!ALLOWED_KEYS.includes(key)) return;
    if (!canWriteCloud()) return;
    if (syncState.status === "setup_required") return;
    if (syncState.timers[key]) {
      clearTimeout(syncState.timers[key]);
    }
    syncState.timers[key] = setTimeout(() => {
      delete syncState.timers[key];
      upsertRowNow(key, value);
    }, 450);
  }

  async function pullAllFromCloud(options) {
    if (!syncState.apiFetch || !syncState.admin) return { ok: false, status: "idle" };
    syncState.status = "syncing";
    try {
      const rows = await syncState.apiFetch(
        "/rest/v1/admin_billing_vault?select=storage_key,payload,updated_at"
      );
      const cloudMap = new Map();
      (Array.isArray(rows) ? rows : []).forEach((r) => {
        if (r && r.storage_key) cloudMap.set(r.storage_key, r.payload);
      });

      const toPushBack = [];
      let localChanged = false;

      ALLOWED_KEYS.forEach((key) => {
        const localVal = readLocal(key);
        const hasCloud = cloudMap.has(key);
        const cloudVal = cloudMap.get(key);

        if (ARRAY_MERGE_KEYS.has(key)) {
          const merged = mergeRecordArrays(localVal, cloudVal);
          const localStr = JSON.stringify(localVal || []);
          const cloudStr = JSON.stringify(cloudVal || []);
          const mergedStr = JSON.stringify(merged);
          if (mergedStr !== localStr) {
            writeLocalOnly(key, merged);
            localChanged = true;
          }
          if (merged.length > 0 && (!hasCloud || mergedStr !== cloudStr)) {
            toPushBack.push({ key, value: merged });
          }
        } else if (COUNTER_KEYS.has(key)) {
          const localNum = Number(localVal) || 0;
          const cloudNum = Number(cloudVal) || 0;
          const best = Math.max(localNum, cloudNum);
          if (best > 0 && best !== localNum) {
            writeLocalOnly(key, best);
            localChanged = true;
          }
          if (best > 0 && (!hasCloud || best !== cloudNum)) {
            toPushBack.push({ key, value: best });
          }
        } else if (hasCloud && cloudVal && Object.keys(cloudVal).length > 0) {
          if (!localVal || key === "mila_invoice_business_v1") {
            const nextVal =
              key === "mila_invoice_business_v1" && localVal && typeof localVal === "object"
                ? Object.assign({}, localVal, cloudVal)
                : cloudVal;
            if (JSON.stringify(nextVal) !== JSON.stringify(localVal)) {
              writeLocalOnly(key, nextVal);
              localChanged = true;
            }
          }
        } else if (localVal !== null && localVal !== undefined) {
          toPushBack.push({ key, value: localVal });
        }
      });

      if (canWriteCloud() && toPushBack.length > 0) {
        await Promise.all(toPushBack.map((entry) => upsertRowNow(entry.key, entry.value)));
      }

      syncState.status = "synced";
      syncState.lastSyncedAt = new Date().toISOString();
      syncState.lastError = "";

      if (localChanged && typeof syncState.onCloudUpdated === "function") {
        syncState.onCloudUpdated();
      }
      if (options && options.notify && typeof syncState.showToast === "function") {
        syncState.showToast("Invoices, Quotations & Terms synced with Supabase Cloud.");
      }
      return { ok: true, status: "synced", localChanged };
    } catch (err) {
      if (isMissingTableError(err)) {
        syncState.status = "setup_required";
        syncState.lastError = "Run the 1-time Billing Cloud Vault SQL in Supabase SQL Editor.";
      } else {
        syncState.status = "error";
        syncState.lastError = (err && err.message) || "Unable to reach Supabase Billing Vault.";
      }
      if (options && options.notify && typeof syncState.showToast === "function") {
        syncState.showToast(syncState.lastError);
      }
      return { ok: false, status: syncState.status, error: syncState.lastError };
    }
  }

  async function copyMigrationSql() {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(MIGRATION_SQL);
      } else {
        const ta = document.createElement("textarea");
        ta.value = MIGRATION_SQL;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      if (typeof syncState.showToast === "function") {
        syncState.showToast("Cloud Sync SQL copied! Paste & Run in Supabase SQL Editor, then tap Verify.");
      }
    } catch {
      if (typeof syncState.showToast === "function") {
        syncState.showToast("Open supabase/migrations/20261204_billing_cloud_vault.sql and run in Supabase SQL Editor.");
      }
    }
  }

  function formatTime(iso) {
    if (!iso) return "Just now";
    try {
      return new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    } catch {
      return "Just now";
    }
  }

  function renderCloudStatusBanner(container, el, opts) {
    if (!container || typeof el !== "function") return;
    const onRefreshView = opts && typeof opts.onRefreshView === "function" ? opts.onRefreshView : null;
    const isSynced = syncState.status === "synced";
    const needsSetup = syncState.status === "setup_required";

    const badgeText = isSynced
      ? "Supabase Cloud Sync Active"
      : needsSetup
      ? "1-Step Cloud Setup Needed"
      : syncState.status === "syncing"
      ? "Syncing Cloud Vault..."
      : "Local Backup Active";

    const badgeCls = isSynced ? "pill pill-emerald" : "pill pill-gold";

    const subCopy = isSynced
      ? "Your invoices, quotations, terms PDFs, client directory, and branding sync automatically across phone, laptop, and tablet. Last synced " +
        formatTime(syncState.lastSyncedAt) +
        "."
      : needsSetup
      ? "Records are currently saved safely on this device. Run the 1-time SQL in Supabase SQL Editor to enable automatic cross-device cloud sync."
      : syncState.lastError ||
        "Tap Sync Now to verify your Supabase Billing Cloud Vault connection.";

    const actions = [];
    if (needsSetup) {
      actions.push(
        el("button", {
          type: "button",
          className: "btn btn-gold btn-sm",
          text: "Copy Cloud Sync SQL",
          onClick: () => copyMigrationSql()
        })
      );
      actions.push(
        el("button", {
          type: "button",
          className: "btn btn-outline btn-sm",
          text: "Verify Cloud Sync",
          onClick: async () => {
            await pullAllFromCloud({ notify: true });
            if (onRefreshView) onRefreshView();
          }
        })
      );
    } else {
      actions.push(
        el("button", {
          type: "button",
          className: "btn btn-outline btn-sm",
          text: "Sync Now",
          onClick: async () => {
            await pullAllFromCloud({ notify: true });
            if (onRefreshView) onRefreshView();
          }
        })
      );
    }

    const banner = el(
      "div",
      { className: "cloud-sync-banner" + (isSynced ? " synced" : "") },
      [
        el("div", { className: "cloud-sync-copy" }, [
          el("div", { className: "cloud-sync-title" }, [
            el("span", { text: "MILA Billing Cloud Vault" }),
            el("span", { className: badgeCls, text: badgeText })
          ]),
          el("div", { className: "cloud-sync-sub", text: subCopy })
        ]),
        el("div", { className: "cloud-sync-actions" }, actions)
      ]
    );

    container.appendChild(banner);
  }

  window.MilaBillingCloudSync = {
    ALLOWED_KEYS,
    MIGRATION_SQL,
    configure,
    pullAllFromCloud,
    pushKey,
    copyMigrationSql,
    renderCloudStatusBanner,
    getStatus: () => ({
      status: syncState.status,
      lastSyncedAt: syncState.lastSyncedAt,
      lastError: syncState.lastError
    })
  };
})();
