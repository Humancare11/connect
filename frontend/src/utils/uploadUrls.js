// Rewrites upload-looking strings in API responses into API URLs.
//
// With a same-origin API (VITE_API_URL empty, as in production) the result is relative ("/api/uploads/..."),
// so the file request goes to the page's own domain and carries the login cookie. Records saved earlier may
// hold a full .co or .in address; those are rewritten the same way.
const UPLOAD_URL_RE = /^(https?:\/\/[^/]+)\/(?:api\/)?(uploads\/.+)$/;
const UPLOAD_PATH_RE = /^\/(?:api\/)?(uploads\/.+)$/;
const STRUCTURED_UPLOAD_KEY_RE = /^(uploads|doctors|patients|employee-tasks)\/.+$/;
const RAW_UPLOAD_KEY_FIELDS = new Set(["key", "storageKey"]);

// The domains that serve this site and its /api (only used when the API is same-origin).
const SITE_ORIGINS = new Set([
  "https://humancareconnect.co",
  "https://www.humancareconnect.co",
  "https://humancareconnect.in",
  "https://www.humancareconnect.in",
]);

const originOf = (value) => {
  try { return new URL(value).origin; } catch { return ""; }
};

export function createUploadUrlNormalizer(apiUrl, pageOrigin = "") {
  const apiBase = String(apiUrl || "").replace(/\/+$/, "");
  const apiOrigin = originOf(apiBase);
  const isOwnOrigin = (origin) => {
    if (!origin) return false;
    if (apiBase) return origin === apiOrigin;
    return origin === pageOrigin || SITE_ORIGINS.has(origin);
  };

  function normalize(data, fieldName = "") {
    if (!data) return data;
    if (typeof data === "string") {
      if (RAW_UPLOAD_KEY_FIELDS.has(fieldName)) return data;
      if (STRUCTURED_UPLOAD_KEY_RE.test(data)) return `${apiBase}/api/uploads/${data}`;

      const pathMatch = UPLOAD_PATH_RE.exec(data);
      if (pathMatch) return `${apiBase}/api/${pathMatch[pathMatch.length - 1]}`;

      const urlMatch = UPLOAD_URL_RE.exec(data);
      if (urlMatch && isOwnOrigin(originOf(data))) return `${apiBase}/api/${urlMatch[urlMatch.length - 1]}`;
      return data;
    }
    if (Array.isArray(data)) return data.map((item) => normalize(item, fieldName));
    if (typeof data === "object") {
      const out = {};
      for (const [k, v] of Object.entries(data)) out[k] = normalize(v, k);
      return out;
    }
    return data;
  }

  return normalize;
}
