import { o as FAQ, u as SEO } from "../entry-server.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCalendar, FiCheckCircle, FiGlobe, FiHeart, FiMonitor, FiMoon, FiSearch, FiShield, FiTrendingUp, FiUsers, FiZap } from "react-icons/fi";
import "react-icons/md";
import "react-icons/gi";
//#endregion
//#region src/pages/Specialty/WeightAndNutrition/LifestyleMedicine.jsx
var SPECIALTY_DATA = {
	slug: "lifestyle-medicine",
	name: "Lifestyle Medicine",
	categoryId: "weight",
	tagline: "Build Healthier Habits for a Better Life.",
	heroDescription: "Lifestyle Medicine focuses on preventing, managing, and improving health through sustainable lifestyle changes. By addressing nutrition, physical activity, sleep quality, stress management, and healthy daily habits, lifestyle medicine helps individuals achieve long-term wellness and reduce the risk of chronic disease. Whether your goal is weight management, increased energy, better sleep, improved fitness, or overall health optimization, lifestyle medicine provides personalized guidance designed around your unique needs and goals.",
	heroImage: "/assets/lifestyle-medicine-specialist-consultation-BFQ8q3lo.webp",
	heroAlt: "Lifestyle medicine specialist providing personalized nutrition, exercise, sleep, and preventive wellness care",
	overviewImage: "/assets/lifestyle-medicine-wellness-consultation-DSkTsBVf.webp",
	overviewAlt: "Lifestyle medicine specialist discussing healthy habits, nutrition, exercise, and wellness planning with a patient",
	overviewDescription: "Lifestyle Medicine is a medical specialty that uses evidence-based lifestyle interventions to prevent, manage, and sometimes reverse chronic health conditions. Rather than focusing only on symptoms, lifestyle medicine addresses the root causes of many health concerns through healthier daily choices and sustainable behavior changes.",
	overviewImportance: "This specialty emphasizes nutrition, exercise, sleep, stress reduction, and healthy habits to improve overall well-being, physical health, mental wellness, and quality of life.",
	conditionsTreated: "Lifestyle medicine specialists help individuals improve nutrition, physical activity, sleep habits, stress management, weight concerns, and overall wellness while supporting chronic disease prevention and long-term health goals.",
	whenToConsult: "Consider a lifestyle medicine consultation if you want to improve your overall health, develop healthier habits, lose weight, increase energy, sleep better, prevent chronic disease, or create a personalized wellness plan.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Diet & Exercise Planning",
			description: "Personalized nutrition and physical activity plans designed around your health goals and lifestyle."
		},
		{
			Icon: FiTrendingUp,
			title: "Healthy Habit Coaching",
			description: "Support for creating sustainable routines that promote long-term wellness and behavior change."
		},
		{
			Icon: FiMoon,
			title: "Sleep Improvement Guidance",
			description: "Evidence-based strategies to improve sleep quality, recovery, and overall health."
		},
		{
			Icon: FiShield,
			title: "Preventive Health Planning",
			description: "Wellness-focused care designed to reduce future health risks and improve longevity."
		},
		{
			Icon: FiHeart,
			title: "Weight Management Support",
			description: "Personalized approaches to healthy weight loss, maintenance, and metabolic wellness."
		},
		{
			Icon: FiUsers,
			title: "Lifestyle Optimization Programs",
			description: "Comprehensive wellness strategies focused on physical, mental, and emotional health."
		}
	],
	benefits: [
		{
			Icon: FiHeart,
			title: "Better Long-Term Health",
			description: "Reduce risk factors associated with chronic conditions through healthier daily habits."
		},
		{
			Icon: FiTrendingUp,
			title: "Increased Energy",
			description: "Improve physical performance, focus, and daily productivity through lifestyle improvements."
		},
		{
			Icon: FiShield,
			title: "Disease Prevention",
			description: "Support healthier outcomes through nutrition, movement, sleep, and preventive care."
		},
		{
			Icon: FiSearch,
			title: "Improved Quality of Life",
			description: "Enhance physical, mental, and emotional well-being through sustainable lifestyle changes."
		}
	],
	conditions: [
		{
			Icon: FiActivity,
			name: "Healthy-Habit Coaching",
			desc: "Lifestyle guidance for healthier living",
			path: "/weight-and-nutrition/lifestyle-medicine/healthy-habit-coaching"
		},
		{
			Icon: FiHeart,
			name: "Diet & Exercise Planning",
			desc: "Personalized nutrition and fitness plans",
			path: "/weight-and-nutrition/lifestyle-medicine/diet-and-exercise-planning"
		},
		{
			Icon: FiMoon,
			name: "Sleep Hygiene",
			desc: "Guidance for better sleep habits",
			path: "/weight-and-nutrition/lifestyle-medicine/sleep-hygiene"
		}
	],
	faqs: [
		{
			question: "What is lifestyle medicine?",
			answer: "Lifestyle medicine is a healthcare specialty focused on improving health through nutrition, exercise, sleep, stress management, and healthy habits."
		},
		{
			question: "How is lifestyle medicine different from traditional healthcare?",
			answer: "Lifestyle medicine focuses on addressing the root causes of health concerns through sustainable lifestyle changes alongside medical care when appropriate."
		},
		{
			question: "Who can benefit from lifestyle medicine?",
			answer: "Anyone interested in improving wellness, preventing disease, managing chronic conditions, or building healthier habits can benefit."
		},
		{
			question: "What is healthy habit coaching?",
			answer: "Healthy habit coaching helps individuals create sustainable routines that support long-term health and wellness goals."
		},
		{
			question: "Can lifestyle medicine help with weight management?",
			answer: "Yes. Lifestyle medicine often includes personalized nutrition, activity, and behavior-change strategies for healthy weight management."
		},
		{
			question: "What is sleep hygiene?",
			answer: "Sleep hygiene refers to healthy sleep habits and practices that improve sleep quality and overall health."
		},
		{
			question: "Can lifestyle medicine help prevent chronic diseases?",
			answer: "Yes. Lifestyle interventions can reduce risk factors associated with many chronic health conditions."
		},
		{
			question: "What happens during a lifestyle medicine consultation?",
			answer: "Providers review your health history, goals, habits, and lifestyle factors to create a personalized wellness plan."
		},
		{
			question: "Can lifestyle medicine improve energy levels?",
			answer: "Healthy nutrition, exercise, sleep, and stress management often contribute to improved energy and daily performance."
		},
		{
			question: "Is lifestyle medicine only for people with medical conditions?",
			answer: "No. Many people use lifestyle medicine to improve wellness and maintain good health."
		},
		{
			question: "Can nutrition changes improve overall health?",
			answer: "Yes. Nutrition plays a major role in supporting physical health, mental wellness, and disease prevention."
		},
		{
			question: "How important is exercise for long-term health?",
			answer: "Regular physical activity supports cardiovascular health, strength, mobility, mental wellness, and longevity."
		},
		{
			question: "Can telehealth be used for lifestyle medicine consultations?",
			answer: "Yes. Many lifestyle medicine appointments can be conducted through secure virtual healthcare services."
		},
		{
			question: "What is preventive lifestyle care?",
			answer: "Preventive lifestyle care focuses on reducing health risks and promoting long-term wellness before health problems develop."
		},
		{
			question: "How long does it take to see results from lifestyle changes?",
			answer: "Results vary depending on goals, consistency, health status, and individual circumstances."
		},
		{
			question: "Can lifestyle medicine support healthy aging?",
			answer: "Yes. Healthy lifestyle habits play an important role in maintaining vitality and quality of life as people age."
		},
		{
			question: "Is lifestyle medicine evidence-based?",
			answer: "Yes. Lifestyle medicine is based on scientific research supporting nutrition, physical activity, sleep, stress management, and behavior change."
		},
		{
			question: "How can I schedule a lifestyle medicine consultation?",
			answer: "You can book an appointment online and connect with a lifestyle medicine specialist through virtual or in-person care options."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Board-Certified Specialists",
		description: "Receive guidance from experienced providers focused on evidence-based lifestyle interventions."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule consultations quickly and conveniently around your busy schedule."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Access personalized wellness support securely from anywhere."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Receive assistance understanding healthcare coverage and wellness-related services."
	},
	{
		Icon: FiHeart,
		title: "Personalized Care",
		description: "Benefit from customized lifestyle recommendations designed around your goals and health history."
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
function LifestyleMedicine({ data = SPECIALTY_DATA }) {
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
								" specialists help patients improve overall wellness through healthy habits, preventive care, and personalized lifestyle interventions."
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced healthcare professionals with advanced telemedicine technology to help patients build healthier lifestyles and achieve lasting wellness." })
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
								children: "Take the first step toward a healthier future with personalized lifestyle medicine support. Connect with a specialist to improve nutrition, fitness, sleep, wellness habits, and long-term health outcomes."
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
export { LifestyleMedicine as default };
