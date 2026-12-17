import { o as FAQ, u as SEO } from "../entry-server.js";
import { t as general_physician_patient_health_checkup_default } from "./general-physician-patient-health-checkup-THffiLev.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiBatteryCharging, FiCalendar, FiCheckCircle, FiClock, FiCloud, FiDroplet, FiEye, FiHeart, FiMonitor, FiSearch, FiShield, FiTarget, FiThermometer, FiTrendingUp, FiUserCheck, FiUsers, FiWind } from "react-icons/fi";
import "react-icons/md";
import "react-icons/gi";
//#endregion
//#region src/pages/Specialty/General&EverydayCare/GeneralPhysician.jsx
var SPECIALTY_DATA = {
	slug: "/general-and-everyday-care/general-physician",
	name: "General Physician (GP)",
	categoryId: "general",
	tagline: "Your First Point of Contact for Everyday Healthcare.",
	heroDescription: "General Physicians (GPs) provide comprehensive primary healthcare for common illnesses, preventive care, and ongoing health management. Whether you're experiencing a fever, cough, headache, fatigue, or other everyday health concerns, a General Physician can diagnose symptoms, recommend treatment, and guide you toward better overall health.",
	heroImage: "/assets/general-physician-primary-care-consultation-banner-pCBdLA7r.webp",
	heroAlt: "General physician providing primary healthcare consultation for common illnesses, preventive care, and overall wellness.",
	overviewImage: general_physician_patient_health_checkup_default,
	overviewAlt: "General physician discussing symptoms and treatment options with a patient during a routine primary care consultation.",
	overviewDescription: "A General Physician (GP) is a primary care doctor trained to diagnose, treat, and manage a wide range of common medical conditions affecting adults and adolescents. They serve as the first point of contact for most health concerns, helping patients receive timely care, preventive services, and referrals when specialized treatment is needed.",
	overviewImportance: "General Physicians focus on whole-person care, addressing acute illnesses, chronic health conditions, preventive screenings, and overall wellness. By understanding your medical history and health goals, they provide personalized care that supports long-term well-being.",
	conditionsTreated: "General Physicians diagnose and manage common illnesses including fever, cough, cold and flu, headaches, fatigue, body aches, minor infections, sinus infections, nausea, vomiting, and other everyday health concerns.",
	whenToConsult: "Schedule a visit with a General Physician if you experience symptoms such as fever, persistent cough, fatigue, headaches, body aches, digestive issues, infections, or any non-emergency health concern requiring medical attention.",
	keyServices: [
		{
			Icon: FiThermometer,
			title: "Acute Illness Diagnosis & Treatment",
			description: "Evaluation and treatment of common illnesses such as colds, flu, infections, coughs, and fever."
		},
		{
			Icon: FiShield,
			title: "Preventive Healthcare Services",
			description: "Routine health screenings, wellness assessments, vaccinations, and preventive care recommendations."
		},
		{
			Icon: FiHeart,
			title: "Chronic Disease Monitoring",
			description: "Ongoing care for common chronic conditions such as hypertension, diabetes, asthma, and high cholesterol."
		},
		{
			Icon: FiSearch,
			title: "Symptom Evaluation & Management",
			description: "Assessment of unexplained symptoms and development of personalized treatment plans."
		},
		{
			Icon: FiTrendingUp,
			title: "Health Education & Lifestyle Guidance",
			description: "Support for nutrition, exercise, stress management, and healthy lifestyle habits."
		},
		{
			Icon: FiUsers,
			title: "Care Coordination & Referrals",
			description: "Referrals to specialists and coordination of care when advanced medical evaluation is needed."
		}
	],
	benefits: [
		{
			Icon: FiSearch,
			title: "Early Diagnosis & Treatment",
			description: "Identifies health concerns quickly and helps prevent minor conditions from becoming more serious."
		},
		{
			Icon: FiShield,
			title: "Convenient Everyday Care",
			description: "Provides accessible healthcare for common illnesses, routine needs, and preventive services."
		},
		{
			Icon: FiUsers,
			title: "Continuity of Care",
			description: "Builds long-term relationships that support better health outcomes and personalized treatment."
		},
		{
			Icon: FiHeart,
			title: "Whole-Person Healthcare",
			description: "Addresses physical health, preventive care, lifestyle factors, and overall wellness in one place."
		}
	],
	conditions: [
		{
			Icon: FiActivity,
			name: "Pink eye",
			path: "/general-and-everyday-care/general-physician/pink-eye"
		},
		{
			Icon: FiThermometer,
			name: "Nausea & Vomiting",
			path: "/general-and-everyday-care/general-physician/nausea-and-vomiting"
		},
		{
			Icon: FiWind,
			name: "Fatigue",
			path: "/general-and-everyday-care/general-physician/fatigue"
		},
		{
			Icon: FiBatteryCharging,
			name: "Minor Infections",
			path: "/general-and-everyday-care/general-physician/minor-infections"
		},
		{
			Icon: FiAlertCircle,
			name: "Sinus Infection",
			path: "/general-and-everyday-care/general-physician/sinus-infection"
		},
		{
			Icon: FiTarget,
			name: "Headache",
			path: "/general-and-everyday-care/general-physician/headache"
		},
		{
			Icon: FiShield,
			name: "Body aches",
			path: "/general-and-everyday-care/general-physician/body-aches"
		},
		{
			Icon: FiDroplet,
			name: "Cough",
			path: "/general-and-everyday-care/general-physician/cough"
		},
		{
			Icon: FiEye,
			name: "Cold & flu",
			path: "/general-and-everyday-care/general-physician/cold-and-flu"
		},
		{
			Icon: FiCloud,
			name: "Fever",
			path: "/general-and-everyday-care/general-physician/fever"
		}
	],
	faqs: [
		{
			question: "What does a General Physician do?",
			answer: "A General Physician diagnoses, treats, and manages a wide range of common illnesses, chronic conditions, and preventive healthcare needs."
		},
		{
			question: "When should I see a General Physician?",
			answer: "You should see a General Physician for common illnesses, routine check-ups, fever, cough, headaches, fatigue, infections, and preventive healthcare."
		},
		{
			question: "Can a General Physician treat cold and flu symptoms?",
			answer: "Yes. General Physicians diagnose and treat colds, influenza, cough, congestion, sore throat, and related symptoms."
		},
		{
			question: "Can a General Physician prescribe medications?",
			answer: "Yes. They can prescribe medications when appropriate for diagnosed conditions and treatment plans."
		},
		{
			question: "What should I do if I have a persistent fever?",
			answer: "A persistent fever should be evaluated by a healthcare provider to determine the underlying cause and appropriate treatment."
		},
		{
			question: "Can a General Physician treat headaches?",
			answer: "Yes. General Physicians evaluate common headache causes and recommend treatment based on symptoms and medical history."
		},
		{
			question: "What causes fatigue?",
			answer: "Fatigue can result from illness, stress, poor sleep, nutritional deficiencies, chronic conditions, or lifestyle factors."
		},
		{
			question: "Can a General Physician treat minor infections?",
			answer: "Yes. They diagnose and manage many common bacterial and viral infections."
		},
		{
			question: "What is pink eye?",
			answer: "Pink eye, or conjunctivitis, is an inflammation of the eye causing redness, irritation, discharge, and discomfort."
		},
		{
			question: "Can a General Physician help with sinus infections?",
			answer: "Yes. They evaluate sinus symptoms and recommend appropriate treatment options."
		},
		{
			question: "What happens during a General Physician appointment?",
			answer: "Your provider will review symptoms, medical history, perform an evaluation, discuss treatment options, and recommend follow-up care if needed."
		},
		{
			question: "Can General Physicians manage chronic diseases?",
			answer: "Yes. They commonly manage conditions such as diabetes, hypertension, asthma, and high cholesterol."
		},
		{
			question: "Are telehealth appointments available?",
			answer: "Yes. Many consultations for common illnesses, follow-ups, and routine healthcare needs can be completed through telehealth."
		},
		{
			question: "Can I see a General Physician for preventive care?",
			answer: "Absolutely. Preventive services such as wellness exams, screenings, vaccinations, and health counseling are important parts of primary care."
		},
		{
			question: "What symptoms require immediate medical attention?",
			answer: "Severe chest pain, difficulty breathing, sudden weakness, loss of consciousness, or other emergency symptoms require urgent medical care."
		},
		{
			question: "How often should I have a routine health check-up?",
			answer: "Most adults benefit from annual wellness visits, though recommendations may vary based on age and health status."
		},
		{
			question: "Can a General Physician refer me to a specialist?",
			answer: "Yes. If specialized care is needed, your General Physician can coordinate referrals and ongoing care."
		},
		{
			question: "How can I schedule an appointment with a General Physician?",
			answer: "You can schedule an appointment online, through telehealth services, or by contacting the healthcare team for assistance."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Board-Certified Providers",
		description: "Receive care from experienced General Physicians dedicated to evidence-based medical care."
	},
	{
		Icon: FiClock,
		title: "Fast Appointments",
		description: "Get timely access to healthcare consultations for routine and urgent medical concerns."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect securely with healthcare providers from home through convenient virtual consultations."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Receive assistance understanding coverage, benefits, authorizations, and billing questions."
	},
	{
		Icon: FiUserCheck,
		title: "Personalized Care",
		description: "Benefit from treatment plans tailored to your symptoms, health history, and personal goals."
	},
	{
		Icon: FiUsers,
		title: "Nationwide Provider Network",
		description: "Access a broad network of healthcare professionals and coordinated medical services."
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
function GeneralPhysician({ data = SPECIALTY_DATA }) {
	const navigate = useNavigate();
	const [heroLoaded, setHeroLoaded] = useState(false);
	useEffect(() => {
		const t = setTimeout(() => setHeroLoaded(true), 80);
		return () => clearTimeout(t);
	}, []);
	const priceInfo = useCategoryPriceInfo(data.categoryId);
	return /* @__PURE__ */ jsx(Fragment$1, { children: /* @__PURE__ */ jsxs("div", {
		className: "sp-page",
		children: [
			/* @__PURE__ */ jsx(SEO, { usdPrice: priceInfo.usdAmount }),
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
									children: "General and Everyday Care"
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
							/* @__PURE__ */ jsx("p", { children: "Our family medicine specialists provide comprehensive care for a wide range of health concerns affecting individuals and families across every stage of life." })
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced family medicine providers with advanced technology to make primary healthcare more accessible, convenient, and personalized." })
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
									"Ready to Connect with a ",
									/* @__PURE__ */ jsx("span", { children: data.name }),
									" Specialist?"
								]
							}),
							/* @__PURE__ */ jsx("p", {
								className: "sp-cta__sub",
								children: "Take charge of your family's health with expert primary care, preventive services, and personalized healthcare support. Schedule an in-person or virtual visit with a family medicine specialist today."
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
	}) });
}
//#endregion
export { GeneralPhysician as default };
