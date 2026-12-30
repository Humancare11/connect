// How many messages of a case somebody has seen: one number per account and case, only in this browser.
const key = (me, c) => `hp-seen-${me.id}-${c.id}`;
export const readSeen = (me, c) => { try { return Number(localStorage.getItem(key(me, c))) || 0; } catch { return 0; } };
export const keepSeen = (me, c, n) => { try { localStorage.setItem(key(me, c), String(n)); } catch { /* only for this visit */ } };

export const fromOthers = (list, side) => list.filter((m) => m.side !== side).length;
// New messages from the other side. Who answered has seen everything above the answer, also in another browser.
export function countNew(list, side, name, seen) {
  const mine = list.findLastIndex((m) => m.side === side && m.who === name);
  return Math.max(0, fromOthers(list, side) - Math.max(seen, fromOthers(list.slice(0, mine + 1), side)));
}
// Our team asked something ("I need an answer") and the partner has not written since. The same rule as on the server.
export const openQuestion = (c) => { const last = c.messages.at(-1); return Boolean(last && last.side === 'team' && last.ask); };
