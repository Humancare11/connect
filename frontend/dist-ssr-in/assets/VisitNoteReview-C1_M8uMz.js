import { t as api } from "./api-Hy3yifFV.js";
import { c as pickFields, i as fmtDate, s as missingRequired, t as NOTE_FIELDS } from "./visitNote-C94s5cqA.js";
import { n as SignaturePanel, t as useDoctorSignature } from "./useDoctorSignature-Bv4EgTFe.js";
/* empty css                        */
/* empty css                   */
import { Link, useNavigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/doctors/VisitNoteReview.jsx
var REG_NUMBER_MESSAGE = "Please complete your profile (Medical Registration Number) before finalising a visit note";
function VisitNoteReview() {
	const { appointmentId } = useParams();
	const navigate = useNavigate();
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [note, setNote] = useState(null);
	const [fields, setFields] = useState(null);
	const [info, setInfo] = useState(null);
	const signature = useDoctorSignature();
	const [confirmed, setConfirmed] = useState(false);
	const [submitting, setSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState(null);
	useEffect(() => {
		let cancelled = false;
		(async () => {
			try {
				const [noteRes, infoRes] = await Promise.all([api.get(`/api/notes/appointment/${appointmentId}`, { authRole: "doctor" }), api.get("/api/consultation-reports/doctor/review-info", { authRole: "doctor" })]);
				if (cancelled) return;
				const loaded = noteRes.data?.note;
				if (loaded?.reportId) {
					navigate(`/doctor-dashboard/visit-notes/report/${loaded.reportId}`, { replace: true });
					return;
				}
				setNote(loaded);
				setFields(pickFields(loaded));
				setInfo(infoRes.data);
			} catch (err) {
				if (!cancelled) setError(err.response?.data?.msg || "Could not load this note.");
			} finally {
				if (!cancelled) setLoading(false);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [appointmentId, navigate]);
	const submit = async () => {
		setSubmitting(true);
		setSubmitError(null);
		try {
			const { data } = await api.post("/api/consultation-reports", {
				noteId: note._id,
				confirm: true
			}, { authRole: "doctor" });
			navigate(`/doctor-dashboard/visit-notes/report/${data.report._id}`, { replace: true });
		} catch (err) {
			const body = err.response?.data || {};
			if (body.code === "ALREADY_FINALISED" && body.reportId) {
				navigate(`/doctor-dashboard/visit-notes/report/${body.reportId}`, { replace: true });
				return;
			}
			setSubmitError({
				msg: body.msg || "Could not add to the Visit Note.",
				code: body.code
			});
		} finally {
			setSubmitting(false);
		}
	};
	if (loading) return /* @__PURE__ */ jsx("div", {
		className: "dp-root-mp",
		children: /* @__PURE__ */ jsx("div", {
			className: "dp-panel-loading",
			children: /* @__PURE__ */ jsx("div", { className: "dp-spinner" })
		})
	});
	if (error || !note) return /* @__PURE__ */ jsx("div", {
		className: "dp-root-mp",
		children: /* @__PURE__ */ jsxs("div", {
			className: "dp-empty-state",
			children: [/* @__PURE__ */ jsx("h3", { children: error || "There is no note for this appointment yet." }), /* @__PURE__ */ jsx("button", {
				className: "dp-btn dp-btn--primary",
				onClick: () => navigate("/doctor-dashboard/notes"),
				children: "← Back to Notes"
			})]
		})
	});
	const missing = missingRequired(fields);
	const physician = info?.physician || {};
	const noReg = !String(physician.registrationNumber || "").trim();
	const canSubmit = !missing.length && !noReg && signature.hasSignature && confirmed && !submitting;
	const patientName = note.patientId?.name || "Patient";
	return /* @__PURE__ */ jsx("div", {
		className: "dp-root-mp",
		children: /* @__PURE__ */ jsxs("div", {
			className: "vn-review",
			children: [
				/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h2", {
					style: {
						margin: 0,
						color: "#051a3d"
					},
					children: "Review & Finalise"
				}), /* @__PURE__ */ jsxs("p", {
					className: "vn-sub",
					style: { margin: "4px 0 0" },
					children: [
						patientName,
						note.appointmentId?.date ? ` · ${fmtDate(note.appointmentId.date)}` : "",
						note.appointmentId?.time ? ` · ${note.appointmentId.time}` : ""
					]
				})] }),
				missing.length > 0 && /* @__PURE__ */ jsxs("div", {
					className: "vn-blocker",
					role: "alert",
					children: [
						"Please fill in: ",
						missing.map((k) => NOTE_FIELDS.find((f) => f.key === k).label).join(", "),
						" before finalising.",
						" ",
						/* @__PURE__ */ jsx(Link, {
							to: "/doctor-dashboard/notes",
							children: "Go back to the note"
						})
					]
				}),
				noReg && /* @__PURE__ */ jsxs("div", {
					className: "vn-blocker",
					role: "alert",
					children: [
						REG_NUMBER_MESSAGE,
						". ",
						/* @__PURE__ */ jsx(Link, {
							to: "/doctor-dashboard/profile",
							children: "Go to your profile"
						})
					]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "vn-panel",
					children: [/* @__PURE__ */ jsx("h3", { children: "Note" }), NOTE_FIELDS.map((f) => f.key === "note" && !fields.note.trim() ? null : /* @__PURE__ */ jsxs("p", {
						className: "vn-text",
						children: [/* @__PURE__ */ jsx("b", { children: f.label }), fields[f.key].trim() || "—"]
					}, f.key))]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "vn-panel",
					children: [/* @__PURE__ */ jsx("h3", { children: "Physician details" }), /* @__PURE__ */ jsxs("div", {
						className: "vn-kv",
						children: [
							/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Doctor's Name" }), /* @__PURE__ */ jsx("div", { children: physician.name || "—" })] }),
							/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Medical Reg No" }), /* @__PURE__ */ jsx("div", { children: physician.registrationNumber || "—" })] }),
							/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Speciality" }), /* @__PURE__ */ jsx("div", { children: physician.speciality || "—" })] }),
							/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Country" }), /* @__PURE__ */ jsx("div", { children: physician.country || "—" })] })
						]
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "vn-panel",
					children: [/* @__PURE__ */ jsx("h3", { children: "Digital signature" }), /* @__PURE__ */ jsx(SignaturePanel, {
						sig: signature,
						prompt: "No signature saved yet. Upload a PNG or JPG (max 2 MB) or draw one."
					})]
				}),
				/* @__PURE__ */ jsxs("label", {
					className: "vn-check",
					children: [/* @__PURE__ */ jsx("input", {
						type: "checkbox",
						checked: confirmed,
						onChange: (e) => setConfirmed(e.target.checked)
					}), /* @__PURE__ */ jsx("span", { children: "I confirm that the details above are correct and I want to digitally sign this Visit Note. Once added it cannot be edited; corrections can only be made as amendments." })]
				}),
				submitError && /* @__PURE__ */ jsxs("div", {
					className: "vn-blocker",
					role: "alert",
					children: [submitError.msg, submitError.code === "PROFILE_INCOMPLETE" && /* @__PURE__ */ jsxs(Fragment$1, { children: [" ", /* @__PURE__ */ jsx(Link, {
						to: "/doctor-dashboard/profile",
						children: "Go to your profile"
					})] })]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "vn-sig-actions",
					style: { justifyContent: "space-between" },
					children: [/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "vn-btn",
						onClick: () => navigate("/doctor-dashboard/notes"),
						children: "← Back"
					}), /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "vn-btn vn-btn--primary vn-final",
						disabled: !canSubmit,
						onClick: submit,
						children: submitting ? "Adding…" : "Add to Visit Note"
					})]
				})
			]
		})
	});
}
//#endregion
export { VisitNoteReview as default };
