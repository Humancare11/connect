import { o as FAQ, u as SEO } from "../entry-server.js";
/* empty css                          */
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { motion, useInView } from "framer-motion";
import { Activity, ArrowRight, BadgeCheck, Calendar, ClipboardList, Clock, Eye, Heart, Microscope, Pill, RefreshCw, Shield, Star, Stethoscope, Thermometer, UserCheck, Users } from "lucide-react";
//#region src/assets/SpecialitiesImage/family-medicine-primary-care-doctor-consultation-banner.webp
var family_medicine_primary_care_doctor_consultation_banner_default = "/assets/family-medicine-primary-care-doctor-consultation-banner-FS1c1ew-.webp";
//#endregion
//#region src/pages/PCP.jsx
var FADE_VARIANTS = {
	up: {
		hidden: {
			opacity: 0,
			y: 28
		},
		visible: {
			opacity: 1,
			y: 0,
			x: 0
		}
	},
	down: {
		hidden: {
			opacity: 0,
			y: -28
		},
		visible: {
			opacity: 1,
			y: 0,
			x: 0
		}
	},
	left: {
		hidden: {
			opacity: 0,
			x: -28
		},
		visible: {
			opacity: 1,
			y: 0,
			x: 0
		}
	},
	right: {
		hidden: {
			opacity: 0,
			x: 28
		},
		visible: {
			opacity: 1,
			y: 0,
			x: 0
		}
	},
	upScale: {
		hidden: {
			opacity: 0,
			y: 24,
			scale: .96
		},
		visible: {
			opacity: 1,
			y: 0,
			scale: 1
		}
	},
	cardPopup: {
		hidden: {
			opacity: 0,
			y: 24,
			scale: .92
		},
		visible: {
			opacity: 1,
			y: 0,
			scale: 1
		}
	}
};
var POPUP_TRANSITION = {
	type: "spring",
	stiffness: 120,
	damping: 14,
	mass: .6
};
var EASE_SPRING = [
	.22,
	1,
	.36,
	1
];
var PCP_BOOKING_HREF = "/category-consultant?category=general&pcp=1&specialty=" + encodeURIComponent("Primary Care");
function FadeIn({ children, delay = 0, direction = "up", className = "" }) {
	const ref = useRef(null);
	const isInView = useInView(ref, {
		once: true,
		margin: "-60px 0px"
	});
	return /* @__PURE__ */ jsx(motion.div, {
		ref,
		variants: FADE_VARIANTS[direction],
		initial: "hidden",
		animate: isInView ? "visible" : "hidden",
		transition: {
			duration: .55,
			delay,
			ease: EASE_SPRING
		},
		className: `w-full ${className}`,
		children
	});
}
var ABOUT_FEATURES = [
	{
		icon: Shield,
		title: "Preventive Care",
		desc: "Stay proactive with wellness visits, vaccinations, and personalized health guidance designed to help prevent future health concerns."
	},
	{
		icon: Calendar,
		title: "Annual Wellness Visits",
		desc: "Monitor your overall health through routine checkups and regular assessments that support long-term well-being."
	},
	{
		icon: Activity,
		title: "Chronic Condition Management",
		desc: "Receive ongoing support for conditions such as diabetes, high blood pressure, asthma, high cholesterol, and other long-term health concerns."
	},
	{
		icon: Eye,
		title: "Health Screenings & Referrals",
		desc: "Get guidance on recommended screenings and specialist referrals based on your health needs, age, and medical history."
	}
];
var HOW_IT_WORKS_STEPS = [
	{
		icon: UserCheck,
		title: "Create Your Free Account",
		desc: "Sign up in under 2 minutes. No credit card required to get started.",
		stepClass: "pcp-step-1",
		textClass: "pcp-step-text-1"
	},
	{
		icon: ClipboardList,
		title: "Complete Health Intake",
		desc: "Share your medical history and current concerns through our secure form.",
		stepClass: "pcp-step-2",
		textClass: "pcp-step-text-2"
	},
	{
		icon: Users,
		title: "Get Matched With a Provider",
		desc: "We surface the best licensed PCP for your needs, location, and schedule.",
		stepClass: "pcp-step-3",
		textClass: "pcp-step-text-3"
	},
	{
		icon: Calendar,
		title: "Schedule Your Visit",
		desc: "Book a same-day telehealth or in-person appointment that fits your life.",
		stepClass: "pcp-step-4",
		textClass: "pcp-step-text-4"
	},
	{
		icon: Heart,
		title: "Receive Ongoing Care",
		desc: "Get prescriptions, referrals, follow-ups, and continuous health support.",
		stepClass: "pcp-step-5",
		textClass: "pcp-step-text-5"
	}
];
var SERVICES = [
	{
		icon: Activity,
		title: "Annual Wellness Visits",
		desc: "Routine health evaluations that help monitor your overall well-being and identify potential concerns early."
	},
	{
		icon: Thermometer,
		title: "Sick Visits",
		desc: "Get care for common illnesses, infections, cold and flu symptoms, allergies, minor injuries, and everyday health concerns."
	},
	{
		icon: Shield,
		title: "Preventive Health Screenings",
		desc: "Stay proactive with recommended screenings and health assessments based on your age, lifestyle, and medical history."
	},
	{
		icon: RefreshCw,
		title: "Chronic Condition Management",
		desc: "Receive ongoing support for diabetes, high blood pressure, asthma, high cholesterol, and other long-term health conditions."
	},
	{
		icon: Pill,
		title: "Prescription Refills",
		desc: "Manage medications and request prescription renewals when clinically appropriate through convenient online consultations."
	},
	{
		icon: Microscope,
		title: "Lab Orders & Diagnostic Testing",
		desc: "Get lab requests for blood work and other diagnostic tests, with guidance on understanding your results."
	},
	{
		icon: Users,
		title: "Specialist Referrals",
		desc: "When additional care is needed, your provider can help connect you with the appropriate specialist."
	},
	{
		icon: Heart,
		title: "Women's Health Support",
		desc: "Access care for reproductive health, hormonal concerns, wellness needs, and preventive screenings."
	},
	{
		icon: Stethoscope,
		title: "Men's Health Support",
		desc: "Get personalized care for men's wellness, preventive health, and age-related health concerns."
	}
];
var FAQS = [
	{
		q: "What is a Primary Care Provider (PCP)?",
		a: "A Primary Care Provider is a healthcare professional who helps manage your overall health, preventive care, routine medical concerns, and chronic conditions."
	},
	{
		q: "Why is primary care important?",
		a: "Primary care helps detect health issues early, manage ongoing conditions, coordinate specialist care, and support long-term wellness."
	},
	{
		q: "Can I see a primary care doctor online?",
		a: "Yes. Humancare Connect allows patients to connect with licensed providers through secure telemedicine services for many primary care needs."
	},
	{
		q: "What conditions can a PCP treat?",
		a: "PCPs can help with common illnesses, preventive care, medication management, chronic conditions, minor infections, allergies, and many everyday health concerns."
	},
	{
		q: "Can I get same-day appointments?",
		a: "Yes. Same-day and convenient appointment options may be available based on provider availability."
	},
	{
		q: "Can a PCP prescribe medication online?",
		a: "Providers may prescribe medications when medically appropriate and permitted by applicable laws and regulations."
	},
	{
		q: "Can I request prescription refills?",
		a: "Yes. Providers can review your medical history and determine whether a prescription refill is appropriate."
	},
	{
		q: "Can a PCP order lab tests?",
		a: "Yes. Providers may order laboratory tests when medically necessary to help evaluate your health concerns."
	},
	{
		q: "Can I discuss test results online?",
		a: "Yes. Providers can review and explain lab results during your virtual appointment."
	},
	{
		q: "Can I get referrals to specialists?",
		a: "Yes. Your provider can recommend specialist care when additional evaluation or treatment is needed."
	},
	{
		q: "Do I need insurance to use Humancare Connect?",
		a: "No. Patients can access care regardless of insurance status."
	},
	{
		q: "What is included in a primary care visit?",
		a: "Visits may include symptom evaluation, treatment recommendations, preventive care guidance, medication review, and follow-up planning."
	},
	{
		q: "Is virtual primary care effective?",
		a: "Virtual primary care can effectively address many routine healthcare needs, ongoing condition management, and preventive care discussions."
	},
	{
		q: "How long does an online appointment take?",
		a: "Appointment length varies depending on your needs, but most visits are completed within a reasonable timeframe."
	},
	{
		q: "Can I discuss chronic conditions with a PCP?",
		a: "Yes. Providers can help monitor and manage conditions such as diabetes, hypertension, asthma, and high cholesterol."
	},
	{
		q: "Can primary care help with preventive healthcare?",
		a: "Yes. Preventive care is one of the most important roles of a primary care provider."
	},
	{
		q: "Is my health information secure?",
		a: "Yes. Humancare Connect uses secure technology designed to protect patient privacy and health information."
	},
	{
		q: "Can I use primary care services while traveling?",
		a: "Yes. Availability may depend on provider licensing requirements and your location at the time of service."
	},
	{
		q: "What should I prepare before my appointment?",
		a: "Have a list of symptoms, medications, medical history, and any questions you would like to discuss."
	},
	{
		q: "Can a PCP help with high blood pressure?",
		a: "Yes. Primary care providers commonly diagnose, monitor, and manage hypertension."
	},
	{
		q: "Can a PCP help with diabetes management?",
		a: "Yes. Providers can help monitor diabetes, review medications, and support ongoing treatment plans."
	},
	{
		q: "Can I receive follow-up care online?",
		a: "Yes. Many follow-up appointments can be completed through virtual consultations."
	},
	{
		q: "What if I need specialized care?",
		a: "Your provider can discuss treatment options and refer you to a specialist when appropriate."
	},
	{
		q: "When should I see a primary care doctor?",
		a: "You should see a PCP for preventive care, routine health concerns, medication management, chronic condition support, and non-emergency medical issues."
	},
	{
		q: "Is Humancare Connect available year-round?",
		a: "Yes. Patients can access primary care services throughout the year based on provider availability."
	}
];
var CTA_TRUST_POINTS = [
	{
		icon: BadgeCheck,
		text: "Licensed Providers"
	},
	{
		icon: Shield,
		text: "Secure Telemedicine"
	},
	{
		icon: Clock,
		text: "Convenient Appointments"
	},
	{
		icon: Star,
		text: "Patient-Centered Care"
	}
];
function PCP() {
	const [openIndex, setOpenIndex] = useState(null);
	const priceInfo = useCategoryPriceInfo("general");
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(SEO, { usdPrice: priceInfo.usdAmount }), /* @__PURE__ */ jsxs("div", {
		className: "pcp-root",
		children: [
			/* @__PURE__ */ jsx("section", { children: /* @__PURE__ */ jsx("div", {
				className: "corp-hero",
				style: { backgroundImage: `
                linear-gradient(
                  rgba(51, 71, 121, 0.75),
                  rgba(0, 0, 0, 0.75)
                ),
                url(${family_medicine_primary_care_doctor_consultation_banner_default})
              ` },
				children: /* @__PURE__ */ jsxs("div", {
					className: "corp-hero-inner",
					children: [
						/* @__PURE__ */ jsx("h1", { children: "Primary Care That Fits Your Life" }),
						/* @__PURE__ */ jsx("p", { children: "Connect with a Licensed Provider in Minutes." }),
						/* @__PURE__ */ jsx("p", { children: "Skip the wait and get the care you need with secure telemedicine services. Humancare Connect is your primary care destination for preventive care, prescription refills, daily health concerns and ongoing support wherever you are." })
					]
				})
			}) }),
			/* @__PURE__ */ jsx(motion.section, {
				id: "about",
				"aria-label": "About Primary Care",
				className: "pcp-section pcp-about pcp-card-section",
				variants: FADE_VARIANTS.cardPopup,
				initial: "hidden",
				whileInView: "visible",
				viewport: {
					once: true,
					margin: "-60px 0px"
				},
				transition: POPUP_TRANSITION,
				children: /* @__PURE__ */ jsx("div", {
					className: "pcp-container",
					children: /* @__PURE__ */ jsxs("div", {
						className: "pcp-about__grid",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "pcp-about__left",
							children: [/* @__PURE__ */ jsxs(FadeIn, {
								direction: "left",
								children: [
									/* @__PURE__ */ jsx("span", {
										className: "pcp-eyebrow",
										children: "WHAT IS PRIMARY CARE?"
									}),
									/* @__PURE__ */ jsx("h2", {
										className: "pcp-about__intro-title",
										children: "Your Partner for Better Everyday Health"
									}),
									/* @__PURE__ */ jsx("p", {
										className: "pcp-about__intro-p",
										children: "Primary care is the foundation of long-term health and wellness. A Primary Care Provider (PCP) helps you stay healthy through preventive care, routine checkups, treatment for common illnesses, prescription management, and ongoing support for chronic conditions."
									}),
									/* @__PURE__ */ jsx("p", {
										className: "pcp-about__intro-p",
										children: "At Humancare Connect, you can access licensed healthcare providers through secure telemedicine services without the hassle of long wait times or scheduling barriers. Whether you need help managing your health, addressing new symptoms, or staying on top of preventive care, we're here to make quality healthcare more accessible."
									})
								]
							}), /* @__PURE__ */ jsx("div", {
								className: "pcp-about__features",
								children: ABOUT_FEATURES.map((feature, i) => /* @__PURE__ */ jsx(FadeIn, {
									delay: i * .08,
									direction: "up",
									children: /* @__PURE__ */ jsxs("div", {
										className: "pcp-about__feature",
										children: [/* @__PURE__ */ jsx("div", {
											className: "pcp-about__feature-icon",
											children: /* @__PURE__ */ jsx(feature.icon, { size: 15 })
										}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", {
											className: "pcp-about__feature-title",
											children: feature.title
										}), /* @__PURE__ */ jsx("p", {
											className: "pcp-about__feature-desc",
											children: feature.desc
										})] })]
									})
								}, feature.title))
							})]
						}), /* @__PURE__ */ jsx("div", {
							className: "pcp-about__right",
							children: /* @__PURE__ */ jsx(FadeIn, {
								direction: "right",
								className: "pcp-about__booking-slot",
								children: /* @__PURE__ */ jsx(SpecialityBookingCard, {
									priceInfo,
									categoryId: "general",
									name: "Primary Care",
									isPcp: true
								})
							})
						})]
					})
				})
			}),
			/* @__PURE__ */ jsx(motion.section, {
				id: "how-it-works",
				"aria-label": "How It Works",
				className: "pcp-section pcp-hiw pcp-card-section",
				variants: FADE_VARIANTS.cardPopup,
				initial: "hidden",
				whileInView: "visible",
				viewport: {
					once: true,
					margin: "-60px 0px"
				},
				transition: POPUP_TRANSITION,
				children: /* @__PURE__ */ jsxs("div", {
					className: "pcp-container--narrow",
					children: [
						/* @__PURE__ */ jsx(FadeIn, { children: /* @__PURE__ */ jsxs("div", {
							className: "pcp-section-header",
							children: [
								/* @__PURE__ */ jsx("span", {
									className: "pcp-eyebrow",
									children: "Simple Process"
								}),
								/* @__PURE__ */ jsx("h2", {
									className: "pcp-section-title",
									children: "Your First Visit, Step by Step"
								}),
								/* @__PURE__ */ jsx("p", {
									className: "pcp-section-sub",
									children: "From sign-up to care in minutes. No referrals, no lengthy waits, no insurance required."
								})
							]
						}) }),
						/* @__PURE__ */ jsx("div", {
							className: "pcp-hiw__mobile",
							children: HOW_IT_WORKS_STEPS.map((step, i) => /* @__PURE__ */ jsx(FadeIn, {
								delay: i * .08,
								children: /* @__PURE__ */ jsxs("div", {
									className: "pcp-hiw__mobile-card",
									children: [/* @__PURE__ */ jsx("div", {
										className: `pcp-step-icon ${step.stepClass}`,
										children: /* @__PURE__ */ jsx(step.icon, {
											size: 20,
											color: "#fff"
										})
									}), /* @__PURE__ */ jsxs("div", { children: [
										/* @__PURE__ */ jsxs("span", {
											className: `pcp-timeline-card__step ${step.textClass}`,
											children: ["Step ", i + 1]
										}),
										/* @__PURE__ */ jsx("h3", {
											className: "pcp-timeline-card__title",
											children: step.title
										}),
										/* @__PURE__ */ jsx("p", {
											className: "pcp-timeline-card__desc",
											children: step.desc
										})
									] })]
								})
							}, step.title))
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "pcp-hiw__desktop pcp-timeline-container",
							children: [/* @__PURE__ */ jsx("div", {
								className: "pcp-timeline-line",
								"aria-hidden": "true"
							}), HOW_IT_WORKS_STEPS.map((step, i) => {
								const isLeft = i % 2 === 0;
								return /* @__PURE__ */ jsx(FadeIn, {
									delay: i * .1,
									children: /* @__PURE__ */ jsxs("div", {
										className: "pcp-timeline-row",
										children: [
											/* @__PURE__ */ jsx("div", {
												className: "pcp-timeline-left",
												children: isLeft && /* @__PURE__ */ jsxs(motion.div, {
													initial: {
														opacity: 0,
														x: -32
													},
													whileInView: {
														opacity: 1,
														x: 0
													},
													viewport: { once: true },
													transition: {
														duration: .55,
														delay: i * .1
													},
													className: "pcp-timeline-card pcp-timeline-card--left pcp-card-lift",
													children: [
														/* @__PURE__ */ jsxs("span", {
															className: `pcp-timeline-card__step ${step.textClass}`,
															children: ["Step ", i + 1]
														}),
														/* @__PURE__ */ jsx("h3", {
															className: "pcp-timeline-card__title",
															children: step.title
														}),
														/* @__PURE__ */ jsx("p", {
															className: "pcp-timeline-card__desc",
															children: step.desc
														})
													]
												})
											}),
											/* @__PURE__ */ jsx("div", {
												className: "pcp-timeline-center",
												children: /* @__PURE__ */ jsx(motion.div, {
													whileInView: { scale: [
														.5,
														1.2,
														1
													] },
													viewport: { once: true },
													transition: {
														duration: .45,
														delay: i * .1
													},
													className: `pcp-step-icon ${step.stepClass}`,
													"aria-hidden": "true",
													children: /* @__PURE__ */ jsx(step.icon, {
														size: 20,
														color: "#fff"
													})
												})
											}),
											/* @__PURE__ */ jsx("div", {
												className: "pcp-timeline-right",
												children: !isLeft && /* @__PURE__ */ jsxs(motion.div, {
													initial: {
														opacity: 0,
														x: 32
													},
													whileInView: {
														opacity: 1,
														x: 0
													},
													viewport: { once: true },
													transition: {
														duration: .55,
														delay: i * .1
													},
													className: "pcp-timeline-card pcp-timeline-card--right pcp-card-lift",
													children: [
														/* @__PURE__ */ jsxs("span", {
															className: `pcp-timeline-card__step ${step.textClass}`,
															children: ["Step ", i + 1]
														}),
														/* @__PURE__ */ jsx("h3", {
															className: "pcp-timeline-card__title",
															children: step.title
														}),
														/* @__PURE__ */ jsx("p", {
															className: "pcp-timeline-card__desc",
															children: step.desc
														})
													]
												})
											})
										]
									})
								}, step.title);
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ jsx(motion.section, {
				id: "services",
				"aria-label": "Services",
				className: "pcp-section pcp-services pcp-card-section",
				variants: FADE_VARIANTS.cardPopup,
				initial: "hidden",
				whileInView: "visible",
				viewport: {
					once: true,
					margin: "-60px 0px"
				},
				transition: POPUP_TRANSITION,
				children: /* @__PURE__ */ jsxs("div", {
					className: "pcp-container pcp-container--services",
					children: [/* @__PURE__ */ jsx(FadeIn, { children: /* @__PURE__ */ jsxs("div", {
						className: "pcp-section-header",
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "pcp-eyebrow",
								children: "WHAT'S INCLUDED"
							}),
							/* @__PURE__ */ jsx("h2", {
								className: "pcp-section-title",
								children: "Comprehensive Primary Care Services"
							}),
							/* @__PURE__ */ jsx("p", {
								className: "pcp-section-sub",
								children: "Everyday Healthcare, All Here"
							}),
							/* @__PURE__ */ jsx("p", {
								className: "pcp-section-sub-1",
								children: "From preventive care and routine wellness visits to prescription management and chronic condition support, Humancare Connect makes it easy to access essential primary care services through secure virtual appointments."
							})
						]
					}) }), /* @__PURE__ */ jsx("div", {
						className: "pcp-services-grid",
						children: SERVICES.map((service, i) => /* @__PURE__ */ jsx(FadeIn, {
							delay: Math.min(i * .05, .4),
							direction: "upScale",
							children: /* @__PURE__ */ jsxs(motion.div, {
								whileHover: {
									y: -5,
									transition: { duration: .2 }
								},
								className: "pcp-service-card",
								children: [/* @__PURE__ */ jsxs("div", {
									className: "pcp-service-card__head",
									children: [/* @__PURE__ */ jsx("div", {
										className: "pcp-service-card__icon",
										children: /* @__PURE__ */ jsx(service.icon, { size: 20 })
									}), /* @__PURE__ */ jsx("h3", {
										className: "pcp-service-card__title",
										children: service.title
									})]
								}), /* @__PURE__ */ jsx("p", {
									className: "pcp-service-card__desc",
									children: service.desc
								})]
							})
						}, service.title))
					})]
				})
			}),
			/* @__PURE__ */ jsx(motion.section, {
				"aria-label": "Call to Action",
				className: "pcp-section pcp-cta pcp-card-section",
				variants: FADE_VARIANTS.cardPopup,
				initial: "hidden",
				whileInView: "visible",
				viewport: {
					once: true,
					margin: "-60px 0px"
				},
				transition: POPUP_TRANSITION,
				children: /* @__PURE__ */ jsx("div", {
					className: "pcp-container--narrow pcp-cta__inner",
					children: /* @__PURE__ */ jsxs(FadeIn, { children: [
						/* @__PURE__ */ jsxs("div", {
							className: "pcp-cta__live-badge",
							children: [/* @__PURE__ */ jsx("span", {
								className: "pcp-cta__live-dot",
								"aria-hidden": "true"
							}), "Ready to Take Charge of Your Health?"]
						}),
						/* @__PURE__ */ jsxs("h2", {
							className: "pcp-cta__title",
							children: [
								"Ready to Find Your",
								/* @__PURE__ */ jsx("br", {}),
								"Primary Care Provider?"
							]
						}),
						/* @__PURE__ */ jsxs("p", {
							className: "pcp-cta__sub",
							children: [
								"Whether you need preventive care, help managing a chronic condition, prescription support, or treatment for everyday health concerns, Humancare Connect makes quality primary care simple and accessible. ",
								/* @__PURE__ */ jsx("br", {}),
								/* @__PURE__ */ jsx("br", {}),
								"Connect with a licensed provider through secure telemedicine services and get the care you need when and where it works best for you."
							]
						}),
						/* @__PURE__ */ jsx("div", {
							className: "pcp-cta__actions",
							children: /* @__PURE__ */ jsxs(motion.a, {
								href: PCP_BOOKING_HREF,
								whileHover: {
									scale: 1.04,
									y: -2
								},
								whileTap: { scale: .97 },
								className: "pcp-btn-cta-white",
								children: ["Get Started Today ", /* @__PURE__ */ jsx(ArrowRight, { size: 16 })]
							})
						}),
						/* @__PURE__ */ jsx("div", {
							className: "pcp-cta-trust",
							children: CTA_TRUST_POINTS.map((point) => /* @__PURE__ */ jsxs("div", {
								className: "pcp-cta-trust__item",
								children: [/* @__PURE__ */ jsx(point.icon, {
									size: 14,
									color: "rgba(255,255,255,0.85)",
									"aria-hidden": "true"
								}), point.text]
							}, point.text))
						})
					] })
				})
			}),
			/* @__PURE__ */ jsx("section", {
				id: "faq",
				"aria-label": "Frequently Asked Questions",
				children: /* @__PURE__ */ jsx(FAQ, {
					badge: "FAQ",
					title: "Got Questions?",
					description: "Everything you need to know about primary care and Humancare Connect.",
					sections: [{
						title: "Frequently Asked",
						items: FAQS.map((faq) => ({
							question: faq.q,
							answer: faq.a
						}))
					}]
				})
			})
		]
	})] });
}
//#endregion
export { PCP as default };
