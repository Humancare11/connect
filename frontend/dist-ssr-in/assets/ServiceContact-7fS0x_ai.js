import { t as api } from "./api-Hy3yifFV.js";
import { p as useToast } from "../entry-server.js";
import { useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiCheckCircle, FiLock, FiMessageSquare } from "react-icons/fi";
//#region src/pages/NewServices/ServiceContact.jsx
var ConsultationForm = ({ s }) => {
	const toast = useToast();
	const [values, setValues] = useState({
		name: "",
		email: "",
		message: ""
	});
	const [submitted, setSubmitted] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const handleChange = (field) => (e) => setValues((v) => ({
		...v,
		[field]: e.target.value
	}));
	const handleSubmit = async (e) => {
		e.preventDefault();
		if (submitting) return;
		setSubmitting(true);
		try {
			const { data } = await api.post("/api/contact", {
				...values,
				subject: s?.serviceName || ""
			});
			if (data.success) {
				setSubmitted(true);
				setValues({
					name: "",
					email: "",
					message: ""
				});
			} else toast.error(data.message || "Failed to submit request.");
		} catch (error) {
			console.error(error);
			toast.error(error.response?.data?.message || "Unable to submit request.");
		} finally {
			setSubmitting(false);
		}
	};
	return /* @__PURE__ */ jsx("div", {
		className: "service-contact-card",
		style: { "--service-accent": s?.accentColor || "#2563EB" },
		children: submitted ? /* @__PURE__ */ jsxs("div", {
			style: {
				textAlign: "center",
				padding: "32px 8px"
			},
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "service-contact-icon-wrap service-contact-icon-wrap--success",
					children: /* @__PURE__ */ jsx(FiCheckCircle, { style: {
						fontSize: 24,
						color: s?.accentColor || "var(--service-accent)"
					} })
				}),
				/* @__PURE__ */ jsx("h3", {
					className: "service-contact-title",
					children: "Request received"
				}),
				/* @__PURE__ */ jsxs("p", {
					style: {
						color: "var(--service-text-body)",
						fontSize: 14,
						lineHeight: 1.6,
						marginBottom: 20
					},
					children: [
						"A member of our care team will reach out to",
						" ",
						values.email || "you",
						" shortly."
					]
				}),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: () => {
						setSubmitted(false);
						setValues({
							name: "",
							email: "",
							message: ""
						});
					},
					className: "service-contact-reset-btn",
					children: "Send another request"
				})
			]
		}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
			/* @__PURE__ */ jsx("div", {
				className: "service-contact-icon-wrap",
				children: /* @__PURE__ */ jsx(FiMessageSquare, { style: {
					fontSize: 20,
					color: s?.accentColor || "var(--service-accent)"
				} })
			}),
			/* @__PURE__ */ jsx("h3", {
				className: "service-contact-title",
				children: "Request a Consultation"
			}),
			/* @__PURE__ */ jsx("p", {
				className: "service-contact-desc",
				children: "Tell us a little about what you need, and a care coordinator will follow up within one business day."
			}),
			/* @__PURE__ */ jsxs("form", {
				onSubmit: handleSubmit,
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "service-form-group",
						children: [/* @__PURE__ */ jsx("label", {
							htmlFor: "consult-name",
							className: "service-form-label",
							children: "Full name"
						}), /* @__PURE__ */ jsx("input", {
							id: "consult-name",
							type: "text",
							required: true,
							placeholder: "Jordan Lee",
							value: values.name,
							onChange: handleChange("name"),
							className: "service-form-input"
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "service-form-group",
						children: [/* @__PURE__ */ jsx("label", {
							htmlFor: "consult-email",
							className: "service-form-label",
							children: "Email address"
						}), /* @__PURE__ */ jsx("input", {
							id: "consult-email",
							type: "email",
							required: true,
							placeholder: "jordan@email.com",
							value: values.email,
							onChange: handleChange("email"),
							className: "service-form-input"
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "service-form-group service-form-group--textarea",
						children: [/* @__PURE__ */ jsx("label", {
							htmlFor: "consult-message",
							className: "service-form-label",
							children: "What can we help with?"
						}), /* @__PURE__ */ jsx("textarea", {
							id: "consult-message",
							rows: 4,
							required: true,
							placeholder: "Briefly describe your symptoms...",
							value: values.message,
							onChange: handleChange("message"),
							className: "service-form-textarea"
						})]
					}),
					/* @__PURE__ */ jsx("button", {
						type: "submit",
						disabled: submitting,
						"aria-busy": submitting,
						className: "service-btn service-btn--primary service-btn--full",
						children: submitting ? "Submitting..." : "Submit Request"
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "service-form-privacy",
						children: [/* @__PURE__ */ jsx(FiLock, { className: "service-form-privacy__icon" }), "Your information is encrypted and never shared without consent."]
					})
				]
			})
		] })
	});
};
function ServiceContact({ s }) {
	return /* @__PURE__ */ jsx("section", { children: /* @__PURE__ */ jsx(ConsultationForm, { s }) });
}
//#endregion
export { ServiceContact as t };
