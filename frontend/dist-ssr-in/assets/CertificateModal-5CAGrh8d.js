import { t as api } from "./api-Hy3yifFV.js";
import { t as useModalA11y } from "./useModalA11y-Cd-5sCeX.js";
import { t as useDoctorSignature } from "./useDoctorSignature-Bv4EgTFe.js";
import { t as SignDocumentOption } from "./SignDocumentOption-BWVXuknf.js";
/* empty css                        */
import { i as formatShortDate } from "./prescriptionForm-Cvu_6znq.js";
import { useEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { createPortal } from "react-dom";
//#region src/components/CertificateModal.jsx
var EMPTY_CERT = {
	diagnosis: "",
	recommendation: "",
	restFromDate: "",
	restToDate: "",
	notes: ""
};
function CertificateModal({ patient, appointments, onClose, onSaved }) {
	const certDialogRef = useRef(null);
	useModalA11y(certDialogRef, true, onClose);
	useEffect(() => {
		const prev = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			document.body.style.overflow = prev;
		};
	}, []);
	const [form, setForm] = useState({
		...EMPTY_CERT,
		appointmentId: appointments[0]?._id || ""
	});
	const signature = useDoctorSignature();
	const [sign, setSign] = useState(false);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	const setField = (k, v) => setForm((p) => ({
		...p,
		[k]: v
	}));
	const submit = async (e) => {
		e.preventDefault();
		if (!form.diagnosis.trim()) {
			setError("Diagnosis is required.");
			return;
		}
		if (!form.appointmentId) {
			setError("Select an appointment.");
			return;
		}
		if (signature.blocked) {
			setError("Add your signature to issue this certificate.");
			return;
		}
		setSaving(true);
		setError("");
		try {
			await api.post("/api/medical/certificates", {
				...form,
				patientId: patient._id,
				sign: signature.required ? true : sign
			});
			onSaved("certificate");
		} catch (err) {
			if (err.response?.data?.code === "SIGNATURE_REQUIRED") {
				setSign(false);
				signature.refresh();
			}
			setError(err.response?.data?.msg || "Failed to issue certificate.");
			setSaving(false);
		}
	};
	return createPortal(/* @__PURE__ */ jsx("div", {
		className: "dp-modal-overlay dp-modal-overlay--fit",
		"data-lenis-prevent": true,
		onClick: onClose,
		children: /* @__PURE__ */ jsxs("div", {
			ref: certDialogRef,
			role: "dialog",
			"aria-modal": "true",
			"aria-label": "Medical certificate",
			className: "dp-modal",
			onClick: (e) => e.stopPropagation(),
			children: [/* @__PURE__ */ jsxs("div", {
				className: "dp-modal-header",
				children: [
					/* @__PURE__ */ jsx("h2", { children: "Medical Certificate" }),
					/* @__PURE__ */ jsxs("span", {
						className: "dp-modal-patient",
						children: ["for ", patient.name]
					}),
					/* @__PURE__ */ jsx("button", {
						className: "dp-modal-close",
						onClick: onClose,
						children: "✕"
					})
				]
			}), /* @__PURE__ */ jsxs("form", {
				className: "dp-modal-form",
				onSubmit: submit,
				children: [/* @__PURE__ */ jsxs("div", {
					className: "dp-modal-body",
					children: [
						error && /* @__PURE__ */ jsx("div", {
							className: "dp-modal-error",
							children: error
						}),
						/* @__PURE__ */ jsx("label", {
							className: "dp-label",
							children: "Appointment"
						}),
						/* @__PURE__ */ jsx("select", {
							className: "dp-input",
							value: form.appointmentId,
							onChange: (e) => setField("appointmentId", e.target.value),
							children: appointments.map((a) => /* @__PURE__ */ jsxs("option", {
								value: a._id,
								children: [
									formatShortDate(a.date),
									" — ",
									a.time,
									" (",
									a.status,
									")"
								]
							}, a._id))
						}),
						/* @__PURE__ */ jsx("label", {
							className: "dp-label",
							children: "Diagnosis *"
						}),
						/* @__PURE__ */ jsx("input", {
							className: "dp-input",
							value: form.diagnosis,
							onChange: (e) => setField("diagnosis", e.target.value),
							placeholder: "Diagnosis / condition"
						}),
						/* @__PURE__ */ jsx("label", {
							className: "dp-label",
							children: "Recommendation"
						}),
						/* @__PURE__ */ jsx("input", {
							className: "dp-input",
							value: form.recommendation,
							onChange: (e) => setField("recommendation", e.target.value),
							placeholder: "e.g. Bed rest recommended"
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "dp-date-row",
							children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("label", {
								className: "dp-label",
								children: "Rest From"
							}), /* @__PURE__ */ jsx("input", {
								className: "dp-input",
								type: "date",
								value: form.restFromDate,
								onChange: (e) => setField("restFromDate", e.target.value)
							})] }), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("label", {
								className: "dp-label",
								children: "Rest To"
							}), /* @__PURE__ */ jsx("input", {
								className: "dp-input",
								type: "date",
								value: form.restToDate,
								onChange: (e) => setField("restToDate", e.target.value)
							})] })]
						}),
						/* @__PURE__ */ jsx("label", {
							className: "dp-label",
							children: "Additional Notes"
						}),
						/* @__PURE__ */ jsx("textarea", {
							className: "dp-input dp-textarea",
							value: form.notes,
							onChange: (e) => setField("notes", e.target.value),
							placeholder: "Any additional remarks...",
							rows: 3
						}),
						/* @__PURE__ */ jsx(SignDocumentOption, {
							sig: signature,
							sign,
							onSignChange: setSign,
							noun: "certificate"
						})
					]
				}), /* @__PURE__ */ jsxs("div", {
					className: "dp-modal-footer",
					children: [/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "dp-btn dp-btn--ghost",
						onClick: onClose,
						children: "Cancel"
					}), /* @__PURE__ */ jsx("button", {
						type: "submit",
						className: "dp-btn dp-btn--primary",
						disabled: saving || signature.blocked,
						children: saving ? "Saving…" : "Issue Certificate"
					})]
				})]
			})]
		})
	}), document.body);
}
//#endregion
export { CertificateModal as t };
