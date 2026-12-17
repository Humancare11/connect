import { t as api } from "./api-Hy3yifFV.js";
import { t as Button } from "./Button-Bfc4r4HW.js";
import { useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/user/ChangePassword.jsx
var STRENGTH_LABELS = [
	"",
	"Very Weak",
	"Weak",
	"Fair",
	"Strong",
	"Very Strong"
];
var STRENGTH_COLORS = [
	"",
	"#ef4444",
	"#f97316",
	"#eab308",
	"#3b82f6",
	"#1d4ed8"
];
var TIPS = [
	{
		good: true,
		text: "Use at least 8 characters"
	},
	{
		good: true,
		text: "Mix uppercase & lowercase"
	},
	{
		good: true,
		text: "Add numbers and symbols"
	},
	{
		good: false,
		text: "Avoid your name or email"
	},
	{
		good: false,
		text: "Don't reuse old passwords"
	},
	{
		good: false,
		text: "Never share your password"
	}
];
function getStrength(pwd) {
	if (!pwd) return 0;
	let s = 0;
	if (pwd.length >= 8) s++;
	if (pwd.length >= 10) s++;
	if (/[A-Z]/.test(pwd)) s++;
	if (/[a-z]/.test(pwd) && /[0-9]/.test(pwd)) s++;
	if (/[^A-Za-z0-9]/.test(pwd)) s++;
	return s;
}
var glassCard = {
	background: "rgba(255,255,255,0.60)",
	backdropFilter: "blur(20px)",
	WebkitBackdropFilter: "blur(20px)",
	border: "1px solid rgba(255,255,255,0.82)",
	boxShadow: "0 8px 32px rgba(8,58,176,0.12), 0 2px 8px rgba(8,58,176,0.06), inset 0 1px 0 rgba(255,255,255,0.95)"
};
function EyeIcon({ open }) {
	return open ? /* @__PURE__ */ jsxs("svg", {
		width: "17",
		height: "17",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [
			/* @__PURE__ */ jsx("path", { d: "M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" }),
			/* @__PURE__ */ jsx("path", { d: "M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" }),
			/* @__PURE__ */ jsx("line", {
				x1: "1",
				y1: "1",
				x2: "23",
				y2: "23"
			})
		]
	}) : /* @__PURE__ */ jsxs("svg", {
		width: "17",
		height: "17",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [/* @__PURE__ */ jsx("path", { d: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" }), /* @__PURE__ */ jsx("circle", {
			cx: "12",
			cy: "12",
			r: "3"
		})]
	});
}
function LockIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		width: "15",
		height: "15",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2.2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [/* @__PURE__ */ jsx("rect", {
			x: "3",
			y: "11",
			width: "18",
			height: "11",
			rx: "2"
		}), /* @__PURE__ */ jsx("path", { d: "M7 11V7a5 5 0 0 1 10 0v4" })]
	});
}
function KeyIcon() {
	return /* @__PURE__ */ jsx("svg", {
		width: "15",
		height: "15",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2.2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: /* @__PURE__ */ jsx("path", { d: "M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" })
	});
}
function PasswordField({ id, label, icon, placeholder, autoComplete, formData, show, errors, onChange, onToggle }) {
	const hasError = !!errors[id];
	const [focused, setFocused] = useState(false);
	return /* @__PURE__ */ jsxs("div", {
		style: {
			display: "flex",
			flexDirection: "column",
			gap: "8px"
		},
		children: [
			/* @__PURE__ */ jsxs("label", {
				htmlFor: id,
				style: {
					fontSize: "11px",
					fontWeight: 700,
					letterSpacing: "0.08em",
					textTransform: "uppercase",
					color: "#6b7ca3",
					fontFamily: "var(--font-secondary)"
				},
				children: [
					label,
					" ",
					/* @__PURE__ */ jsx("span", {
						style: {
							color: "#3b82f6",
							marginLeft: "2px"
						},
						children: "*"
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				style: { position: "relative" },
				children: [
					/* @__PURE__ */ jsx("span", {
						style: {
							position: "absolute",
							left: "15px",
							top: "50%",
							transform: "translateY(-50%)",
							color: hasError ? "#ef4444" : focused ? "#3b82f6" : "#94a3b8",
							pointerEvents: "none",
							zIndex: 1,
							transition: "color 0.2s",
							display: "flex",
							alignItems: "center"
						},
						children: icon
					}),
					/* @__PURE__ */ jsx("input", {
						id,
						name: id,
						"aria-invalid": hasError ? "true" : void 0,
						"aria-describedby": hasError ? `${id}-error` : void 0,
						type: show[id] ? "text" : "password",
						value: formData[id],
						onChange,
						placeholder,
						autoComplete,
						onFocus: () => setFocused(true),
						onBlur: () => setFocused(false),
						style: {
							width: "100%",
							boxSizing: "border-box",
							padding: "13px 48px 13px 44px",
							background: hasError ? "rgba(254,242,242,0.65)" : focused ? "rgba(255,255,255,0.88)" : "rgba(255,255,255,0.62)",
							backdropFilter: "blur(10px)",
							WebkitBackdropFilter: "blur(10px)",
							border: `1.5px solid ${hasError ? "rgba(239,68,68,0.55)" : focused ? "rgba(59,130,246,0.65)" : "rgba(203,213,225,0.80)"}`,
							borderRadius: "13px",
							outline: "none",
							color: "#0b0443",
							fontFamily: "var(--font-secondary)",
							fontSize: "14px",
							fontWeight: 400,
							boxShadow: hasError ? "0 0 0 3px rgba(239,68,68,0.10)" : focused ? "0 0 0 3px rgba(59,130,246,0.13)" : "none",
							transition: "all 0.2s ease"
						}
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: () => onToggle(id),
						tabIndex: -1,
						style: {
							position: "absolute",
							right: "13px",
							top: "50%",
							transform: "translateY(-50%)",
							background: "none",
							border: "none",
							cursor: "pointer",
							color: "#94a3b8",
							padding: "5px",
							borderRadius: "7px",
							display: "flex",
							alignItems: "center",
							transition: "color 0.15s"
						},
						onMouseEnter: (e) => e.currentTarget.style.color = "#3b82f6",
						onMouseLeave: (e) => e.currentTarget.style.color = "#94a3b8",
						children: /* @__PURE__ */ jsx(EyeIcon, { open: show[id] })
					})
				]
			}),
			hasError && /* @__PURE__ */ jsxs("p", {
				id: `${id}-error`,
				role: "alert",
				style: {
					fontSize: "12px",
					color: "#ef4444",
					fontWeight: 600,
					margin: 0,
					display: "flex",
					alignItems: "center",
					gap: "5px",
					fontFamily: "var(--font-secondary)"
				},
				children: [/* @__PURE__ */ jsx("svg", {
					width: "12",
					height: "12",
					viewBox: "0 0 24 24",
					fill: "currentColor",
					children: /* @__PURE__ */ jsx("path", { d: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" })
				}), errors[id]]
			})
		]
	});
}
function ChangePassword() {
	const [formData, setFormData] = useState({
		currentPassword: "",
		newPassword: "",
		confirmPassword: ""
	});
	const [show, setShow] = useState({
		currentPassword: false,
		newPassword: false,
		confirmPassword: false
	});
	const [loading, setLoading] = useState(false);
	const [errors, setErrors] = useState({});
	const [saved, setSaved] = useState(false);
	const [serverError, setServerError] = useState("");
	const handleChange = (e) => {
		const { name, value } = e.target;
		setFormData((prev) => ({
			...prev,
			[name]: value
		}));
		if (errors[name]) setErrors((prev) => ({
			...prev,
			[name]: ""
		}));
		if (name === "currentPassword" && errors.newPassword) setErrors((prev) => ({
			...prev,
			newPassword: ""
		}));
		setSaved(false);
		setServerError("");
	};
	const toggleShow = (field) => setShow((prev) => ({
		...prev,
		[field]: !prev[field]
	}));
	const strength = getStrength(formData.newPassword);
	const validate = () => {
		const errs = {};
		if (!formData.currentPassword) errs.currentPassword = "Current password is required";
		if (!formData.newPassword) errs.newPassword = "New password is required";
		else if (formData.newPassword.length < 8) errs.newPassword = "Must be at least 8 characters";
		else if (!/[A-Z]/.test(formData.newPassword)) errs.newPassword = "Add at least one uppercase letter";
		else if (!/[a-z]/.test(formData.newPassword)) errs.newPassword = "Add at least one lowercase letter";
		else if (!/[0-9]/.test(formData.newPassword)) errs.newPassword = "Add at least one number";
		else if (!/[^A-Za-z0-9]/.test(formData.newPassword)) errs.newPassword = "Add at least one special character";
		else if (formData.currentPassword && formData.newPassword === formData.currentPassword) errs.newPassword = "New password must be different from your current password";
		if (!formData.confirmPassword) errs.confirmPassword = "Please confirm your password";
		else if (formData.newPassword !== formData.confirmPassword) errs.confirmPassword = "Passwords do not match";
		setErrors(errs);
		return Object.keys(errs).length === 0;
	};
	const handleSubmit = async (e) => {
		e.preventDefault();
		if (!validate()) return;
		setLoading(true);
		setServerError("");
		try {
			await api.put("/api/auth/change-password", {
				currentPassword: formData.currentPassword,
				newPassword: formData.newPassword
			});
			setFormData({
				currentPassword: "",
				newPassword: "",
				confirmPassword: ""
			});
			setSaved(true);
			setTimeout(() => setSaved(false), 4e3);
		} catch (err) {
			setServerError(err.response?.data?.msg || "Failed to change password. Please try again.");
		} finally {
			setLoading(false);
		}
	};
	const handleReset = () => {
		setFormData({
			currentPassword: "",
			newPassword: "",
			confirmPassword: ""
		});
		setErrors({});
		setSaved(false);
		setServerError("");
	};
	const passwordsMatch = formData.confirmPassword && !errors.confirmPassword && formData.newPassword === formData.confirmPassword;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("style", { children: `
        
        * { box-sizing: border-box; }
        input::placeholder { color: #94a3b8 !important; }
        @keyframes hcp-spin { to { transform: rotate(360deg); } }
        @keyframes hcp-fadein { from { opacity:0; transform:translateY(-6px); } to { opacity:1; transform:translateY(0); } }
        .hcp-fadein { animation: hcp-fadein 0.25s ease; }
        @media (max-width: 740px) {
          .hcp-grid { grid-template-columns: 1fr !important; }
          .hcp-tips-col { position: static !important; }
        }
        @media (max-width: 520px) {
          .hcp-actions { flex-direction: column-reverse !important; }
          .hcp-actions > button { width: 100% !important; justify-content: center !important; }
          .hcp-form-body { padding: 20px 18px 24px !important; }
          .hcp-card-head { padding: 20px 18px 16px !important; }
          .hcp-h1 { font-size: 22px !important; }
        }
      ` }), /* @__PURE__ */ jsxs("div", {
		style: {
			fontFamily: "var(--font-secondary)",
			color: "#0b0443",
			maxWidth: "900px",
			margin: "0 auto"
		},
		children: [/* @__PURE__ */ jsxs("div", {
			style: { marginBottom: "32px" },
			children: [
				/* @__PURE__ */ jsx("p", {
					style: {
						fontSize: "11px",
						fontWeight: 700,
						letterSpacing: "0.12em",
						textTransform: "uppercase",
						color: "#3b82f6",
						margin: "0 0 8px"
					},
					children: "Account Security"
				}),
				/* @__PURE__ */ jsx("h1", {
					className: "hcp-h1",
					style: {
						fontFamily: "var(--font-primary)",
						fontSize: "28px",
						fontWeight: 800,
						margin: "0 0 8px",
						lineHeight: 1.2,
						color: "#0b0443",
						letterSpacing: "-0.5px"
					},
					children: "Change Password"
				}),
				/* @__PURE__ */ jsx("p", {
					style: {
						fontSize: "14px",
						color: "#6b7ca3",
						margin: 0
					},
					children: "Update your account password to keep your account secure"
				})
			]
		}), /* @__PURE__ */ jsxs("div", {
			className: "hcp-grid",
			style: {
				display: "grid",
				gridTemplateColumns: "258px 1fr",
				gap: "20px",
				alignItems: "start"
			},
			children: [/* @__PURE__ */ jsx("div", {
				className: "hcp-tips-col",
				style: {
					position: "sticky",
					top: "88px"
				},
				children: /* @__PURE__ */ jsxs("div", {
					style: {
						...glassCard,
						borderRadius: "22px",
						padding: "26px 22px 22px",
						display: "flex",
						flexDirection: "column",
						gap: "16px",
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
							background: "linear-gradient(90deg, #083ab0, #3b82f6)",
							borderRadius: "22px 22px 0 0"
						} }),
						/* @__PURE__ */ jsx("div", { style: {
							position: "absolute",
							top: 0,
							left: 0,
							right: 0,
							height: "1px",
							background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.95), transparent)"
						} }),
						/* @__PURE__ */ jsx("div", {
							style: {
								width: "50px",
								height: "50px",
								borderRadius: "15px",
								background: "linear-gradient(135deg, rgba(59,130,246,0.14), rgba(8,58,176,0.09))",
								border: "1px solid rgba(59,130,246,0.22)",
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
								color: "#1d4ed8"
							},
							children: /* @__PURE__ */ jsx("svg", {
								width: "24",
								height: "24",
								viewBox: "0 0 24 24",
								fill: "none",
								stroke: "currentColor",
								strokeWidth: "1.6",
								strokeLinecap: "round",
								strokeLinejoin: "round",
								children: /* @__PURE__ */ jsx("path", { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" })
							})
						}),
						/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", {
							style: {
								fontFamily: "var(--font-primary)",
								fontSize: "15px",
								fontWeight: 700,
								color: "#0b0443",
								margin: "0 0 3px"
							},
							children: "Security Tips"
						}), /* @__PURE__ */ jsx("p", {
							style: {
								fontSize: "12px",
								color: "#6b7ca3",
								margin: 0
							},
							children: "Follow these to stay safe"
						})] }),
						/* @__PURE__ */ jsx("ul", {
							style: {
								listStyle: "none",
								padding: 0,
								margin: 0,
								display: "flex",
								flexDirection: "column",
								gap: "8px"
							},
							children: TIPS.map((tip, i) => /* @__PURE__ */ jsxs("li", {
								style: {
									display: "flex",
									alignItems: "flex-start",
									gap: "10px",
									padding: "8px 11px",
									borderRadius: "10px",
									background: tip.good ? "rgba(59,130,246,0.06)" : "rgba(239,68,68,0.05)",
									border: `1px solid ${tip.good ? "rgba(59,130,246,0.14)" : "rgba(239,68,68,0.12)"}`
								},
								children: [/* @__PURE__ */ jsx("span", {
									style: {
										fontSize: "12px",
										flexShrink: 0,
										marginTop: "1px"
									},
									children: tip.good ? "✅" : "🚫"
								}), /* @__PURE__ */ jsx("span", {
									style: {
										fontSize: "12.5px",
										color: "#475569",
										lineHeight: 1.5,
										fontWeight: 500
									},
									children: tip.text
								})]
							}, i))
						}),
						/* @__PURE__ */ jsx("div", { style: {
							height: "1px",
							background: "rgba(255,255,255,0.65)",
							margin: "2px 0"
						} }),
						/* @__PURE__ */ jsxs("div", {
							style: {
								display: "flex",
								alignItems: "center",
								gap: "9px",
								padding: "10px 12px",
								borderRadius: "10px",
								background: "rgba(59,130,246,0.06)",
								border: "1px solid rgba(59,130,246,0.15)"
							},
							children: [/* @__PURE__ */ jsx("span", { style: {
								width: "8px",
								height: "8px",
								borderRadius: "50%",
								background: "#3b82f6",
								flexShrink: 0,
								boxShadow: "0 0 0 3px rgba(59,130,246,0.20)"
							} }), /* @__PURE__ */ jsx("span", {
								style: {
									fontSize: "12px",
									color: "#1d4ed8",
									fontWeight: 600
								},
								children: "Your data is encrypted & secure"
							})]
						})
					]
				})
			}), /* @__PURE__ */ jsxs("div", {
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
						zIndex: 1
					} }),
					/* @__PURE__ */ jsx("div", {
						className: "hcp-card-head",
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
									children: [/* @__PURE__ */ jsx("rect", {
										x: "3",
										y: "11",
										width: "18",
										height: "11",
										rx: "2"
									}), /* @__PURE__ */ jsx("path", { d: "M7 11V7a5 5 0 0 1 10 0v4" })]
								})
							}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h2", {
								style: {
									fontFamily: "var(--font-primary)",
									fontSize: "17px",
									fontWeight: 700,
									color: "#0b0443",
									margin: "0 0 3px"
								},
								children: "Update Password"
							}), /* @__PURE__ */ jsx("p", {
								style: {
									fontSize: "13px",
									color: "#6b7ca3",
									margin: 0
								},
								children: "Fill in the fields below to set a new password"
							})] })]
						})
					}),
					saved && /* @__PURE__ */ jsx("div", {
						className: "hcp-fadein",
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
						children: "✅ Password changed successfully! Please use your new password next time."
					}),
					serverError && /* @__PURE__ */ jsxs("div", {
						role: "alert",
						className: "hcp-fadein",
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
						children: ["⚠️ ", serverError]
					}),
					/* @__PURE__ */ jsxs("form", {
						onSubmit: handleSubmit,
						className: "hcp-form-body",
						style: {
							padding: "26px 28px 28px",
							display: "flex",
							flexDirection: "column",
							gap: "22px"
						},
						children: [
							/* @__PURE__ */ jsx(PasswordField, {
								id: "currentPassword",
								label: "Current Password",
								icon: /* @__PURE__ */ jsx(KeyIcon, {}),
								placeholder: "Enter your current password",
								autoComplete: "current-password",
								formData,
								show,
								errors,
								onChange: handleChange,
								onToggle: toggleShow
							}),
							/* @__PURE__ */ jsx("div", { style: {
								height: "1px",
								background: "rgba(255,255,255,0.65)",
								margin: "-6px 0"
							} }),
							/* @__PURE__ */ jsx(PasswordField, {
								id: "newPassword",
								label: "New Password",
								icon: /* @__PURE__ */ jsx(LockIcon, {}),
								placeholder: "Create a strong new password",
								autoComplete: "new-password",
								formData,
								show,
								errors,
								onChange: handleChange,
								onToggle: toggleShow
							}),
							formData.newPassword && /* @__PURE__ */ jsxs("div", {
								style: {
									display: "flex",
									alignItems: "center",
									gap: "12px",
									marginTop: "-10px"
								},
								children: [/* @__PURE__ */ jsx("div", {
									style: {
										display: "flex",
										gap: "5px",
										flex: 1
									},
									children: [
										1,
										2,
										3,
										4,
										5
									].map((n) => /* @__PURE__ */ jsx("div", { style: {
										flex: 1,
										height: "5px",
										borderRadius: "6px",
										background: n <= strength ? STRENGTH_COLORS[strength] : "rgba(203,213,225,0.55)",
										transition: "background 0.3s ease"
									} }, n))
								}), /* @__PURE__ */ jsx("span", {
									style: {
										fontSize: "11.5px",
										fontWeight: 700,
										whiteSpace: "nowrap",
										color: STRENGTH_COLORS[strength],
										minWidth: "76px",
										textAlign: "right",
										transition: "color 0.3s"
									},
									children: STRENGTH_LABELS[strength]
								})]
							}),
							/* @__PURE__ */ jsx(PasswordField, {
								id: "confirmPassword",
								label: "Confirm New Password",
								icon: /* @__PURE__ */ jsx(LockIcon, {}),
								placeholder: "Re-enter your new password",
								autoComplete: "new-password",
								formData,
								show,
								errors,
								onChange: handleChange,
								onToggle: toggleShow
							}),
							formData.confirmPassword && !errors.confirmPassword && /* @__PURE__ */ jsx("p", {
								style: {
									fontSize: "12.5px",
									fontWeight: 600,
									margin: "-10px 0 0",
									color: passwordsMatch ? "#1d4ed8" : "#ef4444",
									display: "flex",
									alignItems: "center",
									gap: "6px"
								},
								children: passwordsMatch ? "✅ Passwords match" : "❌ Passwords don't match"
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "hcp-actions",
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
									}), "Clear"]
								}), /* @__PURE__ */ jsx(Button, {
									variant: "primary",
									loading,
									type: "submit",
									children: loading ? "Updating…" : saved ? "✅ Updated!" : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("svg", {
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
									}), "Change Password"] })
								})]
							})
						]
					})
				]
			})]
		})]
	})] });
}
//#endregion
export { ChangePassword as default };
