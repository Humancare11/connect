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

// Where a map with no pin opens: all of India. A pin is shown close up.
export const INDIA_VIEW = Object.freeze({ center: Object.freeze([20.59, 78.96]), zoom: 4 });

// Why "Use my current location" did not work. code: GeolocationPositionError (1 denied, 2 unavailable, 3 timeout).
export function locationProblem({ secure = true, supported = true, code } = {}) {
  const instead = "You can tap the map to drop the pin instead.";
  if (!secure) return `Your location can only be read on a secure (https) page. ${instead}`;
  if (!supported) return `This browser cannot read your location. ${instead}`;
  if (code === 1) return `Location permission is blocked. Allow location for this site in your browser, or tap the map to drop the pin.`;
  if (code === 3) return `Finding your location took too long. Try again, or tap the map to drop the pin.`;
  return `Your location is not available right now. ${instead}`;
}
