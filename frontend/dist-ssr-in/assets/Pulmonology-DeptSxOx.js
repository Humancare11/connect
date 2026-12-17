import { o as FAQ, u as SEO } from "../entry-server.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCalendar, FiCheckCircle, FiDroplet, FiGlobe, FiHeart, FiMonitor, FiSearch, FiShield, FiTarget, FiThermometer, FiTrendingUp, FiUsers, FiZap } from "react-icons/fi";
import { MdOutlineBloodtype, MdOutlineSpa, MdOutlineVaccines } from "react-icons/md";
import { GiHeartOrgan } from "react-icons/gi";
//#endregion
//#region src/pages/Specialty/ChronicCare&ExpertOpinion/Pulmonology.jsx
var SPECIALTY_DATA = {
	slug: "pulmonology",
	name: "Pulmonology",
	categoryId: "chronic",
	tagline: "Helping You Breathe Easier with Expert Respiratory Care.",
	heroDescription: "Pulmonology specialists diagnose and treat conditions affecting the lungs, airways, and respiratory system. From asthma and chronic cough to COPD, sleep apnea, and post-COVID respiratory concerns, pulmonologists provide comprehensive care designed to improve breathing, lung function, and overall quality of life.",
	heroImage: "/assets/pulmonology-specialist-lung-respiratory-care-DAy_6HNq.webp",
	heroAlt: "Board-certified pulmonology specialist providing expert diagnosis and treatment for asthma, COPD, lung disease, sleep apnea, and respiratory disorders.",
	overviewImage: "/assets/pulmonology-lung-health-consultation-uh0glcd0.webp",
	overviewAlt: "Pulmonology specialist consulting with a patient about lung health, breathing problems, asthma, COPD, sleep apnea, and respiratory disease treatment.",
	overviewDescription: "Pulmonology is a medical specialty focused on the prevention, diagnosis, and treatment of diseases affecting the lungs and respiratory system. Pulmonologists evaluate breathing difficulties, chronic respiratory symptoms, sleep-related breathing disorders, and complex lung conditions to help patients achieve better respiratory health.",
	overviewImportance: "Through advanced assessments, personalized treatment plans, medication management, and ongoing monitoring, pulmonology specialists help patients manage chronic lung diseases, improve breathing capacity, and reduce the impact of respiratory symptoms on daily life.",
	conditionsTreated: "Pulmonology specialists diagnose and manage asthma, COPD, chronic cough, sleep apnea, shortness of breath, post-COVID respiratory symptoms, and other lung-related conditions.",
	whenToConsult: "Schedule a visit with a pulmonology specialist if you experience persistent cough, wheezing, shortness of breath, breathing difficulties, sleep-related breathing issues, recurrent respiratory infections, or ongoing lung health concerns.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Respiratory Health Evaluations",
			description: "Comprehensive assessments to identify lung conditions, breathing disorders, and respiratory symptoms."
		},
		{
			Icon: FiThermometer,
			title: "Asthma Management",
			description: "Personalized treatment plans to control asthma symptoms, reduce flare-ups, and improve lung function."
		},
		{
			Icon: MdOutlineVaccines,
			title: "COPD Care & Monitoring",
			description: "Ongoing management of chronic obstructive pulmonary disease to support respiratory health and quality of life."
		},
		{
			Icon: FiDroplet,
			title: "Sleep Breathing Disorder Care",
			description: "Evaluation and treatment of sleep apnea and other conditions affecting breathing during sleep."
		},
		{
			Icon: MdOutlineSpa,
			title: "Chronic Cough & Breathing Symptom Management",
			description: "Diagnosis and treatment of persistent cough, wheezing, and respiratory discomfort."
		},
		{
			Icon: FiUsers,
			title: "Post-COVID Respiratory Recovery",
			description: "Specialized support for lingering respiratory symptoms following COVID-19 infection."
		}
	],
	benefits: [
		{
			Icon: FiSearch,
			title: "Improved Breathing Function",
			description: "Helps patients breathe more comfortably and manage respiratory symptoms effectively."
		},
		{
			Icon: FiTrendingUp,
			title: "Early Detection of Lung Conditions",
			description: "Identifies respiratory diseases before they progress into more serious health complications."
		},
		{
			Icon: FiShield,
			title: "Better Sleep & Energy Levels",
			description: "Treating sleep-related breathing disorders can improve sleep quality and daytime functioning."
		},
		{
			Icon: FiHeart,
			title: "Long-Term Respiratory Wellness",
			description: "Supports healthy lung function and ongoing management of chronic respiratory conditions."
		}
	],
	conditions: [
		{
			Icon: GiHeartOrgan,
			name: "Asthma",
			desc: "Support for healthy infant feeding",
			path: "/chronic-care/pulmonology/asthma"
		},
		{
			Icon: FiHeart,
			name: "COPD",
			desc: "Cold and flu symptoms in children",
			path: "/chronic-care/pulmonology/copd"
		},
		{
			Icon: FiZap,
			name: "Persistent cough",
			desc: "Fever and illness in children",
			path: "/chronic-care/pulmonology/persistent-cough"
		},
		{
			Icon: MdOutlineBloodtype,
			name: "Shortness of breath",
			desc: "Red, itchy, irritated skin in kids",
			path: "/chronic-care/pulmonology/shortness-of-breath"
		},
		{
			Icon: FiTrendingUp,
			name: "Sleep apnea screening",
			desc: "Red, itchy, irritated skin in kids",
			path: "/chronic-care/pulmonology/sleep-apnea-screening"
		},
		{
			Icon: FiTarget,
			name: "Post-COVID concerns",
			path: "/chronic-care/pulmonology/post-covid-concerns"
		}
	],
	faqs: [
		{
			question: "What is pulmonology?",
			answer: "Pulmonology is the medical specialty focused on diagnosing and treating conditions affecting the lungs, airways, and respiratory system."
		},
		{
			question: "What conditions do pulmonologists treat?",
			answer: "Pulmonologists treat asthma, COPD, chronic cough, sleep apnea, respiratory infections, lung diseases, and breathing disorders."
		},
		{
			question: "When should I see a pulmonologist?",
			answer: "You should see a pulmonologist if you experience persistent cough, shortness of breath, wheezing, sleep-related breathing issues, or ongoing respiratory symptoms."
		},
		{
			question: "What is asthma?",
			answer: "Asthma is a chronic respiratory condition that causes airway inflammation, wheezing, chest tightness, coughing, and breathing difficulties."
		},
		{
			question: "What is COPD?",
			answer: "COPD is a progressive lung disease that causes airflow obstruction, chronic cough, mucus production, and breathing difficulties."
		},
		{
			question: "What causes shortness of breath?",
			answer: "Shortness of breath can result from asthma, COPD, lung disease, heart conditions, infections, or other medical issues."
		},
		{
			question: "When should a chronic cough be evaluated?",
			answer: "A cough lasting more than several weeks or recurring frequently should be evaluated by a healthcare provider."
		},
		{
			question: "What is sleep apnea?",
			answer: "Sleep apnea is a sleep disorder characterized by repeated pauses in breathing during sleep, often causing poor sleep quality and fatigue."
		},
		{
			question: "Can pulmonologists help with post-COVID symptoms?",
			answer: "Yes. Pulmonologists evaluate and manage lingering respiratory symptoms, breathing difficulties, and lung health concerns after COVID-19."
		},
		{
			question: "What tests do pulmonologists use?",
			answer: "Common evaluations may include pulmonary function tests, imaging studies, sleep studies, laboratory testing, and respiratory assessments."
		},
		{
			question: "Can asthma be controlled?",
			answer: "Yes. Most people with asthma can effectively manage symptoms through medications, trigger avoidance, and ongoing monitoring."
		},
		{
			question: "Is COPD curable?",
			answer: "COPD cannot be cured, but proper treatment can help control symptoms and improve quality of life."
		},
		{
			question: "What causes wheezing?",
			answer: "Wheezing is often caused by narrowed airways due to asthma, allergies, infections, COPD, or other respiratory conditions."
		},
		{
			question: "Can respiratory conditions affect sleep?",
			answer: "Yes. Conditions such as sleep apnea, asthma, and chronic breathing problems can significantly impact sleep quality."
		},
		{
			question: "Are telehealth pulmonology appointments available?",
			answer: "Yes. Many respiratory consultations, follow-up visits, medication reviews, and treatment discussions can be conducted virtually."
		},
		{
			question: "How can I improve my lung health?",
			answer: "Avoid smoking, stay physically active, follow treatment recommendations, manage allergies, and seek regular medical care."
		},
		{
			question: "What are common warning signs of lung disease?",
			answer: "Persistent cough, shortness of breath, wheezing, chest tightness, recurring infections, and reduced exercise tolerance should be evaluated."
		},
		{
			question: "How can I schedule an appointment with a pulmonology specialist?",
			answer: "You can schedule an appointment online, through telehealth services, or by contacting the healthcare team for assistance."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Board-Certified Specialists",
		description: "Receive care from experienced neurologists dedicated to diagnosing and managing neurological conditions."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule neurological consultations quickly with convenient appointment availability."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect securely with neurology specialists through virtual consultations and follow-up appointments."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Receive assistance understanding healthcare coverage, authorizations, and billing-related questions."
	},
	{
		Icon: FiHeart,
		title: "Personalized Care",
		description: "Benefit from individualized neurological treatment plans based on your symptoms and health goals."
	},
	{
		Icon: FiGlobe,
		title: "Global Provider Network",
		description: "Access a broad network of neurology specialists and coordinated healthcare services."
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
function Pulmonology({ data = SPECIALTY_DATA }) {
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
								" specialists diagnose and manage a wide range of respiratory conditions affecting the lungs, airways, and breathing function."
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced neurology specialists with advanced technology to make neurological care more accessible, convenient, and personalized." })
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
								children: "Take control of your respiratory health with expert pulmonology care, personalized treatment plans, and convenient appointment options. Schedule an in-person or virtual visit with a pulmonology specialist today."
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
export { Pulmonology as default };
