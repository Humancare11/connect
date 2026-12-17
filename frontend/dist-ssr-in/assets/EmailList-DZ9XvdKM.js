import { A as pollMs, D as messagePath, F as useEmailShell, R as apiMessage, S as firstName, T as folderPath, _ as OUTSIDE_LABEL, a as Icon, f as EMAIL_BASE, g as FOLDER_IDS, h as FOLDERS, i as GmailMark, j as recipientsLabel, k as personLabel, l as TrackingBadge, n as Avatar, r as FirstViewed, w as fmtTime, x as dateFromPreset, y as TRACKING_FILTER_OPTIONS, z as emailApi } from "./EmailParts-2NS1eXzB.js";
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { useQuery } from "@tanstack/react-query";
//#region src/pages/admin/email/folderRules.js
var showsFirstViewed = (folder) => folder === "inbox" || folder === "spam";
//#endregion
//#region src/pages/admin/email/EmailFilters.jsx
function Select({ name, label, value, options, onChange }) {
	return /* @__PURE__ */ jsx("span", {
		className: "em-fsel",
		children: /* @__PURE__ */ jsx("select", {
			"aria-label": label,
			value,
			className: value ? "set" : "",
			onChange: (e) => onChange(name, e.target.value),
			children: options.map(([v, text]) => /* @__PURE__ */ jsx("option", {
				value: v,
				children: text
			}, v))
		})
	});
}
function EmailFilters({ folder, allMailIds, filters, mailboxes, admins, onChange, onClear }) {
	const [moreOpen, setMoreOpen] = useState(false);
	const adminOpts = admins.map((a) => [a.id, a.name]);
	const isSent = folder === "sent";
	const defs = {
		by: {
			label: "Sent by",
			options: [["", "Sent by: anyone"], ...adminOpts]
		},
		box: {
			label: "Mail ID",
			options: [["", "Mail ID: all"], ...mailboxes.map((m) => [m.id, m.displayName])]
		},
		date: {
			label: "Date",
			options: [
				["", "Date: any time"],
				["today", "Today"],
				["7d", "Last 7 days"],
				["month", "This month"]
			]
		},
		st: {
			label: "Status",
			options: isSent ? [
				["", "All"],
				["noreply", "Sent (no reply yet)"],
				["replied", "Client replied"],
				["failed", "Failed"]
			] : [
				["", "All"],
				["noreply", "Not replied yet"],
				["replied", "Replied"]
			]
		},
		open: {
			label: "Read status",
			options: [["", "All"], ...TRACKING_FILTER_OPTIONS]
		},
		view: {
			label: "First viewed by",
			options: [
				["", "Anyone"],
				["none", "Nobody yet"],
				...adminOpts
			]
		},
		att: {
			label: "Attachment",
			options: [["", "Any"], ["1", "Has attachment"]]
		}
	};
	const inline = [
		"by",
		"box",
		"date"
	].filter((k) => !(k === "by" && !isSent) && !(k === "box" && !allMailIds));
	const extra = [
		"st",
		...isSent ? ["open"] : [],
		...showsFirstViewed(folder) ? ["view"] : [],
		"att"
	];
	const active = Object.keys(defs).filter((k) => filters[k] && (inline.includes(k) || extra.includes(k)));
	const extraSet = extra.filter((k) => filters[k]).length;
	const chipText = (k) => {
		const opt = defs[k].options.find(([v]) => String(v) === String(filters[k]));
		return `${defs[k].label}: ${opt ? opt[1] : filters[k]}`;
	};
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("div", {
			className: "em-fbar",
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "em-ficon",
					title: "Filters",
					children: /* @__PURE__ */ jsx(Icon, {
						name: "filter",
						size: 18
					})
				}),
				inline.map((k) => /* @__PURE__ */ jsx(Select, {
					name: k,
					label: defs[k].label,
					value: filters[k],
					options: defs[k].options,
					onChange
				}, k)),
				/* @__PURE__ */ jsxs("button", {
					type: "button",
					className: `em-morebtn${moreOpen ? " on" : ""}`,
					"aria-expanded": moreOpen,
					onClick: () => setMoreOpen(!moreOpen),
					children: ["More filters", extraSet > 0 && /* @__PURE__ */ jsx("span", {
						className: "em-morebtn-n",
						children: extraSet
					})]
				})
			]
		}),
		moreOpen && /* @__PURE__ */ jsx("div", {
			className: "em-more",
			children: extra.map((k) => /* @__PURE__ */ jsxs("label", { children: [defs[k].label, /* @__PURE__ */ jsx(Select, {
				name: k,
				label: defs[k].label,
				value: filters[k],
				options: defs[k].options,
				onChange
			})] }, k))
		}),
		active.length > 0 && /* @__PURE__ */ jsxs("div", {
			className: "em-chips",
			children: [active.map((k) => /* @__PURE__ */ jsxs("span", {
				className: "em-chip",
				children: [chipText(k), /* @__PURE__ */ jsx("button", {
					type: "button",
					"aria-label": `Remove filter ${defs[k].label}`,
					onClick: () => onChange(k, ""),
					children: "×"
				})]
			}, k)), /* @__PURE__ */ jsx("button", {
				type: "button",
				className: "em-fclear",
				onClick: onClear,
				children: "Clear all"
			})]
		})
	] });
}
//#endregion
//#region src/pages/admin/email/EmailList.jsx
var PAGE_SIZE = 50;
var FILTER_KEYS = [
	"by",
	"box",
	"st",
	"open",
	"view",
	"date",
	"att"
];
var FROM_HEADER = {
	inbox: "From",
	spam: "From",
	sent: "Sent by",
	all: "From / Sent by"
};
function MetaCol({ m, showMailbox }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "em-mc",
		children: [showMailbox && m.mailbox && /* @__PURE__ */ jsxs("span", {
			className: "em-mtag",
			title: m.mailbox.address,
			children: [/* @__PURE__ */ jsx("span", {
				className: "em-dot",
				style: { background: m.mailbox.color }
			}), m.mailbox.displayName]
		}), m.hasAttachments && /* @__PURE__ */ jsx("span", {
			title: `${m.attachmentCount} attachment${m.attachmentCount === 1 ? "" : "s"}`,
			children: /* @__PURE__ */ jsx(Icon, {
				name: "clip",
				size: 15
			})
		})]
	});
}
function Row({ m, onOpen, showMailbox }) {
	const open = () => onOpen(m.id);
	const onKey = (e) => {
		if (e.key === "Enter" || e.key === " ") {
			e.preventDefault();
			open();
		}
	};
	if (m.direction === "in") return /* @__PURE__ */ jsxs("div", {
		className: `em-row ${m.unread && !m.isSpam ? "unread" : "read"}`,
		role: "button",
		tabIndex: 0,
		onClick: open,
		onKeyDown: onKey,
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "em-who",
				children: [/* @__PURE__ */ jsx(Avatar, {
					name: personLabel(m.from),
					external: true
				}), /* @__PURE__ */ jsx("span", {
					className: "em-nm",
					children: personLabel(m.from)
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "em-line",
				children: [
					m.isSpam && /* @__PURE__ */ jsx("span", {
						className: "em-tag em-tag-spam",
						children: "Spam"
					}),
					m.repliedAt && /* @__PURE__ */ jsxs("span", {
						className: "em-tag em-tag-replied",
						children: [firstName(m.repliedByName), " replied"]
					}),
					/* @__PURE__ */ jsx("span", {
						className: "em-subj",
						children: m.subject || "(no subject)"
					}),
					m.snippet && /* @__PURE__ */ jsxs("span", {
						className: "em-snip",
						children: ["— ", m.snippet]
					})
				]
			}),
			/* @__PURE__ */ jsx(MetaCol, {
				m,
				showMailbox
			}),
			/* @__PURE__ */ jsx("div", {
				className: "em-stc",
				children: /* @__PURE__ */ jsx(FirstViewed, {
					firstViewed: m.firstViewed,
					readInGmail: m.readInGmail
				})
			}),
			/* @__PURE__ */ jsx("div", {
				className: "em-time",
				children: fmtTime(m.messageDate)
			})
		]
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "em-row read",
		role: "button",
		tabIndex: 0,
		onClick: open,
		onKeyDown: onKey,
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "em-who",
				children: m.sentBy ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(Avatar, {
					name: m.sentBy.name,
					colorKey: m.sentBy.id
				}), /* @__PURE__ */ jsx("span", {
					className: "em-nm",
					children: m.sentBy.name
				})] }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(GmailMark, {}), /* @__PURE__ */ jsx("span", {
					className: "em-nm em-nm-ext",
					children: OUTSIDE_LABEL
				})] })
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "em-line",
				children: [
					m.status === "failed" && /* @__PURE__ */ jsx("span", {
						className: "em-tag em-tag-failed",
						children: "Failed"
					}),
					m.status === "sending" && /* @__PURE__ */ jsx("span", {
						className: "em-tag em-tag-by",
						children: "Sending…"
					}),
					m.to.length > 0 && /* @__PURE__ */ jsxs("span", {
						className: "em-to",
						children: ["To: ", recipientsLabel(m.to)]
					}),
					/* @__PURE__ */ jsx("span", {
						className: "em-subj",
						children: m.subject || "(no subject)"
					}),
					m.snippet && /* @__PURE__ */ jsxs("span", {
						className: "em-snip",
						children: ["— ", m.snippet]
					})
				]
			}),
			/* @__PURE__ */ jsx(MetaCol, {
				m,
				showMailbox
			}),
			/* @__PURE__ */ jsx("div", {
				className: "em-stc",
				children: /* @__PURE__ */ jsx(TrackingBadge, { tracking: m.tracking })
			}),
			/* @__PURE__ */ jsx("div", {
				className: "em-time",
				children: fmtTime(m.messageDate)
			})
		]
	});
}
function EmailList() {
	const { folder: folderParam, mailboxId: legacyMailboxId } = useParams();
	const [sp, setSp] = useSearchParams();
	const navigate = useNavigate();
	const location = useLocation();
	const { mailboxes, mailboxesReady, selectedMailboxId, mbValue, refreshCounts, clearSearchText } = useEmailShell();
	const folder = folderParam;
	const valid = FOLDER_IDS.includes(folder);
	const allMailIds = mailboxesReady && !selectedMailboxId;
	const [refreshing, setRefreshing] = useState(false);
	const filters = Object.fromEntries(FILTER_KEYS.map((k) => [k, sp.get(k) || ""]));
	const q = sp.get("q") || "";
	const page = Math.max(1, parseInt(sp.get("page"), 10) || 1);
	const boxFilter = allMailIds ? filters.box : "";
	const adminsQ = useQuery({
		queryKey: ["email", "admins"],
		queryFn: emailApi.admins,
		staleTime: 5 * 6e4,
		enabled: valid
	});
	const listQ = useQuery({
		queryKey: [
			"email",
			"list",
			{
				folder,
				mailboxId: selectedMailboxId,
				...filters,
				box: boxFilter,
				q,
				page
			}
		],
		queryFn: () => emailApi.list({
			folder,
			mailbox: selectedMailboxId || boxFilter || void 0,
			sentBy: folder === "sent" ? filters.by || void 0 : void 0,
			status: filters.st || void 0,
			readStatus: folder === "sent" ? filters.open || void 0 : void 0,
			viewedBy: showsFirstViewed(folder) ? filters.view || void 0 : void 0,
			dateFrom: dateFromPreset(filters.date),
			hasAttachment: filters.att || void 0,
			q: q || void 0,
			page,
			limit: PAGE_SIZE
		}),
		placeholderData: (previous, previousQuery) => {
			const prev = previousQuery?.queryKey?.[2];
			return prev && prev.folder === folder && prev.mailboxId === selectedMailboxId ? previous : void 0;
		},
		refetchInterval: pollMs,
		staleTime: 0,
		refetchOnWindowFocus: true,
		enabled: valid && mailboxesReady
	});
	if (legacyMailboxId) return /* @__PURE__ */ jsx(Navigate, {
		to: folderPath(folder, legacyMailboxId),
		replace: true
	});
	if (!valid) return /* @__PURE__ */ jsx(Navigate, {
		to: `${EMAIL_BASE}/inbox`,
		replace: true
	});
	const mailbox = mailboxes.find((m) => m.id === selectedMailboxId) || null;
	const folderMeta = FOLDERS.find((f) => f.id === folder);
	const data = listQ.data;
	const items = data?.items || [];
	const update = (changes) => {
		const next = new URLSearchParams(window.location.search);
		for (const [k, v] of Object.entries(changes)) if (v) next.set(k, v);
		else next.delete(k);
		if (!("page" in changes)) next.delete("page");
		setSp(next, { replace: true });
	};
	const clearFilters = () => update(Object.fromEntries(FILTER_KEYS.map((k) => [k, ""])));
	const refresh = async () => {
		if (refreshing) return;
		setRefreshing(true);
		try {
			await Promise.all([
				listQ.refetch(),
				refreshCounts(),
				new Promise((resolve) => setTimeout(resolve, 600))
			]);
		} finally {
			setRefreshing(false);
		}
	};
	const openMail = (id) => navigate(messagePath(id, sp.get("mb")), { state: { from: location.pathname + location.search } });
	const showFilters = folder === "inbox" || folder === "sent";
	const from = items.length ? (page - 1) * PAGE_SIZE + 1 : 0;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("div", {
			className: "em-lhead",
			children: [
				/* @__PURE__ */ jsx("h1", { children: folderMeta.label }),
				/* @__PURE__ */ jsxs("span", {
					className: "em-sub",
					children: [mailbox ? mailbox.address : mbValue === "all" ? "All mail IDs" : "", data ? ` · ${data.total} mail` : ""]
				}),
				/* @__PURE__ */ jsx("div", { className: "em-spacer" }),
				refreshing && /* @__PURE__ */ jsx("span", {
					className: "em-sub",
					role: "status",
					children: "Refreshing…"
				}),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					className: `em-icon-btn${refreshing ? " spinning" : ""}`,
					title: refreshing ? "Refreshing…" : "Refresh",
					"aria-label": "Refresh",
					"aria-busy": refreshing,
					disabled: refreshing,
					onClick: refresh,
					children: /* @__PURE__ */ jsx(Icon, { name: "refresh" })
				})
			]
		}),
		showFilters && /* @__PURE__ */ jsx(EmailFilters, {
			folder,
			allMailIds,
			filters,
			mailboxes,
			admins: adminsQ.data?.admins || [],
			onChange: (key, value) => update({ [key]: value }),
			onClear: clearFilters
		}, `${folder}-${selectedMailboxId}`),
		q && /* @__PURE__ */ jsxs("div", {
			className: "em-searchnote",
			children: [
				"Results for ",
				/* @__PURE__ */ jsxs("b", { children: [
					"“",
					q,
					"”"
				] }),
				" — subject, sender, recipient and “sent by”.",
				/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "em-fclear",
					onClick: () => {
						clearSearchText();
						update({ q: "" });
					},
					children: "Clear search"
				})
			]
		}),
		/* @__PURE__ */ jsxs("div", {
			className: `em-list${allMailIds ? " all" : ""}`,
			"aria-busy": listQ.isFetching,
			children: [
				listQ.isError && /* @__PURE__ */ jsx("div", {
					className: "em-empty em-err",
					children: apiMessage(listQ.error, "Could not load mail.")
				}),
				(listQ.isLoading || !mailboxesReady) && /* @__PURE__ */ jsx("div", {
					className: "em-empty",
					children: "Loading…"
				}),
				mailboxesReady && !listQ.isLoading && !listQ.isError && items.length === 0 && /* @__PURE__ */ jsx("div", {
					className: "em-empty",
					children: "There is no mail here."
				}),
				items.length > 0 && /* @__PURE__ */ jsxs("div", {
					className: "em-rhead",
					"aria-hidden": "true",
					children: [
						/* @__PURE__ */ jsx("span", { children: FROM_HEADER[folder] }),
						/* @__PURE__ */ jsx("span", { children: "Subject" }),
						/* @__PURE__ */ jsx("span", {}),
						/* @__PURE__ */ jsx("span", { children: "Status" }),
						/* @__PURE__ */ jsx("span", {
							className: "r",
							children: "Time"
						})
					]
				}),
				items.map((m) => /* @__PURE__ */ jsx(Row, {
					m,
					onOpen: openMail,
					showMailbox: allMailIds
				}, m.id))
			]
		}),
		data && (data.hasMore || page > 1) && /* @__PURE__ */ jsxs("div", {
			className: "em-pager",
			children: [
				/* @__PURE__ */ jsxs("span", {
					className: "em-sub",
					children: [
						from,
						"–",
						from + items.length - 1,
						" of ",
						data.total
					]
				}),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "em-btn em-btn-ghost",
					disabled: page <= 1,
					onClick: () => update({ page: String(page - 1) }),
					children: "Newer"
				}),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "em-btn em-btn-ghost",
					disabled: !data.hasMore,
					onClick: () => update({ page: String(page + 1) }),
					children: "Older"
				})
			]
		})
	] });
}
//#endregion
export { EmailList as default };
