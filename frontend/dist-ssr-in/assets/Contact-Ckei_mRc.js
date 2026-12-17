import { t as api } from "./api-Hy3yifFV.js";
import { u as SEO } from "../entry-server.js";
import { useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/Contact.jsx
function Contact() {
	const [form, setForm] = useState({
		name: "",
		email: "",
		phone: "",
		subject: "",
		message: ""
	});
	const [sent, setSent] = useState(false);
	const [errors, setErrors] = useState({});
	const [submitting, setSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState("");
	const validate = () => {
		const e = {};
		if (!form.name.trim()) e.name = "Name is required.";
		if (!form.email.trim()) e.email = "Email is required.";
		else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = "Enter a valid email.";
		if (!form.message.trim()) e.message = "Message is required.";
		return e;
	};
	const handleChange = (e) => {
		setForm((f) => ({
			...f,
			[e.target.name]: e.target.value
		}));
		if (errors[e.target.name]) setErrors((er) => ({
			...er,
			[e.target.name]: void 0
		}));
	};
	const handleSubmit = async (e) => {
		e.preventDefault();
		if (submitting) return;
		const e2 = validate();
		if (Object.keys(e2).length) {
			setErrors(e2);
			return;
		}
		setSubmitError("");
		setSubmitting(true);
		try {
			const { data } = await api.post("/api/contact", {
				name: form.name.trim(),
				email: form.email.trim(),
				phone: form.phone.trim(),
				subject: form.subject.trim(),
				message: form.message.trim()
			});
			if (data.success) setSent(true);
			else setSubmitError(data.message || "Failed to send your message. Please try again.");
		} catch (error) {
			setSubmitError(error.response?.data?.message || "Unable to send your message right now. Please try again shortly.");
		} finally {
			setSubmitting(false);
		}
	};
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(SEO, {}), /* @__PURE__ */ jsxs("div", {
		className: "contact-page",
		children: [/* @__PURE__ */ jsx("section", {
			className: "page-hero",
			children: /* @__PURE__ */ jsxs("div", {
				className: "page-hero__inner",
				children: [
					/* @__PURE__ */ jsx("p", {
						className: "page-hero__eyebrow",
						children: "Contact Us"
					}),
					/* @__PURE__ */ jsx("h1", {
						className: "page-hero__title",
						children: "Let’s Start a Conversation"
					}),
					/* @__PURE__ */ jsx("p", {
						className: "page-hero__desc",
						children: "Whether you need help accessing our telemedicine services, have questions about an online doctor appointment, or want to explore virtual healthcare solutions for your organization, the Humancare Connect team is here to help."
					})
				]
			})
		}), /* @__PURE__ */ jsx("div", {
			className: "page-body",
			children: /* @__PURE__ */ jsxs("div", {
				className: "contact-layout",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "contact-left",
					children: [
						/* @__PURE__ */ jsx("div", {
							className: "contact-detail contact-detail--note hc-card",
							children: /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", {
								className: "contact-detail__label",
								children: "Get in touch"
							}), /* @__PURE__ */ jsx("p", {
								className: "contact-detail__value contact-detail__value--note",
								children: "Use the form to send your message directly to the Humancare Connect team. We’ll respond as soon as possible."
							})] })
						}),
						/* @__PURE__ */ jsx("div", {
							className: "contact-detail contact-detail--note hc-card",
							children: /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", {
								className: "contact-detail__label",
								children: "Our team is available 24/7"
							}), /* @__PURE__ */ jsx("p", {
								className: "contact-detail__value contact-detail__value--note",
								children: "For any life-threatening emergencies, please contact local emergency services immediately."
							})] })
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "contact-detail contact-info-card hc-card",
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: "contact-info-row",
									children: [/* @__PURE__ */ jsx("span", {
										className: "contact-detail__icon",
										children: /* @__PURE__ */ jsxs("svg", {
											width: "18",
											height: "18",
											viewBox: "0 0 24 24",
											fill: "none",
											stroke: "currentColor",
											strokeWidth: "2",
											strokeLinecap: "round",
											strokeLinejoin: "round",
											children: [/* @__PURE__ */ jsx("path", { d: "M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" }), /* @__PURE__ */ jsx("circle", {
												cx: "12",
												cy: "10",
												r: "3"
											})]
										})
									}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", {
										className: "contact-detail__label",
										children: "Address"
									}), /* @__PURE__ */ jsxs("p", {
										className: "contact-detail__value",
										children: [
											"4 Peddlers Row, 1091 Newark,",
											/* @__PURE__ */ jsx("br", {}),
											"DE 19702, USA"
										]
									})] })]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "contact-info-row",
									children: [/* @__PURE__ */ jsx("span", {
										className: "contact-detail__icon",
										children: /* @__PURE__ */ jsx("svg", {
											width: "18",
											height: "18",
											viewBox: "0 0 24 24",
											fill: "none",
											stroke: "currentColor",
											strokeWidth: "2",
											strokeLinecap: "round",
											strokeLinejoin: "round",
											children: /* @__PURE__ */ jsx("path", { d: "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 16.92Z" })
										})
									}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", {
										className: "contact-detail__label",
										children: "Phone"
									}), /* @__PURE__ */ jsx("a", {
										href: "tel:+13023039993",
										className: "contact-detail__value",
										children: "+1 (302) 303-9993"
									})] })]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "contact-info-row",
									children: [/* @__PURE__ */ jsx("span", {
										className: "contact-detail__icon",
										children: /* @__PURE__ */ jsxs("svg", {
											width: "18",
											height: "18",
											viewBox: "0 0 24 24",
											fill: "none",
											stroke: "currentColor",
											strokeWidth: "2",
											strokeLinecap: "round",
											strokeLinejoin: "round",
											children: [/* @__PURE__ */ jsx("rect", {
												x: "2",
												y: "4",
												width: "20",
												height: "16",
												rx: "2"
											}), /* @__PURE__ */ jsx("path", { d: "m22 6-10 7L2 6" })]
										})
									}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", {
										className: "contact-detail__label",
										children: "Email"
									}), /* @__PURE__ */ jsx("a", {
										href: "mailto:support@humancareconnect.co",
										className: "contact-detail__value",
										children: "support@humancareconnect.co"
									})] })]
								})
							]
						})
					]
				}), /* @__PURE__ */ jsx("div", {
					className: "contact-right",
					children: sent ? /* @__PURE__ */ jsxs("div", {
						className: "contact-success hc-card",
						children: [
							/* @__PURE__ */ jsx("div", {
								className: "contact-success__icon",
								children: /* @__PURE__ */ jsxs("svg", {
									width: "28",
									height: "28",
									viewBox: "0 0 24 24",
									fill: "none",
									stroke: "currentColor",
									strokeWidth: "2",
									strokeLinecap: "round",
									strokeLinejoin: "round",
									children: [/* @__PURE__ */ jsx("path", { d: "M22 11.08V12a10 10 0 1 1-5.93-9.14" }), /* @__PURE__ */ jsx("polyline", { points: "22 4 12 14.01 9 11.01" })]
								})
							}),
							/* @__PURE__ */ jsx("h3", {
								className: "contact-success__heading",
								children: "Message received!"
							}),
							/* @__PURE__ */ jsx("p", {
								className: "contact-success__body",
								children: "Thank you for reaching out. Our team will get back to you within 2 business hours."
							}),
							/* @__PURE__ */ jsx("button", {
								className: "btn-outline",
								onClick: () => {
									setSent(false);
									setSubmitError("");
									setForm({
										name: "",
										email: "",
										phone: "",
										subject: "",
										message: ""
									});
								},
								children: "Send another message"
							})
						]
					}) : /* @__PURE__ */ jsxs("form", {
						className: "contact-form hc-card",
						onSubmit: handleSubmit,
						noValidate: true,
						children: [
							/* @__PURE__ */ jsx("h2", {
								className: "contact-form__heading",
								children: "Send us a message"
							}),
							/* @__PURE__ */ jsx("p", {
								className: "contact-form__sub",
								children: "Fill in the form and we'll be in touch shortly."
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "contact-form__row",
								children: [/* @__PURE__ */ jsxs("div", {
									className: "contact-field",
									children: [
										/* @__PURE__ */ jsxs("label", {
											className: "contact-field__label",
											htmlFor: "name",
											children: ["Full Name ", /* @__PURE__ */ jsx("span", {
												className: "contact-field__req",
												children: "*"
											})]
										}),
										/* @__PURE__ */ jsx("input", {
											"aria-invalid": errors.name ? "true" : void 0,
											"aria-describedby": errors.name ? "name-error" : void 0,
											autoComplete: "name",
											className: `contact-field__input${errors.name ? " contact-field__input--error" : ""}`,
											id: "name",
											name: "name",
											type: "text",
											placeholder: "Jane Smith",
											value: form.name,
											onChange: handleChange
										}),
										errors.name && /* @__PURE__ */ jsx("span", {
											className: "contact-field__error",
											id: "name-error",
											role: "alert",
											children: errors.name
										})
									]
								}), /* @__PURE__ */ jsxs("div", {
									className: "contact-field",
									children: [
										/* @__PURE__ */ jsxs("label", {
											className: "contact-field__label",
											htmlFor: "email",
											children: [
												"Email Address",
												" ",
												/* @__PURE__ */ jsx("span", {
													className: "contact-field__req",
													children: "*"
												})
											]
										}),
										/* @__PURE__ */ jsx("input", {
											"aria-invalid": errors.email ? "true" : void 0,
											"aria-describedby": errors.email ? "email-error" : void 0,
											autoComplete: "email",
											className: `contact-field__input${errors.email ? " contact-field__input--error" : ""}`,
											id: "email",
											name: "email",
											type: "email",
											placeholder: "jane@company.com",
											value: form.email,
											onChange: handleChange
										}),
										errors.email && /* @__PURE__ */ jsx("span", {
											className: "contact-field__error",
											id: "email-error",
											role: "alert",
											children: errors.email
										})
									]
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "contact-form__row",
								children: [/* @__PURE__ */ jsxs("div", {
									className: "contact-field",
									children: [/* @__PURE__ */ jsx("label", {
										className: "contact-field__label",
										htmlFor: "phone",
										children: "Phone Number"
									}), /* @__PURE__ */ jsx("input", {
										autoComplete: "tel",
										className: "contact-field__input",
										id: "phone",
										name: "phone",
										type: "tel",
										placeholder: "+1 (555) 000-0000",
										value: form.phone,
										onChange: handleChange
									})]
								}), /* @__PURE__ */ jsxs("div", {
									className: "contact-field",
									children: [/* @__PURE__ */ jsx("label", {
										className: "contact-field__label",
										htmlFor: "subject",
										children: "Subject"
									}), /* @__PURE__ */ jsx("input", {
										className: "contact-field__input",
										id: "subject",
										name: "subject",
										type: "text",
										placeholder: "How can we help?",
										value: form.subject,
										onChange: handleChange
									})]
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "contact-field",
								children: [
									/* @__PURE__ */ jsxs("label", {
										className: "contact-field__label",
										htmlFor: "message",
										children: ["Message ", /* @__PURE__ */ jsx("span", {
											className: "contact-field__req",
											children: "*"
										})]
									}),
									/* @__PURE__ */ jsx("textarea", {
										"aria-invalid": errors.message ? "true" : void 0,
										"aria-describedby": errors.message ? "message-error" : void 0,
										className: `contact-field__input contact-field__textarea${errors.message ? " contact-field__input--error" : ""}`,
										id: "message",
										name: "message",
										placeholder: "Tell us about your organisation and what you're looking for…",
										value: form.message,
										onChange: handleChange
									}),
									errors.message && /* @__PURE__ */ jsx("span", {
										className: "contact-field__error",
										id: "message-error",
										role: "alert",
										children: errors.message
									})
								]
							}),
							submitError && /* @__PURE__ */ jsx("span", {
								className: "contact-field__error",
								role: "alert",
								children: submitError
							}),
							/* @__PURE__ */ jsxs("button", {
								type: "submit",
								className: "btn-primary contact-form__submit",
								disabled: submitting,
								children: [submitting ? "Sending..." : "Send Message", /* @__PURE__ */ jsxs("svg", {
									width: "15",
									height: "15",
									viewBox: "0 0 24 24",
									fill: "none",
									stroke: "currentColor",
									strokeWidth: "2.5",
									strokeLinecap: "round",
									strokeLinejoin: "round",
									children: [/* @__PURE__ */ jsx("line", {
										x1: "5",
										y1: "12",
										x2: "19",
										y2: "12"
									}), /* @__PURE__ */ jsx("polyline", { points: "12 5 19 12 12 19" })]
								})]
							})
						]
					})
				})]
			})
		})]
	})] });
}
//#endregion
export { Contact as default };
