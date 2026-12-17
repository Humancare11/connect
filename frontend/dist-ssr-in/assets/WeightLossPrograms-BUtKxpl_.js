import { o as FAQ, u as SEO } from "../entry-server.js";
/* empty css                          */
import { t as ServiceContact } from "./ServiceContact-7fS0x_ai.js";
/* empty css                       */
import { Link } from "react-router-dom";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { FiAward, FiBarChart2, FiCalendar, FiCheckCircle, FiClock, FiFileText, FiGlobe, FiHeart, FiLock, FiMonitor, FiPackage, FiSearch, FiShield, FiStar, FiUserCheck, FiVideo, FiZap } from "react-icons/fi";
//#region src/pages/NewServices/WeightLossPrograms.jsx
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
	name: "WEIGHT LOSS PROGRAMS",
	tagline: "Personalized support for healthy and sustainable weight management.",
	intro: "Achieve your health goals with personalized weight loss programs through secure telemedicine services. Connect with licensed healthcare providers who can help you create a realistic weight management plan based on your health history, lifestyle, and individual needs. Get expert guidance from the comfort of your home.",
	accentColor: "#2563EB",
	accentGlow: "#2563EB20",
	heroIcon: FiMonitor,
	heroEmoji: "🖥️",
	description: "Weight loss programs are personalized healthcare services designed to help individuals achieve and maintain a healthy weight through evidence based strategies. Through Humancare Connect, patients can connect with licensed healthcare providers who assess their health status, discuss weight management goals, and recommend appropriate lifestyle changes, nutrition guidance, and treatment options when clinically appropriate.",
	whyItMatters: "Maintaining a healthy weight can support overall wellness and may help reduce the risk of health conditions such as high blood pressure, type 2 diabetes, heart disease, sleep apnea, and joint problems. Professional weight management support can help patients build sustainable habits and achieve long term success.",
	whoBenefits: [
		"Adults seeking healthy weight management support",
		"Individuals struggling with overweight or obesity",
		"Patients looking to improve overall health and wellness",
		"People managing weight related health conditions",
		"Individuals seeking personalized nutrition and lifestyle guidance"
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
			title: "Share Your Health Goals",
			body: "Tell us about your weight management goals, health history, lifestyle habits, and any existing medical conditions."
		},
		{
			Icon: FiFileText,
			title: "Meet With a Healthcare Provider",
			body: "Connect with a licensed healthcare provider who will evaluate your needs and discuss personalized weight loss strategies."
		},
		{
			Icon: FiVideo,
			title: "Receive a Personalized Plan",
			body: "Your provider may recommend nutrition guidance, lifestyle modifications, activity goals, and other weight management approaches."
		},
		{
			Icon: FiPackage,
			title: "Stay on Track",
			body: "Continue your journey with ongoing support, follow up appointments, and adjustments to your plan as needed."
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
			q: "What is a weight loss program?",
			a: "A weight loss program is a personalized plan designed to help individuals achieve and maintain a healthy weight through nutrition guidance, lifestyle changes, physical activity, and professional healthcare support."
		},
		{
			q: "Can telehealth help with weight loss?",
			a: "Yes. Telemedicine services provide convenient access to healthcare providers who can offer weight management guidance, monitor progress, and recommend personalized strategies."
		},
		{
			q: "Who can benefit from a weight loss program?",
			a: "Adults seeking healthier lifestyle habits, weight management support, or help managing weight related health conditions may benefit from a structured program."
		},
		{
			q: "Are weight loss programs personalized?",
			a: "Yes. Healthcare providers consider your health history, goals, lifestyle habits, and current health status when creating recommendations."
		},
		{
			q: "Can weight loss improve overall health?",
			a: "Maintaining a healthy weight may help support heart health, blood pressure management, blood sugar control, mobility, and overall wellness."
		},
		{
			q: "How do I get started with a weight loss program?",
			a: "You can schedule an online appointment, discuss your goals with a healthcare provider, and receive a personalized weight management plan."
		},
		{
			q: "Are virtual weight loss consultations effective?",
			a: "Virtual consultations provide convenient access to professional guidance and ongoing support while helping patients stay engaged in their health goals."
		},
		{
			q: "Can weight loss programs help with obesity?",
			a: "Yes. Weight management programs can provide support for individuals living with overweight or obesity through personalized care and lifestyle recommendations."
		},
		{
			q: "What role does nutrition play in weight loss?",
			a: "Balanced nutrition is a key component of healthy weight management and can help support sustainable long term results."
		},
		{
			q: "How often should I follow up with a provider?",
			a: "Follow up schedules vary based on individual goals, progress, and healthcare needs."
		},
		{
			q: "Can weight loss programs support long term success?",
			a: "Yes. Sustainable habits and ongoing support are important factors in maintaining long term weight management results."
		},
		{
			q: "Do I need to exercise to lose weight?",
			a: "Physical activity is often recommended as part of a comprehensive weight management plan, but recommendations vary by individual."
		},
		{
			q: "Can weight loss help reduce health risks?",
			a: "Achieving a healthier weight may help reduce risks associated with conditions such as type 2 diabetes, heart disease, and high blood pressure."
		},
		{
			q: "Are online weight loss programs secure?",
			a: "Yes. Humancare Connect uses secure telemedicine technology to protect patient privacy and healthcare information."
		},
		{
			q: "Can healthcare providers monitor my progress remotely?",
			a: "Yes. Providers can review your progress during follow up appointments and recommend adjustments to your plan when appropriate."
		},
		{
			q: "What makes a healthy weight loss plan?",
			a: "Healthy weight loss plans focus on balanced nutrition, sustainable lifestyle changes, realistic goals, and ongoing support."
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
function WeightLossPrograms() {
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
		className: "service-page service-page--weight-loss",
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
											children: "What Are Weight Loss Programs?"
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
											children: "Beginning your weight loss journey through Humancare Connect is convenient, secure, and designed around your individual needs."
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
												children: "Take control of your health with personalized weight loss programs through Humancare Connect. Connect with a licensed healthcare provider and start building healthier habits today."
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
												"Understanding Weight Loss",
												/* @__PURE__ */ jsx("br", {}),
												/* @__PURE__ */ jsx("span", {
													className: "service-accent",
													children: "Programs"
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
										/* @__PURE__ */ jsx("p", { children: "Weight loss is not simply about reducing numbers on a scale. Effective weight management focuses on improving overall health through sustainable lifestyle changes, balanced nutrition, regular physical activity, and professional healthcare guidance. Every individual has unique health needs, which is why personalized care plays an important role in long term success." }),
										/* @__PURE__ */ jsx("p", { children: "At Humancare Connect, our weight loss programs are designed to provide patient centered support through virtual healthcare services. Licensed healthcare providers evaluate factors such as current weight, medical history, lifestyle habits, nutrition patterns, and health goals to develop individualized recommendations. This personalized approach helps patients make meaningful progress while prioritizing their overall well being." }),
										/* @__PURE__ */ jsx("p", { children: "Weight loss programs may benefit individuals who are managing obesity, weight related health concerns, or difficulties maintaining healthy lifestyle habits. Through secure telemedicine services, patients can access professional support, receive ongoing guidance, and stay accountable throughout their weight management journey without the need for frequent in person visits." })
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
											"Ready to Reach Your Weight",
											/* @__PURE__ */ jsx("br", {}),
											/* @__PURE__ */ jsx("span", {
												className: "service-accent",
												children: "Management Goals?"
											})
										]
									}),
									/* @__PURE__ */ jsx("p", {
										className: "service-cta-desc",
										children: "Take control of your health with personalized weight loss programs through Humancare Connect. Connect with a licensed healthcare provider, receive expert guidance, and start building healthier habits that support long term wellness."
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
export { WeightLossPrograms as default };
