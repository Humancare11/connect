import { t as api } from "./api-Hy3yifFV.js";
import { t as useModalA11y } from "./useModalA11y-Cd-5sCeX.js";
/* empty css                        */
/* empty css                   */
import { i as formatShortDate } from "./prescriptionForm-Cvu_6znq.js";
import { t as CertificateModal } from "./CertificateModal-5CAGrh8d.js";
import { t as ConsultationNotesPanel } from "./ConsultationNotesPanel-B7Bv2ggV.js";
import { useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/doctors/DoctorPatients.jsx
function Avatar({ name, size = 40 }) {
	const colors = [
		"#19c9a3",
		"#3b82f6",
		"#f59e0b",
		"#8b5cf6",
		"#ec4899"
	];
	const color = colors[(name?.charCodeAt(0) || 0) % colors.length];
	return /* @__PURE__ */ jsx("div", {
		className: "dp-avatar",
		style: {
			width: size,
			height: size,
			background: `${color}22`,
			color,
			fontSize: size * .4
		},
		children: name?.charAt(0).toUpperCase() || "?"
	});
}
function ConsultationNotesModal({ patient, onClose }) {
	const notesDialogRef = useRef(null);
	useModalA11y(notesDialogRef, true, onClose);
	return /* @__PURE__ */ jsx("div", {
		className: "dp-modal-overlay",
		"data-lenis-prevent": true,
		onClick: onClose,
		role: "dialog",
		"aria-modal": "true",
		"aria-label": `Consultation notes for ${patient.name}`,
		children: /* @__PURE__ */ jsxs("div", {
			ref: notesDialogRef,
			className: "dp-modal dp-notes-modal",
			onClick: (e) => e.stopPropagation(),
			children: [/* @__PURE__ */ jsxs("div", {
				className: "dp-modal-header",
				children: [
					/* @__PURE__ */ jsx("h2", { children: "Consultation Notes" }),
					/* @__PURE__ */ jsxs("span", {
						className: "dp-modal-patient",
						children: ["for ", patient.name]
					}),
					/* @__PURE__ */ jsx("button", {
						className: "dp-modal-close",
						onClick: onClose,
						type: "button",
						children: "✕"
					})
				]
			}), /* @__PURE__ */ jsx("div", {
				className: "dp-modal-body",
				children: /* @__PURE__ */ jsx(ConsultationNotesPanel, { patientId: patient._id })
			})]
		})
	});
}
function PatientPanel({ entry, onClose }) {
	const panelDialogRef = useRef(null);
	useModalA11y(panelDialogRef, true, onClose);
	useEffect(() => {
		const prev = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			document.body.style.overflow = prev;
		};
	}, []);
	const { patient } = entry;
	const navigate = useNavigate();
	const [history, setHistory] = useState(null);
	const [loading, setLoading] = useState(true);
	const [certModalOpen, setCertModalOpen] = useState(false);
	const [notesOpen, setNotesOpen] = useState(false);
	const [toast, setToast] = useState("");
	const [visitNotes, setVisitNotes] = useState([]);
	useEffect(() => {
		api.get(`/api/consultation-reports/doctor/patient/${patient._id}`, { authRole: "doctor" }).then((r) => setVisitNotes(Array.isArray(r.data?.reports) ? r.data.reports : [])).catch(() => setVisitNotes([]));
	}, [patient._id]);
	useEffect(() => {
		api.get(`/api/medical/patients/${patient._id}/history`).then((r) => {
			setHistory(r.data);
		}).catch(() => setHistory({
			appointments: [],
			prescriptions: [],
			certificates: []
		})).finally(() => setLoading(false));
	}, [patient._id]);
	const handleCertSaved = () => {
		setCertModalOpen(false);
		setToast("Certificate issued!");
		setTimeout(() => setToast(""), 3e3);
		setLoading(true);
		api.get(`/api/medical/patients/${patient._id}/history`).then((r) => setHistory(r.data)).finally(() => setLoading(false));
	};
	const completedAppts = history?.appointments?.filter((a) => ["complete", "completed"].includes(a.status?.toLowerCase())) || [];
	return /* @__PURE__ */ jsxs("div", {
		className: "dp-panel-overlay",
		"data-lenis-prevent": true,
		onClick: onClose,
		children: [
			/* @__PURE__ */ jsxs("div", {
				ref: panelDialogRef,
				role: "dialog",
				"aria-modal": "true",
				"aria-label": `Patient details for ${patient.name}`,
				className: "dp-panel",
				onClick: (e) => e.stopPropagation(),
				children: [
					toast && /* @__PURE__ */ jsx("div", {
						className: "dp-toast",
						children: toast
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dp-panel-header",
						children: [
							/* @__PURE__ */ jsx(Avatar, {
								name: patient.name,
								size: 48
							}),
							/* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsx("h2", {
								className: "dp-panel-name",
								children: patient.name
							}) }),
							/* @__PURE__ */ jsx("button", {
								className: "dp-modal-close",
								onClick: onClose,
								children: "✕"
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dp-panel-actions",
						children: [
							/* @__PURE__ */ jsx("button", {
								className: "dp-btn dp-btn--primary",
								onClick: () => navigate(`/doctor-dashboard/patients/${patient._id}/prescription`),
								disabled: completedAppts.length === 0,
								children: "💊 Write Prescription"
							}),
							/* @__PURE__ */ jsx("button", {
								className: "dp-btn dp-btn--secondary",
								onClick: () => setCertModalOpen(true),
								disabled: completedAppts.length === 0,
								children: "📄 Issue Certificate"
							}),
							/* @__PURE__ */ jsx("button", {
								className: "dp-btn dp-btn--ghost",
								onClick: () => setNotesOpen(true),
								type: "button",
								title: "View consultation notes for this patient",
								children: "📝 View Notes"
							}),
							completedAppts.length === 0 && /* @__PURE__ */ jsx("span", {
								className: "dp-panel-note",
								children: "Complete a consultation first to issue documents."
							})
						]
					}),
					loading ? /* @__PURE__ */ jsx("div", {
						className: "dp-panel-loading",
						children: /* @__PURE__ */ jsx("div", { className: "dp-spinner" })
					}) : /* @__PURE__ */ jsxs("div", {
						className: "dp-panel-tabs",
						children: [
							/* @__PURE__ */ jsxs("section", { children: [/* @__PURE__ */ jsxs("h3", {
								className: "dp-section-title",
								children: [
									"Appointments (",
									history.appointments.length,
									")"
								]
							}), history.appointments.length === 0 ? /* @__PURE__ */ jsx("p", {
								className: "dp-empty",
								children: "No appointments yet."
							}) : /* @__PURE__ */ jsx("div", {
								className: "dp-appt-list",
								children: history.appointments.map((a) => /* @__PURE__ */ jsxs("div", {
									className: "dp-appt-item",
									children: [
										/* @__PURE__ */ jsx("span", { className: `dp-status-dot dp-status-dot--${a.status}` }),
										/* @__PURE__ */ jsx("span", {
											className: "dp-appt-date",
											children: formatShortDate(a.date)
										}),
										/* @__PURE__ */ jsx("span", {
											className: "dp-appt-time",
											children: a.time
										}),
										/* @__PURE__ */ jsx("span", {
											className: "dp-appt-problem",
											children: a.problem || "—"
										}),
										/* @__PURE__ */ jsx("span", {
											className: `dp-badge dp-badge--${a.status}`,
											children: a.status
										})
									]
								}, a._id))
							})] }),
							/* @__PURE__ */ jsxs("section", { children: [/* @__PURE__ */ jsxs("h3", {
								className: "dp-section-title",
								children: [
									"Visit Notes (",
									visitNotes.length,
									")"
								]
							}), visitNotes.length === 0 ? /* @__PURE__ */ jsx("p", {
								className: "dp-empty",
								children: "No Visit Notes signed yet."
							}) : visitNotes.map((vn) => /* @__PURE__ */ jsxs("div", {
								className: "dp-record-card dp-record-card--cert",
								children: [
									/* @__PURE__ */ jsxs("div", {
										className: "dp-record-header",
										children: [
											/* @__PURE__ */ jsx("span", {
												className: "dp-record-icon",
												children: "📋"
											}),
											/* @__PURE__ */ jsxs("span", {
												className: "dp-record-title",
												children: [
													formatShortDate(vn.consultation?.date || vn.signedAt),
													" · ",
													vn.reportNumber,
													vn.amendments?.length > 0 && /* @__PURE__ */ jsx("span", {
														className: "vn-tag vn-tag--warn",
														children: "Amended"
													})
												]
											}),
											/* @__PURE__ */ jsxs("span", {
												className: "dp-record-date",
												children: ["Signed: ", formatShortDate(vn.signedAt)]
											}),
											/* @__PURE__ */ jsx("button", {
												className: "dp-slip-btn",
												onClick: () => navigate(`/doctor-dashboard/visit-notes/report/${vn._id}`),
												title: "View Visit Note",
												children: "View"
											})
										]
									}),
									vn.symptoms && /* @__PURE__ */ jsxs("p", {
										className: "dp-record-note",
										children: ["🩺 ", vn.symptoms]
									}),
									vn.amendments?.length > 0 && /* @__PURE__ */ jsxs("p", {
										className: "dp-record-note",
										children: [
											"✏️ ",
											vn.amendments.length,
											" amendment(s)"
										]
									})
								]
							}, vn._id))] }),
							/* @__PURE__ */ jsxs("section", { children: [/* @__PURE__ */ jsxs("h3", {
								className: "dp-section-title",
								children: [
									"Prescriptions (",
									history.prescriptions.length,
									")"
								]
							}), history.prescriptions.length === 0 ? /* @__PURE__ */ jsx("p", {
								className: "dp-empty",
								children: "No prescriptions issued."
							}) : history.prescriptions.map((rx) => /* @__PURE__ */ jsxs("div", {
								className: "dp-record-card dp-record-card--rx",
								children: [
									/* @__PURE__ */ jsxs("div", {
										className: "dp-record-header",
										children: [
											/* @__PURE__ */ jsx("span", {
												className: "dp-record-icon",
												children: "💊"
											}),
											/* @__PURE__ */ jsx("span", {
												className: "dp-record-title",
												children: rx.diagnosis
											}),
											/* @__PURE__ */ jsx("span", {
												className: "dp-record-date",
												children: formatShortDate(rx.createdAt)
											}),
											/* @__PURE__ */ jsx("button", {
												className: "dp-slip-btn",
												onClick: () => navigate(`/doctor-dashboard/patients/${patient._id}/prescriptions/${rx._id}`, { state: {
													rx,
													patient,
													doctorEnrollment: history?.doctorEnrollment
												} }),
												title: "View & Download Prescription",
												children: "⬇ View Slip"
											})
										]
									}),
									rx.medicines?.length > 0 && /* @__PURE__ */ jsx("ul", {
										className: "dp-med-list",
										children: rx.medicines.map((m, i) => /* @__PURE__ */ jsxs("li", { children: [
											/* @__PURE__ */ jsx("strong", { children: m.name }),
											m.dosage ? ` — ${m.dosage}` : "",
											m.frequency ? `, ${m.frequency}` : "",
											m.duration ? ` for ${m.duration}` : ""
										] }, i))
									}),
									rx.instructions && /* @__PURE__ */ jsxs("p", {
										className: "dp-record-note",
										children: ["📋 ", rx.instructions]
									}),
									rx.followUpDate && /* @__PURE__ */ jsxs("p", {
										className: "dp-record-note",
										children: ["🔁 Follow-up: ", formatShortDate(rx.followUpDate)]
									})
								]
							}, rx._id))] }),
							/* @__PURE__ */ jsxs("section", { children: [/* @__PURE__ */ jsxs("h3", {
								className: "dp-section-title",
								children: [
									"Medical Certificates (",
									history.certificates.length,
									")"
								]
							}), history.certificates.length === 0 ? /* @__PURE__ */ jsx("p", {
								className: "dp-empty",
								children: "No certificates issued."
							}) : history.certificates.map((cert) => /* @__PURE__ */ jsxs("div", {
								className: "dp-record-card dp-record-card--cert",
								children: [
									/* @__PURE__ */ jsxs("div", {
										className: "dp-record-header",
										children: [
											/* @__PURE__ */ jsx("span", {
												className: "dp-record-icon",
												children: "📄"
											}),
											/* @__PURE__ */ jsx("span", {
												className: "dp-record-title",
												children: cert.diagnosis
											}),
											/* @__PURE__ */ jsxs("span", {
												className: "dp-record-date",
												children: ["Issued: ", formatShortDate(cert.issuedDate)]
											}),
											/* @__PURE__ */ jsx("button", {
												className: "dp-slip-btn",
												onClick: () => navigate(`/doctor-dashboard/patients/${patient._id}/certificates/${cert._id}`, { state: {
													cert,
													patient,
													doctorEnrollment: history?.doctorEnrollment
												} }),
												title: "View & Download Certificate",
												children: "⬇ View Cert"
											})
										]
									}),
									cert.recommendation && /* @__PURE__ */ jsxs("p", {
										className: "dp-record-note",
										children: ["✅ ", cert.recommendation]
									}),
									cert.restFromDate && cert.restToDate && /* @__PURE__ */ jsxs("p", {
										className: "dp-record-note",
										children: [
											"🗓 Rest: ",
											formatShortDate(cert.restFromDate),
											" →",
											" ",
											formatShortDate(cert.restToDate)
										]
									}),
									cert.notes && /* @__PURE__ */ jsxs("p", {
										className: "dp-record-note",
										children: ["📋 ", cert.notes]
									})
								]
							}, cert._id))] })
						]
					})
				]
			}),
			certModalOpen && /* @__PURE__ */ jsx(CertificateModal, {
				patient,
				appointments: completedAppts,
				onClose: () => setCertModalOpen(false),
				onSaved: handleCertSaved
			}),
			notesOpen && /* @__PURE__ */ jsx(ConsultationNotesModal, {
				patient,
				onClose: () => setNotesOpen(false)
			})
		]
	});
}
function DoctorPatients() {
	const [patients, setPatients] = useState([]);
	const [loading, setLoading] = useState(true);
	const [search, setSearch] = useState("");
	const [selected, setSelected] = useState(null);
	useEffect(() => {
		api.get("/api/medical/patients").then((r) => setPatients(r.data)).catch((err) => console.error("Failed to load patients", err)).finally(() => setLoading(false));
	}, []);
	const filtered = patients.filter((e) => e.patient?.name?.toLowerCase().includes(search.toLowerCase()) || e.patient?.email?.toLowerCase().includes(search.toLowerCase()));
	return /* @__PURE__ */ jsxs("div", {
		className: "dp-root-mp",
		children: [
			/* @__PURE__ */ jsxs("header", {
				className: "dp-header",
				children: [/* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("span", {
						className: "dp-eyebrow",
						children: "Humancare"
					}),
					/* @__PURE__ */ jsx("h1", {
						className: "dp-title",
						children: "My Patients"
					}),
					/* @__PURE__ */ jsx("p", {
						className: "dp-sub",
						children: "All completed consultations (newest to oldest)"
					})
				] }), /* @__PURE__ */ jsx("div", {
					className: "dp-header-right",
					children: /* @__PURE__ */ jsxs("div", {
						className: "dp-search-wrap",
						children: [/* @__PURE__ */ jsx("span", {
							className: "dp-search-icon",
							children: "🔍"
						}), /* @__PURE__ */ jsx("input", {
							className: "dp-search",
							placeholder: "Search by name or email…",
							value: search,
							onChange: (e) => setSearch(e.target.value)
						})]
					})
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dp-stats",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "dp-stat",
					children: [/* @__PURE__ */ jsx("div", {
						className: "dp-stat-num",
						children: patients.length
					}), /* @__PURE__ */ jsx("div", {
						className: "dp-stat-label",
						children: "Total Consultations"
					})]
				}), /* @__PURE__ */ jsxs("div", {
					className: "dp-stat",
					children: [/* @__PURE__ */ jsx("div", {
						className: "dp-stat-num",
						children: new Set(patients.map((p) => p.patient?._id?.toString())).size
					}), /* @__PURE__ */ jsx("div", {
						className: "dp-stat-label",
						children: "Unique Patients"
					})]
				})]
			}),
			loading ? /* @__PURE__ */ jsxs("div", {
				className: "dp-loading",
				children: [/* @__PURE__ */ jsx("div", { className: "dp-spinner" }), /* @__PURE__ */ jsx("p", { children: "Loading patients…" })]
			}) : filtered.length === 0 ? /* @__PURE__ */ jsxs("div", {
				className: "dp-empty-state",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "dp-empty-icon",
						children: "👥"
					}),
					/* @__PURE__ */ jsx("h3", { children: "No consultations yet" }),
					/* @__PURE__ */ jsx("p", { children: "Completed consultations will appear here (newest to oldest)." })
				]
			}) : /* @__PURE__ */ jsx("div", {
				className: "dp-grid",
				children: filtered.map((entry, index) => /* @__PURE__ */ jsxs("button", {
					className: "dp-card",
					onClick: () => setSelected(entry),
					children: [
						/* @__PURE__ */ jsx(Avatar, {
							name: entry.patient.name,
							size: 52
						}),
						/* @__PURE__ */ jsx("div", {
							className: "dp-card-info",
							children: /* @__PURE__ */ jsx("h3", {
								className: "dp-card-name",
								children: entry.patient.name
							})
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "dp-card-visits",
							children: [/* @__PURE__ */ jsx("span", {
								className: "dp-card-visits-num",
								children: "✓"
							}), /* @__PURE__ */ jsx("span", {
								className: "dp-card-visits-label",
								children: "completed"
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "dp-card-last",
							children: [/* @__PURE__ */ jsx("span", { children: "Visit date" }), /* @__PURE__ */ jsx("span", { children: formatShortDate(entry.appointment?.date) })]
						}),
						/* @__PURE__ */ jsx("span", {
							className: "dp-card-arrow",
							children: "›"
						})
					]
				}, `${entry.patient._id}-${entry.appointment._id || index}`))
			}),
			selected && /* @__PURE__ */ jsx(PatientPanel, {
				entry: selected,
				onClose: () => setSelected(null)
			})
		]
	});
}
//#endregion
export { DoctorPatients as default };
