import { r as getUserAuthToken, t as api } from "./api-Hy3yifFV.js";
import { a as isFinalisedLockError, c as readBackup, i as diffFields, l as writeBackup, o as isPermanentLoadError, r as clearBackup, s as mergeLoaded, t as backupOwner } from "./visitNoteDraft-BXNDwkdC.js";
import { c as pickFields, o as fmtTime, r as emptyFields, s as missingRequired, t as NOTE_FIELDS } from "./visitNote-C94s5cqA.js";
import { useNavigate } from "react-router-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/components/VisitNoteEditor.jsx
var DEBOUNCE_MS = 900;
var LOAD_TIMEOUT_MS = 15e3;
var LOAD_RETRY_MS = [
	1500,
	3e3,
	6e3,
	1e4
];
var API_BASE = "";
/**
* Structured consultation note (Symptoms, Clinical Findings, Plan / Treatment, Note) with auto-save.
* Used on the doctor's Notes page (variant "page") and in the video-call notes panel (variant "panel").
*
* Every field auto-saves (debounced); only the changed fields are sent, the server merges them. Unsaved text is
* flushed when the editor unmounts (call disconnect / navigation) and when the tab is hidden or closed.
* A note that has been added to a Visit Note is read-only; every other draft is always editable.
*
* The form never waits for, or depends on, the load: if the note cannot be loaded (network drop, slow server) the
* fields stay editable, the load is retried in the background and, once it arrives, the saved text is merged with
* whatever was typed meanwhile (nothing is dropped). Nothing is saved before the saved text has loaded, so a stale
* copy can never overwrite newer text. Unsaved text is also backed up in sessionStorage. All of this stays inside this
* component: it never touches the call, and a failed or slow save only changes the panel's own status line.
*/
function VisitNoteEditor({ appointmentId, variant = "page", onNoteChange, onDelete, showBadge = true }) {
	const navigate = useNavigate();
	const [loaded, setLoaded] = useState(false);
	const [loadError, setLoadError] = useState("");
	const [loadIssue, setLoadIssue] = useState("");
	const [note, setNote] = useState(null);
	const [fields, setFields] = useState(emptyFields());
	const [savedFields, setSavedFields] = useState(emptyFields());
	const [saveState, setSaveState] = useState({
		phase: "idle",
		at: null,
		error: ""
	});
	const [highlight, setHighlight] = useState([]);
	const [reviewError, setReviewError] = useState("");
	const savedRef = useRef(emptyFields());
	const fieldsRef = useRef(fields);
	const inFlightRef = useRef(null);
	const timerRef = useRef(null);
	const lockedRef = useRef(false);
	const onChangeRef = useRef(onNoteChange);
	const loadedRef = useRef(false);
	const touchedRef = useRef(/* @__PURE__ */ new Set());
	const reloadRef = useRef(() => {});
	const finalised = !!note?.reportId;
	useEffect(() => {
		onChangeRef.current = onNoteChange;
		fieldsRef.current = fields;
		lockedRef.current = finalised;
	});
	useEffect(() => {
		let cancelled = false;
		let timer = null;
		let attempt = 0;
		const run = () => {
			clearTimeout(timer);
			api.get(`/api/notes/appointment/${appointmentId}`, {
				authRole: "doctor",
				timeout: LOAD_TIMEOUT_MS
			}).then((res) => {
				if (cancelled) return;
				const loadedNote = res.data?.note || null;
				const server = pickFields(loadedNote);
				const merged = mergeLoaded(server, fieldsRef.current, touchedRef.current, readBackup(backupOwner(getUserAuthToken("doctor")), appointmentId));
				savedRef.current = server;
				setSavedFields(server);
				fieldsRef.current = merged;
				loadedRef.current = true;
				touchedRef.current = /* @__PURE__ */ new Set();
				setNote(loadedNote);
				setFields(merged);
				setSaveState((s) => s.phase === "saving" ? s : {
					phase: loadedNote?.updatedAt ? "saved" : "idle",
					at: loadedNote?.updatedAt || null,
					error: ""
				});
				setLoadIssue("");
				setLoadError("");
				setLoaded(true);
			}).catch((err) => {
				if (cancelled) return;
				if (isPermanentLoadError(err)) {
					setLoadError(err.response?.data?.msg || "Could not load this note.");
					return;
				}
				setLoadIssue("Could not load your saved note. Retrying…");
				const wait = LOAD_RETRY_MS[Math.min(attempt, LOAD_RETRY_MS.length - 1)];
				attempt += 1;
				timer = setTimeout(run, wait);
			});
		};
		reloadRef.current = () => {
			attempt = 0;
			run();
		};
		const onOnline = () => {
			if (!loadedRef.current) reloadRef.current();
		};
		window.addEventListener("online", onOnline);
		run();
		return () => {
			cancelled = true;
			clearTimeout(timer);
			window.removeEventListener("online", onOnline);
		};
	}, [appointmentId]);
	const changedFields = useCallback(() => {
		const diff = {};
		for (const key of Object.keys(savedRef.current)) if (fieldsRef.current[key] !== savedRef.current[key]) diff[key] = fieldsRef.current[key];
		return diff;
	}, []);
	const save = useCallback(async () => {
		if (lockedRef.current || !loadedRef.current) return;
		if (inFlightRef.current) {
			await inFlightRef.current;
			if (Object.keys(changedFields()).length === 0) return;
		}
		const diff = changedFields();
		if (Object.keys(diff).length === 0) return;
		setSaveState((s) => ({
			...s,
			phase: "saving",
			error: ""
		}));
		const request = api.put(`/api/notes/appointment/${appointmentId}`, diff, { authRole: "doctor" }).then((res) => {
			const saved = res.data?.note;
			savedRef.current = {
				...savedRef.current,
				...diff
			};
			setSavedFields(savedRef.current);
			setNote(saved);
			setSaveState({
				phase: "saved",
				at: saved?.updatedAt || (/* @__PURE__ */ new Date()).toISOString(),
				error: ""
			});
			onChangeRef.current?.(saved);
		}).catch((err) => {
			const msg = err.response?.data?.msg || "Could not save. Your text is kept here and will be retried automatically.";
			if (isFinalisedLockError(err)) {
				lockedRef.current = true;
				reloadRef.current();
			}
			setSaveState((s) => ({
				...s,
				phase: "error",
				error: msg
			}));
		}).finally(() => {
			inFlightRef.current = null;
		});
		inFlightRef.current = request;
		await request;
	}, [appointmentId, changedFields]);
	useEffect(() => {
		if (!loaded || finalised) return void 0;
		if (Object.keys(changedFields()).length === 0) return void 0;
		clearTimeout(timerRef.current);
		timerRef.current = setTimeout(save, DEBOUNCE_MS);
		return () => clearTimeout(timerRef.current);
	}, [
		fields,
		loaded,
		finalised,
		save,
		changedFields
	]);
	useEffect(() => {
		const owner = backupOwner(getUserAuthToken("doctor"));
		if (finalised) {
			clearBackup(owner, appointmentId);
			return;
		}
		if (!loaded) return;
		writeBackup(owner, appointmentId, savedRef.current, fields);
	}, [
		appointmentId,
		fields,
		loaded,
		finalised,
		saveState.at
	]);
	useEffect(() => {
		if (finalised || !loaded) return void 0;
		const retry = () => {
			if (Object.keys(changedFields()).length > 0) save();
		};
		window.addEventListener("online", retry);
		const timer = saveState.phase === "error" ? setInterval(retry, 4e3) : null;
		return () => {
			window.removeEventListener("online", retry);
			if (timer) clearInterval(timer);
		};
	}, [
		finalised,
		loaded,
		saveState.phase,
		save,
		changedFields
	]);
	useEffect(() => {
		const flushWithKeepalive = () => {
			if (lockedRef.current || !loadedRef.current) return;
			const diff = changedFields();
			if (Object.keys(diff).length === 0) return;
			const token = getUserAuthToken("doctor");
			try {
				fetch(`${API_BASE}/api/notes/appointment/${appointmentId}`, {
					method: "PUT",
					keepalive: true,
					credentials: "include",
					headers: {
						"Content-Type": "application/json",
						"X-Auth-Role": "doctor",
						...token ? { Authorization: `Bearer ${token}` } : {}
					},
					body: JSON.stringify(diff)
				}).catch(() => {});
			} catch {}
		};
		const onHide = () => {
			if (document.visibilityState === "hidden") flushWithKeepalive();
		};
		document.addEventListener("visibilitychange", onHide);
		window.addEventListener("pagehide", flushWithKeepalive);
		return () => {
			document.removeEventListener("visibilitychange", onHide);
			window.removeEventListener("pagehide", flushWithKeepalive);
			flushWithKeepalive();
		};
	}, [appointmentId, changedFields]);
	const setField = (key, value) => {
		if (!loadedRef.current) touchedRef.current.add(key);
		setFields((f) => ({
			...f,
			[key]: value
		}));
		if (highlight.includes(key) && value.trim()) setHighlight((h) => h.filter((k) => k !== key));
		setReviewError("");
	};
	const reviewAndFinalise = async () => {
		const missing = missingRequired(fieldsRef.current);
		if (missing.length) {
			setHighlight(missing);
			setReviewError(`Please fill in: ${missing.map((k) => NOTE_FIELDS.find((f) => f.key === k).label).join(", ")}.`);
			return;
		}
		clearTimeout(timerRef.current);
		await save();
		if (Object.keys(changedFields()).length > 0) {
			setReviewError("Your latest changes could not be saved yet. Please try again.");
			return;
		}
		navigate(`/doctor-dashboard/visit-notes/${appointmentId}/review`);
	};
	const isPage = variant === "page";
	const savingNow = saveState.phase === "saving";
	const dirty = loaded && Object.keys(diffFields(fields, savedFields)).length > 0;
	const saveNow = async () => {
		clearTimeout(timerRef.current);
		if (!loadedRef.current) {
			reloadRef.current();
			return;
		}
		await save();
	};
	const savedLabel = isPage ? "Auto-saved" : "Saved";
	const statusText = saveState.phase === "saving" ? "Saving…" : saveState.phase === "error" ? saveState.error : !loaded ? loadIssue || "Loading your saved note…" : dirty ? "Unsaved changes" : saveState.at ? `${savedLabel} · ${fmtTime(saveState.at)}` : "Not saved yet";
	if (loadError) return /* @__PURE__ */ jsx("div", {
		className: `vne vne--${variant} vne-msg vne-msg--error`,
		children: loadError
	});
	return /* @__PURE__ */ jsxs("div", {
		className: `vne vne--${variant}`,
		...isPage ? {} : { "data-lenis-prevent": true },
		children: [
			(showBadge || !isPage) && /* @__PURE__ */ jsxs("div", {
				className: "vne-bar",
				children: [/* @__PURE__ */ jsx("span", {
					className: `vne-badge ${finalised ? "vne-badge--final" : "vne-badge--draft"}`,
					children: finalised ? "Finalised" : "Draft"
				}), !isPage && !finalised && /* @__PURE__ */ jsx("span", {
					className: `vne-save vne-save--${saveState.phase}`,
					role: "status",
					"aria-live": "polite",
					children: statusText
				})]
			}),
			isPage && !finalised && /* @__PURE__ */ jsx("div", {
				className: "vne-info",
				children: "Notes from the video call save automatically. When ready, review and sign them to create the patient's Visit Note."
			}),
			!loaded && loadIssue && !isPage && /* @__PURE__ */ jsxs("div", {
				className: "vne-msg",
				role: "status",
				children: [loadIssue, " You can keep typing; your text is kept and merged when the note loads."]
			}),
			finalised && /* @__PURE__ */ jsx("div", {
				className: "vne-info vne-info--ok",
				children: "This note has been added to a Visit Note and is read-only. Use Add amendment for any correction; the original stays in the record."
			}),
			NOTE_FIELDS.map((f) => {
				const bad = highlight.includes(f.key);
				return /* @__PURE__ */ jsxs("label", {
					className: `vne-field${bad ? " vne-field--bad" : ""}`,
					children: [
						/* @__PURE__ */ jsxs("span", {
							className: "vne-label",
							children: [f.label, isPage && (f.required ? /* @__PURE__ */ jsx("em", {
								title: "Required to finalise",
								children: " *"
							}) : /* @__PURE__ */ jsx("span", {
								className: "vne-opt",
								children: " (optional)"
							}))]
						}),
						/* @__PURE__ */ jsx("textarea", {
							className: "vne-input",
							rows: f.rows,
							value: fields[f.key],
							maxLength: f.max,
							readOnly: finalised,
							"aria-invalid": bad || void 0,
							placeholder: f.placeholder,
							onChange: (e) => setField(f.key, e.target.value)
						}),
						bad && /* @__PURE__ */ jsxs("span", {
							className: "vne-field-error",
							children: [f.label, " is required before finalising."]
						})
					]
				}, f.key);
			}),
			isPage && /* @__PURE__ */ jsxs("div", {
				className: "vne-foot",
				children: [/* @__PURE__ */ jsxs("span", { children: [
					"Note: ",
					fields.note.length,
					"/20000 · ",
					/* @__PURE__ */ jsx("em", { children: "*" }),
					" required before finalising"
				] }), !finalised && /* @__PURE__ */ jsxs("span", {
					className: `vne-save vne-save--${saveState.phase}`,
					role: "status",
					"aria-live": "polite",
					children: [/* @__PURE__ */ jsx("i", { "aria-hidden": "true" }), statusText]
				})]
			}),
			reviewError && /* @__PURE__ */ jsx("div", {
				className: "vne-msg vne-msg--error",
				role: "alert",
				children: reviewError
			}),
			finalised ? isPage && /* @__PURE__ */ jsxs("div", {
				className: "vne-actions",
				children: [/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "vne-btn vne-btn--ghost",
					onClick: () => navigate(`/doctor-dashboard/visit-notes/report/${note.reportId}?amend=1`),
					children: "Add amendment"
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "vne-btn vne-btn--navy",
					onClick: () => navigate(`/doctor-dashboard/visit-notes/report/${note.reportId}`),
					children: "View Visit Note"
				})]
			}) : /* @__PURE__ */ jsxs("div", {
				className: "vne-actions",
				children: [onDelete && note?._id && /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "vne-btn vne-btn--danger",
					onClick: () => onDelete(note),
					children: "Delete"
				}), isPage ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "vne-btn vne-btn--save",
					disabled: savingNow,
					onClick: () => save(),
					children: savingNow ? "Saving…" : "Save Changes"
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "vne-btn vne-btn--outline",
					onClick: reviewAndFinalise,
					children: "Review & Finalise"
				})] }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", {
					className: "vne-hint",
					children: "Review & Finalise from Appointments or Notes after the call."
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "vne-btn vne-btn--save vne-btn--panel-save",
					disabled: savingNow,
					onClick: saveNow,
					children: savingNow ? "Saving…" : "Save"
				})] })]
			})
		]
	});
}
//#endregion
export { VisitNoteEditor as t };
