//#region src/utils/prescriptionForm.js
function formatShortDate(d) {
	if (!d) return "—";
	return new Date(d).toLocaleDateString("en-IN", {
		day: "2-digit",
		month: "short",
		year: "numeric"
	});
}
var EMPTY_MEDICINE = {
	name: "",
	dosage: "",
	frequency: "",
	duration: "",
	notes: "",
	timeMorning: "0",
	timeAfternoon: "0",
	timeNight: "0",
	foodTiming: "After Food"
};
var EMPTY_RX = {
	diagnosis: "",
	medicines: [{ ...EMPTY_MEDICINE }],
	instructions: "",
	followUpDate: ""
};
function hasDose(value) {
	const trimmed = String(value ?? "").trim();
	return trimmed !== "" && trimmed !== "0";
}
function buildFrequencyText(med) {
	const parts = [];
	if (hasDose(med.timeMorning)) parts.push(`Morning (${med.timeMorning.trim()})`);
	if (hasDose(med.timeAfternoon)) parts.push(`Afternoon (${med.timeAfternoon.trim()})`);
	if (hasDose(med.timeNight)) parts.push(`Night (${med.timeNight.trim()})`);
	const timesText = parts.join(", ");
	if (!timesText) return "";
	return med.foodTiming ? `${timesText} - ${med.foodTiming}` : timesText;
}
//#endregion
export { formatShortDate as i, EMPTY_RX as n, buildFrequencyText as r, EMPTY_MEDICINE as t };
