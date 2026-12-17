import { useRef } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { motion, useInView, useScroll, useSpring, useTransform } from "framer-motion";
//#region src/assets/HomeImages/primary-care-doctor-online-consultation.webp
var primary_care_doctor_online_consultation_default = "/assets/primary-care-doctor-online-consultation-Bdx2sUBR.webp";
//#endregion
//#region src/assets/HomeImages/primary-care-telehealth-medical-services.webp
var primary_care_telehealth_medical_services_default = "/assets/primary-care-telehealth-medical-services-DOUJb1ZO.webp";
//#endregion
//#region src/components/PCPSection.jsx
var fadeUp = (delay = 0) => ({
	hidden: {
		opacity: 0,
		y: 32
	},
	visible: {
		opacity: 1,
		y: 0,
		transition: {
			duration: .65,
			ease: [
				.22,
				1,
				.36,
				1
			],
			delay
		}
	}
});
var fadeLeft = (delay = 0) => ({
	hidden: {
		opacity: 0,
		x: 40
	},
	visible: {
		opacity: 1,
		x: 0,
		transition: {
			duration: .7,
			ease: [
				.22,
				1,
				.36,
				1
			],
			delay
		}
	}
});
var scaleIn = (delay = 0) => ({
	hidden: {
		opacity: 0,
		scale: .88
	},
	visible: {
		opacity: 1,
		scale: 1,
		transition: {
			duration: .6,
			ease: [
				.34,
				1.4,
				.64,
				1
			],
			delay
		}
	}
});
var STEPS = [
	{
		n: 1,
		title: "Create your free account",
		desc: "Under 2 minutes. No credit card required."
	},
	{
		n: 2,
		title: "Complete a health intake",
		desc: "Share your medical history and current medications."
	},
	{
		n: 3,
		title: "Match with a provider",
		desc: "We surface the best-fit doctor for your needs and state."
	},
	{
		n: 4,
		title: "Start your video visit",
		desc: "Meet face-to-face from anywhere, on any device."
	},
	{
		n: 5,
		title: "Receive care instantly",
		desc: "Prescription sent to your pharmacy within minutes."
	}
];
function PCPSection() {
	const wrapperRef = useRef(null);
	const { scrollYProgress } = useScroll({
		target: wrapperRef,
		offset: ["start end", "start 0.52"]
	});
	const smoothProgress = useSpring(scrollYProgress, {
		stiffness: 75,
		damping: 18,
		restDelta: .001
	});
	const scale = useTransform(smoothProgress, [0, 1], [.87, 1]);
	const opacity = useTransform(smoothProgress, [
		0,
		.3,
		1
	], [
		0,
		.5,
		1
	]);
	const y = useTransform(smoothProgress, [0, 1], [56, 0]);
	const leftRef = useRef(null);
	const rightRef = useRef(null);
	const leftInView = useInView(leftRef, {
		once: true,
		margin: "-80px"
	});
	const rightInView = useInView(rightRef, {
		once: true,
		margin: "-80px"
	});
	return /* @__PURE__ */ jsx(motion.section, {
		className: "pcp-section",
		ref: wrapperRef,
		style: {
			scale,
			opacity,
			y
		},
		children: /* @__PURE__ */ jsxs("div", {
			className: "pcp-container",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "pcp-left",
				ref: leftRef,
				children: [
					/* @__PURE__ */ jsx(motion.div, {
						className: "pcp-badge",
						variants: fadeUp(0),
						initial: "hidden",
						animate: leftInView ? "visible" : "hidden",
						children: "NO PCP? NO PROBLEM."
					}),
					/* @__PURE__ */ jsxs(motion.h2, {
						className: "pcp-title",
						variants: fadeUp(.1),
						initial: "hidden",
						animate: leftInView ? "visible" : "hidden",
						children: ["Don’t have a primary care doctor?", /* @__PURE__ */ jsx("span", { children: "We've got you." })]
					}),
					/* @__PURE__ */ jsx(motion.p, {
						className: "pcp-desc",
						variants: fadeUp(.2),
						initial: "hidden",
						animate: leftInView ? "visible" : "hidden",
						children: "Whether you’re between doctors, new to an area, or simply can’t get an appointment soon enough, Humancare Connect gives you fast access to licensed providers for the care you need today, without the long wait."
					}),
					/* @__PURE__ */ jsx("div", {
						className: "pcp-features",
						children: [
							{
								n: "01",
								title: "Get Care Today",
								desc: "Skip the long wait times. Connect with a licensed provider the same day for everyday health concerns and quick medical support."
							},
							{
								n: "02",
								title: "Handle Everyday Health Needs",
								desc: "Prescription refills, lab orders, specialist referrals, and quick consultations — all in one convenient place."
							},
							{
								n: "03",
								title: "365 Days a Year",
								desc: "Your health doesn’t wait, and neither do we. Get care when you need it — including evenings, weekends, and holidays."
							}
						].map((f, i) => /* @__PURE__ */ jsxs(motion.div, {
							className: "pcp-feature-card",
							variants: fadeUp(.3 + i * .12),
							initial: "hidden",
							animate: leftInView ? "visible" : "hidden",
							whileHover: {
								y: -6,
								transition: {
									duration: .28,
									ease: [
										.22,
										1,
										.36,
										1
									]
								}
							},
							children: [/* @__PURE__ */ jsx("div", {
								className: "pcp-icon",
								children: f.n
							}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h4", { children: f.title }), /* @__PURE__ */ jsx("p", { children: f.desc })] })]
						}, f.n))
					})
				]
			}), /* @__PURE__ */ jsxs("div", {
				className: "pcp-right",
				ref: rightRef,
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "pcp-image-stack",
						children: [/* @__PURE__ */ jsx(motion.img, {
							src: primary_care_doctor_online_consultation_default,
							alt: "Primary care doctor providing virtual healthcare consultation to a patient",
							className: "pcp-img-main",
							variants: scaleIn(.15),
							initial: "hidden",
							animate: rightInView ? "visible" : "hidden",
							whileInView: { opacity: 1 },
							style: {
								originX: 1,
								originY: 0
							},
							loading: "lazy",
							decoding: "async"
						}), /* @__PURE__ */ jsx(motion.img, {
							src: primary_care_telehealth_medical_services_default,
							alt: "Telehealth medical services with stethoscope and laptop for primary care support",
							loading: "lazy",
							decoding: "async",
							className: "pcp-img-small",
							variants: scaleIn(.3),
							initial: "hidden",
							animate: rightInView ? "visible" : "hidden",
							style: {
								originX: 0,
								originY: 1
							}
						})]
					}),
					/* @__PURE__ */ jsxs(motion.div, {
						className: "pcp-steps-card",
						variants: fadeLeft(.2),
						initial: "hidden",
						animate: rightInView ? "visible" : "hidden",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "pcp-step-head",
							children: [/* @__PURE__ */ jsx("span", {
								className: "pcp-mini",
								children: "Get a doctor today — free to start"
							}), /* @__PURE__ */ jsx("h3", { children: "Your first visit, step by step" })]
						}), /* @__PURE__ */ jsx("div", {
							className: "pcp-steps",
							children: STEPS.map((step, i) => /* @__PURE__ */ jsxs(motion.div, {
								className: "pcp-step-wrap",
								variants: fadeUp(.35 + i * .08),
								initial: "hidden",
								animate: rightInView ? "visible" : "hidden",
								children: [/* @__PURE__ */ jsxs("div", {
									className: "pcp-step",
									children: [/* @__PURE__ */ jsx(motion.div, {
										className: "pcp-step-num",
										whileHover: {
											scale: 1.12,
											backgroundColor: "#436dba",
											color: "#fff",
											borderColor: "#436dba",
											transition: { duration: .22 }
										},
										children: step.n
									}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h4", { children: step.title }), /* @__PURE__ */ jsx("p", { children: step.desc })] })]
								}), i < 4 && /* @__PURE__ */ jsx("div", { className: "pcp-step-line" })]
							}, step.n))
						})]
					}),
					/* @__PURE__ */ jsx(motion.div, {
						className: "pcp-know-more-wrap",
						variants: fadeUp(.8),
						initial: "hidden",
						animate: rightInView ? "visible" : "hidden",
						children: /* @__PURE__ */ jsx(motion.button, {
							className: "pcp-know-more-btn",
							whileHover: {
								y: -4,
								boxShadow: "0 20px 48px rgba(67, 109, 186, 0.28)",
								transition: {
									duration: .28,
									ease: [
										.22,
										1,
										.36,
										1
									]
								}
							},
							whileTap: { scale: .97 },
							children: /* @__PURE__ */ jsxs("a", {
								href: "/primary-care-provider",
								children: ["Know More", /* @__PURE__ */ jsx("span", {
									className: "pcp-btn-arrow",
									"aria-hidden": "true",
									children: "→"
								})]
							})
						})
					})
				]
			})]
		})
	});
}
//#endregion
export { PCPSection as default };
