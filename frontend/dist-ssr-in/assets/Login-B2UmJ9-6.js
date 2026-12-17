import { o as setUserAuthToken, r as getUserAuthToken, t as api } from "./api-Hy3yifFV.js";
import { M as useAuth, N as googleEnabled } from "../entry-server.js";
import { n as track } from "./track-DORRKsvS.js";
import { t as useGoogleSignIn } from "./useGoogleSignIn-B1g2tLju.js";
import { n as PhoneInputField } from "./PhoneInputField-DaEJE0om.js";
import { n as getMobileError, t as LocationSelects } from "./LocationSelects-C37Y_MXf.js";
import { useLocation, useNavigate } from "react-router-dom";
import { useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { Country, State } from "country-state-city";
//#region src/pages/Login.jsx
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
var COMMON_PASSWORDS = new Set([
	"password",
	"password1",
	"password123",
	"12345678",
	"123456789",
	"qwerty123",
	"admin123",
	"admin1234",
	"welcome1",
	"welcome123",
	"letmein1",
	"iloveyou1",
	"humancare",
	"humancare123",
	"doctor123",
	"patient123"
]);
function getPasswordError(password) {
	const value = String(password || "");
	if (value.length < 8) return "Password must be at least 8 characters.";
	if (!/[A-Z]/.test(value)) return "Password must include at least one uppercase letter.";
	if (!/[a-z]/.test(value)) return "Password must include at least one lowercase letter.";
	if (!/[0-9]/.test(value)) return "Password must include at least one number.";
	if (!/[^A-Za-z0-9]/.test(value)) return "Password must include at least one special character.";
	if (COMMON_PASSWORDS.has(value.toLowerCase())) return "Password is too common. Choose a stronger password.";
	return "";
}
var isoToCountryName = (iso) => Country.getCountryByCode(iso)?.name || "";
var countryNameToIso = (name) => Country.getAllCountries().find((c) => c.name === name)?.isoCode || "";
var countryHasStates = (name) => {
	const iso = countryNameToIso(name);
	return iso ? State.getStatesOfCountry(iso).length > 0 : true;
};
var LOCATION_INPUT_STYLE = {
	boxSizing: "border-box",
	background: "#fff",
	border: "1.5px solid #d9e2f2",
	borderRadius: 12,
	padding: "12px 12px",
	marginBottom: 10,
	width: "100%",
	fontSize: 14,
	fontWeight: 500,
	fontFamily: "var(--font-primary)",
	color: "#1e293b",
	boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
	transition: "all 0.2s ease-in-out"
};
var LOCATION_SELECT_STYLE = {
	...LOCATION_INPUT_STYLE,
	height: 48,
	padding: "0 36px 0 16px",
	appearance: "none",
	WebkitAppearance: "none",
	cursor: "pointer",
	backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%2394a3b8' stroke-width='1.6' fill='none' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")",
	backgroundRepeat: "no-repeat",
	backgroundPosition: "right 14px center"
};
var onLocationFocus = (e) => {
	e.target.style.borderColor = "#2563eb";
	e.target.style.boxShadow = "0 0 0 4px rgba(37, 99, 235, 0.1)";
};
var onLocationBlur = (e) => {
	e.target.style.borderColor = "#d9e2f2";
	e.target.style.boxShadow = "0 1px 2px rgba(15, 23, 42, 0.04)";
};
var LOCATION_FIELD_IDS = {
	Country: "country",
	"State / Province": "state",
	City: "city"
};
function LocationFieldWrap({ label, children }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "hc-field-wrap",
		children: [/* @__PURE__ */ jsx("label", {
			htmlFor: LOCATION_FIELD_IDS[label],
			style: VISUALLY_HIDDEN,
			children: label
		}), children]
	});
}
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
function OTPInput({ value, onChange, boxClass = "hc-otp-box", idPrefix = "patient-otp", namePrefix = "patientOtp" }) {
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
		className: "hc-otp-boxes",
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
		className: "hc-page-bg",
		children: /* @__PURE__ */ jsx("div", {
			className: "hc-card hc-card--flow",
			children: /* @__PURE__ */ jsxs("div", {
				className: "hc-flow-card",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "hc-flow-icon",
						children: icon
					}),
					/* @__PURE__ */ jsx("h1", {
						className: "hc-heading",
						children: title
					}),
					/* @__PURE__ */ jsx("p", {
						className: "hc-subtext",
						style: {
							marginTop: 8,
							marginBottom: formError ? 4 : 16
						},
						children: subtitle
					}),
					formError && /* @__PURE__ */ jsx("p", {
						className: "hc-form-error",
						id: "hc-flow-error",
						role: "alert",
						children: formError
					}),
					children,
					/* @__PURE__ */ jsx("button", {
						type: "button",
						onClick: onBack,
						className: "hc-back-btn",
						children: "← Back"
					})
				]
			})
		})
	});
}
function AuthPage() {
	const { login } = useAuth();
	const navigate = useNavigate();
	const location = useLocation();
	const [view, setView] = useState("auth");
	const [isRegister, setIsRegister] = useState(false);
	const [loginForm, setLoginForm] = useState({
		email: "",
		password: ""
	});
	const [registerForm, setRegisterForm] = useState({
		name: "",
		email: "",
		mobile: "",
		password: "",
		country: "India",
		state: "",
		city: "",
		terms: false,
		privacyConsent: false,
		hipaaConsent: false
	});
	const [googlePending, setGooglePending] = useState(null);
	const [googleProfile, setGoogleProfile] = useState({
		mobile: "",
		country: "India",
		state: "",
		city: "",
		terms: false,
		privacyConsent: false,
		hipaaConsent: false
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
		login: false,
		newPass: false,
		confirmPass: false
	});
	const [loading, setLoading] = useState(false);
	const [formError, setFormError] = useState(location.state?.sessionExpired ? "Your session has expired. Please log in again." : "");
	const [formSuccess, setFormSuccess] = useState(location.state?.registered ? "Account created successfully! Please sign in." : "");
	const registerPasswordError = registerForm.password ? getPasswordError(registerForm.password) : "";
	const clrErr = () => {
		setFormError("");
		setFormSuccess("");
	};
	const saveUserToken = ({ accessToken, refreshToken } = {}) => {
		setUserAuthToken(accessToken, refreshToken);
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
	const goTo = (v) => {
		setView(v);
		setFormError("");
		setOtpValue("");
	};
	function afterLogin(user) {
		login(user);
		import("./socket-X6-5neJ-.js").then(({ default: socket }) => {
			if (!socket.connected) socket.connect();
			socket.emit("user-online", {
				userId: user._id,
				role: user.role,
				token: getUserAuthToken(user.role)
			});
		});
		const from = location.state?.from;
		const doctor = location.state?.doctor;
		if (from) navigate(from, {
			replace: true,
			...doctor ? { state: { doctor } } : {}
		});
		else navigate("/user/dashboard");
	}
	const initiateGoogleLogin = useGoogleSignIn({
		onSuccess: async (tokenResponse) => {
			clrErr();
			try {
				const res = await api.post("/api/auth/google", { accessToken: tokenResponse.access_token });
				if (res.data.isNewUser) {
					setGooglePending({
						accessToken: tokenResponse.access_token,
						name: res.data.googleName,
						email: res.data.googleEmail
					});
					setIsRegister(true);
					return;
				}
				saveUserToken(res.data);
				track("login", { method: "google" });
				afterLogin(res.data.user);
			} catch (err) {
				setFormError(err.response?.data?.msg || "Google Sign-In failed.");
			}
		},
		onError: () => setFormError("Google Sign-In failed.")
	});
	const handleGoogleComplete = async (e) => {
		e.preventDefault();
		const googleMobileError = getMobileError(googleProfile.mobile);
		if (googleMobileError) return setFormError(googleMobileError);
		if (!googleProfile.country.trim()) return setFormError("Select your country");
		if (!googleProfile.state.trim() && countryHasStates(googleProfile.country)) return setFormError("Select your state / province");
		if (!googleProfile.terms || !googleProfile.privacyConsent || !googleProfile.hipaaConsent) return setFormError("Accept Terms, Privacy Policy, and HIPAA consent requirements");
		setLoading(true);
		clrErr();
		try {
			const res = await api.post("/api/auth/google", {
				accessToken: googlePending.accessToken,
				mobile: googleProfile.mobile,
				country: googleProfile.country,
				state: googleProfile.state,
				city: googleProfile.city,
				privacyConsent: googleProfile.privacyConsent,
				hipaaConsent: googleProfile.hipaaConsent
			});
			saveUserToken(res.data);
			track("sign_up", { method: "google" });
			afterLogin(res.data.user);
		} catch (err) {
			setFormError(err.response?.data?.msg || "Registration failed.");
		} finally {
			setLoading(false);
		}
	};
	const handleLoginSubmit = async (e) => {
		e.preventDefault();
		setLoading(true);
		clrErr();
		try {
			const res = await api.post("/api/auth/login", loginForm);
			saveUserToken(res.data);
			track("login", { method: "email" });
			afterLogin(res.data.user);
		} catch (err) {
			setFormError(err.response?.data?.msg || "Login failed.");
		} finally {
			setLoading(false);
		}
	};
	const handleRegisterSubmit = async (e) => {
		e.preventDefault();
		clrErr();
		if (!/^[a-zA-Z\s]+$/.test(registerForm.name.trim())) return setFormError("Name must contain only letters.");
		if (registerForm.name.trim().length < 2) return setFormError("Please enter your full name.");
		if (!registerForm.terms || !registerForm.privacyConsent || !registerForm.hipaaConsent) return setFormError("Accept Terms, Privacy Policy, and HIPAA consent requirements");
		const passwordError = getPasswordError(registerForm.password);
		if (passwordError) return setFormError(passwordError);
		const mobileError = getMobileError(registerForm.mobile);
		if (mobileError) return setFormError(mobileError);
		if (!registerForm.country.trim()) return setFormError("Select your country");
		if (!registerForm.state.trim() && countryHasStates(registerForm.country)) return setFormError("Select your state / province");
		setLoading(true);
		try {
			await api.post("/api/auth/send-register-otp", {
				email: registerForm.email,
				password: registerForm.password,
				mobile: registerForm.mobile,
				name: registerForm.name,
				privacyConsent: registerForm.privacyConsent,
				hipaaConsent: registerForm.hipaaConsent
			});
			goTo("register-otp");
			startTimer();
		} catch (err) {
			setFormError(err.response?.data?.msg || "Failed to send OTP.");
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
			const { terms: _terms, ...data } = registerForm;
			const res = await api.post("/api/auth/register", {
				...data,
				otp: otpValue
			});
			saveUserToken(res.data);
			if (timerRef.current) clearInterval(timerRef.current);
			setOtpValue("");
			setRegisterForm({
				name: "",
				email: "",
				mobile: "",
				password: "",
				country: "",
				state: "",
				city: "",
				terms: false,
				privacyConsent: false,
				hipaaConsent: false
			});
			track("sign_up", { method: "email" });
			afterLogin(res.data.user);
		} catch (err) {
			setOtpValue("");
			setFormError(err.response?.data?.msg || "Invalid OTP. Please try again.");
		} finally {
			setLoading(false);
		}
	};
	const handleResendRegisterOTP = async () => {
		clrErr();
		try {
			await api.post("/api/auth/send-register-otp", {
				email: registerForm.email,
				password: registerForm.password,
				mobile: registerForm.mobile,
				name: registerForm.name,
				privacyConsent: registerForm.privacyConsent,
				hipaaConsent: registerForm.hipaaConsent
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
			await api.post("/api/auth/send-forgot-otp", { email: forgotEmail });
			goTo("forgot-otp");
			startTimer();
		} catch (err) {
			setFormError(err.response?.data?.msg || "Could not send OTP.");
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
			setResetToken((await api.post("/api/auth/verify-forgot-otp", {
				email: forgotEmail,
				otp: otpValue
			})).data.resetToken);
			goTo("forgot-reset");
			if (timerRef.current) clearInterval(timerRef.current);
		} catch (err) {
			setOtpValue("");
			setFormError(err.response?.data?.msg || "Invalid OTP. Please try again.");
		} finally {
			setLoading(false);
		}
	};
	const handleForgotResend = async () => {
		clrErr();
		try {
			await api.post("/api/auth/send-forgot-otp", { email: forgotEmail });
			startTimer();
		} catch {
			setFormError("Could not resend OTP.");
		}
	};
	const handleResetPassword = async (e) => {
		e.preventDefault();
		const passwordError = getPasswordError(newPass);
		if (passwordError) return setFormError(passwordError);
		if (newPass !== confirmPass) return setFormError("Passwords do not match");
		setLoading(true);
		clrErr();
		try {
			await api.post("/api/auth/reset-password", {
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
			setFormError(err.response?.data?.msg || "Reset failed.");
		} finally {
			setLoading(false);
		}
	};
	if (googlePending) return /* @__PURE__ */ jsx("div", {
		className: "hc-page-bg",
		children: /* @__PURE__ */ jsx("div", {
			className: "hc-card hc-card--flow",
			children: /* @__PURE__ */ jsxs("form", {
				onSubmit: handleGoogleComplete,
				className: "hc-flow-card",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "hc-flow-icon",
						children: "🩺"
					}),
					/* @__PURE__ */ jsx("h1", {
						className: "hc-heading",
						style: { marginBottom: 0 },
						children: "Complete Your Profile"
					}),
					/* @__PURE__ */ jsxs("p", {
						className: "hc-subtext",
						style: {
							marginTop: 8,
							marginBottom: formError ? 4 : 16
						},
						children: [
							"Welcome,",
							" ",
							/* @__PURE__ */ jsx("strong", {
								style: { color: "#2563eb" },
								children: googlePending.name
							}),
							"! Just add your mobile number to finish."
						]
					}),
					formError && /* @__PURE__ */ jsx("p", {
						className: "hc-form-error",
						id: "hc-google-error",
						role: "alert",
						children: formError
					}),
					/* @__PURE__ */ jsx("label", {
						htmlFor: "google-profile-name",
						style: VISUALLY_HIDDEN,
						children: "Full Name"
					}),
					/* @__PURE__ */ jsx("input", {
						"aria-invalid": formError ? "true" : void 0,
						"aria-describedby": formError ? "hc-google-error" : void 0,
						autoComplete: "name",
						id: "google-profile-name",
						name: "googleProfileName",
						className: "hc-input",
						type: "text",
						value: googlePending.name,
						disabled: true,
						style: {
							opacity: .55,
							cursor: "not-allowed"
						}
					}),
					/* @__PURE__ */ jsx("label", {
						htmlFor: "google-profile-email",
						style: VISUALLY_HIDDEN,
						children: "Email Address"
					}),
					/* @__PURE__ */ jsx("input", {
						"aria-invalid": formError ? "true" : void 0,
						"aria-describedby": formError ? "hc-google-error" : void 0,
						autoComplete: "email",
						id: "google-profile-email",
						name: "googleProfileEmail",
						className: "hc-input",
						type: "email",
						value: googlePending.email,
						disabled: true,
						style: {
							opacity: .55,
							cursor: "not-allowed"
						}
					}),
					/* @__PURE__ */ jsx(LocationSelects, {
						layout: "countryState",
						country: googleProfile.country,
						state: googleProfile.state,
						city: googleProfile.city,
						onChange: (next) => setGoogleProfile((p) => ({
							...p,
							...next
						})),
						fieldComponent: LocationFieldWrap,
						inputStyle: LOCATION_INPUT_STYLE,
						selectStyle: LOCATION_SELECT_STYLE,
						onFocus: onLocationFocus,
						onBlur: onLocationBlur
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "hc-row hc-reg-row hc-country-mobile-row",
						children: [/* @__PURE__ */ jsx(LocationSelects, {
							layout: "cityOnly",
							country: googleProfile.country,
							state: googleProfile.state,
							city: googleProfile.city,
							onChange: (next) => setGoogleProfile((p) => ({
								...p,
								...next
							})),
							fieldComponent: LocationFieldWrap,
							inputStyle: LOCATION_INPUT_STYLE,
							selectStyle: LOCATION_SELECT_STYLE,
							onFocus: onLocationFocus,
							onBlur: onLocationBlur
						}), /* @__PURE__ */ jsxs("div", {
							className: "hc-field-wrap hc-mobile-field",
							children: [/* @__PURE__ */ jsx("label", {
								htmlFor: "google-profile-mobile",
								style: VISUALLY_HIDDEN,
								children: "Phone"
							}), /* @__PURE__ */ jsx(PhoneInputField, {
								inputId: "google-profile-mobile",
								inputName: "googleProfileMobile",
								searchInputId: "google-profile-mobile-country-search",
								searchInputName: "googleProfileMobileCountrySearch",
								value: googleProfile.mobile,
								onChange: (ph) => setGoogleProfile((p) => ({
									...p,
									mobile: ph
								})),
								onCountryChange: ({ code }) => {
									const name = isoToCountryName(code);
									if (!name) return;
									setGoogleProfile((p) => p.country === name ? p : {
										...p,
										country: name,
										state: "",
										city: ""
									});
								},
								forceCountryCode: countryNameToIso(googleProfile.country),
								defaultCountry: "IN",
								placeholder: "Phone",
								required: true,
								maxLength: 15,
								limitIndianNumber: true
							})]
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "hc-consent-row",
						children: [
							/* @__PURE__ */ jsxs("label", {
								htmlFor: "google-profile-terms",
								className: "hc-terms hc-consent-terms",
								children: [/* @__PURE__ */ jsx("input", {
									id: "google-profile-terms",
									name: "googleProfileTerms",
									type: "checkbox",
									checked: googleProfile.terms,
									onChange: (e) => setGoogleProfile((p) => ({
										...p,
										terms: e.target.checked
									})),
									required: true
								}), /* @__PURE__ */ jsx("a", {
									href: "/terms-of-service",
									target: "_blank",
									rel: "noreferrer",
									children: "Terms & Conditions"
								})]
							}),
							/* @__PURE__ */ jsxs("label", {
								htmlFor: "google-profile-privacy-consent",
								className: "hc-terms hc-consent-terms",
								children: [/* @__PURE__ */ jsx("input", {
									id: "google-profile-privacy-consent",
									name: "googleProfilePrivacyConsent",
									type: "checkbox",
									checked: googleProfile.privacyConsent,
									onChange: (e) => setGoogleProfile((p) => ({
										...p,
										privacyConsent: e.target.checked
									})),
									required: true
								}), /* @__PURE__ */ jsx("a", {
									href: "/privacy-policy",
									target: "_blank",
									rel: "noreferrer",
									children: "Privacy Policy"
								})]
							}),
							/* @__PURE__ */ jsxs("label", {
								htmlFor: "google-profile-hipaa-consent",
								className: "hc-terms hc-consent-terms",
								children: [/* @__PURE__ */ jsx("input", {
									id: "google-profile-hipaa-consent",
									name: "googleProfileHipaaConsent",
									type: "checkbox",
									checked: googleProfile.hipaaConsent,
									onChange: (e) => setGoogleProfile((p) => ({
										...p,
										hipaaConsent: e.target.checked
									})),
									required: true
								}), /* @__PURE__ */ jsx("a", {
									href: "/hipaa-notice-of-privacy-practices",
									target: "_blank",
									rel: "noreferrer",
									children: "HIPAA Consent"
								})]
							})
						]
					}),
					/* @__PURE__ */ jsx("button", {
						type: "submit",
						className: "hc-btn hc-btn--primary",
						disabled: loading,
						style: {
							marginTop: 16,
							width: "100%"
						},
						children: loading ? "Creating..." : "Create Account"
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "hc-back-btn",
						onClick: () => {
							setGooglePending(null);
							setIsRegister(false);
							clrErr();
						},
						children: "Cancel"
					})
				]
			})
		})
	});
	if (view === "register-otp") return /* @__PURE__ */ jsx(FlowCard, {
		icon: "📧",
		title: "Verify Your Email",
		subtitle: /* @__PURE__ */ jsxs(Fragment$1, { children: [
			"We sent a 6-digit security code to",
			" ",
			/* @__PURE__ */ jsx("strong", {
				style: { color: "#2563eb" },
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
					idPrefix: "patient-register-otp",
					namePrefix: "patientRegisterOtp",
					value: otpValue,
					onChange: (v) => {
						setOtpValue(v);
						clrErr();
					}
				}),
				/* @__PURE__ */ jsx("p", {
					className: "hc-otp-resend",
					children: otpTimer > 0 ? /* @__PURE__ */ jsxs(Fragment$1, { children: ["Resend in ", /* @__PURE__ */ jsxs("strong", { children: [otpTimer, "s"] })] }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
						"Didn't receive it?",
						" ",
						/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "hc-otp-resend-btn",
							onClick: handleResendRegisterOTP,
							children: "Resend OTP"
						})
					] })
				}),
				/* @__PURE__ */ jsx("button", {
					type: "submit",
					className: "hc-btn hc-btn--primary",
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
					htmlFor: "patient-forgot-email",
					style: VISUALLY_HIDDEN,
					children: "Registered Email"
				}),
				/* @__PURE__ */ jsx("input", {
					"aria-invalid": formError ? "true" : void 0,
					"aria-describedby": formError ? "hc-flow-error" : void 0,
					autoComplete: "email",
					id: "patient-forgot-email",
					name: "patientForgotEmail",
					className: "hc-input",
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
					className: "hc-btn hc-btn--primary",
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
				style: { color: "#2563eb" },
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
					idPrefix: "patient-forgot-otp",
					namePrefix: "patientForgotOtp",
					value: otpValue,
					onChange: (v) => {
						setOtpValue(v);
						clrErr();
					}
				}),
				/* @__PURE__ */ jsx("p", {
					className: "hc-otp-resend",
					children: otpTimer > 0 ? /* @__PURE__ */ jsxs(Fragment$1, { children: ["Resend in ", /* @__PURE__ */ jsxs("strong", { children: [otpTimer, "s"] })] }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
						"Didn't receive it?",
						" ",
						/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "hc-otp-resend-btn",
							onClick: handleForgotResend,
							children: "Resend OTP"
						})
					] })
				}),
				/* @__PURE__ */ jsx("button", {
					type: "submit",
					className: "hc-btn hc-btn--primary",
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
					className: "hc-pw-wrapper",
					children: [
						/* @__PURE__ */ jsx("label", {
							htmlFor: "patient-new-password",
							style: VISUALLY_HIDDEN,
							children: "New Password"
						}),
						/* @__PURE__ */ jsx("input", {
							"aria-invalid": formError ? "true" : void 0,
							"aria-describedby": formError ? "hc-flow-error" : void 0,
							autoComplete: "new-password",
							id: "patient-new-password",
							name: "patientNewPassword",
							className: "hc-input",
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
							className: "hc-pw-toggle",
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
					className: "hc-pw-wrapper",
					children: [
						/* @__PURE__ */ jsx("label", {
							htmlFor: "patient-confirm-new-password",
							style: VISUALLY_HIDDEN,
							children: "Confirm New Password"
						}),
						/* @__PURE__ */ jsx("input", {
							"aria-invalid": formError ? "true" : void 0,
							"aria-describedby": formError ? "hc-flow-error" : void 0,
							autoComplete: "new-password",
							id: "patient-confirm-new-password",
							name: "patientConfirmNewPassword",
							className: "hc-input",
							type: showPasswords.confirmPass ? "text" : "password",
							placeholder: "Confirm new password",
							value: confirmPass,
							onChange: (e) => {
								setConfirmPass(e.target.value);
								clrErr();
							},
							required: true
						}),
						/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "hc-pw-toggle",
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
					className: "hc-btn hc-btn--primary",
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
		className: "hc-page-bg",
		children: /* @__PURE__ */ jsxs("div", {
			className: `hc-card ${isRegister ? "hc-card--register-active" : ""}`,
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "hc-form-box hc-form-box--register",
					children: /* @__PURE__ */ jsxs("form", {
						onSubmit: handleRegisterSubmit,
						className: "hc-form hc-register-form",
						children: [
							/* @__PURE__ */ jsx(RegisterHeading, {
								className: "hc-heading",
								children: "Create Account"
							}),
							/* @__PURE__ */ jsx("p", {
								className: "hc-form-subtitle",
								children: "Join Humancare Connect and take charge of your health"
							}),
							googleEnabled && /* @__PURE__ */ jsx("div", {
								className: "hc-social-links",
								children: /* @__PURE__ */ jsxs("button", {
									type: "button",
									className: "hc-google-btn",
									onClick: () => initiateGoogleLogin(),
									children: [/* @__PURE__ */ jsx(GoogleIcon, {}), " Continue with Google"]
								})
							}),
							formError && /* @__PURE__ */ jsx("p", {
								className: "hc-form-error",
								id: "hc-register-error",
								role: isRegister ? "alert" : void 0,
								children: formError
							}),
							/* @__PURE__ */ jsx("label", {
								htmlFor: "patient-register-name",
								style: VISUALLY_HIDDEN,
								children: "Full Name"
							}),
							/* @__PURE__ */ jsx("input", {
								"aria-invalid": formError && isRegister ? "true" : void 0,
								"aria-describedby": formError && isRegister ? "hc-register-error" : void 0,
								autoComplete: "name",
								id: "patient-register-name",
								name: "patientRegisterName",
								className: "hc-input",
								type: "text",
								placeholder: "Full Name",
								value: registerForm.name,
								onChange: (e) => {
									const value = e.target.value.replace(/[^a-zA-Z\s]/g, "");
									setRegisterForm((p) => ({
										...p,
										name: value
									}));
								},
								required: true
							}),
							/* @__PURE__ */ jsx("label", {
								htmlFor: "patient-register-email",
								style: VISUALLY_HIDDEN,
								children: "Email Address"
							}),
							/* @__PURE__ */ jsx("input", {
								"aria-invalid": formError && isRegister ? "true" : void 0,
								"aria-describedby": formError && isRegister ? "hc-register-error" : void 0,
								autoComplete: "email",
								id: "patient-register-email",
								name: "patientRegisterEmail",
								className: "hc-input",
								type: "email",
								placeholder: "Email Address",
								value: registerForm.email,
								onChange: (e) => setRegisterForm((p) => ({
									...p,
									email: e.target.value
								})),
								required: true,
								style: { width: "100%" }
							}),
							/* @__PURE__ */ jsx(LocationSelects, {
								layout: "countryState",
								country: registerForm.country,
								state: registerForm.state,
								city: registerForm.city,
								onChange: (next) => setRegisterForm((p) => ({
									...p,
									...next
								})),
								fieldComponent: LocationFieldWrap,
								inputStyle: LOCATION_INPUT_STYLE,
								selectStyle: LOCATION_SELECT_STYLE,
								onFocus: onLocationFocus,
								onBlur: onLocationBlur
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "hc-row hc-reg-row hc-country-mobile-row",
								children: [/* @__PURE__ */ jsx(LocationSelects, {
									layout: "cityOnly",
									country: registerForm.country,
									state: registerForm.state,
									city: registerForm.city,
									onChange: (next) => setRegisterForm((p) => ({
										...p,
										...next
									})),
									fieldComponent: LocationFieldWrap,
									inputStyle: LOCATION_INPUT_STYLE,
									selectStyle: LOCATION_SELECT_STYLE,
									onFocus: onLocationFocus,
									onBlur: onLocationBlur
								}), /* @__PURE__ */ jsxs("div", {
									className: "hc-field-wrap hc-mobile-field",
									children: [/* @__PURE__ */ jsx("label", {
										htmlFor: "patient-register-mobile",
										style: VISUALLY_HIDDEN,
										children: "Phone"
									}), /* @__PURE__ */ jsx(PhoneInputField, {
										inputId: "patient-register-mobile",
										inputName: "patientRegisterMobile",
										searchInputId: "patient-register-mobile-country-search",
										searchInputName: "patientRegisterMobileCountrySearch",
										value: registerForm.mobile,
										onChange: (ph) => setRegisterForm((p) => ({
											...p,
											mobile: ph
										})),
										onCountryChange: ({ code }) => {
											const name = isoToCountryName(code);
											if (!name) return;
											setRegisterForm((p) => p.country === name ? p : {
												...p,
												country: name,
												state: "",
												city: ""
											});
										},
										forceCountryCode: countryNameToIso(registerForm.country),
										defaultCountry: "IN",
										placeholder: "Phone",
										required: true,
										maxLength: 15,
										limitIndianNumber: true
									})]
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "hc-pw-wrapper",
								children: [
									/* @__PURE__ */ jsx("label", {
										htmlFor: "patient-register-password",
										style: VISUALLY_HIDDEN,
										children: "Password"
									}),
									/* @__PURE__ */ jsx("input", {
										"aria-invalid": formError && isRegister ? "true" : void 0,
										"aria-describedby": formError && isRegister ? "hc-register-error" : void 0,
										autoComplete: "new-password",
										id: "patient-register-password",
										name: "patientRegisterPassword",
										className: "hc-input",
										type: showPasswords.register ? "text" : "password",
										placeholder: "Example: MySecurePass@123!",
										value: registerForm.password,
										onChange: (e) => setRegisterForm((p) => ({
											...p,
											password: e.target.value
										})),
										required: true
									}),
									/* @__PURE__ */ jsx("button", {
										type: "button",
										className: "hc-pw-toggle",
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
								className: `hc-pw-requirements${registerPasswordError ? " hc-pw-requirements--error" : ""}`,
								children: registerPasswordError || PASSWORD_REQUIREMENTS
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "hc-consent-row",
								children: [
									/* @__PURE__ */ jsxs("label", {
										htmlFor: "patient-register-terms",
										className: "hc-terms hc-consent-terms",
										children: [/* @__PURE__ */ jsx("input", {
											id: "patient-register-terms",
											name: "patientRegisterTerms",
											type: "checkbox",
											checked: registerForm.terms,
											onChange: (e) => setRegisterForm((p) => ({
												...p,
												terms: e.target.checked
											})),
											required: true
										}), /* @__PURE__ */ jsx("a", {
											href: "/terms-of-service",
											target: "_blank",
											rel: "noreferrer",
											children: "Terms of Service"
										})]
									}),
									/* @__PURE__ */ jsxs("label", {
										htmlFor: "patient-register-privacy-consent",
										className: "hc-terms hc-consent-terms",
										children: [/* @__PURE__ */ jsx("input", {
											id: "patient-register-privacy-consent",
											name: "patientRegisterPrivacyConsent",
											type: "checkbox",
											checked: registerForm.privacyConsent,
											onChange: (e) => setRegisterForm((p) => ({
												...p,
												privacyConsent: e.target.checked
											})),
											required: true
										}), /* @__PURE__ */ jsx("a", {
											href: "/privacy-policy",
											target: "_blank",
											rel: "noreferrer",
											children: "Privacy Policy"
										})]
									}),
									/* @__PURE__ */ jsxs("label", {
										htmlFor: "patient-register-hipaa-consent",
										className: "hc-terms hc-consent-terms",
										children: [/* @__PURE__ */ jsx("input", {
											id: "patient-register-hipaa-consent",
											name: "patientRegisterHipaaConsent",
											type: "checkbox",
											checked: registerForm.hipaaConsent,
											onChange: (e) => setRegisterForm((p) => ({
												...p,
												hipaaConsent: e.target.checked
											})),
											required: true
										}), /* @__PURE__ */ jsx("a", {
											href: "/hipaa-notice-of-privacy-practices",
											target: "_blank",
											rel: "noreferrer",
											children: "HIPAA Consent"
										})]
									})
								]
							}),
							/* @__PURE__ */ jsx("button", {
								type: "submit",
								className: "hc-btn hc-btn--primary hc-btn--full",
								disabled: loading,
								children: loading ? "Sending OTP…" : "Create Account"
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "hc-mobile-switch",
								children: [/* @__PURE__ */ jsx("p", { children: "Already have an account?" }), /* @__PURE__ */ jsx("button", {
									type: "button",
									className: "hc-btn hc-btn--outline",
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
					className: "hc-form-box hc-form-box--login",
					children: /* @__PURE__ */ jsxs("form", {
						onSubmit: handleLoginSubmit,
						className: "hc-form hc-login-form",
						children: [
							/* @__PURE__ */ jsx(LoginHeading, {
								className: "hc-heading",
								children: "Welcome Back"
							}),
							/* @__PURE__ */ jsx("p", {
								className: "hc-form-subtitle",
								children: "Sign in to continue your healthcare journey"
							}),
							googleEnabled && /* @__PURE__ */ jsx("div", {
								className: "hc-social-links",
								children: /* @__PURE__ */ jsxs("button", {
									type: "button",
									className: "hc-google-btn",
									onClick: () => initiateGoogleLogin(),
									children: [/* @__PURE__ */ jsx(GoogleIcon, {}), " Continue with Google"]
								})
							}),
							formSuccess && /* @__PURE__ */ jsxs("div", {
								className: "hc-success-msg",
								children: [
									/* @__PURE__ */ jsx("span", { children: "✓" }),
									" ",
									formSuccess
								]
							}),
							formError && /* @__PURE__ */ jsx("p", {
								className: "hc-form-error",
								id: "hc-login-error",
								role: isRegister ? void 0 : "alert",
								children: formError
							}),
							googleEnabled && /* @__PURE__ */ jsx("span", {
								className: "hc-divider-text",
								children: "or use your email"
							}),
							/* @__PURE__ */ jsx("label", {
								htmlFor: "patient-login-email",
								style: VISUALLY_HIDDEN,
								children: "Email Address"
							}),
							/* @__PURE__ */ jsx("input", {
								"aria-invalid": formError && !isRegister ? "true" : void 0,
								"aria-describedby": formError && !isRegister ? "hc-login-error" : void 0,
								autoComplete: "email",
								id: "patient-login-email",
								name: "patientLoginEmail",
								className: "hc-input",
								type: "email",
								placeholder: "Email Address",
								value: loginForm.email,
								onChange: (e) => setLoginForm((p) => ({
									...p,
									email: e.target.value
								})),
								required: true
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "hc-pw-wrapper",
								children: [
									/* @__PURE__ */ jsx("label", {
										htmlFor: "patient-login-password",
										style: VISUALLY_HIDDEN,
										children: "Password"
									}),
									/* @__PURE__ */ jsx("input", {
										"aria-invalid": formError && !isRegister ? "true" : void 0,
										"aria-describedby": formError && !isRegister ? "hc-login-error" : void 0,
										autoComplete: "current-password",
										id: "patient-login-password",
										name: "patientLoginPassword",
										className: "hc-input",
										type: showPasswords.login ? "text" : "password",
										placeholder: "Password",
										value: loginForm.password,
										onChange: (e) => setLoginForm((p) => ({
											...p,
											password: e.target.value
										})),
										required: true
									}),
									/* @__PURE__ */ jsx("button", {
										type: "button",
										className: "hc-pw-toggle",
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
								className: "hc-forgot-link",
								onClick: () => {
									setView("forgot-email");
									clrErr();
								},
								children: "Forgot your password?"
							}),
							/* @__PURE__ */ jsx("button", {
								type: "submit",
								className: "hc-btn hc-btn--primary",
								disabled: loading,
								children: loading ? "Signing in…" : "Sign In"
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "hc-mobile-switch",
								children: [/* @__PURE__ */ jsx("p", { children: "Don't have an account?" }), /* @__PURE__ */ jsx("button", {
									type: "button",
									className: "hc-btn hc-btn--outline",
									onClick: () => {
										setIsRegister(true);
										clrErr();
									},
									children: "Sign Up"
								})]
							})
						]
					})
				}),
				/* @__PURE__ */ jsx("div", {
					className: "hc-panel-wrapper",
					children: /* @__PURE__ */ jsxs("div", {
						className: "hc-panel",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "hc-panel-content hc-panel-content--left",
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "hc-panel-badge",
									children: "👋"
								}),
								/* @__PURE__ */ jsx("h2", {
									className: "hc-panel-heading",
									children: "Welcome Back!"
								}),
								/* @__PURE__ */ jsx("p", {
									className: "hc-panel-text",
									children: "Stay connected — log in with your credentials and continue your healthcare experience."
								}),
								/* @__PURE__ */ jsx("button", {
									className: "hc-btn hc-btn--ghost",
									onClick: () => setIsRegister(false),
									children: "Sign In"
								})
							]
						}), /* @__PURE__ */ jsxs("div", {
							className: "hc-panel-content hc-panel-content--right",
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "hc-panel-badge",
									children: "🩺"
								}),
								/* @__PURE__ */ jsx("h2", {
									className: "hc-panel-heading",
									children: "Join Humancare Connect"
								}),
								/* @__PURE__ */ jsx("p", {
									className: "hc-panel-text",
									children: "Connect with top doctors, manage appointments, and take control of your health today."
								}),
								/* @__PURE__ */ jsx("button", {
									className: "hc-btn hc-btn--ghost",
									onClick: () => setIsRegister(true),
									children: "Sign Up"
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
export { AuthPage as default };
