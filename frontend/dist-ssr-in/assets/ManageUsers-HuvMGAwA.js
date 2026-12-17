import { t as api } from "./api-Hy3yifFV.js";
import { f as useConfirm } from "../entry-server.js";
import { i as rejectUserDeletion, n as deleteUserAccount, r as mergeUpdatedUser, t as approveUserDeletion } from "./ManageUsers-DS61QCJ9.js";
import { t as DeletionRequestsPanel } from "./DeletionRequestsPanel-DmpjoKOh.js";
import { Link, useLocation, useNavigate, useNavigationType, useSearchParams } from "react-router-dom";
import { useCallback, useEffect, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { Country } from "country-state-city";
//#region src/pages/admin/CountryChangesPanel.jsx
var PAGE_SIZE$1 = 10;
var SEARCH_DEBOUNCE_MS = 300;
var formatDateTime = (value) => {
	if (!value) return "—";
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "—";
	return date.toLocaleString("en-US", {
		year: "numeric",
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit"
	});
};
function CountryChangesPanel({ search = "", onChanged, onToast }) {
	const [onlyReview, setOnlyReview] = useState(true);
	const [page, setPage] = useState(1);
	const [data, setData] = useState({
		rows: [],
		total: 0,
		totalPages: 1
	});
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [busyId, setBusyId] = useState("");
	const [debounced, setDebounced] = useState(search.trim().toLowerCase());
	useEffect(() => {
		const timer = setTimeout(() => setDebounced(search.trim().toLowerCase()), SEARCH_DEBOUNCE_MS);
		return () => clearTimeout(timer);
	}, [search]);
	const load = useCallback(async () => {
		setLoading(true);
		setError("");
		try {
			setData((await api.get("/api/admin/country-changes", { params: {
				needsReview: onlyReview ? "true" : void 0,
				page,
				limit: PAGE_SIZE$1
			} })).data);
		} catch (err) {
			setError(err.response?.data?.msg || "Failed to load country changes.");
		} finally {
			setLoading(false);
		}
	}, [onlyReview, page]);
	useEffect(() => {
		load();
	}, [load]);
	const markReviewed = async (row) => {
		setBusyId(row._id);
		try {
			await api.patch(`/api/admin/country-changes/${row._id}/review`);
			onToast?.("Marked as reviewed.", true);
			await load();
			onChanged?.();
		} catch (err) {
			onToast?.(err.response?.data?.msg || "Could not mark as reviewed.", false);
		} finally {
			setBusyId("");
		}
	};
	const rows = debounced ? data.rows.filter((r) => [
		r.user?.name,
		r.user?.email,
		r.user?.patientId,
		r.oldCountry,
		r.newCountry
	].some((v) => String(v ?? "").toLowerCase().includes(debounced))) : data.rows;
	return /* @__PURE__ */ jsxs("div", {
		className: "ccp-panel",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "ccp-toolbar",
				children: [
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: `adp-tab ${onlyReview ? "active" : ""}`,
						onClick: () => {
							setOnlyReview(true);
							setPage(1);
						},
						children: "Needs review"
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: `adp-tab ${!onlyReview ? "active" : ""}`,
						onClick: () => {
							setOnlyReview(false);
							setPage(1);
						},
						children: "All changes"
					}),
					/* @__PURE__ */ jsx("span", {
						className: "ccp-note",
						children: "A country change after a paid booking is flagged for review. (Prices follow the visitor's location, not the profile country.)"
					})
				]
			}),
			error ? /* @__PURE__ */ jsx("div", {
				className: "adp-empty",
				children: /* @__PURE__ */ jsx("p", { children: error })
			}) : loading ? /* @__PURE__ */ jsxs("div", {
				className: "adp-loading",
				children: [/* @__PURE__ */ jsx("div", { className: "adp-spinner" }), /* @__PURE__ */ jsx("p", { children: "Loading country changes…" })]
			}) : rows.length === 0 ? /* @__PURE__ */ jsxs("div", {
				className: "adp-empty",
				children: [/* @__PURE__ */ jsx("h3", { children: onlyReview ? "Nothing to review" : "No country changes yet" }), /* @__PURE__ */ jsx("p", { children: debounced ? "Try a different search." : onlyReview ? "No flagged country changes are waiting." : "Nobody has changed their country." })]
			}) : /* @__PURE__ */ jsx("div", {
				className: "adp-table-wrap",
				children: /* @__PURE__ */ jsxs("table", {
					className: "adp-table",
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("th", { children: "User" }),
						/* @__PURE__ */ jsx("th", { children: "Country change" }),
						/* @__PURE__ */ jsx("th", { children: "When" }),
						/* @__PURE__ */ jsx("th", { children: "Paid booking" }),
						/* @__PURE__ */ jsx("th", { children: "Review" }),
						/* @__PURE__ */ jsx("th", { children: "Actions" })
					] }) }), /* @__PURE__ */ jsx("tbody", { children: rows.map((r) => /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsxs("td", { children: [/* @__PURE__ */ jsx("div", {
							style: {
								fontWeight: 600,
								color: "#0f172a"
							},
							children: r.user?.name || "(deleted user)"
						}), /* @__PURE__ */ jsx("div", {
							style: {
								fontSize: 12,
								color: "#94a3b8"
							},
							children: r.user?.email || ""
						})] }),
						/* @__PURE__ */ jsxs("td", {
							"data-label": "Country change",
							children: [
								r.oldCountry || "—",
								" → ",
								r.newCountry || "—"
							]
						}),
						/* @__PURE__ */ jsx("td", {
							"data-label": "When",
							children: formatDateTime(r.changedAt)
						}),
						/* @__PURE__ */ jsx("td", {
							"data-label": "Paid booking",
							children: r.hadPaidBooking ? /* @__PURE__ */ jsx("span", {
								className: "ccp-flag",
								children: "Yes"
							}) : "No"
						}),
						/* @__PURE__ */ jsx("td", {
							"data-label": "Review",
							children: r.needsReview ? /* @__PURE__ */ jsx("span", {
								className: "ccp-flag",
								children: "Needs review"
							}) : r.reviewedAt ? `Reviewed ${formatDateTime(r.reviewedAt)}${r.reviewedBy?.name ? ` by ${r.reviewedBy.name}` : ""}` : "—"
						}),
						/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsxs("div", {
							style: {
								display: "flex",
								gap: 6
							},
							children: [r.user?._id && /* @__PURE__ */ jsx(Link, {
								className: "adp-btn adp-btn--view",
								to: `/admin-dashboard/manage-users/${r.user._id}`,
								children: "View"
							}), r.needsReview && /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "adp-btn adp-btn--approve",
								disabled: busyId === r._id,
								onClick: () => markReviewed(r),
								children: busyId === r._id ? "Saving…" : "Mark reviewed"
							})]
						}) })
					] }, r._id)) })]
				})
			}),
			!loading && !error && data.totalPages > 1 && /* @__PURE__ */ jsxs("div", {
				className: "mu-users-foot",
				children: [/* @__PURE__ */ jsxs("span", { children: [
					"Page ",
					data.page,
					" of ",
					data.totalPages,
					" · ",
					data.total,
					" change",
					data.total === 1 ? "" : "s"
				] }), /* @__PURE__ */ jsxs("nav", {
					className: "mu-pager",
					"aria-label": "Country change pages",
					children: [/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "mu-pager-btn",
						"aria-label": "Previous page",
						disabled: page <= 1,
						onClick: () => setPage(page - 1),
						children: "‹"
					}), /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "mu-pager-btn",
						"aria-label": "Next page",
						disabled: page >= data.totalPages,
						onClick: () => setPage(page + 1),
						children: "›"
					})]
				})]
			})
		]
	});
}
//#endregion
//#region src/pages/admin/ManageUsers.jsx
var SCROLL_KEY = "manage-users:list-scroll";
function formatRegistered(user) {
	let date = user?.createdAt ? new Date(user.createdAt) : null;
	if (!date || Number.isNaN(date.getTime())) {
		const id = String(user?._id || "");
		date = /^[0-9a-f]{24}$/i.test(id) ? /* @__PURE__ */ new Date(parseInt(id.slice(0, 8), 16) * 1e3) : null;
	}
	if (!date || Number.isNaN(date.getTime())) return "";
	return date.toLocaleString(void 0, {
		dateStyle: "medium",
		timeStyle: "short"
	});
}
var PAGE_SIZE = 10;
function getCountryName(isoCode) {
	if (!isoCode) return "";
	return Country.getCountryByCode(isoCode)?.name || isoCode;
}
function formatPatientId(value) {
	if (value === void 0 || value === null || value === "") return "—";
	const numeric = Number(value);
	if (Number.isInteger(numeric) && numeric >= 0 && numeric <= 99999) return String(numeric).padStart(5, "0");
	return String(value);
}
function ManageUsers() {
	const confirm = useConfirm();
	const location = useLocation();
	const navigate = useNavigate();
	const navigationType = useNavigationType();
	const [searchParams, setSearchParams] = useSearchParams();
	const [users, setUsers] = useState([]);
	const [loading, setLoading] = useState(true);
	const [toast, setToast] = useState(() => location.state?.toast ? {
		msg: location.state.toast,
		ok: true
	} : null);
	const search = searchParams.get("q") || "";
	const filter = searchParams.get("filter") === "deletion_requests" ? "deletion_requests" : searchParams.get("filter") === "country_changes" ? "country_changes" : "all";
	const page = Math.max(1, parseInt(searchParams.get("page"), 10) || 1);
	const updateParams = ({ q = search, filter: nextFilter = filter, page: nextPage = 1 }) => {
		const next = {};
		if (q) next.q = q;
		if (nextFilter !== "all") next.filter = nextFilter;
		if (nextPage > 1) next.page = String(nextPage);
		setSearchParams(next, { replace: true });
	};
	const setSearch = (q) => updateParams({ q });
	const setFilter = (nextFilter) => updateParams({ filter: nextFilter });
	const setPage = (nextPage) => updateParams({ page: nextPage });
	const loadUsers = useCallback(() => api.get("/api/admin/users").then((r) => setUsers(r.data)).catch(console.error), []);
	useEffect(() => {
		loadUsers().finally(() => setLoading(false));
	}, [loadUsers]);
	useEffect(() => {
		if (!location.state?.toast) return void 0;
		const timer = setTimeout(() => setToast(null), 4e3);
		navigate({
			pathname: location.pathname,
			search: location.search
		}, {
			replace: true,
			state: { restoreScroll: location.state.restoreScroll }
		});
		return () => clearTimeout(timer);
	}, []);
	useEffect(() => {
		if (loading) return;
		if (navigationType !== "POP" && !location.state?.restoreScroll) return;
		let saved = null;
		try {
			saved = JSON.parse(sessionStorage.getItem(SCROLL_KEY) || "null");
			sessionStorage.removeItem(SCROLL_KEY);
		} catch {}
		if (saved && saved.search === location.search) requestAnimationFrame(() => window.scrollTo({
			top: saved.top,
			behavior: "instant"
		}));
	}, [loading]);
	const rememberScroll = () => {
		try {
			sessionStorage.setItem(SCROLL_KEY, JSON.stringify({
				search: location.search,
				top: window.scrollY
			}));
		} catch {}
	};
	const showToast = (msg, ok = true) => {
		setToast({
			msg,
			ok
		});
		setTimeout(() => setToast(null), 4e3);
	};
	const handleDelete = async (userId, userName) => {
		const result = await deleteUserAccount(userId, userName, confirm);
		if (!result.done) return;
		if (result.ok) setUsers((prev) => prev.filter((u) => u._id !== userId));
		showToast(result.message, result.ok);
	};
	const handleApproveDelete = async (userId, userName) => {
		const result = await approveUserDeletion(userId, userName, confirm);
		if (!result.done) return;
		if (result.ok) setUsers((prev) => prev.filter((u) => u._id !== userId));
		showToast(result.message, result.ok);
	};
	const handleRejectDelete = async (userId, userName) => {
		const result = await rejectUserDeletion(userId, userName, confirm);
		if (!result.done) return;
		if (result.ok) setUsers((prev) => prev.map((u) => u._id === userId ? mergeUpdatedUser(u, result.user) : u));
		showToast(result.message, result.ok);
	};
	const deletionRequestCount = users.filter((u) => u.deletionRequestStatus === "pending").length;
	const countryReviewCount = users.filter((u) => u.countryChangeNeedsReview).length;
	const filtered = users.filter((u) => String(u.patientId || "").toLowerCase().includes(search.toLowerCase()) || u.name?.toLowerCase().includes(search.toLowerCase()) || u.email?.toLowerCase().includes(search.toLowerCase()));
	const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
	const currentPage = Math.min(page, totalPages);
	const pageStart = (currentPage - 1) * PAGE_SIZE;
	const visibleUsers = filtered.slice(pageStart, pageStart + PAGE_SIZE);
	const firstPageShown = Math.max(1, Math.min(currentPage - 2, totalPages - 4));
	const pageNumbers = Array.from({ length: Math.min(5, totalPages) }, (_, i) => firstPageShown + i);
	return /* @__PURE__ */ jsxs("div", {
		className: "mu-list-page",
		children: [
			toast && /* @__PURE__ */ jsxs("div", {
				className: `adp-toast ${toast.ok ? "adp-toast--ok" : "adp-toast--err"}`,
				children: [
					/* @__PURE__ */ jsx("span", { children: toast.ok ? "✓" : "!" }),
					" ",
					toast.msg
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "adp-header",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "adp-eyebrow",
						children: "Admin Panel"
					}),
					/* @__PURE__ */ jsx("h1", {
						className: "adp-title",
						children: "Manage Users"
					}),
					/* @__PURE__ */ jsx("p", {
						className: "adp-sub",
						children: "View and manage all registered patient accounts."
					}),
					/* @__PURE__ */ jsx(Link, {
						className: "mu-history-link",
						to: "/admin-dashboard/deletion-requests",
						children: "Deletion request history →"
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "adp-card mu-users-card",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "adp-card-header",
						children: [/* @__PURE__ */ jsx("div", {
							className: "adp-tabs",
							children: [
								{
									key: "all",
									label: "All Users",
									count: users.length
								},
								{
									key: "deletion_requests",
									label: "Deletion Requests",
									count: deletionRequestCount
								},
								{
									key: "country_changes",
									label: "Country Changes",
									count: countryReviewCount
								}
							].map((tab) => /* @__PURE__ */ jsxs("button", {
								className: `adp-tab ${filter === tab.key ? "active" : ""}`,
								onClick: () => setFilter(tab.key),
								children: [tab.label, /* @__PURE__ */ jsx("span", {
									className: "adp-tab-count",
									children: tab.count
								})]
							}, tab.key))
						}), /* @__PURE__ */ jsxs("div", {
							className: "adp-search",
							children: [/* @__PURE__ */ jsxs("svg", {
								width: "14",
								height: "14",
								viewBox: "0 0 24 24",
								fill: "none",
								stroke: "currentColor",
								strokeWidth: "2",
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
								placeholder: "Search by patient ID, name or email…",
								value: search,
								onChange: (e) => setSearch(e.target.value)
							})]
						})]
					}),
					filter === "country_changes" ? /* @__PURE__ */ jsx(CountryChangesPanel, {
						search,
						onChanged: loadUsers,
						onToast: showToast
					}) : filter === "deletion_requests" ? /* @__PURE__ */ jsx(DeletionRequestsPanel, {
						search,
						onDecided: loadUsers,
						onToast: showToast
					}) : loading ? /* @__PURE__ */ jsxs("div", {
						className: "adp-loading",
						children: [/* @__PURE__ */ jsx("div", { className: "adp-spinner" }), /* @__PURE__ */ jsx("p", { children: "Loading users…" })]
					}) : filtered.length === 0 ? /* @__PURE__ */ jsxs("div", {
						className: "adp-empty",
						children: [
							/* @__PURE__ */ jsx("div", {
								className: "adp-empty-icon",
								children: "👥"
							}),
							/* @__PURE__ */ jsx("h3", { children: "No users found" }),
							/* @__PURE__ */ jsx("p", { children: search ? "Try a different search." : "No users have registered yet." })
						]
					}) : /* @__PURE__ */ jsx("div", {
						className: "adp-table-wrap",
						children: /* @__PURE__ */ jsxs("table", {
							className: "adp-table mu-users-table",
							children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
								/* @__PURE__ */ jsx("th", { children: "User" }),
								/* @__PURE__ */ jsx("th", { children: "Patient ID" }),
								/* @__PURE__ */ jsx("th", { children: "Mobile" }),
								/* @__PURE__ */ jsx("th", {
									className: "mu-col-gender",
									children: "Gender"
								}),
								/* @__PURE__ */ jsx("th", { children: "Country" }),
								/* @__PURE__ */ jsx("th", {
									className: "mu-col-registered",
									children: "Registered"
								}),
								/* @__PURE__ */ jsx("th", {
									className: "mu-col-status",
									children: "Status"
								}),
								/* @__PURE__ */ jsx("th", { children: "Actions" })
							] }) }), /* @__PURE__ */ jsx("tbody", { children: visibleUsers.map((u) => /* @__PURE__ */ jsxs("tr", { children: [
								/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsxs("div", {
									className: "mu-users-user",
									style: {
										display: "flex",
										alignItems: "center",
										gap: 10
									},
									children: [/* @__PURE__ */ jsx("div", {
										className: "adp-avatar",
										style: {
											background: "#ede9fe",
											color: "#7c3aed"
										},
										children: u.name ? u.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase() : "U"
									}), /* @__PURE__ */ jsxs("div", {
										className: "mu-users-who",
										children: [/* @__PURE__ */ jsx("div", {
											style: {
												fontWeight: 600,
												color: "#0f172a"
											},
											children: u.name
										}), /* @__PURE__ */ jsx("div", {
											style: {
												fontSize: 12,
												color: "#94a3b8"
											},
											children: u.email
										})]
									})]
								}) }),
								/* @__PURE__ */ jsx("td", {
									className: "mu-col-id",
									"data-label": "Patient ID",
									style: {
										fontFamily: "var(--font-secondary)",
										fontVariantNumeric: "tabular-nums",
										color: "#475569"
									},
									children: formatPatientId(u.patientId)
								}),
								/* @__PURE__ */ jsx("td", {
									className: "mu-col-mobile",
									"data-label": "Mobile",
									children: u.mobile || "—"
								}),
								/* @__PURE__ */ jsx("td", {
									className: "mu-col-gender",
									"data-label": "Gender",
									style: { textTransform: "capitalize" },
									children: u.gender || "—"
								}),
								/* @__PURE__ */ jsx("td", {
									className: "mu-col-country",
									"data-label": "Country",
									children: getCountryName(u.country) || "—"
								}),
								/* @__PURE__ */ jsx("td", {
									className: "mu-col-registered",
									"data-label": "Registered",
									children: formatRegistered(u) || "—"
								}),
								/* @__PURE__ */ jsx("td", {
									className: "mu-col-status",
									"data-label": "Status",
									children: u.deletionRequestStatus === "pending" ? /* @__PURE__ */ jsx("span", {
										style: {
											display: "inline-flex",
											alignItems: "center",
											gap: 4,
											background: "#fee2e2",
											color: "#991b1b",
											borderRadius: 20,
											padding: "3px 10px",
											fontSize: 11,
											fontWeight: 700
										},
										children: "🗑️ Deletion Requested"
									}) : u.countryChangeNeedsReview ? /* @__PURE__ */ jsx("span", {
										title: "Country changed after a paid booking - review it in the Country Changes tab",
										style: {
											display: "inline-flex",
											alignItems: "center",
											gap: 4,
											background: "#fef3c7",
											color: "#92400e",
											borderRadius: 20,
											padding: "3px 10px",
											fontSize: 11,
											fontWeight: 700
										},
										children: "Country changed"
									}) : "—"
								}),
								/* @__PURE__ */ jsx("td", {
									className: "mu-col-actions",
									children: /* @__PURE__ */ jsxs("div", {
										style: {
											display: "flex",
											gap: 6
										},
										children: [/* @__PURE__ */ jsx(Link, {
											className: "adp-btn adp-btn--view",
											to: `/admin-dashboard/manage-users/${u._id}`,
											state: { from: location.search },
											onClick: rememberScroll,
											children: "View"
										}), u.deletionRequestStatus === "pending" ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("button", {
											className: "adp-btn adp-btn--approve",
											onClick: () => handleApproveDelete(u._id, u.name),
											children: "Approve"
										}), /* @__PURE__ */ jsx("button", {
											className: "adp-btn adp-btn--reject",
											onClick: () => handleRejectDelete(u._id, u.name),
											children: "Reject"
										})] }) : /* @__PURE__ */ jsx("button", {
											className: "adp-btn adp-btn--reject",
											onClick: () => handleDelete(u._id, u.name),
											children: "Delete"
										})]
									})
								})
							] }, u._id)) })]
						})
					}),
					filter === "all" && !loading && filtered.length > 0 && /* @__PURE__ */ jsxs("div", {
						className: "mu-users-foot",
						children: [/* @__PURE__ */ jsxs("span", { children: [
							"Showing ",
							pageStart + 1,
							" - ",
							pageStart + visibleUsers.length,
							" of ",
							filtered.length,
							" users"
						] }), totalPages > 1 && /* @__PURE__ */ jsxs("nav", {
							className: "mu-pager",
							"aria-label": "User pages",
							children: [
								/* @__PURE__ */ jsx("button", {
									type: "button",
									className: "mu-pager-btn",
									"aria-label": "Previous page",
									disabled: currentPage <= 1,
									onClick: () => setPage(currentPage - 1),
									children: "‹"
								}),
								pageNumbers.map((n) => /* @__PURE__ */ jsx("button", {
									type: "button",
									className: `mu-pager-btn${n === currentPage ? " mu-pager-btn--active" : ""}`,
									"aria-current": n === currentPage ? "page" : void 0,
									onClick: () => n !== currentPage && setPage(n),
									children: n
								}, n)),
								firstPageShown + 4 < totalPages && /* @__PURE__ */ jsx("span", {
									className: "mu-pager-gap",
									"aria-hidden": "true",
									children: "…"
								}),
								/* @__PURE__ */ jsx("button", {
									type: "button",
									className: "mu-pager-btn",
									"aria-label": "Next page",
									disabled: currentPage >= totalPages,
									onClick: () => setPage(currentPage + 1),
									children: "›"
								})
							]
						})]
					})
				]
			})
		]
	});
}
//#endregion
export { ManageUsers as default };
