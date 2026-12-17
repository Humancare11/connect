import { t as api } from "./api-Hy3yifFV.js";
import { M as useAuth } from "../entry-server.js";
import { useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/utils/patientProfile.js
var GENDER_OPTIONS = [
	"Male",
	"Female",
	"Other"
];
var DOB_MIN = "1900-01-01";
function todayIst(now = /* @__PURE__ */ new Date()) {
	return new Intl.DateTimeFormat("en-CA", {
		timeZone: "Asia/Kolkata",
		year: "numeric",
		month: "2-digit",
		day: "2-digit"
	}).format(now);
}
function dobError(dob, now = /* @__PURE__ */ new Date()) {
	const value = String(dob || "").trim();
	if (!value) return "Date of Birth is required.";
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "Date of Birth must be a valid date.";
	const d = /* @__PURE__ */ new Date(`${value}T00:00:00.000Z`);
	if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) return "Date of Birth must be a valid date.";
	if (value > todayIst(now)) return "Date of Birth cannot be in the future.";
	if (value < "1900-01-01") return "Date of Birth must be in or after 1900.";
	return "";
}
var genderError = (gender) => GENDER_OPTIONS.includes(String(gender || "").trim()) ? "" : "Please select a gender.";
var profileIsComplete = (user) => !!user && !dobError(user.dob) && !genderError(user.gender);
var WEB_CLIENT_CONFIG = { headers: { "X-Client": "web" } };
var isProfileIncompleteError = (err) => err?.response?.status === 422 && err?.response?.data?.code === "PROFILE_INCOMPLETE";
//#endregion
//#region src/components/booking/PatientDetailsStep.jsx
function PatientDetailsStep({ onSaved, onBack }) {
	const { user, updateUser } = useAuth();
	const [dob, setDob] = useState(user?.dob || "");
	const [gender, setGender] = useState(user?.gender || "");
	const [errors, setErrors] = useState({});
	const [saving, setSaving] = useState(false);
	const [saveErr, setSaveErr] = useState("");
	const save = async () => {
		const next = {
			dob: dobError(dob),
			gender: genderError(gender)
		};
		setErrors(next);
		setSaveErr("");
		if (next.dob || next.gender) return;
		setSaving(true);
		try {
			const res = await api.put("/api/auth/patient-details", {
				dob,
				gender
			});
			updateUser({
				...user,
				...res.data.user
			});
			onSaved?.();
		} catch (err) {
			setSaveErr(err?.response?.data?.msg || "Could not save your details. Please try again.");
		} finally {
			setSaving(false);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "ap-form",
		children: [
			onBack && /* @__PURE__ */ jsxs("button", {
				className: "ap-pay-back",
				type: "button",
				onClick: onBack,
				children: [/* @__PURE__ */ jsx("svg", {
					width: "15",
					height: "15",
					viewBox: "0 0 24 24",
					fill: "none",
					stroke: "currentColor",
					strokeWidth: "2.5",
					strokeLinecap: "round",
					children: /* @__PURE__ */ jsx("polyline", { points: "15 18 9 12 15 6" })
				}), "Back to details"]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "ap-step",
				children: [/* @__PURE__ */ jsx("div", {
					className: "ap-step-title",
					style: { fontSize: 16 },
					children: "Complete your details"
				}), /* @__PURE__ */ jsx("div", {
					className: "ap-step-meta",
					style: { marginTop: 4 },
					children: "We need this once, for your safety. Next time we won't ask again."
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "ap-step",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "ap-step-header",
						children: /* @__PURE__ */ jsxs("div", {
							className: "ap-step-title",
							children: [
								/* @__PURE__ */ jsx("label", {
									htmlFor: "ap-details-dob",
									children: "Date of Birth"
								}),
								" ",
								/* @__PURE__ */ jsx("span", {
									style: { color: "#e11d48" },
									children: "*"
								})
							]
						})
					}),
					/* @__PURE__ */ jsx("input", {
						id: "ap-details-dob",
						className: `ap-date-input${errors.dob ? " ap-date-input--err" : ""}`,
						type: "date",
						lang: "en-US",
						value: dob,
						min: DOB_MIN,
						max: todayIst(),
						"aria-invalid": errors.dob ? "true" : void 0,
						"aria-describedby": errors.dob ? "ap-details-dob-error" : void 0,
						onChange: (e) => {
							setDob(e.target.value);
							setErrors((prev) => ({
								...prev,
								dob: ""
							}));
						}
					}),
					errors.dob && /* @__PURE__ */ jsx("p", {
						className: "ap-error",
						id: "ap-details-dob-error",
						role: "alert",
						children: errors.dob
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "ap-step",
				role: "radiogroup",
				"aria-labelledby": "ap-details-gender-label",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "ap-step-header",
						children: /* @__PURE__ */ jsxs("div", {
							className: "ap-step-title",
							id: "ap-details-gender-label",
							children: ["Gender ", /* @__PURE__ */ jsx("span", {
								style: { color: "#e11d48" },
								children: "*"
							})]
						})
					}),
					/* @__PURE__ */ jsx("div", {
						className: "ap-gender-options",
						children: GENDER_OPTIONS.map((g) => /* @__PURE__ */ jsxs("label", {
							className: `ap-gender-option${gender === g ? " ap-gender-option--on" : ""}`,
							children: [/* @__PURE__ */ jsx("input", {
								type: "radio",
								name: "ap-details-gender",
								value: g,
								checked: gender === g,
								onChange: () => {
									setGender(g);
									setErrors((prev) => ({
										...prev,
										gender: ""
									}));
								}
							}), /* @__PURE__ */ jsx("span", { children: g })]
						}, g))
					}),
					errors.gender && /* @__PURE__ */ jsx("p", {
						className: "ap-error",
						role: "alert",
						children: errors.gender
					})
				]
			}),
			saveErr && /* @__PURE__ */ jsx("p", {
				className: "ap-error",
				role: "alert",
				children: saveErr
			}),
			/* @__PURE__ */ jsx("button", {
				className: "ap-submit",
				type: "button",
				disabled: saving,
				onClick: save,
				children: saving ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", { className: "ap-spinner ap-spinner--white" }), " Saving…"] }) : "Save & Continue to Payment →"
			})
		]
	});
}
//#endregion
export { profileIsComplete as i, WEB_CLIENT_CONFIG as n, isProfileIncompleteError as r, PatientDetailsStep as t };
