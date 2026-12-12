// Upload tokens for doctor enrollment documents. The server only accepts a new photo or
// certificate as { key, uploadToken }; tokens are kept so a restored draft can still be sent.
const STORE = "hc_upload_tokens";
const MAX_KEPT = 30;
export const DOCUMENT_FIELDS = ["profilePhoto", "idProof", "degreeFile", "medicalLicenseFile", "malpracticeInsuranceFile"];

const memory = new Map();
// A stored value may come back as an /api/uploads/<key> URL: reduce both to the key.
const keyOf = (value) => String(value || "").replace(/^.*?\/api\/uploads\//, "");

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(STORE) || "{}") || {};
  } catch {
    return {};
  }
};

export function rememberUploadToken(key, token) {
  if (!key || !token) return;
  memory.set(keyOf(key), token);
  try {
    const entries = Object.entries({ ...read(), [keyOf(key)]: token }).slice(-MAX_KEPT);
    localStorage.setItem(STORE, JSON.stringify(Object.fromEntries(entries)));
  } catch { /* storage unavailable: the in-memory copy still works */ }
}

export function withUploadTokens(payload) {
  const out = { ...payload };
  const kept = read();
  for (const field of DOCUMENT_FIELDS) {
    if (typeof out[field] !== "string" || !out[field]) continue;
    const key = keyOf(out[field]);
    const token = memory.get(key) || kept[key];
    if (token) out[field] = { key, uploadToken: token };
  }
  // The licence documents of the listed states and countries: each entry's file travels with its token.
  if (Array.isArray(out.additionalLicences)) {
    out.additionalLicences = out.additionalLicences.map((item) => {
      if (!item || typeof item.file !== "string" || !item.file) return item;
      const key = keyOf(item.file);
      const token = memory.get(key) || kept[key];
      return token ? { ...item, file: { key, uploadToken: token } } : item;
    });
  }
  return out;
}
