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
//#region src/pages/NewServices/DoctorNoteSickNote.jsx
var HERO_IMAGE = {
	src: "/assets/sick-notes-medical-certificates-BIRMRJT3.webp",
	alt: "Licensed healthcare provider conducting an online general consultation with a patient through secure telemedicine services",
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
	slug: "doctor-notes-sick-notes",
	name: "DOCTOR NOTES & SICK NOTES",
	serviceName: "Doctor Notes & Sick Notes",
	tagline: "Get the documentation you need without leaving home.",
	intro: "Request a Doctor Note or Sick Note through secure telemedicine services. Connect with a licensed healthcare provider, discuss your symptoms or health concerns, and receive supporting documentation when clinically appropriate for work, school, or personal needs.",
	accentColor: "#2563EB",
	accentGlow: "#2563EB20",
	heroIcon: FiMonitor,
	heroEmoji: "🖥️",
	description: "Doctor Notes and Sick Notes are medical documents that may be provided by a healthcare professional after evaluating a patient's health condition. These documents are commonly used to verify an illness, medical condition, or healthcare visit for employers, schools, universities, or other organizations. Through Humancare Connect, eligible patients can connect with a licensed healthcare provider online to discuss their symptoms and determine whether documentation may be appropriate.",
	whyItMatters: "Many workplaces, schools, and institutions require medical documentation when illness affects attendance or daily responsibilities. Obtaining the appropriate documentation can help support leave requests, verify absences, and provide confirmation of a medical evaluation.",
	whoBenefits: [
		"  Employees requiring documentation for work absences",
		"Students needing verification for missed classes",
		" Individuals recovering from short term illnesses",
		" People requiring documentation following a medical consultation",
		"Adults seeking convenient healthcare support from home"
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
			title: "Tell Us About Your Symptoms",
			body: "Share information about your illness, symptoms, health concerns, and the reason documentation may be required."
		},
		{
			Icon: FiFileText,
			title: "Connect With a Healthcare Provider",
			body: "A licensed healthcare provider will review your information and discuss your condition during a virtual consultation."
		},
		{
			Icon: FiVideo,
			title: "Complete Your Consultation",
			body: "Join a secure online appointment from your phone, tablet, or computer and receive a professional medical evaluation."
		},
		{
			Icon: FiPackage,
			title: "Receive Your Documentation",
			body: "If clinically appropriate, your provider may issue a Doctor Note or Sick Note that can be used for work, school, or other approved purposes."
		}
	],
	faqs: [
		{
			q: "What is a Doctor Note?",
			a: "A Doctor Note is a medical document provided by a healthcare professional confirming that a patient has been evaluated during a medical consultation."
		},
		{
			q: "What is a Sick Note?",
			a: "A Sick Note is documentation that may verify an illness, medical condition, or healthcare visit when clinically appropriate."
		},
		{
			q: "Can I request a Doctor Note online?",
			a: "Yes. Eligible patients can complete a virtual consultation with a licensed healthcare provider through secure telemedicine services."
		},
		{
			q: "Can I get a Sick Note for work?",
			a: "A healthcare provider may issue documentation for work-related absences when clinically appropriate following an evaluation."
		},
		{
			q: "Can students request Sick Notes for school?",
			a: "Yes. Students may request medical documentation when illness affects school attendance or academic responsibilities."
		},
		{
			q: "What conditions may qualify for a Doctor Note?",
			a: "Common illnesses, infections, migraines, flu symptoms, gastrointestinal concerns, and other health conditions may be evaluated during a consultation."
		},
		{
			q: "How do healthcare providers determine eligibility for documentation?",
			a: "Providers review symptoms, medical history, and clinical information before determining whether documentation is appropriate."
		},
		{
			q: "Can I request documentation for a previous illness?",
			a: "Documentation availability depends on the circumstances and provider assessment."
		},
		{
			q: "How long does a virtual consultation take?",
			a: "Most appointments are completed within a short consultation, depending on the patient's needs."
		},
		{
			q: "Can a provider refuse to issue a Doctor Note?",
			a: "Yes. Documentation is provided based on clinical judgment and may not be appropriate in every situation."
		},
		{
			q: "Are online Doctor Notes legally valid?",
			a: "Acceptance varies depending on employer, school, institution, and local requirements."
		},
		{
			q: "Can I use a Doctor Note for workplace leave requests?",
			a: "Many employers accept medical documentation for illness-related absences, though individual policies may vary."
		},
		{
			q: "Can I receive documentation for short-term illnesses?",
			a: "Yes. Many patients request documentation for temporary illnesses that affect daily activities."
		},
		{
			q: "Are virtual consultations secure?",
			a: "Yes. Humancare Connect uses secure telemedicine technology designed to protect patient information."
		},
		{
			q: "What information should I prepare before my appointment?",
			a: "Be prepared to discuss your symptoms, medical history, medications, and the reason documentation is being requested."
		},
		{
			q: "Can I discuss return-to-work recommendations with my provider?",
			a: "Yes. Providers can discuss recovery timelines and recommendations based on your condition."
		},
		{
			q: "Why choose Humancare Connect for Doctor Notes and Sick Notes?",
			a: "Humancare Connect offers secure telemedicine services, licensed healthcare providers, and convenient online consultations designed around your schedule."
		},
		{
			q: "Can I access care from home?",
			a: "Yes. Virtual healthcare services allow patients to connect with providers from home, work, or while traveling."
		},
		{
			q: "How quickly can I schedule an appointment?",
			a: "Appointment availability varies, but many patients can access care without lengthy wait times."
		},
		{
			q: "How do I get started?",
			a: "Simply schedule an online appointment, discuss your symptoms with a healthcare provider, and receive documentation when clinically appropriate."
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
function DoctorNote() {
	const [slug, setSlug] = useState("telehealth-services");
	const s = SERVICES[slug] || SERVICES["telehealth-services"];
	useCallback((newSlug) => setSlug(newSlug), []);
	const bp = useBreakpoint();
	const { priceInfo } = useServicePrice(s.slug);
	const heroRef = useRef(null);
	const { scrollYProgress } = useScroll({
		target: heroRef,
		offset: ["start start", "end start"]
	});
	const heroOpacity = useTransform(scrollYProgress, [0, .7], [1, 0]);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(SEO, { usdPrice: priceInfo.usdAmount }), /* @__PURE__ */ jsx("main", {
		className: "service-page service-page--doctor-notes",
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
											children: "What Are Doctor Notes & Sick Notes?"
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
									style: {
										position: bp.isDesktop ? "sticky" : "static",
										top: 96
									},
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
											children: "Requesting a Doctor Note or Sick Note through Humancare Connect is quick, secure, and convenient."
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
									style: {
										position: bp.isDesktop ? "sticky" : "static",
										top: 96
									},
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
												children: "Access trusted telemedicine services from wherever you are. Complete your consultation online and receive medical documentation when appropriate."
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
										children: "Understanding Doctor Notes & Sick Notes"
									})]
								}), /* @__PURE__ */ jsxs(motion.div, {
									variants: fadeUp,
									className: "service-feature-card",
									children: [
										/* @__PURE__ */ jsx("p", { children: "Doctor Notes and Sick Notes are commonly requested when an illness, injury, or medical condition affects an individual's ability to attend work, school, or other responsibilities. These documents help confirm that a healthcare professional has evaluated the patient's condition and may provide recommendations regarding rest, recovery, or temporary activity limitations." }),
										/* @__PURE__ */ jsx("p", { children: "Through Humancare Connect, patients can access telemedicine services and connect with licensed healthcare providers from the comfort of home. During the consultation, providers may review symptoms, discuss medical history, assess the patient's condition, and determine whether medical documentation is appropriate based on clinical findings." }),
										/* @__PURE__ */ jsx("p", { children: "Doctor Notes and Sick Notes are frequently requested for common illnesses such as colds, flu symptoms, infections, migraines, gastrointestinal concerns, minor injuries, and other short term health conditions. By combining virtual healthcare services with professional medical evaluation, Humancare Connect helps patients access convenient healthcare support while reducing unnecessary clinic visits." })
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
									/* @__PURE__ */ jsx("h2", {
										className: "service-cta-title",
										children: "Need Medical Documentation?"
									}),
									/* @__PURE__ */ jsx("p", {
										className: "service-cta-desc",
										children: "Connect with a licensed healthcare provider through secure telemedicine services and discuss your healthcare needs from the comfort of home. Receive Doctor Notes or Sick Notes when clinically appropriate and access convenient virtual healthcare services designed to fit your schedule."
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
export { DoctorNote as default };
