import { t as api } from "./api-Hy3yifFV.js";
import { O as useAdmin } from "../entry-server.js";
/* empty css             */
import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/AdminAuth.jsx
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
function AdminAuthPage() {
	const [isSuperAdmin, setIsSuperAdmin] = useState(false);
	const location = useLocation();
	const [error, setError] = useState(location.state?.sessionExpired ? "Your session has expired. Please log in again." : "");
	const [loading, setLoading] = useState(false);
	const [showPasswords, setShowPasswords] = useState({
		super: false,
		admin: false
	});
	const [adminForm, setAdminForm] = useState({
		email: "",
		password: ""
	});
	const [superAdminForm, setSuperAdminForm] = useState({
		email: "",
		password: ""
	});
	const navigate = useNavigate();
	const { login } = useAdmin();
	const from = location.state?.from;
	const handleAdminChange = (e) => setAdminForm({
		...adminForm,
		[e.target.name]: e.target.value
	});
	const handleSuperAdminChange = (e) => setSuperAdminForm({
		...superAdminForm,
		[e.target.name]: e.target.value
	});
	const handleAdminSubmit = async (e) => {
		e.preventDefault();
		setError("");
		setLoading(true);
		try {
			const { user } = (await api.post("/api/auth/admin-login", adminForm)).data;
			if (user.role !== "admin") {
				setError("This account is not an Admin. Use Super Admin login.");
				setLoading(false);
				return;
			}
			login(user);
			navigate(from || "/admin-dashboard");
		} catch (err) {
			setError(err.response?.data?.msg || "Admin login failed. Please try again.");
		}
		setLoading(false);
	};
	const handleSuperAdminSubmit = async (e) => {
		e.preventDefault();
		setError("");
		setLoading(true);
		try {
			const { user } = (await api.post("/api/auth/admin-login", superAdminForm)).data;
			if (user.role !== "superadmin") {
				setError("This account is not a Super Admin. Use Admin login.");
				setLoading(false);
				return;
			}
			login(user);
			navigate(from || "/superadmin-dashboard");
		} catch (err) {
			setError(err.response?.data?.msg || "Super Admin login failed. Please try again.");
		}
		setLoading(false);
	};
	const SuperHeading = isSuperAdmin ? "h1" : "h2";
	const AdminHeading = isSuperAdmin ? "h2" : "h1";
	return /* @__PURE__ */ jsxs("div", {
		className: `auth-wrapper ${isSuperAdmin ? "panel-active" : ""}`,
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "auth-form-box register-form-box",
				children: /* @__PURE__ */ jsxs("form", {
					onSubmit: handleSuperAdminSubmit,
					children: [
						/* @__PURE__ */ jsx(SuperHeading, { children: "Super Admin Login" }),
						/* @__PURE__ */ jsx("span", { children: "Restricted access — Super Admin only" }),
						error && /* @__PURE__ */ jsx("p", {
							className: "login-error",
							id: "admin-super-error",
							role: isSuperAdmin ? "alert" : void 0,
							children: error
						}),
						/* @__PURE__ */ jsx("input", {
							"aria-invalid": error && isSuperAdmin ? "true" : void 0,
							"aria-describedby": error && isSuperAdmin ? "admin-super-error" : void 0,
							autoComplete: "email",
							type: "email",
							name: "email",
							placeholder: "superadmin@example.com",
							value: superAdminForm.email,
							onChange: handleSuperAdminChange,
							required: true
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "password-wrapper",
							children: [/* @__PURE__ */ jsx("input", {
								"aria-invalid": error && isSuperAdmin ? "true" : void 0,
								"aria-describedby": error && isSuperAdmin ? "admin-super-error" : void 0,
								autoComplete: "current-password",
								type: showPasswords.super ? "text" : "password",
								name: "password",
								placeholder: "Enter your password",
								value: superAdminForm.password,
								onChange: handleSuperAdminChange,
								required: true
							}), /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "password-toggle",
								onClick: () => setShowPasswords((p) => ({
									...p,
									super: !p.super
								})),
								tabIndex: -1,
								children: /* @__PURE__ */ jsx(EyeIcon, { open: showPasswords.super })
							})]
						}),
						/* @__PURE__ */ jsx("button", {
							type: "submit",
							disabled: loading,
							children: loading ? "Signing in..." : "Sign In"
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "mobile-switch",
							children: [/* @__PURE__ */ jsx("p", { children: "Regular Admin?" }), /* @__PURE__ */ jsx("button", {
								type: "button",
								onClick: () => {
									setIsSuperAdmin(false);
									setError("");
								},
								children: "Admin Login"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ jsx("div", {
				className: "auth-form-box login-form-box",
				children: /* @__PURE__ */ jsxs("form", {
					onSubmit: handleAdminSubmit,
					children: [
						/* @__PURE__ */ jsx(AdminHeading, { children: "Admin Login" }),
						/* @__PURE__ */ jsx("span", { children: "Manage doctors, users and content" }),
						error && /* @__PURE__ */ jsx("p", {
							className: "login-error",
							id: "admin-admin-error",
							role: isSuperAdmin ? void 0 : "alert",
							children: error
						}),
						/* @__PURE__ */ jsx("input", {
							"aria-invalid": error && !isSuperAdmin ? "true" : void 0,
							"aria-describedby": error && !isSuperAdmin ? "admin-admin-error" : void 0,
							autoComplete: "email",
							type: "email",
							name: "email",
							placeholder: "admin@example.com",
							value: adminForm.email,
							onChange: handleAdminChange,
							required: true
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "password-wrapper",
							children: [/* @__PURE__ */ jsx("input", {
								"aria-invalid": error && !isSuperAdmin ? "true" : void 0,
								"aria-describedby": error && !isSuperAdmin ? "admin-admin-error" : void 0,
								autoComplete: "current-password",
								type: showPasswords.admin ? "text" : "password",
								name: "password",
								placeholder: "Enter your password",
								value: adminForm.password,
								onChange: handleAdminChange,
								required: true
							}), /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "password-toggle",
								onClick: () => setShowPasswords((p) => ({
									...p,
									admin: !p.admin
								})),
								tabIndex: -1,
								children: /* @__PURE__ */ jsx(EyeIcon, { open: showPasswords.admin })
							})]
						}),
						/* @__PURE__ */ jsx("button", {
							type: "submit",
							disabled: loading,
							children: loading ? "Signing in..." : "Sign In"
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "mobile-switch",
							children: [/* @__PURE__ */ jsx("p", { children: "Super Admin?" }), /* @__PURE__ */ jsx("button", {
								type: "button",
								onClick: () => {
									setIsSuperAdmin(true);
									setError("");
								},
								children: "Super Admin Login"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ jsx("div", {
				className: "slide-panel-wrapper",
				children: /* @__PURE__ */ jsxs("div", {
					className: "slide-panel",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "panel-content panel-content-left",
						children: [
							/* @__PURE__ */ jsx("h2", { children: "Admin Portal" }),
							/* @__PURE__ */ jsx("p", { children: "Manage doctors, users, and platform securely." }),
							/* @__PURE__ */ jsx("button", {
								className: "transparent-btn",
								onClick: () => {
									setIsSuperAdmin(false);
									setError("");
								},
								children: "Admin Login"
							})
						]
					}), /* @__PURE__ */ jsxs("div", {
						className: "panel-content panel-content-right",
						children: [
							/* @__PURE__ */ jsx("h2", { children: "Super Admin Portal" }),
							/* @__PURE__ */ jsx("p", { children: "Full platform control. Create and manage admin accounts." }),
							/* @__PURE__ */ jsx("button", {
								className: "transparent-btn",
								onClick: () => {
									setIsSuperAdmin(true);
									setError("");
								},
								children: "Super Admin Login"
							})
						]
					})]
				})
			})
		]
	});
}
//#endregion
export { AdminAuthPage as default };
