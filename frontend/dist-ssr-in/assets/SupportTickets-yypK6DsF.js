import { t as api } from "./api-Hy3yifFV.js";
import { n as ticketTabFromQuery } from "./adminNotificationLinks-Ixcvegy1.js";
import { a as formatTicketDateTime, i as formatTicketDate, o as zoneLabel, r as formatTicketClock, t as ADMIN_TIMEZONE } from "./ticketTime-DnDoHYrS.js";
import { useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/SupportTickets.jsx
var CATEGORY_LABELS = {
	appointment: "Appointment",
	billing: "Billing",
	technical: "Technical",
	medical: "Medical",
	payments: "Payments",
	profile: "Profile",
	account: "Account",
	other: "Other"
};
var MAX_REPLY = 2e3;
var AS_ADMIN = { authRole: "admin" };
var base = (kind) => kind === "patient" ? "/api/tickets/user" : "/api/tickets";
function TicketDetail({ ticket, kind, onChanged, onError }) {
	const closed = ticket.status === "resolved";
	const who = kind === "patient" ? "Patient" : "Doctor";
	const raiserName = ticket.createdBy?.name || who;
	const messages = ticket.messages || [];
	const [text, setText] = useState("");
	const [sending, setSending] = useState(false);
	const [confirming, setConfirming] = useState(false);
	const [closing, setClosing] = useState(false);
	const send = async () => {
		const body = text.trim();
		if (!body || sending) return;
		setSending(true);
		try {
			const res = await api.post(`${base(kind)}/${ticket._id}/admin-reply`, { text: body }, AS_ADMIN);
			setText("");
			onChanged(res.data.ticket);
		} catch (err) {
			if (err.response?.status === 409) onError("This ticket was already closed.", true);
			else onError(err.response?.data?.message || "Could not send the reply.");
		} finally {
			setSending(false);
		}
	};
	const close = async () => {
		if (closing) return;
		setClosing(true);
		try {
			const res = await api.put(`${base(kind)}/${ticket._id}/close`, null, AS_ADMIN);
			setConfirming(false);
			onChanged(res.data.ticket, "Ticket closed.");
		} catch (err) {
			if (err.response?.status === 409) onError("This ticket was already closed.", true);
			else onError(err.response?.data?.message || "Could not close the ticket.");
		} finally {
			setClosing(false);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "st-ticket__body",
		id: `st-body-${ticket._id}`,
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "st-dhead",
				children: [/* @__PURE__ */ jsxs("span", {
					className: "st-ref",
					children: [
						ticket.ref,
						" · ",
						messages.length,
						" message",
						messages.length === 1 ? "" : "s"
					]
				}), !closed && (confirming ? /* @__PURE__ */ jsxs("div", {
					className: "st-confirm",
					role: "group",
					"aria-label": "Confirm closing this ticket",
					children: [
						/* @__PURE__ */ jsxs("span", { children: [
							"Close this ticket? The ",
							kind,
							" won't be able to reply after this."
						] }),
						/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "st-btn st-btn--danger",
							onClick: close,
							disabled: closing,
							children: closing ? "Closing…" : "Yes, close ticket"
						}),
						/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "st-btn st-btn--ghost",
							onClick: () => setConfirming(false),
							disabled: closing,
							children: "Cancel"
						})
					]
				}) : /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "st-btn st-btn--close",
					onClick: () => setConfirming(true),
					children: "Close Ticket"
				}))]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "st-ts",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "st-tsbox",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "st-tsbox__lbl",
						children: [
							"Raised · ",
							who,
							" time"
						]
					}), ticket.userTimezone ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
						className: "st-tsbox__val",
						children: formatTicketDateTime(ticket.createdAt, ticket.userTimezone)
					}), /* @__PURE__ */ jsx("div", {
						className: "st-tsbox__tz",
						children: zoneLabel(ticket.createdAt, ticket.userTimezone)
					})] }) : /* @__PURE__ */ jsx("div", {
						className: "st-tsbox__tz",
						children: "Timezone was not recorded for this ticket."
					})]
				}), /* @__PURE__ */ jsxs("div", {
					className: "st-tsbox",
					children: [
						/* @__PURE__ */ jsx("div", {
							className: "st-tsbox__lbl",
							children: "Raised · Admin time"
						}),
						/* @__PURE__ */ jsx("div", {
							className: "st-tsbox__val",
							children: formatTicketDateTime(ticket.createdAt, ADMIN_TIMEZONE)
						}),
						/* @__PURE__ */ jsx("div", {
							className: "st-tsbox__tz",
							children: zoneLabel(ticket.createdAt, ADMIN_TIMEZONE)
						})
					]
				})]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "st-thread",
				children: messages.map((m, i) => /* @__PURE__ */ jsxs("div", {
					className: `st-msg st-msg--${m.sender}`,
					children: [/* @__PURE__ */ jsxs("div", {
						className: "st-msg__by",
						children: [
							m.sender === "admin" ? "Admin" : raiserName,
							" · ",
							formatTicketDateTime(m.createdAt, ADMIN_TIMEZONE)
						]
					}), /* @__PURE__ */ jsx("div", {
						className: "st-msg__text",
						children: m.text
					})]
				}, m._id || i))
			}),
			closed ? /* @__PURE__ */ jsxs("div", {
				className: "st-closednote",
				children: ["Closed by admin on ", formatTicketDateTime(ticket.closedAt, ADMIN_TIMEZONE)]
			}) : /* @__PURE__ */ jsxs("div", {
				className: "st-reply",
				children: [/* @__PURE__ */ jsx("textarea", {
					"aria-label": `Reply to ${raiserName}`,
					value: text,
					maxLength: MAX_REPLY,
					onChange: (e) => setText(e.target.value),
					placeholder: "Write a reply… the ticket stays open until you close it"
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "st-btn st-btn--primary",
					onClick: send,
					disabled: !text.trim() || sending,
					children: sending ? "Sending…" : "Send reply"
				})]
			})
		]
	});
}
function TicketCard({ ticket, kind, onChanged, onError }) {
	const [open, setOpen] = useState(false);
	const isResolved = ticket.status === "resolved";
	const toggle = () => setOpen((p) => !p);
	const bodyId = `st-body-${ticket._id}`;
	return /* @__PURE__ */ jsxs("div", {
		className: "st-ticket",
		children: [/* @__PURE__ */ jsxs("div", {
			role: "button",
			tabIndex: 0,
			"aria-expanded": open,
			"aria-controls": open ? bodyId : void 0,
			className: "st-ticket__row",
			onKeyDown: (e) => {
				if (e.target !== e.currentTarget) return;
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					toggle();
				}
			},
			onClick: toggle,
			children: [
				/* @__PURE__ */ jsx("div", {
					className: `st-avatar${isResolved ? " st-avatar--resolved" : ""}`,
					children: ticket.createdBy?.name?.[0]?.toUpperCase() || "?"
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "st-ticket__main",
					children: [/* @__PURE__ */ jsx("div", {
						className: "st-ticket__title",
						title: ticket.title,
						children: ticket.title
					}), /* @__PURE__ */ jsxs("div", {
						className: "st-ticket__meta",
						children: [
							ticket.createdBy?.name && /* @__PURE__ */ jsx("span", {
								className: "st-ticket__name",
								children: ticket.createdBy.name
							}),
							ticket.createdBy?.email && /* @__PURE__ */ jsx("span", {
								className: "st-ticket__email",
								children: ticket.createdBy.email
							}),
							ticket.category && /* @__PURE__ */ jsx("span", {
								className: "st-chip",
								children: CATEGORY_LABELS[ticket.category] || ticket.category
							})
						]
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "st-ticket__side",
					children: [/* @__PURE__ */ jsxs("span", {
						className: "st-date",
						children: [formatTicketDate(ticket.createdAt, ADMIN_TIMEZONE), /* @__PURE__ */ jsxs("small", { children: [formatTicketClock(ticket.createdAt, ADMIN_TIMEZONE), " IST"] })]
					}), /* @__PURE__ */ jsx("span", {
						className: `st-badge st-badge--${ticket.status}`,
						children: isResolved ? "Resolved" : "Open"
					})]
				}),
				/* @__PURE__ */ jsx("span", {
					className: `st-chevron${open ? " st-chevron--open" : ""}`,
					"aria-hidden": "true",
					children: "⌄"
				})
			]
		}), open && /* @__PURE__ */ jsx(TicketDetail, {
			ticket,
			kind,
			onChanged,
			onError
		})]
	});
}
function SupportTickets() {
	const [searchParams] = useSearchParams();
	const queryTab = ticketTabFromQuery(searchParams.get("tab"));
	const [tab, setTab] = useState(queryTab || "patient");
	useEffect(() => {
		if (queryTab) setTab(queryTab);
	}, [queryTab]);
	const [doctorTickets, setDoctorTickets] = useState([]);
	const [patientTickets, setPatientTickets] = useState([]);
	const [loading, setLoading] = useState(true);
	const [search, setSearch] = useState("");
	const [filter, setFilter] = useState("all");
	const [toast, setToast] = useState(null);
	const fetchAll = async () => {
		setLoading(true);
		try {
			const [drRes, ptRes] = await Promise.all([api.get("/api/tickets/all", AS_ADMIN), api.get("/api/tickets/user/all", AS_ADMIN)]);
			setDoctorTickets(drRes.data);
			setPatientTickets(ptRes.data);
		} catch (err) {
			console.error("Failed to load tickets:", err);
		} finally {
			setLoading(false);
		}
	};
	useEffect(() => {
		fetchAll();
	}, []);
	const showToast = (msg, ok = true) => {
		setToast({
			msg,
			ok
		});
		setTimeout(() => setToast(null), 4e3);
	};
	const replaceTicket = (kind) => (updated, message) => {
		(kind === "patient" ? setPatientTickets : setDoctorTickets)((list) => list.map((t) => t._id === updated._id ? updated : t));
		if (message) showToast(message);
	};
	const failed = (message, reload) => {
		showToast(message, false);
		if (reload) fetchAll();
	};
	const source = tab === "patient" ? patientTickets : doctorTickets;
	const openCount = patientTickets.filter((t) => t.status === "open").length;
	const drOpenCount = doctorTickets.filter((t) => t.status === "open").length;
	const displayed = source.filter((t) => {
		const needle = search.trim().toLowerCase();
		const matchSearch = !needle || (t.createdBy?.name || "").toLowerCase().includes(needle) || (t.createdBy?.email || "").toLowerCase().includes(needle) || (t.title || "").toLowerCase().includes(needle);
		const matchFilter = filter === "all" || t.status === filter;
		return matchSearch && matchFilter;
	});
	const tabCounts = {
		all: source.length,
		open: source.filter((t) => t.status === "open").length,
		resolved: source.filter((t) => t.status === "resolved").length
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "st-page",
		children: [
			toast && /* @__PURE__ */ jsxs("div", {
				className: `st-toast ${toast.ok ? "st-toast--ok" : "st-toast--err"}`,
				role: "status",
				children: [
					/* @__PURE__ */ jsx("span", { children: toast.ok ? "✓" : "!" }),
					" ",
					toast.msg
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "st-header",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "st-eyebrow",
						children: "Admin Panel"
					}),
					/* @__PURE__ */ jsx("h1", {
						className: "st-title",
						children: "Support Tickets"
					}),
					/* @__PURE__ */ jsx("p", {
						className: "st-sub",
						children: "Manage and resolve support requests from patients and doctors."
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "st-card",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "st-card__head",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "st-toolbar",
						children: [/* @__PURE__ */ jsx("div", {
							className: "st-source",
							children: [{
								key: "patient",
								label: "Patient Tickets",
								open: openCount
							}, {
								key: "doctor",
								label: "Doctor Tickets",
								open: drOpenCount
							}].map((t) => /* @__PURE__ */ jsxs("button", {
								type: "button",
								"aria-pressed": tab === t.key,
								onClick: () => {
									setTab(t.key);
									setFilter("all");
									setSearch("");
								},
								className: `st-source__btn${tab === t.key ? " is-active" : ""}`,
								children: [t.label, /* @__PURE__ */ jsx("span", {
									className: `st-source__count${t.open > 0 ? " has-open" : ""}`,
									children: t.open > 0 ? `${t.open} open` : tab === t.key ? source.length : t.key === "patient" ? patientTickets.length : doctorTickets.length
								})]
							}, t.key))
						}), /* @__PURE__ */ jsxs("label", {
							className: "st-search",
							children: [/* @__PURE__ */ jsxs("svg", {
								width: "14",
								height: "14",
								viewBox: "0 0 24 24",
								fill: "none",
								stroke: "currentColor",
								strokeWidth: "2",
								"aria-hidden": "true",
								children: [/* @__PURE__ */ jsx("circle", {
									cx: "11",
									cy: "11",
									r: "8"
								}), /* @__PURE__ */ jsx("line", {
									x1: "21",
									y1: "21",
									x2: "16.65",
									y2: "16.65"
								})]
							}), /* @__PURE__ */ jsx("input", {
								type: "search",
								"aria-label": "Search tickets by name or title",
								placeholder: "Search by name or title…",
								value: search,
								onChange: (e) => setSearch(e.target.value)
							})]
						})]
					}), /* @__PURE__ */ jsx("div", {
						className: "st-filters",
						children: [
							{
								key: "all",
								label: "All"
							},
							{
								key: "open",
								label: "Open"
							},
							{
								key: "resolved",
								label: "Resolved"
							}
						].map((f) => /* @__PURE__ */ jsxs("button", {
							type: "button",
							"aria-pressed": filter === f.key,
							className: `st-filter${filter === f.key ? " active" : ""}`,
							onClick: () => setFilter(f.key),
							children: [f.label, /* @__PURE__ */ jsx("span", {
								className: "st-filter__count",
								children: tabCounts[f.key]
							})]
						}, f.key))
					})]
				}), /* @__PURE__ */ jsx("div", {
					className: "st-list",
					children: loading ? /* @__PURE__ */ jsxs("div", {
						className: "st-state",
						children: [/* @__PURE__ */ jsx("div", { className: "st-spinner" }), /* @__PURE__ */ jsx("p", { children: "Loading tickets…" })]
					}) : displayed.length === 0 ? /* @__PURE__ */ jsxs("div", {
						className: "st-state st-state--empty",
						children: [
							/* @__PURE__ */ jsx("div", {
								className: "st-state__icon",
								children: "🎫"
							}),
							/* @__PURE__ */ jsx("h3", { children: "No tickets found" }),
							/* @__PURE__ */ jsxs("p", { children: [
								"No ",
								tab,
								" tickets match your filter."
							] })
						]
					}) : displayed.map((t) => /* @__PURE__ */ jsx(TicketCard, {
						ticket: t,
						kind: tab,
						onChanged: replaceTicket(tab),
						onError: failed
					}, t._id))
				})]
			})
		]
	});
}
//#endregion
export { SupportTickets as default };
