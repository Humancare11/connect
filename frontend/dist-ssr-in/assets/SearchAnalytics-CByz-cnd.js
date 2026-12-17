import { t as getSearchAnalytics } from "./searchAnalyticsApi-DRcIjCfE.js";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiRefreshCw } from "react-icons/fi";
//#region src/pages/admin/analyticsState.js
var OUTCOME_FILTERS = Object.freeze([
	{
		value: "",
		label: "All outcomes"
	},
	{
		value: "dedicated_page_found",
		label: "Dedicated page found"
	},
	{
		value: "fallback_only",
		label: "Fallback page only"
	},
	{
		value: "no_results",
		label: "No results"
	}
]);
var AI_STATUS_FILTERS = Object.freeze([
	{
		value: "",
		label: "All AI statuses"
	},
	{
		value: "used",
		label: "AI used"
	},
	{
		value: "not_needed",
		label: "AI not needed"
	},
	{
		value: "not_requested",
		label: "AI not requested"
	},
	{
		value: "no_match",
		label: "AI returned no matching results"
	},
	{
		value: "unavailable",
		label: "AI unavailable or skipped"
	}
]);
var OUTCOME_HELP = "Shows searches where no relevant dedicated page was found. This does not mean the AI service failed.";
var TOP_TERMS_PRIVACY_HELP = "A search term can appear here after a single search, once it has passed the privacy filters. Searches the filters reject (for example ones containing contact details or personal identifiers) are never recorded, and a stored term is checked again before it is shown. Equivalent spellings (such as singular and plural) are counted together. A term's Trend needs at least 3 searches on a single UTC day.";
var DAILY_TERMS_PRIVACY_HELP = "Dates are UTC days. A search term is listed for a day from its first search on a day, once it has passed the privacy filters. Searches the filters reject are never recorded, and a stored term that no longer passes them is only counted under \"Other\" for that day, never shown.";
var TREND_UNAVAILABLE_HELP = "Not enough data for a trend: this term has not been searched 3 times on any single UTC day, and trends only cover such days.";
function trendActionFor(row) {
	if (row && row.trendAvailable === false) return {
		available: false,
		label: "Not enough data",
		title: TREND_UNAVAILABLE_HELP
	};
	return {
		available: true,
		label: "Trend",
		title: ""
	};
}
function buildTermsParams({ range, sort, limit, offset, outcome = "", aiStatus = "" }) {
	return {
		...range,
		sort,
		limit,
		offset,
		...outcome ? { outcome } : {},
		...aiStatus ? { aiStatus } : {}
	};
}
function buildDailyTermsParams({ range, day = "", limit, offset, outcome = "", aiStatus = "" }) {
	return {
		...Boolean(day) && day >= range.from && day <= range.to ? {
			from: day,
			to: day
		} : range,
		limit,
		offset,
		...outcome ? { outcome } : {},
		...aiStatus ? { aiStatus } : {}
	};
}
var EMPTY_RESULT = Object.freeze({
	id: "",
	error: "",
	body: null,
	key: 0
});
function deriveAnalyticsState(result, { id, refreshKey, enabled }) {
	const current = result.id === id;
	return {
		loading: enabled && !current,
		refreshing: enabled && current && result.key !== refreshKey,
		error: current && result.key === refreshKey ? result.error : "",
		body: current ? result.body : null
	};
}
var succeeded = (id, body, refreshKey) => ({
	id,
	error: "",
	body,
	key: refreshKey
});
var failed = (prev, id, message, refreshKey) => ({
	id,
	error: message,
	body: prev.id === id ? prev.body : null,
	key: refreshKey
});
var PRIVACY_CHECK_INCOMPLETE_HELP = "Some term-level results are temporarily hidden because the privacy checks could not be completed. This does not mean there were no searches: totals are still counted. Please try Refresh again in a few minutes.";
var privacyCheckIncomplete = (meta) => meta?.termsCheckComplete === false;
//#endregion
//#region src/pages/admin/SearchAnalytics.jsx
var WINDOWS = [
	7,
	30,
	90
];
var PAGE_SIZE = 25;
var TABS = [
	{
		key: "terms",
		label: "Top terms"
	},
	{
		key: "daily",
		label: "Daily terms"
	},
	{
		key: "gaps",
		label: "Content gaps"
	},
	{
		key: "trend",
		label: "Trend"
	}
];
var GAP_LABELS = {
	page_missing: "Page missing",
	no_catalog_match: "No catalog match",
	alias_opportunity: "Alias opportunity"
};
var CARDS_BELOW = {
	terms: 800,
	gaps: 940,
	trend: 680,
	daily: 560
};
var DAY_MS = 1440 * 60 * 1e3;
var dayKey = (date) => date.toISOString().slice(0, 10);
function windowParams(days) {
	const to = /* @__PURE__ */ new Date();
	return {
		from: dayKey(/* @__PURE__ */ new Date(to.getTime() - (days - 1) * DAY_MS)),
		to: dayKey(to)
	};
}
var fmt = (n) => Number.isFinite(n) ? n.toLocaleString("en-US") : "-";
var pct = (rate) => Number.isFinite(rate) ? `${Math.round(rate * 100)}%` : "-";
function errorMessage(err) {
	const status = err?.response?.status;
	if (status === 429) return "Too many requests. Please wait a moment and try again.";
	if (status === 503) return "This view could not be computed right now. Please try again shortly.";
	if (status === 401 || status === 403) return "You do not have access to this view.";
	return "Search analytics is temporarily unavailable.";
}
function useElementWidth(ref) {
	const [width, setWidth] = useState(1200);
	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return void 0;
		const measure = () => setWidth(Math.round(el.getBoundingClientRect().width));
		measure();
		const observer = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
		observer?.observe(el);
		return () => observer?.disconnect();
	}, [ref]);
	return width;
}
function useAnalytics(path, params, enabled = true, refreshKey = 0) {
	const [result, setResult] = useState(EMPTY_RESULT);
	const paramsKey = JSON.stringify(params);
	const id = `${path}?${paramsKey}`;
	useEffect(() => {
		if (!enabled) return void 0;
		const controller = new AbortController();
		getSearchAnalytics(path, JSON.parse(paramsKey), controller.signal).then((res) => setResult(succeeded(id, res.data, refreshKey))).catch((err) => {
			if (controller.signal.aborted || err?.code === "ERR_CANCELED") return;
			setResult((prev) => failed(prev, id, errorMessage(err), refreshKey));
		});
		return () => controller.abort();
	}, [
		path,
		paramsKey,
		id,
		enabled,
		refreshKey
	]);
	return deriveAnalyticsState(result, {
		id,
		refreshKey,
		enabled
	});
}
function useReportBusy(busy, onBusy) {
	useEffect(() => {
		onBusy(busy);
		return () => onBusy(false);
	}, [busy, onBusy]);
}
function Notice({ loading, error }) {
	if (loading) return /* @__PURE__ */ jsx("p", {
		className: "sa-note",
		children: "Loading…"
	});
	if (error) return /* @__PURE__ */ jsx("p", {
		className: "sa-note sa-note--error",
		role: "alert",
		children: error
	});
	return null;
}
function PrivacyCheckNotice({ meta }) {
	return privacyCheckIncomplete(meta) ? /* @__PURE__ */ jsx("p", {
		className: "sa-hint",
		role: "status",
		children: PRIVACY_CHECK_INCOMPLETE_HELP
	}) : null;
}
function Pager({ pagination, onPage }) {
	if (!pagination || pagination.total <= pagination.limit) return null;
	const { limit, offset, total, hasMore } = pagination;
	return /* @__PURE__ */ jsxs("div", {
		className: "sa-pager",
		children: [
			/* @__PURE__ */ jsx("button", {
				type: "button",
				className: "sa-btn",
				disabled: offset === 0,
				onClick: () => onPage(Math.max(0, offset - limit)),
				children: "Previous"
			}),
			/* @__PURE__ */ jsxs("span", { children: [
				fmt(offset + 1),
				"–",
				fmt(Math.min(offset + limit, total)),
				" of ",
				fmt(total)
			] }),
			/* @__PURE__ */ jsx("button", {
				type: "button",
				className: "sa-btn",
				disabled: !hasMore,
				onClick: () => onPage(offset + limit),
				children: "Next"
			})
		]
	});
}
function TermsTab({ range, onSelectTerm, refreshKey, onBusy, width }) {
	const [outcome, setOutcome] = useState("");
	const [aiStatus, setAiStatus] = useState("");
	const [sort, setSort] = useState("count");
	const [offset, setOffset] = useState(0);
	const { loading, refreshing, error, body } = useAnalytics("/terms", buildTermsParams({
		range,
		sort,
		limit: PAGE_SIZE,
		offset,
		outcome,
		aiStatus
	}), true, refreshKey);
	useReportBusy(refreshing, onBusy);
	const items = body?.data?.items || [];
	const cards = width < CARDS_BELOW.terms;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("div", {
			className: "sa-filters",
			children: [
				/* @__PURE__ */ jsxs("label", { children: ["Outcome", /* @__PURE__ */ jsx("select", {
					value: outcome,
					"aria-describedby": "sa-outcome-help",
					onChange: (e) => {
						setOutcome(e.target.value);
						setOffset(0);
					},
					children: OUTCOME_FILTERS.map((o) => /* @__PURE__ */ jsx("option", {
						value: o.value,
						children: o.label
					}, o.value))
				})] }),
				/* @__PURE__ */ jsxs("label", { children: ["AI status", /* @__PURE__ */ jsx("select", {
					value: aiStatus,
					onChange: (e) => {
						setAiStatus(e.target.value);
						setOffset(0);
					},
					children: AI_STATUS_FILTERS.map((o) => /* @__PURE__ */ jsx("option", {
						value: o.value,
						children: o.label
					}, o.value))
				})] }),
				/* @__PURE__ */ jsxs("label", { children: ["Sort by", /* @__PURE__ */ jsxs("select", {
					value: sort,
					onChange: (e) => {
						setSort(e.target.value);
						setOffset(0);
					},
					children: [/* @__PURE__ */ jsx("option", {
						value: "count",
						children: "Most searched"
					}), /* @__PURE__ */ jsx("option", {
						value: "recent",
						children: "Most recent"
					})]
				})] })
			]
		}),
		/* @__PURE__ */ jsx("p", {
			className: "sa-hint",
			id: "sa-outcome-help",
			children: OUTCOME_HELP
		}),
		aiStatus === "unavailable" && /* @__PURE__ */ jsx("p", {
			className: "sa-hint",
			role: "status",
			children: "Combines AI failures and skipped AI requests; it does not distinguish between them."
		}),
		/* @__PURE__ */ jsxs("p", {
			className: "sa-hint",
			children: [
				/* @__PURE__ */ jsx("strong", { children: "Privacy protection:" }),
				" ",
				TOP_TERMS_PRIVACY_HELP
			]
		}),
		/* @__PURE__ */ jsx(Notice, {
			loading,
			error
		}),
		/* @__PURE__ */ jsx(PrivacyCheckNotice, { meta: body?.meta }),
		!loading && (!error || body) && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
			className: `sa-table-wrap${cards ? " sa-table-wrap--cards" : ""}`,
			children: /* @__PURE__ */ jsxs("table", {
				className: `sa-table sa-table--terms${cards ? " sa-table--cards" : ""}`,
				children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
					/* @__PURE__ */ jsx("th", { children: "Search term" }),
					/* @__PURE__ */ jsx("th", { children: "Searches" }),
					/* @__PURE__ */ jsx("th", { children: "Page found" }),
					/* @__PURE__ */ jsx("th", { children: "Fallback" }),
					/* @__PURE__ */ jsx("th", { children: "No results" }),
					/* @__PURE__ */ jsx("th", { children: "Last seen" }),
					/* @__PURE__ */ jsx("th", { children: "Coverage" }),
					/* @__PURE__ */ jsx("th", {})
				] }) }), /* @__PURE__ */ jsxs("tbody", { children: [items.map((row) => /* @__PURE__ */ jsxs("tr", { children: [
					/* @__PURE__ */ jsx("td", {
						className: "sa-term",
						"data-label": "Search term",
						children: row.term
					}),
					/* @__PURE__ */ jsx("td", {
						"data-label": "Searches",
						children: fmt(row.interactions)
					}),
					/* @__PURE__ */ jsx("td", {
						"data-label": "Page found",
						children: fmt(row.outcomes.dedicatedPageFound)
					}),
					/* @__PURE__ */ jsx("td", {
						"data-label": "Fallback",
						children: fmt(row.outcomes.fallbackOnly)
					}),
					/* @__PURE__ */ jsx("td", {
						"data-label": "No results",
						children: fmt(row.outcomes.noResults)
					}),
					/* @__PURE__ */ jsx("td", {
						className: "sa-date",
						"data-label": "Last seen",
						children: row.lastSeen || "-"
					}),
					/* @__PURE__ */ jsx("td", {
						"data-label": "Coverage",
						children: GAP_LABELS[row.coverage] || (row.coverage ? row.coverage.replace(/_/g, " ") : "-")
					}),
					/* @__PURE__ */ jsx("td", {
						className: "sa-act",
						children: (() => {
							const trend = trendActionFor(row);
							return trend.available ? /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "sa-link",
								onClick: () => onSelectTerm(row.termKey, row.term),
								children: trend.label
							}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", {
								className: "sa-trend-none",
								title: trend.title,
								children: trend.label
							}), /* @__PURE__ */ jsx("span", {
								className: "sa-trend-why",
								children: trend.title
							})] });
						})()
					})
				] }, row.termKey)), items.length === 0 && !privacyCheckIncomplete(body?.meta) && /* @__PURE__ */ jsx("tr", {
					className: "sa-empty-row",
					children: /* @__PURE__ */ jsx("td", {
						colSpan: 8,
						className: "sa-empty",
						children: "No search terms for this period yet. A term can appear after a single search."
					})
				})] })]
			})
		}), /* @__PURE__ */ jsx(Pager, {
			pagination: body?.data?.pagination,
			onPage: setOffset
		})] })
	] });
}
function DailyTermsTab({ range, refreshKey, onBusy, width }) {
	const [outcome, setOutcome] = useState("");
	const [aiStatus, setAiStatus] = useState("");
	const [day, setDay] = useState("");
	const [offset, setOffset] = useState(0);
	const { loading, refreshing, error, body } = useAnalytics("/daily-terms", buildDailyTermsParams({
		range,
		day,
		limit: PAGE_SIZE,
		offset,
		outcome,
		aiStatus
	}), true, refreshKey);
	useReportBusy(refreshing, onBusy);
	const items = body?.data?.items || [];
	const other = body?.data?.other || [];
	const cards = width < CARDS_BELOW.daily;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("div", {
			className: "sa-filters",
			children: [
				/* @__PURE__ */ jsxs("label", { children: ["Date (UTC)", /* @__PURE__ */ jsx("input", {
					type: "date",
					value: day,
					min: range.from,
					max: range.to,
					onChange: (e) => {
						setDay(e.target.value);
						setOffset(0);
					}
				})] }),
				/* @__PURE__ */ jsxs("label", { children: ["Outcome", /* @__PURE__ */ jsx("select", {
					value: outcome,
					onChange: (e) => {
						setOutcome(e.target.value);
						setOffset(0);
					},
					children: OUTCOME_FILTERS.map((o) => /* @__PURE__ */ jsx("option", {
						value: o.value,
						children: o.label
					}, o.value))
				})] }),
				/* @__PURE__ */ jsxs("label", { children: ["AI status", /* @__PURE__ */ jsx("select", {
					value: aiStatus,
					onChange: (e) => {
						setAiStatus(e.target.value);
						setOffset(0);
					},
					children: AI_STATUS_FILTERS.map((o) => /* @__PURE__ */ jsx("option", {
						value: o.value,
						children: o.label
					}, o.value))
				})] }),
				day && /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "sa-link",
					onClick: () => {
						setDay("");
						setOffset(0);
					},
					children: "All days in window"
				})
			]
		}),
		/* @__PURE__ */ jsxs("p", {
			className: "sa-hint",
			children: [
				/* @__PURE__ */ jsx("strong", { children: "Privacy protection:" }),
				" ",
				DAILY_TERMS_PRIVACY_HELP
			]
		}),
		/* @__PURE__ */ jsx(Notice, {
			loading,
			error
		}),
		/* @__PURE__ */ jsx(PrivacyCheckNotice, { meta: body?.meta }),
		!loading && (!error || body) && /* @__PURE__ */ jsxs(Fragment$1, { children: [
			/* @__PURE__ */ jsx("div", {
				className: `sa-table-wrap${cards ? " sa-table-wrap--cards" : ""}`,
				children: /* @__PURE__ */ jsxs("table", {
					className: `sa-table sa-table--daily${cards ? " sa-table--cards" : ""}`,
					children: [
						/* @__PURE__ */ jsx("caption", {
							className: "sa-sr",
							children: "Search terms by UTC date"
						}),
						/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
							/* @__PURE__ */ jsx("th", {
								scope: "col",
								children: "Date (UTC)"
							}),
							/* @__PURE__ */ jsx("th", {
								scope: "col",
								children: "Search term"
							}),
							/* @__PURE__ */ jsx("th", {
								scope: "col",
								children: "Interactions"
							})
						] }) }),
						/* @__PURE__ */ jsxs("tbody", { children: [items.map((row) => /* @__PURE__ */ jsxs("tr", { children: [
							/* @__PURE__ */ jsx("td", {
								className: "sa-date",
								"data-label": "Date (UTC)",
								children: row.day
							}),
							/* @__PURE__ */ jsx("td", {
								className: "sa-term",
								"data-label": "Search term",
								children: row.term
							}),
							/* @__PURE__ */ jsx("td", {
								"data-label": "Interactions",
								children: fmt(row.interactions)
							})
						] }, `${row.day}|${row.term}`)), items.length === 0 && !privacyCheckIncomplete(body?.meta) && /* @__PURE__ */ jsx("tr", {
							className: "sa-empty-row",
							children: /* @__PURE__ */ jsx("td", {
								colSpan: 3,
								className: "sa-empty",
								children: "No listed terms for this period."
							})
						})] })
					]
				})
			}),
			/* @__PURE__ */ jsx(Pager, {
				pagination: body?.data?.pagination,
				onPage: setOffset
			}),
			other.length > 0 && /* @__PURE__ */ jsx("div", {
				className: "sa-table-wrap sa-other",
				children: /* @__PURE__ */ jsxs("table", {
					className: "sa-table sa-table--other",
					children: [
						/* @__PURE__ */ jsx("caption", {
							className: "sa-sr",
							children: "Searches not listed individually, by UTC date"
						}),
						/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
							scope: "col",
							children: "Date (UTC)"
						}), /* @__PURE__ */ jsx("th", {
							scope: "col",
							children: "Other (not shown as terms)"
						})] }) }),
						/* @__PURE__ */ jsx("tbody", { children: other.map((row) => /* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("td", {
							className: "sa-date",
							children: row.day
						}), /* @__PURE__ */ jsx("td", { children: fmt(row.interactions) })] }, row.day)) })
					]
				})
			})
		] })
	] });
}
function GapsTab({ range, onSelectTerm, refreshKey, onBusy, width }) {
	const [offset, setOffset] = useState(0);
	const { loading, refreshing, error, body } = useAnalytics("/gaps", {
		...range,
		limit: PAGE_SIZE,
		offset
	}, true, refreshKey);
	useReportBusy(refreshing, onBusy);
	const items = body?.data?.items || [];
	const cards = width < CARDS_BELOW.gaps;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx(Notice, {
			loading,
			error
		}),
		/* @__PURE__ */ jsx(PrivacyCheckNotice, { meta: body?.meta }),
		!loading && (!error || body) && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
			className: `sa-table-wrap${cards ? " sa-table-wrap--cards" : ""}`,
			children: /* @__PURE__ */ jsxs("table", {
				className: `sa-table sa-table--gaps${cards ? " sa-table--cards" : ""}`,
				children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
					/* @__PURE__ */ jsx("th", { children: "Search term" }),
					/* @__PURE__ */ jsx("th", { children: "Opportunity" }),
					/* @__PURE__ */ jsx("th", { children: "Searches" }),
					/* @__PURE__ */ jsx("th", { children: "Confirmed" }),
					/* @__PURE__ */ jsx("th", { children: "Page found rate" }),
					/* @__PURE__ */ jsx("th", { children: "Top result" }),
					/* @__PURE__ */ jsx("th", { children: "Last seen" }),
					/* @__PURE__ */ jsx("th", {})
				] }) }), /* @__PURE__ */ jsxs("tbody", { children: [items.map((row) => /* @__PURE__ */ jsxs("tr", { children: [
					/* @__PURE__ */ jsx("td", {
						className: "sa-term",
						"data-label": "Search term",
						children: row.term
					}),
					/* @__PURE__ */ jsx("td", {
						className: "sa-chipcell",
						"data-label": "Opportunity",
						children: /* @__PURE__ */ jsx("span", {
							className: `sa-chip sa-chip--${row.gapType}`,
							children: GAP_LABELS[row.gapType] || "-"
						})
					}),
					/* @__PURE__ */ jsx("td", {
						"data-label": "Searches",
						children: fmt(row.interactions)
					}),
					/* @__PURE__ */ jsx("td", {
						"data-label": "Confirmed",
						children: fmt(row.confirmedInteractions)
					}),
					/* @__PURE__ */ jsx("td", {
						"data-label": "Page found rate",
						children: pct(row.confirmedDedicatedRate)
					}),
					/* @__PURE__ */ jsx("td", {
						className: "sa-path",
						"data-label": "Top result",
						children: row.topResultPath?.path || "-"
					}),
					/* @__PURE__ */ jsx("td", {
						className: "sa-date",
						"data-label": "Last seen",
						children: row.lastSeen || "-"
					}),
					/* @__PURE__ */ jsx("td", {
						className: "sa-act",
						children: /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "sa-link",
							onClick: () => onSelectTerm(row.termKey, row.term),
							children: "Trend"
						})
					})
				] }, row.termKey)), items.length === 0 && !privacyCheckIncomplete(body?.meta) && /* @__PURE__ */ jsx("tr", {
					className: "sa-empty-row",
					children: /* @__PURE__ */ jsx("td", {
						colSpan: 8,
						className: "sa-empty",
						children: "No content opportunities found for this period."
					})
				})] })]
			})
		}), /* @__PURE__ */ jsx(Pager, {
			pagination: body?.data?.pagination,
			onPage: setOffset
		})] })
	] });
}
function TrendTab({ range, term, onClear, refreshKey, onBusy, width }) {
	const { loading, refreshing, error, body } = useAnalytics("/trend", {
		...range,
		...term ? { termKey: term.key } : {}
	}, true, refreshKey);
	useReportBusy(refreshing, onBusy);
	const points = body?.data?.points || [];
	const max = Math.max(1, ...points.map((p) => p.interactions));
	const cards = width < CARDS_BELOW.trend;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("p", {
			className: "sa-note",
			children: [term ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
				"Showing: ",
				/* @__PURE__ */ jsx("strong", { children: term.label }),
				" "
			] }) : "Showing: all searches ", term && /* @__PURE__ */ jsx("button", {
				type: "button",
				className: "sa-link",
				onClick: onClear,
				children: "Show all"
			})]
		}),
		/* @__PURE__ */ jsx(Notice, {
			loading,
			error
		}),
		!loading && (!error || body) && /* @__PURE__ */ jsx("div", {
			className: `sa-table-wrap${cards ? " sa-table-wrap--cards" : ""}`,
			children: /* @__PURE__ */ jsxs("table", {
				className: `sa-table sa-table--trend${cards ? " sa-table--cards" : ""}`,
				children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
					/* @__PURE__ */ jsx("th", { children: "Day" }),
					/* @__PURE__ */ jsx("th", { children: "Searches" }),
					/* @__PURE__ */ jsx("th", {}),
					/* @__PURE__ */ jsx("th", { children: "Page found" }),
					/* @__PURE__ */ jsx("th", { children: "Fallback" }),
					/* @__PURE__ */ jsx("th", { children: "No results" })
				] }) }), /* @__PURE__ */ jsxs("tbody", { children: [points.map((p) => /* @__PURE__ */ jsxs("tr", { children: [
					/* @__PURE__ */ jsxs("td", {
						className: "sa-day",
						"data-label": "Day",
						children: [/* @__PURE__ */ jsx("span", {
							className: "sa-date",
							children: p.day
						}), p.final ? "" : " (in progress)"]
					}),
					/* @__PURE__ */ jsx("td", {
						"data-label": "Searches",
						children: fmt(p.interactions)
					}),
					/* @__PURE__ */ jsx("td", {
						className: "sa-bar-cell",
						children: /* @__PURE__ */ jsx("span", {
							className: "sa-bar",
							style: { width: `${p.interactions / max * 100}%` }
						})
					}),
					/* @__PURE__ */ jsx("td", {
						"data-label": "Page found",
						children: fmt(p.dedicatedPageFound)
					}),
					/* @__PURE__ */ jsx("td", {
						"data-label": "Fallback",
						children: fmt(p.fallbackOnly)
					}),
					/* @__PURE__ */ jsx("td", {
						"data-label": "No results",
						children: fmt(p.noResults)
					})
				] }, p.day)), points.length === 0 && /* @__PURE__ */ jsx("tr", {
					className: "sa-empty-row",
					children: /* @__PURE__ */ jsx("td", {
						colSpan: 6,
						className: "sa-empty",
						children: "No trend data for this period."
					})
				})] })]
			})
		})
	] });
}
function SearchAnalytics() {
	const [days, setDays] = useState(30);
	const [tab, setTab] = useState("terms");
	const [term, setTerm] = useState(null);
	const [range, setRange] = useState(() => windowParams(30));
	const [refreshKey, setRefreshKey] = useState(0);
	const [tabBusy, setTabBusy] = useState(false);
	const pageRef = useRef(null);
	const tabRefs = useRef({});
	const width = useElementWidth(pageRef);
	const changeWindow = useCallback((next) => {
		setDays(next);
		setRange(windowParams(next));
	}, []);
	const selectTerm = useCallback((key, label) => {
		setTerm({
			key,
			label
		});
		setTab("trend");
	}, []);
	const refresh = useCallback(() => {
		setRange(windowParams(days));
		setRefreshKey((n) => n + 1);
	}, [days]);
	const onTabKeyDown = (event) => {
		const index = TABS.findIndex((t) => t.key === tab);
		let next = null;
		if (event.key === "ArrowRight") next = (index + 1) % TABS.length;
		else if (event.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length;
		else if (event.key === "Home") next = 0;
		else if (event.key === "End") next = TABS.length - 1;
		if (next === null) return;
		event.preventDefault();
		setTab(TABS[next].key);
		tabRefs.current[TABS[next].key]?.focus();
	};
	const summary = useAnalytics("/summary", range, true, refreshKey);
	const refreshing = summary.refreshing || tabBusy;
	const totals = summary.body?.data;
	return /* @__PURE__ */ jsxs("div", {
		className: "sa-page",
		ref: pageRef,
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "sa-header",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "sa-eyebrow",
						children: "Content opportunities"
					}),
					/* @__PURE__ */ jsx("h1", {
						className: "sa-title",
						children: "Search Analytics"
					}),
					/* @__PURE__ */ jsx("p", {
						className: "sa-sub",
						children: "Aggregated, privacy-filtered patient search activity. A search term can appear after a single search; searches the privacy filters reject are never recorded or shown."
					})
				]
			}),
			summary.body?.meta && summary.body.meta.collectionEnabled === false && /* @__PURE__ */ jsx("p", {
				className: "sa-banner",
				children: "Search analytics collection is currently switched off. Figures reflect data collected earlier."
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "sa-window",
				role: "group",
				"aria-label": "Time window",
				children: [WINDOWS.map((d) => /* @__PURE__ */ jsxs("button", {
					type: "button",
					className: `sa-btn${d === days ? " sa-btn--active" : ""}`,
					"aria-pressed": d === days,
					onClick: () => changeWindow(d),
					children: [
						"Last ",
						d,
						" days"
					]
				}, d)), /* @__PURE__ */ jsxs("button", {
					type: "button",
					className: "sa-btn sa-refresh",
					onClick: refresh,
					disabled: refreshing,
					"aria-busy": refreshing,
					"aria-label": "Refresh search analytics data",
					title: "Refresh search analytics data",
					children: [
						/* @__PURE__ */ jsx(FiRefreshCw, {
							className: refreshing ? "sa-spin" : "",
							"aria-hidden": "true"
						}),
						" ",
						refreshing ? "Refreshing…" : "Refresh"
					]
				})]
			}),
			/* @__PURE__ */ jsx(Notice, {
				loading: summary.loading,
				error: summary.error
			}),
			/* @__PURE__ */ jsx(PrivacyCheckNotice, { meta: summary.body?.meta }),
			totals && /* @__PURE__ */ jsxs("div", {
				className: "sa-stats",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "sa-stat sa-stat--blue",
						children: [/* @__PURE__ */ jsx("span", {
							className: "sa-stat-value",
							children: fmt(totals.interactions)
						}), /* @__PURE__ */ jsx("span", {
							className: "sa-stat-label",
							children: "Searches"
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "sa-stat sa-stat--green",
						children: [/* @__PURE__ */ jsx("span", {
							className: "sa-stat-value",
							children: fmt(totals.outcomes.dedicatedPageFound)
						}), /* @__PURE__ */ jsx("span", {
							className: "sa-stat-label",
							children: "Page found"
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "sa-stat sa-stat--amber",
						children: [/* @__PURE__ */ jsx("span", {
							className: "sa-stat-value",
							children: fmt(totals.outcomes.fallbackOnly)
						}), /* @__PURE__ */ jsx("span", {
							className: "sa-stat-label",
							children: "Fallback only"
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "sa-stat",
						children: [/* @__PURE__ */ jsx("span", {
							className: "sa-stat-value",
							children: fmt(totals.outcomes.noResults)
						}), /* @__PURE__ */ jsx("span", {
							className: "sa-stat-label",
							children: "No results"
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "sa-stat",
						children: [/* @__PURE__ */ jsx("span", {
							className: "sa-stat-value",
							children: fmt(totals.gaps.pageMissing + totals.gaps.noCatalogMatch + totals.gaps.aliasOpportunity)
						}), /* @__PURE__ */ jsx("span", {
							className: "sa-stat-label",
							children: "Content gaps"
						})]
					})
				]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "sa-tabs",
				role: "tablist",
				"aria-label": "Search analytics views",
				onKeyDown: onTabKeyDown,
				children: TABS.map((t) => /* @__PURE__ */ jsx("button", {
					ref: (el) => {
						tabRefs.current[t.key] = el;
					},
					type: "button",
					role: "tab",
					id: `sa-tab-${t.key}`,
					"aria-selected": tab === t.key,
					"aria-controls": "sa-panel",
					tabIndex: tab === t.key ? 0 : -1,
					className: `sa-tab${tab === t.key ? " sa-tab--active" : ""}`,
					onClick: () => setTab(t.key),
					children: t.label
				}, t.key))
			}),
			/* @__PURE__ */ jsxs("section", {
				className: "sa-panel",
				id: "sa-panel",
				role: "tabpanel",
				"aria-labelledby": `sa-tab-${tab}`,
				children: [
					tab === "terms" && /* @__PURE__ */ jsx(TermsTab, {
						range,
						onSelectTerm: selectTerm,
						refreshKey,
						onBusy: setTabBusy,
						width
					}),
					tab === "daily" && /* @__PURE__ */ jsx(DailyTermsTab, {
						range,
						refreshKey,
						onBusy: setTabBusy,
						width
					}),
					tab === "gaps" && /* @__PURE__ */ jsx(GapsTab, {
						range,
						onSelectTerm: selectTerm,
						refreshKey,
						onBusy: setTabBusy,
						width
					}),
					tab === "trend" && /* @__PURE__ */ jsx(TrendTab, {
						range,
						term,
						onClear: () => setTerm(null),
						refreshKey,
						onBusy: setTabBusy,
						width
					})
				]
			})
		]
	});
}
//#endregion
export { PrivacyCheckNotice, SearchAnalytics as default };
