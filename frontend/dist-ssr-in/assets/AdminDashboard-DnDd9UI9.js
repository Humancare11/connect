import { t as api } from "./api-Hy3yifFV.js";
import { t as Button } from "./Button-Bfc4r4HW.js";
import { O as useAdmin } from "../entry-server.js";
import { t as getSearchAnalytics } from "./searchAnalyticsApi-DRcIjCfE.js";
import { Link, useNavigate } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/AdminOverview.jsx
var asCount = (value) => Number.isFinite(value) && value >= 0 ? value : null;
var DASH = "—";
var show = (value) => value === null || value === void 0 ? DASH : value.toLocaleString();
function describeFailure(err) {
	const status = err?.response?.status;
	if (status === 401 || status === 403) return "Your admin session was not accepted (HTTP " + status + "). Sign out and sign in again.";
	if (status) return "The server answered with an error (HTTP " + status + ").";
	return "The server could not be reached (network error, or the request was blocked).";
}
var P = {
	users: "/admin-dashboard/manage-users",
	usersDeletionRequests: "/admin-dashboard/manage-users?filter=deletion_requests",
	deletionHistory: "/admin-dashboard/deletion-requests",
	ourDoctors: "/admin-dashboard/our-doctors",
	manageDoctors: "/admin-dashboard/manage-doctors",
	appointments: "/admin-dashboard/appointments",
	tickets: "/admin-dashboard/tickets",
	searchAnalytics: "/admin-dashboard/search-analytics",
	partnerCases: "/admin-dashboard/partner-cases"
};
var APPOINTMENT_STATUSES = [
	["upcoming", "Upcoming"],
	["assigned", "Assigned"],
	["pending", "Pending"],
	["confirmed", "Confirmed"],
	["complete", "Complete"],
	["cancelled", "Cancelled"]
];
var PARTNER_STATUSES = [
	["submitted", "Submitted"],
	["assigned", "Assigned"],
	["in-progress", "In progress"],
	["completed", "Completed"],
	["invoiced", "Invoiced"],
	["cancelled", "Cancelled"]
];
function useSection(fetcher, parse, tick) {
	const [state, setState] = useState({
		data: null,
		error: "",
		loading: true
	});
	const [attempt, setAttempt] = useState(0);
	useEffect(() => {
		let active = true;
		setState((s) => ({
			...s,
			error: "",
			loading: true
		}));
		fetcher().then((res) => {
			if (!active) return;
			setState({
				data: parse(res),
				error: "",
				loading: false
			});
		}).catch((err) => {
			if (!active) return;
			setState({
				data: null,
				error: err?.shape ? err.message : describeFailure(err),
				loading: false
			});
		});
		return () => {
			active = false;
		};
	}, [tick, attempt]);
	const reload = useCallback(() => setAttempt((n) => n + 1), []);
	return {
		...state,
		reload
	};
}
var shapeError = (message) => Object.assign(new Error(message), { shape: true });
var fetchStats = () => api.get("/api/admin/stats");
var parseStats = (r) => {
	const d = r.data || {};
	const totals = {
		totalUsers: asCount(d.totalUsers),
		totalDoctors: asCount(d.totalDoctors),
		totalAppointments: asCount(d.totalAppointments)
	};
	if (Object.values(totals).some((v) => v === null)) throw shapeError("The server's reply did not contain the platform totals.");
	const byStatus = d.appointmentsByStatus && typeof d.appointmentsByStatus === "object" ? d.appointmentsByStatus : null;
	return {
		...totals,
		pendingDeletionRequests: asCount(d.pendingAccountDeletionRequests),
		pendingDoctorApprovals: asCount(d.pendingDoctorApprovals),
		openDoctorTickets: asCount(d.openTickets?.doctor),
		openPatientTickets: asCount(d.openTickets?.patient),
		appointmentsByStatus: byStatus ? Object.fromEntries(APPOINTMENT_STATUSES.map(([key]) => [key, asCount(byStatus[key])])) : null
	};
};
var fetchWorkflow = () => api.get("/api/admin/doctor-workflow-stats");
var parseWorkflow = (r) => ({
	profileUpdateRequests: asCount(r.data?.profileUpdateRequests),
	profileDeleteRequests: asCount(r.data?.profileDeleteRequests)
});
var fetchPartner = () => api.get("/api/admin/partner-cases/stats");
var parsePartner = (r) => {
	if (!r.data || typeof r.data !== "object") throw shapeError("The server's reply did not contain the case counts.");
	return Object.fromEntries(PARTNER_STATUSES.map(([key]) => [key, asCount(r.data[key])]));
};
var fetchSearch = () => getSearchAnalytics("/summary");
var parseSearch = (r) => {
	const d = r.data?.data;
	const interactions = asCount(d?.interactions);
	if (interactions === null) throw shapeError("The server's reply did not contain the search summary.");
	return {
		interactions,
		found: asCount(d.outcomes?.dedicatedPageFound),
		fallback: asCount(d.outcomes?.fallbackOnly),
		none: asCount(d.outcomes?.noResults),
		days: asCount(r.data?.window?.days),
		collectionOff: r.data?.meta?.collectionEnabled === false
	};
};
function Metric({ to, label, value, tone }) {
	return /* @__PURE__ */ jsxs(Link, {
		to,
		className: `adx-metric${tone ? ` adx-metric--${tone}` : ""}`,
		children: [/* @__PURE__ */ jsx("span", {
			className: "adx-metric-value",
			children: show(value)
		}), /* @__PURE__ */ jsx("span", {
			className: "adx-metric-label",
			children: label
		})]
	});
}
function SectionCard({ title, linkTo, linkLabel, children, section }) {
	const headingId = `adx-h-${title.replace(/\W+/g, "-").toLowerCase()}`;
	return /* @__PURE__ */ jsxs("section", {
		className: "adx-card",
		"aria-labelledby": headingId,
		children: [/* @__PURE__ */ jsxs("header", {
			className: "adx-card-head",
			children: [/* @__PURE__ */ jsx("h2", {
				id: headingId,
				className: "adx-card-title",
				children: title
			}), linkTo && /* @__PURE__ */ jsx(Link, {
				to: linkTo,
				className: "adx-link",
				children: linkLabel
			})]
		}), section?.error ? /* @__PURE__ */ jsxs("div", {
			className: "adx-section-error",
			role: "alert",
			children: [/* @__PURE__ */ jsx("span", { children: section.error }), /* @__PURE__ */ jsx(Button, {
				variant: "secondary",
				size: "sm",
				loading: section.loading,
				onClick: section.reload,
				children: "Try again"
			})]
		}) : children]
	});
}
function Bar({ label, value, max }) {
	const pct = value === null || !max ? 0 : Math.round(value / max * 100);
	return /* @__PURE__ */ jsxs("div", {
		className: "adx-bar",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "adx-bar-row",
			children: [/* @__PURE__ */ jsx("span", {
				className: "adx-bar-label",
				children: label
			}), /* @__PURE__ */ jsx("span", {
				className: "adx-bar-value",
				children: show(value)
			})]
		}), /* @__PURE__ */ jsx("div", {
			className: "adx-bar-track",
			"aria-hidden": "true",
			children: /* @__PURE__ */ jsx("div", {
				className: "adx-bar-fill",
				style: { width: `${pct}%` }
			})
		})]
	});
}
function AdminOverview() {
	const navigate = useNavigate();
	const { admin: user } = useAdmin();
	const [tick, setTick] = useState(0);
	const [userQuery, setUserQuery] = useState("");
	const stats = useSection(fetchStats, parseStats, tick);
	const workflow = useSection(fetchWorkflow, parseWorkflow, tick);
	const partner = useSection(fetchPartner, parsePartner, tick);
	const search = useSection(fetchSearch, parseSearch, tick);
	const s = stats.data;
	const w = workflow.data;
	const refreshing = stats.loading || workflow.loading || partner.loading || search.loading;
	const openTickets = s && s.openDoctorTickets !== null && s.openPatientTickets !== null ? s.openDoctorTickets + s.openPatientTickets : null;
	const summary = [
		{
			label: "Total Users",
			value: s?.totalUsers,
			to: P.users,
			tone: "blue"
		},
		{
			label: "Approved Doctors",
			value: s?.totalDoctors,
			to: P.ourDoctors,
			tone: "green"
		},
		{
			label: "Total Appointments",
			value: s?.totalAppointments,
			to: P.appointments,
			tone: "amber"
		},
		{
			label: "Open Tickets",
			value: openTickets,
			to: P.tickets,
			tone: "red"
		}
	];
	const attention = [
		{
			n: s?.pendingDeletionRequests,
			text: "account deletion requests waiting",
			to: P.usersDeletionRequests
		},
		{
			n: s?.pendingDoctorApprovals,
			text: "doctor enrollments awaiting approval",
			to: P.manageDoctors
		},
		{
			n: w?.profileUpdateRequests,
			text: "doctor profile update requests",
			to: P.manageDoctors
		},
		{
			n: w?.profileDeleteRequests,
			text: "doctor profile deletion requests",
			to: P.manageDoctors
		},
		{
			n: openTickets,
			text: "open support tickets",
			to: P.tickets
		}
	].filter((item) => item.n !== null && item.n !== void 0 && item.n > 0);
	const attentionKnown = Boolean(s) && Boolean(w);
	const submitUserSearch = (event) => {
		event.preventDefault();
		const q = userQuery.trim();
		if (!q) return;
		navigate(`${P.users}?q=${encodeURIComponent(q)}`);
	};
	const apptMax = s?.appointmentsByStatus ? Math.max(0, ...Object.values(s.appointmentsByStatus).map((v) => v || 0)) : 0;
	const searchMax = search.data ? Math.max(search.data.found || 0, search.data.fallback || 0, search.data.none || 0) : 0;
	return /* @__PURE__ */ jsxs("div", {
		className: "adx-page",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "adx-header",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "adx-heading",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "adx-eyebrow",
							children: "Humancare Admin"
						}),
						/* @__PURE__ */ jsxs("h1", {
							className: "adx-title",
							children: ["Welcome back", user?.name ? `, ${user.name.split(" ")[0]}` : ""]
						}),
						/* @__PURE__ */ jsx("p", {
							className: "adx-sub",
							children: "Here's an overview of the platform."
						})
					]
				}), /* @__PURE__ */ jsxs("div", {
					className: "adx-tools",
					children: [/* @__PURE__ */ jsxs("form", {
						className: "adx-search",
						role: "search",
						onSubmit: submitUserSearch,
						children: [
							/* @__PURE__ */ jsx("label", {
								htmlFor: "adx-user-search",
								className: "adx-sr-only",
								children: "Find a user by name or email"
							}),
							/* @__PURE__ */ jsx("input", {
								id: "adx-user-search",
								type: "search",
								value: userQuery,
								onChange: (e) => setUserQuery(e.target.value),
								placeholder: "Find a user…",
								autoComplete: "off"
							}),
							/* @__PURE__ */ jsx("button", {
								type: "submit",
								className: "adx-btn",
								disabled: !userQuery.trim(),
								children: "Search users"
							})
						]
					}), /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "adx-btn adx-btn--ghost",
						onClick: () => setTick((n) => n + 1),
						disabled: refreshing,
						"aria-busy": refreshing,
						children: refreshing ? "Refreshing…" : "Refresh"
					})]
				})]
			}),
			stats.error && /* @__PURE__ */ jsxs("div", {
				className: "adx-load-error",
				role: "alert",
				children: [/* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("strong", { children: "Couldn't load the platform totals." }),
					" ",
					stats.error
				] }), /* @__PURE__ */ jsx(Button, {
					variant: "secondary",
					size: "sm",
					loading: stats.loading,
					onClick: stats.reload,
					children: "Try again"
				})]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "adx-summary",
				"aria-busy": stats.loading,
				children: summary.map((c) => /* @__PURE__ */ jsxs(Link, {
					to: c.to,
					className: `adx-stat adx-stat--${c.tone}`,
					children: [/* @__PURE__ */ jsx("span", {
						className: "adx-stat-label",
						children: c.label
					}), /* @__PURE__ */ jsx("span", {
						className: "adx-stat-value",
						children: show(c.value)
					})]
				}, c.label))
			}),
			attentionKnown && /* @__PURE__ */ jsxs("section", {
				className: `adx-attention${attention.length ? "" : " adx-attention--clear"}`,
				"aria-label": "Needs attention",
				children: [/* @__PURE__ */ jsx("strong", {
					className: "adx-attention-title",
					children: attention.length ? "Needs attention" : "Nothing needs attention right now"
				}), attention.length > 0 && /* @__PURE__ */ jsx("ul", {
					className: "adx-attention-list",
					children: attention.map((item) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsxs(Link, {
						to: item.to,
						className: "adx-attention-link",
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "adx-attention-count",
								children: item.n.toLocaleString()
							}),
							" ",
							item.text
						]
					}) }, item.text))
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "adx-grid-2",
				children: [/* @__PURE__ */ jsxs(SectionCard, {
					title: "Our Doctors",
					linkTo: P.ourDoctors,
					linkLabel: "View Our Doctors",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "adx-metrics",
						children: [
							/* @__PURE__ */ jsx(Metric, {
								to: P.ourDoctors,
								label: "Approved doctors",
								value: s?.totalDoctors
							}),
							/* @__PURE__ */ jsx(Metric, {
								to: P.manageDoctors,
								label: "Awaiting approval",
								value: s?.pendingDoctorApprovals,
								tone: "amber"
							}),
							/* @__PURE__ */ jsx(Metric, {
								to: P.manageDoctors,
								label: "Profile update requests",
								value: w?.profileUpdateRequests
							}),
							/* @__PURE__ */ jsx(Metric, {
								to: P.manageDoctors,
								label: "Profile deletion requests",
								value: w?.profileDeleteRequests
							})
						]
					}), /* @__PURE__ */ jsx(Link, {
						to: P.manageDoctors,
						className: "adx-link adx-link--block",
						children: "Manage Doctors"
					})]
				}), /* @__PURE__ */ jsxs(SectionCard, {
					title: "Manage Users",
					linkTo: P.users,
					linkLabel: "View Manage Users",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "adx-metrics",
						children: [/* @__PURE__ */ jsx(Metric, {
							to: P.users,
							label: "Total users",
							value: s?.totalUsers
						}), /* @__PURE__ */ jsx(Metric, {
							to: P.usersDeletionRequests,
							label: "Deletion requests pending",
							value: s?.pendingDeletionRequests,
							tone: "amber"
						})]
					}), /* @__PURE__ */ jsx(Link, {
						to: P.deletionHistory,
						className: "adx-link adx-link--block",
						children: "Deletion history"
					})]
				})]
			}),
			/* @__PURE__ */ jsx(SectionCard, {
				title: "Appointments",
				linkTo: `${P.appointments}?tab=all`,
				linkLabel: "View all appointments",
				children: s && !s.appointmentsByStatus ? /* @__PURE__ */ jsx("p", {
					className: "adx-muted",
					children: "Appointment status counts are not available from the server."
				}) : /* @__PURE__ */ jsx("div", {
					className: "adx-status-grid",
					children: APPOINTMENT_STATUSES.map(([key, label]) => /* @__PURE__ */ jsxs(Link, {
						to: `${P.appointments}?tab=${key}`,
						className: "adx-status",
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "adx-status-value",
								children: show(s?.appointmentsByStatus?.[key])
							}),
							/* @__PURE__ */ jsx("span", {
								className: "adx-status-label",
								children: label
							}),
							/* @__PURE__ */ jsx("span", {
								className: "adx-status-meter",
								"aria-hidden": "true",
								children: /* @__PURE__ */ jsx("span", { style: { width: `${apptMax && s?.appointmentsByStatus?.[key] ? Math.round(s.appointmentsByStatus[key] / apptMax * 100) : 0}%` } })
							})
						]
					}, key))
				})
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "adx-grid-2",
				children: [/* @__PURE__ */ jsx(SectionCard, {
					title: "Search Analytics",
					linkTo: P.searchAnalytics,
					linkLabel: "View Search Analytics",
					section: search,
					children: search.loading && !search.data ? /* @__PURE__ */ jsx("p", {
						className: "adx-muted",
						children: "Loading…"
					}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
						/* @__PURE__ */ jsxs("p", {
							className: "adx-muted",
							children: [
								show(search.data?.interactions),
								" searches",
								search.data?.days ? ` in the last ${search.data.days} days` : "",
								search.data?.collectionOff ? " (collection is currently off)" : ""
							]
						}),
						/* @__PURE__ */ jsx(Bar, {
							label: "Dedicated page found",
							value: search.data?.found ?? null,
							max: searchMax
						}),
						/* @__PURE__ */ jsx(Bar, {
							label: "Fallback only",
							value: search.data?.fallback ?? null,
							max: searchMax
						}),
						/* @__PURE__ */ jsx(Bar, {
							label: "No results",
							value: search.data?.none ?? null,
							max: searchMax
						})
					] })
				}), /* @__PURE__ */ jsx(SectionCard, {
					title: "Support Tickets",
					linkTo: P.tickets,
					linkLabel: "View Support Tickets",
					children: /* @__PURE__ */ jsxs("div", {
						className: "adx-metrics",
						children: [/* @__PURE__ */ jsx(Metric, {
							to: P.tickets,
							label: "Open patient tickets",
							value: s?.openPatientTickets,
							tone: "red"
						}), /* @__PURE__ */ jsx(Metric, {
							to: P.tickets,
							label: "Open doctor tickets",
							value: s?.openDoctorTickets,
							tone: "red"
						})]
					})
				})]
			}),
			/* @__PURE__ */ jsx(SectionCard, {
				title: "Partner Cases",
				linkTo: P.partnerCases,
				linkLabel: "View Partner Cases",
				section: partner,
				children: /* @__PURE__ */ jsx("div", {
					className: "adx-status-grid",
					children: PARTNER_STATUSES.map(([key, label]) => /* @__PURE__ */ jsxs(Link, {
						to: P.partnerCases,
						className: "adx-status",
						children: [/* @__PURE__ */ jsx("span", {
							className: "adx-status-value",
							children: show(partner.data?.[key])
						}), /* @__PURE__ */ jsx("span", {
							className: "adx-status-label",
							children: label
						})]
					}, key))
				})
			})
		]
	});
}
//#endregion
//#region src/pages/admin/AdminDashboard.jsx
function AdminDashboard() {
	return /* @__PURE__ */ jsx(AdminOverview, {});
}
//#endregion
export { AdminDashboard as default };
