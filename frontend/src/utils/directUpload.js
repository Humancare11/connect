import api from "../api";
import { rememberUploadToken } from "./uploadTokens";
import { uploadRequestConfig } from "./uploadAuth";
import { EMPTY_FILE_MESSAGE, NOT_ID_MESSAGE, NOT_PDF_MESSAGE, hasIdHeader, hasPdfHeader } from "./fileChecks";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export async function uploadFileDirectToS3(file, options = {}) {
  if (!file) throw new Error("No file selected.");
  if (file.size === 0) throw new Error(EMPTY_FILE_MESSAGE);
  if (file.size > MAX_FILE_SIZE) throw new Error("Max 10 MB per file.");
  if (options.purpose === "document" && !(await hasPdfHeader(file))) throw new Error(NOT_PDF_MESSAGE);
  if (options.purpose === "idDocument" && !(await hasIdHeader(file))) throw new Error(NOT_ID_MESSAGE);

  // `authRole` names whose session makes the request (the doctor wizard passes "doctor"), so that the server does not
  // take it for another session held in the same browser. Without it the role is worked out as before.
  const { data } = await api.post("/api/upload/presign", {
    originalName: file.name,
    contentType: file.type || "application/octet-stream",
    size: file.size,
    ownerType: options.ownerType,
    ownerId: options.ownerId,
    purpose: options.purpose,
  }, uploadRequestConfig(options));

  try {
    const uploadRes = await fetch(data.uploadUrl, {
      method: "PUT",
      headers: data.headers || { "Content-Type": file.type || "application/octet-stream" },
      body: file,
    });

    if (!uploadRes.ok) {
      throw new Error("Upload to S3 failed.");
    }

    rememberUploadToken(data.file.key, data.file.uploadToken);
    return data.file;
  } catch {
    const form = new FormData();
    form.append("file", file);
    if (options.ownerType) form.append("ownerType", options.ownerType);
    if (options.ownerId) form.append("ownerId", options.ownerId);

    if (options.purpose) form.append("purpose", options.purpose);

    const fallback = await api.post("/api/upload", form, uploadRequestConfig(options));
    rememberUploadToken(fallback.data.key, fallback.data.uploadToken);
    return fallback.data;
  }
}
