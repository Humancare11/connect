import api from "../api";
import { rememberUploadToken } from "./uploadTokens";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

// options.authRole picks the session that uploads (e.g. "whitelabel" on the white label pages); left out, api.js chooses
// from the URL as before.
export async function uploadFileDirectToS3(file, options = {}) {
  if (!file) throw new Error("No file selected.");
  if (file.size > MAX_FILE_SIZE) throw new Error("Max 10 MB per file.");
  const config = options.authRole ? { authRole: options.authRole } : undefined;

  const { data } = await api.post("/api/upload/presign", {
    originalName: file.name,
    contentType: file.type || "application/octet-stream",
    size: file.size,
    ownerType: options.ownerType,
    ownerId: options.ownerId,
    purpose: options.purpose,
    // White label call chat: the appointment the file is for (the server allows only the patient's own).
    appointmentId: options.appointmentId,
  }, config);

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
    if (options.appointmentId) form.append("appointmentId", options.appointmentId);

    const fallback = await api.post("/api/upload", form, config);
    rememberUploadToken(fallback.data.key, fallback.data.uploadToken);
    return fallback.data;
  }
}
