// Offer collision (VITE_RTC_GLARE_FIX, off unless set). Both sides offer when
// they add their tracks. If the doctor's offer arrives while the patient (the
// polite side) is still making theirs, it is stashed; the doctor ignores the
// patient's, so neither is answered until the 8s offer timeout. With the fix
// the patient drops their own offer and answers the stashed one at once.
export const glareFixEnabled = (value) => /^(1|true|on|yes)$/i.test(String(value ?? "").trim());

// `takeStash` returns (and clears) a waiting remote offer, or null; pass one
// that always returns null on the initiator or with the fix off.
// Result: { outcome: "send" } send our offer; { outcome: "raced" } the state
// moved on; { outcome: "yield", stashed } answer `stashed` instead.
export async function makeLocalOffer({ pc, options, takeStash, rollback, restash }) {
  const offer = await pc.createOffer(options);
  if (pc.signalingState !== "stable") return { outcome: "raced" };
  const early = takeStash();
  if (early) return { outcome: "yield", stashed: early };
  await pc.setLocalDescription(offer);
  const late = takeStash();
  if (!late) return { outcome: "send" };
  if (await rollback(pc)) return { outcome: "yield", stashed: late };
  // Cannot roll back: behave as before (send ours, answer theirs later).
  restash(late);
  return { outcome: "send" };
}
