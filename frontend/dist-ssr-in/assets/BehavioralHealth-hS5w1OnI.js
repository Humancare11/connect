import { o as FAQ, u as SEO } from "../entry-server.js";
import { t as behavioral_health_mental_wellness_default } from "./behavioral-health-mental-wellness-CJR5uOIu.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCalendar, FiCheckCircle, FiDroplet, FiGlobe, FiHeart, FiMonitor, FiMoon, FiSearch, FiShield, FiThermometer, FiTrendingUp, FiUsers, FiZap } from "react-icons/fi";
import { MdOutlineSpa, MdOutlineVaccines } from "react-icons/md";
import "react-icons/gi";
//#endregion
//#region src/pages/Specialty/MentalHealth/BehavioralHealth.jsx
var SPECIALTY_DATA = {
	slug: "behavioral-health",
	name: "Behavioral Health",
	categoryId: "mental",
	tagline: "Supporting Mental, Emotional, and Behavioral Well-Being.",
	heroDescription: "Behavioral Health specialists help individuals navigate emotional challenges, behavioral concerns, life transitions, stress, and mental health conditions. Through personalized care, evidence-based treatment plans, and compassionate support, behavioral health services empower individuals to improve emotional resilience, develop healthier coping strategies, and achieve overall well-being.",
	heroImage: behavioral_health_mental_wellness_default,
	heroAlt: "Behavioral health specialist providing mental health counseling and emotional wellness support during a therapy session.",
	overviewImage: "/assets/behavioral-health-therapy-patient-consultation-DpVBK4Yo.webp",
	overviewAlt: "Behavioral health therapist discussing emotional well-being and personalized treatment with a patient.",
	overviewDescription: "Behavioral Health focuses on the connection between thoughts, emotions, behaviors, and overall wellness. This specialty addresses emotional and behavioral challenges that can impact relationships, work performance, sleep, daily functioning, and quality of life.",
	overviewImportance: "Behavioral health specialists work with individuals experiencing stress, emotional difficulties, behavioral concerns, anxiety-related symptoms, life transitions, and substance use challenges. Through comprehensive evaluations and personalized care plans, patients receive support tailored to their unique needs and goals.",
	conditionsTreated: "Behavioral health specialists diagnose and manage adjustment difficulties, anger management concerns, sleep-related anxiety, substance use challenges, stress-related symptoms, and emotional wellness concerns.",
	whenToConsult: "Consider a behavioral health consultation if you are experiencing emotional distress, difficulty coping with life changes, anger concerns, anxiety symptoms, sleep issues, stress, or challenges related to substance use and behavioral health.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Behavioral Health Evaluations",
			description: "Comprehensive assessments to understand emotional, behavioral, and mental wellness concerns."
		},
		{
			Icon: FiThermometer,
			title: "Stress & Life Transition Support",
			description: "Guidance for managing major life changes, personal challenges, and adjustment-related concerns."
		},
		{
			Icon: MdOutlineVaccines,
			title: "Emotional Wellness Counseling",
			description: "Personalized strategies to improve emotional resilience, self-awareness, and coping skills."
		},
		{
			Icon: FiDroplet,
			title: "Sleep & Anxiety Management",
			description: "Support for anxiety-related sleep issues, stress-related insomnia, and emotional well-being."
		},
		{
			Icon: MdOutlineSpa,
			title: "Substance Use Support Services",
			description: "Compassionate care and guidance for individuals seeking support with substance-related concerns."
		},
		{
			Icon: FiUsers,
			title: "Ongoing Behavioral Health Care",
			description: "Continuous monitoring and personalized treatment plans designed to support long-term wellness."
		}
	],
	benefits: [
		{
			Icon: FiSearch,
			title: "Improved Emotional Well-Being",
			description: "Develop healthier coping strategies and improve emotional resilience."
		},
		{
			Icon: FiTrendingUp,
			title: "Better Stress Management",
			description: "Learn practical tools to manage everyday stress and challenging situations."
		},
		{
			Icon: FiShield,
			title: "Stronger Relationships",
			description: "Improve communication skills, emotional awareness, and relationship dynamics."
		},
		{
			Icon: FiHeart,
			title: "Enhanced Quality of Life",
			description: "Support overall mental wellness, personal growth, and long-term well-being."
		}
	],
	conditions: [
		{
			Icon: FiActivity,
			name: "Adjustment Difficulties",
			desc: "Support through life changes",
			path: "/mental-health/behavioral-health/adjustment-difficulties"
		},
		{
			Icon: FiZap,
			name: "Anger Management",
			desc: "Healthy strategies for emotional control",
			path: "/mental-health/behavioral-health/anger-management"
		},
		{
			Icon: FiMoon,
			name: "Sleep-Related Anxiety",
			desc: "Spinning sensation and balance issues",
			path: "/mental-health/behavioral-health/sleep-related-anxiety"
		},
		{
			Icon: FiShield,
			name: "Substance-use Support",
			desc: "Fever and illness in children",
			path: "/mental-health/behavioral-health/substance-use-support"
		}
	],
	faqs: [
		{
			question: "What is behavioral health?",
			answer: "Behavioral health focuses on emotional well-being, behaviors, habits, coping skills, and their impact on overall health."
		},
		{
			question: "What conditions do behavioral health specialists treat?",
			answer: "They commonly help with adjustment difficulties, anger management, stress, sleep-related anxiety, substance use concerns, and emotional wellness challenges."
		},
		{
			question: "How is behavioral health different from mental health?",
			answer: "Behavioral health includes mental health while also addressing behaviors, habits, lifestyle factors, and emotional wellness."
		},
		{
			question: "When should I seek behavioral health support?",
			answer: "You should consider support if emotional or behavioral challenges are affecting your daily life, relationships, work, or overall well-being."
		},
		{
			question: "Can behavioral health specialists help with stress?",
			answer: "Yes. Specialists provide strategies to manage stress, improve resilience, and reduce its impact on daily life."
		},
		{
			question: "What are adjustment difficulties?",
			answer: "Adjustment difficulties occur when emotional or behavioral responses to life changes become overwhelming or difficult to manage."
		},
		{
			question: "What is anger management?",
			answer: "Anger management focuses on understanding triggers, developing coping strategies, and improving emotional regulation."
		},
		{
			question: "Can anxiety affect sleep?",
			answer: "Yes. Anxiety can contribute to difficulty falling asleep, staying asleep, and achieving restful sleep."
		},
		{
			question: "What is substance use support?",
			answer: "Substance use support provides guidance, resources, and treatment strategies for individuals seeking help with substance-related concerns."
		},
		{
			question: "Are behavioral health services confidential?",
			answer: "Yes. Behavioral health services are provided with strict privacy and confidentiality standards."
		},
		{
			question: "Can telehealth be used for behavioral health appointments?",
			answer: "Yes. Many behavioral health consultations and follow-up appointments can be conducted through secure virtual visits."
		},
		{
			question: "How can behavioral health improve quality of life?",
			answer: "It helps individuals build coping skills, improve emotional wellness, strengthen relationships, and manage challenges more effectively."
		},
		{
			question: "What happens during a behavioral health evaluation?",
			answer: "A specialist will discuss symptoms, personal concerns, health history, goals, and recommend an appropriate care plan."
		},
		{
			question: "Can behavioral health specialists help with burnout?",
			answer: "Yes. They provide support for stress, exhaustion, work-related burnout, and emotional fatigue."
		},
		{
			question: "Is behavioral health care only for serious mental health conditions?",
			answer: "No. Behavioral health care can benefit anyone experiencing stress, emotional challenges, life transitions, or wellness concerns."
		},
		{
			question: "How long does behavioral health treatment last?",
			answer: "Treatment varies depending on individual goals, symptoms, progress, and personal needs."
		},
		{
			question: "Can behavioral health support help relationships?",
			answer: "Yes. Improved communication skills, emotional awareness, and coping strategies can strengthen relationships."
		},
		{
			question: "How can I schedule an appointment with a behavioral health specialist?",
			answer: "You can book an appointment online and connect with a qualified behavioral health specialist through virtual or in-person care options."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Board-Certified Specialists",
		description: "Receive care from experienced professionals trained in behavioral and emotional health."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule consultations quickly with convenient appointment availability."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect securely with specialists from the comfort and privacy of your home."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Receive assistance understanding healthcare coverage, authorizations, and billing-related questions."
	},
	{
		Icon: FiHeart,
		title: "Personalized Care",
		description: "Benefit from customized treatment plans tailored to your individual needs and goals."
	},
	{
		Icon: FiGlobe,
		title: "Nationwide Provider Network",
		description: "Access trusted behavioral health professionals and coordinated healthcare services."
	}
];
function useScrollReveal(threshold = .1) {
	const ref = useRef(null);
	const [visible, setVisible] = useState(false);
	useEffect(() => {
		const observer = new IntersectionObserver(([entry]) => {
			if (entry.isIntersecting) {
				setVisible(true);
				observer.disconnect();
			}
		}, { threshold });
		if (ref.current) observer.observe(ref.current);
		return () => observer.disconnect();
	}, [threshold]);
	return {
		ref,
		visible
	};
}
function Reveal({ children, delay = 0, className = "" }) {
	const { ref, visible } = useScrollReveal();
	return /* @__PURE__ */ jsx("div", {
		ref,
		className: `sp-reveal${visible ? " sp-reveal--visible" : ""} ${className}`,
		style: delay ? { transitionDelay: `${delay}ms` } : void 0,
		children
	});
}
function ConditionCard({ Icon, name, description, delay, path }) {
	const cardContent = /* @__PURE__ */ jsxs("div", {
		className: "sp-condition-card",
		style: {
			cursor: path ? "pointer" : "default",
			height: "100%"
		},
		children: [
			/* @__PURE__ */ jsx("h3", {
				className: "sp-condition-card__title",
				children: name
			}),
			/* @__PURE__ */ jsx("p", {
				className: "sp-condition-card__desc",
				children: description
			}),
			/* @__PURE__ */ jsxs("span", {
				className: "sp-condition-card__link",
				"aria-label": `Learn more about ${name}`,
				children: ["Learn more ", /* @__PURE__ */ jsx(FiArrowRight, { size: 13 })]
			})
		]
	});
	return /* @__PURE__ */ jsx(Reveal, {
		delay,
		children: path ? /* @__PURE__ */ jsx(Link, {
			to: path,
			style: {
				textDecoration: "none",
				color: "inherit",
				display: "block",
				height: "100%"
			},
			children: cardContent
		}) : cardContent
	});
}
function ServiceCard({ Icon, title, description, delay }) {
	return /* @__PURE__ */ jsx(Reveal, {
		delay,
		children: /* @__PURE__ */ jsxs("div", {
			className: "sp-service-card",
			children: [/* @__PURE__ */ jsx("div", {
				className: "sp-service-card__icon",
				children: /* @__PURE__ */ jsx(Icon, { size: 22 })
			}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h4", {
				className: "sp-service-card__title",
				children: title
			}), /* @__PURE__ */ jsx("p", {
				className: "sp-service-card__desc",
				children: description
			})] })]
		})
	});
}
function BenefitCard({ Icon, title, description, delay }) {
	return /* @__PURE__ */ jsx(Reveal, {
		delay,
		children: /* @__PURE__ */ jsxs("div", {
			className: "sp-benefit-card",
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "sp-benefit-card__icon",
					children: /* @__PURE__ */ jsx(Icon, { size: 24 })
				}),
				/* @__PURE__ */ jsx("h4", {
					className: "sp-benefit-card__title",
					children: title
				}),
				/* @__PURE__ */ jsx("p", {
					className: "sp-benefit-card__desc",
					children: description
				})
			]
		})
	});
}
function TrustCard({ Icon, title, description, delay }) {
	return /* @__PURE__ */ jsx(Reveal, {
		delay,
		children: /* @__PURE__ */ jsxs("div", {
			className: "sp-trust-card",
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "sp-trust-card__icon",
					children: /* @__PURE__ */ jsx(Icon, { size: 24 })
				}),
				/* @__PURE__ */ jsx("h3", {
					className: "sp-trust-card__title",
					children: title
				}),
				/* @__PURE__ */ jsx("p", {
					className: "sp-trust-card__desc",
					children: description
				})
			]
		})
	});
}
function SectionLabel({ children }) {
	return /* @__PURE__ */ jsx("span", {
		className: "sp-section-label",
		children
	});
}
function BehavioralHealth({ data = SPECIALTY_DATA }) {
	const navigate = useNavigate();
	const [heroLoaded, setHeroLoaded] = useState(false);
	useEffect(() => {
		const t = setTimeout(() => setHeroLoaded(true), 80);
		return () => clearTimeout(t);
	}, []);
	const priceInfo = useCategoryPriceInfo(data.categoryId);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(SEO, { usdPrice: priceInfo.usdAmount }), /* @__PURE__ */ jsxs("div", {
		className: "sp-page",
		children: [
			/* @__PURE__ */ jsxs("section", {
				className: "sp-hero",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "sp-hero__bg",
					children: [/* @__PURE__ */ jsx("img", {
						src: data.heroImage,
						width: "800",
						height: "533",
						alt: data.heroAlt,
						className: "sp-hero__img",
						loading: "eager",
						fetchPriority: "high"
					}), /* @__PURE__ */ jsx("div", { className: "sp-hero__overlay" })]
				}), /* @__PURE__ */ jsx("div", {
					className: "sp-hero__content",
					children: /* @__PURE__ */ jsxs("div", {
						className: "sp-hero__layout",
						children: [/* @__PURE__ */ jsxs("div", {
							className: `sp-hero__content-inner${heroLoaded ? " sp-hero__content-inner--loaded" : ""}`,
							children: [
								/* @__PURE__ */ jsx(Breadcrumb, { tone: "light" }),
								/* @__PURE__ */ jsx("span", {
									className: "sp-hero__badge",
									children: "Mental health"
								}),
								/* @__PURE__ */ jsx("h1", {
									className: "sp-hero__title",
									children: data.name
								}),
								/* @__PURE__ */ jsx("p", {
									className: "sp-hero__tagline",
									children: data.tagline
								}),
								/* @__PURE__ */ jsx("p", {
									className: "sp-hero__description",
									children: data.heroDescription
								})
							]
						}), /* @__PURE__ */ jsx(SpecialityBookingCard, {
							priceInfo,
							categoryId: data.categoryId,
							name: data.name
						})]
					})
				})]
			}),
			/* @__PURE__ */ jsx("section", {
				className: "sp-overview",
				children: /* @__PURE__ */ jsxs("div", {
					className: "sp-container",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "sp-overview__grid",
							children: [/* @__PURE__ */ jsx(Reveal, { children: /* @__PURE__ */ jsxs("div", {
								className: "sp-overview__img-wrap",
								children: [/* @__PURE__ */ jsx("img", {
									decoding: "async",
									src: data.overviewImage,
									width: "562",
									height: "430",
									alt: data.overviewAlt,
									className: "sp-overview__img",
									loading: "lazy"
								}), /* @__PURE__ */ jsxs("div", {
									className: "sp-overview__badge",
									children: [/* @__PURE__ */ jsx("div", {
										className: "sp-overview__badge-icon",
										children: /* @__PURE__ */ jsx(FiCheckCircle, { size: 20 })
									}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("p", {
										className: "sp-overview__badge-title",
										children: "Board-Certified"
									}), /* @__PURE__ */ jsxs("p", {
										className: "sp-overview__badge-sub",
										children: [data.name, " Specialists"]
									})] })]
								})]
							}) }), /* @__PURE__ */ jsxs("div", {
								className: "sp-overview__text",
								children: [
									/* @__PURE__ */ jsxs(Reveal, { children: [
										/* @__PURE__ */ jsx(SectionLabel, { children: "About the Specialty" }),
										/* @__PURE__ */ jsxs("h2", {
											className: "sp-overview__heading",
											children: [
												"What Is ",
												data.name,
												"?"
											]
										}),
										/* @__PURE__ */ jsx("p", {
											className: "sp-overview__para",
											children: data.overviewDescription
										}),
										/* @__PURE__ */ jsx("p", {
											className: "sp-overview__para",
											children: data.overviewImportance
										})
									] }),
									/* @__PURE__ */ jsx(Reveal, {
										delay: 80,
										children: /* @__PURE__ */ jsxs("div", {
											className: "sp-info-box sp-info-box--blue",
											children: [/* @__PURE__ */ jsxs("h3", {
												className: "sp-info-box__heading",
												children: [/* @__PURE__ */ jsx(FiActivity, {
													size: 15,
													color: "#083EBD"
												}), "Conditions Treated"]
											}), /* @__PURE__ */ jsx("p", {
												className: "sp-info-box__text",
												children: data.conditionsTreated
											})]
										})
									}),
									/* @__PURE__ */ jsx(Reveal, {
										delay: 140,
										children: /* @__PURE__ */ jsxs("div", {
											className: "sp-info-box sp-info-box--gray",
											children: [/* @__PURE__ */ jsxs("h3", {
												className: "sp-info-box__heading",
												children: [/* @__PURE__ */ jsx(FiAlertCircle, {
													size: 15,
													color: "#64748b"
												}), "When to Consult"]
											}), /* @__PURE__ */ jsx("p", {
												className: "sp-info-box__text",
												children: data.whenToConsult
											})]
										})
									})
								]
							})]
						}),
						/* @__PURE__ */ jsx(Reveal, { children: /* @__PURE__ */ jsxs("div", {
							className: "sp-section-head",
							children: [/* @__PURE__ */ jsx(SectionLabel, { children: "What We Offer" }), /* @__PURE__ */ jsx("h3", { children: "Key Services" })]
						}) }),
						/* @__PURE__ */ jsx("div", {
							className: "sp-services-grid",
							children: data.keyServices.map((s, i) => /* @__PURE__ */ jsx(ServiceCard, {
								...s,
								delay: i * 55
							}, i))
						}),
						/* @__PURE__ */ jsx(Reveal, { children: /* @__PURE__ */ jsxs("div", {
							className: "sp-section-head",
							children: [/* @__PURE__ */ jsx(SectionLabel, { children: "Why It Matters" }), /* @__PURE__ */ jsxs("h3", { children: ["Benefits of ", data.name] })]
						}) }),
						/* @__PURE__ */ jsx("div", {
							className: "sp-benefits-grid",
							children: data.benefits.map((b, i) => /* @__PURE__ */ jsx(BenefitCard, {
								...b,
								delay: i * 65
							}, i))
						})
					]
				})
			}),
			/* @__PURE__ */ jsx("section", {
				className: "sp-conditions",
				children: /* @__PURE__ */ jsxs("div", {
					className: "sp-container",
					children: [/* @__PURE__ */ jsx(Reveal, { children: /* @__PURE__ */ jsxs("div", {
						role: "button",
						tabIndex: 0,
						onKeyDown: (e) => {
							if (e.target !== e.currentTarget) return;
							if (e.key === "Enter" || e.key === " ") {
								e.preventDefault();
								(() => navigate("/conditions"))(e);
							}
						},
						className: "sp-conditions__head",
						onClick: () => navigate("/conditions"),
						style: { cursor: "pointer" },
						children: [
							/* @__PURE__ */ jsx(SectionLabel, { children: "Conditions & Symptoms" }),
							/* @__PURE__ */ jsx("h2", { children: "What We Treat" }),
							/* @__PURE__ */ jsxs("p", { children: [
								"Our ",
								data.name.toLowerCase(),
								" specialists provide compassionate care for a wide range of emotional, behavioral, and mental wellness concerns."
							] })
						]
					}) }), /* @__PURE__ */ jsx("div", {
						className: "sp-conditions__grid",
						children: data.conditions.map((c, i) => /* @__PURE__ */ jsx(ConditionCard, {
							...c,
							delay: Math.min(i, 7) * 45
						}, i))
					})]
				})
			}),
			/* @__PURE__ */ jsx("section", {
				className: "sp-trust",
				children: /* @__PURE__ */ jsxs("div", {
					className: "sp-container",
					children: [/* @__PURE__ */ jsx(Reveal, { children: /* @__PURE__ */ jsxs("div", {
						className: "sp-trust__head",
						children: [
							/* @__PURE__ */ jsx(SectionLabel, { children: "Why Humancare Connect" }),
							/* @__PURE__ */ jsx("h2", { children: "Care You Can Trust" }),
							/* @__PURE__ */ jsx("p", { children: "We combine experienced behavioral health specialists with advanced technology to make mental and emotional wellness care more accessible, convenient, and personalized." })
						]
					}) }), /* @__PURE__ */ jsx("div", {
						className: "sp-trust-grid",
						children: TRUST_CARDS.map((c, i) => /* @__PURE__ */ jsx(TrustCard, {
							...c,
							delay: i * 55
						}, i))
					})]
				})
			}),
			/* @__PURE__ */ jsxs("section", {
				className: "sp-cta",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "sp-cta__glow-top",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ jsx("div", {
						className: "sp-cta__glow-bottom",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "sp-cta__inner",
						children: [/* @__PURE__ */ jsxs(Reveal, { children: [
							/* @__PURE__ */ jsx("span", {
								className: "sp-cta__eyebrow",
								children: "Get Started Today"
							}),
							/* @__PURE__ */ jsxs("h2", {
								className: "sp-cta__heading",
								children: [
									"Ready to Connect with a ",
									/* @__PURE__ */ jsx("span", { children: data.name }),
									" Specialist?"
								]
							}),
							/* @__PURE__ */ jsx("p", {
								className: "sp-cta__sub",
								children: "Take the next step toward better emotional wellness, healthier coping strategies, and improved quality of life. Schedule an appointment with a behavioral health specialist and receive personalized support designed around your needs."
							})
						] }), /* @__PURE__ */ jsx(Reveal, {
							delay: 80,
							children: /* @__PURE__ */ jsxs("div", {
								className: "sp-cta__actions",
								children: [/* @__PURE__ */ jsx("a", {
									href: "/login",
									className: "sp-btn sp-btn--primary-lg",
									children: "Get Started"
								}), /* @__PURE__ */ jsxs(Link, {
									to: "/appointment-booking",
									state: { tab: "spec" },
									className: "sp-btn sp-btn--ghost-lg",
									children: [/* @__PURE__ */ jsx(FiCalendar, { size: 18 }), "Book Appointment"]
								})]
							})
						})]
					})
				]
			}),
			/* @__PURE__ */ jsx(FAQ, {
				badge: "FAQ",
				title: "Frequently Asked Questions",
				description: `Everything you need to know about ${data.name.toLowerCase()} at Humancare Connect.`,
				sections: [{
					title: data.name,
					items: data.faqs.map((faq) => ({
						question: faq.question,
						answer: faq.answer
					}))
				}]
			})
		]
	})] });
}
//#endregion
export { BehavioralHealth as default };
