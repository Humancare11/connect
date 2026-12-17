import { o as FAQ, u as SEO } from "../entry-server.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCalendar, FiCheckCircle, FiClock, FiHeart, FiMonitor, FiRefreshCw, FiSearch, FiTrendingUp, FiUserCheck, FiUsers } from "react-icons/fi";
import "react-icons/md";
import "react-icons/gi";
//#endregion
//#region src/pages/Specialty/Women'sHealth/WomenMentalHealth.jsx
var SPECIALTY_DATA = {
	slug: "women-mental-health",
	name: "Women's Mental Health",
	categoryId: "women",
	tagline: "Compassionate Mental Health Support for Every Stage of Womanhood.",
	heroDescription: "Women's Mental Health focuses on the emotional, psychological, and behavioral challenges that may occur throughout different stages of life, including menstruation, pregnancy, postpartum recovery, and hormonal transitions. Our specialists provide personalized support designed to help women navigate mental health concerns with confidence and care.Whether you're experiencing anxiety during pregnancy, mood changes related to hormonal fluctuations, or emotional challenges after childbirth, expert support can help improve your well-being and quality of life.",
	heroImage: "/assets/womens-mental-health-specialists-telehealth-support-BHcFvXMS.webp",
	heroAlt: "Women's mental health specialist providing compassionate telehealth support for anxiety, postpartum depression, PMDD, and emotional wellness",
	overviewImage: "/assets/womens-mental-health-consultation-emotional-wellness-CGsWQzi0.webp",
	overviewAlt: "Women's mental health consultation focused on emotional wellness, hormonal mood changes, pregnancy, and postpartum mental health",
	overviewDescription: "Women's Mental Health is a specialized area of healthcare focused on understanding and treating mental health concerns that may be influenced by hormonal, reproductive, social, and life-stage-related factors. Women may experience unique emotional challenges during pregnancy, postpartum recovery, menstrual cycles, fertility treatments, menopause, and other significant life transitions.",
	overviewImportance: "Specialists provide evidence-based care to support emotional resilience, mental wellness, healthy coping strategies, and overall psychological well-being.",
	conditionsTreated: "Women's mental health specialists commonly help with perinatal anxiety, PMDD, postpartum depression, mood changes, stress, emotional wellness concerns, and life-transition-related mental health challenges.",
	whenToConsult: "Consider seeking support if emotional symptoms interfere with daily life, relationships, parenting, work performance, sleep quality, or overall well-being.",
	keyServices: [
		{
			Icon: FiSearch,
			title: "Mental Health Evaluations",
			description: "Comprehensive assessments focused on emotional wellness and psychological health."
		},
		{
			Icon: FiHeart,
			title: "Pregnancy & Postpartum Support",
			description: "Specialized care for mental health concerns before and after childbirth."
		},
		{
			Icon: FiActivity,
			title: "Hormonal Mood Health Assessments",
			description: "Evaluation of emotional symptoms related to menstrual cycles and hormonal changes."
		},
		{
			Icon: FiAlertCircle,
			title: "Anxiety Management Support",
			description: "Personalized strategies to manage worry, stress, and emotional overwhelm."
		},
		{
			Icon: FiUsers,
			title: "Emotional Wellness Counseling",
			description: "Support for building resilience, coping skills, and long-term mental wellness."
		},
		{
			Icon: FiRefreshCw,
			title: "Ongoing Mental Health Care",
			description: "Continued guidance and treatment planning tailored to your needs."
		}
	],
	benefits: [
		{
			Icon: FiHeart,
			title: "Improved Emotional Well-Being",
			description: "Receive support that helps improve mood, confidence, and daily functioning."
		},
		{
			Icon: FiActivity,
			title: "Better Symptom Management",
			description: "Learn strategies to manage anxiety, mood changes, and emotional challenges."
		},
		{
			Icon: FiUsers,
			title: "Stronger Support Systems",
			description: "Access professional guidance during important life transitions."
		},
		{
			Icon: FiTrendingUp,
			title: "Healthier Quality of Life",
			description: "Improve relationships, self-care, and overall wellness through mental health support."
		}
	],
	conditions: [
		{
			Icon: FiAlertCircle,
			name: "Perinatal Anxiety",
			desc: "Support for anxiety during and after pregnancy",
			path: "/women-health/women-mental-health/perinatal-anxiety"
		},
		{
			Icon: FiActivity,
			name: "PMDD",
			desc: "Care for premenstrual dysphoric disorder",
			path: "/women-health/women-mental-health/pmdd"
		},
		{
			Icon: FiHeart,
			name: "Postnatal Depression",
			desc: "Support for depression after childbirth",
			path: "/women-health/women-mental-health/postnatal-depression"
		}
	],
	faqs: [
		{
			question: "What is women's mental health?",
			answer: "Women's mental health focuses on emotional and psychological well-being throughout different stages of a woman's life."
		},
		{
			question: "What is perinatal anxiety?",
			answer: "Perinatal anxiety refers to excessive worry, fear, or anxiety experienced during pregnancy or after childbirth."
		},
		{
			question: "What is postpartum depression?",
			answer: "Postpartum depression is a mental health condition that may develop after childbirth and affect mood, energy, and emotional well-being."
		},
		{
			question: "What is PMDD?",
			answer: "Premenstrual Dysphoric Disorder (PMDD) is a severe form of premenstrual mood symptoms that can significantly affect daily life."
		},
		{
			question: "Can hormonal changes affect mental health?",
			answer: "Yes. Hormonal fluctuations may influence mood, emotions, sleep, and overall mental well-being."
		},
		{
			question: "When should I seek support for emotional symptoms?",
			answer: "Support may be helpful whenever emotional symptoms interfere with daily functioning, relationships, work, or overall quality of life."
		},
		{
			question: "Can anxiety occur during pregnancy?",
			answer: "Yes. Many women experience anxiety symptoms during pregnancy and the postpartum period."
		},
		{
			question: "What are common signs of postpartum depression?",
			answer: "Symptoms may include persistent sadness, low mood, emotional distress, fatigue, and difficulty coping with daily activities."
		},
		{
			question: "Is PMDD different from PMS?",
			answer: "Yes. PMDD generally involves more severe emotional and psychological symptoms than typical PMS."
		},
		{
			question: "Can telehealth be used for women's mental health care?",
			answer: "Yes. Many mental health consultations and follow-up appointments can be conducted through secure virtual healthcare services."
		},
		{
			question: "How can therapy help with women's mental health concerns?",
			answer: "Therapy can provide coping strategies, emotional support, and practical tools for managing symptoms."
		},
		{
			question: "Can sleep problems affect mental health?",
			answer: "Yes. Poor sleep may contribute to emotional challenges, mood symptoms, and stress."
		},
		{
			question: "Is postpartum depression common?",
			answer: "Postpartum emotional challenges affect many individuals and should be addressed with professional support when needed."
		},
		{
			question: "Can parenting stress affect emotional well-being?",
			answer: "Yes. Parenting responsibilities and life changes can contribute to emotional stress and mental health concerns."
		},
		{
			question: "What happens during a women's mental health consultation?",
			answer: "A provider reviews your symptoms, history, concerns, and goals to develop a personalized care plan."
		},
		{
			question: "How long does treatment typically last?",
			answer: "Treatment duration varies based on symptoms, goals, and individual needs."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Experienced Mental Health Specialists",
		description: "Connect with professionals experienced in women's emotional and psychological wellness."
	},
	{
		Icon: FiClock,
		title: "Fast Appointments",
		description: "Access support quickly when you need it most."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Receive care securely from the comfort and privacy of home."
	},
	{
		Icon: FiUserCheck,
		title: "Personalized Treatment Plans",
		description: "Every care plan is designed around your symptoms, goals, and personal experiences."
	},
	{
		Icon: FiRefreshCw,
		title: "Ongoing Support",
		description: "Receive continued guidance throughout your mental health journey."
	},
	{
		Icon: FiHeart,
		title: "Whole-Person Care",
		description: "We focus on emotional, psychological, physical, and lifestyle factors that affect well-being."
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
function WomenMentalHealth({ data = SPECIALTY_DATA }) {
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
						width: "1920",
						height: "520",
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
									children: "Women's Health"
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
							children: [/* @__PURE__ */ jsx(SectionLabel, { children: "Why It Matters" }), /* @__PURE__ */ jsxs("h3", { children: [
								"Benefits of ",
								data.name,
								" Care"
							] })]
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
							/* @__PURE__ */ jsx("p", { children: "Our women's mental health specialists provide compassionate care for a variety of emotional and psychological concerns." })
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced mental health professionals with secure telemedicine technology to make compassionate care accessible, private, and convenient." })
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
								children: "GET STARTED TODAY"
							}),
							/* @__PURE__ */ jsxs("h2", {
								className: "sp-cta__heading",
								children: [
									"Ready to Prioritize Your",
									/* @__PURE__ */ jsx("span", { children: data.name }),
									"Being?"
								]
							}),
							/* @__PURE__ */ jsx("p", {
								className: "sp-cta__sub",
								children: "Connect with a women's mental health specialist for compassionate support, personalized treatment recommendations, and expert guidance designed to help you feel supported, understood, and empowered."
							})
						] }), /* @__PURE__ */ jsx(Reveal, {
							delay: 80,
							children: /* @__PURE__ */ jsxs("div", {
								className: "sp-cta__actions",
								children: [/* @__PURE__ */ jsx("a", {
									href: "/login",
									className: "sp-btn sp-btn--primary-lg",
									children: "Get started"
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
export { WomenMentalHealth as default };
