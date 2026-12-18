// What a PIN-room "direct-peer-joined" says about resuming. It used to say
// `true` always, so a first meeting was treated as a reconnect.
// RTC_FIRST_JOIN_FIX, off unless set.
const firstJoinFixEnabled = (value) => /^(1|true|on|yes)$/i.test(String(value ?? "").trim());

function createPeerResumeTracker({ startedAt = Date.now() } = {}) {
  const met = new Set(); // roomIds where both have been present in this process
  return {
    // `joinerResumed`: this session held the slot before. A room first joined
    // before this process started may hold a live call from before a restart.
    peerResumed({ roomId, joinerResumed, firstJoinedAt, enabled }) {
      const before =
        met.has(roomId) || Boolean(firstJoinedAt && new Date(firstJoinedAt).getTime() < startedAt);
      met.add(roomId);
      return !enabled || Boolean(joinerResumed) || before;
    },
    forget(roomId) {
      met.delete(roomId);
    },
  };
}

module.exports = { createPeerResumeTracker, firstJoinFixEnabled };
