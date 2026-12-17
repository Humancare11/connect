import { _ as SlipContactIcon, g as New_Footer_QR_default, h as prescription_logo_default, p as SlipSignature } from "./slipShared-DsocV1hR.js";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/components/MedicalCertificateSlip.jsx
/**
* MedicalCertificateSlip — letterhead-style certificate component.
* Mirrors PrescriptionSlip exactly: same logo, same header, same footer,
* same color scheme, same QR code, same 794 px A4 width.
*
* Props:
*   cert             — certificate object
*   patient          — { name, dob, gender }
*   doctor           — { name } from auth context (optional; falls back to cert.doctorId.name)
*   doctorEnrollment — { specialization, qualification, clinicName, clinicAddress,
*                        medicalRegistrationNumber, medicalCouncilName } (optional)
*   slipRef          — ref forwarded to root div for PDF capture
*   signatureUrl     — doctor's signature as a data: URL (authenticated fetch); drawn only when cert.isSigned
*/
var PRIMARY = "#12296B";
var ACCENT = "#1E63D6";
var LIGHT = "#EEF1F8";
var SOFT = "#F6F8FC";
var BORDER = "#D9DDE6";
var MUTED = "#7A8194";
var BODY = "#1F2433";
var COMPANY = {
	tagline: "Global Health Passport",
	phone: "+1 (302) 303-9993",
	email: "support@humancareconnect.co",
	address: "4 Peddlers Row #1091 Newark, DE 19702, United States"
};
var SLIP_WIDTH = 794;
var SLIP_HEIGHT = 1123;
function calcAge(dob) {
	if (!dob) return "";
	const birth = new Date(dob);
	if (isNaN(birth.getTime())) return "";
	return Math.floor((Date.now() - birth.getTime()) / (365.25 * 24 * 60 * 60 * 1e3));
}
function fmtDate(d) {
	if (!d) return "—";
	const p = new Date(d);
	if (isNaN(p)) return d;
	return p.toLocaleDateString("en-US", {
		day: "2-digit",
		month: "short",
		year: "numeric"
	});
}
function InfoField({ label, value, style = {} }) {
	return /* @__PURE__ */ jsxs("div", {
		style: {
			display: "flex",
			alignItems: "flex-end",
			gap: 6,
			...style
		},
		children: [/* @__PURE__ */ jsxs("span", {
			style: {
				fontSize: 12,
				fontWeight: 700,
				color: PRIMARY,
				whiteSpace: "nowrap",
				letterSpacing: .3
			},
			children: [label, " :"]
		}), /* @__PURE__ */ jsx("span", {
			style: {
				flex: 1,
				fontSize: 13,
				color: BODY,
				borderBottom: `1.2px solid ${BORDER}`,
				paddingBottom: 2,
				minWidth: 80
			},
			children: value || " "
		})]
	});
}
function CertificateQR() {
	return /* @__PURE__ */ jsx("img", {
		src: New_Footer_QR_default,
		alt: "Humancare Connect QR code",
		width: 100,
		height: 100,
		style: {
			width: 100,
			height: 100,
			display: "block",
			flexShrink: 0,
			boxSizing: "border-box",
			objectFit: "contain",
			border: "1px solid var(--line, #dde2ea)",
			borderRadius: 6,
			padding: 4,
			background: "#fff"
		},
		crossOrigin: "anonymous"
	});
}
function VerifiedTick() {
	return /* @__PURE__ */ jsxs("svg", {
		viewBox: "0 0 24 24",
		width: "17",
		height: "17",
		style: { flexShrink: 0 },
		children: [/* @__PURE__ */ jsx("path", {
			fill: "#1E63D6",
			d: "M12 1.5l2.6 1.9 3.2-.1 1 3.1 2.6 1.9-1 3.1 1 3.1-2.6 1.9-1 3.1-3.2-.1L12 22.5l-2.6-1.9-3.2.1-1-3.1-2.6-1.9 1-3.1-1-3.1 2.6-1.9 1-3.1 3.2.1z"
		}), /* @__PURE__ */ jsx("path", {
			fill: "none",
			stroke: "#fff",
			strokeWidth: "2.2",
			strokeLinecap: "round",
			strokeLinejoin: "round",
			d: "M7.8 12.3l2.8 2.8 5.6-5.8"
		})]
	});
}
var CELL = {
	border: `1px solid ${BORDER}`,
	padding: "10px 16px",
	verticalAlign: "top"
};
function DetailRow({ label, children, shaded }) {
	return /* @__PURE__ */ jsxs("tr", {
		style: { background: shaded ? SOFT : "#fff" },
		children: [/* @__PURE__ */ jsx("td", {
			style: {
				...CELL,
				fontSize: 12,
				fontWeight: 700,
				color: PRIMARY
			},
			children: label
		}), /* @__PURE__ */ jsx("td", {
			style: {
				...CELL,
				fontSize: 13,
				color: BODY
			},
			children
		})]
	});
}
var TH = {
	border: `1px solid ${PRIMARY}`,
	padding: "9px 16px",
	fontSize: 12,
	fontWeight: 700,
	color: "#fff",
	background: PRIMARY,
	textAlign: "left",
	textTransform: "uppercase",
	letterSpacing: .5
};
function MedicalCertificateSlip({ cert, patient, doctor, doctorEnrollment, slipRef, signatureUrl = "" }) {
	const age = calcAge(patient?.dob);
	const ageSex = [age ? `${age} yrs` : "", patient?.gender].filter(Boolean).join(" / ");
	const certId = cert?._id ? `HC-CERT-${String(cert._id).slice(-8).toUpperCase()}` : "—";
	const doctorName = doctor?.name || cert?.doctorId?.name || "—";
	const enrollment = doctorEnrollment || cert?.doctorEnrollment || {};
	const specialty = enrollment.specialization || "";
	const qualification = enrollment.qualification || "";
	const regNumber = enrollment.medicalRegistrationNumber || "";
	const councilName = enrollment.medicalCouncilName || "";
	const clinicName = enrollment.clinicName || "Humancare Connect";
	const clinicAddress = enrollment.clinicAddress || COMPANY.address;
	const hasRestPeriod = cert?.restFromDate || cert?.restToDate;
	const issued = fmtDate(cert?.issuedDate || cert?.createdAt);
	const detailRows = [
		{
			label: "Diagnosis / Condition",
			value: cert?.diagnosis || "—"
		},
		cert?.recommendation && {
			label: "Recommendation",
			value: cert.recommendation
		},
		hasRestPeriod && {
			label: "Rest Period",
			value: cert.restFromDate && cert.restToDate ? `${fmtDate(cert.restFromDate)} to ${fmtDate(cert.restToDate)}` : cert.restFromDate ? `From ${fmtDate(cert.restFromDate)}` : `Until ${fmtDate(cert.restToDate)}`
		},
		cert?.notes && {
			label: "Additional Notes",
			value: cert.notes
		}
	].filter(Boolean);
	return /* @__PURE__ */ jsxs("div", {
		ref: slipRef,
		style: {
			width: SLIP_WIDTH,
			minHeight: SLIP_HEIGHT,
			display: "flex",
			flexDirection: "column",
			background: "#fff",
			fontFamily: "var(--font-secondary)",
			boxSizing: "border-box",
			color: BODY
		},
		children: [/* @__PURE__ */ jsxs("div", {
			style: { flex: 1 },
			children: [
				/* @__PURE__ */ jsx("div", { style: {
					height: 6,
					background: `linear-gradient(90deg, #0C1D4F, ${PRIMARY} 60%, ${ACCENT})`
				} }),
				/* @__PURE__ */ jsxs("div", {
					style: {
						display: "flex",
						alignItems: "center",
						justifyContent: "space-between",
						padding: "18px 40px 16px",
						borderBottom: `2px solid ${LIGHT}`,
						background: "#fff"
					},
					children: [/* @__PURE__ */ jsx("img", {
						src: prescription_logo_default,
						alt: "Humancare Connect",
						style: {
							height: 68,
							width: "auto",
							objectFit: "contain",
							display: "block"
						},
						crossOrigin: "anonymous"
					}), /* @__PURE__ */ jsxs("div", {
						style: { textAlign: "right" },
						children: [/* @__PURE__ */ jsx("div", {
							style: {
								fontSize: 11,
								fontWeight: 700,
								color: PRIMARY,
								letterSpacing: 1.5,
								textTransform: "uppercase",
								marginBottom: 4
							},
							children: COMPANY.tagline
						}), /* @__PURE__ */ jsx("div", { style: {
							width: 48,
							height: 4,
							borderRadius: 2,
							background: PRIMARY,
							marginLeft: "auto"
						} })]
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					style: {
						background: LIGHT,
						padding: "10px 40px",
						display: "flex",
						alignItems: "center",
						gap: 12,
						borderBottom: `1px solid ${BORDER}`
					},
					children: [/* @__PURE__ */ jsxs("div", {
						style: { flex: 1 },
						children: [/* @__PURE__ */ jsx("div", {
							style: {
								fontSize: 13,
								fontWeight: 700,
								color: PRIMARY
							},
							children: "Medical Certificate"
						}), cert?.diagnosis && /* @__PURE__ */ jsxs("div", {
							style: {
								fontSize: 12,
								color: MUTED,
								marginTop: 2
							},
							children: [
								/* @__PURE__ */ jsx("strong", { children: "Reason:" }),
								" ",
								cert.diagnosis
							]
						})]
					}), /* @__PURE__ */ jsxs("div", {
						style: {
							fontSize: 11,
							color: MUTED,
							textAlign: "right"
						},
						children: [/* @__PURE__ */ jsx("div", {
							style: {
								fontWeight: 600,
								color: PRIMARY
							},
							children: certId
						}), /* @__PURE__ */ jsxs("div", { children: ["Issued: ", issued] })]
					})]
				}),
				/* @__PURE__ */ jsx("div", {
					style: { padding: "20px 40px 16px" },
					children: /* @__PURE__ */ jsxs("div", {
						style: {
							display: "grid",
							gridTemplateColumns: "1fr 1fr",
							gap: "12px 48px"
						},
						children: [
							/* @__PURE__ */ jsx(InfoField, {
								label: "Patient Name",
								value: patient?.name
							}),
							/* @__PURE__ */ jsx(InfoField, {
								label: "Date of Issue",
								value: issued
							}),
							/* @__PURE__ */ jsx(InfoField, {
								label: "Age / Sex",
								value: ageSex || "—"
							}),
							patient?.dob && /* @__PURE__ */ jsx(InfoField, {
								label: "Date of Birth",
								value: fmtDate(patient.dob)
							})
						]
					})
				}),
				/* @__PURE__ */ jsx("div", { style: {
					margin: "0 40px",
					height: 1,
					background: `linear-gradient(90deg, ${PRIMARY}, transparent)`
				} }),
				/* @__PURE__ */ jsxs("div", {
					style: { padding: "18px 40px 0" },
					children: [/* @__PURE__ */ jsxs("div", {
						style: {
							background: SOFT,
							border: `1px solid ${BORDER}`,
							borderLeft: `4px solid ${PRIMARY}`,
							borderRadius: 6,
							padding: "14px 16px 14px 12px",
							marginBottom: 16,
							fontSize: 13,
							color: BODY,
							lineHeight: 1.7
						},
						children: [
							"This is to certify that",
							" ",
							/* @__PURE__ */ jsx("strong", {
								style: { color: PRIMARY },
								children: patient?.name || "the patient"
							}),
							ageSex ? `, ${ageSex},` : ",",
							" has been examined and is suffering from ",
							/* @__PURE__ */ jsx("strong", { children: cert?.diagnosis || "—" }),
							"."
						]
					}), /* @__PURE__ */ jsxs("table", {
						style: {
							width: "100%",
							borderCollapse: "collapse",
							border: `1px solid ${BORDER}`,
							marginBottom: 0
						},
						children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
							style: {
								...TH,
								width: "30%"
							},
							children: "Field"
						}), /* @__PURE__ */ jsx("th", {
							style: TH,
							children: "Details"
						})] }) }), /* @__PURE__ */ jsx("tbody", { children: detailRows.map((row, i) => /* @__PURE__ */ jsx(DetailRow, {
							label: row.label,
							shaded: i % 2 === 1,
							children: row.value
						}, row.label)) })]
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					style: {
						margin: "16px 40px 0",
						border: `1px solid ${BORDER}`,
						borderRadius: 8,
						overflow: "hidden"
					},
					children: [/* @__PURE__ */ jsxs("div", {
						style: {
							background: LIGHT,
							borderBottom: `1px solid ${BORDER}`,
							padding: "9px 16px",
							display: "flex",
							alignItems: "center",
							gap: 10
						},
						children: [
							/* @__PURE__ */ jsx("div", {
								style: {
									width: 32,
									height: 32,
									borderRadius: "50%",
									background: PRIMARY,
									display: "flex",
									alignItems: "center",
									justifyContent: "center",
									flexShrink: 0
								},
								children: /* @__PURE__ */ jsx("span", {
									style: {
										color: "#fff",
										fontSize: 14,
										fontWeight: 700
									},
									children: doctorName.charAt(0).toUpperCase()
								})
							}),
							/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("div", {
								style: {
									display: "flex",
									alignItems: "center",
									gap: 5,
									fontSize: 13,
									fontWeight: 700,
									color: PRIMARY
								},
								children: [/* @__PURE__ */ jsxs("span", { children: ["Dr. ", doctorName] }), /* @__PURE__ */ jsx(VerifiedTick, {})]
							}), (specialty || qualification) && /* @__PURE__ */ jsx("div", {
								style: {
									fontSize: 11,
									color: MUTED
								},
								children: [specialty, qualification].filter(Boolean).join(" · ")
							})] }),
							/* @__PURE__ */ jsxs("div", {
								style: {
									marginLeft: "auto",
									textAlign: "right"
								},
								children: [regNumber && /* @__PURE__ */ jsxs("div", {
									style: {
										fontSize: 11,
										color: MUTED
									},
									children: [
										"Reg. No:",
										" ",
										/* @__PURE__ */ jsx("strong", {
											style: { color: PRIMARY },
											children: regNumber
										})
									]
								}), councilName && /* @__PURE__ */ jsx("div", {
									style: {
										fontSize: 10,
										color: MUTED
									},
									children: councilName
								})]
							})
						]
					}), /* @__PURE__ */ jsxs("div", {
						style: {
							background: SOFT,
							padding: "14px 16px",
							display: "flex",
							alignItems: "flex-end",
							justifyContent: "space-between",
							gap: 20
						},
						children: [/* @__PURE__ */ jsxs("div", {
							style: {
								fontSize: 12,
								color: BODY,
								lineHeight: 1.7
							},
							children: [clinicName && /* @__PURE__ */ jsx("div", {
								style: {
									fontWeight: 600,
									color: BODY,
									marginBottom: 2
								},
								children: clinicName
							}), clinicAddress && /* @__PURE__ */ jsx("div", {
								style: { color: MUTED },
								children: clinicAddress
							})]
						}), cert?.isSigned ? /* @__PURE__ */ jsx(SlipSignature, {
							signed: true,
							signatureUrl,
							signedAt: cert.signedAt
						}) : /* @__PURE__ */ jsx("div", {
							style: {
								fontSize: 11,
								color: MUTED,
								fontStyle: "italic",
								textAlign: "center",
								maxWidth: 220,
								lineHeight: 1.6
							},
							children: "This is a system-generated certificate and does not require a signature or stamp."
						})]
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					style: {
						margin: "10px 40px 0",
						padding: "7px 16px",
						background: "#fffbeb",
						border: "1px solid #fde68a",
						borderRadius: 6,
						fontSize: 11,
						color: "#92400e",
						lineHeight: 1.5
					},
					children: [/* @__PURE__ */ jsx("strong", { children: "Note:" }), " This certificate is issued based on the medical examination conducted via Humancare Connect telehealth platform. It is valid as an official medical document for the purpose stated above."]
				})
			]
		}), /* @__PURE__ */ jsxs("div", {
			style: {
				marginTop: 10,
				background: "var(--panel, #f7f9fc)",
				borderTop: `3px solid ${ACCENT}`,
				padding: "10px 30px",
				display: "flex",
				alignItems: "center",
				justifyContent: "space-between",
				gap: 20
			},
			children: [
				/* @__PURE__ */ jsx(CertificateQR, {}),
				/* @__PURE__ */ jsx("div", {
					style: {
						fontSize: 13,
						lineHeight: 1.9,
						color: "var(--muted, #667085)"
					},
					children: [
						["phone", COMPANY.phone],
						["email", COMPANY.email],
						["location", COMPANY.address]
					].map(([type, line]) => /* @__PURE__ */ jsxs("span", {
						style: {
							display: "flex",
							alignItems: "center",
							gap: 7
						},
						children: [/* @__PURE__ */ jsx(SlipContactIcon, { type }), line]
					}, type))
				}),
				/* @__PURE__ */ jsx("img", {
					src: prescription_logo_default,
					alt: "Clinic logo",
					style: {
						maxHeight: 100,
						width: "auto",
						flexShrink: 0,
						opacity: .85
					},
					crossOrigin: "anonymous"
				})
			]
		})]
	});
}
async function downloadCertificatePDF(element, filename = "medical-certificate.pdf") {
	const { renderSlipToPdf } = await import("./slipPdf-CpCHZGAn.js");
	await renderSlipToPdf(element, filename, SLIP_WIDTH);
}
//#endregion
export { MedicalCertificateSlip, downloadCertificatePDF };
