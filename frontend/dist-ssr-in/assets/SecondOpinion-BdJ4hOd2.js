import { o as FAQ, u as SEO } from "../entry-server.js";
import { t as useServicePrice } from "./useServicePrice-DYpD7m5r.js";
/* empty css                          */
import { t as ServiceContact } from "./ServiceContact-7fS0x_ai.js";
import { t as ServiceBookingCard } from "./ServiceBookingCard-CSkMsteP.js";
/* empty css                       */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { FiActivity, FiArrowRight, FiAward, FiBarChart2, FiCalendar, FiCheckCircle, FiClock, FiFileText, FiGlobe, FiHeart, FiLock, FiMonitor, FiPackage, FiSearch, FiShield, FiStar, FiUserCheck, FiVideo, FiZap } from "react-icons/fi";
//#endregion
//#region src/pages/NewServices/SecondOpinion.jsx
var HERO_IMAGE = {
	src: "/assets/expert-medical-opinion-second-opinion-healthcare-specialist-C7B1-uPC.webp",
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
	slug: "online-second-medical-opinion",
	name: "ONLINE SECOND MEDICAL OPINION",
	serviceName: "Online Second Medical Opinion",
	tagline: "Get trusted guidance before making important healthcare decisions.",
	intro: "Connect with qualified specialists through secure telemedicine services for a comprehensive second medical opinion. Whether you've received a new diagnosis, are considering surgery, reviewing a cancer treatment plan, or managing a complex medical condition, our specialists carefully evaluate your medical records and provide personalized recommendations to help you move forward with confidence.",
	accentColor: "#2563EB",
	accentGlow: "#2563EB20",
	heroIcon: FiMonitor,
	heroEmoji: "🖥️",
	description: "An online second medical opinion gives you the opportunity to have your diagnosis, treatment plan, or recommended procedure reviewed by a qualified specialist through secure telemedicine services. At Humancare Connect, our Second Medical Opinion Service helps you gain greater clarity about your health by providing an independent evaluation of your medical records, diagnostic reports, imaging, pathology findings, and treatment recommendations. Whether you're facing a new diagnosis, considering surgery, managing a complex medical condition, or exploring cancer treatment options, our specialists help you make informed healthcare decisions with confidence from wherever you are.",
	whyItMatters: "Making important healthcare decisions can feel overwhelming, especially when you're diagnosed with a serious or complex medical condition. A second medical opinion can help confirm your diagnosis, identify additional treatment options, and provide reassurance before moving forward with surgery, ongoing treatment, or long-term care. Having expert guidance gives you the confidence to choose the care that's right for you.",
	whoBenefits: [
		"Patients who want to confirm a diagnosis before starting treatment",
		"Individuals considering surgery or other major medical procedures",
		"Patients seeking a second opinion for cancer diagnosis or treatment plans",
		"People managing complex, rare, or chronic medical conditions",
		"Individuals looking for additional treatment options before making healthcare decisions",
		"Anyone who wants greater confidence and clarity about their medical care"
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
			q: "What is a second medical opinion?",
			a: "A second medical opinion is an independent evaluation of your diagnosis, treatment plan, or recommended procedure by another qualified specialist. It helps you better understand your condition and make informed healthcare decisions."
		},
		{
			q: "When should I get a second medical opinion?",
			a: "You may benefit from a second medical opinion if you've received a new diagnosis, are considering surgery, have a complex medical condition, or want to explore additional treatment options."
		},
		{
			q: "What conditions can be reviewed through this service?",
			a: "Our Second Medical Opinion Service supports patients with cancer diagnoses, chronic illnesses, neurological disorders, cardiovascular conditions, orthopedic concerns, gastrointestinal conditions, rare diseases, and other complex medical cases."
		},
		{
			q: "Can I get a second medical opinion online?",
			a: "Yes. Humancare Connect offers secure telemedicine services, allowing you to connect with qualified specialists through virtual consultations from wherever you are."
		},
		{
			q: "What medical records do I need to provide?",
			a: "You may be asked to upload medical records, diagnostic reports, imaging studies, pathology reports, laboratory results, physician notes, and your current treatment plan for review."
		},
		{
			q: "Will the specialist review my treatment plan?",
			a: "Yes. Your specialist will review your diagnosis, current treatment recommendations, and available treatment options to provide personalized guidance based on your medical information."
		},
		{
			q: "Can I request a second opinion before surgery?",
			a: "Absolutely. Many patients seek a second medical opinion before elective or major surgery to better understand the procedure, potential benefits, risks, and available alternatives."
		},
		{
			q: "Is a second medical opinion helpful for cancer treatment?",
			a: "Yes. A second medical opinion can help confirm a cancer diagnosis, review pathology findings, evaluate treatment options, and provide additional guidance before beginning treatment."
		},
		{
			q: "How long does the second medical opinion process take?",
			a: "The timeline depends on the complexity of your case and how quickly your medical records are available. Our team works to connect you with a qualified specialist as promptly as possible."
		},
		{
			q: "Will I have a virtual consultation with the specialist?",
			a: "Yes. If appropriate, you'll meet with your specialist through a secure virtual consultation to discuss your diagnosis, review findings, and answer your questions."
		},
		{
			q: "Is my personal health information secure?",
			a: "Yes. Your medical information is handled through secure telemedicine services and protected using industry-standard privacy and security practices."
		},
		{
			q: "Can a second medical opinion confirm or change my diagnosis?",
			a: "A second medical opinion may confirm your current diagnosis or provide additional insights that help clarify your condition or identify other treatment options."
		},
		{
			q: "Do I need a referral to request a second medical opinion?",
			a: "Requirements may vary depending on your insurance plan or healthcare provider. Many patients can request a second medical opinion directly through Humancare Connect."
		},
		{
			q: "Will my current doctor know that I requested a second opinion?",
			a: "You decide whether to share your second medical opinion with your current healthcare provider. Many physicians support patients seeking additional guidance before making important healthcare decisions."
		},
		{
			q: "How do I schedule a second medical opinion with Humancare Connect?",
			a: "Simply book an appointment online, securely upload your medical records, and we'll connect you with a qualified specialist for a personalized second medical opinion."
		}
	]
} };
var relatedServicesItems = [
	{
		Icon: FiActivity,
		title: "Cancer Second Opinion",
		desc: "Receive an independent review of your cancer diagnosis, pathology reports, treatment recommendations, and care plan to help you make informed decisions about your cancer treatment.",
		href: "/online-second-medical-opinion/cancer-second-opinion",
		linkLabel: "Explore More"
	},
	{
		Icon: FiSearch,
		title: "Complex Diagnosis Review",
		desc: "Get expert evaluation for difficult-to-diagnose conditions, unresolved symptoms, or rare medical disorders when you need additional clinical insight.",
		href: "/online-second-medical-opinion/complex-diagnosis-review",
		linkLabel: "Explore More"
	},
	{
		Icon: FiUserCheck,
		title: "Surgery Second Opinion",
		desc: "Understand your surgical options with an independent review of recommended procedures, potential risks, expected outcomes, and alternative treatment approaches.",
		href: "/online-second-medical-opinion/surgery-second-opinion",
		linkLabel: "Explore More"
	},
	{
		Icon: FiFileText,
		title: "Treatment Plan Review",
		desc: "Have your current treatment plan reviewed by a qualified specialist to ensure you understand your available options and next steps.",
		href: "/online-second-medical-opinion/treatment-plan-review",
		linkLabel: "Explore More"
	}
];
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
function SecondOpinion() {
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
		className: "service-page service-page--second-opinion",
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
											children: "What Is an Online Second Medical Opinion?"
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
												"Getting a second medical opinion is",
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
											children: "Connect with a qualified specialist through Humancare Connect for a secure, convenient, and personalized second medical opinion from wherever you are."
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
												children: "Ready for a second opinion?"
											}),
											/* @__PURE__ */ jsx("p", {
												className: "service-how-it-works__card-text",
												children: "Get trusted guidance from qualified specialists through secure telemedicine services. Whether you're reviewing a diagnosis, considering surgery, or exploring treatment options, we're here to help you make informed healthcare decisions with confidence."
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
												"Understanding Online",
												/* @__PURE__ */ jsx("br", {}),
												/* @__PURE__ */ jsx("span", {
													className: "service-accent",
													children: "Second Medical Opinions"
												})
											]
										}),
										/* @__PURE__ */ jsx("p", {
											className: "service-section-header__subtitle",
											children: "Get trusted guidance before making important healthcare decisions."
										})
									]
								}), /* @__PURE__ */ jsxs(motion.div, {
									variants: fadeUp,
									className: "service-feature-card",
									children: [
										/* @__PURE__ */ jsx("p", { children: "A second medical opinion gives you the opportunity to have your diagnosis, treatment plan, or recommended procedure independently reviewed by a qualified specialist through secure telemedicine services. At Humancare Connect, our Second Medical Opinion Service helps patients better understand their health by providing expert guidance before moving forward with treatment, surgery, or long-term care." }),
										/* @__PURE__ */ jsx("p", { children: "Whether you've recently been diagnosed with a serious medical condition, are evaluating cancer treatment options, managing a chronic illness, or considering surgery, a second medical opinion can provide valuable insight and reassurance. Our specialists carefully review your medical records, diagnostic reports, imaging studies, pathology findings, and current treatment recommendations to offer personalized guidance based on your individual healthcare needs." }),
										/* @__PURE__ */ jsx("p", { children: "Many patients seek a second medical opinion to confirm a diagnosis, explore alternative treatment options, or gain greater confidence before making significant healthcare decisions. Through secure virtual consultations, Humancare Connect makes it convenient to connect with qualified specialists from wherever you are, helping you make informed decisions with clarity, confidence, and peace of mind." })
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
												children: "Related Services"
											})]
										}),
										/* @__PURE__ */ jsxs("h2", {
											className: "service-heading-lg",
											children: [
												"Explore More",
												" ",
												/* @__PURE__ */ jsx("span", {
													className: "service-accent",
													children: "Second Opinion Services"
												})
											]
										}),
										/* @__PURE__ */ jsx("p", {
											className: "service-section-header__subtitle",
											style: { maxWidth: 640 },
											children: "Every healthcare decision is unique. In addition to our Second Medical Opinion Service, Humancare Connect offers specialized second opinion services for complex diagnoses, cancer care, surgery recommendations, and treatment plan reviews. Connect with qualified specialists to gain expert guidance tailored to your healthcare needs."
										})
									]
								}), /* @__PURE__ */ jsx("div", {
									className: "service-related__grid",
									children: relatedServicesItems.map(({ Icon, title, desc, href, linkLabel }, i) => /* @__PURE__ */ jsxs(motion.a, {
										href,
										variants: fadeUp,
										custom: i,
										className: "service-related-card",
										children: [
											/* @__PURE__ */ jsx("div", {
												className: "service-related-card__icon-wrap",
												children: /* @__PURE__ */ jsx(Icon, { className: "service-related-card__icon" })
											}),
											/* @__PURE__ */ jsx("div", {
												className: "service-related-card__title",
												children: title
											}),
											/* @__PURE__ */ jsx("p", {
												className: "service-related-card__desc",
												children: desc
											}),
											/* @__PURE__ */ jsxs("span", {
												className: "service-related-card__link",
												children: [
													linkLabel,
													" ",
													/* @__PURE__ */ jsx(FiArrowRight, { style: { fontSize: 14 } })
												]
											})
										]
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
										children: [/* @__PURE__ */ jsx("span", { className: "service-pill__dot" }), "Get Started Today"]
									}),
									/* @__PURE__ */ jsxs("h2", {
										className: "service-cta-title",
										children: [
											"Ready for a Trusted",
											/* @__PURE__ */ jsx("br", {}),
											/* @__PURE__ */ jsx("span", {
												className: "service-accent",
												children: "Second Medical Opinion?"
											})
										]
									}),
									/* @__PURE__ */ jsx("p", {
										className: "service-cta-desc",
										children: "When it comes to your health, confidence matters. Connect with a qualified specialist through Humancare Connect to review your diagnosis, treatment plan, or recommended procedure. Get expert guidance, personalized recommendations, and the clarity you need to make informed healthcare decisions from the comfort of your home."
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
export { SecondOpinion as default };
