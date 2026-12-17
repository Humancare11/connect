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
//#region src/pages/NewServices/LABREQUISITIONS.jsx
var HERO_IMAGE = {
	src: "/assets/laboratory-diagnostic-testing-services-CdffoI5p.webp",
	alt: "Licensed healthcare provider conducting a virtual consultation for laboratory testing and lab requisition services",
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
	slug: "lab-requisitions",
	name: "LAB REQUISITIONS",
	serviceName: "Lab Requisitions",
	tagline: "Get the testing you need without unnecessary delays.",
	intro: "Request a Lab Requisition through secure telemedicine services. Connect with a licensed healthcare provider, discuss your symptoms or health concerns, and receive laboratory testing orders when clinically appropriate to support diagnosis, treatment, and ongoing health management.",
	accentColor: "#2563EB",
	accentGlow: "#2563EB20",
	heroIcon: FiMonitor,
	heroEmoji: "🖥️",
	description: "A Lab Requisition is a medical order provided by a healthcare professional that authorizes laboratory testing. These tests can help evaluate symptoms, monitor chronic conditions, assess overall health, and provide important information for diagnosis and treatment planning. Through Humancare Connect, eligible patients can connect with a licensed healthcare provider online to discuss their healthcare needs and determine whether laboratory testing may be appropriate.",
	whyItMatters: "Laboratory testing plays an important role in identifying health concerns, monitoring treatment progress, and supporting informed healthcare decisions. Convenient access to lab requisitions can help patients take a proactive approach to managing their health without unnecessary delays.",
	whoBenefits: [
		" Individuals experiencing new or unexplained symptoms",
		"Patients monitoring chronic health conditions",
		"Adults seeking preventive health screenings",
		"Individuals requiring follow-up testing for ongoing care",
		"Patients looking for convenient healthcare access"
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
			title: "Share Your Health Concerns",
			body: "Tell us about your symptoms, medical history, current medications, and reasons for seeking laboratory testing."
		},
		{
			Icon: FiFileText,
			title: "Connect With a Healthcare Provider",
			body: "A licensed healthcare provider will review your information and discuss whether testing may be appropriate for your healthcare needs."
		},
		{
			Icon: FiVideo,
			title: "Complete Your Consultation",
			body: "Join a secure virtual appointment from your phone, tablet, or computer and receive personalized medical guidance."
		},
		{
			Icon: FiPackage,
			title: "Receive Your Lab Order",
			body: "If clinically appropriate, your provider may issue a lab requisition that can be used to complete testing at an approved laboratory."
		}
	],
	faqs: [
		{
			q: "What is a Lab Requisition?",
			a: "A Lab Requisition is a medical order from a healthcare provider that authorizes laboratory testing based on a patient's healthcare needs."
		},
		{
			q: "Can I request a Lab Requisition online?",
			a: "Yes. Eligible patients can discuss their healthcare concerns with a licensed provider through secure telemedicine services."
		},
		{
			q: "Why might I need laboratory testing?",
			a: "Laboratory testing may help evaluate symptoms, monitor chronic conditions, support preventive care, and assist with diagnosis and treatment planning."
		},
		{
			q: "What types of tests can be ordered?",
			a: "Testing options vary based on individual healthcare needs and provider assessment."
		},
		{
			q: "Can I get blood work ordered online?",
			a: "A healthcare provider may order blood tests when clinically appropriate following a consultation."
		},
		{
			q: "Do I need symptoms to request lab testing?",
			a: "Not always. Some patients seek laboratory testing as part of preventive healthcare or routine wellness monitoring."
		},
		{
			q: "Can lab testing help monitor chronic conditions?",
			a: "Yes. Laboratory testing is commonly used to monitor conditions such as diabetes, thyroid disorders, and high cholesterol."
		},
		{
			q: "What information should I provide during my consultation?",
			a: "You may be asked about your symptoms, medical history, medications, family history, and healthcare goals."
		},
		{
			q: "How do providers determine whether testing is needed?",
			a: "Providers evaluate your health concerns and clinical information before recommending laboratory testing."
		},
		{
			q: "Can a provider decline a testing request?",
			a: "Yes. Testing recommendations are based on clinical judgment and medical necessity."
		},
		{
			q: "How long does a virtual consultation take?",
			a: "Most appointments are completed within a short consultation depending on the patient's healthcare needs."
		},
		{
			q: "Can I request preventive health screening tests?",
			a: "Yes. Preventive testing may be discussed during your consultation based on your age, health history, and risk factors."
		},
		{
			q: "Can lab testing help identify nutrient deficiencies?",
			a: "Certain laboratory tests may help evaluate vitamin, mineral, and nutritional status when clinically appropriate."
		},
		{
			q: "Are online consultations secure?",
			a: "Yes. Humancare Connect uses secure telemedicine technology designed to protect patient privacy and healthcare information."
		},
		{
			q: "Can I discuss my lab results with a provider?",
			a: "Yes. Providers can review test results and discuss appropriate next steps during a follow-up consultation."
		},
		{
			q: "Can laboratory testing support medication management?",
			a: "Yes. Some medications require periodic laboratory monitoring to help evaluate treatment effectiveness and safety."
		},
		{
			q: "Why choose Humancare Connect for Lab Requisitions?",
			a: "Humancare Connect offers secure telemedicine services, licensed healthcare providers, and convenient access to healthcare support from anywhere."
		},
		{
			q: "Can I access care while traveling?",
			a: "Availability may depend on provider licensing requirements and your location at the time of service."
		},
		{
			q: "Are lab requisitions available for ongoing healthcare management?",
			a: "Yes. Many patients use laboratory testing as part of long-term healthcare monitoring and treatment plans."
		},
		{
			q: "How do I get started?",
			a: "Simply schedule an appointment, discuss your healthcare concerns with a licensed provider, and receive laboratory testing orders when clinically appropriate."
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
function LABREQUISITIONS() {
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
		className: "service-page service-page--lab",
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
								decoding: "async",
								src: HERO_IMAGE.src,
								alt: HERO_IMAGE.alt,
								width: HERO_IMAGE.width,
								height: HERO_IMAGE.height,
								loading: "eager",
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
											children: "What Are Lab Requisitions?"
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
											children: "WHY IT MATTERS"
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
											children: ["Getting started is ", /* @__PURE__ */ jsx("span", {
												className: "service-accent",
												children: "simple."
											})]
										}),
										/* @__PURE__ */ jsx("p", {
											className: "service-section-header__subtitle",
											style: {
												marginBottom: 36,
												textAlign: "left"
											},
											children: "Requesting a Lab Requisition through Humancare Connect is quick, secure, and designed around your healthcare needs."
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
												children: "Access trusted telemedicine services and discuss your healthcare concerns with a licensed provider. Complete your consultation online and receive laboratory testing orders when appropriate."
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
									children: [/* @__PURE__ */ jsxs("div", {
										className: "service-label service-label--center",
										children: [/* @__PURE__ */ jsx("div", { className: "service-label__line" }), /* @__PURE__ */ jsx("span", {
											className: "service-label__text",
											children: "Features & Benefits"
										})]
									}), /* @__PURE__ */ jsx("h2", {
										className: "service-heading-lg",
										children: "Understanding Lab Requisitions"
									})]
								}), /* @__PURE__ */ jsxs(motion.div, {
									variants: fadeUp,
									className: "service-feature-card",
									children: [
										/* @__PURE__ */ jsx("p", { children: "Lab requisitions are commonly used to help evaluate symptoms, monitor chronic conditions, support preventive care, and provide healthcare providers with valuable information about a patient's overall health. Depending on your medical needs, laboratory testing may help assess factors such as blood sugar levels, cholesterol, thyroid function, vitamin deficiencies, infections, hormone levels, and other important health markers." }),
										/* @__PURE__ */ jsx("p", { children: "Through Humancare Connect, patients can access telemedicine services and discuss their healthcare concerns with a licensed healthcare provider from the comfort of home. During the consultation, providers may review symptoms, medical history, medications, family history, and treatment goals to determine whether laboratory testing may be beneficial." }),
										/* @__PURE__ */ jsx("p", { children: "Lab requisitions are often requested for wellness screenings, chronic disease management, diagnostic evaluations, medication monitoring, and preventive healthcare. By combining virtual healthcare services with professional clinical oversight, Humancare Connect helps patients access convenient healthcare support while making it easier to stay informed about their health." })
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
											children: ["Results you can ", /* @__PURE__ */ jsx("span", {
												className: "service-accent",
												children: "measure."
											})]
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
											"Need Laboratory Testing?",
											/* @__PURE__ */ jsx("br", {}),
											/* @__PURE__ */ jsx("span", {
												className: "service-accent",
												children: "Start Here."
											})
										]
									}),
									/* @__PURE__ */ jsx("p", {
										className: "service-cta-desc",
										children: "Connect with a licensed healthcare provider through secure telemedicine services and discuss whether laboratory testing may support your healthcare needs. Access convenient virtual healthcare services from home."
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
export { LABREQUISITIONS as default };
