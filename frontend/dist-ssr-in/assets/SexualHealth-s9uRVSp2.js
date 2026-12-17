import { o as FAQ, u as SEO } from "../entry-server.js";
/* empty css                          */
import { t as ServiceContact } from "./ServiceContact-7fS0x_ai.js";
/* empty css                       */
import { Link } from "react-router-dom";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { FiAward, FiBarChart2, FiCalendar, FiCheckCircle, FiClock, FiFileText, FiGlobe, FiHeart, FiLock, FiMonitor, FiPackage, FiSearch, FiShield, FiStar, FiUserCheck, FiVideo, FiZap } from "react-icons/fi";
//#region src/pages/NewServices/SexualHealth.jsx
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
	slug: "telehealth-services",
	name: "SEXUAL HEALTH",
	heroTitle: "SEXUAL HEALTH SERVICES",
	tagline: "Confidential care for your sexual health and wellness.",
	intro: "Access professional sexual health support through secure telemedicine services. Connect with licensed healthcare providers to discuss sexual wellness concerns, symptoms, preventive care, testing guidance, treatment options, and reproductive health questions in a private and judgment free environment.",
	accentColor: "#2563EB",
	accentGlow: "#2563EB20",
	heroIcon: FiMonitor,
	heroEmoji: "🖥️",
	description: "Sexual health is an important part of overall well being. Through Humancare Connect, patients can access convenient and confidential sexual health services without the discomfort or barriers that may prevent them from seeking care. Our healthcare providers offer guidance, evaluations, and treatment recommendations for a wide range of sexual health concerns through secure virtual healthcare services.",
	whyItMatters: "Sexual health affects physical health, emotional well being, relationships, and quality of life. Early evaluation and professional guidance can help address concerns, reduce health risks, support preventive care, and improve confidence in managing sexual wellness.",
	whoBenefits: [
		"Adults seeking confidential sexual health guidance",
		"Individuals with sexual wellness concerns or symptoms",
		"Patients seeking STI and STD testing guidance",
		"Patients seeking STI and STD testing guidance",
		"Adults looking for preventive sexual health care and education"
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
			title: "Share Your Concerns",
			body: "Tell us about your symptoms, sexual health concerns, medical history, and wellness goals through our secure intake process."
		},
		{
			Icon: FiFileText,
			title: "Connect With a Healthcare Provider",
			body: "Meet with a licensed healthcare provider who will discuss your concerns and evaluate your healthcare needs."
		},
		{
			Icon: FiVideo,
			title: "Receive Personalized Guidance",
			body: "Your provider may discuss testing recommendations, treatment options, preventive care strategies, or additional follow up care when appropriate."
		},
		{
			Icon: FiPackage,
			title: "Take Control of Your Sexual Health",
			body: "Follow your personalized care plan and access ongoing support as needed through secure telehealth services."
		}
	],
	features: [
		{
			Icon: FiLock,
			title: "HIPAA-Secure Platform",
			desc: "End-to-end encrypted sessions protect every conversation and record."
		},
		{
			Icon: FiZap,
			title: "Under 15-Min Wait",
			desc: "Our average queue time is less than 15 minutes, even at peak hours."
		},
		{
			Icon: FiUserCheck,
			title: "Board-Certified Doctors",
			desc: "Every provider is credentialed, state-licensed, and continuously reviewed."
		},
		{
			Icon: FiCalendar,
			title: "Flexible Scheduling",
			desc: "Book ahead or consult on demand — evenings, weekends, holidays included."
		},
		{
			Icon: FiFileText,
			title: "Insurance Integration",
			desc: "We verify your coverage in real time and handle claims on your behalf."
		},
		{
			Icon: FiGlobe,
			title: "Multilingual Support",
			desc: "Consultations available in 14+ languages with live interpreter access."
		}
	],
	faqs: [
		{
			q: "What are sexual health services?",
			a: "Sexual health services provide education, evaluation, guidance, prevention strategies, and treatment recommendations related to sexual wellness and reproductive health."
		},
		{
			q: "Can I discuss sexual health concerns online?",
			a: "Yes. Telemedicine services allow patients to discuss sexual health concerns privately with licensed healthcare providers."
		},
		{
			q: "Is online sexual health care confidential?",
			a: "Yes. Humancare Connect uses secure telemedicine technology designed to protect patient privacy and confidentiality."
		},
		{
			q: "What sexual health concerns can be discussed during a virtual appointment?",
			a: "Patients may discuss sexual wellness concerns, symptoms, STI and STD questions, reproductive health, sexual function concerns, and preventive care."
		},
		{
			q: "Can telehealth help with STI and STD concerns?",
			a: "Yes. Healthcare providers can discuss symptoms, testing recommendations, prevention strategies, and treatment options when appropriate."
		},
		{
			q: "Can I receive guidance about safe sexual practices?",
			a: "Yes. Providers can offer education and recommendations related to safer sexual health practices and prevention."
		},
		{
			q: "What are the benefits of virtual sexual health services?",
			a: "Virtual care offers privacy, convenience, flexibility, and easier access to professional healthcare support."
		},
		{
			q: "Can I discuss reproductive health concerns during a consultation?",
			a: "Yes. Providers can discuss reproductive health questions and recommend appropriate next steps when needed."
		},
		{
			q: "Are sexual health consultations judgment free?",
			a: "Yes. Healthcare providers offer professional, respectful, and confidential care focused on patient well being."
		},
		{
			q: "Can telehealth help with sexual wellness concerns?",
			a: "Yes. Patients can discuss a variety of concerns related to sexual health, wellness, and intimate relationships."
		},
		{
			q: "What happens during a sexual health consultation?",
			a: "A healthcare provider will discuss your symptoms, concerns, health history, and wellness goals to better understand your needs."
		},
		{
			q: "Can I ask questions about STI and STD prevention?",
			a: "Yes. Providers can discuss prevention strategies, risk reduction, and recommendations for maintaining sexual health."
		},
		{
			q: "When should I seek sexual health support?",
			a: "You should seek support whenever you experience symptoms, concerns, changes in sexual health, or questions about prevention and wellness."
		},
		{
			q: "Can virtual appointments help reduce barriers to care?",
			a: "Yes. Telehealth services make it easier to access care from a private and convenient location."
		},
		{
			q: "Are sexual health services only for people with symptoms?",
			a: "No. Preventive care, education, and wellness discussions are important aspects of maintaining sexual health."
		},
		{
			q: "Can I schedule follow up appointments if needed?",
			a: "Yes. Follow up consultations may be recommended based on your individual healthcare needs."
		},
		{
			q: "Why is preventive sexual health care important?",
			a: "Preventive care can help reduce health risks, support early detection of concerns, and promote overall wellness."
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
function SexualHealth() {
	useBreakpoint();
	const [slug, setSlug] = useState("telehealth-services");
	const s = SERVICES[slug] || SERVICES["telehealth-services"];
	useCallback((newSlug) => setSlug(newSlug), []);
	const heroRef = useRef(null);
	const { scrollYProgress } = useScroll({
		target: heroRef,
		offset: ["start start", "end start"]
	});
	const heroOpacity = useTransform(scrollYProgress, [0, .7], [1, 0]);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(SEO, {}), /* @__PURE__ */ jsx("div", {
		className: "service-page service-page--sexual-health",
		style: { "--service-accent": s.accentColor },
		children: /* @__PURE__ */ jsx(AnimatePresence, {
			mode: "wait",
			children: /* @__PURE__ */ jsxs(motion.div, {
				initial: { opacity: 0 },
				animate: { opacity: 1 },
				exit: { opacity: 0 },
				transition: { duration: .22 },
				children: [
					/* @__PURE__ */ jsx("section", {
						ref: heroRef,
						className: "service-hero",
						children: /* @__PURE__ */ jsxs(motion.div, {
							style: { opacity: heroOpacity },
							className: "service-hero__content-standalone",
							children: [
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
										children: [/* @__PURE__ */ jsx("span", { className: "service-pill__dot" }), "Humancare Connect"]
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
									children: (s.heroTitle || s.name).split(" ").map((w, i, arr) => /* @__PURE__ */ jsx("span", { children: i === Math.floor(arr.length / 2) ? /* @__PURE__ */ jsxs("span", {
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
								}),
								/* @__PURE__ */ jsxs(motion.div, {
									initial: {
										opacity: 0,
										y: 10
									},
									animate: {
										opacity: 1,
										y: 0
									},
									transition: {
										duration: .4,
										delay: .38
									},
									className: "service-hero__btn-group",
									children: [/* @__PURE__ */ jsx("button", {
										type: "button",
										className: "service-btn service-btn--primary",
										children: /* @__PURE__ */ jsx("a", {
											href: "/login",
											children: "Get Started"
										})
									}), /* @__PURE__ */ jsx("button", {
										type: "button",
										className: "service-btn service-btn--ghost",
										children: /* @__PURE__ */ jsx(Link, {
											to: "/appointment-booking",
											state: { tab: "spec" },
											children: "Request Your Lab Consultation Today"
										})
									})]
								})
							]
						})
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
											children: "Confidential Sexual Health Care From Anywhere"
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
											children: "Accessing sexual health support through Humancare Connect is secure, private, and designed to protect your confidentiality."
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
												children: "Get confidential sexual health support through trusted telemedicine services and receive professional guidance from licensed healthcare providers."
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
												"Supporting Sexual Wellness",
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
										/* @__PURE__ */ jsx("p", { children: "Sexual health includes physical, emotional, mental, and social aspects of well being related to sexuality and intimate relationships. Maintaining good sexual health involves understanding your body, practicing preventive care, recognizing symptoms when they occur, and seeking professional guidance when concerns arise. Access to timely healthcare can help individuals make informed decisions about their sexual wellness." }),
										/* @__PURE__ */ jsx("p", { children: "At Humancare Connect, our sexual health services provide convenient access to licensed healthcare providers through secure telemedicine services. Patients can discuss concerns related to sexual function, sexually transmitted infections, reproductive health, prevention strategies, relationship concerns, and overall sexual wellness. Virtual healthcare services help remove barriers that often prevent people from seeking care." }),
										/* @__PURE__ */ jsx("p", { children: "Many sexual health concerns are common and treatable when addressed early. Whether you have questions about symptoms, testing, prevention, treatment options, or general sexual wellness, telehealth services provide a confidential and supportive environment where patients can receive professional guidance and personalized recommendations." })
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
											"Ready to Take Charge of",
											/* @__PURE__ */ jsx("br", {}),
											/* @__PURE__ */ jsx("span", {
												className: "service-accent",
												children: "Your Sexual Health?"
											})
										]
									}),
									/* @__PURE__ */ jsx("p", {
										className: "service-cta-desc",
										children: "Connect with a licensed healthcare provider through secure telemedicine services and receive confidential support for your sexual wellness concerns. Get trusted guidance, personalized care, and peace of mind from wherever you are."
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
export { SexualHealth as default };
