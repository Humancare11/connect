import { t as api } from "./api-Hy3yifFV.js";
import { h as useEmployeeAdmin } from "../entry-server.js";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/employee/EmployeeLogin.jsx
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
function EmployeeAdminLogin() {
	const [form, setForm] = useState({
		email: "",
		password: ""
	});
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);
	const [showPassword, setShowPassword] = useState(false);
	const { login } = useEmployeeAdmin();
	const navigate = useNavigate();
	const submit = async (e) => {
		e.preventDefault();
		setError("");
		setLoading(true);
		try {
			login((await api.post("/api/auth/employee-admin-login", form)).data.user);
			navigate("/employee-dashboard", { replace: true });
		} catch (err) {
			setError(err.response?.data?.msg || "Login failed. Please check your credentials.");
		} finally {
			setLoading(false);
		}
	};
	return /* @__PURE__ */ jsx("div", {
		className: "eal-login-wrapper",
		children: /* @__PURE__ */ jsxs("div", {
			className: "eal-login-card",
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "eal-login-brand",
					children: [/* @__PURE__ */ jsx("div", {
						className: "eal-login-brand-mark",
						children: "H"
					}), /* @__PURE__ */ jsx("span", {
						className: "eal-login-brand-name",
						children: "Humancare"
					})]
				}),
				/* @__PURE__ */ jsx("h1", {
					className: "eal-login-title",
					children: "Employee Admin Portal"
				}),
				/* @__PURE__ */ jsx("p", {
					className: "eal-login-subtitle",
					children: "Sign in to access your workspace"
				}),
				error && /* @__PURE__ */ jsx("p", {
					className: "eal-login-error",
					id: "ea-login-error",
					role: "alert",
					children: error
				}),
				/* @__PURE__ */ jsxs("form", {
					onSubmit: submit,
					className: "eal-login-form",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "eal-login-field",
							children: [/* @__PURE__ */ jsx("label", {
								htmlFor: "ea-email",
								children: "Email Address"
							}), /* @__PURE__ */ jsx("input", {
								"aria-invalid": error ? "true" : void 0,
								"aria-describedby": error ? "ea-login-error" : void 0,
								id: "ea-email",
								type: "email",
								placeholder: "you@humancare.com",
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
							className: "eal-login-field",
							children: [/* @__PURE__ */ jsx("label", {
								htmlFor: "ea-password",
								children: "Password"
							}), /* @__PURE__ */ jsxs("div", {
								className: "eal-login-password-wrap",
								children: [/* @__PURE__ */ jsx("input", {
									"aria-invalid": error ? "true" : void 0,
									"aria-describedby": error ? "ea-login-error" : void 0,
									id: "ea-password",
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
									className: "eal-login-eye",
									onClick: () => setShowPassword((v) => !v),
									tabIndex: -1,
									"aria-label": showPassword ? "Hide password" : "Show password",
									children: /* @__PURE__ */ jsx(EyeIcon, { open: showPassword })
								})]
							})]
						}),
						/* @__PURE__ */ jsx("button", {
							type: "submit",
							className: "eal-login-btn",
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
export { EmployeeAdminLogin as default };
