import { o as FAQ, u as SEO } from "../entry-server.js";
import { t as ophthalmology_eye_care_services_default } from "./ophthalmology-eye-care-services-CtFzCmjr.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCalendar, FiCheckCircle, FiDroplet, FiEye, FiGlobe, FiHeart, FiMonitor, FiSearch, FiShield, FiThermometer, FiTrendingUp, FiUsers, FiZap } from "react-icons/fi";
import { MdOutlineSpa, MdOutlineVaccines, MdOutlineVisibility } from "react-icons/md";
import "react-icons/gi";
//#endregion
//#region src/pages/Specialty/EyeEarAndBone/Ophthalmology.jsx
var SPECIALTY_DATA = {
	slug: "ophthalmology",
	name: "Ophthalmology",
	categoryId: "eeb",
	tagline: "Protecting Your Vision with Expert Eye Care.",
	heroDescription: "Ophthalmology specialists diagnose, treat, and manage conditions affecting the eyes, vision, and overall eye health. From dry eyes and eye irritation to vision changes and eye infections, ophthalmologists provide comprehensive care designed to protect sight, relieve discomfort, and support long-term visual wellness.",
	heroImage: ophthalmology_eye_care_services_default,
	heroAlt: "Board-certified ophthalmologist providing comprehensive eye examination and vision care for patients with eye health and vision concerns.",
	overviewImage: "/assets/ophthalmologist-comprehensive-eye-examination-consultation-hZlNWp0a.webp",
	overviewAlt: "Ophthalmologist performing a comprehensive eye examination during a patient consultation for vision assessment and long-term eye health.",
	overviewDescription: "Ophthalmology is a medical specialty focused on the diagnosis, treatment, prevention, and management of eye diseases and vision-related conditions. Ophthalmologists are trained to evaluate a wide range of eye concerns, from common irritations and infections to more complex vision disorders affecting daily life.",
	overviewImportance: "Through comprehensive eye evaluations, personalized treatment plans, preventive care, and ongoing monitoring, ophthalmology specialists help patients maintain healthy vision, identify eye conditions early, and protect long-term eye health.",
	conditionsTreated: "Ophthalmology specialists diagnose and manage dry eyes, eye irritation, eye redness, vision changes, styes, eye strain, and a wide range of eye and vision-related conditions.",
	whenToConsult: "Schedule a visit with an ophthalmology specialist if you experience persistent eye discomfort, blurry vision, redness, dryness, irritation, sensitivity to light, eye pain, or sudden changes in vision.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Comprehensive Eye Evaluations",
			description: "Thorough eye examinations to assess vision, eye health, and identify potential eye conditions."
		},
		{
			Icon: FiThermometer,
			title: "Dry Eye Treatment",
			description: "Personalized care for chronic dry eyes, eye discomfort, irritation, and tear production issues."
		},
		{
			Icon: MdOutlineVaccines,
			title: "Vision Change Assessments",
			description: "Evaluation of blurry vision, difficulty focusing, and other visual disturbances affecting daily activities."
		},
		{
			Icon: FiDroplet,
			title: "Eye Infection & Inflammation Care",
			description: "Diagnosis and treatment of eye infections, redness, styes, and inflammatory eye conditions."
		},
		{
			Icon: MdOutlineSpa,
			title: "Digital Eye Strain Management",
			description: "Support for screen-related eye fatigue, discomfort, headaches, and vision strain."
		},
		{
			Icon: FiUsers,
			title: "Preventive Eye Health Care",
			description: "Routine eye health monitoring and preventive strategies to protect long-term vision."
		}
	],
	benefits: [
		{
			Icon: FiSearch,
			title: "Early Detection of Eye Conditions",
			description: "Identifies vision and eye health concerns before they affect long-term eyesight."
		},
		{
			Icon: FiTrendingUp,
			title: "Improved Visual Comfort",
			description: "Helps reduce eye irritation, dryness, redness, and vision-related discomfort."
		},
		{
			Icon: FiShield,
			title: "Better Vision & Daily Function",
			description: "Supports clearer vision and improved performance in everyday activities."
		},
		{
			Icon: FiHeart,
			title: "Long-Term Eye Health Protection",
			description: "Provides ongoing monitoring and preventive care to preserve healthy eyesight."
		}
	],
	conditions: [
		{
			Icon: FiDroplet,
			name: "Eye Redness",
			path: "/eye-ear-bone/ophthalmology/eye-redness"
		},
		{
			Icon: FiEye,
			name: "Dry eyes",
			path: "/eye-ear-bone/ophthalmology/dry-eyes"
		},
		{
			Icon: FiAlertCircle,
			name: "Vision changes",
			path: "/eye-ear-bone/ophthalmology/vision-changes"
		},
		{
			Icon: FiMonitor,
			name: "Eye irritation",
			path: "/eye-ear-bone/ophthalmology/eye-irritation"
		},
		{
			Icon: MdOutlineVisibility,
			name: "Stye",
			path: "/eye-ear-bone/ophthalmology/stye"
		},
		{
			Icon: FiEye,
			name: "Eye-strain",
			path: "/eye-ear-bone/ophthalmology/eye-strain"
		}
	],
	faqs: [
		{
			question: "What is ophthalmology?",
			answer: "Ophthalmology is the medical specialty focused on diagnosing, treating, and preventing eye diseases and vision-related conditions."
		},
		{
			question: "What conditions do ophthalmologists treat?",
			answer: "Ophthalmologists treat dry eyes, eye irritation, eye redness, vision changes, styes, eye infections, and many other eye health concerns."
		},
		{
			question: "When should I see an ophthalmologist?",
			answer: "You should seek eye care if you experience vision changes, eye pain, redness, irritation, dryness, sensitivity to light, or other persistent eye symptoms."
		},
		{
			question: "What causes dry eyes?",
			answer: "Dry eyes may result from reduced tear production, aging, environmental factors, screen use, medications, or underlying medical conditions."
		},
		{
			question: "Why are my eyes red?",
			answer: "Eye redness can be caused by irritation, allergies, infections, dryness, inflammation, or eye strain."
		},
		{
			question: "What is eye strain?",
			answer: "Eye strain occurs when the eyes become tired due to prolonged screen time, reading, driving, or focusing on visual tasks."
		},
		{
			question: "Can digital screens affect eye health?",
			answer: "Extended screen use can contribute to eye strain, dryness, blurred vision, headaches, and visual fatigue."
		},
		{
			question: "What is a stye?",
			answer: "A stye is a painful bump on the eyelid caused by a blocked or infected oil gland."
		},
		{
			question: "Are sudden vision changes serious?",
			answer: "Yes. Sudden vision changes should be evaluated promptly by an eye specialist to determine the underlying cause."
		},
		{
			question: "What causes blurry vision?",
			answer: "Blurry vision may result from refractive errors, dry eyes, eye strain, infections, or more serious eye conditions."
		},
		{
			question: "How often should I have an eye examination?",
			answer: "Eye examination frequency depends on age, risk factors, vision needs, and existing eye health conditions."
		},
		{
			question: "Can allergies affect my eyes?",
			answer: "Yes. Allergies commonly cause itching, redness, watering, irritation, and eye discomfort."
		},
		{
			question: "What are common symptoms of eye infections?",
			answer: "Symptoms may include redness, pain, discharge, swelling, irritation, and sensitivity to light."
		},
		{
			question: "Are telehealth ophthalmology appointments available?",
			answer: "Yes. Certain eye concerns, consultations, follow-up appointments, and treatment discussions may be available through telehealth."
		},
		{
			question: "How can I reduce eye strain?",
			answer: "Taking regular screen breaks, adjusting lighting, staying hydrated, and following healthy eye habits can help reduce eye strain."
		},
		{
			question: "What are signs of a serious eye problem?",
			answer: "Severe eye pain, sudden vision loss, flashes of light, significant redness, or sudden visual changes require immediate medical attention."
		},
		{
			question: "Can dry eyes affect vision?",
			answer: "Yes. Chronic dry eyes can cause blurry vision, irritation, discomfort, and reduced visual quality."
		},
		{
			question: "How can I schedule an appointment with an ophthalmology specialist?",
			answer: "You can schedule an appointment online, through telehealth services, or by contacting the healthcare team for assistance."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Board-Certified Specialists",
		description: "Receive care from experienced eye specialists dedicated to protecting and improving vision health."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule eye care consultations quickly with convenient appointment availability."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect securely with ophthalmology specialists through virtual consultations and follow-up visits."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Receive assistance understanding healthcare coverage, authorizations, and billing-related questions."
	},
	{
		Icon: FiHeart,
		title: "Personalized Care",
		description: "Benefit from individualized eye care treatment plans based on your symptoms and vision needs."
	},
	{
		Icon: FiGlobe,
		title: "Global Provider Network",
		description: "Access a broad network of ophthalmology specialists and coordinated eye care services."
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
function Ophthalmology({ data = SPECIALTY_DATA }) {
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
								" specialists diagnose and manage a wide range of eye and vision conditions to help protect your sight and improve overall eye health."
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced ophthalmology specialists with advanced technology to make eye care more accessible, convenient, and personalized." })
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
								children: "Protect your vision with expert eye care, personalized treatment plans, and convenient appointment options. Schedule an in-person or virtual visit with an ophthalmology specialist today."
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
export { Ophthalmology as default };
