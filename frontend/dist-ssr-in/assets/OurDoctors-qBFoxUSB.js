import { t as api } from "./api-Hy3yifFV.js";
/* empty css                        */
import { n as useDoctorFilters, t as DoctorFilters } from "./DoctorFilters-C9GDfZDZ.js";
import { useEffect, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { Country } from "country-state-city";
//#region src/pages/admin/OurDoctors.jsx
function getCountryName(isoCode) {
	if (!isoCode) return "";
	return Country.getCountryByCode(isoCode)?.name || isoCode;
}
function OurDoctors() {
	const [doctors, setDoctors] = useState([]);
	const [loading, setLoading] = useState(true);
	const [search, setSearch] = useState("");
	const [filter, setFilter] = useState("all");
	const doctorFilters = useDoctorFilters(doctors);
	useEffect(() => {
		api.get("/api/admin/approved-doctors").then((res) => setDoctors(res.data || [])).catch(console.error).finally(() => setLoading(false));
	}, []);
	const specializations = [...new Set(doctors.map((d) => d.specialization).filter(Boolean))].sort();
	const displayed = doctorFilters.applyFilters(doctors).filter((d) => {
		const name = `${d.firstName || ""} ${d.surname || ""}`.trim() || d.doctorId?.name || "";
		const email = d.email || d.doctorId?.email || "";
		const id = String(d.doctorId?.doctorId || "");
		const q = search.trim().toLowerCase();
		const matchSearch = !q || name.toLowerCase().includes(q) || email.toLowerCase().includes(q) || id.includes(q);
		const matchFilter = filter === "all" || d.specialization === filter;
		return matchSearch && matchFilter;
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "adp-doctors-page",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "adp-header",
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "adp-eyebrow",
					children: "Admin Panel"
				}),
				/* @__PURE__ */ jsx("h1", {
					className: "adp-title",
					children: "Our Doctors"
				}),
				/* @__PURE__ */ jsx("p", {
					className: "adp-sub",
					children: "All approved and active doctors on the platform."
				})
			]
		}), /* @__PURE__ */ jsxs("div", {
			className: "adp-card",
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "adp-card-header",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "adp-tabs",
						children: [/* @__PURE__ */ jsxs("button", {
							className: `adp-tab ${filter === "all" ? "active" : ""}`,
							onClick: () => setFilter("all"),
							children: ["All ", /* @__PURE__ */ jsx("span", {
								className: "adp-tab-count",
								children: doctors.length
							})]
						}), specializations.slice(0, 5).map((sp) => /* @__PURE__ */ jsx("button", {
							className: `adp-tab ${filter === sp ? "active" : ""}`,
							onClick: () => setFilter(sp),
							children: sp
						}, sp))]
					}), /* @__PURE__ */ jsxs("div", {
						className: "adp-search",
						children: [/* @__PURE__ */ jsxs("svg", {
							width: "14",
							height: "14",
							viewBox: "0 0 24 24",
							fill: "none",
							stroke: "currentColor",
							strokeWidth: "2",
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
							"aria-label": "Search doctors",
							placeholder: "Search by name, email or Doctor ID…",
							value: search,
							onChange: (e) => setSearch(e.target.value)
						})]
					})]
				}),
				/* @__PURE__ */ jsx(DoctorFilters, { ...doctorFilters }),
				loading ? /* @__PURE__ */ jsxs("div", {
					className: "adp-loading",
					children: [/* @__PURE__ */ jsx("div", { className: "adp-spinner" }), /* @__PURE__ */ jsx("p", { children: "Loading doctors…" })]
				}) : displayed.length === 0 ? /* @__PURE__ */ jsxs("div", {
					className: "adp-empty",
					children: [
						/* @__PURE__ */ jsx("div", {
							className: "adp-empty-icon",
							children: "🩺"
						}),
						/* @__PURE__ */ jsx("h3", { children: "No doctors found" }),
						/* @__PURE__ */ jsx("p", { children: search || filter !== "all" || doctorFilters.active ? "Try adjusting your search or filter." : "No doctors have been approved yet." })
					]
				}) : /* @__PURE__ */ jsx("div", {
					className: "adp-table-wrap",
					children: /* @__PURE__ */ jsxs("table", {
						className: "adp-table",
						children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
							/* @__PURE__ */ jsx("th", { children: "Sr No" }),
							/* @__PURE__ */ jsx("th", { children: "Doctor ID" }),
							/* @__PURE__ */ jsx("th", { children: "Doctor" }),
							/* @__PURE__ */ jsx("th", { children: "Country" }),
							/* @__PURE__ */ jsx("th", { children: "Specialization" }),
							/* @__PURE__ */ jsx("th", { children: "Fees" }),
							/* @__PURE__ */ jsx("th", { children: "Mobile Number" }),
							/* @__PURE__ */ jsx("th", { children: "Action" }),
							/* @__PURE__ */ jsx("th", { children: "Status" })
						] }) }), /* @__PURE__ */ jsx("tbody", { children: displayed.map((d, idx) => {
							const name = `${d.firstName || ""} ${d.surname || ""}`.trim() || d.doctorId?.name || "—";
							const email = d.email || d.doctorId?.email || "";
							const phone = [d.countryCode, d.phoneNumber].filter(Boolean).join(" ");
							return /* @__PURE__ */ jsxs("tr", { children: [
								/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("span", {
									style: {
										fontSize: 13,
										fontWeight: 600,
										color: "#64748b"
									},
									children: idx + 1
								}) }),
								/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("span", {
									style: {
										fontWeight: 700,
										fontSize: 13,
										color: "#223a5e",
										background: "#eff6ff",
										padding: "3px 10px",
										borderRadius: 8,
										letterSpacing: 1,
										border: "1px solid #bfdbfe"
									},
									children: d.doctorId?.doctorId || "—"
								}) }),
								/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsxs("div", {
									style: {
										display: "flex",
										alignItems: "center",
										gap: 10
									},
									children: [/* @__PURE__ */ jsx("div", {
										className: "adp-avatar",
										children: name[0]?.toUpperCase() || "D"
									}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("div", {
										style: {
											fontWeight: 600,
											color: "#0f172a"
										},
										children: ["Dr. ", name]
									}), /* @__PURE__ */ jsx("div", {
										style: {
											fontSize: 12,
											color: "#94a3b8"
										},
										children: email
									})] })]
								}) }),
								/* @__PURE__ */ jsx("td", { children: getCountryName(d.country) || /* @__PURE__ */ jsx("span", {
									style: { color: "#94a3b8" },
									children: "—"
								}) }),
								/* @__PURE__ */ jsx("td", { children: d.specialization ? /* @__PURE__ */ jsx("span", {
									style: {
										background: "#f0fdf4",
										color: "#166534",
										padding: "3px 10px",
										borderRadius: 8,
										fontSize: 12,
										fontWeight: 600
									},
									children: d.specialization
								}) : /* @__PURE__ */ jsx("span", {
									style: { color: "#94a3b8" },
									children: "—"
								}) }),
								/* @__PURE__ */ jsx("td", { children: d.consultantFees ? /* @__PURE__ */ jsxs("span", {
									style: {
										fontWeight: 700,
										color: "#0c8b7a"
									},
									children: ["$", d.consultantFees]
								}) : /* @__PURE__ */ jsx("span", {
									style: { color: "#94a3b8" },
									children: "—"
								}) }),
								/* @__PURE__ */ jsx("td", {
									className: "adp-span",
									children: phone ? /* @__PURE__ */ jsx("span", {
										style: {
											fontFamily: "var(--font-secondary)",
											fontVariantNumeric: "tabular-nums",
											fontSize: 13
										},
										children: phone
									}) : /* @__PURE__ */ jsx("span", {
										style: { color: "#94a3b8" },
										children: "—"
									})
								}),
								/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("a", {
									className: "adp-btn adp-btn--view",
									href: `/admin-dashboard/doctor-profile/${d._id}?from=our-doctors`,
									target: "_blank",
									rel: "noopener noreferrer",
									children: "View Profile"
								}) }),
								/* @__PURE__ */ jsx("td", {
									className: "adp-end",
									children: /* @__PURE__ */ jsxs("span", {
										style: {
											display: "inline-flex",
											alignItems: "center",
											gap: 6,
											fontSize: 12,
											fontWeight: 600,
											color: d.isOnline ? "#166534" : "#991b1b",
											background: d.isOnline ? "#f0fdf4" : "#fef2f2",
											border: `1px solid ${d.isOnline ? "#bbf7d0" : "#fecaca"}`,
											padding: "3px 10px",
											borderRadius: 999
										},
										children: [/* @__PURE__ */ jsx("span", { style: {
											width: 8,
											height: 8,
											borderRadius: "50%",
											background: d.isOnline ? "#22c55e" : "#ef4444",
											display: "inline-block"
										} }), d.isOnline ? "Online" : "Offline"]
									})
								})
							] }, d._id);
						}) })]
					})
				})
			]
		})]
	});
}
//#endregion
export { OurDoctors as default };
