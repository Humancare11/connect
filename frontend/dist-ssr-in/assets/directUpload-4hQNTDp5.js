import { t as api } from "./api-Hy3yifFV.js";
//#region src/utils/directUpload.js
var MAX_FILE_SIZE = 10 * 1024 * 1024;
async function uploadFileDirectToS3(file, options = {}) {
	if (!file) throw new Error("No file selected.");
	if (file.size > MAX_FILE_SIZE) throw new Error("Max 10 MB per file.");
	const { data } = await api.post("/api/upload/presign", {
		originalName: file.name,
		contentType: file.type || "application/octet-stream",
		size: file.size,
		ownerType: options.ownerType,
		ownerId: options.ownerId
	});
	try {
		if (!(await fetch(data.uploadUrl, {
			method: "PUT",
			headers: data.headers || { "Content-Type": file.type || "application/octet-stream" },
			body: file
		})).ok) throw new Error("Upload to S3 failed.");
		return data.file;
	} catch {
		const form = new FormData();
		form.append("file", file);
		if (options.ownerType) form.append("ownerType", options.ownerType);
		if (options.ownerId) form.append("ownerId", options.ownerId);
		return (await api.post("/api/upload", form)).data;
	}
}
//#endregion
export { uploadFileDirectToS3 as t };
