// Whether a document the doctor picked has reached the server, for the little status next to it. The form holds the file
// as soon as the upload to storage is done; the record holds it once the step save has stored it.
import { licenceIso } from "./fieldRules.js";
import { autosaves } from "./autosave.js";

// "none": no file. "saved": the record has it (or this doctor's edits are staged, not autosaved, so there is nothing
// to wait for). "saving": the save is waiting or running. "failed": the save failed and is being retried (offline,
// server error): Retry helps. "held": the save is held because a value was refused: the doctor must change something.
// `waiting`: this file's field is still in the autosave queue.
export function fileStatus({ file, saved, record, saveState, waiting }) {
  if (!file) return "none";
  if (!autosaves(record) || saved) return "saved";
  if (waiting && saveState === "error") return "failed";
  if (waiting && saveState === "held") return "held";
  if (waiting || saveState === "saving") return "saving";
  return "saved";
}

// Is the file of one licence place stored on the record? Older records may name the place by its country name.
export const licenceSaved = (record, kind, name, file) =>
  (Array.isArray(record?.additionalLicences) ? record.additionalLicences : [])
    .some((item) => item && item.kind === kind && licenceIso(kind, item.name) === name && item.file === file);

export const documentSaved = (record, field, file) => Boolean(file) && record?.[field] === file;
