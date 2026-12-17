import { i as normalizeFileUrl, n as clearUserAuthToken, t as api, u as clearClientSession } from "./api-Hy3yifFV.js";
import { j as useDoctorAuth } from "../entry-server.js";
import { t as uploadFileDirectToS3 } from "./directUpload-4hQNTDp5.js";
import { n as PhoneInputField, t as COUNTRIES$1 } from "./PhoneInputField-DaEJE0om.js";
import { n as SignaturePanel, t as useDoctorSignature } from "./useDoctorSignature-Bv4EgTFe.js";
/* empty css                       */
import { useNavigate } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { createPortal } from "react-dom";
import { Country, State } from "country-state-city";
//#region src/components/ChangeEmailPanel.jsx
var SUCCESS_MESSAGE = "Your email has been updated successfully. Please log in using your new email address.";
var REDIRECT_DELAY_MS = 2500;
var WIZARD_CLASSES = {
	input: "field-input",
	primary: "btn btn-primary",
	secondary: "btn btn-secondary",
	error: "field-error",
	info: ""
};
function ChangeEmailPanel({ classes = WIZARD_CLASSES, note = "" }) {
	const cls = {
		...WIZARD_CLASSES,
		...classes
	};
	const [open, setOpen] = useState(false);
	const [newEmail, setNewEmail] = useState("");
	const [otp, setOtp] = useState("");
	const [otpSent, setOtpSent] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [info, setInfo] = useState("");
	const [done, setDone] = useState(false);
	const reset = () => {
		setOpen(false);
		setNewEmail("");
		setOtp("");
		setOtpSent(false);
		setError("");
		setInfo("");
	};
	const sendOtp = async () => {
		setError("");
		setInfo("");
		if (!/^\S+@\S+\.\S+$/.test(newEmail.trim())) {
			setError("Enter a valid email address.");
			return;
		}
		setBusy(true);
		try {
			const res = await api.post("/api/doctor/profile/email-change/request", { newEmail: newEmail.trim() });
			setOtpSent(true);
			setInfo(res.data?.message || "An OTP has been sent to your new email address.");
		} catch (err) {
			setError(err.response?.data?.message || "Could not send the OTP. Please try again.");
		} finally {
			setBusy(false);
		}
	};
	const verifyOtp = async () => {
		setError("");
		if (!/^\d{6}$/.test(otp.trim())) {
			setError("Enter the 6-digit OTP.");
			return;
		}
		if (done) return;
		setBusy(true);
		try {
			await api.post("/api/doctor/profile/email-change/verify", {
				newEmail: newEmail.trim(),
				otp: otp.trim()
			});
			setDone(true);
			setInfo("");
			clearUserAuthToken();
			clearClientSession();
			setTimeout(() => window.location.assign("/doctor-login"), REDIRECT_DELAY_MS);
		} catch (err) {
			setError(err.response?.data?.message || "Verification failed. Please try again.");
			setBusy(false);
		}
	};
	if (!open) return /* @__PURE__ */ jsx("button", {
		type: "button",
		className: cls.secondary,
		style: {
			marginTop: 8,
			alignSelf: "flex-start"
		},
		onClick: () => setOpen(true),
		children: "Change Email"
	});
	return /* @__PURE__ */ jsxs("div", {
		style: {
			marginTop: 8,
			display: "flex",
			flexDirection: "column",
			gap: 8
		},
		children: [
			note && /* @__PURE__ */ jsx("div", {
				style: {
					fontSize: 12,
					color: "#64748b"
				},
				children: note
			}),
			/* @__PURE__ */ jsx("input", {
				className: cls.input,
				type: "email",
				placeholder: "New email address",
				value: newEmail,
				disabled: otpSent || busy,
				onChange: (e) => setNewEmail(e.target.value)
			}),
			otpSent && /* @__PURE__ */ jsx("input", {
				className: cls.input,
				inputMode: "numeric",
				maxLength: 6,
				placeholder: "6-digit OTP",
				value: otp,
				disabled: busy,
				onChange: (e) => setOtp(e.target.value.replace(/\D/g, ""))
			}),
			done && /* @__PURE__ */ jsx("div", {
				role: "status",
				"aria-live": "polite",
				style: {
					fontSize: 13,
					color: "#166534",
					background: "#f0fdf4",
					border: "1px solid #bbf7d0",
					borderRadius: 6,
					padding: "8px 10px"
				},
				children: SUCCESS_MESSAGE
			}),
			info && /* @__PURE__ */ jsx("div", {
				style: {
					fontSize: 12,
					color: "#475569"
				},
				children: info
			}),
			error && /* @__PURE__ */ jsx("div", {
				className: cls.error,
				style: cls.error === "field-error" ? void 0 : {
					fontSize: 12,
					color: "#dc2626"
				},
				children: error
			}),
			/* @__PURE__ */ jsxs("div", {
				style: {
					display: "flex",
					gap: 8,
					flexWrap: "wrap"
				},
				children: [otpSent ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("button", {
					type: "button",
					className: cls.primary,
					disabled: busy,
					onClick: verifyOtp,
					children: "Verify"
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: cls.secondary,
					disabled: busy,
					onClick: sendOtp,
					children: "Resend OTP"
				})] }) : /* @__PURE__ */ jsx("button", {
					type: "button",
					className: cls.primary,
					disabled: busy,
					onClick: sendOtp,
					children: "Send OTP"
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: cls.secondary,
					disabled: busy,
					onClick: reset,
					children: "Cancel"
				})]
			})
		]
	});
}
//#endregion
//#region src/pages/doctors/DoctorProfile.jsx
var getCountryName = (isoCode) => {
	if (!isoCode) return "";
	return Country.getCountryByCode(isoCode)?.name || isoCode;
};
var getStateName = (stateIsoCode, countryIsoCode) => {
	if (!stateIsoCode || !countryIsoCode) return "";
	return State.getStateByCodeAndCountry(stateIsoCode, countryIsoCode)?.name || stateIsoCode;
};
var splitPhoneValue = (fullValue, countryMeta) => {
	const digits = String(fullValue || "").replace(/\D/g, "");
	const dial = String(countryMeta?.dial || countryMeta?.dialCode || "").replace(/\D/g, "");
	if (!dial) return {
		countryCode: "",
		phone: digits
	};
	return {
		countryCode: `+${dial}`,
		phone: digits.startsWith(dial) ? digits.slice(dial.length) : digits
	};
};
var getCountryCodeFromDialCode = (dialCode) => {
	if (!dialCode) return "auto";
	const cleanDial = String(dialCode).replace(/\D/g, "");
	return COUNTRIES$1.find((c) => c.dial === cleanDial)?.code || "auto";
};
var DAYS = [
	"Monday",
	"Tuesday",
	"Wednesday",
	"Thursday",
	"Friday",
	"Saturday",
	"Sunday"
];
var GENDERS = [
	"Male",
	"Female",
	"Non-binary",
	"Prefer not to say"
];
var QUALIFICATIONS = [
	"MD",
	"DO",
	"NP",
	"PA",
	"Other"
];
var CURRENCIES = [
	"USD",
	"GBP",
	"EUR",
	"INR",
	"AED",
	"SAR",
	"AUD",
	"CAD",
	"SGD",
	"JPY",
	"Other"
];
var COUNTRIES = [
	"United States",
	"United Kingdom",
	"India",
	"Canada",
	"Australia",
	"Germany",
	"France",
	"Brazil",
	"Mexico",
	"South Africa",
	"Nigeria",
	"Kenya",
	"UAE",
	"Saudi Arabia",
	"Singapore",
	"Japan",
	"South Korea",
	"Philippines",
	"Pakistan",
	"Bangladesh",
	"Other"
];
var SPECIALTIES = [
	"General Practice",
	"Internal Medicine",
	"Cardiology",
	"Dermatology",
	"Endocrinology",
	"Gastroenterology",
	"Neurology",
	"Oncology",
	"Ophthalmology",
	"Orthopedics",
	"Pediatrics",
	"Psychiatry",
	"Pulmonology",
	"Radiology",
	"Surgery",
	"Urology",
	"OB/GYN",
	"Emergency Medicine",
	"Anesthesiology",
	"Pathology",
	"Other"
];
var DOCUMENT_FIELDS = new Set([
	"profilePhoto",
	"idProof",
	"degreeFile",
	"medicalLicenseFile",
	"malpracticeInsuranceFile"
]);
var TIMEZONES = [
	"America/New_York (EST/EDT)",
	"America/Chicago (CST/CDT)",
	"America/Denver (MST/MDT)",
	"America/Los_Angeles (PST/PDT)",
	"America/Anchorage (AKST)",
	"Pacific/Honolulu (HST)",
	"America/Toronto (EST/EDT)",
	"America/Vancouver (PST/PDT)",
	"America/Sao_Paulo (BRT)",
	"America/Argentina/Buenos_Aires (ART)",
	"America/Mexico_City (CST/CDT)",
	"America/Bogota (COT)",
	"America/Lima (PET)",
	"Europe/London (GMT/BST)",
	"Europe/Paris (CET/CEST)",
	"Europe/Berlin (CET/CEST)",
	"Europe/Madrid (CET/CEST)",
	"Europe/Rome (CET/CEST)",
	"Europe/Amsterdam (CET/CEST)",
	"Europe/Stockholm (CET/CEST)",
	"Europe/Moscow (MSK)",
	"Europe/Istanbul (TRT)",
	"Europe/Athens (EET/EEST)",
	"Europe/Bucharest (EET/EEST)",
	"Europe/Warsaw (CET/CEST)",
	"Africa/Cairo (EET)",
	"Africa/Lagos (WAT)",
	"Africa/Nairobi (EAT)",
	"Africa/Johannesburg (SAST)",
	"Africa/Casablanca (WET)",
	"Africa/Accra (GMT)",
	"Africa/Abidjan (GMT)",
	"Africa/Addis_Ababa (EAT)",
	"Africa/Dar_es_Salaam (EAT)",
	"Asia/Dubai (GST)",
	"Asia/Riyadh (AST)",
	"Asia/Baghdad (AST)",
	"Asia/Tehran (IRST)",
	"Asia/Kuwait (AST)",
	"Asia/Muscat (GST)",
	"Asia/Bahrain (AST)",
	"Asia/Kolkata (IST)",
	"Asia/Kathmandu (NPT)",
	"Asia/Dhaka (BST)",
	"Asia/Karachi (PKT)",
	"Asia/Colombo (IST)",
	"Asia/Kabul (AFT)",
	"Asia/Bangkok (ICT)",
	"Asia/Jakarta (WIB)",
	"Asia/Yangon (MMT)",
	"Asia/Singapore (SGT)",
	"Asia/Kuala_Lumpur (MYT)",
	"Asia/Manila (PHT)",
	"Asia/Phnom_Penh (ICT)",
	"Asia/Ho_Chi_Minh (ICT)",
	"Asia/Vientiane (ICT)",
	"Asia/Hong_Kong (HKT)",
	"Asia/Shanghai (CST)",
	"Asia/Taipei (CST)",
	"Asia/Seoul (KST)",
	"Asia/Tokyo (JST)",
	"Asia/Tashkent (UZT)",
	"Asia/Almaty (ALMT)",
	"Asia/Yekaterinburg (YEKT)",
	"Australia/Sydney (AEST/AEDT)",
	"Australia/Melbourne (AEST/AEDT)",
	"Australia/Brisbane (AEST)",
	"Australia/Adelaide (ACST/ACDT)",
	"Australia/Perth (AWST)",
	"Pacific/Auckland (NZST/NZDT)",
	"Pacific/Fiji (FJT)",
	"Pacific/Guam (ChST)",
	"Other"
];
var DEFAULT_DAY_BLOCK = {
	enabled: false,
	blocks: [{
		start: "09:00",
		end: "17:00"
	}]
};
var buildDefaultAvailability = (existing = {}) => Object.fromEntries(DAYS.map((d) => [d, existing[d] ?? {
	...DEFAULT_DAY_BLOCK,
	blocks: [{
		start: "09:00",
		end: "17:00"
	}]
}]));
var STATUS_META = {
	pending: {
		label: "Pending",
		bg: "#fef3c7",
		color: "#92400e"
	},
	approved: {
		label: "Approved",
		bg: "#dcfce7",
		color: "#166534"
	},
	rejected: {
		label: "Rejected",
		bg: "#fee2e2",
		color: "#991b1b"
	}
};
var REQUEST_META = {
	pending: {
		label: "Profile Update Pending",
		bg: "#fffbeb",
		border: "#fde68a",
		color: "#92400e",
		text: "Your submitted profile changes are waiting for admin review. Your dashboard access remains active."
	},
	approved: {
		label: "Profile Update Approved",
		bg: "#f0fdf4",
		border: "#bbf7d0",
		color: "#166534",
		text: "Your latest profile update request was approved."
	},
	rejected: {
		label: "Profile Update Rejected",
		bg: "#fff1f2",
		border: "#fecdd3",
		color: "#991b1b",
		text: "Your latest profile update request was rejected. Your previously approved profile remains active."
	}
};
var CSS = `
/* ════ SCOPE: drprofile__ ════ */

/* Page shell */
.drprofile__wrap { max-width:980px; margin:0 auto; padding-bottom:40px; }
.drprofile__topnav { display:flex; align-items:center; justify-content:space-between; gap:14px; margin-bottom:24px; }
.drprofile__kicker { font-size:12px; color:#94a3b8; font-weight:700; letter-spacing:.04em; text-transform:uppercase; }
.drprofile__title  { margin:0; font-size:20px; font-weight:800; color:#0f172a; }

/* Hero banner */
.drprofile__hero { background:linear-gradient(135deg,#1e3a5f 0%,#1d4ed8 100%); border-radius:16px; padding:24px 28px; margin-bottom:20px; display:flex; align-items:flex-start; gap:20px; flex-wrap:wrap; }
.drprofile__avatar { width:72px; height:72px; border-radius:50%; overflow:hidden; border:2.5px solid rgba(255,255,255,.5); flex-shrink:0; display:flex; align-items:center; justify-content:center; background:rgba(255,255,255,.18); color:#fff; font-size:26px; font-weight:800; }
.drprofile__avatar img { width:100%; height:100%; object-fit:cover; display:block; }
.drprofile__hero-main { flex:1; min-width:200px; }
.drprofile__hero-name { font-size:22px; font-weight:800; color:#fff; margin:0 0 4px; }
.drprofile__hero-meta { font-size:14px; color:rgba(255,255,255,.85); margin:0 0 4px; }
.drprofile__chipbox { display:flex; flex-direction:column; gap:8px; align-items:flex-end; }
.drprofile__chip { display:inline-flex; align-items:center; justify-content:center; border-radius:50px; padding:5px 14px; font-size:12px; font-weight:700; white-space:nowrap; }
.drprofile__chip-ghost { background:rgba(255,255,255,.15); color:#fff; border:1px solid rgba(255,255,255,.3); }

/* Section card: icon+title header at top, content below */
.drprofile__card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  overflow: hidden;
  margin-bottom: 16px;
}
.drprofile__card-head {
  padding: 16px 24px;
  display: flex;
  align-items: center;
  gap: 10px;
  border-bottom: 1px solid #f1f5f9;
}
.drprofile__card-head-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: #eff6ff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  flex-shrink: 0;
}
.drprofile__card-head-title {
  font-size: 15px;
  font-weight: 800;
  color: #1e293b;
  margin: 0;
}
.drprofile__card-body { padding: 24px; }

/* Edit section card — same top-header look */
.drprofile__edit-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  overflow: hidden;
  margin-bottom: 16px;
}
.drprofile__edit-card-head {
  padding: 16px 24px;
  border-bottom: 1px solid #f1f5f9;
  display: flex;
  align-items: center;
  gap: 10px;
  background: #f8fafc;
}
.drprofile__edit-card-head h4 { margin:0; font-size:15px; font-weight:800; color:#1e293b; }
.drprofile__edit-card-body { padding: 24px; }

/* 4-column read grid */
.drprofile__grid-read {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
}

/* Edit grids */
.drprofile__grid      { display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:16px 24px; }
.drprofile__grid-wide { display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:16px 20px; }

/* Read field */
.drprofile__read { display:flex; flex-direction:column; gap:4px; min-width:0; }
.drprofile__read label { font-size:11px; font-weight:700; color:#94a3b8; text-transform:uppercase; letter-spacing:.05em; }
.drprofile__read span  { font-size:14px; color:#0f172a; line-height:1.5; word-break:break-word; }
.drprofile__read span.drprofile__empty { color:#cbd5e1; font-style:italic; }

/* Edit field */
.drprofile__field { display:flex; flex-direction:column; gap:4px; min-width:0; }
.drprofile__field label { display:block; font-size:12px; font-weight:700; color:#475569; text-transform:uppercase; letter-spacing:.04em; margin-bottom:5px; }
.drprofile__field input,
.drprofile__field select,
.drprofile__field textarea {
  width:100%; box-sizing:border-box; border:1.5px solid #e2e8f0; border-radius:8px;
  padding:9px 12px; font:inherit; font-size:14px; color:#0f172a; background:#fff;
  outline:none; transition:border-color .2s;
}
.drprofile__field select {
  appearance:none;
  background-image:url("data:image/svg+xml,%3Csvg width='12' height='8' viewBox='0 0 12 8' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1.5L6 6.5L11 1.5' stroke='%2364748B' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat:no-repeat; background-position:right 12px center; padding-right:32px; cursor:pointer;
}
.drprofile__field textarea { min-height:110px; resize:vertical; line-height:1.55; }
.drprofile__field input:focus,
.drprofile__field select:focus,
.drprofile__field textarea:focus { border-color:#2563eb; box-shadow:0 0 0 3px rgba(37,99,235,.1); }

/* Buttons */
.drprofile__actions { display:flex; justify-content:flex-end; gap:10px; flex-wrap:wrap; }
.drprofile__btn { border:none; border-radius:8px; padding:9px 16px; font:inherit; font-size:13px; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:7px; }
.drprofile__btn:disabled { opacity:.6; cursor:not-allowed; }
.drprofile__btn-primary   { background:#2563eb; color:#fff; }
.drprofile__btn-soft      { background:#eff6ff; color:#1d4ed8; border:1.5px solid #bfdbfe; }
.drprofile__btn-secondary { background:#fff; color:#334155; border:1.5px solid #e2e8f0; }

/* Notice banners */
.drprofile__notice       { border:1px solid; border-radius:12px; padding:14px 18px; margin-bottom:18px; }
.drprofile__notice-title { margin:0 0 4px; font-size:14px; font-weight:800; }
.drprofile__notice-text  { margin:0; font-size:13px; line-height:1.55; }

/* Document cards */
.drprofile__doc          { display:flex; flex-direction:column; gap:12px; padding:16px 18px; border-radius:12px; border:1.5px solid #e2e8f0; background:#fafafa; }
.drprofile__doc-has-file { border-color:#86efac !important; background:#f0fdf4 !important; }
.drprofile__doc-label    { font-size:11px; font-weight:800; color:#64748b; text-transform:uppercase; letter-spacing:.05em; margin-bottom:4px; }
.drprofile__doc-name     { font-size:13px; color:#1e293b; word-break:break-all; line-height:1.45; }

/* Photo upload row */
.drprofile__upload-row   { display:flex; align-items:center; gap:18px; padding:16px; border:1.5px solid #e2e8f0; background:#f8fafc; border-radius:12px; flex-wrap:wrap; }
.drprofile__photo-circle { width:92px; height:92px; border-radius:50%; overflow:hidden; border:2.5px solid #bfdbfe; background:#e2e8f0; display:flex; align-items:center; justify-content:center; cursor:pointer; flex-shrink:0; }
.drprofile__photo-circle img { width:100%; height:100%; object-fit:cover; display:block; }

/* Change diff */
.drprofile__change      { border:1px solid #e2e8f0; border-radius:10px; overflow:hidden; background:#fff; margin-top:10px; }
.drprofile__change-head { padding:9px 12px; background:#f8fafc; border-bottom:1px solid #f1f5f9; font-size:13px; font-weight:800; color:#334155; }
.drprofile__change-cols { display:grid; grid-template-columns:1fr 1fr; }
.drprofile__change-col  { padding:11px 12px; min-width:0; }
.drprofile__change-col + .drprofile__change-col { border-left:1px solid #f1f5f9; background:#f0fdf4; }

/* Clinic subsection label */
.drprofile__subsec {
  font-size:11px; font-weight:800; color:#64748b; text-transform:uppercase;
  letter-spacing:.06em; padding-top:18px; margin-top:4px; margin-bottom:14px;
  border-top:1px solid #f1f5f9;
}

/* Availability editor */
.drprofile__avail-day { background:#f8fafc; border-radius:10px; padding:14px 16px; margin-bottom:10px; border:1.5px solid #e2e8f0; }
.drprofile__avail-day-on { border-color:#bfdbfe !important; background:#eff6ff !important; }
.drprofile__avail-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; }
.drprofile__avail-name { font-size:14px; font-weight:700; color:#1e293b; }
.drprofile__avail-toggle { position:relative; width:40px; height:22px; background:#cbd5e1; border-radius:11px; cursor:pointer; border:none; flex-shrink:0; transition:background .2s; }
.drprofile__avail-toggle.on { background:#2563eb; }
.drprofile__avail-toggle::after { content:''; position:absolute; top:2px; left:2px; width:18px; height:18px; background:#fff; border-radius:50%; transition:left .2s; }
.drprofile__avail-toggle.on::after { left:20px; }
.drprofile__time-block { display:flex; align-items:center; gap:8px; margin-bottom:8px; flex-wrap:wrap; }
.drprofile__time-input { padding:7px 10px; border:1.5px solid #e2e8f0; border-radius:8px; font:inherit; font-size:13px; outline:none; transition:border-color .2s; width:115px; }
.drprofile__time-input:focus { border-color:#2563eb; box-shadow:0 0 0 3px rgba(37,99,235,.1); }
.drprofile__time-sep { font-size:12px; font-weight:700; color:#94a3b8; }

/* Spinner */
.drprofile__spinner { width:36px; height:36px; border-radius:50%; border:3px solid #e2e8f0; border-top-color:#2563eb; animation:drprofileSpin .8s linear infinite; }
@keyframes drprofileSpin { to { transform:rotate(360deg); } }

/* Responsive */
@media (max-width:900px) {
  .drprofile__grid-read { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width:760px) {
  .drprofile__topnav { flex-direction:column; align-items:flex-start; gap:10px; }
  .drprofile__actions { width:100%; justify-content:flex-start; }
  .drprofile__hero { align-items:stretch; }
  .drprofile__chipbox { align-items:flex-start; flex-direction:row; flex-wrap:wrap; margin-top:10px; width:100%; }
  .drprofile__grid-wide, .drprofile__change-cols { grid-template-columns:1fr; }
  .drprofile__change-col + .drprofile__change-col { border-left:0; border-top:1px solid #f1f5f9; }
  .drprofile__card-body, .drprofile__edit-card-body { padding:18px; }
  .drprofile__grid-read { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width:450px) {
  .drprofile__wrap { padding-bottom:24px; }
  .drprofile__title { font-size:18px; line-height:1.3; }
  .drprofile__kicker { font-size:11px; }
  .drprofile__grid-read { grid-template-columns: 1fr; gap:14px; }
  .drprofile__grid { grid-template-columns: 1fr; }
  .drprofile__card-body, .drprofile__edit-card-body { padding:14px; }
  .drprofile__read span { overflow-wrap:anywhere; word-break:break-word; }
  .drprofile__hero { padding:18px 16px; gap:14px; }
  .drprofile__hero-name { font-size:18px; }
  .drprofile__hero-meta { font-size:13px; }
  .drprofile__actions > .drprofile__btn { flex:1 1 100%; }
}

.drprofile__wrap,
.drprofile__hero,
.drprofile__hero-main,
.drprofile__card,
.drprofile__edit-card,
.drprofile__field,
.drprofile__grid,
.drprofile__grid-wide {
  min-width:0;
  max-width:100%;
}

.drprofile__field input,
.drprofile__field select,
.drprofile__field textarea {
  width:100%;
  min-width:0;
  max-width:100%;
}

@media (max-width:760px) {
  .drprofile__wrap { width:100%; }
  .drprofile__hero-meta,
  .drprofile__read span { overflow-wrap:anywhere; }
}

/* MultiSelect */
.ms-wrapper { position: relative; }
.ms-trigger {
  display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 12px;
  border: 1.5px solid #e2e8f0; border-radius: 8px;
  min-height: 44px; align-items: center; cursor: pointer;
  background: #fff; box-sizing: border-box; width: 100%;
}
.ms-trigger:hover { border-color: #cbd5e1; }
.ms-trigger.open { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,0.1); }
.ms-placeholder { font-size: 14px; color: #94a3b8; }
.ms-tag {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 3px 10px; background: rgba(37,99,235,0.1);
  color: #2563eb; border-radius: 6px; font-size: 12px; font-weight: 600;
}
.ms-tag button {
  background: none; border: none; color: #2563eb;
  cursor: pointer; font-size: 14px; line-height: 1; padding: 0 2px;
}
.ms-tag button:hover { color: #dc2626; }
.ms-overflow {
  font-size: 11px; font-weight: 600; color: #2563eb;
  background: rgba(37,99,235,0.08); padding: 3px 8px; border-radius: 50px;
}

/* Pulse animation for online status indicator */
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}
`;
var STATE_LICENSING_COUNTRIES = {
	US: {
		label: "State",
		plural: "States",
		items: [
			"Alabama",
			"Alaska",
			"Arizona",
			"Arkansas",
			"California",
			"Colorado",
			"Connecticut",
			"Delaware",
			"District of Columbia",
			"Florida",
			"Georgia",
			"Hawaii",
			"Idaho",
			"Illinois",
			"Indiana",
			"Iowa",
			"Kansas",
			"Kentucky",
			"Louisiana",
			"Maine",
			"Maryland",
			"Massachusetts",
			"Michigan",
			"Minnesota",
			"Mississippi",
			"Missouri",
			"Montana",
			"Nebraska",
			"Nevada",
			"New Hampshire",
			"New Jersey",
			"New Mexico",
			"New York",
			"North Carolina",
			"North Dakota",
			"Ohio",
			"Oklahoma",
			"Oregon",
			"Pennsylvania",
			"Rhode Island",
			"South Carolina",
			"South Dakota",
			"Tennessee",
			"Texas",
			"Utah",
			"Vermont",
			"Virginia",
			"Washington",
			"West Virginia",
			"Wisconsin",
			"Wyoming"
		]
	},
	IN: {
		label: "State/UT",
		plural: "States/UTs",
		items: [
			"Andhra Pradesh",
			"Arunachal Pradesh",
			"Assam",
			"Bihar",
			"Chhattisgarh",
			"Delhi",
			"Goa",
			"Gujarat",
			"Haryana",
			"Himachal Pradesh",
			"Jammu & Kashmir",
			"Jharkhand",
			"Karnataka",
			"Kerala",
			"Ladakh",
			"Madhya Pradesh",
			"Maharashtra",
			"Manipur",
			"Meghalaya",
			"Mizoram",
			"Nagaland",
			"Odisha",
			"Puducherry",
			"Punjab",
			"Rajasthan",
			"Sikkim",
			"Tamil Nadu",
			"Telangana",
			"Tripura",
			"Uttar Pradesh",
			"Uttarakhand",
			"West Bengal",
			"Chandigarh"
		]
	},
	AU: {
		label: "State/Territory",
		plural: "States/Territories",
		items: [
			"New South Wales",
			"Victoria",
			"Queensland",
			"South Australia",
			"Western Australia",
			"Tasmania",
			"Northern Territory",
			"Australian Capital Territory"
		]
	},
	CA: {
		label: "Province/Territory",
		plural: "Provinces/Territories",
		items: [
			"Alberta",
			"British Columbia",
			"Manitoba",
			"New Brunswick",
			"Newfoundland and Labrador",
			"Northwest Territories",
			"Nova Scotia",
			"Nunavut",
			"Ontario",
			"Prince Edward Island",
			"Quebec",
			"Saskatchewan",
			"Yukon"
		]
	},
	DE: {
		label: "Bundesland",
		plural: "Bundesländer",
		items: [
			"Baden-Württemberg",
			"Bavaria",
			"Berlin",
			"Brandenburg",
			"Bremen",
			"Hamburg",
			"Hesse",
			"Lower Saxony",
			"Mecklenburg-Vorpommern",
			"North Rhine-Westphalia",
			"Rhineland-Palatinate",
			"Saarland",
			"Saxony",
			"Saxony-Anhalt",
			"Schleswig-Holstein",
			"Thuringia"
		]
	},
	BR: {
		label: "State",
		plural: "States",
		items: [
			"Acre",
			"Alagoas",
			"Amapá",
			"Amazonas",
			"Bahia",
			"Ceará",
			"Distrito Federal",
			"Espírito Santo",
			"Goiás",
			"Maranhão",
			"Mato Grosso",
			"Mato Grosso do Sul",
			"Minas Gerais",
			"Pará",
			"Paraíba",
			"Paraná",
			"Pernambuco",
			"Piauí",
			"Rio de Janeiro",
			"Rio Grande do Norte",
			"Rio Grande do Sul",
			"Rondônia",
			"Roraima",
			"Santa Catarina",
			"São Paulo",
			"Sergipe",
			"Tocantins"
		]
	},
	MX: {
		label: "State",
		plural: "States",
		items: [
			"Aguascalientes",
			"Baja California",
			"Baja California Sur",
			"Campeche",
			"Chiapas",
			"Chihuahua",
			"Ciudad de México",
			"Coahuila",
			"Colima",
			"Durango",
			"Guanajuato",
			"Guerrero",
			"Hidalgo",
			"Jalisco",
			"México",
			"Michoacán",
			"Morelos",
			"Nayarit",
			"Nuevo León",
			"Oaxaca",
			"Puebla",
			"Querétaro",
			"Quintana Roo",
			"San Luis Potosí",
			"Sinaloa",
			"Sonora",
			"Tabasco",
			"Tamaulipas",
			"Tlaxcala",
			"Veracruz",
			"Yucatán",
			"Zacatecas"
		]
	},
	NG: {
		label: "State",
		plural: "States",
		items: [
			"Abia",
			"Adamawa",
			"Akwa Ibom",
			"Anambra",
			"Bauchi",
			"Bayelsa",
			"Benue",
			"Borno",
			"Cross River",
			"Delta",
			"Ebonyi",
			"Edo",
			"Ekiti",
			"Enugu",
			"FCT Abuja",
			"Gombe",
			"Imo",
			"Jigawa",
			"Kaduna",
			"Kano",
			"Katsina",
			"Kebbi",
			"Kogi",
			"Kwara",
			"Lagos",
			"Nasarawa",
			"Niger",
			"Ogun",
			"Ondo",
			"Osun",
			"Oyo",
			"Plateau",
			"Rivers",
			"Sokoto",
			"Taraba",
			"Yobe",
			"Zamfara"
		]
	}
};
var COUNTRY_NAME_TO_ISO = {
	"United States": "US",
	India: "IN",
	Australia: "AU",
	Canada: "CA",
	Germany: "DE",
	Brazil: "BR",
	Mexico: "MX",
	Nigeria: "NG"
};
function useDropdownPosition(triggerRef, open) {
	const [position, setPosition] = useState({
		top: 0,
		left: 0,
		width: 0
	});
	useEffect(() => {
		if (!open || !triggerRef.current) return void 0;
		const update = () => {
			const rect = triggerRef.current.getBoundingClientRect();
			setPosition({
				top: rect.bottom + window.scrollY + 4,
				left: rect.left + window.scrollX,
				width: rect.width
			});
		};
		update();
		window.addEventListener("scroll", update, true);
		window.addEventListener("resize", update);
		return () => {
			window.removeEventListener("scroll", update, true);
			window.removeEventListener("resize", update);
		};
	}, [open, triggerRef]);
	return position;
}
function MultiSelect({ items, selected, onChange, placeholder, searchPlaceholder }) {
	const [open, setOpen] = useState(false);
	const [search, setSearch] = useState("");
	const wrapperRef = useRef();
	const triggerRef = useRef();
	const dropdownRef = useRef();
	const searchInputRef = useRef();
	const position = useDropdownPosition(triggerRef, open);
	useEffect(() => {
		const handler = (e) => {
			if (wrapperRef.current && !wrapperRef.current.contains(e.target) && dropdownRef.current && !dropdownRef.current.contains(e.target)) setOpen(false);
		};
		document.addEventListener("mousedown", handler);
		return () => document.removeEventListener("mousedown", handler);
	}, []);
	useEffect(() => {
		if (open && searchInputRef.current) setTimeout(() => searchInputRef.current?.focus(), 50);
	}, [open]);
	const filtered = items.filter((item) => item.toLowerCase().includes(search.toLowerCase()));
	const toggle = (item) => {
		onChange(selected.includes(item) ? selected.filter((s) => s !== item) : [...selected, item]);
	};
	const dropdown = open ? createPortal(/* @__PURE__ */ jsxs("div", {
		ref: dropdownRef,
		style: {
			position: "fixed",
			top: `${position.top - window.scrollY}px`,
			left: `${position.left}px`,
			width: `${position.width}px`,
			background: "#fff",
			border: "1.5px solid #e2e8f0",
			borderRadius: 12,
			boxShadow: "0 16px 48px rgba(0,0,0,0.13), 0 4px 12px rgba(0,0,0,0.06)",
			zIndex: 9999,
			overflow: "hidden"
		},
		children: [/* @__PURE__ */ jsx("div", {
			style: {
				padding: "10px 10px 6px",
				borderBottom: "1px solid #f1f5f9"
			},
			children: /* @__PURE__ */ jsxs("div", {
				style: {
					display: "flex",
					alignItems: "center",
					gap: 8,
					padding: "8px 12px",
					background: "#f8fafc",
					border: "1.5px solid #e8edf2",
					borderRadius: 10
				},
				children: [
					/* @__PURE__ */ jsxs("svg", {
						width: "14",
						height: "14",
						viewBox: "0 0 24 24",
						fill: "none",
						stroke: "#94a3b8",
						strokeWidth: "2",
						style: { flexShrink: 0 },
						children: [/* @__PURE__ */ jsx("circle", {
							cx: "11",
							cy: "11",
							r: "8"
						}), /* @__PURE__ */ jsx("line", {
							x1: "21",
							y1: "21",
							x2: "16.65",
							y2: "16.65"
						})]
					}),
					/* @__PURE__ */ jsx("input", {
						ref: searchInputRef,
						type: "text",
						placeholder: searchPlaceholder || "Search...",
						value: search,
						onChange: (e) => setSearch(e.target.value),
						onClick: (e) => e.stopPropagation(),
						style: {
							flex: 1,
							border: "none",
							background: "transparent",
							fontSize: 13,
							fontFamily: "inherit",
							color: "#1e293b",
							outline: "none"
						}
					}),
					search && /* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: () => setSearch(""),
						style: {
							background: "none",
							border: "none",
							cursor: "pointer",
							padding: 0,
							color: "#cbd5e1",
							fontSize: 14,
							lineHeight: 1
						},
						children: "✕"
					})
				]
			})
		}), /* @__PURE__ */ jsx("div", {
			style: {
				maxHeight: 260,
				overflowY: "auto"
			},
			children: filtered.length === 0 ? /* @__PURE__ */ jsx("div", {
				style: {
					padding: "18px 16px",
					textAlign: "center",
					color: "#94a3b8",
					fontSize: 13
				},
				children: "No results found"
			}) : filtered.map((item) => {
				const isSelected = selected.includes(item);
				return /* @__PURE__ */ jsxs("div", {
					style: {
						display: "flex",
						alignItems: "center",
						gap: 10,
						padding: "9px 14px",
						background: isSelected ? "#f0fdf4" : "transparent",
						cursor: "pointer",
						transition: "background 0.1s"
					},
					onMouseDown: (e) => {
						e.preventDefault();
						toggle(item);
					},
					onMouseEnter: (e) => {
						if (!isSelected) e.currentTarget.style.background = "#f8fafc";
					},
					onMouseLeave: (e) => {
						e.currentTarget.style.background = isSelected ? "#f0fdf4" : "transparent";
					},
					children: [/* @__PURE__ */ jsx("span", {
						style: {
							fontSize: 13,
							color: "#334155",
							flex: 1
						},
						children: item
					}), /* @__PURE__ */ jsx("div", {
						style: {
							width: 16,
							height: 16,
							border: "1.5px solid #cbd5e1",
							borderRadius: 3,
							background: isSelected ? "#10b981" : "#fff",
							display: "flex",
							alignItems: "center",
							justifyContent: "center",
							flexShrink: 0
						},
						children: isSelected && /* @__PURE__ */ jsx("span", {
							style: {
								color: "#fff",
								fontSize: 12,
								fontWeight: "bold"
							},
							children: "✓"
						})
					})]
				}, item);
			})
		})]
	}), document.body) : null;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
		className: "ms-wrapper",
		ref: wrapperRef,
		children: /* @__PURE__ */ jsx("div", {
			role: "button",
			tabIndex: 0,
			onKeyDown: (e) => {
				if (e.target !== e.currentTarget) return;
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					(() => setOpen(!open))(e);
				}
			},
			ref: triggerRef,
			className: `ms-trigger${open ? " open" : ""}`,
			onClick: () => setOpen(!open),
			children: selected.length === 0 ? /* @__PURE__ */ jsx("span", {
				className: "ms-placeholder",
				children: placeholder
			}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [selected.slice(0, 3).map((s) => /* @__PURE__ */ jsxs("span", {
				className: "ms-tag",
				children: [s, /* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: (e) => {
						e.stopPropagation();
						toggle(s);
					},
					children: "×"
				})]
			}, s)), selected.length > 3 && /* @__PURE__ */ jsxs("span", {
				className: "ms-overflow",
				children: [
					"+",
					selected.length - 3,
					" more"
				]
			})] })
		})
	}), dropdown] });
}
function slugifyDoctorName(name) {
	return (name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function displayValue(value) {
	if (value === void 0 || value === null || value === "") return "";
	if (Array.isArray(value)) return value.join(", ");
	if (typeof value === "object") return JSON.stringify(value);
	return String(value);
}
function displayFileName(value) {
	if (!value) return "";
	const raw = String(value);
	try {
		const u = new URL(raw);
		return decodeURIComponent(u.pathname.split("/").pop() || "document");
	} catch {
		return decodeURIComponent(raw.split("?")[0].split("/").pop() || "document");
	}
}
function Section({ icon, title, children }) {
	return /* @__PURE__ */ jsxs("section", {
		className: "drprofile__card",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "drprofile__card-head",
			children: [/* @__PURE__ */ jsx("div", {
				className: "drprofile__card-head-icon",
				children: icon
			}), /* @__PURE__ */ jsx("h4", {
				className: "drprofile__card-head-title",
				children: title
			})]
		}), /* @__PURE__ */ jsx("div", {
			className: "drprofile__card-body",
			children
		})]
	});
}
function MySignatureCard() {
	return /* @__PURE__ */ jsx(Section, {
		icon: "✍️",
		title: "My Signature",
		children: /* @__PURE__ */ jsx(SignaturePanel, {
			sig: useDoctorSignature(),
			prompt: "You have not saved a signature yet. Upload a PNG or JPG, or draw one, to sign your prescriptions, medical certificates and visit notes."
		})
	});
}
function EditSection({ icon, title, children }) {
	return /* @__PURE__ */ jsxs("section", {
		className: "drprofile__edit-card",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "drprofile__edit-card-head",
			children: [/* @__PURE__ */ jsx("div", {
				className: "drprofile__card-head-icon",
				children: icon
			}), /* @__PURE__ */ jsx("h4", { children: title })]
		}), /* @__PURE__ */ jsx("div", {
			className: "drprofile__edit-card-body",
			children
		})]
	});
}
function ReadField({ label, value, full, span2 }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "drprofile__read",
		style: { gridColumn: full ? "1/-1" : span2 ? "span 2" : void 0 },
		children: [/* @__PURE__ */ jsx("label", { children: label }), /* @__PURE__ */ jsx("span", {
			className: value ? "" : "drprofile__empty",
			children: value || "—"
		})]
	});
}
function InputField({ label, children, full }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "drprofile__field",
		style: { gridColumn: full ? "1/-1" : void 0 },
		children: [/* @__PURE__ */ jsx("label", { children: label }), children]
	});
}
async function getDoctorDocumentUrl(doctorId, field) {
	const { data } = await api.get(`/api/doctor/enrollment/${doctorId}/documents/${field}/access-url`);
	return data.url;
}
function SignedImage({ doctorId, field, alt, fallback, className }) {
	const [src, setSrc] = useState("");
	const [failed, setFailed] = useState(false);
	useEffect(() => {
		let alive = true;
		setSrc("");
		setFailed(false);
		if (!doctorId || !DOCUMENT_FIELDS.has(field)) return void 0;
		getDoctorDocumentUrl(doctorId, field).then((url) => {
			if (alive) setSrc(url);
		}).catch(() => {
			if (alive) setFailed(true);
		});
		return () => {
			alive = false;
		};
	}, [doctorId, field]);
	if (failed || !src) return fallback || null;
	return /* @__PURE__ */ jsx("img", {
		decoding: "async",
		className,
		src,
		alt,
		onError: () => setFailed(true)
	});
}
function DocumentCard({ label, value, doctorId, field, editable, onChange }) {
	const ref = useRef(null);
	const [uploading, setUploading] = useState(false);
	const [error, setError] = useState("");
	const upload = async (file) => {
		if (!file) return;
		setUploading(true);
		setError("");
		try {
			const uploaded = await uploadFileDirectToS3(file);
			onChange?.(uploaded.key || uploaded.url || "");
		} catch (err) {
			setError(err?.response?.data?.msg || err.message || "Upload failed.");
		} finally {
			setUploading(false);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: `drprofile__doc ${value ? "drprofile__doc-has-file" : ""}`,
		children: [
			/* @__PURE__ */ jsx("input", {
				ref,
				type: "file",
				accept: ".pdf",
				style: { display: "none" },
				onChange: (e) => upload(e.target.files?.[0])
			}),
			/* @__PURE__ */ jsxs("div", { children: [
				/* @__PURE__ */ jsx("div", {
					className: "drprofile__doc-label",
					children: label
				}),
				/* @__PURE__ */ jsx("div", {
					className: "drprofile__doc-name",
					children: value ? displayFileName(value) : "Not uploaded"
				}),
				error && /* @__PURE__ */ jsx("div", {
					style: {
						color: "#dc2626",
						fontSize: 12,
						marginTop: 4
					},
					children: error
				})
			] }),
			/* @__PURE__ */ jsxs("div", {
				className: "drprofile__actions",
				style: { justifyContent: "flex-start" },
				children: [value && /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "drprofile__btn drprofile__btn-primary",
					onClick: async () => {
						const url = await getDoctorDocumentUrl(doctorId, field);
						window.open(url, "_blank", "noopener,noreferrer");
					},
					children: "View"
				}), editable && /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "drprofile__btn drprofile__btn-secondary",
					disabled: uploading,
					onClick: () => ref.current?.click(),
					children: uploading ? "Uploading..." : value ? "Replace" : "Upload"
				})]
			})
		]
	});
}
function PhotoEditor({ value, doctorId, editable, onChange, initials }) {
	const ref = useRef(null);
	const [preview, setPreview] = useState("");
	const [uploading, setUploading] = useState(false);
	const directUrl = normalizeFileUrl(value);
	const showDirect = directUrl && /^(https?:\/\/|\/api\/)/i.test(directUrl);
	useEffect(() => () => {
		if (preview) URL.revokeObjectURL(preview);
	}, [preview]);
	const upload = async (file) => {
		if (!file || !file.type.startsWith("image/")) return;
		if (preview) URL.revokeObjectURL(preview);
		setPreview(URL.createObjectURL(file));
		setUploading(true);
		try {
			const uploaded = await uploadFileDirectToS3(file);
			onChange(uploaded.key || uploaded.url || "");
		} finally {
			setUploading(false);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "drprofile__upload-row",
		children: [
			/* @__PURE__ */ jsx("input", {
				ref,
				type: "file",
				accept: "image/*",
				style: { display: "none" },
				onChange: (e) => upload(e.target.files?.[0])
			}),
			/* @__PURE__ */ jsx("div", {
				role: "button",
				tabIndex: 0,
				onKeyDown: (e) => {
					if (e.target !== e.currentTarget) return;
					if (e.key === "Enter" || e.key === " ") {
						e.preventDefault();
						(() => editable && ref.current?.click())(e);
					}
				},
				className: "drprofile__photo-circle",
				onClick: () => editable && ref.current?.click(),
				children: preview ? /* @__PURE__ */ jsx("img", {
					decoding: "async",
					src: preview,
					alt: "Profile preview"
				}) : showDirect ? /* @__PURE__ */ jsx("img", {
					decoding: "async",
					src: directUrl,
					alt: "Profile"
				}) : value ? /* @__PURE__ */ jsx(SignedImage, {
					doctorId,
					field: "profilePhoto",
					alt: "Profile",
					fallback: /* @__PURE__ */ jsx("span", { children: initials })
				}) : /* @__PURE__ */ jsx("span", { children: initials })
			}),
			/* @__PURE__ */ jsxs("div", {
				style: {
					minWidth: 180,
					flex: 1
				},
				children: [
					/* @__PURE__ */ jsx("div", {
						style: {
							fontWeight: 800,
							color: "#0f172a",
							fontSize: 14
						},
						children: uploading ? "Uploading..." : value ? "Profile photo uploaded" : "No profile photo"
					}),
					/* @__PURE__ */ jsx("div", {
						style: {
							fontSize: 12,
							color: "#64748b",
							marginTop: 4
						},
						children: "JPG, PNG, or WebP. Click the avatar to replace."
					}),
					editable && /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "drprofile__btn drprofile__btn-soft",
						style: { marginTop: 10 },
						disabled: uploading,
						onClick: () => ref.current?.click(),
						children: value ? "Replace Photo" : "Upload Photo"
					})
				]
			})
		]
	});
}
function ProfileUpdateStatus({ enrollment }) {
	const status = enrollment.profileUpdateRequestStatus || (enrollment.pendingRequestType === "profile_update" ? "pending" : "none");
	const meta = REQUEST_META[status];
	if (!meta) return null;
	const changes = Array.isArray(enrollment.pendingProfileChanges) ? enrollment.pendingProfileChanges : [];
	return /* @__PURE__ */ jsxs("div", {
		className: "drprofile__notice",
		style: {
			background: meta.bg,
			borderColor: meta.border,
			color: meta.color
		},
		children: [
			/* @__PURE__ */ jsx("p", {
				className: "drprofile__notice-title",
				children: meta.label
			}),
			/* @__PURE__ */ jsx("p", {
				className: "drprofile__notice-text",
				children: meta.text
			}),
			enrollment.profileUpdateRequestedAt && /* @__PURE__ */ jsxs("p", {
				className: "drprofile__notice-text",
				style: { marginTop: 4 },
				children: [
					"Submitted",
					" ",
					new Date(enrollment.profileUpdateRequestedAt).toLocaleString()
				]
			}),
			status === "pending" && (() => {
				const AVAIL_FIELDS = new Set(["availability", "timezone"]);
				const docChanges = changes.filter((c) => DOCUMENT_FIELDS.has(c.field));
				const availChanges = changes.filter((c) => AVAIL_FIELDS.has(c.field));
				return /* @__PURE__ */ jsxs(Fragment$1, { children: [
					changes.filter((c) => !DOCUMENT_FIELDS.has(c.field) && !AVAIL_FIELDS.has(c.field)).map((change) => /* @__PURE__ */ jsxs("div", {
						className: "drprofile__change",
						children: [/* @__PURE__ */ jsx("div", {
							className: "drprofile__change-head",
							children: change.label || change.field
						}), /* @__PURE__ */ jsxs("div", {
							className: "drprofile__change-cols",
							children: [/* @__PURE__ */ jsxs("div", {
								className: "drprofile__change-col",
								children: [/* @__PURE__ */ jsx("div", {
									className: "drprofile__doc-label",
									children: "Current approved"
								}), /* @__PURE__ */ jsx("div", {
									className: "drprofile__doc-name",
									children: displayValue(change.previousValue) || "-"
								})]
							}), /* @__PURE__ */ jsxs("div", {
								className: "drprofile__change-col",
								children: [/* @__PURE__ */ jsx("div", {
									className: "drprofile__doc-label",
									children: "Submitted update"
								}), /* @__PURE__ */ jsx("div", {
									className: "drprofile__doc-name",
									children: displayValue(change.newValue) || "-"
								})]
							})]
						})]
					}, change.field)),
					availChanges.length > 0 && /* @__PURE__ */ jsxs("div", {
						className: "drprofile__change",
						children: [/* @__PURE__ */ jsx("div", {
							className: "drprofile__change-head",
							children: "Availability Schedule Updated"
						}), /* @__PURE__ */ jsxs("div", {
							style: {
								padding: "10px 12px",
								fontSize: 13,
								color: "#475569"
							},
							children: [
								availChanges.map((c) => c.label || c.field).join(", "),
								" ",
								"updated. Your new schedule is pending admin review."
							]
						})]
					}),
					docChanges.length > 0 && /* @__PURE__ */ jsxs("div", {
						className: "drprofile__change",
						children: [/* @__PURE__ */ jsx("div", {
							className: "drprofile__change-head",
							children: "Uploaded Files Edited"
						}), /* @__PURE__ */ jsxs("div", {
							style: {
								padding: "10px 12px",
								fontSize: 13,
								color: "#475569"
							},
							children: [
								docChanges.map((c) => c.label || c.field).join(", "),
								" ",
								"updated. The new file(s) are pending admin review."
							]
						})]
					})
				] });
			})()
		]
	});
}
function DoctorProfile() {
	const { doctor } = useDoctorAuth();
	useNavigate();
	const [enrollment, setEnrollment] = useState(null);
	const [loading, setLoading] = useState(true);
	const [editMode, setEditMode] = useState(false);
	const [form, setForm] = useState({});
	const [saving, setSaving] = useState(false);
	const [toast, setToast] = useState(null);
	const [seenStatusKey, setSeenStatusKey] = useState(null);
	const [phoneCountryCode, setPhoneCountryCode] = useState("auto");
	const doctorId = doctor?._id || doctor?.id;
	useEffect(() => {
		if (!doctorId) return;
		setLoading(true);
		api.get(`/api/doctor/enrollment/${doctorId}`).then((res) => {
			setEnrollment(res.data || null);
		}).catch(() => setEnrollment(null)).finally(() => setLoading(false));
	}, [doctorId]);
	useEffect(() => {
		if (!doctorId) return;
		const stored = localStorage.getItem(`profile-status-seen-${doctorId}`);
		if (stored) setSeenStatusKey(stored);
	}, [doctorId]);
	const initialForm = useMemo(() => {
		const e = enrollment || {};
		return {
			firstName: e.firstName || "",
			surname: e.surname || "",
			email: e.email || "",
			countryCode: e.countryCode || "",
			phoneNumber: e.phoneNumber || "",
			gender: e.gender || "",
			dob: e.dob || "",
			languagesKnown: Array.isArray(e.languagesKnown) ? e.languagesKnown.join(", ") : e.languagesKnown || "",
			licensedStates: Array.isArray(e.licensedStates) ? e.licensedStates : e.state ? [e.state] : [],
			internationalLicenses: Array.isArray(e.internationalLicenses) ? e.internationalLicenses : [],
			country: e.country || "",
			state: e.state || "",
			city: e.city || "",
			zip: e.zip || "",
			address: e.address || "",
			specialization: (() => {
				const saved = e.specialization || "";
				return saved && !SPECIALTIES.includes(saved) ? "Other" : saved;
			})(),
			customSpecialty: (() => {
				const saved = e.specialization || "";
				return saved && !SPECIALTIES.includes(saved) ? saved : "";
			})(),
			subSpecialization: e.subSpecialization || "",
			qualification: e.qualification || "",
			experience: e.experience != null ? String(e.experience) : "",
			medicalSchool: e.medicalSchool || "",
			registrationYear: e.registrationYear || "",
			medicalCouncilName: e.medicalCouncilName || "",
			medicalRegistrationNumber: e.medicalRegistrationNumber || "",
			medicalLicense: e.medicalLicense || "",
			idProofType: e.idProofType || "",
			consultantFees: e.consultantFees != null ? String(e.consultantFees) : "",
			feeCurrency: e.feeCurrency || "USD",
			clinicName: e.clinicName || "",
			clinicAddress: e.clinicAddress || "",
			aboutDoctor: e.aboutDoctor || "",
			profilePhoto: e.profilePhoto || "",
			idProof: e.idProof || "",
			degreeFile: e.degreeFile || "",
			medicalLicenseFile: e.medicalLicenseFile || "",
			malpracticeInsuranceFile: e.malpracticeInsuranceFile || "",
			bankName: e.bankName || "",
			accountNumber: e.accountNumber || "",
			ifscCode: e.ifscCode || "",
			paypalId: e.paypalId || "",
			timezone: e.timezone || "",
			availability: e.availability || {}
		};
	}, [enrollment]);
	const beginEdit = () => {
		setForm({
			...initialForm,
			availability: buildDefaultAvailability(initialForm.availability)
		});
		if (initialForm.countryCode) setPhoneCountryCode(getCountryCodeFromDialCode(initialForm.countryCode));
		setToast(null);
		setEditMode(true);
	};
	const update = (key, val) => setForm((prev) => ({
		...prev,
		[key]: val
	}));
	const toggleAvailDay = (day) => setForm((prev) => ({
		...prev,
		availability: {
			...prev.availability,
			[day]: {
				...prev.availability[day],
				enabled: !prev.availability[day].enabled
			}
		}
	}));
	const updateAvailBlock = (day, idx, field, val) => setForm((prev) => {
		const blocks = [...prev.availability[day].blocks];
		blocks[idx] = {
			...blocks[idx],
			[field]: val
		};
		return {
			...prev,
			availability: {
				...prev.availability,
				[day]: {
					...prev.availability[day],
					blocks
				}
			}
		};
	});
	const addAvailBlock = (day) => setForm((prev) => ({
		...prev,
		availability: {
			...prev.availability,
			[day]: {
				...prev.availability[day],
				blocks: [...prev.availability[day].blocks, {
					start: "09:00",
					end: "17:00"
				}]
			}
		}
	}));
	const removeAvailBlock = (day, idx) => setForm((prev) => {
		const blocks = prev.availability[day].blocks.filter((_, i) => i !== idx);
		return {
			...prev,
			availability: {
				...prev.availability,
				[day]: {
					...prev.availability[day],
					blocks: blocks.length ? blocks : [{
						start: "09:00",
						end: "17:00"
					}]
				}
			}
		};
	});
	const save = async () => {
		setSaving(true);
		setToast(null);
		try {
			const payload = {
				doctorId,
				...form,
				specialization: form.specialization === "Other" ? form.customSpecialty || "Other" : form.specialization,
				languagesKnown: form.languagesKnown ? form.languagesKnown.split(",").map((s) => s.trim()).filter(Boolean) : [],
				licensedStates: Array.isArray(form.licensedStates) ? form.licensedStates : [],
				internationalLicenses: Array.isArray(form.internationalLicenses) ? form.internationalLicenses : [],
				experience: form.experience === "" ? void 0 : Number(form.experience),
				consultantFees: form.consultantFees === "" ? void 0 : Number(form.consultantFees)
			};
			delete payload.customSpecialty;
			delete payload.email;
			const { data } = await api.post("/api/doctor/enrollment", payload);
			setEnrollment(data?.enrollment || enrollment);
			setEditMode(false);
			setToast({
				ok: true,
				text: data?.message || "Profile saved."
			});
		} catch (err) {
			setToast({
				ok: false,
				text: err?.response?.data?.message || "Could not save profile."
			});
		} finally {
			setSaving(false);
		}
	};
	const inp = (key, placeholder = "", type = "text", autoComplete) => /* @__PURE__ */ jsx("input", {
		type,
		autoComplete,
		value: form[key] || "",
		placeholder,
		onChange: (e) => update(key, e.target.value)
	});
	const sel = (key, options, placeholder = "Select...") => /* @__PURE__ */ jsxs("select", {
		value: form[key] || "",
		onChange: (e) => update(key, e.target.value),
		children: [/* @__PURE__ */ jsx("option", {
			value: "",
			children: placeholder
		}), options.map((o) => /* @__PURE__ */ jsx("option", {
			value: o,
			children: o
		}, o))]
	});
	const stateField = () => {
		if (!form.country) return inp("state", "Select country first");
		const countryData = Country.getAllCountries().find((c) => c.isoCode === form.country);
		if (!countryData) return inp("state", "State / Province");
		const states = State.getStatesOfCountry(countryData.isoCode);
		if (states.length === 0) return inp("state", "State / Province");
		return /* @__PURE__ */ jsxs("select", {
			value: form.state || "",
			onChange: (e) => update("state", e.target.value),
			children: [/* @__PURE__ */ jsx("option", {
				value: "",
				children: "Select state..."
			}), states.map((s) => /* @__PURE__ */ jsx("option", {
				value: s.name,
				children: s.name
			}, s.isoCode))]
		});
	};
	if (loading) return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("style", { children: CSS }), /* @__PURE__ */ jsx("div", {
		style: {
			minHeight: 300,
			display: "flex",
			justifyContent: "center",
			alignItems: "center"
		},
		children: /* @__PURE__ */ jsx("div", { className: "drprofile__spinner" })
	})] });
	if (!enrollment) return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("style", { children: CSS }), /* @__PURE__ */ jsx("div", {
		style: {
			padding: 60,
			textAlign: "center",
			color: "#64748b"
		},
		children: "No profile found. Complete your enrollment first."
	})] });
	const e = enrollment;
	const source = editMode ? form : e;
	const fullName = `Dr. ${source.firstName || ""} ${source.surname || ""}`.trim() || doctor?.name || "Doctor";
	const initials = `${(source.firstName || "D")[0]}${(source.surname || "R")[0]}`.toUpperCase();
	const statusMeta = STATUS_META[e.approvalStatus] || STATUS_META.pending;
	const displayCountry = getCountryName(source.country);
	const displayState = getStateName(source.state, source.country);
	const location = [
		source.city,
		displayState,
		displayCountry
	].filter(Boolean).join(", ");
	doctor?.doctorId && `${doctor.doctorId}${slugifyDoctorName(fullName)}`;
	const languages = Array.isArray(e.languagesKnown) ? e.languagesKnown.join(", ") : e.languagesKnown;
	editMode && COUNTRY_NAME_TO_ISO[form.country];
	const editStateConfig = editMode && (form.country === "US" || form.country === "CA") ? STATE_LICENSING_COUNTRIES[form.country] : null;
	const currentStatusEventKey = (() => {
		const status = e.profileUpdateRequestStatus;
		if (!status || status === "none" || status === "pending") return null;
		return `profile-status-${doctorId}-${status}-${e.profileUpdateRequestedAt || "unknown"}`;
	})();
	const shouldShowStatusBanner = e.profileUpdateRequestStatus === "pending" || currentStatusEventKey !== null && seenStatusKey !== currentStatusEventKey;
	const markStatusSeen = () => {
		if (!currentStatusEventKey) return;
		localStorage.setItem(`profile-status-seen-${doctorId}`, currentStatusEventKey);
		setSeenStatusKey(currentStatusEventKey);
	};
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("style", { children: CSS }), /* @__PURE__ */ jsxs("div", {
		className: "drprofile__wrap",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "drprofile__topnav",
				children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("div", {
					className: "drprofile__kicker",
					children: [
						"Doctor Profile-doctordashboard",
						" ",
						editMode && /* @__PURE__ */ jsx("span", {
							style: { color: "#2563eb" },
							children: "· EDIT MODE"
						})
					]
				}), /* @__PURE__ */ jsx("h1", {
					className: "drprofile__title",
					children: fullName
				})] }), /* @__PURE__ */ jsx("div", {
					className: "drprofile__actions",
					children: editMode ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("button", {
						className: "drprofile__btn drprofile__btn-secondary",
						type: "button",
						onClick: () => {
							setEditMode(false);
							setForm({});
						},
						disabled: saving,
						children: "Cancel"
					}), /* @__PURE__ */ jsx("button", {
						className: "drprofile__btn drprofile__btn-primary",
						type: "button",
						onClick: save,
						disabled: saving,
						children: saving ? "Saving…" : "Save Changes"
					})] }) : /* @__PURE__ */ jsx("button", {
						className: "drprofile__btn drprofile__btn-soft",
						type: "button",
						onClick: beginEdit,
						children: "Edit Profile"
					})
				})]
			}),
			toast && /* @__PURE__ */ jsx("div", {
				className: "drprofile__notice",
				style: {
					background: toast.ok ? "#f0fdf4" : "#fff1f2",
					borderColor: toast.ok ? "#bbf7d0" : "#fecdd3",
					color: toast.ok ? "#166534" : "#991b1b"
				},
				children: /* @__PURE__ */ jsx("p", {
					className: "drprofile__notice-text",
					style: { fontWeight: 800 },
					children: toast.text
				})
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "drprofile__hero",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "drprofile__avatar",
						children: source.profilePhoto ? /* @__PURE__ */ jsx(SignedImage, {
							doctorId,
							field: "profilePhoto",
							alt: fullName,
							fallback: /* @__PURE__ */ jsx("span", { children: initials })
						}) : /* @__PURE__ */ jsx("span", { children: initials })
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "drprofile__hero-main",
						children: [
							/* @__PURE__ */ jsx("div", {
								className: "drprofile__hero-name",
								children: fullName
							}),
							(source.qualification || source.specialization) && /* @__PURE__ */ jsx("div", {
								className: "drprofile__hero-meta",
								children: [source.qualification, source.specialization].filter(Boolean).join(" · ")
							}),
							source.experience && /* @__PURE__ */ jsxs("div", {
								className: "drprofile__hero-meta",
								children: [source.experience, " years experience"]
							}),
							location && /* @__PURE__ */ jsx("div", {
								className: "drprofile__hero-meta",
								children: location
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "drprofile__chipbox",
						children: [/* @__PURE__ */ jsx("span", {
							className: "drprofile__chip",
							style: {
								background: statusMeta.bg,
								color: statusMeta.color
							},
							children: statusMeta.label
						}), /* @__PURE__ */ jsxs("span", {
							className: "drprofile__chip drprofile__chip-ghost",
							children: ["ID: ", doctor?.doctorId || "-"]
						})]
					})
				]
			}),
			shouldShowStatusBanner && /* @__PURE__ */ jsxs("div", {
				style: { position: "relative" },
				children: [/* @__PURE__ */ jsx(ProfileUpdateStatus, { enrollment: e }), (e.profileUpdateRequestStatus === "approved" || e.profileUpdateRequestStatus === "rejected") && /* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: markStatusSeen,
					"aria-label": "Dismiss notification",
					title: "Dismiss",
					style: {
						position: "absolute",
						top: 15,
						right: 18,
						background: "none",
						border: "none",
						cursor: "pointer",
						fontSize: 20,
						lineHeight: 1,
						color: "#94a3b8",
						padding: "2px 4px",
						borderRadius: 4,
						zIndex: 1
					},
					children: "×"
				})]
			}),
			editMode && e.approvalStatus === "approved" && /* @__PURE__ */ jsxs("div", {
				className: "drprofile__notice",
				style: {
					background: "#fffbeb",
					borderColor: "#fde68a",
					color: "#92400e"
				},
				children: [/* @__PURE__ */ jsx("p", {
					className: "drprofile__notice-title",
					children: "Admin review required"
				}), /* @__PURE__ */ jsx("p", {
					className: "drprofile__notice-text",
					children: "Saving changes submits the whole profile update for admin review. Your dashboard access remains active."
				})]
			}),
			editMode ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
				/* @__PURE__ */ jsx(EditSection, {
					icon: "📷",
					title: "Profile Photo",
					children: /* @__PURE__ */ jsx(PhotoEditor, {
						value: form.profilePhoto,
						doctorId,
						editable: true,
						onChange: (v) => update("profilePhoto", v),
						initials
					})
				}),
				/* @__PURE__ */ jsx(EditSection, {
					icon: "👤",
					title: "Personal & Contact Details",
					children: /* @__PURE__ */ jsxs("div", {
						className: "drprofile__grid-wide",
						children: [
							/* @__PURE__ */ jsx(InputField, {
								label: "First Name",
								children: inp("firstName", "First name", "text", "given-name")
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "Surname",
								children: inp("surname", "Surname", "text", "family-name")
							}),
							/* @__PURE__ */ jsxs(InputField, {
								label: "Email",
								children: [
									/* @__PURE__ */ jsx("input", {
										type: "email",
										autoComplete: "email",
										value: form.email || doctor?.email || "",
										readOnly: true,
										"aria-readonly": "true",
										title: "Use Change Email to replace your login email."
									}),
									/* @__PURE__ */ jsx("div", {
										style: {
											fontSize: 12,
											color: "#64748b",
											marginTop: 4
										},
										children: "Your verified login email. Select Change Email to update it securely using OTP verification."
									}),
									/* @__PURE__ */ jsx(ChangeEmailPanel, {
										classes: {
											input: "",
											primary: "drprofile__btn drprofile__btn-primary",
											secondary: "drprofile__btn drprofile__btn-secondary",
											error: "drprofile__field-error"
										},
										note: "Changing your email signs you out, and any unsaved profile edits on this page are lost."
									})
								]
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "Phone",
								children: /* @__PURE__ */ jsx("div", {
									className: "de-phone-input",
									children: /* @__PURE__ */ jsx(PhoneInputField, {
										value: (form.countryCode || "") + (form.phoneNumber || ""),
										onChange: (value, countryMeta) => {
											const next = splitPhoneValue(value, countryMeta);
											update("countryCode", next.countryCode);
											update("phoneNumber", next.phone);
										},
										onCountryChange: (countryMeta) => {
											setPhoneCountryCode(countryMeta.code || "auto");
											update("countryCode", countryMeta.dialCode || form.countryCode);
										},
										defaultCountry: phoneCountryCode,
										placeholder: "Mobile number",
										showCountryNameInDropdown: true
									})
								})
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "Gender",
								children: sel("gender", GENDERS)
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "Date of Birth",
								children: inp("dob", "", "date", "bday")
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "Languages Known",
								full: true,
								children: inp("languagesKnown", "English, Hindi, Spanish")
							})
						]
					})
				}),
				/* @__PURE__ */ jsx(EditSection, {
					icon: "📍",
					title: "Location",
					children: /* @__PURE__ */ jsxs("div", {
						className: "drprofile__grid-wide",
						children: [
							/* @__PURE__ */ jsx(InputField, {
								label: "Country",
								children: /* @__PURE__ */ jsxs("select", {
									value: form.country || "",
									onChange: (e) => {
										update("country", e.target.value);
										update("state", "");
										update("licensedStates", []);
									},
									children: [/* @__PURE__ */ jsx("option", {
										value: "",
										children: "Select country..."
									}), Country.getAllCountries().map((country) => /* @__PURE__ */ jsx("option", {
										value: country.isoCode,
										children: country.name
									}, country.isoCode))]
								})
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "State / Province",
								children: stateField()
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "City",
								children: inp("city", "City", "text", "address-level2")
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "ZIP / Postal",
								children: inp("zip", "ZIP", "text", "postal-code")
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "Street Address",
								full: true,
								children: inp("address", "Street address", "text", "street-address")
							})
						]
					})
				}),
				/* @__PURE__ */ jsx(EditSection, {
					icon: "🩺",
					title: "Professional Details",
					children: /* @__PURE__ */ jsxs("div", {
						className: "drprofile__grid-wide",
						children: [
							/* @__PURE__ */ jsx(InputField, {
								label: "Specialization",
								children: /* @__PURE__ */ jsxs("select", {
									value: SPECIALTIES.includes(form.specialization) ? form.specialization : form.specialization ? "Other" : "",
									onChange: (e) => {
										if (e.target.value === "Other") {
											update("specialization", "Other");
											update("customSpecialty", form.specialization && !SPECIALTIES.includes(form.specialization) ? form.specialization : "");
										} else {
											update("specialization", e.target.value);
											update("customSpecialty", "");
										}
									},
									children: [/* @__PURE__ */ jsx("option", {
										value: "",
										children: "Select specialty..."
									}), SPECIALTIES.map((s) => /* @__PURE__ */ jsx("option", {
										value: s,
										children: s
									}, s))]
								})
							}),
							(form.specialization === "Other" || form.specialization && !SPECIALTIES.includes(form.specialization)) && /* @__PURE__ */ jsx(InputField, {
								label: "Custom Specialty",
								children: inp("customSpecialty", "e.g. Sports Medicine")
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "Sub-Specialization",
								children: inp("subSpecialization", "Sub-specialization")
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "Qualification",
								children: sel("qualification", QUALIFICATIONS)
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "Experience",
								children: inp("experience", "Years", "number")
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "Medical School",
								children: inp("medicalSchool", "Medical school")
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "Graduation Year",
								children: inp("registrationYear", "YYYY")
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "Medical Council",
								children: inp("medicalCouncilName", "Council")
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "NPI",
								children: inp("medicalRegistrationNumber", "NPI number")
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "Medical License No.",
								children: inp("medicalLicense", "License number")
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "Consultation Fee",
								children: inp("consultantFees", "Fee", "number")
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "Fee Currency",
								children: sel("feeCurrency", CURRENCIES)
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "Clinic Name",
								children: inp("clinicName", "Clinic name")
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "Clinic Address",
								children: inp("clinicAddress", "Clinic address")
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "About Doctor",
								full: true,
								children: /* @__PURE__ */ jsx("textarea", {
									value: form.aboutDoctor || "",
									onChange: (e) => update("aboutDoctor", e.target.value)
								})
							}),
							editStateConfig && /* @__PURE__ */ jsx(InputField, {
								label: `${editStateConfig.plural} Licensing`,
								full: true,
								children: /* @__PURE__ */ jsx(MultiSelect, {
									items: editStateConfig.items,
									selected: Array.isArray(form.licensedStates) ? form.licensedStates : [],
									onChange: (v) => update("licensedStates", v),
									placeholder: `Select ${editStateConfig.plural.toLowerCase()}...`,
									searchPlaceholder: `Search ${editStateConfig.plural.toLowerCase()}...`
								})
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "International Medical Licenses",
								full: true,
								children: /* @__PURE__ */ jsx(MultiSelect, {
									items: COUNTRIES.filter((c) => c !== "Other" && c !== form.country),
									selected: Array.isArray(form.internationalLicenses) ? form.internationalLicenses : [],
									onChange: (v) => update("internationalLicenses", v),
									placeholder: "Select countries...",
									searchPlaceholder: "Search countries..."
								})
							})
						]
					})
				}),
				/* @__PURE__ */ jsx(EditSection, {
					icon: "📋",
					title: "Submitted Documents",
					children: /* @__PURE__ */ jsxs("div", {
						className: "drprofile__grid",
						children: [
							/* @__PURE__ */ jsx(DocumentCard, {
								editable: true,
								label: "Government ID / Nationality Proof",
								value: form.idProof,
								doctorId,
								field: "idProof",
								onChange: (v) => update("idProof", v)
							}),
							/* @__PURE__ */ jsx(DocumentCard, {
								editable: true,
								label: "Medical Degree Certificate",
								value: form.degreeFile,
								doctorId,
								field: "degreeFile",
								onChange: (v) => update("degreeFile", v)
							}),
							/* @__PURE__ */ jsx(DocumentCard, {
								editable: true,
								label: "Medical License Document",
								value: form.medicalLicenseFile,
								doctorId,
								field: "medicalLicenseFile",
								onChange: (v) => update("medicalLicenseFile", v)
							}),
							/* @__PURE__ */ jsx(DocumentCard, {
								editable: true,
								label: "Malpractice Insurance License",
								value: form.malpracticeInsuranceFile,
								doctorId,
								field: "malpracticeInsuranceFile",
								onChange: (v) => update("malpracticeInsuranceFile", v)
							})
						]
					})
				}),
				/* @__PURE__ */ jsxs(EditSection, {
					icon: "�️",
					title: "Availability Schedule",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "drprofile__field",
						style: { marginBottom: 18 },
						children: [/* @__PURE__ */ jsx("label", { children: "Timezone" }), /* @__PURE__ */ jsxs("select", {
							value: form.timezone || "",
							onChange: (e) => update("timezone", e.target.value),
							children: [
								/* @__PURE__ */ jsx("option", {
									value: "",
									children: "Select timezone..."
								}),
								form.timezone && !TIMEZONES.includes(form.timezone) && /* @__PURE__ */ jsxs("option", {
									value: form.timezone,
									children: [
										"🌐 ",
										form.timezone,
										" (current)"
									]
								}),
								TIMEZONES.map((t) => /* @__PURE__ */ jsx("option", {
									value: t,
									children: t
								}, t))
							]
						})]
					}), DAYS.map((day) => {
						const d = form.availability?.[day] ?? DEFAULT_DAY_BLOCK;
						return /* @__PURE__ */ jsxs("div", {
							className: `drprofile__avail-day${d.enabled ? " drprofile__avail-day-on" : ""}`,
							children: [/* @__PURE__ */ jsxs("div", {
								className: "drprofile__avail-header",
								children: [/* @__PURE__ */ jsx("span", {
									className: "drprofile__avail-name",
									children: day
								}), /* @__PURE__ */ jsx("button", {
									type: "button",
									className: `drprofile__avail-toggle${d.enabled ? " on" : ""}`,
									onClick: () => toggleAvailDay(day),
									"aria-label": `Toggle ${day}`
								})]
							}), d.enabled && /* @__PURE__ */ jsxs("div", { children: [d.blocks.map((block, i) => /* @__PURE__ */ jsxs("div", {
								className: "drprofile__time-block",
								children: [
									/* @__PURE__ */ jsx("input", {
										type: "time",
										className: "drprofile__time-input",
										value: block.start,
										onChange: (e) => updateAvailBlock(day, i, "start", e.target.value)
									}),
									/* @__PURE__ */ jsx("span", {
										className: "drprofile__time-sep",
										children: "to"
									}),
									/* @__PURE__ */ jsx("input", {
										type: "time",
										className: "drprofile__time-input",
										value: block.end,
										onChange: (e) => updateAvailBlock(day, i, "end", e.target.value)
									}),
									d.blocks.length > 1 && /* @__PURE__ */ jsx("button", {
										type: "button",
										className: "drprofile__btn drprofile__btn-secondary",
										style: {
											padding: "4px 10px",
											fontSize: 12
										},
										onClick: () => removeAvailBlock(day, i),
										children: "✕"
									})
								]
							}, i)), /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "drprofile__btn drprofile__btn-soft",
								style: {
									marginTop: 4,
									padding: "5px 12px",
									fontSize: 12
								},
								onClick: () => addAvailBlock(day),
								children: "+ Add Time Block"
							})] })]
						}, day);
					})]
				}),
				/* @__PURE__ */ jsx(EditSection, {
					icon: "�💳",
					title: "Payout Information",
					children: /* @__PURE__ */ jsxs("div", {
						className: "drprofile__grid-wide",
						children: [
							/* @__PURE__ */ jsx(InputField, {
								label: "Bank Name",
								children: inp("bankName", "Bank name")
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "Account Number",
								children: inp("accountNumber", "Account number")
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "SWIFT / BIC",
								children: inp("ifscCode", "SWIFT / BIC")
							}),
							/* @__PURE__ */ jsx(InputField, {
								label: "PayPal ID",
								children: inp("paypalId", "PayPal ID")
							})
						]
					})
				})
			] }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
				/* @__PURE__ */ jsxs(Section, {
					icon: "👤",
					title: "Personal & Contact Details",
					children: [
						e.profilePhoto ? /* @__PURE__ */ jsxs("div", {
							style: {
								display: "flex",
								alignItems: "center",
								gap: 16,
								padding: "14px 18px",
								background: "#f0fdf4",
								border: "1px solid #86efac",
								borderRadius: 10,
								marginBottom: 24
							},
							children: [/* @__PURE__ */ jsx("div", {
								className: "drprofile__avatar",
								style: {
									width: 64,
									height: 64,
									border: "2.5px solid #16a34a",
									background: "#e2e8f0"
								},
								children: /* @__PURE__ */ jsx(SignedImage, {
									doctorId,
									field: "profilePhoto",
									alt: fullName,
									fallback: /* @__PURE__ */ jsx("span", { children: initials })
								})
							}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("div", {
								style: {
									fontSize: 13,
									fontWeight: 800,
									color: "#166534",
									display: "flex",
									alignItems: "center",
									gap: 6
								},
								children: [/* @__PURE__ */ jsx("span", { children: "✅" }), " Profile Photo Uploaded"]
							}), /* @__PURE__ */ jsx("button", {
								className: "drprofile__btn drprofile__btn-secondary",
								style: { marginTop: 8 },
								type: "button",
								onClick: async () => window.open(await getDoctorDocumentUrl(doctorId, "profilePhoto"), "_blank", "noopener,noreferrer"),
								children: "View full size"
							})] })]
						}) : /* @__PURE__ */ jsx("div", {
							style: {
								padding: "12px 16px",
								background: "#fafafa",
								border: "1px dashed #e2e8f0",
								borderRadius: 10,
								marginBottom: 24,
								fontSize: 13,
								color: "#94a3b8"
							},
							children: "No profile photo uploaded."
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "drprofile__grid-read",
							style: { marginBottom: 20 },
							children: [
								/* @__PURE__ */ jsx(ReadField, {
									label: "First Name",
									value: e.firstName
								}),
								/* @__PURE__ */ jsx(ReadField, {
									label: "Surname",
									value: e.surname
								}),
								/* @__PURE__ */ jsx(ReadField, {
									label: "Email",
									value: e.email || doctor?.email
								}),
								/* @__PURE__ */ jsx(ReadField, {
									label: "Mobile",
									value: [e.countryCode, e.phoneNumber].filter(Boolean).join(" ")
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "drprofile__grid-read",
							children: [
								/* @__PURE__ */ jsx(ReadField, {
									label: "Gender",
									value: e.gender
								}),
								/* @__PURE__ */ jsx(ReadField, {
									label: "Date of Birth",
									value: e.dob
								}),
								/* @__PURE__ */ jsx(ReadField, {
									label: "Languages",
									value: languages,
									span2: true
								})
							]
						})
					]
				}),
				/* @__PURE__ */ jsxs(Section, {
					icon: "📍",
					title: "Location",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "drprofile__grid-read",
						style: { marginBottom: 20 },
						children: [
							/* @__PURE__ */ jsx(ReadField, {
								label: "Country",
								value: getCountryName(e.country)
							}),
							/* @__PURE__ */ jsx(ReadField, {
								label: "State",
								value: getStateName(e.state, e.country)
							}),
							/* @__PURE__ */ jsx(ReadField, {
								label: "City",
								value: e.city
							}),
							/* @__PURE__ */ jsx(ReadField, {
								label: "ZIP / Postal",
								value: e.zip
							})
						]
					}), /* @__PURE__ */ jsx("div", {
						className: "drprofile__grid-read",
						children: /* @__PURE__ */ jsx(ReadField, {
							label: "Street Address",
							value: e.address,
							full: true
						})
					})]
				}),
				/* @__PURE__ */ jsxs(Section, {
					icon: "🩺",
					title: "Professional Details",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "drprofile__grid-read",
							style: { marginBottom: 20 },
							children: [
								/* @__PURE__ */ jsx(ReadField, {
									label: "Specialization",
									value: e.specialization
								}),
								/* @__PURE__ */ jsx(ReadField, {
									label: "Sub-Specialization",
									value: e.subSpecialization
								}),
								/* @__PURE__ */ jsx(ReadField, {
									label: "Qualification",
									value: e.qualification
								}),
								/* @__PURE__ */ jsx(ReadField, {
									label: "Experience",
									value: e.experience ? `${e.experience} years` : ""
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "drprofile__grid-read",
							style: { marginBottom: 20 },
							children: [
								/* @__PURE__ */ jsx(ReadField, {
									label: "Medical School",
									value: e.medicalSchool
								}),
								/* @__PURE__ */ jsx(ReadField, {
									label: "Graduation Year",
									value: e.registrationYear
								}),
								/* @__PURE__ */ jsx(ReadField, {
									label: "Medical Council",
									value: e.medicalCouncilName
								}),
								/* @__PURE__ */ jsx(ReadField, {
									label: "NPI",
									value: e.medicalRegistrationNumber
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "drprofile__grid-read",
							style: { marginBottom: 20 },
							children: [/* @__PURE__ */ jsx(ReadField, {
								label: "Medical License No.",
								value: e.medicalLicense
							}), /* @__PURE__ */ jsx(ReadField, {
								label: "Consultation Fee",
								value: e.consultantFees ? `${e.feeCurrency || "USD"} ${e.consultantFees}` : ""
							})]
						}),
						(e.country === "US" || e.country === "CA") && (Array.isArray(e.licensedStates) ? e.licensedStates : e.state ? [e.state] : []).length > 0 && /* @__PURE__ */ jsxs("div", {
							style: {
								marginTop: 6,
								marginBottom: 16
							},
							children: [/* @__PURE__ */ jsx("div", {
								style: {
									fontSize: 11,
									fontWeight: 800,
									color: "#64748b",
									textTransform: "uppercase",
									letterSpacing: "0.05em",
									marginBottom: 8
								},
								children: "State/Territory Licensing"
							}), /* @__PURE__ */ jsx("div", {
								style: {
									display: "flex",
									flexWrap: "wrap",
									gap: 8
								},
								children: (Array.isArray(e.licensedStates) ? e.licensedStates : e.state ? [e.state] : []).map((stateName) => /* @__PURE__ */ jsx("span", {
									style: {
										display: "inline-flex",
										alignItems: "center",
										padding: "4px 12px",
										background: "#f8fafc",
										border: "1px solid #cbd5e1",
										borderRadius: 20,
										fontSize: 13,
										color: "#334155",
										fontWeight: 600
									},
									children: stateName
								}, stateName))
							})]
						}),
						Array.isArray(e.internationalLicenses) && e.internationalLicenses.length > 0 && /* @__PURE__ */ jsxs("div", {
							style: {
								marginTop: 6,
								marginBottom: 16
							},
							children: [/* @__PURE__ */ jsx("div", {
								style: {
									fontSize: 11,
									fontWeight: 800,
									color: "#64748b",
									textTransform: "uppercase",
									letterSpacing: "0.05em",
									marginBottom: 8
								},
								children: "International Medical Licenses"
							}), /* @__PURE__ */ jsx("div", {
								style: {
									display: "flex",
									flexWrap: "wrap",
									gap: 8
								},
								children: e.internationalLicenses.map((country) => /* @__PURE__ */ jsx("span", {
									style: {
										display: "inline-flex",
										alignItems: "center",
										padding: "4px 12px",
										background: "#eff6ff",
										border: "1px solid #bfdbfe",
										borderRadius: 20,
										fontSize: 13,
										color: "#1d4ed8",
										fontWeight: 600
									},
									children: country
								}, country))
							})]
						}),
						/* @__PURE__ */ jsx("div", {
							className: "drprofile__subsec",
							children: "Clinic / Practice"
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "drprofile__grid-read",
							children: [/* @__PURE__ */ jsx(ReadField, {
								label: "Clinic Name",
								value: e.clinicName
							}), /* @__PURE__ */ jsx(ReadField, {
								label: "Clinic Address",
								value: e.clinicAddress,
								span2: true
							})]
						}),
						e.aboutDoctor && /* @__PURE__ */ jsx("p", {
							style: {
								margin: "20px 0 0",
								paddingTop: 16,
								borderTop: "1px solid #f1f5f9",
								fontSize: 14,
								color: "#334155",
								lineHeight: 1.7
							},
							children: e.aboutDoctor
						})
					]
				}),
				/* @__PURE__ */ jsx(Section, {
					icon: "📋",
					title: "Submitted Documents",
					children: /* @__PURE__ */ jsxs("div", {
						className: "drprofile__grid",
						children: [
							/* @__PURE__ */ jsx(DocumentCard, {
								label: "Government ID / Nationality Proof",
								value: e.idProof,
								doctorId,
								field: "idProof"
							}),
							/* @__PURE__ */ jsx(DocumentCard, {
								label: "Medical Degree Certificate",
								value: e.degreeFile,
								doctorId,
								field: "degreeFile"
							}),
							/* @__PURE__ */ jsx(DocumentCard, {
								label: "Medical License Document",
								value: e.medicalLicenseFile,
								doctorId,
								field: "medicalLicenseFile"
							}),
							/* @__PURE__ */ jsx(DocumentCard, {
								label: "Malpractice Insurance License",
								value: e.malpracticeInsuranceFile,
								doctorId,
								field: "malpracticeInsuranceFile"
							})
						]
					})
				}),
				/* @__PURE__ */ jsxs(Section, {
					icon: "🗓️",
					title: "Availability Schedule",
					children: [e.timezone && /* @__PURE__ */ jsxs("div", {
						style: {
							marginBottom: 14,
							fontSize: 13,
							fontWeight: 700,
							color: "#1d4ed8"
						},
						children: ["Timezone: ", e.timezone]
					}), e.availability && typeof e.availability === "object" && Object.keys(e.availability).length > 0 ? /* @__PURE__ */ jsx("div", {
						className: "drprofile__grid",
						children: DAYS.map((day) => {
							const d = e.availability?.[day];
							if (!d) return null;
							return /* @__PURE__ */ jsxs("div", {
								style: {
									padding: "12px 16px",
									borderRadius: 10,
									border: `1.5px solid ${d.enabled ? "#bfdbfe" : "#e2e8f0"}`,
									background: d.enabled ? "#eff6ff" : "#f8fafc"
								},
								children: [/* @__PURE__ */ jsx("div", {
									style: {
										fontWeight: 800,
										fontSize: 13,
										color: d.enabled ? "#1d4ed8" : "#94a3b8",
										marginBottom: d.enabled ? 8 : 0
									},
									children: day
								}), d.enabled && Array.isArray(d.blocks) && d.blocks.map((b, i) => /* @__PURE__ */ jsxs("div", {
									style: {
										fontSize: 12,
										color: "#334155",
										fontWeight: 600
									},
									children: [
										b.start,
										" - ",
										b.end
									]
								}, `${b.start}-${b.end}-${i}`))]
							}, day);
						})
					}) : /* @__PURE__ */ jsx("p", {
						style: {
							color: "#94a3b8",
							fontSize: 14,
							fontStyle: "italic"
						},
						children: "No availability schedule submitted."
					})]
				}),
				/* @__PURE__ */ jsx(Section, {
					icon: "💳",
					title: "Payout Information",
					children: /* @__PURE__ */ jsxs("div", {
						className: "drprofile__grid-read",
						children: [
							/* @__PURE__ */ jsx(ReadField, {
								label: "Bank Name",
								value: e.bankName
							}),
							/* @__PURE__ */ jsx(ReadField, {
								label: "Account Number",
								value: e.accountNumber
							}),
							/* @__PURE__ */ jsx(ReadField, {
								label: "SWIFT / BIC",
								value: e.ifscCode
							}),
							/* @__PURE__ */ jsx(ReadField, {
								label: "PayPal ID",
								value: e.paypalId
							})
						]
					})
				})
			] }),
			/* @__PURE__ */ jsx(MySignatureCard, {})
		]
	})] });
}
//#endregion
export { DoctorProfile as default };
