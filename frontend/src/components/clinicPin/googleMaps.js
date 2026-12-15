// Loads the Google Maps JavaScript API once, only when a map is first shown. No npm dependency: a script tag.
// The key is a browser key (restrict it by website in Google Cloud); it is read from the build's environment.
const KEY = String(import.meta.env?.VITE_GOOGLE_MAPS_API_KEY || "").trim();
const CALLBACK = "__hcGoogleMapsReady";
const TIMEOUT_MS = 15000;

export const hasMapsKey = () => Boolean(KEY);

let loading = null;
let refused = false;
const listeners = new Set();
// Google calls this when it refuses the key (wrong key, website not allowed, billing off).
export function onMapsRefused(listener) {
  listeners.add(listener);
  if (refused) listener();
  return () => listeners.delete(listener);
}

export function loadGoogleMaps() {
  if (!KEY || refused) return Promise.reject(new Error("maps-unavailable"));
  if (window.google?.maps?.Map) return Promise.resolve(window.google.maps);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      window.gm_authFailure = () => {
        refused = true;
        listeners.forEach((listener) => listener());
      };
      const script = document.createElement("script");
      const fail = () => {
        loading = null; // the next map tries again
        script.remove();
        reject(new Error("maps-unavailable"));
      };
      const timer = window.setTimeout(fail, TIMEOUT_MS);
      window[CALLBACK] = () => {
        window.clearTimeout(timer);
        resolve(window.google.maps);
      };
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(KEY)}&v=weekly&loading=async&libraries=maps,marker,geocoding&callback=${CALLBACK}`;
      script.async = true;
      script.onerror = () => {
        window.clearTimeout(timer);
        fail();
      };
      document.head.appendChild(script);
    });
  }
  return loading;
}
