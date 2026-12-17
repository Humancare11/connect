import { t as api } from "./api-Hy3yifFV.js";
import { M as useAuth } from "../entry-server.js";
import socket from "./socket-X6-5neJ-.js";
import { t as useDocumentSignature } from "./useDocumentSignature-BLKzVaJo.js";
import { useLocation } from "react-router-dom";
import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/user/MyRecords.jsx
var PrescriptionSlip = lazy(() => import("./RxSlip-D9ZXsQCg.js").then((module) => ({ default: module.PrescriptionSlip })));
var MedicalCertificateSlip = lazy(() => import("./MedicalCertificateSlip-OodQG3EX.js").then((module) => ({ default: module.MedicalCertificateSlip })));
function formatDate(d) {
	if (!d) return "—";
	const parsed = new Date(d);
	if (isNaN(parsed)) return d;
	return parsed.toLocaleDateString("en-IN", {
		day: "2-digit",
		month: "short",
		year: "numeric"
	});
}
function PrescriptionCard({ rx, patient }) {
	const [open, setOpen] = useState(false);
	const [downloading, setDownloading] = useState(false);
	const slipRef = useRef(null);
	const signatureUrl = useDocumentSignature(`/api/medical/my-prescriptions/${rx._id}/signature`, "user", rx.isSigned);
	const handleDownload = async (e) => {
		e.stopPropagation();
		if (!slipRef.current) return;
		setDownloading(true);
		try {
			const { downloadPrescriptionPDF } = await import("./RxSlip-D9ZXsQCg.js");
			const name = patient?.name?.replace(/\s+/g, "_") || "patient";
			const date = rx.createdAt ? new Date(rx.createdAt).toISOString().split("T")[0] : "rx";
			await downloadPrescriptionPDF(slipRef.current, `prescription_${name}_${date}.pdf`);
		} finally {
			setDownloading(false);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "mr-card mr-card--rx",
		children: [/* @__PURE__ */ jsxs("div", {
			role: "button",
			tabIndex: 0,
			onKeyDown: (e) => {
				if (e.target !== e.currentTarget) return;
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					(() => setOpen((p) => !p))(e);
				}
			},
			className: "mr-card-top",
			onClick: () => setOpen((p) => !p),
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "mr-card-icon",
					children: "💊"
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "mr-card-meta",
					children: [/* @__PURE__ */ jsx("h3", {
						className: "mr-card-title",
						children: rx.diagnosis
					}), /* @__PURE__ */ jsxs("p", {
						className: "mr-card-sub",
						children: [
							"Dr. ",
							rx.doctorId?.name || "—",
							" \xA0·\xA0 ",
							formatDate(rx.createdAt),
							rx.appointmentId?.date && ` · Appt: ${formatDate(rx.appointmentId.date)}`
						]
					})]
				}),
				/* @__PURE__ */ jsx("button", {
					className: "mr-download-btn",
					onClick: handleDownload,
					disabled: downloading,
					title: "Download PDF",
					children: downloading ? "…" : "⬇ PDF"
				}),
				/* @__PURE__ */ jsx("span", {
					className: `mr-chevron ${open ? "mr-chevron--open" : ""}`,
					children: "›"
				})
			]
		}), /* @__PURE__ */ jsx("div", {
			className: open ? "mr-slip-wrap" : "mr-slip-offscreen",
			children: /* @__PURE__ */ jsx(Suspense, {
				fallback: null,
				children: /* @__PURE__ */ jsx(PrescriptionSlip, {
					rx,
					patient,
					doctorEnrollment: rx.doctorEnrollment,
					slipRef,
					signatureUrl
				})
			})
		})]
	});
}
var CERT_WIDTH = 794;
var CERT_MIN_SCALE = .5;
function ScaledCertificatePreview({ cert, patient, signatureUrl }) {
	const measureRef = useRef(null);
	const innerRef = useRef(null);
	const [scale, setScale] = useState(1);
	const [height, setHeight] = useState(0);
	useLayoutEffect(() => {
		const measureEl = measureRef.current;
		const innerEl = innerRef.current;
		if (!measureEl || !innerEl) return void 0;
		const update = () => {
			const avail = measureEl.clientWidth;
			if (avail > 0) setScale(Math.max(CERT_MIN_SCALE, Math.min(1, avail / CERT_WIDTH)));
			setHeight(innerEl.offsetHeight);
		};
		update();
		if (typeof ResizeObserver === "undefined") return void 0;
		const ro = new ResizeObserver(update);
		ro.observe(measureEl);
		ro.observe(innerEl);
		return () => ro.disconnect();
	}, []);
	return /* @__PURE__ */ jsx("div", {
		ref: measureRef,
		className: "mr-cert-measure",
		children: /* @__PURE__ */ jsx("div", {
			className: "mr-cert-box",
			style: {
				width: CERT_WIDTH * scale,
				height: height ? height * scale : void 0
			},
			children: /* @__PURE__ */ jsx("div", {
				ref: innerRef,
				className: "mr-cert-inner",
				style: {
					width: CERT_WIDTH,
					transform: `scale(${scale})`
				},
				children: /* @__PURE__ */ jsx(Suspense, {
					fallback: null,
					children: /* @__PURE__ */ jsx(MedicalCertificateSlip, {
						cert,
						patient,
						signatureUrl
					})
				})
			})
		})
	});
}
function CertificateCard({ cert, patient }) {
	const [open, setOpen] = useState(false);
	const [downloading, setDownloading] = useState(false);
	const slipRef = useRef(null);
	const signatureUrl = useDocumentSignature(`/api/medical/my-certificates/${cert._id}/signature`, "user", cert.isSigned);
	const handleDownload = async (e) => {
		e.stopPropagation();
		if (!slipRef.current) return;
		setDownloading(true);
		try {
			const { downloadCertificatePDF } = await import("./MedicalCertificateSlip-OodQG3EX.js");
			const name = patient?.name?.replace(/\s+/g, "_") || "patient";
			const date = cert.issuedDate || (cert.createdAt ? new Date(cert.createdAt).toISOString().split("T")[0] : "cert");
			await downloadCertificatePDF(slipRef.current, `certificate_${name}_${date}.pdf`);
		} finally {
			setDownloading(false);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "mr-card mr-card--cert",
		children: [
			/* @__PURE__ */ jsxs("div", {
				role: "button",
				tabIndex: 0,
				onKeyDown: (e) => {
					if (e.target !== e.currentTarget) return;
					if (e.key === "Enter" || e.key === " ") {
						e.preventDefault();
						(() => setOpen((p) => !p))(e);
					}
				},
				className: "mr-card-top",
				onClick: () => setOpen((p) => !p),
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "mr-card-icon",
						children: "📄"
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "mr-card-meta",
						children: [/* @__PURE__ */ jsx("h3", {
							className: "mr-card-title",
							children: cert.diagnosis
						}), /* @__PURE__ */ jsxs("p", {
							className: "mr-card-sub",
							children: [
								"Dr. ",
								cert.doctorId?.name || "—",
								" \xA0·\xA0 Issued: ",
								formatDate(cert.issuedDate)
							]
						})]
					}),
					/* @__PURE__ */ jsx("button", {
						className: "mr-download-btn",
						onClick: handleDownload,
						disabled: downloading,
						title: "Download PDF",
						children: downloading ? "…" : "⬇ PDF"
					}),
					/* @__PURE__ */ jsx("span", {
						className: `mr-chevron ${open ? "mr-chevron--open" : ""}`,
						children: "›"
					})
				]
			}),
			open && /* @__PURE__ */ jsx("div", {
				className: "mr-slip-wrap",
				children: /* @__PURE__ */ jsx(ScaledCertificatePreview, {
					cert,
					patient,
					signatureUrl
				})
			}),
			/* @__PURE__ */ jsx("div", {
				className: "mr-slip-offscreen",
				"aria-hidden": "true",
				children: /* @__PURE__ */ jsx(Suspense, {
					fallback: null,
					children: /* @__PURE__ */ jsx(MedicalCertificateSlip, {
						cert,
						patient,
						slipRef,
						signatureUrl
					})
				})
			})
		]
	});
}
function MedicalReportCard({ report }) {
	const [downloading, setDownloading] = useState(false);
	const [error, setError] = useState("");
	const voided = report.status === "voided";
	const handleDownload = async () => {
		setDownloading(true);
		setError("");
		try {
			const res = await api.get(`/api/medical/my-reports/${report._id}/download`);
			if (res.data?.url) window.open(res.data.url, "_blank", "noopener,noreferrer");
		} catch (err) {
			setError(err.response?.data?.msg || "Could not open the report. Please try again.");
		} finally {
			setDownloading(false);
		}
	};
	return /* @__PURE__ */ jsx("div", {
		className: `mr-card mr-card--report${voided ? " mr-card--voided" : ""}`,
		children: /* @__PURE__ */ jsxs("div", {
			className: "mr-card-top mr-card-top--static",
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "mr-card-icon",
					children: "🩺"
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "mr-card-meta",
					children: [
						/* @__PURE__ */ jsxs("h3", {
							className: "mr-card-title",
							children: [report.title, voided && /* @__PURE__ */ jsx("span", {
								className: "mr-voided-badge",
								children: "Voided"
							})]
						}),
						/* @__PURE__ */ jsxs("p", {
							className: "mr-card-sub",
							children: [
								report.doctorName || "Humancare",
								" \xA0·\xA0 ",
								formatDate(report.reportDate),
								" \xA0·\xA0 ",
								report.reportNumber
							]
						}),
						voided && /* @__PURE__ */ jsx("p", {
							className: "mr-card-sub",
							children: "This report is no longer valid. A corrected report may be issued separately."
						}),
						error && /* @__PURE__ */ jsx("p", {
							className: "mr-card-sub",
							role: "alert",
							children: error
						})
					]
				}),
				!voided && /* @__PURE__ */ jsx("button", {
					className: "mr-download-btn",
					onClick: handleDownload,
					disabled: downloading,
					title: "View / download PDF",
					children: downloading ? "…" : "⬇ PDF"
				})
			]
		})
	});
}
function MyRecords() {
	const location = useLocation();
	const { user } = useAuth();
	const [prescriptions, setPrescriptions] = useState([]);
	const [certificates, setCertificates] = useState([]);
	const [reports, setReports] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [activeTab, setActiveTab] = useState("prescriptions");
	const refreshTimerRef = useRef(null);
	useEffect(() => {
		const tab = new URLSearchParams(location.search).get("tab");
		if (tab === "certificates" || tab === "prescriptions" || tab === "reports") setActiveTab(tab);
	}, [location.search]);
	const loadRecords = useCallback(async (withLoader = false) => {
		if (withLoader) setLoading(true);
		setError("");
		const [rxRes, certRes, reportRes] = await Promise.allSettled([
			api.get("/api/medical/my-prescriptions"),
			api.get("/api/medical/my-certificates"),
			api.get("/api/medical/my-reports")
		]);
		if (rxRes.status === "fulfilled") setPrescriptions(Array.isArray(rxRes.value.data) ? rxRes.value.data : []);
		else {
			console.error("Prescriptions load error:", rxRes.reason);
			if (rxRes.reason?.response?.status === 401) setError("Session expired. Please log in again.");
			setPrescriptions([]);
		}
		if (certRes.status === "fulfilled") setCertificates(Array.isArray(certRes.value.data) ? certRes.value.data : []);
		else setCertificates([]);
		setReports(reportRes.status === "fulfilled" && Array.isArray(reportRes.value.data) ? reportRes.value.data : []);
		if (withLoader) setLoading(false);
	}, []);
	const queueRefresh = useCallback(() => {
		if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
		refreshTimerRef.current = setTimeout(() => {
			refreshTimerRef.current = null;
			loadRecords(false);
		}, 250);
	}, [loadRecords]);
	useEffect(() => {
		loadRecords(true);
	}, [loadRecords]);
	useEffect(() => {
		const onFocus = () => queueRefresh();
		const onVisible = () => {
			if (document.visibilityState === "visible") queueRefresh();
		};
		socket.on("new-prescription", queueRefresh);
		socket.on("new-certificate", queueRefresh);
		window.addEventListener("focus", onFocus);
		document.addEventListener("visibilitychange", onVisible);
		return () => {
			socket.off("new-prescription", queueRefresh);
			socket.off("new-certificate", queueRefresh);
			window.removeEventListener("focus", onFocus);
			document.removeEventListener("visibilitychange", onVisible);
			if (refreshTimerRef.current) clearTimeout(refreshTimerRef.current);
		};
	}, [queueRefresh]);
	const tabs = [
		{
			key: "prescriptions",
			label: "Prescriptions",
			icon: "💊",
			count: prescriptions.length
		},
		{
			key: "certificates",
			label: "Medical Certificates",
			icon: "📄",
			count: certificates.length
		},
		{
			key: "reports",
			label: "Medical Reports",
			icon: "🩺",
			count: reports.length
		}
	];
	return /* @__PURE__ */ jsxs("div", {
		className: "mr-root",
		children: [
			/* @__PURE__ */ jsxs("header", {
				className: "mr-header",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "mr-eyebrow",
						children: "Humancare Connect"
					}),
					/* @__PURE__ */ jsx("h1", {
						className: "mr-title",
						children: "My Medical Records"
					}),
					/* @__PURE__ */ jsx("p", {
						className: "mr-sub",
						children: "  "
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mr-summary",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "mr-summary-card",
						children: [/* @__PURE__ */ jsx("span", {
							className: "mr-summary-icon",
							children: "💊"
						}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
							className: "mr-summary-num",
							children: prescriptions.length
						}), /* @__PURE__ */ jsx("div", {
							className: "mr-summary-label",
							children: "Prescriptions"
						})] })]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "mr-summary-card",
						children: [/* @__PURE__ */ jsx("span", {
							className: "mr-summary-icon",
							children: "📄"
						}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
							className: "mr-summary-num",
							children: certificates.length
						}), /* @__PURE__ */ jsx("div", {
							className: "mr-summary-label",
							children: "Certificates"
						})] })]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "mr-summary-card",
						children: [/* @__PURE__ */ jsx("span", {
							className: "mr-summary-icon",
							children: "🩺"
						}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
							className: "mr-summary-num",
							children: reports.length
						}), /* @__PURE__ */ jsx("div", {
							className: "mr-summary-label",
							children: "Reports"
						})] })]
					})
				]
			}),
			error && /* @__PURE__ */ jsxs("div", {
				className: "mr-error-banner",
				children: ["⚠️ ", error]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "mr-tabs",
				children: tabs.map((t) => /* @__PURE__ */ jsxs("button", {
					className: `mr-tab ${activeTab === t.key ? "mr-tab--active" : ""}`,
					onClick: () => setActiveTab(t.key),
					children: [
						t.icon,
						" ",
						t.label,
						/* @__PURE__ */ jsx("span", {
							className: "mr-tab-count",
							children: t.count
						})
					]
				}, t.key))
			}),
			loading ? /* @__PURE__ */ jsxs("div", {
				className: "mr-loading",
				children: [/* @__PURE__ */ jsx("div", { className: "mr-spinner" }), /* @__PURE__ */ jsx("p", { children: "Loading records…" })]
			}) : activeTab === "prescriptions" ? prescriptions.length === 0 ? /* @__PURE__ */ jsxs("div", {
				className: "mr-empty",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "mr-empty-icon",
						children: "💊"
					}),
					/* @__PURE__ */ jsx("h3", { children: "No prescriptions yet" }),
					/* @__PURE__ */ jsx("p", { children: "Prescriptions from your doctors will appear here after a completed consultation." })
				]
			}) : /* @__PURE__ */ jsx("div", {
				className: "mr-list",
				children: prescriptions.map((rx) => /* @__PURE__ */ jsx(PrescriptionCard, {
					rx,
					patient: user
				}, rx._id))
			}) : activeTab === "reports" ? reports.length === 0 ? /* @__PURE__ */ jsxs("div", {
				className: "mr-empty",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "mr-empty-icon",
						children: "🩺"
					}),
					/* @__PURE__ */ jsx("h3", { children: "No medical reports yet" }),
					/* @__PURE__ */ jsx("p", { children: "Medical reports issued to you will appear here." })
				]
			}) : /* @__PURE__ */ jsx("div", {
				className: "mr-list",
				children: reports.map((report) => /* @__PURE__ */ jsx(MedicalReportCard, { report }, report._id))
			}) : certificates.length === 0 ? /* @__PURE__ */ jsxs("div", {
				className: "mr-empty",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "mr-empty-icon",
						children: "📄"
					}),
					/* @__PURE__ */ jsx("h3", { children: "No certificates yet" }),
					/* @__PURE__ */ jsx("p", { children: "Medical certificates issued by your doctors will appear here." })
				]
			}) : /* @__PURE__ */ jsx("div", {
				className: "mr-list",
				children: certificates.map((cert) => /* @__PURE__ */ jsx(CertificateCard, {
					cert,
					patient: user
				}, cert._id))
			})
		]
	});
}
//#endregion
export { MyRecords as default };
