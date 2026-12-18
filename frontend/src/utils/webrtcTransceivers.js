// Runs between setRemoteDescription(offer) and createAnswer(): makes sure a
// local track we hold is actually SENT in the answer. After an offer collision
// (rollback of our own offer, then answering theirs) the transceivers the
// offer matched can be recvonly/inactive even though we have live local
// tracks, so the answer comes out recvonly and the peer receives nothing.
// Real call logic — `log` is only a diagnostic callback (label, data).
export async function ensureLocalTracksSentInAnswer(pc, localStream, log = () => {}) {
  try {
    const transceivers = pc.getTransceivers();
    log(
      "answer:transceivers_before_createAnswer",
      transceivers.map((t) => ({
        mid: t.mid,
        direction: t.direction,
        currentDirection: t.currentDirection,
        receiverKind: t.receiver?.track?.kind ?? null,
        senderTrackKind: t.sender?.track?.kind ?? null,
        senderTrackState: t.sender?.track?.readyState ?? null,
      })),
    );

    const liveLocalTracks = (localStream?.getTracks() || []).filter((t) => t.readyState === "live");
    // A section with no mid is not in the offer being answered (a placeholder added with addTransceiver), so a track
    // on it is not sent and still counts as spare. Seen when a doctor allows the camera before the first offer.
    const unsent = transceivers.filter((t) => t.mid === null);
    const attached = new Set(transceivers.filter((t) => t.mid !== null).map((t) => t.sender?.track).filter(Boolean));

    for (const t of transceivers) {
      if (t.currentDirection === "stopped") continue;
      if (t.direction !== "recvonly" && t.direction !== "inactive") continue;

      const senderTrack = t.sender?.track;
      if (senderTrack) {
        if (senderTrack.readyState === "live") {
          const was = t.direction;
          t.direction = "sendrecv";
          log("answer:transceiver_forced_sendrecv", { mid: t.mid, was, kind: senderTrack.kind });
        }
        continue;
      }

      // No sender track: adopt a live local track of the same kind that no
      // sender is carrying yet.
      const kind = t.receiver?.track?.kind;
      const spare = liveLocalTracks.find((tr) => tr.kind === kind && !attached.has(tr));
      if (!spare) continue;
      try {
        await t.sender.replaceTrack(spare);
        attached.add(spare);
        // Take it off the placeholder, so a later camera or mic change finds the sender that is really sending.
        for (const p of unsent) if (p !== t && p.sender?.track === spare) await p.sender.replaceTrack(null);
        const was = t.direction;
        t.direction = "sendrecv";
        log("answer:transceiver_attached_spare_track", { mid: t.mid, was, kind });
      } catch (err) {
        log("answer:transceiver_attach_failed", { mid: t.mid, kind, message: err?.message });
      }
    }
    retirePlaceholders(transceivers, log);
  } catch (err) {
    log("answer:ensureLocalTracksSent_ERROR", { message: err?.message });
  }
}

// A placeholder for a missing camera or microphone is not used by the offer being answered:
// the offer brought its own section. Left as send + receive it is offered later as a second,
// empty one, and the other screen switches to it (black picture). Mark it inactive (nothing
// is shown for it) and answer the real section as send + receive, so allowing the device
// later only needs replaceTrack. Not stop(): a stopped section that was never negotiated
// makes the browser ask to renegotiate again and again (seen in Firefox and Chromium).
function retirePlaceholders(transceivers, log) {
  const kindOf = (t) => t.receiver?.track?.kind;
  for (const p of transceivers) {
    if (p.mid !== null || p.sender?.track || p.direction === "stopped" || p.direction === "inactive") continue;
    const real = transceivers.find((t) => t.mid !== null && t.currentDirection !== "stopped" && kindOf(t) === kindOf(p));
    if (!real) continue;
    try {
      if (p.direction === "sendrecv" && real.direction === "recvonly") real.direction = "sendrecv";
      p.direction = "inactive";
      log("answer:placeholder_retired", { kind: kindOf(p), mid: real.mid });
    } catch (err) {
      log("answer:placeholder_retire_failed", { kind: kindOf(p), message: err?.message });
    }
  }
}
