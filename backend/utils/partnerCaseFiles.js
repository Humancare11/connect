// Which stored files belong to a partner case. Asked when a case is saved and again each time a file is opened.
//   partner-cases/<company id>/<file>  the new dashboard, uploaded by an account of that company
//   partner-cases/team/<file>          the new dashboard, uploaded by our team
//   uploads/<file>                     /api/upload. The storage keeps who uploaded it: the account's id and role
// An account of our white label patients also has a `partner`, so the role is always part of the question.
const User = require("../models/User");
const uploadStorage = require("./uploadStorage");

const FOLDER = "partner-cases/";
const FILE_NAME = /^[A-Za-z0-9][\w.-]{0,200}$/;
const isIn = (folder, key) => key.startsWith(`${FOLDER}${folder}/`) && FILE_NAME.test(key.slice(`${FOLDER}${folder}/`.length));

// The stored file, or null. Storage that does not let us list files answers 403 for a file that is not there.
async function find(key) {
  try {
    return await uploadStorage.headUploadByKey(key);
  } catch (err) {
    if (err?.$metadata?.httpStatusCode === 403) return null;
    throw err;
  }
}

// Uploaded by a partner account of this company. `submittedBy` sent the case, so their own files stay on it also when
// that account is gone.
async function uploadedByCompany(file, partnerId, submittedBy) {
  if (!file?.uploadedBy || file.uploadedByRole !== "partner") return false;
  if (submittedBy && String(file.uploadedBy) === String(submittedBy)) return true;
  return /^[a-f\d]{24}$/i.test(file.uploadedBy) && Boolean(await User.exists({ _id: file.uploadedBy, role: "partner", partner: partnerId }));
}

// May a partner put this file on a new case? Throws when the storage cannot be asked.
async function canAttach(key, partnerId) {
  if (!key || (key.startsWith(FOLDER) && !isIn(partnerId, key))) return false;
  const file = await find(key);
  return key.startsWith(FOLDER) ? Boolean(file) : uploadedByCompany(file, partnerId);
}

// Does this file, which is saved on the case, belong there?
async function belongsToCase(doc, key) {
  if (!key) return false;
  if (isIn(String(doc.partner?._id || doc.partner), key)) return true;
  if (key.startsWith(FOLDER)) return isIn("team", key) && (doc.portal?.docs || []).some((d) => d.key === key && d.side === "team");
  return uploadedByCompany(await find(key), doc.partner?._id || doc.partner, doc.submittedBy);
}

module.exports = { canAttach, belongsToCase };
