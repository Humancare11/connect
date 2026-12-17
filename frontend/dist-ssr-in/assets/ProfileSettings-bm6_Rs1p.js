import { t as api } from "./api-Hy3yifFV.js";
import { t as Button } from "./Button-Bfc4r4HW.js";
import { M as useAuth } from "../entry-server.js";
import { a as parseValue, n as PhoneInputField } from "./PhoneInputField-DaEJE0om.js";
import { n as getMobileError, t as LocationSelects } from "./LocationSelects-C37Y_MXf.js";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { createPortal } from "react-dom";
import { Country } from "country-state-city";
//#region src/components/DeleteAccountModal.jsx
var DANGER$1 = "#c0392b";
var DANGER_BG$1 = "#fcedec";
var FONT$1 = "var(--font-secondary)";
var REASON_MAX = 500;
var WARNING = "Deleting your account is permanent. Once processed, you will lose access to your appointment history, medical records, and any saved details in your account.";
var NEXT_STEPS = [
	"Submitting this form sends a deletion request to our support team — it is not instant.",
	"We will delete your personal data, except where we are required to retain records (e.g. medical or billing history) to comply with the law.",
	"We will email you when your request is received and again once it has been processed."
];
var FOCUSABLE = "button:not([disabled]), textarea:not([disabled]), input:not([disabled]), a[href]";
var STYLES = `
.dam-overlay {
  position: fixed;
  inset: 0;
  z-index: 2500;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  padding: 16px;
  background: rgba(11, 4, 67, 0.5);
  font-family: ${FONT$1};
  overscroll-behavior: contain;
}
.dam-dialog {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 100%;
  max-width: 520px;
  max-height: 90vh;
  max-height: 90dvh;
  background: #fff;
  border-radius: 20px;
  box-shadow: 0 24px 60px rgba(11, 4, 67, 0.28);
  overflow: hidden;
}
.dam-form {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-height: 0;
  margin: 0;
}
.dam-head {
  flex: none;
  padding: 22px 26px 14px;
}
.dam-body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  padding: 0 26px 8px;
}
.dam-foot {
  flex: none;
  padding: 14px 26px 20px;
  border-top: 1px solid #eef1f8;
  background: #fff;
}
.dam-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  flex-wrap: wrap;
}
.dam-done {
  flex: 1 1 auto;
  padding: 22px 26px 24px;
  overflow-y: auto;
  min-height: 0;
  text-align: center;
}
@media (max-width: 480px) {
  .dam-overlay { padding: 10px; }
  .dam-head { padding: 18px 18px 12px; }
  .dam-body { padding: 0 18px 6px; }
  .dam-foot { padding: 12px 18px 16px; }
  .dam-done { padding: 20px 18px 22px; }
  .dam-actions { flex-direction: column-reverse; gap: 8px; }
  .dam-actions > button { width: 100%; }
}
`;
/**
* Confirmation modal for "Delete my account". Submits a deletion REQUEST
* (POST /api/auth/account-delete-request) that an admin approves or rejects;
* the account stays active and the user stays signed in meanwhile.
*
* Props: onClose(), onSubmitted(user) — `user` is the server's updated copy.
*/
function DeleteAccountModal({ onClose, onSubmitted }) {
	const [reason, setReason] = useState("");
	const [acknowledged, setAcknowledged] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [submitted, setSubmitted] = useState(false);
	const [error, setError] = useState("");
	const dialogRef = useRef(null);
	const reasonRef = useRef(null);
	const doneRef = useRef(null);
	useEffect(() => {
		const trigger = document.activeElement;
		const html = document.documentElement;
		const body = document.body;
		const previous = {
			htmlOverflow: html.style.overflow,
			bodyOverflow: body.style.overflow,
			bodyPaddingRight: body.style.paddingRight
		};
		const scrollbar = window.innerWidth - html.clientWidth;
		html.style.overflow = "hidden";
		body.style.overflow = "hidden";
		if (scrollbar > 0) {
			const current = parseFloat(window.getComputedStyle(body).paddingRight) || 0;
			body.style.paddingRight = `${current + scrollbar}px`;
		}
		reasonRef.current?.focus();
		return () => {
			html.style.overflow = previous.htmlOverflow;
			body.style.overflow = previous.bodyOverflow;
			body.style.paddingRight = previous.bodyPaddingRight;
			if (trigger && typeof trigger.focus === "function" && document.contains(trigger)) trigger.focus();
		};
	}, []);
	useEffect(() => {
		if (submitted) doneRef.current?.focus();
	}, [submitted]);
	useEffect(() => {
		const onDocumentKeyDown = (e) => {
			if (e.key === "Escape" && !submitting) onClose();
		};
		document.addEventListener("keydown", onDocumentKeyDown);
		return () => document.removeEventListener("keydown", onDocumentKeyDown);
	}, [submitting, onClose]);
	const requestClose = () => {
		if (!submitting) onClose();
	};
	const onKeyDown = (e) => {
		if (e.key !== "Tab") return;
		const nodes = dialogRef.current?.querySelectorAll(FOCUSABLE);
		if (!nodes || nodes.length === 0) return;
		const first = nodes[0];
		const last = nodes[nodes.length - 1];
		if (e.shiftKey && document.activeElement === first) {
			e.preventDefault();
			last.focus();
		} else if (!e.shiftKey && document.activeElement === last) {
			e.preventDefault();
			first.focus();
		} else if (!dialogRef.current.contains(document.activeElement)) {
			e.preventDefault();
			first.focus();
		}
	};
	const submit = async (e) => {
		e.preventDefault();
		if (!acknowledged || submitting) return;
		setSubmitting(true);
		setError("");
		try {
			const res = await api.post("/api/auth/account-delete-request", { reason: reason.trim() }, { authRole: "user" });
			setSubmitted(true);
			onSubmitted?.(res.data?.user);
		} catch (err) {
			const status = err?.response?.status;
			if (!err?.response) setError("We couldn't reach the server. Check your connection and try again.");
			else if (status === 400 && /already pending/i.test(err.response.data?.msg || "")) {
				setSubmitted(true);
				onSubmitted?.(null, { alreadyPending: true });
			} else setError(err.response.data?.msg || "Unable to submit your request right now. Please try again, or email support@humancareconnect.co.");
		} finally {
			setSubmitting(false);
		}
	};
	return createPortal(/* @__PURE__ */ jsxs("div", {
		className: "dam-overlay",
		onMouseDown: (e) => {
			if (e.target === e.currentTarget) requestClose();
		},
		onKeyDown,
		children: [/* @__PURE__ */ jsx("style", { children: STYLES }), /* @__PURE__ */ jsx("div", {
			ref: dialogRef,
			className: "dam-dialog",
			role: "dialog",
			"aria-modal": "true",
			"aria-labelledby": "dam-title",
			children: submitted ? /* @__PURE__ */ jsxs("div", {
				className: "dam-done",
				children: [
					/* @__PURE__ */ jsx("div", {
						style: {
							width: 64,
							height: 64,
							borderRadius: "50%",
							background: "#eaedf9",
							margin: "0 auto 16px",
							display: "flex",
							alignItems: "center",
							justifyContent: "center",
							fontSize: 28
						},
						"aria-hidden": "true",
						children: "✉️"
					}),
					/* @__PURE__ */ jsx("h2", {
						id: "dam-title",
						style: {
							fontSize: 19,
							fontWeight: 800,
							color: "#0b0443",
							margin: "0 0 10px"
						},
						children: "Request submitted"
					}),
					/* @__PURE__ */ jsx("p", {
						style: {
							fontSize: 14,
							color: "#6b7ca3",
							lineHeight: 1.6,
							margin: "0 0 8px"
						},
						children: "We've received your account deletion request. Our support team will review it and email you once it has been processed."
					}),
					/* @__PURE__ */ jsx("p", {
						style: {
							fontSize: 13.5,
							color: "#6b7ca3",
							lineHeight: 1.6,
							margin: "0 0 20px"
						},
						children: "Your account stays active until then, and you can cancel the request from Profile Settings at any time."
					}),
					/* @__PURE__ */ jsx(Button, {
						variant: "secondary",
						ref: doneRef,
						type: "button",
						onClick: onClose,
						children: "Done"
					})
				]
			}) : /* @__PURE__ */ jsxs("form", {
				className: "dam-form",
				onSubmit: submit,
				noValidate: true,
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "dam-head",
						children: /* @__PURE__ */ jsx("h2", {
							id: "dam-title",
							style: {
								fontSize: 19,
								fontWeight: 800,
								color: "#0b0443",
								margin: 0
							},
							children: "Delete your account"
						})
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dam-body",
						children: [
							/* @__PURE__ */ jsxs("div", {
								role: "alert",
								style: {
									display: "flex",
									gap: 10,
									background: DANGER_BG$1,
									color: DANGER$1,
									borderRadius: 12,
									padding: "13px 14px",
									fontSize: 13.5,
									lineHeight: 1.5,
									marginBottom: 18
								},
								children: [/* @__PURE__ */ jsx("span", {
									"aria-hidden": "true",
									children: "⚠️"
								}), /* @__PURE__ */ jsx("span", { children: WARNING })]
							}),
							/* @__PURE__ */ jsx("h3", {
								style: {
									fontSize: 14,
									fontWeight: 800,
									color: "#0b0443",
									margin: "0 0 8px"
								},
								children: "What happens next"
							}),
							/* @__PURE__ */ jsx("ul", {
								style: {
									margin: "0 0 20px",
									paddingLeft: 18,
									color: "#6b7ca3",
									fontSize: 13,
									lineHeight: 1.55
								},
								children: NEXT_STEPS.map((text) => /* @__PURE__ */ jsx("li", {
									style: { marginBottom: 5 },
									children: text
								}, text))
							}),
							/* @__PURE__ */ jsx("label", {
								htmlFor: "dam-reason",
								style: {
									display: "block",
									fontSize: 13,
									fontWeight: 800,
									color: "#0b0443",
									marginBottom: 8
								},
								children: "Reason (optional)"
							}),
							/* @__PURE__ */ jsx("textarea", {
								id: "dam-reason",
								ref: reasonRef,
								value: reason,
								onChange: (e) => setReason(e.target.value.slice(0, REASON_MAX)),
								rows: 4,
								maxLength: REASON_MAX,
								placeholder: "Let us know why you're leaving — it helps us improve.",
								style: {
									width: "100%",
									boxSizing: "border-box",
									padding: "12px 14px",
									borderRadius: 12,
									border: "1.5px solid rgba(203,213,225,0.9)",
									fontFamily: FONT$1,
									fontSize: 14,
									color: "#0b0443",
									resize: "vertical",
									outline: "none"
								}
							}),
							/* @__PURE__ */ jsxs("div", {
								style: {
									textAlign: "right",
									fontSize: 11.5,
									color: "#94a3b8",
									margin: "4px 0 12px"
								},
								children: [
									reason.length,
									"/",
									REASON_MAX
								]
							}),
							/* @__PURE__ */ jsxs("label", {
								style: {
									display: "flex",
									gap: 10,
									alignItems: "flex-start",
									cursor: "pointer",
									fontSize: 13.5,
									color: "#0b0443",
									lineHeight: 1.5,
									marginBottom: 14
								},
								children: [/* @__PURE__ */ jsx("input", {
									type: "checkbox",
									checked: acknowledged,
									onChange: (e) => setAcknowledged(e.target.checked),
									style: {
										width: 18,
										height: 18,
										marginTop: 2,
										accentColor: DANGER$1,
										flexShrink: 0
									}
								}), /* @__PURE__ */ jsx("span", { children: "I understand this action is permanent and I want to request deletion of my account and data." })]
							}),
							error && /* @__PURE__ */ jsx("div", {
								role: "alert",
								style: {
									background: DANGER_BG$1,
									color: DANGER$1,
									borderRadius: 10,
									padding: "10px 12px",
									fontSize: 13,
									fontWeight: 600,
									marginBottom: 12
								},
								children: error
							}),
							/* @__PURE__ */ jsxs("p", {
								style: {
									textAlign: "center",
									fontSize: 12.5,
									color: "#6b7ca3",
									margin: "6px 0 8px"
								},
								children: [
									"Prefer email?",
									" ",
									/* @__PURE__ */ jsx("a", {
										href: "mailto:support@humancareconnect.co?subject=Account%20Deletion%20Request",
										style: {
											color: "#083ab0",
											fontWeight: 700
										},
										children: "support@humancareconnect.co"
									})
								]
							})
						]
					}),
					/* @__PURE__ */ jsx("div", {
						className: "dam-foot",
						children: /* @__PURE__ */ jsxs("div", {
							className: "dam-actions",
							children: [/* @__PURE__ */ jsx(Button, {
								variant: "secondary",
								type: "button",
								onClick: requestClose,
								disabled: submitting,
								children: "Keep my account"
							}), /* @__PURE__ */ jsx(Button, {
								variant: "danger",
								loading: submitting,
								type: "submit",
								disabled: !acknowledged || submitting,
								children: submitting ? "Submitting…" : "Submit deletion request"
							})]
						})
					})
				]
			})
		})]
	}), document.body);
}
//#endregion
//#region src/components/DeleteAccountSection.jsx
var DANGER = "#c0392b";
var DANGER_BG = "#fcedec";
var FONT = "var(--font-secondary)";
var formatDate = (value) => {
	if (!value) return "";
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-US", {
		year: "numeric",
		month: "long",
		day: "numeric"
	});
};
/**
* "Delete account" card at the bottom of Profile Settings.
*
* The state comes from the user's `deletionRequestStatus` (returned by
* /api/auth/me and login):
*   none / approved → button that opens the confirmation modal
*   pending         → "Deletion requested" banner + Cancel request
*   rejected        → "declined" notice + button to ask again
*/
function DeleteAccountSection() {
	const { user, updateUser } = useAuth();
	const [open, setOpen] = useState(false);
	const [cancelling, setCancelling] = useState(false);
	const [error, setError] = useState("");
	if (!user) return null;
	const status = user.deletionRequestStatus || "none";
	const pending = status === "pending";
	const requestedOn = formatDate(user.deletionRequestedAt);
	const handleSubmitted = (serverUser, { alreadyPending } = {}) => {
		updateUser(serverUser ? {
			...user,
			...serverUser
		} : {
			...user,
			deletionRequestStatus: alreadyPending ? "pending" : user.deletionRequestStatus
		});
	};
	const cancelRequest = async () => {
		if (cancelling) return;
		setCancelling(true);
		setError("");
		try {
			const res = await api.post("/api/auth/account-delete-request/cancel", null, { authRole: "user" });
			updateUser({
				...user,
				...res.data?.user || {
					deletionRequestStatus: "none",
					deletionRequestedAt: null
				}
			});
		} catch (err) {
			if (!err?.response) setError("We couldn't reach the server. Check your connection and try again.");
			else if (err.response.status === 400) {
				try {
					updateUser((await api.get("/api/auth/me", { authRole: "user" })).data.user);
				} catch {}
				setError(err.response.data?.msg || "There is no pending request to cancel.");
			} else setError(err.response.data?.msg || "Unable to cancel your request right now. Please try again.");
		} finally {
			setCancelling(false);
		}
	};
	return /* @__PURE__ */ jsxs("section", {
		"aria-labelledby": "delete-account-heading",
		style: {
			marginTop: "24px",
			borderRadius: "22px",
			padding: "24px 28px",
			boxSizing: "border-box",
			background: "rgba(255,255,255,0.60)",
			backdropFilter: "blur(20px)",
			WebkitBackdropFilter: "blur(20px)",
			border: `1px solid ${DANGER}40`,
			fontFamily: FONT
		},
		children: [
			/* @__PURE__ */ jsx("h2", {
				id: "delete-account-heading",
				style: {
					fontSize: "17px",
					fontWeight: 700,
					color: DANGER,
					margin: "0 0 6px"
				},
				children: "Delete account"
			}),
			/* @__PURE__ */ jsx("p", {
				style: {
					fontSize: "13px",
					color: "#6b7ca3",
					lineHeight: 1.55,
					margin: "0 0 16px"
				},
				children: "Request permanent deletion of your account and personal data. Our team reviews every request — it is not instant."
			}),
			pending ? /* @__PURE__ */ jsxs("div", {
				role: "status",
				style: {
					background: DANGER_BG,
					borderRadius: 12,
					padding: "14px 16px"
				},
				children: [
					/* @__PURE__ */ jsxs("p", {
						style: {
							fontSize: 13.5,
							fontWeight: 700,
							color: DANGER,
							margin: "0 0 4px"
						},
						children: ["Deletion requested", requestedOn ? ` on ${requestedOn}` : ""]
					}),
					/* @__PURE__ */ jsx("p", {
						style: {
							fontSize: 13,
							color: "#6b7ca3",
							lineHeight: 1.5,
							margin: "0 0 12px"
						},
						children: "Our team will review your request and email you once it has been processed. Your account stays active until then."
					}),
					/* @__PURE__ */ jsx(Button, {
						variant: "secondary",
						type: "button",
						onClick: cancelRequest,
						disabled: cancelling,
						children: cancelling ? "Cancelling…" : "Cancel request"
					})
				]
			}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [status === "rejected" && /* @__PURE__ */ jsx("p", {
				role: "status",
				style: {
					background: "#eaedf9",
					color: "#0b0443",
					borderRadius: 12,
					padding: "12px 14px",
					fontSize: 13,
					lineHeight: 1.5,
					margin: "0 0 14px"
				},
				children: "Your previous deletion request was declined, so your account is unchanged. You can submit a new request if you still want to delete it."
			}), /* @__PURE__ */ jsx(Button, {
				variant: "danger",
				type: "button",
				onClick: () => setOpen(true),
				children: status === "rejected" ? "Request account deletion again" : "Delete my account"
			})] }),
			error && /* @__PURE__ */ jsx("p", {
				role: "alert",
				style: {
					fontSize: 13,
					fontWeight: 600,
					color: DANGER,
					margin: "12px 0 0"
				},
				children: error
			}),
			open && /* @__PURE__ */ jsx(DeleteAccountModal, {
				onClose: () => setOpen(false),
				onSubmitted: handleSubmitted
			})
		]
	});
}
//#endregion
//#region src/pages/user/ProfileSettings.jsx
function getCountryName(isoCode) {
	if (!isoCode) return "";
	return Country.getCountryByCode(isoCode)?.name || isoCode;
}
var glassCard = {
	background: "rgba(255,255,255,0.60)",
	backdropFilter: "blur(20px)",
	WebkitBackdropFilter: "blur(20px)",
	border: "1px solid rgba(255,255,255,0.82)",
	boxShadow: "0 8px 32px rgba(8,58,176,0.12), 0 2px 8px rgba(8,58,176,0.06), inset 0 1px 0 rgba(255,255,255,0.95)"
};
var inputStyle = {
	width: "100%",
	boxSizing: "border-box",
	padding: "13px 14px 13px 44px",
	background: "rgba(255,255,255,0.62)",
	backdropFilter: "blur(10px)",
	WebkitBackdropFilter: "blur(10px)",
	border: "1.5px solid rgba(203,213,225,0.80)",
	borderRadius: "13px",
	outline: "none",
	color: "#0b0443",
	fontFamily: "var(--font-secondary)",
	fontSize: "14px",
	fontWeight: 400,
	transition: "all 0.2s ease"
};
var selectStyle = {
	...inputStyle,
	cursor: "pointer",
	backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%236b7ca3' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`,
	backgroundRepeat: "no-repeat",
	backgroundPosition: "right 14px center",
	paddingRight: "36px",
	appearance: "none",
	WebkitAppearance: "none"
};
var todayISO = () => (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
var isBlankMobile = (value) => !value || parseValue(value).local === "";
function Field({ label, required, icon, children }) {
	return /* @__PURE__ */ jsxs("div", {
		style: {
			display: "flex",
			flexDirection: "column",
			gap: "8px"
		},
		children: [/* @__PURE__ */ jsxs("label", {
			style: {
				fontSize: "11px",
				fontWeight: 700,
				letterSpacing: "0.08em",
				textTransform: "uppercase",
				color: "#6b7ca3",
				fontFamily: "var(--font-secondary)"
			},
			children: [label, required && /* @__PURE__ */ jsx("span", {
				style: {
					color: "#3b82f6",
					marginLeft: "3px"
				},
				children: "*"
			})]
		}), /* @__PURE__ */ jsxs("div", {
			style: { position: "relative" },
			children: [icon && /* @__PURE__ */ jsx("span", {
				style: {
					position: "absolute",
					left: "15px",
					top: "50%",
					transform: "translateY(-50%)",
					fontSize: "15px",
					pointerEvents: "none",
					zIndex: 1
				},
				children: icon
			}), children]
		})]
	});
}
function MetaRow({ icon, label, value }) {
	return /* @__PURE__ */ jsxs("div", {
		style: {
			display: "flex",
			alignItems: "flex-start",
			gap: "10px",
			padding: "9px 12px",
			background: "rgba(255,255,255,0.45)",
			backdropFilter: "blur(6px)",
			WebkitBackdropFilter: "blur(6px)",
			border: "1px solid rgba(255,255,255,0.65)",
			borderRadius: "10px"
		},
		children: [/* @__PURE__ */ jsx("span", {
			style: {
				fontSize: "16px",
				flexShrink: 0,
				marginTop: "1px"
			},
			children: icon
		}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", {
			style: {
				fontSize: "10px",
				color: "#6b7ca3",
				fontWeight: 700,
				letterSpacing: "0.5px",
				textTransform: "uppercase",
				margin: "0 0 2px",
				fontFamily: "var(--font-secondary)"
			},
			children: label
		}), /* @__PURE__ */ jsx("p", {
			style: {
				fontSize: "13px",
				color: "#0b0443",
				margin: 0,
				fontWeight: 500
			},
			children: value
		})] })]
	});
}
function formatPatientId(value) {
	if (value === void 0 || value === null || value === "") return "—";
	const numeric = Number(value);
	if (Number.isInteger(numeric) && numeric >= 0 && numeric <= 99999) return String(numeric).padStart(5, "0");
	return String(value);
}
function ProfileSettings() {
	const { user, updateUser } = useAuth();
	const [saving, setSaving] = useState(false);
	const [saved, setSaved] = useState(false);
	const [error, setError] = useState("");
	const [formData, setFormData] = useState({
		name: "",
		email: "",
		mobile: "",
		gender: "",
		dob: "",
		country: "",
		state: "",
		city: ""
	});
	useEffect(() => {
		if (user) setFormData({
			name: user.name || "",
			email: user.email || "",
			mobile: user.mobile || "",
			gender: user.gender || "",
			dob: user.dob || "",
			country: user.country || "",
			state: user.state || "",
			city: user.city || ""
		});
	}, [user]);
	const handleChange = (e) => {
		const { name, value } = e.target;
		setFormData((prev) => ({
			...prev,
			[name]: value
		}));
		setSaved(false);
		setError("");
	};
	const handleReset = () => {
		if (user) setFormData({
			name: user.name || "",
			email: user.email || "",
			mobile: user.mobile || "",
			gender: user.gender || "",
			dob: user.dob || "",
			country: user.country || "",
			state: user.state || "",
			city: user.city || ""
		});
		setSaved(false);
		setError("");
	};
	const handleSubmit = async (e) => {
		e.preventDefault();
		setSaving(true);
		setError("");
		setSaved(false);
		try {
			const storedMobile = String(user.mobile || "").trim();
			if (formData.mobile.trim() !== storedMobile) if (isBlankMobile(formData.mobile)) {
				if (storedMobile) throw new Error("Mobile number cannot be removed.");
			} else {
				const mobileError = getMobileError(formData.mobile);
				if (mobileError) throw new Error(mobileError);
			}
			const payload = { ...formData };
			if (isBlankMobile(payload.mobile) && !storedMobile) payload.mobile = "";
			const res = await api.put("/api/auth/update-profile", payload);
			updateUser({
				...user,
				...res.data?.user || formData
			});
			setSaved(true);
			setTimeout(() => setSaved(false), 3e3);
		} catch (err) {
			console.error("Failed to update profile:", err);
			setError(err?.response?.data?.msg || err?.message || "Failed to update profile. Please try again.");
		} finally {
			setSaving(false);
		}
	};
	const getAge = () => {
		if (!formData.dob) return null;
		const diff = Date.now() - new Date(formData.dob).getTime();
		return Math.floor(diff / (1e3 * 60 * 60 * 24 * 365.25));
	};
	if (!user) return null;
	const onFocus = (e) => {
		e.target.style.borderColor = "rgba(59,130,246,0.65)";
		e.target.style.background = "rgba(255,255,255,0.88)";
		e.target.style.boxShadow = "0 0 0 3px rgba(59,130,246,0.13)";
	};
	const onBlur = (e) => {
		e.target.style.borderColor = "rgba(203,213,225,0.80)";
		e.target.style.background = "rgba(255,255,255,0.62)";
		e.target.style.boxShadow = "none";
	};
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("style", { children: `
        
        * { box-sizing: border-box; }
        input::placeholder, textarea::placeholder { color: #94a3b8 !important; }
        select option { background: #fff; color: #0b0443; }
        @keyframes ps-fadein { from { opacity:0; transform:translateY(-6px); } to { opacity:1; transform:translateY(0); } }
        @keyframes ps-spin   { to { transform: rotate(360deg); } }
        .ps-fadein { animation: ps-fadein 0.25s ease; }
        .ps-phone .pif-control { height: 47px; min-height: 47px; border-radius: 13px; background: rgba(255,255,255,0.62); border: 1.5px solid rgba(203,213,225,0.80); }
        .ps-phone .pif-control.is-active { border-color: rgba(59,130,246,0.65); background: rgba(255,255,255,0.88); box-shadow: 0 0 0 3px rgba(59,130,246,0.13); }
        .ps-phone .pif-input { font-family: var(--font-secondary); color: #0b0443; }
        .ps-page { width: 100%; min-width: 0; }
        .ps-form-row > * { min-width: 0; }
        .ps-phone { width: 100%; min-width: 0; }
        .ps-phone .pif-input { min-width: 0; }
        @media (max-width: 760px) {
          .ps-form-row { grid-template-columns: minmax(0, 1fr) !important; }
        }
        @media (max-width: 580px) {
          /* 16px stops iOS Safari zooming in when the field is focused */
          .ps-form-row select,
          .ps-form-row input,
          .ps-phone .pif-input { font-size: 16px !important; }
          .ps-form-row select { height: 47px; text-overflow: ellipsis; }
          .ps-phone .pif-country-trigger { min-width: 64px; padding: 0 8px; }
        }
        @media (max-width: 860px) {
          .ps-body   { grid-template-columns: 1fr !important; }
          .ps-body   { gap: 16px !important; }
          .ps-avatar-card { flex-direction: row !important; flex-wrap: wrap !important; padding: 22px 24px !important; }
          .ps-avatar-card-center { align-items: flex-start !important; text-align: left !important; }
          .ps-avatar-divider { display: none !important; }
          .ps-meta-grid { flex-direction: row !important; flex-wrap: wrap !important; }
          .ps-meta-grid > div { flex: 1 1 150px; min-width: 0; }
          .ps-sticky { position: static !important; }
        }
        @media (max-width: 580px) {
          .ps-page { padding: 0 2px; }
          .ps-body { gap: 14px !important; }
          .ps-avatar-card { padding: 16px 14px !important; gap: 12px !important; }
          .ps-avatar-card-center {
            display: grid !important;
            grid-template-columns: 64px minmax(0, 1fr);
            align-items: center !important;
            column-gap: 12px;
            row-gap: 3px;
            min-width: 0;
            flex: 1 1 100%;
          }
          .ps-avatar-card-center > div:first-child {
            grid-column: 1;
            grid-row: 1 / span 3;
            width: 64px !important;
            height: 64px !important;
            margin: 0 !important;
            border-radius: 18px !important;
          }
          .ps-avatar-card-center > div:first-child > div {
            width: 52px !important;
            height: 52px !important;
            border-radius: 15px !important;
            font-size: 24px !important;
          }
          .ps-avatar-card-center > p,
          .ps-avatar-card-center > span {
            grid-column: 2;
            text-align: left !important;
            overflow-wrap: anywhere;
          }
          .ps-avatar-card-center > h3 { grid-column: 2; grid-row: 1; text-align: left !important; overflow-wrap: anywhere; }
          .ps-avatar-card-center > p { grid-row: 2; }
          .ps-avatar-card-center > span { grid-row: 3; justify-self: start; margin-top: 2px !important; }
          .ps-meta-grid > div { flex-basis: 135px; }
          .ps-meta-grid > div > div { min-width: 0; }
          .ps-meta-grid > div p:last-child { overflow-wrap: anywhere; }
          .ps-form-row { grid-template-columns: 1fr !important; }
          .ps-form-row-half { max-width: 100% !important; }
          .ps-form-body { padding: 20px 18px 24px !important; }
          .ps-card-head { padding: 20px 18px 16px !important; }
          .ps-fadein { margin-left: 18px !important; margin-right: 18px !important; }
          .ps-actions { flex-direction: column-reverse !important; }
          .ps-actions > button { width: 100% !important; justify-content: center !important; }
        }
        @media (max-width: 320px) {
          .ps-page { padding: 0 !important; }
          .ps-avatar-card { padding: 14px 10px !important; }
          .ps-avatar-card-center { grid-template-columns: 52px minmax(0, 1fr); column-gap: 8px; }
          .ps-avatar-card-center > div:first-child { width: 52px !important; height: 52px !important; border-radius: 14px !important; }
          .ps-avatar-card-center > div:first-child > div { width: 42px !important; height: 42px !important; font-size: 20px !important; }
          .ps-meta-grid > div { flex-basis: 100%; }
          .ps-form-body { padding: 16px 12px 20px !important; }
          .ps-card-head { padding: 16px 12px 14px !important; }
          .ps-fadein { margin-left: 12px !important; margin-right: 12px !important; }
        }
      ` }), /* @__PURE__ */ jsx("div", {
		className: "ps-page",
		style: {
			fontFamily: "var(--font-secondary)",
			color: "#0b0443",
			maxWidth: "980px",
			margin: "0 auto"
		},
		children: /* @__PURE__ */ jsxs("div", {
			className: "ps-body",
			style: {
				display: "grid",
				gridTemplateColumns: "268px 1fr",
				gap: "24px",
				alignItems: "start"
			},
			children: [/* @__PURE__ */ jsx("div", {
				className: "ps-sticky",
				style: {
					position: "sticky",
					top: "88px"
				},
				children: /* @__PURE__ */ jsxs("div", {
					className: "ps-avatar-card",
					style: {
						...glassCard,
						borderRadius: "22px",
						padding: "32px 24px 26px",
						display: "flex",
						flexDirection: "column",
						alignItems: "center",
						gap: "6px",
						position: "relative",
						overflow: "hidden"
					},
					children: [
						/* @__PURE__ */ jsx("div", { style: {
							position: "absolute",
							top: 0,
							left: 0,
							right: 0,
							height: "3px",
							background: "#01164a",
							borderRadius: "22px 22px 0 0"
						} }),
						/* @__PURE__ */ jsx("div", { style: {
							position: "absolute",
							top: 0,
							left: 0,
							right: 0,
							height: "1px",
							background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.95), transparent)",
							pointerEvents: "none"
						} }),
						/* @__PURE__ */ jsxs("div", {
							className: "ps-avatar-card-center",
							style: {
								display: "flex",
								flexDirection: "column",
								alignItems: "center",
								gap: "6px",
								marginTop: "8px"
							},
							children: [
								/* @__PURE__ */ jsx("div", {
									style: {
										width: "84px",
										height: "84px",
										borderRadius: "22px",
										background: "linear-gradient(135deg, rgba(59,130,246,0.18), rgba(8,58,176,0.10))",
										backdropFilter: "blur(8px)",
										WebkitBackdropFilter: "blur(8px)",
										border: "1.5px solid rgba(59,130,246,0.28)",
										display: "flex",
										alignItems: "center",
										justifyContent: "center",
										marginBottom: "12px",
										boxShadow: "0 4px 20px rgba(59,130,246,0.16)"
									},
									children: /* @__PURE__ */ jsx("div", {
										style: {
											width: "68px",
											height: "68px",
											borderRadius: "18px",
											background: "rgba(59,130,246,0.14)",
											display: "flex",
											alignItems: "center",
											justifyContent: "center",
											fontSize: "28px",
											fontWeight: 800,
											color: "#1d4ed8"
										},
										children: user?.name?.charAt(0)?.toUpperCase() || "U"
									})
								}),
								/* @__PURE__ */ jsx("h3", {
									style: {
										fontFamily: "var(--font-primary)",
										fontSize: "15px",
										fontWeight: 700,
										color: "#0b0443",
										margin: 0,
										textAlign: "center"
									},
									children: user?.name
								}),
								/* @__PURE__ */ jsx("p", {
									style: {
										fontSize: "12px",
										color: "#6b7ca3",
										margin: 0,
										textAlign: "center",
										wordBreak: "break-all"
									},
									children: user?.email
								}),
								/* @__PURE__ */ jsx("span", {
									style: {
										marginTop: "8px",
										padding: "3px 14px",
										borderRadius: "50px",
										background: "rgba(59,130,246,0.10)",
										backdropFilter: "blur(6px)",
										WebkitBackdropFilter: "blur(6px)",
										color: "#1d4ed8",
										border: "1px solid rgba(59,130,246,0.24)",
										fontSize: "10px",
										fontWeight: 700,
										letterSpacing: "1px",
										textTransform: "uppercase"
									},
									children: "Patient"
								})
							]
						}),
						/* @__PURE__ */ jsx("div", {
							className: "ps-avatar-divider",
							style: {
								width: "100%",
								height: "1px",
								background: "rgba(255,255,255,0.65)",
								margin: "14px 0 8px"
							}
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "ps-meta-grid",
							style: {
								width: "100%",
								display: "flex",
								flexDirection: "column",
								gap: "8px"
							},
							children: [
								/* @__PURE__ */ jsx(MetaRow, {
									icon: "🆔",
									label: "Patient ID",
									value: formatPatientId(user.patientId)
								}),
								formData.gender && /* @__PURE__ */ jsx(MetaRow, {
									icon: "👤",
									label: "Gender",
									value: formData.gender
								}),
								getAge() && /* @__PURE__ */ jsx(MetaRow, {
									icon: "🎂",
									label: "Age",
									value: `${getAge()} years old`
								}),
								formData.mobile && /* @__PURE__ */ jsx(MetaRow, {
									icon: "📞",
									label: "Mobile",
									value: formData.mobile
								}),
								formData.country && /* @__PURE__ */ jsx(MetaRow, {
									icon: "🌍",
									label: "Country",
									value: getCountryName(formData.country)
								}),
								formData.state && /* @__PURE__ */ jsx(MetaRow, {
									icon: "📍",
									label: "State / Province",
									value: formData.state
								}),
								formData.city && /* @__PURE__ */ jsx(MetaRow, {
									icon: "🏙️",
									label: "City",
									value: formData.city
								})
							]
						})
					]
				})
			}), /* @__PURE__ */ jsxs("div", {
				style: { minWidth: 0 },
				children: [/* @__PURE__ */ jsxs("div", {
					style: {
						...glassCard,
						borderRadius: "22px",
						overflow: "hidden",
						position: "relative"
					},
					children: [
						/* @__PURE__ */ jsx("div", { style: {
							position: "absolute",
							top: 0,
							left: 0,
							right: 0,
							height: "3px",
							background: "linear-gradient(90deg, #083ab0, #3b82f6)"
						} }),
						/* @__PURE__ */ jsx("div", { style: {
							position: "absolute",
							top: 0,
							left: 0,
							right: 0,
							height: "1px",
							background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.95), transparent)",
							pointerEvents: "none",
							zIndex: 1
						} }),
						/* @__PURE__ */ jsx("div", {
							className: "ps-card-head",
							style: {
								padding: "28px 28px 22px",
								borderBottom: "1px solid rgba(255,255,255,0.65)"
							},
							children: /* @__PURE__ */ jsxs("div", {
								style: {
									display: "flex",
									alignItems: "center",
									gap: "14px"
								},
								children: [/* @__PURE__ */ jsx("div", {
									style: {
										width: "46px",
										height: "46px",
										borderRadius: "14px",
										background: "linear-gradient(135deg, rgba(59,130,246,0.14), rgba(8,58,176,0.09))",
										border: "1px solid rgba(59,130,246,0.22)",
										display: "flex",
										alignItems: "center",
										justifyContent: "center",
										color: "#1d4ed8",
										flexShrink: 0,
										boxShadow: "0 2px 10px rgba(59,130,246,0.12)"
									},
									children: /* @__PURE__ */ jsxs("svg", {
										width: "20",
										height: "20",
										viewBox: "0 0 24 24",
										fill: "none",
										stroke: "currentColor",
										strokeWidth: "1.8",
										strokeLinecap: "round",
										strokeLinejoin: "round",
										children: [/* @__PURE__ */ jsx("path", { d: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" }), /* @__PURE__ */ jsx("circle", {
											cx: "12",
											cy: "7",
											r: "4"
										})]
									})
								}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h2", {
									style: {
										fontFamily: "var(--font-primary)",
										fontSize: "17px",
										fontWeight: 700,
										color: "#0b0443",
										margin: "0 0 3px"
									},
									children: "Personal Information"
								}), /* @__PURE__ */ jsx("p", {
									style: {
										fontSize: "13px",
										color: "#6b7ca3",
										margin: 0
									},
									children: "Update your details below and save"
								})] })]
							})
						}),
						saved && /* @__PURE__ */ jsx("div", {
							className: "ps-fadein",
							style: {
								margin: "20px 28px 0",
								padding: "13px 18px",
								borderRadius: "12px",
								background: "rgba(239,246,255,0.92)",
								border: "1px solid rgba(147,197,253,0.70)",
								color: "#1d4ed8",
								fontSize: "13px",
								fontWeight: 600,
								backdropFilter: "blur(8px)"
							},
							children: "✅ Profile updated successfully!"
						}),
						error && /* @__PURE__ */ jsxs("div", {
							role: "alert",
							className: "ps-fadein",
							style: {
								margin: "20px 28px 0",
								padding: "13px 18px",
								borderRadius: "12px",
								background: "rgba(254,242,242,0.92)",
								border: "1px solid rgba(252,165,165,0.70)",
								color: "#dc2626",
								fontSize: "13px",
								fontWeight: 600,
								backdropFilter: "blur(8px)"
							},
							children: ["⚠️ ", error]
						}),
						/* @__PURE__ */ jsxs("form", {
							onSubmit: handleSubmit,
							className: "ps-form-body",
							style: {
								padding: "26px 28px 28px",
								display: "flex",
								flexDirection: "column",
								gap: "20px"
							},
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: "ps-form-row",
									style: {
										display: "grid",
										gridTemplateColumns: "1fr 1fr",
										gap: "18px"
									},
									children: [/* @__PURE__ */ jsx(Field, {
										label: "Full Name",
										required: true,
										icon: "👤",
										children: /* @__PURE__ */ jsx("input", {
											autoComplete: "name",
											style: inputStyle,
											type: "text",
											id: "name",
											name: "name",
											value: formData.name,
											onChange: handleChange,
											placeholder: "Your full name",
											required: true,
											onFocus,
											onBlur
										})
									}), /* @__PURE__ */ jsx(Field, {
										label: "Email Address",
										required: true,
										icon: "✉️",
										children: /* @__PURE__ */ jsx("input", {
											autoComplete: "email",
											style: inputStyle,
											type: "email",
											id: "email",
											name: "email",
											value: formData.email,
											onChange: handleChange,
											placeholder: "you@email.com",
											required: true,
											onFocus,
											onBlur
										})
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "ps-form-row",
									style: {
										display: "grid",
										gridTemplateColumns: "1fr 1fr",
										gap: "18px"
									},
									children: [/* @__PURE__ */ jsx(Field, {
										label: "Mobile Number",
										required: Boolean(user.mobile),
										children: /* @__PURE__ */ jsx("div", {
											className: "ps-phone",
											children: /* @__PURE__ */ jsx(PhoneInputField, {
												inputId: "mobile",
												inputName: "mobile",
												searchInputId: "mobile-country-search",
												searchInputName: "mobileCountrySearch",
												value: formData.mobile,
												onChange: (ph) => {
													setFormData((prev) => ({
														...prev,
														mobile: ph
													}));
													setSaved(false);
													setError("");
												},
												defaultCountry: "IN",
												placeholder: "Mobile number",
												required: Boolean(user.mobile),
												maxLength: 15,
												limitIndianNumber: true
											})
										})
									}), /* @__PURE__ */ jsx(Field, {
										label: user.gender ? "Gender" : "Gender (optional)",
										icon: "⚧",
										children: /* @__PURE__ */ jsxs("select", {
											autoComplete: "sex",
											style: selectStyle,
											id: "gender",
											name: "gender",
											value: formData.gender,
											onChange: handleChange,
											required: Boolean(user.gender),
											onFocus,
											onBlur,
											children: [
												!user.gender && /* @__PURE__ */ jsx("option", {
													value: "",
													children: "Select gender"
												}),
												/* @__PURE__ */ jsx("option", {
													value: "Male",
													children: "Male"
												}),
												/* @__PURE__ */ jsx("option", {
													value: "Female",
													children: "Female"
												}),
												/* @__PURE__ */ jsx("option", {
													value: "Other",
													children: "Other"
												})
											]
										})
									})]
								}),
								/* @__PURE__ */ jsx("div", {
									className: "ps-form-row",
									style: {
										display: "grid",
										gridTemplateColumns: "1fr 1fr",
										gap: "18px"
									},
									children: /* @__PURE__ */ jsx(Field, {
										label: user.dob ? "Date of Birth" : "Date of Birth (optional)",
										icon: "🎂",
										children: /* @__PURE__ */ jsx("input", {
											autoComplete: "bday",
											style: inputStyle,
											type: "date",
											id: "dob",
											name: "dob",
											value: formData.dob,
											onChange: handleChange,
											required: Boolean(user.dob),
											min: "1900-01-01",
											max: todayISO(),
											onFocus,
											onBlur
										})
									})
								}),
								/* @__PURE__ */ jsx(LocationSelects, {
									country: formData.country,
									state: formData.state,
									city: formData.city,
									onChange: (loc) => {
										setFormData((prev) => ({
											...prev,
											...loc
										}));
										setSaved(false);
										setError("");
									},
									fieldComponent: Field,
									inputStyle,
									selectStyle,
									onFocus,
									onBlur
								}),
								user.locationSource === "ip" && /* @__PURE__ */ jsx("p", {
									style: {
										fontSize: "12px",
										color: "#6b7ca3",
										margin: "-8px 0 0"
									},
									children: "📍 We estimated your location from your internet connection. Please confirm or correct it."
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "ps-actions",
									style: {
										display: "flex",
										alignItems: "center",
										justifyContent: "flex-end",
										gap: "12px",
										paddingTop: "14px",
										marginTop: "4px",
										borderTop: "1px solid rgba(255,255,255,0.65)"
									},
									children: [/* @__PURE__ */ jsxs(Button, {
										variant: "secondary",
										type: "button",
										onClick: handleReset,
										children: [/* @__PURE__ */ jsxs("svg", {
											width: "13",
											height: "13",
											viewBox: "0 0 24 24",
											fill: "none",
											stroke: "currentColor",
											strokeWidth: "2.5",
											strokeLinecap: "round",
											strokeLinejoin: "round",
											children: [/* @__PURE__ */ jsx("polyline", { points: "1 4 1 10 7 10" }), /* @__PURE__ */ jsx("path", { d: "M3.51 15a9 9 0 1 0 .49-3.5" })]
										}), "Reset"]
									}), /* @__PURE__ */ jsx(Button, {
										variant: "primary",
										loading: saving,
										type: "submit",
										children: saving ? "Saving…" : saved ? "✅ Saved!" : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("svg", {
											width: "14",
											height: "14",
											viewBox: "0 0 24 24",
											fill: "none",
											stroke: "currentColor",
											strokeWidth: "2.5",
											strokeLinecap: "round",
											strokeLinejoin: "round",
											children: [
												/* @__PURE__ */ jsx("path", { d: "M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" }),
												/* @__PURE__ */ jsx("polyline", { points: "17 21 17 13 7 13 7 21" }),
												/* @__PURE__ */ jsx("polyline", { points: "7 3 7 8 15 8" })
											]
										}), "Save Changes"] })
									})]
								})
							]
						})
					]
				}), /* @__PURE__ */ jsx(DeleteAccountSection, {})]
			})]
		})
	})] });
}
//#endregion
export { ProfileSettings as default };
