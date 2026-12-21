// Appointment call: late signaling from a connection that has already been
// replaced must not cause another rebuild (VITE_RTC_STALE_SIGNAL_GUARD, off
// unless set). Production case (appointment dbba13): after a Retry the doctor's
// answer to the patient's OLD offer reached the patient's NEW connection, was
// treated as "orphaned", and 4 s later rebuilt the young connection again,
// which made the doctor rebuild again (fingerprint_changed): 6-7 rebuilds.

export function staleSignalGuardEnabled(value) {
  return /^(1|true|on|yes)$/i.test(String(value ?? "").trim());
}

// Remembers which connection (generation) sent each offer id.
export function createOfferLedger({ max = 64 } = {}) {
  const byId = new Map();
  return {
    note(offerId, generation) {
      if (!offerId) return;
      byId.set(offerId, generation);
      while (byId.size > max) byId.delete(byId.keys().next().value);
    },
    // True only for an offer id we know, sent by a connection that is not the current one.
    isRetired(offerId, currentGeneration) {
      if (!offerId || !byId.has(offerId)) return false;
      return byId.get(offerId) !== currentGeneration;
    },
    get size() {
      return byId.size;
    },
  };
}

// The 4 s "orphaned answer" recheck should not rebuild a connection that is
// still young or has never negotiated: the first-offer watch and the media
// watchdog already cover those.
export function skipOrphanRebuild({ now, pcCreatedAt, hasRemoteDescription, graceMs, recheckMs }) {
  if (!hasRemoteDescription) return "never_negotiated";
  if (pcCreatedAt && now - pcCreatedAt < graceMs + recheckMs) return "young_connection";
  return "";
}
