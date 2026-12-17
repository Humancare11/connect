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
import { GiHeartOrgan, GiLungs } from "react-icons/gi";
//#endregion
//#region src/pages/Specialty/ChronicCare&ExpertOpinion/Neurology.jsx
var SPECIALTY_DATA = {
	slug: "neurology",
	name: "Neurology",
	categoryId: "chronic",
	tagline: "Expert Care for Brain, Nerve, and Neurological Health.",
	heroDescription: "Neurology specialists diagnose and treat conditions affecting the brain, spinal cord, nerves, and nervous system. From migraines and dizziness to memory concerns, seizures, and nerve disorders, neurologists provide comprehensive care to help patients improve neurological function, manage symptoms, and maintain a better quality of life.",
	heroImage: "/assets/neurology-specialist-brain-nerve-care-DFA22NPy.webp",
	heroAlt: "Board-certified neurology specialist providing expert diagnosis and treatment for brain, spinal cord, nerve, migraine, seizure, and neurological disorders.",
	overviewImage: "/assets/neurology-consultation-brain-health-specialist-DF7ps7o6.webp",
	overviewAlt: "Neurology specialist consulting with a patient about brain health, migraines, memory concerns, nerve disorders, and neurological treatment.",
	overviewDescription: "Neurology is a medical specialty focused on diagnosing, treating, and managing disorders that affect the nervous system. Neurologists evaluate symptoms related to the brain, spinal cord, peripheral nerves, and muscles, helping patients understand the underlying causes of neurological conditions and receive appropriate treatment.",
	overviewImportance: "Through advanced neurological evaluations, personalized treatment plans, symptom management, and ongoing monitoring, neurology specialists help patients address both acute and chronic neurological disorders while supporting long-term brain and nerve health.",
	conditionsTreated: "Neurology specialists diagnose and manage migraines, dizziness, memory concerns, seizures, tremors, numbness, tingling, chronic headaches, and a wide range of neurological conditions affecting the nervous system.",
	whenToConsult: "Schedule a visit with a neurology specialist if you experience recurring headaches, dizziness, memory changes, numbness, tingling, tremors, seizures, balance problems, weakness, or other symptoms affecting neurological function.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Comprehensive Neurological Evaluations",
			description: "Detailed assessments to identify neurological symptoms, diagnose conditions, and develop personalized treatment plans."
		},
		{
			Icon: FiThermometer,
			title: "Headache & Migraine Management",
			description: "Specialized care for migraines, chronic headaches, and neurological pain disorders."
		},
		{
			Icon: MdOutlineVaccines,
			title: "Memory & Cognitive Assessments",
			description: "Evaluation of memory concerns, cognitive changes, concentration difficulties, and neurological health."
		},
		{
			Icon: FiDroplet,
			title: "Seizure & Epilepsy Care",
			description: "Diagnosis, treatment, and long-term management of seizure disorders and epilepsy."
		},
		{
			Icon: MdOutlineSpa,
			title: "Nerve Disorder Treatment",
			description: "Care for numbness, tingling, neuropathy, nerve injuries, and other neurological symptoms."
		},
		{
			Icon: FiUsers,
			title: "Movement Disorder Management",
			description: "Evaluation and treatment of tremors, coordination issues, and neurological movement disorders."
		}
	],
	benefits: [
		{
			Icon: FiSearch,
			title: "Early Detection of Neurological Conditions",
			description: "Identifies neurological disorders early to improve treatment outcomes and long-term management."
		},
		{
			Icon: FiTrendingUp,
			title: "Improved Symptom Control",
			description: "Helps reduce the impact of headaches, seizures, nerve symptoms, and neurological complications."
		},
		{
			Icon: FiShield,
			title: "Better Cognitive & Brain Health",
			description: "Supports memory, concentration, cognitive function, and overall neurological wellness."
		},
		{
			Icon: FiHeart,
			title: "Long-Term Neurological Care",
			description: "Provides ongoing monitoring and treatment plans to help patients maintain independence and quality of life."
		}
	],
	conditions: [
		{
			Icon: GiHeartOrgan,
			name: "Migraine ",
			desc: "Evaluation for irregular heart sensations.",
			path: "/chronic-care/neurology/migraine"
		},
		{
			Icon: FiZap,
			name: "Seizures / Epilepsy follow-up",
			desc: "Cold and flu symptoms in children",
			path: "/chronic-care/neurology/seizures-epilepsy-follow-up"
		},
		{
			Icon: MdOutlineBloodtype,
			name: "Numbness & Tingling",
			desc: "Fever and illness in children",
			path: "/chronic-care/neurology/numbness-and-tingling"
		},
		{
			Icon: FiTrendingUp,
			name: "Tremor",
			desc: "Red, itchy, irritated skin in kids",
			path: "/chronic-care/neurology/tremor"
		},
		{
			Icon: FiTarget,
			name: "Dizziness",
			desc: "Red, itchy, irritated skin in kids",
			path: "/chronic-care/neurology/dizziness"
		},
		{
			Icon: GiLungs,
			name: "Memory concerns",
			desc: "Evaluation for irregular heart sensations.",
			path: "/chronic-care/neurology/memory-concerns"
		}
	],
	faqs: [
		{
			question: "What is neurology?",
			answer: "Neurology is the medical specialty focused on diagnosing and treating disorders affecting the brain, spinal cord, nerves, and nervous system."
		},
		{
			question: "What conditions do neurologists treat?",
			answer: "Neurologists treat migraines, seizures, epilepsy, dizziness, memory concerns, tremors, neuropathy, and other neurological disorders."
		},
		{
			question: "When should I see a neurologist?",
			answer: "You should seek neurological care if you experience chronic headaches, dizziness, numbness, tingling, memory changes, tremors, seizures, or unexplained weakness."
		},
		{
			question: "What causes migraines?",
			answer: "Migraines may be triggered by stress, hormonal changes, sleep disturbances, certain foods, environmental factors, and neurological conditions."
		},
		{
			question: "What is the difference between a headache and a migraine?",
			answer: "Migraines often involve severe pain along with symptoms such as nausea, sensitivity to light, sound, or visual disturbances."
		},
		{
			question: "What causes dizziness?",
			answer: "Dizziness can result from inner ear disorders, neurological conditions, blood pressure changes, medication effects, or balance problems."
		},
		{
			question: "When should memory problems be evaluated?",
			answer: "Memory concerns should be evaluated when they interfere with daily activities, work performance, relationships, or overall quality of life."
		},
		{
			question: "What causes numbness and tingling?",
			answer: "Numbness and tingling may result from nerve compression, neuropathy, injuries, circulation problems, or neurological disorders."
		},
		{
			question: "What is epilepsy?",
			answer: "Epilepsy is a neurological disorder characterized by recurring seizures caused by abnormal electrical activity in the brain."
		},
		{
			question: "Can seizures be treated?",
			answer: "Yes. Many seizure disorders can be effectively managed through medication, monitoring, and specialized neurological care."
		},
		{
			question: "What is a tremor?",
			answer: "A tremor is an involuntary shaking movement that may affect the hands, head, voice, arms, or other body parts."
		},
		{
			question: "What tests do neurologists use?",
			answer: "Neurologists may use neurological examinations, imaging studies, nerve conduction testing, EEGs, and cognitive assessments."
		},
		{
			question: "Can neurological conditions affect memory?",
			answer: "Yes. Many neurological disorders can impact memory, concentration, thinking skills, and cognitive function."
		},
		{
			question: "Are telehealth neurology appointments available?",
			answer: "Yes. Many neurological consultations, follow-up visits, medication reviews, and symptom discussions can be conducted virtually."
		},
		{
			question: "Can stress worsen neurological symptoms?",
			answer: "Yes. Stress can contribute to migraines, dizziness, sleep disturbances, cognitive issues, and other neurological symptoms."
		},
		{
			question: "What are common warning signs of neurological disorders?",
			answer: "Symptoms may include persistent headaches, seizures, dizziness, memory loss, numbness, weakness, balance problems, or vision changes."
		},
		{
			question: "How can I support brain health?",
			answer: "Regular exercise, quality sleep, stress management, a healthy diet, cognitive activity, and routine healthcare support neurological wellness."
		},
		{
			question: "How can I schedule an appointment with a neurology specialist?",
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
function Neurology({ data = SPECIALTY_DATA }) {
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
								" specialists diagnose and manage a wide range of neurological disorders affecting the brain, spinal cord, nerves, and muscular system."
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
								children: "Take control of your neurological health with expert care, personalized treatment plans, and convenient appointment options. Schedule an in-person or virtual visit with a neurology specialist today."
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
export { Neurology as default };
