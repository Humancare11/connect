import { t as api } from "./api-Hy3yifFV.js";
import { h as useEmployeeAdmin } from "../entry-server.js";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/employee/EmployeeDashboard.jsx
var PLACEHOLDER_CARDS = [
	{
		label: "Assigned Tasks",
		icon: TaskIcon,
		color: "blue"
	},
	{
		label: "Pending Actions",
		icon: ClockIcon,
		color: "amber"
	},
	{
		label: "Completed Today",
		icon: CheckIcon,
		color: "green"
	}
];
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
function UserIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		width: "22",
		height: "22",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.8",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [/* @__PURE__ */ jsx("path", { d: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" }), /* @__PURE__ */ jsx("circle", {
			cx: "12",
			cy: "7",
			r: "4"
		})]
	});
}
function EmployeeAdminDashboard() {
	const navigate = useNavigate();
	const { employeeAdmin } = useEmployeeAdmin();
	const [info, setInfo] = useState(null);
	const [tasks, setTasks] = useState([]);
	const [loading, setLoading] = useState(true);
	useEffect(() => {
		Promise.all([api.get("/api/employee-admin/dashboard"), api.get("/api/employee-admin/tasks?scope=assigned")]).then(([profileRes, tasksRes]) => {
			setInfo(profileRes.data);
			setTasks(tasksRes.data || []);
		}).catch(() => {}).finally(() => setLoading(false));
	}, []);
	const memberSince = info?.memberSince ? new Date(info.memberSince).toLocaleDateString("en-IN", {
		day: "numeric",
		month: "long",
		year: "numeric"
	}) : null;
	return /* @__PURE__ */ jsxs("div", { children: [
		/* @__PURE__ */ jsxs("div", {
			className: "ead-header",
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "ead-eyebrow",
					children: "Employee Admin Portal"
				}),
				/* @__PURE__ */ jsxs("h1", {
					className: "ead-title",
					children: ["Welcome back, ", employeeAdmin?.name?.split(" ")[0] || "Admin"]
				}),
				/* @__PURE__ */ jsx("p", {
					className: "ead-sub",
					children: "Here's an overview of your workspace. More features are on their way."
				})
			]
		}),
		/* @__PURE__ */ jsx("div", {
			className: "ead-stats",
			children: PLACEHOLDER_CARDS.map(({ label, icon: Icon, color }) => {
				const value = label === "Assigned Tasks" ? tasks.length : label === "Pending Actions" ? tasks.filter((task) => task.status !== "Completed").length : tasks.filter((task) => task.status === "Completed").length;
				return /* @__PURE__ */ jsxs("div", {
					role: "button",
					tabIndex: 0,
					onKeyDown: (e) => {
						if (e.target !== e.currentTarget) return;
						if (e.key === "Enter" || e.key === " ") {
							e.preventDefault();
							(() => navigate("/employee-dashboard/my-tasks"))(e);
						}
					},
					className: `ead-stat ead-stat--${color}`,
					style: { cursor: "pointer" },
					onClick: () => navigate("/employee-dashboard/my-tasks"),
					children: [
						/* @__PURE__ */ jsx("div", {
							className: "ead-stat-icon",
							children: /* @__PURE__ */ jsx(Icon, {})
						}),
						/* @__PURE__ */ jsx("div", {
							className: "ead-stat-value",
							children: value
						}),
						/* @__PURE__ */ jsx("div", {
							className: "ead-stat-label",
							children: label
						})
					]
				}, label);
			})
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "ead-card",
			style: { marginBottom: 24 },
			children: [/* @__PURE__ */ jsx("div", {
				className: "ead-card-header",
				children: /* @__PURE__ */ jsx("h2", {
					className: "ead-card-title",
					children: "Employee Admin Profile"
				})
			}), loading ? /* @__PURE__ */ jsxs("div", {
				className: "ead-loading",
				style: {
					border: "none",
					boxShadow: "none",
					borderRadius: 0
				},
				children: [/* @__PURE__ */ jsx("div", { className: "ead-spinner" }), /* @__PURE__ */ jsx("span", { children: "Loading profile..." })]
			}) : /* @__PURE__ */ jsx("div", {
				className: "ead-table-wrap",
				children: /* @__PURE__ */ jsx("table", {
					className: "ead-table",
					children: /* @__PURE__ */ jsx("tbody", { children: /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("td", {
							style: { width: 72 },
							children: /* @__PURE__ */ jsx("div", {
								className: "ead-avatar",
								children: /* @__PURE__ */ jsx(UserIcon, {})
							})
						}),
						/* @__PURE__ */ jsxs("td", { children: [/* @__PURE__ */ jsx("strong", { children: info?.name || employeeAdmin?.name }), /* @__PURE__ */ jsx("div", {
							style: {
								color: "#6b7ca3",
								fontSize: 13,
								marginTop: 4
							},
							children: info?.email || employeeAdmin?.email
						})] }),
						/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("span", {
							className: "ead-badge ead-badge--open",
							children: "Employee Admin"
						}) }),
						/* @__PURE__ */ jsx("td", {
							style: { color: "#6b7ca3" },
							children: memberSince ? `Member since ${memberSince}` : "Member since unavailable"
						})
					] }) })
				})
			})]
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "ead-card",
			children: [/* @__PURE__ */ jsx("div", {
				className: "ead-card-header",
				children: /* @__PURE__ */ jsx("h2", {
					className: "ead-card-title",
					children: "Workspace"
				})
			}), /* @__PURE__ */ jsx("div", {
				style: { padding: "20px 22px" },
				children: /* @__PURE__ */ jsxs("div", {
					className: "ead-grid",
					children: [PLACEHOLDER_CARDS.map(({ label, icon: Icon }) => /* @__PURE__ */ jsxs("div", {
						role: "button",
						tabIndex: 0,
						onKeyDown: (e) => {
							if (e.target !== e.currentTarget) return;
							if (e.key === "Enter" || e.key === " ") {
								e.preventDefault();
								(() => navigate("/employee-dashboard/my-tasks"))(e);
							}
						},
						className: "ead-action-card",
						onClick: () => navigate("/employee-dashboard/my-tasks"),
						children: [
							/* @__PURE__ */ jsx("div", {
								className: "ead-action-icon",
								children: /* @__PURE__ */ jsx(Icon, {})
							}),
							/* @__PURE__ */ jsx("div", {
								className: "ead-action-label",
								children: label
							}),
							/* @__PURE__ */ jsx("div", {
								className: "ead-action-sub",
								children: "Open Task Master"
							})
						]
					}, label)), /* @__PURE__ */ jsxs("div", {
						role: "button",
						tabIndex: 0,
						onKeyDown: (e) => {
							if (e.target !== e.currentTarget) return;
							if (e.key === "Enter" || e.key === " ") {
								e.preventDefault();
								(() => navigate("/employee-dashboard/assign-task"))(e);
							}
						},
						className: "ead-action-card",
						onClick: () => navigate("/employee-dashboard/assign-task"),
						children: [
							/* @__PURE__ */ jsx("div", {
								className: "ead-action-icon",
								children: /* @__PURE__ */ jsxs("svg", {
									width: "28",
									height: "28",
									viewBox: "0 0 24 24",
									fill: "none",
									stroke: "currentColor",
									strokeWidth: "1.8",
									strokeLinecap: "round",
									strokeLinejoin: "round",
									children: [
										/* @__PURE__ */ jsx("path", { d: "M20 7h-9" }),
										/* @__PURE__ */ jsx("path", { d: "M14 17H5" }),
										/* @__PURE__ */ jsx("circle", {
											cx: "17",
											cy: "17",
											r: "3"
										}),
										/* @__PURE__ */ jsx("circle", {
											cx: "7",
											cy: "7",
											r: "3"
										})
									]
								})
							}),
							/* @__PURE__ */ jsx("div", {
								className: "ead-action-label",
								children: "Assign Task"
							}),
							/* @__PURE__ */ jsx("div", {
								className: "ead-action-sub",
								children: "Create tasks and track assigned work."
							})
						]
					})]
				})
			})]
		})
	] });
}
//#endregion
export { EmployeeAdminDashboard as default };
