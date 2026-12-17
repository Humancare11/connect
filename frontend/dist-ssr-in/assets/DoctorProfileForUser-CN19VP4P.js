import { t as api } from "./api-Hy3yifFV.js";
import { r as setPageHints } from "./bookingSource-DwHOEJPz.js";
import { M as useAuth, j as useDoctorAuth, u as SEO } from "../entry-server.js";
import { t as usePrerendered } from "./prerenderData-DXdvMMKy.js";
import { t as useCurrency } from "./useCurrency-B4rV_i7c.js";
/* empty css                       */
import { useNavigate, useParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { Country, State } from "country-state-city";
//#region src/pages/doctors/DoctorProfileForUser.jsx
var getCountryName = (isoCode) => {
	if (!isoCode) return "";
	return Country.getCountryByCode(isoCode)?.name || isoCode;
};
var getStateName = (stateIsoCode, countryIsoCode) => {
	if (!stateIsoCode || !countryIsoCode) return "";
	return State.getStateByCodeAndCountry(stateIsoCode, countryIsoCode)?.name || stateIsoCode;
};
var StarIcon = ({ filled }) => /* @__PURE__ */ jsx("svg", {
	width: "13",
	height: "13",
	viewBox: "0 0 24 24",
	fill: filled ? "#f59e0b" : "none",
	stroke: "#f59e0b",
	strokeWidth: "2",
	children: /* @__PURE__ */ jsx("polygon", { points: "12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" })
});
var icons = {
	pin: /* @__PURE__ */ jsxs("svg", {
		width: "13",
		height: "13",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		children: [/* @__PURE__ */ jsx("path", { d: "M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" }), /* @__PURE__ */ jsx("circle", {
			cx: "12",
			cy: "10",
			r: "3"
		})]
	}),
	grad: /* @__PURE__ */ jsxs("svg", {
		width: "14",
		height: "14",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		children: [/* @__PURE__ */ jsx("path", { d: "M22 10v6M2 10l10-5 10 5-10 5z" }), /* @__PURE__ */ jsx("path", { d: "M6 12v5c3 3 9 3 12 0v-5" })]
	}),
	brief: /* @__PURE__ */ jsxs("svg", {
		width: "14",
		height: "14",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		children: [/* @__PURE__ */ jsx("rect", {
			x: "2",
			y: "7",
			width: "20",
			height: "14",
			rx: "2"
		}), /* @__PURE__ */ jsx("path", { d: "M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" })]
	}),
	video: /* @__PURE__ */ jsxs("svg", {
		width: "16",
		height: "16",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		children: [/* @__PURE__ */ jsx("polygon", { points: "23 7 16 12 23 17 23 7" }), /* @__PURE__ */ jsx("rect", {
			x: "1",
			y: "5",
			width: "15",
			height: "14",
			rx: "2"
		})]
	}),
	share: /* @__PURE__ */ jsxs("svg", {
		width: "16",
		height: "16",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		children: [
			/* @__PURE__ */ jsx("circle", {
				cx: "18",
				cy: "5",
				r: "3"
			}),
			/* @__PURE__ */ jsx("circle", {
				cx: "6",
				cy: "12",
				r: "3"
			}),
			/* @__PURE__ */ jsx("circle", {
				cx: "18",
				cy: "19",
				r: "3"
			}),
			/* @__PURE__ */ jsx("line", {
				x1: "8.59",
				y1: "13.51",
				x2: "15.42",
				y2: "17.49"
			}),
			/* @__PURE__ */ jsx("line", {
				x1: "15.41",
				y1: "6.51",
				x2: "8.59",
				y2: "10.49"
			})
		]
	}),
	rx: /* @__PURE__ */ jsxs("svg", {
		width: "16",
		height: "16",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		children: [
			/* @__PURE__ */ jsx("path", { d: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" }),
			/* @__PURE__ */ jsx("polyline", { points: "14 2 14 8 20 8" }),
			/* @__PURE__ */ jsx("line", {
				x1: "16",
				y1: "13",
				x2: "8",
				y2: "13"
			}),
			/* @__PURE__ */ jsx("line", {
				x1: "16",
				y1: "17",
				x2: "8",
				y2: "17"
			})
		]
	}),
	support: /* @__PURE__ */ jsxs("svg", {
		width: "16",
		height: "16",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		children: [
			/* @__PURE__ */ jsx("circle", {
				cx: "12",
				cy: "12",
				r: "10"
			}),
			/* @__PURE__ */ jsx("circle", {
				cx: "12",
				cy: "12",
				r: "4"
			}),
			/* @__PURE__ */ jsx("line", {
				x1: "4.93",
				y1: "4.93",
				x2: "9.17",
				y2: "9.17"
			}),
			/* @__PURE__ */ jsx("line", {
				x1: "14.83",
				y1: "14.83",
				x2: "19.07",
				y2: "19.07"
			}),
			/* @__PURE__ */ jsx("line", {
				x1: "14.83",
				y1: "9.17",
				x2: "19.07",
				y2: "4.93"
			}),
			/* @__PURE__ */ jsx("line", {
				x1: "4.93",
				y1: "19.07",
				x2: "9.17",
				y2: "14.83"
			})
		]
	}),
	chat: /* @__PURE__ */ jsx("svg", {
		width: "16",
		height: "16",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		children: /* @__PURE__ */ jsx("path", { d: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" })
	}),
	copy: /* @__PURE__ */ jsxs("svg", {
		width: "13",
		height: "13",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		children: [/* @__PURE__ */ jsx("rect", {
			x: "9",
			y: "9",
			width: "13",
			height: "13",
			rx: "2"
		}), /* @__PURE__ */ jsx("path", { d: "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" })]
	}),
	check: /* @__PURE__ */ jsx("svg", {
		width: "13",
		height: "13",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2.5",
		children: /* @__PURE__ */ jsx("polyline", { points: "20 6 9 17 4 12" })
	}),
	tag: /* @__PURE__ */ jsxs("svg", {
		width: "12",
		height: "12",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		children: [/* @__PURE__ */ jsx("path", { d: "M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" }), /* @__PURE__ */ jsx("line", {
			x1: "7",
			y1: "7",
			x2: "7.01",
			y2: "7"
		})]
	}),
	back: /* @__PURE__ */ jsx("svg", {
		width: "16",
		height: "16",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		children: /* @__PURE__ */ jsx("path", {
			d: "M15 18l-6-6 6-6",
			strokeLinecap: "round"
		})
	})
};
var days = [
	"Monday",
	"Tuesday",
	"Wednesday",
	"Thursday",
	"Friday",
	"Saturday",
	"Sunday"
];
function SectionHeader({ icon, label }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "dpfu-section-header",
		children: [/* @__PURE__ */ jsx("div", {
			className: "dpfu-section-icon",
			children: icon
		}), /* @__PURE__ */ jsx("span", {
			className: "dpfu-section-label",
			children: label
		})]
	});
}
function getInitials(name) {
	if (!name) return "DR";
	return name.replace(/^Dr\.?\s*/i, "").trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "DR";
}
function extractDoctorId(raw) {
	if (!raw) return null;
	let match = raw.match(/^(\d{5})/);
	if (match) return match[1];
	match = raw.match(/^([a-f0-9]{24})/i);
	if (match) return match[1];
	return null;
}
function DoctorSeo({ doctor }) {
	const name = String(doctor?.name || "").trim();
	const specialty = String(doctor?.specialty || "").trim();
	return /* @__PURE__ */ jsx(SEO, {
		title: name ? `${[name, specialty].filter(Boolean).join(" | ")} | Humancare Connect` : "Doctor profile | Humancare Connect",
		robots: "noindex, nofollow"
	});
}
function DoctorProfileForUser({ legacyId = false, adminView = false, showOwnProfile = false }) {
	const { id, slug } = useParams();
	const navigate = useNavigate();
	const { user } = useAuth();
	const { doctor: currentDoctor } = useDoctorAuth();
	const prerendered = usePrerendered(slug ? `doctor:${slug}` : "");
	const skipFirstFetch = useRef(Boolean(prerendered));
	const [doctor, setDoctor] = useState(prerendered);
	const [loading, setLoading] = useState(!prerendered);
	const [error, setError] = useState(null);
	const [attempt, setAttempt] = useState(0);
	const { formatPrice } = useCurrency();
	const [expanded, setExpanded] = useState(false);
	useEffect(() => {
		if (skipFirstFetch.current) {
			skipFirstFetch.current = false;
			return;
		}
		setLoading(true);
		if ((showOwnProfile || adminView) && currentDoctor) {
			setDoctor(currentDoctor);
			setLoading(false);
			return;
		}
		if (legacyId && id) api.get(`/api/doctor/${id}`).then((res) => setDoctor(res.data)).catch(() => setError("Could not load doctor profile. Please try again.")).finally(() => setLoading(false));
		else {
			const extracted = extractDoctorId(slug);
			if (!extracted) {
				setError("Invalid profile URL.");
				setLoading(false);
				return;
			}
			if (extracted.length === 24) {
				api.get(`/api/doctor/${extracted}`).then((res) => setDoctor(res.data)).catch(() => setError("Could not load doctor profile. Please try again.")).finally(() => setLoading(false));
				return;
			}
			api.get(`/api/doctor/profile/${extracted}`).then((res) => setDoctor(res.data)).catch(() => setError("Could not load doctor profile. Please try again.")).finally(() => setLoading(false));
		}
	}, [
		id,
		slug,
		legacyId,
		attempt
	]);
	const doctorName = doctor?.name;
	useEffect(() => {
		if (doctorName) setPageHints(window.location.pathname, { doctorName });
	}, [doctorName]);
	const handleBook = () => {
		if (!user) {
			navigate("/login", { state: {
				from: "/book-appointment",
				doctor
			} });
			return;
		}
		navigate("/book-appointment", { state: { doctor } });
	};
	if (loading) return /* @__PURE__ */ jsxs("div", {
		className: "dpfu-loading",
		children: [/* @__PURE__ */ jsx(DoctorSeo, { doctor: null }), /* @__PURE__ */ jsxs("div", {
			className: "dpfu-loading-inner",
			children: [/* @__PURE__ */ jsx("div", { className: "dpfu-spinner" }), /* @__PURE__ */ jsx("p", {
				className: "dpfu-loading-text",
				children: "Loading profile…"
			})]
		})]
	});
	if (error || !doctor) return /* @__PURE__ */ jsxs("div", {
		className: "dpfu-error",
		children: [/* @__PURE__ */ jsx(DoctorSeo, { doctor: null }), /* @__PURE__ */ jsxs("div", {
			className: "dpfu-error-inner",
			children: [
				/* @__PURE__ */ jsx("p", {
					className: "dpfu-error-emoji",
					children: "⚠️"
				}),
				/* @__PURE__ */ jsx("h2", { children: "Profile not found" }),
				/* @__PURE__ */ jsx("p", { children: error || "This doctor profile could not be loaded." }),
				error && error !== "Invalid profile URL." && /* @__PURE__ */ jsx("button", {
					onClick: () => {
						setError(null);
						setAttempt((n) => n + 1);
					},
					className: "dpfu-error-btn",
					children: "Try again"
				}),
				/* @__PURE__ */ jsx("button", {
					onClick: () => navigate("/find-a-doctor"),
					className: "dpfu-error-btn",
					children: "Back to Doctors"
				})
			]
		})]
	});
	const initials = getInitials(doctor.name);
	const price = typeof doctor.price === "number" ? doctor.price : Number(doctor.price) || 0;
	const rating = doctor.rating ?? 4.8;
	const filledStars = Math.round(rating);
	const tags = [doctor.specialty, doctor.subSpecialty].filter(Boolean);
	const locationParts = [
		doctor.city,
		getStateName(doctor.state, doctor.country),
		getCountryName(doctor.country)
	].filter(Boolean).join(", ");
	const aboutFull = doctor.about || "";
	const aboutShort = aboutFull.length > 200 ? aboutFull.slice(0, 200) + "…" : aboutFull;
	const educationEntries = [];
	if (doctor.medicalSchool) educationEntries.push({
		school: doctor.medicalSchool,
		degree: doctor.degree || "",
		years: ""
	});
	else if (doctor.degree) educationEntries.push({
		school: "Medical School",
		degree: doctor.degree,
		years: ""
	});
	const experienceEntries = [];
	if (doctor.clinicName) experienceEntries.push({
		place: doctor.clinicName + (doctor.clinicAddress ? ` · ${doctor.clinicAddress}` : ""),
		period: `${doctor.experience ? doctor.experience + "+ years" : ""}`,
		active: true
	});
	else if (doctor.experience) experienceEntries.push({
		place: doctor.specialty || "Medical Practice",
		period: `${doctor.experience}+ years of experience`,
		active: true
	});
	const todayName = days[(/* @__PURE__ */ new Date()).getDay() === 0 ? 6 : (/* @__PURE__ */ new Date()).getDay() - 1];
	const todayDate = (/* @__PURE__ */ new Date()).toLocaleDateString("en-IN", {
		day: "numeric",
		month: "long",
		year: "numeric"
	});
	const avail = doctor.availability;
	const hasAvailability = avail && typeof avail === "object" && Object.keys(avail).length > 0;
	const isDayAvailable = (day) => hasAvailability ? !!avail[day]?.enabled : true;
	const getDayTimes = (day) => {
		if (!hasAvailability || !avail[day]?.enabled) return null;
		const blocks = avail[day]?.blocks;
		if (!blocks?.length) return null;
		const fmt = (t) => {
			const [h, m] = t.split(":");
			const hh = parseInt(h, 10);
			return `${hh % 12 || 12}${m !== "00" ? `:${m}` : ""}${hh >= 12 ? "pm" : "am"}`;
		};
		return blocks.map((b) => `${fmt(b.start)}–${fmt(b.end)}`).join(", ");
	};
	const isTodayAvailable = isDayAvailable(todayName);
	const consultItems = [
		{
			icon: icons.video,
			text: doctor.consultationMode ? `${doctor.consultationMode} consultation` : "Video, audio, or chat"
		},
		{
			icon: icons.share,
			text: "Share reports securely"
		},
		{
			icon: icons.rx,
			text: "Prescriptions & sick notes included"
		},
		{
			icon: icons.support,
			text: "24/7 customer support"
		},
		{
			icon: icons.chat,
			text: "Free follow-up question"
		}
	];
	return /* @__PURE__ */ jsxs("div", {
		className: "dpfu-root",
		children: [/* @__PURE__ */ jsx(DoctorSeo, { doctor }), /* @__PURE__ */ jsxs("div", {
			className: "dpfu-wrapper",
			children: [
				/* @__PURE__ */ jsxs("button", {
					onClick: () => adminView ? navigate("/admin-dashboard/our-doctors") : navigate(-1),
					className: "dpfu-back-btn",
					children: [
						icons.back,
						" ",
						adminView ? "Back to Our Doctors" : "Back to results"
					]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "dpfu-hero-card",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "dpfu-hero-banner",
						children: [
							/* @__PURE__ */ jsx("div", { className: "dpfu-hero-pattern" }),
							doctor.verified && /* @__PURE__ */ jsxs("div", {
								className: "dpfu-verified-badge",
								children: [/* @__PURE__ */ jsxs("svg", {
									width: "14",
									height: "14",
									viewBox: "0 0 24 24",
									fill: "none",
									children: [/* @__PURE__ */ jsx("path", {
										d: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
										fill: "#7ee8c2"
									}), /* @__PURE__ */ jsx("polyline", {
										points: "9 12 11 14 15 10",
										stroke: "#0f2d5e",
										strokeWidth: "2",
										fill: "none"
									})]
								}), "Platform Verified"]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "dpfu-avatar-row",
								children: [/* @__PURE__ */ jsx("div", {
									className: "dpfu-avatar",
									children: initials
								}), /* @__PURE__ */ jsxs("div", {
									className: "dpfu-hero-info",
									children: [
										/* @__PURE__ */ jsxs("h1", { children: ["Dr. ", doctor.name] }),
										doctor.doctorId && /* @__PURE__ */ jsxs("div", {
											className: "dpfu-doctor-id-badge",
											children: [/* @__PURE__ */ jsx("span", {
												className: "dpfu-id-label",
												children: "ID"
											}), /* @__PURE__ */ jsx("span", {
												className: "dpfu-id-value",
												children: doctor.doctorId
											})]
										}),
										locationParts && /* @__PURE__ */ jsxs("div", {
											className: "dpfu-location",
											children: [
												icons.pin,
												" ",
												locationParts
											]
										}),
										tags.length > 0 && /* @__PURE__ */ jsx("div", {
											className: "dpfu-hero-tags",
											children: tags.map((t) => /* @__PURE__ */ jsx("span", {
												className: "dpfu-hero-tag",
												children: t
											}, t))
										})
									]
								})]
							})
						]
					}), /* @__PURE__ */ jsxs("div", {
						className: "dpfu-stats-strip",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "dpfu-stats-row",
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: "dpfu-rating-box",
									children: [/* @__PURE__ */ jsx("span", {
										className: "dpfu-rating-value",
										children: rating
									}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
										className: "dpfu-stars",
										children: [
											1,
											2,
											3,
											4,
											5
										].map((i) => /* @__PURE__ */ jsx(StarIcon, { filled: i <= filledStars }, i))
									}), /* @__PURE__ */ jsx("div", {
										className: "dpfu-rating-label",
										children: "Rating"
									})] })]
								}),
								doctor.experience > 0 && /* @__PURE__ */ jsxs("div", {
									className: "dpfu-exp-box",
									children: [/* @__PURE__ */ jsxs("div", {
										className: "dpfu-exp-value",
										children: [doctor.experience, "+"]
									}), /* @__PURE__ */ jsx("div", {
										className: "dpfu-exp-label",
										children: "Years Exp."
									})]
								}),
								tags.length > 0 && /* @__PURE__ */ jsx("div", { className: "dpfu-vdivider" }),
								tags.length > 0 && /* @__PURE__ */ jsx("div", {
									className: "dpfu-specialty-tags",
									children: tags.map((t) => /* @__PURE__ */ jsxs("span", {
										className: "dpfu-specialty-tag",
										children: [
											icons.tag,
											" ",
											t
										]
									}, t))
								})
							]
						}), doctor.languages?.length > 0 && /* @__PURE__ */ jsxs("div", {
							className: "dpfu-languages-row",
							children: [/* @__PURE__ */ jsx("span", {
								className: "dpfu-lang-label",
								children: "Languages"
							}), doctor.languages.map((l) => /* @__PURE__ */ jsx("span", {
								className: "dpfu-lang-tag",
								children: l
							}, l))]
						})]
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "dpfu-body-grid",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "dpfu-left-col",
						children: [
							aboutFull && /* @__PURE__ */ jsxs("div", {
								className: "dpfu-card",
								children: [
									/* @__PURE__ */ jsx(SectionHeader, {
										icon: icons.chat,
										label: "Professional Summary"
									}),
									/* @__PURE__ */ jsx("p", {
										className: "dpfu-about-text",
										children: expanded ? aboutFull : aboutShort
									}),
									aboutFull.length > 200 && /* @__PURE__ */ jsx("button", {
										onClick: () => setExpanded(!expanded),
										className: "dpfu-read-more-btn",
										children: expanded ? "Show less ↑" : "Read more ↓"
									})
								]
							}),
							educationEntries.length > 0 && /* @__PURE__ */ jsxs("div", {
								className: "dpfu-card",
								children: [/* @__PURE__ */ jsx(SectionHeader, {
									icon: icons.grad,
									label: "Education"
								}), educationEntries.map((e, i, arr) => /* @__PURE__ */ jsxs("div", {
									className: "dpfu-timeline-item",
									children: [/* @__PURE__ */ jsxs("div", {
										className: "dpfu-timeline-track",
										children: [/* @__PURE__ */ jsx("div", { className: "dpfu-timeline-dot" }), i < arr.length - 1 && /* @__PURE__ */ jsx("div", { className: "dpfu-timeline-line" })]
									}), /* @__PURE__ */ jsxs("div", {
										className: "dpfu-timeline-content",
										children: [
											/* @__PURE__ */ jsx("p", {
												className: "dpfu-timeline-title",
												children: e.school
											}),
											e.degree && /* @__PURE__ */ jsx("p", {
												className: "dpfu-timeline-sub",
												children: e.degree
											}),
											e.years && /* @__PURE__ */ jsx("p", {
												className: "dpfu-timeline-years",
												children: e.years
											})
										]
									})]
								}, i))]
							}),
							experienceEntries.length > 0 && /* @__PURE__ */ jsxs("div", {
								className: "dpfu-card",
								children: [/* @__PURE__ */ jsx(SectionHeader, {
									icon: icons.brief,
									label: "Experience"
								}), experienceEntries.map((e, i, arr) => /* @__PURE__ */ jsxs("div", {
									className: "dpfu-timeline-item",
									children: [/* @__PURE__ */ jsxs("div", {
										className: "dpfu-timeline-track",
										children: [/* @__PURE__ */ jsx("div", { className: `dpfu-timeline-dot ${e.active ? "dpfu-timeline-dot--active" : "dpfu-timeline-dot--inactive"}` }), i < arr.length - 1 && /* @__PURE__ */ jsx("div", { className: "dpfu-timeline-line" })]
									}), /* @__PURE__ */ jsxs("div", {
										className: "dpfu-timeline-content",
										children: [
											/* @__PURE__ */ jsx("p", {
												className: "dpfu-timeline-title",
												children: e.place
											}),
											e.period && /* @__PURE__ */ jsx("p", {
												className: `dpfu-timeline-sub ${e.active ? "dpfu-timeline-sub--active" : ""}`,
												children: e.period
											}),
											e.active && /* @__PURE__ */ jsx("span", {
												className: "dpfu-current-badge",
												children: "Current"
											})
										]
									})]
								}, i))]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "dpfu-card",
								children: [
									/* @__PURE__ */ jsx(SectionHeader, {
										icon: icons.video,
										label: "Weekly Availability"
									}),
									doctor.timezone && /* @__PURE__ */ jsxs("p", {
										className: "dpfu-tz-note",
										children: ["Timezone: ", doctor.timezone]
									}),
									/* @__PURE__ */ jsx("div", {
										className: "dpfu-avail-grid",
										children: days.map((day) => {
											const isToday = day === todayName;
											const available = isDayAvailable(day);
											const times = getDayTimes(day);
											const dayClass = isToday && available ? "dpfu-avail-day--today" : available ? "dpfu-avail-day--available" : "dpfu-avail-day--off";
											const nameClass = isToday && available ? "dpfu-avail-day-name--today" : available ? "dpfu-avail-day-name--available" : "dpfu-avail-day-name--off";
											const timeClass = isToday && available ? "dpfu-avail-day-time--today" : available ? "dpfu-avail-day-time--available" : "dpfu-avail-day-time--off";
											return /* @__PURE__ */ jsxs("div", {
												className: `dpfu-avail-day ${dayClass}`,
												children: [/* @__PURE__ */ jsx("p", {
													className: `dpfu-avail-day-name ${nameClass}`,
													children: day.slice(0, 3)
												}), /* @__PURE__ */ jsx("p", {
													className: `dpfu-avail-day-time ${timeClass}`,
													children: available ? times || "Available" : "Off"
												})]
											}, day);
										})
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "dpfu-avail-status",
										children: [/* @__PURE__ */ jsx("div", { className: `dpfu-avail-dot ${isTodayAvailable ? "dpfu-avail-dot--on" : "dpfu-avail-dot--off"}` }), /* @__PURE__ */ jsx("span", {
											className: isTodayAvailable ? "dpfu-avail-status-text--on" : "dpfu-avail-status-text--off",
											children: isTodayAvailable ? `Available Today · ${todayDate}` : `Not available today · ${todayDate}`
										})]
									})
								]
							})
						]
					}), /* @__PURE__ */ jsx("div", {
						className: "dpfu-sidebar",
						children: /* @__PURE__ */ jsxs("div", {
							className: "dpfu-sidebar-card",
							children: [
								/* @__PURE__ */ jsx("p", {
									className: "dpfu-sidebar-title",
									children: "Consultation Details"
								}),
								/* @__PURE__ */ jsx("div", {
									className: "dpfu-consult-list",
									children: consultItems.map((item, i) => /* @__PURE__ */ jsxs("div", {
										className: "dpfu-consult-item",
										children: [/* @__PURE__ */ jsx("div", {
											className: "dpfu-consult-icon",
											children: item.icon
										}), /* @__PURE__ */ jsx("span", {
											className: "dpfu-consult-text",
											children: item.text
										})]
									}, i))
								}),
								/* @__PURE__ */ jsx("div", { className: "dpfu-sidebar-divider" }),
								/* @__PURE__ */ jsxs("div", {
									className: "dpfu-fee-row",
									children: [/* @__PURE__ */ jsx("span", {
										className: "dpfu-fee-label",
										children: "Consult Fee"
									}), /* @__PURE__ */ jsxs("div", {
										className: "dpfu-fee-value",
										children: [/* @__PURE__ */ jsx("span", {
											className: "dpfu-fee-amount",
											children: formatPrice(price, doctor.feeCurrency || "USD")
										}), /* @__PURE__ */ jsx("div", {
											className: "dpfu-fee-per",
											children: "per session"
										})]
									})]
								}),
								/* @__PURE__ */ jsx("button", {
									onClick: handleBook,
									className: "dpfu-book-btn",
									children: "Book Appointment"
								}),
								/* @__PURE__ */ jsx("p", {
									className: "dpfu-book-disclaimer",
									children: "No hidden charges · Instant confirmation"
								})
							]
						})
					})]
				})
			]
		})]
	});
}
//#endregion
export { DoctorProfileForUser as default };
