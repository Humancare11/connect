import { t as api } from "./api-Hy3yifFV.js";
import { O as useAdmin } from "../entry-server.js";
import { t as hub } from "./liveChatHub-C_CUeVbR.js";
import { t as useLiveChatAdmin } from "./useLiveChatAdmin-u4haJK7n.js";
import { t as Icon } from "./lcIcons-BKlSKnV5.js";
import { t as NotificationsBanner } from "./NotificationsBanner-B4MxCnhd.js";
import { a as ACTIVITY_FILTERS, c as duration, d as localTime, f as pageLabel, i as ACTIVITY_CLASS, l as flag, n as TellMe, o as avatarColor, r as ACTIVITY, s as displayName, t as PatientContextFields, u as initials } from "./PatientContext-BRPA3DOe.js";
import { useNavigate } from "react-router-dom";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/livechat/BlockedIpsPanel.jsx
function BlockedIpsPanel({ refreshKey }) {
	const [open, setOpen] = useState(false);
	const [blocked, setBlocked] = useState([]);
	const [error, setError] = useState("");
	const [version, setVersion] = useState(0);
	useEffect(() => {
		let cancelled = false;
		api.get("/api/admin/livechat/blocked-ips").then(({ data }) => {
			if (!cancelled) setBlocked(data.blocked || []);
		}).catch(() => {
			if (!cancelled) setError("Could not load the blocked IPs.");
		});
		return () => {
			cancelled = true;
		};
	}, [refreshKey, version]);
	return /* @__PURE__ */ jsxs("div", {
		className: "rt-blocked",
		children: [/* @__PURE__ */ jsxs("button", {
			type: "button",
			className: "rt-blocked-toggle",
			"aria-expanded": open,
			onClick: () => setOpen(!open),
			children: [
				/* @__PURE__ */ jsx(Icon, {
					name: "block",
					size: 15
				}),
				" Blocked IPs ",
				/* @__PURE__ */ jsx("span", {
					className: "rt-pill",
					children: blocked.length
				})
			]
		}), open && /* @__PURE__ */ jsxs("div", {
			className: "rt-blocked-body",
			children: [
				error && /* @__PURE__ */ jsx("div", {
					className: "rt-error",
					children: error
				}),
				blocked.length === 0 && /* @__PURE__ */ jsx("span", {
					className: "wk-muted",
					children: "No IP is blocked."
				}),
				blocked.map((entry) => /* @__PURE__ */ jsxs("div", {
					className: "rt-blocked-row",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "wk-mono",
							children: entry.ip
						}),
						/* @__PURE__ */ jsx("span", {
							className: "wk-muted",
							children: entry.reason || "No reason given"
						}),
						/* @__PURE__ */ jsx("span", {
							className: "wk-muted",
							children: new Date(entry.createdAt).toLocaleDateString()
						}),
						/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "wk-btn",
							onClick: async () => {
								try {
									await api.delete(`/api/admin/livechat/blocked-ips/${entry.id}`);
									setVersion((v) => v + 1);
								} catch {
									setError("Could not unblock that IP.");
								}
							},
							children: "Unblock"
						})
					]
				}, entry.id))
			]
		})]
	});
}
//#endregion
//#region src/pages/admin/livechat/VisitorPanel.jsx
var BASE = "/api/admin/livechat";
var WindowsLogo = () => /* @__PURE__ */ jsx("svg", {
	width: "13",
	height: "13",
	viewBox: "0 0 14 14",
	"aria-hidden": "true",
	children: /* @__PURE__ */ jsx("path", {
		fill: "#4aa3ff",
		d: "M0 1.9 5.7 1v5.2H0zM6.5 .9 14 0v6.2H6.5zM0 7h5.7v5.2L0 11.3zM6.5 7H14v7l-7.5-1z"
	})
});
var BrowserLogo = () => /* @__PURE__ */ jsxs("svg", {
	width: "14",
	height: "14",
	viewBox: "0 0 24 24",
	"aria-hidden": "true",
	children: [
		/* @__PURE__ */ jsx("circle", {
			cx: "12",
			cy: "12",
			r: "10",
			fill: "#e8453c"
		}),
		/* @__PURE__ */ jsx("path", {
			d: "M12 12 3.5 7a10 10 0 0 1 17 0z",
			fill: "#f5c518"
		}),
		/* @__PURE__ */ jsx("path", {
			d: "M12 12l-4.3 7.4A10 10 0 0 1 3.5 7z",
			fill: "#34a853"
		}),
		/* @__PURE__ */ jsx("circle", {
			cx: "12",
			cy: "12",
			r: "4.2",
			fill: "#fff"
		}),
		/* @__PURE__ */ jsx("circle", {
			cx: "12",
			cy: "12",
			r: "3",
			fill: "#4285f4"
		})
	]
});
function Section({ id, title, open, onToggle, badge, children }) {
	return /* @__PURE__ */ jsxs("details", {
		open,
		onToggle: (e) => onToggle(id, e.currentTarget.open),
		children: [/* @__PURE__ */ jsx("summary", { children: /* @__PURE__ */ jsxs("span", { children: [title, badge ? /* @__PURE__ */ jsx("small", {
			className: "rt-pill",
			style: { marginLeft: 8 },
			children: badge
		}) : null] }) }), /* @__PURE__ */ jsx("div", {
			className: "wk-dbody",
			children
		})]
	});
}
function VisitorPanel({ visitor, now, serverNow, onHide, onBlock, focusContact, onFocused, onContactSaved }) {
	const [data, setData] = useState(null);
	const [facts, setFacts] = useState(true);
	const [sections, setSections] = useState({});
	const [form, setForm] = useState({
		name: "",
		phone: "",
		email: ""
	});
	const [errors, setErrors] = useState({});
	const [saved, setSaved] = useState(false);
	const [saving, setSaving] = useState(false);
	const nameRef = useRef(null);
	const visitorId = visitor?.visitorId || "";
	const hasChat = Boolean(visitor?.conversationId);
	useEffect(() => {
		if (!visitorId) return void 0;
		let cancelled = false;
		setData(null);
		setErrors({});
		setSaved(false);
		api.get(`${BASE}/visitors/${visitorId}/panel`).then(({ data: body }) => {
			if (cancelled) return;
			setData(body.panel);
			setForm({
				name: body.panel.contact.name,
				phone: body.panel.contact.phone,
				email: body.panel.contact.email
			});
		}).catch(() => {
			if (!cancelled) setData(null);
		});
		return () => {
			cancelled = true;
		};
	}, [visitorId, hasChat]);
	useEffect(() => {
		if (!focusContact || !visitorId) return;
		setSections((s) => ({
			...s,
			qual: true
		}));
		window.setTimeout(() => nameRef.current?.focus(), 30);
		onFocused();
	}, [
		focusContact,
		visitorId,
		onFocused
	]);
	const toggle = (id, open) => setSections((s) => s[id] === open ? s : {
		...s,
		[id]: open
	});
	const isOpen = (id, fallback) => sections[id] ?? fallback;
	const save = async (event) => {
		event.preventDefault();
		setSaving(true);
		setErrors({});
		setSaved(false);
		try {
			await api.put(`${BASE}/visitors/${visitorId}/contact`, form);
			setSaved(true);
			setData((d) => d ? {
				...d,
				contact: { ...form }
			} : d);
			onContactSaved?.();
		} catch (err) {
			setErrors((err?.response?.data || {}).errors || { form: "Could not save the contact details." });
		} finally {
			setSaving(false);
		}
	};
	const tabs = /* @__PURE__ */ jsxs("div", {
		className: "rt-ptabs",
		children: [
			/* @__PURE__ */ jsx("button", {
				type: "button",
				className: "rt-ptab is-on",
				"aria-label": "Patient details",
				title: "Patient details",
				children: /* @__PURE__ */ jsx(Icon, {
					name: "user",
					size: 20
				})
			}),
			/* @__PURE__ */ jsx("span", { className: "sp" }),
			/* @__PURE__ */ jsx("button", {
				type: "button",
				className: "rt-ptab",
				onClick: onHide,
				"aria-label": "Hide patient details",
				title: "Hide patient details",
				children: /* @__PURE__ */ jsx(Icon, {
					name: "panel",
					size: 18
				})
			})
		]
	});
	if (!visitor) return /* @__PURE__ */ jsxs(Fragment$1, { children: [tabs, /* @__PURE__ */ jsx("div", {
		className: "wk-empty",
		children: "Pick a patient in the list"
	})] });
	const geo = visitor.geo || {};
	const location = [
		geo.city,
		geo.state,
		geo.country
	].filter(Boolean).join(", ") || [
		data?.location.city,
		data?.location.state,
		data?.location.country
	].filter(Boolean).join(", ");
	const local = localTime(data?.timeZone, now);
	const contact = data?.contact || {
		name: visitor.name || "",
		email: visitor.email || "",
		phone: ""
	};
	const hasName = Boolean(contact.name || contact.email);
	const pages = visitor.pages || [];
	const device = visitor.device || "";
	const os = visitor.os || "";
	const secondsOnSite = (serverNow - visitor.joinedAt) / 1e3;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		tabs,
		/* @__PURE__ */ jsxs("div", {
			className: "rt-phead",
			children: [
				/* @__PURE__ */ jsxs("span", {
					className: "wk-av wk-av--lg",
					style: {
						background: avatarColor(visitor),
						color: "#fff"
					},
					children: [visitor.name ? initials(visitor.name) : "P", /* @__PURE__ */ jsx("i", {})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "tx",
					children: [/* @__PURE__ */ jsx("b", { children: contact.name || displayName(visitor) }), /* @__PURE__ */ jsx("small", { children: ACTIVITY[visitor.activity] || "Browsing" })]
				}),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					className: `rt-chev${facts ? "" : " is-closed"}`,
					onClick: () => setFacts(!facts),
					"aria-expanded": facts,
					"aria-label": "Show or hide basic details",
					children: /* @__PURE__ */ jsx(Icon, {
						name: "chevD",
						size: 18
					})
				})
			]
		}),
		facts && /* @__PURE__ */ jsxs("ul", {
			className: "wk-facts",
			children: [
				/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx(Icon, {
					name: "mail",
					size: 16
				}), contact.email ? /* @__PURE__ */ jsx("span", { children: contact.email }) : /* @__PURE__ */ jsx("span", { children: "No email" })] }),
				/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx(Icon, {
					name: "phone",
					size: 16
				}), contact.phone ? /* @__PURE__ */ jsx("span", {
					className: "wk-mono",
					children: contact.phone
				}) : /* @__PURE__ */ jsx("span", { children: "No phone number" })] }),
				/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx(Icon, {
					name: "pin",
					size: 16
				}), location ? /* @__PURE__ */ jsxs("span", { children: [
					location,
					" ",
					flag(geo.countryCode || data?.location.countryCode)
				] }) : /* @__PURE__ */ jsx("span", {
					className: "wk-add",
					children: "Location unknown"
				})] }),
				local && /* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx(Icon, {
					name: local.night ? "moon" : "sun",
					size: 16
				}), /* @__PURE__ */ jsxs("span", { children: [local.text, " (their time)"] })] })
			]
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "wk-schips",
			children: [
				/* @__PURE__ */ jsxs("span", {
					title: "Chats",
					children: [
						/* @__PURE__ */ jsx(Icon, {
							name: "chat",
							size: 14
						}),
						" ",
						data?.counts.chats ?? 0
					]
				}),
				/* @__PURE__ */ jsxs("span", {
					title: "Support tickets",
					children: [
						/* @__PURE__ */ jsx(Icon, {
							name: "ticket",
							size: 14
						}),
						" ",
						data?.counts.tickets ?? 0
					]
				}),
				/* @__PURE__ */ jsxs("span", {
					title: "Visits",
					children: [
						/* @__PURE__ */ jsx(Icon, {
							name: "globe",
							size: 14
						}),
						" ",
						data?.counts.visits ?? 1
					]
				}),
				/* @__PURE__ */ jsx("span", {
					className: data?.returning ? "is-ret" : "is-first",
					children: data?.returning ? "Returning visit" : "First visit"
				})
			]
		}),
		/* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsx(TellMe, {
			url: `${BASE}/visitors/${visitorId}/summary`,
			hasChat: hasChat || Boolean(data?.counts.chats)
		}) }, `tell-${visitorId}`),
		/* @__PURE__ */ jsx(Section, {
			id: "qual",
			title: "Qualification",
			open: isOpen("qual", false),
			onToggle: toggle,
			badge: hasName ? "Contact saved" : "Add contact",
			children: /* @__PURE__ */ jsxs("form", {
				className: "wk-dbody-form",
				onSubmit: save,
				children: [
					/* @__PURE__ */ jsx("input", {
						ref: nameRef,
						placeholder: "Name",
						value: form.name,
						onChange: (e) => setForm({
							...form,
							name: e.target.value
						}),
						"aria-label": "Name"
					}),
					/* @__PURE__ */ jsx("input", {
						placeholder: "Phone",
						value: form.phone,
						onChange: (e) => setForm({
							...form,
							phone: e.target.value
						}),
						"aria-label": "Phone"
					}),
					/* @__PURE__ */ jsx("input", {
						type: "email",
						placeholder: "Email",
						value: form.email,
						onChange: (e) => setForm({
							...form,
							email: e.target.value
						}),
						"aria-label": "Email"
					}),
					Object.values(errors).map((message) => /* @__PURE__ */ jsx("span", {
						className: "wk-field-error",
						children: message
					}, message)),
					/* @__PURE__ */ jsx("button", {
						type: "submit",
						className: "wk-btn wk-btn--go",
						disabled: saving,
						children: saving ? "Saving…" : "Save contact"
					}),
					saved && /* @__PURE__ */ jsx("span", {
						className: "wk-saved",
						children: "Saved"
					})
				]
			})
		}),
		/* @__PURE__ */ jsx(Section, {
			id: "ctx",
			title: "Patient context",
			open: isOpen("ctx", true),
			onToggle: toggle,
			children: data ? /* @__PURE__ */ jsx(PatientContextFields, {
				visitorId,
				fields: data.fields,
				fieldDefs: data.fieldDefs
			}, visitorId) : /* @__PURE__ */ jsx("span", {
				className: "wk-muted",
				children: "Loading…"
			})
		}),
		/* @__PURE__ */ jsx(Section, {
			id: "pages",
			title: "Visited pages",
			open: isOpen("pages", true),
			onToggle: toggle,
			badge: String(pages.length),
			children: pages.length === 0 ? /* @__PURE__ */ jsx("span", {
				className: "wk-muted",
				children: "No pages tracked"
			}) : [...pages].reverse().map((page, index) => /* @__PURE__ */ jsxs("div", {
				className: "rt-pg",
				children: [/* @__PURE__ */ jsx("i", { style: index === 0 ? void 0 : { background: "var(--line-2)" } }), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("b", { children: page.title || page.path }), /* @__PURE__ */ jsx("small", {
					className: "wk-mono",
					children: duration(index === 0 ? (serverNow - page.enteredAt) / 1e3 : page.seconds || 0)
				})] })]
			}, `${page.path}-${page.enteredAt}`))
		}),
		/* @__PURE__ */ jsx(Section, {
			id: "recent",
			title: "Recent conversations",
			open: isOpen("recent", true),
			onToggle: toggle,
			children: data?.recent?.length ? /* @__PURE__ */ jsx("ul", {
				className: "wk-pages",
				children: data.recent.map((chat) => /* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsxs("span", { children: [
					chat.topic || "Chat",
					/* @__PURE__ */ jsx("br", {}),
					/* @__PURE__ */ jsx("small", {
						className: "wk-muted",
						children: chat.status
					})
				] }), /* @__PURE__ */ jsx("span", {
					className: "wk-mono",
					children: chat.conversationId
				})] }, chat.conversationId))
			}) : /* @__PURE__ */ jsx("span", {
				className: "wk-muted",
				children: "No recent conversations"
			})
		}),
		/* @__PURE__ */ jsxs(Section, {
			id: "visit",
			title: "Visit info",
			open: isOpen("visit", true),
			onToggle: toggle,
			children: [/* @__PURE__ */ jsxs("dl", {
				className: "wk-kv",
				children: [
					/* @__PURE__ */ jsx("dt", { children: "Device" }),
					/* @__PURE__ */ jsxs("dd", {
						className: "rt-devs",
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "rt-dev",
								title: device || "Device",
								children: /* @__PURE__ */ jsx(Icon, {
									name: device === "Mobile" ? "mobile" : "monitor",
									size: 15
								})
							}),
							/* @__PURE__ */ jsx("span", {
								className: "rt-dev",
								title: os || "System",
								children: os === "Windows" ? /* @__PURE__ */ jsx(WindowsLogo, {}) : (os || "?")[0]
							}),
							/* @__PURE__ */ jsx("span", {
								className: "rt-dev",
								title: visitor.browser || "Browser",
								children: /* @__PURE__ */ jsx(BrowserLogo, {})
							})
						]
					}),
					/* @__PURE__ */ jsx("dt", { children: "Referring page" }),
					/* @__PURE__ */ jsx("dd", { children: !visitor.source || visitor.source === "Direct" ? "-" : visitor.source }),
					/* @__PURE__ */ jsx("dt", { children: "Visit duration" }),
					/* @__PURE__ */ jsx("dd", {
						className: "wk-mono",
						children: duration(secondsOnSite)
					}),
					/* @__PURE__ */ jsx("dt", { children: "IP" }),
					/* @__PURE__ */ jsx("dd", {
						className: "wk-mono",
						children: visitor.ip
					})
				]
			}), /* @__PURE__ */ jsx("button", {
				type: "button",
				className: "wk-btn rt-danger",
				onClick: () => onBlock(visitor),
				children: "Block IP"
			})]
		})
	] });
}
//#endregion
//#region src/pages/admin/livechat/AdminLiveVisitors.jsx
var STUCK_SECONDS = 240;
var BOOKING_PREFIXES = ["/book-appointment", "/appointment-booking"];
var STATUS_TEXT = {
	connecting: "Connecting…",
	live: "Live",
	reconnecting: "Reconnecting…",
	denied: "Not authorised for live chat",
	off: "Live chat is switched off on the server"
};
function AdminLiveVisitors() {
	const { visitors, status, clockOffset } = useLiveChatAdmin();
	const { admin } = useAdmin();
	const navigate = useNavigate();
	const [activityFilter, setActivityFilter] = useState("all");
	const [match, setMatch] = useState("all");
	const [menu, setMenu] = useState("");
	const [query, setQuery] = useState("");
	const [sortDesc, setSortDesc] = useState(false);
	const [selected, setSelected] = useState("");
	const [showPanel, setShowPanel] = useState(true);
	const [focusContact, setFocusContact] = useState(false);
	const [now, setNow] = useState(() => Date.now());
	const [starting, setStarting] = useState("");
	const [error, setError] = useState("");
	const [blockedVersion, setBlockedVersion] = useState(0);
	const userId = String(admin?._id || admin?.id || "");
	useEffect(() => hub.acquire(userId), [userId]);
	useEffect(() => {
		const timer = window.setInterval(() => setNow(Date.now()), 1e3);
		return () => window.clearInterval(timer);
	}, []);
	const serverNow = now + clockOffset;
	const secondsOnSite = (visitor) => (serverNow - visitor.joinedAt) / 1e3;
	useEffect(() => {
		if (!menu) return void 0;
		const close = (event) => {
			if (event.type === "keydown" ? event.key === "Escape" : !event.target.closest?.(".rt-fwrap")) setMenu("");
		};
		document.addEventListener("mousedown", close);
		document.addEventListener("keydown", close);
		return () => {
			document.removeEventListener("mousedown", close);
			document.removeEventListener("keydown", close);
		};
	}, [menu]);
	const openChat = (visitor) => navigate(`/admin-dashboard/live-chat/${visitor.activity === "ai" ? "ai-chats" : "agent-chats"}/${visitor.conversationId}`);
	const startChat = async (visitor) => {
		setStarting(visitor.visitorId);
		setError("");
		try {
			const { data } = await api.post("/api/admin/livechat/conversations/start", { visitorId: visitor.visitorId });
			navigate(`/admin-dashboard/live-chat/agent-chats/${data.conversationId}`);
		} catch (err) {
			setError(err?.response?.data?.error === "contact_required" ? "This visitor has left the website." : "Could not start the chat.");
		} finally {
			setStarting("");
		}
	};
	const blockVisitor = async (visitor) => {
		if (!window.confirm(`Block IP ${visitor.ip}? They cannot use the website chat until you unblock it (Blocked IPs, below).`)) return;
		try {
			await api.post(`/api/admin/livechat/visitors/${visitor.visitorId}/block-ip`, { reason: "Blocked from the visitor list" });
			setBlockedVersion((v) => v + 1);
		} catch {
			setError("Could not block that IP.");
		}
	};
	const actionFor = (visitor) => {
		if (visitor.conversationId) {
			const waiting = visitor.activity === "waiting";
			return /* @__PURE__ */ jsx("button", {
				type: "button",
				className: `rt-btn${waiting ? " rt-btn--join" : ""}`,
				onClick: (e) => {
					e.stopPropagation();
					openChat(visitor);
				},
				children: waiting ? "Join" : "View chat"
			});
		}
		return /* @__PURE__ */ jsx("button", {
			type: "button",
			className: "rt-btn",
			disabled: starting === visitor.visitorId,
			title: visitor.name ? "" : "They have not shared contact details yet: they will see a bubble and fill in the form before replying.",
			onClick: (e) => {
				e.stopPropagation();
				startChat(visitor);
			},
			children: starting === visitor.visitorId ? "Starting…" : "Start chat"
		});
	};
	const all = useMemo(() => Array.from(visitors.values()), [visitors]);
	const stuck = useMemo(() => all.find((v) => !v.conversationId && v.activity === "browsing" && v.page && BOOKING_PREFIXES.some((prefix) => v.page.path.startsWith(prefix)) && (serverNow - v.page.enteredAt) / 1e3 > STUCK_SECONDS), [all, serverNow]);
	const rows = useMemo(() => {
		const q = query.trim().toLowerCase();
		return all.filter((v) => activityFilter === "all" || (ACTIVITY_CLASS[v.activity] || v.activity) === activityFilter).filter((v) => !q || [
			v.name,
			v.email,
			v.ip,
			v.geo?.city,
			v.geo?.state,
			v.geo?.country,
			v.geo?.countryCode,
			v.page?.title,
			v.page?.path
		].join(" ").toLowerCase().includes(q)).sort((a, b) => {
			const waiting = (b.activity === "waiting") - (a.activity === "waiting");
			if (waiting) return waiting;
			return (sortDesc ? -1 : 1) * (a.joinedAt < b.joinedAt ? 1 : a.joinedAt > b.joinedAt ? -1 : 0);
		});
	}, [
		all,
		activityFilter,
		query,
		sortDesc
	]);
	const selectedId = rows.some((v) => v.visitorId === selected) ? selected : rows[0]?.visitorId || "";
	const selectedVisitor = rows.find((v) => v.visitorId === selectedId) || null;
	const onFocused = useCallback(() => setFocusContact(false), []);
	const hidePanel = useCallback(() => setShowPanel(false), []);
	return /* @__PURE__ */ jsxs("div", {
		className: `rt${showPanel ? "" : " no-panel"}`,
		children: [/* @__PURE__ */ jsxs("section", {
			className: "rt-main",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "rt-head",
				children: [/* @__PURE__ */ jsx("h2", { children: "Real-time" }), /* @__PURE__ */ jsxs("div", {
					style: {
						display: "flex",
						alignItems: "center",
						gap: 12
					},
					children: [/* @__PURE__ */ jsxs("span", {
						className: `lx-status lx-status--${status}`,
						role: "status",
						children: [
							/* @__PURE__ */ jsx("i", {}),
							" ",
							STATUS_TEXT[status]
						]
					}), !showPanel && /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "rt-ptab",
						onClick: () => setShowPanel(true),
						"aria-label": "Show patient details",
						title: "Show patient details",
						children: /* @__PURE__ */ jsx(Icon, {
							name: "panel",
							size: 18
						})
					})]
				})]
			}), /* @__PURE__ */ jsxs("div", {
				className: "rt-body",
				"data-lenis-prevent": true,
				children: [
					/* @__PURE__ */ jsx(NotificationsBanner, {}),
					/* @__PURE__ */ jsxs("div", {
						className: "rt-radar",
						children: [
							/* @__PURE__ */ jsxs("svg", {
								width: "30",
								height: "30",
								viewBox: "0 0 30 30",
								"aria-hidden": "true",
								children: [
									/* @__PURE__ */ jsx("circle", {
										cx: "15",
										cy: "15",
										r: "14",
										fill: "var(--surface-2)"
									}),
									/* @__PURE__ */ jsx("circle", {
										cx: "15",
										cy: "15",
										r: "9",
										fill: "none",
										stroke: "var(--muted)",
										strokeWidth: "1",
										opacity: ".6"
									}),
									/* @__PURE__ */ jsx("circle", {
										cx: "15",
										cy: "15",
										r: "4",
										fill: "var(--accent)"
									})
								]
							}),
							/* @__PURE__ */ jsx("b", { children: "Care radar" }),
							/* @__PURE__ */ jsx(Icon, {
								name: "info",
								size: 15,
								className: "i"
							}),
							/* @__PURE__ */ jsx("span", { className: "rt-sep" }),
							stuck ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("span", {
								className: "rt-rt",
								children: [
									/* @__PURE__ */ jsx("b", { children: displayName(stuck) }),
									stuck.geo?.city ? ` (${stuck.geo.city}${stuck.geo.countryCode ? `, ${stuck.geo.countryCode}` : ""})` : "",
									" has been on",
									" ",
									/* @__PURE__ */ jsx("b", { children: pageLabel(stuck) }),
									" for ",
									Math.floor((serverNow - stuck.page.enteredAt) / 6e4),
									" minutes without booking. They may need help."
								]
							}), actionFor(stuck)] }) : /* @__PURE__ */ jsxs("span", {
								className: "rt-rt",
								children: [
									"Monitoring your live traffic. ",
									/* @__PURE__ */ jsx("b", { children: "Patients who seem stuck on booking" }),
									" will appear here."
								]
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "rt-filters",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "rt-fwrap",
								children: [/* @__PURE__ */ jsxs("button", {
									type: "button",
									className: "rt-fbtn",
									"aria-expanded": menu === "match",
									onClick: () => setMenu(menu === "match" ? "" : "match"),
									children: [
										"Match ",
										match,
										" ",
										/* @__PURE__ */ jsx(Icon, {
											name: "chevD",
											size: 15
										})
									]
								}), menu === "match" && /* @__PURE__ */ jsx("div", {
									className: "rt-pop",
									role: "menu",
									children: ["all", "any"].map((m) => /* @__PURE__ */ jsxs("button", {
										type: "button",
										className: match === m ? "is-on" : "",
										onClick: () => {
											setMatch(m);
											setMenu("");
										},
										children: ["Match ", m]
									}, m))
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "rt-fwrap",
								children: [/* @__PURE__ */ jsxs("button", {
									type: "button",
									className: "rt-fbtn",
									"aria-expanded": menu === "filter",
									onClick: () => setMenu(menu === "filter" ? "" : "filter"),
									children: [
										/* @__PURE__ */ jsx(Icon, {
											name: "funnel",
											size: 16,
											className: "i"
										}),
										" Filter",
										activityFilter !== "all" && /* @__PURE__ */ jsx("span", {
											className: "rt-fcount",
											children: "1"
										})
									]
								}), menu === "filter" && /* @__PURE__ */ jsx("div", {
									className: "rt-pop",
									role: "menu",
									children: ACTIVITY_FILTERS.map(([key, label]) => /* @__PURE__ */ jsx("button", {
										type: "button",
										className: activityFilter === key ? "is-on" : "",
										onClick: () => {
											setActivityFilter(key);
											setMenu("");
										},
										children: label
									}, key))
								})]
							}),
							/* @__PURE__ */ jsx("div", {
								className: "rt-fwrap",
								children: /* @__PURE__ */ jsx("input", {
									type: "search",
									className: "rt-search",
									value: query,
									onChange: (e) => setQuery(e.target.value),
									placeholder: "Search name, email, IP or city…",
									"aria-label": "Search patients"
								})
							})
						]
					}),
					error && /* @__PURE__ */ jsx("div", {
						className: "rt-error",
						role: "alert",
						children: error
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "rt-count",
						children: [
							rows.length,
							" ",
							rows.length === 1 ? "patient" : "patients"
						]
					}),
					/* @__PURE__ */ jsx("div", {
						className: "rt-tablewrap",
						children: /* @__PURE__ */ jsxs("table", {
							className: "rt-table",
							children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
								/* @__PURE__ */ jsx("th", { children: "Name" }),
								/* @__PURE__ */ jsx("th", { children: "Email" }),
								/* @__PURE__ */ jsx("th", { children: "Activity" }),
								/* @__PURE__ */ jsx("th", { children: "Actions" }),
								/* @__PURE__ */ jsx("th", { children: "Teammate" }),
								/* @__PURE__ */ jsx("th", { children: /* @__PURE__ */ jsxs("button", {
									type: "button",
									className: `rt-sort${sortDesc ? " is-desc" : ""}`,
									onClick: () => setSortDesc(!sortDesc),
									title: "Sort by time on all pages",
									children: ["Time on all pages ", /* @__PURE__ */ jsx(Icon, {
										name: "up",
										size: 14,
										className: "i"
									})]
								}) }),
								/* @__PURE__ */ jsx("th", { children: "City" }),
								/* @__PURE__ */ jsx("th", { children: "State / region" }),
								/* @__PURE__ */ jsx("th", { children: "Country" })
							] }) }), /* @__PURE__ */ jsxs("tbody", { children: [rows.map((visitor) => {
								const activity = ACTIVITY_CLASS[visitor.activity] || visitor.activity;
								const geo = visitor.geo || {};
								return /* @__PURE__ */ jsxs("tr", {
									className: `rt-row${visitor.visitorId === selectedId ? " is-sel" : ""}`,
									onClick: () => {
										setSelected(visitor.visitorId);
										setShowPanel(true);
									},
									children: [
										/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsxs("div", {
											className: "rt-who",
											children: [/* @__PURE__ */ jsx("span", {
												className: "rt-av",
												style: { background: avatarColor(visitor) },
												children: visitor.name ? initials(visitor.name) : "P"
											}), /* @__PURE__ */ jsx("span", { children: displayName(visitor) })]
										}) }),
										/* @__PURE__ */ jsx("td", { children: visitor.email ? /* @__PURE__ */ jsx("span", {
											className: "rt-email",
											children: visitor.email
										}) : "-" }),
										/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsxs("span", {
											className: `rt-act rt-act--${activity}`,
											children: [/* @__PURE__ */ jsx("i", {}), ACTIVITY[visitor.activity] || "Browsing"]
										}) }),
										/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsxs("div", {
											className: "rt-actions",
											children: [actionFor(visitor), /* @__PURE__ */ jsx("button", {
												type: "button",
												className: "rt-icbtn",
												"aria-label": `Add contact details for ${displayName(visitor)}`,
												title: "Add contact details",
												onClick: (e) => {
													e.stopPropagation();
													setSelected(visitor.visitorId);
													setShowPanel(true);
													setFocusContact(true);
												},
												children: /* @__PURE__ */ jsx(Icon, {
													name: "pencil",
													size: 15,
													className: "i"
												})
											})]
										}) }),
										/* @__PURE__ */ jsx("td", { children: visitor.assignedTo || "-" }),
										/* @__PURE__ */ jsx("td", { children: duration(secondsOnSite(visitor)) }),
										/* @__PURE__ */ jsx("td", { children: geo.city || "–" }),
										/* @__PURE__ */ jsx("td", { children: geo.state || "–" }),
										/* @__PURE__ */ jsx("td", { children: geo.country ? `${flag(geo.countryCode)} ${geo.country}`.trim() : "–" })
									]
								}, visitor.visitorId);
							}), rows.length === 0 && /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", {
								colSpan: 9,
								className: "rt-empty",
								children: status === "off" ? "Live chat is switched off. Set LIVECHAT_ENABLED=true on the server to turn it on." : "No patients match this filter"
							}) })] })]
						})
					}),
					/* @__PURE__ */ jsx(BlockedIpsPanel, { refreshKey: blockedVersion }),
					/* @__PURE__ */ jsx("p", {
						className: "rt-credit",
						children: /* @__PURE__ */ jsx("a", {
							href: "https://db-ip.com",
							target: "_blank",
							rel: "noopener noreferrer",
							children: "IP Geolocation by DB-IP"
						})
					})
				]
			})]
		}), /* @__PURE__ */ jsx("aside", {
			className: "wk-profile rt-panel",
			"aria-label": "Patient details",
			"data-lenis-prevent": true,
			children: /* @__PURE__ */ jsx(VisitorPanel, {
				visitor: selectedVisitor,
				now,
				serverNow,
				onHide: hidePanel,
				onBlock: blockVisitor,
				focusContact,
				onFocused
			})
		})]
	});
}
//#endregion
export { AdminLiveVisitors as default };
