import "./useModalA11y-Cd-5sCeX.js";
import { _ as SlipContactIcon, a as C_LIGHT, c as C_SLIP_HEIGHT, d as C_TH, f as CertInfoField, g as New_Footer_QR_default, h as prescription_logo_default, i as C_CELL, l as C_SOFT, m as getCountryName, n as C_BODY, o as C_MUTED, p as SlipSignature, r as C_BORDER, s as C_PRIMARY, t as C_ACCENT, u as C_TAGLINE } from "./slipShared-DsocV1hR.js";
/* empty css                */
import "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/assets/prescription-footer-logo.png
var prescription_footer_logo_default = "/assets/prescription-footer-logo-DAWlTLjJ.png";
//#endregion
//#region src/components/RxSlip.jsx
function calcAge(dob) {
	if (!dob) return "";
	const birth = new Date(dob);
	if (isNaN(birth)) return "";
	const diff = /* @__PURE__ */ new Date() - birth;
	return Math.floor(diff / (1e3 * 60 * 60 * 24 * 365.25));
}
function RxSlip({ slipRef, rx, doctor, doctorEnrollment, clinicLogoUrl = prescription_logo_default, footerLogoUrl = prescription_footer_logo_default, qrCodeUrl = New_Footer_QR_default, date = "18 Jul 2026", patient = {
	name: "",
	gender: "",
	dob: "",
	age: ""
}, medicines = [], advice = "", allergy = "", physician = {
	name: "",
	regNo: "",
	specialization: "",
	country: "United States"
}, clinicPhone = "+1 (302) 303-9993", clinicEmail = "support@humancareconnect.co", clinicAddress = "4 Peddlers Row #1091 Newark, DE 19702, United States", certStyle = false, signatureUrl = "" }) {
	const pName = rx?.patientId?.name || patient?.name || "";
	const pGender = rx?.patientId?.gender || patient?.gender || "";
	const pDob = rx?.patientId?.dob || patient?.dob || "";
	const pAge = rx?.patientId?.age || patient?.age || calcAge(pDob) || "";
	const medicinesList = rx?.medicines ? rx.medicines.map((m) => ({
		name: m.name || "",
		dose: m.dosage || "",
		timing: m.frequency || "",
		days: m.duration || ""
	})) : medicines;
	const formattedDate = rx?.createdAt ? new Date(rx.createdAt).toLocaleDateString("en-IN", {
		day: "2-digit",
		month: "short",
		year: "numeric"
	}) : date;
	const diagnosisText = rx?.diagnosis || "";
	const adviceText = rx?.instructions || advice || "";
	const allergyText = rx?.allergy || allergy || "";
	const followUpText = rx?.followUpDate ? new Date(rx.followUpDate).toLocaleDateString("en-IN", {
		day: "2-digit",
		month: "short",
		year: "numeric"
	}) : "";
	const phyName = doctor?.name || rx?.doctorId?.name || physician?.name || "";
	const phyRegNo = doctorEnrollment?.medicalRegistrationNumber || doctor?.regNo || rx?.doctorId?.regNo || physician?.regNo || "";
	const phySpecialization = doctorEnrollment?.specialization || doctor?.specialization || rx?.doctorId?.specialization || physician?.specialization || "";
	const phyCountry = getCountryName(doctorEnrollment?.country || doctor?.country || rx?.doctorId?.country || physician?.country || "US");
	if (certStyle) {
		const footer = /* @__PURE__ */ jsx(Fragment$1, { children: /* @__PURE__ */ jsxs("div", {
			className: "rx-footer",
			style: {
				marginTop: 10,
				borderTop: `3px solid ${C_ACCENT}`
			},
			children: [
				qrCodeUrl ? /* @__PURE__ */ jsx("img", {
					className: "rx-qr",
					src: qrCodeUrl,
					alt: "Prescription verification QR"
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
		}) });
		const fieldRows = [
			{
				label: "Advice :",
				value: adviceText
			},
			{
				label: "Allergy :",
				value: allergyText
			},
			{
				label: "Follow-up Date :",
				value: followUpText
			}
		];
		const physicianFields = [
			{
				label: "Doctor's Name",
				value: phyName
			},
			{
				label: "Medical Reg No",
				value: phyRegNo
			},
			{
				label: "Speciality",
				value: phySpecialization
			},
			{
				label: "Date",
				value: formattedDate
			},
			{
				label: "Country",
				value: phyCountry
			}
		];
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
									children: "Prescription"
								})
							}), /* @__PURE__ */ jsx("div", {
								style: {
									fontSize: 11,
									color: C_MUTED,
									textAlign: "right"
								},
								children: /* @__PURE__ */ jsxs("div", { children: ["Date : ", formattedDate] })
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
										value: pName
									}),
									/* @__PURE__ */ jsx(CertInfoField, {
										label: "Gender",
										value: pGender || "—"
									}),
									/* @__PURE__ */ jsx(CertInfoField, {
										label: "DOB",
										value: pDob || "—"
									}),
									/* @__PURE__ */ jsx(CertInfoField, {
										label: "Age",
										value: pAge || "—"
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
											children: "Diagnosis :"
										}),
										" ",
										diagnosisText
									]
								}),
								/* @__PURE__ */ jsxs("div", {
									style: {
										display: "flex",
										alignItems: "baseline",
										gap: 10,
										marginBottom: 8
									},
									children: [/* @__PURE__ */ jsx("div", {
										style: {
											fontSize: 14,
											fontWeight: 700,
											color: C_PRIMARY
										},
										children: "Medications"
									}), /* @__PURE__ */ jsx("div", {
										style: {
											fontSize: 20,
											fontStyle: "italic",
											fontWeight: 700,
											color: C_ACCENT
										},
										children: "Rx"
									})]
								}),
								/* @__PURE__ */ jsxs("table", {
									style: {
										width: "100%",
										borderCollapse: "collapse",
										border: `1px solid ${C_BORDER}`,
										marginBottom: 16
									},
									children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
										/* @__PURE__ */ jsx("th", {
											style: {
												...C_TH,
												width: 40
											},
											children: "Sr. No"
										}),
										/* @__PURE__ */ jsx("th", {
											style: {
												...C_TH,
												width: 140
											},
											children: "Medicine"
										}),
										/* @__PURE__ */ jsx("th", {
											style: {
												...C_TH,
												width: 70
											},
											children: "Dose"
										}),
										/* @__PURE__ */ jsx("th", {
											style: {
												...C_TH,
												width: 170
											},
											children: "Timing"
										}),
										/* @__PURE__ */ jsx("th", {
											style: {
												...C_TH,
												width: 80
											},
											children: "No. of Days"
										})
									] }) }), /* @__PURE__ */ jsx("tbody", { children: (medicinesList.length > 0 ? medicinesList : [{
										name: "",
										dose: "",
										timing: "",
										days: ""
									}]).map((med, idx) => /* @__PURE__ */ jsxs("tr", {
										style: { background: idx % 2 === 1 ? C_SOFT : "#fff" },
										children: [
											/* @__PURE__ */ jsx("td", {
												style: C_CELL,
												children: idx + 1
											}),
											/* @__PURE__ */ jsx("td", {
												style: {
													...C_CELL,
													fontWeight: 500
												},
												children: med.name
											}),
											/* @__PURE__ */ jsx("td", {
												style: C_CELL,
												children: med.dose
											}),
											/* @__PURE__ */ jsx("td", {
												style: {
													...C_CELL,
													wordBreak: "break-word"
												},
												children: med.timing
											}),
											/* @__PURE__ */ jsx("td", {
												style: C_CELL,
												children: med.days
											})
										]
									}, idx)) })]
								}),
								/* @__PURE__ */ jsx("table", {
									style: {
										width: "100%",
										borderCollapse: "collapse",
										border: `1px solid ${C_BORDER}`
									},
									children: /* @__PURE__ */ jsx("tbody", { children: fieldRows.map((row, i) => /* @__PURE__ */ jsxs("tr", {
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
											style: C_CELL,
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
								}, f.label)), /* @__PURE__ */ jsx(SlipSignature, {
									signed: !!rx?.isSigned,
									signatureUrl,
									signedAt: rx?.signedAt,
									style: { gridColumn: "1 / -1" }
								})]
							})]
						})
					]
				}), footer]
			})
		});
	}
	return /* @__PURE__ */ jsx("div", {
		className: "rx-slip-wrapper",
		children: /* @__PURE__ */ jsxs("div", {
			className: "rx-slip",
			ref: slipRef,
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "rx-header",
					children: /* @__PURE__ */ jsx("img", {
						className: "rx-logo",
						src: clinicLogoUrl,
						alt: "Clinic logo"
					})
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "rx-divider-row",
					children: [/* @__PURE__ */ jsx("div", { className: "rx-divider-thick" }), /* @__PURE__ */ jsx("div", { className: "rx-divider-thin" })]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "rx-title-row",
					children: [/* @__PURE__ */ jsx("div", {
						className: "rx-title",
						children: "prescription"
					}), /* @__PURE__ */ jsxs("div", {
						className: "rx-date-inline",
						children: ["Date : ", formattedDate]
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "rx-patient-panel rx-pdf-block",
					children: [/* @__PURE__ */ jsx("div", {
						className: "rx-patient-row rx-patient-row-full",
						children: /* @__PURE__ */ jsxs("div", {
							className: "rx-patient-cell",
							children: [/* @__PURE__ */ jsx("span", {
								className: "rx-label",
								children: "Patient Name"
							}), /* @__PURE__ */ jsx("span", {
								className: "rx-value",
								children: pName
							})]
						})
					}), /* @__PURE__ */ jsxs("div", {
						className: "rx-patient-row rx-patient-row-triple",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "rx-patient-cell",
								children: [/* @__PURE__ */ jsx("span", {
									className: "rx-label",
									children: "Gender"
								}), /* @__PURE__ */ jsx("span", {
									className: "rx-value",
									children: pGender || "—"
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "rx-patient-cell",
								children: [/* @__PURE__ */ jsx("span", {
									className: "rx-label",
									children: "DOB"
								}), /* @__PURE__ */ jsx("span", {
									className: "rx-value",
									children: pDob || "—"
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "rx-patient-cell",
								children: [/* @__PURE__ */ jsx("span", {
									className: "rx-label",
									children: "Age"
								}), /* @__PURE__ */ jsx("span", {
									className: "rx-value",
									children: pAge || "—"
								})]
							})
						]
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "rx-field-row",
					children: ["Diagnosis : ", /* @__PURE__ */ jsx("span", {
						className: "value",
						children: diagnosisText
					})]
				}),
				/* @__PURE__ */ jsx("div", {
					className: "rx-med-heading",
					children: "Medications"
				}),
				/* @__PURE__ */ jsx("div", {
					className: "rx-symbol",
					children: "Rx"
				}),
				/* @__PURE__ */ jsxs("table", {
					className: "rx-med-table",
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("th", {
							style: { width: 40 },
							children: "Sr. No"
						}),
						/* @__PURE__ */ jsx("th", {
							style: { width: 140 },
							children: "Medicine"
						}),
						/* @__PURE__ */ jsx("th", {
							style: { width: 70 },
							children: "Dose"
						}),
						/* @__PURE__ */ jsx("th", {
							style: { width: 170 },
							children: "Timing"
						}),
						/* @__PURE__ */ jsx("th", {
							style: { width: 80 },
							children: "No. of Days"
						})
					] }) }), /* @__PURE__ */ jsx("tbody", { children: medicinesList.length > 0 ? medicinesList.map((med, idx) => /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("td", { children: idx + 1 }),
						/* @__PURE__ */ jsx("td", {
							className: "rx-med-name-cell",
							children: med.name
						}),
						/* @__PURE__ */ jsx("td", { children: med.dose }),
						/* @__PURE__ */ jsx("td", {
							className: "rx-med-timing-cell",
							children: med.timing
						}),
						/* @__PURE__ */ jsx("td", { children: med.days })
					] }, idx)) : /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("td", { children: "1" }),
						/* @__PURE__ */ jsx("td", { className: "rx-med-name-cell" }),
						/* @__PURE__ */ jsx("td", {}),
						/* @__PURE__ */ jsx("td", {}),
						/* @__PURE__ */ jsx("td", {})
					] }) })]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "rx-field-row",
					children: ["Advice : ", /* @__PURE__ */ jsx("span", {
						className: "value",
						children: adviceText
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "rx-field-row",
					children: ["Allergy : ", /* @__PURE__ */ jsx("span", {
						className: "value",
						children: allergyText
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "rx-field-row",
					children: ["Follow-up Date : ", /* @__PURE__ */ jsx("span", {
						className: "value",
						children: followUpText
					})]
				}),
				/* @__PURE__ */ jsx("div", {
					className: "rx-ribbon-wrap",
					children: /* @__PURE__ */ jsx("div", {
						className: "rx-ribbon",
						children: "PHYSICIAN DETAILS"
					})
				}),
				/* @__PURE__ */ jsx("div", { className: "rx-ribbon-underline" }),
				/* @__PURE__ */ jsxs("div", {
					className: "rx-physician-grid",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "rx-physician-field",
							children: [/* @__PURE__ */ jsx("span", {
								className: "rx-label",
								children: "Doctor's Name"
							}), /* @__PURE__ */ jsx("span", {
								className: "rx-value",
								children: phyName
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "rx-physician-field",
							children: [/* @__PURE__ */ jsx("span", {
								className: "rx-label",
								children: "Medical Reg No"
							}), /* @__PURE__ */ jsx("span", {
								className: "rx-value",
								children: phyRegNo
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "rx-physician-field",
							children: [/* @__PURE__ */ jsx("span", {
								className: "rx-label",
								children: "Speciality"
							}), /* @__PURE__ */ jsx("span", {
								className: "rx-value",
								children: phySpecialization
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "rx-physician-field",
							children: [/* @__PURE__ */ jsx("span", {
								className: "rx-label",
								children: "Date"
							}), /* @__PURE__ */ jsx("span", {
								className: "rx-value",
								children: formattedDate
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "rx-physician-field",
							children: [/* @__PURE__ */ jsx("span", {
								className: "rx-label",
								children: "Country"
							}), /* @__PURE__ */ jsx("span", {
								className: "rx-value",
								children: phyCountry
							})]
						}),
						rx?.isSigned && /* @__PURE__ */ jsx("div", {
							className: "rx-physician-field",
							children: /* @__PURE__ */ jsx(SlipSignature, {
								signed: true,
								signatureUrl,
								signedAt: rx?.signedAt,
								labelClassName: "rx-label"
							})
						})
					]
				}),
				/* @__PURE__ */ jsx("div", {
					className: "rx-footer-dividers",
					children: /* @__PURE__ */ jsxs("div", {
						className: "rx-divider-row",
						children: [/* @__PURE__ */ jsx("div", { className: "rx-divider-thin" }), /* @__PURE__ */ jsx("div", { className: "rx-divider-thick" })]
					})
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "rx-footer",
					children: [
						qrCodeUrl ? /* @__PURE__ */ jsx("img", {
							className: "rx-qr",
							src: qrCodeUrl,
							alt: "Prescription verification QR"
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
				})
			]
		})
	});
}
var PrescriptionSlip = RxSlip;
async function downloadPrescriptionPDF(element, filename = "prescription.pdf") {
	const { renderSlipToPdf } = await import("./slipPdf-CpCHZGAn.js");
	await renderSlipToPdf(element, filename, element.classList.contains("rx-slip--cert") ? 794 : 800);
}
//#endregion
export { PrescriptionSlip, downloadPrescriptionPDF };
