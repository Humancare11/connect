import { t as api } from "./api-Hy3yifFV.js";
import { t as useDoctorSignature } from "./useDoctorSignature-Bv4EgTFe.js";
import { t as SignDocumentOption } from "./SignDocumentOption-BWVXuknf.js";
/* empty css                        */
import { i as formatShortDate, n as EMPTY_RX, r as buildFrequencyText, t as EMPTY_MEDICINE } from "./prescriptionForm-Cvu_6znq.js";
import { t as ConsultationNotesPanel } from "./ConsultationNotesPanel-B7Bv2ggV.js";
import { useNavigate, useParams } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/doctors/WritePrescription.jsx
function WritePrescription() {
	const { patientId: routePatientId, appointmentId: routeAppointmentId } = useParams();
	const fromAppointment = Boolean(routeAppointmentId);
	const backPath = fromAppointment ? "/doctor-dashboard/appointments" : "/doctor-dashboard/patients";
	const navigate = useNavigate();
	const [loading, setLoading] = useState(true);
	const [loadError, setLoadError] = useState("");
	const [patient, setPatient] = useState(null);
	const [appointments, setAppointments] = useState([]);
	const [form, setForm] = useState({
		...EMPTY_RX,
		appointmentId: ""
	});
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	const [saved, setSaved] = useState(false);
	const [savedNote, setSavedNote] = useState("");
	const signature = useDoctorSignature();
	const [sign, setSign] = useState(false);
	const loadPatientData = useCallback(async () => {
		setLoading(true);
		setLoadError("");
		try {
			if (routeAppointmentId) {
				const { data: appt } = await api.get(`/api/appointments/doctor/${routeAppointmentId}`);
				const status = String(appt?.status || "").toLowerCase();
				if (["assigned", "confirmed"].includes(status)) {
					setPatient(appt.patientId || null);
					setAppointments([appt]);
					setForm((prev) => ({
						...prev,
						appointmentId: appt._id
					}));
				} else {
					setPatient(appt?.patientId || null);
					setAppointments([]);
				}
				return;
			}
			const { data } = await api.get(`/api/medical/patients/${routePatientId}/history`);
			const allAppointments = Array.isArray(data?.appointments) ? data.appointments : [];
			const completed = allAppointments.filter((a) => ["complete", "completed"].includes(a.status?.toLowerCase()));
			setPatient(allAppointments[0]?.patientId || null);
			setAppointments(completed);
			setForm((prev) => ({
				...prev,
				appointmentId: completed[0]?._id || ""
			}));
		} catch (err) {
			setLoadError(err.response?.data?.msg || "Failed to load patient details.");
		} finally {
			setLoading(false);
		}
	}, [routePatientId, routeAppointmentId]);
	useEffect(() => {
		loadPatientData();
	}, [loadPatientData]);
	const setField = (k, v) => setForm((p) => ({
		...p,
		[k]: v
	}));
	const setMed = (i, k, v) => setForm((p) => {
		const meds = [...p.medicines];
		const updated = {
			...meds[i],
			[k]: v
		};
		if ([
			"timeMorning",
			"timeAfternoon",
			"timeNight",
			"foodTiming"
		].includes(k)) updated.frequency = buildFrequencyText(updated);
		meds[i] = updated;
		return {
			...p,
			medicines: meds
		};
	});
	const addMed = () => setForm((p) => ({
		...p,
		medicines: [...p.medicines, { ...EMPTY_MEDICINE }]
	}));
	const removeMed = (i) => setForm((p) => ({
		...p,
		medicines: p.medicines.filter((_, idx) => idx !== i)
	}));
	const goBack = () => navigate(backPath);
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
			setError("Add your signature to issue this prescription.");
			return;
		}
		setSaving(true);
		setError("");
		try {
			const { data } = await api.post("/api/medical/prescriptions", {
				...form,
				patientId: patient?._id,
				sign: signature.required ? true : sign,
				...fromAppointment ? { completeOnSave: true } : {}
			});
			setSavedNote(data?.appointmentCompleted ? " The appointment was marked as complete." : data?.completionFailed ? " The appointment could not be marked complete — please use Complete on the appointment." : "");
			setSaved(true);
			setTimeout(goBack, 1500);
		} catch (err) {
			if (err.response?.data?.code === "SIGNATURE_REQUIRED") {
				setSign(false);
				signature.refresh();
			}
			setError(err.response?.data?.msg || "Failed to save prescription.");
			setSaving(false);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "wp-page",
		children: [/* @__PURE__ */ jsx("div", {
			className: "wp-topbar",
			children: /* @__PURE__ */ jsx("button", {
				type: "button",
				className: "wp-back-btn",
				onClick: goBack,
				children: fromAppointment ? "← Back to Appointments" : "← Back to My Patients"
			})
		}), loading ? /* @__PURE__ */ jsxs("div", {
			className: "dp-loading",
			children: [/* @__PURE__ */ jsx("div", { className: "dp-spinner" }), /* @__PURE__ */ jsx("p", { children: "Loading patient details…" })]
		}) : loadError ? /* @__PURE__ */ jsx("div", {
			className: "dp-modal-error",
			children: loadError
		}) : !patient || appointments.length === 0 ? /* @__PURE__ */ jsxs("div", {
			className: "dp-empty-state",
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "dp-empty-icon",
					children: "💊"
				}),
				/* @__PURE__ */ jsx("h3", { children: fromAppointment ? "Prescription unavailable" : "No completed consultations" }),
				/* @__PURE__ */ jsx("p", { children: fromAppointment ? "A prescription can only be written here for an assigned or confirmed appointment." : "A prescription can only be written after a completed video consultation with this patient." })
			]
		}) : /* @__PURE__ */ jsxs("div", {
			className: "wp-grid",
			children: [/* @__PURE__ */ jsxs("section", {
				className: "wp-form-col",
				children: [
					/* @__PURE__ */ jsxs("header", {
						className: "wp-form-header",
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "dp-eyebrow",
								children: "Write Prescription"
							}),
							/* @__PURE__ */ jsx("h1", {
								className: "dp-title",
								children: patient.name
							}),
							/* @__PURE__ */ jsx("p", {
								className: "dp-sub",
								children: patient.email
							})
						]
					}),
					saved && /* @__PURE__ */ jsxs("div", {
						className: "wp-alert wp-alert--success",
						children: [
							"Prescription saved!",
							savedNote,
							" Returning to ",
							fromAppointment ? "Appointments" : "My Patients",
							"…"
						]
					}),
					error && /* @__PURE__ */ jsx("div", {
						className: "dp-modal-error",
						children: error
					}),
					/* @__PURE__ */ jsxs("form", {
						className: "wp-form",
						onSubmit: submit,
						children: [
							/* @__PURE__ */ jsx("label", {
								className: "dp-label",
								children: "Appointment"
							}),
							/* @__PURE__ */ jsx("select", {
								className: "dp-input",
								value: form.appointmentId,
								onChange: (e) => setField("appointmentId", e.target.value),
								disabled: saving || saved,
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
								placeholder: "e.g. Acute viral pharyngitis",
								disabled: saving || saved
							}),
							/* @__PURE__ */ jsx("label", {
								className: "dp-label",
								children: "Medicines"
							}),
							form.medicines.map((med, i) => /* @__PURE__ */ jsxs("div", {
								className: "dp-med-card",
								children: [
									/* @__PURE__ */ jsxs("div", {
										className: "dp-med-row",
										children: [
											/* @__PURE__ */ jsx("input", {
												className: "dp-input dp-med-name",
												value: med.name,
												onChange: (e) => setMed(i, "name", e.target.value),
												placeholder: "Medicine name",
												disabled: saving || saved
											}),
											/* @__PURE__ */ jsx("input", {
												className: "dp-input dp-med-sm",
												value: med.dosage,
												onChange: (e) => setMed(i, "dosage", e.target.value),
												placeholder: "Dosage e.g. 500mg",
												disabled: saving || saved
											}),
											/* @__PURE__ */ jsx("input", {
												className: "dp-input dp-med-sm",
												value: med.duration,
												onChange: (e) => setMed(i, "duration", e.target.value),
												placeholder: "Duration e.g. 5 days",
												disabled: saving || saved
											}),
											/* @__PURE__ */ jsx("button", {
												type: "button",
												className: "dp-med-remove",
												onClick: () => removeMed(i),
												title: "Remove",
												disabled: saving || saved,
												children: "✕"
											})
										]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "dp-timing-row",
										children: [
											/* @__PURE__ */ jsxs("div", {
												className: "dp-timing-slot",
												children: [/* @__PURE__ */ jsx("span", {
													className: "dp-timing-label",
													children: "🌅 Morning"
												}), /* @__PURE__ */ jsx("input", {
													type: "text",
													className: "dp-input dp-timing-select",
													value: med.timeMorning,
													onChange: (e) => setMed(i, "timeMorning", e.target.value),
													placeholder: "0",
													disabled: saving || saved
												})]
											}),
											/* @__PURE__ */ jsxs("div", {
												className: "dp-timing-slot",
												children: [/* @__PURE__ */ jsx("span", {
													className: "dp-timing-label",
													children: "🌤 Afternoon"
												}), /* @__PURE__ */ jsx("input", {
													type: "text",
													className: "dp-input dp-timing-select",
													value: med.timeAfternoon,
													onChange: (e) => setMed(i, "timeAfternoon", e.target.value),
													placeholder: "0",
													disabled: saving || saved
												})]
											}),
											/* @__PURE__ */ jsxs("div", {
												className: "dp-timing-slot",
												children: [/* @__PURE__ */ jsx("span", {
													className: "dp-timing-label",
													children: "🌙 Night"
												}), /* @__PURE__ */ jsx("input", {
													type: "text",
													className: "dp-input dp-timing-select",
													value: med.timeNight,
													onChange: (e) => setMed(i, "timeNight", e.target.value),
													placeholder: "0",
													disabled: saving || saved
												})]
											}),
											/* @__PURE__ */ jsxs("div", {
												className: "dp-timing-slot dp-timing-slot--food",
												children: [/* @__PURE__ */ jsx("span", {
													className: "dp-timing-label",
													children: "🍽 Food"
												}), /* @__PURE__ */ jsxs("select", {
													className: "dp-input dp-timing-select",
													value: med.foodTiming,
													onChange: (e) => setMed(i, "foodTiming", e.target.value),
													disabled: saving || saved,
													children: [/* @__PURE__ */ jsx("option", {
														value: "Before Food",
														children: "Before Food"
													}), /* @__PURE__ */ jsx("option", {
														value: "After Food",
														children: "After Food"
													})]
												})]
											})
										]
									}),
									med.frequency && /* @__PURE__ */ jsxs("div", {
										className: "dp-timing-preview",
										children: ["📋 ", med.frequency]
									})
								]
							}, i)),
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "dp-add-med-btn",
								onClick: addMed,
								disabled: saving || saved,
								children: "+ Add Medicine"
							}),
							/* @__PURE__ */ jsx("label", {
								className: "dp-label",
								children: "Instructions"
							}),
							/* @__PURE__ */ jsx("textarea", {
								className: "dp-input dp-textarea",
								value: form.instructions,
								onChange: (e) => setField("instructions", e.target.value),
								placeholder: "Special instructions, diet, rest...",
								rows: 3,
								disabled: saving || saved
							}),
							/* @__PURE__ */ jsx("label", {
								className: "dp-label",
								children: "Follow-up Date"
							}),
							/* @__PURE__ */ jsx("input", {
								className: "dp-input",
								type: "date",
								value: form.followUpDate,
								onChange: (e) => setField("followUpDate", e.target.value),
								disabled: saving || saved
							}),
							/* @__PURE__ */ jsx(SignDocumentOption, {
								sig: signature,
								sign,
								onSignChange: setSign,
								noun: "prescription"
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "wp-form-footer",
								children: [/* @__PURE__ */ jsx("button", {
									type: "button",
									className: "dp-btn dp-btn--ghost",
									onClick: goBack,
									disabled: saving,
									children: "Cancel"
								}), /* @__PURE__ */ jsx("button", {
									type: "submit",
									className: "dp-btn dp-btn--primary",
									disabled: saving || saved || signature.blocked,
									children: saving ? "Saving…" : "Save Prescription"
								})]
							})
						]
					})
				]
			}), /* @__PURE__ */ jsx("aside", {
				className: "wp-notes-col",
				children: /* @__PURE__ */ jsxs("div", {
					className: "wp-notes-sticky",
					children: [/* @__PURE__ */ jsx("h2", {
						className: "wp-notes-title",
						children: "📝 Consultation Notes"
					}), /* @__PURE__ */ jsx(ConsultationNotesPanel, { patientId: patient._id })]
				})
			})]
		})]
	});
}
//#endregion
export { WritePrescription as default };
