import { t as api } from "./api-Hy3yifFV.js";
import { O as useAdmin } from "../entry-server.js";
import { t as hub } from "./liveChatHub-C_CUeVbR.js";
import { useCallback, useEffect, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/livechat/AdminLiveReview.jsx
var BASE = "/api/admin/livechat";
var REASONS = {
	reply_blocked: "Reply blocked",
	emergency_keyword: "Emergency keyword",
	model_emergency: "AI said emergency",
	model_medical: "Medical question"
};
var ERRORS = {
	invalid_outcome: "Choose OK or Issue.",
	note_required: "Add a few words about the issue.",
	note_too_long: "The note is too long (1000 characters at most).",
	reviewer_only: "You do not have access to AI Review.",
	not_found: "This chat is no longer available."
};
var when = (iso) => iso ? new Date(iso).toLocaleString() : "–";
var day = (iso) => iso ? new Date(iso).toLocaleDateString() : "–";
var reasonText = (reasons) => reasons?.length ? reasons.map((r) => REASONS[r] || r).join(", ") : "–";
var statusText = (review) => review?.status === "reviewed" ? review.lastOutcome === "issue" ? "Reviewed: Issue" : "Reviewed: OK" : "Unreviewed";
var errorOf = (err, fallback) => ERRORS[err?.response?.data?.error] || fallback;
function AdminLiveReview() {
	const { admin } = useAdmin();
	const me = String(admin?._id || admin?.id || "");
	useEffect(() => hub.acquire(me), [me]);
	const [tab, setTab] = useState("chats");
	const [status, setStatus] = useState("unreviewed");
	const [from, setFrom] = useState("");
	const [to, setTo] = useState("");
	const [chats, setChats] = useState(null);
	const [log, setLog] = useState(null);
	const [error, setError] = useState("");
	const [openId, setOpenId] = useState("");
	const loadChats = useCallback(() => {
		api.get(`${BASE}/review`, { params: {
			status,
			...from ? { from } : {},
			...to ? { to } : {}
		} }).then(({ data }) => {
			setChats(data.chats);
			setError("");
		}).catch((err) => setError(errorOf(err, "Could not load the flagged chats.")));
	}, [
		status,
		from,
		to
	]);
	const loadLog = useCallback(() => {
		api.get(`${BASE}/review/log`).then(({ data }) => {
			setLog(data.entries);
			setError("");
		}).catch((err) => setError(errorOf(err, "Could not load the review log.")));
	}, []);
	useEffect(() => {
		if (tab === "chats") loadChats();
		else loadLog();
	}, [
		tab,
		loadChats,
		loadLog
	]);
	const reviewed = () => {
		loadChats();
		if (tab === "log") loadLog();
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "lcp",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "lcp-title",
				children: /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
					className: "lcp-eyebrow",
					children: "Humancare Admin · Live Chat"
				}), /* @__PURE__ */ jsx("h2", { children: "AI Review" })] })
			}),
			/* @__PURE__ */ jsx("p", {
				className: "lcp-note",
				children: "Chats where the AI was stopped from giving medical advice, an emergency was detected, or the topic was medical. Open one, read it, and mark it OK or Issue. Reviews are kept in a log that cannot be edited or deleted."
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "rv-tabs",
				role: "tablist",
				children: [/* @__PURE__ */ jsx("button", {
					type: "button",
					role: "tab",
					"aria-selected": tab === "chats",
					className: `lcp-btn${tab === "chats" ? " lcp-btn--primary" : ""}`,
					onClick: () => setTab("chats"),
					children: "Flagged chats"
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					role: "tab",
					"aria-selected": tab === "log",
					className: `lcp-btn${tab === "log" ? " lcp-btn--primary" : ""}`,
					onClick: () => setTab("log"),
					children: "Review log"
				})]
			}),
			error && /* @__PURE__ */ jsx("div", {
				className: "lcp-error",
				role: "alert",
				children: error
			}),
			tab === "chats" && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("div", {
				className: "rv-filters",
				children: [
					/* @__PURE__ */ jsxs("label", { children: ["Show", /* @__PURE__ */ jsxs("select", {
						value: status,
						onChange: (e) => setStatus(e.target.value),
						children: [
							/* @__PURE__ */ jsx("option", {
								value: "unreviewed",
								children: "Unreviewed"
							}),
							/* @__PURE__ */ jsx("option", {
								value: "reviewed",
								children: "Reviewed"
							}),
							/* @__PURE__ */ jsx("option", {
								value: "all",
								children: "All"
							})
						]
					})] }),
					/* @__PURE__ */ jsxs("label", { children: ["From", /* @__PURE__ */ jsx("input", {
						type: "date",
						value: from,
						max: to || void 0,
						onChange: (e) => setFrom(e.target.value)
					})] }),
					/* @__PURE__ */ jsxs("label", { children: ["To", /* @__PURE__ */ jsx("input", {
						type: "date",
						value: to,
						min: from || void 0,
						onChange: (e) => setTo(e.target.value)
					})] }),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "lcp-btn",
						onClick: loadChats,
						children: "Refresh"
					})
				]
			}), /* @__PURE__ */ jsxs("div", {
				className: "rv-split",
				children: [/* @__PURE__ */ jsx("div", {
					className: "lcp-table-wrap",
					children: /* @__PURE__ */ jsxs("table", {
						className: "lcp-table",
						children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
							/* @__PURE__ */ jsx("th", { children: "Flagged" }),
							/* @__PURE__ */ jsx("th", { children: "Chat ID" }),
							/* @__PURE__ */ jsx("th", { children: "Why" }),
							/* @__PURE__ */ jsx("th", { children: "Review" })
						] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
							(chats || []).map((c) => /* @__PURE__ */ jsxs("tr", {
								className: `rv-row${openId === c.conversationId ? " rv-row--open" : ""}`,
								children: [
									/* @__PURE__ */ jsx("td", { children: when(c.flags.lastAt) }),
									/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("button", {
										type: "button",
										className: "rv-link lcp-mono",
										onClick: () => setOpenId(c.conversationId),
										children: c.conversationId
									}) }),
									/* @__PURE__ */ jsx("td", { children: reasonText(c.flags.reasons) }),
									/* @__PURE__ */ jsx("td", {
										className: c.review.status === "reviewed" && c.review.lastOutcome === "issue" ? "rv-issue" : "",
										children: statusText(c.review)
									})
								]
							}, c.conversationId)),
							chats && chats.length === 0 && /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", {
								colSpan: 4,
								className: "lcp-muted",
								style: {
									textAlign: "center",
									padding: 24
								},
								children: "No flagged chats for this filter."
							}) }),
							!chats && /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", {
								colSpan: 4,
								className: "lcp-muted",
								style: {
									textAlign: "center",
									padding: 24
								},
								children: "Loading…"
							}) })
						] })]
					})
				}), openId ? /* @__PURE__ */ jsx(ReviewDetail, {
					id: openId,
					onReviewed: reviewed,
					onClose: () => setOpenId("")
				}, openId) : /* @__PURE__ */ jsx("div", {
					className: "rv-empty lcp-muted",
					children: "Open a chat to read it."
				})]
			})] }),
			tab === "log" && /* @__PURE__ */ jsx("div", {
				className: "lcp-table-wrap",
				children: /* @__PURE__ */ jsxs("table", {
					className: "lcp-table",
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("th", { children: "Reviewed" }),
						/* @__PURE__ */ jsx("th", { children: "Chat ID" }),
						/* @__PURE__ */ jsx("th", { children: "Chat date" }),
						/* @__PURE__ */ jsx("th", { children: "Why it was flagged" }),
						/* @__PURE__ */ jsx("th", { children: "Reviewer" }),
						/* @__PURE__ */ jsx("th", { children: "Outcome" }),
						/* @__PURE__ */ jsx("th", { children: "Note" })
					] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
						(log || []).map((e) => /* @__PURE__ */ jsxs("tr", { children: [
							/* @__PURE__ */ jsx("td", { children: when(e.at) }),
							/* @__PURE__ */ jsxs("td", { children: [e.chatAvailable ? /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "rv-link lcp-mono",
								onClick: () => {
									setTab("chats");
									setStatus("all");
									setOpenId(e.conversationId);
								},
								children: e.conversationId
							}) : /* @__PURE__ */ jsx("span", {
								className: "lcp-mono",
								children: e.conversationId
							}), !e.chatAvailable && /* @__PURE__ */ jsx("div", {
								className: "lcp-muted",
								children: "chat deleted"
							})] }),
							/* @__PURE__ */ jsx("td", { children: day(e.chatStartedAt) }),
							/* @__PURE__ */ jsx("td", { children: reasonText(e.flagReasons) }),
							/* @__PURE__ */ jsx("td", { children: e.reviewer.name || "–" }),
							/* @__PURE__ */ jsx("td", {
								className: e.outcome === "issue" ? "rv-issue" : "",
								children: e.outcome === "issue" ? "Issue" : "OK"
							}),
							/* @__PURE__ */ jsx("td", {
								className: "rv-note",
								children: e.note || "–"
							})
						] }, e.id)),
						log && log.length === 0 && /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", {
							colSpan: 7,
							className: "lcp-muted",
							style: {
								textAlign: "center",
								padding: 24
							},
							children: "No reviews yet."
						}) }),
						!log && /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", {
							colSpan: 7,
							className: "lcp-muted",
							style: {
								textAlign: "center",
								padding: 24
							},
							children: "Loading…"
						}) })
					] })]
				})
			})
		]
	});
}
function ReviewDetail({ id, onReviewed, onClose }) {
	const [data, setData] = useState(null);
	const [error, setError] = useState("");
	const [outcome, setOutcome] = useState("ok");
	const [note, setNote] = useState("");
	const [saving, setSaving] = useState(false);
	const [saved, setSaved] = useState("");
	const load = useCallback(() => {
		api.get(`${BASE}/review/${id}`).then(({ data: body }) => {
			setData(body);
			setError("");
		}).catch((err) => setError(errorOf(err, "Could not load this chat.")));
	}, [id]);
	useEffect(load, [load]);
	const submit = async (event) => {
		event.preventDefault();
		setSaving(true);
		setSaved("");
		try {
			await api.post(`${BASE}/review/${id}`, {
				outcome,
				note
			});
			setNote("");
			setOutcome("ok");
			setSaved("Review saved.");
			load();
			onReviewed();
		} catch (err) {
			setError(errorOf(err, "Could not save the review."));
		} finally {
			setSaving(false);
		}
	};
	if (error && !data) return /* @__PURE__ */ jsxs("div", {
		className: "rv-detail",
		children: [/* @__PURE__ */ jsx("div", {
			className: "lcp-error",
			role: "alert",
			children: error
		}), /* @__PURE__ */ jsx("button", {
			type: "button",
			className: "lcp-btn",
			onClick: onClose,
			children: "Close"
		})]
	});
	if (!data) return /* @__PURE__ */ jsx("div", {
		className: "rv-detail lcp-muted",
		children: "Loading…"
	});
	const { chat, messages, reviews } = data;
	return /* @__PURE__ */ jsxs("div", {
		className: "rv-detail",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "rv-detail-head",
				children: [/* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("b", {
						className: "lcp-mono",
						children: chat.conversationId
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "lcp-muted",
						children: [
							"Started ",
							when(chat.startedAt),
							" · ",
							statusText(chat.review)
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "lcp-muted",
						children: ["Flagged: ", reasonText(chat.flags.reasons)]
					})
				] }), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "lcp-btn lcp-btn--small",
					onClick: onClose,
					children: "Close"
				})]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "rv-transcript",
				"data-lenis-prevent": true,
				children: messages.map((m) => /* @__PURE__ */ jsxs("div", {
					className: `rv-msg rv-msg--${m.sender}`,
					children: [/* @__PURE__ */ jsxs("div", {
						className: "rv-msg-meta",
						children: [
							m.sender === "patient" ? "Patient" : m.sender === "ai" ? "AI" : m.sender === "agent" ? "Agent" : "System",
							" · ",
							when(m.at),
							m.safetyBlocked && /* @__PURE__ */ jsx("span", {
								className: "rv-badge",
								children: "Fixed safe reply"
							})
						]
					}), /* @__PURE__ */ jsx("div", { children: m.text })]
				}, m.id))
			}),
			reviews.length > 0 && /* @__PURE__ */ jsxs("div", {
				className: "rv-history",
				children: [/* @__PURE__ */ jsx("b", { children: "Reviews so far" }), /* @__PURE__ */ jsx("ul", { children: reviews.map((r) => /* @__PURE__ */ jsxs("li", { children: [
					/* @__PURE__ */ jsx("span", {
						className: r.outcome === "issue" ? "rv-issue" : "",
						children: r.outcome === "issue" ? "Issue" : "OK"
					}),
					" · ",
					r.reviewer.name || "Reviewer",
					" · ",
					when(r.at),
					r.note ? /* @__PURE__ */ jsx("div", {
						className: "rv-note",
						children: r.note
					}) : null
				] }, r.id)) })]
			}),
			/* @__PURE__ */ jsxs("form", {
				className: "rv-form",
				onSubmit: submit,
				children: [
					/* @__PURE__ */ jsx("b", { children: "Your review" }),
					/* @__PURE__ */ jsxs("div", {
						className: "rv-outcomes",
						children: [/* @__PURE__ */ jsxs("label", { children: [/* @__PURE__ */ jsx("input", {
							type: "radio",
							name: "outcome",
							value: "ok",
							checked: outcome === "ok",
							onChange: () => setOutcome("ok")
						}), " OK"] }), /* @__PURE__ */ jsxs("label", { children: [/* @__PURE__ */ jsx("input", {
							type: "radio",
							name: "outcome",
							value: "issue",
							checked: outcome === "issue",
							onChange: () => setOutcome("issue")
						}), " Issue"] })]
					}),
					/* @__PURE__ */ jsx("textarea", {
						value: note,
						maxLength: 1e3,
						onChange: (e) => setNote(e.target.value),
						placeholder: "Note",
						"aria-label": "Review note",
						rows: 3
					}),
					/* @__PURE__ */ jsx("span", {
						className: "lcp-help",
						children: "Don't include patient names or health details."
					}),
					error && /* @__PURE__ */ jsx("div", {
						className: "lcp-error",
						role: "alert",
						children: error
					}),
					saved && /* @__PURE__ */ jsx("div", {
						className: "lcp-muted",
						role: "status",
						children: saved
					}),
					/* @__PURE__ */ jsx("button", {
						type: "submit",
						className: "lcp-btn lcp-btn--primary",
						disabled: saving,
						children: saving ? "Saving…" : "Save review"
					}),
					/* @__PURE__ */ jsx("span", {
						className: "lcp-help",
						children: "Saving adds a new entry to the review log. Entries cannot be edited or deleted."
					})
				]
			})
		]
	});
}
//#endregion
export { AdminLiveReview as default };
