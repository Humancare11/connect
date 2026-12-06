// Sends the last transcript lines when the page is going away (tab closed, app switched away). axios does not help here: it uses XHR
// and its `keepalive` option is ignored, so the browser cancels the request with the page (measured: about 1 in 4 lost, same as no option).
// fetch with keepalive:true survives the page, and so does navigator.sendBeacon (used only if fetch cannot be used at all).
//
// postOnClose(url, body) has the same shape as the call screen's http.post: it resolves { data } when the server answered (only possible
// while the page is still alive, e.g. the app was just switched away), rejects with an axios-style error { response: { status, headers } }
// when the server said no, and never settles if the page went away first.
export function createCloseTransport({
  baseUrl = "",
  role = "",
  getToken = () => "",
  fetchImpl = typeof fetch === "function" ? fetch : null,
  beacon = typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function" ? (url, blob) => navigator.sendBeacon(url, blob) : null,
} = {}) {
  return function postOnClose(url, body) {
    const target = `${baseUrl}${url}`;
    const json = JSON.stringify(body);
    const sendBeacon = () => {
      try {
        if (beacon && beacon(target, new Blob([json], { type: "application/json" }))) return Promise.resolve({ data: {} });
      } catch { /* no beacon either */ }
      return Promise.reject(new Error("the page is closing and nothing could send the transcript"));
    };
    if (!fetchImpl) return sendBeacon();
    const token = getToken();
    let pending;
    try {
      pending = fetchImpl(target, {
        method: "POST",
        keepalive: true,
        credentials: "include",
        headers: { "Content-Type": "application/json", ...(role ? { "X-Auth-Role": role } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: json,
      });
    } catch {
      return sendBeacon(); // fetch refused to start (e.g. a body over the keepalive size limit)
    }
    return pending.then(async (res) => {
      if (!res.ok) {
        const error = new Error(`transcript upload answered ${res.status}`);
        const data = await res.json().catch(() => undefined);
        error.response = { status: res.status, data, headers: { "retry-after": res.headers && res.headers.get ? res.headers.get("retry-after") : null } };
        throw error;
      }
      return { data: await res.json().catch(() => ({})) };
    });
  };
}
