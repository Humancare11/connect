import { o as FAQ, u as SEO } from "../entry-server.js";
import { t as ent_ear_nose_throat_specialist_default } from "./ent-ear-nose-throat-specialist-D22Dt6by.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCalendar, FiCheckCircle, FiCompass, FiDroplet, FiGlobe, FiHeart, FiMonitor, FiSearch, FiShield, FiThermometer, FiTrendingUp, FiUsers, FiVolume2, FiZap } from "react-icons/fi";
import { MdOutlineSick, MdOutlineSpa, MdOutlineVaccines } from "react-icons/md";
import { GiHumanEar, GiNoseSide } from "react-icons/gi";
//#endregion
//#region src/pages/Specialty/EyeEarAndBone/Ent.jsx
var SPECIALTY_DATA = {
	slug: "/eye-ear-bone/ear-nose-throat/ear-infection",
	name: "ENT (Ear, Nose & Throat)",
	categoryId: "eeb",
	tagline: "Specialized Care for Better Ear, Nose, and Throat Health.",
	heroDescription: "ENT specialists diagnose and treat conditions affecting the ears, nose, throat, sinuses, voice, and balance system. From ear infections and sore throats to nasal congestion, hoarseness, and vertigo, ENT specialists provide comprehensive care to improve comfort, communication, breathing, and overall quality of life.",
	heroImage: ent_ear_nose_throat_specialist_default,
	heroAlt: "Board-certified ENT specialist consulting with a patient for ear, nose, and throat care, including sinus, hearing, and throat disorders.",
	overviewImage: "/assets/ent-specialist-ear-nose-throat-examination-consultation-CbfwUAbt.webp",
	overviewAlt: "ENT specialist performing an ear, nose, and throat examination during a patient consultation for hearing, sinus, and throat health.",
	overviewDescription: "Otolaryngology, commonly known as ENT (Ear, Nose & Throat), is a medical specialty focused on diagnosing and treating conditions affecting the ears, nose, throat, sinuses, voice box, and related structures of the head and neck. ENT specialists help patients manage infections, hearing concerns, breathing difficulties, balance disorders, and throat-related conditions.",
	overviewImportance: "Through comprehensive evaluations, personalized treatment plans, medication management, and preventive care, ENT specialists help patients find relief from symptoms, improve daily function, and maintain long-term ear, nose, and throat health.",
	conditionsTreated: "ENT specialists diagnose and manage ear infections, ear pain, sore throat, tonsillitis, nasal congestion, hoarseness, vertigo, sinus conditions, and other disorders affecting the ear, nose, and throat.",
	whenToConsult: "Schedule a visit with an ENT specialist if you experience recurring ear infections, chronic nasal congestion, sore throat, hoarseness, dizziness, balance issues, hearing concerns, or persistent symptoms affecting the ears, nose, or throat.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Ear Health Evaluations",
			description: "Comprehensive assessments for ear infections, ear pain, hearing concerns, and ear-related conditions."
		},
		{
			Icon: FiThermometer,
			title: "Nasal & Sinus Care",
			description: "Diagnosis and treatment of nasal congestion, sinus pressure, allergies, and breathing difficulties."
		},
		{
			Icon: MdOutlineVaccines,
			title: "Throat & Voice Disorder Management",
			description: "Care for sore throat, hoarseness, voice changes, tonsillitis, and swallowing concerns."
		},
		{
			Icon: FiDroplet,
			title: "Vertigo & Balance Assessments",
			description: "Evaluation and treatment of dizziness, vertigo, and balance-related disorders."
		},
		{
			Icon: MdOutlineSpa,
			title: "Infection Diagnosis & Treatment",
			description: "Management of ear, nose, throat, and sinus infections affecting adults and children."
		},
		{
			Icon: FiUsers,
			title: "Preventive ENT Care",
			description: "Ongoing monitoring, lifestyle guidance, and treatment plans to support long-term ENT health."
		}
	],
	benefits: [
		{
			Icon: FiSearch,
			title: "Improved Breathing & Comfort",
			description: "Helps relieve nasal congestion, sinus pressure, and airway-related symptoms."
		},
		{
			Icon: FiTrendingUp,
			title: "Better Hearing & Ear Health",
			description: "Supports healthy ear function while addressing infections, pain, and hearing concerns."
		},
		{
			Icon: FiShield,
			title: "Enhanced Voice & Throat Function",
			description: "Improves communication, swallowing, and vocal health through specialized treatment."
		},
		{
			Icon: FiHeart,
			title: "Better Balance & Daily Function",
			description: "Addresses vertigo and dizziness symptoms that may interfere with everyday activities."
		}
	],
	conditions: [
		{
			Icon: GiHumanEar,
			name: "Ear Infection",
			desc: "Pain, pressure, and ear discomfort",
			path: "/eye-ear-bone/ear-nose-throat/ear-infection"
		},
		{
			Icon: GiHumanEar,
			name: "Ear Pain",
			desc: "Pain, pressure, and ear discomfort",
			path: "/eye-ear-bone/ear-nose-throat/ear-pain"
		},
		{
			Icon: FiVolume2,
			name: "Hoarseness",
			desc: "Relief for voice and throat changes",
			path: "/eye-ear-bone/ear-nose-throat/hoarseness"
		},
		{
			Icon: GiNoseSide,
			name: "Nasal Congestion",
			desc: "Relief for a blocked nose",
			path: "/eye-ear-bone/ear-nose-throat/nasal-congestion"
		},
		{
			Icon: FiZap,
			name: "Sore Throat",
			desc: "Pain, irritation, or a scratchy throat",
			path: "/eye-ear-bone/ear-nose-throat/sore-throat"
		},
		{
			Icon: MdOutlineSick,
			name: "Tonsillitis",
			desc: "Relief for sore throat and swollen tonsils",
			path: "/eye-ear-bone/ear-nose-throat/tonsillitis"
		},
		{
			Icon: FiCompass,
			name: "Vertigo",
			desc: "Spinning sensation and balance issues",
			path: "/eye-ear-bone/ear-nose-throat/vertigo"
		}
	],
	faqs: [
		{
			question: "What is an ENT specialist?",
			answer: "An ENT specialist, also known as an otolaryngologist, diagnoses and treats conditions affecting the ears, nose, throat, sinuses, voice, and balance system."
		},
		{
			question: "What conditions do ENT specialists treat?",
			answer: "ENT specialists treat ear infections, ear pain, sinus issues, nasal congestion, sore throat, tonsillitis, vertigo, hearing concerns, and voice disorders."
		},
		{
			question: "When should I see an ENT specialist?",
			answer: "You should seek ENT care for recurring ear infections, persistent sore throat, chronic congestion, dizziness, hearing problems, or voice changes."
		},
		{
			question: "What causes ear infections?",
			answer: "Ear infections are commonly caused by bacterial or viral infections that affect the middle ear and surrounding structures."
		},
		{
			question: "Why does my ear hurt?",
			answer: "Ear pain may result from infection, inflammation, pressure changes, injury, sinus conditions, or throat-related issues."
		},
		{
			question: "What causes chronic nasal congestion?",
			answer: "Chronic congestion may be caused by allergies, sinus infections, nasal inflammation, structural issues, or environmental irritants."
		},
		{
			question: "What is tonsillitis?",
			answer: "Tonsillitis is inflammation of the tonsils, often caused by viral or bacterial infections, leading to sore throat and difficulty swallowing."
		},
		{
			question: "When should a sore throat be evaluated?",
			answer: "A sore throat should be evaluated if symptoms are severe, persistent, recurrent, or accompanied by fever or swallowing difficulties."
		},
		{
			question: "What causes hoarseness?",
			answer: "Hoarseness can result from voice strain, infections, allergies, acid reflux, vocal cord irritation, or other throat conditions."
		},
		{
			question: "What is vertigo?",
			answer: "Vertigo is a sensation of spinning or movement often caused by inner ear or balance system disorders."
		},
		{
			question: "Can ENT specialists treat dizziness?",
			answer: "Yes. ENT specialists evaluate dizziness, vertigo, and balance-related conditions affecting the inner ear."
		},
		{
			question: "What is tinnitus?",
			answer: "Tinnitus is the perception of ringing, buzzing, or other sounds in the ears without an external source."
		},
		{
			question: "Can allergies affect the ears, nose, and throat?",
			answer: "Yes. Allergies commonly cause congestion, sinus pressure, throat irritation, ear discomfort, and other ENT symptoms."
		},
		{
			question: "Are telehealth ENT appointments available?",
			answer: "Yes. Many ENT consultations, follow-ups, and treatment discussions can be conducted through secure telehealth visits."
		},
		{
			question: "What are common signs of sinus problems?",
			answer: "Facial pressure, congestion, headache, nasal discharge, reduced smell, and breathing difficulties may indicate sinus issues."
		},
		{
			question: "How can I maintain good ENT health?",
			answer: "Avoid smoking, manage allergies, stay hydrated, practice good hygiene, and seek medical care for persistent symptoms."
		},
		{
			question: "Can children see ENT specialists?",
			answer: "Yes. ENT specialists commonly treat ear infections, tonsillitis, hearing concerns, and other ENT conditions in children."
		},
		{
			question: "How can I schedule an appointment with an ENT specialist?",
			answer: "You can schedule an appointment online, through telehealth services, or by contacting the healthcare team for assistance."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Board-Certified Specialists",
		description: "Receive care from experienced ENT providers dedicated to evidence-based diagnosis and treatment."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule ENT consultations quickly with convenient appointment availability."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect securely with ENT specialists through virtual consultations and follow-up visits."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Receive assistance understanding healthcare coverage, authorizations, and billing-related questions."
	},
	{
		Icon: FiHeart,
		title: "Personalized Care",
		description: "Benefit from individualized treatment plans based on your symptoms, diagnosis, and healthcare goals."
	},
	{
		Icon: FiGlobe,
		title: "Global Provider Network",
		description: "Access a broad network of ENT specialists and coordinated healthcare services."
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
function ServiceCard({ Icon, title, description, delay, href }) {
	const inner = /* @__PURE__ */ jsxs("div", {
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
	});
	return /* @__PURE__ */ jsx(Reveal, {
		delay,
		children: href ? /* @__PURE__ */ jsx("a", {
			href,
			className: "sp-card-link",
			"aria-label": title,
			children: inner
		}) : inner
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
function Ent({ data = SPECIALTY_DATA }) {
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
						height: "1178",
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
									children: "Eye, Ear & Bone Care"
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
								" specialists diagnose and manage a wide range of conditions affecting the ears, nose, throat, sinuses, voice, and balance system."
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced ENT specialists with advanced technology to make ear, nose, and throat care more accessible, convenient, and personalized." })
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
								children: "Get expert ear, nose, and throat care with convenient appointments, personalized treatment plans, and ongoing support. Schedule an in-person or virtual visit with an ENT specialist today."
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
export { Ent as default };
