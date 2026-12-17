import { o as FAQ, u as SEO } from "../entry-server.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCalendar, FiCheckCircle, FiDroplet, FiGlobe, FiHeart, FiMonitor, FiShield, FiThermometer, FiTrendingUp, FiUsers, FiZap } from "react-icons/fi";
import { MdOutlineSpa } from "react-icons/md";
import "react-icons/gi";
//#endregion
//#region src/pages/Specialty/ChronicCare&ExpertOpinion/Endocrinology.jsx
var SPECIALTY_DATA = {
	slug: "endocrinology",
	name: "Endocrinology",
	categoryId: "chronic",
	tagline: "Expert Care for Hormonal Health and Metabolic Wellness.",
	heroDescription: "Endocrinology specialists diagnose and treat conditions related to hormones, glands, metabolism, and the endocrine system. From managing diabetes and thyroid disorders to treating hormone imbalances and bone health concerns, endocrinologists help patients achieve better health through personalized, evidence-based care.",
	heroImage: "/assets/endocrinology-specialist-hormone-metabolic-care-c6lHER5m.webp",
	heroAlt: "Board-certified endocrinologist consulting with a patient about hormone disorders, diabetes, thyroid health, and metabolic care",
	overviewImage: "/assets/board-certified-endocrinologist-hormone-health-consultation-7p0PiybY.webp",
	overviewAlt: "Board-certified endocrinologist reviewing hormone test results and providing personalized endocrine care consultation",
	overviewDescription: "Endocrinology is a medical specialty focused on the endocrine system, which includes glands that produce hormones regulating metabolism, growth, reproduction, energy levels, and many other essential bodily functions. When hormone levels become imbalanced, they can affect multiple aspects of health and overall well-being.",
	overviewImportance: "Endocrinologists specialize in diagnosing, treating, and managing hormonal and metabolic disorders through advanced testing, lifestyle guidance, medication management, and ongoing monitoring. Their goal is to restore hormonal balance, improve symptoms, prevent complications, and support long-term health outcomes.",
	conditionsTreated: "Endocrinology specialists diagnose and manage hormone imbalances, thyroid disorders, diabetes, osteoporosis, metabolic conditions, and other disorders affecting the endocrine system.",
	whenToConsult: "Schedule a visit with an endocrinology specialist if you experience unexplained weight changes, fatigue, hormone-related symptoms, blood sugar concerns, thyroid issues, bone health problems, or have been diagnosed with an endocrine disorder requiring specialized care.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Hormone Evaluation & Management",
			description: "Comprehensive assessment and treatment of hormone imbalances affecting energy, metabolism, mood, growth, and reproductive health."
		},
		{
			Icon: FiDroplet,
			title: "Diabetes Care & Monitoring",
			description: "Personalized treatment plans for Type 1 and Type 2 diabetes, including blood sugar management and long-term health monitoring."
		},
		{
			Icon: FiThermometer,
			title: "Thyroid Disorder Treatment",
			description: "Diagnosis and management of hypothyroidism, hyperthyroidism, thyroid nodules, and other thyroid-related conditions."
		},
		{
			Icon: MdOutlineSpa,
			title: "Osteoporosis & Bone Health Care",
			description: "Evaluation and treatment strategies to strengthen bones, improve bone density, and reduce fracture risk."
		},
		{
			Icon: FiActivity,
			title: "Metabolic Health Management",
			description: "Support for metabolism-related disorders, weight concerns, insulin resistance, and endocrine-related health conditions."
		},
		{
			Icon: FiUsers,
			title: "Preventive Endocrine Care",
			description: "Routine monitoring, risk assessments, and long-term management plans to help prevent complications from endocrine disorders."
		}
	],
	benefits: [
		{
			Icon: FiActivity,
			title: "Restored Hormonal Balance",
			description: "Helps regulate hormone levels to improve overall health, energy, mood, and quality of life."
		},
		{
			Icon: FiHeart,
			title: "Better Disease Management",
			description: "Provides specialized care for chronic endocrine conditions such as diabetes and thyroid disorders."
		},
		{
			Icon: FiShield,
			title: "Prevention of Long-Term Complications",
			description: "Early diagnosis and ongoing monitoring help reduce the risk of serious health complications."
		},
		{
			Icon: FiTrendingUp,
			title: "Improved Metabolic Health",
			description: "Supports healthy metabolism, blood sugar control, bone strength, and long-term wellness."
		}
	],
	conditions: [
		{
			Icon: FiActivity,
			name: "Thyroid disorders",
			desc: "Cold and flu symptoms in children",
			path: "/chronic-care/endocrinology/thyroid-disorders"
		},
		{
			Icon: FiTrendingUp,
			name: "Diabetes Type 2",
			desc: "Fever and illness in children",
			path: "/chronic-care/endocrinology/type-2-diabetes"
		},
		{
			Icon: FiThermometer,
			name: "Hormone imbalance",
			desc: "Red, itchy, irritated skin in kids",
			path: "/chronic-care/endocrinology/hormone-imbalance"
		},
		{
			Icon: FiDroplet,
			name: "Osteoporosis",
			desc: "Red, itchy, irritated skin in kids",
			path: "/chronic-care/endocrinology/osteoporosis"
		}
	],
	faqs: [
		{
			question: "What is endocrinology?",
			answer: "Endocrinology is the medical specialty focused on diagnosing and treating hormone-related and metabolic disorders affecting the endocrine system."
		},
		{
			question: "What does an endocrinologist treat?",
			answer: "Endocrinologists treat diabetes, thyroid disorders, hormone imbalances, osteoporosis, adrenal disorders, PCOS, and other endocrine conditions."
		},
		{
			question: "When should I see an endocrinologist?",
			answer: "You should consider seeing an endocrinologist for hormone imbalances, diabetes, thyroid issues, unexplained weight changes, or metabolic disorders."
		},
		{
			question: "What are common symptoms of hormone imbalance?",
			answer: "Symptoms may include fatigue, weight changes, mood fluctuations, irregular periods, low energy, and changes in metabolism."
		},
		{
			question: "What causes hormone imbalances?",
			answer: "Hormone imbalances can result from endocrine disorders, aging, stress, medical conditions, medications, or gland dysfunction."
		},
		{
			question: "Can endocrinologists help manage diabetes?",
			answer: "Yes. Endocrinologists specialize in diabetes management, including blood sugar monitoring, medication adjustments, and complication prevention."
		},
		{
			question: "What are thyroid disorders?",
			answer: "Thyroid disorders are conditions that affect thyroid hormone production, including hypothyroidism, hyperthyroidism, and thyroid nodules."
		},
		{
			question: "What is osteoporosis?",
			answer: "Osteoporosis is a condition that weakens bones, making them more likely to fracture or break."
		},
		{
			question: "Can endocrinologists help with weight management?",
			answer: "Yes. Endocrinologists evaluate hormonal and metabolic factors that may contribute to weight gain or difficulty losing weight."
		},
		{
			question: "What is insulin resistance?",
			answer: "Insulin resistance occurs when the body's cells do not respond effectively to insulin, increasing the risk of Type 2 diabetes."
		},
		{
			question: "What tests do endocrinologists perform?",
			answer: "Common tests include hormone panels, blood glucose testing, thyroid function tests, bone density scans, and metabolic evaluations."
		},
		{
			question: "Is PCOS treated by an endocrinologist?",
			answer: "Yes. Endocrinologists often diagnose and manage PCOS, including hormone regulation and metabolic health concerns."
		},
		{
			question: "Can hormone imbalances affect mental health?",
			answer: "Yes. Hormonal changes can influence mood, anxiety levels, energy, sleep, and emotional well-being."
		},
		{
			question: "Are telehealth endocrinology appointments available?",
			answer: "Yes. Many consultations, follow-ups, medication reviews, and treatment discussions can be conducted through secure telehealth visits."
		},
		{
			question: "How often should endocrine conditions be monitored?",
			answer: "Monitoring frequency depends on the condition, treatment plan, and individual health needs."
		},
		{
			question: "Can endocrine disorders be cured?",
			answer: "Some endocrine conditions can be resolved, while others require ongoing management and long-term monitoring."
		},
		{
			question: "What lifestyle changes support endocrine health?",
			answer: "A healthy diet, regular exercise, adequate sleep, stress management, and following treatment recommendations help support endocrine function."
		},
		{
			question: "How can I schedule an appointment with an endocrinology specialist?",
			answer: "You can schedule an appointment online, through telehealth services, or by contacting the healthcare team for assistance."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Board-Certified Specialists",
		description: "Receive care from experienced endocrinology providers who deliver evidence-based treatment and long-term disease management."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule consultations quickly with convenient availability for both routine and urgent endocrine concerns."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect securely with endocrinology specialists through virtual visits for consultations, follow-ups, and treatment monitoring."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Receive guidance regarding insurance coverage, authorizations, and billing-related questions."
	},
	{
		Icon: FiHeart,
		title: "Personalized Care",
		description: "Benefit from individualized treatment plans tailored to your symptoms, diagnosis, health goals, and lifestyle."
	},
	{
		Icon: FiGlobe,
		title: "Global Provider Network",
		description: "Access a broad network of specialists and coordinated endocrine care services wherever you need support."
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
function SpecialtyPage({ data = SPECIALTY_DATA }) {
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
									children: "Chronic Care"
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
								" specialists diagnose and manage a wide range of hormonal, metabolic, and endocrine disorders through personalized treatment and ongoing care."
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced endocrinology specialists with advanced technology to make quality hormone and metabolic healthcare accessible, convenient, and personalized." })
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
								children: "Take control of your hormonal and metabolic health with expert endocrinology care, personalized treatment plans, and convenient appointment options. Schedule an in-person or virtual visit with an endocrinology specialist today."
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
export { SpecialtyPage as default };
