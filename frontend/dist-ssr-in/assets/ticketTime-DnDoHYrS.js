//#region src/utils/ticketTime.js
var ADMIN_TIMEZONE = "Asia/Kolkata";
function isValidTimeZone(tz) {
	if (!tz || typeof tz !== "string") return false;
	try {
		new Intl.DateTimeFormat("en-US", { timeZone: tz });
		return true;
	} catch {
		return false;
	}
}
function browserTimeZone() {
	try {
		return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
	} catch {
		return "";
	}
}
var zone = (tz) => isValidTimeZone(tz) ? tz : void 0;
var toDate = (value) => {
	const d = new Date(value);
	return Number.isNaN(d.getTime()) ? null : d;
};
function formatTicketDate(value, tz) {
	const d = toDate(value);
	if (!d) return "";
	return new Intl.DateTimeFormat("en-GB", {
		timeZone: zone(tz),
		day: "numeric",
		month: "short",
		year: "numeric"
	}).format(d);
}
function formatTicketClock(value, tz) {
	const d = toDate(value);
	if (!d) return "";
	return new Intl.DateTimeFormat("en-GB", {
		timeZone: zone(tz),
		hour: "2-digit",
		minute: "2-digit",
		hour12: true
	}).format(d);
}
function formatTicketDateTime(value, tz) {
	const d = toDate(value);
	if (!d) return "";
	return new Intl.DateTimeFormat("en-GB", {
		timeZone: zone(tz),
		day: "numeric",
		month: "short",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
		hour12: true
	}).format(d);
}
function utcOffsetLabel(value, tz) {
	const d = toDate(value);
	if (!d) return "";
	return new Intl.DateTimeFormat("en-US", {
		timeZone: zone(tz),
		timeZoneName: "shortOffset"
	}).formatToParts(d).find((p) => p.type === "timeZoneName")?.value || "";
}
function zoneLabel(value, tz) {
	if (!toDate(value)) return "";
	const name = isValidTimeZone(tz) ? tz : browserTimeZone();
	const offset = utcOffsetLabel(value, tz);
	return name ? `${name}${offset ? ` (${offset})` : ""}` : offset;
}
//#endregion
export { formatTicketDateTime as a, formatTicketDate as i, browserTimeZone as n, zoneLabel as o, formatTicketClock as r, ADMIN_TIMEZONE as t };
