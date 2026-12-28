// Live draft of the patient register form (Login.jsx → POST /api/auth/register-draft), so admins
// see a signup on Incomplete Profiles while it is being typed.
//
// - Only name, email, mobile, country, state and city are ever sent: the payload is built from
//   that explicit list, so the password (or anything else in the form) can never be included.
// - Nothing is sent until the email looks real.
// - Plain fetch / sendBeacon, NOT the shared api client: an anonymous visitor typing must not count
//   as session activity, attach a logged-in role's token, or trigger the refresh-and-retry flow.
// - Best-effort: every error is swallowed; the form never waits for, or depends on, a draft.

export const DRAFT_ID_KEY = "hc-register-draft-id";
export const DRAFT_FORM_KEY = "hc-register-draft-form";
export const DRAFT_FIELDS = ["name", "email", "mobile", "country", "state", "city"];
export const DRAFT_PATH = "/api/auth/register-draft";
export const RETRY_DELAYS = [2000, 4000, 8000, 16000, 30000];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Replaced by Vite at build time; undefined under Node (tests), where the base is "".
const API_BASE = (import.meta.env && import.meta.env.VITE_API_URL) || "";

export const draftUrl = (base = API_BASE) => `${String(base || "").replace(/\/+$/, "")}${DRAFT_PATH}`;

export function isDraftEmail(email) {
  const value = String(email || "").trim();
  return value.length <= 254 && EMAIL_RE.test(value);
}

// A random v4 UUID, from crypto.randomUUID when available, else from getRandomValues.
export function newDraftId(cryptoImpl = globalThis.crypto) {
  if (cryptoImpl && typeof cryptoImpl.randomUUID === "function") return cryptoImpl.randomUUID();
  const bytes = new Uint8Array(16);
  if (cryptoImpl && typeof cryptoImpl.getRandomValues === "function") cryptoImpl.getRandomValues(bytes);
  else for (let i = 0; i < 16; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// The browser's draft id: kept in localStorage so one browser = one record. When storage is
// unavailable (blocked, private mode), the id lives in memory for this page load only.
let memoryDraftId = "";

const safeStorage = (storage) => {
  if (storage !== undefined) return storage;
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
};

export function getDraftId({ storage, cryptoImpl } = {}) {
  const store = safeStorage(storage);
  try {
    const saved = store?.getItem(DRAFT_ID_KEY);
    if (saved && UUID_V4_RE.test(saved)) return saved;
  } catch {
    // storage unreadable: fall through to memory
  }
  if (!memoryDraftId) memoryDraftId = newDraftId(cryptoImpl);
  try {
    store?.setItem(DRAFT_ID_KEY, memoryDraftId);
  } catch {
    // storage unwritable: the in-memory id is used
  }
  return memoryDraftId;
}

// After the account is created: the next signup in this browser starts a new draft.
export function clearLocalDraft({ storage } = {}) {
  try {
    safeStorage(storage)?.removeItem(DRAFT_FORM_KEY);
  } catch {
    // ignore
  }
}

export function clearDraftId({ storage } = {}) {
  memoryDraftId = "";
  clearLocalDraft({ storage });
  try {
    safeStorage(storage)?.removeItem(DRAFT_ID_KEY);
  } catch {
    // ignore
  }
}

// Persist only non-sensitive registration fields locally so a page refresh restores the form
// without ever storing passwords, OTPs, tokens, or consent flags.
export function saveLocalDraft(form, { storage, cryptoImpl } = {}) {
  try {
    const store = safeStorage(storage);
    if (!store) return false;
    const fields = {};
    let hasValue = false;
    for (const key of DRAFT_FIELDS) {
      const value = typeof form?.[key] === "string" ? form[key].trim() : "";
      fields[key] = value;
      if (value) hasValue = true;
    }
    if (!hasValue) {
      store.removeItem(DRAFT_FORM_KEY);
      return false;
    }
    const draftId = getDraftId({ storage: store, cryptoImpl });
    store.setItem(DRAFT_FORM_KEY, JSON.stringify({ draftId, fields }));
    return true;
  } catch {
    return false;
  }
}

export function loadLocalDraft({ storage } = {}) {
  try {
    const store = safeStorage(storage);
    if (!store) return null;
    const raw = store.getItem(DRAFT_FORM_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const activeId = store.getItem(DRAFT_ID_KEY);
    if (parsed.draftId && activeId && parsed.draftId !== activeId) return null;
    const source = parsed.fields && typeof parsed.fields === "object" ? parsed.fields : {};
    const fields = {};
    let hasValue = false;
    for (const key of DRAFT_FIELDS) {
      if (typeof source[key] === "string") {
        fields[key] = source[key];
        if (source[key].trim()) hasValue = true;
      }
    }
    return hasValue ? fields : null;
  } catch {
    return null;
  }
}

// Exactly the draft fields, trimmed strings; anything else in `form` (password, consents) is dropped.
export function buildDraftPayload(form, draftId) {
  const payload = { draftId };
  for (const key of DRAFT_FIELDS) {
    const value = form?.[key];
    payload[key] = typeof value === "string" ? value.trim() : "";
  }
  return payload;
}

// What decides "nothing changed since the last save".
export const draftSignature = (payload) => JSON.stringify(DRAFT_FIELDS.map((key) => payload?.[key] ?? ""));

export function hasMeaningfulDraft(payload) {
  const email = String(payload?.email || "").trim();
  if (email) return isDraftEmail(email);
  return Boolean(String(payload?.name || "").trim() || String(payload?.mobile || "").trim());
}

export function shouldSendDraft(payload, lastSignature) {
  return hasMeaningfulDraft(payload) && draftSignature(payload) !== lastSignature;
}

export async function sendDraft(payload, { fetchImpl = globalThis.fetch, base } = {}) {
  try {
    if (typeof fetchImpl !== "function") return false;
    const res = await fetchImpl(draftUrl(base), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      credentials: "omit",
      keepalive: true,
    });
    return Boolean(res && res.ok);
  } catch {
    return false;
  }
}

// The autosave behind the register form. update(form) on every change restarts the debounce;
// flush() sends the pending change now (a field lost focus, the register view closed, the form
// unmounted on in-app navigation); flush({ beacon: true }) on pagehide; cancel() drops it ("Send
// OTP" is saving everything anyway); reset() after the account is created. A change is sent only
// when the email looks real and something differs from the last save.
export function createRegisterDraftAutosave({
  delayMs = 1500,
  retryDelays = RETRY_DELAYS,
  getId = () => getDraftId(),
  send = (payload) => sendDraft(payload),
  beacon = (payload) => sendDraftBeacon(payload),
  setTimeoutImpl = (fn, ms) => setTimeout(fn, ms),
  clearTimeoutImpl = (id) => clearTimeout(id),
} = {}) {
  let timer = null;
  let retryTimer = null;
  let pendingForm = null;
  let lastSignature = "";
  let inFlight = false;
  let failures = 0;

  const stopTimer = () => {
    if (timer !== null) clearTimeoutImpl(timer);
    timer = null;
  };

  const stopRetry = () => {
    if (retryTimer !== null) clearTimeoutImpl(retryTimer);
    retryTimer = null;
  };

  const flush = ({ beacon: viaBeacon = false } = {}) => {
    stopTimer();
    if (viaBeacon) {
      const form = pendingForm;
      pendingForm = null;
      if (!form) return false;
      const payload = buildDraftPayload(form, getId());
      if (!shouldSendDraft(payload, lastSignature)) return false;
      lastSignature = draftSignature(payload);
      beacon(payload);
      return true;
    }

    if (inFlight) return false;
    const form = pendingForm;
    if (!form) return false;

    const payload = buildDraftPayload(form, getId());
    if (!shouldSendDraft(payload, lastSignature)) {
      pendingForm = null;
      return false;
    }

    stopRetry();
    pendingForm = null;
    const sentSig = draftSignature(payload);
    inFlight = true;

    // send() starts right away, not a tick later: flush() also runs while the page is being left.
    new Promise((resolve) => resolve(send(payload)))
      .then((ok) => {
        if (ok) {
          lastSignature = sentSig;
          failures = 0;
        } else {
          if (!pendingForm) pendingForm = form;
          const delay = retryDelays[Math.min(failures, retryDelays.length - 1)];
          failures += 1;
          retryTimer = setTimeoutImpl(() => {
            retryTimer = null;
            flush();
          }, delay);
        }
      })
      .catch(() => {
        if (!pendingForm) pendingForm = form;
        const delay = retryDelays[Math.min(failures, retryDelays.length - 1)];
        failures += 1;
        retryTimer = setTimeoutImpl(() => {
          retryTimer = null;
          flush();
        }, delay);
      })
      .finally(() => {
        inFlight = false;
        if (pendingForm && retryTimer === null) flush();
      });

    return true;
  };

  return {
    update(form) {
      pendingForm = form;
      stopTimer();
      stopRetry();
      timer = setTimeoutImpl(() => {
        timer = null;
        flush();
      }, delayMs);
    },
    flush,
    retry() {
      stopRetry();
      if (pendingForm) flush();
    },
    cancel() {
      stopTimer();
      stopRetry();
      pendingForm = null;
    },
    reset() {
      stopTimer();
      stopRetry();
      pendingForm = null;
      lastSignature = "";
      failures = 0;
    },
    hasPending: () => pendingForm !== null,
    isInFlight: () => inFlight,
  };
}

// On pagehide: sendBeacon survives the page closing. The Blob MUST be application/json, or the
// server's express.json() leaves the body unparsed and nothing is saved.
export function sendDraftBeacon(payload, { navigatorImpl = globalThis.navigator, fetchImpl = globalThis.fetch, base } = {}) {
  try {
    const body = JSON.stringify(payload);
    if (navigatorImpl && typeof navigatorImpl.sendBeacon === "function") {
      const queued = navigatorImpl.sendBeacon(draftUrl(base), new Blob([body], { type: "application/json" }));
      if (queued) return true;
    }
    void sendDraft(payload, { fetchImpl, base });
    return false;
  } catch {
    return false;
  }
}
