import { _ as SlipContactIcon, a as C_LIGHT, c as C_SLIP_HEIGHT, f as CertInfoField, g as New_Footer_QR_default, h as prescription_logo_default, i as C_CELL, l as C_SOFT, m as getCountryName, n as C_BODY, o as C_MUTED, r as C_BORDER, s as C_PRIMARY, t as C_ACCENT, u as C_TAGLINE } from "./slipShared-DsocV1hR.js";
import { a as fmtDateTime, i as fmtDate } from "./visitNote-C94s5cqA.js";
/* empty css                */
import "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/components/VisitNoteSlip.jsx
function VisitNoteSlip({ slipRef, report, signatureUrl = "", clinicLogoUrl = prescription_logo_default, qrCodeUrl = New_Footer_QR_default, clinicPhone = "+1 (302) 303-9993", clinicEmail = "support@humancareconnect.co", clinicAddress = "4 Peddlers Row #1091 Newark, DE 19702, United States" }) {
	const patient = report?.patient || {};
	const consult = report?.consultation || {};
	const physician = report?.physician || {};
	const amendments = report?.amendments || [];
	const consultWhen = [consult.date ? fmtDate(consult.date) : "", consult.time].filter(Boolean).join(" · ");
	const detailRows = [
		{
			label: "Clinical Findings :",
			value: report?.clinicalFindings
		},
		{
			label: "Plan / Treatment :",
			value: report?.plan
		},
		...String(report?.note || "").trim() ? [{
			label: "Note :",
			value: report.note
		}] : []
	];
	const physicianFields = [
		{
			label: "Doctor's Name",
			value: physician.name
		},
		{
			label: "Medical Reg No",
			value: physician.registrationNumber
		},
		{
			label: "Speciality",
			value: physician.speciality
		},
		{
			label: "Country",
			value: getCountryName(physician.country)
		}
	];
	const pre = {
		whiteSpace: "pre-wrap",
		wordBreak: "break-word"
	};
	return /* @__PURE__ */ jsx("div", {
		className: "rx-slip-wrapper rx-slip-wrapper--cert",
		children: /* @__PURE__ */ jsxs("div", {
			className: "rx-slip rx-slip--cert",
			ref: slipRef,
			style: {
				width: 794,
				minHeight: C_SLIP_HEIGHT,
				display: "flex",
				flexDirection: "column",
				background: "#fff",
				boxSizing: "border-box",
				color: C_BODY
			},
			children: [/* @__PURE__ */ jsxs("div", {
				style: { flex: 1 },
				children: [
					/* @__PURE__ */ jsx("div", { style: {
						height: 6,
						background: `linear-gradient(90deg, #0C1D4F, ${C_PRIMARY} 60%, ${C_ACCENT})`
					} }),
					/* @__PURE__ */ jsxs("div", {
						style: {
							display: "flex",
							alignItems: "center",
							justifyContent: "space-between",
							padding: "18px 40px 16px",
							borderBottom: `2px solid ${C_LIGHT}`,
							background: "#fff"
						},
						children: [/* @__PURE__ */ jsx("img", {
							src: clinicLogoUrl,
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
									color: C_PRIMARY,
									letterSpacing: 1.5,
									textTransform: "uppercase",
									marginBottom: 4
								},
								children: C_TAGLINE
							}), /* @__PURE__ */ jsx("div", { style: {
								width: 48,
								height: 4,
								borderRadius: 2,
								background: C_PRIMARY,
								marginLeft: "auto"
							} })]
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						style: {
							background: C_LIGHT,
							padding: "10px 40px",
							display: "flex",
							alignItems: "center",
							gap: 12,
							borderBottom: `1px solid ${C_BORDER}`
						},
						children: [/* @__PURE__ */ jsx("div", {
							style: { flex: 1 },
							children: /* @__PURE__ */ jsx("div", {
								style: {
									fontSize: 13,
									fontWeight: 700,
									color: C_PRIMARY
								},
								children: "Visit Note"
							})
						}), /* @__PURE__ */ jsxs("div", {
							style: {
								fontSize: 11,
								color: C_MUTED,
								textAlign: "right"
							},
							children: [/* @__PURE__ */ jsxs("div", { children: ["Report ID : ", report?.reportNumber] }), /* @__PURE__ */ jsxs("div", { children: ["Date : ", fmtDate(report?.signedAt)] })]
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
								/* @__PURE__ */ jsx(CertInfoField, {
									label: "Patient Name",
									value: patient.name
								}),
								/* @__PURE__ */ jsx(CertInfoField, {
									label: "Gender",
									value: patient.gender || "—"
								}),
								/* @__PURE__ */ jsx(CertInfoField, {
									label: "DOB",
									value: patient.dob || "—"
								}),
								/* @__PURE__ */ jsx(CertInfoField, {
									label: "Age",
									value: patient.age || "—"
								}),
								/* @__PURE__ */ jsx(CertInfoField, {
									label: "Consultation",
									value: consultWhen || "—"
								}),
								/* @__PURE__ */ jsx(CertInfoField, {
									label: "Mode",
									value: consult.mode || "Video Consultation"
								})
							]
						})
					}),
					/* @__PURE__ */ jsx("div", { style: {
						margin: "0 40px",
						height: 1,
						background: `linear-gradient(90deg, ${C_PRIMARY}, transparent)`
					} }),
					/* @__PURE__ */ jsxs("div", {
						style: { padding: "18px 40px 0" },
						children: [
							/* @__PURE__ */ jsxs("div", {
								style: {
									background: C_SOFT,
									border: `1px solid ${C_BORDER}`,
									borderLeft: `4px solid ${C_PRIMARY}`,
									borderRadius: 6,
									padding: "14px 16px 14px 12px",
									marginBottom: 16,
									fontSize: 13,
									color: C_BODY,
									lineHeight: 1.7
								},
								children: [
									/* @__PURE__ */ jsx("strong", {
										style: { color: C_PRIMARY },
										children: "Symptoms :"
									}),
									" ",
									/* @__PURE__ */ jsx("span", {
										style: pre,
										children: report?.symptoms
									})
								]
							}),
							/* @__PURE__ */ jsx("div", {
								style: {
									fontSize: 14,
									fontWeight: 700,
									color: C_PRIMARY,
									marginBottom: 8
								},
								children: "Consultation Details"
							}),
							/* @__PURE__ */ jsx("table", {
								style: {
									width: "100%",
									borderCollapse: "collapse",
									border: `1px solid ${C_BORDER}`
								},
								children: /* @__PURE__ */ jsx("tbody", { children: detailRows.map((row, i) => /* @__PURE__ */ jsxs("tr", {
									style: { background: i % 2 === 1 ? C_SOFT : "#fff" },
									children: [/* @__PURE__ */ jsx("td", {
										style: {
											...C_CELL,
											width: "30%",
											fontSize: 12,
											fontWeight: 700,
											color: C_PRIMARY
										},
										children: row.label
									}), /* @__PURE__ */ jsx("td", {
										style: {
											...C_CELL,
											...pre
										},
										children: row.value
									})]
								}, row.label)) })
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						style: {
							margin: "16px 40px 0",
							border: `1px solid ${C_BORDER}`,
							borderRadius: 8,
							overflow: "hidden"
						},
						children: [/* @__PURE__ */ jsx("div", {
							style: {
								background: C_LIGHT,
								borderBottom: `1px solid ${C_BORDER}`,
								padding: "9px 16px",
								fontSize: 13,
								fontWeight: 700,
								color: C_PRIMARY,
								letterSpacing: .4
							},
							children: "PHYSICIAN DETAILS"
						}), /* @__PURE__ */ jsxs("div", {
							style: {
								background: C_SOFT,
								padding: "14px 16px",
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: "12px 24px"
							},
							children: [physicianFields.map((f) => /* @__PURE__ */ jsxs("div", {
								style: {
									display: "flex",
									flexDirection: "column",
									gap: 2
								},
								children: [/* @__PURE__ */ jsx("span", {
									style: {
										fontSize: 12,
										fontWeight: 700,
										color: C_PRIMARY
									},
									children: f.label
								}), /* @__PURE__ */ jsx("span", {
									style: {
										fontSize: 13,
										color: C_BODY
									},
									children: f.value
								})]
							}, f.label)), /* @__PURE__ */ jsxs("div", {
								style: {
									gridColumn: "1 / -1",
									display: "flex",
									flexDirection: "column",
									gap: 4
								},
								children: [
									/* @__PURE__ */ jsx("span", {
										style: {
											fontSize: 12,
											fontWeight: 700,
											color: C_PRIMARY
										},
										children: "Signature"
									}),
									signatureUrl ? /* @__PURE__ */ jsx("img", {
										src: signatureUrl,
										alt: "Doctor's signature",
										style: {
											height: 56,
											width: "auto",
											maxWidth: 220,
											objectFit: "contain",
											objectPosition: "left",
											display: "block"
										}
									}) : /* @__PURE__ */ jsx("div", { style: { height: 56 } }),
									/* @__PURE__ */ jsxs("span", {
										style: {
											fontSize: 11,
											color: C_MUTED
										},
										children: ["Digitally signed · ", fmtDateTime(report?.signedAt)]
									})
								]
							})]
						})]
					}),
					amendments.length > 0 && /* @__PURE__ */ jsxs("div", {
						style: {
							margin: "16px 40px 0",
							border: `1px solid #D9DDE6`,
							borderRadius: 8,
							overflow: "hidden"
						},
						children: [/* @__PURE__ */ jsx("div", {
							style: {
								background: "#EEF1F8",
								borderBottom: `1px solid #D9DDE6`,
								padding: "9px 16px",
								fontSize: 13,
								fontWeight: 700,
								color: "#12296B",
								letterSpacing: .4
							},
							children: "AMENDMENTS"
						}), amendments.map((a, i) => /* @__PURE__ */ jsxs("div", {
							style: {
								padding: "12px 16px",
								background: i % 2 === 1 ? "#F6F8FC" : "#fff",
								borderTop: i ? `1px solid #D9DDE6` : "none",
								fontSize: 13,
								lineHeight: 1.6
							},
							children: [
								/* @__PURE__ */ jsxs("div", {
									style: {
										fontSize: 11,
										color: "#7A8194",
										marginBottom: 4
									},
									children: [
										"Amendment ",
										i + 1,
										" · ",
										a.authorName,
										" · ",
										fmtDateTime(a.createdAt)
									]
								}),
								/* @__PURE__ */ jsxs("div", { children: [
									/* @__PURE__ */ jsx("strong", {
										style: { color: "#12296B" },
										children: "Reason :"
									}),
									" ",
									/* @__PURE__ */ jsx("span", {
										style: pre,
										children: a.reason
									})
								] }),
								/* @__PURE__ */ jsxs("div", { children: [
									/* @__PURE__ */ jsx("strong", {
										style: { color: "#12296B" },
										children: "Correction :"
									}),
									" ",
									/* @__PURE__ */ jsx("span", {
										style: pre,
										children: a.text
									})
								] })
							]
						}, a._id))]
					})
				]
			}), /* @__PURE__ */ jsxs("div", {
				className: "rx-footer",
				style: {
					marginTop: 10,
					borderTop: `3px solid ${C_ACCENT}`
				},
				children: [
					qrCodeUrl ? /* @__PURE__ */ jsx("img", {
						className: "rx-qr",
						src: qrCodeUrl,
						alt: "Verification QR"
					}) : /* @__PURE__ */ jsx("div", {
						className: "rx-qr rx-qr-placeholder",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "rx-contact-lines",
						children: [
							/* @__PURE__ */ jsxs("span", { children: [
								/* @__PURE__ */ jsx(SlipContactIcon, { type: "phone" }),
								" ",
								clinicPhone
							] }),
							/* @__PURE__ */ jsxs("span", { children: [
								/* @__PURE__ */ jsx(SlipContactIcon, { type: "email" }),
								" ",
								clinicEmail
							] }),
							/* @__PURE__ */ jsxs("span", { children: [
								/* @__PURE__ */ jsx(SlipContactIcon, { type: "location" }),
								" ",
								clinicAddress
							] })
						]
					}),
					/* @__PURE__ */ jsx("img", {
						className: "rx-footer-logo",
						src: clinicLogoUrl,
						alt: "Clinic logo"
					})
				]
			})]
		})
	});
}
//#endregion
export { VisitNoteSlip as default };
