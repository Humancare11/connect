import { m as describeBlobError, t as api } from "./api-Hy3yifFV.js";
import { O as useAdmin } from "../entry-server.js";
/* empty css                        */
import { n as useDoctorFilters, t as DoctorFilters } from "./DoctorFilters-C9GDfZDZ.js";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { Country } from "country-state-city";
//#region src/pages/admin/ManageDoctors.jsx
var STEP_LABELS = [
	"Identity",
	"Professional",
	"Availability",
	"Payout",
	"Submitted"
];
function getCountryName(isoCode) {
	if (!isoCode) return "";
	return Country.getCountryByCode(isoCode)?.name || isoCode;
}
var STATUS_META = {
	pending: {
		label: "Pending",
		bg: "#fef3c7",
		color: "#92400e"
	},
	approved: {
		label: "Approved",
		bg: "#dcfce7",
		color: "#166534"
	},
	rejected: {
		label: "Rejected",
		bg: "#fee2e2",
		color: "#991b1b"
	}
};
var REQUEST_META = {
	none: {
		label: "No Active Request",
		bg: "#f8fafc",
		color: "#64748b"
	},
	new_enrollment: {
		label: "New Enrollment",
		bg: "#eff6ff",
		color: "#1d4ed8"
	},
	profile_update: {
		label: "Profile Update Request",
		bg: "#fef3c7",
		color: "#92400e"
	},
	profile_delete: {
		label: "Profile Delete Request",
		bg: "#fee2e2",
		color: "#991b1b"
	}
};
function inferProgress(enrollment) {
	if (!enrollment) return {
		completedSteps: 0,
		currentStep: 1
	};
	if (enrollment.formCompleted) return {
		completedSteps: 5,
		currentStep: 5
	};
	const hasStep4 = !!(enrollment.accountNumber || enrollment.paypalId || enrollment.payoutEmail);
	const hasStep3 = !!(enrollment.timezone || enrollment.availability && Object.keys(enrollment.availability || {}).length > 0);
	const hasStep2 = !!(enrollment.specialization || enrollment.qualification);
	const hasStep1 = !!(enrollment.firstName || enrollment.phoneNumber);
	if (hasStep4) return {
		completedSteps: 4,
		currentStep: 5
	};
	if (hasStep3) return {
		completedSteps: 3,
		currentStep: 4
	};
	if (hasStep2) return {
		completedSteps: 2,
		currentStep: 3
	};
	if (hasStep1) return {
		completedSteps: 1,
		currentStep: 2
	};
	return {
		completedSteps: 0,
		currentStep: 1
	};
}
function deriveStatus(enrollment) {
	if (enrollment?.approvalStatus === "approved") return "approved";
	if (enrollment?.approvalStatus === "rejected") return "rejected";
	return "pending";
}
function normalizeStatus(status, enrollment) {
	const normalized = String(status || "").trim().toLowerCase();
	if (normalized === "approved") return "approved";
	if (normalized === "rejected") return "rejected";
	if (normalized === "pending") return "pending";
	return deriveStatus(enrollment);
}
function getProgress(enrollment) {
	const isApproved = enrollment?.approvalStatus === "approved";
	const fallback = inferProgress(enrollment);
	const completedSteps = isApproved ? 5 : Number.isFinite(Number(enrollment?.completedSteps)) ? Number(enrollment.completedSteps) : fallback.completedSteps;
	const currentStep = isApproved ? 5 : Number.isFinite(Number(enrollment?.currentStep)) ? Number(enrollment.currentStep) : fallback.currentStep;
	const status = normalizeStatus(enrollment?.applicationStatus, enrollment);
	const safeCompleted = Math.max(0, Math.min(5, completedSteps));
	const safeCurrent = Math.max(1, Math.min(5, currentStep));
	return {
		completedSteps: safeCompleted,
		currentStep: safeCurrent,
		currentStepLabel: enrollment?.currentStepLabel || STEP_LABELS[Math.max(0, Math.min(4, safeCurrent - 1))],
		status
	};
}
function getRequestType(enrollment) {
	if (enrollment?.profileDeleteRequestStatus === "pending") return "profile_delete";
	if (enrollment?.pendingRequestType === "profile_delete") return "profile_delete";
	if (enrollment?.pendingRequestType === "profile_update") return "profile_update";
	if (enrollment?.pendingRequestType === "new_enrollment") return "new_enrollment";
	return "none";
}
function ProgressCell({ progress }) {
	const color = progress.status === "approved" ? "#0c8b7a" : progress.status === "rejected" ? "#ef4444" : "#f59e0b";
	return /* @__PURE__ */ jsxs("div", {
		style: { minWidth: 120 },
		children: [/* @__PURE__ */ jsx("div", {
			style: {
				display: "flex",
				gap: 3,
				alignItems: "center",
				marginBottom: 4
			},
			children: STEP_LABELS.map((label, idx) => {
				const stepNo = idx + 1;
				const done = stepNo <= progress.completedSteps;
				const active = stepNo === progress.currentStep && !done;
				return /* @__PURE__ */ jsx("div", {
					title: `Step ${stepNo}: ${label}`,
					style: {
						flex: 1,
						height: 6,
						borderRadius: 4,
						background: done ? color : active ? "#fbbf24" : "#e2e8f0",
						transition: "all 0.3s ease"
					}
				}, label);
			})
		}), /* @__PURE__ */ jsxs("div", {
			style: {
				display: "flex",
				justifyContent: "space-between",
				alignItems: "center"
			},
			children: [/* @__PURE__ */ jsxs("span", {
				style: {
					fontSize: 10,
					fontWeight: 700,
					color: "#64748b"
				},
				children: [progress.completedSteps, "/5 COMPLETED"]
			}), progress.status === "pending" && /* @__PURE__ */ jsxs("span", {
				style: {
					fontSize: 9,
					color: "#94a3b8",
					fontWeight: 600
				},
				children: ["@", progress.currentStepLabel]
			})]
		})]
	});
}
var EXPORT_OPTIONS = [
	{
		label: "All Doctors",
		type: "all",
		fields: "full"
	},
	{
		label: "Active Doctors → Full Data",
		type: "active",
		fields: "full"
	},
	{
		label: "Active Doctors → Basic (Name, Number, Email, Country, State, Specialization)",
		type: "active",
		fields: "basic"
	}
];
function DownloadDoctorsMenu({ onError }) {
	const [open, setOpen] = useState(false);
	const [busy, setBusy] = useState(false);
	const download = async ({ type, fields }) => {
		setOpen(false);
		setBusy(true);
		try {
			const res = await api.get("/api/admin/doctors/export", {
				params: {
					type,
					fields
				},
				responseType: "blob",
				skipUrlNormalize: true
			});
			const disposition = res.headers?.["content-disposition"] || "";
			const name = /filename="([^"]+)"/.exec(disposition)?.[1] || `doctors_${type}_${fields}.xlsx`;
			const url = URL.createObjectURL(res.data);
			const a = document.createElement("a");
			a.href = url;
			a.download = name;
			document.body.appendChild(a);
			a.click();
			a.remove();
			URL.revokeObjectURL(url);
		} catch (err) {
			onError(await describeBlobError(err));
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		style: {
			position: "relative",
			display: "inline-block",
			marginLeft: "auto"
		},
		children: [/* @__PURE__ */ jsx("button", {
			className: "adp-btn adp-btn--view",
			onClick: () => setOpen((v) => !v),
			disabled: busy,
			"aria-haspopup": "menu",
			"aria-expanded": open,
			children: busy ? "Preparing download..." : "Download Doctors ▾"
		}), open && /* @__PURE__ */ jsx("div", {
			role: "menu",
			style: {
				position: "absolute",
				right: 0,
				top: "calc(100% + 6px)",
				zIndex: 20,
				width: "min(320px, calc(100vw - 32px))",
				background: "#fff",
				border: "1px solid #e2e8f0",
				borderRadius: 10,
				boxShadow: "0 8px 24px rgba(15,23,42,.12)",
				padding: 6
			},
			children: EXPORT_OPTIONS.map((opt) => /* @__PURE__ */ jsx("button", {
				role: "menuitem",
				onClick: () => download(opt),
				style: {
					display: "block",
					width: "100%",
					textAlign: "left",
					padding: "9px 12px",
					background: "none",
					border: "none",
					borderRadius: 6,
					cursor: "pointer",
					fontSize: 13,
					color: "#0f172a"
				},
				onMouseEnter: (e) => {
					e.currentTarget.style.background = "#f1f5f9";
				},
				onMouseLeave: (e) => {
					e.currentTarget.style.background = "none";
				},
				children: opt.label
			}, opt.label))
		})]
	});
}
function ManageDoctors() {
	const { admin } = useAdmin();
	const [enrollments, setEnrollments] = useState([]);
	const [loading, setLoading] = useState(true);
	const [search, setSearch] = useState("");
	const [filter, setFilter] = useState("pending");
	const [toast, setToast] = useState(null);
	const doctorFilters = useDoctorFilters(enrollments);
	const { applyFilters } = doctorFilters;
	const fetchDoctors = useCallback(async (silent = false) => {
		if (!silent) setLoading(true);
		try {
			const res = await api.get("/api/admin/doctors");
			setEnrollments(Array.isArray(res.data) ? res.data : []);
		} catch {
			if (!silent) setEnrollments([]);
		} finally {
			if (!silent) setLoading(false);
		}
	}, []);
	useEffect(() => {
		fetchDoctors();
		const id = setInterval(() => fetchDoctors(true), 1e4);
		return () => clearInterval(id);
	}, [fetchDoctors]);
	const showToast = (msg, ok = true) => {
		setToast({
			msg,
			ok
		});
		setTimeout(() => setToast(null), 4e3);
	};
	const upsertEnrollment = (enrollment) => {
		if (!enrollment) return;
		setEnrollments((prev) => prev.map((row) => row._id === enrollment._id ? enrollment : row));
	};
	const approveDoctor = async (id) => {
		try {
			upsertEnrollment((await api.put(`/api/admin/doctors/${id}/approve`, {})).data?.enrollment);
			showToast("Doctor approved successfully.");
		} catch (err) {
			showToast(err?.response?.data?.msg || "Approve action failed.", false);
		}
	};
	const rejectDoctor = async (id) => {
		try {
			upsertEnrollment((await api.put(`/api/admin/doctors/${id}/reject`, {})).data?.enrollment);
			showToast("Doctor rejected successfully.");
		} catch (err) {
			showToast(err?.response?.data?.msg || "Reject action failed.", false);
		}
	};
	const approveDeleteRequest = async (id) => {
		try {
			await api.put(`/api/admin/doctors/${id}/delete/approve`, {});
			setEnrollments((prev) => prev.filter((row) => row._id !== id));
			showToast("Doctor profile deletion approved.");
		} catch (err) {
			showToast(err?.response?.data?.msg || "Delete approval failed.", false);
		}
	};
	const rejectDeleteRequest = async (id) => {
		try {
			upsertEnrollment((await api.put(`/api/admin/doctors/${id}/delete/reject`, {})).data?.enrollment);
			showToast("Delete request rejected.");
		} catch (err) {
			showToast(err?.response?.data?.msg || "Delete rejection failed.", false);
		}
	};
	const counts = useMemo(() => {
		const statusOf = (row) => getProgress(row).status;
		return {
			all: enrollments.length,
			pending: enrollments.filter((row) => statusOf(row) === "pending").length,
			approved: enrollments.filter((row) => row.approvalStatus === "approved").length,
			rejected: enrollments.filter((row) => row.approvalStatus === "rejected").length,
			update_requests: enrollments.filter((row) => getRequestType(row) === "profile_update").length,
			delete_requests: enrollments.filter((row) => getRequestType(row) === "profile_delete").length
		};
	}, [enrollments]);
	const displayed = useMemo(() => {
		const q = search.trim().toLowerCase();
		return applyFilters(enrollments).filter((row) => {
			const name = `${row.firstName || ""} ${row.surname || ""}`.trim() || row.doctorId?.name || "";
			const email = row.email || row.doctorId?.email || "";
			const doctorNumericId = String(row.doctorId?.doctorId || "");
			if (!(!q || name.toLowerCase().includes(q) || email.toLowerCase().includes(q) || doctorNumericId === q)) return false;
			const status = getProgress(row).status;
			const requestType = getRequestType(row);
			if (filter === "pending") return status === "pending";
			if (filter === "approved") return row.approvalStatus === "approved";
			if (filter === "rejected") return row.approvalStatus === "rejected";
			if (filter === "update_requests") return requestType === "profile_update";
			if (filter === "delete_requests") return requestType === "profile_delete";
			return true;
		});
	}, [
		enrollments,
		filter,
		search,
		applyFilters
	]);
	return /* @__PURE__ */ jsxs("div", {
		className: "adp-doctors-page",
		children: [
			toast && /* @__PURE__ */ jsxs("div", {
				className: `adp-toast ${toast.ok ? "adp-toast--ok" : "adp-toast--err"}`,
				children: [
					/* @__PURE__ */ jsx("span", { children: toast.ok ? "OK" : "!" }),
					" ",
					toast.msg
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "adp-header",
				style: {
					display: "flex",
					justifyContent: "space-between",
					alignItems: "flex-start",
					gap: 12,
					flexWrap: "wrap"
				},
				children: [/* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("span", {
						className: "adp-eyebrow",
						children: "Admin Panel"
					}),
					/* @__PURE__ */ jsx("h1", {
						className: "adp-title",
						children: "Manage Doctors"
					}),
					/* @__PURE__ */ jsx("p", {
						className: "adp-sub",
						children: "Monitor registration progress, review update or delete requests, and control doctor onboarding."
					})
				] }), admin?.role === "superadmin" && /* @__PURE__ */ jsx(DownloadDoctorsMenu, { onError: (m) => showToast(m, false) })]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "adp-card",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "adp-card-header",
						children: [/* @__PURE__ */ jsx("div", {
							className: "adp-tabs adp-tabs--grid",
							children: [
								{
									key: "pending",
									label: "Pending",
									count: counts.pending
								},
								{
									key: "approved",
									label: "Approved",
									count: counts.approved
								},
								{
									key: "rejected",
									label: "Rejected",
									count: counts.rejected
								},
								{
									key: "update_requests",
									label: "Update Requests",
									count: counts.update_requests
								},
								{
									key: "delete_requests",
									label: "Delete Requests",
									count: counts.delete_requests
								},
								{
									key: "all",
									label: "All",
									count: counts.all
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
								placeholder: "Search by name, email or Doctor ID...",
								value: search,
								onChange: (e) => setSearch(e.target.value)
							})]
						})]
					}),
					/* @__PURE__ */ jsx(DoctorFilters, { ...doctorFilters }),
					loading ? /* @__PURE__ */ jsxs("div", {
						className: "adp-loading",
						children: [/* @__PURE__ */ jsx("div", { className: "adp-spinner" }), /* @__PURE__ */ jsx("p", { children: "Loading doctors..." })]
					}) : displayed.length === 0 ? /* @__PURE__ */ jsxs("div", {
						className: "adp-empty",
						children: [
							/* @__PURE__ */ jsx("div", {
								className: "adp-empty-icon",
								children: "D"
							}),
							/* @__PURE__ */ jsx("h3", { children: "No doctors found" }),
							/* @__PURE__ */ jsx("p", { children: "No doctor records match your filter." })
						]
					}) : /* @__PURE__ */ jsx("div", {
						className: "adp-table-wrap",
						children: /* @__PURE__ */ jsxs("table", {
							className: "adp-table",
							children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
								/* @__PURE__ */ jsx("th", { children: "Sr No" }),
								/* @__PURE__ */ jsx("th", { children: "Doctor ID" }),
								/* @__PURE__ */ jsx("th", { children: "Doctor" }),
								/* @__PURE__ */ jsx("th", { children: "Country" }),
								/* @__PURE__ */ jsx("th", { children: "Phone NO" }),
								/* @__PURE__ */ jsx("th", { children: "Request Type" }),
								/* @__PURE__ */ jsx("th", { children: "Specialization" }),
								/* @__PURE__ */ jsx("th", { children: "Progress" }),
								/* @__PURE__ */ jsx("th", { children: "Status" }),
								/* @__PURE__ */ jsx("th", { children: "Actions" })
							] }) }), /* @__PURE__ */ jsx("tbody", { children: displayed.map((row, idx) => {
								const progress = getProgress(row);
								const statusMeta = STATUS_META[progress.status] || STATUS_META.pending;
								const requestType = getRequestType(row);
								const requestMeta = REQUEST_META[requestType] || REQUEST_META.none;
								const name = `${row.firstName || ""} ${row.surname || ""}`.trim() || row.doctorId?.name || "-";
								const email = row.email || row.doctorId?.email || "-";
								const hasPendingProfileUpdate = requestType === "profile_update" && (row.profileUpdateRequestStatus || "pending") === "pending";
								const canApprove = hasPendingProfileUpdate || row.approvalStatus !== "approved" && (progress.completedSteps >= 4 || row.approvalStatus === "rejected");
								return /* @__PURE__ */ jsxs("tr", { children: [
									/* @__PURE__ */ jsx("td", { children: idx + 1 }),
									/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("span", {
										style: {
											fontWeight: 700,
											fontSize: 13,
											color: "#223a5e",
											background: "#eff6ff",
											padding: "3px 10px",
											borderRadius: 8,
											letterSpacing: 1,
											border: "1px solid #bfdbfe"
										},
										children: row.doctorId?.doctorId || "-"
									}) }),
									/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsxs("div", {
										style: {
											display: "flex",
											alignItems: "center",
											gap: 10
										},
										children: [/* @__PURE__ */ jsx("div", {
											className: "adp-avatar",
											children: name[0]?.toUpperCase() || "D"
										}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
											style: {
												fontWeight: 600,
												color: "#0f172a"
											},
											children: name
										}), /* @__PURE__ */ jsx("div", {
											style: {
												fontSize: 12,
												color: "#94a3b8"
											},
											children: email
										})] })]
									}) }),
									/* @__PURE__ */ jsx("td", { children: getCountryName(row.country) || /* @__PURE__ */ jsx("span", {
										style: { color: "#94a3b8" },
										children: "-"
									}) }),
									/* @__PURE__ */ jsx("td", { children: row.phoneNumber ? `${row.countryCode ? row.countryCode + " " : ""}${row.phoneNumber}` : /* @__PURE__ */ jsx("span", {
										style: { color: "#94a3b8" },
										children: "-"
									}) }),
									/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("span", {
										style: {
											background: requestMeta.bg,
											color: requestMeta.color,
											padding: "3px 10px",
											borderRadius: 50,
											fontSize: 11,
											fontWeight: 700
										},
										children: requestMeta.label
									}) }),
									/* @__PURE__ */ jsx("td", { children: row.specialization || /* @__PURE__ */ jsx("span", {
										style: { color: "#94a3b8" },
										children: "-"
									}) }),
									/* @__PURE__ */ jsx("td", {
										className: "adp-span",
										children: /* @__PURE__ */ jsx(ProgressCell, { progress })
									}),
									/* @__PURE__ */ jsx("td", {
										className: "adp-end",
										children: /* @__PURE__ */ jsx("span", {
											style: {
												background: statusMeta.bg,
												color: statusMeta.color,
												padding: "3px 10px",
												borderRadius: 50,
												fontSize: 11,
												fontWeight: 700
											},
											children: statusMeta.label
										})
									}),
									/* @__PURE__ */ jsx("td", {
										className: "adp-span",
										children: /* @__PURE__ */ jsxs("div", {
											style: {
												display: "flex",
												gap: 6,
												flexWrap: "wrap"
											},
											children: [/* @__PURE__ */ jsx("a", {
												className: "adp-btn adp-btn--view",
												href: `/admin-dashboard/doctor-profile/${row._id}`,
												target: "_blank",
												rel: "noopener noreferrer",
												children: "View Profile"
											}), requestType === "profile_delete" ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("button", {
												className: "adp-btn adp-btn--approve",
												onClick: () => approveDeleteRequest(row._id),
												children: "Approve Delete"
											}), /* @__PURE__ */ jsx("button", {
												className: "adp-btn adp-btn--reject",
												onClick: () => rejectDeleteRequest(row._id),
												children: "Reject Delete"
											})] }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [canApprove && /* @__PURE__ */ jsx("button", {
												className: "adp-btn adp-btn--approve",
												onClick: () => approveDoctor(row._id),
												children: "Approve"
											}), (row.approvalStatus !== "rejected" || hasPendingProfileUpdate) && /* @__PURE__ */ jsx("button", {
												className: "adp-btn adp-btn--reject",
												onClick: () => rejectDoctor(row._id),
												children: "Reject"
											})] })]
										})
									})
								] }, row._id);
							}) })]
						})
					})
				]
			})
		]
	});
}
//#endregion
export { ManageDoctors as default };
