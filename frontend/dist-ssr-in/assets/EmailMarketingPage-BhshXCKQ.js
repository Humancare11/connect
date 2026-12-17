import { n as marketingApi, t as marketingAccessApi } from "./emailMarketingApi-BJpZkThy.js";
import { Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
//#region src/pages/admin/emailMarketing/marketingUtils.js
var rate = (part, whole) => whole ? `${Math.round(part / whole * 100)}%` : "–";
var initials = (name) => String(name || "?").replace(/^dr\.?\s*/i, "").split(/\s+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?";
var AVATAR_COLORS = [
	"#2563eb",
	"#c0397a",
	"#6d4bd1",
	"#c46a12",
	"#0f8a5f"
];
var avatarColor = (name) => {
	let h = 0;
	for (const ch of String(name || "")) h = h * 31 + ch.charCodeAt(0) >>> 0;
	return AVATAR_COLORS[h % AVATAR_COLORS.length];
};
var STATUS_LABELS = {
	replied: "Replied",
	clicked: "Clicked",
	opened: "Opened",
	delivered: "Not opened",
	sent: "Sent",
	bounced: "Bounced",
	complained: "Complained",
	unsub: "Unsubscribed",
	failed: "Failed",
	uncertain: "Uncertain",
	skipped: "Skipped",
	queued: "Waiting",
	sending: "Sending"
};
var statusLabel = (status) => STATUS_LABELS[status] || status;
var MAIN_FILTERS = [
	"all",
	"replied",
	"clicked",
	"opened",
	"delivered",
	"bounced",
	"unsub"
];
var EXTRA_FILTERS = [
	"sent",
	"complained",
	"failed",
	"uncertain",
	"skipped",
	"queued",
	"sending"
];
function filterCounts(people) {
	const counts = { all: people.length };
	for (const p of people) counts[p.status] = (counts[p.status] || 0) + 1;
	return counts;
}
function reportFilters(people) {
	const counts = filterCounts(people);
	return [...MAIN_FILTERS, ...EXTRA_FILTERS.filter((k) => counts[k])].map((key) => ({
		key,
		label: key === "all" ? "All" : statusLabel(key),
		count: counts[key] || 0
	}));
}
var filterPeople = (people, key) => key === "all" ? people : people.filter((p) => p.status === key);
var CAMPAIGN_STATUS = {
	draft: "Draft",
	sending: "Sending",
	sent: "Sent",
	stopped: "Stopped"
};
var campaignStatusLabel = (status) => CAMPAIGN_STATUS[status] || status;
function holdText(reason) {
	if (reason === "daily_cap") return "Today's sending limit was reached. Sending continues automatically tomorrow.";
	if (reason === "ses_unavailable") return "Amazon SES is not accepting mail right now. Sending will try again automatically.";
	return "";
}
function estimateText(estimate) {
	if (!estimate) return "";
	if (estimate.days > 1) return `About ${estimate.days} days (up to ${estimate.dailyCap} emails per day)`;
	return `About ${estimate.minutes} min (sent steadily, not all at once)`;
}
function insertAtCursor(value, start, end, insert) {
	const s = Math.max(0, Math.min(start ?? value.length, value.length));
	const e = Math.max(s, Math.min(end ?? s, value.length));
	return {
		value: value.slice(0, s) + insert + value.slice(e),
		cursor: s + insert.length
	};
}
var pad = (n) => String(n).padStart(2, "0");
var MONTHS = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec"
];
function formatDateTime(value) {
	if (!value) return "";
	const d = new Date(value);
	if (Number.isNaN(d.getTime())) return "";
	const h = d.getHours();
	return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${h % 12 || 12}:${pad(d.getMinutes())} ${h < 12 ? "am" : "pm"}`;
}
function formatWhen(value, now = Date.now()) {
	if (!value) return "—";
	const t = new Date(value).getTime();
	if (Number.isNaN(t)) return "—";
	const mins = Math.floor((now - t) / 6e4);
	if (mins < 1) return "just now";
	if (mins < 60) return `${mins} min ago`;
	if (mins < 1440) return `${Math.floor(mins / 60)} hr ago`;
	return formatDateTime(value);
}
var mailboxLabel = (m) => `${m.displayName} — ${m.address}`;
var errorMessage = (err, fallback = "Something went wrong. Please try again.") => err?.response?.data?.msg || err?.response?.data?.message || fallback;
var isEmail = (value) => /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[a-z]{2,}$/i.test(String(value || "").trim());
var MK_BASE = "/admin-dashboard/email-marketing";
function signatureStatus({ add, hasImage }) {
	if (!add) return "off";
	return hasImage ? "added" : "none";
}
function tabSwitchPlan({ from, to, html = "", sourceText = "" }) {
	if (from === to) return "none";
	if (to === "text") return String(html).trim() ? "replace" : "none";
	if (from === "text" && String(sourceText).trim()) return "choose";
	return "none";
}
//#endregion
//#region src/pages/admin/emailMarketing/AccessPanel.jsx
function AccessPanel() {
	const qc = useQueryClient();
	const q = useQuery({
		queryKey: ["marketing", "access-admins"],
		queryFn: marketingAccessApi.admins
	});
	const toggle = useMutation({
		mutationFn: ({ id, allowed }) => marketingAccessApi.setAccess(id, allowed),
		onSettled: () => qc.invalidateQueries({ queryKey: ["marketing", "access-admins"] })
	});
	const admins = q.data?.admins || [];
	return /* @__PURE__ */ jsxs("div", {
		className: "mk-access",
		children: [
			/* @__PURE__ */ jsx("h3", { children: "Who can use Email Marketing" }),
			/* @__PURE__ */ jsx("small", {
				className: "mk-hint",
				children: "Super Admins always have access. Switch it on for the admins who should send campaigns."
			}),
			q.isLoading && /* @__PURE__ */ jsx("div", {
				className: "mk-hint",
				children: "Loading…"
			}),
			q.isError && /* @__PURE__ */ jsx("div", {
				className: "mk-err",
				role: "alert",
				children: errorMessage(q.error, "Could not load the admins.")
			}),
			toggle.isError && /* @__PURE__ */ jsx("div", {
				className: "mk-err",
				role: "alert",
				children: errorMessage(toggle.error)
			}),
			q.isSuccess && !admins.length && /* @__PURE__ */ jsx("div", {
				className: "mk-hint",
				children: "There are no admins yet."
			}),
			admins.map((a) => /* @__PURE__ */ jsxs("label", {
				className: "mk-arow",
				children: [/* @__PURE__ */ jsx("input", {
					type: "checkbox",
					checked: a.allowed,
					disabled: toggle.isPending && toggle.variables?.id === a.id,
					onChange: (e) => toggle.mutate({
						id: a.id,
						allowed: e.target.checked
					})
				}), /* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("b", { children: a.name || a.email }), /* @__PURE__ */ jsx("small", { children: a.email })] })]
			}, a.id))
		]
	});
}
//#endregion
//#region src/pages/admin/emailMarketing/CampaignsList.jsx
function StatusCell({ c }) {
	const counts = c.counts || {};
	const done = (counts.sent || 0) + (counts.failed || 0) + (counts.uncertain || 0) + (counts.skipped || 0);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", {
		className: `mk-st ${c.status}`,
		children: campaignStatusLabel(c.status)
	}), c.status === "sending" && counts.total > 0 && /* @__PURE__ */ jsx("div", {
		className: "mk-minibar",
		"aria-hidden": "true",
		children: /* @__PURE__ */ jsx("i", { style: { width: `${Math.round(done / counts.total * 100)}%` } })
	})] });
}
function CampaignsList({ superAdmin }) {
	const navigate = useNavigate();
	const [showAccess, setShowAccess] = useState(false);
	const q = useQuery({
		queryKey: ["marketing", "campaigns"],
		queryFn: marketingApi.list,
		refetchInterval: 15e3
	});
	const campaigns = q.data?.campaigns || [];
	return /* @__PURE__ */ jsxs("section", {
		className: "mk-card",
		"aria-live": "polite",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "mk-chead",
				children: [
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h1", { children: "Campaigns" }), /* @__PURE__ */ jsx("p", { children: "Send designed HTML emails to companies, patients, doctors or anyone, with each person’s name filled in. Everyone gets their own email, and opens and clicks are tracked for each one." })] }),
					/* @__PURE__ */ jsx("div", { className: "mk-sp" }),
					superAdmin && /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "mk-btn mk-btn-g",
						onClick: () => setShowAccess((v) => !v),
						"aria-expanded": showAccess,
						children: "Who can use this page"
					}),
					/* @__PURE__ */ jsxs("button", {
						type: "button",
						className: "mk-btn mk-btn-p",
						onClick: () => navigate(`${MK_BASE}/new`),
						children: [/* @__PURE__ */ jsx("svg", {
							className: "mk-ico",
							viewBox: "0 0 24 24",
							"aria-hidden": "true",
							children: /* @__PURE__ */ jsx("path", { d: "M12 5v14M5 12h14" })
						}), "New campaign"]
					})
				]
			}),
			superAdmin && showAccess && /* @__PURE__ */ jsx(AccessPanel, {}),
			q.isLoading && /* @__PURE__ */ jsx("div", {
				className: "mk-empty",
				children: "Loading…"
			}),
			q.isError && /* @__PURE__ */ jsx("div", {
				className: "mk-err",
				role: "alert",
				children: errorMessage(q.error, "Could not load the campaigns.")
			}),
			q.isSuccess && !campaigns.length && /* @__PURE__ */ jsx("div", {
				className: "mk-empty",
				children: "No campaigns yet. Press “New campaign” to send the first one."
			}),
			campaigns.length > 0 && /* @__PURE__ */ jsx("div", {
				className: "mk-tbl-wrap",
				children: /* @__PURE__ */ jsxs("table", {
					className: "mk-tbl",
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("th", { children: "Campaign" }),
						/* @__PURE__ */ jsx("th", { children: "Sent by" }),
						/* @__PURE__ */ jsx("th", {
							className: "num",
							children: "Recipients"
						}),
						/* @__PURE__ */ jsx("th", {
							className: "num",
							children: "Delivered"
						}),
						/* @__PURE__ */ jsx("th", {
							className: "num",
							children: "Opened"
						}),
						/* @__PURE__ */ jsx("th", {
							className: "num",
							children: "Clicked"
						}),
						/* @__PURE__ */ jsx("th", { children: "Status" }),
						/* @__PURE__ */ jsx("th", { children: "Date" })
					] }) }), /* @__PURE__ */ jsx("tbody", { children: campaigns.map((c) => {
						const counts = c.counts || {};
						const live = c.status !== "draft";
						const by = c.sentBy || c.createdBy || "—";
						const base = counts.delivered || counts.sent;
						return /* @__PURE__ */ jsxs("tr", {
							className: "mk-click",
							onClick: () => navigate(`/admin-dashboard/email-marketing/campaign/${c.id}`),
							children: [
								/* @__PURE__ */ jsxs("td", {
									className: "mk-cname",
									children: [/* @__PURE__ */ jsx("b", { children: c.name }), /* @__PURE__ */ jsx("small", { children: c.fromAddress })]
								}),
								/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsxs("span", {
									className: "mk-byline",
									children: [/* @__PURE__ */ jsx("span", {
										className: "mk-av",
										style: { background: avatarColor(by) },
										children: initials(by)
									}), by]
								}) }),
								/* @__PURE__ */ jsx("td", {
									className: "num",
									children: counts.total ?? 0
								}),
								/* @__PURE__ */ jsx("td", {
									className: "num",
									children: live ? counts.delivered : "–"
								}),
								/* @__PURE__ */ jsx("td", {
									className: "num",
									children: live ? /* @__PURE__ */ jsxs(Fragment$1, { children: [counts.opened, /* @__PURE__ */ jsx("span", {
										className: "mk-pct",
										children: rate(counts.opened, base)
									})] }) : "–"
								}),
								/* @__PURE__ */ jsx("td", {
									className: "num",
									children: live ? /* @__PURE__ */ jsxs(Fragment$1, { children: [counts.clicked, /* @__PURE__ */ jsx("span", {
										className: "mk-pct",
										children: rate(counts.clicked, base)
									})] }) : "–"
								}),
								/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx(StatusCell, { c }) }),
								/* @__PURE__ */ jsx("td", {
									style: {
										whiteSpace: "nowrap",
										color: "var(--mk-muted)",
										fontSize: "12.5px"
									},
									children: c.startedAt ? formatDateTime(c.startedAt) : `Draft · edited ${formatDateTime(c.updatedAt)}`
								})
							]
						}, c.id);
					}) })]
				})
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mk-how",
				children: [
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("b", { children: "One email per person" }), "Enter 50 addresses and 50 separate emails go out. Nobody sees anyone else’s address."] }),
					/* @__PURE__ */ jsxs("div", { children: [
						/* @__PURE__ */ jsx("b", { children: "Names filled in" }),
						/* @__PURE__ */ jsx("span", {
							className: "mk-phchip",
							children: "{{name}}"
						}),
						" is replaced with each person’s own name."
					] }),
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("b", { children: "Replies on the Email page" }), "When someone replies, it arrives in that Mail ID’s Received folder on the Email page."] })
				]
			})
		]
	});
}
//#endregion
//#region src/pages/admin/emailMarketing/RecipientsStep.jsx
var MODES = [
	["emails", "Email addresses"],
	["lines", "Name + email"],
	["csv", "CSV upload"]
];
var MAX_FILE_BYTES$1 = 2e6;
var InfoIcon = () => /* @__PURE__ */ jsxs("svg", {
	className: "mk-ico",
	viewBox: "0 0 24 24",
	"aria-hidden": "true",
	children: [/* @__PURE__ */ jsx("circle", {
		cx: "12",
		cy: "12",
		r: "9"
	}), /* @__PURE__ */ jsx("path", { d: "M12 8h0M11 12h1v5h1" })]
});
function RecipientsStep({ mailboxes, mailboxId, setMailboxId, name, setName, mode, setMode, raw, setRaw, csvName, setCsvName, parse, parseError, fallbackName, onFileError }) {
	const onCsv = (e) => {
		const file = e.target.files?.[0];
		if (!file) return;
		if (file.size > MAX_FILE_BYTES$1) return onFileError("That file is too large (limit 2 MB).");
		const reader = new FileReader();
		reader.onload = () => {
			setRaw((r) => ({
				...r,
				csv: String(reader.result || "")
			}));
			setCsvName(file.name);
		};
		reader.readAsText(file);
	};
	const list = parse?.list || [];
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("div", {
			className: "mk-grid2",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "mk-field",
				children: [
					/* @__PURE__ */ jsx("label", {
						htmlFor: "mk-from",
						children: "From"
					}),
					/* @__PURE__ */ jsxs("select", {
						className: "mk-sel",
						id: "mk-from",
						value: mailboxId,
						onChange: (e) => setMailboxId(e.target.value),
						children: [!mailboxes.length && /* @__PURE__ */ jsx("option", {
							value: "",
							children: "No Mail ID is allowed for marketing"
						}), mailboxes.map((m) => /* @__PURE__ */ jsx("option", {
							value: m.id,
							children: mailboxLabel(m)
						}, m.id))]
					}),
					/* @__PURE__ */ jsx("small", { children: "Only Mail IDs approved for marketing. support@ is left out to protect its reputation." })
				]
			}), /* @__PURE__ */ jsxs("div", {
				className: "mk-field",
				children: [
					/* @__PURE__ */ jsx("label", {
						htmlFor: "mk-name",
						children: "Campaign name"
					}),
					/* @__PURE__ */ jsx("input", {
						className: "mk-inp",
						id: "mk-name",
						value: name,
						maxLength: 120,
						onChange: (e) => setName(e.target.value),
						placeholder: "For example: Corporate wellness offer"
					}),
					/* @__PURE__ */ jsx("small", { children: "For your team only. Recipients never see it." })
				]
			})]
		}),
		!mailboxes.length && /* @__PURE__ */ jsxs("div", {
			className: "mk-callout warn",
			children: [/* @__PURE__ */ jsx(InfoIcon, {}), /* @__PURE__ */ jsx("div", { children: "No Mail ID is switched on for marketing yet. A Super Admin can turn on “Allowed for marketing” for a Mail ID in Email → Mail IDs." })]
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "mk-field",
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "mk-flabel",
					children: "Recipients"
				}),
				/* @__PURE__ */ jsx("div", {
					className: "mk-tabs",
					role: "tablist",
					children: MODES.map(([key, label]) => /* @__PURE__ */ jsx("button", {
						type: "button",
						role: "tab",
						"aria-selected": mode === key,
						className: mode === key ? "on" : "",
						onClick: () => setMode(key),
						children: label
					}, key))
				}),
				mode === "emails" && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("textarea", {
					className: "mk-ta",
					spellCheck: "false",
					"aria-label": "Email addresses",
					placeholder: "a@example.com, b@example.com, c@example.com",
					value: raw.emails,
					onChange: (e) => setRaw((r) => ({
						...r,
						emails: e.target.value
					}))
				}), /* @__PURE__ */ jsxs("small", { children: [
					"Separate with commas, semicolons or new lines. There are no names here, so ",
					/* @__PURE__ */ jsx("span", {
						className: "mk-phchip",
						children: "{{name}}"
					}),
					" becomes \"",
					fallbackName || "there",
					"\"."
				] })] }),
				mode === "lines" && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("textarea", {
					className: "mk-ta",
					spellCheck: "false",
					"aria-label": "Name and email, one person per line",
					placeholder: "Anil Sharma, anil@example.com\nPriya Mehta, Acme Travels, priya@example.com",
					value: raw.lines,
					onChange: (e) => setRaw((r) => ({
						...r,
						lines: e.target.value
					}))
				}), /* @__PURE__ */ jsxs("small", { children: [
					"One person per line: ",
					/* @__PURE__ */ jsx("b", { children: "Name, email" }),
					" or ",
					/* @__PURE__ */ jsx("b", { children: "Name, Company, email" })
				] })] }),
				mode === "csv" && /* @__PURE__ */ jsxs("div", {
					className: "mk-drop",
					children: [
						/* @__PURE__ */ jsx("input", {
							type: "file",
							accept: ".csv,text/csv",
							"aria-label": "Upload CSV",
							onChange: onCsv
						}),
						/* @__PURE__ */ jsxs("svg", {
							className: "mk-ico",
							viewBox: "0 0 24 24",
							style: {
								width: 26,
								height: 26
							},
							"aria-hidden": "true",
							children: [/* @__PURE__ */ jsx("path", { d: "M12 16V4M7 9l5-5 5 5" }), /* @__PURE__ */ jsx("path", { d: "M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" })]
						}),
						/* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsx("b", { children: csvName || "Drop a CSV file here or click to choose" }) }),
						/* @__PURE__ */ jsxs("small", { children: [
							"Columns: ",
							/* @__PURE__ */ jsx("b", { children: "name" }),
							", ",
							/* @__PURE__ */ jsx("b", { children: "company" }),
							" (optional), ",
							/* @__PURE__ */ jsx("b", { children: "email" }),
							". In Excel, use \"Save as CSV\" and upload the file."
						] })
					]
				})
			]
		}),
		parseError && /* @__PURE__ */ jsxs("div", {
			className: "mk-callout bad",
			role: "alert",
			children: [/* @__PURE__ */ jsx(InfoIcon, {}), /* @__PURE__ */ jsx("div", { children: parseError })]
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "mk-parse",
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "mk-pstats",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "good",
							children: [/* @__PURE__ */ jsx("b", { children: parse?.willReceive ?? 0 }), /* @__PURE__ */ jsx("span", { children: "Will receive" })]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: parse?.invalidCount ? "bad" : "",
							children: [/* @__PURE__ */ jsx("b", { children: parse?.invalidCount ?? 0 }), /* @__PURE__ */ jsx("span", { children: "Invalid" })]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: parse?.duplicates ? "warnc" : "",
							children: [/* @__PURE__ */ jsx("b", { children: parse?.duplicates ?? 0 }), /* @__PURE__ */ jsx("span", { children: "Duplicates removed" })]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: parse?.suppressedCount ? "warnc" : "",
							children: [/* @__PURE__ */ jsx("b", { children: parse?.suppressedCount ?? 0 }), /* @__PURE__ */ jsx("span", { children: "Unsubscribed, skipped" })]
						})
					]
				}),
				list.length ? /* @__PURE__ */ jsx("div", {
					className: "mk-plist",
					children: /* @__PURE__ */ jsx("table", { children: /* @__PURE__ */ jsx("tbody", { children: list.map((r, i) => /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("td", {
							style: {
								color: "var(--mk-faint)",
								width: 36
							},
							children: i + 1
						}),
						/* @__PURE__ */ jsx("td", { children: r.name ? r.name : /* @__PURE__ */ jsxs("span", {
							className: "mk-miss",
							children: [
								"No name → \"",
								fallbackName || "there",
								"\""
							]
						}) }),
						/* @__PURE__ */ jsx("td", {
							style: { color: "var(--mk-muted)" },
							children: r.company
						}),
						/* @__PURE__ */ jsx("td", {
							style: { color: "var(--mk-muted)" },
							children: r.email
						})
					] }, r.email)) }) })
				}) : /* @__PURE__ */ jsx("div", {
					style: {
						padding: 16,
						color: "var(--mk-muted)"
					},
					children: "Add recipients above. They will be listed here."
				}),
				parse?.willReceive > list.length && /* @__PURE__ */ jsxs("div", {
					style: {
						padding: "8px 14px",
						color: "var(--mk-muted)",
						fontSize: 12.5
					},
					children: [
						"Showing the first ",
						list.length,
						" of ",
						parse.willReceive,
						"."
					]
				}),
				parse?.invalidCount > 0 && /* @__PURE__ */ jsxs("div", {
					className: "mk-badlist",
					children: [
						"These addresses are invalid and will not be sent: ",
						parse.invalid.map((b, i) => /* @__PURE__ */ jsx("code", { children: b }, `${b}-${i}`)).reduce((a, c) => [
							a,
							" ",
							c
						]),
						parse.invalidCount > parse.invalid.length && ` and ${parse.invalidCount - parse.invalid.length} more`
					]
				}),
				parse?.suppressedCount > 0 && /* @__PURE__ */ jsxs("div", {
					className: "mk-badlist warn",
					children: [
						"These people unsubscribed earlier (or their address bounced) and will not be sent: ",
						parse.suppressed.map((b) => /* @__PURE__ */ jsx("code", { children: b }, b)).reduce((a, c) => [
							a,
							" ",
							c
						]),
						parse.suppressedCount > parse.suppressed.length && ` and ${parse.suppressedCount - parse.suppressed.length} more`
					]
				})
			]
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "mk-callout info",
			children: [/* @__PURE__ */ jsx(InfoIcon, {}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("b", { children: [parse?.willReceive ?? 0, " separate emails will be sent."] }), " Each person sees only their own email, never anyone else’s address."] })]
		})
	] });
}
//#endregion
//#region src/pages/admin/emailMarketing/ContentStep.jsx
var MAX_FILE_BYTES = 1e6;
function ContentStep({ subject, setSubject, html, setHtml, cmode, setCmode, htmlName, setHtmlName, sourceText, setSourceText, signature, addSignature, setAddSignature, fallbackName, setFallbackName, fallbackCompany, setFallbackCompany, onFileError }) {
	const taRef = useRef(null);
	const [pending, setPending] = useState(null);
	const [converting, setConverting] = useState(false);
	const insert = (placeholder) => {
		if (cmode === "file") return setCmode("paste");
		const ta = taRef.current;
		const { value, cursor } = insertAtCursor(cmode === "text" ? sourceText : html, ta?.selectionStart, ta?.selectionEnd, placeholder);
		(cmode === "text" ? setSourceText : setHtml)(value);
		requestAnimationFrame(() => {
			if (!taRef.current) return;
			taRef.current.focus();
			taRef.current.selectionStart = taRef.current.selectionEnd = cursor;
		});
	};
	const switchTo = (to) => {
		const kind = tabSwitchPlan({
			from: cmode,
			to,
			html,
			sourceText
		});
		if (kind === "none") return setCmode(to);
		setPending({
			to,
			kind
		});
	};
	const finishSwitch = (to, { clearHtml = false } = {}) => {
		if (clearHtml) setHtml("");
		setHtmlName("");
		setCmode(to);
		setPending(null);
	};
	const convertThenSwitch = async (to) => {
		setConverting(true);
		try {
			setHtml((await marketingApi.textToHtml(sourceText)).html || "");
			setHtmlName("");
			setCmode(to);
			setPending(null);
		} catch (err) {
			onFileError(errorMessage(err, "The text could not be converted."));
			setPending(null);
		} finally {
			setConverting(false);
		}
	};
	const onFile = (e) => {
		const file = e.target.files?.[0];
		if (!file) return;
		if (file.size > MAX_FILE_BYTES) return onFileError("That file is too large (limit 1 MB).");
		const reader = new FileReader();
		reader.onload = () => {
			setHtml(String(reader.result || ""));
			setHtmlName(file.name);
		};
		reader.readAsText(file);
	};
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("div", {
			className: "mk-field",
			children: [
				/* @__PURE__ */ jsx("label", {
					htmlFor: "mk-subject",
					children: "Subject"
				}),
				/* @__PURE__ */ jsx("input", {
					className: "mk-inp",
					id: "mk-subject",
					value: subject,
					maxLength: 300,
					onChange: (e) => setSubject(e.target.value)
				}),
				/* @__PURE__ */ jsxs("small", { children: [
					"You can use ",
					/* @__PURE__ */ jsx("span", {
						className: "mk-phchip",
						children: "{{name}}"
					}),
					" in the subject too."
				] })
			]
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "mk-field",
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "mk-flabel",
					children: "Email design (HTML)"
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "mk-ph",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "mk-tabs",
							children: [
								/* @__PURE__ */ jsx("button", {
									type: "button",
									className: cmode === "paste" ? "on" : "",
									onClick: () => switchTo("paste"),
									children: "Paste HTML"
								}),
								/* @__PURE__ */ jsx("button", {
									type: "button",
									className: cmode === "file" ? "on" : "",
									onClick: () => switchTo("file"),
									children: "Upload .html file"
								}),
								/* @__PURE__ */ jsx("button", {
									type: "button",
									className: cmode === "text" ? "on" : "",
									onClick: () => switchTo("text"),
									children: "Write text"
								})
							]
						}),
						/* @__PURE__ */ jsx("span", { className: "mk-sp" }),
						/* @__PURE__ */ jsxs("button", {
							type: "button",
							className: "mk-btn mk-btn-g mk-btn-s",
							onClick: () => insert("{{name}}"),
							children: ["+ Insert ", /* @__PURE__ */ jsx("span", {
								className: "mk-phchip",
								children: "{{name}}"
							})]
						}),
						/* @__PURE__ */ jsxs("button", {
							type: "button",
							className: "mk-btn mk-btn-g mk-btn-s",
							onClick: () => insert("{{company}}"),
							children: ["+ Insert ", /* @__PURE__ */ jsx("span", {
								className: "mk-phchip",
								children: "{{company}}"
							})]
						})
					]
				}),
				pending && /* @__PURE__ */ jsx("div", {
					className: "mk-callout warn",
					role: "alert",
					style: { marginBottom: 8 },
					children: /* @__PURE__ */ jsx("div", { children: pending.kind === "replace" ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
						/* @__PURE__ */ jsx("b", { children: "Your HTML will be replaced." }),
						" The email will be made from the text you type instead.",
						/* @__PURE__ */ jsxs("div", {
							style: {
								display: "flex",
								gap: 8,
								marginTop: 8,
								flexWrap: "wrap"
							},
							children: [/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "mk-btn mk-btn-p mk-btn-s",
								onClick: () => finishSwitch(pending.to, { clearHtml: true }),
								children: "Replace and write text"
							}), /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "mk-btn mk-btn-g mk-btn-s",
								onClick: () => setPending(null),
								children: "Keep my HTML"
							})]
						})
					] }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
						/* @__PURE__ */ jsx("b", { children: "You have written text." }),
						" What should happen to it?",
						/* @__PURE__ */ jsxs("div", {
							style: {
								display: "flex",
								gap: 8,
								marginTop: 8,
								flexWrap: "wrap"
							},
							children: [
								/* @__PURE__ */ jsx("button", {
									type: "button",
									className: "mk-btn mk-btn-p mk-btn-s",
									disabled: converting,
									onClick: () => convertThenSwitch(pending.to),
									children: converting ? "Converting…" : "Convert my text to HTML first"
								}),
								/* @__PURE__ */ jsx("button", {
									type: "button",
									className: "mk-btn mk-btn-g mk-btn-s",
									disabled: converting,
									onClick: () => finishSwitch(pending.to, { clearHtml: true }),
									children: "Start empty"
								}),
								/* @__PURE__ */ jsx("button", {
									type: "button",
									className: "mk-btn mk-btn-g mk-btn-s",
									disabled: converting,
									onClick: () => setPending(null),
									children: "Cancel"
								})
							]
						})
					] }) })
				}),
				cmode === "text" ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("textarea", {
					ref: taRef,
					className: "mk-ta",
					spellCheck: "true",
					"aria-label": "Email text",
					value: sourceText,
					maxLength: 5e4,
					placeholder: "Hello {{name}},\n\nWrite your message here. A blank line starts a new paragraph.\n\nLinks such as https://humancareconnect.co become clickable.",
					onChange: (e) => setSourceText(e.target.value)
				}), /* @__PURE__ */ jsx("small", { children: "We turn this into a clean, simple email layout for you. Nothing you type is treated as code." })] }) : cmode === "paste" ? /* @__PURE__ */ jsx("textarea", {
					ref: taRef,
					className: "mk-ta code",
					spellCheck: "false",
					"aria-label": "Email design (HTML)",
					value: html,
					onChange: (e) => setHtml(e.target.value)
				}) : /* @__PURE__ */ jsxs("div", {
					className: "mk-drop",
					children: [
						/* @__PURE__ */ jsx("input", {
							type: "file",
							accept: ".html,.htm,text/html",
							"aria-label": "Upload HTML file",
							onChange: onFile
						}),
						/* @__PURE__ */ jsxs("svg", {
							className: "mk-ico",
							viewBox: "0 0 24 24",
							style: {
								width: 26,
								height: 26
							},
							"aria-hidden": "true",
							children: [/* @__PURE__ */ jsx("path", { d: "M12 16V4M7 9l5-5 5 5" }), /* @__PURE__ */ jsx("path", { d: "M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" })]
						}),
						/* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsx("b", { children: htmlName || "Drop an .html file here or click to choose" }) }),
						/* @__PURE__ */ jsx("small", { children: "An HTML file exported from Mailchimp, Canva or any email editor." })
					]
				}),
				/* @__PURE__ */ jsx("small", { children: "Scripts and anything else email apps do not run are removed automatically when you continue." })
			]
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "mk-field",
			children: [
				/* @__PURE__ */ jsxs("label", {
					className: "mk-chk",
					children: [/* @__PURE__ */ jsx("input", {
						type: "checkbox",
						checked: addSignature,
						onChange: (e) => setAddSignature(e.target.checked)
					}), /* @__PURE__ */ jsx("span", { children: "Add my signature" })]
				}),
				addSignature && signature?.hasImage && signature.previewUrl && /* @__PURE__ */ jsxs("div", {
					style: { marginTop: 6 },
					children: [/* @__PURE__ */ jsx("img", {
						src: signature.previewUrl,
						alt: "Your signature",
						style: {
							width: Math.min(signature.displayWidth || 210, 210),
							height: "auto",
							display: "block",
							border: "1px solid var(--mk-line)",
							borderRadius: 6
						}
					}), /* @__PURE__ */ jsx("small", { children: "Added after your message, before the unsubscribe footer. It is the signature of whoever presses Send." })]
				}),
				addSignature && signature && !signature.hasImage && /* @__PURE__ */ jsxs("small", { children: [
					"You have no signature yet, so none will be added.",
					" ",
					/* @__PURE__ */ jsx("a", {
						href: "/admin-dashboard/email/settings/my-signature",
						target: "_blank",
						rel: "noopener noreferrer",
						children: "My signature"
					})
				] }),
				!addSignature && /* @__PURE__ */ jsx("small", { children: "Your signature (from My signature on the Email page) is added after the message when this is ticked." })
			]
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "mk-grid2",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "mk-field",
				children: [
					/* @__PURE__ */ jsx("label", {
						htmlFor: "mk-fb-name",
						children: "If a name is missing, use"
					}),
					/* @__PURE__ */ jsx("input", {
						className: "mk-inp",
						id: "mk-fb-name",
						value: fallbackName,
						maxLength: 60,
						onChange: (e) => setFallbackName(e.target.value),
						placeholder: "there"
					}),
					/* @__PURE__ */ jsx("small", { children: "For example \"Hello there,\" when the list has no name." }),
					/* @__PURE__ */ jsx("label", {
						htmlFor: "mk-fb-company",
						style: { marginTop: 8 },
						children: "If a company is missing, use"
					}),
					/* @__PURE__ */ jsx("input", {
						className: "mk-inp",
						id: "mk-fb-company",
						value: fallbackCompany,
						maxLength: 60,
						onChange: (e) => setFallbackCompany(e.target.value),
						placeholder: "(leave empty for nothing)"
					})
				]
			}), /* @__PURE__ */ jsxs("div", {
				className: "mk-field",
				children: [/* @__PURE__ */ jsx("span", {
					className: "mk-flabel",
					children: "Added automatically"
				}), /* @__PURE__ */ jsxs("div", {
					className: "mk-checks",
					children: [
						/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", {
							className: "mk-ok-i",
							children: "✓"
						}), "An unsubscribe link at the bottom of every email"] }),
						/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", {
							className: "mk-ok-i",
							children: "✓"
						}), "Hidden tracking of opens and link clicks"] }),
						/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", {
							className: "mk-ok-i",
							children: "✓"
						}), "Replies go to this Mail ID’s Gmail inbox"] })
					]
				})]
			})]
		})
	] });
}
//#endregion
//#region src/pages/admin/emailMarketing/PreviewStep.jsx
function PreviewStep({ pv, loading, error, pvIdx, setPvIdx, device, setDevice, from, testTo, setTestTo, onTest, testBusy, testMsg }) {
	const total = pv?.total || 0;
	const step = (d) => total && setPvIdx((i) => (i + d + total) % total);
	return /* @__PURE__ */ jsxs("div", {
		className: "mk-pv",
		children: [/* @__PURE__ */ jsxs("div", {
			style: { minWidth: 0 },
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "mk-pvbar",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "mk-who-nav",
							children: [
								/* @__PURE__ */ jsx("button", {
									type: "button",
									className: "mk-btn mk-btn-g mk-btn-s",
									onClick: () => step(-1),
									"aria-label": "Previous recipient",
									disabled: total < 2,
									children: "‹"
								}),
								/* @__PURE__ */ jsxs("span", { children: [
									"Preview for ",
									/* @__PURE__ */ jsx("b", { children: pv?.recipient?.name || "there" }),
									" · ",
									pv?.recipient?.email || "",
									" ",
									/* @__PURE__ */ jsxs("span", {
										style: { color: "var(--mk-faint)" },
										children: [
											"(",
											total ? pvIdx + 1 : 0,
											"/",
											total,
											")"
										]
									})
								] }),
								/* @__PURE__ */ jsx("button", {
									type: "button",
									className: "mk-btn mk-btn-g mk-btn-s",
									onClick: () => step(1),
									"aria-label": "Next recipient",
									disabled: total < 2,
									children: "›"
								})
							]
						}),
						/* @__PURE__ */ jsx("span", { className: "mk-sp" }),
						/* @__PURE__ */ jsxs("div", {
							className: "mk-tabs",
							children: [/* @__PURE__ */ jsx("button", {
								type: "button",
								className: device === "desktop" ? "on" : "",
								onClick: () => setDevice("desktop"),
								children: "Desktop"
							}), /* @__PURE__ */ jsx("button", {
								type: "button",
								className: device === "mobile" ? "on" : "",
								onClick: () => setDevice("mobile"),
								children: "Mobile"
							})]
						})
					]
				}),
				error && /* @__PURE__ */ jsx("div", {
					className: "mk-callout bad",
					role: "alert",
					children: error
				}),
				/* @__PURE__ */ jsxs("div", {
					className: `mk-inbox ${device}`,
					children: [/* @__PURE__ */ jsxs("div", {
						className: "mk-inbox-h",
						children: [
							/* @__PURE__ */ jsx("b", { children: pv?.subject || (loading ? "Loading…" : "") }),
							from,
							" · to ",
							pv?.recipient?.email || ""
						]
					}), /* @__PURE__ */ jsx("iframe", {
						title: "Mail preview",
						sandbox: "",
						srcDoc: pv?.html || ""
					})]
				})
			]
		}), /* @__PURE__ */ jsxs("aside", {
			className: "mk-side-box",
			children: [
				/* @__PURE__ */ jsx("h3", { children: "Send yourself a test" }),
				/* @__PURE__ */ jsx("small", {
					className: "mk-hint",
					children: "The test uses the first recipient’s name, so you can check that the placeholder works."
				}),
				/* @__PURE__ */ jsx("input", {
					className: "mk-inp",
					type: "email",
					placeholder: "you@humancareconnect.co",
					value: testTo,
					onChange: (e) => setTestTo(e.target.value),
					"aria-label": "Test email address"
				}),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "mk-btn mk-btn-g",
					onClick: onTest,
					disabled: testBusy || !testTo.trim(),
					children: testBusy ? "Sending…" : "Send test mail"
				}),
				testMsg && /* @__PURE__ */ jsx("small", {
					className: "mk-hint",
					role: "status",
					children: testMsg
				}),
				/* @__PURE__ */ jsx("h3", {
					style: { marginTop: 8 },
					children: "Checks"
				}),
				/* @__PURE__ */ jsx("div", {
					className: "mk-checks",
					children: (pv?.checks || []).map((c) => /* @__PURE__ */ jsxs("div", { children: [
						/* @__PURE__ */ jsx("span", {
							className: c.ok ? "mk-ok-i" : "mk-warn-i",
							children: c.ok ? "✓" : "!"
						}),
						c.text,
						c.link && /* @__PURE__ */ jsxs(Fragment$1, { children: [" · ", /* @__PURE__ */ jsx("a", {
							href: c.link.href,
							target: "_blank",
							rel: "noopener noreferrer",
							children: c.link.text
						})] })
					] }, c.key))
				})
			]
		})]
	});
}
//#endregion
//#region src/pages/admin/emailMarketing/SendStep.jsx
function SendStep({ from, subject, total, skipped, estimate, confirm, setConfirm, onSend, busy, ready, error, signature = "off" }) {
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("div", {
			className: "mk-sum",
			children: [
				/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "From" }), /* @__PURE__ */ jsx("b", { children: from })] }),
				/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Subject" }), /* @__PURE__ */ jsx("b", { children: subject })] }),
				/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Recipients" }), /* @__PURE__ */ jsxs("b", { children: [total, " people, one email each"] })] }),
				/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Skipped" }), /* @__PURE__ */ jsxs("b", { children: [
					skipped.invalid,
					" invalid · ",
					skipped.duplicates,
					" duplicates · ",
					skipped.suppressed,
					" unsubscribed"
				] })] }),
				signature !== "off" && /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Signature" }), signature === "added" ? /* @__PURE__ */ jsx("b", { children: "Your signature is added before the footer" }) : /* @__PURE__ */ jsxs("b", { children: ["none (you have no signature yet) · ", /* @__PURE__ */ jsx("a", {
					href: "/admin-dashboard/email/settings/my-signature",
					target: "_blank",
					rel: "noopener noreferrer",
					children: "My signature"
				})] })] }),
				/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Estimated time" }), /* @__PURE__ */ jsx("b", { children: estimateText(estimate) })] }),
				/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("span", { children: "Sent through" }), /* @__PURE__ */ jsx("b", { children: "Amazon SES. Normal Gmail mail is not affected." })] })
			]
		}),
		!ready && /* @__PURE__ */ jsx("div", {
			className: "mk-callout warn",
			role: "status",
			children: /* @__PURE__ */ jsx("div", { children: "Sending is not fully set up on the server yet, so the Send button will be refused. Ask your tech team to finish the Email Marketing setup." })
		}),
		error && /* @__PURE__ */ jsx("div", {
			className: "mk-callout bad",
			role: "alert",
			children: /* @__PURE__ */ jsx("div", { children: error })
		}),
		/* @__PURE__ */ jsxs("label", {
			className: "mk-chk",
			children: [/* @__PURE__ */ jsx("input", {
				type: "checkbox",
				checked: confirm,
				onChange: (e) => setConfirm(e.target.checked)
			}), /* @__PURE__ */ jsx("span", { children: "I have checked the preview and the test email. Sent emails cannot be recalled." })]
		}),
		/* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsxs("button", {
			type: "button",
			className: "mk-btn mk-btn-p",
			onClick: onSend,
			disabled: !confirm || busy || !total,
			children: [/* @__PURE__ */ jsxs("svg", {
				className: "mk-ico",
				viewBox: "0 0 24 24",
				"aria-hidden": "true",
				children: [/* @__PURE__ */ jsx("path", { d: "m22 2-7 20-4-9-9-4z" }), /* @__PURE__ */ jsx("path", { d: "M22 2 11 13" })]
			}), busy ? "Starting…" : `Send to ${total} recipients`]
		}) })
	] });
}
//#endregion
//#region src/pages/admin/emailMarketing/CampaignWizard.jsx
var STEPS = [
	"Recipients",
	"Content",
	"Preview & test",
	"Send"
];
function CampaignWizard({ initial }) {
	const navigate = useNavigate();
	const qc = useQueryClient();
	const mailboxesQ = useQuery({
		queryKey: ["marketing", "mailboxes"],
		queryFn: marketingApi.mailboxes
	});
	const mailboxes = useMemo(() => mailboxesQ.data?.mailboxes || [], [mailboxesQ.data]);
	const [campaignId, setCampaignId] = useState(initial?.id || null);
	const [saved, setSaved] = useState(initial);
	const [step, setStep] = useState(1);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const [name, setName] = useState(initial?.name || "");
	const [chosenMailbox, setChosenMailbox] = useState(initial?.mailboxId || "");
	const mailboxId = chosenMailbox || mailboxes[0]?.id || "";
	const [mode, setMode] = useState("lines");
	const [raw, setRaw] = useState({
		emails: "",
		lines: initial?.recipientsText || "",
		csv: ""
	});
	const [csvName, setCsvName] = useState("");
	const [parse, setParse] = useState(null);
	const [parseError, setParseError] = useState("");
	const [subject, setSubject] = useState(initial?.subject || "");
	const [html, setHtml] = useState(initial?.html || "");
	const [cmode, setCmode] = useState(initial?.contentMode || "paste");
	const [sourceText, setSourceText] = useState(initial?.sourceText || "");
	const signatureQ = useQuery({
		queryKey: ["marketing", "signature"],
		queryFn: marketingApi.signature
	});
	const [sigChoice, setSigChoice] = useState(null);
	const addSignature = sigChoice ?? initial?.addSignature ?? signatureQ.data?.autoAdd ?? false;
	const [htmlName, setHtmlName] = useState("");
	const [fallbackName, setFallbackName] = useState(initial?.fallbackName || "there");
	const [fallbackCompany, setFallbackCompany] = useState(initial?.fallbackCompany || "");
	const [pv, setPv] = useState(null);
	const [pvError, setPvError] = useState("");
	const [pvIdx, setPvIdx] = useState(0);
	const [device, setDevice] = useState("desktop");
	const [testTo, setTestTo] = useState("");
	const [testBusy, setTestBusy] = useState(false);
	const [testMsg, setTestMsg] = useState("");
	const [confirm, setConfirm] = useState(false);
	const text = raw[mode];
	useEffect(() => {
		if (!text.trim()) return void 0;
		let live = true;
		const timer = setTimeout(async () => {
			try {
				const result = await marketingApi.previewRecipients({
					mode,
					text
				});
				if (live) {
					setParse(result);
					setParseError("");
				}
			} catch (err) {
				if (live) {
					setParse(null);
					setParseError(errorMessage(err, "Could not read the recipients."));
				}
			}
		}, 400);
		return () => {
			live = false;
			clearTimeout(timer);
		};
	}, [mode, text]);
	const shownParse = text.trim() ? parse : null;
	const shownParseError = text.trim() ? parseError : "";
	const canGo = (n) => {
		if (n >= 2 && !(shownParse?.willReceive > 0 && name.trim() && mailboxId)) return false;
		if (n >= 3 && !(subject.trim() && (cmode === "text" ? sourceText.trim() : html.trim()))) return false;
		return true;
	};
	async function persist(upTo) {
		let id = campaignId;
		let view = saved;
		if (!id) {
			const created = await marketingApi.create({
				name: name.trim(),
				mailboxId
			});
			id = created.campaign.id;
			view = created.campaign;
			setCampaignId(id);
		}
		if (upTo >= 2) view = (await marketingApi.save(id, {
			name: name.trim(),
			mailboxId,
			recipients: {
				mode,
				text: raw[mode]
			}
		})).campaign;
		if (upTo >= 3) {
			const design = cmode === "text" ? {
				contentMode: "text",
				sourceText
			} : {
				contentMode: cmode,
				html
			};
			view = (await marketingApi.save(id, {
				subject,
				...design,
				fallbackName,
				fallbackCompany,
				addSignature
			})).campaign;
		}
		setSaved(view);
		qc.invalidateQueries({ queryKey: ["marketing", "campaigns"] });
		return {
			id,
			view
		};
	}
	async function goTo(n) {
		if (n === step || busy) return;
		setError("");
		if (n < step) return setStep(n);
		if (!canGo(n)) return;
		setBusy(true);
		try {
			await persist(n);
			setPvIdx(0);
			setStep(n);
		} catch (err) {
			setError(errorMessage(err));
		} finally {
			setBusy(false);
		}
	}
	useEffect(() => {
		if (step !== 3 || !campaignId) return void 0;
		let live = true;
		marketingApi.previewMail(campaignId, pvIdx).then((r) => live && (setPv(r), setPvError(""))).catch((err) => live && setPvError(errorMessage(err, "Could not load the preview.")));
		return () => {
			live = false;
		};
	}, [
		step,
		campaignId,
		pvIdx
	]);
	const pvLoading = step === 3 && !pvError && (!pv || pv.index !== pvIdx);
	async function sendTest() {
		if (!isEmail(testTo)) return setTestMsg("Enter a valid email address first.");
		setTestBusy(true);
		setTestMsg("");
		try {
			await marketingApi.sendTest(campaignId, testTo.trim());
			setTestMsg(`Test email sent to ${testTo.trim()}.`);
		} catch (err) {
			setTestMsg(errorMessage(err, "The test email could not be sent."));
		} finally {
			setTestBusy(false);
		}
	}
	async function send() {
		setBusy(true);
		setError("");
		try {
			const { id } = await persist(3);
			await marketingApi.send(id);
			qc.invalidateQueries({ queryKey: ["marketing", "campaigns"] });
			navigate(`${MK_BASE}/campaign/${id}`);
		} catch (err) {
			const missing = err?.response?.data?.missing;
			setError(missing?.length ? `${errorMessage(err)} Missing: ${missing.join(", ")}.` : errorMessage(err));
			setBusy(false);
		}
	}
	async function discard() {
		if (!campaignId || !window.confirm("Delete this draft? This cannot be undone.")) return;
		try {
			await marketingApi.remove(campaignId);
			qc.invalidateQueries({ queryKey: ["marketing", "campaigns"] });
			navigate(MK_BASE);
		} catch (err) {
			setError(errorMessage(err));
		}
	}
	const mailbox = mailboxes.find((m) => m.id === mailboxId);
	const fromText = mailbox ? mailbox.address : saved?.fromAddress || "";
	const nextOk = step < 4 && canGo(step + 1);
	const topRef = useRef(null);
	useEffect(() => {
		topRef.current?.scrollIntoView?.({ block: "nearest" });
	}, [step]);
	return /* @__PURE__ */ jsxs("section", {
		className: "mk-card",
		ref: topRef,
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "mk-chead",
				children: /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h2", { children: initial ? "Edit draft" : "New campaign" }), /* @__PURE__ */ jsxs("p", { children: [name.trim() || "Untitled campaign", fromText ? ` · from ${fromText}` : ""] })] })
			}),
			/* @__PURE__ */ jsx("div", {
				className: "mk-steps",
				role: "tablist",
				"aria-label": "Campaign steps",
				children: STEPS.map((label, i) => {
					const n = i + 1;
					return /* @__PURE__ */ jsxs("button", {
						type: "button",
						role: "tab",
						"aria-selected": step === n,
						className: `mk-step${step === n ? " on" : ""}${step > n ? " done" : ""}`,
						disabled: n > step && !canGo(n) || busy,
						onClick: () => goTo(n),
						children: [/* @__PURE__ */ jsx("i", { children: step > n ? "✓" : n }), label]
					}, label);
				})
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mk-body",
				children: [
					error && /* @__PURE__ */ jsx("div", {
						className: "mk-callout bad",
						role: "alert",
						children: /* @__PURE__ */ jsx("div", { children: error })
					}),
					step === 1 && /* @__PURE__ */ jsx(RecipientsStep, {
						mailboxes,
						mailboxId,
						setMailboxId: setChosenMailbox,
						name,
						setName,
						mode,
						setMode,
						raw,
						setRaw,
						csvName,
						setCsvName,
						parse: shownParse,
						parseError: shownParseError,
						fallbackName,
						onFileError: setError
					}),
					step === 2 && /* @__PURE__ */ jsx(ContentStep, {
						subject,
						setSubject,
						html,
						setHtml,
						cmode,
						setCmode,
						htmlName,
						setHtmlName,
						sourceText,
						setSourceText,
						signature: signatureQ.data,
						addSignature,
						setAddSignature: setSigChoice,
						fallbackName,
						setFallbackName,
						fallbackCompany,
						setFallbackCompany,
						onFileError: setError
					}),
					step === 3 && /* @__PURE__ */ jsx(PreviewStep, {
						pv,
						loading: pvLoading,
						error: pvError,
						pvIdx,
						setPvIdx,
						device,
						setDevice,
						from: mailbox ? `${mailbox.displayName} <${mailbox.address}>` : fromText,
						testTo,
						setTestTo,
						onTest: sendTest,
						testBusy,
						testMsg
					}),
					step === 4 && /* @__PURE__ */ jsx(SendStep, {
						from: fromText,
						subject,
						total: saved?.recipientCount ?? shownParse?.willReceive ?? 0,
						skipped: {
							invalid: saved?.invalidCount ?? 0,
							duplicates: saved?.duplicatesCount ?? 0,
							suppressed: saved?.suppressedCount ?? 0
						},
						estimate: saved?.estimate,
						confirm,
						setConfirm,
						onSend: send,
						busy,
						ready: saved?.sendReady !== false,
						error: "",
						signature: signatureStatus({
							add: addSignature,
							hasImage: saved?.hasSignatureImage ?? signatureQ.data?.hasImage ?? false
						})
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mk-foot",
				children: [/* @__PURE__ */ jsxs("div", {
					style: {
						display: "flex",
						gap: 8,
						flexWrap: "wrap"
					},
					children: [step > 1 ? /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "mk-btn mk-btn-g",
						onClick: () => goTo(step - 1),
						disabled: busy,
						children: "Back"
					}) : /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "mk-btn mk-btn-g",
						onClick: () => navigate(MK_BASE),
						disabled: busy,
						children: "Cancel"
					}), campaignId && /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "mk-btn mk-btn-d",
						onClick: discard,
						disabled: busy,
						children: "Delete draft"
					})]
				}), step < 4 && /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "mk-btn mk-btn-p",
					onClick: () => goTo(step + 1),
					disabled: !nextOk || busy,
					children: busy ? "Saving…" : `Next: ${STEPS[step]}`
				})]
			})
		]
	});
}
//#endregion
//#region src/pages/admin/emailMarketing/SendProgress.jsx
function SendProgress({ campaign, onChanged }) {
	const navigate = useNavigate();
	const [asking, setAsking] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const q = useQuery({
		queryKey: [
			"marketing",
			"progress",
			campaign.id
		],
		queryFn: () => marketingApi.progress(campaign.id),
		refetchInterval: 2e3
	});
	const p = q.data?.progress;
	const total = p?.total || 0;
	const done = p ? p.sent + p.failed + p.skipped : 0;
	const pct = total ? Math.round(done / total * 100) : 0;
	const finished = p && p.status !== "sending";
	useEffect(() => {
		if (finished) onChanged();
	}, [finished]);
	async function stop() {
		setBusy(true);
		setError("");
		try {
			await marketingApi.stop(campaign.id);
			setAsking(false);
			onChanged();
		} catch (err) {
			setError(errorMessage(err));
		} finally {
			setBusy(false);
		}
	}
	const hold = holdText(p?.holdReason);
	return /* @__PURE__ */ jsxs("section", {
		className: "mk-card",
		"aria-live": "polite",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "mk-chead",
				children: /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h2", { children: campaign.name }), /* @__PURE__ */ jsx("p", { children: campaign.fromAddress })] })
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mk-body",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "mk-prog",
					children: [
						/* @__PURE__ */ jsxs("div", {
							style: {
								display: "flex",
								justifyContent: "space-between",
								gap: 10,
								flexWrap: "wrap"
							},
							children: [/* @__PURE__ */ jsx("b", {
								style: { fontSize: 16 },
								children: "Sending emails…"
							}), /* @__PURE__ */ jsxs("span", {
								style: {
									fontVariantNumeric: "tabular-nums",
									fontWeight: 700
								},
								children: [pct, "%"]
							})]
						}),
						/* @__PURE__ */ jsx("div", {
							className: "mk-bar",
							role: "progressbar",
							"aria-valuemin": 0,
							"aria-valuemax": 100,
							"aria-valuenow": pct,
							children: /* @__PURE__ */ jsx("i", { style: { width: `${pct}%` } })
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "mk-pnums",
							children: [
								/* @__PURE__ */ jsxs("span", { children: ["Sent: ", /* @__PURE__ */ jsx("b", { children: p?.sent ?? 0 })] }),
								/* @__PURE__ */ jsxs("span", { children: ["Failed: ", /* @__PURE__ */ jsx("b", { children: p?.failed ?? 0 })] }),
								p?.skipped > 0 && /* @__PURE__ */ jsxs("span", { children: ["Skipped: ", /* @__PURE__ */ jsx("b", { children: p.skipped })] }),
								/* @__PURE__ */ jsxs("span", { children: ["Remaining: ", /* @__PURE__ */ jsx("b", { children: p?.remaining ?? 0 })] })
							]
						}),
						hold && /* @__PURE__ */ jsx("div", {
							className: "mk-callout warn",
							role: "status",
							children: /* @__PURE__ */ jsx("div", { children: hold })
						}),
						q.data?.estimate?.days > 1 && /* @__PURE__ */ jsx("small", {
							className: "mk-hint",
							children: estimateText(q.data.estimate)
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "mk-callout info",
							children: [/* @__PURE__ */ jsxs("svg", {
								className: "mk-ico",
								viewBox: "0 0 24 24",
								"aria-hidden": "true",
								children: [/* @__PURE__ */ jsx("circle", {
									cx: "12",
									cy: "12",
									r: "9"
								}), /* @__PURE__ */ jsx("path", { d: "M12 8h0M11 12h1v5h1" })]
							}), /* @__PURE__ */ jsx("div", { children: "You can close this page. Sending continues on the server." })]
						}),
						q.isError && /* @__PURE__ */ jsx("div", {
							className: "mk-callout bad",
							role: "alert",
							children: /* @__PURE__ */ jsx("div", { children: errorMessage(q.error, "Could not load the progress.") })
						}),
						error && /* @__PURE__ */ jsx("div", {
							className: "mk-callout bad",
							role: "alert",
							children: /* @__PURE__ */ jsx("div", { children: error })
						})
					]
				}), asking && /* @__PURE__ */ jsx("div", {
					className: "mk-callout warn",
					role: "alertdialog",
					"aria-label": "Stop sending?",
					children: /* @__PURE__ */ jsxs("div", { children: [
						/* @__PURE__ */ jsx("b", { children: "Stop sending?" }),
						" People who have not been sent to yet will be skipped. Emails already handed to Amazon SES cannot be recalled.",
						/* @__PURE__ */ jsxs("div", {
							style: {
								display: "flex",
								gap: 8,
								marginTop: 8
							},
							children: [/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "mk-btn mk-btn-d mk-btn-s",
								onClick: stop,
								disabled: busy,
								children: busy ? "Stopping…" : "Yes, stop sending"
							}), /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "mk-btn mk-btn-g mk-btn-s",
								onClick: () => setAsking(false),
								disabled: busy,
								children: "Keep sending"
							})]
						})
					] })
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mk-foot",
				children: [/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "mk-btn mk-btn-g",
					onClick: () => navigate(MK_BASE),
					children: "Back to campaigns"
				}), !asking && /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "mk-btn mk-btn-d",
					onClick: () => setAsking(true),
					children: "Stop sending"
				})]
			})
		]
	});
}
//#endregion
//#region src/pages/admin/emailMarketing/CampaignReport.jsx
function CampaignReport({ campaign }) {
	const navigate = useNavigate();
	const qc = useQueryClient();
	const [filter, setFilter] = useState("all");
	const q = useQuery({
		queryKey: [
			"marketing",
			"report",
			campaign.id
		],
		queryFn: () => marketingApi.report(campaign.id),
		refetchInterval: 3e4
	});
	const retry = useMutation({
		mutationFn: () => marketingApi.retryUncertain(campaign.id),
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: ["marketing"] });
		}
	});
	const c = q.data?.counts;
	const people = q.data?.people || [];
	const chips = reportFilters(people);
	const rows = filterPeople(people, filter);
	const base = c ? c.delivered || c.sent : 0;
	const by = campaign.sentBy || campaign.createdBy || "—";
	const when = campaign.startedAt ? formatDateTime(campaign.startedAt) : "";
	return /* @__PURE__ */ jsxs("section", {
		className: "mk-card",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "mk-chead",
				children: [
					/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h2", { children: campaign.name }), /* @__PURE__ */ jsxs("p", { children: [
						campaign.fromAddress,
						" · sent by ",
						by,
						when ? ` · ${when}` : "",
						campaign.status === "stopped" ? " · stopped" : ""
					] })] }),
					/* @__PURE__ */ jsx("div", { className: "mk-sp" }),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "mk-btn mk-btn-g",
						onClick: () => navigate(MK_BASE),
						children: "All campaigns"
					})
				]
			}),
			q.isLoading && /* @__PURE__ */ jsx("div", {
				className: "mk-empty",
				children: "Loading…"
			}),
			q.isError && /* @__PURE__ */ jsx("div", {
				className: "mk-err",
				role: "alert",
				children: errorMessage(q.error, "Could not load the report.")
			}),
			c && /* @__PURE__ */ jsxs(Fragment$1, { children: [
				/* @__PURE__ */ jsxs("div", {
					className: "mk-tiles",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "mk-tile",
							children: [/* @__PURE__ */ jsx("span", { children: "Recipients" }), /* @__PURE__ */ jsx("b", { children: c.total })]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "mk-tile",
							children: [/* @__PURE__ */ jsx("span", { children: "Delivered" }), /* @__PURE__ */ jsx("b", { children: c.delivered })]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "mk-tile",
							children: [
								/* @__PURE__ */ jsx("span", { children: "Opened" }),
								/* @__PURE__ */ jsx("b", { children: c.opened }),
								/* @__PURE__ */ jsx("em", { children: rate(c.opened, base) })
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "mk-tile",
							children: [
								/* @__PURE__ */ jsx("span", { children: "Clicked" }),
								/* @__PURE__ */ jsx("b", { children: c.clicked }),
								/* @__PURE__ */ jsx("em", { children: rate(c.clicked, base) })
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "mk-tile",
							children: [/* @__PURE__ */ jsx("span", { children: "Replied" }), /* @__PURE__ */ jsx("b", { children: c.replied })]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "mk-tile",
							children: [/* @__PURE__ */ jsx("span", { children: "Bounced / Unsub" }), /* @__PURE__ */ jsxs("b", { children: [
								c.bounced,
								" / ",
								c.unsubscribed
							] })]
						})
					]
				}),
				c.uncertain > 0 && /* @__PURE__ */ jsx("div", {
					className: "mk-callout warn",
					style: { margin: "12px 20px 0" },
					role: "status",
					children: /* @__PURE__ */ jsxs("div", { children: [
						/* @__PURE__ */ jsxs("b", { children: [
							c.uncertain,
							" ",
							c.uncertain === 1 ? "email was" : "emails were",
							" interrupted"
						] }),
						" while being handed to Amazon SES, so they may or may not have been delivered. They are never sent again automatically.",
						/* @__PURE__ */ jsxs("div", {
							style: { marginTop: 8 },
							children: [/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "mk-btn mk-btn-g mk-btn-s",
								onClick: () => retry.mutate(),
								disabled: retry.isPending,
								children: retry.isPending ? "Retrying…" : "Retry uncertain"
							}), retry.isError && /* @__PURE__ */ jsx("span", {
								style: { marginLeft: 8 },
								children: errorMessage(retry.error)
							})]
						})
					] })
				}),
				c.appleOnly > 0 && /* @__PURE__ */ jsxs("div", {
					className: "mk-hint",
					style: { padding: "10px 20px 0" },
					children: [
						c.appleOnly,
						" ",
						c.appleOnly === 1 ? "person" : "people",
						" on Apple Mail loaded the email automatically (Mail Privacy Protection). That is not counted as an open."
					]
				}),
				/* @__PURE__ */ jsx("div", {
					className: "mk-fchips",
					role: "group",
					"aria-label": "Filter recipients",
					children: chips.map((f) => /* @__PURE__ */ jsxs("button", {
						type: "button",
						className: filter === f.key ? "on" : "",
						onClick: () => setFilter(f.key),
						children: [
							f.label,
							" ",
							f.count
						]
					}, f.key))
				}),
				/* @__PURE__ */ jsx("div", {
					className: "mk-tbl-wrap",
					children: /* @__PURE__ */ jsxs("table", {
						className: "mk-tbl",
						children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
							/* @__PURE__ */ jsx("th", { children: "Name" }),
							/* @__PURE__ */ jsx("th", { children: "Email" }),
							/* @__PURE__ */ jsx("th", { children: "Status" }),
							/* @__PURE__ */ jsx("th", { children: "Last activity" })
						] }) }), /* @__PURE__ */ jsxs("tbody", { children: [rows.map((p) => /* @__PURE__ */ jsxs("tr", { children: [
							/* @__PURE__ */ jsxs("td", { children: [p.name || "—", p.company ? /* @__PURE__ */ jsx("span", {
								className: "mk-pct",
								children: p.company
							}) : null] }),
							/* @__PURE__ */ jsx("td", {
								style: { color: "var(--mk-muted)" },
								children: p.email || /* @__PURE__ */ jsx("i", { children: "removed after the retention period" })
							}),
							/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("span", {
								className: `mk-st ${p.status}`,
								children: statusLabel(p.status)
							}) }),
							/* @__PURE__ */ jsx("td", {
								style: {
									color: "var(--mk-muted)",
									fontSize: "12.5px",
									whiteSpace: "nowrap"
								},
								children: formatWhen(p.when)
							})
						] }, p.id)), !rows.length && /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", {
							colSpan: 4,
							style: {
								color: "var(--mk-muted)",
								padding: "24px 16px"
							},
							children: "No one matches this filter."
						}) })] })]
					})
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "mk-how",
					children: [
						/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("b", { children: "Replied" }), "The reply arrived in Gmail and also shows in Received on the Email page."] }),
						/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("b", { children: "Bounced" }), "The address is wrong or closed. It is skipped in future campaigns."] }),
						/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("b", { children: "Unsubscribed" }), "This person opted out and will never get marketing email again."] })
					]
				})
			] })
		]
	});
}
//#endregion
//#region src/pages/admin/emailMarketing/CampaignView.jsx
function CampaignView() {
	const { id } = useParams();
	const navigate = useNavigate();
	const qc = useQueryClient();
	const q = useQuery({
		queryKey: [
			"marketing",
			"campaign",
			id
		],
		queryFn: () => marketingApi.get(id),
		retry: false
	});
	if (q.isLoading) return /* @__PURE__ */ jsx("section", {
		className: "mk-card",
		children: /* @__PURE__ */ jsx("div", {
			className: "mk-empty",
			children: "Loading…"
		})
	});
	if (q.isError) return /* @__PURE__ */ jsxs("section", {
		className: "mk-card",
		children: [/* @__PURE__ */ jsx("div", {
			className: "mk-err",
			role: "alert",
			children: errorMessage(q.error, "Could not load this campaign.")
		}), /* @__PURE__ */ jsx("div", {
			className: "mk-foot",
			children: /* @__PURE__ */ jsx("button", {
				type: "button",
				className: "mk-btn mk-btn-g",
				onClick: () => navigate(MK_BASE),
				children: "All campaigns"
			})
		})]
	});
	const campaign = q.data.campaign;
	if (campaign.status === "draft") return /* @__PURE__ */ jsx(CampaignWizard, { initial: campaign }, campaign.id);
	if (campaign.status === "sending") return /* @__PURE__ */ jsx(SendProgress, {
		campaign,
		onChanged: () => {
			qc.invalidateQueries({ queryKey: [
				"marketing",
				"campaign",
				id
			] });
			qc.invalidateQueries({ queryKey: ["marketing", "campaigns"] });
		}
	});
	return /* @__PURE__ */ jsx(CampaignReport, { campaign });
}
//#endregion
//#region src/pages/admin/emailMarketing/EmailMarketingPage.jsx
function EmailMarketingPage() {
	const access = useQuery({
		queryKey: ["marketing", "access"],
		queryFn: marketingApi.access,
		staleTime: 6e4
	});
	if (access.isLoading) return /* @__PURE__ */ jsx("div", {
		className: "mk-root",
		children: /* @__PURE__ */ jsx("div", {
			className: "mk-card",
			children: /* @__PURE__ */ jsx("div", {
				className: "mk-empty",
				children: "Loading…"
			})
		})
	});
	if (access.isError || !access.data?.allowed) return /* @__PURE__ */ jsx("div", {
		className: "mk-root",
		children: /* @__PURE__ */ jsx("div", {
			className: "mk-card",
			children: /* @__PURE__ */ jsx("div", {
				className: "mk-empty",
				children: access.data && !access.data.enabled ? "Email Marketing is not switched on yet." : "You do not have access to Email Marketing. Ask a Super Admin to switch it on for you."
			})
		})
	});
	return /* @__PURE__ */ jsx("div", {
		className: "mk-root",
		children: /* @__PURE__ */ jsxs(Routes, { children: [
			/* @__PURE__ */ jsx(Route, {
				index: true,
				element: /* @__PURE__ */ jsx(CampaignsList, { superAdmin: access.data.superAdmin })
			}),
			/* @__PURE__ */ jsx(Route, {
				path: "new",
				element: /* @__PURE__ */ jsx(CampaignWizard, { initial: null }, "new")
			}),
			/* @__PURE__ */ jsx(Route, {
				path: "campaign/:id",
				element: /* @__PURE__ */ jsx(CampaignView, {})
			}),
			/* @__PURE__ */ jsx(Route, {
				path: "*",
				element: /* @__PURE__ */ jsx(Navigate, {
					to: ".",
					replace: true
				})
			})
		] })
	});
}
//#endregion
export { EmailMarketingPage as default };
