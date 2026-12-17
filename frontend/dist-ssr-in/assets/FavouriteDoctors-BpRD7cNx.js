import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/user/FavouriteDoctors.jsx
function FavouriteDoctors() {
	const [favouriteDoctors, setFavouriteDoctors] = useState([]);
	const [loading, setLoading] = useState(true);
	useEffect(() => {
		fetchFavouriteDoctors();
	}, []);
	const fetchFavouriteDoctors = async () => {
		try {
			setFavouriteDoctors([]);
		} catch (error) {
			console.error("Failed to fetch favourite doctors:", error);
		} finally {
			setLoading(false);
		}
	};
	const removeFavourite = async (doctorId) => {
		try {
			setFavouriteDoctors(favouriteDoctors.filter((doc) => doc._id !== doctorId));
		} catch (error) {
			console.error("Failed to remove favourite:", error);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "favourite-doctors-page",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "page-header",
				children: [/* @__PURE__ */ jsx("h1", {
					className: "page-title",
					children: "Favourite Doctors"
				}), /* @__PURE__ */ jsx("p", {
					className: "page-subtitle",
					children: "Your saved healthcare professionals"
				})]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "quick-actions",
				children: /* @__PURE__ */ jsxs(Link, {
					to: "/find-a-doctor",
					className: "btn-primary",
					children: [/* @__PURE__ */ jsx("span", {
						className: "btn-icon",
						children: "🔍"
					}), "Find More Doctors"]
				})
			}),
			/* @__PURE__ */ jsx("div", {
				className: "section-card",
				children: loading ? /* @__PURE__ */ jsxs("div", {
					className: "loading-state",
					children: [/* @__PURE__ */ jsx("div", { className: "spinner" }), /* @__PURE__ */ jsx("p", { children: "Loading your favourite doctors..." })]
				}) : favouriteDoctors.length === 0 ? /* @__PURE__ */ jsxs("div", {
					className: "empty-state",
					children: [
						/* @__PURE__ */ jsx("div", {
							className: "empty-icon",
							children: "❤️"
						}),
						/* @__PURE__ */ jsx("h4", { children: "No favourite doctors yet" }),
						/* @__PURE__ */ jsx("p", { children: "Start exploring doctors and add them to your favourites for quick access." }),
						/* @__PURE__ */ jsx(Link, {
							to: "/find-a-doctor",
							className: "btn-primary",
							children: "Browse Doctors"
						})
					]
				}) : /* @__PURE__ */ jsx("div", {
					className: "doctors-grid",
					children: favouriteDoctors.map((doctor) => /* @__PURE__ */ jsxs("div", {
						className: "doctor-card",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "doctor-header",
								children: [/* @__PURE__ */ jsx("div", {
									className: "doctor-avatar",
									children: doctor.name?.charAt(0) || "D"
								}), /* @__PURE__ */ jsx("div", {
									className: "doctor-actions",
									children: /* @__PURE__ */ jsx("button", {
										className: "btn-icon favourite",
										onClick: () => removeFavourite(doctor._id),
										title: "Remove from favourites",
										children: "❤️"
									})
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "doctor-info",
								children: [
									/* @__PURE__ */ jsx("h4", { children: doctor.name }),
									/* @__PURE__ */ jsx("p", {
										className: "specialization",
										children: doctor.specialization || "General Physician"
									}),
									/* @__PURE__ */ jsx("p", {
										className: "experience",
										children: doctor.experience ? `${doctor.experience} years experience` : "Experienced Professional"
									})
								]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "doctor-stats",
								children: [/* @__PURE__ */ jsxs("div", {
									className: "stat",
									children: [/* @__PURE__ */ jsx("span", {
										className: "stat-value",
										children: doctor.rating || "4.5"
									}), /* @__PURE__ */ jsx("span", {
										className: "stat-label",
										children: "Rating"
									})]
								}), /* @__PURE__ */ jsxs("div", {
									className: "stat",
									children: [/* @__PURE__ */ jsx("span", {
										className: "stat-value",
										children: doctor.reviews || "120"
									}), /* @__PURE__ */ jsx("span", {
										className: "stat-label",
										children: "Reviews"
									})]
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "doctor-actions",
								children: [/* @__PURE__ */ jsx(Link, {
									to: doctor.doctorId ? `/doctors/${doctor.doctorId}-${(doctor.name || "").replace(/^Dr\.?\s*/i, "").toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "") || "doctor"}` : `/find-a-doctor`,
									className: "btn-outline",
									children: "View Profile"
								}), /* @__PURE__ */ jsx(Link, {
									to: `/book-appointment?doctor=${doctor._id}`,
									className: "btn-primary",
									children: "Book Appointment"
								})]
							})
						]
					}, doctor._id))
				})
			}),
			favouriteDoctors.length > 0 && /* @__PURE__ */ jsxs("div", {
				className: "section-card",
				children: [
					/* @__PURE__ */ jsx("h3", { children: "Recommended for You" }),
					/* @__PURE__ */ jsx("p", { children: "Based on your favourite doctors, here are some similar professionals:" }),
					/* @__PURE__ */ jsx("div", {
						className: "suggestions-grid",
						children: /* @__PURE__ */ jsx("div", {
							className: "suggestion-card",
							children: /* @__PURE__ */ jsxs("div", {
								className: "suggestion-content",
								children: [
									/* @__PURE__ */ jsx("h4", { children: "Discover More Doctors" }),
									/* @__PURE__ */ jsx("p", { children: "Explore doctors in similar specializations" }),
									/* @__PURE__ */ jsx(Link, {
										to: "/find-a-doctor",
										className: "btn-secondary",
										children: "Explore Now"
									})
								]
							})
						})
					})
				]
			})
		]
	});
}
//#endregion
export { FavouriteDoctors as default };
