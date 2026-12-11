// The partner's three brand colours as the design's CSS variables: --b (main), --bd (dark) and --bs (soft), plus the
// pulse ring colour. Only 6-digit hex values are ever used; anything else falls back to the design's blue, so a bad
// value from the server can never put markup or a url() into a style.
const HEX = /^#[0-9a-f]{6}$/i;

export const DEFAULT_BRAND = Object.freeze({ main: "#12467a", dark: "#0a2a4d", soft: "#e8f0fa" });

const pick = (value, fallback) => (HEX.test(String(value || "")) ? String(value).toLowerCase() : fallback);

export function normalizeBrand(brand) {
  const b = brand && typeof brand === "object" ? brand : {};
  return { main: pick(b.main, DEFAULT_BRAND.main), dark: pick(b.dark, DEFAULT_BRAND.dark), soft: pick(b.soft, DEFAULT_BRAND.soft) };
}

// "#12467a" -> "18,70,122"
const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(",");

// The inline style that themes the whole page.
export function brandStyle(brand) {
  const b = normalizeBrand(brand);
  return { "--b": b.main, "--bd": b.dark, "--bs": b.soft, "--bpulse": `rgba(${channels(b.main)},.15)` };
}

// The first letters of a name for the round avatar: "Dr. Priya Raman" -> "PR".
export function initials(name) {
  const words = String(name || "").replace(/^dr\.?\s+/i, "").trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "Dr";
}
