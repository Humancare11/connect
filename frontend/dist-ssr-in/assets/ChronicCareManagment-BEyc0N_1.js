import { o as FAQ, u as SEO } from "../entry-server.js";
import { t as useServicePrice } from "./useServicePrice-DYpD7m5r.js";
/* empty css                          */
import { t as ServiceContact } from "./ServiceContact-7fS0x_ai.js";
import { t as ServiceBookingCard } from "./ServiceBookingCard-CSkMsteP.js";
/* empty css                       */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { FiAward, FiBarChart2, FiCheckCircle, FiClock, FiFileText, FiGlobe, FiHeart, FiLock, FiMonitor, FiPackage, FiSearch, FiShield, FiStar, FiUserCheck, FiVideo, FiZap } from "react-icons/fi";
//#endregion
//#region src/pages/NewServices/ChronicCareManagment.jsx
var HERO_IMAGE = {
	src: "/assets/chronic-care-management-telemedicine-CRKfQAeY.webp",
	alt: "Licensed healthcare provider conducting a virtual chronic care management consultation with a patient through telemedicine.",
	width: 1920,
	height: 700
};
var useBreakpoint = () => {
	const getBreakpoint = () => {
		const w = typeof window !== "undefined" ? window.innerWidth : 1200;
		return {
			isMobile: w < 640,
			isTablet: w >= 640 && w < 1024,
			isDesktop: w >= 1024
		};
	};
	const [bp, setBp] = useState(getBreakpoint);
	useEffect(() => {
		const handler = () => setBp(getBreakpoint());
		window.addEventListener("resize", handler);
		return () => window.removeEventListener("resize", handler);
	}, []);
	return bp;
};
var SERVICES = { "telehealth-services": {
	slug: "chronic-care-management",
	name: "CHRONIC CARE MANAGEMENT",
	serviceName: "Chronic Care Management",
	tagline: "Ongoing support for long term health conditions.",
	intro: "Manage chronic health conditions with personalized telemedicine services designed to support your long term health and well being. Connect with licensed healthcare providers who can help monitor symptoms, review treatment plans, manage medications, and provide ongoing healthcare guidance from the comfort of home.",
	accentColor: "#2563EB",
	accentGlow: "#2563EB20",
	heroIcon: FiMonitor,
	heroEmoji: "🖥️",
	description: "Chronic care management focuses on helping patients effectively manage ongoing medical conditions through regular monitoring, personalized treatment plans, and continuous healthcare support. Through Humancare Connect, patients can access convenient virtual healthcare services that promote better health outcomes and improved quality of life.",
	whyItMatters: "Chronic conditions often require ongoing medical attention and long term management. Regular follow up care, medication management, and professional guidance can help reduce complications, improve symptom control, and support overall wellness. Consistent care plays an important role in helping patients stay healthy and maintain their daily activities.",
	whoBenefits: [
		"Individuals living with chronic health conditions",
		"Patients managing diabetes or high blood pressure",
		"Adults with asthma, COPD, or respiratory conditions",
		"Individuals with heart disease or high cholesterol",
		"Patients seeking ongoing healthcare support and monitoring"
	],
	keyOutcomes: [
		"Same-day consultations with verified physicians",
		"E-prescriptions sent directly to your pharmacy",
		"Secure, HIPAA-compliant video sessions",
		"Integrated health records across visits"
	],
	steps: [
		{
			Icon: FiSearch,
			title: "Share Your Health Information",
			body: "Tell us about your condition, medical history, medications, symptoms, and healthcare goals through our secure intake process."
		},
		{
			Icon: FiFileText,
			title: "Connect With a Healthcare Provider",
			body: "Meet with a licensed healthcare provider who will review your health status and discuss your ongoing care needs."
		},
		{
			Icon: FiVideo,
			title: "Develop a Personalized Care Plan",
			body: "Receive recommendations for symptom management, medication adherence, lifestyle adjustments, and ongoing monitoring."
		},
		{
			Icon: FiPackage,
			title: "Stay Connected With Ongoing Support",
			body: "Schedule follow up appointments to review progress, address concerns, and make adjustments to your care plan when needed."
		}
	],
	faqs: [
		{
			q: "What is chronic care management?",
			a: "Chronic care management is an ongoing healthcare service designed to help patients manage long term medical conditions through regular monitoring, treatment planning, and professional support."
		},
		{
			q: "What conditions can be managed through chronic care services?",
			a: "Common conditions include diabetes, high blood pressure, asthma, COPD, heart disease, arthritis, high cholesterol, and other long term health concerns."
		},
		{
			q: "Can chronic care management be provided through telehealth?",
			a: "Yes. Telemedicine services allow patients to connect with healthcare providers remotely for ongoing support and monitoring."
		},
		{
			q: "Why is chronic care management important?",
			a: "Regular care and monitoring can help improve symptom control, reduce complications, and support better long term health outcomes."
		},
		{
			q: "How often should I schedule follow up visits?",
			a: "The frequency of follow up appointments depends on your condition, treatment plan, and healthcare provider's recommendations."
		},
		{
			q: "Can chronic care management help prevent complications?",
			a: "Yes. Ongoing monitoring and professional guidance can help identify potential issues early and support preventive care."
		},
		{
			q: "What are the benefits of virtual chronic care management?",
			a: "Virtual care offers convenient access to healthcare providers, flexible scheduling, and ongoing support from home."
		},
		{
			q: "Can healthcare providers monitor my progress remotely?",
			a: "Yes. Providers can review symptoms, treatment progress, medication adherence, and health goals during follow up visits."
		},
		{
			q: "Is chronic care management suitable for diabetes?",
			a: "Yes. Diabetes management is one of the most common conditions supported through chronic care services."
		},
		{
			q: "Can telehealth help manage high blood pressure?",
			a: "Yes. Healthcare providers can review blood pressure readings, discuss treatment plans, and provide ongoing support."
		},
		{
			q: "What role does medication management play in chronic care?",
			a: "Medication management helps ensure treatments remain effective, safe, and aligned with your healthcare needs."
		},
		{
			q: "Can chronic care services improve quality of life?",
			a: "Yes. Consistent healthcare support can help patients manage symptoms and maintain greater independence in daily life."
		},
		{
			q: "What happens during a chronic care consultation?",
			a: "A healthcare provider reviews your symptoms, treatment plan, medications, health goals, and overall condition management."
		},
		{
			q: "Can lifestyle changes help manage chronic conditions?",
			a: "Yes. Nutrition, physical activity, sleep habits, and stress management can play an important role in overall health."
		},
		{
			q: "Is chronic care management only for older adults?",
			a: "No. Adults of all ages living with chronic health conditions may benefit from ongoing healthcare support."
		},
		{
			q: "Can I discuss multiple chronic conditions during one appointment?",
			a: "Yes. Healthcare providers can review and manage multiple health concerns during a consultation."
		},
		{
			q: "Are virtual chronic care appointments secure?",
			a: "Yes. Humancare Connect uses secure telemedicine technology designed to protect patient information and privacy."
		},
		{
			q: "How do I get started with chronic care management?",
			a: "Schedule an appointment, discuss your condition with a healthcare provider, and receive a personalized care plan."
		},
		{
			q: "Why choose Humancare Connect for chronic care management?",
			a: "Humancare Connect provides secure telemedicine services, licensed healthcare providers, personalized care plans, and convenient access to ongoing healthcare support."
		}
	]
} };
var fadeUp = {
	hidden: {
		opacity: 0,
		y: 24
	},
	visible: (i = 0) => ({
		opacity: 1,
		y: 0,
		transition: {
			duration: .5,
			delay: i * .07,
			ease: [
				.25,
				.46,
				.45,
				.94
			]
		}
	})
};
var stagger = { visible: { transition: { staggerChildren: .08 } } };
var whyUsItems = [
	[
		FiAward,
		"Verified Providers",
		"Every clinician is credentialed, licensed, and continuously reviewed."
	],
	[
		FiHeart,
		"Patient-Centered Care",
		"Clinical decisions are made in partnership with you — never without your input."
	],
	[
		FiGlobe,
		"Nationwide Access",
		"Care without geographic limits — from metro centers to remote districts."
	],
	[
		FiZap,
		"Fast Scheduling",
		"From first contact to first appointment in hours, not weeks."
	],
	[
		FiLock,
		"Secure Platform",
		"Enterprise-grade encryption protects every record and transaction."
	],
	[
		FiBarChart2,
		"Outcome Accountability",
		"We track results and publicly report our care quality standards."
	]
];
function ChronicCareManagement() {
	const [slug, setSlug] = useState("telehealth-services");
	const s = SERVICES[slug] || SERVICES["telehealth-services"];
	useCallback((newSlug) => setSlug(newSlug), []);
	useBreakpoint();
	const { priceInfo } = useServicePrice(s.slug);
	const heroRef = useRef(null);
	const { scrollYProgress } = useScroll({
		target: heroRef,
		offset: ["start start", "end start"]
	});
	const heroOpacity = useTransform(scrollYProgress, [0, .7], [1, 0]);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(SEO, { usdPrice: priceInfo.usdAmount }), /* @__PURE__ */ jsx("div", {
		className: "service-page service-page--chronic-care",
		style: { "--service-accent": s.accentColor },
		children: /* @__PURE__ */ jsx(AnimatePresence, {
			mode: "wait",
			children: /* @__PURE__ */ jsxs(motion.div, {
				initial: { opacity: 0 },
				animate: { opacity: 1 },
				exit: { opacity: 0 },
				transition: { duration: .22 },
				children: [
					/* @__PURE__ */ jsxs("section", {
						ref: heroRef,
						className: "service-hero service-hero--with-image",
						children: [
							/* @__PURE__ */ jsx("img", {
								src: HERO_IMAGE.src,
								alt: HERO_IMAGE.alt,
								width: HERO_IMAGE.width,
								height: HERO_IMAGE.height,
								loading: "eager",
								fetchPriority: "high",
								className: "service-hero__bg-img"
							}),
							/* @__PURE__ */ jsx("div", { className: "service-hero__overlay" }),
							/* @__PURE__ */ jsxs(motion.div, {
								style: { opacity: heroOpacity },
								className: "service-hero__content-grid",
								children: [/* @__PURE__ */ jsxs("div", { children: [
									/* @__PURE__ */ jsx(motion.div, {
										initial: {
											opacity: 0,
											y: 20
										},
										animate: {
											opacity: 1,
											y: 0
										},
										transition: {
											duration: .45,
											delay: .1
										},
										children: /* @__PURE__ */ jsxs("div", {
											className: "service-pill",
											children: [/* @__PURE__ */ jsx("span", { className: "service-pill__dot" }), "SERVICES"]
										})
									}),
									/* @__PURE__ */ jsx(motion.h1, {
										initial: {
											opacity: 0,
											y: 32
										},
										animate: {
											opacity: 1,
											y: 0
										},
										transition: {
											duration: .6,
											delay: .18
										},
										className: "service-hero__title",
										children: s.name.split(" ").map((w, i, arr) => /* @__PURE__ */ jsx("span", { children: i === Math.floor(arr.length / 2) ? /* @__PURE__ */ jsxs("span", {
											className: "service-accent",
											children: [w, " "]
										}) : /* @__PURE__ */ jsxs("span", { children: [w, " "] }) }, i))
									}),
									/* @__PURE__ */ jsx(motion.p, {
										initial: {
											opacity: 0,
											y: 16
										},
										animate: {
											opacity: 1,
											y: 0
										},
										transition: {
											duration: .5,
											delay: .26
										},
										className: "service-hero__tagline",
										children: s.tagline
									}),
									/* @__PURE__ */ jsx(motion.p, {
										initial: {
											opacity: 0,
											y: 12
										},
										animate: {
											opacity: 1,
											y: 0
										},
										transition: {
											duration: .45,
											delay: .32
										},
										className: "service-hero__intro",
										children: s.intro
									})
								] }), /* @__PURE__ */ jsx(motion.div, {
									initial: {
										opacity: 0,
										y: 20
									},
									animate: {
										opacity: 1,
										y: 0
									},
									transition: {
										duration: .5,
										delay: .3
									},
									className: "service-hero__booking",
									children: /* @__PURE__ */ jsx(ServiceBookingCard, {
										priceInfo,
										name: s.serviceName,
										slug: s.slug
									})
								})]
							})
						]
					}),
					/* @__PURE__ */ jsx("section", {
						className: "service-section service-section--white",
						children: /* @__PURE__ */ jsxs("div", {
							className: "service-container",
							children: [/* @__PURE__ */ jsxs(motion.div, {
								variants: stagger,
								initial: "hidden",
								whileInView: "visible",
								viewport: {
									once: true,
									margin: "-60px"
								},
								className: "service-overview__grid",
								children: [/* @__PURE__ */ jsxs("div", { children: [
									/* @__PURE__ */ jsxs(motion.div, {
										variants: fadeUp,
										children: [/* @__PURE__ */ jsxs("div", {
											className: "service-label",
											children: [/* @__PURE__ */ jsx("div", { className: "service-label__line" }), /* @__PURE__ */ jsx("span", {
												className: "service-label__text",
												children: "Service Overview"
											})]
										}), /* @__PURE__ */ jsx("h2", {
											className: "service-heading-lg",
											children: "Comprehensive Care for Long Term Health Conditions"
										})]
									}),
									/* @__PURE__ */ jsx(motion.p, {
										variants: fadeUp,
										className: "service-overview__description",
										children: s.description
									}),
									/* @__PURE__ */ jsxs(motion.div, {
										variants: fadeUp,
										className: "service-why-matters",
										children: [/* @__PURE__ */ jsx("div", {
											className: "service-why-matters__label",
											children: "Why It Matters"
										}), /* @__PURE__ */ jsx("p", {
											className: "service-why-matters__text",
											children: s.whyItMatters
										})]
									}),
									/* @__PURE__ */ jsxs(motion.div, {
										variants: fadeUp,
										children: [/* @__PURE__ */ jsx("div", {
											className: "service-benefits-list__title",
											children: "Who Can Benefit"
										}), /* @__PURE__ */ jsx("div", {
											className: "service-benefits-list",
											children: s.whoBenefits.map((item, i) => /* @__PURE__ */ jsxs("div", {
												className: "service-benefit-item",
												children: [/* @__PURE__ */ jsx(FiCheckCircle, { className: "service-benefit-item__icon" }), item]
											}, i))
										})]
									})
								] }), /* @__PURE__ */ jsx(motion.div, {
									variants: fadeUp,
									className: "service-overview__sticky",
									children: /* @__PURE__ */ jsx(ServiceContact, { s })
								})]
							}), /* @__PURE__ */ jsx(motion.div, {
								variants: stagger,
								initial: "hidden",
								whileInView: "visible",
								viewport: { once: true },
								className: "service-outcomes-strip",
								children: s.keyOutcomes.map((o, i) => /* @__PURE__ */ jsxs(motion.div, {
									variants: fadeUp,
									custom: i,
									className: "service-outcome-card",
									children: [/* @__PURE__ */ jsx("div", { className: "service-outcome-card__dot" }), /* @__PURE__ */ jsx("p", {
										className: "service-outcome-card__text",
										children: o
									})]
								}, i))
							})]
						})
					}),
					/* @__PURE__ */ jsx("section", {
						className: "service-section service-section--surface",
						children: /* @__PURE__ */ jsx("div", {
							className: "service-container",
							children: /* @__PURE__ */ jsxs(motion.div, {
								variants: stagger,
								initial: "hidden",
								whileInView: "visible",
								viewport: {
									once: true,
									margin: "-60px"
								},
								className: "service-how-it-works__grid",
								children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs(motion.div, {
									variants: fadeUp,
									children: [
										/* @__PURE__ */ jsxs("div", {
											className: "service-label",
											children: [/* @__PURE__ */ jsx("div", { className: "service-label__line" }), /* @__PURE__ */ jsx("span", {
												className: "service-label__text",
												children: "Our Services"
											})]
										}),
										/* @__PURE__ */ jsxs("h2", {
											className: "service-heading-lg",
											children: [
												"Getting started is",
												" ",
												/* @__PURE__ */ jsx("span", {
													className: "service-accent",
													children: "simple."
												})
											]
										}),
										/* @__PURE__ */ jsx("p", {
											className: "service-section-header__subtitle",
											style: {
												marginBottom: 36,
												textAlign: "left"
											},
											children: "Accessing chronic care management through Humancare Connect is convenient, secure, and designed around your healthcare needs."
										})
									]
								}), /* @__PURE__ */ jsx(motion.div, {
									variants: stagger,
									initial: "hidden",
									whileInView: "visible",
									viewport: { once: true },
									className: "service-step-list",
									children: s.steps.map((step, i) => /* @__PURE__ */ jsxs(motion.div, {
										variants: fadeUp,
										custom: i,
										className: "service-step-item",
										children: [
											i < s.steps.length - 1 && /* @__PURE__ */ jsx("div", { className: "service-step-item__line" }),
											/* @__PURE__ */ jsx("div", {
												className: "service-step-item__icon-wrap",
												children: React.createElement(step.Icon, { style: {
													fontSize: 18,
													color: "#fff"
												} })
											}),
											/* @__PURE__ */ jsxs("div", {
												className: "service-step-item__content",
												children: [
													/* @__PURE__ */ jsxs("div", {
														className: "service-step-item__badge",
														children: ["Step ", i + 1]
													}),
													/* @__PURE__ */ jsx("div", {
														className: "service-step-item__title",
														children: step.title
													}),
													/* @__PURE__ */ jsx("p", {
														className: "service-step-item__body",
														children: step.body
													})
												]
											})
										]
									}, i))
								})] }), /* @__PURE__ */ jsx(motion.div, {
									variants: fadeUp,
									className: "service-overview__sticky",
									children: /* @__PURE__ */ jsxs("div", {
										className: "service-how-it-works__card",
										children: [
											React.createElement(s.heroIcon, { className: "service-how-it-works__card-icon" }),
											/* @__PURE__ */ jsx("h3", {
												className: "service-how-it-works__card-title",
												children: "Ready to begin?"
											}),
											/* @__PURE__ */ jsx("p", {
												className: "service-how-it-works__card-text",
												children: "Get convenient access to chronic care management through trusted telemedicine services and receive ongoing support from licensed healthcare providers."
											}),
											/* @__PURE__ */ jsx("button", {
												type: "button",
												className: "service-btn service-btn--primary service-btn--full",
												children: /* @__PURE__ */ jsx("a", {
													href: "/login",
													children: "Get Started Today"
												})
											}),
											/* @__PURE__ */ jsx("div", {
												className: "service-trust-grid",
												children: [
													[FiLock, "Secure & Private"],
													[FiZap, "Fast Response"],
													[FiUserCheck, "Verified Providers"],
													[FiFileText, "No Insurance Required"]
												].map(([Icon, lb], i) => /* @__PURE__ */ jsxs("div", {
													className: "service-trust-item",
													children: [/* @__PURE__ */ jsx(Icon, { className: "service-trust-item__icon" }), lb]
												}, i))
											})
										]
									})
								})]
							})
						})
					}),
					/* @__PURE__ */ jsx("section", {
						className: "service-section",
						children: /* @__PURE__ */ jsx("div", {
							className: "service-container",
							children: /* @__PURE__ */ jsxs(motion.div, {
								variants: stagger,
								initial: "hidden",
								whileInView: "visible",
								viewport: {
									once: true,
									margin: "-60px"
								},
								children: [/* @__PURE__ */ jsxs(motion.div, {
									variants: fadeUp,
									className: "service-section-header",
									children: [
										/* @__PURE__ */ jsxs("div", {
											className: "service-label service-label--center",
											children: [/* @__PURE__ */ jsx("div", { className: "service-label__line" }), /* @__PURE__ */ jsx("span", {
												className: "service-label__text",
												children: "Features & Benefits"
											})]
										}),
										/* @__PURE__ */ jsxs("h2", {
											className: "service-heading-lg",
											children: [
												"Managing Chronic Conditions",
												/* @__PURE__ */ jsx("br", {}),
												/* @__PURE__ */ jsx("span", {
													className: "service-accent",
													children: "Through Virtual Healthcare"
												})
											]
										}),
										/* @__PURE__ */ jsx("p", {
											className: "service-section-header__subtitle",
											children: "Every feature is designed around one goal: better outcomes for you."
										})
									]
								}), /* @__PURE__ */ jsxs(motion.div, {
									variants: fadeUp,
									className: "service-feature-card",
									children: [
										/* @__PURE__ */ jsx("p", { children: "Chronic conditions are long term health concerns that often require continuous medical attention, lifestyle adjustments, and regular monitoring. Conditions such as diabetes, high blood pressure, heart disease, asthma, arthritis, and chronic respiratory disorders can significantly impact daily life if not properly managed. Consistent healthcare support helps patients maintain better control of their symptoms and overall health." }),
										/* @__PURE__ */ jsx("p", { children: "At Humancare Connect, our chronic care management services provide patients with convenient access to licensed healthcare providers through secure telehealth services. Providers work closely with patients to review treatment plans, monitor symptoms, discuss medication management, and identify opportunities to improve health outcomes. Virtual healthcare services make it easier to stay connected with professional care while reducing the need for frequent in person visits." }),
										/* @__PURE__ */ jsx("p", { children: "Effective chronic care management goes beyond treating symptoms. It focuses on helping patients understand their conditions, make informed healthcare decisions, maintain healthy lifestyle habits, and prevent complications. Through personalized care and ongoing support, telemedicine services help patients take a proactive approach to managing their long term health." })
									]
								})]
							})
						})
					}),
					/* @__PURE__ */ jsx("section", {
						className: "service-section",
						children: /* @__PURE__ */ jsx("div", {
							className: "service-container",
							children: /* @__PURE__ */ jsxs(motion.div, {
								variants: stagger,
								initial: "hidden",
								whileInView: "visible",
								viewport: {
									once: true,
									margin: "-60px"
								},
								children: [/* @__PURE__ */ jsxs(motion.div, {
									variants: fadeUp,
									className: "service-section-header",
									children: [
										/* @__PURE__ */ jsxs("div", {
											className: "service-label service-label--center",
											children: [/* @__PURE__ */ jsx("div", { className: "service-label__line" }), /* @__PURE__ */ jsx("span", {
												className: "service-label__text",
												children: "Why Choose Us"
											})]
										}),
										/* @__PURE__ */ jsxs("h2", {
											className: "service-heading-lg",
											children: [
												"Results you can",
												" ",
												/* @__PURE__ */ jsx("span", {
													className: "service-accent",
													children: "measure."
												})
											]
										}),
										/* @__PURE__ */ jsx("p", {
											className: "service-section-header__subtitle",
											children: "Numbers that represent real patients, real outcomes."
										})
									]
								}), /* @__PURE__ */ jsx("div", {
									className: "service-why-us__grid",
									children: whyUsItems.map(([Icon, title, desc], i) => /* @__PURE__ */ jsxs(motion.div, {
										variants: fadeUp,
										custom: i,
										className: "service-why-us__card",
										children: [/* @__PURE__ */ jsx("div", {
											className: "service-why-us__card-icon-wrap",
											children: /* @__PURE__ */ jsx(Icon, { className: "service-why-us__card-icon" })
										}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
											className: "service-why-us__card-title",
											children: title
										}), /* @__PURE__ */ jsx("div", {
											className: "service-why-us__card-desc",
											children: desc
										})] })]
									}, i))
								})]
							})
						})
					}),
					/* @__PURE__ */ jsx("section", {
						className: "service-faq",
						children: /* @__PURE__ */ jsx(FAQ, {
							badge: "FAQ",
							title: `Questions about ${s.name}?`,
							description: "We've answered the most common questions below. Our care team is one message away if yours isn't listed.",
							sections: [{
								title: "Frequently Asked",
								items: s.faqs.map((faq) => ({
									question: faq.q,
									answer: faq.a
								}))
							}]
						})
					}),
					/* @__PURE__ */ jsx("section", {
						className: "service-section",
						children: /* @__PURE__ */ jsx("div", {
							className: "service-container",
							children: /* @__PURE__ */ jsx(motion.div, {
								initial: {
									opacity: 0,
									y: 32
								},
								whileInView: {
									opacity: 1,
									y: 0
								},
								viewport: {
									once: true,
									margin: "-60px"
								},
								transition: { duration: .6 },
								className: "service-cta-card",
								children: /* @__PURE__ */ jsxs("div", { children: [
									/* @__PURE__ */ jsxs("div", {
										className: "service-pill",
										children: [/* @__PURE__ */ jsx("span", { className: "service-pill__dot" }), "Start Today"]
									}),
									/* @__PURE__ */ jsxs("h2", {
										className: "service-cta-title",
										children: [
											"Ready to Take Control of",
											/* @__PURE__ */ jsx("br", {}),
											/* @__PURE__ */ jsx("span", {
												className: "service-accent",
												children: "Your Long Term Health?"
											})
										]
									}),
									/* @__PURE__ */ jsx("p", {
										className: "service-cta-desc",
										children: "Connect with a licensed healthcare provider through secure telemedicine services and receive personalized chronic care management designed to support your health goals and improve your quality of life."
									}),
									/* @__PURE__ */ jsx("div", {
										className: "service-cta-btn-group",
										children: /* @__PURE__ */ jsx("button", {
											type: "button",
											className: "service-btn service-btn--primary",
											children: /* @__PURE__ */ jsx("a", {
												href: "/login",
												children: "Get Started"
											})
										})
									}),
									/* @__PURE__ */ jsx("div", {
										className: "service-cta-trust",
										children: [
											[FiLock, "HIPAA Compliant"],
											[FiStar, "4.9/5 Rated"],
											[FiShield, "Verified Providers"],
											[FiFileText, "No Insurance Required"],
											[FiClock, "24/7 Access"]
										].map(([Icon, lb], i) => /* @__PURE__ */ jsxs("div", {
											className: "service-cta-trust__item",
											children: [/* @__PURE__ */ jsx(Icon, { className: "service-cta-trust__icon" }), lb]
										}, i))
									})
								] })
							})
						})
					})
				]
			}, slug)
		})
	})] });
}
//#endregion
export { ChronicCareManagement as default };
