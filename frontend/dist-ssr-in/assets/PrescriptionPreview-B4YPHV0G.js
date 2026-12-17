import { t as api } from "./api-Hy3yifFV.js";
import { j as useDoctorAuth } from "../entry-server.js";
/* empty css                        */
import { t as useDocumentSignature } from "./useDocumentSignature-BLKzVaJo.js";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/doctors/PrescriptionPreview.jsx
var PrescriptionSlip = lazy(() => import("./RxSlip-D9ZXsQCg.js").then((module) => ({ default: module.PrescriptionSlip })));
var RX_WIDTH = 794;
function ScaledPrescriptionPreview({ rx, patient, doctor, doctorEnrollment, signatureUrl }) {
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
			if (avail > 0) setScale(Math.min(1, avail / RX_WIDTH));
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
				width: RX_WIDTH * scale,
				height: height ? height * scale : void 0
			},
			children: /* @__PURE__ */ jsx("div", {
				ref: innerRef,
				className: "dp-rx-inner",
				style: {
					width: RX_WIDTH,
					transform: `scale(${scale})`
				},
				children: /* @__PURE__ */ jsx(Suspense, {
					fallback: null,
					children: /* @__PURE__ */ jsx(PrescriptionSlip, {
						rx,
						patient,
						doctor,
						doctorEnrollment,
						signatureUrl,
						certStyle: true
					})
				})
			})
		})
	});
}
function PrescriptionPreview() {
	const { patientId, rxId } = useParams();
	const navigate = useNavigate();
	const location = useLocation();
	const { doctor } = useDoctorAuth();
	const slipRef = useRef(null);
	const [busy, setBusy] = useState(false);
	const initial = location.state || {};
	const [rx, setRx] = useState(initial.rx || null);
	const [patient, setPatient] = useState(initial.patient || null);
	const [doctorEnrollment, setDoctorEnrollment] = useState(initial.doctorEnrollment || null);
	const [loading, setLoading] = useState(!initial.rx);
	const [notFound, setNotFound] = useState(false);
	const signatureUrl = useDocumentSignature(rx?._id ? `/api/medical/prescriptions/${rx._id}/signature` : "", "doctor", rx?.isSigned);
	useEffect(() => {
		if (initial.rx) return;
		api.get(`/api/medical/patients/${patientId}/history`).then((r) => {
			const found = r.data.prescriptions?.find((p) => p._id === rxId);
			if (!found) {
				setNotFound(true);
				return;
			}
			setRx(found);
			setDoctorEnrollment(r.data.doctorEnrollment || null);
			setPatient(r.data.appointments?.find((a) => a.patientId)?.patientId || null);
		}).catch(() => setNotFound(true)).finally(() => setLoading(false));
	}, [patientId, rxId]);
	const goBack = () => navigate(-1);
	const handleDownload = async () => {
		if (!slipRef.current || busy) return;
		setBusy(true);
		try {
			const { downloadPrescriptionPDF } = await import("./RxSlip-D9ZXsQCg.js");
			const name = patient?.name?.replace(/\s+/g, "_") || "patient";
			const date = rx?.createdAt ? new Date(rx.createdAt).toISOString().split("T")[0] : "rx";
			await downloadPrescriptionPDF(slipRef.current, `prescription_${name}_${date}.pdf`);
		} finally {
			setBusy(false);
		}
	};
	if (loading) return /* @__PURE__ */ jsx("div", {
		className: "dp-root-mp",
		children: /* @__PURE__ */ jsx("div", {
			className: "dp-panel-loading",
			children: /* @__PURE__ */ jsx("div", { className: "dp-spinner" })
		})
	});
	if (notFound || !rx) return /* @__PURE__ */ jsx("div", {
		className: "dp-root-mp",
		children: /* @__PURE__ */ jsxs("div", {
			className: "dp-empty-state",
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "dp-empty-icon",
					children: "💊"
				}),
				/* @__PURE__ */ jsx("h3", { children: "Prescription not found" }),
				/* @__PURE__ */ jsx("p", { children: "It may have been removed, or the link is no longer valid." }),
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
					children: "Prescription Preview"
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
				children: /* @__PURE__ */ jsx("div", {
					className: "dp-slip-body-inner",
					children: /* @__PURE__ */ jsx(ScaledPrescriptionPreview, {
						rx,
						patient,
						doctor,
						doctorEnrollment,
						signatureUrl
					})
				})
			})]
		}), /* @__PURE__ */ jsx("div", {
			className: "dp-rx-offscreen dp-rx-inner",
			"aria-hidden": "true",
			children: /* @__PURE__ */ jsx(Suspense, {
				fallback: null,
				children: /* @__PURE__ */ jsx(PrescriptionSlip, {
					rx,
					patient,
					doctor,
					doctorEnrollment,
					slipRef,
					signatureUrl,
					certStyle: true
				})
			})
		})]
	});
}
//#endregion
export { PrescriptionPreview as default };
