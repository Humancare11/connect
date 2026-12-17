import { t as api } from "./api-Hy3yifFV.js";
import { f as useConfirm } from "../entry-server.js";
import { i as rejectUserDeletion, n as deleteUserAccount, r as mergeUpdatedUser, t as approveUserDeletion } from "./ManageUsers-DS61QCJ9.js";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { Country } from "country-state-city";
//#region src/pages/admin/UserConsultationList.jsx
var PAGE_SIZE = 4;
var STATUS_OPTIONS = [
	{
		value: "all",
		label: "Total"
	},
	{
		value: "upcoming",
		label: "Upcoming"
	},
	{
		value: "assigned",
		label: "Assigned"
	},
	{
		value: "pending",
		label: "Pending"
	},
	{
		value: "confirmed",
		label: "Confirmed"
	},
	{
		value: "complete",
		label: "Complete"
	},
	{
		value: "cancelled",
		label: "Cancelled"
	}
];
var DETAIL_ROUTES = {
	appointment: (id) => `/admin-dashboard/appointments/${id}`,
	category: (id) => `/admin-dashboard/appointments/${id}`
};
var KIND_LABELS = {
	appointment: "Doctor",
	category: "Category"
};
function formatDay(value) {
	const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
	if (!match) return value || "";
	return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))).toLocaleDateString("en-IN", {
		day: "2-digit",
		month: "short",
		year: "numeric",
		timeZone: "UTC"
	});
}
function pageWindow(current, total) {
	const sorted = [...new Set([
		1,
		total,
		current - 1,
		current,
		current + 1
	])].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
	const out = [];
	sorted.forEach((p, i) => {
		if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
		out.push(p);
	});
	return out;
}
function Pagination({ page, totalPages, disabled, onChange }) {
	if (totalPages <= 1) return null;
	return /* @__PURE__ */ jsxs("nav", {
		className: "mu-pager",
		"aria-label": "Consultation pages",
		children: [
			/* @__PURE__ */ jsx("button", {
				type: "button",
				className: "mu-pager-btn",
				disabled: disabled || page <= 1,
				onClick: () => onChange(page - 1),
				children: "Prev"
			}),
			pageWindow(page, totalPages).map((p, i) => p === "gap" ? /* @__PURE__ */ jsx("span", {
				className: "mu-pager-gap",
				"aria-hidden": "true",
				children: "…"
			}, `gap-${i}`) : /* @__PURE__ */ jsx("button", {
				type: "button",
				className: `mu-pager-btn${p === page ? " mu-pager-btn--active" : ""}`,
				disabled,
				"aria-current": p === page ? "page" : void 0,
				onClick: () => p !== page && onChange(p),
				children: p
			}, p)),
			/* @__PURE__ */ jsx("button", {
				type: "button",
				className: "mu-pager-btn",
				disabled: disabled || page >= totalPages,
				onClick: () => onChange(page + 1),
				children: "Next"
			})
		]
	});
}
function UserConsultationList({ userId }) {
	const [status, setStatus] = useState("all");
	const [page, setPage] = useState(1);
	const [data, setData] = useState({
		items: [],
		total: 0,
		totalPages: 0
	});
	const [phase, setPhase] = useState("loading");
	const [attempt, setAttempt] = useState(0);
	useEffect(() => {
		let cancelled = false;
		api.get(`/api/admin/users/${userId}/consultations`, { params: {
			status,
			page,
			limit: PAGE_SIZE
		} }).then((res) => {
			if (cancelled) return;
			const { items = [], total = 0, totalPages = 0 } = res.data || {};
			if (items.length === 0 && page > 1 && totalPages > 0) {
				setPage(totalPages);
				return;
			}
			setData({
				items,
				total,
				totalPages
			});
			setPhase("ready");
		}).catch((err) => {
			console.error("consultation list failed:", err);
			if (!cancelled) setPhase("error");
		});
		return () => {
			cancelled = true;
		};
	}, [
		userId,
		status,
		page,
		attempt
	]);
	const changeStatus = (next) => {
		setStatus(next);
		setPage(1);
		setPhase("loading");
	};
	const changePage = (next) => {
		setPage(next);
		setPhase("loading");
	};
	const retry = () => {
		setPhase("loading");
		setAttempt((n) => n + 1);
	};
	const loading = phase === "loading";
	return /* @__PURE__ */ jsxs("div", {
		className: "mu-consults",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "mu-consult-head",
				children: [/* @__PURE__ */ jsx("select", {
					className: "mu-status-select",
					"aria-label": "Filter consultations by status",
					value: status,
					onChange: (e) => changeStatus(e.target.value),
					children: STATUS_OPTIONS.map((option) => /* @__PURE__ */ jsx("option", {
						value: option.value,
						children: option.label
					}, option.value))
				}), /* @__PURE__ */ jsx("span", {
					className: "mu-consult-count",
					"aria-live": "polite",
					children: loading ? /* @__PURE__ */ jsx("span", { className: "mu-skeleton mu-skeleton--num" }) : phase === "error" ? "–" : data.total
				})]
			}),
			loading && /* @__PURE__ */ jsx("div", {
				"aria-busy": "true",
				children: [
					0,
					1,
					2,
					3
				].map((i) => /* @__PURE__ */ jsx("div", { className: "mu-skeleton mu-skeleton--row" }, i))
			}),
			phase === "error" && /* @__PURE__ */ jsxs("div", {
				className: "mu-stats-error",
				children: [/* @__PURE__ */ jsx("span", { children: "Couldn't load consultations." }), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "mu-link-btn",
					onClick: retry,
					children: "Retry"
				})]
			}),
			phase === "ready" && data.items.length === 0 && /* @__PURE__ */ jsx("div", {
				className: "mu-consults-empty",
				children: status === "all" ? "No consultations yet" : "No consultations with this status"
			}),
			phase === "ready" && data.items.length > 0 && /* @__PURE__ */ jsx("div", {
				className: "mu-consults-scroll",
				children: /* @__PURE__ */ jsxs("table", {
					className: "mu-ctable",
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("th", {
							className: "mu-col-sr",
							children: "Sr. No"
						}),
						/* @__PURE__ */ jsx("th", { children: "Date" }),
						/* @__PURE__ */ jsx("th", { children: "App. ID" }),
						/* @__PURE__ */ jsx("th", { "aria-label": "View" })
					] }) }), /* @__PURE__ */ jsx("tbody", { children: data.items.map((item, index) => /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("td", {
							className: "mu-col-sr",
							"data-label": "Sr. No",
							children: (page - 1) * PAGE_SIZE + index + 1
						}),
						/* @__PURE__ */ jsxs("td", {
							"data-label": "Date",
							children: [/* @__PURE__ */ jsx("div", {
								className: "mu-cell-main",
								children: formatDay(item.date) || "Not provided"
							}), item.time && /* @__PURE__ */ jsx("div", {
								className: "mu-cell-sub",
								children: item.time
							})]
						}),
						/* @__PURE__ */ jsxs("td", {
							"data-label": "App. ID",
							className: "mu-cell-id",
							children: [/* @__PURE__ */ jsx("div", {
								className: "mu-cell-main mu-mono",
								title: item.id,
								children: item.shortId
							}), /* @__PURE__ */ jsx("div", {
								className: "mu-cell-sub",
								children: KIND_LABELS[item.kind]
							})]
						}),
						/* @__PURE__ */ jsx("td", {
							className: "mu-cell-action",
							children: /* @__PURE__ */ jsx("a", {
								className: "mu-view-btn",
								href: DETAIL_ROUTES[item.kind]?.(item.id),
								target: "_blank",
								rel: "noopener noreferrer",
								children: "View"
							})
						})
					] }, `${item.kind}:${item.id}`)) })]
				})
			}),
			/* @__PURE__ */ jsx(Pagination, {
				page,
				totalPages: phase === "error" ? 0 : data.totalPages,
				disabled: loading,
				onChange: changePage
			})
		]
	});
}
//#endregion
//#region src/pages/admin/AdminUserProfile.jsx
var LIST_PATH = "/admin-dashboard/manage-users";
var NOT_PROVIDED = "Not provided";
function getCountryName(isoCode) {
	if (!isoCode) return "";
	return Country.getCountryByCode(isoCode)?.name || isoCode;
}
function formatPatientId(value) {
	if (value === void 0 || value === null || value === "") return "";
	const numeric = Number(value);
	if (Number.isInteger(numeric) && numeric >= 0 && numeric <= 99999) return String(numeric).padStart(5, "0");
	return String(value);
}
var formatDate = (value) => {
	if (!value) return "";
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return "";
	return date.toLocaleDateString("en-IN", {
		day: "2-digit",
		month: "long",
		year: "numeric"
	});
};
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
function formatRegisteredVia(user) {
	const platform = user.registrationPlatform;
	const subType = user.registrationSubType;
	if (platform === "web") return `Web · ${subType || "Browser unknown"}`;
	if (platform === "app") return `App · ${{
		android: "Android",
		ios: "iOS"
	}[subType] || "Platform unknown"}${user.registrationAppVersion ? ` · v${user.registrationAppVersion}` : ""}${user.registrationPlatformSource === "inferred" ? " (inferred)" : ""}`;
	return "Unknown";
}
var SIGNUP_METHOD_LABELS = {
	email: "Email",
	google: "Google",
	email_google: "Email + Google"
};
function Row({ label, value, mono }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "mu-row",
		children: [/* @__PURE__ */ jsx("div", {
			className: "mu-row-label",
			children: label
		}), /* @__PURE__ */ jsx("div", {
			className: `mu-row-value${value ? "" : " mu-row-value--empty"}${mono && value ? " mu-mono" : ""}`,
			children: value || NOT_PROVIDED
		})]
	});
}
function Section({ title, className = "", children }) {
	return /* @__PURE__ */ jsxs("section", {
		className: `mu-section ${className}`,
		children: [/* @__PURE__ */ jsx("div", {
			className: "mu-section-title",
			children: /* @__PURE__ */ jsx("span", { children: title })
		}), children]
	});
}
function ProfileSkeleton() {
	return /* @__PURE__ */ jsxs("div", {
		className: "mu-page",
		"aria-busy": "true",
		children: [/* @__PURE__ */ jsx("div", { className: "mu-skeleton mu-skeleton--hero" }), /* @__PURE__ */ jsxs("div", {
			className: "mu-grid",
			children: [/* @__PURE__ */ jsx("div", { className: "mu-skeleton mu-skeleton--card" }), /* @__PURE__ */ jsx("div", { className: "mu-skeleton mu-skeleton--card" })]
		})]
	});
}
function ProfileMessage({ title, text, onRetry }) {
	return /* @__PURE__ */ jsx("div", {
		className: "mu-page",
		children: /* @__PURE__ */ jsxs("div", {
			className: "mu-page-message",
			children: [
				/* @__PURE__ */ jsx("h3", { children: title }),
				/* @__PURE__ */ jsx("p", { children: text }),
				onRetry && /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "mu-load-more",
					onClick: onRetry,
					children: "Retry"
				})
			]
		})
	});
}
function UserProfile({ id }) {
	const confirm = useConfirm();
	const location = useLocation();
	const navigate = useNavigate();
	const listSearch = location.state?.from || "";
	const [load, setLoad] = useState({
		status: "loading",
		user: null
	});
	const [loadAttempt, setLoadAttempt] = useState(0);
	const [toast, setToast] = useState(null);
	useEffect(() => {
		let cancelled = false;
		api.get(`/api/admin/users/${id}`).then((res) => {
			if (cancelled) return;
			if (res.data?.role !== "user") setLoad({
				status: "notfound",
				user: null
			});
			else setLoad({
				status: "ready",
				user: res.data
			});
		}).catch((err) => {
			if (cancelled) return;
			console.error("user profile load failed:", err);
			setLoad({
				status: err?.response?.status === 404 ? "notfound" : "error",
				user: null
			});
		});
		return () => {
			cancelled = true;
		};
	}, [id, loadAttempt]);
	const showToast = (message, ok = true) => {
		setToast({
			msg: message,
			ok
		});
		setTimeout(() => setToast(null), 4e3);
	};
	if (load.status === "loading") return /* @__PURE__ */ jsx(ProfileSkeleton, {});
	if (load.status === "notfound") return /* @__PURE__ */ jsx(ProfileMessage, {
		title: "User not found",
		text: "This account doesn't exist or was deleted."
	});
	if (load.status === "error") return /* @__PURE__ */ jsx(ProfileMessage, {
		title: "Couldn't load this user",
		text: "Something went wrong while loading the profile.",
		onRetry: () => {
			setLoad({
				status: "loading",
				user: null
			});
			setLoadAttempt((n) => n + 1);
		}
	});
	const user = load.user;
	const hasPendingDeletion = user.deletionRequestStatus === "pending";
	const patientId = formatPatientId(user.patientId);
	const initials = user.name ? user.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase() : "U";
	const backToListWithToast = (message) => navigate({
		pathname: LIST_PATH,
		search: listSearch
	}, { state: {
		toast: message,
		restoreScroll: true
	} });
	const handleDelete = async () => {
		const result = await deleteUserAccount(user._id, user.name, confirm);
		if (!result.done) return;
		if (result.ok) backToListWithToast(result.message);
		else showToast(result.message, false);
	};
	const handleApprove = async () => {
		const result = await approveUserDeletion(user._id, user.name, confirm);
		if (!result.done) return;
		if (result.ok) backToListWithToast(result.message);
		else showToast(result.message, false);
	};
	const handleReject = async () => {
		const result = await rejectUserDeletion(user._id, user.name, confirm);
		if (!result.done) return;
		if (result.ok) setLoad((prev) => ({
			...prev,
			user: mergeUpdatedUser(prev.user, result.user)
		}));
		showToast(result.message, result.ok);
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "mu-page",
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
				className: "mu-hero",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "mu-avatar",
						children: initials
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "mu-hero-info",
						children: [
							/* @__PURE__ */ jsx("div", {
								className: "mu-hero-name",
								children: user.name || NOT_PROVIDED
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "mu-hero-sub",
								children: ["User ID - ", patientId || NOT_PROVIDED]
							}),
							hasPendingDeletion && /* @__PURE__ */ jsxs("div", {
								className: "mu-hero-notice",
								children: [
									"Deletion requested",
									user.deletionRequestedAt ? ` on ${formatDate(user.deletionRequestedAt)}` : "",
									user.deletionReason ? ` — “${user.deletionReason}”` : ""
								]
							})
						]
					}),
					/* @__PURE__ */ jsx("div", {
						className: "mu-hero-actions",
						children: hasPendingDeletion ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("button", {
							className: "adp-btn adp-btn--reject",
							onClick: handleReject,
							children: "Reject Deletion"
						}), /* @__PURE__ */ jsx("button", {
							className: "adp-btn adp-btn--approve",
							onClick: handleApprove,
							children: "Approve Deletion"
						})] }) : /* @__PURE__ */ jsx("button", {
							className: "adp-btn adp-btn--reject",
							onClick: handleDelete,
							children: "Delete User"
						})
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mu-grid mu-grid--profile",
				children: [/* @__PURE__ */ jsxs(Section, {
					title: "Personal Information",
					className: "mu-area-personal",
					children: [
						/* @__PURE__ */ jsx(Row, {
							label: "Email ID",
							value: user.email
						}),
						/* @__PURE__ */ jsx(Row, {
							label: "Phone No.",
							value: user.mobile
						}),
						/* @__PURE__ */ jsx(Row, {
							label: "DOB",
							value: user.dob
						}),
						/* @__PURE__ */ jsx(Row, {
							label: "Gender",
							value: user.gender
						}),
						/* @__PURE__ */ jsx(Row, {
							label: "State",
							value: user.state
						}),
						/* @__PURE__ */ jsx(Row, {
							label: "Country",
							value: getCountryName(user.country)
						}),
						/* @__PURE__ */ jsx(Row, {
							label: "IP",
							value: user.registrationIp,
							mono: true
						})
					]
				}), /* @__PURE__ */ jsxs("div", {
					className: "mu-col-right",
					children: [/* @__PURE__ */ jsx(Section, {
						title: "Consultations Info",
						className: "mu-area-consults",
						children: /* @__PURE__ */ jsx(UserConsultationList, { userId: user._id })
					}), /* @__PURE__ */ jsxs(Section, {
						title: "A/C Information",
						className: "mu-area-account",
						children: [
							/* @__PURE__ */ jsx(Row, {
								label: "Sign up with",
								value: SIGNUP_METHOD_LABELS[user.signupMethod] || "Unknown"
							}),
							/* @__PURE__ */ jsx(Row, {
								label: "Registered via",
								value: formatRegisteredVia(user)
							}),
							/* @__PURE__ */ jsx(Row, {
								label: "Registered on",
								value: formatRegistered(user) || "—"
							})
						]
					})]
				})]
			})
		]
	});
}
function AdminUserProfile() {
	const { id } = useParams();
	return /* @__PURE__ */ jsx(UserProfile, { id }, id);
}
//#endregion
export { AdminUserProfile as default };
