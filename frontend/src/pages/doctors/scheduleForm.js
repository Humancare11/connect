import { SCHEDULE_DAYS, cleanSchedule } from "./enrollment/fieldRules.js";

// The stored weekly schedule as an edit form needs it: all seven days, each with at least one time block.
export const editableSchedule = (stored) => {
  const saved = cleanSchedule(stored) || {};
  return Object.fromEntries(SCHEDULE_DAYS.map((day) => [day, {
    enabled: saved[day]?.enabled === true,
    blocks: saved[day]?.blocks.length ? saved[day].blocks : [{ start: "09:00", end: "17:00" }],
  }]));
};
