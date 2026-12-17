import { r as getUserAuthToken, t as api } from "./api-Hy3yifFV.js";
import { a as ErrorBoundary, j as useDoctorAuth } from "../entry-server.js";
import socket from "./socket-X6-5neJ-.js";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/doctors/DoctorLayout.jsx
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
var IconProfile = () => /* @__PURE__ */ jsxs("svg", {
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
var IconPatients = () => /* @__PURE__ */ jsxs("svg", {
	width: "16",
	height: "16",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: "2",
	strokeLinecap: "round",
	strokeLinejoin: "round",
	children: [
		/* @__PURE__ */ jsx("path", { d: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" }),
		/* @__PURE__ */ jsx("circle", {
			cx: "9",
			cy: "7",
			r: "4"
		}),
		/* @__PURE__ */ jsx("path", { d: "M23 21v-2a4 4 0 0 0-3-3.87" }),
		/* @__PURE__ */ jsx("path", { d: "M16 3.13a4 4 0 0 1 0 7.75" })
	]
});
var IconNotes = () => /* @__PURE__ */ jsxs("svg", {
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
		/* @__PURE__ */ jsx("path", { d: "M14 2v6h6" }),
		/* @__PURE__ */ jsx("path", { d: "M8 13h8" }),
		/* @__PURE__ */ jsx("path", { d: "M8 17h6" })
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
var IconSettings = () => /* @__PURE__ */ jsxs("svg", {
	width: "16",
	height: "16",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: "2",
	strokeLinecap: "round",
	strokeLinejoin: "round",
	children: [/* @__PURE__ */ jsx("circle", {
		cx: "12",
		cy: "12",
		r: "3"
	}), /* @__PURE__ */ jsx("path", { d: "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.65 1.65 0 0 0 15 19.4a1.65 1.65 0 0 0-1 .6 1.65 1.65 0 0 0-.33 1V21a2 2 0 1 1-4 0v-.1a1.65 1.65 0 0 0-.33-1 1.65 1.65 0 0 0-1-.6 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-.6-1 1.65 1.65 0 0 0-1-.33H3a2 2 0 1 1 0-4h.1a1.65 1.65 0 0 0 1-.33 1.65 1.65 0 0 0 .6-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-.6 1.65 1.65 0 0 0 .33-1V3a2 2 0 1 1 4 0v.1a1.65 1.65 0 0 0 .33 1 1.65 1.65 0 0 0 1 .6 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9c.27.31.49.67.6 1 .11.33.17.67.17 1 0 .33-.06.67-.17 1-.11.33-.33.69-.6 1z" })]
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
	width: "18",
	height: "18",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	strokeWidth: "2",
	strokeLinecap: "round",
	strokeLinejoin: "round",
	"aria-hidden": "true",
	children: [
		/* @__PURE__ */ jsx("path", { d: "m3 10 9-7 9 7" }),
		/* @__PURE__ */ jsx("path", { d: "M5 9v11h14V9" }),
		/* @__PURE__ */ jsx("path", { d: "M9 20v-6h6v6" })
	]
});
var menuItems = [
	{
		path: "/doctor-dashboard",
		label: "Dashboard",
		icon: /* @__PURE__ */ jsx(IconDashboard, {})
	},
	{
		path: "/doctor-dashboard/profile",
		label: "My Profile",
		icon: /* @__PURE__ */ jsx(IconProfile, {})
	},
	{
		path: "/doctor-dashboard/appointments",
		label: "Appointments",
		icon: /* @__PURE__ */ jsx(IconCalendar, {})
	},
	{
		path: "/doctor-dashboard/patients",
		label: "My Patients",
		icon: /* @__PURE__ */ jsx(IconPatients, {})
	},
	{
		path: "/doctor-dashboard/notes",
		label: "Notes",
		icon: /* @__PURE__ */ jsx(IconNotes, {})
	},
	{
		path: "/doctor-dashboard/raise-ticket",
		label: "Raise Ticket",
		icon: /* @__PURE__ */ jsx(IconTicket, {})
	},
	{
		path: "/doctor-dashboard/settings",
		label: "Settings",
		icon: /* @__PURE__ */ jsx(IconSettings, {})
	},
	{
		key: "publicProfile",
		path: null,
		label: "Doctor Profile For Patients",
		icon: /* @__PURE__ */ jsx(IconSettings, {})
	}
];
function DoctorLayout({ children }) {
	const navigate = useNavigate();
	const location = useLocation();
	const { doctor, loading, logout: contextLogout } = useDoctorAuth();
	const [sideOpen, setSideOpen] = useState(false);
	const [isEnrolled, setIsEnrolled] = useState(false);
	const [formCompleted, setFormCompleted] = useState(false);
	const [enrollmentLoaded, setEnrollmentLoaded] = useState(false);
	const [isOnline, setIsOnline] = useState(false);
	const [togglingStatus, setTogglingStatus] = useState(false);
	useEffect(() => {
		if (!loading && !doctor) {
			navigate("/doctor-login");
			return;
		}
		if (doctor) api.get(`/api/doctor/enrollment/${doctor._id || doctor.id}`).then((res) => {
			const enrollment = res.data;
			setIsEnrolled(enrollment?.approvalStatus === "approved" || enrollment?.pendingRequestType === "profile_update");
			setFormCompleted(enrollment?.formCompleted === true);
			setIsOnline(enrollment?.isOnline || false);
		}).catch(() => {
			setIsEnrolled(doctor.isEnrolled || false);
			setFormCompleted(false);
		}).finally(() => setEnrollmentLoaded(true));
	}, [
		doctor,
		loading,
		navigate
	]);
	useEffect(() => {
		if (!enrollmentLoaded) return;
		if (!formCompleted) navigate("/doctor-dashboard/enrollments", { replace: true });
		else if (!isEnrolled) navigate("/doctor-dashboard/enrollments", { replace: true });
	}, [
		enrollmentLoaded,
		formCompleted,
		isEnrolled,
		navigate
	]);
	useEffect(() => {
		if (!socket.connected) socket.connect();
		if (doctor?._id || doctor?.id) socket.emit("user-online", {
			userId: doctor._id || doctor.id,
			role: "doctor",
			token: getUserAuthToken("doctor")
		});
	}, [doctor]);
	useEffect(() => {
		setSideOpen(false);
	}, [location.pathname]);
	const toggleOnlineStatus = async () => {
		setTogglingStatus(true);
		try {
			const { data } = await api.post("/api/doctor/toggle-online", { doctorId: doctor._id || doctor.id });
			setIsOnline(data.isOnline);
		} catch (err) {
			console.error("Could not update status:", err);
		} finally {
			setTogglingStatus(false);
		}
	};
	const logout = async () => {
		await contextLogout();
		navigate("/doctor-login");
	};
	if (loading || !doctor || !enrollmentLoaded) return null;
	const initials = doctor.name ? doctor.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase() : "DR";
	const slugify = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");
	const pathForItem = (item) => {
		if (item.key === "publicProfile") {
			const name = slugify(doctor.name || "doctor");
			if (doctor.doctorId) return `/doctors/${doctor.doctorId}-${name}`;
			const id = doctor._id || doctor.id || "";
			return id ? `/doctors/${id}-${name}` : "/doctors/test-doctor";
		}
		return item.path;
	};
	const isActiveLink = (linkPath) => {
		if (!linkPath) return false;
		if (location.pathname === linkPath) return true;
		return linkPath !== "/doctor-dashboard" && location.pathname.startsWith(`${linkPath}/`);
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "dl-page",
		children: [
			sideOpen && /* @__PURE__ */ jsx("div", {
				className: "dl-overlay",
				onClick: () => setSideOpen(false)
			}),
			/* @__PURE__ */ jsxs("aside", {
				className: `dl-sidebar${sideOpen ? " dl-sidebar--open" : ""}`,
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "dl-brand",
						children: /* @__PURE__ */ jsx("span", {
							className: "dl-brand-name",
							children: "Humancare Connect"
						})
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dl-profile",
						children: [
							/* @__PURE__ */ jsx("div", {
								className: "dl-avatar",
								children: initials
							}),
							/* @__PURE__ */ jsx("div", {
								className: "dl-profile-name",
								children: doctor.name || "Doctor"
							}),
							/* @__PURE__ */ jsx("div", {
								className: "dl-profile-email",
								children: doctor.email || doctor.specialty
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "dl-profile-badge",
								children: ["Doctor", /* @__PURE__ */ jsx("span", { className: `dl-online-dot${isEnrolled ? " dl-online-dot--active" : ""}` })]
							})
						]
					}),
					/* @__PURE__ */ jsx("nav", {
						className: "dl-nav",
						children: menuItems.map((item) => {
							const linkPath = pathForItem(item);
							return /* @__PURE__ */ jsxs(Link, {
								to: linkPath,
								className: `dl-nav-item${isActiveLink(linkPath) ? " dl-nav-item--active" : ""}`,
								children: [
									/* @__PURE__ */ jsx("span", {
										className: "dl-nav-icon",
										children: item.icon
									}),
									/* @__PURE__ */ jsx("span", {
										className: "dl-nav-label",
										children: item.label
									}),
									isActiveLink(linkPath) && /* @__PURE__ */ jsx("span", { className: "dl-nav-active-dot" })
								]
							}, item.key || item.path);
						})
					}),
					/* @__PURE__ */ jsxs("button", {
						className: "dl-logout",
						onClick: logout,
						children: [/* @__PURE__ */ jsx(IconLogout, {}), /* @__PURE__ */ jsx("span", { children: "Sign Out" })]
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "dl-main",
				children: [/* @__PURE__ */ jsxs("header", {
					className: "dl-topbar",
					children: [
						/* @__PURE__ */ jsxs("button", {
							className: "dl-burger",
							onClick: () => setSideOpen((p) => !p),
							"aria-label": "Toggle menu",
							children: [
								/* @__PURE__ */ jsx("span", {}),
								/* @__PURE__ */ jsx("span", {}),
								/* @__PURE__ */ jsx("span", {})
							]
						}),
						/* @__PURE__ */ jsx("div", {
							className: "dl-topbar-left",
							children: /* @__PURE__ */ jsx("p", {
								className: "dl-topbar-eyebrow",
								children: "Humancare Connect"
							})
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "dl-topbar-right",
							children: [
								/* @__PURE__ */ jsx("button", {
									type: "button",
									role: "switch",
									"aria-checked": isOnline,
									onClick: toggleOnlineStatus,
									disabled: togglingStatus,
									style: {
										position: "relative",
										width: "48px",
										height: "26px",
										borderRadius: "999px",
										border: "none",
										background: isOnline ? "#10b981" : "#d1d5db",
										cursor: togglingStatus ? "not-allowed" : "pointer",
										opacity: togglingStatus ? .6 : 1,
										transition: "background 0.25s ease",
										padding: 0,
										flexShrink: 0
									},
									children: /* @__PURE__ */ jsx("span", { style: {
										position: "absolute",
										top: "3px",
										left: isOnline ? "25px" : "3px",
										width: "20px",
										height: "20px",
										borderRadius: "50%",
										background: "#fff",
										boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
										transition: "left 0.25s ease"
									} })
								}),
								/* @__PURE__ */ jsxs("span", {
									className: "dl-topbar-status-text",
									style: {
										fontWeight: 600,
										fontSize: "14px",
										color: isOnline ? "#10b981" : "#6b7280",
										display: "flex",
										alignItems: "center",
										gap: "6px"
									},
									children: [/* @__PURE__ */ jsx("span", { style: {
										width: "8px",
										height: "8px",
										borderRadius: "50%",
										background: isOnline ? "#10b981" : "#6b7280",
										animation: isOnline ? "pulse 2s infinite" : "none"
									} }), togglingStatus ? "Updating..." : isOnline ? "Online" : "Offline"]
								}),
								/* @__PURE__ */ jsxs(Link, {
									to: "/doctor-dashboard",
									className: "dl-topbar-book",
									"aria-label": "Dashboard home",
									title: "Dashboard home",
									children: [
										/* @__PURE__ */ jsx(IconHome, {}),
										" ",
										/* @__PURE__ */ jsx("span", { children: "Home" })
									]
								})
							]
						})
					]
				}), /* @__PURE__ */ jsx("main", {
					className: "dl-content",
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
export { DoctorLayout as default };
