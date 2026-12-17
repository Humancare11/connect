import { t as api } from "./api-Hy3yifFV.js";
import { n as blobToDataUrl } from "./visitNote-C94s5cqA.js";
/* empty css                        */
/* empty css                   */
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/doctors/VisitNotePreview.jsx
var VisitNoteSlip = lazy(() => import("./VisitNoteSlip-CMzNGTgp.js").then((m) => {
	var _globalThis;
	((_globalThis = globalThis).__ssrLazy || (_globalThis.__ssrLazy = /* @__PURE__ */ new Set())).add("src/components/VisitNoteSlip");
	return m;
}));
var SLIP_WIDTH = 794;
function ScaledSlip({ children }) {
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
			if (avail > 0) setScale(Math.min(1, avail / SLIP_WIDTH));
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
		className: "dp-rx-measure",
		children: /* @__PURE__ */ jsx("div", {
			className: "dp-rx-box",
			style: {
				width: SLIP_WIDTH * scale,
				height: height ? height * scale : void 0
			},
			children: /* @__PURE__ */ jsx("div", {
				ref: innerRef,
				className: "dp-rx-inner",
				style: {
					width: SLIP_WIDTH,
					transform: `scale(${scale})`
				},
				children
			})
		})
	});
}
var ROLE_API = {
	doctor: {
		prefix: "/api/consultation-reports/doctor",
		authRole: "doctor"
	},
	user: {
		prefix: "/api/consultation-reports/mine",
		authRole: "user"
	},
	admin: {
		prefix: "/api/consultation-reports/admin",
		authRole: "admin"
	}
};
function VisitNotePreview({ role = "doctor" }) {
	const { reportId } = useParams();
	const navigate = useNavigate();
	const slipRef = useRef(null);
	const { prefix, authRole } = ROLE_API[role] || ROLE_API.doctor;
	const [report, setReport] = useState(null);
	const [signatureUrl, setSignatureUrl] = useState("");
	const [loading, setLoading] = useState(true);
	const [notFound, setNotFound] = useState(false);
	const [busy, setBusy] = useState(false);
	const [searchParams] = useSearchParams();
	const [amending, setAmending] = useState(role === "doctor" && searchParams.get("amend") === "1");
	const [amend, setAmend] = useState({
		reason: "",
		text: ""
	});
	const [amendError, setAmendError] = useState("");
	const [amendSaving, setAmendSaving] = useState(false);
	const [reloadKey, setReloadKey] = useState(0);
	useEffect(() => {
		let cancelled = false;
		api.get(`${prefix}/${reportId}`, { authRole }).then((res) => {
			if (cancelled) return;
			setReport(res.data.report);
			setNotFound(false);
		}).catch(() => {
			if (!cancelled) setNotFound(true);
		}).finally(() => {
			if (!cancelled) setLoading(false);
		});
		return () => {
			cancelled = true;
		};
	}, [
		prefix,
		reportId,
		authRole,
		reloadKey
	]);
	useEffect(() => {
		if (!report) return void 0;
		let cancelled = false;
		api.get(`${prefix}/${reportId}/signature`, {
			authRole,
			responseType: "blob"
		}).then((res) => blobToDataUrl(res.data)).then((url) => {
			if (!cancelled) setSignatureUrl(url);
		}).catch(() => {});
		return () => {
			cancelled = true;
		};
	}, [
		report?._id,
		prefix,
		reportId,
		authRole
	]);
	const goBack = () => navigate(-1);
	const handleDownload = async () => {
		if (!slipRef.current || busy) return;
		setBusy(true);
		try {
			const { downloadPrescriptionPDF } = await import("./RxSlip-D9ZXsQCg.js");
			await downloadPrescriptionPDF(slipRef.current, `visit-note_${report.reportNumber}.pdf`);
		} finally {
			setBusy(false);
		}
	};
	const submitAmendment = async (e) => {
		e.preventDefault();
		if (amendSaving) return;
		setAmendError("");
		if (!amend.reason.trim() || !amend.text.trim()) {
			setAmendError("Please enter both a reason and the correction.");
			return;
		}
		setAmendSaving(true);
		try {
			await api.post(`${prefix}/${reportId}/amendments`, amend, { authRole });
			setAmend({
				reason: "",
				text: ""
			});
			setAmending(false);
			setReloadKey((k) => k + 1);
		} catch (err) {
			setAmendError(err.response?.data?.msg || "Could not save the amendment.");
		} finally {
			setAmendSaving(false);
		}
	};
	if (loading) return /* @__PURE__ */ jsx("div", {
		className: "dp-root-mp",
		children: /* @__PURE__ */ jsx("div", {
			className: "dp-panel-loading",
			children: /* @__PURE__ */ jsx("div", { className: "dp-spinner" })
		})
	});
	if (notFound || !report) return /* @__PURE__ */ jsx("div", {
		className: "dp-root-mp",
		children: /* @__PURE__ */ jsxs("div", {
			className: "dp-empty-state",
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "dp-empty-icon",
					children: "📋"
				}),
				/* @__PURE__ */ jsx("h3", { children: "Visit Note not found" }),
				/* @__PURE__ */ jsx("p", { children: "It may not exist, or you may not have access to it." }),
				/* @__PURE__ */ jsx("button", {
					className: "dp-btn dp-btn--primary",
					onClick: goBack,
					children: "← Back"
				})
			]
		})
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "dp-root-mp",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "dp-modal dp-modal--slip dp-slip-modal-box",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "dp-slip-toolbar",
				children: [/* @__PURE__ */ jsx("span", {
					className: "dp-slip-toolbar-title",
					children: "Visit Note Preview"
				}), /* @__PURE__ */ jsxs("div", {
					className: "dp-slip-toolbar-actions",
					children: [/* @__PURE__ */ jsx("button", {
						className: "dp-slip-download-btn",
						onClick: handleDownload,
						disabled: busy,
						children: busy ? "Generating…" : "⬇ Download PDF"
					}), /* @__PURE__ */ jsx("button", {
						className: "dp-slip-close-btn",
						onClick: goBack,
						children: "← Back"
					})]
				})]
			}), /* @__PURE__ */ jsx("div", {
				className: "dp-slip-body",
				children: /* @__PURE__ */ jsxs("div", {
					className: "dp-slip-body-inner",
					children: [role === "doctor" && /* @__PURE__ */ jsx("div", {
						className: "vn-amend",
						children: !amending ? /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "dp-btn dp-btn--primary",
							onClick: () => setAmending(true),
							children: "+ Add amendment"
						}) : /* @__PURE__ */ jsxs("form", {
							className: "vn-amend-form",
							onSubmit: submitAmendment,
							children: [
								/* @__PURE__ */ jsxs("strong", { children: ["Add amendment · ", report.reportNumber] }),
								/* @__PURE__ */ jsx("p", {
									className: "vn-amend-hint",
									children: "The original Visit Note stays unchanged. Your correction is added below it with your name and the time."
								}),
								/* @__PURE__ */ jsxs("label", { children: ["Reason", /* @__PURE__ */ jsx("input", {
									type: "text",
									value: amend.reason,
									maxLength: 300,
									onChange: (e) => setAmend((a) => ({
										...a,
										reason: e.target.value
									})),
									placeholder: "Why is this being corrected?"
								})] }),
								/* @__PURE__ */ jsxs("label", { children: ["Correction", /* @__PURE__ */ jsx("textarea", {
									rows: 4,
									value: amend.text,
									maxLength: 5e3,
									onChange: (e) => setAmend((a) => ({
										...a,
										text: e.target.value
									})),
									placeholder: "The corrected information..."
								})] }),
								amendError && /* @__PURE__ */ jsx("div", {
									className: "vn-error",
									role: "alert",
									children: amendError
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "vn-amend-actions",
									children: [/* @__PURE__ */ jsx("button", {
										type: "button",
										className: "dp-btn",
										onClick: () => {
											setAmending(false);
											setAmendError("");
										},
										children: "Cancel"
									}), /* @__PURE__ */ jsx("button", {
										type: "submit",
										className: "dp-btn dp-btn--primary",
										disabled: amendSaving,
										children: amendSaving ? "Saving…" : "Save amendment"
									})]
								})
							]
						})
					}), /* @__PURE__ */ jsx(ScaledSlip, { children: /* @__PURE__ */ jsx(Suspense, {
						fallback: null,
						children: /* @__PURE__ */ jsx(VisitNoteSlip, {
							report,
							signatureUrl
						})
					}) })]
				})
			})]
		}), /* @__PURE__ */ jsx("div", {
			className: "dp-rx-offscreen dp-rx-inner",
			"aria-hidden": "true",
			children: /* @__PURE__ */ jsx(Suspense, {
				fallback: null,
				children: /* @__PURE__ */ jsx(VisitNoteSlip, {
					slipRef,
					report,
					signatureUrl
				})
			})
		})]
	});
}
//#endregion
export { VisitNotePreview as default };
