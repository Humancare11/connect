import { t as useModalA11y } from "./useModalA11y-Cd-5sCeX.js";
import { o as FAQ, u as SEO } from "../entry-server.js";
import { t as usePrefersReducedMotion } from "./usePrefersReducedMotion-DB0VBHsc.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { FaAnchor, FaBalanceScale, FaHotel } from "react-icons/fa";
import { MdHealthAndSafety } from "react-icons/md";
import { BsBuildingsFill } from "react-icons/bs";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectCoverflow, Pagination } from "swiper/modules";
//#endregion
//#region src/components/IndustrySlider.jsx
var industries$1 = [
	{
		id: 1,
		icon: /* @__PURE__ */ jsx(BsBuildingsFill, {}),
		tab: "Employee Health",
		tag: "EMPLOYEE HEALTH",
		title: "Corporate Healthcare Solutions",
		description: "Empower your workforce with convenient access to corporate telemedicine services, virtual healthcare solutions, and licensed healthcare providers. From routine medical consultations to preventive care and mental health support, Humancare Connect helps organizations build healthier, more productive teams through one secure telemedicine platform.",
		features: [
			"24/7 Telehealth Consultations",
			"Mental Health & Wellness Support",
			"Preventive Health Screenings"
		],
		accent: "#1d68a4",
		image: "/assets/corporate-employee-healthcare-solutions-CCIQEf8c.webp",
		imageAlt: "Corporate employees accessing virtual healthcare and online doctor consultations through an employee wellness program"
	},
	{
		id: 2,
		icon: /* @__PURE__ */ jsx(MdHealthAndSafety, {}),
		tab: "Insurance",
		tag: "EMBEDDED CARE",
		title: "Insurance & Healthcare Partners",
		description: "Enhance member experiences with integrated telehealth solutions. Support preventive care, improve healthcare accessibility, and help reduce unnecessary healthcare utilization through secure virtual healthcare services designed for insurers, health plans, and healthcare partners.",
		features: [
			"Claims Cost Reduction Strategies",
			"Member Wellness & Engagement Programs",
			"Real Time Virtual Consultations"
		],
		accent: "#1a56db",
		image: "/assets/insurance-telehealth-solutions-Ci0hJnrU.webp",
		imageAlt: "Health insurance members receiving secure virtual healthcare services through an integrated telehealth platform"
	},
	{
		id: 3,
		icon: /* @__PURE__ */ jsx(FaAnchor, {}),
		tab: "Maritime",
		tag: "REMOTE MEDICAL",
		title: "Maritime Healthcare Solutions",
		description: "Keep crews connected to expert medical support wherever operations take them. Humancare Connect provides remote healthcare services for maritime organizations, helping vessels access medical guidance, telemedicine consultations, and coordinated care support while at sea or in international waters.",
		features: [
			"Remote Telemedicine Consultations",
			"Emergency Medical Coordination",
			"Port & Crew Healthcare Support"
		],
		accent: "#0c8b7a",
		image: "/assets/maritime-telemedicine-services-DfxBIRj6.webp",
		imageAlt: "Maritime crew receiving remote telemedicine consultations and coordinated healthcare support while at sea"
	},
	{
		id: 4,
		icon: /* @__PURE__ */ jsx(FaBalanceScale, {}),
		tab: "Law Firms",
		tag: "MEDICO LEGAL",
		title: "Healthcare Support for Legal Professionals",
		description: "Strengthen legal cases with access to qualified medical experts, healthcare documentation, and medico legal support services. Humancare Connect helps law firms obtain professional medical insights, coordinate independent medical evaluations, and access healthcare expertise that supports case preparation and informed legal decision making.",
		features: [
			"Expert Medical Opinions & Reports",
			"Medical Record Review Services",
			"Independent Medical Evaluation Coordination"
		],
		accent: "#7c3aed",
		image: "/assets/medico-legal-healthcare-support-CUeRMStm.webp",
		imageAlt: "Medical expert providing healthcare documentation, medical record review, and medico legal support for legal professionals"
	},
	{
		id: 5,
		icon: /* @__PURE__ */ jsx(FaHotel, {}),
		tab: "Hotels",
		tag: "GUEST HEALTHCARE",
		title: "Healthcare Support for Hospitality & Travel",
		description: "Enhance the guest experience with convenient access to healthcare services and medical support whenever needed. Humancare Connect helps hotels, resorts, and hospitality providers offer trusted telemedicine services, giving guests access to licensed healthcare providers for routine medical concerns, travel related health issues, and urgent care coordination.",
		features: [
			"Virtual Medical Consultations for Guests",
			"Concierge Healthcare Coordination",
			"Emergency Referral & Care Support"
		],
		accent: "#c97b1a",
		image: "/assets/hotel-guest-medical-assistance-DrHalQL1.webp",
		imageAlt: "Hotel guest receiving virtual medical consultations and healthcare support through telemedicine services while traveling"
	}
];
function IndustrySlider() {
	const [activeIndex, setActiveIndex] = useState(0);
	const reducedMotion = usePrefersReducedMotion();
	useEffect(() => {
		const autoplay = swiperRef.current?.autoplay;
		if (!autoplay) return;
		if (reducedMotion) autoplay.stop();
		else autoplay.start();
	}, [reducedMotion]);
	const swiperRef = useRef(null);
	const tabRefs = useRef([]);
	const navScrollRef = useRef(null);
	useEffect(() => {
		const wrap = navScrollRef.current;
		const el = tabRefs.current[activeIndex];
		if (!wrap || !el || wrap.scrollWidth <= wrap.clientWidth) return;
		const wrapRect = wrap.getBoundingClientRect();
		const elRect = el.getBoundingClientRect();
		const delta = elRect.left + elRect.width / 2 - (wrapRect.left + wrapRect.width / 2);
		const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		wrap.scrollBy({
			left: delta,
			behavior: reduceMotion ? "auto" : "smooth"
		});
	}, [activeIndex]);
	const handleTabClick = (index) => {
		if (swiperRef.current) swiperRef.current.slideToLoop(index);
	};
	return /* @__PURE__ */ jsx("section", {
		className: "industry-slider-section",
		children: /* @__PURE__ */ jsxs("div", {
			className: "slider-page-wrap",
			children: [
				/* @__PURE__ */ jsxs(motion.div, {
					className: "slider-header-modern",
					initial: {
						opacity: 0,
						y: 30
					},
					whileInView: {
						opacity: 1,
						y: 0
					},
					viewport: { once: true },
					transition: { duration: .8 },
					children: [/* @__PURE__ */ jsxs("h2", {
						className: "slider-h1-v2",
						children: ["Telemedicine expertise across every ", /* @__PURE__ */ jsx("span", { children: " industry." })]
					}), /* @__PURE__ */ jsx("p", {
						className: "slider-subtitle",
						children: "Flexible telehealth services, online doctor appointments, and virtual healthcare solutions designed for corporate teams, healthcare organizations, logistics, technology, hospitality, education, manufacturing, and more."
					})]
				}),
				/* @__PURE__ */ jsx(motion.div, {
					ref: navScrollRef,
					layoutScroll: true,
					className: "slider-nav-scroll-wrap",
					initial: {
						opacity: 0,
						y: 20
					},
					whileInView: {
						opacity: 1,
						y: 0
					},
					viewport: { once: true },
					transition: {
						duration: .8,
						delay: .2
					},
					children: /* @__PURE__ */ jsx("div", {
						className: "slider-nav-v2",
						children: industries$1.map((ind, i) => /* @__PURE__ */ jsxs("button", {
							ref: (el) => tabRefs.current[i] = el,
							type: "button",
							"aria-pressed": activeIndex === i,
							className: `nav-v2-item ${activeIndex === i ? "active" : ""}`,
							onClick: () => handleTabClick(i),
							style: { "--accent-color": ind.accent },
							children: [
								activeIndex === i && /* @__PURE__ */ jsx(motion.span, {
									layoutId: "activeTabPill",
									className: "nav-v2-active-bg",
									transition: {
										type: "spring",
										stiffness: 380,
										damping: 30
									}
								}),
								/* @__PURE__ */ jsx("span", {
									className: "nav-v2-icon",
									children: ind.icon
								}),
								/* @__PURE__ */ jsx("span", {
									className: "nav-v2-text",
									children: ind.tab
								})
							]
						}, ind.id))
					})
				}),
				/* @__PURE__ */ jsx("div", {
					className: "slider-stage-v2",
					children: /* @__PURE__ */ jsx(Swiper, {
						effect: "coverflow",
						grabCursor: true,
						centeredSlides: true,
						loop: true,
						slidesPerView: "auto",
						speed: 1e3,
						coverflowEffect: {
							rotate: 0,
							stretch: 0,
							depth: 100,
							modifier: 2.5,
							slideShadows: false
						},
						autoplay: reducedMotion ? false : {
							delay: 5e3,
							disableOnInteraction: false
						},
						pagination: { clickable: true },
						onSwiper: (swiper) => swiperRef.current = swiper,
						onSlideChange: (swiper) => setActiveIndex(swiper.realIndex),
						modules: [
							EffectCoverflow,
							Autoplay,
							Pagination
						],
						className: "industry-panoramic-swiper",
						children: industries$1.map((ind, index) => /* @__PURE__ */ jsx(SwiperSlide, {
							style: { width: "min(90vw, 1000px)" },
							children: /* @__PURE__ */ jsxs(motion.div, {
								className: "industry-card-v3",
								style: { "--accent": ind.accent },
								initial: {
									opacity: 0,
									scale: .9
								},
								animate: {
									opacity: activeIndex === index ? 1 : .4,
									scale: activeIndex === index ? 1 : .9,
									filter: activeIndex === index ? "blur(0px)" : "blur(2px)"
								},
								transition: { duration: .6 },
								children: [/* @__PURE__ */ jsxs("div", {
									className: "v3-image-area",
									children: [
										/* @__PURE__ */ jsx("img", {
											src: ind.image,
											alt: ind.imageAlt,
											title: ind.title,
											loading: "lazy",
											decoding: "async"
										}),
										/* @__PURE__ */ jsx("div", { className: "v3-overlay" }),
										/* @__PURE__ */ jsx(motion.div, {
											className: "v3-icon-badge",
											initial: { scale: 0 },
											animate: { scale: activeIndex === index ? 1 : 0 },
											transition: {
												delay: .3,
												type: "spring",
												stiffness: 200
											},
											children: ind.icon
										})
									]
								}), /* @__PURE__ */ jsxs("div", {
									className: "v3-content",
									children: [
										/* @__PURE__ */ jsx(motion.div, {
											className: "v3-tag",
											initial: {
												opacity: 0,
												x: -20
											},
											animate: {
												opacity: activeIndex === index ? 1 : .45,
												x: activeIndex === index ? 0 : -8
											},
											transition: { delay: .4 },
											children: ind.tag
										}),
										/* @__PURE__ */ jsx(motion.h3, {
											className: "v3-title",
											initial: {
												opacity: 0,
												y: 20
											},
											animate: {
												opacity: activeIndex === index ? 1 : .55,
												y: activeIndex === index ? 0 : 8
											},
											transition: { delay: .5 },
											children: ind.title
										}),
										/* @__PURE__ */ jsx(motion.p, {
											className: "v3-desc",
											initial: {
												opacity: 0,
												y: 20
											},
											animate: {
												opacity: activeIndex === index ? 1 : .42,
												y: activeIndex === index ? 0 : 8
											},
											transition: { delay: .6 },
											children: ind.description
										}),
										/* @__PURE__ */ jsx("div", {
											className: "v3-features",
											children: ind.features.map((f, idx) => /* @__PURE__ */ jsxs(motion.div, {
												className: "v3-feat",
												initial: {
													opacity: 0,
													x: 20
												},
												animate: {
													opacity: activeIndex === index ? 1 : .38,
													x: activeIndex === index ? 0 : 8
												},
												transition: { delay: .7 + idx * .1 },
												children: [/* @__PURE__ */ jsx("svg", {
													width: "14",
													height: "14",
													viewBox: "0 0 24 24",
													fill: "none",
													stroke: "currentColor",
													strokeWidth: "3",
													children: /* @__PURE__ */ jsx("polyline", { points: "20 6 9 17 4 12" })
												}), f]
											}, idx))
										}),
										/* @__PURE__ */ jsx(motion.div, {
											className: "v3-footer",
											initial: {
												opacity: 0,
												y: 20
											},
											animate: {
												opacity: activeIndex === index ? 1 : .45,
												y: activeIndex === index ? 0 : 8
											},
											transition: { delay: 1 }
										})
									]
								})]
							})
						}, ind.id))
					})
				})
			]
		})
	});
}
//#endregion
//#region src/components/ECGTimeline.jsx
var STEPS = [
	{
		num: "01",
		name: "Create Account",
		desc: "Sign up with your company code in under 2 minutes",
		accent: "#0B57E8",
		icon: /* @__PURE__ */ jsxs("svg", {
			width: "16",
			height: "16",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "2",
			strokeLinecap: "round",
			children: [/* @__PURE__ */ jsx("path", { d: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" }), /* @__PURE__ */ jsx("circle", {
				cx: "12",
				cy: "7",
				r: "4"
			})]
		})
	},
	{
		num: "02",
		name: "Find Doctor",
		desc: "Browse verified specialists by condition or language",
		accent: "#1A56DB",
		icon: /* @__PURE__ */ jsxs("svg", {
			width: "16",
			height: "16",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "2",
			strokeLinecap: "round",
			children: [/* @__PURE__ */ jsx("circle", {
				cx: "11",
				cy: "11",
				r: "8"
			}), /* @__PURE__ */ jsx("path", { d: "m21 21-4.35-4.35" })]
		})
	},
	{
		num: "03",
		name: "Book Slot",
		desc: "Instant same-day or next-day appointments",
		accent: "#0C8B7A",
		icon: /* @__PURE__ */ jsxs("svg", {
			width: "16",
			height: "16",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "2",
			strokeLinecap: "round",
			children: [/* @__PURE__ */ jsx("rect", {
				x: "3",
				y: "4",
				width: "18",
				height: "18",
				rx: "2"
			}), /* @__PURE__ */ jsx("path", { d: "M16 2v4M8 2v4M3 10h18" })]
		})
	},
	{
		num: "04",
		name: "Consult",
		desc: "Video, phone, or chat — encrypted and private",
		accent: "#C97B1A",
		icon: /* @__PURE__ */ jsx("svg", {
			width: "16",
			height: "16",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "2",
			strokeLinecap: "round",
			children: /* @__PURE__ */ jsx("path", { d: "M15 10l4.553-2.069A1 1 0 0 1 21 8.845v6.311a1 1 0 0 1-1.447.893L15 14M3 8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8z" })
		})
	},
	{
		num: "05",
		name: "Prescribe",
		desc: "E-prescriptions sent to your pharmacy in minutes",
		accent: "#0C8B7A",
		icon: /* @__PURE__ */ jsx("svg", {
			width: "16",
			height: "16",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "2",
			strokeLinecap: "round",
			children: /* @__PURE__ */ jsx("path", { d: "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" })
		})
	},
	{
		num: "06",
		name: "Recovered",
		desc: "Fit-to-work cert issued. HR dashboard updated.",
		accent: "#0C8B7A",
		icon: /* @__PURE__ */ jsxs("svg", {
			width: "16",
			height: "16",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "2",
			strokeLinecap: "round",
			children: [/* @__PURE__ */ jsx("path", { d: "M22 11.08V12a10 10 0 1 1-5.93-9.14" }), /* @__PURE__ */ jsx("polyline", { points: "22 4 12 14.01 9 11.01" })]
		})
	}
];
var W = 1100;
var cy = 112;
var padding = 80;
var spacing = (W - padding * 2) / (STEPS.length - 1);
var peaks = [
	-82,
	82,
	-82,
	82,
	-82,
	82
];
var HEAD_LEN = 90;
var TRAIL_LEN = 180;
var SPEED = 320;
var iconStrings = [
	"<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"><path d=\"M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2\"/><circle cx=\"12\" cy=\"7\" r=\"4\"/></svg>",
	"<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"><circle cx=\"11\" cy=\"11\" r=\"8\"/><path d=\"m21 21-4.35-4.35\"/></svg>",
	"<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"18\" rx=\"2\"/><path d=\"M16 2v4M8 2v4M3 10h18\"/></svg>",
	"<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"><path d=\"M15 10l4.553-2.069A1 1 0 0 1 21 8.845v6.311a1 1 0 0 1-1.447.893L15 14M3 8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8z\"/></svg>",
	"<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"><path d=\"M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z\"/></svg>",
	"<svg width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"><path d=\"M22 11.08V12a10 10 0 1 1-5.93-9.14\"/><polyline points=\"22 4 12 14.01 9 11.01\"/></svg>"
];
function ECGTimeline() {
	const activeStepRef = useRef(-1);
	const startTRef = useRef(null);
	const animFrameRef = useRef(null);
	const pulseFrameRef = useRef(null);
	const ecgBaseRef = useRef(null);
	const ecgTraceRef = useRef(null);
	const ecgTrailRef = useRef(null);
	const ecgLightRef = useRef(null);
	const nodeHalosRef = useRef(null);
	const nodeGroupRef = useRef(null);
	const stepCardsRef = useRef(null);
	const nodePositionsRef = useRef([]);
	const totalLenRef = useRef(0);
	useEffect(() => {
		const nodeXs = [];
		function buildPath() {
			const segs = [];
			segs.push({
				x: padding - 30,
				y: cy
			});
			for (let i = 0; i < STEPS.length; i++) {
				const nx = padding + i * spacing;
				nodeXs.push(nx);
				const pk = peaks[i];
				segs.push({
					x: nx - spacing * .25,
					y: cy
				});
				segs.push({
					x: nx - spacing * .08,
					y: cy + (pk > 0 ? -8 : 8)
				});
				segs.push({
					x: nx - spacing * .02,
					y: cy + pk
				});
				segs.push({
					x: nx + spacing * .02,
					y: cy - pk * .15
				});
				segs.push({
					x: nx + spacing * .1,
					y: cy
				});
				segs.push({
					x: nx + spacing * .25,
					y: cy
				});
			}
			segs.push({
				x: W - padding + 30,
				y: cy
			});
			return "M " + segs.map((p) => p.x.toFixed(1) + "," + p.y.toFixed(1)).join(" L ");
		}
		const pathD = buildPath();
		[
			ecgBaseRef,
			ecgTraceRef,
			ecgTrailRef,
			ecgLightRef
		].forEach((ref) => {
			if (ref.current) ref.current.setAttribute("d", pathD);
		});
		const pathEl = ecgBaseRef.current;
		if (!pathEl) return;
		const totalLen = pathEl.getTotalLength();
		totalLenRef.current = totalLen;
		const nodePositions = nodeXs.map((nx) => {
			let lo = 0, hi = totalLen, mid, pt;
			for (let iter = 0; iter < 40; iter++) {
				mid = (lo + hi) / 2;
				pt = pathEl.getPointAtLength(mid);
				if (pt.x < nx) lo = mid;
				else hi = mid;
			}
			return {
				x: pt.x,
				y: pt.y,
				len: mid
			};
		});
		nodePositionsRef.current = nodePositions;
		const haloG = nodeHalosRef.current;
		const nodeG = nodeGroupRef.current;
		if (!haloG || !nodeG) return;
		haloG.innerHTML = "";
		nodeG.innerHTML = "";
		nodePositions.forEach((np, i) => {
			const s = STEPS[i];
			const ns = "http://www.w3.org/2000/svg";
			const halo = document.createElementNS(ns, "circle");
			halo.setAttribute("cx", np.x);
			halo.setAttribute("cy", np.y);
			halo.setAttribute("r", 22);
			halo.setAttribute("fill", "none");
			halo.setAttribute("stroke", s.accent);
			halo.setAttribute("stroke-width", "1");
			halo.setAttribute("opacity", "0");
			halo.id = "halo" + i;
			haloG.appendChild(halo);
			const outer = document.createElementNS(ns, "circle");
			outer.setAttribute("cx", np.x);
			outer.setAttribute("cy", np.y);
			outer.setAttribute("r", 14);
			outer.setAttribute("fill", "#0a1628");
			outer.setAttribute("stroke", "rgba(100,160,220,0.2)");
			outer.setAttribute("stroke-width", "1.5");
			nodeG.appendChild(outer);
			const inner = document.createElementNS(ns, "circle");
			inner.setAttribute("cx", np.x);
			inner.setAttribute("cy", np.y);
			inner.setAttribute("r", 7);
			inner.setAttribute("fill", "#1a3a6a");
			inner.id = "node" + i;
			nodeG.appendChild(inner);
			const txt = document.createElementNS(ns, "text");
			txt.setAttribute("x", np.x);
			txt.setAttribute("y", np.y + 4);
			txt.setAttribute("text-anchor", "middle");
			txt.setAttribute("font-size", "8");
			txt.setAttribute("font-weight", "700");
			txt.setAttribute("fill", "rgba(255,255,255,0.4)");
			txt.style.fontFamily = "var(--font-secondary)";
			txt.textContent = i + 1;
			nodeG.appendChild(txt);
		});
		function highlightNode(idx) {
			for (let i = 0; i < STEPS.length; i++) {
				const halo = document.getElementById("halo" + i);
				const inner = document.getElementById("node" + i);
				if (!halo || !inner) continue;
				if (i === idx) {
					halo.setAttribute("opacity", "0.7");
					halo.setAttribute("stroke", STEPS[i].accent);
					inner.setAttribute("fill", STEPS[i].accent);
					inner.setAttribute("r", "9");
				} else {
					halo.setAttribute("opacity", "0");
					inner.setAttribute("fill", "#1a3a6a");
					inner.setAttribute("r", "7");
				}
			}
		}
		function resetNodes() {
			for (let i = 0; i < STEPS.length; i++) {
				const halo = document.getElementById("halo" + i);
				const inner = document.getElementById("node" + i);
				if (!halo || !inner) continue;
				halo.setAttribute("opacity", "0");
				inner.setAttribute("fill", "#1a3a6a");
				inner.setAttribute("r", "7");
			}
		}
		const cardsEl = stepCardsRef.current;
		if (!cardsEl) return;
		cardsEl.innerHTML = "";
		STEPS.forEach((s, i) => {
			const card = document.createElement("div");
			card.className = "hc-step-card";
			const bar = document.createElement("div");
			bar.className = "hc-step-card-bar";
			bar.style.background = s.accent;
			const num = document.createElement("div");
			num.className = "hc-step-num";
			num.textContent = s.num;
			const iconWrap = document.createElement("div");
			iconWrap.className = "hc-step-icon";
			iconWrap.style.background = "rgba(255,255,255,0.05)";
			iconWrap.style.color = s.accent;
			iconWrap.innerHTML = iconStrings[i];
			const name = document.createElement("div");
			name.className = "hc-step-name";
			name.textContent = s.name;
			const desc = document.createElement("div");
			desc.className = "hc-step-desc";
			desc.textContent = s.desc;
			card.appendChild(bar);
			card.appendChild(num);
			card.appendChild(iconWrap);
			card.appendChild(name);
			card.appendChild(desc);
			card.addEventListener("click", () => {
				if (activeStepRef.current === i) {
					activeStepRef.current = -1;
					document.querySelectorAll(".hc-step-card").forEach((c) => c.classList.remove("active"));
					resetNodes();
					return;
				}
				activeStepRef.current = i;
				document.querySelectorAll(".hc-step-card").forEach((c, j) => c.classList.toggle("active", j === i));
				highlightNode(i);
			});
			cardsEl.appendChild(card);
		});
		function animate(ts) {
			if (!startTRef.current) startTRef.current = ts;
			const headPos = (ts - startTRef.current) / 1e3 * SPEED % totalLen;
			const lightEl = ecgLightRef.current;
			const trailEl = ecgTrailRef.current;
			if (!lightEl || !trailEl) return;
			const nps = nodePositionsRef.current;
			let nodeAhead = null;
			for (let i = 0; i < nps.length; i++) if (nps[i].len > headPos && nps[i].len < headPos + HEAD_LEN + 60) {
				nodeAhead = i;
				break;
			}
			let lightColor = "#7fd4f8";
			if (nodeAhead !== null) lightColor = STEPS[nodeAhead].accent;
			for (let j = 0; j < nps.length; j++) {
				const dist = Math.abs(nps[j].len - headPos);
				const halo = document.getElementById("halo" + j);
				const inner = document.getElementById("node" + j);
				if (!halo || !inner) continue;
				if (activeStepRef.current === j) continue;
				if (dist < 40) {
					const glow = (1 - dist / 40) * .55;
					halo.setAttribute("opacity", glow.toFixed(3));
					halo.setAttribute("stroke", STEPS[j].accent);
					inner.setAttribute("fill", STEPS[j].accent);
				} else if (dist < 80) {
					halo.setAttribute("opacity", "0");
					inner.setAttribute("fill", "#1a3a6a");
				}
			}
			lightEl.style.strokeDasharray = HEAD_LEN + " " + (totalLen + 100);
			lightEl.style.strokeDashoffset = (totalLen - headPos + HEAD_LEN).toFixed(1);
			lightEl.setAttribute("stroke", lightColor);
			trailEl.style.strokeDasharray = TRAIL_LEN + " " + (totalLen + 100);
			trailEl.style.strokeDashoffset = (totalLen - headPos + TRAIL_LEN * .7).toFixed(1);
			trailEl.setAttribute("stroke", lightColor);
			trailEl.setAttribute("opacity", "0.12");
			animFrameRef.current = requestAnimationFrame(animate);
		}
		function pulseLoop(ts) {
			if (activeStepRef.current >= 0) {
				const halo = document.getElementById("halo" + activeStepRef.current);
				if (halo) {
					const pulse = .4 + .3 * Math.sin(ts / 600);
					halo.setAttribute("opacity", pulse.toFixed(3));
				}
			}
			pulseFrameRef.current = requestAnimationFrame(pulseLoop);
		}
		animFrameRef.current = requestAnimationFrame(animate);
		pulseFrameRef.current = requestAnimationFrame(pulseLoop);
		return () => {
			if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
			if (pulseFrameRef.current) cancelAnimationFrame(pulseFrameRef.current);
		};
	}, []);
	return /* @__PURE__ */ jsxs("div", {
		className: "hc-ecg-container",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "hc-header",
				children: [
					/* @__PURE__ */ jsx("p", {
						className: "hc-header-eyebrow",
						children: "How It Works"
					}),
					/* @__PURE__ */ jsx("h2", {
						className: "hc-header-title",
						children: "From employee signup to virtual care in minutes."
					}),
					/* @__PURE__ */ jsx("p", {
						className: "hc-header-desc",
						children: "Fast onboarding, secure telehealth services, and convenient virtual doctor visits built to improve employee healthcare access, productivity, and workforce wellness.     "
					})
				]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "hc-svg-wrapper",
				children: /* @__PURE__ */ jsxs("svg", {
					id: "ecgSvg",
					viewBox: "0 0 1100 220",
					width: "100%",
					style: {
						display: "block",
						overflow: "visible"
					},
					children: [
						/* @__PURE__ */ jsxs("defs", { children: [/* @__PURE__ */ jsxs("filter", {
							id: "hcGlow",
							x: "-20%",
							y: "-20%",
							width: "140%",
							height: "140%",
							children: [/* @__PURE__ */ jsx("feGaussianBlur", {
								stdDeviation: "3.5",
								result: "blur"
							}), /* @__PURE__ */ jsxs("feMerge", { children: [/* @__PURE__ */ jsx("feMergeNode", { in: "blur" }), /* @__PURE__ */ jsx("feMergeNode", { in: "SourceGraphic" })] })]
						}), /* @__PURE__ */ jsxs("filter", {
							id: "hcGlowSoft",
							x: "-20%",
							y: "-20%",
							width: "140%",
							height: "140%",
							children: [/* @__PURE__ */ jsx("feGaussianBlur", {
								stdDeviation: "6",
								result: "blur"
							}), /* @__PURE__ */ jsxs("feMerge", { children: [/* @__PURE__ */ jsx("feMergeNode", { in: "blur" }), /* @__PURE__ */ jsx("feMergeNode", { in: "SourceGraphic" })] })]
						})] }),
						/* @__PURE__ */ jsx("path", {
							id: "ecgBase",
							ref: ecgBaseRef,
							fill: "none",
							stroke: "rgba(100,160,220,0.12)",
							strokeWidth: "1.5"
						}),
						/* @__PURE__ */ jsx("path", {
							id: "ecgTrace",
							ref: ecgTraceRef,
							fill: "none",
							stroke: "#1a4a8a",
							strokeWidth: "1.5"
						}),
						/* @__PURE__ */ jsx("path", {
							id: "ecgTrail",
							ref: ecgTrailRef,
							fill: "none",
							strokeWidth: "8",
							strokeLinecap: "round",
							filter: "url(#hcGlowSoft)"
						}),
						/* @__PURE__ */ jsx("path", {
							id: "ecgLight",
							ref: ecgLightRef,
							fill: "none",
							strokeWidth: "2.5",
							strokeLinecap: "round",
							filter: "url(#hcGlow)"
						}),
						/* @__PURE__ */ jsx("g", {
							id: "nodeHalos",
							ref: nodeHalosRef
						}),
						/* @__PURE__ */ jsx("g", {
							id: "nodeGroup",
							ref: nodeGroupRef
						})
					]
				})
			}),
			/* @__PURE__ */ jsx("div", {
				id: "stepCards",
				ref: stepCardsRef
			})
		]
	});
}
//#endregion
//#region src/components/Netaji.jsx
var CARDS = [
	{
		id: 1,
		size: "sm",
		delay: "0s",
		tag: "COST EFFICIENCY",
		title: "Lower Healthcare Expenses Across Your Workforce",
		short: "Smarter healthcare. Better outcomes.",
		body: "Healthcare costs continue to rise for organizations of every size. Humancare Connect helps businesses control spending by improving access to preventive care, reducing unnecessary urgent care visits, and enabling employees to receive timely medical support through secure telemedicine services. By addressing health concerns earlier and minimizing avoidable healthcare expenses, organizations can strengthen workforce wellness while achieving measurable cost savings and long term value.",
		photo: "/assets/healthcare-cost-reduction-insurance-savings-s0mF8dxI.webp",
		alt: "Organizations reducing healthcare expenses through preventive care and corporate telemedicine services"
	},
	{
		id: 2,
		size: "md",
		delay: "0.5s",
		tag: "EMPLOYEE WELLBEING",
		title: "Support a Healthier, More Engaged Workforce",
		short: "Healthy people. Stronger organizations.",
		body: "Employee wellbeing directly impacts productivity, retention, engagement, and workplace culture. Humancare Connect helps organizations support physical health, mental wellness, preventive care, and ongoing healthcare needs through secure telemedicine services. By making healthcare more accessible, businesses can create a healthier work environment, improve employee satisfaction, and build a workforce that is better equipped to perform at its best.",
		photo: "/assets/employee-wellbeing-health-benefits-DaTyblcP.webp",
		alt: "Employees accessing telemedicine services that support physical health, mental wellness, and preventive care"
	},
	{
		id: 3,
		size: "sm",
		delay: "1.0s",
		tag: "COMPETITIVE ADVANTAGE",
		title: "Enhance Employee Benefits With Integrated Healthcare",
		short: "Deliver more value. Strengthen your employer brand.",
		body: "Modern employees expect healthcare benefits that are accessible, convenient, and designed around their needs. Humancare Connect helps organizations differentiate themselves by offering corporate telemedicine services that support employee wellness, improve healthcare access, and enhance the overall benefits experience. By integrating virtual healthcare services into your employee benefits strategy, your organization can attract top talent, improve retention, and demonstrate a stronger commitment to workforce well being.",
		photo: "/assets/healthcare-benefits-value-added-service-Bvqhbf5v.webp",
		alt: "Integrated healthcare benefits enhancing employee experience and employer brand"
	},
	{
		id: 4,
		size: "lg",
		delay: "0.2s",
		tag: "LICENSED U.S. PROVIDERS",
		title: "Connect Your Workforce to Trusted Medical Experts",
		short: "Care without boundaries. Support without delays.",
		body: "Give employees access to a broad network of licensed healthcare providers across multiple specialties through a secure telemedicine platform. Humancare Connect helps organizations improve healthcare accessibility by connecting teams with qualified medical professionals for online doctor appointments, virtual healthcare services, and ongoing clinical support. Whether employees are working remotely, traveling, or located across different regions, expert care is always within reach.",
		photo: "/assets/global-doctor-network-telehealth-BPlTo_wF.webp",
		alt: "network of licensed healthcare providers delivering secure virtual medical care"
	},
	{
		id: 5,
		size: "md",
		delay: "0.75s",
		tag: "24/7 ACCESSIBILITY",
		title: "Healthcare Support Whenever Employees Need It",
		short: "Always available. Always connected.",
		body: "Healthcare needs can arise at any time, regardless of location or work schedule. Humancare Connect provides round the clock access to telemedicine services, allowing employees to connect with licensed healthcare providers through secure online consultations whenever care is needed. With multilingual support and global accessibility, organizations can ensure their workforce receives timely healthcare guidance, whether employees are working remotely, traveling, or located across different regions.",
		photo: "/assets/multilingual-telehealth-support-Bn85MMD7.webp",
		alt: "24/7 multilingual telemedicine support for employees across different regions"
	},
	{
		id: 6,
		size: "sm",
		delay: "0.3s",
		tag: "HIPAA-compliant",
		title: "Protect Employee Health Data With Confidence",
		short: "Enterprise grade privacy. Trusted security.",
		body: "Humancare Connect is built on a secure telemedicine infrastructure designed to support both HIPAA compliance requirements, helping organizations protect sensitive employee health information while maintaining the highest standards of privacy and security. From encrypted communications and secure data storage to controlled system access and ongoing security monitoring, our platform helps businesses confidently deliver virtual healthcare services while meeting modern regulatory and data protection expectations.",
		photo: "/assets/hipaa-gdpr-compliant-healthcare-platform-Bbe13A_v.webp",
		alt: "Secure HIPAA and GDPR aligned telemedicine platform protecting employee health data"
	},
	{
		id: 7,
		size: "md",
		delay: "1.2s",
		tag: "RAPID DEPLOYMENT",
		title: "Launch Employee Healthcare Benefits Faster",
		short: "From onboarding to care in days.",
		body: "Implementing corporate telemedicine should be simple. Humancare Connect offers a streamlined onboarding process that allows organizations to quickly activate virtual healthcare services for their workforce. From employee enrollment and platform setup to provider access and support, our team ensures a smooth rollout that minimizes administrative burden and helps employees start benefiting from telemedicine services as quickly as possible.",
		photo: "/assets/healthcare-platform-fast-onboarding-CPKXemLp.webp",
		alt: "Rapid onboarding and deployment of corporate telemedicine services"
	},
	{
		id: 8,
		size: "lg",
		delay: "0.08s",
		tag: "WORKFORCE PRODUCTIVITY",
		title: "Build a Healthier, More Productive Team",
		short: "Invest in wellbeing. Strengthen performance.",
		body: "Employee health and productivity go hand in hand. Humancare Connect helps organizations reduce healthcare related disruptions by providing fast access to virtual healthcare services, online doctor appointments, and preventive care support. When employees can address health concerns quickly and conveniently, they are better positioned to stay engaged, maintain performance, and contribute to long term business success. The result is a healthier workforce, improved retention, and a stronger workplace culture.",
		photo: "/assets/employee-productivity-healthcare-benefits-B51X9Cpq.webp",
		alt: "Healthy workforce improving productivity through accessible telemedicine services"
	}
];
function Card({ card, onOpen }) {
	const ref = useRef(null);
	const handleClick = () => {
		if (ref.current) onOpen(card.id, ref.current.getBoundingClientRect());
	};
	return /* @__PURE__ */ jsx("div", {
		className: "wcu-card-wrap",
		children: /* @__PURE__ */ jsxs("div", {
			role: "button",
			tabIndex: 0,
			onKeyDown: (e) => {
				if (e.target !== e.currentTarget) return;
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					handleClick(e);
				}
			},
			ref,
			className: `wcu-card wcu-card--${card.size}`,
			style: { "--delay": card.delay },
			onClick: handleClick,
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "wcu-card__photo",
					children: /* @__PURE__ */ jsx("img", {
						src: card.photo,
						alt: card.alt,
						title: card.title,
						loading: "lazy",
						decoding: "async"
					})
				}),
				/* @__PURE__ */ jsx("div", { className: "wcu-card__glass" }),
				/* @__PURE__ */ jsx("div", { className: "wcu-card__shine" }),
				/* @__PURE__ */ jsxs("div", {
					className: "wcu-card__body",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "wcu-card__tag",
							children: [/* @__PURE__ */ jsx("span", { className: "wcu-card__tag-dot" }), /* @__PURE__ */ jsx("span", {
								className: "wcu-card__tag-text",
								children: card.tag
							})]
						}),
						/* @__PURE__ */ jsx("p", {
							className: "wcu-card__title",
							children: card.title
						}),
						/* @__PURE__ */ jsx("p", {
							className: "wcu-card__short",
							children: card.short
						}),
						card.stat && /* @__PURE__ */ jsxs("div", {
							className: "wcu-card__stat",
							children: [/* @__PURE__ */ jsx("span", {
								className: "wcu-card__stat-num",
								children: card.stat
							}), /* @__PURE__ */ jsx("span", {
								className: "wcu-card__stat-lbl",
								children: card.statLabel
							})]
						}),
						/* @__PURE__ */ jsx("span", {
							className: "wcu-card__hint",
							children: "Tap to learn more →"
						})
					]
				})
			]
		})
	});
}
function WhyChooseUs() {
	const [activeId, setActiveId] = useState(null);
	const [phase, setPhase] = useState("idle");
	const activeCard = CARDS.find((c) => c.id === activeId);
	const openCard = useCallback((id) => {
		setActiveId(id);
		setPhase("opening");
		requestAnimationFrame(() => {
			requestAnimationFrame(() => setPhase("open"));
		});
	}, []);
	const closeCard = useCallback(() => {
		setPhase("closing");
		setTimeout(() => {
			setPhase("idle");
			setActiveId(null);
		}, 420);
	}, []);
	const popupRef = useRef(null);
	useModalA11y(popupRef, Boolean(activeId && activeCard), closeCard);
	useEffect(() => {
		const onKey = (e) => {
			if (e.key === "Escape" && activeId) closeCard();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [activeId, closeCard]);
	useEffect(() => {
		if (phase !== "open") return;
		const handleInstantDismiss = (e) => {
			if (e.target && e.target.closest && e.target.closest(".wcu-popup")) return;
			closeCard();
		};
		window.addEventListener("scroll", handleInstantDismiss, {
			capture: true,
			passive: true
		});
		window.addEventListener("wheel", handleInstantDismiss, {
			capture: true,
			passive: true
		});
		window.addEventListener("touchmove", handleInstantDismiss, {
			capture: true,
			passive: true
		});
		return () => {
			window.removeEventListener("scroll", handleInstantDismiss, { capture: true });
			window.removeEventListener("wheel", handleInstantDismiss, { capture: true });
			window.removeEventListener("touchmove", handleInstantDismiss, { capture: true });
		};
	}, [phase, closeCard]);
	useEffect(() => {
		if (phase === "open" || phase === "opening") {
			const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
			document.body.style.overflow = "hidden";
			if (scrollbarWidth > 0) document.body.style.paddingRight = `${scrollbarWidth}px`;
		} else {
			document.body.style.overflow = "";
			document.body.style.paddingRight = "";
		}
		return () => {
			document.body.style.overflow = "";
			document.body.style.paddingRight = "";
		};
	}, [phase]);
	const overlayClass = [
		"wcu-overlay",
		phase === "open" ? "wcu-overlay--visible" : "",
		phase === "closing" ? "wcu-overlay--hiding" : ""
	].filter(Boolean).join(" ");
	const popupClass = [
		"wcu-popup",
		phase === "open" ? "wcu-popup--visible" : "",
		phase === "closing" ? "wcu-popup--hiding" : ""
	].filter(Boolean).join(" ");
	return /* @__PURE__ */ jsxs("section", {
		className: "wcu-section",
		children: [
			/* @__PURE__ */ jsx("div", { className: "wcu-bg-scene" }),
			/* @__PURE__ */ jsx("div", { className: "wcu-bg-glow wcu-bg-glow--a" }),
			/* @__PURE__ */ jsx("div", { className: "wcu-bg-glow wcu-bg-glow--b" }),
			/* @__PURE__ */ jsxs("div", {
				className: "wcu-layout",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "wcu-left",
					children: [
						/* @__PURE__ */ jsx("div", {
							className: "wcu-eyebrow",
							children: /* @__PURE__ */ jsx("span", {
								className: "wcu-eyebrow__text",
								children: "WHY ORGANIZATIONS CHOOSE US"
							})
						}),
						/* @__PURE__ */ jsxs("h2", {
							className: "wcu-heading",
							children: ["The corporate telemedicine partner", /* @__PURE__ */ jsx("em", {
								className: "wcu-heading__em",
								children: "modern organizations trust."
							})]
						}),
						/* @__PURE__ */ jsx("p", {
							className: "wcu-desc",
							children: "From startups to enterprise teams, businesses choose Humancare Connect for reliable corporate telemedicine services, scalable virtual healthcare solutions, and faster employee access to care. Our secure telemedicine platform helps organizations improve workforce wellness, reduce healthcare delays, and support healthier, more productive teams."
						})
					]
				}), /* @__PURE__ */ jsx("div", {
					className: "wcu-right",
					children: /* @__PURE__ */ jsx("div", {
						className: "wcu-masonry",
						children: CARDS.map((card) => /* @__PURE__ */ jsx(Card, {
							card,
							onOpen: openCard
						}, card.id))
					})
				})]
			}),
			activeId && activeCard && /* @__PURE__ */ jsx("div", {
				className: overlayClass,
				onClick: closeCard,
				children: /* @__PURE__ */ jsxs("div", {
					className: popupClass,
					ref: popupRef,
					role: "dialog",
					"aria-modal": "true",
					"aria-label": activeCard.title,
					onClick: (e) => e.stopPropagation(),
					children: [
						/* @__PURE__ */ jsx("div", {
							className: "wcu-popup__photo",
							children: /* @__PURE__ */ jsx("img", {
								decoding: "async",
								loading: "lazy",
								src: activeCard.photo,
								alt: activeCard.alt,
								title: activeCard.title
							})
						}),
						/* @__PURE__ */ jsx("div", { className: "wcu-popup__glass" }),
						/* @__PURE__ */ jsx("div", { className: "wcu-popup__shine" }),
						/* @__PURE__ */ jsx("button", {
							className: "wcu-popup__close",
							onClick: closeCard,
							"aria-label": "Close",
							children: /* @__PURE__ */ jsxs("svg", {
								width: "16",
								height: "16",
								viewBox: "0 0 24 24",
								fill: "none",
								stroke: "currentColor",
								strokeWidth: "2.3",
								strokeLinecap: "round",
								children: [/* @__PURE__ */ jsx("line", {
									x1: "18",
									y1: "6",
									x2: "6",
									y2: "18"
								}), /* @__PURE__ */ jsx("line", {
									x1: "6",
									y1: "6",
									x2: "18",
									y2: "18"
								})]
							})
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "wcu-popup__inner",
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: "wcu-popup__tag",
									children: [/* @__PURE__ */ jsx("span", { className: "wcu-popup__tag-dot" }), /* @__PURE__ */ jsx("span", {
										className: "wcu-popup__tag-text",
										children: activeCard.tag
									})]
								}),
								activeCard.stat && /* @__PURE__ */ jsxs("div", {
									className: "wcu-popup__stat-block",
									children: [/* @__PURE__ */ jsx("span", {
										className: "wcu-popup__stat-num",
										children: activeCard.stat
									}), /* @__PURE__ */ jsx("span", {
										className: "wcu-popup__stat-lbl",
										children: activeCard.statLabel
									})]
								}),
								/* @__PURE__ */ jsx("h3", {
									className: "wcu-popup__title",
									children: activeCard.title
								}),
								/* @__PURE__ */ jsx("p", {
									className: "wcu-popup__short",
									children: activeCard.short
								}),
								/* @__PURE__ */ jsx("div", { className: "wcu-popup__divider" }),
								/* @__PURE__ */ jsx("p", {
									className: "wcu-popup__body",
									children: activeCard.body
								})
							]
						})
					]
				})
			})
		]
	});
}
//#endregion
//#region src/assets/Corporate.webp
var Corporate_default = "/assets/Corporate-BEgA16vO.webp";
//#endregion
//#region src/pages/Corporates.jsx
var SERVICES = [
	{
		label: "Teleconsultation",
		title: "On-Demand Video Visits",
		desc: "Employees connect with licensed providers in minutes through secure corporate telemedicine services from any device in the U.S.",
		stat: "Under 5-minute average wait time",
		accent: "linear-gradient(90deg,#0C8B7A,#1B2F4B)",
		img: "/assets/on-demand-video-doctor-consultation-ctQ5g2XS.webp",
		alt: "Employees connecting with licensed healthcare providers through secure corporate telemedicine services",
		statNum: "< 5 min",
		statLbl: "Average wait time",
		centreRows: [{
			label: "Visit completion",
			val: "98%+",
			pct: 98,
			grad: "linear-gradient(90deg,#223A5E,#0C8B7A)"
		}, {
			label: "Same-day online doctor appointments",
			val: "Available",
			pct: 100,
			grad: "linear-gradient(90deg,#0C8B7A,#0a6b5e)"
		}],
		icon: /* @__PURE__ */ jsx("svg", {
			width: "20",
			height: "20",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "1.8",
			strokeLinecap: "round",
			strokeLinejoin: "round",
			children: /* @__PURE__ */ jsx("path", { d: "M15 10l4.553-2.069A1 1 0 0 1 21 8.845v6.311a1 1 0 0 1-1.447.893L15 14M3 8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8z" })
		})
	},
	{
		label: "Doctor On Call",
		title: "24/7 Medical Helpline",
		desc: "Round-the-clock telemedicine support from licensed providers for urgent health questions and virtual care guidance.",
		stat: "24/7 doctor availability",
		accent: "linear-gradient(90deg,#1A56DB,#223A5E)",
		img: "/assets/24-7-doctor-on-call-medical-helpline-pAx1mRl1.webp",
		alt: "24/7 doctor on call service providing telemedicine support and virtual healthcare guidance",
		statNum: "24/7",
		statLbl: "Doctor availability",
		centreRows: [{
			label: "Calls answered",
			val: "< 60 sec",
			pct: 97,
			grad: "linear-gradient(90deg,#1A56DB,#0f3a8a)"
		}, {
			label: "Resolution rate",
			val: "94%",
			pct: 94,
			grad: "linear-gradient(90deg,#0C8B7A,#223A5E)"
		}],
		icon: /* @__PURE__ */ jsx("svg", {
			width: "20",
			height: "20",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "1.8",
			strokeLinecap: "round",
			strokeLinejoin: "round",
			children: /* @__PURE__ */ jsx("path", { d: "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.11 11.9 19.79 19.79 0 0 1 1 3.28 2 2 0 0 1 2.98 1h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 8.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" })
		})
	},
	{
		label: "Mental Health",
		title: "Employee Wellness & EAP",
		desc: "Confidential mental health support, therapy, and wellness care through secure telehealth services for modern teams.",
		stat: "95% employee satisfaction",
		accent: "linear-gradient(90deg,#7C3AED,#223A5E)",
		img: "/assets/employee-mental-health-wellness-program-C-aRMvPq.webp",
		alt: "Employees accessing confidential mental health counseling, therapy, and wellness support through telehealth",
		statNum: "95%",
		statLbl: "Employee satisfaction",
		centreRows: [{
			label: "Sessions booked",
			val: "10K+/mo",
			pct: 90,
			grad: "linear-gradient(90deg,#7C3AED,#4c1d95)"
		}, {
			label: "Employee return rate",
			val: "87%",
			pct: 87,
			grad: "linear-gradient(90deg,#0C8B7A,#223A5E)"
		}],
		icon: /* @__PURE__ */ jsx("svg", {
			width: "20",
			height: "20",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "1.8",
			strokeLinecap: "round",
			strokeLinejoin: "round",
			children: /* @__PURE__ */ jsx("path", { d: "M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" })
		})
	},
	{
		label: "Prescriptions",
		title: "Digital Prescription Service",
		desc: "Secure e-prescriptions delivered directly to your employee’s preferred pharmacy through fast corporate telemedicine services.",
		accent: "linear-gradient(90deg,#0C8B7A,#065f52)",
		img: "/assets/digital-prescription-service-telehealth-Cid0ISCH.webp",
		alt: "Digital e-prescription service with secure prescription delivery through corporate telemedicine",
		centreRows: [],
		icon: /* @__PURE__ */ jsxs("svg", {
			width: "20",
			height: "20",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "1.8",
			strokeLinecap: "round",
			strokeLinejoin: "round",
			children: [/* @__PURE__ */ jsx("path", { d: "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" }), /* @__PURE__ */ jsx("path", { d: "M3.22 12H9.5l.5-1 2 4.5.5-1.5H20.8" })]
		})
	},
	{
		label: "Sick Leave",
		title: "Absence Management",
		desc: "Simplify sick leave validation, return-to-work notes, and medical certificates through secure corporate telemedicine services.",
		stat: "60% faster HR processing",
		accent: "linear-gradient(90deg,#C97B1A,#7a4a10)",
		img: "/assets/health-analytics-reporting-dashboard-ByLD_CU2.webp",
		alt: "Corporate absence management dashboard for sick leave validation, medical certificates, and HR compliance",
		statNum: "60%",
		statLbl: "Faster HR processing",
		centreRows: [{
			label: "Medical certificates",
			val: "< 1 hr",
			pct: 100,
			grad: "linear-gradient(90deg,#C97B1A,#7a4a10)"
		}, {
			label: "Compliance support",
			val: "100%",
			pct: 100,
			grad: "linear-gradient(90deg,#223A5E,#0C8B7A)"
		}],
		icon: /* @__PURE__ */ jsxs("svg", {
			width: "20",
			height: "20",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "1.8",
			strokeLinecap: "round",
			strokeLinejoin: "round",
			children: [/* @__PURE__ */ jsx("rect", {
				x: "3",
				y: "3",
				width: "18",
				height: "18",
				rx: "2"
			}), /* @__PURE__ */ jsx("path", { d: "M3 9h18M9 21V9" })]
		})
	},
	{
		label: "Health Analytics & Reporting",
		title: "Health Analytics & Reporting",
		desc: "Real-time workforce health insights, utilization tracking, and absenteeism reporting for smarter healthcare decisions.",
		stat: "34% reduction in sick days",
		accent: "linear-gradient(90deg,#223A5E,#0C8B7A)",
		img: "/assets/employee-absence-management-solution-BTjqZKbw.webp",
		alt: "Workforce health analytics dashboard showing utilization tracking, absenteeism reporting, and healthcare insights",
		statNum: "34%",
		statLbl: "Reduction in sick days",
		centreRows: [{
			label: "Health dashboards",
			val: "Live",
			pct: 100,
			grad: "linear-gradient(90deg,#223A5E,#0C8B7A)"
		}, {
			label: "Reporting accuracy",
			val: "99.9%",
			pct: 100,
			grad: "linear-gradient(90deg,#0C8B7A,#065f52)"
		}],
		icon: /* @__PURE__ */ jsxs("svg", {
			width: "20",
			height: "20",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "currentColor",
			strokeWidth: "1.8",
			strokeLinecap: "round",
			strokeLinejoin: "round",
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
				}),
				/* @__PURE__ */ jsx("polyline", { points: "10 9 9 9 8 9" })
			]
		})
	}
];
SERVICES.length;
var CORPORATE_FAQS = [
	{
		title: "Services & Benefits",
		items: [
			{
				question: "What are corporate telemedicine services?",
				answer: "Corporate telemedicine services allow businesses to provide employees with convenient access to licensed healthcare providers through virtual doctor appointments, digital prescriptions, mental health support, and ongoing healthcare guidance without requiring in-person clinic visits."
			},
			{
				question: "How does corporate telemedicine benefit employees?",
				answer: "Corporate telehealth services help employees receive faster medical care, reduce travel and waiting time, access healthcare more conveniently, and support their overall physical and mental well-being."
			},
			{
				question: "How can corporate healthcare improve employee productivity?",
				answer: "Fast access to healthcare allows employees to address medical concerns sooner, reduce unnecessary time away from work, manage chronic conditions effectively, and maintain better overall workplace productivity."
			},
			{
				question: "What businesses can use corporate telemedicine solutions?",
				answer: "Corporate telemedicine solutions are suitable for businesses of all sizes, including startups, enterprises, healthcare organizations, technology companies, logistics providers, hospitality businesses, educational institutions, and manufacturing teams."
			},
			{
				question: "How quickly can employees connect with an online doctor?",
				answer: "Employees can access virtual doctor consultations through the corporate telemedicine platform, often connecting with licensed providers within minutes depending on availability."
			}
		]
	},
	{
		title: "Care & Support",
		items: [
			{
				question: "Are corporate telemedicine services available 24/7?",
				answer: "Yes. Employees can access healthcare guidance and medical support at any time through 24/7 telehealth services, including evenings, weekends, and holidays."
			},
			{
				question: "What healthcare services are included in a corporate telemedicine program?",
				answer: "Corporate healthcare programs may include online doctor consultations, urgent medical guidance, mental health support, digital prescriptions, medical certificates, absence management, and employee wellness services."
			},
			{
				question: "Does Humancare Connect provide mental health support for employees?",
				answer: "Yes. Humancare Connect offers confidential mental health support, therapy access, and employee wellness services designed to improve emotional health and workplace well-being."
			},
			{
				question: "Can employees receive prescriptions through virtual consultations?",
				answer: "Yes. Licensed healthcare providers can evaluate employees during virtual appointments and provide prescriptions when medically appropriate and permitted by applicable healthcare regulations."
			},
			{
				question: "How does telemedicine reduce employee absenteeism?",
				answer: "Telemedicine reduces healthcare delays by giving employees faster access to medical advice, treatment recommendations, and documentation, helping them return to work sooner when appropriate."
			}
		]
	},
	{
		title: "Implementation & Compliance",
		items: [
			{
				question: "What is digital absence management?",
				answer: "Digital absence management simplifies processes such as sick leave validation, medical certificates, and return-to-work documentation through secure virtual healthcare services."
			},
			{
				question: "How does corporate telemedicine support remote and distributed teams?",
				answer: "Virtual healthcare allows employees to access medical support from home, the office, or while traveling, making it an effective healthcare solution for remote, hybrid, and geographically distributed workforces."
			},
			{
				question: "Is employee healthcare information private and secure?",
				answer: "Yes. Employee consultations and health information are protected through secure telemedicine systems designed to maintain patient privacy and confidentiality."
			},
			{
				question: "Can corporate telemedicine integrate with existing employee benefits?",
				answer: "Yes. Corporate telehealth solutions can complement existing employee wellness programs and healthcare benefits to create a more comprehensive employee support system."
			},
			{
				question: "How does Humancare Connect help HR teams?",
				answer: "Humancare Connect helps HR teams streamline healthcare access, reduce administrative burdens, manage employee wellness programs, and gain valuable workforce health insights."
			}
		]
	},
	{
		title: "Streamlining & Scale",
		items: [
			{
				question: "What workforce health analytics are available?",
				answer: "Organizations can access insights such as healthcare utilization trends, absenteeism patterns, and workforce wellness data to make more informed healthcare decisions."
			},
			{
				question: "How long does it take to implement a corporate telemedicine program?",
				answer: "Corporate telemedicine platforms are designed for quick onboarding, allowing businesses to provide employees with fast and seamless access to virtual healthcare services."
			},
			{
				question: "Can small businesses use corporate telehealth services?",
				answer: "Yes. Corporate telemedicine solutions are scalable and can support small businesses, growing companies, and large enterprises with flexible healthcare options."
			},
			{
				question: "Why should companies invest in employee telehealth programs?",
				answer: "Employee telehealth programs can improve healthcare accessibility, increase employee satisfaction, support workplace wellness, and help organizations build healthier and more productive teams."
			},
			{
				question: "Why choose Humancare Connect as your corporate telemedicine partner?",
				answer: "Humancare Connect combines licensed healthcare providers, secure technology, employee wellness services, digital healthcare solutions, and scalable telemedicine programs to support organizations of every size."
			}
		]
	}
];
function CorporateDemo() {
	const [activeIdx, setActiveIdx] = useState(0);
	const [isPaused, setIsPaused] = useState(false);
	SERVICES[activeIdx];
	const reducedMotion = usePrefersReducedMotion();
	useEffect(() => {
		if (isPaused || reducedMotion) return;
		const interval = setInterval(() => {
			setActiveIdx((prev) => (prev + 1) % SERVICES.length);
		}, 6e3);
		return () => clearInterval(interval);
	}, [isPaused, reducedMotion]);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx(SEO, {}),
		/* @__PURE__ */ jsx("section", { children: /* @__PURE__ */ jsx("div", {
			className: "corp-hero",
			style: { backgroundImage: `
      linear-gradient(
            rgba(51, 71, 121, 0.75),
        rgba(0, 0, 0, 0.75)
      ),
      url(${Corporate_default})
    ` },
			children: /* @__PURE__ */ jsxs("div", {
				className: "corp-hero-inner",
				children: [/* @__PURE__ */ jsx("h1", { children: "Corporate healthcare solutions built for modern teams." }), /* @__PURE__ */ jsx("p", { children: "Support employee wellness, productivity, and long-term workforce health with secure corporate telemedicine services designed for businesses of every size. Humancare Connect helps companies simplify healthcare access through fast online doctor appointments, virtual healthcare services, and a scalable telemedicine platform employees can access anytime, across the U.S.." })]
			})
		}) }),
		/* @__PURE__ */ jsx(IndustrySlider, {}),
		/* @__PURE__ */ jsx(ECGTimeline, {}),
		/* @__PURE__ */ jsxs("section", {
			className: "corp-accordion-section",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "corp-accordion-header",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "accordion-eyebrow",
						children: "CORPORATE HEALTHCARE SOLUTIONS"
					}),
					/* @__PURE__ */ jsx("h2", {
						className: "accordion-title",
						children: "Everything your workforce needs in one telemedicine platform."
					}),
					/* @__PURE__ */ jsx("p", {
						className: "accordion-desc",
						children: "Build a healthier, more productive workforce with scalable corporate telemedicine services, virtual doctor visits, primary care support, and connected healthcare solutions employees can access anytime, across the U.S."
					})
				]
			}), /* @__PURE__ */ jsx("div", {
				className: "corp-accordion-container",
				onMouseEnter: () => setIsPaused(true),
				onMouseLeave: () => setIsPaused(false),
				children: SERVICES.map((svc, i) => {
					return /* @__PURE__ */ jsxs("div", {
						role: "button",
						tabIndex: 0,
						onKeyDown: (e) => {
							if (e.target !== e.currentTarget) return;
							if (e.key === "Enter" || e.key === " ") {
								e.preventDefault();
								(() => {
									setActiveIdx(i);
									setIsPaused(true);
								})(e);
							}
						},
						className: `accordion-panel ${i === activeIdx ? "active" : ""}`,
						onMouseEnter: () => {
							setActiveIdx(i);
							setIsPaused(true);
						},
						onClick: () => {
							setActiveIdx(i);
							setIsPaused(true);
						},
						style: {
							"--panel-accent": svc.accent,
							"--panel-image": `url(${svc.img})`
						},
						children: [/* @__PURE__ */ jsxs("div", {
							className: "accordion-spine",
							children: [/* @__PURE__ */ jsx("div", {
								className: "spine-icon",
								children: svc.icon
							}), /* @__PURE__ */ jsx("div", {
								className: "spine-label",
								children: svc.label
							})]
						}), /* @__PURE__ */ jsx("div", {
							className: "accordion-content",
							children: /* @__PURE__ */ jsxs("div", {
								className: "accordion-content-inner",
								children: [/* @__PURE__ */ jsx("h3", {
									className: "ac-title",
									children: svc.title
								}), /* @__PURE__ */ jsx("p", {
									className: "ac-desc",
									children: svc.desc
								})]
							})
						})]
					}, svc.label);
				})
			})]
		}),
		/* @__PURE__ */ jsx(WhyChooseUs, {}),
		/* @__PURE__ */ jsx(FAQ, {
			badge: "FAQ",
			title: "Frequently Asked Questions",
			description: "Everything you need to know about our corporate telemedicine services, benefits, and implementation.",
			sections: CORPORATE_FAQS
		})
	] });
}
//#endregion
export { CorporateDemo as default };
