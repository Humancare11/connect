// Leaflet + OpenStreetMap for the clinic pin. No API key and no billing. Leaflet is loaded on first use (a dynamic import),
// so it stays out of the main bundle and is never touched on the server render (it needs `window`).
import { INDIA_VIEW } from "./pinModel";

export const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
// The attribution is required by OpenStreetMap's tile terms: it is always shown on the map.
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';
export const PIN_ZOOM = 16;
const NO_TILES_AFTER_MS = 12000;

let leaflet = null;
export async function loadLeaflet() {
  if (!leaflet) {
    leaflet = Promise.all([import("leaflet"), import("leaflet/dist/leaflet.css")]).then(([mod]) => mod.default || mod);
    leaflet.catch(() => { leaflet = null; }); // the next map tries again
  }
  return leaflet;
}

// The default Leaflet marker is an image file that a bundler cannot find, so the pin is drawn inline.
export const pinIcon = (L) =>
  L.divIcon({
    className: "cpin-pin",
    html: '<svg width="30" height="40" viewBox="0 0 30 40" aria-hidden="true" focusable="false"><path d="M15 1C7.3 1 1 7.2 1 14.9 1 25 15 39 15 39s14-14 14-24.1C29 7.2 22.7 1 15 1z" fill="#bd2539" stroke="#fff" stroke-width="2"/><circle cx="15" cy="15" r="5" fill="#fff"/></svg>',
    iconSize: [30, 40],
    iconAnchor: [15, 39],
  });

// Builds the map and its OpenStreetMap layer. onTiles("ok" | "failed") reports whether any tile could be fetched.
export function createMap(L, element, { interactive, center = INDIA_VIEW.center, zoom = INDIA_VIEW.zoom, onTiles }) {
  const map = L.map(element, {
    center,
    zoom,
    zoomControl: false,
    attributionControl: true,
    ...(interactive ? { scrollWheelZoom: false } : { dragging: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, touchZoom: false }),
  });
  map.attributionControl.setPrefix(false);
  L.control.zoom({ position: "topright" }).addTo(map);
  const layer = L.tileLayer(TILE_URL, { maxZoom: 19, attribution: ATTRIBUTION, referrerPolicy: "strict-origin-when-cross-origin" }).addTo(map);

  let loaded = 0;
  let failed = 0;
  let verdict = "";
  const say = (value) => { if (!verdict) { verdict = value; onTiles?.(value); } };
  layer.on("tileload", () => { loaded += 1; say("ok"); });
  layer.on("tileerror", () => { failed += 1; if (!loaded && failed >= 4) say("failed"); });
  const timer = window.setTimeout(() => { if (!loaded) say("failed"); }, NO_TILES_AFTER_MS);

  const resizer = typeof ResizeObserver === "function" ? new ResizeObserver(() => map.invalidateSize()) : null;
  resizer?.observe(element);
  const destroy = () => {
    window.clearTimeout(timer);
    resizer?.disconnect();
    map.remove();
  };
  return { map, destroy };
}
