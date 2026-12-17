import { t as api } from "./api-Hy3yifFV.js";
import { O as useAdmin } from "../entry-server.js";
/* empty css             */
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/PaymentAdminLogin.jsx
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
function PaymentAdminLogin() {
	const [form, setForm] = useState({
		email: "",
		password: ""
	});
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);
	const [showPassword, setShowPassword] = useState(false);
	const { login } = useAdmin();
	const navigate = useNavigate();
	const submit = async (event) => {
		event.preventDefault();
		setError("");
		setLoading(true);
		try {
			login((await api.post("/api/auth/payment-admin-login", form)).data.user);
			navigate("/payment-admin/payment-links", { replace: true });
		} catch (err) {
			setError(err.response?.data?.msg || "Payment Admin login failed. Please try again.");
		} finally {
			setLoading(false);
		}
	};
	return /* @__PURE__ */ jsx("div", {
		className: "auth-wrapper",
		children: /* @__PURE__ */ jsx("div", {
			className: "auth-form-box login-form-box",
			style: {
				left: "50%",
				transform: "translateX(-50%)"
			},
			children: /* @__PURE__ */ jsxs("form", {
				onSubmit: submit,
				children: [
					/* @__PURE__ */ jsx("h1", { children: "Payment Admin Login" }),
					/* @__PURE__ */ jsx("span", { children: "Generate and manage payment links" }),
					error && /* @__PURE__ */ jsx("p", {
						className: "login-error",
						id: "pa-login-error",
						role: "alert",
						children: error
					}),
					/* @__PURE__ */ jsx("input", {
						"aria-invalid": error ? "true" : void 0,
						"aria-describedby": error ? "pa-login-error" : void 0,
						autoComplete: "email",
						type: "email",
						name: "email",
						placeholder: "paymentadmin@example.com",
						value: form.email,
						onChange: (event) => setForm({
							...form,
							email: event.target.value
						}),
						required: true
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "password-wrapper",
						children: [/* @__PURE__ */ jsx("input", {
							"aria-invalid": error ? "true" : void 0,
							"aria-describedby": error ? "pa-login-error" : void 0,
							autoComplete: "current-password",
							type: showPassword ? "text" : "password",
							name: "password",
							placeholder: "Enter your password",
							value: form.password,
							onChange: (event) => setForm({
								...form,
								password: event.target.value
							}),
							required: true
						}), /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "password-toggle",
							onClick: () => setShowPassword(!showPassword),
							tabIndex: -1,
							children: /* @__PURE__ */ jsx(EyeIcon, { open: showPassword })
						})]
					}),
					/* @__PURE__ */ jsx("button", {
						type: "submit",
						disabled: loading,
						children: loading ? "Signing in..." : "Sign In"
					})
				]
			})
		})
	});
}
//#endregion
export { PaymentAdminLogin as default };
