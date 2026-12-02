// Moved unchanged from pages/VideoCall.jsx (Phase 2, move only). Draft storage of the in-call prescription modal.
// A network blip or an accidental modal close mid-call previously lost
// whatever the doctor had already typed, with no way to recover it — the
// modal's fields always started blank on every open. Persist an in-progress
// draft to sessionStorage, keyed per appointment, so reopening the modal
// (or retrying after a failed save) restores exactly what was there.
export const RX_DRAFT_PREFIX = "hc-vc-rx-draft-";

export const MAX_RX_DRAFTS = 20;

// Safety net for a long-lived tab where the doctor opens (and abandons) the
// prescription modal for many different appointments without saving —
// caps how many stale drafts can accumulate in sessionStorage. Keeps
// `keepKey` (the draft currently being written) untouched.
export function pruneOldPrescriptionDrafts(keepKey) {
  try {
    const entries = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (!key || !key.startsWith(RX_DRAFT_PREFIX) || key === keepKey) continue;
      let savedAt = 0;
      try {
        savedAt = JSON.parse(sessionStorage.getItem(key) || "null")?._savedAt || 0;
      } catch {
        // Corrupt entry — treat as oldest so it's pruned first.
      }
      entries.push({ key, savedAt });
    }
    if (entries.length < MAX_RX_DRAFTS) return;
    entries.sort((a, b) => a.savedAt - b.savedAt);
    entries
      .slice(0, entries.length - MAX_RX_DRAFTS + 1)
      .forEach((entry) => sessionStorage.removeItem(entry.key));
  } catch {
    // Storage unavailable — nothing to prune.
  }
}

export function loadPrescriptionDraft(appointmentId) {
  try {
    const key = `${RX_DRAFT_PREFIX}${appointmentId}`;
    pruneOldPrescriptionDrafts(key);
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
