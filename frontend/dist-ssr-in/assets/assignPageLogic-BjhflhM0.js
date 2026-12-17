//#region src/pages/admin/appointments/assignPageLogic.js
var LIST_PATH = "/admin-dashboard/appointments";
var LIST_KEYS = [
	"tab",
	"hideTesting",
	"page"
];
function safeListQuery(raw) {
	const incoming = new URLSearchParams(String(raw || "").replace(/^\?/, ""));
	const kept = new URLSearchParams();
	for (const key of LIST_KEYS) {
		const value = incoming.get(key);
		if (value && /^[a-z0-9]{1,20}$/i.test(value)) kept.set(key, value);
	}
	return kept.toString();
}
var listUrl = (raw) => {
	const query = safeListQuery(raw);
	return query ? `${LIST_PATH}?${query}` : LIST_PATH;
};
var assignUrl = (id, listSearch) => {
	const from = safeListQuery(listSearch);
	return `${LIST_PATH}/${id}/assign${from ? `?from=${encodeURIComponent(from)}` : ""}`;
};
function normalize(value) {
	return String(value || "").trim().toLowerCase();
}
function includesToken(source, target) {
	const a = normalize(source);
	const b = normalize(target);
	return Boolean(a && b && (a.includes(b) || b.includes(a)));
}
function uniqueValues(values) {
	return [...new Set(values.map((value) => String(value || "").trim()).filter(Boolean))];
}
function doctorDisplayName(name) {
	const cleanName = String(name || "").trim();
	if (!cleanName) return "Doctor";
	return cleanName.toLowerCase().startsWith("dr.") ? cleanName : `Dr. ${cleanName}`;
}
function getLicenseCountries(doctor) {
	return uniqueValues([
		doctor.licenseCountry,
		doctor.medicalLicenseCountry,
		doctor.registrationCountry,
		doctor.country,
		...Array.isArray(doctor.internationalLicenses) ? doctor.internationalLicenses : []
	]);
}
function scoreDoctor(doctor, fit) {
	const licenseCountries = getLicenseCountries(doctor);
	const priority = {
		specialty: includesToken(doctor.specialty, fit.specialty),
		country: includesToken(doctor.country, fit.country),
		licenseCountry: licenseCountries.some((country) => includesToken(country, fit.country))
	};
	let secondaryScore = 0;
	if (includesToken(doctor.subSpecialty, fit.specialty)) secondaryScore += 40;
	if (includesToken(doctor.specialty, fit.category) || includesToken(doctor.about, fit.category)) secondaryScore += 25;
	if (includesToken(doctor.about, fit.condition) || includesToken(doctor.subSpecialty, fit.condition)) secondaryScore += 20;
	if (Number(doctor.experience) >= 10) secondaryScore += 5;
	return {
		score: (priority.specialty ? 1e3 : 0) + (priority.country ? 100 : 0) + (priority.licenseCountry ? 10 : 0) + secondaryScore / 100,
		priority,
		secondaryScore
	};
}
function normalizeSearch(value) {
	return String(value || "").normalize("NFD").replace(/\p{M}+/gu, "").toLowerCase().replace(/[^\p{L}\p{N}@]+/gu, " ").trim();
}
var digitsOf = (value) => String(value || "").replace(/\D/g, "");
function searchWords(query) {
	const words = normalizeSearch(query).split(" ").filter(Boolean);
	return words[0] === "dr" ? words.slice(1) : words;
}
function matchesDoctorSearch(doctor, query) {
	const words = searchWords(query);
	if (!words.length) return true;
	const haystack = normalizeSearch([
		String(doctor.name || "").replace(/^\s*dr\.?\s+/i, ""),
		doctor.email,
		doctor.doctorId,
		doctor.specialty,
		doctor.subSpecialty,
		doctor.city,
		doctor.state,
		doctor.country,
		...Array.isArray(doctor.internationalLicenses) ? doctor.internationalLicenses : []
	].filter(Boolean).join(" "));
	const phoneDigits = digitsOf(doctor.phoneNumber);
	const fullPhoneDigits = digitsOf(doctor.countryCode) + phoneDigits;
	const queryDigits = digitsOf(query);
	if (queryDigits.length >= 3 && !/[\p{L}@]/u.test(String(query)) && phoneDigits && (fullPhoneDigits.includes(queryDigits) || phoneDigits.includes(queryDigits))) return true;
	return words.every((word) => haystack.includes(word) || /^\d+$/.test(word) && word.length >= 3 && phoneDigits.includes(word));
}
function rankDoctors(doctors, fit, query) {
	return (Array.isArray(doctors) ? doctors : []).map((doctor) => {
		const match = scoreDoctor(doctor, fit);
		return {
			...doctor,
			matchPriority: match.priority,
			matchSecondaryScore: match.secondaryScore
		};
	}).filter((doctor) => matchesDoctorSearch(doctor, query)).sort((a, b) => {
		return Number(b.matchPriority?.specialty) - Number(a.matchPriority?.specialty) || Number(b.matchPriority?.country) - Number(a.matchPriority?.country) || Number(b.matchPriority?.licenseCountry) - Number(a.matchPriority?.licenseCountry) || b.matchSecondaryScore - a.matchSecondaryScore || String(a.name).localeCompare(String(b.name));
	});
}
function buildView(row, appointment, detail) {
	const hasDoctor = Boolean(row.doctorName);
	const base = {
		kind: row.kind,
		status: row.status,
		closed: row.status === "complete" || row.status === "cancelled",
		hasDoctor,
		currentDoctorName: row.doctorName || "",
		originalDoctorName: row.originalDoctorName || "",
		patientName: row.patient?.name || ""
	};
	if (row.kind === "category") {
		const d = detail || {};
		const flexible = d.appointmentType === "FLEXIBLE_TIME";
		return {
			...base,
			country: row.patient?.country || "",
			concern: d.concern || "",
			severity: d.severity || "",
			supportType: d.supportType || "",
			urgency: d.urgency || "",
			timeWindow: d.timeWindow || "",
			slotText: (flexible ? d.slot : d.assignedSlot) || "",
			needsTime: !hasDoctor && !flexible,
			initialTime: d.assignedSlot || "",
			currentEnrollmentId: d.assignedDoctorId ? String(d.assignedDoctorId) : "",
			currentDoctorMongoId: "",
			fit: {
				specialty: d.specialtyName,
				category: d.categoryName,
				condition: d.conditionName || d.serviceName,
				country: row.patient?.country
			}
		};
	}
	const a = appointment || {};
	const country = a.patientId?.country || a.country || row.patient?.country || "";
	return {
		...base,
		patientName: a.patientId?.name || base.patientName,
		country,
		category: a.category || "",
		specialty: a.specialty || "",
		condition: a.condition || "",
		date: a.date || "",
		time: a.time || "",
		needsTime: false,
		initialTime: "",
		currentEnrollmentId: "",
		currentDoctorMongoId: a.doctorId?._id ? String(a.doctorId._id) : "",
		fit: {
			specialty: a.specialty,
			category: a.category,
			condition: a.condition,
			country
		}
	};
}
function isCurrentDoctor(doctor, view) {
	if (!view.hasDoctor) return false;
	if (view.kind === "category") return Boolean(view.currentEnrollmentId) && String(doctor.id) === view.currentEnrollmentId;
	return Boolean(view.currentDoctorMongoId) && String(doctor.mongoId || "") === view.currentDoctorMongoId;
}
var savedMessage = (action, originalDoctorName) => ({
	assign: "Doctor assigned. They need to confirm the booking.",
	alternate: "Doctor changed. The new doctor needs to confirm the booking.",
	revert: `The booking is back with ${originalDoctorName || "the original doctor"}. They need to confirm it.`
})[action];
//#endregion
export { listUrl as a, isCurrentDoctor as i, buildView as n, rankDoctors as o, doctorDisplayName as r, savedMessage as s, assignUrl as t };
