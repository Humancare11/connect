import { t as api } from "./api-Hy3yifFV.js";
import { a as formatTicketDateTime, i as formatTicketDate, n as browserTimeZone, r as formatTicketClock } from "./ticketTime-DnDoHYrS.js";
import { useLocation } from "react-router-dom";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/components/support/MySupportTickets.jsx
var ENDPOINTS = {
	patient: {
		authRole: "user",
		list: "/api/tickets/user/my",
		create: "/api/tickets/user/create",
		reply: (id) => `/api/tickets/user/${id}/reply`
	},
	doctor: {
		authRole: "doctor",
		list: "/api/tickets/my",
		create: "/api/tickets/create",
		reply: (id) => `/api/tickets/${id}/reply`
	}
};
var MAX_REPLY = 2e3;
function Thread({ ticket, endpoints, onUpdated, onError }) {
	const closed = ticket.status === "resolved";
	const [text, setText] = useState("");
	const [sending, setSending] = useState(false);
	const send = async (e) => {
		e.preventDefault();
		const body = text.trim();
		if (!body || sending) return;
		setSending(true);
		try {
			const res = await api.post(endpoints.reply(ticket._id), { text: body }, { authRole: endpoints.authRole });
			setText("");
			onUpdated(res.data.ticket);
		} catch (err) {
			if (err.response?.status === 409) onError("This ticket has just been closed. Please raise a new ticket if you still need help.", true);
			else onError(err.response?.data?.message || "Could not send your message. Please try again.");
		} finally {
			setSending(false);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "mst-detail",
		id: `mst-body-${ticket._id}`,
		children: [/* @__PURE__ */ jsx("div", {
			className: "mst-thread",
			children: ticket.messages.map((m, i) => /* @__PURE__ */ jsxs("div", {
				className: `mst-msg ${m.sender === "user" ? "mst-msg--mine" : "mst-msg--them"}`,
				children: [/* @__PURE__ */ jsxs("div", {
					className: "mst-msg__by",
					children: [
						m.sender === "user" ? "You" : "Humancare Support",
						" · ",
						formatTicketDateTime(m.createdAt)
					]
				}), /* @__PURE__ */ jsx("div", {
					className: "mst-msg__text",
					children: m.text
				})]
			}, m._id || i))
		}), closed ? /* @__PURE__ */ jsxs("div", {
			className: "mst-closed",
			children: [
				"This ticket was closed by support on ",
				formatTicketDateTime(ticket.closedAt),
				". Raise a new ticket if you still need help."
			]
		}) : /* @__PURE__ */ jsxs("form", {
			className: "mst-reply",
			onSubmit: send,
			children: [/* @__PURE__ */ jsx("textarea", {
				"aria-label": "Write a message to support",
				value: text,
				maxLength: MAX_REPLY,
				onChange: (e) => setText(e.target.value),
				placeholder: "Write a message to support…"
			}), /* @__PURE__ */ jsx("button", {
				className: "mst-btn",
				type: "submit",
				disabled: !text.trim() || sending,
				children: sending ? "Sending…" : "Send"
			})]
		})]
	});
}
function MySupportTickets({ role, categories, onCreated }) {
	const endpoints = ENDPOINTS[role];
	const location = useLocation();
	const [tickets, setTickets] = useState([]);
	const [fetching, setFetching] = useState(true);
	const [openId, setOpenId] = useState(null);
	const [title, setTitle] = useState("");
	const [category, setCategory] = useState(categories[categories.length - 1].value);
	const [description, setDescription] = useState("");
	const [submitting, setSubmitting] = useState(false);
	const [hint, setHint] = useState("");
	const [toast, setToast] = useState(null);
	const toastTimer = useRef(null);
	const showToast = useCallback((msg, ok = true) => {
		setToast({
			msg,
			ok
		});
		clearTimeout(toastTimer.current);
		toastTimer.current = setTimeout(() => setToast(null), 4e3);
	}, []);
	useEffect(() => () => clearTimeout(toastTimer.current), []);
	const activityId = useMemo(() => new URLSearchParams(location.search).get("activityId") || "", [location.search]);
	const applyList = useCallback((list, pickFirst) => {
		setTickets(list);
		if (!pickFirst) return;
		const start = activityId && list.find((t) => t._id === activityId) || list.find((t) => t.status === "open");
		if (start) setOpenId(start._id);
	}, [activityId]);
	useEffect(() => {
		let alive = true;
		api.get(endpoints.list, { authRole: endpoints.authRole }).then((res) => {
			if (alive) applyList(Array.isArray(res.data) ? res.data : [], true);
		}).catch((err) => console.error("Failed to load tickets", err)).finally(() => {
			if (alive) setFetching(false);
		});
		return () => {
			alive = false;
		};
	}, [
		endpoints.list,
		endpoints.authRole,
		applyList
	]);
	const reload = useCallback(async () => {
		try {
			const res = await api.get(endpoints.list, { authRole: endpoints.authRole });
			applyList(Array.isArray(res.data) ? res.data : [], false);
		} catch (err) {
			console.error("Failed to load tickets", err);
		}
	}, [
		endpoints.list,
		endpoints.authRole,
		applyList
	]);
	useEffect(() => {
		if (!activityId || !tickets.some((t) => t._id === activityId)) return;
		const timer = setTimeout(() => document.getElementById(`mst-ticket-${activityId}`)?.scrollIntoView({
			behavior: "smooth",
			block: "center"
		}), 40);
		return () => clearTimeout(timer);
	}, [activityId, tickets]);
	const replaceTicket = (updated) => setTickets((list) => list.map((t) => t._id === updated._id ? updated : t));
	const failed = (message, again) => {
		showToast(message, false);
		if (again) reload();
	};
	const submit = async (e) => {
		e.preventDefault();
		if (!title.trim() || !description.trim() || submitting) return;
		setSubmitting(true);
		try {
			const created = (await api.post(endpoints.create, {
				title: title.trim(),
				description: description.trim(),
				category,
				userTimezone: browserTimeZone()
			}, { authRole: endpoints.authRole })).data?.ticket;
			setTitle("");
			setDescription("");
			setCategory(categories[categories.length - 1].value);
			setHint(`Ticket ${created?.ref || ""} submitted. Support will reply here.`.replace("  ", " "));
			if (created?._id) setOpenId(created._id);
			if (onCreated) onCreated(created);
			await reload();
		} catch (err) {
			showToast(err.response?.data?.message || "Something went wrong. Please try again.", false);
		} finally {
			setSubmitting(false);
		}
	};
	const labelFor = (value) => categories.find((c) => c.value === value)?.label || "Other";
	return /* @__PURE__ */ jsxs("div", {
		className: "mst-root",
		children: [
			toast && /* @__PURE__ */ jsxs("div", {
				className: `mst-toast ${toast.ok ? "mst-toast--ok" : "mst-toast--err"}`,
				role: "status",
				children: [
					/* @__PURE__ */ jsx("span", {
						"aria-hidden": "true",
						children: toast.ok ? "✓" : "!"
					}),
					" ",
					toast.msg
				]
			}),
			/* @__PURE__ */ jsxs("header", {
				className: "mst-head",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "mst-eyebrow",
						children: "Help & Support"
					}),
					/* @__PURE__ */ jsx("h1", {
						className: "mst-title",
						children: "My Support Tickets"
					}),
					/* @__PURE__ */ jsx("p", {
						className: "mst-sub",
						children: "Raise an issue and chat with our support team until it's resolved."
					})
				]
			}),
			/* @__PURE__ */ jsxs("form", {
				className: "mst-new",
				onSubmit: submit,
				children: [
					/* @__PURE__ */ jsx("h2", {
						className: "mst-new__title",
						children: "Raise a ticket"
					}),
					/* @__PURE__ */ jsx("input", {
						"aria-label": "Subject",
						value: title,
						onChange: (e) => setTitle(e.target.value),
						placeholder: "Subject, e.g. Reports not received",
						maxLength: 120,
						required: true
					}),
					/* @__PURE__ */ jsx("select", {
						"aria-label": "Category",
						value: category,
						onChange: (e) => setCategory(e.target.value),
						children: categories.map((c) => /* @__PURE__ */ jsx("option", {
							value: c.value,
							children: c.label
						}, c.value))
					}),
					/* @__PURE__ */ jsx("textarea", {
						"aria-label": "Description",
						value: description,
						onChange: (e) => setDescription(e.target.value.slice(0, 500)),
						placeholder: "Describe your issue",
						required: true
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "mst-new__act",
						children: [/* @__PURE__ */ jsx("button", {
							className: "mst-btn",
							type: "submit",
							disabled: submitting || !title.trim() || !description.trim(),
							children: submitting ? "Submitting…" : "Submit ticket"
						}), /* @__PURE__ */ jsx("span", {
							className: "mst-hint",
							"aria-live": "polite",
							children: hint || `Our support team will reply here. ${description.length}/500`
						})]
					})
				]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "mst-list",
				children: fetching ? /* @__PURE__ */ jsx("div", {
					className: "mst-empty",
					children: "Loading your tickets…"
				}) : tickets.length === 0 ? /* @__PURE__ */ jsx("div", {
					className: "mst-empty",
					children: "You haven't raised any tickets yet."
				}) : tickets.map((t) => {
					const open = openId === t._id;
					const closed = t.status === "resolved";
					const last = t.messages[t.messages.length - 1];
					const hasReply = !closed && last?.sender === "admin";
					const toggle = () => setOpenId(open ? null : t._id);
					return /* @__PURE__ */ jsxs("div", {
						id: `mst-ticket-${t._id}`,
						className: `mst-ticket${open ? " mst-ticket--open" : ""}`,
						children: [/* @__PURE__ */ jsxs("div", {
							className: "mst-row",
							role: "button",
							tabIndex: 0,
							"aria-expanded": open,
							"aria-controls": open ? `mst-body-${t._id}` : void 0,
							onClick: toggle,
							onKeyDown: (e) => {
								if (e.target !== e.currentTarget) return;
								if (e.key === "Enter" || e.key === " ") {
									e.preventDefault();
									toggle();
								}
							},
							children: [
								/* @__PURE__ */ jsx("div", {
									className: `mst-av${closed ? " mst-av--done" : ""}`,
									"aria-hidden": "true",
									children: /* @__PURE__ */ jsxs("svg", {
										viewBox: "0 0 24 24",
										width: "20",
										height: "20",
										fill: "none",
										stroke: "currentColor",
										strokeWidth: "1.8",
										strokeLinecap: "round",
										strokeLinejoin: "round",
										children: [/* @__PURE__ */ jsx("path", { d: "M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z" }), /* @__PURE__ */ jsx("path", { d: "M9 7v10" })]
									})
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "mst-meta",
									children: [/* @__PURE__ */ jsx("div", {
										className: "mst-ticket__title",
										children: t.title
									}), /* @__PURE__ */ jsxs("div", {
										className: "mst-ticket__sub",
										children: [
											t.ref,
											" ",
											/* @__PURE__ */ jsx("span", {
												className: "mst-chip",
												children: labelFor(t.category)
											})
										]
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "mst-right",
									children: [
										hasReply && /* @__PURE__ */ jsx("span", {
											className: "mst-newreply",
											children: "New reply"
										}),
										/* @__PURE__ */ jsxs("span", {
											className: "mst-date",
											children: [formatTicketDate(t.createdAt), /* @__PURE__ */ jsx("small", { children: formatTicketClock(t.createdAt) })]
										}),
										/* @__PURE__ */ jsx("span", {
											className: `mst-status mst-status--${closed ? "resolved" : "open"}`,
											children: closed ? "Resolved" : "Open"
										}),
										/* @__PURE__ */ jsx("span", {
											className: `mst-chev${open ? " mst-chev--open" : ""}`,
											"aria-hidden": "true",
											children: "⌄"
										})
									]
								})
							]
						}), open && /* @__PURE__ */ jsx(Thread, {
							ticket: t,
							endpoints,
							onUpdated: replaceTicket,
							onError: failed
						})]
					}, t._id);
				})
			})
		]
	});
}
//#endregion
//#region src/components/support/supportCategories.js
var PATIENT_CATEGORIES = [
	{
		value: "appointment",
		label: "Appointment"
	},
	{
		value: "billing",
		label: "Billing"
	},
	{
		value: "technical",
		label: "Technical"
	},
	{
		value: "medical",
		label: "Medical"
	},
	{
		value: "other",
		label: "Other"
	}
];
var DOCTOR_CATEGORIES = [
	{
		value: "technical",
		label: "Technical"
	},
	{
		value: "appointment",
		label: "Appointment"
	},
	{
		value: "payments",
		label: "Payments"
	},
	{
		value: "profile",
		label: "Profile"
	},
	{
		value: "account",
		label: "Account"
	},
	{
		value: "other",
		label: "Other"
	}
];
//#endregion
export { PATIENT_CATEGORIES as n, MySupportTickets as r, DOCTOR_CATEGORIES as t };
