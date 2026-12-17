import { t as general_physician_patient_health_checkup_default } from "./general-physician-patient-health-checkup-THffiLev.js";
import { t as pediatric_specialist_child_health_checkup_consultation_default } from "./pediatric-specialist-child-health-checkup-consultation-BdQYjer5.js";
import { Link } from "react-router-dom";
import { useRef } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { motion, useInView } from "framer-motion";
//#region src/components/EverydayCareSection.jsx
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
function EverydayCareSection() {
	const headerRef = useRef(null);
	const gridRef = useRef(null);
	const headerInView = useInView(headerRef, {
		once: true,
		margin: "-60px"
	});
	const gridInView = useInView(gridRef, {
		once: true,
		margin: "-60px"
	});
	return /* @__PURE__ */ jsx("section", {
		className: "ecs-section",
		children: /* @__PURE__ */ jsxs("div", {
			className: "ecs-container",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "ecs-header",
				ref: headerRef,
				children: [
					/* @__PURE__ */ jsxs(motion.div, {
						className: "ecs-eyebrow",
						variants: fadeUp(0),
						initial: "hidden",
						animate: headerInView ? "visible" : "hidden",
						children: [/* @__PURE__ */ jsx("span", { className: "ecs-eyebrow-dot" }), "POPULAR SERVICES"]
					}),
					/* @__PURE__ */ jsx(motion.h2, {
						className: "ecs-title",
						variants: fadeUp(.1),
						initial: "hidden",
						animate: headerInView ? "visible" : "hidden",
						children: "Most Popular Services"
					}),
					/* @__PURE__ */ jsx(motion.p, {
						className: "ecs-subtitle",
						variants: fadeUp(.2),
						initial: "hidden",
						animate: headerInView ? "visible" : "hidden",
						children: "Get convenient, trusted consultations for everyday health concerns and your family’s most common healthcare needs, with easy access to qualified doctors online."
					})
				]
			}), /* @__PURE__ */ jsxs("div", {
				className: "ecs-grid",
				ref: gridRef,
				children: [/* @__PURE__ */ jsx(motion.div, {
					variants: fadeUp(.12),
					initial: "hidden",
					animate: gridInView ? "visible" : "hidden",
					children: /* @__PURE__ */ jsx(Link, {
						to: "/general-and-everyday-care/general-physician",
						className: "ecs-card-link",
						"aria-label": "Find Your General Practitioner",
						children: /* @__PURE__ */ jsxs("div", {
							className: "ecs-card ecs-card--gp",
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "ecs-card-bg-wrap",
									children: /* @__PURE__ */ jsx("img", {
										decoding: "async",
										src: general_physician_patient_health_checkup_default,
										width: "562",
										height: "430",
										alt: "General Practitioner doctor consultation",
										className: "ecs-card-bg-img",
										loading: "lazy"
									})
								}),
								/* @__PURE__ */ jsx("div", { className: "ecs-card-gradient-overlay" }),
								/* @__PURE__ */ jsxs("div", {
									className: "ecs-card-content",
									children: [/* @__PURE__ */ jsxs("div", {
										className: "ecs-card-body",
										children: [
											/* @__PURE__ */ jsxs("span", {
												className: "ecs-card-badge",
												children: [/* @__PURE__ */ jsx("span", { className: "ecs-card-badge-dot" }), "General Practitioner"]
											}),
											/* @__PURE__ */ jsx("h3", {
												className: "ecs-card-title",
												children: "Everyday Care Starts Here"
											}),
											/* @__PURE__ */ jsx("p", {
												className: "ecs-card-desc",
												children: "Get convenient access to a qualified General Practitioner for routine healthcare, medical concerns, and personalized guidance."
											})
										]
									}), /* @__PURE__ */ jsx("div", {
										className: "ecs-card-footer",
										children: /* @__PURE__ */ jsxs("span", {
											className: "ecs-card-cta",
											children: ["Find Your General Practitioner", /* @__PURE__ */ jsx("span", {
												className: "ecs-card-cta-arrow",
												children: "→"
											})]
										})
									})]
								})
							]
						})
					})
				}), /* @__PURE__ */ jsx(motion.div, {
					variants: fadeUp(.24),
					initial: "hidden",
					animate: gridInView ? "visible" : "hidden",
					children: /* @__PURE__ */ jsx(Link, {
						to: "/child-and-family-care/pediatrics",
						className: "ecs-card-link",
						"aria-label": "Find a Pediatrician",
						children: /* @__PURE__ */ jsxs("div", {
							className: "ecs-card ecs-card--pedia",
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "ecs-card-bg-wrap",
									children: /* @__PURE__ */ jsx("img", {
										decoding: "async",
										src: pediatric_specialist_child_health_checkup_consultation_default,
										width: "562",
										height: "430",
										alt: "Pediatrician examining a child patient",
										className: "ecs-card-bg-img",
										loading: "lazy"
									})
								}),
								/* @__PURE__ */ jsx("div", { className: "ecs-card-gradient-overlay" }),
								/* @__PURE__ */ jsxs("div", {
									className: "ecs-card-content",
									children: [/* @__PURE__ */ jsxs("div", {
										className: "ecs-card-body",
										children: [
											/* @__PURE__ */ jsxs("span", {
												className: "ecs-card-badge",
												children: [/* @__PURE__ */ jsx("span", { className: "ecs-card-badge-dot" }), "Pediatrics"]
											}),
											/* @__PURE__ */ jsx("h3", {
												className: "ecs-card-title",
												children: "Expert Care for Your Child"
											}),
											/* @__PURE__ */ jsx("p", {
												className: "ecs-card-desc",
												children: "Find the right pediatric care for your child, from routine checkups to common childhood concerns."
											})
										]
									}), /* @__PURE__ */ jsx("div", {
										className: "ecs-card-footer",
										children: /* @__PURE__ */ jsxs("span", {
											className: "ecs-card-cta",
											children: ["Find a Pediatrician", /* @__PURE__ */ jsx("span", {
												className: "ecs-card-cta-arrow",
												children: "→"
											})]
										})
									})]
								})
							]
						})
					})
				})]
			})]
		})
	});
}
//#endregion
export { EverydayCareSection as default };
