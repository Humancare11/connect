// Pure helpers for the clinic's exact-location pin. Unit tested. The server checks the same ranges.

export const isPin = (latitude, longitude) =>
  Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
export const hasPin = (value) => isPin(value?.latitude, value?.longitude);

const round = (n) => Math.round(n * 1e7) / 1e7; // about a centimetre
// The form changes for a placed and for a removed pin. "Removed" is remembered so that it is sent to the server;
// a form that never had a pin sends nothing, so it can never wipe one saved elsewhere.
export const placedPin = (latitude, longitude) => ({ latitude: round(latitude), longitude: round(longitude), pinRemoved: false });
export const REMOVED_PIN = Object.freeze({ latitude: null, longitude: null, pinRemoved: true });
export function pinPayload(form) {
  if (hasPin(form)) return { latitude: form.latitude, longitude: form.longitude };
  return form?.pinRemoved ? { latitude: null, longitude: null } : {};
}

// "Open in Google Maps"; "" when there is no pin.
export const mapsLink = (latitude, longitude) =>
  (isPin(latitude, longitude) ? `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}` : "");

export const searchText = (parts) => parts.map((p) => String(p ?? "").trim()).filter(Boolean).join(", ");

// Where the map opens: on the pin, else on the state or country chosen in the form, else the whole world.
export function mapView(pin, state, country) {
  if (hasPin(pin)) return { center: { lat: pin.latitude, lng: pin.longitude }, zoom: 16 };
  for (const [place, zoom] of [[state, 6], [country, 4]]) {
    const lat = Number.parseFloat(place?.latitude);
    const lng = Number.parseFloat(place?.longitude);
    if (isPin(lat, lng)) return { center: { lat, lng }, zoom };
  }
  return { center: { lat: 20, lng: 0 }, zoom: 1 };
}

// Pixels to pan so that a pin whose tip is `y` pixels below the top edge is fully shown (the icon stands above the tip).
export const panToShowPin = (y, clearance = 56) => (Number.isFinite(y) && y < clearance ? Math.round(y - clearance) : 0);

// Why "Use my current location" did not work. code: GeolocationPositionError (1 denied, 2 unavailable, 3 timeout).
export function locationProblem({ secure = true, supported = true, code } = {}) {
  const instead = "Use Search or tap the map instead.";
  if (!secure) return `Your location can only be read on a secure (https) page. ${instead}`;
  if (!supported) return `This browser cannot read your location. ${instead}`;
  if (code === 1) return `Location is blocked. Allow location for this site in your browser, or use Search or tap the map instead.`;
  if (code === 3) return `Finding your location took too long. Try again. ${instead}`;
  return `Your location is not available right now. ${instead}`;
}
