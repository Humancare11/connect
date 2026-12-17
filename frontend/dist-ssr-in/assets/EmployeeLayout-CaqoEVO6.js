import { a as ErrorBoundary, h as useEmployeeAdmin } from "../entry-server.js";
/* empty css                        */
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/employee/EmployeeLayout.jsx
var EA_NAV_ITEMS = [{
	section: "Overview",
	items: [{
		path: "/employee-dashboard",
		label: "Dashboard",
		icon: DashboardIcon
	}]
}, {
	section: "Task Master",
	items: [{
		path: "/employee-dashboard/my-tasks",
		label: "My Tasks",
		icon: TasksIcon
	}, {
		path: "/employee-dashboard/assign-task",
		label: "Assign Task",
		icon: AssignTaskIcon
	}]
}];
function DashboardIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		width: "17",
		height: "17",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.8",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [
			/* @__PURE__ */ jsx("rect", {
				x: "3",
				y: "3",
				width: "7",
				height: "7",
				rx: "1"
			}),
			/* @__PURE__ */ jsx("rect", {
				x: "14",
				y: "3",
				width: "7",
				height: "7",
				rx: "1"
			}),
			/* @__PURE__ */ jsx("rect", {
				x: "3",
				y: "14",
				width: "7",
				height: "7",
				rx: "1"
			}),
			/* @__PURE__ */ jsx("rect", {
				x: "14",
				y: "14",
				width: "7",
				height: "7",
				rx: "1"
			})
		]
	});
}
function HamburgerIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		width: "20",
		height: "20",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [
			/* @__PURE__ */ jsx("line", {
				x1: "3",
				y1: "6",
				x2: "21",
				y2: "6"
			}),
			/* @__PURE__ */ jsx("line", {
				x1: "3",
				y1: "12",
				x2: "21",
				y2: "12"
			}),
			/* @__PURE__ */ jsx("line", {
				x1: "3",
				y1: "18",
				x2: "21",
				y2: "18"
			})
		]
	});
}
function TasksIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		width: "17",
		height: "17",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.8",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [/* @__PURE__ */ jsx("path", { d: "M9 11l3 3L22 4" }), /* @__PURE__ */ jsx("path", { d: "M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" })]
	});
}
function AssignTaskIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		width: "17",
		height: "17",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.8",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [
			/* @__PURE__ */ jsx("path", { d: "M12 5v14" }),
			/* @__PURE__ */ jsx("path", { d: "M5 12h14" }),
			/* @__PURE__ */ jsx("path", { d: "M4 4h16v16H4z" })
		]
	});
}
function EmployeeAdminLayout({ children }) {
	const { employeeAdmin, logout } = useEmployeeAdmin();
	const navigate = useNavigate();
	const location = useLocation();
	const [sidebarOpen, setSidebarOpen] = useState(false);
	const handleLogout = async () => {
		await logout();
		navigate("/employee-login", { replace: true });
	};
	const initials = employeeAdmin?.name ? employeeAdmin.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2) : "EA";
	const pageTitle = EA_NAV_ITEMS.flatMap((section) => section.items).find((item) => item.path === location.pathname)?.label || "Employee Admin";
	return /* @__PURE__ */ jsxs("div", {
		className: "ad-root",
		children: [
			sidebarOpen && /* @__PURE__ */ jsx("div", {
				style: {
					position: "fixed",
					inset: 0,
					background: "rgba(0,0,0,.4)",
					zIndex: 199
				},
				onClick: () => setSidebarOpen(false)
			}),
			/* @__PURE__ */ jsxs("aside", {
				className: `ad-sidebar${sidebarOpen ? " open" : ""}`,
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "ad-profile",
						children: [/* @__PURE__ */ jsx("div", {
							className: "ad-profile-avatar",
							children: initials
						}), /* @__PURE__ */ jsxs("div", {
							className: "ad-profile-info",
							children: [/* @__PURE__ */ jsx("div", {
								className: "ad-profile-name",
								children: employeeAdmin?.name
							}), /* @__PURE__ */ jsx("div", {
								className: "ad-profile-role",
								children: "Employee Admin"
							})]
						})]
					}),
					/* @__PURE__ */ jsx("nav", {
						className: "ad-nav",
						children: EA_NAV_ITEMS.map((section) => /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
							className: "ad-nav-section-label",
							children: section.section
						}), section.items.map((item) => {
							const Icon = item.icon;
							const active = location.pathname === item.path;
							return /* @__PURE__ */ jsxs(Link, {
								to: item.path,
								className: `ad-nav-item${active ? " active" : ""}`,
								onClick: () => setSidebarOpen(false),
								children: [/* @__PURE__ */ jsx("span", {
									className: "ad-nav-icon",
									children: /* @__PURE__ */ jsx(Icon, {})
								}), item.label]
							}, item.path);
						})] }, section.section))
					}),
					/* @__PURE__ */ jsx("div", {
						className: "ad-sidebar-footer",
						children: /* @__PURE__ */ jsxs("button", {
							className: "ad-logout-btn",
							onClick: handleLogout,
							children: [/* @__PURE__ */ jsxs("svg", {
								width: "16",
								height: "16",
								viewBox: "0 0 24 24",
								fill: "none",
								stroke: "currentColor",
								strokeWidth: "1.8",
								strokeLinecap: "round",
								strokeLinejoin: "round",
								children: [
									/* @__PURE__ */ jsx("path", { d: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" }),
									/* @__PURE__ */ jsx("polyline", { points: "16 17 21 12 16 7" }),
									/* @__PURE__ */ jsx("line", {
										x1: "21",
										y1: "12",
										x2: "9",
										y2: "12"
									})
								]
							}), "Sign Out"]
						})
					})
				]
			}),
			/* @__PURE__ */ jsxs("main", {
				className: "ad-main",
				id: "main-content",
				tabIndex: -1,
				children: [/* @__PURE__ */ jsxs("header", {
					className: "ad-topbar",
					children: [/* @__PURE__ */ jsxs("div", {
						style: {
							display: "flex",
							alignItems: "center",
							gap: 14
						},
						children: [/* @__PURE__ */ jsx("button", {
							onClick: () => setSidebarOpen((v) => !v),
							style: {
								background: "none",
								border: "none",
								cursor: "pointer",
								display: "flex",
								color: "#cbd5e1",
								padding: 4
							},
							"aria-label": "Toggle menu",
							children: /* @__PURE__ */ jsx(HamburgerIcon, {})
						}), /* @__PURE__ */ jsx("div", {
							className: "ad-topbar-title",
							children: pageTitle
						})]
					}), /* @__PURE__ */ jsx("div", {
						className: "ad-topbar-right",
						children: /* @__PURE__ */ jsx("span", {
							className: "ad-topbar-user",
							children: employeeAdmin?.name?.split(" ")[0]
						})
					})]
				}), /* @__PURE__ */ jsx("div", {
					className: "ad-content",
					children: /* @__PURE__ */ jsx(ErrorBoundary, {
						resetKey: location.pathname,
						children
					})
				})]
			})
		]
	});
}
//#endregion
export { EmployeeAdminLayout as default };
