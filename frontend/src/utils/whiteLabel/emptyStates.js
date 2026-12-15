// What the white label pages say when there is nothing to show yet, and the small rules around it. Plain functions,
// tested in emptyStates.test.mjs. Each state: { icon, title, text, button? } where button is { label, to } and `to` is
// a path under the page's base ("visit/new").
export const EMPTY_STATES = {
  homeVisits: { icon: "note", title: "No visits yet", text: "Your visits will show here after you book your first one." },
  visits: {
    icon: "vid",
    title: "No visits yet",
    text: "When you book a visit, you can follow it here, from request to doctor to documents.",
    button: { label: "Start a virtual visit", to: "visit/new" },
  },
  notes: { icon: "note", title: "No visit notes yet", text: "After your visit, your doctor's signed note appears here." },
  files: { icon: "clip", title: "No files yet", text: "Files shared during a video call appear here." },
};

// A new visitor: the visits list has loaded without an error and is empty. Then Home shows the welcome card.
export const isNewVisitor = ({ items, loading, error }) => !loading && !error && Array.isArray(items) && items.length === 0;

// The number on the bell: nothing at 0, "9+" above 9.
export const bellBadge = (unread) => {
  const n = Number(unread) || 0;
  if (n <= 0) return "";
  return n > 9 ? "9+" : String(n);
};

export const NO_NOTIFICATIONS = "No notifications yet. We will tell you here when your visit is confirmed.";
