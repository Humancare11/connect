import { t as api } from "./api-Hy3yifFV.js";
import { useCallback, useEffect, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/components/ConsultationNotesPanel.jsx
function formatNoteDate(value) {
	if (!value) return "—";
	return new Date(value).toLocaleDateString("en-IN", {
		day: "2-digit",
		month: "short",
		year: "numeric"
	});
}
/**
* Read-only list of a patient's saved consultation notes. Shared between the
* "My Patients" notes modal and the dedicated "Write Prescription" page so
* doctors can reference past consultations while writing documents.
*/
function ConsultationNotesPanel({ patientId, className = "" }) {
	const [notes, setNotes] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [expandedId, setExpandedId] = useState("");
	const loadNotes = useCallback(async () => {
		if (!patientId) return;
		setLoading(true);
		setError("");
		try {
			const { data } = await api.get("/api/notes", { params: { patientId } });
			const list = Array.isArray(data?.notes) ? data.notes : [];
			setNotes(list);
			setExpandedId(list[0]?._id || "");
		} catch (err) {
			setError(err.response?.data?.msg || "Failed to load consultation notes.");
		} finally {
			setLoading(false);
		}
	}, [patientId]);
	useEffect(() => {
		loadNotes();
	}, [loadNotes]);
	return /* @__PURE__ */ jsx("div", {
		className: `cnp-root ${className}`.trim(),
		children: loading ? /* @__PURE__ */ jsx("div", {
			className: "cnp-loading",
			children: /* @__PURE__ */ jsx("div", { className: "cnp-spinner" })
		}) : error ? /* @__PURE__ */ jsx("div", {
			className: "cnp-error",
			children: error
		}) : notes.length === 0 ? /* @__PURE__ */ jsx("p", {
			className: "cnp-empty",
			children: "No consultation notes saved for this patient yet."
		}) : /* @__PURE__ */ jsx("div", {
			className: "cnp-list",
			children: notes.map((note) => {
				const isOpen = expandedId === note._id;
				return /* @__PURE__ */ jsxs("div", {
					className: "cnp-item",
					children: [/* @__PURE__ */ jsxs("button", {
						type: "button",
						className: "cnp-item-head",
						onClick: () => setExpandedId(isOpen ? "" : note._id),
						"aria-expanded": isOpen,
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "cnp-item-caret",
								children: isOpen ? "▾" : "▸"
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "cnp-item-date",
								children: [formatNoteDate(note.appointmentId?.date), note.appointmentId?.time ? ` · ${note.appointmentId.time}` : ""]
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "cnp-item-updated",
								children: ["Updated ", formatNoteDate(note.updatedAt)]
							})
						]
					}), isOpen && /* @__PURE__ */ jsxs("div", {
						className: "cnp-item-content",
						children: [
							[
								["Symptoms", note.symptoms],
								["Clinical Findings", note.clinicalFindings],
								["Plan / Treatment", note.plan],
								["Note", note.note]
							].filter(([, v]) => v?.trim()).map(([label, v]) => /* @__PURE__ */ jsxs("p", {
								style: {
									margin: "0 0 8px",
									whiteSpace: "pre-wrap"
								},
								children: [
									/* @__PURE__ */ jsxs("strong", { children: [label, ":"] }),
									" ",
									v
								]
							}, label)),
							!(note.symptoms || note.clinicalFindings || note.plan || note.note)?.trim() && "No content recorded.",
							/* @__PURE__ */ jsx("small", {
								style: {
									display: "block",
									opacity: .7
								},
								children: note.reportId ? "Finalised" : "Draft"
							})
						]
					})]
				}, note._id);
			})
		})
	});
}
//#endregion
export { ConsultationNotesPanel as t };
