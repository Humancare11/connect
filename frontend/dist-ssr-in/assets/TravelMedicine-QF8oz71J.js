import { o as FAQ, u as SEO } from "../entry-server.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCalendar, FiCheckCircle, FiDroplet, FiGlobe, FiHeart, FiMonitor, FiSearch, FiShield, FiThermometer, FiTrendingUp, FiUsers, FiZap } from "react-icons/fi";
import { MdOutlineSpa, MdOutlineVaccines } from "react-icons/md";
import "react-icons/gi";
//#endregion
//#region src/pages/Specialty/TravelAndGlobalCare/TravelMedicine.jsx
var SPECIALTY_DATA = {
	slug: "travel-medicine",
	name: "Travel Medicine",
	categoryId: "travel",
	tagline: "Stay Healthy Before, During, and After Your Journey.",
	heroDescription: "Travel Medicine focuses on preventing, identifying, and managing health concerns related to domestic and international travel. Whether you're planning a vacation, business trip, adventure travel, or long-term relocation, travel medicine specialists help you prepare for potential health risks and stay healthy throughout your journey.From travel vaccinations and preventive health planning to post-travel illness evaluations, our specialists provide personalized guidance based on your destination, activities, and health history.",
	heroImage: "/assets/travel-medicine-specialist-consultation-DmcAqfoF.webp",
	heroAlt: "Travel medicine specialist providing pre-travel consultation, vaccination guidance, and international travel health planning",
	overviewImage: "/assets/travel-medicine-health-consultation-CxMFSGDm.webp",
	overviewAlt: "Travel medicine specialist discussing travel vaccinations, disease prevention, and destination-specific health advice",
	overviewDescription: "Travel Medicine is a healthcare specialty dedicated to helping travelers prevent and manage health risks associated with domestic and international travel. This includes vaccination recommendations, infectious disease prevention, travel-related illness management, food and water safety guidance, and post-travel health evaluations.",
	overviewImportance: "Travel medicine specialists help individuals understand destination-specific risks, prepare for environmental challenges, and access medical support before, during, and after travel.",
	conditionsTreated: "Travel medicine specialists evaluate and manage altitude sickness, traveler's diarrhea, malaria prevention needs, travel-related fever, food poisoning, post-travel symptoms, and travel vaccination requirements.",
	whenToConsult: "Consider a travel medicine consultation before international travel, when visiting high-risk destinations, after returning with unexplained symptoms, or if you need destination-specific vaccination and prevention guidance.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Pre-Travel Health Consultations",
			description: "Personalized travel health planning based on your destination, itinerary, and medical history."
		},
		{
			Icon: FiThermometer,
			title: "Travel Vaccination Guidance",
			description: "Recommendations for destination-specific vaccines and preventive health measures."
		},
		{
			Icon: MdOutlineVaccines,
			title: "Infectious Disease Prevention",
			description: "Strategies to reduce exposure to travel-related illnesses and infectious diseases."
		},
		{
			Icon: FiDroplet,
			title: "Travel Illness Evaluations",
			description: "Assessment and treatment guidance for symptoms experienced during or after travel."
		},
		{
			Icon: MdOutlineSpa,
			title: "Medication & Prevention Planning",
			description: "Travel medication recommendations and preventive healthcare support."
		},
		{
			Icon: FiUsers,
			title: "Post-Travel Health Assessments",
			description: "Evaluation of symptoms and health concerns following domestic or international travel."
		}
	],
	benefits: [
		{
			Icon: FiSearch,
			title: "Reduced Health Risks",
			description: "Prepare for destination-specific health concerns before you travel."
		},
		{
			Icon: FiShield,
			title: "Better Disease Prevention",
			description: "Protect yourself from travel-related infections and illnesses."
		},
		{
			Icon: FiGlobe,
			title: "Safer Travel Experiences",
			description: "Receive expert guidance for healthier and more enjoyable travel."
		},
		{
			Icon: FiHeart,
			title: "Faster Recovery Support",
			description: "Access professional medical advice if symptoms develop during or after travel."
		}
	],
	conditions: [
		{
			Icon: FiActivity,
			name: "Travel-Related Fever",
			desc: "Assessment of fever after travel",
			path: "/travel-and-global-care/travel-medicine/travel-related-fever"
		},
		{
			Icon: FiDroplet,
			name: "Pre-Travel Vaccination",
			desc: "Vaccinations before international travel",
			path: "/travel-and-global-care/travel-medicine/pre-travel-vaccinations"
		},
		{
			Icon: FiShield,
			name: "Malaria Prevention",
			desc: "Prevention and medication guidance",
			path: "/travel-and-global-care/travel-medicine/malaria-prevention"
		},
		{
			Icon: FiThermometer,
			name: "Altitude Sickness ",
			desc: "Advice for high-altitude travel",
			path: "/travel-and-global-care/travel-medicine/altitude-sickness"
		},
		{
			Icon: MdOutlineVaccines,
			name: "Post-Travel Symptoms",
			desc: "Evaluation of symptoms after returning",
			path: "/travel-and-global-care/travel-medicine/post-travel-symptoms"
		},
		{
			Icon: FiAlertCircle,
			name: "Food Poisoning While Traveling",
			desc: "Stomach illness during travel trips",
			path: "/travel-and-global-care/travel-medicine/food-poisoning-while-traveling"
		},
		{
			Icon: FiTrendingUp,
			name: "Travel-Related Fever",
			desc: "Assessment of fever after travel",
			path: "/travel-and-global-care/travel-medicine/travel-related-fever"
		}
	],
	faqs: [
		{
			question: "What is travel medicine?",
			answer: "Travel medicine is a healthcare specialty focused on preventing and managing travel-related health concerns."
		},
		{
			question: "When should I schedule a travel medicine appointment?",
			answer: "Ideally, you should schedule an appointment several weeks before your trip to allow time for vaccinations and preparation."
		},
		{
			question: "Do I need vaccines before international travel?",
			answer: "Vaccine recommendations vary depending on your destination, planned activities, and medical history."
		},
		{
			question: "What is traveler's diarrhea?",
			answer: "Traveler's diarrhea is a common digestive illness caused by consuming contaminated food or water while traveling."
		},
		{
			question: "What causes altitude sickness?",
			answer: "Altitude sickness occurs when the body struggles to adapt to lower oxygen levels at high elevations."
		},
		{
			question: "How can I prevent food poisoning while traveling?",
			answer: "Practice food and water safety, choose reputable dining options, and follow travel health recommendations."
		},
		{
			question: "What is malaria?",
			answer: "Malaria is a mosquito-borne disease found in certain regions of the world and may require preventive measures."
		},
		{
			question: "Should I see a doctor if I become sick after travel?",
			answer: "Yes. Any unexplained symptoms after travel should be evaluated by a healthcare professional."
		},
		{
			question: "What are common post-travel symptoms?",
			answer: "Common symptoms include fever, diarrhea, fatigue, respiratory symptoms, and unexplained illness."
		},
		{
			question: "Can telehealth be used for travel medicine consultations?",
			answer: "Yes. Many travel medicine consultations can be conducted through secure telehealth services."
		},
		{
			question: "What is a pre-travel consultation?",
			answer: "A pre-travel consultation evaluates health risks, vaccination needs, and preventive measures before travel."
		},
		{
			question: "Can travel medicine specialists help with prescription medications?",
			answer: "Yes. They can provide guidance regarding medication planning and travel health preparedness."
		},
		{
			question: "What should I do if I develop a fever after international travel?",
			answer: "Seek medical advice promptly, especially if you visited areas with infectious disease risks."
		},
		{
			question: "Are travel vaccinations mandatory?",
			answer: "Some destinations require specific vaccinations, while others are strongly recommended."
		},
		{
			question: "Can travel medicine help business travelers?",
			answer: "Yes. Travel medicine services are valuable for leisure travelers, business travelers, students, and expatriates."
		},
		{
			question: "What health risks vary by destination?",
			answer: "Risks may include infectious diseases, environmental hazards, altitude exposure, foodborne illnesses, and insect-borne diseases."
		},
		{
			question: "How can I reduce my risk of illness while traveling?",
			answer: "Follow vaccination recommendations, practice hygiene, drink safe water, and follow travel health advice."
		},
		{
			question: "How can I schedule a travel medicine appointment?",
			answer: "You can book an appointment online and connect with a travel medicine specialist through virtual or in-person care options."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Board-Certified Specialists",
		description: "Receive care from experienced providers with expertise in travel-related healthcare."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule consultations quickly before departure or after returning home."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect securely with healthcare professionals from anywhere."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Receive assistance understanding healthcare coverage and travel-related medical concerns."
	},
	{
		Icon: FiHeart,
		title: "Personalized Care",
		description: "Benefit from travel health recommendations tailored to your destination and needs."
	},
	{
		Icon: FiGlobe,
		title: "Nationwide Provider Network",
		description: "Access trusted healthcare professionals and coordinated specialty care services."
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
function TravelMedicine({ data = SPECIALTY_DATA }) {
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
									children: "Global & Crosss Border Care"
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
								" specialists provide expert guidance and care for a wide range of travel-related health concerns."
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced travel medicine specialists with advanced telemedicine technology to help travelers stay healthy wherever their journey takes them." })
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
								children: "Connect with a travel medicine specialist for personalized travel health planning, vaccination guidance, illness prevention strategies, and post-travel medical support. Travel confidently with expert healthcare guidance before, during, and after your journey."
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
export { TravelMedicine as default };
