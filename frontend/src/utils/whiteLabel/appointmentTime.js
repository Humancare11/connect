// How the white label pages show an appointment's date and time: "10:30 AM", in the patient's own timezone.
const validZone = (tz) => {
  if (!tz || typeof tz !== "string") return undefined;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return undefined;
  }
};

// "10:30" or "14:05" -> "10:30 AM" / "2:05 PM". Returns the input when it is not a 24-hour time.
export function to12Hour(text) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(text || "").trim());
  if (!m) return String(text || "");
  const h = Number(m[1]);
  if (h > 23 || Number(m[2]) > 59) return String(text);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

// { date: "12 Dec 2026", time: "10:30 AM" }. Uses the exact instant when the server sent it, else the stored strings.
export function formatWhen({ startsAt, timezone, date, time } = {}) {
  const d = startsAt ? new Date(startsAt) : null;
  if (d && !Number.isNaN(d.getTime())) {
    const timeZone = validZone(timezone); // undefined = the viewer's own zone
    return {
      date: new Intl.DateTimeFormat("en-GB", { timeZone, day: "numeric", month: "short", year: "numeric" }).format(d),
      time: new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit", hour12: true }).format(d).replace(/\u202f/g, " "),
    };
  }
  return { date: date || "", time: to12Hour(time) };
}
