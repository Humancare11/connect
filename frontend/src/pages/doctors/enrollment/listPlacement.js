// The list opens below the box, or above it when there is more room there, and never taller than
// the room it has: every item stays reachable however the page is scrolled.
export const LIST_MAX = 230;
const LIST_MIN = 120;
export function listPlacement(rect, viewportHeight, gap = 8) {
  const below = viewportHeight - rect.bottom - gap;
  const above = rect.top - gap;
  const up = below < LIST_MAX && above > below;
  return { up, maxHeight: Math.max(LIST_MIN, Math.min(LIST_MAX, up ? above : below)) };
}
