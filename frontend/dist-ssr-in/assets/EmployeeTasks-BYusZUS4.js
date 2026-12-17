import { t as api } from "./api-Hy3yifFV.js";
import { h as useEmployeeAdmin } from "../entry-server.js";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/employee/EmployeeTasks.jsx
var STATUSES = [
	{
		value: "Pending",
		tone: "pending"
	},
	{
		value: "In Progress",
		tone: "in-progress"
	},
	{
		value: "Completed",
		tone: "completed"
	},
	{
		value: "Blocked",
		tone: "blocked"
	}
];
var RANGE_FILTERS = [
	{
		key: "today",
		label: "Today"
	},
	{
		key: "week",
		label: "This week"
	},
	{
		key: "month",
		label: "This month"
	},
	{
		key: "all",
		label: "All"
	}
];
var STATUS_FILTERS = [
	{
		key: "",
		label: "Any status"
	},
	{
		key: "Pending",
		label: "Pending"
	},
	{
		key: "In Progress",
		label: "In Progress"
	},
	{
		key: "Completed",
		label: "Completed"
	},
	{
		key: "Blocked",
		label: "Blocked"
	}
];
var SCOPE_TABS = [{
	key: "assigned",
	label: "Assigned to me"
}, {
	key: "created",
	label: "Assigned by me"
}];
function formatDate(value) {
	if (!value) return "-";
	return new Date(value).toLocaleDateString("en-IN", {
		day: "2-digit",
		month: "short",
		year: "numeric"
	});
}
function initialsFor(name = "") {
	return name.split(" ").filter(Boolean).map((part) => part[0]).join("").toUpperCase().slice(0, 2) || "-";
}
function extOf(name = "") {
	const dot = name.lastIndexOf(".");
	return dot >= 0 ? name.slice(dot + 1).toUpperCase().slice(0, 4) : "FILE";
}
function hasText(value) {
	return Boolean(String(value || "").trim());
}
function relativeFromTimestamp(value) {
	if (!value) return "just now";
	const diffMs = Math.max(0, Date.now() - new Date(value).getTime());
	const minutes = Math.round(diffMs / 6e4);
	if (minutes < 1) return "just now";
	if (minutes === 1) return "1 minute ago";
	if (minutes < 60) return `${minutes} minutes ago`;
	const hours = Math.round(minutes / 60);
	if (hours < 24) return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
	const days = Math.round(hours / 24);
	return days === 1 ? "1 day ago" : `${days} days ago`;
}
function flagClassForPriority(priority) {
	const value = String(priority || "Medium").toLowerCase();
	if (value === "urgent" || value === "critical") return "crit";
	if (value === "high") return "high";
	if (value === "low") return "low";
	return "med";
}
function statusTone(status) {
	return String(status || "Pending").toLowerCase().replace(/\s+/g, "-");
}
function dueInfo(dueDate, status) {
	if (status === "Completed") return {
		label: "Completed",
		tone: "done"
	};
	if (!dueDate) return null;
	const due = new Date(dueDate);
	const now = /* @__PURE__ */ new Date();
	due.setHours(0, 0, 0, 0);
	now.setHours(0, 0, 0, 0);
	const diff = Math.round((due - now) / (1e3 * 60 * 60 * 24));
	if (diff < 0) return {
		label: `Overdue by ${Math.abs(diff)}d`,
		tone: "overdue"
	};
	if (diff === 0) return {
		label: "Due today",
		tone: "soon"
	};
	if (diff <= 2) return {
		label: `${diff}d left`,
		tone: "soon"
	};
	return {
		label: `${diff}d left`,
		tone: "ok"
	};
}
function EmployeeTasks() {
	const { taskId } = useParams();
	if (taskId) return /* @__PURE__ */ jsx(EmployeeTaskDetails, { taskId });
	return /* @__PURE__ */ jsx(EmployeeTaskList, {});
}
function EmployeeTaskList() {
	const navigate = useNavigate();
	const [scope, setScope] = useState("assigned");
	const [range, setRange] = useState("today");
	const [status, setStatus] = useState("");
	const [tasks, setTasks] = useState([]);
	const [loading, setLoading] = useState(true);
	const [message, setMessage] = useState({
		type: "",
		text: ""
	});
	const viewingCreated = scope === "created";
	const stats = useMemo(() => ({
		total: tasks.length,
		pending: tasks.filter((task) => task.status !== "Completed").length,
		completed: tasks.filter((task) => task.status === "Completed").length
	}), [tasks]);
	useEffect(() => {
		setLoading(true);
		const params = new URLSearchParams({
			scope,
			range
		});
		if (status) params.set("status", status);
		api.get(`/api/employee-admin/tasks?${params.toString()}`).then((res) => setTasks(res.data || [])).catch(() => setMessage({
			type: "error",
			text: "Could not load tasks."
		})).finally(() => setLoading(false));
	}, [
		scope,
		range,
		status
	]);
	const handleScopeChange = (key) => {
		setScope(key);
		setRange(key === "created" ? "all" : "today");
		setStatus("");
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "et-page",
		children: [
			/* @__PURE__ */ jsxs("header", {
				className: "et-header",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "et-eyebrow",
						children: "Task Master"
					}),
					/* @__PURE__ */ jsx("h1", {
						className: "et-title",
						children: "My tasks"
					}),
					/* @__PURE__ */ jsx("p", {
						className: "et-sub",
						children: "Task cards show the task name and description. Open a card to view every detail."
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "et-stats",
				children: [
					/* @__PURE__ */ jsx(StatCard, {
						label: viewingCreated ? "Assigned by me" : "Assigned to me",
						value: stats.total,
						tone: "blue",
						icon: /* @__PURE__ */ jsx(TaskIcon, {})
					}),
					/* @__PURE__ */ jsx(StatCard, {
						label: "Open",
						value: stats.pending,
						tone: "amber",
						icon: /* @__PURE__ */ jsx(ClockIcon, {})
					}),
					/* @__PURE__ */ jsx(StatCard, {
						label: "Completed",
						value: stats.completed,
						tone: "green",
						icon: /* @__PURE__ */ jsx(CheckIcon, {})
					})
				]
			}),
			message.text && /* @__PURE__ */ jsx("div", {
				className: `et-alert et-alert--${message.type === "success" ? "success" : "error"}`,
				children: message.text
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "et-toolbar",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "et-scope-row",
					children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h2", {
						className: "et-scope-title",
						children: viewingCreated ? "Tasks assigned by me" : "Tasks assigned to me"
					}), /* @__PURE__ */ jsx("div", {
						className: "et-scope-sub",
						children: viewingCreated ? "Open any card to inspect the full handoff." : "Open any assigned card to inspect the full task."
					})] }), /* @__PURE__ */ jsx("div", {
						className: "et-tabs",
						role: "tablist",
						"aria-label": "Task scope",
						children: SCOPE_TABS.map((item) => /* @__PURE__ */ jsx("button", {
							type: "button",
							role: "tab",
							"aria-selected": scope === item.key,
							"data-active": scope === item.key,
							className: "et-tab",
							onClick: () => handleScopeChange(item.key),
							children: item.label
						}, item.key))
					})]
				}), /* @__PURE__ */ jsxs("div", {
					className: "et-filter-row",
					children: [/* @__PURE__ */ jsx("div", {
						className: "et-tabs",
						role: "tablist",
						"aria-label": "Date range",
						children: RANGE_FILTERS.map((item) => /* @__PURE__ */ jsx("button", {
							type: "button",
							role: "tab",
							"aria-selected": range === item.key,
							"data-active": range === item.key,
							className: "et-tab",
							onClick: () => setRange(item.key),
							children: item.label
						}, item.key))
					}), /* @__PURE__ */ jsx("select", {
						value: status,
						onChange: (event) => setStatus(event.target.value),
						className: "et-select",
						"aria-label": "Filter by status",
						children: STATUS_FILTERS.map((item) => /* @__PURE__ */ jsx("option", {
							value: item.key,
							children: item.label
						}, item.label))
					})]
				})]
			}),
			loading ? /* @__PURE__ */ jsxs("div", {
				className: "et-loading",
				children: [/* @__PURE__ */ jsx("div", { className: "et-spinner" }), /* @__PURE__ */ jsx("span", { children: "Loading tasks..." })]
			}) : tasks.length === 0 ? /* @__PURE__ */ jsxs("div", {
				className: "et-empty",
				children: [/* @__PURE__ */ jsx("h3", { children: "No tasks found" }), /* @__PURE__ */ jsx("p", { children: "Change the filters to see other tasks." })]
			}) : /* @__PURE__ */ jsx("div", {
				className: "et-summary-grid",
				children: tasks.map((task) => /* @__PURE__ */ jsx(TaskSummaryCard, {
					task,
					onOpen: () => navigate(`/employee-dashboard/my-tasks/${task._id}`, { state: { task } })
				}, task._id))
			})
		]
	});
}
function EmployeeTaskDetails({ taskId }) {
	const navigate = useNavigate();
	const location = useLocation();
	const { employeeAdmin } = useEmployeeAdmin();
	const [task, setTask] = useState(location.state?.task || null);
	const [loading, setLoading] = useState(!location.state?.task);
	const [message, setMessage] = useState({
		type: "",
		text: ""
	});
	const currentUserId = employeeAdmin?._id || employeeAdmin?.id;
	useEffect(() => {
		let active = true;
		const fetchTask = ({ showSpinner }) => {
			if (showSpinner) setLoading(true);
			return api.get(`/api/employee-admin/tasks/${taskId}`).then((res) => {
				if (!active) return;
				setTask(res.data);
			}).catch((err) => {
				if (!active) return;
				if (showSpinner && location.state?.task) {
					setTask(location.state.task);
					setMessage({
						type: "",
						text: ""
					});
					return;
				}
				if (showSpinner) setMessage({
					type: "error",
					text: err.response?.data?.msg || "Could not load task details."
				});
			}).finally(() => {
				if (active) setLoading(false);
			});
		};
		fetchTask({ showSpinner: !task });
		const onFocus = () => fetchTask({ showSpinner: false });
		window.addEventListener("focus", onFocus);
		const intervalId = window.setInterval(onFocus, 15e3);
		return () => {
			active = false;
			window.removeEventListener("focus", onFocus);
			window.clearInterval(intervalId);
		};
	}, [taskId]);
	const updateStatus = async (nextStatus) => {
		setMessage({
			type: "",
			text: ""
		});
		try {
			setTask((await api.put(`/api/employee-admin/tasks/${taskId}/status`, { status: nextStatus })).data);
			setMessage({
				type: "success",
				text: "Task status updated."
			});
		} catch (err) {
			setMessage({
				type: "error",
				text: err.response?.data?.msg || "Could not update task status."
			});
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "et-page et-page--detail",
		children: [
			/* @__PURE__ */ jsxs("button", {
				type: "button",
				className: "et-back-link",
				onClick: () => navigate("/employee-dashboard/my-tasks"),
				children: [/* @__PURE__ */ jsx(BackIcon, {}), "My Tasks"]
			}),
			message.text && /* @__PURE__ */ jsx("div", {
				className: `et-alert et-alert--${message.type === "success" ? "success" : "error"}`,
				children: message.text
			}),
			loading ? /* @__PURE__ */ jsxs("div", {
				className: "et-loading",
				children: [/* @__PURE__ */ jsx("div", { className: "et-spinner" }), /* @__PURE__ */ jsx("span", { children: "Loading task details..." })]
			}) : !task ? /* @__PURE__ */ jsxs("div", {
				className: "et-empty",
				children: [/* @__PURE__ */ jsx("h3", { children: "Task not found" }), /* @__PURE__ */ jsx("p", { children: "The task may have been removed or you may not have access." })]
			}) : /* @__PURE__ */ jsx(TaskWorkspace, {
				task,
				currentUserId,
				onStatusChange: updateStatus,
				onTaskChange: setTask
			})
		]
	});
}
function TaskWorkspace({ task, currentUserId, onStatusChange, onTaskChange }) {
	return /* @__PURE__ */ jsx(TaskSidebar, {
		task,
		canUpdate: String(task.assignedTo?._id) === String(currentUserId),
		onStatusChange,
		onTaskChange
	});
}
function TaskSidebar({ task, canUpdate = false, onStatusChange = () => {}, onTaskChange = () => {} }) {
	const attachments = task.attachments || [];
	dueInfo(task.dueDate, task.status);
	const subtasks = (task.subtasks || []).map((s) => ({
		...s,
		completed: !!s.completed
	}));
	const comments = task.comments && task.comments.length ? task.comments : hasText(task.comment) ? [{
		_id: "legacy-comment",
		text: task.comment,
		author: { name: task.createdBy?.name },
		createdAt: task.createdAt
	}] : [];
	const [newSubtask, setNewSubtask] = useState("");
	const [addingSubtask, setAddingSubtask] = useState(false);
	const [newComment, setNewComment] = useState("");
	const [postingComment, setPostingComment] = useState(false);
	const [actionError, setActionError] = useState("");
	const [pendingSubtaskState, setPendingSubtaskState] = useState({});
	const completedCount = subtasks.filter((s) => pendingSubtaskState[s._id] ?? s.completed).length;
	const toggleSubtask = async (subtaskId, nextCompleted) => {
		setActionError("");
		setPendingSubtaskState((prev) => ({
			...prev,
			[subtaskId]: nextCompleted
		}));
		try {
			onTaskChange((await api.put(`/api/employee-admin/tasks/${task._id}/subtasks/${subtaskId}`, { completed: nextCompleted })).data);
		} catch (err) {
			setActionError(err.response?.data?.msg || "Could not update the subtask.");
		} finally {
			setPendingSubtaskState((prev) => {
				const next = { ...prev };
				delete next[subtaskId];
				return next;
			});
		}
	};
	const addSubtask = async (event) => {
		event.preventDefault();
		const title = newSubtask.trim();
		if (!title || addingSubtask) return;
		setAddingSubtask(true);
		setActionError("");
		try {
			onTaskChange((await api.post(`/api/employee-admin/tasks/${task._id}/subtasks`, { title })).data);
			setNewSubtask("");
		} catch (err) {
			setActionError(err.response?.data?.msg || "Could not add the subtask.");
		} finally {
			setAddingSubtask(false);
		}
	};
	const postComment = async (event) => {
		event.preventDefault();
		const text = newComment.trim();
		if (!text || postingComment) return;
		setPostingComment(true);
		setActionError("");
		try {
			onTaskChange((await api.post(`/api/employee-admin/tasks/${task._id}/comments`, { text })).data);
			setNewComment("");
		} catch (err) {
			setActionError(err.response?.data?.msg || "Could not post the comment.");
		} finally {
			setPostingComment(false);
		}
	};
	return /* @__PURE__ */ jsx(Fragment$1, { children: /* @__PURE__ */ jsx("div", {
		className: "stage",
		children: /* @__PURE__ */ jsx("div", {
			id: "d3",
			children: /* @__PURE__ */ jsxs("div", {
				className: "content",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "tagline",
						children: "task record — technical"
					}),
					/* @__PURE__ */ jsx("h1", { children: task.title || "Untitled task" }),
					/* @__PURE__ */ jsxs("div", {
						className: "status-strip",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "stat",
								children: [/* @__PURE__ */ jsx("div", {
									className: "k",
									children: "priority"
								}), /* @__PURE__ */ jsx("div", {
									className: "v",
									children: /* @__PURE__ */ jsx("span", {
										className: `flag ${flagClassForPriority(task.priority)}`,
										children: task.priority || "Medium"
									})
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "stat",
								children: [/* @__PURE__ */ jsx("div", {
									className: "k",
									children: "department"
								}), /* @__PURE__ */ jsxs("div", {
									className: "v",
									children: [" ", task.department || "General"]
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "stat",
								children: [/* @__PURE__ */ jsx("div", {
									className: "k",
									children: "assignee"
								}), /* @__PURE__ */ jsxs("div", {
									className: "v",
									children: [" ", task.assignedTo?.name || "-"]
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "stat",
								children: [/* @__PURE__ */ jsx("div", {
									className: "k",
									children: "start"
								}), /* @__PURE__ */ jsxs("div", {
									className: "v",
									children: [" ", formatDate(task.startDate)]
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "stat",
								children: [/* @__PURE__ */ jsx("div", {
									className: "k",
									children: "due"
								}), /* @__PURE__ */ jsx("div", {
									className: "v",
									style: { color: "#b3271c" },
									children: formatDate(task.dueDate)
								})]
							})
						]
					}),
					/* @__PURE__ */ jsx("div", {
						className: "sec-title",
						children: "status"
					}),
					/* @__PURE__ */ jsx("div", {
						className: "status-set",
						role: "radiogroup",
						"aria-label": "Update status",
						children: STATUSES.map((option) => /* @__PURE__ */ jsx("button", {
							type: "button",
							role: "radio",
							"aria-checked": task.status === option.value,
							"data-active": task.status === option.value,
							"data-tone": option.tone,
							className: "status-opt",
							disabled: !canUpdate,
							onClick: () => task.status !== option.value && onStatusChange(option.value),
							children: option.value
						}, option.value))
					}),
					!canUpdate && /* @__PURE__ */ jsx("p", {
						className: "status-note",
						children: "Only the assignee can change this."
					}),
					/* @__PURE__ */ jsx("div", {
						className: "sec-title",
						children: "description"
					}),
					/* @__PURE__ */ jsx("p", {
						className: "desc",
						children: task.description
					}),
					actionError && /* @__PURE__ */ jsx("div", {
						className: "et-alert et-alert--error",
						children: actionError
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "sec-title",
						children: [
							"subtasks (",
							completedCount,
							"/",
							subtasks.length,
							")"
						]
					}),
					subtasks.length > 0 ? /* @__PURE__ */ jsx("div", {
						className: "subtask-list",
						children: subtasks.map((subtask) => {
							const isDone = pendingSubtaskState[subtask._id] ?? subtask.completed;
							return /* @__PURE__ */ jsxs("label", {
								className: "subtask-row",
								children: [
									/* @__PURE__ */ jsx("input", {
										type: "checkbox",
										checked: isDone,
										disabled: !canUpdate,
										onChange: (e) => toggleSubtask(subtask._id, e.target.checked)
									}),
									/* @__PURE__ */ jsx("span", {
										className: "subtask-row__title",
										"data-done": isDone,
										children: subtask.title || "Untitled subtask"
									}),
									subtask.assignedTo?.name && /* @__PURE__ */ jsx("span", {
										className: "subtask-row__assignee",
										children: subtask.assignedTo.name
									})
								]
							}, subtask._id);
						})
					}) : /* @__PURE__ */ jsx(EmptyValue, { text: "No subtasks added" }),
					/* @__PURE__ */ jsxs("form", {
						className: "subtask-add",
						onSubmit: addSubtask,
						children: [/* @__PURE__ */ jsx("input", {
							type: "text",
							value: newSubtask,
							onChange: (e) => setNewSubtask(e.target.value),
							placeholder: "Add a subtask"
						}), /* @__PURE__ */ jsx("button", {
							type: "submit",
							disabled: addingSubtask || !newSubtask.trim(),
							children: "Add"
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "sec-title",
						children: [
							"attachments (",
							attachments.length,
							")"
						]
					}),
					/* @__PURE__ */ jsx("div", {
						className: "file-row",
						children: /* @__PURE__ */ jsx(AttachmentList, {
							attachments,
							taskId: task._id
						})
					}),
					/* @__PURE__ */ jsx("div", {
						className: "sec-title",
						children: "comments"
					}),
					comments.length > 0 ? /* @__PURE__ */ jsx("div", {
						className: "comment-list",
						children: comments.map((comment) => /* @__PURE__ */ jsxs("div", {
							className: "comment-row",
							children: [/* @__PURE__ */ jsx("span", {
								className: "comment-row__avatar",
								children: initialsFor(comment.author?.name)
							}), /* @__PURE__ */ jsxs("div", {
								className: "comment-row__body",
								children: [/* @__PURE__ */ jsx("p", {
									className: "comment-row__text",
									children: comment.text
								}), /* @__PURE__ */ jsxs("span", {
									className: "comment-row__meta",
									children: [
										comment.author?.name || "Unknown",
										" ·",
										" ",
										relativeFromTimestamp(comment.createdAt)
									]
								})]
							})]
						}, comment._id))
					}) : /* @__PURE__ */ jsx(EmptyValue, { text: "No comments yet" }),
					/* @__PURE__ */ jsxs("form", {
						className: "comment-add",
						onSubmit: postComment,
						children: [/* @__PURE__ */ jsx("input", {
							type: "text",
							value: newComment,
							onChange: (e) => setNewComment(e.target.value),
							placeholder: "Write a comment..."
						}), /* @__PURE__ */ jsx("button", {
							type: "submit",
							disabled: postingComment || !newComment.trim(),
							children: "Post"
						})]
					})
				]
			})
		})
	}) });
}
function TaskSummaryCard({ task, onOpen }) {
	return /* @__PURE__ */ jsxs("button", {
		type: "button",
		className: "et-summary-card",
		onClick: onOpen,
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "et-summary-card__top",
				children: [/* @__PURE__ */ jsx("h3", { children: task.title || "Untitled task" }), /* @__PURE__ */ jsx("span", {
					className: `et-pill et-pill--${statusTone(task.status)}`,
					children: task.status || "Pending"
				})]
			}),
			/* @__PURE__ */ jsx("p", { children: hasText(task.description) ? task.description : "No description added." }),
			/* @__PURE__ */ jsx("span", {
				className: "et-summary-card__open",
				children: "Open details"
			})
		]
	});
}
function EmptyValue({ text = "Not added" }) {
	return /* @__PURE__ */ jsx("div", {
		className: "et-empty-value",
		children: text
	});
}
function isImageAttachment(attachment) {
	if (attachment.type) return attachment.type.startsWith("image/");
	return /\.(png|jpe?g|gif|webp)$/i.test(attachment.name || "");
}
function useSignedAttachmentUrl(taskId, fileKey) {
	const [url, setUrl] = useState("");
	const [failed, setFailed] = useState(false);
	useEffect(() => {
		let alive = true;
		setUrl("");
		setFailed(false);
		if (!taskId || !fileKey) return void 0;
		api.get(`/api/employee-admin/tasks/${taskId}/attachments/access-url`, { params: { key: fileKey } }).then((res) => {
			if (alive) setUrl(res.data?.url || "");
		}).catch(() => {
			if (alive) setFailed(true);
		});
		return () => {
			alive = false;
		};
	}, [taskId, fileKey]);
	return {
		url,
		failed
	};
}
function AttachmentList({ attachments, taskId }) {
	if (!attachments.length) return /* @__PURE__ */ jsx(EmptyValue, { text: "No attachments added" });
	return /* @__PURE__ */ jsx("div", {
		className: "et-attachments",
		children: attachments.map((attachment, index) => /* @__PURE__ */ jsx(AttachmentRow, {
			attachment,
			taskId
		}, `${attachment.name}-${index}`))
	});
}
function AttachmentRow({ attachment, taskId }) {
	const { url, failed } = useSignedAttachmentUrl(taskId, attachment.key);
	const content = /* @__PURE__ */ jsxs(Fragment$1, { children: [
		isImageAttachment(attachment) && url ? /* @__PURE__ */ jsx("img", {
			decoding: "async",
			className: "et-attachment__thumb",
			src: url,
			alt: attachment.name
		}) : /* @__PURE__ */ jsx("span", {
			className: "et-attachment__icon",
			children: extOf(attachment.name)
		}),
		/* @__PURE__ */ jsx("span", {
			className: "et-attachment__name",
			title: attachment.name,
			children: attachment.name
		}),
		failed ? /* @__PURE__ */ jsx("span", {
			className: "et-attachment__error",
			children: "Unavailable"
		}) : attachment.size && /* @__PURE__ */ jsx("span", {
			className: "et-attachment__size",
			children: attachment.size
		})
	] });
	if (!attachment.key) return /* @__PURE__ */ jsx("div", {
		className: "et-attachment",
		children: content
	});
	return /* @__PURE__ */ jsx("a", {
		className: "et-attachment et-attachment--link",
		href: url || void 0,
		target: "_blank",
		rel: "noopener noreferrer",
		onClick: (event) => {
			if (!url) event.preventDefault();
		},
		children: content
	});
}
function StatCard({ label, value, tone, icon }) {
	return /* @__PURE__ */ jsxs("div", {
		className: `et-stat et-stat--${tone}`,
		children: [/* @__PURE__ */ jsx("div", {
			className: "et-stat__icon",
			children: icon
		}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
			className: "et-stat__value",
			children: value
		}), /* @__PURE__ */ jsx("div", {
			className: "et-stat__label",
			children: label
		})] })]
	});
}
function TaskIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		width: "22",
		height: "22",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [/* @__PURE__ */ jsx("path", { d: "M9 11l3 3L22 4" }), /* @__PURE__ */ jsx("path", { d: "M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" })]
	});
}
function ClockIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		width: "22",
		height: "22",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [/* @__PURE__ */ jsx("circle", {
			cx: "12",
			cy: "12",
			r: "10"
		}), /* @__PURE__ */ jsx("polyline", { points: "12 6 12 12 16 14" })]
	});
}
function CheckIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		width: "22",
		height: "22",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [/* @__PURE__ */ jsx("path", { d: "M22 11.08V12a10 10 0 1 1-5.93-9.14" }), /* @__PURE__ */ jsx("polyline", { points: "22 4 12 14.01 9 11.01" })]
	});
}
function BackIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		width: "16",
		height: "16",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [/* @__PURE__ */ jsx("path", { d: "M19 12H5" }), /* @__PURE__ */ jsx("path", { d: "M12 19l-7-7 7-7" })]
	});
}
//#endregion
export { EmployeeTasks as default };
