//#region src/utils/visitNote.js
var NOTE_FIELDS = [
	{
		key: "symptoms",
		label: "Symptoms",
		required: true,
		rows: 3,
		max: 5e3,
		placeholder: "Presenting symptoms and history..."
	},
	{
		key: "clinicalFindings",
		label: "Clinical Findings",
		required: true,
		rows: 3,
		max: 5e3,
		placeholder: "Examination and observations..."
	},
	{
		key: "plan",
		label: "Plan / Treatment",
		required: true,
		rows: 3,
		max: 5e3,
		placeholder: "Plan, treatment and follow-up..."
	},
	{
		key: "note",
		label: "Note",
		required: false,
		rows: 8,
		max: 2e4,
		placeholder: "Any other notes (optional)..."
	}
];
var REQUIRED_KEYS = NOTE_FIELDS.filter((f) => f.required).map((f) => f.key);
var emptyFields = () => ({
	symptoms: "",
	clinicalFindings: "",
	plan: "",
	note: ""
});
var pickFields = (note) => {
	const out = emptyFields();
	if (note) for (const key of Object.keys(out)) out[key] = typeof note[key] === "string" ? note[key] : "";
	return out;
};
var missingRequired = (fields) => REQUIRED_KEYS.filter((key) => !String(fields?.[key] || "").trim());
var fmtTime = (value) => value ? new Date(value).toLocaleTimeString([], {
	hour: "2-digit",
	minute: "2-digit"
}) : "";
var fmtDate = (value) => value ? new Date(value).toLocaleDateString("en-IN", {
	day: "2-digit",
	month: "short",
	year: "numeric"
}) : "";
var fmtDateTime = (value) => value ? `${fmtDate(value)} ${fmtTime(value)}` : "";
var PNG_MAGIC = [
	137,
	80,
	78,
	71,
	13,
	10,
	26,
	10
];
var JPEG_MAGIC = [
	255,
	216,
	255
];
var ALLOWED_MIME = [
	"image/png",
	"image/jpeg",
	"image/jpg",
	"image/pjpeg"
];
var startsWith = (head, magic) => head.length >= magic.length && magic.every((byte, i) => head[i] === byte);
async function validateSignatureFile(file) {
	if (!file) return "Please choose a PNG or JPG signature image.";
	if (file.size > 2097152) return "The signature image must be 2 MB or smaller.";
	if (!ALLOWED_MIME.includes(String(file.type).toLowerCase())) return "The signature must be a PNG or JPG image.";
	const head = new Uint8Array(await file.slice(0, PNG_MAGIC.length).arrayBuffer());
	if (!startsWith(head, PNG_MAGIC) && !startsWith(head, JPEG_MAGIC)) return "This file is not a valid PNG or JPG image.";
	return "";
}
function blobToDataUrl(blob) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(String(reader.result));
		reader.onerror = () => reject(reader.error);
		reader.readAsDataURL(blob);
	});
}
//#endregion
export { fmtDateTime as a, pickFields as c, fmtDate as i, validateSignatureFile as l, blobToDataUrl as n, fmtTime as o, emptyFields as r, missingRequired as s, NOTE_FIELDS as t };
