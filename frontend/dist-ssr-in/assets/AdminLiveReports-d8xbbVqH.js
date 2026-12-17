import { t as api } from "./api-Hy3yifFV.js";
import { O as useAdmin } from "../entry-server.js";
import { t as hub } from "./liveChatHub-C_CUeVbR.js";
import { t as NotificationsBanner } from "./NotificationsBanner-B4MxCnhd.js";
import { useEffect, useMemo, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/livechat/AdminLiveReports.jsx
var BASE = "/api/admin/livechat";
var seconds = (value) => {
	if (value === null || value === void 0) return "–";
	const s = Math.round(value);
	return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
};
var usd = (value) => `$${Number(value || 0).toFixed(value >= 10 ? 2 : 4).replace(/0+$/, "").replace(/\.$/, ".00")}`;
var addDays = (day, n) => {
	const [y, m, d] = day.split("-").map(Number);
	return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
var hourLabel = (h) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
var hourShort = (h) => `${h % 12 || 12}${h < 12 ? "a" : "p"}`;
var AI_COLOR = "var(--ai)";
var AGENT_COLOR = "var(--ok)";
var W = 720;
var H = 230;
var M = {
	left: 34,
	right: 8,
	top: 10,
	bottom: 26
};
function segmentPath(x, y, w, h, roundTop) {
	const r = roundTop ? Math.min(4, h, w / 2) : 0;
	if (r <= 0) return `M${x},${y}h${w}v${h}h${-w}z`;
	return `M${x},${y + r}a${r},${r} 0 0 1 ${r},${-r}h${w - 2 * r}a${r},${r} 0 0 1 ${r},${r}v${h - r}h${-w}z`;
}
function HourChart({ perHour }) {
	const [tip, setTip] = useState(null);
	const [asTable, setAsTable] = useState(false);
	const peak = Math.max(0, ...perHour.map((h) => h.ai + h.agent));
	const niceMax = Math.max(4, Math.ceil(peak / 4) * 4);
	const plotW = W - M.left - M.right;
	const plotH = H - M.top - M.bottom;
	const slot = plotW / 24;
	const barW = Math.min(24, slot * .62);
	const y = (n) => M.top + plotH - n / niceMax * plotH;
	const GAP = 2;
	const busiest = peak ? perHour.reduce((a, b) => b.ai + b.agent > a.ai + a.agent ? b : a) : null;
	const total = perHour.reduce((n, h) => n + h.ai + h.agent, 0);
	return /* @__PURE__ */ jsxs("div", {
		className: "lcp-panel",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "lcp-panel-head",
				children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", { children: "Chats per hour" }), /* @__PURE__ */ jsx("span", {
					className: "lcp-help",
					children: total ? `${total} chats in the range${busiest ? `. Busiest hour: ${hourLabel(busiest.hour)} (${busiest.ai + busiest.agent})` : ""}.` : "No chats in this range."
				})] }), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "lcp-btn lcp-btn--small",
					onClick: () => setAsTable(!asTable),
					"aria-pressed": asTable,
					children: asTable ? "Show chart" : "Show as table"
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "lcp-legend",
				"aria-label": "Legend",
				children: [/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("i", { style: { background: AI_COLOR } }), " Solved by AI"] }), /* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("i", { style: { background: AGENT_COLOR } }), " With an agent"] })]
			}),
			asTable ? /* @__PURE__ */ jsx("div", {
				className: "lcp-table-wrap",
				children: /* @__PURE__ */ jsxs("table", {
					className: "lcp-table",
					style: { minWidth: 0 },
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("th", { children: "Hour" }),
						/* @__PURE__ */ jsx("th", { children: "AI" }),
						/* @__PURE__ */ jsx("th", { children: "Agent" }),
						/* @__PURE__ */ jsx("th", { children: "Total" })
					] }) }), /* @__PURE__ */ jsxs("tbody", { children: [perHour.filter((h) => h.ai + h.agent > 0).map((h) => /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsxs("td", { children: [
							hourLabel(h.hour),
							"–",
							hourLabel((h.hour + 1) % 24)
						] }),
						/* @__PURE__ */ jsx("td", {
							className: "lcp-mono",
							children: h.ai
						}),
						/* @__PURE__ */ jsx("td", {
							className: "lcp-mono",
							children: h.agent
						}),
						/* @__PURE__ */ jsx("td", {
							className: "lcp-mono",
							children: h.ai + h.agent
						})
					] }, h.hour)), total === 0 && /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", {
						colSpan: 4,
						className: "lcp-muted",
						children: "No chats in this range"
					}) })] })]
				})
			}) : /* @__PURE__ */ jsxs("div", {
				className: "lcp-chart",
				onMouseLeave: () => setTip(null),
				children: [/* @__PURE__ */ jsxs("svg", {
					viewBox: `0 0 ${W} ${H}`,
					role: "img",
					"aria-label": "Chats per hour, solved by AI and with an agent",
					children: [
						[
							0,
							1,
							2,
							3,
							4
						].map((i) => {
							const v = niceMax / 4 * i;
							return /* @__PURE__ */ jsxs("g", { children: [/* @__PURE__ */ jsx("line", {
								x1: M.left,
								x2: W - M.right,
								y1: y(v),
								y2: y(v),
								className: "gl"
							}), /* @__PURE__ */ jsx("text", {
								x: M.left - 6,
								y: y(v) + 4,
								textAnchor: "end",
								children: v
							})] }, i);
						}),
						perHour.map((h) => {
							const cx = M.left + slot * h.hour + slot / 2;
							const x = cx - barW / 2;
							const aiH = h.ai / niceMax * plotH;
							const agentH = h.agent / niceMax * plotH;
							const aiTop = y(h.ai);
							return /* @__PURE__ */ jsxs("g", { children: [
								h.ai > 0 && /* @__PURE__ */ jsx("path", {
									d: segmentPath(x, aiTop, barW, aiH, h.agent === 0),
									style: { fill: AI_COLOR }
								}),
								h.agent > 0 && /* @__PURE__ */ jsx("path", {
									d: segmentPath(x, y(h.ai + h.agent), barW, Math.max(agentH - (h.ai > 0 ? GAP : 0), 1), true),
									style: { fill: AGENT_COLOR }
								}),
								h.hour % 3 === 0 && /* @__PURE__ */ jsx("text", {
									x: cx,
									y: H - 8,
									textAnchor: "middle",
									children: hourShort(h.hour)
								}),
								/* @__PURE__ */ jsx("rect", {
									x: M.left + slot * h.hour,
									y: M.top,
									width: slot,
									height: plotH,
									fill: "transparent",
									tabIndex: 0,
									"aria-label": `${hourLabel(h.hour)}: ${h.ai} solved by AI, ${h.agent} with an agent`,
									onMouseEnter: () => setTip({
										hour: h.hour,
										ai: h.ai,
										agent: h.agent,
										left: cx / W * 100,
										top: y(h.ai + h.agent) / H * 100
									}),
									onFocus: () => setTip({
										hour: h.hour,
										ai: h.ai,
										agent: h.agent,
										left: cx / W * 100,
										top: y(h.ai + h.agent) / H * 100
									}),
									onBlur: () => setTip(null)
								})
							] }, h.hour);
						}),
						/* @__PURE__ */ jsx("line", {
							x1: M.left,
							x2: W - M.right,
							y1: M.top + plotH,
							y2: M.top + plotH,
							className: "gx"
						})
					]
				}), tip && /* @__PURE__ */ jsxs("div", {
					className: "lcp-tip",
					style: {
						left: `${tip.left}%`,
						top: `calc(${tip.top}% - 6px)`
					},
					role: "status",
					children: [
						/* @__PURE__ */ jsxs("b", { children: [
							hourLabel(tip.hour),
							"–",
							hourLabel((tip.hour + 1) % 24)
						] }),
						/* @__PURE__ */ jsx("br", {}),
						"AI ",
						tip.ai,
						" · Agent ",
						tip.agent,
						" · Total ",
						tip.ai + tip.agent
					]
				})]
			})
		]
	});
}
function AdminLiveReports() {
	const { admin } = useAdmin();
	const me = String(admin?._id || admin?.id || "");
	const [range, setRange] = useState({
		from: "",
		to: ""
	});
	const [data, setData] = useState(null);
	const [error, setError] = useState("");
	useEffect(() => hub.acquire(me), [me]);
	useEffect(() => {
		let cancelled = false;
		api.get(`${BASE}/reports`, { params: range.from ? range : {} }).then(({ data: body }) => {
			if (cancelled) return;
			setData(body);
			setError("");
		}).catch((err) => {
			if (cancelled) return;
			const code = err?.response?.data?.error;
			setError(code === "range_too_long" ? "Choose a range of up to one year." : code === "invalid_range" ? "Choose a valid date range." : "Could not load the reports.");
		});
		return () => {
			cancelled = true;
		};
	}, [range]);
	const today = data?.range.today;
	const from = range.from || data?.range.from || "";
	const to = range.to || data?.range.to || "";
	const presets = useMemo(() => today ? [
		[
			"Today",
			today,
			today
		],
		[
			"Yesterday",
			addDays(today, -1),
			addDays(today, -1)
		],
		[
			"Last 7 days",
			addDays(today, -6),
			today
		],
		[
			"Last 30 days",
			addDays(today, -29),
			today
		],
		[
			"This month",
			`${today.slice(0, 7)}-01`,
			today
		]
	] : [], [today]);
	const c = data?.chats;
	const reply = data?.firstReply;
	const rating = data?.rating;
	const bookings = data?.bookings;
	const cost = data?.aiCost;
	const maxStars = Math.max(1, ...(rating?.distribution || []).map((d) => d.count));
	return /* @__PURE__ */ jsxs("div", {
		className: "lcp",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "lcp-title",
				children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
					className: "lcp-eyebrow",
					children: "Humancare Admin · Live Chat"
				}), /* @__PURE__ */ jsx("h2", { children: "Reports" })] }), data && /* @__PURE__ */ jsxs("span", {
					className: "lcp-mono lcp-muted",
					children: ["Time zone: ", data.range.timeZone]
				})]
			}),
			/* @__PURE__ */ jsx(NotificationsBanner, {}),
			/* @__PURE__ */ jsxs("div", {
				className: "lcp-range",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "lcp-chips",
						role: "group",
						"aria-label": "Date range",
						children: presets.map(([label, f, t]) => /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "lcp-chip",
							"aria-pressed": from === f && to === t,
							onClick: () => setRange({
								from: f,
								to: t
							}),
							children: label
						}, label))
					}),
					/* @__PURE__ */ jsxs("label", { children: ["From", /* @__PURE__ */ jsx("input", {
						type: "date",
						value: from,
						max: to || today,
						onChange: (e) => e.target.value && setRange({
							from: e.target.value,
							to: to && e.target.value <= to ? to : e.target.value
						})
					})] }),
					/* @__PURE__ */ jsxs("label", { children: ["To", /* @__PURE__ */ jsx("input", {
						type: "date",
						value: to,
						min: from,
						max: today,
						onChange: (e) => e.target.value && setRange({
							from: from || e.target.value,
							to: e.target.value
						})
					})] })
				]
			}),
			error && /* @__PURE__ */ jsx("div", {
				className: "lcp-error",
				role: "alert",
				children: error
			}),
			data && /* @__PURE__ */ jsxs(Fragment$1, { children: [
				/* @__PURE__ */ jsxs("div", {
					className: "lcp-cards",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "lcp-card",
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "lcp-n",
									children: c.today
								}),
								/* @__PURE__ */ jsx("div", {
									className: "lcp-l",
									children: "Chats today"
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "lcp-sub",
									children: [c.total, " in the selected range"]
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "lcp-card lcp-card--ai",
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "lcp-n",
									children: c.solvedByAiPercent === null ? "–" : `${c.solvedByAiPercent}%`
								}),
								/* @__PURE__ */ jsx("div", {
									className: "lcp-l",
									children: "Solved by AI"
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "lcp-sub",
									children: [
										c.solvedByAi,
										" of ",
										c.total,
										" chats never needed an agent"
									]
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "lcp-card lcp-card--ok",
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "lcp-n",
									children: seconds(reply.agentAvgSeconds)
								}),
								/* @__PURE__ */ jsx("div", {
									className: "lcp-l",
									children: "Agent first reply"
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "lcp-sub",
									children: [
										"From the Queue to the first message",
										reply.agentChats ? ` · ${reply.agentChats} chats` : "",
										". AI: ",
										seconds(reply.aiAvgSeconds)
									]
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "lcp-card lcp-card--warn",
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "lcp-n",
									children: rating.average === null ? "–" : `${rating.average} ★`
								}),
								/* @__PURE__ */ jsx("div", {
									className: "lcp-l",
									children: "Rating"
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "lcp-sub",
									children: [
										rating.count,
										" rating",
										rating.count === 1 ? "" : "s"
									]
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "lcp-card",
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "lcp-n",
									children: bookings.chatsWithBooking
								}),
								/* @__PURE__ */ jsx("div", {
									className: "lcp-l",
									children: "Bookings after chat"
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "lcp-sub",
									children: [
										"of ",
										bookings.chatsWithContact,
										" chats with contact details booked within ",
										bookings.windowDays,
										" days",
										bookings.truncated ? " (latest 2,000 chats)" : ""
									]
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "lcp-card lcp-card--ai",
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "lcp-n",
									children: usd(cost.todayUsd)
								}),
								/* @__PURE__ */ jsx("div", {
									className: "lcp-l",
									children: "AI cost today"
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "lcp-sub",
									children: [
										"Cap ",
										usd(cost.dailyCapUsd),
										" a day · this month ",
										usd(cost.monthUsd)
									]
								})
							]
						})
					]
				}),
				/* @__PURE__ */ jsx(HourChart, { perHour: data.perHour }),
				/* @__PURE__ */ jsxs("div", {
					className: "lcp-panel",
					children: [
						/* @__PURE__ */ jsx("h3", { children: "Rating" }),
						/* @__PURE__ */ jsx("span", {
							className: "lcp-help",
							children: rating.count ? `${rating.count} rating${rating.count === 1 ? "" : "s"} in the range` : "No ratings in this range."
						}),
						/* @__PURE__ */ jsx("div", {
							className: "lcp-bars",
							role: "list",
							children: [...rating.distribution].reverse().map((d) => /* @__PURE__ */ jsxs("div", {
								className: "lcp-bar-row",
								role: "listitem",
								children: [
									/* @__PURE__ */ jsxs("span", { children: [d.stars, " ★"] }),
									/* @__PURE__ */ jsx("span", {
										className: "lcp-bar-track",
										children: /* @__PURE__ */ jsx("span", {
											className: "lcp-bar-fill",
											style: {
												width: `${d.count / maxStars * 100}%`,
												display: "block"
											}
										})
									}),
									/* @__PURE__ */ jsx("span", {
										className: "lcp-mono",
										children: d.count
									})
								]
							}, d.stars))
						})
					]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "lcp-panel",
					children: [/* @__PURE__ */ jsx("h3", { children: "AI cost in the range" }), /* @__PURE__ */ jsxs("span", {
						className: "lcp-help",
						children: [
							usd(cost.rangeUsd),
							" · ",
							cost.rangeRequests,
							" requests · ",
							cost.rangeInputTokens.toLocaleString(),
							" input and ",
							cost.rangeOutputTokens.toLocaleString(),
							" output tokens. Kept even after chats are deleted."
						]
					})]
				}),
				/* @__PURE__ */ jsxs("p", {
					className: "lcp-note",
					children: [
						"\"Solved by AI\" counts chats that never needed an agent (including chats where the patient left), as a share of all chats started in the range. \"Bookings after chat\" counts a chat when its contact's email belongs to a registered user who booked an appointment within",
						" ",
						bookings.windowDays,
						" days after the chat started. Chats started by an admin count as agent chats."
					]
				})
			] })
		]
	});
}
//#endregion
export { AdminLiveReports as default };
