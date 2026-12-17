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
//#region src/pages/NewServices/FittoFly.jsx
var HERO_IMAGE = {
	src: "/assets/fit-to-fly-medical-certificate-Dk_relKU.webp",
	alt: "Licensed healthcare provider conducting a virtual fit to fly certificate consultation for airline medical clearance",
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
	slug: "fit-to-fly",
	name: "FIT TO FLY CERTIFICATE",
	serviceName: "Fit to Fly Certificate",
	tagline: "Medical travel clearance for a smoother journey.",
	intro: "Request a Fit to Fly Certificate through secure telemedicine services. Connect with a licensed healthcare provider, discuss your travel plans and health status, and receive medical documentation when clinically appropriate to support airline travel requirements.",
	accentColor: "#2563EB",
	accentGlow: "#2563EB20",
	heroIcon: FiMonitor,
	heroEmoji: "🖥️",
	description: "A Fit to Fly Certificate is a medical document that may be required by airlines for passengers with certain health conditions, recent surgeries, pregnancy-related travel considerations, or ongoing medical concerns. The certificate confirms that a healthcare provider has reviewed your condition and assessed your ability to travel safely by air. Through Humancare Connect, eligible travelers can complete a virtual consultation with a licensed healthcare provider, discuss airline requirements, and obtain travel-related medical documentation when appropriate. Our telemedicine platform offers a convenient way to address travel health requirements without the need for an in-person clinic visit.",
	whyItMatters: "Unexpected airline documentation requirements can delay or disrupt travel plans. A Fit to Fly assessment helps travelers understand whether medical clearance may be needed before departure and provides an opportunity to address health concerns before boarding.",
	whoBenefits: [
		"Travelers recovering from surgery or hospitalization",
		"Passengers with chronic medical conditions",
		"Pregnant individuals requiring airline documentation",
		"Travelers with recent illnesses or injuries",
		"U.S. travelers needing medical travel clearance"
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
			title: "Share Your Travel & Health Information",
			body: "Tell us about your upcoming trip, airline requirements, medical history, recent treatments, and any health concerns that may impact your travel plans."
		},
		{
			Icon: FiFileText,
			title: "Connect With a Healthcare Provider",
			body: "A licensed healthcare provider will review your information, discuss your condition, and assess any factors that could affect your ability to travel safely."
		},
		{
			Icon: FiVideo,
			title: "Complete Your Virtual Assessment",
			body: "Join a secure online consultation from your phone, tablet, or computer and discuss your travel needs with your provider."
		},
		{
			Icon: FiPackage,
			title: "Receive Your Travel Documentation",
			body: "If medically appropriate, your provider will issue the required travel clearance documentation or fit-to-fly certificate to help support your travel plans."
		}
	],
	faqs: [
		{
			q: "What is a Fit to Fly Certificate?",
			a: "A Fit to Fly Certificate is a medical document issued by a healthcare provider after assessing a traveler's health status. It may be used to confirm that a person is medically suitable for air travel based on their current condition."
		},
		{
			q: "Why might an airline require a Fit to Fly Certificate?",
			a: "Airlines may request medical clearance for passengers recovering from illness, surgery, injury, pregnancy-related conditions, or certain ongoing health concerns that could affect travel."
		},
		{
			q: "Who may benefit from a Fit to Fly assessment?",
			a: "Travelers with recent medical procedures, chronic health conditions, respiratory concerns, pregnancy-related travel needs, or other health issues that could require airline approval may benefit from an assessment."
		},
		{
			q: "Can I request a Fit to Fly Certificate online?",
			a: "Yes. Eligible travelers can complete a virtual consultation with a licensed healthcare provider through secure telemedicine services and discuss their travel requirements."
		},
		{
			q: "What health conditions commonly require travel clearance?",
			a: "Conditions involving recent surgery, cardiovascular concerns, respiratory illnesses, pregnancy, mobility limitations, or ongoing medical treatment may require additional review before travel."
		},
		{
			q: "How soon should I arrange my Fit to Fly assessment?",
			a: "It is best to schedule your assessment several days before departure to allow sufficient time for evaluation and any necessary documentation."
		},
		{
			q: "Can I obtain a Fit to Fly Certificate after surgery?",
			a: "Many travelers seek medical clearance after surgery. Eligibility depends on the type of procedure, recovery progress, current symptoms, and provider assessment."
		},
		{
			q: "Is a Fit to Fly assessment available for pregnant travelers?",
			a: "Yes. Pregnant travelers may request an assessment, especially when airline policies require medical documentation during certain stages of pregnancy."
		},
		{
			q: "Can travelers with chronic medical conditions request a certificate?",
			a: "Yes. Individuals managing stable chronic conditions may be eligible for assessment based on their medical history, current health status, and travel plans."
		},
		{
			q: "What information should I prepare before my consultation?",
			a: "You may be asked to provide details about your medical history, medications, recent treatments, travel itinerary, airline requirements, and current symptoms."
		},
		{
			q: "How is eligibility for a Fit to Fly Certificate determined?",
			a: "A healthcare provider reviews your medical information, travel plans, and overall condition before determining whether medical clearance is appropriate."
		},
		{
			q: "What happens during a Fit to Fly consultation?",
			a: "During the consultation, a provider may discuss your health history, recent medical events, current symptoms, medications, and travel-related concerns."
		},
		{
			q: "Can a healthcare provider recommend postponing travel?",
			a: "Yes. If a provider believes air travel could pose a health risk, they may recommend delaying travel or seeking additional medical evaluation."
		},
		{
			q: "Are Fit to Fly Certificates accepted for international travel?",
			a: "Many travelers use Fit to Fly Certificates for international travel when requested by airlines or destination-specific travel requirements."
		},
		{
			q: "Does a Fit to Fly Certificate guarantee boarding approval?",
			a: "No. Final travel decisions remain subject to airline policies, operational procedures, and any additional documentation requirements."
		},
		{
			q: "What should I do if my health condition changes before departure?",
			a: "If you experience new symptoms or changes in your condition after receiving medical clearance, you should seek further medical advice before traveling."
		},
		{
			q: "Can I discuss travel-related health concerns during my appointment?",
			a: "Yes. Providers can discuss travel health considerations, medication management, mobility concerns, and precautions that may help support safer travel."
		},
		{
			q: "Are online Fit to Fly consultations secure?",
			a: "Yes. Humancare Connect uses secure telemedicine technology designed to protect patient privacy and healthcare information."
		},
		{
			q: "Why choose Humancare Connect for a Fit to Fly assessment?",
			a: "Humancare Connect provides convenient access to licensed healthcare providers, secure virtual consultations, and professional travel health support from wherever you are."
		},
		{
			q: "How do I get started?",
			a: "Simply schedule an appointment, share your travel details, complete your virtual consultation, and discuss your eligibility for a Fit to Fly Certificate with a healthcare provider."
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
function FitToFly() {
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
		className: "service-page service-page--fit-to-fly",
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
											children: "What Is a Fit to Fly Certificate?"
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
							})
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
											children: "Obtaining a Fit to Fly Certificate through Humancare Connect is quick, secure, and designed to fit your travel schedule."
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
												children: "Get professional travel health support from licensed healthcare providers through secure telemedicine services. Complete your assessment online and prepare for your journey with confidence."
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
										children: "Understanding Fit to Fly Certificates"
									})]
								}), /* @__PURE__ */ jsxs(motion.div, {
									variants: fadeUp,
									className: "service-feature-card",
									children: [
										/* @__PURE__ */ jsx("p", { children: "A Fit to Fly Certificate is often requested when an airline requires confirmation that a passenger can safely travel despite a recent illness, injury, surgery, pregnancy-related concern, or ongoing medical condition. The purpose of the certificate is to provide medical clearance based on an assessment of the traveler's current health status and travel plans." }),
										/* @__PURE__ */ jsx("p", { children: "Through Humancare Connect, travelers can access telemedicine services to discuss their health concerns and airline requirements with a licensed healthcare provider. During the consultation, providers may review medical history, recent treatments, medications, symptoms, recovery progress, and travel details to determine whether additional precautions or documentation may be necessary before travel." }),
										/* @__PURE__ */ jsx("p", { children: "Fit to Fly assessments are commonly requested by travelers recovering from surgery, managing chronic health conditions, traveling during pregnancy, or returning to travel after a recent medical event. By combining convenient online doctor appointments with professional medical review, Humancare Connect helps travelers access virtual healthcare services that support informed travel decisions and help reduce unexpected disruptions before departure." })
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
											"Ready to Travel",
											/* @__PURE__ */ jsx("br", {}),
											/* @__PURE__ */ jsx("span", {
												className: "service-accent",
												children: "With Confidence?"
											})
										]
									}),
									/* @__PURE__ */ jsxs("p", {
										className: "service-cta-desc",
										children: [
											"Whether you're preparing for an upcoming flight, recovering from a recent medical condition, or need documentation for airline requirements, Humancare Connect makes it simple to access professional travel health support.",
											/* @__PURE__ */ jsx("br", {}),
											/* @__PURE__ */ jsx("br", {}),
											"Connect with a licensed healthcare provider through secure telemedicine services, complete your Fit to Fly assessment online, and receive medical clearance documentation when clinically appropriate."
										]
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
export { FitToFly as default };
