import { t as api } from "./api-Hy3yifFV.js";
import { m as usePartner } from "../entry-server.js";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/assets/Logo.png
var Logo_default = "/assets/Logo-CFoJDHpJ.png";
//#endregion
//#region src/pages/partner/PartnerLogin.jsx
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
function PartnerLogin() {
	const [form, setForm] = useState({
		email: "",
		password: ""
	});
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);
	const [showPassword, setShowPassword] = useState(false);
	const { login } = usePartner();
	const navigate = useNavigate();
	const submit = async (e) => {
		e.preventDefault();
		setError("");
		setLoading(true);
		try {
			const res = await api.post("/api/auth/partner-login", form, { authRole: "partner" });
			login(res.data.user, res.data.partner);
			navigate("/partner-dashboard", { replace: true });
		} catch (err) {
			setError(err.response?.data?.msg || "Login failed. Please check your credentials.");
		} finally {
			setLoading(false);
		}
	};
	return /* @__PURE__ */ jsx("div", {
		className: "ptl-login-wrapper",
		children: /* @__PURE__ */ jsxs("div", {
			className: "ptl-login-card",
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "ptl-login-brand",
					children: [/* @__PURE__ */ jsx("div", {
						className: "ptl-login-logo",
						children: /* @__PURE__ */ jsx("img", {
							decoding: "async",
							src: Logo_default,
							alt: "Logo",
							width: "225",
							height: "90"
						})
					}), "        "]
				}),
				/* @__PURE__ */ jsx("h1", {
					className: "ptl-login-title",
					children: "Partner Portal"
				}),
				/* @__PURE__ */ jsx("p", {
					className: "ptl-login-subtitle",
					children: "Sign in to submit and track care cases"
				}),
				error && /* @__PURE__ */ jsx("p", {
					className: "ptl-login-error",
					id: "ptl-login-error",
					role: "alert",
					children: error
				}),
				/* @__PURE__ */ jsxs("form", {
					onSubmit: submit,
					className: "ptl-login-form",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "ptl-login-field",
							children: [/* @__PURE__ */ jsx("label", {
								htmlFor: "ptl-email",
								children: "Email Address"
							}), /* @__PURE__ */ jsx("input", {
								"aria-invalid": error ? "true" : void 0,
								"aria-describedby": error ? "ptl-login-error" : void 0,
								id: "ptl-email",
								type: "email",
								placeholder: "partner@company.com",
								value: form.email,
								onChange: (e) => setForm({
									...form,
									email: e.target.value
								}),
								required: true,
								autoComplete: "email",
								disabled: loading
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "ptl-login-field",
							children: [/* @__PURE__ */ jsx("label", {
								htmlFor: "ptl-password",
								children: "Password"
							}), /* @__PURE__ */ jsxs("div", {
								className: "ptl-login-password-wrap",
								children: [/* @__PURE__ */ jsx("input", {
									"aria-invalid": error ? "true" : void 0,
									"aria-describedby": error ? "ptl-login-error" : void 0,
									id: "ptl-password",
									type: showPassword ? "text" : "password",
									placeholder: "Enter your password",
									value: form.password,
									onChange: (e) => setForm({
										...form,
										password: e.target.value
									}),
									required: true,
									autoComplete: "current-password",
									disabled: loading
								}), /* @__PURE__ */ jsx("button", {
									type: "button",
									className: "ptl-login-eye",
									onClick: () => setShowPassword((v) => !v),
									tabIndex: -1,
									"aria-label": showPassword ? "Hide password" : "Show password",
									children: /* @__PURE__ */ jsx(EyeIcon, { open: showPassword })
								})]
							})]
						}),
						/* @__PURE__ */ jsx("button", {
							type: "submit",
							className: "ptl-login-btn",
							disabled: loading,
							children: loading ? "Signing in…" : "Sign In"
						})
					]
				})
			]
		})
	});
}
//#endregion
export { PartnerLogin as default };
