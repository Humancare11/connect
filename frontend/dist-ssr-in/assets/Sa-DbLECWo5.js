import { Link } from "react-router-dom";
import { useRef } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { motion, useInView, useScroll, useSpring, useTransform } from "framer-motion";
import { FaBalanceScale, FaHeart, FaHeartbeat, FaPills, FaPlane, FaStethoscope, FaUserMd } from "react-icons/fa";
//#region src/components/Sa.jsx
var fadeUp = (delay = 0) => ({
	hidden: {
		opacity: 0,
		y: 36
	},
	visible: {
		opacity: 1,
		y: 0,
		transition: {
			duration: .6,
			ease: [
				.25,
				.46,
				.45,
				.94
			],
			delay
		}
	}
});
function RevealCard({ children, className, delay = 0, to }) {
	const ref = useRef(null);
	const isInView = useInView(ref, {
		once: true,
		margin: "-50px"
	});
	return /* @__PURE__ */ jsx(motion.div, {
		ref,
		className: `services-card-link-wrapper ${className}`,
		variants: fadeUp(delay),
		initial: "hidden",
		animate: isInView ? "visible" : "hidden",
		children: /* @__PURE__ */ jsx(Link, {
			to,
			className: "services-card-inner-link",
			tabIndex: 0,
			children
		})
	});
}
var D = [
	0,
	.08,
	.16,
	.24,
	.32,
	.4,
	.48
];
function Sa() {
	const headerRef = useRef(null);
	const headerInView = useInView(headerRef, {
		once: true,
		margin: "-60px"
	});
	const wrapperRef = useRef(null);
	const { scrollYProgress } = useScroll({
		target: wrapperRef,
		offset: ["start end", "start 0.55"]
	});
	const smoothProgress = useSpring(scrollYProgress, {
		stiffness: 80,
		damping: 20,
		restDelta: .001
	});
	const scale = useTransform(smoothProgress, [0, 1], [.88, 1]);
	const opacity = useTransform(smoothProgress, [
		0,
		.4,
		1
	], [
		0,
		.6,
		1
	]);
	const y = useTransform(smoothProgress, [0, 1], [48, 0]);
	return /* @__PURE__ */ jsx(motion.section, {
		ref: wrapperRef,
		className: "services-section-wrapper",
		style: {
			scale,
			opacity,
			y
		},
		children: /* @__PURE__ */ jsxs("div", {
			className: "services-inner-container",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "services-header-block",
				ref: headerRef,
				children: [/* @__PURE__ */ jsx(motion.span, {
					className: "services-eyebrow-label",
					variants: fadeUp(0),
					initial: "hidden",
					animate: headerInView ? "visible" : "hidden",
					children: "SERVICES"
				}), /* @__PURE__ */ jsxs(motion.h2, {
					className: "services-main-heading",
					variants: fadeUp(.15),
					initial: "hidden",
					animate: headerInView ? "visible" : "hidden",
					children: [
						"Everything you need for",
						/* @__PURE__ */ jsx("br", {}),
						/* @__PURE__ */ jsx("span", {
							className: "services-heading-highlight",
							children: "virtual healthcare, in one place."
						})
					]
				})]
			}), /* @__PURE__ */ jsxs("div", {
				className: "services-bento-grid",
				children: [
					/* @__PURE__ */ jsxs(RevealCard, {
						className: "services-card-item services-bento-large",
						delay: D[0],
						to: "/online-prescription-refills",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "services-card-header",
								children: [/* @__PURE__ */ jsx("div", {
									className: "services-icon-box",
									children: /* @__PURE__ */ jsx(FaPills, {})
								}), /* @__PURE__ */ jsx("h3", {
									className: "services-card-title",
									children: "Prescription Refills"
								})]
							}),
							/* @__PURE__ */ jsx("p", {
								className: "services-card-description",
								children: "Need a refill but don’t want to wait? Refill prescriptions online with a quick online doctor appointment with a licensed telemedicine doctor. If you have a chronic condition or just need to renew a prescription, get care when you need it and save yourself a trip to the clinic with quick, easy telemedicine appointments."
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "services-card-cta-link",
								children: ["Refill Prescription ", /* @__PURE__ */ jsx("span", {
									className: "cta-arrow",
									children: "→"
								})]
							}),
							/* @__PURE__ */ jsx("span", {
								className: "services-card-row-arrow",
								"aria-hidden": "true",
								children: "→"
							})
						]
					}),
					/* @__PURE__ */ jsxs(RevealCard, {
						className: "services-card-item services-bento-small-weightloss",
						delay: D[1],
						to: "/doctors-note-sick-notes",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "services-card-header",
								children: [/* @__PURE__ */ jsx("div", {
									className: "services-icon-box",
									children: /* @__PURE__ */ jsx(FaBalanceScale, {})
								}), /* @__PURE__ */ jsx("h3", {
									className: "services-card-title",
									children: "Doctor Note or Sick Note"
								})]
							}),
							/* @__PURE__ */ jsx("p", {
								className: "services-card-description",
								children: "Need a doctor’s note for work, school or daily activities? Chat with a licensed telemedicine doctor & receive a medical note when clinically indicated through a fast online doctor appointment. Convenient telemedicine services save you time, avoid unnecessary clinic visits, and provide the documentation you need."
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "services-card-cta-link",
								children: ["Get Started ", /* @__PURE__ */ jsx("span", {
									className: "cta-arrow",
									children: "→"
								})]
							}),
							/* @__PURE__ */ jsx("span", {
								className: "services-card-row-arrow",
								"aria-hidden": "true",
								children: "→"
							})
						]
					}),
					/* @__PURE__ */ jsxs(RevealCard, {
						className: "services-card-item services-bento-smal-1",
						delay: D[2],
						to: "/fit-to-fly-certificate",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "services-card-header",
								children: [/* @__PURE__ */ jsx("div", {
									className: "services-icon-box",
									children: /* @__PURE__ */ jsx(FaPlane, {})
								}), /* @__PURE__ */ jsx("h3", {
									className: "services-card-title",
									children: "Fit to Fly Certificate"
								})]
							}),
							/* @__PURE__ */ jsx("p", {
								className: "services-card-description",
								children: "Travel with confidence by getting a fit to fly certificate from a licensed telemedicine provider. If medically appropriate, obtain a professional fitness-to-travel assessment to meet airline requirements, recent surgery, pregnancy, or other health conditions without an unnecessary clinic visit."
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "services-card-cta-link",
								children: ["Get Certificate ", /* @__PURE__ */ jsx("span", {
									className: "cta-arrow",
									children: "→"
								})]
							}),
							/* @__PURE__ */ jsx("span", {
								className: "services-card-row-arrow",
								"aria-hidden": "true",
								children: "→"
							})
						]
					}),
					/* @__PURE__ */ jsxs(RevealCard, {
						className: "services-card-item services-bento-small",
						delay: D[3],
						to: "/general-consultation",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "services-card-header",
								children: [/* @__PURE__ */ jsx("div", {
									className: "services-icon-box",
									children: /* @__PURE__ */ jsx(FaStethoscope, {})
								}), /* @__PURE__ */ jsx("h3", {
									className: "services-card-title",
									children: "General Consultation"
								})]
							}),
							/* @__PURE__ */ jsx("p", {
								className: "services-card-description",
								children: "Get expert care for everyday health concerns with a licensed primary care doctor through a fast online doctor appointment. From cold and flu symptoms to infections, headaches, minor injuries, and preventive healthcare, our telemedicine services make it easy to get timely medical advice and personalized treatment from the comfort of home."
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "services-card-cta-link",
								children: ["See a Doctor ", /* @__PURE__ */ jsx("span", {
									className: "cta-arrow",
									children: "→"
								})]
							}),
							/* @__PURE__ */ jsx("span", {
								className: "services-card-row-arrow",
								"aria-hidden": "true",
								children: "→"
							})
						]
					}),
					/* @__PURE__ */ jsxs(RevealCard, {
						className: "services-card-item services-bento-small-0",
						delay: D[4],
						to: "/lab-requisitions",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "services-card-header",
								children: [/* @__PURE__ */ jsx("div", {
									className: "services-icon-box",
									children: /* @__PURE__ */ jsx(FaHeart, {})
								}), /* @__PURE__ */ jsx("h3", {
									className: "services-card-title",
									children: "Lab Requisition"
								})]
							}),
							/* @__PURE__ */ jsx("p", {
								className: "services-card-description",
								children: "Need lab testing for new symptoms, ongoing conditions, or routine health monitoring? Connect with a licensed healthcare provider to receive a lab requisition when medically appropriate, helping you take the next step toward an accurate diagnosis and personalized treatment."
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "services-card-cta-link",
								children: ["Learn More ", /* @__PURE__ */ jsx("span", {
									className: "cta-arrow",
									children: "→"
								})]
							}),
							/* @__PURE__ */ jsx("span", {
								className: "services-card-row-arrow",
								"aria-hidden": "true",
								children: "→"
							})
						]
					}),
					/* @__PURE__ */ jsxs(RevealCard, {
						className: "services-card-item services-bento-small-2",
						delay: D[5],
						to: "/online-second-medical-opinion",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "services-card-header",
								children: [/* @__PURE__ */ jsx("div", {
									className: "services-icon-box",
									children: /* @__PURE__ */ jsx(FaUserMd, {})
								}), /* @__PURE__ */ jsx("h3", {
									className: "services-card-title",
									children: "Online Second Medical Opinion"
								})]
							}),
							/* @__PURE__ */ jsx("p", {
								className: "services-card-description",
								children: "Get trusted guidance from qualified specialists with an independent review of your diagnosis, treatment plan, or surgery recommendation, helping you make informed healthcare decisions with confidence."
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "services-card-cta-link",
								children: ["Get a Second Opinion ", /* @__PURE__ */ jsx("span", {
									className: "cta-arrow",
									children: "→"
								})]
							}),
							/* @__PURE__ */ jsx("span", {
								className: "services-card-row-arrow",
								"aria-hidden": "true",
								children: "→"
							})
						]
					}),
					/* @__PURE__ */ jsxs(RevealCard, {
						className: "services-card-item services-bento-wide",
						delay: D[6],
						to: "/chronic-care-management",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "services-card-header",
								children: [/* @__PURE__ */ jsx("div", {
									className: "services-icon-box",
									children: /* @__PURE__ */ jsx(FaHeartbeat, {})
								}), /* @__PURE__ */ jsx("h3", {
									className: "services-card-title",
									children: "Chronic Care Management"
								})]
							}),
							/* @__PURE__ */ jsx("p", {
								className: "services-card-description",
								children: "Manage chronic conditions with ongoing support from licensed healthcare providers through our telemedicine services. Whether you're living with diabetes, asthma, thyroid disorders, hypertension, or high cholesterol, receive personalized treatment plans, regular follow-ups, and continuity of care to help you stay healthier every day."
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "services-card-cta-link",
								children: ["Manage condition ", /* @__PURE__ */ jsx("span", {
									className: "cta-arrow",
									children: "→"
								})]
							}),
							/* @__PURE__ */ jsx("span", {
								className: "services-card-row-arrow",
								"aria-hidden": "true",
								children: "→"
							})
						]
					})
				]
			})]
		})
	});
}
//#endregion
export { Sa as default };
