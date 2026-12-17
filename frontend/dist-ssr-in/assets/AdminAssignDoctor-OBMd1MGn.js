import { t as api } from "./api-Hy3yifFV.js";
import { p as useToast } from "../entry-server.js";
import { A as toTime12, H as revertDoctor, M as alternateDoctor, N as assignDoctor, j as toTime24 } from "./bookingFormat-DxYm0ffm.js";
import { a as listUrl, i as isCurrentDoctor, n as buildView, o as rankDoctors, r as doctorDisplayName, s as savedMessage } from "./assignPageLogic-BjhflhM0.js";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { Country } from "country-state-city";
//#region src/pages/admin/AdminAssignDoctor.jsx
function getCountryName(isoCode) {
	if (!isoCode) return "";
	return Country.getCountryByCode(isoCode)?.name || isoCode;
}
function DoctorRow({ doctor, hasDoctor, assigning, selected, disabled, index, onAssign }) {
	const verb = hasDoctor ? "Reassign" : "Assign";
	return /* @__PURE__ */ jsxs("div", {
		className: `aad-doctor-row ${selected ? "aad-doctor-row--selected" : ""}`,
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "aad-cell aad-cell-sr",
				children: index + 1
			}),
			/* @__PURE__ */ jsx("div", {
				className: "aad-cell aad-cell-id",
				children: doctor.doctorId || "-"
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "aad-cell aad-cell-name",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "aad-name-text",
						children: doctorDisplayName(doctor.name)
					}),
					doctor.email ? /* @__PURE__ */ jsx("span", {
						className: "aad-email",
						children: doctor.email
					}) : null,
					/* @__PURE__ */ jsxs("span", {
						className: "aad-id-inline",
						children: ["ID: ", doctor.doctorId || "-"]
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "aad-cell-group",
				children: [/* @__PURE__ */ jsx("div", {
					className: "aad-cell aad-cell-specialty",
					children: doctor.specialty || "-"
				}), /* @__PURE__ */ jsx("div", {
					className: "aad-cell aad-cell-country",
					children: getCountryName(doctor.country) || "-"
				})]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "aad-doctor-action",
				children: /* @__PURE__ */ jsx("button", {
					type: "button",
					"aria-label": `${selected ? "Assigned" : verb} ${doctorDisplayName(doctor.name)}`,
					className: `aad-assign-btn ${selected ? "aad-assign-btn--current" : doctor.id ? "aad-assign-btn--primary" : ""}`,
					disabled: assigning || selected || disabled || !doctor.id,
					onClick: () => onAssign(doctor),
					children: selected ? "Assigned" : assigning ? "Assigning…" : verb
				})
			})
		]
	});
}
function AdminAssignDoctor() {
	const { id } = useParams();
	const navigate = useNavigate();
	const toast = useToast();
	const [searchParams] = useSearchParams();
	const backTo = listUrl(searchParams.get("from"));
	const [view, setView] = useState(null);
	const [doctors, setDoctors] = useState([]);
	const [loading, setLoading] = useState(true);
	const [assigningDoctorId, setAssigningDoctorId] = useState("");
	const [reverting, setReverting] = useState(false);
	const [query, setQuery] = useState("");
	const [error, setError] = useState("");
	const [appointmentTime, setAppointmentTime] = useState("");
	useEffect(() => {
		let alive = true;
		async function loadData() {
			setLoading(true);
			setError("");
			try {
				const [bookingRes, doctorsRes] = await Promise.all([api.get(`/api/admin/bookings/${id}`), api.get("/api/doctor/approved")]);
				const { booking, detail } = bookingRes.data;
				const appointment = booking.kind === "appointment" ? (await api.get(`/api/appointments/${id}`)).data : null;
				if (!alive) return;
				const next = buildView(booking, appointment, detail);
				setView(next);
				setAppointmentTime(next.initialTime);
				setDoctors(Array.isArray(doctorsRes.data) ? doctorsRes.data : []);
			} catch (err) {
				if (alive) setError(err.response?.data?.msg || "Failed to load data.");
			} finally {
				if (alive) setLoading(false);
			}
		}
		loadData();
		return () => {
			alive = false;
		};
	}, [id]);
	const rankedDoctors = useMemo(() => view ? rankDoctors(doctors, view.fit, query) : [], [
		view,
		doctors,
		query
	]);
	const save = async (action, call) => {
		setError("");
		try {
			await call();
			toast.success(savedMessage(action, view.originalDoctorName));
			navigate(backTo);
		} catch (err) {
			setError(err.response?.data?.msg || "Could not save the doctor. Please try again.");
			return false;
		}
		return true;
	};
	const choose = async (doctor) => {
		if (!doctor?.id || assigningDoctorId || reverting || view.closed) return;
		if (view.needsTime && !appointmentTime.trim()) {
			setError("Enter the appointment time you're assigning before selecting a doctor.");
			return;
		}
		setAssigningDoctorId(String(doctor.id));
		if (!await (view.hasDoctor ? save("alternate", () => alternateDoctor(id, { doctorId: doctor.id })) : save("assign", () => assignDoctor(id, {
			doctorId: doctor.id,
			...view.needsTime ? { appointmentTime: appointmentTime.trim() } : {}
		})))) setAssigningDoctorId("");
	};
	const goBackToOriginal = async () => {
		if (reverting || assigningDoctorId) return;
		setReverting(true);
		if (!await save("revert", () => revertDoctor(id))) setReverting(false);
	};
	if (loading) return /* @__PURE__ */ jsx("div", {
		className: "aad-page",
		children: /* @__PURE__ */ jsxs("div", {
			className: "aad-loading",
			children: [/* @__PURE__ */ jsx("div", { className: "aad-spinner" }), /* @__PURE__ */ jsx("p", { children: "Loading…" })]
		})
	});
	if (error && !view) return /* @__PURE__ */ jsx("div", {
		className: "aad-page",
		children: /* @__PURE__ */ jsxs("div", {
			className: "aad-empty",
			children: [/* @__PURE__ */ jsx("p", { children: error }), /* @__PURE__ */ jsx(Link, {
				to: backTo,
				children: "Back to appointments"
			})]
		})
	});
	const isCategory = view.kind === "category";
	const busy = Boolean(assigningDoctorId) || reverting;
	return /* @__PURE__ */ jsxs("div", {
		className: "aad-page",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "aad-nav",
				children: [
					/* @__PURE__ */ jsx(Link, {
						className: "aad-back",
						to: backTo,
						children: "← Back"
					}),
					/* @__PURE__ */ jsx("span", {
						className: "aad-nav-dot",
						children: "·"
					}),
					/* @__PURE__ */ jsx("span", {
						className: "aad-nav-title",
						children: view.hasDoctor ? "Alternate Doctor" : "Assign Doctor"
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "aad-appt-bar",
				children: [
					isCategory ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
						/* @__PURE__ */ jsxs("div", {
							className: "aad-appt-field",
							children: [/* @__PURE__ */ jsx("span", {
								className: "aad-appt-label",
								children: "Concern"
							}), /* @__PURE__ */ jsx("span", {
								className: "aad-appt-val",
								children: view.concern || "—"
							})]
						}),
						/* @__PURE__ */ jsx("div", { className: "aad-appt-sep" }),
						/* @__PURE__ */ jsxs("div", {
							className: "aad-appt-field",
							children: [/* @__PURE__ */ jsx("span", {
								className: "aad-appt-label",
								children: "Severity"
							}), /* @__PURE__ */ jsx("span", {
								className: "aad-appt-val",
								children: view.severity || "—"
							})]
						}),
						/* @__PURE__ */ jsx("div", { className: "aad-appt-sep" }),
						/* @__PURE__ */ jsxs("div", {
							className: "aad-appt-field",
							children: [/* @__PURE__ */ jsx("span", {
								className: "aad-appt-label",
								children: "Support Type"
							}), /* @__PURE__ */ jsx("span", {
								className: "aad-appt-val",
								children: view.supportType || "—"
							})]
						}),
						/* @__PURE__ */ jsx("div", { className: "aad-appt-sep" }),
						/* @__PURE__ */ jsxs("div", {
							className: "aad-appt-field",
							children: [/* @__PURE__ */ jsx("span", {
								className: "aad-appt-label",
								children: "Urgency"
							}), /* @__PURE__ */ jsx("span", {
								className: "aad-appt-val",
								children: view.urgency || "—"
							})]
						}),
						/* @__PURE__ */ jsx("div", { className: "aad-appt-sep" }),
						/* @__PURE__ */ jsxs("div", {
							className: "aad-appt-field",
							children: [/* @__PURE__ */ jsx("span", {
								className: "aad-appt-label",
								children: "Time Window"
							}), /* @__PURE__ */ jsx("span", {
								className: "aad-appt-val",
								children: view.timeWindow || "—"
							})]
						}),
						/* @__PURE__ */ jsx("div", { className: "aad-appt-sep" }),
						/* @__PURE__ */ jsxs("div", {
							className: "aad-appt-field",
							children: [/* @__PURE__ */ jsx("span", {
								className: "aad-appt-label",
								children: view.needsTime ? "Appointment" : "Slot"
							}), view.needsTime ? /* @__PURE__ */ jsx("input", {
								type: "time",
								"aria-label": "Appointment time",
								className: "aad-appt-val",
								value: toTime24(appointmentTime),
								onChange: (e) => {
									setAppointmentTime(toTime12(e.target.value));
									setError("");
								},
								style: {
									border: "1px solid #cbd5e1",
									borderRadius: 6,
									padding: "2px 8px"
								}
							}) : /* @__PURE__ */ jsx("span", {
								className: "aad-appt-val",
								children: view.slotText || "—"
							})]
						})
					] }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
						/* @__PURE__ */ jsxs("div", {
							className: "aad-appt-field",
							children: [/* @__PURE__ */ jsx("span", {
								className: "aad-appt-label",
								children: "Patient"
							}), /* @__PURE__ */ jsx("span", {
								className: "aad-appt-val",
								children: view.patientName || "—"
							})]
						}),
						/* @__PURE__ */ jsx("div", { className: "aad-appt-sep" }),
						/* @__PURE__ */ jsxs("div", {
							className: "aad-appt-field",
							children: [/* @__PURE__ */ jsx("span", {
								className: "aad-appt-label",
								children: "Country"
							}), /* @__PURE__ */ jsx("span", {
								className: "aad-appt-val",
								children: getCountryName(view.country) || "—"
							})]
						}),
						/* @__PURE__ */ jsx("div", { className: "aad-appt-sep" }),
						/* @__PURE__ */ jsxs("div", {
							className: "aad-appt-field",
							children: [/* @__PURE__ */ jsx("span", {
								className: "aad-appt-label",
								children: "Category"
							}), /* @__PURE__ */ jsx("span", {
								className: "aad-appt-val",
								children: view.category || "—"
							})]
						}),
						/* @__PURE__ */ jsx("div", { className: "aad-appt-sep" }),
						/* @__PURE__ */ jsxs("div", {
							className: "aad-appt-field",
							children: [/* @__PURE__ */ jsx("span", {
								className: "aad-appt-label",
								children: "Specialty"
							}), /* @__PURE__ */ jsx("span", {
								className: "aad-appt-val",
								children: view.specialty || "—"
							})]
						}),
						/* @__PURE__ */ jsx("div", { className: "aad-appt-sep" }),
						/* @__PURE__ */ jsxs("div", {
							className: "aad-appt-field",
							children: [/* @__PURE__ */ jsx("span", {
								className: "aad-appt-label",
								children: "Condition"
							}), /* @__PURE__ */ jsx("span", {
								className: "aad-appt-val",
								children: view.condition || "—"
							})]
						}),
						/* @__PURE__ */ jsx("div", { className: "aad-appt-sep" }),
						/* @__PURE__ */ jsxs("div", {
							className: "aad-appt-field",
							children: [/* @__PURE__ */ jsx("span", {
								className: "aad-appt-label",
								children: "Date"
							}), /* @__PURE__ */ jsx("span", {
								className: "aad-appt-val",
								children: view.date || "—"
							})]
						}),
						/* @__PURE__ */ jsx("div", { className: "aad-appt-sep" }),
						/* @__PURE__ */ jsxs("div", {
							className: "aad-appt-field",
							children: [/* @__PURE__ */ jsx("span", {
								className: "aad-appt-label",
								children: "Time"
							}), /* @__PURE__ */ jsx("span", {
								className: "aad-appt-val",
								children: view.time || "—"
							})]
						})
					] }),
					/* @__PURE__ */ jsx("div", { className: "aad-appt-sep" }),
					/* @__PURE__ */ jsxs("div", {
						className: "aad-appt-field",
						children: [/* @__PURE__ */ jsx("span", {
							className: "aad-appt-label",
							children: "Current Doctor"
						}), /* @__PURE__ */ jsx("span", {
							className: "aad-appt-val aad-appt-doctor",
							children: view.currentDoctorName || "Unassigned"
						})]
					})
				]
			}),
			view.hasDoctor && view.originalDoctorName && !view.closed && /* @__PURE__ */ jsxs("div", {
				className: "aad-original",
				children: [/* @__PURE__ */ jsxs("span", { children: [
					"Originally with ",
					/* @__PURE__ */ jsx("b", { children: view.originalDoctorName }),
					"."
				] }), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "aad-original-btn",
					disabled: busy,
					onClick: goBackToOriginal,
					children: reverting ? "Going back…" : `Go back to ${view.originalDoctorName}`
				})]
			}),
			(error || view.closed) && /* @__PURE__ */ jsx("div", {
				className: "aad-banner aad-banner--error",
				role: "alert",
				children: error || `A ${view.status} booking can't change doctor.`
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "aad-list-section",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "aad-list-header",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "aad-list-title",
							children: [/* @__PURE__ */ jsx("h2", { children: "Recommended doctors" }), /* @__PURE__ */ jsx("p", { children: "Ranking uses specialty, country, license country, and clinical fit. The doctor you pick is asked to confirm the booking." })]
						}), /* @__PURE__ */ jsxs("label", {
							className: "aad-search",
							children: [/* @__PURE__ */ jsxs("svg", {
								width: "13",
								height: "13",
								viewBox: "0 0 24 24",
								fill: "none",
								stroke: "currentColor",
								strokeWidth: "2.2",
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
								"aria-label": "Search doctors by name, email, phone, ID, specialty or country",
								placeholder: "Search name, email, phone, ID…",
								value: query,
								onChange: (e) => setQuery(e.target.value)
							})]
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "aad-doctor-list",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "aad-doctor-row aad-doctor-row--head",
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "aad-col aad-cell-sr",
									children: "Sr. No."
								}),
								/* @__PURE__ */ jsx("div", {
									className: "aad-col aad-cell-id",
									children: "Doctor ID"
								}),
								/* @__PURE__ */ jsx("div", {
									className: "aad-col aad-cell-name",
									children: "Doctor Name"
								}),
								/* @__PURE__ */ jsx("div", {
									className: "aad-col aad-cell-specialty",
									children: "Specialty"
								}),
								/* @__PURE__ */ jsx("div", {
									className: "aad-col aad-cell-country",
									children: "Country"
								}),
								/* @__PURE__ */ jsx("div", {
									className: "aad-col aad-cell-assign",
									children: "Assign"
								})
							]
						}), rankedDoctors.length === 0 ? /* @__PURE__ */ jsx("div", {
							className: "aad-empty-row",
							children: "No doctors match. Adjust search or approve more doctors."
						}) : rankedDoctors.map((doctor, index) => /* @__PURE__ */ jsx(DoctorRow, {
							doctor,
							hasDoctor: view.hasDoctor,
							assigning: assigningDoctorId === String(doctor.id),
							selected: isCurrentDoctor(doctor, view),
							disabled: view.closed || reverting,
							index,
							onAssign: choose
						}, doctor.id || doctor.doctorId))]
					}),
					/* @__PURE__ */ jsxs("p", {
						className: "aad-count",
						children: [
							rankedDoctors.length,
							" of ",
							doctors.length,
							" approved doctors shown"
						]
					})
				]
			})
		]
	});
}
//#endregion
export { AdminAssignDoctor as default };
