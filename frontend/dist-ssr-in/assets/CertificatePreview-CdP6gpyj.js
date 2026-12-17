import { t as api } from "./api-Hy3yifFV.js";
import { j as useDoctorAuth } from "../entry-server.js";
/* empty css                        */
import { t as useDocumentSignature } from "./useDocumentSignature-BLKzVaJo.js";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Suspense, lazy, useEffect, useLayoutEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/doctors/CertificatePreview.jsx
var MedicalCertificateSlip = lazy(() => import("./MedicalCertificateSlip-OodQG3EX.js").then((module) => ({ default: module.MedicalCertificateSlip })));
var CERT_WIDTH = 794;
function ScaledCertificatePreview({ cert, patient, doctor, doctorEnrollment, signatureUrl }) {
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
			if (avail > 0) setScale(Math.min(1, avail / CERT_WIDTH));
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
		className: "dp-cert-measure",
		children: /* @__PURE__ */ jsx("div", {
			className: "dp-cert-box",
			style: {
				width: CERT_WIDTH * scale,
				height: height ? height * scale : void 0
			},
			children: /* @__PURE__ */ jsx("div", {
				ref: innerRef,
				className: "dp-cert-inner",
				style: {
					width: CERT_WIDTH,
					transform: `scale(${scale})`
				},
				children: /* @__PURE__ */ jsx(Suspense, {
					fallback: null,
					children: /* @__PURE__ */ jsx(MedicalCertificateSlip, {
						cert,
						patient,
						doctor,
						doctorEnrollment,
						signatureUrl
					})
				})
			})
		})
	});
}
function CertificatePreview() {
	const { patientId, certId } = useParams();
	const navigate = useNavigate();
	const location = useLocation();
	const { doctor } = useDoctorAuth();
	const slipRef = useRef(null);
	const [busy, setBusy] = useState(false);
	const [toast, setToast] = useState("");
	const initial = location.state || {};
	const [cert, setCert] = useState(initial.cert || null);
	const [patient, setPatient] = useState(initial.patient || null);
	const [doctorEnrollment, setDoctorEnrollment] = useState(initial.doctorEnrollment || null);
	const [loading, setLoading] = useState(!initial.cert);
	const [notFound, setNotFound] = useState(false);
	const signatureUrl = useDocumentSignature(cert?._id ? `/api/medical/certificates/${cert._id}/signature` : "", "doctor", cert?.isSigned);
	useEffect(() => {
		if (initial.cert) return;
		api.get(`/api/medical/patients/${patientId}/history`).then((r) => {
			const found = r.data.certificates?.find((c) => c._id === certId);
			if (!found) {
				setNotFound(true);
				return;
			}
			setCert(found);
			setDoctorEnrollment(r.data.doctorEnrollment || null);
			setPatient(r.data.appointments?.find((a) => a.patientId)?.patientId || null);
		}).catch(() => setNotFound(true)).finally(() => setLoading(false));
	}, [patientId, certId]);
	const goBack = () => navigate(-1);
	const showError = (msg) => {
		setToast(msg);
		setTimeout(() => setToast(""), 4e3);
	};
	const handleDownload = async () => {
		if (!slipRef.current || busy) return;
		setBusy(true);
		try {
			const { downloadCertificatePDF } = await import("./MedicalCertificateSlip-OodQG3EX.js");
			const name = patient?.name?.replace(/\s+/g, "_") || "patient";
			const date = cert?.issuedDate || (cert?.createdAt ? new Date(cert.createdAt).toISOString().split("T")[0] : "cert");
			await downloadCertificatePDF(slipRef.current, `certificate_${name}_${date}.pdf`);
		} catch (err) {
			console.error("Certificate PDF download failed", err);
			showError("Could not generate the PDF. Please try again.");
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
	if (notFound || !cert) return /* @__PURE__ */ jsx("div", {
		className: "dp-root-mp",
		children: /* @__PURE__ */ jsxs("div", {
			className: "dp-empty-state",
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "dp-empty-icon",
					children: "📄"
				}),
				/* @__PURE__ */ jsx("h3", { children: "Certificate not found" }),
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
		children: [toast && /* @__PURE__ */ jsx("div", {
			className: "dp-toast",
			role: "alert",
			style: { background: "#dc2626" },
			children: toast
		}), /* @__PURE__ */ jsxs("div", {
			className: "dp-modal dp-modal--slip dp-slip-modal-box",
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "dp-slip-toolbar",
					children: [/* @__PURE__ */ jsx("span", {
						className: "dp-slip-toolbar-title",
						children: "Medical Certificate Preview"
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
				}),
				/* @__PURE__ */ jsx("div", {
					className: "dp-slip-body",
					children: /* @__PURE__ */ jsx("div", {
						className: "dp-slip-body-inner",
						children: /* @__PURE__ */ jsx(ScaledCertificatePreview, {
							cert,
							patient,
							doctor,
							doctorEnrollment,
							signatureUrl
						})
					})
				}),
				/* @__PURE__ */ jsx("div", {
					className: "dp-cert-offscreen",
					"aria-hidden": "true",
					children: /* @__PURE__ */ jsx(Suspense, {
						fallback: null,
						children: /* @__PURE__ */ jsx(MedicalCertificateSlip, {
							cert,
							patient,
							doctor,
							doctorEnrollment,
							slipRef,
							signatureUrl
						})
					})
				})
			]
		})]
	});
}
//#endregion
export { CertificatePreview as default };
