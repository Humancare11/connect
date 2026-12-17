import { useRef } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { motion, useInView, useScroll, useSpring, useTransform } from "framer-motion";
//#region src/components/WhySection.jsx
var fadeUp = (delay = 0) => ({
	hidden: {
		opacity: 0,
		y: 28
	},
	visible: {
		opacity: 1,
		y: 0,
		transition: {
			duration: .6,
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
var whyListVariants = {
	hidden: {},
	visible: { transition: { staggerChildren: .1 } }
};
var whyItemVariants = {
	hidden: {
		opacity: 0,
		y: 24
	},
	visible: {
		opacity: 1,
		y: 0,
		transition: {
			duration: .55,
			ease: [
				.22,
				1,
				.36,
				1
			]
		}
	}
};
function WhySection() {
	const wrapperRef = useRef(null);
	const { scrollYProgress } = useScroll({
		target: wrapperRef,
		offset: ["start end", "start 0.52"]
	});
	const smooth = useSpring(scrollYProgress, {
		stiffness: 75,
		damping: 18,
		restDelta: .001
	});
	const scale = useTransform(smooth, [0, 1], [.87, 1]);
	const opacity = useTransform(smooth, [
		0,
		.3,
		1
	], [
		0,
		.5,
		1
	]);
	const y = useTransform(smooth, [0, 1], [56, 0]);
	const leftRef = useRef(null);
	const leftInView = useInView(leftRef, {
		once: true,
		margin: "-80px"
	});
	const whyRef = useRef(null);
	const whyInView = useInView(whyRef, {
		once: true,
		margin: "-60px"
	});
	const visualRef = useRef(null);
	const visualInView = useInView(visualRef, {
		once: true,
		margin: "-60px"
	});
	return /* @__PURE__ */ jsx("div", {
		className: "why-section-container",
		children: /* @__PURE__ */ jsx(motion.div, {
			className: "why-section",
			id: "why",
			ref: wrapperRef,
			style: {
				scale,
				opacity,
				y
			},
			children: /* @__PURE__ */ jsxs("div", {
				className: "why-grid",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "why-left",
					ref: leftRef,
					children: [
						/* @__PURE__ */ jsx(motion.div, {
							className: "section-eyebrow",
							variants: fadeUp(0),
							initial: "hidden",
							animate: leftInView ? "visible" : "hidden",
							children: "WHY HUMANCARE CONNECT"
						}),
						/* @__PURE__ */ jsxs(motion.h2, {
							className: "section-title",
							variants: fadeUp(.1),
							initial: "hidden",
							animate: leftInView ? "visible" : "hidden",
							style: { marginBottom: "34px" },
							children: [
								"Built on trust,",
								/* @__PURE__ */ jsx("br", {}),
								"backed by real healthcare expertise."
							]
						}),
						/* @__PURE__ */ jsxs(motion.div, {
							className: "why-list",
							ref: whyRef,
							variants: whyListVariants,
							initial: "hidden",
							animate: whyInView ? "visible" : "hidden",
							children: [
								/* @__PURE__ */ jsx(motion.div, {
									className: "why-item",
									variants: whyItemVariants,
									children: /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
										className: "why-item-title",
										children: "HIPAA compliant"
									}), /* @__PURE__ */ jsx("div", {
										className: "why-item-desc",
										children: "Your privacy comes first. Our secure telemedicine platform uses advanced encryption and compliance standards to protect every online doctor consultation, medical record, prescription, and patient interaction."
									})] })
								}),
								/* @__PURE__ */ jsx(motion.div, {
									className: "why-item",
									variants: whyItemVariants,
									children: /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
										className: "why-item-title",
										children: "Licensed U.S. Physicians"
									}), /* @__PURE__ */ jsx("div", {
										className: "why-item-desc",
										children: "Every provider on Humancare Connect is carefully credentialed and licensed to deliver trusted telehealth services, virtual healthcare consultations, and high-quality patient care across multiple specialties."
									})] })
								}),
								/* @__PURE__ */ jsx(motion.div, {
									className: "why-item",
									variants: whyItemVariants,
									children: /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
										className: "why-item-title",
										children: "Transparent, Flat-Fee Pricing"
									}), /* @__PURE__ */ jsx("div", {
										className: "why-item-desc",
										children: "No surprise medical bills or hidden costs. Get affordable telemedicine services, upfront pricing, and flexible online healthcare access with or without insurance coverage."
									})] })
								}),
								/* @__PURE__ */ jsx(motion.div, {
									className: "why-item",
									variants: whyItemVariants,
									children: /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
										className: "why-item-title",
										children: "24/7 Human Support"
									}), /* @__PURE__ */ jsx("div", {
										className: "why-item-desc",
										children: "Talk to real people whenever you need help. Our support team is available around the clock to assist with online doctor appointments, prescriptions, virtual care coordination, and patient questions."
									})] })
								})
							]
						})
					]
				}), /* @__PURE__ */ jsxs("div", {
					className: "why-visual",
					ref: visualRef,
					children: [
						/* @__PURE__ */ jsxs(motion.div, {
							className: "stat-card-main",
							variants: fadeUp(.15),
							initial: "hidden",
							animate: visualInView ? "visible" : "hidden",
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "sc-label",
									children: "Healthcare That Puts You First"
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "sc-big",
									children: ["94", /* @__PURE__ */ jsx("span", {
										className: "sc-percent",
										children: "%"
									})]
								}),
								/* @__PURE__ */ jsx("div", {
									className: "sc-sub",
									children: "Simple. Secure. Accessible."
								}),
								/* @__PURE__ */ jsx("div", { className: "sc-divider" }),
								/* @__PURE__ */ jsx("div", {
									className: "sc-row",
									children: /* @__PURE__ */ jsx("span", { children: "Better Care Experiences" })
								}),
								/* @__PURE__ */ jsx("div", {
									className: "sc-prog",
									children: /* @__PURE__ */ jsx("div", {
										className: "sc-fill",
										style: { width: "98.2%" }
									})
								}),
								/* @__PURE__ */ jsx("div", {
									className: "sc-row",
									children: /* @__PURE__ */ jsx("span", { children: " Seamless Consultations " })
								}),
								/* @__PURE__ */ jsx("div", {
									className: "sc-prog",
									children: /* @__PURE__ */ jsx("div", {
										className: "sc-fill",
										style: { width: "99.7%" }
									})
								}),
								/* @__PURE__ */ jsx("div", {
									className: "sc-row",
									children: /* @__PURE__ */ jsx("span", { children: "Continuous Healthcare Support" })
								}),
								/* @__PURE__ */ jsx("div", {
									className: "sc-prog",
									children: /* @__PURE__ */ jsx("div", {
										className: "sc-fill",
										style: { width: "91.4%" }
									})
								})
							]
						}),
						/* @__PURE__ */ jsx(motion.div, {
							className: "stat-float sf1",
							variants: fadeUp(.25),
							initial: "hidden",
							animate: visualInView ? "visible" : "hidden",
							children: /* @__PURE__ */ jsx("div", {
								className: "sf-label",
								children: "ONLINE CARE 24/7"
							})
						}),
						/* @__PURE__ */ jsx(motion.div, {
							className: "stat-float sf2",
							variants: fadeUp(.32),
							initial: "hidden",
							animate: visualInView ? "visible" : "hidden",
							children: /* @__PURE__ */ jsx("div", {
								className: "sf-label",
								children: "Multiple Specialities"
							})
						}),
						/* @__PURE__ */ jsx(motion.div, {
							className: "stat-float sf3",
							variants: fadeUp(.38),
							initial: "hidden",
							animate: visualInView ? "visible" : "hidden",
							children: /* @__PURE__ */ jsx("div", {
								className: "sf-label",
								children: "Same Day Appointments"
							})
						}),
						/* @__PURE__ */ jsx(motion.div, {
							className: "stat-float sf4",
							variants: fadeUp(.44),
							initial: "hidden",
							animate: visualInView ? "visible" : "hidden",
							children: /* @__PURE__ */ jsx("div", {
								className: "sf-label",
								children: "LICENSED PROVIDERS VERIFIED"
							})
						}),
						/* @__PURE__ */ jsx(motion.div, {
							className: "stat-float sf5",
							variants: fadeUp(.5),
							initial: "hidden",
							animate: visualInView ? "visible" : "hidden",
							children: /* @__PURE__ */ jsx("div", {
								className: "sf-label",
								children: " Secure & Private Consultations "
							})
						}),
						/* @__PURE__ */ jsx(motion.div, {
							className: "stat-float sf6",
							variants: fadeUp(.56),
							initial: "hidden",
							animate: visualInView ? "visible" : "hidden",
							children: /* @__PURE__ */ jsx("div", {
								className: "sf-label",
								children: "Digital Prescriptions"
							})
						})
					]
				})]
			})
		})
	});
}
//#endregion
export { WhySection as default };
