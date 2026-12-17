import { t as api } from "./api-Hy3yifFV.js";
import { N as googleEnabled, j as useDoctorAuth } from "../entry-server.js";
import { t as useGoogleSignIn } from "./useGoogleSignIn-B1g2tLju.js";
/* empty css             */
import { useLocation, useNavigate } from "react-router-dom";
import { useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/doctors/DoctorLogin.jsx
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
var PASSWORD_REQUIREMENTS = "8+ chars, uppercase, lowercase, number & symbol.";
var VISUALLY_HIDDEN = {
	position: "absolute",
	width: 1,
	height: 1,
	padding: 0,
	margin: -1,
	overflow: "hidden",
	clip: "rect(0, 0, 0, 0)",
	whiteSpace: "nowrap",
	border: 0
};
function GoogleIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		width: "20",
		height: "20",
		viewBox: "0 0 48 48",
		xmlns: "http://www.w3.org/2000/svg",
		children: [
			/* @__PURE__ */ jsx("path", {
				fill: "#EA4335",
				d: "M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
			}),
			/* @__PURE__ */ jsx("path", {
				fill: "#4285F4",
				d: "M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
			}),
			/* @__PURE__ */ jsx("path", {
				fill: "#FBBC05",
				d: "M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
			}),
			/* @__PURE__ */ jsx("path", {
				fill: "#34A853",
				d: "M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
			}),
			/* @__PURE__ */ jsx("path", {
				fill: "none",
				d: "M0 0h48v48H0z"
			})
		]
	});
}
function OTPInput({ value, onChange, boxClass = "otp-box", idPrefix = "doctor-otp", namePrefix = "doctorOtp" }) {
	const inputs = useRef([]);
	const digits = (value + "      ").slice(0, 6).split("");
	const move = (i) => inputs.current[i]?.focus();
	const handleChange = (i, e) => {
		const ch = e.target.value.replace(/\D/g, "").slice(-1);
		const arr = [...digits];
		arr[i] = ch || " ";
		onChange(arr.join("").trimEnd().replace(/ /g, ""));
		if (ch && i < 5) move(i + 1);
	};
	const handleKey = (i, e) => {
		if (e.key === "Backspace") {
			const arr = [...digits];
			if (arr[i].trim()) {
				arr[i] = " ";
				onChange(arr.join("").trimEnd().replace(/ /g, ""));
			} else if (i > 0) {
				arr[i - 1] = " ";
				onChange(arr.join("").trimEnd().replace(/ /g, ""));
				move(i - 1);
			}
		}
	};
	const handlePaste = (e) => {
		e.preventDefault();
		const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
		onChange(text);
		move(Math.min(text.length, 5));
	};
	return /* @__PURE__ */ jsx("div", {
		className: "otp-boxes",
		children: [
			0,
			1,
			2,
			3,
			4,
			5
		].map((i) => /* @__PURE__ */ jsx("input", {
			autoComplete: "one-time-code",
			id: `${idPrefix}-${i + 1}`,
			name: `${namePrefix}${i + 1}`,
			"aria-label": `OTP digit ${i + 1}`,
			ref: (el) => {
				inputs.current[i] = el;
			},
			type: "text",
			inputMode: "numeric",
			maxLength: 1,
			value: digits[i].trim(),
			onChange: (e) => handleChange(i, e),
			onKeyDown: (e) => handleKey(i, e),
			onPaste: handlePaste,
			className: boxClass,
			autoFocus: i === 0
		}, i))
	});
}
function FlowCard({ icon, title, subtitle, formError, onBack, children }) {
	return /* @__PURE__ */ jsx("div", {
		className: "main-log",
		children: /* @__PURE__ */ jsx("div", {
			className: "auth-wrapper",
			style: {
				maxWidth: 440,
				minHeight: "auto"
			},
			children: /* @__PURE__ */ jsxs("div", {
				className: "flow-card",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "flow-icon",
						children: icon
					}),
					/* @__PURE__ */ jsx("h1", {
						style: { marginBottom: 0 },
						children: title
					}),
					/* @__PURE__ */ jsx("p", {
						style: {
							marginTop: 8,
							marginBottom: formError ? 4 : 16
						},
						children: subtitle
					}),
					formError && /* @__PURE__ */ jsx("p", {
						className: "form-error",
						id: "doctor-flow-error",
						role: "alert",
						children: formError
					}),
					children,
					/* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: onBack,
						style: {
							background: "none",
							color: "#9ca3af",
							border: "none",
							marginTop: 10,
							cursor: "pointer",
							fontSize: 13,
							boxShadow: "none",
							padding: "8px 20px",
							textTransform: "none",
							fontWeight: 400,
							letterSpacing: 0
						},
						children: "← Back"
					})
				]
			})
		})
	});
}
function DoctorAuthPage() {
	const navigate = useNavigate();
	const location = useLocation();
	const { login } = useDoctorAuth();
	const [view, setView] = useState("auth");
	const [isRegister, setIsRegister] = useState(false);
	const [loading, setLoading] = useState(false);
	const [formError, setFormError] = useState(location.state?.sessionExpired ? "Your session has expired. Please log in again." : "");
	const [formSuccess, setFormSuccess] = useState("");
	const [loginForm, setLoginForm] = useState({
		email: "",
		password: ""
	});
	const [registerForm, setRegisterForm] = useState({
		name: "",
		email: "",
		password: "",
		confirmPassword: ""
	});
	const [otpValue, setOtpValue] = useState("");
	const [otpTimer, setOtpTimer] = useState(0);
	const timerRef = useRef(null);
	const [forgotEmail, setForgotEmail] = useState("");
	const [resetToken, setResetToken] = useState("");
	const [newPass, setNewPass] = useState("");
	const [confirmPass, setConfirmPass] = useState("");
	const [showPasswords, setShowPasswords] = useState({
		register: false,
		confirm: false,
		login: false,
		newPass: false,
		confirmPass: false
	});
	const clrErr = () => {
		setFormError("");
		setFormSuccess("");
	};
	const startTimer = () => {
		if (timerRef.current) clearInterval(timerRef.current);
		setOtpTimer(60);
		timerRef.current = setInterval(() => {
			setOtpTimer((t) => {
				if (t <= 1) {
					clearInterval(timerRef.current);
					return 0;
				}
				return t - 1;
			});
		}, 1e3);
	};
	const goTo = (nextView) => {
		setView(nextView);
		setFormError("");
		setOtpValue("");
	};
	function afterLogin(doctor, isNewUser = false) {
		login(doctor);
		const from = location.state?.from;
		if (from && !isNewUser) {
			navigate(from);
			return;
		}
		navigate(isNewUser ? "/doctor-dashboard/enrollments" : "/doctor-dashboard");
	}
	const initiateGoogleLogin = useGoogleSignIn({
		onSuccess: async (tokenResponse) => {
			setLoading(true);
			clrErr();
			try {
				const res = await api.post("/api/auth/google-doctor", { accessToken: tokenResponse.access_token });
				afterLogin(res.data.doctor, res.data.isNewUser);
			} catch (err) {
				setFormError(err.response?.data?.msg || "Google Sign-In failed.");
			} finally {
				setLoading(false);
			}
		},
		onError: () => setFormError("Google Sign-In failed.")
	});
	const handleLoginSubmit = async (e) => {
		e.preventDefault();
		setLoading(true);
		clrErr();
		try {
			afterLogin((await api.post("/api/doctor/login", {
				email: loginForm.email.trim().toLowerCase(),
				password: loginForm.password
			})).data.doctor);
		} catch (err) {
			setFormError(err.response?.data?.message || err.response?.data?.msg || "Invalid email or password.");
		} finally {
			setLoading(false);
		}
	};
	const handleRegisterSubmit = async (e) => {
		e.preventDefault();
		clrErr();
		if (!/^[a-zA-Z\s.]+$/.test(registerForm.name.trim())) return setFormError("Name must contain only letters.");
		if (registerForm.name.trim().length < 2) return setFormError("Please enter your full name.");
		const pwd = registerForm.password;
		if (pwd !== registerForm.confirmPassword) return setFormError("Passwords do not match.");
		if (pwd.length < 8) return setFormError("Password must be at least 8 characters.");
		if (!/[A-Z]/.test(pwd)) return setFormError("Password must include at least one uppercase letter.");
		if (!/[a-z]/.test(pwd)) return setFormError("Password must include at least one lowercase letter.");
		if (!/[0-9]/.test(pwd)) return setFormError("Password must include at least one number.");
		if (!/[^A-Za-z0-9]/.test(pwd)) return setFormError("Password must include at least one special character.");
		setLoading(true);
		try {
			await api.post("/api/doctor/send-register-otp", {
				email: registerForm.email,
				name: registerForm.name
			});
			goTo("register-otp");
			startTimer();
		} catch (err) {
			setFormError(err.response?.data?.message || "Failed to send OTP.");
		} finally {
			setLoading(false);
		}
	};
	const handleOTPSubmit = async (e) => {
		e.preventDefault();
		if (otpValue.length < 6) return setFormError("Enter the complete 6-digit OTP");
		setLoading(true);
		clrErr();
		try {
			const res = await api.post("/api/doctor/register", {
				name: registerForm.name.trim(),
				email: registerForm.email.trim().toLowerCase(),
				password: registerForm.password,
				confirmPassword: registerForm.confirmPassword,
				otp: otpValue
			});
			if (timerRef.current) clearInterval(timerRef.current);
			setOtpValue("");
			setRegisterForm({
				name: "",
				email: "",
				password: "",
				confirmPassword: ""
			});
			afterLogin(res.data.doctor, true);
		} catch (err) {
			setOtpValue("");
			setFormError(err.response?.data?.message || err.response?.data?.msg || "Invalid OTP. Please try again.");
		} finally {
			setLoading(false);
		}
	};
	const handleResendRegisterOTP = async () => {
		clrErr();
		try {
			await api.post("/api/doctor/send-register-otp", {
				email: registerForm.email,
				name: registerForm.name
			});
			startTimer();
		} catch {
			setFormError("Could not resend OTP.");
		}
	};
	const handleForgotSend = async (e) => {
		e.preventDefault();
		if (!forgotEmail) return setFormError("Enter your email address");
		setLoading(true);
		clrErr();
		try {
			await api.post("/api/doctor/send-forgot-otp", { email: forgotEmail });
			goTo("forgot-otp");
			startTimer();
		} catch (err) {
			setFormError(err.response?.data?.message || "Could not send OTP.");
		} finally {
			setLoading(false);
		}
	};
	const handleForgotVerify = async (e) => {
		e.preventDefault();
		if (otpValue.length < 6) return setFormError("Enter the complete 6-digit OTP");
		setLoading(true);
		clrErr();
		try {
			setResetToken((await api.post("/api/doctor/verify-forgot-otp", {
				email: forgotEmail,
				otp: otpValue
			})).data.resetToken);
			goTo("forgot-reset");
			if (timerRef.current) clearInterval(timerRef.current);
		} catch (err) {
			setOtpValue("");
			setFormError(err.response?.data?.message || "Invalid OTP. Please try again.");
		} finally {
			setLoading(false);
		}
	};
	const handleForgotResend = async () => {
		clrErr();
		try {
			await api.post("/api/doctor/send-forgot-otp", { email: forgotEmail });
			startTimer();
		} catch {
			setFormError("Could not resend OTP.");
		}
	};
	const handleResetPassword = async (e) => {
		e.preventDefault();
		if (newPass.length < 8) return setFormError(PASSWORD_REQUIREMENTS);
		if (newPass !== confirmPass) return setFormError("Passwords do not match");
		setLoading(true);
		clrErr();
		try {
			await api.post("/api/doctor/reset-password", {
				resetToken,
				newPassword: newPass
			});
			setView("auth");
			setIsRegister(false);
			setForgotEmail("");
			setResetToken("");
			setNewPass("");
			setConfirmPass("");
			setFormSuccess("Password reset successfully! Please sign in.");
		} catch (err) {
			setFormError(err.response?.data?.message || "Reset failed.");
		} finally {
			setLoading(false);
		}
	};
	if (view === "register-otp") return /* @__PURE__ */ jsx(FlowCard, {
		icon: "📧",
		title: "Verify Your Email",
		subtitle: /* @__PURE__ */ jsxs(Fragment$1, { children: [
			"We sent a 6-digit security code to",
			" ",
			/* @__PURE__ */ jsx("strong", {
				style: { color: "#059669" },
				children: registerForm.email
			})
		] }),
		formError,
		onBack: () => {
			goTo("auth");
			setIsRegister(true);
		},
		children: /* @__PURE__ */ jsxs("form", {
			onSubmit: handleOTPSubmit,
			style: { width: "100%" },
			children: [
				/* @__PURE__ */ jsx(OTPInput, {
					idPrefix: "doctor-register-otp",
					namePrefix: "doctorRegisterOtp",
					value: otpValue,
					onChange: (v) => {
						setOtpValue(v);
						clrErr();
					}
				}),
				/* @__PURE__ */ jsx("p", {
					className: "otp-resend",
					children: otpTimer > 0 ? /* @__PURE__ */ jsxs(Fragment$1, { children: ["Resend in ", /* @__PURE__ */ jsxs("strong", { children: [otpTimer, "s"] })] }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
						"Didn't receive it?",
						" ",
						/* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: handleResendRegisterOTP,
							children: "Resend OTP"
						})
					] })
				}),
				/* @__PURE__ */ jsx("button", {
					type: "submit",
					disabled: loading || otpValue.length < 6,
					style: {
						width: "100%",
						marginTop: 16
					},
					children: loading ? "Verifying..." : "Verify & Create Account"
				})
			]
		})
	});
	if (view === "forgot-email") return /* @__PURE__ */ jsx(FlowCard, {
		icon: "🔒",
		title: "Forgot Password",
		subtitle: "Enter your registered email and we'll send a reset OTP.",
		formError,
		onBack: () => goTo("auth"),
		children: /* @__PURE__ */ jsxs("form", {
			onSubmit: handleForgotSend,
			style: { width: "100%" },
			children: [
				/* @__PURE__ */ jsx("label", {
					htmlFor: "doctor-forgot-email",
					style: VISUALLY_HIDDEN,
					children: "Registered Email"
				}),
				/* @__PURE__ */ jsx("input", {
					"aria-invalid": formError ? "true" : void 0,
					"aria-describedby": formError ? "doctor-flow-error" : void 0,
					autoComplete: "email",
					id: "doctor-forgot-email",
					name: "doctorForgotEmail",
					type: "email",
					placeholder: "Your registered email",
					value: forgotEmail,
					onChange: (e) => {
						setForgotEmail(e.target.value);
						clrErr();
					},
					required: true,
					style: { marginBottom: 16 }
				}),
				/* @__PURE__ */ jsx("button", {
					type: "submit",
					disabled: loading,
					style: { width: "100%" },
					children: loading ? "Sending..." : "Send Reset OTP"
				})
			]
		})
	});
	if (view === "forgot-otp") return /* @__PURE__ */ jsx(FlowCard, {
		icon: "🔑",
		title: "Enter OTP",
		subtitle: /* @__PURE__ */ jsxs(Fragment$1, { children: [
			"OTP sent to",
			" ",
			/* @__PURE__ */ jsx("strong", {
				style: { color: "#059669" },
				children: forgotEmail
			})
		] }),
		formError,
		onBack: () => goTo("forgot-email"),
		children: /* @__PURE__ */ jsxs("form", {
			onSubmit: handleForgotVerify,
			style: { width: "100%" },
			children: [
				/* @__PURE__ */ jsx(OTPInput, {
					idPrefix: "doctor-forgot-otp",
					namePrefix: "doctorForgotOtp",
					value: otpValue,
					onChange: (v) => {
						setOtpValue(v);
						clrErr();
					}
				}),
				/* @__PURE__ */ jsx("p", {
					className: "otp-resend",
					children: otpTimer > 0 ? /* @__PURE__ */ jsxs(Fragment$1, { children: ["Resend in ", /* @__PURE__ */ jsxs("strong", { children: [otpTimer, "s"] })] }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
						"Didn't receive it?",
						" ",
						/* @__PURE__ */ jsx("button", {
							type: "button",
							onClick: handleForgotResend,
							children: "Resend OTP"
						})
					] })
				}),
				/* @__PURE__ */ jsx("button", {
					type: "submit",
					disabled: loading || otpValue.length < 6,
					style: {
						width: "100%",
						marginTop: 16
					},
					children: loading ? "Verifying..." : "Verify OTP"
				})
			]
		})
	});
	if (view === "forgot-reset") return /* @__PURE__ */ jsx(FlowCard, {
		icon: "🔐",
		title: "Set New Password",
		subtitle: "Choose a strong password for your account.",
		formError,
		onBack: () => goTo("forgot-otp"),
		children: /* @__PURE__ */ jsxs("form", {
			onSubmit: handleResetPassword,
			style: { width: "100%" },
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "password-wrapper",
					children: [
						/* @__PURE__ */ jsx("label", {
							htmlFor: "doctor-new-password",
							style: VISUALLY_HIDDEN,
							children: "New Password"
						}),
						/* @__PURE__ */ jsx("input", {
							"aria-invalid": formError ? "true" : void 0,
							"aria-describedby": formError ? "doctor-flow-error" : void 0,
							autoComplete: "new-password",
							id: "doctor-new-password",
							name: "doctorNewPassword",
							type: showPasswords.newPass ? "text" : "password",
							placeholder: "Example: MySecurePass@123!",
							value: newPass,
							onChange: (e) => {
								setNewPass(e.target.value);
								clrErr();
							},
							required: true
						}),
						/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "password-toggle",
							onClick: () => setShowPasswords((p) => ({
								...p,
								newPass: !p.newPass
							})),
							tabIndex: -1,
							children: /* @__PURE__ */ jsx(EyeIcon, { open: showPasswords.newPass })
						})
					]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "password-wrapper",
					children: [
						/* @__PURE__ */ jsx("label", {
							htmlFor: "doctor-confirm-new-password",
							style: VISUALLY_HIDDEN,
							children: "Confirm New Password"
						}),
						/* @__PURE__ */ jsx("input", {
							"aria-invalid": formError ? "true" : void 0,
							"aria-describedby": formError ? "doctor-flow-error" : void 0,
							autoComplete: "new-password",
							id: "doctor-confirm-new-password",
							name: "doctorConfirmNewPassword",
							type: showPasswords.confirmPass ? "text" : "password",
							placeholder: "Example: MySecurePass@123!",
							value: confirmPass,
							onChange: (e) => {
								setConfirmPass(e.target.value);
								clrErr();
							},
							required: true
						}),
						/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "password-toggle",
							onClick: () => setShowPasswords((p) => ({
								...p,
								confirmPass: !p.confirmPass
							})),
							tabIndex: -1,
							children: /* @__PURE__ */ jsx(EyeIcon, { open: showPasswords.confirmPass })
						})
					]
				}),
				/* @__PURE__ */ jsx("button", {
					type: "submit",
					disabled: loading,
					style: {
						width: "100%",
						marginTop: 8
					},
					children: loading ? "Resetting..." : "Reset Password"
				})
			]
		})
	});
	const RegisterHeading = isRegister ? "h1" : "h2";
	const LoginHeading = isRegister ? "h2" : "h1";
	return /* @__PURE__ */ jsx("div", {
		className: "main-log",
		children: /* @__PURE__ */ jsxs("div", {
			className: `auth-wrapper ${isRegister ? "panel-active" : ""}`,
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "auth-form-box register-form-box",
					children: /* @__PURE__ */ jsxs("form", {
						onSubmit: handleRegisterSubmit,
						className: "register-form",
						children: [
							/* @__PURE__ */ jsx(RegisterHeading, { children: "Doctor Registration " }),
							/* @__PURE__ */ jsx("p", {
								className: "form-subtitle",
								children: "Join Humancare Connect as a healthcare professional"
							}),
							googleEnabled && /* @__PURE__ */ jsx("div", {
								className: "social-links",
								children: /* @__PURE__ */ jsxs("button", {
									type: "button",
									className: "google-btn",
									onClick: () => initiateGoogleLogin(),
									children: [/* @__PURE__ */ jsx(GoogleIcon, {}), " Continue with Google"]
								})
							}),
							formError && /* @__PURE__ */ jsx("p", {
								className: "form-error",
								id: "doctor-register-error",
								role: isRegister ? "alert" : void 0,
								children: formError
							}),
							googleEnabled && /* @__PURE__ */ jsx("span", { children: "or use your email" }),
							/* @__PURE__ */ jsx("label", {
								htmlFor: "doctor-register-name",
								style: VISUALLY_HIDDEN,
								children: "Doctor Full Name"
							}),
							/* @__PURE__ */ jsx("input", {
								"aria-invalid": formError && isRegister ? "true" : void 0,
								"aria-describedby": formError && isRegister ? "doctor-register-error" : void 0,
								autoComplete: "name",
								id: "doctor-register-name",
								name: "doctorRegisterName",
								type: "text",
								placeholder: "Dr. Full Name",
								value: registerForm.name,
								onChange: (e) => {
									const value = e.target.value.replace(/[^a-zA-Z\s.]/g, "");
									setRegisterForm((p) => ({
										...p,
										name: value
									}));
									clrErr();
								},
								required: true
							}),
							/* @__PURE__ */ jsx("label", {
								htmlFor: "doctor-register-email",
								style: VISUALLY_HIDDEN,
								children: "Email Address"
							}),
							/* @__PURE__ */ jsx("input", {
								"aria-invalid": formError && isRegister ? "true" : void 0,
								"aria-describedby": formError && isRegister ? "doctor-register-error" : void 0,
								autoComplete: "email",
								id: "doctor-register-email",
								name: "doctorRegisterEmail",
								type: "email",
								placeholder: "doctor@example.com",
								value: registerForm.email,
								onChange: (e) => {
									setRegisterForm((p) => ({
										...p,
										email: e.target.value
									}));
									clrErr();
								},
								required: true
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "password-wrapper",
								children: [
									/* @__PURE__ */ jsx("label", {
										htmlFor: "doctor-register-password",
										style: VISUALLY_HIDDEN,
										children: "Password"
									}),
									/* @__PURE__ */ jsx("input", {
										"aria-invalid": formError && isRegister ? "true" : void 0,
										"aria-describedby": formError && isRegister ? "doctor-register-error" : void 0,
										autoComplete: "new-password",
										id: "doctor-register-password",
										name: "doctorRegisterPassword",
										type: showPasswords.register ? "text" : "password",
										placeholder: "Example: MySecurePass@123!",
										value: registerForm.password,
										onChange: (e) => {
											setRegisterForm((p) => ({
												...p,
												password: e.target.value
											}));
											clrErr();
										},
										required: true
									}),
									/* @__PURE__ */ jsx("button", {
										type: "button",
										className: "password-toggle",
										onClick: () => setShowPasswords((p) => ({
											...p,
											register: !p.register
										})),
										tabIndex: -1,
										children: /* @__PURE__ */ jsx(EyeIcon, { open: showPasswords.register })
									})
								]
							}),
							/* @__PURE__ */ jsx("p", {
								className: "password-requirements",
								children: PASSWORD_REQUIREMENTS
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "password-wrapper",
								children: [
									/* @__PURE__ */ jsx("label", {
										htmlFor: "doctor-register-confirm-password",
										style: VISUALLY_HIDDEN,
										children: "Confirm Password"
									}),
									/* @__PURE__ */ jsx("input", {
										"aria-invalid": formError && isRegister ? "true" : void 0,
										"aria-describedby": formError && isRegister ? "doctor-register-error" : void 0,
										autoComplete: "new-password",
										id: "doctor-register-confirm-password",
										name: "doctorRegisterConfirmPassword",
										type: showPasswords.confirm ? "text" : "password",
										placeholder: "Example: MySecurePass@123!",
										value: registerForm.confirmPassword,
										onChange: (e) => {
											setRegisterForm((p) => ({
												...p,
												confirmPassword: e.target.value
											}));
											clrErr();
										},
										required: true
									}),
									/* @__PURE__ */ jsx("button", {
										type: "button",
										className: "password-toggle",
										onClick: () => setShowPasswords((p) => ({
											...p,
											confirm: !p.confirm
										})),
										tabIndex: -1,
										children: /* @__PURE__ */ jsx(EyeIcon, { open: showPasswords.confirm })
									})
								]
							}),
							/* @__PURE__ */ jsx("button", {
								type: "submit",
								disabled: loading,
								children: loading ? "Sending OTP…" : "Create Account"
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "mobile-switch",
								children: [/* @__PURE__ */ jsx("p", { children: "Already have an account?" }), /* @__PURE__ */ jsx("button", {
									type: "button",
									onClick: () => {
										setIsRegister(false);
										clrErr();
									},
									children: "Sign In"
								})]
							})
						]
					})
				}),
				/* @__PURE__ */ jsx("div", {
					className: "auth-form-box login-form-box",
					children: /* @__PURE__ */ jsxs("form", {
						onSubmit: handleLoginSubmit,
						children: [
							/* @__PURE__ */ jsx(LoginHeading, { children: "Doctor Login" }),
							/* @__PURE__ */ jsx("p", {
								className: "form-subtitle",
								children: "Sign in to continue managing your patients"
							}),
							googleEnabled && /* @__PURE__ */ jsx("div", {
								className: "social-links",
								children: /* @__PURE__ */ jsxs("button", {
									type: "button",
									className: "google-btn",
									onClick: () => initiateGoogleLogin(),
									children: [/* @__PURE__ */ jsx(GoogleIcon, {}), " Continue with Google"]
								})
							}),
							formSuccess && /* @__PURE__ */ jsx("div", {
								style: {
									background: "#f0fdf4",
									border: "1px solid #86efac",
									borderRadius: 8,
									padding: "12px 16px",
									marginBottom: 16,
									textAlign: "center",
									color: "#15803d",
									fontSize: 14,
									fontWeight: 500,
									lineHeight: 1.5
								},
								children: "✓ Password reset successfully! Please sign in."
							}),
							formError && /* @__PURE__ */ jsx("p", {
								className: "form-error",
								id: "doctor-login-error",
								role: isRegister ? void 0 : "alert",
								children: formError
							}),
							googleEnabled && /* @__PURE__ */ jsx("span", { children: "or use your email" }),
							/* @__PURE__ */ jsx("label", {
								htmlFor: "doctor-login-email",
								style: VISUALLY_HIDDEN,
								children: "Email Address"
							}),
							/* @__PURE__ */ jsx("input", {
								"aria-invalid": formError && !isRegister ? "true" : void 0,
								"aria-describedby": formError && !isRegister ? "doctor-login-error" : void 0,
								autoComplete: "email",
								id: "doctor-login-email",
								name: "doctorLoginEmail",
								type: "email",
								placeholder: "doctor@example.com",
								value: loginForm.email,
								onChange: (e) => {
									setLoginForm((p) => ({
										...p,
										email: e.target.value
									}));
									clrErr();
								},
								required: true
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "password-wrapper",
								children: [
									/* @__PURE__ */ jsx("label", {
										htmlFor: "doctor-login-password",
										style: VISUALLY_HIDDEN,
										children: "Password"
									}),
									/* @__PURE__ */ jsx("input", {
										"aria-invalid": formError && !isRegister ? "true" : void 0,
										"aria-describedby": formError && !isRegister ? "doctor-login-error" : void 0,
										autoComplete: "current-password",
										id: "doctor-login-password",
										name: "doctorLoginPassword",
										type: showPasswords.login ? "text" : "password",
										placeholder: "Password",
										value: loginForm.password,
										onChange: (e) => {
											setLoginForm((p) => ({
												...p,
												password: e.target.value
											}));
											clrErr();
										},
										required: true
									}),
									/* @__PURE__ */ jsx("button", {
										type: "button",
										className: "password-toggle",
										onClick: () => setShowPasswords((p) => ({
											...p,
											login: !p.login
										})),
										tabIndex: -1,
										children: /* @__PURE__ */ jsx(EyeIcon, { open: showPasswords.login })
									})
								]
							}),
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "forgot-link",
								onClick: () => {
									setView("forgot-email");
									clrErr();
								},
								children: "Forgot your password?"
							}),
							/* @__PURE__ */ jsx("button", {
								type: "submit",
								disabled: loading,
								children: loading ? "Signing in…" : "Sign In"
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "mobile-switch",
								children: [/* @__PURE__ */ jsx("p", { children: "New to Humancare?" }), /* @__PURE__ */ jsx("button", {
									type: "button",
									onClick: () => {
										setIsRegister(true);
										clrErr();
									},
									children: "Register"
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
								/* @__PURE__ */ jsx("div", {
									className: "panel-badge",
									children: "👨‍⚕️"
								}),
								/* @__PURE__ */ jsx("h2", { children: "Welcome Back, Doctor!" }),
								/* @__PURE__ */ jsx("p", { children: "Sign in to continue managing patients and appointments on Humancare Connect." }),
								/* @__PURE__ */ jsx("button", {
									className: "transparent-btn",
									onClick: () => {
										setIsRegister(false);
										setFormError("");
									},
									children: "Sign In"
								})
							]
						}), /* @__PURE__ */ jsxs("div", {
							className: "panel-content panel-content-right",
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "panel-badge",
									children: "🩺"
								}),
								/* @__PURE__ */ jsx("h2", { children: "Join Our Network" }),
								/* @__PURE__ */ jsx("p", { children: "Register now and become part of our trusted network of healthcare professionals." }),
								/* @__PURE__ */ jsx("button", {
									className: "transparent-btn",
									onClick: () => {
										setIsRegister(true);
										setFormError("");
									},
									children: "Register"
								})
							]
						})]
					})
				})
			]
		})
	});
}
//#endregion
export { DoctorAuthPage as default };
