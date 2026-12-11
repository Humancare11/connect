// The Need step's search over everything on the main site: specialties, categories and conditions (data/searchIndex.js,
// the same data the Categories, specialties and Conditions pages use). Plain functions, no React, so `node --test` can run
// them (careSearch.test.mjs). The data is passed in because the index is large and the page loads it only when needed.
import { careIcon } from "./visitFlow.js";

export const GROUP_LIMIT = 8;
const GROUPS = [
  ["specialties", "Specialties"],
  ["categories", "Categories"],
  ["conditions", "Conditions"],
];

const norm = (s) => String(s || "").toLowerCase();
const hit = (item, q) => norm(item.title).includes(q) || (item.keywords || []).some((k) => norm(k).includes(q));

// Picking a category sets the specialty to the first specialty listed under it, else the category's own name; picking a
// condition uses the condition's specialty, else its category's name. The admin can change it when assigning a doctor.
export function mappedSpecialty(item, data) {
  const category = (data.categories || []).find((c) => c.id === (item.type === "category" ? item.id : item.category));
  if (item.type === "specialty") return item.title;
  if (item.type === "category") {
    const first = (data.specialties || []).find((s) => s.category === item.id);
    return first ? first.title : item.title;
  }
  const own = (data.specialties || []).find((s) => s.id === item.specialty);
  return own ? own.title : category ? category.title : item.title;
}

// [{ key, label, items: [{ id, name, specialty, reason, desc, icon }], more }] for the groups that have a match.
// Ignores case and matches part of a word; an empty query gives no groups.
export function searchCare(data, query, limit = GROUP_LIMIT) {
  const q = norm(query).trim();
  if (!q || !data) return [];
  const categoryTitle = (id) => (data.categories || []).find((c) => c.id === id)?.title || "";
  return GROUPS.map(([key, label]) => {
    const found = (data[key] || []).filter((item) => hit(item, q));
    const items = found.slice(0, limit).map((item) => {
      const specialty = mappedSpecialty(item, data);
      return {
        id: `${item.type}:${item.id}`,
        name: item.title,
        specialty,
        // A specialty is the specialty itself; a category or condition names what the consultation is for.
        reason: item.type === "specialty" ? "" : item.title,
        desc: item.type === "specialty" ? categoryTitle(item.category) || "Specialty" : item.type === "condition" ? `${specialty}` : "Category",
        icon: careIcon(`${item.title} ${specialty}`),
      };
    });
    return { key, label, items, more: Math.max(0, found.length - items.length) };
  }).filter((g) => g.items.length > 0);
}
