// Doctor document fields (photo and certificates): which stored values a doctor may set,
// and which S3 keys the document routes may sign.
const crypto = require("crypto");
const { keyFromStoredValue, uploadKey } = require("./uploadStorage");
const { licenceIso, licenceLabel } = require("./doctorFieldRules");

const DOCUMENT_FIELDS = ["profilePhoto", "idProof", "degreeFile", "medicalLicenseFile", "malpracticeInsuranceFile"];
const PHOTO_EXTENSIONS = /\.(jpe?g|png|webp)$/i;
const PDF_EXTENSION = /\.pdf$/i;
// The government ID may also be a photo of the ID.
const ID_EXTENSIONS = /\.(pdf|jpe?g|png)$/i;
const EXTENSIONS = { profilePhoto: PHOTO_EXTENSIONS, idProof: ID_EXTENSIONS };
const REUPLOAD_MESSAGE = "Please upload the file again.";

// Proof that the server issued this key to this doctor. Stateless: HMAC over "doctorId:key".
const uploadToken = (doctorId, key) =>
  crypto.createHmac("sha256", process.env.JWT_SECRET).update(`${doctorId}:${key}`).digest("hex");

const tokenMatches = (doctorId, key, token) => {
  if (typeof token !== "string") return false;
  const expected = Buffer.from(uploadToken(doctorId, key));
  const given = Buffer.from(token);
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
};

const safeDecode = (value) => {
  try { return decodeURIComponent(value); } catch { return value; }
};
// The browser may send back a stored key as an /api/uploads/... URL, possibly percent-encoded.
const sameDocument = (stored, sent) => {
  const a = keyFromStoredValue(stored);
  const b = keyFromStoredValue(sent);
  return Boolean(a) && (a === b || safeDecode(a) === safeDecode(b));
};

// Rewrites the document fields of `data` in place to plain stored values and returns
// { field: message } for the ones refused. Accepted: empty, the value already stored,
// the value already waiting for approval (`waiting`), or { key, uploadToken } issued to this doctor with the right file type.
function resolveDocumentFields(data, { doctorId, stored, waiting }) {
  const errors = {};
  for (const field of DOCUMENT_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(data, field)) continue;
    const sent = data[field];
    if (sent === undefined || sent === null || sent === "") continue;

    const isUpload = typeof sent === "object" && !Array.isArray(sent);
    const value = isUpload ? sent.key : sent;
    const current = stored?.[field];
    if (typeof value !== "string") {
      errors[field] = REUPLOAD_MESSAGE;
    } else if (current && sameDocument(current, value)) {
      data[field] = current;
    } else if (waiting?.[field] && sameDocument(waiting[field], value)) {
      data[field] = waiting[field];
    } else {
      const key = keyFromStoredValue(value);
      const rightType = (EXTENSIONS[field] || PDF_EXTENSION).test(key);
      if (isUpload && rightType && tokenMatches(doctorId, key, sent.uploadToken)) data[field] = key;
      else errors[field] = REUPLOAD_MESSAGE;
    }
  }
  return errors;
}

// The licence documents of the listed states and countries: `data.additionalLicences` is rewritten to plain
// [{ kind, name, file }] and the refused entries come back as { additionalLicences: "Licence for Texas: ..." }.
// A file is accepted when it is the one already stored (or already waiting for approval) for that place, or a PDF key
// the server issued to this doctor.
function resolveLicenceFiles(data, { doctorId, stored, waiting, tolerant = false, skipped = [], skippedPlaces = [] }) {
  if (!Object.prototype.hasOwnProperty.call(data, "additionalLicences")) return {};
  const sent = data.additionalLicences;
  // A refused list is taken out of the request, so that only the message naming the place is reported.
  const refused = (errors) => { delete data.additionalLicences; return errors; };
  if (sent === undefined || sent === null || sent === "") { data.additionalLicences = []; return {}; }
  if (!Array.isArray(sent)) return refused({ additionalLicences: REUPLOAD_MESSAGE });
  const known = (list, kind, iso) => (Array.isArray(list) ? list : []).find((e) => e && e.kind === kind && licenceIso(kind, e.name) === iso);
  const out = [];
  for (const item of sent) {
    const kind = item && item.kind;
    const iso = licenceIso(kind, item && item.name);
    if (!iso) {
      if (!tolerant) return refused({ additionalLicences: REUPLOAD_MESSAGE });
      skipped.push(REUPLOAD_MESSAGE);
      continue;
    }
    const file = item.file;
    if (file === undefined || file === null || file === "") continue; // a place without a file is simply not stored
    const isUpload = typeof file === "object" && !Array.isArray(file);
    const value = isUpload ? file.key : file;
    const message = `${licenceLabel(kind, iso)}: ${REUPLOAD_MESSAGE.charAt(0).toLowerCase()}${REUPLOAD_MESSAGE.slice(1)}`;
    // A draft save (`tolerant`) leaves a file it cannot vouch for out and says so, instead of refusing the whole save:
    // the lists and the other places' files still get stored, and the place keeps what was stored before.
    const refuse = () => {
      if (!tolerant) return refused({ additionalLicences: message });
      skipped.push(message);
      skippedPlaces.push({ kind, name: iso });
      const previous = known(stored?.additionalLicences, kind, iso);
      if (previous) out.push({ kind, name: iso, file: previous.file });
      return null;
    };
    if (typeof value !== "string") {
      const errors = refuse();
      if (errors) return errors;
      continue;
    }
    const current = known(stored?.additionalLicences, kind, iso);
    const waits = known(waiting?.additionalLicences, kind, iso);
    if (current && sameDocument(current.file, value)) out.push({ kind, name: iso, file: current.file });
    else if (waits && sameDocument(waits.file, value)) out.push({ kind, name: iso, file: waits.file });
    else {
      const key = keyFromStoredValue(value);
      if (isUpload && PDF_EXTENSION.test(key) && tokenMatches(doctorId, key, file.uploadToken)) out.push({ kind, name: iso, file: key });
      else {
        const errors = refuse();
        if (errors) return errors;
      }
    }
  }
  data.additionalLicences = out;
  return {};
}

// Doctor documents have only ever been written under doctors/<name>/ or the general upload
// folder (storeUploadInS3). Anything else (patients/, invoices/, ...) is never signed here.
function isSignableDoctorDocumentKey(key) {
  const text = String(key || "");
  if (!text || text.split("/").includes("..")) return false;
  const general = uploadKey("x").slice(0, -1);
  if (text.startsWith("doctors/")) return true;
  return general ? text.startsWith(general) : !text.includes("/");
}

module.exports = { DOCUMENT_FIELDS, uploadToken, resolveDocumentFields, resolveLicenceFiles, isSignableDoctorDocumentKey, REUPLOAD_MESSAGE };
