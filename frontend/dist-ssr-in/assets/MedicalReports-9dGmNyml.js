import { t as api } from "./api-Hy3yifFV.js";
import { f as useConfirm, p as useToast } from "../entry-server.js";
import { useCallback, useEffect, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { FileText } from "lucide-react";
//#region src/pages/admin/MedicalReports.jsx
var DEFAULT_DOCTOR = "Issued by Humancare";
var SECTIONS = [
	["chiefComplaint", "Chief complaint"],
	["examination", "Clinical findings"],
	["diagnosis", "Diagnosis"],
	["treatment", "Plan / disposition / treatment (one item per line)"]
];
var PATIENT_FIELDS = [[
	"patientContact",
	"Contact number",
	"Optional"
], [
	"patientLocation",
	"Patient location",
	"Optional"
]];
var REQUEST_TYPES = [
	"In-Clinic Consultation",
	"Video Consultation",
	"Home Visit",
	"Teleconsultation"
];
var today = () => (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
var formatDate = (value) => {
	if (!value) return "—";
	const d = new Date(value);
	return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-GB", {
		day: "2-digit",
		month: "short",
		year: "numeric"
	});
};
var emptyForm = () => ({
	title: "",
	reportDate: today(),
	doctorName: "",
	requestType: "",
	patientName: "",
	patientDob: "",
	...Object.fromEntries(SECTIONS.map(([key]) => [key, ""])),
	...Object.fromEntries(PATIENT_FIELDS.map(([key]) => [key, ""]))
});
function MedicalReports() {
	const toast = useToast();
	const confirm = useConfirm();
	const [tab, setTab] = useState("issue");
	const [form, setForm] = useState(emptyForm);
	const [submitting, setSubmitting] = useState(false);
	const [error, setError] = useState("");
	const set = (key, value) => setForm((f) => ({
		...f,
		[key]: value
	}));
	const [reports, setReports] = useState([]);
	const [total, setTotal] = useState(0);
	const [page, setPage] = useState(1);
	const [totalPages, setTotalPages] = useState(1);
	const [search, setSearch] = useState("");
	const [includeDeleted, setIncludeDeleted] = useState(false);
	const [listLoading, setListLoading] = useState(false);
	const [busyId, setBusyId] = useState("");
	const loadReports = useCallback(async () => {
		setListLoading(true);
		try {
			const res = await api.get("/api/admin/medical-reports", { params: {
				page,
				limit: 15,
				q: search || void 0,
				includeDeleted: includeDeleted ? 1 : void 0
			} });
			setReports(res.data.reports);
			setTotal(res.data.total);
			setTotalPages(res.data.totalPages);
		} catch (err) {
			toast.error(err.response?.data?.msg || "Failed to load medical reports.");
		} finally {
			setListLoading(false);
		}
	}, [
		page,
		search,
		includeDeleted,
		toast
	]);
	useEffect(() => {
		if (tab !== "history") return void 0;
		const timer = setTimeout(loadReports, 250);
		return () => clearTimeout(timer);
	}, [tab, loadReports]);
	const submit = async (event) => {
		event.preventDefault();
		setError("");
		if (!form.patientName.trim()) return setError("Enter the patient's name.");
		if (!form.title.trim()) return setError("Enter a report title.");
		if (!form.reportDate) return setError("Choose the report date.");
		if (!SECTIONS.some(([key]) => form[key].trim())) return setError("Fill in at least one section of the report.");
		if (!await confirm({
			title: "Issue medical report?",
			message: `This report will be issued for ${form.patientName.trim()}. It is not linked to a patient account, so no notification is sent. Reports cannot be edited afterwards.`,
			confirmText: "Issue Report"
		})) return;
		const fields = {
			reportType: "generated",
			patientName: form.patientName.trim(),
			patientDob: form.patientDob,
			title: form.title.trim(),
			reportDate: form.reportDate,
			doctorName: form.doctorName.trim(),
			requestType: form.requestType,
			...Object.fromEntries(SECTIONS.map(([key]) => [key, form[key]])),
			...Object.fromEntries(PATIENT_FIELDS.map(([key]) => [key, form[key]]))
		};
		setSubmitting(true);
		try {
			const res = await api.post("/api/admin/medical-reports", fields);
			toast.success(`Report ${res.data.report.reportNumber} issued for ${fields.patientName}.`);
			setForm(emptyForm());
			setTab("history");
			setPage(1);
		} catch (err) {
			setError(err.response?.data?.msg || "Failed to issue the report. Please try again.");
		} finally {
			setSubmitting(false);
		}
	};
	const download = async (report) => {
		setBusyId(report._id);
		try {
			const res = await api.get(`/api/admin/medical-reports/${report._id}/download`);
			if (res.data?.url) window.open(res.data.url, "_blank", "noopener,noreferrer");
		} catch (err) {
			toast.error(err.response?.data?.msg || "Failed to generate download link.");
		} finally {
			setBusyId("");
		}
	};
	const remove = async (report) => {
		if (!await confirm({
			title: "Delete report?",
			message: `${report.reportNumber} will be hidden from ${report.patient?.linked === false ? "this list" : `${report.patient?.name || "the patient"} and from this list`}. The record is kept for audit.`,
			confirmText: "Delete"
		})) return;
		setBusyId(report._id);
		try {
			await api.delete(`/api/admin/medical-reports/${report._id}`);
			toast.success(`Report ${report.reportNumber} deleted.`);
			loadReports();
		} catch (err) {
			toast.error(err.response?.data?.msg || "Failed to delete the report.");
		} finally {
			setBusyId("");
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "mrp-page",
		children: [
			/* @__PURE__ */ jsxs("header", {
				className: "mrp-header",
				children: [/* @__PURE__ */ jsx(FileText, {
					size: 22,
					"aria-hidden": "true"
				}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h1", {
					className: "mrp-title",
					children: "Medical Report"
				}), /* @__PURE__ */ jsx("p", {
					className: "mrp-sub",
					children: "Issue a medical report by typing in the patient's details. The PDF is stored here; it is not added to any patient account."
				})] })]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "mrp-tabs",
				role: "tablist",
				children: [["issue", "Issue report"], ["history", "Issued reports"]].map(([key, label]) => /* @__PURE__ */ jsx("button", {
					type: "button",
					role: "tab",
					"aria-selected": tab === key,
					className: `mrp-tab${tab === key ? " is-active" : ""}`,
					onClick: () => setTab(key),
					children: label
				}, key))
			}),
			tab === "issue" && /* @__PURE__ */ jsxs("form", {
				className: "mrp-card",
				onSubmit: submit,
				noValidate: true,
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "mrp-row",
						children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("label", {
							className: "mrp-label",
							htmlFor: "mrp-title",
							children: "Report title"
						}), /* @__PURE__ */ jsx("input", {
							id: "mrp-title",
							className: "mrp-input",
							maxLength: 150,
							value: form.title,
							onChange: (e) => set("title", e.target.value),
							placeholder: "e.g. Annual health check-up"
						})] }), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("label", {
							className: "mrp-label",
							htmlFor: "mrp-date",
							children: "Date of service"
						}), /* @__PURE__ */ jsx("input", {
							id: "mrp-date",
							className: "mrp-input",
							type: "date",
							value: form.reportDate,
							onChange: (e) => set("reportDate", e.target.value)
						})] })]
					}),
					/* @__PURE__ */ jsx("label", {
						className: "mrp-label",
						htmlFor: "mrp-doctor",
						children: "Assigned / attending doctor (optional)"
					}),
					/* @__PURE__ */ jsx("input", {
						id: "mrp-doctor",
						className: "mrp-input",
						maxLength: 120,
						value: form.doctorName,
						onChange: (e) => set("doctorName", e.target.value),
						placeholder: DEFAULT_DOCTOR
					}),
					/* @__PURE__ */ jsx("label", {
						className: "mrp-label",
						htmlFor: "mrp-requestType",
						children: "Request type"
					}),
					/* @__PURE__ */ jsx("input", {
						id: "mrp-requestType",
						className: "mrp-input",
						maxLength: 200,
						value: form.requestType,
						onChange: (e) => set("requestType", e.target.value),
						placeholder: "e.g. In-Clinic Consultation",
						list: "mrp-request-types"
					}),
					/* @__PURE__ */ jsx("datalist", {
						id: "mrp-request-types",
						children: REQUEST_TYPES.map((type) => /* @__PURE__ */ jsx("option", { value: type }, type))
					}),
					/* @__PURE__ */ jsxs("fieldset", {
						className: "mrp-sections",
						children: [
							/* @__PURE__ */ jsx("legend", {
								className: "mrp-label",
								children: "Patient details"
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "mrp-row",
								children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("label", {
									className: "mrp-sublabel",
									htmlFor: "mrp-patientName",
									children: "Patient name"
								}), /* @__PURE__ */ jsx("input", {
									id: "mrp-patientName",
									className: "mrp-input",
									maxLength: 120,
									value: form.patientName,
									onChange: (e) => set("patientName", e.target.value),
									required: true
								})] }), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("label", {
									className: "mrp-sublabel",
									htmlFor: "mrp-patientDob",
									children: "Date of birth (optional)"
								}), /* @__PURE__ */ jsx("input", {
									id: "mrp-patientDob",
									className: "mrp-input",
									type: "date",
									max: today(),
									value: form.patientDob,
									onChange: (e) => set("patientDob", e.target.value)
								})] })]
							}),
							PATIENT_FIELDS.map(([key, label, placeholder]) => /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("label", {
								className: "mrp-sublabel",
								htmlFor: `mrp-${key}`,
								children: label
							}), /* @__PURE__ */ jsx("input", {
								id: `mrp-${key}`,
								className: "mrp-input",
								maxLength: 200,
								value: form[key],
								onChange: (e) => set(key, e.target.value),
								placeholder
							})] }, key))
						]
					}),
					/* @__PURE__ */ jsxs("fieldset", {
						className: "mrp-sections",
						children: [
							/* @__PURE__ */ jsx("legend", {
								className: "mrp-label",
								children: "Report content"
							}),
							SECTIONS.map(([key, label]) => /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("label", {
								className: "mrp-sublabel",
								htmlFor: `mrp-${key}`,
								children: label
							}), /* @__PURE__ */ jsx("textarea", {
								id: `mrp-${key}`,
								className: "mrp-input mrp-textarea",
								rows: 3,
								maxLength: 5e3,
								value: form[key],
								onChange: (e) => set(key, e.target.value)
							})] }, key)),
							/* @__PURE__ */ jsx("p", {
								className: "mrp-muted",
								children: "Please use English. Hindi/Devanagari text is not supported in the PDF."
							})
						]
					}),
					error && /* @__PURE__ */ jsx("div", {
						className: "mrp-error",
						role: "alert",
						children: error
					}),
					/* @__PURE__ */ jsx("button", {
						type: "submit",
						className: "mrp-btn mrp-btn--primary",
						disabled: submitting,
						children: submitting ? "Issuing…" : "Issue report"
					})
				]
			}),
			tab === "history" && /* @__PURE__ */ jsxs("div", {
				className: "mrp-card",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "mrp-filters",
						children: [/* @__PURE__ */ jsx("input", {
							className: "mrp-input",
							type: "search",
							placeholder: "Search report no., title, patient…",
							value: search,
							onChange: (e) => {
								setSearch(e.target.value);
								setPage(1);
							},
							"aria-label": "Search reports"
						}), /* @__PURE__ */ jsxs("label", {
							className: "mrp-check",
							children: [/* @__PURE__ */ jsx("input", {
								type: "checkbox",
								checked: includeDeleted,
								onChange: (e) => {
									setIncludeDeleted(e.target.checked);
									setPage(1);
								}
							}), "Show deleted"]
						})]
					}),
					listLoading && reports.length === 0 ? /* @__PURE__ */ jsx("p", {
						className: "mrp-empty",
						children: "Loading…"
					}) : reports.length === 0 ? /* @__PURE__ */ jsx("p", {
						className: "mrp-empty",
						children: "No reports found."
					}) : /* @__PURE__ */ jsx("div", {
						className: "mrp-table-wrap",
						children: /* @__PURE__ */ jsxs("table", {
							className: "mrp-table",
							children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
								/* @__PURE__ */ jsx("th", { children: "Report" }),
								/* @__PURE__ */ jsx("th", { children: "Date" }),
								/* @__PURE__ */ jsx("th", { children: "Issued by" }),
								/* @__PURE__ */ jsx("th", {})
							] }) }), /* @__PURE__ */ jsx("tbody", { children: reports.map((r) => /* @__PURE__ */ jsxs("tr", {
								className: r.isDeleted ? "is-deleted" : "",
								children: [
									/* @__PURE__ */ jsxs("td", { children: [/* @__PURE__ */ jsx("strong", { children: r.reportNumber }), /* @__PURE__ */ jsxs("div", {
										className: "mrp-muted",
										children: [
											r.title,
											" · ",
											r.reportType === "uploaded" ? "Uploaded PDF" : "Template"
										]
									})] }),
									/* @__PURE__ */ jsx("td", { children: formatDate(r.reportDate) }),
									/* @__PURE__ */ jsxs("td", { children: [r.doctorName, /* @__PURE__ */ jsx("div", {
										className: "mrp-muted",
										children: r.issuedBy?.name
									})] }),
									/* @__PURE__ */ jsxs("td", {
										className: "mrp-actions",
										children: [/* @__PURE__ */ jsx("button", {
											type: "button",
											className: "mrp-btn",
											disabled: busyId === r._id,
											onClick: () => download(r),
											children: busyId === r._id ? "…" : "View / Download"
										}), !r.isDeleted && /* @__PURE__ */ jsx("button", {
											type: "button",
											className: "mrp-btn mrp-btn--danger",
											disabled: busyId === r._id,
											onClick: () => remove(r),
											children: "Delete"
										})]
									})
								]
							}, r._id)) })]
						})
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "mrp-pager",
						children: [/* @__PURE__ */ jsxs("span", {
							className: "mrp-muted",
							children: [
								total,
								" report",
								total === 1 ? "" : "s"
							]
						}), /* @__PURE__ */ jsxs("div", { children: [
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "mrp-btn",
								disabled: page <= 1,
								onClick: () => setPage((p) => p - 1),
								children: "Previous"
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "mrp-muted",
								children: [
									" Page ",
									page,
									" of ",
									totalPages,
									" "
								]
							}),
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "mrp-btn",
								disabled: page >= totalPages,
								onClick: () => setPage((p) => p + 1),
								children: "Next"
							})
						] })]
					})
				]
			})
		]
	});
}
//#endregion
export { MedicalReports as default };
