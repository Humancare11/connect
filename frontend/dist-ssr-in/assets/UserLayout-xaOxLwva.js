import { r as getUserAuthToken } from "./api-Hy3yifFV.js";
import { M as useAuth, a as ErrorBoundary } from "../entry-server.js";
import socket from "./socket-X6-5neJ-.js";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/user/UserLayout.jsx
var IconDashboard = () => /* @__PURE__ */ jsxs("svg", {
	width: "16",
	height: "16",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: "2",
	strokeLinecap: "round",
	strokeLinejoin: "round",
	children: [
		/* @__PURE__ */ jsx("rect", {
			x: "3",
			y: "3",
			width: "7",
			height: "7",
			rx: "1.5"
		}),
		/* @__PURE__ */ jsx("rect", {
			x: "14",
			y: "3",
			width: "7",
			height: "7",
			rx: "1.5"
		}),
		/* @__PURE__ */ jsx("rect", {
			x: "3",
			y: "14",
			width: "7",
			height: "7",
			rx: "1.5"
		}),
		/* @__PURE__ */ jsx("rect", {
			x: "14",
			y: "14",
			width: "7",
			height: "7",
			rx: "1.5"
		})
	]
});
var IconCalendar = () => /* @__PURE__ */ jsxs("svg", {
	width: "16",
	height: "16",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: "2",
	strokeLinecap: "round",
	strokeLinejoin: "round",
	children: [
		/* @__PURE__ */ jsx("rect", {
			x: "3",
			y: "4",
			width: "18",
			height: "18",
			rx: "2"
		}),
		/* @__PURE__ */ jsx("line", {
			x1: "16",
			y1: "2",
			x2: "16",
			y2: "6"
		}),
		/* @__PURE__ */ jsx("line", {
			x1: "8",
			y1: "2",
			x2: "8",
			y2: "6"
		}),
		/* @__PURE__ */ jsx("line", {
			x1: "3",
			y1: "10",
			x2: "21",
			y2: "10"
		})
	]
});
var IconRecords = () => /* @__PURE__ */ jsxs("svg", {
	width: "16",
	height: "16",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: "2",
	strokeLinecap: "round",
	strokeLinejoin: "round",
	children: [
		/* @__PURE__ */ jsx("path", { d: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" }),
		/* @__PURE__ */ jsx("polyline", { points: "14 2 14 8 20 8" }),
		/* @__PURE__ */ jsx("line", {
			x1: "16",
			y1: "13",
			x2: "8",
			y2: "13"
		}),
		/* @__PURE__ */ jsx("line", {
			x1: "16",
			y1: "17",
			x2: "8",
			y2: "17"
		})
	]
});
var IconTicket = () => /* @__PURE__ */ jsxs("svg", {
	width: "16",
	height: "16",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: "2",
	strokeLinecap: "round",
	strokeLinejoin: "round",
	children: [
		/* @__PURE__ */ jsx("path", { d: "M15 5v2" }),
		/* @__PURE__ */ jsx("path", { d: "M15 11v2" }),
		/* @__PURE__ */ jsx("path", { d: "M15 17v2" }),
		/* @__PURE__ */ jsx("path", { d: "M5 5h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7a2 2 0 0 1 2-2z" })
	]
});
var IconUser = () => /* @__PURE__ */ jsxs("svg", {
	width: "16",
	height: "16",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: "2",
	strokeLinecap: "round",
	strokeLinejoin: "round",
	children: [/* @__PURE__ */ jsx("path", { d: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" }), /* @__PURE__ */ jsx("circle", {
		cx: "12",
		cy: "7",
		r: "4"
	})]
});
var IconReceipt = () => /* @__PURE__ */ jsxs("svg", {
	width: "16",
	height: "16",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: "2",
	strokeLinecap: "round",
	strokeLinejoin: "round",
	children: [
		/* @__PURE__ */ jsx("path", { d: "M4 2h16v20l-3-2-3 2-3-2-3 2-3-2-1 2z" }),
		/* @__PURE__ */ jsx("line", {
			x1: "8",
			y1: "7",
			x2: "16",
			y2: "7"
		}),
		/* @__PURE__ */ jsx("line", {
			x1: "8",
			y1: "11",
			x2: "16",
			y2: "11"
		}),
		/* @__PURE__ */ jsx("line", {
			x1: "8",
			y1: "15",
			x2: "12",
			y2: "15"
		})
	]
});
var IconLock = () => /* @__PURE__ */ jsxs("svg", {
	width: "16",
	height: "16",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: "2",
	strokeLinecap: "round",
	strokeLinejoin: "round",
	children: [/* @__PURE__ */ jsx("rect", {
		x: "3",
		y: "11",
		width: "18",
		height: "11",
		rx: "2"
	}), /* @__PURE__ */ jsx("path", { d: "M7 11V7a5 5 0 0 1 10 0v4" })]
});
var IconLogout = () => /* @__PURE__ */ jsxs("svg", {
	width: "15",
	height: "15",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: "2",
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
});
var IconHome = () => /* @__PURE__ */ jsxs("svg", {
	width: "14",
	height: "14",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: "2.5",
	strokeLinecap: "round",
	strokeLinejoin: "round",
	children: [
		/* @__PURE__ */ jsx("path", { d: "M3 10.5L12 3l9 7.5" }),
		/* @__PURE__ */ jsx("path", { d: "M5 9.5V20h14V9.5" }),
		/* @__PURE__ */ jsx("path", { d: "M9 20v-6h6v6" })
	]
});
var menuItems = [
	{
		path: "/user/dashboard",
		label: "Dashboard",
		icon: /* @__PURE__ */ jsx(IconDashboard, {})
	},
	{
		path: "/user/appointments",
		label: "Appointments",
		icon: /* @__PURE__ */ jsx(IconCalendar, {})
	},
	{
		path: "/user/my-records",
		label: "My Records",
		icon: /* @__PURE__ */ jsx(IconRecords, {})
	},
	{
		path: "/user/my-visit-notes",
		label: "My Visit Notes",
		icon: /* @__PURE__ */ jsx(IconRecords, {})
	},
	{
		path: "/user/payment-history",
		label: "Payment History",
		icon: /* @__PURE__ */ jsx(IconReceipt, {})
	},
	{
		path: "/user/raise-ticket",
		label: "Raise a Ticket",
		icon: /* @__PURE__ */ jsx(IconTicket, {})
	},
	{
		path: "/user/profile-settings",
		label: "Profile Settings",
		icon: /* @__PURE__ */ jsx(IconUser, {})
	},
	{
		path: "/user/change-password",
		label: "Change Password",
		icon: /* @__PURE__ */ jsx(IconLock, {})
	}
];
function UserLayout({ children }) {
	const { user, loading, logout } = useAuth();
	const navigate = useNavigate();
	const location = useLocation();
	const [sideOpen, setSideOpen] = useState(false);
	useEffect(() => {
		if (!loading && !user) navigate("/login");
	}, [
		user,
		loading,
		navigate
	]);
	useEffect(() => {
		if (!user?._id) return;
		if (!socket.connected) socket.connect();
		socket.emit("user-online", {
			userId: user._id,
			role: user.role,
			token: getUserAuthToken(user.role)
		});
	}, [user]);
	useEffect(() => {
		setSideOpen(false);
	}, [location.pathname]);
	const handleLogout = async () => {
		await logout();
		if (socket.connected) socket.disconnect();
		window.dispatchEvent(new Event("authChange"));
		navigate("/login");
	};
	const currentPage = menuItems.find((m) => m.path === location.pathname);
	if (loading || !user) return /* @__PURE__ */ jsx("div", {
		className: "hc-ul__loader",
		children: /* @__PURE__ */ jsx("div", { className: "hc-ul__loader-spinner" })
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "hc-ul__page",
		children: [
			sideOpen && /* @__PURE__ */ jsx("div", {
				className: "hc-ul__overlay",
				onClick: () => setSideOpen(false)
			}),
			/* @__PURE__ */ jsxs("aside", {
				className: `hc-ul__sidebar${sideOpen ? " hc-ul__sidebar--open" : ""}`,
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "hc-ul__brand",
						children: /* @__PURE__ */ jsx("span", {
							className: "hc-ul__brand-name",
							children: "Humancare Connect"
						})
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "hc-ul__profile",
						children: [
							/* @__PURE__ */ jsx("div", {
								className: "hc-ul__avatar",
								children: user.name?.charAt(0).toUpperCase()
							}),
							/* @__PURE__ */ jsx("div", {
								className: "hc-ul__profile-name",
								children: user.name
							}),
							/* @__PURE__ */ jsx("div", {
								className: "hc-ul__profile-email",
								children: user.email
							}),
							/* @__PURE__ */ jsx("span", {
								className: "hc-ul__profile-badge",
								children: "Patient"
							})
						]
					}),
					/* @__PURE__ */ jsx("nav", {
						className: "hc-ul__nav",
						children: menuItems.map((item) => /* @__PURE__ */ jsxs(Link, {
							to: item.path,
							className: `hc-ul__nav-item${location.pathname === item.path ? " hc-ul__nav-item--active" : ""}`,
							children: [
								/* @__PURE__ */ jsx("span", {
									className: "hc-ul__nav-icon",
									children: item.icon
								}),
								/* @__PURE__ */ jsx("span", {
									className: "hc-ul__nav-label",
									children: item.label
								}),
								location.pathname === item.path && /* @__PURE__ */ jsx("span", { className: "hc-ul__nav-active-dot" })
							]
						}, item.path))
					}),
					/* @__PURE__ */ jsxs("button", {
						className: "hc-ul__logout",
						onClick: handleLogout,
						children: [/* @__PURE__ */ jsx(IconLogout, {}), /* @__PURE__ */ jsx("span", { children: "Sign Out" })]
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "hc-ul__main",
				children: [/* @__PURE__ */ jsxs("header", {
					className: "hc-ul__topbar",
					children: [
						/* @__PURE__ */ jsxs("button", {
							className: "hc-ul__burger",
							onClick: () => setSideOpen((p) => !p),
							"aria-label": "Toggle menu",
							children: [
								/* @__PURE__ */ jsx("span", {}),
								/* @__PURE__ */ jsx("span", {}),
								/* @__PURE__ */ jsx("span", {})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "hc-ul__topbar-left",
							children: [/* @__PURE__ */ jsx("p", {
								className: "hc-ul__topbar-eyebrow",
								children: "Humancare Connect"
							}), /* @__PURE__ */ jsxs("div", {
								className: "hc-ul__topbar-title",
								children: [currentPage?.icon, currentPage?.label || "Dashboard"]
							})]
						}),
						/* @__PURE__ */ jsx("div", {
							className: "hc-ul__topbar-right",
							children: /* @__PURE__ */ jsxs(Link, {
								to: "/",
								className: "hc-ul__topbar-book",
								children: [
									/* @__PURE__ */ jsx(IconHome, {}),
									" ",
									/* @__PURE__ */ jsx("span", { children: "Home" })
								]
							})
						})
					]
				}), /* @__PURE__ */ jsx("main", {
					className: "hc-ul__content",
					id: "main-content",
					tabIndex: -1,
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
export { UserLayout as default };
