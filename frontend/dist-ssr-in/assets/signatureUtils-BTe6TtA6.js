//#region src/pages/admin/email/signatureUtils.js
var SIGNATURES_KEY = ["email", "signatures"];
var IMAGE_TYPES = ["image/png", "image/jpeg"];
function messageOf(text) {
	return String(text || "").trim();
}
function startsTicked(signature) {
	return Boolean(signature?.image) && signature.autoAdd !== false;
}
function imageFileProblem(file) {
	if (!file) return "Choose an image file.";
	if (!IMAGE_TYPES.includes(file.type)) return "Please choose a PNG or JPG image.";
	if (file.size > 5242880) return "The image is larger than 5 MB. Choose a smaller file.";
	return "";
}
//#endregion
export { startsTicked as i, imageFileProblem as n, messageOf as r, SIGNATURES_KEY as t };
