import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/user/LabAppointments.jsx
function LabAppointments() {
	const [labAppointments, setLabAppointments] = useState([]);
	const [loading, setLoading] = useState(true);
	useEffect(() => {
		setTimeout(() => {
			setLabAppointments([]);
			setLoading(false);
		}, 1e3);
	}, []);
	return /* @__PURE__ */ jsxs("div", {
		className: "lab-appointments-page",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "page-header",
				children: [/* @__PURE__ */ jsx("h1", {
					className: "page-title",
					children: "Lab Appointments"
				}), /* @__PURE__ */ jsx("p", {
					className: "page-subtitle",
					children: "Manage your laboratory test appointments"
				})]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "quick-actions",
				children: /* @__PURE__ */ jsxs(Link, {
					to: "/medical-services",
					className: "btn-primary",
					children: [/* @__PURE__ */ jsx("span", {
						className: "btn-icon",
						children: "🧪"
					}), "Book Lab Test"]
				})
			}),
			/* @__PURE__ */ jsx("div", {
				className: "section-card",
				children: loading ? /* @__PURE__ */ jsxs("div", {
					className: "loading-state",
					children: [/* @__PURE__ */ jsx("div", { className: "spinner" }), /* @__PURE__ */ jsx("p", { children: "Loading your lab appointments..." })]
				}) : labAppointments.length === 0 ? /* @__PURE__ */ jsxs("div", {
					className: "empty-state",
					children: [
						/* @__PURE__ */ jsx("div", {
							className: "empty-icon",
							children: "🧪"
						}),
						/* @__PURE__ */ jsx("h4", { children: "No lab appointments yet" }),
						/* @__PURE__ */ jsx("p", { children: "Schedule your first laboratory test for comprehensive health checkups." }),
						/* @__PURE__ */ jsx(Link, {
							to: "/medical-services",
							className: "btn-primary",
							children: "Browse Lab Tests"
						})
					]
				}) : /* @__PURE__ */ jsx("div", {
					className: "appointments-list",
					children: labAppointments.map((appointment) => /* @__PURE__ */ jsxs("div", {
						className: "appointment-card",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "appointment-header",
								children: [/* @__PURE__ */ jsxs("div", {
									className: "lab-info",
									children: [/* @__PURE__ */ jsx("div", {
										className: "lab-avatar",
										children: "🧪"
									}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h4", { children: appointment.testName }), /* @__PURE__ */ jsx("p", { children: appointment.labName })] })]
								}), /* @__PURE__ */ jsx("span", {
									className: `status-badge ${appointment.status}`,
									children: appointment.status
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "appointment-details",
								children: [
									/* @__PURE__ */ jsxs("div", {
										className: "detail-item",
										children: [/* @__PURE__ */ jsx("span", {
											className: "label",
											children: "Date:"
										}), /* @__PURE__ */ jsx("span", { children: appointment.date })]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "detail-item",
										children: [/* @__PURE__ */ jsx("span", {
											className: "label",
											children: "Time:"
										}), /* @__PURE__ */ jsx("span", { children: appointment.time })]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "detail-item",
										children: [/* @__PURE__ */ jsx("span", {
											className: "label",
											children: "Location:"
										}), /* @__PURE__ */ jsx("span", { children: appointment.location })]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "detail-item",
										children: [/* @__PURE__ */ jsx("span", {
											className: "label",
											children: "Price:"
										}), /* @__PURE__ */ jsxs("span", { children: ["$", appointment.price] })]
									})
								]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "appointment-actions",
								children: [appointment.status === "upcoming" && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("button", {
									className: "btn-outline",
									children: "Reschedule"
								}), /* @__PURE__ */ jsx("button", {
									className: "btn-danger",
									children: "Cancel"
								})] }), appointment.status === "completed" && /* @__PURE__ */ jsx("button", {
									className: "btn-secondary",
									children: "View Results"
								})]
							})
						]
					}, appointment.id))
				})
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "section-card",
				children: [/* @__PURE__ */ jsx("h3", { children: "Popular Lab Tests" }), /* @__PURE__ */ jsxs("div", {
					className: "test-categories",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "test-category",
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "category-icon",
									children: "🩸"
								}),
								/* @__PURE__ */ jsx("h4", { children: "Blood Tests" }),
								/* @__PURE__ */ jsx("p", { children: "Complete blood count, lipid profile, diabetes screening" }),
								/* @__PURE__ */ jsx(Link, {
									to: "/medical-services",
									className: "btn-outline",
									children: "View Tests"
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "test-category",
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "category-icon",
									children: "🫀"
								}),
								/* @__PURE__ */ jsx("h4", { children: "Cardiac Tests" }),
								/* @__PURE__ */ jsx("p", { children: "ECG, echocardiography, stress tests" }),
								/* @__PURE__ */ jsx(Link, {
									to: "/medical-services",
									className: "btn-outline",
									children: "View Tests"
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "test-category",
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "category-icon",
									children: "🫁"
								}),
								/* @__PURE__ */ jsx("h4", { children: "Respiratory Tests" }),
								/* @__PURE__ */ jsx("p", { children: "Pulmonary function tests, chest X-rays" }),
								/* @__PURE__ */ jsx(Link, {
									to: "/medical-services",
									className: "btn-outline",
									children: "View Tests"
								})
							]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "test-category",
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "category-icon",
									children: "🦴"
								}),
								/* @__PURE__ */ jsx("h4", { children: "Bone & Joint Tests" }),
								/* @__PURE__ */ jsx("p", { children: "Density scans, arthritis markers" }),
								/* @__PURE__ */ jsx(Link, {
									to: "/medical-services",
									className: "btn-outline",
									children: "View Tests"
								})
							]
						})
					]
				})]
			})
		]
	});
}
//#endregion
export { LabAppointments as default };
