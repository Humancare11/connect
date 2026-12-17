import { o as FAQ, u as SEO } from "../entry-server.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCalendar, FiCheckCircle, FiClipboard, FiGlobe, FiHeart, FiMonitor, FiSearch, FiShield, FiTarget, FiTrendingUp, FiZap } from "react-icons/fi";
import { MdOutlineBloodtype } from "react-icons/md";
import { GiHeartOrgan } from "react-icons/gi";
//#endregion
//#region src/pages/Specialty/ChronicCare&ExpertOpinion/Cardiology.jsx
var SPECIALTY_DATA = {
	slug: "cardiology",
	name: "Cardiology",
	categoryId: "chronic",
	tagline: "Protecting Your Heart with Expert Cardiovascular Care.",
	heroDescription: "Cardiology specialists provide comprehensive care for the heart and blood vessels, helping patients prevent, diagnose, and manage cardiovascular conditions. From routine heart screenings and blood pressure management to treating heart disease, chest pain, and irregular heart rhythms, cardiologists are dedicated to supporting lifelong heart health.",
	heroImage: "/assets/cardiology-specialist-heart-care-consultation-Dt2eI3OH.webp",
	heroAlt: "Cardiology specialist providing comprehensive heart care, cardiovascular evaluation, and preventive cardiac treatment",
	overviewImage: "/assets/board-certified-cardiologist-heart-examination-DCzB6vY8.webp",
	overviewAlt: "Board-certified cardiologist performing a heart examination and cardiovascular assessment for a patient",
	overviewDescription: "Cardiology is a medical specialty focused on the diagnosis, treatment, and prevention of conditions affecting the heart and circulatory system. Cardiologists use advanced evaluations, diagnostic testing, and personalized treatment plans to manage heart-related conditions and reduce the risk of serious cardiovascular complications.",
	overviewImportance: "Through preventive heart care, lifestyle guidance, medication management, and ongoing monitoring, cardiology specialists help patients maintain optimal heart function, improve their quality of life, and achieve long-term cardiovascular wellness.",
	conditionsTreated: "Cardiology specialists diagnose and treat a wide range of heart and vascular conditions, including high blood pressure, high cholesterol, heart disease, chest pain, palpitations, heart rhythm disorders, and other cardiovascular concerns.",
	whenToConsult: "Schedule a visit with a cardiology specialist if you experience chest discomfort, shortness of breath, heart palpitations, elevated blood pressure, abnormal cholesterol levels, a family history of heart disease, or need a heart health evaluation before surgery.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Comprehensive Heart Evaluations",
			description: "Detailed cardiovascular assessments, heart screenings, and diagnostic testing to evaluate heart function and identify potential concerns."
		},
		{
			Icon: FiTarget,
			title: "Blood Pressure Management",
			description: "Personalized care plans to monitor and control high blood pressure through medication, lifestyle changes, and regular follow-up care."
		},
		{
			Icon: MdOutlineBloodtype,
			title: "Cholesterol & Lipid Management",
			description: "Evaluation and treatment of high cholesterol and other lipid disorders to reduce the risk of heart attack and stroke."
		},
		{
			Icon: GiHeartOrgan,
			title: "Heart Disease Monitoring & Treatment",
			description: "Ongoing management of coronary artery disease, heart failure, and other chronic heart conditions to improve cardiovascular health."
		},
		{
			Icon: FiZap,
			title: "Heart Rhythm Evaluation",
			description: "Assessment and treatment of palpitations, irregular heartbeats, and other cardiac rhythm concerns."
		},
		{
			Icon: FiShield,
			title: "Preventive Cardiac Care",
			description: "Heart health education, risk assessment, lifestyle counseling, and screenings designed to prevent future cardiovascular disease."
		}
	],
	benefits: [
		{
			Icon: FiSearch,
			title: "Early Detection of Heart Conditions",
			description: "Identifies cardiovascular risks and heart problems before they progress into serious complications."
		},
		{
			Icon: FiHeart,
			title: "Improved Heart Health Management",
			description: "Provides personalized treatment plans that help control heart disease risk factors and support better heart function."
		},
		{
			Icon: FiShield,
			title: "Reduced Risk of Cardiac Emergencies",
			description: "Proactive monitoring and preventive care help lower the chances of heart attacks, strokes, and other serious cardiovascular events."
		},
		{
			Icon: FiTrendingUp,
			title: "Long-Term Cardiovascular Wellness",
			description: "Supports lifelong heart health through ongoing care, healthy lifestyle recommendations, and regular monitoring."
		}
	],
	conditions: [
		{
			Icon: FiAlertCircle,
			name: "Chest Pain (Non-Emergency)",
			desc: "Evaluation for ongoing chest discomfort",
			path: "/chronic-care/cardiology/chest-pain"
		},
		{
			Icon: GiHeartOrgan,
			name: "Heart Disease Follow-Up",
			desc: "Ongoing care after heart treatment",
			path: "/chronic-care/cardiology/heart-disease-follow-up"
		},
		{
			Icon: FiActivity,
			name: "High Blood Pressure",
			desc: "Elevated blood pressure affecting circulation",
			path: "/chronic-care/cardiology/high-blood-pressure"
		},
		{
			Icon: MdOutlineBloodtype,
			name: "High Cholesterol",
			desc: "Elevated cholesterol affects heart health",
			path: "/chronic-care/cardiology/high-cholesterol"
		},
		{
			Icon: FiZap,
			name: "Palpitations",
			desc: "Evaluation for irregular heart sensations.",
			path: "/chronic-care/cardiology/palpitations"
		},
		{
			Icon: FiClipboard,
			name: "Pre-Op Cardiac Clearance",
			desc: "Support for healthy infant feeding",
			path: "/chronic-care/cardiology/pre-op-cardiac-clearance"
		}
	],
	faqs: [
		{
			question: "What is cardiology?",
			answer: "Cardiology is the medical specialty focused on the prevention, diagnosis, and treatment of diseases affecting the heart and blood vessels."
		},
		{
			question: "What conditions do cardiologists treat?",
			answer: "Cardiologists treat high blood pressure, high cholesterol, heart disease, arrhythmias, chest pain, heart failure, and other cardiovascular conditions."
		},
		{
			question: "When should I see a cardiologist?",
			answer: "You should see a cardiologist if you have chest pain, shortness of breath, heart palpitations, abnormal blood pressure, high cholesterol, or a family history of heart disease."
		},
		{
			question: "What happens during a cardiology appointment?",
			answer: "A cardiology visit may include reviewing your medical history, assessing symptoms, performing a physical examination, and recommending heart tests or treatments."
		},
		{
			question: "Do cardiologists treat high blood pressure?",
			answer: "Yes. Cardiologists diagnose and manage hypertension using medications, lifestyle recommendations, and ongoing monitoring."
		},
		{
			question: "Is high cholesterol dangerous?",
			answer: "Yes. High cholesterol can increase the risk of heart attack, stroke, and other cardiovascular complications if left untreated."
		},
		{
			question: "What causes chest pain related to the heart?",
			answer: "Heart-related chest pain may result from reduced blood flow to the heart muscle, coronary artery disease, or other cardiovascular problems."
		},
		{
			question: "Are heart palpitations always serious?",
			answer: "Not always. Some palpitations are harmless, but persistent, frequent, or concerning episodes should be evaluated by a cardiologist."
		},
		{
			question: "What tests do cardiologists use to diagnose heart conditions?",
			answer: "Common tests include electrocardiograms (ECG), echocardiograms, stress tests, blood tests, and heart monitoring devices."
		},
		{
			question: "Can heart disease be prevented?",
			answer: "Many heart diseases can be prevented or delayed through healthy lifestyle choices, regular screenings, and proper management of risk factors."
		},
		{
			question: "What is the difference between a heart attack and heart disease?",
			answer: "Heart disease refers to various conditions affecting the heart, while a heart attack is a medical emergency caused by blocked blood flow to the heart muscle."
		},
		{
			question: "Do I need a referral to see a cardiologist?",
			answer: "Referral requirements depend on your insurance plan and healthcare provider policies."
		},
		{
			question: "Are virtual cardiology appointments available?",
			answer: "Yes. Telehealth visits may be available for consultations, medication reviews, follow-up care, and certain heart health concerns."
		},
		{
			question: "How often should I have my heart checked?",
			answer: "The frequency of heart evaluations depends on your age, medical history, risk factors, and your healthcare provider's recommendations."
		},
		{
			question: "What lifestyle changes improve heart health?",
			answer: "Regular exercise, a heart-healthy diet, maintaining a healthy weight, managing stress, avoiding tobacco, and controlling blood pressure and cholesterol support cardiovascular wellness."
		},
		{
			question: "What are the warning signs of a heart problem?",
			answer: "Symptoms may include chest pain, shortness of breath, dizziness, unusual fatigue, swelling in the legs, or irregular heartbeats."
		},
		{
			question: "How can I schedule an appointment with a cardiology specialist?",
			answer: "You can schedule a cardiology appointment online, through telehealth services, or by contacting the healthcare team for personalized assistance."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: " Board-Certified Specialists",
		description: "Receive care from experienced, credentialed providers who meet high standards of medical expertise and patient care."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule appointments quickly with convenient availability, including timely care for urgent health concerns."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect with healthcare providers from the comfort of your home through secure, convenient virtual visits."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Get assistance understanding insurance coverage, benefits, authorizations, and billing questions."
	},
	{
		Icon: FiHeart,
		title: "Personalised Care",
		description: "Receive customized treatment recommendations designed around your medical history, lifestyle, health needs, and goals."
	},
	{
		Icon: FiGlobe,
		title: "Global Provider Network",
		description: "Access a broad network of healthcare specialists and coordinated care services wherever you need support."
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
						}), /* @__PURE__ */ jsx(Reveal, {
							className: "sp-hero__sidebar",
							children: /* @__PURE__ */ jsx(SpecialityBookingCard, {
								priceInfo,
								categoryId: data.categoryId,
								name: data.name
							})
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced medical professionals with advanced technology to make accessing quality healthcare simpler, faster, and more personalized." })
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
								children: "Take the next step toward better heart health with expert cardiology care, convenient appointments, and personalized treatment plans to prevent, diagnose, and manage cardiovascular conditions."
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
