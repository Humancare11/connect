import { i as normalizeFileUrl, t as api } from "./api-Hy3yifFV.js";
import { f as useConfirm } from "../entry-server.js";
import { t as uploadFileDirectToS3 } from "./directUpload-4hQNTDp5.js";
import { n as PhoneInputField, t as COUNTRIES } from "./PhoneInputField-DaEJE0om.js";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { Country, State } from "country-state-city";
//#region src/pages/admin/AdminDoctorProfile.jsx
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
	return COUNTRIES.find((c) => c.dial === cleanDial)?.code || "auto";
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
	"Others"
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
	}
};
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
	"Pacific/Guam (ChST)"
];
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
	none: {
		label: "No Active Request",
		bg: "#f8fafc",
		color: "#64748b"
	},
	new_enrollment: {
		label: "New Enrollment",
		bg: "#eff6ff",
		color: "#1d4ed8"
	},
	profile_update: {
		label: "Profile Update Request",
		bg: "#fef3c7",
		color: "#92400e"
	},
	profile_delete: {
		label: "Profile Delete Request",
		bg: "#fee2e2",
		color: "#991b1b"
	}
};
var STEP_LABELS = [
	"Identity",
	"Professional",
	"Availability",
	"Payout",
	"Submitted"
];
function getProgress(e) {
	if (!e) return {
		completedSteps: 0,
		currentStep: 1,
		status: "pending"
	};
	const completedSteps = Math.max(0, Math.min(5, Number(e.completedSteps) || 0));
	const currentStep = Math.max(1, Math.min(5, Number(e.currentStep) || 1));
	const applicationStatus = String(e.applicationStatus || "").trim().toLowerCase();
	return {
		completedSteps,
		currentStep,
		status: applicationStatus === "approved" ? "approved" : applicationStatus === "rejected" ? "rejected" : applicationStatus === "pending" ? "pending" : e.approvalStatus === "approved" ? "approved" : e.approvalStatus === "rejected" ? "rejected" : "pending",
		currentStepLabel: e.currentStepLabel || STEP_LABELS[Math.max(0, currentStep - 1)]
	};
}
function getRequestType(e) {
	if (!e) return "none";
	if (e.profileDeleteRequestStatus === "pending") return "profile_delete";
	if (e.pendingRequestType === "profile_delete") return "profile_delete";
	if (e.pendingRequestType === "profile_update") return "profile_update";
	if (e.pendingRequestType === "new_enrollment") return "new_enrollment";
	return "none";
}
function formatDateTime(value) {
	if (!value) return "";
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "";
	return date.toLocaleString(void 0, {
		dateStyle: "medium",
		timeStyle: "short"
	});
}
function wasUpdatedAfterCreation(createdAt, updatedAt) {
	if (!createdAt || !updatedAt) return false;
	const created = new Date(createdAt).getTime();
	const updated = new Date(updatedAt).getTime();
	if (Number.isNaN(created) || Number.isNaN(updated)) return false;
	return updated - created > 5e3;
}
var NARROW_QUERY = "(max-width: 1023px)";
function useIsNarrow() {
	const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(NARROW_QUERY).matches);
	useEffect(() => {
		if (!window.matchMedia) return void 0;
		const mq = window.matchMedia(NARROW_QUERY);
		const onChange = () => setNarrow(mq.matches);
		mq.addEventListener("change", onChange);
		return () => mq.removeEventListener("change", onChange);
	}, []);
	return narrow;
}
function Section({ icon, title, children, accent, collapsible }) {
	const narrow = useIsNarrow();
	const [open, setOpen] = useState(false);
	const canCollapse = Boolean(collapsible) && narrow;
	const show = !canCollapse || open;
	return /* @__PURE__ */ jsxs("div", {
		style: {
			background: "#fff",
			border: `1px solid ${accent ? "#bfdbfe" : "#e2e8f0"}`,
			borderRadius: 14,
			overflow: "visible",
			marginBottom: 20
		},
		children: [/* @__PURE__ */ jsxs(canCollapse ? "button" : "div", {
			className: `adp-dp-sec-head${canCollapse ? " adp-dp-sec-head--btn" : ""}`,
			...canCollapse ? {
				type: "button",
				"aria-expanded": open,
				onClick: () => setOpen((v) => !v)
			} : {},
			style: {
				borderBottom: show ? "1px solid #f1f5f9" : "0",
				display: "flex",
				alignItems: "center",
				gap: 10,
				background: accent ? "#eff6ff" : "#f8fafc"
			},
			children: [
				/* @__PURE__ */ jsx("span", {
					style: { fontSize: 18 },
					children: icon
				}),
				/* @__PURE__ */ jsx("h4", {
					style: {
						margin: 0,
						fontSize: 14,
						fontWeight: 700,
						color: accent ? "#1d4ed8" : "#223a5e"
					},
					children: title
				}),
				accent && /* @__PURE__ */ jsx("span", {
					style: {
						marginLeft: "auto",
						fontSize: 11,
						color: "#2563eb",
						fontWeight: 700,
						background: "#dbeafe",
						padding: "2px 10px",
						borderRadius: 50
					},
					children: "EDITING"
				}),
				canCollapse && /* @__PURE__ */ jsx("span", {
					"aria-hidden": "true",
					style: {
						marginLeft: "auto",
						fontSize: 18,
						lineHeight: 1,
						color: "#64748b",
						transform: open ? "rotate(90deg)" : "none",
						transition: "transform 0.15s"
					},
					children: "›"
				})
			]
		}), show && /* @__PURE__ */ jsx("div", {
			className: "adp-dp-sec-body",
			children
		})]
	});
}
function Field({ label, value, full }) {
	return /* @__PURE__ */ jsxs("div", {
		style: {
			display: "flex",
			flexDirection: "column",
			gap: 3,
			gridColumn: full ? "1/-1" : void 0,
			minWidth: 0
		},
		children: [/* @__PURE__ */ jsx("span", {
			style: {
				fontSize: 11,
				fontWeight: 700,
				color: "#94a3b8",
				textTransform: "uppercase",
				letterSpacing: "0.05em"
			},
			children: label
		}), /* @__PURE__ */ jsx("span", {
			style: {
				fontSize: 14,
				color: value ? "#0f172a" : "#cbd5e1",
				fontStyle: value ? "normal" : "italic",
				overflowWrap: "anywhere"
			},
			children: value || "—"
		})]
	});
}
var REFERRAL_LABELS = {
	indeed: "Indeed",
	facebook: "Facebook",
	instagram: "Instagram",
	linkedin: "LinkedIn",
	ai: "AI (ChatGPT, Claude, etc.)",
	google: "Google",
	others: "Others"
};
var IMAGE_EXTS = new Set([
	"jpg",
	"jpeg",
	"png",
	"gif",
	"webp",
	"svg",
	"bmp"
]);
var DOCUMENT_FIELDS = new Set([
	"profilePhoto",
	"idProof",
	"degreeFile",
	"medicalLicenseFile",
	"malpracticeInsuranceFile"
]);
function formatChangeValue(value) {
	if (value === void 0 || value === null || value === "") return "—";
	if (Array.isArray(value)) return value.length ? value.join(", ") : "—";
	if (typeof value === "object") return JSON.stringify(value);
	return String(value);
}
function ProfileChangeSummary({ changes = [], requestedAt }) {
	if (!Array.isArray(changes) || changes.length === 0) return null;
	const AVAIL_FIELDS = new Set(["availability", "timezone"]);
	const docChanges = changes.filter((c) => DOCUMENT_FIELDS.has(c.field));
	const availChanges = changes.filter((c) => AVAIL_FIELDS.has(c.field));
	const textChanges = changes.filter((c) => !DOCUMENT_FIELDS.has(c.field) && !AVAIL_FIELDS.has(c.field));
	const displayCount = textChanges.length + (availChanges.length > 0 ? 1 : 0) + (docChanges.length > 0 ? 1 : 0);
	return /* @__PURE__ */ jsxs(Section, {
		icon: "📝",
		title: "Profile Changes Submitted by Doctor",
		children: [/* @__PURE__ */ jsxs("div", {
			style: {
				background: "#fffbeb",
				border: "1px solid #fde68a",
				borderRadius: 10,
				padding: "12px 16px",
				marginBottom: 14
			},
			children: [/* @__PURE__ */ jsxs("div", {
				style: {
					fontSize: 13,
					fontWeight: 700,
					color: "#92400e"
				},
				children: [
					displayCount,
					" field",
					displayCount === 1 ? "" : "s",
					" changed"
				]
			}), requestedAt && /* @__PURE__ */ jsxs("div", {
				style: {
					fontSize: 12,
					color: "#a16207",
					marginTop: 3
				},
				children: ["Submitted ", new Date(requestedAt).toLocaleString()]
			})]
		}), /* @__PURE__ */ jsxs("div", {
			style: {
				display: "flex",
				flexDirection: "column",
				gap: 10
			},
			children: [
				textChanges.map((change) => /* @__PURE__ */ jsxs("div", {
					style: {
						border: "1px solid #e2e8f0",
						borderRadius: 10,
						overflow: "hidden",
						background: "#fff"
					},
					children: [/* @__PURE__ */ jsx("div", {
						style: {
							padding: "10px 14px",
							borderBottom: "1px solid #f1f5f9",
							background: "#f8fafc",
							fontSize: 13,
							fontWeight: 800,
							color: "#334155"
						},
						children: change.label || change.field
					}), /* @__PURE__ */ jsxs("div", {
						className: "adp-dp-diff",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "adp-dp-diff-before",
							children: [/* @__PURE__ */ jsx("div", {
								style: {
									fontSize: 11,
									fontWeight: 800,
									color: "#94a3b8",
									textTransform: "uppercase",
									marginBottom: 5
								},
								children: "Before"
							}), /* @__PURE__ */ jsx("div", {
								style: {
									fontSize: 13,
									color: "#475569",
									lineHeight: 1.5,
									whiteSpace: "pre-wrap",
									wordBreak: "break-word"
								},
								children: formatChangeValue(change.previousValue)
							})]
						}), /* @__PURE__ */ jsxs("div", {
							style: {
								padding: "12px 14px",
								background: "#f0fdf4"
							},
							children: [/* @__PURE__ */ jsx("div", {
								style: {
									fontSize: 11,
									fontWeight: 800,
									color: "#16a34a",
									textTransform: "uppercase",
									marginBottom: 5
								},
								children: "After"
							}), /* @__PURE__ */ jsx("div", {
								style: {
									fontSize: 13,
									color: "#14532d",
									lineHeight: 1.5,
									whiteSpace: "pre-wrap",
									wordBreak: "break-word"
								},
								children: formatChangeValue(change.newValue)
							})]
						})]
					})]
				}, change.field)),
				availChanges.length > 0 && /* @__PURE__ */ jsxs("div", {
					style: {
						border: "1px solid #e2e8f0",
						borderRadius: 10,
						overflow: "hidden",
						background: "#fff"
					},
					children: [/* @__PURE__ */ jsx("div", {
						style: {
							padding: "10px 14px",
							borderBottom: "1px solid #f1f5f9",
							background: "#f8fafc",
							fontSize: 13,
							fontWeight: 800,
							color: "#334155"
						},
						children: "Availability Schedule Updated"
					}), /* @__PURE__ */ jsxs("div", {
						style: {
							padding: "12px 14px",
							fontSize: 13,
							color: "#475569",
							lineHeight: 1.6
						},
						children: [availChanges.map((c) => c.label || c.field).join(", "), " — new schedule submitted."]
					})]
				}),
				docChanges.length > 0 && /* @__PURE__ */ jsxs("div", {
					style: {
						border: "1px solid #e2e8f0",
						borderRadius: 10,
						overflow: "hidden",
						background: "#fff"
					},
					children: [/* @__PURE__ */ jsx("div", {
						style: {
							padding: "10px 14px",
							borderBottom: "1px solid #f1f5f9",
							background: "#f8fafc",
							fontSize: 13,
							fontWeight: 800,
							color: "#334155"
						},
						children: "Uploaded Files Edited"
					}), /* @__PURE__ */ jsxs("div", {
						style: {
							padding: "12px 14px",
							fontSize: 13,
							color: "#475569",
							lineHeight: 1.6
						},
						children: [docChanges.map((c) => c.label || c.field).join(", "), " — new file(s) submitted."]
					})]
				})
			]
		})]
	});
}
function getFileType(url) {
	if (!url) return "other";
	const ext = url.split("?")[0].split(".").pop().toLowerCase();
	if (IMAGE_EXTS.has(ext)) return "image";
	if (ext === "pdf") return "pdf";
	return "other";
}
function displayFileName(value) {
	if (!value) return "";
	const raw = String(value);
	try {
		const url = new URL(raw);
		return decodeURIComponent(url.pathname.split("/").pop() || "document").replace(/^\d{10,}-[a-f0-9]+-/, "") || "document";
	} catch {
		return decodeURIComponent(raw.split("?")[0].split("/").pop() || "document").replace(/^\d{10,}-[a-f0-9]+-/, "") || "document";
	}
}
function escapeHtml(value) {
	return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
async function getAdminDocumentAccessUrl(enrollmentId, field) {
	const { data } = await api.get(`/api/admin/doctors/${enrollmentId}/documents/${field}/access-url`);
	return data.url;
}
function SignedDocumentButton({ enrollmentId, field, label, style }) {
	const [opening, setOpening] = useState(false);
	const [error, setError] = useState("");
	const openDocument = async () => {
		if (!enrollmentId || !DOCUMENT_FIELDS.has(field)) return;
		setOpening(true);
		setError("");
		const opened = window.open("", "_blank");
		if (opened) {
			opened.opener = null;
			opened.document.write("<!doctype html><title>Opening document</title><body style=\"font-family: var(--font-secondary);padding:24px;color:#334155\">Opening document...</body>");
		}
		try {
			const signedUrl = await getAdminDocumentAccessUrl(enrollmentId, field);
			if (opened) opened.location.href = signedUrl;
			else throw new Error("Popup blocked. Please allow popups and try again.");
		} catch (err) {
			const message = err?.response?.data?.msg || err?.message || "Could not open document.";
			if (opened) {
				opened.document.open();
				opened.document.write(`<!doctype html><title>Document error</title><body style="font-family: var(--font-secondary);padding:24px;color:#991b1b">${escapeHtml(message)}</body>`);
				opened.document.close();
			}
			setError(message);
		} finally {
			setOpening(false);
		}
	};
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("button", {
		type: "button",
		onClick: openDocument,
		disabled: opening,
		style: style || {
			display: "flex",
			alignItems: "center",
			justifyContent: "center",
			gap: 7,
			padding: "9px 14px",
			background: "#2563eb",
			color: "#fff",
			border: "none",
			borderRadius: 8,
			fontSize: 13,
			fontWeight: 700,
			cursor: opening ? "wait" : "pointer",
			fontFamily: "inherit"
		},
		children: opening ? "Opening..." : label
	}), error && /* @__PURE__ */ jsx("div", {
		style: {
			fontSize: 12,
			color: "#dc2626",
			marginTop: 6
		},
		children: error
	})] });
}
function SignedImage({ enrollmentId, field, alt, style, fallback }) {
	const [src, setSrc] = useState("");
	const [failed, setFailed] = useState(false);
	useEffect(() => {
		let alive = true;
		setSrc("");
		setFailed(false);
		if (!enrollmentId || !DOCUMENT_FIELDS.has(field)) return void 0;
		getAdminDocumentAccessUrl(enrollmentId, field).then((url) => {
			if (alive) setSrc(url);
		}).catch(() => {
			if (alive) setFailed(true);
		});
		return () => {
			alive = false;
		};
	}, [enrollmentId, field]);
	if (failed) return fallback || null;
	if (!src) return fallback || null;
	return /* @__PURE__ */ jsx("img", {
		decoding: "async",
		src,
		alt,
		style,
		onError: () => setFailed(true)
	});
}
function DocItem({ label, filename, enrollmentId, field }) {
	const fileType = filename ? getFileType(filename) : "other";
	const isImage = fileType === "image";
	const isPdf = fileType === "pdf";
	const displayName = filename ? displayFileName(filename) : "";
	return /* @__PURE__ */ jsxs("div", {
		style: {
			display: "flex",
			flexDirection: "column",
			gap: 12,
			padding: "16px 18px",
			background: filename ? "#f0fdf4" : "#fafafa",
			border: `1.5px solid ${filename ? "#86efac" : "#e2e8f0"}`,
			borderRadius: 12
		},
		children: [/* @__PURE__ */ jsxs("div", {
			style: {
				display: "flex",
				alignItems: "flex-start",
				gap: 10
			},
			children: [
				/* @__PURE__ */ jsx("span", {
					style: {
						fontSize: 13,
						lineHeight: 1,
						flexShrink: 0,
						marginTop: 2,
						fontWeight: 800,
						color: "#2563eb"
					},
					children: filename ? isImage ? "IMG" : isPdf ? "PDF" : "DOC" : "-"
				}),
				/* @__PURE__ */ jsxs("div", {
					style: {
						flex: 1,
						minWidth: 0
					},
					children: [/* @__PURE__ */ jsx("div", {
						style: {
							fontSize: 11,
							fontWeight: 700,
							color: "#64748b",
							textTransform: "uppercase",
							letterSpacing: "0.05em",
							marginBottom: 4
						},
						children: label
					}), /* @__PURE__ */ jsx("div", {
						style: {
							fontSize: 13,
							color: filename ? "#1e293b" : "#94a3b8",
							fontStyle: filename ? "normal" : "italic",
							wordBreak: "break-all",
							lineHeight: 1.5
						},
						children: filename ? displayName : "Not uploaded"
					})]
				}),
				filename && /* @__PURE__ */ jsx("span", {
					style: {
						fontSize: 11,
						background: "#dcfce7",
						color: "#166534",
						padding: "3px 10px",
						borderRadius: 50,
						fontWeight: 700,
						flexShrink: 0
					},
					children: "Submitted"
				})
			]
		}), filename ? /* @__PURE__ */ jsx(SignedDocumentButton, {
			enrollmentId,
			field,
			label: isImage ? "Open Full Image" : isPdf ? "Open PDF" : "View Document"
		}) : /* @__PURE__ */ jsx("div", {
			style: {
				fontSize: 12,
				color: "#94a3b8",
				padding: "6px 0",
				textAlign: "center",
				fontStyle: "italic"
			},
			children: "no document provided"
		})]
	});
}
function ProgressBar({ progress }) {
	const color = progress.status === "approved" ? "#16a34a" : progress.status === "rejected" ? "#ef4444" : "#2563eb";
	return /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
		style: {
			display: "flex",
			gap: 4,
			marginBottom: 6
		},
		children: STEP_LABELS.map((label, idx) => {
			const done = idx + 1 <= progress.completedSteps;
			const active = idx + 1 === progress.currentStep && !done;
			return /* @__PURE__ */ jsx("div", {
				title: `Step ${idx + 1}: ${label}`,
				style: {
					flex: 1,
					height: 7,
					borderRadius: 4,
					background: done ? color : active ? "#fbbf24" : "#e2e8f0",
					transition: "all 0.3s"
				}
			}, label);
		})
	}), /* @__PURE__ */ jsxs("div", {
		style: {
			display: "flex",
			justifyContent: "space-between"
		},
		children: [/* @__PURE__ */ jsxs("span", {
			style: {
				fontSize: 11,
				fontWeight: 700,
				color: "#64748b"
			},
			children: [progress.completedSteps, "/5 STEPS COMPLETED"]
		}), /* @__PURE__ */ jsxs("span", {
			style: {
				fontSize: 11,
				color: "#94a3b8"
			},
			children: ["Current: ", progress.currentStepLabel]
		})]
	})] });
}
function AdminPhotoUpload({ currentUrl, onChange, enrollmentId }) {
	const ref = useRef();
	const [uploading, setUploading] = useState(false);
	const [preview, setPreview] = useState(null);
	const [localUrl, setLocalUrl] = useState(currentUrl || "");
	const [err, setErr] = useState("");
	useEffect(() => () => {
		if (preview) URL.revokeObjectURL(preview);
	}, []);
	const handleFile = async (raw) => {
		if (!raw) return;
		if (!raw.type.startsWith("image/")) {
			setErr("Please select an image (JPG, PNG, WebP).");
			return;
		}
		setErr("");
		if (preview) URL.revokeObjectURL(preview);
		setPreview(URL.createObjectURL(raw));
		setUploading(true);
		try {
			const uploaded = await uploadFileDirectToS3(raw, {
				ownerType: "doctor",
				ownerId: enrollmentId
			});
			setLocalUrl(uploaded.key);
			onChange(uploaded.key);
		} catch {
			setErr("Upload failed — please try again.");
		} finally {
			setUploading(false);
		}
	};
	const normalizedLocalUrl = normalizeFileUrl(localUrl);
	const isDirectUrl = normalizedLocalUrl && (normalizedLocalUrl.startsWith("http://") || normalizedLocalUrl.startsWith("https://") || normalizedLocalUrl.startsWith("/api/"));
	const imgSrc = preview || (isDirectUrl ? normalizedLocalUrl : null);
	return /* @__PURE__ */ jsxs("div", {
		style: {
			display: "flex",
			alignItems: "center",
			gap: 20,
			padding: 16,
			background: "#f8fafc",
			borderRadius: 12,
			border: "1.5px solid #e2e8f0",
			flexWrap: "wrap"
		},
		children: [
			/* @__PURE__ */ jsxs("div", {
				role: "button",
				tabIndex: 0,
				onKeyDown: (e) => {
					if (e.target !== e.currentTarget) return;
					if (e.key === "Enter" || e.key === " ") {
						e.preventDefault();
						(() => !uploading && ref.current?.click())(e);
					}
				},
				style: {
					width: 90,
					height: 90,
					borderRadius: "50%",
					overflow: "hidden",
					border: `2.5px solid ${localUrl ? "#2563eb" : "#e2e8f0"}`,
					background: "#e2e8f0",
					flexShrink: 0,
					cursor: uploading ? "default" : "pointer",
					position: "relative",
					display: "flex",
					alignItems: "center",
					justifyContent: "center"
				},
				onClick: () => !uploading && ref.current?.click(),
				children: [imgSrc ? /* @__PURE__ */ jsx("img", {
					decoding: "async",
					src: imgSrc,
					alt: "Profile",
					style: {
						width: "100%",
						height: "100%",
						objectFit: "cover"
					}
				}) : localUrl && enrollmentId ? /* @__PURE__ */ jsx(SignedImage, {
					enrollmentId,
					field: "profilePhoto",
					alt: "Profile",
					style: {
						width: "100%",
						height: "100%",
						objectFit: "cover"
					}
				}) : /* @__PURE__ */ jsxs("svg", {
					width: "40",
					height: "40",
					viewBox: "0 0 40 40",
					fill: "none",
					children: [/* @__PURE__ */ jsx("circle", {
						cx: "20",
						cy: "14",
						r: "9",
						fill: "#CBD5E1"
					}), /* @__PURE__ */ jsx("path", {
						d: "M2 40c0-9.941 8.059-18 18-18s18 8.059 18 18",
						fill: "#CBD5E1"
					})]
				}), uploading && /* @__PURE__ */ jsx("div", {
					style: {
						position: "absolute",
						inset: 0,
						background: "rgba(255,255,255,0.85)",
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						fontSize: 22
					},
					children: "⏳"
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				style: {
					flex: 1,
					minWidth: 160,
					display: "flex",
					flexDirection: "column",
					gap: 6
				},
				children: [
					/* @__PURE__ */ jsx("div", {
						style: {
							fontWeight: 700,
							fontSize: 14,
							color: "#0f172a"
						},
						children: uploading ? "⏳ Uploading…" : localUrl ? "✅ Photo uploaded" : "No profile photo"
					}),
					/* @__PURE__ */ jsx("div", {
						style: {
							fontSize: 12,
							color: "#64748b"
						},
						children: "Accepted: JPG, PNG, WebP · Max 5 MB"
					}),
					err && /* @__PURE__ */ jsx("div", {
						style: {
							fontSize: 12,
							color: "#dc2626"
						},
						children: err
					}),
					/* @__PURE__ */ jsxs("div", {
						style: {
							display: "flex",
							gap: 8,
							flexWrap: "wrap"
						},
						children: [/* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: () => ref.current?.click(),
							disabled: uploading,
							style: {
								padding: "7px 14px",
								borderRadius: 7,
								border: "1.5px solid #2563eb",
								background: "#eff6ff",
								color: "#1d4ed8",
								fontSize: 12,
								fontWeight: 700,
								cursor: uploading ? "not-allowed" : "pointer",
								fontFamily: "inherit"
							},
							children: localUrl ? "Change Photo" : "Upload Photo"
						}), localUrl && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: () => {
								setLocalUrl("");
								setPreview(null);
								onChange("");
							},
							style: {
								padding: "7px 14px",
								borderRadius: 7,
								border: "1.5px solid #fecdd3",
								background: "#fff1f2",
								color: "#be123c",
								fontSize: 12,
								fontWeight: 700,
								cursor: "pointer",
								fontFamily: "inherit"
							},
							children: "Remove"
						}), enrollmentId && /* @__PURE__ */ jsx(SignedDocumentButton, {
							enrollmentId,
							field: "profilePhoto",
							label: "View full size",
							style: {
								padding: "7px 14px",
								borderRadius: 7,
								border: "1.5px solid #e2e8f0",
								background: "#f8fafc",
								color: "#64748b",
								fontSize: 12,
								fontWeight: 600,
								cursor: "pointer",
								fontFamily: "inherit"
							}
						})] })]
					})
				]
			}),
			/* @__PURE__ */ jsx("input", {
				ref,
				type: "file",
				hidden: true,
				accept: "image/jpeg,image/jpg,image/png,image/webp",
				onChange: (e) => handleFile(e.target.files[0])
			})
		]
	});
}
function AdminDocUpload({ label, currentUrl, onChange, accept, enrollmentId, field }) {
	const ref = useRef();
	const [uploading, setUploading] = useState(false);
	const [localUrl, setLocalUrl] = useState(currentUrl || "");
	const [err, setErr] = useState("");
	const handleFile = async (raw) => {
		if (!raw) return;
		const ext = raw.name.split(".").pop().toLowerCase();
		if ([
			"php",
			"html",
			"htm",
			"js",
			"exe",
			"bat",
			"cmd",
			"sh",
			"py",
			"rb",
			"dll",
			"vbs",
			"msi",
			"ps1",
			"jar",
			"svg",
			"xml",
			"ts",
			"jsx",
			"tsx"
		].includes(ext)) {
			setErr(`".${ext}" files are not allowed. Only PDF files may be uploaded.`);
			return;
		}
		if (ext !== "pdf") {
			setErr(`".${ext}" files are not accepted. Only PDF files may be uploaded.`);
			return;
		}
		if (raw.type && raw.type !== "application/pdf") {
			setErr("Only PDF files are accepted. Please select a valid PDF document.");
			return;
		}
		setErr("");
		setUploading(true);
		try {
			const uploaded = await uploadFileDirectToS3(raw, {
				ownerType: "doctor",
				ownerId: enrollmentId
			});
			setLocalUrl(uploaded.key);
			onChange(uploaded.key);
		} catch (uploadErr) {
			const apiMsg = uploadErr?.response?.data?.msg;
			setErr(apiMsg || "Upload failed — please try again.");
		} finally {
			setUploading(false);
		}
	};
	const fileUrl = normalizeFileUrl(localUrl);
	const hasFile = Boolean(localUrl);
	const isUrl = fileUrl && (fileUrl.startsWith("http://") || fileUrl.startsWith("https://") || fileUrl.startsWith("/api/"));
	const fileType = hasFile ? getFileType(localUrl) : "other";
	const isImage = fileType === "image";
	const isPdf = fileType === "pdf";
	const displayName = hasFile ? displayFileName(localUrl) : "";
	return /* @__PURE__ */ jsxs("div", {
		style: {
			display: "flex",
			flexDirection: "column",
			gap: 8,
			padding: 14,
			background: hasFile ? "#f0fdf4" : "#fafafa",
			border: `1.5px solid ${hasFile ? "#86efac" : "#e2e8f0"}`,
			borderRadius: 10
		},
		children: [
			/* @__PURE__ */ jsx("div", {
				style: {
					fontSize: 11,
					fontWeight: 700,
					color: "#64748b",
					textTransform: "uppercase",
					letterSpacing: "0.04em"
				},
				children: label
			}),
			isUrl && isImage && /* @__PURE__ */ jsx("div", {
				style: {
					borderRadius: 6,
					overflow: "hidden",
					background: "#f1f5f9",
					lineHeight: 0
				},
				children: /* @__PURE__ */ jsx("img", {
					decoding: "async",
					src: fileUrl,
					alt: label,
					crossOrigin: "use-credentials",
					style: {
						width: "100%",
						maxHeight: 140,
						objectFit: "contain",
						display: "block"
					},
					onError: (e) => {
						e.currentTarget.style.display = "none";
					}
				})
			}),
			isUrl && isPdf && /* @__PURE__ */ jsx("div", {
				style: {
					borderRadius: 6,
					overflow: "hidden",
					border: "1px solid #e2e8f0",
					lineHeight: 0,
					height: 180
				},
				children: /* @__PURE__ */ jsx("iframe", {
					src: fileUrl,
					title: label,
					style: {
						width: "100%",
						height: "100%",
						border: "none",
						display: "block"
					}
				}, fileUrl)
			}),
			localUrl ? /* @__PURE__ */ jsxs("div", {
				style: {
					display: "flex",
					alignItems: "center",
					gap: 8,
					minWidth: 0
				},
				children: [/* @__PURE__ */ jsx("span", {
					style: { fontSize: 16 },
					children: isUrl ? isImage ? "🖼️" : isPdf ? "📄" : "✅" : "⚠️"
				}), /* @__PURE__ */ jsx("span", {
					style: {
						fontSize: 12,
						color: "#1e293b",
						wordBreak: "break-all",
						flex: 1,
						lineHeight: 1.4
					},
					children: displayName
				})]
			}) : /* @__PURE__ */ jsx("div", {
				style: {
					fontSize: 12,
					color: "#94a3b8",
					fontStyle: "italic"
				},
				children: "No file uploaded"
			}),
			err && /* @__PURE__ */ jsx("div", {
				style: {
					fontSize: 11,
					color: "#dc2626"
				},
				children: err
			}),
			/* @__PURE__ */ jsxs("div", {
				style: {
					display: "flex",
					gap: 6,
					flexWrap: "wrap"
				},
				children: [
					localUrl && enrollmentId && field && /* @__PURE__ */ jsx(SignedDocumentButton, {
						enrollmentId,
						field,
						label: isImage ? "View" : "Open",
						style: {
							padding: "6px 12px",
							borderRadius: 6,
							border: "1.5px solid #2563eb",
							background: "#eff6ff",
							color: "#1d4ed8",
							fontSize: 11,
							fontWeight: 700,
							cursor: "pointer",
							fontFamily: "inherit"
						}
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: () => ref.current?.click(),
						disabled: uploading,
						style: {
							padding: "6px 12px",
							borderRadius: 6,
							border: "1.5px solid #e2e8f0",
							background: "#fff",
							color: "#334155",
							fontSize: 11,
							fontWeight: 700,
							cursor: uploading ? "not-allowed" : "pointer",
							fontFamily: "inherit"
						},
						children: uploading ? "⏳ Uploading…" : localUrl ? "🔄 Replace" : "📤 Upload"
					}),
					localUrl && /* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: () => {
							setLocalUrl("");
							onChange("");
						},
						style: {
							padding: "6px 12px",
							borderRadius: 6,
							border: "1.5px solid #fecdd3",
							background: "#fff1f2",
							color: "#be123c",
							fontSize: 11,
							fontWeight: 700,
							cursor: "pointer",
							fontFamily: "inherit"
						},
						children: "✕ Remove"
					})
				]
			}),
			/* @__PURE__ */ jsx("input", {
				ref,
				type: "file",
				hidden: true,
				accept: accept || "application/pdf,.pdf",
				onChange: (e) => handleFile(e.target.files[0])
			})
		]
	});
}
function FG({ label, children, full }) {
	return /* @__PURE__ */ jsxs("div", {
		style: {
			display: "flex",
			flexDirection: "column",
			gap: 4,
			gridColumn: full ? "1/-1" : void 0
		},
		children: [/* @__PURE__ */ jsx("label", {
			style: {
				display: "block",
				fontSize: 12,
				fontWeight: 700,
				color: "#475569",
				textTransform: "uppercase",
				letterSpacing: "0.04em",
				marginBottom: 5
			},
			children: label
		}), children]
	});
}
function AdminMultiSelect({ items, selected, onChange, placeholder }) {
	const [open, setOpen] = useState(false);
	const wrapperRef = useRef();
	useEffect(() => {
		const handler = (e) => {
			if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false);
		};
		document.addEventListener("mousedown", handler);
		return () => document.removeEventListener("mousedown", handler);
	}, []);
	const toggle = (item) => {
		onChange(selected.includes(item) ? selected.filter((s) => s !== item) : [...selected, item]);
	};
	return /* @__PURE__ */ jsxs("div", {
		ref: wrapperRef,
		style: { position: "relative" },
		children: [/* @__PURE__ */ jsx("div", {
			role: "button",
			tabIndex: 0,
			onKeyDown: (e) => {
				if (e.target !== e.currentTarget) return;
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					(() => setOpen(!open))(e);
				}
			},
			onClick: () => setOpen(!open),
			style: {
				display: "flex",
				flexWrap: "wrap",
				gap: 6,
				padding: "8px 12px",
				border: "1.5px solid #e2e8f0",
				borderRadius: 8,
				minHeight: 44,
				alignItems: "center",
				cursor: "pointer",
				background: "#fff"
			},
			children: selected.length === 0 ? /* @__PURE__ */ jsx("span", {
				style: {
					fontSize: 14,
					color: "#94a3b8"
				},
				children: placeholder
			}) : selected.map((s) => /* @__PURE__ */ jsxs("span", {
				style: {
					display: "inline-flex",
					alignItems: "center",
					gap: 4,
					padding: "3px 10px",
					background: "rgba(37,99,235,0.1)",
					color: "#2563eb",
					borderRadius: 6,
					fontSize: 12,
					fontWeight: 600
				},
				children: [s, /* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: (e) => {
						e.stopPropagation();
						toggle(s);
					},
					style: {
						background: "none",
						border: "none",
						color: "#2563eb",
						cursor: "pointer",
						fontSize: 14,
						lineHeight: 1,
						padding: 0
					},
					children: "×"
				})]
			}, s))
		}), open && /* @__PURE__ */ jsx("div", {
			onMouseDown: (e) => e.preventDefault(),
			style: {
				position: "absolute",
				top: "calc(100% + 4px)",
				left: 0,
				right: 0,
				background: "#fff",
				border: "1.5px solid #e2e8f0",
				borderRadius: 8,
				boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
				maxHeight: 220,
				overflowY: "auto",
				overflowX: "hidden",
				zIndex: 9999,
				WebkitOverflowScrolling: "touch"
			},
			children: items.map((item) => {
				const isSelected = selected.includes(item);
				return /* @__PURE__ */ jsxs("div", {
					role: "button",
					tabIndex: 0,
					onKeyDown: (e) => {
						if (e.target !== e.currentTarget) return;
						if (e.key === "Enter" || e.key === " ") {
							e.preventDefault();
							(() => toggle(item))(e);
						}
					},
					onClick: () => toggle(item),
					style: {
						padding: "8px 12px",
						fontSize: 13,
						cursor: "pointer",
						background: isSelected ? "#f0fdf4" : "transparent",
						userSelect: "none"
					},
					onMouseEnter: (e) => {
						e.currentTarget.style.background = isSelected ? "#dcfce7" : "#f8fafc";
					},
					onMouseLeave: (e) => {
						e.currentTarget.style.background = isSelected ? "#f0fdf4" : "transparent";
					},
					children: [isSelected ? "✓ " : "", item]
				}, item);
			})
		})]
	});
}
function AdminEditForm({ enrollment, onSaved, onCancel, showToast }) {
	const e = enrollment;
	const [d, setD] = useState({
		firstName: e.firstName || "",
		surname: e.surname || "",
		gender: e.gender || "",
		dob: e.dob || "",
		email: e.email || e.doctorId?.email || "",
		countryCode: e.countryCode || "",
		phoneNumber: e.phoneNumber || "",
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
		experience: e.experience ? String(e.experience) : "",
		medicalSchool: e.medicalSchool || "",
		registrationYear: e.registrationYear || "",
		medicalCouncilName: e.medicalCouncilName || "",
		medicalRegistrationNumber: e.medicalRegistrationNumber || "",
		medicalLicense: e.medicalLicense || "",
		idProofType: e.idProofType || "",
		consultationMode: e.consultationMode || "",
		consultantFees: e.consultantFees ? String(e.consultantFees) : "",
		feeCurrency: e.feeCurrency || "USD",
		clinicName: e.clinicName || "",
		clinicAddress: e.clinicAddress || "",
		aboutDoctor: e.aboutDoctor || "",
		licensedStates: Array.isArray(e.licensedStates) ? e.licensedStates : e.licensedStates ? [e.licensedStates] : e.state ? [e.state] : [],
		internationalLicenses: Array.isArray(e.internationalLicenses) ? e.internationalLicenses : e.internationalLicenses ? [e.internationalLicenses] : [],
		bankName: e.bankName || "",
		accountNumber: e.accountNumber || "",
		ifscCode: e.ifscCode || "",
		paypalId: e.paypalId || ""
	});
	const f = (k) => (v) => setD((p) => ({
		...p,
		[k]: typeof v === "string" ? v : v.target.value
	}));
	const [phoneCountryCode, setPhoneCountryCode] = useState(getCountryCodeFromDialCode(e.countryCode));
	const stateConfig = STATE_LICENSING_COUNTRIES[d.country] || null;
	const [urls, setUrls] = useState({
		profilePhoto: e.profilePhoto || "",
		idProof: e.idProof || "",
		degreeFile: e.degreeFile || "",
		medicalLicenseFile: e.medicalLicenseFile || "",
		malpracticeInsuranceFile: e.malpracticeInsuranceFile || ""
	});
	const setUrl = (k) => (v) => setUrls((p) => ({
		...p,
		[k]: v
	}));
	const rawLangs = e.languagesKnown;
	const [langsInput, setLangsInput] = useState(Array.isArray(rawLangs) ? rawLangs.join(", ") : typeof rawLangs === "string" ? rawLangs : "");
	const [timezone, setTimezone] = useState(e.timezone || "");
	const [avail, setAvail] = useState(() => {
		const saved = e.availability;
		return saved && typeof saved === "object" && Object.keys(saved).length > 0 ? saved : DAYS.reduce((a, day) => ({
			...a,
			[day]: {
				enabled: false,
				blocks: [{
					start: "09:00",
					end: "17:00"
				}]
			}
		}), {});
	});
	const toggleDay = (day) => setAvail((p) => ({
		...p,
		[day]: {
			...p[day],
			enabled: !p[day].enabled
		}
	}));
	const addBlock = (day) => setAvail((p) => ({
		...p,
		[day]: {
			...p[day],
			blocks: [...p[day].blocks, {
				start: "09:00",
				end: "17:00"
			}]
		}
	}));
	const removeBlock = (day, i) => setAvail((p) => {
		const blocks = p[day].blocks.filter((_, j) => j !== i);
		return {
			...p,
			[day]: {
				...p[day],
				blocks: blocks.length ? blocks : [{
					start: "09:00",
					end: "17:00"
				}]
			}
		};
	});
	const updateBlock = (day, i, field, val) => setAvail((p) => {
		const blocks = [...p[day].blocks];
		blocks[i] = {
			...blocks[i],
			[field]: val
		};
		return {
			...p,
			[day]: {
				...p[day],
				blocks
			}
		};
	});
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const handleSave = async () => {
		setBusy(true);
		setError("");
		try {
			const languagesKnown = langsInput.split(",").map((l) => l.trim()).filter(Boolean);
			const payload = {
				...d,
				specialization: d.specialization === "Other" ? d.customSpecialty || "Other" : d.specialization,
				experience: d.experience ? Number(d.experience) : void 0,
				consultantFees: d.consultantFees ? Number(d.consultantFees) : void 0,
				languagesKnown,
				licensedStates: Array.isArray(d.licensedStates) ? d.licensedStates : typeof d.licensedStates === "string" ? d.licensedStates.split(",").map((s) => s.trim()).filter(Boolean) : [],
				internationalLicenses: Array.isArray(d.internationalLicenses) ? d.internationalLicenses : typeof d.internationalLicenses === "string" ? d.internationalLicenses.split(",").map((s) => s.trim()).filter(Boolean) : [],
				...urls,
				timezone,
				availability: avail
			};
			delete payload.customSpecialty;
			onSaved((await api.put(`/api/admin/doctors/${e._id}`, payload)).data.enrollment);
			showToast("Doctor profile updated successfully.");
		} catch (err) {
			setError(err?.response?.data?.msg || "Save failed — please try again.");
		} finally {
			setBusy(false);
		}
	};
	const INP = {
		padding: "9px 12px",
		border: "1.5px solid #e2e8f0",
		borderRadius: 8,
		fontSize: 14,
		fontFamily: "inherit",
		color: "#0f172a",
		outline: "none",
		width: "100%",
		boxSizing: "border-box",
		background: "#fff",
		transition: "border-color 0.2s"
	};
	const SEL = {
		...INP,
		cursor: "pointer",
		appearance: "none",
		backgroundImage: "url(\"data:image/svg+xml,%3Csvg width='12' height='8' viewBox='0 0 12 8' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1.5L6 6.5L11 1.5' stroke='%2364748B' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")",
		backgroundRepeat: "no-repeat",
		backgroundPosition: "right 12px center",
		paddingRight: 32
	};
	const TA = {
		...INP,
		resize: "vertical",
		minHeight: 90
	};
	const LBL = {
		display: "block",
		fontSize: 12,
		fontWeight: 700,
		color: "#475569",
		textTransform: "uppercase",
		letterSpacing: "0.04em",
		marginBottom: 5
	};
	const G2 = {
		display: "grid",
		gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 260px), 1fr))",
		gap: "16px 20px"
	};
	const Toolbar = () => /* @__PURE__ */ jsxs("div", {
		style: {
			display: "flex",
			alignItems: "center",
			justifyContent: "space-between",
			padding: "12px 18px",
			background: "#eff6ff",
			border: "1.5px solid #bfdbfe",
			borderRadius: 10,
			marginBottom: 20,
			flexWrap: "wrap",
			gap: 10
		},
		children: [/* @__PURE__ */ jsxs("div", {
			style: {
				display: "flex",
				alignItems: "center",
				gap: 10
			},
			children: [/* @__PURE__ */ jsx("span", {
				style: { fontSize: 20 },
				children: "✏️"
			}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
				style: {
					fontWeight: 700,
					color: "#1d4ed8",
					fontSize: 14
				},
				children: "Edit Mode Active"
			}), /* @__PURE__ */ jsx("div", {
				style: {
					fontSize: 12,
					color: "#3b82f6"
				},
				children: "Changes are saved to the database when you click \"Save Changes\"."
			})] })]
		}), /* @__PURE__ */ jsxs("div", {
			style: {
				display: "flex",
				gap: 10
			},
			children: [/* @__PURE__ */ jsx("button", {
				onClick: onCancel,
				disabled: busy,
				style: {
					padding: "8px 18px",
					borderRadius: 8,
					border: "1.5px solid #e2e8f0",
					background: "#fff",
					color: "#334155",
					fontWeight: 600,
					fontSize: 13,
					cursor: busy ? "not-allowed" : "pointer",
					fontFamily: "inherit"
				},
				children: "✕ Cancel"
			}), /* @__PURE__ */ jsx("button", {
				onClick: handleSave,
				disabled: busy,
				style: {
					padding: "8px 22px",
					borderRadius: 8,
					border: "none",
					background: busy ? "#93c5fd" : "#2563eb",
					color: "#fff",
					fontWeight: 700,
					fontSize: 13,
					cursor: busy ? "not-allowed" : "pointer",
					fontFamily: "inherit"
				},
				children: busy ? "Saving…" : "💾 Save Changes"
			})]
		})]
	});
	return /* @__PURE__ */ jsxs("div", { children: [
		/* @__PURE__ */ jsx(Toolbar, {}),
		/* @__PURE__ */ jsx(Section, {
			icon: "📷",
			title: "Profile Photo",
			accent: true,
			children: /* @__PURE__ */ jsx(AdminPhotoUpload, {
				currentUrl: urls.profilePhoto,
				onChange: setUrl("profilePhoto"),
				enrollmentId: e._id
			})
		}),
		/* @__PURE__ */ jsx(Section, {
			icon: "👤",
			title: "Personal Information",
			accent: true,
			children: /* @__PURE__ */ jsxs("div", {
				style: G2,
				children: [
					/* @__PURE__ */ jsx(FG, {
						label: "First Name",
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							value: d.firstName,
							onChange: f("firstName"),
							placeholder: "First name"
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "Last Name / Surname",
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							value: d.surname,
							onChange: f("surname"),
							placeholder: "Surname"
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "Gender",
						children: /* @__PURE__ */ jsxs("select", {
							style: SEL,
							value: d.gender,
							onChange: f("gender"),
							children: [/* @__PURE__ */ jsx("option", {
								value: "",
								children: "Select…"
							}), GENDERS.map((g) => /* @__PURE__ */ jsx("option", {
								value: g,
								children: g
							}, g))]
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "Date of Birth",
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							type: "date",
							value: d.dob,
							onChange: f("dob")
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "Email",
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							type: "email",
							value: d.email,
							onChange: f("email"),
							placeholder: "doctor@email.com"
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "Phone Number",
						children: /* @__PURE__ */ jsx(PhoneInputField, {
							value: (d.countryCode || "") + (d.phoneNumber || ""),
							onChange: (value, countryMeta) => {
								const next = splitPhoneValue(value, countryMeta);
								setD((p) => ({
									...p,
									countryCode: next.countryCode,
									phoneNumber: next.phone
								}));
							},
							onCountryChange: (countryMeta) => {
								setPhoneCountryCode(countryMeta.code || "auto");
								setD((p) => ({
									...p,
									countryCode: countryMeta.dialCode || p.countryCode
								}));
							},
							defaultCountry: phoneCountryCode,
							placeholder: "Mobile number",
							showCountryNameInDropdown: true
						})
					})
				]
			})
		}),
		/* @__PURE__ */ jsx(Section, {
			icon: "📍",
			title: "Location",
			accent: true,
			children: /* @__PURE__ */ jsxs("div", {
				style: G2,
				children: [
					/* @__PURE__ */ jsx(FG, {
						label: "Country",
						children: /* @__PURE__ */ jsxs("select", {
							style: SEL,
							value: d.country,
							onChange: (ev) => {
								f("country")(ev);
								setD((p) => ({
									...p,
									state: ""
								}));
							},
							children: [/* @__PURE__ */ jsx("option", {
								value: "",
								children: "Select country…"
							}), Country.getAllCountries().map((c) => /* @__PURE__ */ jsx("option", {
								value: c.isoCode,
								children: c.name
							}, c.isoCode))]
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "State / Province",
						children: (() => {
							const states = d.country ? State.getStatesOfCountry(d.country) : [];
							return states.length > 0 ? /* @__PURE__ */ jsxs("select", {
								style: SEL,
								value: d.state,
								onChange: f("state"),
								children: [/* @__PURE__ */ jsx("option", {
									value: "",
									children: d.country ? "Select state…" : "Select country first"
								}), states.map((s) => /* @__PURE__ */ jsx("option", {
									value: s.isoCode,
									children: s.name
								}, s.isoCode))]
							}) : /* @__PURE__ */ jsx("input", {
								style: INP,
								value: d.state,
								onChange: f("state"),
								placeholder: d.country ? "State or province" : "Select country first",
								disabled: !d.country
							});
						})()
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "City",
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							value: d.city,
							onChange: f("city"),
							placeholder: "City"
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "ZIP / Postal Code",
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							value: d.zip,
							onChange: f("zip"),
							placeholder: "ZIP or postal code"
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "Street Address",
						full: true,
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							value: d.address,
							onChange: f("address"),
							placeholder: "Full street address"
						})
					})
				]
			})
		}),
		/* @__PURE__ */ jsx(Section, {
			icon: "🩺",
			title: "Professional Details",
			accent: true,
			children: /* @__PURE__ */ jsxs("div", {
				style: G2,
				children: [
					/* @__PURE__ */ jsx(FG, {
						label: "Specialization",
						children: /* @__PURE__ */ jsxs("select", {
							style: SEL,
							value: SPECIALTIES.includes(d.specialization) ? d.specialization : d.specialization ? "Other" : "",
							onChange: (ev) => {
								if (ev.target.value === "Other") {
									f("specialization")("Other");
									if (!d.customSpecialty && d.specialization && !SPECIALTIES.includes(d.specialization)) f("customSpecialty")(d.specialization);
								} else {
									f("specialization")(ev.target.value);
									f("customSpecialty")("");
								}
							},
							children: [/* @__PURE__ */ jsx("option", {
								value: "",
								children: "Select…"
							}), SPECIALTIES.map((s) => /* @__PURE__ */ jsx("option", {
								value: s,
								children: s
							}, s))]
						})
					}),
					(d.specialization === "Other" || d.specialization && !SPECIALTIES.includes(d.specialization)) && /* @__PURE__ */ jsx(FG, {
						label: "Custom Specialty",
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							value: d.customSpecialty || (d.specialization && !SPECIALTIES.includes(d.specialization) ? d.specialization : ""),
							onChange: f("customSpecialty"),
							placeholder: "e.g. Sports Medicine"
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "Sub-Specialization",
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							value: d.subSpecialization,
							onChange: f("subSpecialization"),
							placeholder: "e.g. Interventional Cardiology"
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "Qualification",
						children: /* @__PURE__ */ jsxs("select", {
							style: SEL,
							value: d.qualification,
							onChange: f("qualification"),
							children: [/* @__PURE__ */ jsx("option", {
								value: "",
								children: "Select…"
							}), QUALIFICATIONS.map((q) => /* @__PURE__ */ jsx("option", {
								value: q,
								children: q
							}, q))]
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "Years of Experience",
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							type: "text",
							inputMode: "numeric",
							value: d.experience,
							onChange: (ev) => f("experience")(ev.target.value.replace(/[^0-9]/g, "")),
							placeholder: "e.g. 10"
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "Medical School",
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							value: d.medicalSchool,
							onChange: f("medicalSchool"),
							placeholder: "School name"
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "Graduation / Registration Year",
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							value: d.registrationYear,
							onChange: f("registrationYear"),
							placeholder: "YYYY"
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "Medical Council Name",
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							value: d.medicalCouncilName,
							onChange: f("medicalCouncilName"),
							placeholder: "e.g. MCI, GMC, AMA"
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "Registration Number / NPI",
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							value: d.medicalRegistrationNumber,
							onChange: f("medicalRegistrationNumber"),
							placeholder: "Registration or NPI"
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "Medical License Number",
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							value: d.medicalLicense,
							onChange: f("medicalLicense"),
							placeholder: "License number"
						})
					}),
					stateConfig && /* @__PURE__ */ jsx(FG, {
						label: `${stateConfig.label} Licensing`,
						full: true,
						children: /* @__PURE__ */ jsx(AdminMultiSelect, {
							items: stateConfig.items,
							selected: Array.isArray(d.licensedStates) ? d.licensedStates : [],
							onChange: (v) => setD((p) => ({
								...p,
								licensedStates: v
							})),
							placeholder: `Select ${stateConfig.plural.toLowerCase()}...`
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "International Medical Licenses",
						full: true,
						children: /* @__PURE__ */ jsx(AdminMultiSelect, {
							items: Country.getAllCountries().filter((c) => c.isoCode !== d.country).map((c) => c.name),
							selected: Array.isArray(d.internationalLicenses) ? d.internationalLicenses : [],
							onChange: (v) => setD((p) => ({
								...p,
								internationalLicenses: v
							})),
							placeholder: "Select countries where you hold a medical license..."
						})
					})
				]
			})
		}),
		/* @__PURE__ */ jsx(Section, {
			icon: "🏥",
			title: "Consultation & Practice",
			accent: true,
			children: /* @__PURE__ */ jsxs("div", {
				style: G2,
				children: [
					/* @__PURE__ */ jsx(FG, {
						label: "Consultation Fee",
						children: /* @__PURE__ */ jsxs("div", {
							style: {
								display: "flex",
								border: "1.5px solid #e2e8f0",
								borderRadius: 8,
								overflow: "hidden"
							},
							children: [/* @__PURE__ */ jsx("select", {
								value: d.feeCurrency,
								onChange: f("feeCurrency"),
								style: {
									padding: "9px 8px",
									background: "#f8fafc",
									border: "none",
									borderRight: "1.5px solid #e2e8f0",
									fontFamily: "inherit",
									fontSize: 13,
									fontWeight: 700,
									cursor: "pointer",
									outline: "none",
									flexShrink: 0
								},
								children: CURRENCIES.map((c) => /* @__PURE__ */ jsx("option", {
									value: c,
									children: c
								}, c))
							}), /* @__PURE__ */ jsx("input", {
								style: {
									...INP,
									border: "none",
									borderRadius: 0,
									flex: 1
								},
								type: "number",
								min: "0",
								step: "1",
								value: d.consultantFees,
								onChange: f("consultantFees"),
								placeholder: "500"
							})]
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "Clinic / Practice Name",
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							value: d.clinicName,
							onChange: f("clinicName"),
							placeholder: "Clinic or practice name"
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "Clinic Address",
						full: true,
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							value: d.clinicAddress,
							onChange: f("clinicAddress"),
							placeholder: "Clinic street address"
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "About Doctor",
						full: true,
						children: /* @__PURE__ */ jsx("textarea", {
							style: TA,
							value: d.aboutDoctor,
							onChange: f("aboutDoctor"),
							placeholder: "Professional bio, areas of focus, patient care philosophy…"
						})
					})
				]
			})
		}),
		/* @__PURE__ */ jsxs(Section, {
			icon: "🌐",
			title: "Languages Known",
			accent: true,
			children: [
				/* @__PURE__ */ jsx(FG, {
					label: "Languages (comma-separated)",
					children: /* @__PURE__ */ jsx("input", {
						style: INP,
						value: langsInput,
						onChange: (e) => setLangsInput(e.target.value),
						placeholder: "English, Hindi, French, Spanish…"
					})
				}),
				/* @__PURE__ */ jsx("div", {
					style: {
						fontSize: 11,
						color: "#94a3b8",
						marginTop: 6
					},
					children: "Separate each language with a comma."
				}),
				langsInput.trim() && /* @__PURE__ */ jsx("div", {
					style: {
						display: "flex",
						flexWrap: "wrap",
						gap: 6,
						marginTop: 10
					},
					children: langsInput.split(",").map((l) => l.trim()).filter(Boolean).map((lang) => /* @__PURE__ */ jsx("span", {
						style: {
							padding: "3px 10px",
							background: "rgba(37,99,235,0.1)",
							color: "#2563eb",
							borderRadius: 50,
							fontSize: 12,
							fontWeight: 600
						},
						children: lang
					}, lang))
				})
			]
		}),
		/* @__PURE__ */ jsxs(Section, {
			icon: "📋",
			title: "Submitted Documents",
			accent: true,
			children: [/* @__PURE__ */ jsx("div", {
				style: {
					padding: "10px 14px",
					background: "#fef9c3",
					border: "1px solid #fde68a",
					borderRadius: 8,
					fontSize: 12,
					color: "#92400e",
					marginBottom: 14
				},
				children: "ℹ️ Upload a new file to replace an existing document. Existing documents remain unchanged unless you upload a replacement."
			}), /* @__PURE__ */ jsxs("div", {
				style: {
					display: "grid",
					gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 280px), 1fr))",
					gap: 14
				},
				children: [
					/* @__PURE__ */ jsx(AdminDocUpload, {
						label: "Government ID / Nationality Proof",
						currentUrl: urls.idProof,
						onChange: setUrl("idProof"),
						enrollmentId: e._id,
						field: "idProof"
					}),
					/* @__PURE__ */ jsx(AdminDocUpload, {
						label: "Medical Degree Certificate",
						currentUrl: urls.degreeFile,
						onChange: setUrl("degreeFile"),
						enrollmentId: e._id,
						field: "degreeFile"
					}),
					/* @__PURE__ */ jsx(AdminDocUpload, {
						label: "Medical License Document",
						currentUrl: urls.medicalLicenseFile,
						onChange: setUrl("medicalLicenseFile"),
						enrollmentId: e._id,
						field: "medicalLicenseFile"
					}),
					/* @__PURE__ */ jsx(AdminDocUpload, {
						label: "Malpractice Insurance License",
						currentUrl: urls.malpracticeInsuranceFile,
						onChange: setUrl("malpracticeInsuranceFile"),
						enrollmentId: e._id,
						field: "malpracticeInsuranceFile"
					})
				]
			})]
		}),
		/* @__PURE__ */ jsxs(Section, {
			icon: "🗓️",
			title: "Availability Schedule",
			accent: true,
			children: [/* @__PURE__ */ jsxs("div", {
				style: { marginBottom: 20 },
				children: [
					/* @__PURE__ */ jsx("label", {
						style: LBL,
						children: "Timezone"
					}),
					/* @__PURE__ */ jsxs("select", {
						style: SEL,
						value: timezone,
						onChange: (e) => setTimezone(e.target.value),
						children: [
							/* @__PURE__ */ jsx("option", {
								value: "",
								children: "Select timezone…"
							}),
							timezone && !TIMEZONES.includes(timezone) && /* @__PURE__ */ jsxs("option", {
								value: timezone,
								children: [timezone, " (current)"]
							}),
							TIMEZONES.map((t) => /* @__PURE__ */ jsx("option", {
								value: t,
								children: t
							}, t))
						]
					}),
					timezone && /* @__PURE__ */ jsxs("div", {
						style: {
							fontSize: 11,
							color: "#64748b",
							marginTop: 4
						},
						children: ["Current: ", timezone]
					})
				]
			}), DAYS.map((day) => {
				const day_data = avail[day] || {
					enabled: false,
					blocks: [{
						start: "09:00",
						end: "17:00"
					}]
				};
				return /* @__PURE__ */ jsxs("div", {
					style: {
						background: day_data.enabled ? "#eff6ff" : "#f8fafc",
						border: `1px solid ${day_data.enabled ? "#bfdbfe" : "#e2e8f0"}`,
						borderRadius: 10,
						padding: 14,
						marginBottom: 10
					},
					children: [/* @__PURE__ */ jsxs("div", {
						style: {
							display: "flex",
							alignItems: "center",
							justifyContent: "space-between",
							marginBottom: day_data.enabled ? 10 : 0
						},
						children: [/* @__PURE__ */ jsx("span", {
							style: {
								fontWeight: 700,
								fontSize: 13,
								color: day_data.enabled ? "#1d4ed8" : "#94a3b8"
							},
							children: day
						}), /* @__PURE__ */ jsxs("label", {
							style: {
								display: "flex",
								alignItems: "center",
								gap: 8,
								cursor: "pointer"
							},
							children: [/* @__PURE__ */ jsx("span", {
								style: {
									fontSize: 12,
									color: day_data.enabled ? "#1d4ed8" : "#94a3b8",
									fontWeight: 600
								},
								children: day_data.enabled ? "Available" : "Off"
							}), /* @__PURE__ */ jsx("div", {
								role: "button",
								tabIndex: 0,
								onKeyDown: (e) => {
									if (e.target !== e.currentTarget) return;
									if (e.key === "Enter" || e.key === " ") {
										e.preventDefault();
										(() => toggleDay(day))(e);
									}
								},
								style: {
									position: "relative",
									width: 40,
									height: 22,
									background: day_data.enabled ? "#2563eb" : "#e2e8f0",
									borderRadius: 11,
									cursor: "pointer",
									transition: "background 0.2s",
									flexShrink: 0
								},
								onClick: () => toggleDay(day),
								children: /* @__PURE__ */ jsx("div", { style: {
									position: "absolute",
									top: 2,
									left: day_data.enabled ? 20 : 2,
									width: 18,
									height: 18,
									background: "#fff",
									borderRadius: "50%",
									transition: "left 0.2s",
									boxShadow: "0 1px 3px rgba(0,0,0,0.2)"
								} })
							})]
						})]
					}), day_data.enabled && /* @__PURE__ */ jsxs("div", { children: [(day_data.blocks || []).map((block, i) => /* @__PURE__ */ jsxs("div", {
						style: {
							display: "flex",
							alignItems: "center",
							gap: 10,
							marginBottom: 8,
							flexWrap: "wrap"
						},
						children: [
							/* @__PURE__ */ jsx("input", {
								type: "time",
								value: block.start,
								onChange: (ev) => updateBlock(day, i, "start", ev.target.value),
								style: {
									padding: "7px 10px",
									border: "1.5px solid #e2e8f0",
									borderRadius: 7,
									fontSize: 13,
									outline: "none",
									width: 120,
									fontFamily: "inherit"
								}
							}),
							/* @__PURE__ */ jsx("span", {
								style: {
									color: "#94a3b8",
									fontWeight: 600,
									fontSize: 13
								},
								children: "to"
							}),
							/* @__PURE__ */ jsx("input", {
								type: "time",
								value: block.end,
								onChange: (ev) => updateBlock(day, i, "end", ev.target.value),
								style: {
									padding: "7px 10px",
									border: "1.5px solid #e2e8f0",
									borderRadius: 7,
									fontSize: 13,
									outline: "none",
									width: 120,
									fontFamily: "inherit"
								}
							}),
							(day_data.blocks || []).length > 1 && /* @__PURE__ */ jsx("button", {
								onClick: () => removeBlock(day, i),
								style: {
									padding: "5px 10px",
									borderRadius: 6,
									border: "1.5px solid #fecdd3",
									background: "#fff1f2",
									color: "#be123c",
									fontSize: 11,
									cursor: "pointer",
									fontFamily: "inherit"
								},
								children: "✕"
							})
						]
					}, i)), /* @__PURE__ */ jsx("button", {
						onClick: () => addBlock(day),
						style: {
							padding: "5px 12px",
							borderRadius: 6,
							border: "1.5px solid #e2e8f0",
							background: "#fff",
							color: "#334155",
							fontSize: 11,
							fontWeight: 600,
							cursor: "pointer",
							marginTop: 2,
							fontFamily: "inherit"
						},
						children: "+ Add Time Block"
					})] })]
				}, day);
			})]
		}),
		/* @__PURE__ */ jsx(Section, {
			icon: "💳",
			title: "Payout Information",
			accent: true,
			children: /* @__PURE__ */ jsxs("div", {
				style: G2,
				children: [
					/* @__PURE__ */ jsx(FG, {
						label: "Bank Name",
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							value: d.bankName,
							onChange: f("bankName"),
							placeholder: "Bank name"
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "Account Number",
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							value: d.accountNumber,
							onChange: f("accountNumber"),
							placeholder: "Account number"
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "SWIFT / IFSC / BIC Code",
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							value: d.ifscCode,
							onChange: f("ifscCode"),
							placeholder: "SWIFT, IFSC, or BIC"
						})
					}),
					/* @__PURE__ */ jsx(FG, {
						label: "PayPal ID",
						children: /* @__PURE__ */ jsx("input", {
							style: INP,
							value: d.paypalId,
							onChange: f("paypalId"),
							placeholder: "PayPal email or username"
						})
					})
				]
			})
		}),
		error && /* @__PURE__ */ jsxs("div", {
			style: {
				padding: "12px 16px",
				background: "#fff1f2",
				border: "1px solid #fecdd3",
				borderRadius: 8,
				color: "#be123c",
				fontSize: 13,
				fontWeight: 600,
				marginBottom: 16
			},
			children: ["⚠️ ", error]
		}),
		/* @__PURE__ */ jsxs("div", {
			style: {
				display: "flex",
				gap: 12,
				justifyContent: "flex-end",
				paddingTop: 20,
				borderTop: "1px solid #e2e8f0"
			},
			children: [/* @__PURE__ */ jsx("button", {
				onClick: onCancel,
				disabled: busy,
				style: {
					padding: "10px 24px",
					borderRadius: 8,
					border: "1.5px solid #e2e8f0",
					background: "#fff",
					color: "#334155",
					fontWeight: 600,
					fontSize: 14,
					cursor: busy ? "not-allowed" : "pointer",
					fontFamily: "inherit"
				},
				children: "✕ Cancel"
			}), /* @__PURE__ */ jsx("button", {
				onClick: handleSave,
				disabled: busy,
				style: {
					padding: "10px 28px",
					borderRadius: 8,
					border: "none",
					background: busy ? "#93c5fd" : "#2563eb",
					color: "#fff",
					fontWeight: 700,
					fontSize: 14,
					cursor: busy ? "not-allowed" : "pointer",
					fontFamily: "inherit",
					display: "flex",
					alignItems: "center",
					gap: 8
				},
				children: busy ? "Saving…" : "💾 Save Changes"
			})]
		})
	] });
}
function AdminDoctorProfile() {
	const confirm = useConfirm();
	const { id } = useParams();
	const navigate = useNavigate();
	const location = useLocation();
	const [enrollment, setEnrollment] = useState(location.state?.enrollment || null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [toast, setToast] = useState(null);
	const [busy, setBusy] = useState(false);
	const [editMode, setEditMode] = useState(false);
	const backPath = (location.state?.from || new URLSearchParams(location.search).get("from") || "manage-doctors") === "our-doctors" ? "/admin-dashboard/our-doctors" : "/admin-dashboard/manage-doctors";
	const showToast = (msg, ok = true) => {
		setToast({
			msg,
			ok
		});
		setTimeout(() => setToast(null), 4e3);
	};
	useEffect(() => {
		setLoading(true);
		setError("");
		api.get(`/api/admin/doctors/${id}`).then((res) => setEnrollment(res.data)).catch(() => setError("Failed to load doctor profile.")).finally(() => setLoading(false));
	}, [id]);
	const refresh = useCallback(async () => {
		try {
			setEnrollment((await api.get(`/api/admin/doctors/${id}`)).data);
		} catch {}
	}, [id]);
	const handleApprove = async () => {
		if (!enrollment) return;
		setBusy(true);
		try {
			setEnrollment((await api.put(`/api/admin/doctors/${enrollment._id}/approve`, {})).data?.enrollment || enrollment);
			showToast("Doctor approved successfully.");
		} catch (err) {
			showToast(err?.response?.data?.msg || "Approve failed.", false);
		} finally {
			setBusy(false);
		}
	};
	const handleReject = async () => {
		if (!enrollment) return;
		setBusy(true);
		try {
			setEnrollment((await api.put(`/api/admin/doctors/${enrollment._id}/reject`, {})).data?.enrollment || enrollment);
			showToast("Doctor rejected.");
		} catch (err) {
			showToast(err?.response?.data?.msg || "Reject failed.", false);
		} finally {
			setBusy(false);
		}
	};
	const handleApproveDelete = async () => {
		if (!enrollment) return;
		if (!await confirm({
			title: "Delete doctor profile",
			message: "This will permanently delete the doctor's profile. Proceed?",
			confirmText: "Delete",
			tone: "danger"
		})) return;
		setBusy(true);
		try {
			await api.put(`/api/admin/doctors/${enrollment._id}/delete/approve`, {});
			showToast("Doctor profile deleted.");
			setTimeout(() => navigate(backPath), 1500);
		} catch (err) {
			showToast(err?.response?.data?.msg || "Delete approval failed.", false);
		} finally {
			setBusy(false);
		}
	};
	const handleRejectDelete = async () => {
		if (!enrollment) return;
		setBusy(true);
		try {
			setEnrollment((await api.put(`/api/admin/doctors/${enrollment._id}/delete/reject`, {})).data?.enrollment || enrollment);
			showToast("Delete request rejected.");
		} catch (err) {
			showToast(err?.response?.data?.msg || "Delete rejection failed.", false);
		} finally {
			setBusy(false);
		}
	};
	if (loading) return /* @__PURE__ */ jsxs("div", {
		style: {
			display: "flex",
			alignItems: "center",
			justifyContent: "center",
			minHeight: 300,
			flexDirection: "column",
			gap: 14
		},
		children: [/* @__PURE__ */ jsx("div", { className: "adp-spinner" }), /* @__PURE__ */ jsx("p", {
			style: {
				color: "#64748b",
				fontSize: 14
			},
			children: "Loading doctor profile…"
		})]
	});
	if (error || !enrollment) return /* @__PURE__ */ jsxs("div", {
		style: {
			textAlign: "center",
			padding: "60px 20px"
		},
		children: [
			/* @__PURE__ */ jsx("div", {
				style: {
					fontSize: 40,
					marginBottom: 16
				},
				children: "⚠️"
			}),
			/* @__PURE__ */ jsx("h3", {
				style: {
					color: "#334155",
					marginBottom: 8
				},
				children: error || "Doctor not found"
			}),
			/* @__PURE__ */ jsx("button", {
				className: "adp-btn adp-btn--view",
				onClick: () => navigate(backPath),
				children: "← Back to List"
			})
		]
	});
	const e = enrollment;
	const progress = getProgress(e);
	const requestType = getRequestType(e);
	const statusMeta = STATUS_META[progress.status] || STATUS_META.pending;
	const requestMeta = REQUEST_META[requestType] || REQUEST_META.none;
	const fullName = `Dr. ${e.firstName || ""} ${e.surname || ""}`.trim() || e.doctorId?.name || "Unknown Doctor";
	const initials = `${(e.firstName || e.doctorId?.name || "D")[0]}${(e.surname || " ")[0]}`.toUpperCase();
	const phone = [e.countryCode, e.phoneNumber].filter(Boolean).join(" ");
	const location_ = [
		e.city,
		getStateName(e.state, e.country),
		getCountryName(e.country)
	].filter(Boolean).join(", ");
	const createdLabel = e.createdAt ? `Created ${formatDateTime(e.createdAt)}` : "";
	const timestampLabel = [createdLabel, e.updatedAt && (!e.createdAt || wasUpdatedAfterCreation(e.createdAt, e.updatedAt)) ? `${createdLabel ? "Last updated" : "Updated"} ${formatDateTime(e.updatedAt)}` : ""].filter(Boolean).join(" · ");
	const langs = Array.isArray(e.languagesKnown) ? e.languagesKnown.join(", ") : e.languagesKnown || "";
	const referralOtherText = String(e.referralSourceOther || "").trim();
	const referralLabel = !e.referralSource ? "" : e.referralSource === "others" && referralOtherText ? `Others – ${referralOtherText}` : REFERRAL_LABELS[e.referralSource] || String(e.referralSource);
	const canApprove = requestType === "profile_update" && (e.profileUpdateRequestStatus || "pending") === "pending" || e.approvalStatus !== "approved" && progress.completedSteps >= 5;
	return /* @__PURE__ */ jsxs("div", {
		className: "adp-dp",
		style: {
			maxWidth: 980,
			margin: "0 auto",
			paddingBottom: 40
		},
		children: [
			/* @__PURE__ */ jsx("style", { children: `
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.4; }
          }
          .adp-dp-sec-head { padding: 14px 22px; }
          .adp-dp-sec-head--btn { width: 100%; border: 0; font: inherit; text-align: left; cursor: pointer; }
          .adp-dp-sec-body { padding: 18px 22px; container-type: inline-size; }
          .adp-dp-fields { display: grid; gap: 16px 24px; grid-template-columns: repeat(4, minmax(0, 1fr)); }
          .adp-dp-docs { display: grid; gap: 14px; grid-template-columns: repeat(4, minmax(0, 1fr)); }
          .adp-dp-days { display: grid; gap: 10px; grid-template-columns: repeat(auto-fill, minmax(min(100%, 120px), 1fr)); }
          @container (max-width: 799px) {
            .adp-dp-fields { grid-template-columns: repeat(3, minmax(0, 1fr)); }
            .adp-dp-docs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          }
          @container (max-width: 519px) {
            .adp-dp-fields { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 16px; }
          }
          @container (max-width: 419px) {
            .adp-dp-docs { grid-template-columns: minmax(0, 1fr); }
          }
          @container (max-width: 279px) {
            .adp-dp-fields { grid-template-columns: minmax(0, 1fr); }
          }
          .adp-dp-badges { display: flex; flex-direction: column; gap: 8px; align-items: flex-end; }
          .adp-dp-bar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; padding: 18px 22px; }
          .adp-dp-bar-actions { display: flex; gap: 10px; flex-wrap: wrap; }
          .adp-dp-bar-btn { padding: 9px 20px; }
          @media (max-width: 560px) {
            .adp-dp-badges { width: 100%; align-items: center; }
            .adp-dp-bar { padding: 12px; }
            .adp-dp-bar-btn { padding: 9px 12px; }
            .adp-dp-bar-actions { gap: 8px; }
          }
          .adp-dp-split { grid-template-columns: minmax(0, 1fr) auto; }
          .adp-dp-diff { display: grid; grid-template-columns: 1fr 1fr; }
          .adp-dp-diff-before { border-right: 1px solid #f1f5f9; }
          .adp-dp-diff > div { min-width: 0; padding: 12px 14px; }
          .adp-dp input:focus-visible,
          .adp-dp select:focus-visible,
          .adp-dp textarea:focus-visible {
            box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.35);
            border-color: #2563eb;
          }
          @media (max-width: 700px) {
            .adp-dp-split { grid-template-columns: minmax(0, 1fr); }
          }
          @media (max-width: 520px) {
            .adp-dp-diff { grid-template-columns: minmax(0, 1fr); }
            .adp-dp-diff-before { border-right: 0; border-bottom: 1px solid #f1f5f9; }
          }
          @media (max-width: 480px) {
            .adp-dp-sec-head { padding: 12px 14px; }
            .adp-dp-sec-body { padding: 14px; }
          }
          @media (max-width: 768px) {
            .adp-dp-nav button,
            .adp-dp-split button { min-height: 40px; }
          }
        ` }),
			toast && /* @__PURE__ */ jsxs("div", {
				className: `adp-toast ${toast.ok ? "adp-toast--ok" : "adp-toast--err"}`,
				children: [
					/* @__PURE__ */ jsx("span", { children: toast.ok ? "✓" : "!" }),
					" ",
					toast.msg
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "adp-dp-nav",
				style: {
					display: "flex",
					alignItems: "center",
					gap: 14,
					marginBottom: 24,
					minWidth: 0
				},
				children: [/* @__PURE__ */ jsx("button", {
					onClick: () => navigate(backPath),
					style: {
						display: "flex",
						alignItems: "center",
						gap: 6,
						padding: "8px 16px",
						borderRadius: 8,
						border: "1.5px solid #e2e8f0",
						background: "#fff",
						color: "#334155",
						fontWeight: 600,
						fontSize: 13,
						cursor: "pointer"
					},
					children: "← Back"
				}), /* @__PURE__ */ jsxs("div", {
					style: { minWidth: 0 },
					children: [/* @__PURE__ */ jsxs("div", {
						style: {
							fontSize: 12,
							color: "#94a3b8",
							fontWeight: 600
						},
						children: [
							"DOCTOR PROFILE",
							" ",
							editMode && /* @__PURE__ */ jsx("span", {
								style: { color: "#2563eb" },
								children: "· EDIT MODE"
							})
						]
					}), /* @__PURE__ */ jsx("h1", {
						style: {
							margin: 0,
							fontSize: 20,
							fontWeight: 800,
							color: "#0f172a",
							overflowWrap: "anywhere"
						},
						children: fullName
					})]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				style: {
					background: "linear-gradient(135deg,#1e3a5f 0%,#1d4ed8 100%)",
					borderRadius: 16,
					padding: "24px 28px",
					marginBottom: 24,
					display: "flex",
					alignItems: "flex-start",
					gap: 20,
					flexWrap: "wrap"
				},
				children: [
					/* @__PURE__ */ jsx("div", {
						style: {
							width: 72,
							height: 72,
							borderRadius: "50%",
							overflow: "hidden",
							border: "2.5px solid rgba(255,255,255,0.5)",
							flexShrink: 0,
							display: "flex",
							alignItems: "center",
							justifyContent: "center",
							background: "rgba(255,255,255,0.18)"
						},
						children: e.profilePhoto ? /* @__PURE__ */ jsx(SignedImage, {
							enrollmentId: e._id,
							field: "profilePhoto",
							alt: fullName,
							style: {
								width: "100%",
								height: "100%",
								objectFit: "cover"
							},
							fallback: /* @__PURE__ */ jsx("span", {
								style: {
									fontSize: 26,
									fontWeight: 800,
									color: "#fff"
								},
								children: initials
							})
						}) : /* @__PURE__ */ jsx("span", {
							style: {
								fontSize: 26,
								fontWeight: 800,
								color: "#fff"
							},
							children: initials
						})
					}),
					/* @__PURE__ */ jsxs("div", {
						style: {
							flex: 1,
							minWidth: "min(200px, 100%)",
							overflowWrap: "anywhere"
						},
						children: [
							/* @__PURE__ */ jsx("div", {
								style: {
									fontSize: 22,
									fontWeight: 800,
									color: "#fff",
									marginBottom: 4
								},
								children: fullName
							}),
							(e.qualification || e.specialization) && /* @__PURE__ */ jsx("div", {
								style: {
									fontSize: 14,
									color: "rgba(255,255,255,0.85)",
									marginBottom: 4
								},
								children: [e.qualification, e.specialization].filter(Boolean).join(" · ")
							}),
							e.experience && /* @__PURE__ */ jsxs("div", {
								style: {
									fontSize: 13,
									color: "rgba(255,255,255,0.75)",
									marginBottom: 2
								},
								children: [
									"🏅 ",
									e.experience,
									" years experience"
								]
							}),
							location_ && /* @__PURE__ */ jsxs("div", {
								style: {
									fontSize: 13,
									color: "rgba(255,255,255,0.7)"
								},
								children: ["📍 ", location_]
							}),
							timestampLabel && /* @__PURE__ */ jsxs("div", {
								style: {
									fontSize: 12,
									color: "rgba(255,255,255,0.6)",
									marginTop: 6
								},
								children: ["🕒 ", timestampLabel]
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "adp-dp-badges",
						children: [
							/* @__PURE__ */ jsx("span", {
								style: {
									background: statusMeta.bg,
									color: statusMeta.color,
									padding: "5px 14px",
									borderRadius: 50,
									fontSize: 12,
									fontWeight: 700
								},
								children: statusMeta.label
							}),
							/* @__PURE__ */ jsx("span", {
								style: {
									background: requestMeta.bg,
									color: requestMeta.color,
									padding: "5px 14px",
									borderRadius: 50,
									fontSize: 12,
									fontWeight: 700
								},
								children: requestMeta.label
							}),
							e.doctorId?.doctorId && /* @__PURE__ */ jsxs("span", {
								style: {
									background: "rgba(255,255,255,0.15)",
									color: "#fff",
									padding: "5px 14px",
									borderRadius: 50,
									fontSize: 12,
									fontWeight: 700,
									border: "1px solid rgba(255,255,255,0.3)"
								},
								children: ["ID: ", e.doctorId.doctorId]
							}),
							/* @__PURE__ */ jsxs("span", {
								style: {
									background: e.isOnline ? "#10b981" : "#6b7280",
									color: "#fff",
									padding: "5px 14px",
									borderRadius: 50,
									fontSize: 12,
									fontWeight: 700,
									display: "flex",
									alignItems: "center",
									gap: 6
								},
								children: [/* @__PURE__ */ jsx("span", { style: {
									display: "inline-block",
									width: 8,
									height: 8,
									borderRadius: "50%",
									background: "#fff",
									animation: e.isOnline ? "pulse 2s infinite" : "none"
								} }), e.isOnline ? "Online" : "Offline"]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "adp-dp-split",
				style: {
					display: "grid",
					gap: 20,
					marginBottom: 24,
					alignItems: "start"
				},
				children: [/* @__PURE__ */ jsxs("div", {
					style: {
						background: "#fff",
						border: "1px solid #e2e8f0",
						borderRadius: 14,
						padding: "18px 22px"
					},
					children: [/* @__PURE__ */ jsx("div", {
						style: {
							fontSize: 12,
							fontWeight: 700,
							color: "#64748b",
							marginBottom: 10
						},
						children: "ENROLLMENT PROGRESS"
					}), /* @__PURE__ */ jsx(ProgressBar, { progress })]
				}), /* @__PURE__ */ jsxs("div", {
					style: {
						background: "#fff",
						border: "1px solid #e2e8f0",
						borderRadius: 14,
						padding: "18px 22px",
						display: "flex",
						flexDirection: "column",
						gap: 10,
						minWidth: "min(190px, 100%)"
					},
					children: [
						/* @__PURE__ */ jsx("div", {
							style: {
								fontSize: 12,
								fontWeight: 700,
								color: "#64748b",
								marginBottom: 4
							},
							children: "ADMIN ACTIONS"
						}),
						editMode ? /* @__PURE__ */ jsx(Fragment$1, { children: /* @__PURE__ */ jsx("button", {
							onClick: () => {
								setEditMode(false);
								refresh();
							},
							style: {
								padding: "9px 16px",
								borderRadius: 8,
								border: "1.5px solid #e2e8f0",
								background: "#fff",
								color: "#334155",
								fontWeight: 600,
								fontSize: 13,
								cursor: "pointer",
								width: "100%",
								textAlign: "center"
							},
							children: "✕ Cancel Edit"
						}) }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("button", {
							onClick: () => setEditMode(true),
							style: {
								padding: "9px 16px",
								borderRadius: 8,
								border: "1.5px solid #2563eb",
								background: "#eff6ff",
								color: "#1d4ed8",
								fontWeight: 700,
								fontSize: 13,
								cursor: "pointer",
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
								gap: 7,
								width: "100%"
							},
							children: "✏️ Edit Profile"
						}), requestType === "profile_delete" ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("button", {
							className: "adp-btn adp-btn--approve",
							style: {
								width: "100%",
								justifyContent: "center"
							},
							onClick: handleApproveDelete,
							disabled: busy,
							children: busy ? "Processing…" : "Approve Delete"
						}), /* @__PURE__ */ jsx("button", {
							className: "adp-btn adp-btn--reject",
							style: {
								width: "100%",
								justifyContent: "center"
							},
							onClick: handleRejectDelete,
							disabled: busy,
							children: busy ? "Processing…" : "Reject Delete"
						})] }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
							canApprove && /* @__PURE__ */ jsx("button", {
								className: "adp-btn adp-btn--approve",
								style: {
									width: "100%",
									justifyContent: "center"
								},
								onClick: handleApprove,
								disabled: busy,
								children: busy ? "Processing…" : "✓ Approve"
							}),
							e.approvalStatus !== "rejected" && /* @__PURE__ */ jsx("button", {
								className: "adp-btn adp-btn--reject",
								style: {
									width: "100%",
									justifyContent: "center"
								},
								onClick: handleReject,
								disabled: busy,
								children: busy ? "Processing…" : "✕ Reject"
							}),
							!canApprove && e.approvalStatus === "approved" && /* @__PURE__ */ jsx("span", {
								style: {
									fontSize: 13,
									color: "#16a34a",
									fontWeight: 600,
									textAlign: "center"
								},
								children: "✓ Approved"
							})
						] })] }),
						/* @__PURE__ */ jsx("button", {
							onClick: refresh,
							style: {
								padding: "7px 14px",
								borderRadius: 8,
								border: "1.5px solid #e2e8f0",
								background: "#f8fafc",
								color: "#64748b",
								fontWeight: 600,
								fontSize: 12,
								cursor: "pointer"
							},
							children: "↻ Refresh"
						})
					]
				})]
			}),
			editMode ? /* @__PURE__ */ jsx(AdminEditForm, {
				enrollment,
				onSaved: (updated) => {
					setEnrollment(updated);
					setEditMode(false);
				},
				onCancel: () => setEditMode(false),
				showToast
			}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
				requestType === "profile_update" && /* @__PURE__ */ jsx(ProfileChangeSummary, {
					changes: e.pendingProfileChanges,
					requestedAt: e.profileUpdateRequestedAt
				}),
				/* @__PURE__ */ jsxs(Section, {
					icon: "👤",
					title: "Personal & Contact Details",
					children: [e.profilePhoto ? /* @__PURE__ */ jsxs("div", {
						style: {
							display: "flex",
							alignItems: "center",
							gap: 16,
							padding: "14px 18px",
							background: "#f0fdf4",
							border: "1px solid #86efac",
							borderRadius: 10,
							marginBottom: 18
						},
						children: [/* @__PURE__ */ jsx(SignedImage, {
							enrollmentId: e._id,
							field: "profilePhoto",
							alt: fullName,
							style: {
								width: 72,
								height: 72,
								borderRadius: "50%",
								objectFit: "cover",
								border: "2.5px solid #16a34a",
								flexShrink: 0
							}
						}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
							style: {
								fontSize: 13,
								fontWeight: 700,
								color: "#166534"
							},
							children: "✅ Profile Photo Uploaded"
						}), /* @__PURE__ */ jsx(SignedDocumentButton, {
							enrollmentId: e._id,
							field: "profilePhoto",
							label: "View full size",
							style: {
								padding: 0,
								border: "none",
								background: "transparent",
								color: "#2563eb",
								fontSize: 12,
								fontWeight: 700,
								cursor: "pointer",
								fontFamily: "inherit"
							}
						})] })]
					}) : /* @__PURE__ */ jsx("div", {
						style: {
							padding: "12px 16px",
							background: "#fafafa",
							border: "1px dashed #e2e8f0",
							borderRadius: 10,
							marginBottom: 18,
							fontSize: 13,
							color: "#94a3b8",
							fontStyle: "italic"
						},
						children: "📷 No profile photo uploaded."
					}), /* @__PURE__ */ jsxs("div", {
						className: "adp-dp-fields",
						children: [
							/* @__PURE__ */ jsx(Field, {
								label: "First Name",
								value: e.firstName
							}),
							/* @__PURE__ */ jsx(Field, {
								label: "Surname",
								value: e.surname
							}),
							/* @__PURE__ */ jsx(Field, {
								label: "Email",
								value: e.email || e.doctorId?.email
							}),
							/* @__PURE__ */ jsx(Field, {
								label: "Mobile",
								value: phone
							}),
							/* @__PURE__ */ jsx(Field, {
								label: "Gender",
								value: e.gender
							}),
							/* @__PURE__ */ jsx(Field, {
								label: "Date of Birth",
								value: e.dob
							}),
							/* @__PURE__ */ jsx(Field, {
								label: "Languages",
								value: langs,
								full: langs?.length > 40
							}),
							/* @__PURE__ */ jsx(Field, {
								label: "Heard About Us",
								value: referralLabel
							})
						]
					})]
				}),
				/* @__PURE__ */ jsx(Section, {
					icon: "📍",
					title: "Location",
					children: /* @__PURE__ */ jsxs("div", {
						className: "adp-dp-fields",
						children: [
							/* @__PURE__ */ jsx(Field, {
								label: "Country",
								value: getCountryName(e.country)
							}),
							/* @__PURE__ */ jsx(Field, {
								label: "State",
								value: getStateName(e.state, e.country)
							}),
							/* @__PURE__ */ jsx(Field, {
								label: "City",
								value: e.city
							}),
							/* @__PURE__ */ jsx(Field, {
								label: "ZIP / Postal",
								value: e.zip
							}),
							/* @__PURE__ */ jsx(Field, {
								label: "Street Address",
								value: e.address,
								full: true
							})
						]
					})
				}),
				/* @__PURE__ */ jsxs(Section, {
					collapsible: true,
					icon: "🩺",
					title: "Professional Details",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "adp-dp-fields",
							children: [
								/* @__PURE__ */ jsx(Field, {
									label: "Specialization",
									value: e.specialization
								}),
								/* @__PURE__ */ jsx(Field, {
									label: "Sub-Specialization",
									value: e.subSpecialization
								}),
								/* @__PURE__ */ jsx(Field, {
									label: "Qualification",
									value: e.qualification
								}),
								/* @__PURE__ */ jsx(Field, {
									label: "Experience",
									value: e.experience ? `${e.experience} years` : ""
								}),
								/* @__PURE__ */ jsx(Field, {
									label: "Medical School",
									value: e.medicalSchool
								}),
								/* @__PURE__ */ jsx(Field, {
									label: "Graduation Year",
									value: e.registrationYear
								}),
								/* @__PURE__ */ jsx(Field, {
									label: "Medical Council",
									value: e.medicalCouncilName
								}),
								/* @__PURE__ */ jsx(Field, {
									label: "NPI",
									value: e.medicalRegistrationNumber
								}),
								/* @__PURE__ */ jsx(Field, {
									label: "Medical License No.",
									value: e.medicalLicense
								}),
								/* @__PURE__ */ jsx(Field, {
									label: "Consultation Fee",
									value: e.consultantFees ? `${e.feeCurrency || "USD"} ${e.consultantFees}` : ""
								})
							]
						}),
						(e.clinicName || e.clinicAddress) && /* @__PURE__ */ jsxs("div", {
							style: {
								marginTop: 16,
								paddingTop: 16,
								borderTop: "1px solid #f1f5f9"
							},
							children: [/* @__PURE__ */ jsx("div", {
								style: {
									fontSize: 12,
									fontWeight: 700,
									color: "#94a3b8",
									textTransform: "uppercase",
									letterSpacing: "0.05em",
									marginBottom: 10
								},
								children: "Clinic / Practice"
							}), /* @__PURE__ */ jsxs("div", {
								className: "adp-dp-fields",
								children: [/* @__PURE__ */ jsx(Field, {
									label: "Clinic Name",
									value: e.clinicName
								}), /* @__PURE__ */ jsx(Field, {
									label: "Clinic Address",
									value: e.clinicAddress,
									full: true
								})]
							})]
						}),
						(e.country === "US" || e.country === "CA") && (Array.isArray(e.licensedStates) ? e.licensedStates : e.state ? [e.state] : []).length > 0 && /* @__PURE__ */ jsxs("div", {
							style: {
								marginTop: 16,
								paddingTop: 16,
								borderTop: "1px solid #f1f5f9"
							},
							children: [/* @__PURE__ */ jsx("div", {
								style: {
									fontSize: 12,
									fontWeight: 700,
									color: "#94a3b8",
									textTransform: "uppercase",
									letterSpacing: "0.05em",
									marginBottom: 10
								},
								children: "🏛️ State/Territory Licensing"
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
										gap: 6,
										padding: "4px 12px",
										background: "#f8fafc",
										border: "1px solid #cbd5e1",
										borderRadius: 20,
										fontSize: 13,
										color: "#334155",
										fontWeight: 500
									},
									children: stateName
								}, stateName))
							})]
						}),
						Array.isArray(e.internationalLicenses) && e.internationalLicenses.length > 0 && /* @__PURE__ */ jsxs("div", {
							style: {
								marginTop: 16,
								paddingTop: 16,
								borderTop: "1px solid #f1f5f9"
							},
							children: [/* @__PURE__ */ jsx("div", {
								style: {
									fontSize: 12,
									fontWeight: 700,
									color: "#94a3b8",
									textTransform: "uppercase",
									letterSpacing: "0.05em",
									marginBottom: 10
								},
								children: "🌍 International Medical Licenses"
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
										gap: 6,
										padding: "4px 12px",
										background: "#eff6ff",
										border: "1px solid #bfdbfe",
										borderRadius: 20,
										fontSize: 13,
										color: "#1d4ed8",
										fontWeight: 500
									},
									children: country
								}, country))
							})]
						}),
						e.aboutDoctor && /* @__PURE__ */ jsxs("div", {
							style: {
								marginTop: 16,
								paddingTop: 16,
								borderTop: "1px solid #f1f5f9"
							},
							children: [/* @__PURE__ */ jsx("div", {
								style: {
									fontSize: 11,
									fontWeight: 700,
									color: "#94a3b8",
									textTransform: "uppercase",
									letterSpacing: "0.05em",
									marginBottom: 8
								},
								children: "About Doctor"
							}), /* @__PURE__ */ jsx("p", {
								style: {
									margin: 0,
									fontSize: 14,
									color: "#334155",
									lineHeight: 1.7
								},
								children: e.aboutDoctor
							})]
						})
					]
				}),
				/* @__PURE__ */ jsx(Section, {
					collapsible: true,
					icon: "📋",
					title: "Submitted Documents",
					children: /* @__PURE__ */ jsxs("div", {
						className: "adp-dp-docs",
						children: [
							/* @__PURE__ */ jsx(DocItem, {
								label: "Government ID / Nationality Proof",
								filename: e.idProof,
								enrollmentId: e._id,
								field: "idProof"
							}),
							/* @__PURE__ */ jsx(DocItem, {
								label: "Medical Degree Certificate",
								filename: e.degreeFile,
								enrollmentId: e._id,
								field: "degreeFile"
							}),
							/* @__PURE__ */ jsx(DocItem, {
								label: "Medical License Document",
								filename: e.medicalLicenseFile,
								enrollmentId: e._id,
								field: "medicalLicenseFile"
							}),
							/* @__PURE__ */ jsx(DocItem, {
								label: "Malpractice Insurance License",
								filename: e.malpracticeInsuranceFile,
								enrollmentId: e._id,
								field: "malpracticeInsuranceFile"
							})
						]
					})
				}),
				/* @__PURE__ */ jsxs(Section, {
					collapsible: true,
					icon: "🗓️",
					title: "Availability Schedule",
					children: [e.timezone && /* @__PURE__ */ jsxs("div", {
						style: {
							marginBottom: 14,
							padding: "8px 14px",
							background: "#eff6ff",
							borderRadius: 8,
							display: "inline-flex",
							alignItems: "center",
							gap: 8
						},
						children: [/* @__PURE__ */ jsx("span", {
							style: { fontSize: 12 },
							children: "🕐"
						}), /* @__PURE__ */ jsxs("span", {
							style: {
								fontSize: 13,
								fontWeight: 600,
								color: "#1d4ed8"
							},
							children: ["Timezone: ", e.timezone]
						})]
					}), e.availability && typeof e.availability === "object" && Object.keys(e.availability).length > 0 ? /* @__PURE__ */ jsx("div", {
						className: "adp-dp-days",
						children: DAYS.map((day) => {
							const dayData = e.availability[day];
							if (!dayData) return null;
							return /* @__PURE__ */ jsxs("div", {
								style: {
									padding: "12px 16px",
									borderRadius: 10,
									border: `1.5px solid ${dayData.enabled ? "#bfdbfe" : "#e2e8f0"}`,
									background: dayData.enabled ? "#eff6ff" : "#f8fafc"
								},
								children: [/* @__PURE__ */ jsxs("div", {
									style: {
										display: "flex",
										justifyContent: "space-between",
										alignItems: "center",
										flexWrap: "wrap",
										gap: 4,
										marginBottom: dayData.enabled ? 8 : 0
									},
									children: [/* @__PURE__ */ jsx("span", {
										style: {
											fontWeight: 700,
											fontSize: 13,
											color: dayData.enabled ? "#1d4ed8" : "#94a3b8"
										},
										children: day
									}), /* @__PURE__ */ jsx("span", {
										style: {
											fontSize: 11,
											fontWeight: 700,
											padding: "2px 8px",
											borderRadius: 50,
											background: dayData.enabled ? "#dcfce7" : "#f1f5f9",
											color: dayData.enabled ? "#166534" : "#94a3b8"
										},
										children: dayData.enabled ? "Available" : "Off"
									})]
								}), dayData.enabled && Array.isArray(dayData.blocks) && dayData.blocks.map((b, i) => /* @__PURE__ */ jsxs("div", {
									style: {
										fontSize: 12,
										color: "#334155",
										fontWeight: 500,
										marginTop: 4
									},
									children: [
										b.start,
										" – ",
										b.end
									]
								}, i))]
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
					collapsible: true,
					icon: "💳",
					title: "Payout Information",
					children: /* @__PURE__ */ jsxs("div", {
						className: "adp-dp-fields",
						children: [
							/* @__PURE__ */ jsx(Field, {
								label: "Bank Name",
								value: e.bankName
							}),
							/* @__PURE__ */ jsx(Field, {
								label: "Account Number",
								value: e.accountNumber
							}),
							/* @__PURE__ */ jsx(Field, {
								label: "SWIFT / BIC",
								value: e.ifscCode
							}),
							/* @__PURE__ */ jsx(Field, {
								label: "PayPal ID",
								value: e.paypalId
							})
						]
					})
				}),
				requestType === "profile_delete" && /* @__PURE__ */ jsx(Section, {
					icon: "🗑️",
					title: "Profile Delete Request",
					children: /* @__PURE__ */ jsx("div", {
						style: {
							background: "#fff7f7",
							border: "1px solid #fecaca",
							borderRadius: 10,
							padding: "14px 18px"
						},
						children: /* @__PURE__ */ jsxs("div", {
							style: {
								display: "grid",
								gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 200px), 1fr))",
								gap: "12px 24px"
							},
							children: [/* @__PURE__ */ jsx(Field, {
								label: "Requested At",
								value: e.profileDeleteRequestedAt ? new Date(e.profileDeleteRequestedAt).toLocaleString() : ""
							}), /* @__PURE__ */ jsx(Field, {
								label: "Reason",
								value: e.profileDeleteReason,
								full: true
							})]
						})
					})
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "adp-dp-bar",
					style: {
						background: "#fff",
						border: "1px solid #e2e8f0",
						borderRadius: 14
					},
					children: [/* @__PURE__ */ jsx("button", {
						className: "adp-dp-bar-btn",
						onClick: () => navigate(backPath),
						style: {
							display: "flex",
							alignItems: "center",
							gap: 6,
							borderRadius: 8,
							border: "1.5px solid #e2e8f0",
							background: "#fff",
							color: "#334155",
							fontWeight: 600,
							fontSize: 13,
							cursor: "pointer"
						},
						children: "← Back to List"
					}), /* @__PURE__ */ jsxs("div", {
						className: "adp-dp-bar-actions",
						children: [/* @__PURE__ */ jsx("button", {
							className: "adp-dp-bar-btn",
							onClick: () => setEditMode(true),
							style: {
								borderRadius: 8,
								border: "1.5px solid #2563eb",
								background: "#eff6ff",
								color: "#1d4ed8",
								fontWeight: 700,
								fontSize: 13,
								cursor: "pointer",
								display: "flex",
								alignItems: "center",
								gap: 6
							},
							children: "✏️ Edit Profile"
						}), requestType === "profile_delete" ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("button", {
							className: "adp-btn adp-btn--approve",
							onClick: handleApproveDelete,
							disabled: busy,
							children: busy ? "Processing…" : "Approve Delete"
						}), /* @__PURE__ */ jsx("button", {
							className: "adp-btn adp-btn--reject",
							onClick: handleRejectDelete,
							disabled: busy,
							children: busy ? "Processing…" : "Reject Delete"
						})] }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [canApprove && /* @__PURE__ */ jsx("button", {
							className: "adp-btn adp-btn--approve",
							onClick: handleApprove,
							disabled: busy,
							children: busy ? "Processing…" : "✓ Approve"
						}), e.approvalStatus !== "rejected" && /* @__PURE__ */ jsx("button", {
							className: "adp-btn adp-btn--reject",
							onClick: handleReject,
							disabled: busy,
							children: busy ? "Processing…" : "✕ Reject"
						})] })]
					})]
				})
			] })
		]
	});
}
//#endregion
export { AdminDoctorProfile as default };
