import { t as api } from "./api-Hy3yifFV.js";
import { f as useConfirm } from "../entry-server.js";
import { t as VisitNoteEditor } from "./VisitNoteEditor-Dlz064kB.js";
/* empty css                     */
import { useCallback, useEffect, useMemo, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/doctors/DoctorNotes.jsx
var fmtDateTime = (value) => {
	if (!value) return "";
	return new Date(value).toLocaleString([], {
		day: "numeric",
		month: "short",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit"
	});
};
var fmtAppointmentDate = (date, time) => {
	if (!date && !time) return "No appointment date";
	return [date ? new Date(date).toLocaleDateString([], {
		day: "numeric",
		month: "short",
		year: "numeric"
	}) : "", time].filter(Boolean).join(" at ");
};
var getPatientName = (note) => note?.patientId?.name || "Unknown Patient";
function DoctorNotes() {
	const confirm = useConfirm();
	const [notes, setNotes] = useState([]);
	const [selectedId, setSelectedId] = useState("");
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	const [savedMessage, setSavedMessage] = useState("");
	const [filters, setFilters] = useState({
		search: "",
		dateFrom: "",
		dateTo: ""
	});
	const selectedNote = useMemo(() => notes.find((note) => note._id === selectedId) || null, [notes, selectedId]);
	const buildParams = useCallback(() => {
		const params = {};
		Object.entries(filters).forEach(([key, value]) => {
			if (value) params[key] = value;
		});
		return params;
	}, [filters]);
	const loadNotes = useCallback(async () => {
		setLoading(true);
		setError("");
		try {
			const { data } = await api.get("/api/notes", { params: buildParams() });
			const nextNotes = Array.isArray(data.notes) ? data.notes : [];
			setNotes(nextNotes);
			setSelectedId((current) => {
				if (current && nextNotes.some((note) => note._id === current)) return current;
				return nextNotes[0]?._id || "";
			});
		} catch (err) {
			setError(err.response?.data?.msg || "Failed to load consultation notes.");
		} finally {
			setLoading(false);
		}
	}, [buildParams]);
	useEffect(() => {
		loadNotes();
	}, [loadNotes]);
	const updateFilter = (key, value) => {
		setFilters((prev) => ({
			...prev,
			[key]: value
		}));
	};
	const handleNoteChange = useCallback((saved) => {
		if (!saved?._id) return;
		setNotes((prev) => prev.map((note) => note._id === saved._id ? {
			...note,
			updatedAt: saved.updatedAt,
			reportId: saved.reportId,
			status: saved.status
		} : note));
	}, []);
	const deleteSelectedNote = async () => {
		if (!selectedNote || saving) return;
		if (!await confirm({
			title: "Delete note",
			message: "Delete this consultation note permanently?",
			confirmText: "Delete",
			tone: "danger"
		})) return;
		setSaving(true);
		setError("");
		setSavedMessage("");
		try {
			await api.delete(`/api/notes/${selectedNote._id}`);
			setNotes((prev) => {
				const nextNotes = prev.filter((note) => note._id !== selectedNote._id);
				setSelectedId(nextNotes[0]?._id || "");
				return nextNotes;
			});
			setSavedMessage("Note deleted.");
			setTimeout(() => setSavedMessage(""), 2500);
		} catch (err) {
			setError(err.response?.data?.msg || "Failed to delete consultation note.");
		} finally {
			setSaving(false);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "dn-page",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "dn-header",
				children: /* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("span", {
						className: "dn-eyebrow",
						children: "Consultation notes"
					}),
					/* @__PURE__ */ jsx("h2", {
						className: "dn-title",
						children: "Notes"
					}),
					/* @__PURE__ */ jsx("p", {
						className: "dn-subtitle",
						children: "Structured notes saved during video consultations. Finalise a note to add it to a Visit Note."
					})
				] })
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dn-filters",
				children: [
					/* @__PURE__ */ jsx("input", {
						className: "dn-input dn-search",
						type: "search",
						placeholder: "Search by patient name",
						value: filters.search,
						onChange: (e) => updateFilter("search", e.target.value)
					}),
					/* @__PURE__ */ jsx("input", {
						className: "dn-input",
						type: "date",
						value: filters.dateFrom,
						onChange: (e) => updateFilter("dateFrom", e.target.value)
					}),
					/* @__PURE__ */ jsx("input", {
						className: "dn-input",
						type: "date",
						value: filters.dateTo,
						onChange: (e) => updateFilter("dateTo", e.target.value)
					}),
					/* @__PURE__ */ jsx("button", {
						className: "dn-btn dn-btn--ghost",
						type: "button",
						onClick: loadNotes,
						disabled: loading,
						children: "Refresh"
					})
				]
			}),
			error && /* @__PURE__ */ jsx("div", {
				className: "dn-alert dn-alert--error",
				children: error
			}),
			savedMessage && /* @__PURE__ */ jsx("div", {
				className: "dn-alert dn-alert--success",
				children: savedMessage
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dn-workspace",
				children: [/* @__PURE__ */ jsx("aside", {
					className: "dn-list",
					"aria-label": "Consultation notes list",
					children: loading ? /* @__PURE__ */ jsx("div", {
						className: "dn-empty",
						children: "Loading notes..."
					}) : notes.length === 0 ? /* @__PURE__ */ jsx("div", {
						className: "dn-empty",
						children: "No consultation notes found."
					}) : notes.map((note) => /* @__PURE__ */ jsxs("button", {
						type: "button",
						className: `dn-note-card${selectedId === note._id ? " dn-note-card--active" : ""}`,
						onClick: () => setSelectedId(note._id),
						children: [
							/* @__PURE__ */ jsx("strong", { children: getPatientName(note) }),
							/* @__PURE__ */ jsx("span", { children: fmtAppointmentDate(note.appointmentId?.date, note.appointmentId?.time) }),
							/* @__PURE__ */ jsxs("small", { children: ["Updated ", fmtDateTime(note.updatedAt)] }),
							/* @__PURE__ */ jsx("span", {
								className: `dn-pill ${note.reportId ? "dn-pill--final" : "dn-pill--draft"}`,
								children: note.reportId ? "Finalised" : "Draft"
							})
						]
					}, note._id))
				}), /* @__PURE__ */ jsx("section", {
					className: "dn-editor",
					children: selectedNote ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
						/* @__PURE__ */ jsx("div", {
							className: "dn-editor-head",
							children: /* @__PURE__ */ jsxs("div", { children: [
								/* @__PURE__ */ jsx("span", {
									className: "dn-eyebrow",
									children: "Patient"
								}),
								/* @__PURE__ */ jsx("h3", { children: getPatientName(selectedNote) }),
								/* @__PURE__ */ jsx("p", { children: selectedNote.patientId?.email || "No patient email" })
							] })
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "dn-meta-grid",
							children: [
								/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Appointment" }), /* @__PURE__ */ jsx("strong", { children: fmtAppointmentDate(selectedNote.appointmentId?.date, selectedNote.appointmentId?.time) })] }),
								/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Updated" }), /* @__PURE__ */ jsx("strong", { children: fmtDateTime(selectedNote.updatedAt) })] }),
								/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Status" }), /* @__PURE__ */ jsx("strong", { children: selectedNote.reportId ? "Finalised · in Visit Note" : "Draft · only you can see" })] })
							]
						}),
						/* @__PURE__ */ jsx(VisitNoteEditor, {
							appointmentId: selectedNote.appointmentId?._id,
							variant: "page",
							showBadge: false,
							onNoteChange: handleNoteChange,
							onDelete: deleteSelectedNote
						}, selectedNote.appointmentId?._id || selectedNote._id)
					] }) : /* @__PURE__ */ jsx("div", {
						className: "dn-empty dn-empty--editor",
						children: "Select a note to view details."
					})
				})]
			})
		]
	});
}
//#endregion
export { DoctorNotes as default };
