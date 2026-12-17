import { o as FAQ, u as SEO } from "../entry-server.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCalendar, FiCheckCircle, FiHeart, FiMonitor, FiSearch, FiShield, FiTrendingUp, FiUsers, FiZap } from "react-icons/fi";
import { MdOutlineSpa } from "react-icons/md";
import "react-icons/gi";
//#endregion
//#region src/pages/Specialty/WeightAndNutrition/WeightManagement.jsx
var SPECIALTY_DATA = {
	slug: "weight-management",
	name: "Weight Management",
	categoryId: "weight",
	tagline: "Sustainable Weight Loss and Healthier Living Starts Here.",
	heroDescription: "Weight Management focuses on helping individuals achieve and maintain a healthy weight through personalized care, evidence-based treatment plans, nutrition guidance, lifestyle modifications, and ongoing support. Whether you're struggling with obesity, emotional eating, weight-related health concerns, or simply want a structured weight loss plan, our specialists can help you build a healthier future. Successful weight management goes beyond dieting. It involves understanding your health, habits, lifestyle, and personal goals to create a realistic and sustainable path toward long-term wellness. ",
	heroImage: "/assets/weight-management-specialist-consultation-healthy-weight-loss-BHwOW1jG.webp",
	heroAlt: "Weight management specialist providing personalized weight loss and obesity care consultation",
	overviewImage: "/assets/weight-management-nutrition-counseling-lifestyle-support-DBiXs72Z.webp",
	overviewAlt: "Weight management specialist discussing nutrition, healthy eating, and sustainable lifestyle changes with a patient",
	overviewDescription: "Weight Management is a healthcare specialty focused on helping patients reach and maintain a healthy body weight while improving overall health and reducing obesity-related risks. Specialists evaluate factors such as nutrition, physical activity, medical conditions, medications, metabolism, and behavioral patterns to create personalized treatment plans.",
	overviewImportance: "Through comprehensive care, patients receive support for healthy weight loss, obesity treatment, appetite control, emotional eating, and long-term lifestyle changes that promote lasting success.",
	conditionsTreated: "Weight management specialists help patients address obesity, excess weight gain, binge eating behaviors, weight-related health concerns, appetite management, and long-term weight maintenance.",
	whenToConsult: "Consider a weight management consultation if you're struggling to lose weight, experiencing weight-related health issues, interested in GLP-1 treatment options, or need professional support to achieve sustainable weight loss.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Weight Loss Planning",
			description: "Personalized weight loss programs designed around your health goals and lifestyle."
		},
		{
			Icon: FiTrendingUp,
			title: "Obesity Management",
			description: "Comprehensive treatment strategies for obesity and weight-related health concerns."
		},
		{
			Icon: FiShield,
			title: "GLP-1 Eligibility Assessments",
			description: "Professional evaluation to determine whether GLP-1 medications may be appropriate for your goals."
		},
		{
			Icon: FiHeart,
			title: "Nutrition & Meal Planning",
			description: "Evidence-based dietary guidance designed to support healthy and sustainable weight loss."
		},
		{
			Icon: MdOutlineSpa,
			title: "Behavioral Health Support",
			description: "Strategies to address emotional eating patterns and long-term habit formation."
		},
		{
			Icon: FiUsers,
			title: "Long-Term Weight Maintenance",
			description: "Ongoing support focused on maintaining progress and preventing weight regain."
		}
	],
	benefits: [
		{
			Icon: FiHeart,
			title: "Improved Overall Health",
			description: "Healthy weight management can support cardiovascular, metabolic, and overall wellness."
		},
		{
			Icon: FiShield,
			title: "Reduced Chronic Disease Risk",
			description: "Lower risk factors associated with obesity-related health conditions."
		},
		{
			Icon: FiTrendingUp,
			title: "Increased Energy Levels",
			description: "Better physical performance, mobility, and day-to-day functioning."
		},
		{
			Icon: FiSearch,
			title: "Sustainable Lifestyle Changes",
			description: "Build healthy habits that support long-term success rather than short-term results."
		}
	],
	conditions: [
		{
			Icon: FiActivity,
			name: "Obesity",
			desc: "Weight management and obesity care",
			path: "/weight-and-nutrition/weight-management/obesity"
		},
		{
			Icon: FiShield,
			name: "Weight-Loss Planning",
			desc: "Personalized weight loss strategies",
			path: "/weight-and-nutrition/weight-management/weight-loss-planning"
		},
		{
			Icon: FiTrendingUp,
			name: "Binge Eating",
			desc: "Support for binge eating management",
			path: "/weight-and-nutrition/weight-management/binge-eating"
		}
	],
	faqs: [
		{
			question: "What is weight management?",
			answer: "Weight management is a healthcare approach focused on achieving and maintaining a healthy body weight through personalized care and lifestyle changes."
		},
		{
			question: "Who can benefit from weight management services?",
			answer: "Anyone looking to lose weight, maintain weight loss, improve health, or address obesity-related concerns can benefit."
		},
		{
			question: "What causes weight gain?",
			answer: "Weight gain can result from diet, lifestyle habits, genetics, medical conditions, medications, stress, and hormonal factors."
		},
		{
			question: "What is obesity?",
			answer: "Obesity is a complex health condition involving excess body weight that may increase the risk of certain health concerns."
		},
		{
			question: "How does a weight management specialist help?",
			answer: "Specialists create personalized plans that may include nutrition guidance, activity recommendations, behavioral support, and medical evaluations."
		},
		{
			question: "What is binge eating?",
			answer: "Binge eating involves consuming unusually large amounts of food while feeling a loss of control during eating episodes."
		},
		{
			question: "What are GLP-1 medications?",
			answer: "GLP-1 medications are prescription treatments that may support weight management for eligible individuals."
		},
		{
			question: "Am I eligible for a GLP-1 program?",
			answer: "Eligibility depends on factors such as weight, health history, medical conditions, and individual treatment goals."
		},
		{
			question: "Can telehealth be used for weight management?",
			answer: "Yes. Many consultations, follow-ups, and treatment discussions can be conducted through secure virtual healthcare services."
		},
		{
			question: "How long does healthy weight loss take?",
			answer: "Results vary depending on individual goals, health status, consistency, and treatment approach."
		},
		{
			question: "Can weight management improve overall health?",
			answer: "Yes. Healthy weight management often supports cardiovascular health, mobility, energy levels, and overall wellness."
		},
		{
			question: "What role does nutrition play in weight loss?",
			answer: "Nutrition is one of the most important factors in achieving and maintaining healthy weight goals."
		},
		{
			question: "Can emotional eating affect weight?",
			answer: "Yes. Emotional eating patterns can contribute to weight gain and make weight management more challenging."
		},
		{
			question: "Is exercise required for weight loss?",
			answer: "Physical activity is often an important component of a comprehensive weight management plan."
		},
		{
			question: "What is weight maintenance?",
			answer: "Weight maintenance focuses on sustaining healthy habits and preventing weight regain after achieving weight loss goals."
		},
		{
			question: "Can weight management help reduce health risks?",
			answer: "Yes. Healthy weight reduction may help lower risk factors associated with obesity-related health concerns."
		},
		{
			question: "Are weight loss plans personalized?",
			answer: "Yes. Effective weight management programs should be tailored to each individual's needs and health goals."
		},
		{
			question: "How can I schedule a weight management consultation?",
			answer: "You can book an appointment online and connect with a weight management specialist through secure telemedicine services."
		},
		{
			question: "What makes sustainable weight loss different from dieting?",
			answer: "Sustainable weight loss focuses on long-term lifestyle changes rather than temporary restrictions."
		},
		{
			question: "Can weight management support long-term wellness?",
			answer: "Yes. Weight management is often an important part of improving overall health, confidence, and quality of life."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Board-Certified Providers",
		description: "Receive care from experienced professionals focused on evidence-based weight management."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule consultations quickly and conveniently around your schedule."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Access personalized care securely from home through virtual healthcare services."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Receive assistance understanding healthcare coverage and treatment options."
	},
	{
		Icon: FiHeart,
		title: "Personalized Care Plans",
		description: "Every treatment plan is tailored to your unique health history, goals, and lifestyle."
	},
	{
		Icon: FiUsers,
		title: "Ongoing Support",
		description: "Receive continued guidance and accountability throughout your weight management journey."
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
function WeightManagement({ data = SPECIALTY_DATA }) {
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
									children: "Weight & nutrition"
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
								" specialists provide support for a variety of weight-related concerns and health goals."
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced healthcare professionals with advanced telemedicine technology to make weight management support more accessible, personalized, and effective." })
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
								children: "Connect with a weight management specialist to receive personalized guidance, sustainable weight loss support, obesity care, nutrition counseling, and long-term wellness strategies designed for lasting success."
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
export { WeightManagement as default };
