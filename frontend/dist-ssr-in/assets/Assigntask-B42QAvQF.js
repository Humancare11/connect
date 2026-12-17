import { t as api } from "./api-Hy3yifFV.js";
import { h as useEmployeeAdmin } from "../entry-server.js";
import { t as uploadFileDirectToS3 } from "./directUpload-4hQNTDp5.js";
import { useNavigate } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/employee/Assigntask.jsx
var PRIORITIES = [
	{
		value: "Low",
		label: "Low",
		tone: "low"
	},
	{
		value: "Medium",
		label: "Medium",
		tone: "medium"
	},
	{
		value: "High",
		label: "High",
		tone: "high"
	},
	{
		value: "Urgent",
		label: "Critical",
		tone: "urgent"
	}
];
var DEPARTMENTS = [
	"Operations",
	"Support",
	"Medical",
	"Billing",
	"Technology",
	"Administration"
];
var DRAFT_KEY = "at:draft:v1";
var FORM_ID = "assign-task-form";
var emptyForm = {
	department: "",
	title: "",
	description: "",
	comment: "",
	attachments: [],
	startDate: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
	dueDate: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
	priority: "Medium",
	tags: [],
	assignedTo: ""
};
var TAG_COLORS = [
	"violet",
	"teal",
	"amber",
	"rose",
	"blue"
];
function colorForTag(tag = "") {
	let hash = 0;
	for (let i = 0; i < tag.length; i += 1) hash = hash * 31 + tag.charCodeAt(i) >>> 0;
	return TAG_COLORS[hash % TAG_COLORS.length];
}
function initialsFor(name = "") {
	return name.split(" ").filter(Boolean).map((part) => part[0]).join("").toUpperCase().slice(0, 2) || "EA";
}
async function uploadFilesToTaskStorage(fileList, assigneeId) {
	const files = Array.from(fileList || []);
	const results = [];
	for (const file of files) {
		const size = `${(file.size / 1024).toFixed(1)} KB`;
		try {
			const uploaded = await uploadFileDirectToS3(file, {
				ownerType: "employee-task",
				ownerId: assigneeId
			});
			results.push({
				name: uploaded.name || file.name,
				size,
				url: uploaded.key,
				key: uploaded.key,
				type: uploaded.type || file.type
			});
		} catch (err) {
			results.push({
				name: file.name,
				size,
				error: err?.response?.data?.msg || err?.message || "Upload failed."
			});
		}
	}
	return results;
}
function extOf(name = "") {
	const dot = name.lastIndexOf(".");
	return dot >= 0 ? name.slice(dot + 1).toUpperCase().slice(0, 4) : "FILE";
}
function relativeFromNow(timestamp) {
	if (!timestamp) return "";
	const diffMs = Math.max(0, Date.now() - timestamp);
	const minutes = Math.round(diffMs / 6e4);
	if (minutes < 1) return "just now";
	if (minutes === 1) return "1 minute ago";
	if (minutes < 60) return `${minutes} minutes ago`;
	const hours = Math.round(minutes / 60);
	return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
}
function formatDateDisplay(value) {
	if (!value) return "Not set";
	const date = /* @__PURE__ */ new Date(`${value}T00:00:00`);
	if (Number.isNaN(date.getTime())) return "Not set";
	return date.toLocaleDateString("en-GB", {
		day: "2-digit",
		month: "short",
		year: "numeric"
	});
}
function AssignTask() {
	const navigate = useNavigate();
	const { employeeAdmin } = useEmployeeAdmin();
	const currentUserId = employeeAdmin?._id || employeeAdmin?.id;
	const [employees, setEmployees] = useState([]);
	const [form, setForm] = useState(emptyForm);
	const [loadingEmployees, setLoadingEmployees] = useState(true);
	const [saving, setSaving] = useState(false);
	const [message, setMessage] = useState({
		type: "",
		text: ""
	});
	const [draftSavedAt, setDraftSavedAt] = useState(null);
	const [submitAttempted, setSubmitAttempted] = useState(false);
	const assignableEmployees = useMemo(() => employees.filter((employee) => String(employee._id) !== String(currentUserId)), [employees, currentUserId]);
	const selectedEmployee = useMemo(() => assignableEmployees.find((employee) => employee._id === form.assignedTo), [assignableEmployees, form.assignedTo]);
	useEffect(() => {
		if (form.assignedTo || !assignableEmployees.length) return;
		setForm((prev) => ({
			...prev,
			assignedTo: prev.assignedTo || assignableEmployees[0]._id
		}));
	}, [assignableEmployees, form.assignedTo]);
	const priorityMeta = PRIORITIES.find((p) => p.value === form.priority);
	const priorityTone = priorityMeta?.tone || "medium";
	const titleError = submitAttempted && !form.title.trim() ? "Task title is required." : "";
	const departmentError = submitAttempted && !form.department ? "Department is required." : "";
	const assigneeError = submitAttempted && !form.assignedTo ? "Assignee is required." : "";
	useEffect(() => {
		let active = true;
		api.get("/api/employee-admin/employees").then((res) => {
			if (!active) return;
			setEmployees(res.data || []);
		}).catch(() => {
			if (active) setMessage({
				type: "error",
				text: "Could not load employees."
			});
		}).finally(() => {
			if (active) setLoadingEmployees(false);
		});
		return () => {
			active = false;
		};
	}, []);
	useEffect(() => {
		try {
			const raw = localStorage.getItem(DRAFT_KEY);
			if (!raw) return;
			const draft = JSON.parse(raw);
			if (draft?.form) setForm((prev) => ({
				...prev,
				...draft.form,
				assignedTo: prev.assignedTo || draft.form.assignedTo || ""
			}));
			if (draft?.savedAt) setDraftSavedAt(draft.savedAt);
		} catch {}
	}, []);
	const setField = (field, value) => {
		setForm((prev) => ({
			...prev,
			[field]: value
		}));
	};
	const addTag = (tag) => {
		if (!tag || form.tags.includes(tag)) return;
		setForm((prev) => ({
			...prev,
			tags: [...prev.tags, tag]
		}));
	};
	const removeTag = (tag) => {
		setForm((prev) => ({
			...prev,
			tags: prev.tags.filter((t) => t !== tag)
		}));
	};
	const saveDraft = () => {
		const savedAt = Date.now();
		try {
			localStorage.setItem(DRAFT_KEY, JSON.stringify({
				form,
				savedAt
			}));
			setDraftSavedAt(savedAt);
			setMessage({
				type: "success",
				text: "Draft saved on this device."
			});
		} catch {
			setMessage({
				type: "error",
				text: "Could not save draft."
			});
		}
	};
	const handleSubmit = async (event) => {
		event.preventDefault();
		setSubmitAttempted(true);
		setMessage({
			type: "",
			text: ""
		});
		if (!form.title.trim() || !form.department || !form.assignedTo) {
			setMessage({
				type: "error",
				text: "Please complete the required fields before assigning."
			});
			return;
		}
		setSaving(true);
		const payload = {
			department: form.department,
			title: form.title,
			description: form.description,
			comment: form.comment,
			attachments: form.attachments.filter((file) => !file.error),
			startDate: form.startDate,
			dueDate: form.dueDate,
			priority: form.priority,
			tags: form.tags,
			assignedTo: form.assignedTo
		};
		try {
			await api.post("/api/employee-admin/tasks", payload);
			setForm((prev) => ({
				...emptyForm,
				assignedTo: prev.assignedTo
			}));
			setMessage({
				type: "success",
				text: "Task assigned successfully."
			});
			setSubmitAttempted(false);
			localStorage.removeItem(DRAFT_KEY);
			setDraftSavedAt(null);
		} catch (err) {
			setMessage({
				type: "error",
				text: err.response?.data?.msg || "Could not assign task."
			});
		} finally {
			setSaving(false);
		}
	};
	const goToTasks = () => navigate("/employee-dashboard/my-tasks");
	const canSubmit = !saving && !loadingEmployees && !!assignableEmployees.length && !!form.assignedTo;
	return /* @__PURE__ */ jsxs("div", {
		className: "at-page",
		children: [
			/* @__PURE__ */ jsxs("header", {
				className: "at-header",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "at-header__intro",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "at-eyebrow",
							children: "Task Master"
						}),
						/* @__PURE__ */ jsx("h1", {
							className: "at-title",
							children: "Assign a new task"
						}),
						/* @__PURE__ */ jsx("p", {
							className: "at-sub",
							children: "Create and assign work to your team."
						})
					]
				}), /* @__PURE__ */ jsxs("div", {
					className: "at-header__actions",
					children: [
						/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "at-btn at-btn--subtle at-btn--small",
							onClick: goToTasks,
							children: "Cancel"
						}),
						/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "at-btn at-btn--ghost at-btn--small",
							onClick: saveDraft,
							children: "Save Draft"
						}),
						/* @__PURE__ */ jsx("button", {
							type: "submit",
							form: FORM_ID,
							className: "at-btn at-btn--primary at-btn--small",
							disabled: !canSubmit,
							children: saving ? "Assigning…" : "Assign Task"
						})
					]
				})]
			}),
			message.text && /* @__PURE__ */ jsx("div", {
				className: `at-alert at-alert--${message.type === "success" ? "success" : "error"}`,
				children: message.text
			}),
			/* @__PURE__ */ jsxs("form", {
				id: FORM_ID,
				className: "at-form",
				onSubmit: handleSubmit,
				children: [/* @__PURE__ */ jsxs("div", {
					className: "at-workspace",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "at-workspace-main",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "at-titleblock",
								children: [
									/* @__PURE__ */ jsxs("label", {
										className: "at-label",
										htmlFor: "at-title-input",
										children: ["Task", /* @__PURE__ */ jsx("span", {
											className: "at-label__req",
											children: "*"
										})]
									}),
									/* @__PURE__ */ jsx("input", {
										id: "at-title-input",
										className: "at-title-input",
										value: form.title,
										onChange: (event) => setField("title", event.target.value),
										placeholder: "e.g. Follow up on Healthcare partnership",
										maxLength: 140,
										"aria-invalid": !!titleError,
										"aria-describedby": titleError ? "at-title-error" : void 0
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "at-titleblock__meta",
										children: [form.department && /* @__PURE__ */ jsx("span", {
											className: "at-titleblock__chip",
											children: form.department
										}), /* @__PURE__ */ jsxs("span", {
											className: "at-titleblock__count",
											children: [form.title.length, "/140"]
										})]
									}),
									titleError && /* @__PURE__ */ jsx("span", {
										id: "at-title-error",
										className: "at-field-error",
										children: titleError
									})
								]
							}),
							/* @__PURE__ */ jsx("div", { className: "at-divider" }),
							/* @__PURE__ */ jsxs("section", {
								className: "at-section",
								children: [/* @__PURE__ */ jsx("div", {
									className: "at-section__head",
									children: /* @__PURE__ */ jsx("h2", {
										className: "at-section__title",
										children: "Description"
									})
								}), /* @__PURE__ */ jsx(DescriptionEditor, {
									id: "at-desc",
									value: form.description,
									onChange: (value) => setField("description", value),
									placeholder: "Write a description — add context, requirements, links, etc.",
									maxLength: 2e3
								})]
							}),
							/* @__PURE__ */ jsx("div", { className: "at-divider" }),
							/* @__PURE__ */ jsxs("section", {
								className: "at-section at-section--compact",
								children: [/* @__PURE__ */ jsxs("div", {
									className: "at-section__head",
									children: [/* @__PURE__ */ jsx("h2", {
										className: "at-section__title",
										children: "Comment"
									}), /* @__PURE__ */ jsx("span", {
										className: "at-section__hint",
										children: "Optional note for the assignee"
									})]
								}), /* @__PURE__ */ jsx("textarea", {
									id: "at-comment",
									className: "at-comment-input",
									value: form.comment,
									onChange: (event) => setField("comment", event.target.value),
									placeholder: "Add a note for the assignee…",
									maxLength: 2e3
								})]
							}),
							/* @__PURE__ */ jsx("div", { className: "at-divider" }),
							/* @__PURE__ */ jsxs("section", {
								className: "at-section",
								children: [/* @__PURE__ */ jsxs("div", {
									className: "at-section__head",
									children: [/* @__PURE__ */ jsx("h2", {
										className: "at-section__title",
										children: "Attachments"
									}), form.attachments.length > 0 && /* @__PURE__ */ jsx("span", {
										className: "at-section__count",
										children: form.attachments.length
									})]
								}), /* @__PURE__ */ jsx(AttachmentDropzone, {
									id: "at-files",
									attachments: form.attachments,
									assigneeId: form.assignedTo,
									onAdd: (files) => setField("attachments", [...form.attachments, ...files]),
									onRemove: (index) => setField("attachments", form.attachments.filter((_, i) => i !== index))
								})]
							})
						]
					}), /* @__PURE__ */ jsxs("aside", {
						className: "at-panel",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "at-panel__group",
								children: [
									/* @__PURE__ */ jsx("h3", {
										className: "at-panel__title",
										children: "Task details"
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "at-panel__field",
										children: [/* @__PURE__ */ jsx("label", {
											className: "at-label",
											htmlFor: "at-priority",
											children: "Priority"
										}), /* @__PURE__ */ jsxs("div", {
											className: "at-priority-select",
											"data-tone": priorityTone,
											children: [/* @__PURE__ */ jsx("span", {
												className: "at-priority-select__dot",
												"aria-hidden": "true"
											}), /* @__PURE__ */ jsx("select", {
												id: "at-priority",
												className: "at-select at-select--priority",
												value: form.priority,
												onChange: (event) => setField("priority", event.target.value),
												"aria-label": "Priority",
												children: PRIORITIES.map((p) => /* @__PURE__ */ jsx("option", {
													value: p.value,
													children: p.label
												}, p.value))
											})]
										})]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "at-panel__field",
										children: [
											/* @__PURE__ */ jsxs("label", {
												className: "at-label",
												htmlFor: "at-department",
												children: ["Department", /* @__PURE__ */ jsx("span", {
													className: "at-label__req",
													children: "*"
												})]
											}),
											/* @__PURE__ */ jsxs("select", {
												id: "at-department",
												className: "at-select",
												value: form.department,
												onChange: (event) => setField("department", event.target.value),
												"aria-invalid": !!departmentError,
												"aria-describedby": departmentError ? "at-department-error" : void 0,
												children: [/* @__PURE__ */ jsx("option", {
													value: "",
													children: "Select department"
												}), DEPARTMENTS.map((department) => /* @__PURE__ */ jsx("option", {
													value: department,
													children: department
												}, department))]
											}),
											departmentError && /* @__PURE__ */ jsx("span", {
												id: "at-department-error",
												className: "at-field-error",
												children: departmentError
											})
										]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "at-panel__field",
										children: [
											/* @__PURE__ */ jsxs("label", {
												className: "at-label",
												children: ["Assignee", /* @__PURE__ */ jsx("span", {
													className: "at-label__req",
													children: "*"
												})]
											}),
											/* @__PURE__ */ jsx(AssigneeSelector, {
												employees: assignableEmployees,
												loading: loadingEmployees,
												selectedId: form.assignedTo,
												onSelect: (id) => setField("assignedTo", id)
											}),
											assigneeError && /* @__PURE__ */ jsx("span", {
												className: "at-field-error",
												children: assigneeError
											})
										]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "at-panel__field",
										children: [/* @__PURE__ */ jsx("label", {
											className: "at-label",
											htmlFor: "at-start",
											children: "Start date"
										}), /* @__PURE__ */ jsxs("div", {
											className: "at-date-field",
											children: [/* @__PURE__ */ jsx(CalendarIcon, {}), /* @__PURE__ */ jsx("input", {
												id: "at-start",
												className: "at-input at-input--date",
												type: "date",
												value: form.startDate,
												onChange: (event) => setField("startDate", event.target.value)
											})]
										})]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "at-panel__field",
										children: [/* @__PURE__ */ jsx("label", {
											className: "at-label",
											htmlFor: "at-due",
											children: "Due date"
										}), /* @__PURE__ */ jsxs("div", {
											className: "at-date-field",
											children: [/* @__PURE__ */ jsx(CalendarIcon, {}), /* @__PURE__ */ jsx("input", {
												id: "at-due",
												className: "at-input at-input--date",
												type: "date",
												value: form.dueDate,
												onChange: (event) => setField("dueDate", event.target.value),
												min: form.startDate
											})]
										})]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "at-panel__field",
										children: [/* @__PURE__ */ jsx("label", {
											className: "at-label",
											children: "Tags"
										}), /* @__PURE__ */ jsx(TagInput, {
											tags: form.tags,
											onAdd: addTag,
											onRemove: removeTag
										})]
									})
								]
							}),
							/* @__PURE__ */ jsx("div", { className: "at-panel__divider" }),
							/* @__PURE__ */ jsxs("div", {
								className: "at-panel__group",
								children: [/* @__PURE__ */ jsx("h3", {
									className: "at-panel__title",
									children: "Task summary"
								}), /* @__PURE__ */ jsxs("dl", {
									className: "at-summary",
									children: [
										/* @__PURE__ */ jsxs("div", {
											className: "at-summary__row",
											children: [/* @__PURE__ */ jsx("dt", { children: "Priority" }), /* @__PURE__ */ jsxs("dd", { children: [/* @__PURE__ */ jsx("span", {
												className: "at-summary__dot",
												"data-tone": priorityTone,
												"aria-hidden": "true"
											}), priorityMeta?.label || form.priority] })]
										}),
										/* @__PURE__ */ jsxs("div", {
											className: "at-summary__row",
											children: [/* @__PURE__ */ jsx("dt", { children: "Assignee" }), /* @__PURE__ */ jsx("dd", { children: selectedEmployee?.name || "Not assigned" })]
										}),
										/* @__PURE__ */ jsxs("div", {
											className: "at-summary__row",
											children: [/* @__PURE__ */ jsx("dt", { children: "Department" }), /* @__PURE__ */ jsx("dd", { children: form.department || "Not set" })]
										}),
										/* @__PURE__ */ jsxs("div", {
											className: "at-summary__row",
											children: [/* @__PURE__ */ jsx("dt", { children: "Due date" }), /* @__PURE__ */ jsx("dd", { children: formatDateDisplay(form.dueDate) })]
										}),
										/* @__PURE__ */ jsxs("div", {
											className: "at-summary__row",
											children: [/* @__PURE__ */ jsx("dt", { children: "Attachments" }), /* @__PURE__ */ jsxs("dd", { children: [form.attachments.length, " files"] })]
										})
									]
								})]
							})
						]
					})]
				}), /* @__PURE__ */ jsxs("div", {
					className: "at-actions",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "at-actions__status",
						children: [/* @__PURE__ */ jsx("span", {
							className: "at-actions__status-main",
							children: selectedEmployee ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
								"Assigning ",
								/* @__PURE__ */ jsx("strong", { children: form.title || "this task" }),
								" to",
								" ",
								/* @__PURE__ */ jsx("strong", { children: selectedEmployee.name })
							] }) : "Pick a teammate to continue"
						}), draftSavedAt && /* @__PURE__ */ jsxs("span", {
							className: "at-actions__status-sub",
							children: ["Draft saved ", relativeFromNow(draftSavedAt)]
						})]
					}), /* @__PURE__ */ jsxs("div", {
						className: "at-actions__buttons",
						children: [
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "at-btn at-btn--subtle",
								onClick: goToTasks,
								children: "Cancel"
							}),
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "at-btn at-btn--ghost",
								onClick: saveDraft,
								children: "Save Draft"
							}),
							/* @__PURE__ */ jsx("button", {
								type: "submit",
								className: "at-btn at-btn--primary",
								disabled: !canSubmit,
								children: saving ? "Assigning…" : "Assign Task"
							})
						]
					})]
				})]
			})
		]
	});
}
function wrapSelection(textareaRef, value, onChange, before, after = before, placeholder = "text") {
	const el = textareaRef.current;
	if (!el) return;
	const start = el.selectionStart ?? value.length;
	const end = el.selectionEnd ?? value.length;
	const selected = value.slice(start, end) || placeholder;
	onChange(value.slice(0, start) + before + selected + after + value.slice(end));
	requestAnimationFrame(() => {
		el.focus();
		const cursor = start + before.length + selected.length + after.length;
		el.setSelectionRange(cursor, cursor);
	});
}
function insertLinePrefix(textareaRef, value, onChange, prefix) {
	const el = textareaRef.current;
	if (!el) return;
	const start = el.selectionStart ?? value.length;
	const lineStart = value.lastIndexOf("\n", start - 1) + 1;
	onChange(value.slice(0, lineStart) + prefix + value.slice(lineStart));
	requestAnimationFrame(() => {
		el.focus();
		const cursor = start + prefix.length;
		el.setSelectionRange(cursor, cursor);
	});
}
function DescriptionEditor({ id, value, onChange, placeholder, maxLength }) {
	const textareaRef = useRef(null);
	return /* @__PURE__ */ jsxs("div", {
		className: "at-editor",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "at-editor__toolbar",
				role: "toolbar",
				"aria-label": "Formatting",
				children: [
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "at-editor__btn at-editor__btn--bold",
						title: "Bold",
						onClick: () => wrapSelection(textareaRef, value, onChange, "**"),
						children: "B"
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "at-editor__btn at-editor__btn--italic",
						title: "Italic",
						onClick: () => wrapSelection(textareaRef, value, onChange, "_"),
						children: "I"
					}),
					/* @__PURE__ */ jsx("span", {
						className: "at-editor__divider",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "at-editor__btn",
						title: "Bullet list",
						"aria-label": "Bullet list",
						onClick: () => insertLinePrefix(textareaRef, value, onChange, "- "),
						children: "•"
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "at-editor__btn",
						title: "Numbered list",
						"aria-label": "Numbered list",
						onClick: () => insertLinePrefix(textareaRef, value, onChange, "1. "),
						children: "1."
					}),
					/* @__PURE__ */ jsx("span", {
						className: "at-editor__divider",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "at-editor__btn",
						title: "Link",
						"aria-label": "Insert link",
						onClick: () => wrapSelection(textareaRef, value, onChange, "[", "](https://)", "link text"),
						children: /* @__PURE__ */ jsx(LinkIcon, {})
					})
				]
			}),
			/* @__PURE__ */ jsx("textarea", {
				id,
				ref: textareaRef,
				className: "at-editor__textarea",
				value,
				onChange: (event) => onChange(event.target.value),
				placeholder,
				maxLength,
				"aria-label": "Description"
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "at-foot",
				children: [
					value.length,
					"/",
					maxLength
				]
			})
		]
	});
}
function AttachmentDropzone({ id, attachments, onAdd, onRemove, assigneeId, compact = false }) {
	const [dragging, setDragging] = useState(false);
	const [uploading, setUploading] = useState(false);
	const handleFiles = async (fileList) => {
		if (!fileList || !fileList.length) return;
		setUploading(true);
		try {
			onAdd(await uploadFilesToTaskStorage(fileList, assigneeId));
		} finally {
			setUploading(false);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "at-dropzone-wrap",
		children: [/* @__PURE__ */ jsxs("label", {
			className: "at-dropzone",
			htmlFor: id,
			"data-dragging": dragging,
			"data-compact": compact,
			"data-busy": uploading,
			onDragOver: (event) => {
				event.preventDefault();
				if (!uploading) setDragging(true);
			},
			onDragLeave: () => setDragging(false),
			onDrop: (event) => {
				event.preventDefault();
				setDragging(false);
				if (uploading) return;
				handleFiles(event.dataTransfer.files);
			},
			children: [
				/* @__PURE__ */ jsx(UploadIcon, {}),
				/* @__PURE__ */ jsxs("span", {
					className: "at-dropzone__text",
					children: [
						/* @__PURE__ */ jsx("strong", { children: uploading ? "Uploading…" : "Drop files here" }),
						" ",
						!uploading && "or browse",
						!compact && !uploading && /* @__PURE__ */ jsx("em", { children: "PDF, DOC, PNG, JPG" })
					]
				}),
				/* @__PURE__ */ jsx("input", {
					id,
					type: "file",
					multiple: true,
					disabled: uploading,
					onChange: (event) => {
						const { files } = event.target;
						event.target.value = "";
						handleFiles(files);
					}
				})
			]
		}), /* @__PURE__ */ jsx(AttachmentList, {
			attachments,
			onRemove
		})]
	});
}
function AttachmentList({ attachments, onRemove }) {
	if (!attachments.length) return null;
	return /* @__PURE__ */ jsx("div", {
		className: "at-attachments",
		children: attachments.map((attachment, index) => /* @__PURE__ */ jsxs("div", {
			className: "at-attachment",
			"data-error": !!attachment.error,
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "at-attachment__icon",
					children: extOf(attachment.name)
				}),
				/* @__PURE__ */ jsx("span", {
					className: "at-attachment__name",
					children: attachment.name
				}),
				attachment.error ? /* @__PURE__ */ jsx("span", {
					className: "at-attachment__error",
					children: attachment.error
				}) : /* @__PURE__ */ jsx("span", {
					className: "at-attachment__size",
					children: attachment.size
				}),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "at-attachment__remove",
					onClick: () => onRemove(index),
					"aria-label": `Remove ${attachment.name}`,
					children: "×"
				})
			]
		}, `${attachment.name}-${index}`))
	});
}
function AssigneeSelector({ employees, loading, selectedId, onSelect }) {
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const containerRef = useRef(null);
	const selected = employees.find((employee) => employee._id === selectedId);
	useEffect(() => {
		if (!open) return void 0;
		function handleClickOutside(event) {
			if (containerRef.current && !containerRef.current.contains(event.target)) setOpen(false);
		}
		document.addEventListener("mousedown", handleClickOutside);
		return () => document.removeEventListener("mousedown", handleClickOutside);
	}, [open]);
	if (loading) return /* @__PURE__ */ jsxs("div", {
		className: "at-loading",
		children: [/* @__PURE__ */ jsx("div", { className: "at-spinner" }), /* @__PURE__ */ jsx("span", { children: "Loading team…" })]
	});
	if (!employees.length) return /* @__PURE__ */ jsx("div", {
		className: "at-empty at-empty--compact",
		children: /* @__PURE__ */ jsx("p", { children: "No employees found." })
	});
	const filtered = employees.filter((employee) => {
		const q = query.trim().toLowerCase();
		if (!q) return true;
		return employee.name.toLowerCase().includes(q) || employee.email.toLowerCase().includes(q);
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "at-assignee",
		ref: containerRef,
		children: [/* @__PURE__ */ jsxs("button", {
			type: "button",
			className: "at-assignee__trigger",
			onClick: () => setOpen((prev) => !prev),
			"aria-haspopup": "listbox",
			"aria-expanded": open,
			children: [selected ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", {
				className: "at-assignee__avatar",
				children: initialsFor(selected.name)
			}), /* @__PURE__ */ jsxs("span", {
				className: "at-assignee__body",
				children: [/* @__PURE__ */ jsx("span", {
					className: "at-assignee__name",
					children: selected.name
				}), /* @__PURE__ */ jsx("span", {
					className: "at-assignee__email",
					children: selected.email
				})]
			})] }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(SearchIcon, {}), /* @__PURE__ */ jsx("span", {
				className: "at-assignee__placeholder",
				children: "Search team member…"
			})] }), /* @__PURE__ */ jsx(ChevronIcon, { open })]
		}), open && /* @__PURE__ */ jsxs("div", {
			className: "at-assignee__panel",
			role: "listbox",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "at-assignee__searchbar",
				children: [/* @__PURE__ */ jsx(SearchIcon, {}), /* @__PURE__ */ jsx("input", {
					autoFocus: true,
					className: "at-assignee__search",
					value: query,
					onChange: (event) => setQuery(event.target.value),
					placeholder: "Search team members"
				})]
			}), /* @__PURE__ */ jsxs("div", {
				className: "at-assignee__list",
				children: [filtered.length === 0 && /* @__PURE__ */ jsx("div", {
					className: "at-assignee__none",
					children: "No matches"
				}), filtered.map((employee) => /* @__PURE__ */ jsxs("button", {
					type: "button",
					className: "at-assignee__option",
					"data-active": employee._id === selectedId,
					onClick: () => {
						onSelect(employee._id);
						setOpen(false);
						setQuery("");
					},
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "at-assignee__avatar",
							children: initialsFor(employee.name)
						}),
						/* @__PURE__ */ jsxs("span", {
							className: "at-assignee__body",
							children: [/* @__PURE__ */ jsx("span", {
								className: "at-assignee__name",
								children: employee.name
							}), /* @__PURE__ */ jsx("span", {
								className: "at-assignee__email",
								children: employee.email
							})]
						}),
						employee._id === selectedId && /* @__PURE__ */ jsx("span", {
							className: "at-assignee__check",
							"aria-hidden": "true",
							children: "✓"
						})
					]
				}, employee._id))]
			})]
		})]
	});
}
function TagInput({ tags, onAdd, onRemove }) {
	const [adding, setAdding] = useState(false);
	const [value, setValue] = useState("");
	const inputRef = useRef(null);
	useEffect(() => {
		if (adding) inputRef.current?.focus();
	}, [adding]);
	const commit = () => {
		const next = value.trim();
		if (next) onAdd(next);
		setValue("");
		setAdding(false);
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "at-tagfield",
		children: [tags.map((tag) => /* @__PURE__ */ jsxs("button", {
			type: "button",
			className: "at-chip",
			"data-color": colorForTag(tag),
			onClick: () => onRemove(tag),
			"aria-label": `Remove tag ${tag}`,
			children: [tag, /* @__PURE__ */ jsx("span", {
				className: "at-chip__x",
				"aria-hidden": "true",
				children: "×"
			})]
		}, tag)), adding ? /* @__PURE__ */ jsx("input", {
			ref: inputRef,
			className: "at-tagfield__input",
			value,
			onChange: (event) => setValue(event.target.value),
			onKeyDown: (event) => {
				if (event.key === "Enter" || event.key === ",") {
					event.preventDefault();
					commit();
				}
				if (event.key === "Escape") {
					setValue("");
					setAdding(false);
				}
			},
			onBlur: commit,
			placeholder: "Tag name"
		}) : /* @__PURE__ */ jsx("button", {
			type: "button",
			className: "at-tagfield__add",
			onClick: () => setAdding(true),
			children: "+ Add tag"
		})]
	});
}
function ChevronIcon({ open }) {
	return /* @__PURE__ */ jsx("svg", {
		width: "14",
		height: "14",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2.4",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		className: "at-chevron",
		"data-open": open,
		children: /* @__PURE__ */ jsx("polyline", { points: "6 9 12 15 18 9" })
	});
}
function CalendarIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		width: "15",
		height: "15",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [/* @__PURE__ */ jsx("rect", {
			x: "3",
			y: "5",
			width: "18",
			height: "16",
			rx: "2"
		}), /* @__PURE__ */ jsx("path", { d: "M16 3v4M8 3v4M3 10h18" })]
	});
}
function UploadIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		width: "17",
		height: "17",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.8",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [/* @__PURE__ */ jsx("path", { d: "M12 16V4M12 4l-4 4M12 4l4 4" }), /* @__PURE__ */ jsx("path", { d: "M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" })]
	});
}
function LinkIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		width: "14",
		height: "14",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [/* @__PURE__ */ jsx("path", { d: "M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" }), /* @__PURE__ */ jsx("path", { d: "M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" })]
	});
}
function SearchIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		width: "14",
		height: "14",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		className: "at-search-icon",
		children: [/* @__PURE__ */ jsx("circle", {
			cx: "11",
			cy: "11",
			r: "7"
		}), /* @__PURE__ */ jsx("path", { d: "m21 21-4.3-4.3" })]
	});
}
//#endregion
export { AssignTask as default };
