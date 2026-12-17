//#region src/analytics/track.js
var ANALYTICS_EVENTS = new Set([
	"booking_start",
	"booking_step",
	"booking_complete",
	"payment_start",
	"payment_success",
	"payment_failed",
	"sign_up",
	"login"
]);
var CODE = /^[A-Za-z0-9_.-]{1,40}$/;
var PARAM_RULES = {
	service_type: (v) => [
		"consultation",
		"service",
		"pcp"
	].includes(v),
	value: (v) => typeof v === "number" && Number.isFinite(v) && v >= 0,
	currency: (v) => typeof v === "string" && /^[A-Z]{3}$/.test(v),
	payment_provider: (v) => [
		"stripe",
		"paypal",
		"razorpay"
	].includes(v),
	method: (v) => [
		"email",
		"google",
		"apple"
	].includes(v),
	step_name: (v) => typeof v === "string" && CODE.test(v),
	reason_code: (v) => typeof v === "string" && CODE.test(v)
};
function sanitizeParams(params) {
	const out = {};
	if (!params || typeof params !== "object") return out;
	for (const [key, rule] of Object.entries(PARAM_RULES)) {
		let value = params[key];
		if (key === "value" && typeof value === "string" && value.trim() !== "") value = Number(value);
		if (key === "currency" && typeof value === "string") value = value.toUpperCase();
		if (value !== void 0 && value !== null && rule(value)) out[key] = value;
	}
	return out;
}
function bookingServiceType(selection) {
	if (selection?.isServiceBooking) return "service";
	if (selection?.isPcpBooking) return "pcp";
	return "consultation";
}
function track(event, params) {
	try {
		if (typeof window === "undefined" || !ANALYTICS_EVENTS.has(event)) return;
		window.dataLayer = window.dataLayer || [];
		window.dataLayer.push({
			event,
			...sanitizeParams(params)
		});
	} catch {}
}
//#endregion
export { track as n, bookingServiceType as t };
