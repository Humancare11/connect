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
//#region src/pages/Specialty/ChronicCare&ExpertOpinion/Gastroenterology.jsx
var SPECIALTY_DATA = {
	slug: "gastroenterology",
	name: "Gastroenterology",
	categoryId: "chronic",
	tagline: "Expert Care for a Healthier Digestive System.",
	heroDescription: "Gastroenterology specialists diagnose, treat, and manage conditions affecting the digestive system, including the stomach, intestines, liver, pancreas, gallbladder, and esophagus. From abdominal pain and acid reflux to chronic digestive disorders and liver conditions, gastroenterologists provide personalized care to help patients achieve better digestive health and overall well-being.",
	heroImage: "/assets/gastroenterology-specialist-digestive-health-consultation-BiTSjZRF.webp",
	heroAlt: "Board-certified gastroenterologist providing digestive health evaluation and treatment for acid reflux, IBS, abdominal pain, and gastrointestinal disorders",
	overviewImage: "/assets/gastroenterologist-digestive-system-examination-gdA-acWV.webp",
	overviewAlt: "Gastroenterologist examining a patient for digestive disorders, liver disease, GERD, abdominal pain, and gastrointestinal health",
	overviewDescription: "Gastroenterology is a medical specialty focused on the prevention, diagnosis, and treatment of disorders affecting the digestive tract and related organs. Gastroenterologists evaluate symptoms such as abdominal pain, heartburn, bloating, constipation, diarrhea, and digestive discomfort to identify underlying causes and develop effective treatment plans.",
	overviewImportance: "Through advanced diagnostic evaluations, lifestyle guidance, medication management, and long-term monitoring, gastroenterology specialists help patients manage digestive conditions, improve symptom control, and maintain better gastrointestinal health.",
	conditionsTreated: "Gastroenterology specialists diagnose and manage digestive disorders including acid reflux, GERD, abdominal pain, bloating, constipation, irritable bowel syndrome, fatty liver disease, and other gastrointestinal conditions.",
	whenToConsult: "Schedule a visit with a gastroenterology specialist if you experience persistent abdominal pain, heartburn, bloating, constipation, digestive discomfort, changes in bowel habits, unexplained weight loss, or ongoing liver-related concerns.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Digestive Health Evaluations",
			description: "Comprehensive assessments to identify the causes of digestive symptoms and gastrointestinal disorders."
		},
		{
			Icon: FiThermometer,
			title: "GERD & Acid Reflux Management",
			description: "Personalized treatment plans to reduce heartburn, acid reflux symptoms, and esophageal irritation."
		},
		{
			Icon: MdOutlineVaccines,
			title: "IBS & Functional Digestive Care",
			description: "Diagnosis and management of irritable bowel syndrome and chronic digestive symptoms."
		},
		{
			Icon: FiDroplet,
			title: "Liver Disease Monitoring",
			description: "Evaluation and treatment of fatty liver disease and other liver-related health concerns."
		},
		{
			Icon: MdOutlineSpa,
			title: "Bowel Health Management",
			description: "Care for constipation, diarrhea, and changes in bowel habits affecting digestive wellness."
		},
		{
			Icon: FiUsers,
			title: "Preventive Digestive Care",
			description: "Lifestyle guidance, nutritional counseling, and ongoing monitoring to support long-term gastrointestinal health."
		}
	],
	benefits: [
		{
			Icon: FiSearch,
			title: "Early Detection of Digestive Disorder",
			description: "Identifies gastrointestinal conditions before they progress into more serious health complications."
		},
		{
			Icon: FiTrendingUp,
			title: "Improved Digestive Comfort",
			description: "Helps reduce symptoms such as abdominal pain, bloating, heartburn, and bowel irregularities."
		},
		{
			Icon: FiShield,
			title: "Better Nutritional Health",
			description: "Supports healthy digestion and nutrient absorption through personalized treatment strategies."
		},
		{
			Icon: FiHeart,
			title: "Long-Term Gastrointestinal Wellness",
			description: "Provides ongoing management to improve digestive function and overall quality of life."
		}
	],
	conditions: [
		{
			Icon: GiHeartOrgan,
			name: "Acid reflux / GERD",
			desc: "Evaluation for irregular heart sensations.",
			path: "/chronic-care/gastroenterology/acid-reflux-gerd"
		},
		{
			Icon: FiHeart,
			name: "Irritable Bowel Syndrome",
			desc: "Support for healthy infant feeding",
			path: "/chronic-care/gastroenterology/irritable-bowel-syndrome"
		},
		{
			Icon: FiZap,
			name: "Constipation",
			desc: "Difficulty passing regular stools",
			path: "/chronic-care/gastroenterology/constipation"
		},
		{
			Icon: MdOutlineBloodtype,
			name: "Abdominal pain",
			desc: "Fever and illness in children",
			path: "/chronic-care/gastroenterology/abdominal-pain"
		},
		{
			Icon: FiTrendingUp,
			name: "Bloating",
			desc: "Red, itchy, irritated skin in kids",
			path: "/chronic-care/gastroenterology/bloating"
		},
		{
			Icon: FiTarget,
			name: "Fatty liver follow-up",
			desc: "Red, itchy, irritated skin in kids",
			path: "/chronic-care/gastroenterology/fatty-liver"
		}
	],
	faqs: [
		{
			question: "What is gastroenterology?",
			answer: "Gastroenterology is the medical specialty focused on diagnosing and treating disorders of the digestive system, including the stomach, intestines, liver, pancreas, gallbladder, and esophagus."
		},
		{
			question: "What conditions do gastroenterologists treat?",
			answer: "Gastroenterologists treat acid reflux, GERD, abdominal pain, constipation, bloating, IBS, liver disease, digestive disorders, and gastrointestinal symptoms."
		},
		{
			question: "When should I see a gastroenterologist?",
			answer: "You should seek gastroenterology care for persistent digestive symptoms, abdominal pain, chronic heartburn, constipation, diarrhea, or unexplained digestive issues."
		},
		{
			question: "What is GERD?",
			answer: "GERD, or gastroesophageal reflux disease, is a condition where stomach acid repeatedly flows back into the esophagus, causing heartburn and irritation."
		},
		{
			question: "What causes bloating?",
			answer: "Bloating can result from gas buildup, digestive disorders, food intolerances, constipation, or gastrointestinal conditions."
		},
		{
			question: "Can a gastroenterologist help with constipation?",
			answer: "Yes. Gastroenterologists diagnose underlying causes of constipation and recommend treatments to improve bowel function."
		},
		{
			question: "What is IBS?",
			answer: "Irritable Bowel Syndrome (IBS) is a common digestive disorder that causes abdominal pain, bloating, diarrhea, constipation, or a combination of symptoms."
		},
		{
			question: "What causes abdominal pain?",
			answer: "Abdominal pain can result from digestive disorders, infections, food sensitivities, inflammation, or gastrointestinal diseases."
		},
		{
			question: "What is fatty liver disease?",
			answer: "Fatty liver disease occurs when excess fat accumulates in the liver and may lead to inflammation or liver damage if left untreated."
		},
		{
			question: "Can digestive problems affect overall health?",
			answer: "Yes. Digestive disorders can impact nutrition, energy levels, weight management, and overall well-being."
		},
		{
			question: "What tests do gastroenterologists use?",
			answer: "Diagnostic testing may include laboratory studies, imaging, stool testing, endoscopy, colonoscopy, and digestive health evaluations."
		},
		{
			question: "Can stress affect digestive health?",
			answer: "Yes. Stress can contribute to digestive symptoms such as bloating, abdominal discomfort, IBS symptoms, and acid reflux."
		},
		{
			question: "Are telehealth gastroenterology appointments available?",
			answer: "Yes. Many digestive health consultations, follow-up visits, and treatment discussions can be conducted through secure telehealth services."
		},
		{
			question: "Can acid reflux be treated without surgery?",
			answer: "Many cases of acid reflux and GERD can be managed through lifestyle modifications, medications, and dietary adjustments."
		},
		{
			question: "What foods commonly trigger digestive symptoms?",
			answer: "Common triggers include spicy foods, fatty foods, caffeine, alcohol, carbonated beverages, and foods that are difficult to digest."
		},
		{
			question: "How can I improve my digestive health?",
			answer: "Eating a balanced diet, staying hydrated, exercising regularly, managing stress, and following medical recommendations can support digestive wellness."
		},
		{
			question: "When should bloating become a concern?",
			answer: "Persistent, severe, or unexplained bloating should be evaluated by a healthcare provider to identify potential underlying conditions."
		},
		{
			question: "How can I schedule an appointment with a gastroenterology specialist?",
			answer: "You can schedule an appointment online, through telehealth services, or by contacting the healthcare team for assistance."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Board-Certified Specialists",
		description: "Receive care from experienced digestive health specialists committed to evidence-based treatment."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule consultations quickly for digestive symptoms, follow-up visits, and gastrointestinal concerns."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect securely with gastroenterology specialists through convenient virtual consultations."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Receive guidance regarding healthcare coverage, authorizations, and billing-related questions."
	},
	{
		Icon: FiHeart,
		title: "Personalized Care",
		description: "Benefit from individualized treatment plans designed around your symptoms, diagnosis, and health goals."
	},
	{
		Icon: FiGlobe,
		title: "Global Provider Network",
		description: "Access a broad network of digestive health specialists and coordinated healthcare services."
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
function Gastroenterology({ data = SPECIALTY_DATA }) {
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
								" specialists are experienced in diagnosing and treating a wide range of conditions across all age groups."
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced gastroenterology specialists with advanced technology to make digestive healthcare more accessible, convenient, and personalized." })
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
								children: "Get expert digestive healthcare with convenient appointments, personalized treatment plans, and ongoing support. Schedule an in-person or virtual visit with a gastroenterology specialist today."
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
export { Gastroenterology as default };
