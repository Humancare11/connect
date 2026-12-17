import { o as FAQ, u as SEO } from "../entry-server.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCalendar, FiCheckCircle, FiGlobe, FiHeart, FiMonitor, FiMoon, FiSearch, FiShield, FiTarget, FiTrendingUp, FiZap } from "react-icons/fi";
import "react-icons/md";
import "react-icons/gi";
//#endregion
//#region src/pages/Specialty/WeightAndNutrition/NutritionAndDietetics.jsx
var SPECIALTY_DATA = {
	slug: "nutrition-and-dietetics",
	name: "Nutrition & Dietetics",
	categoryId: "weight",
	tagline: "Personalized Nutrition for Better Health and Wellness.",
	heroDescription: "Nutrition & Dietetics focuses on helping individuals improve their health through evidence-based nutrition guidance and personalized dietary planning. Whether you're managing a chronic condition, pursuing weight goals, improving athletic performance, supporting a healthy pregnancy, or simply wanting to eat better, nutrition specialists provide expert guidance tailored to your unique needs. Good nutrition plays a critical role in overall wellness, disease prevention, energy levels, and long-term health. Through customized meal planning and lifestyle-focused support, patients can build healthier eating habits that last.",
	heroImage: "/assets/nutrition-and-dietetics-specialist-consultation-healthy-eating-guidance-n5GYKLLa.webp",
	heroAlt: "Nutrition and dietetics specialist providing personalized nutrition counseling and healthy eating guidance to improve overall wellness.",
	overviewImage: "/assets/registered-dietitian-personalized-meal-planning-consultation-W8X2wkzQ.webp",
	overviewAlt: "Registered dietitian discussing personalized meal planning, balanced nutrition, and healthy lifestyle recommendations with a patient.",
	overviewDescription: "Nutrition & Dietetics is a healthcare specialty dedicated to understanding how food and nutrition affect health, wellness, disease prevention, and recovery. Registered dietitians and nutrition specialists help individuals make informed dietary choices that support specific health goals and medical needs.",
	overviewImportance: "This specialty combines nutrition science with personalized care to help patients improve eating habits, manage chronic conditions, optimize performance, and achieve long-term wellness outcomes through sustainable dietary changes.",
	conditionsTreated: "Nutrition specialists provide guidance for cholesterol management, diabetes nutrition, food intolerances, pregnancy nutrition, sports nutrition, weight management, and preventive wellness.",
	whenToConsult: "Consider a nutrition consultation if you want to improve eating habits, manage a health condition, lose weight, improve athletic performance, support a healthy pregnancy, or receive personalized nutrition guidance.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Personalized Nutrition Assessments",
			description: "Comprehensive evaluations of dietary habits, nutritional needs, and wellness goals."
		},
		{
			Icon: FiShield,
			title: "Medical Nutrition Therapy",
			description: "Evidence-based nutrition support for chronic conditions and disease management."
		},
		{
			Icon: FiTarget,
			title: "Meal Planning Guidance",
			description: "Customized nutrition strategies designed around individual health objectives."
		},
		{
			Icon: FiTrendingUp,
			title: "Weight Management Support",
			description: "Healthy approaches to weight loss, maintenance, and long-term success."
		},
		{
			Icon: FiSearch,
			title: "Preventive Nutrition Counseling",
			description: "Dietary recommendations focused on disease prevention and wellness promotion."
		},
		{
			Icon: FiHeart,
			title: "Lifestyle Nutrition Coaching",
			description: "Ongoing support for building healthier eating habits and sustainable lifestyle changes."
		}
	],
	benefits: [
		{
			Icon: FiHeart,
			title: "Improved Overall Health",
			description: "Support better wellness through balanced nutrition and healthy eating habits."
		},
		{
			Icon: FiShield,
			title: "Chronic Disease Management",
			description: "Use nutrition as a tool to manage and improve health conditions."
		},
		{
			Icon: FiZap,
			title: "Better Energy Levels",
			description: "Optimize nutrition to improve physical performance, focus, and daily productivity."
		},
		{
			Icon: FiTrendingUp,
			title: "Long-Term Wellness",
			description: "Develop sustainable dietary habits that support lifelong health goals."
		}
	],
	conditions: [
		{
			Icon: FiActivity,
			name: "Sports Nutrition",
			desc: "Nutrition plans for active lifestyles",
			path: "/weight-and-nutrition/nutrition-and-dietetics/sports-nutrition"
		},
		{
			Icon: FiHeart,
			name: "Pregnancy Nutrition",
			desc: "Healthy eating during pregnancy",
			path: "/weight-and-nutrition/nutrition-and-dietetics/pregnancy-nutrition"
		},
		{
			Icon: FiMoon,
			name: "Food-Intolerance Planning",
			desc: "Diet guidance for food sensitivities",
			path: "/weight-and-nutrition/nutrition-and-dietetics/food-intolerance-planning"
		},
		{
			Icon: FiTrendingUp,
			name: "Cholesterol-Lowering Diet",
			desc: "Heart-healthy meal planning",
			path: "/weight-and-nutrition/nutrition-and-dietetics/cholesterol-lowering-diet"
		},
		{
			Icon: FiShield,
			name: "Cholesterol-Lowering Diet",
			desc: "Heart-healthy meal planning",
			path: "/weight-and-nutrition/nutrition-and-dietetics/cholesterol-lowering-diet"
		},
		{
			Icon: FiActivity,
			name: "Diabetic Diet",
			desc: "Nutrition plans for diabetes management",
			path: "/weight-and-nutrition/nutrition-and-dietetics/diabetic-diet"
		}
	],
	faqs: [
		{
			question: "What is nutrition and dietetics?",
			answer: "Nutrition and dietetics is the healthcare specialty focused on food, nutrition, wellness, and disease prevention."
		},
		{
			question: "Who should see a nutrition specialist?",
			answer: "Anyone looking to improve health, manage a medical condition, achieve weight goals, or optimize nutrition can benefit."
		},
		{
			question: "What is medical nutrition therapy?",
			answer: "Medical nutrition therapy uses evidence-based dietary interventions to help manage health conditions."
		},
		{
			question: "Can nutrition help lower cholesterol?",
			answer: "Yes. Dietary changes can play an important role in supporting healthy cholesterol levels."
		},
		{
			question: "How does a diabetic diet help?",
			answer: "A diabetic diet helps support healthy blood sugar control and overall diabetes management."
		},
		{
			question: "What are food intolerances?",
			answer: "Food intolerances occur when certain foods cause digestive symptoms or discomfort without an allergic immune response."
		},
		{
			question: "Why is nutrition important during pregnancy?",
			answer: "Proper nutrition supports maternal health and healthy fetal development throughout pregnancy."
		},
		{
			question: "What is sports nutrition?",
			answer: "Sports nutrition focuses on fueling athletic performance, recovery, strength, and endurance."
		},
		{
			question: "Can nutrition support weight loss?",
			answer: "Yes. Personalized nutrition plans can help support healthy and sustainable weight management."
		},
		{
			question: "What happens during a nutrition consultation?",
			answer: "A specialist reviews your health history, eating habits, goals, and nutritional needs to create a personalized plan."
		},
		{
			question: "Can telehealth be used for nutrition appointments?",
			answer: "Yes. Many nutrition consultations can be conducted through secure virtual healthcare services."
		},
		{
			question: "How often should I meet with a nutrition specialist?",
			answer: "Frequency depends on your goals, health conditions, and recommended follow-up plan."
		},
		{
			question: "Can nutrition improve energy levels?",
			answer: "Balanced nutrition can help support energy production, focus, and physical performance."
		},
		{
			question: "What is preventive nutrition counseling?",
			answer: "Preventive nutrition focuses on reducing disease risk and promoting long-term wellness through healthy eating."
		},
		{
			question: "Can nutrition help support heart health?",
			answer: "Yes. Heart-healthy dietary strategies can support cardiovascular wellness and risk reduction."
		},
		{
			question: "Is nutrition counseling only for people with medical conditions?",
			answer: "No. Nutrition counseling can benefit anyone seeking healthier eating habits and wellness improvements."
		},
		{
			question: "How long does it take to see results from dietary changes?",
			answer: "Results vary depending on goals, consistency, health status, and individual circumstances."
		},
		{
			question: "How can I schedule a nutrition consultation?",
			answer: "You can book an appointment online and connect with a nutrition and dietetics specialist through virtual or in-person care options."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Registered Nutrition Specialists",
		description: "Receive guidance from experienced professionals trained in evidence-based nutrition care."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule consultations quickly and conveniently around your lifestyle."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect securely with nutrition experts from anywhere."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Receive assistance understanding healthcare coverage and nutrition-related services."
	},
	{
		Icon: FiHeart,
		title: "Personalized Care",
		description: "Benefit from customized nutrition plans tailored to your goals and health needs."
	},
	{
		Icon: FiGlobe,
		title: "Nationwide Provider Network",
		description: "Access trusted healthcare professionals and coordinated wellness support services."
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
function NutritionAndDietetics({ data = SPECIALTY_DATA }) {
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
								" specialists provide personalized nutrition support for a wide range of health and wellness goals."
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced nutrition specialists with advanced telemedicine technology to make expert nutrition care more accessible, convenient, and personalized." })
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
									"Ready to Improve Your ",
									/* @__PURE__ */ jsx("span", { children: data.name }),
									" Health?"
								]
							}),
							/* @__PURE__ */ jsx("p", {
								className: "sp-cta__sub",
								children: "Connect with a nutrition and dietetics specialist to receive personalized nutrition guidance, healthier eating strategies, and support for your wellness goals. Build a healthier future through evidence-based nutrition care."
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
export { NutritionAndDietetics as default };
