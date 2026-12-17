import { o as FAQ, u as SEO } from "../entry-server.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCalendar, FiCheckCircle, FiClipboard, FiClock, FiCrosshair, FiHeart, FiMonitor, FiSearch, FiShield, FiTool, FiUserCheck, FiUsers } from "react-icons/fi";
import "react-icons/md";
import "react-icons/gi";
//#endregion
//#region src/pages/Specialty/General&EverydayCare/InternalMedicine.jsx
var SPECIALTY_DATA = {
	slug: "/general-and-everyday-care/internal-medicine",
	name: "Internal Medicine",
	categoryId: "general",
	tagline: "Comprehensive Adult Healthcare for Complex Medical Needs.",
	heroDescription: "Internal Medicine specialists focus on the prevention, diagnosis, and treatment of adult health conditions, ranging from routine wellness care to complex medical concerns involving multiple body systems. Internists provide comprehensive, evidence-based care designed to help adults maintain optimal health and manage both acute and chronic conditions.",
	heroImage: "/assets/internal-medicine-specialist-adult-healthcare-banner-CTrQcDtq.webp",
	heroAlt: "Internal medicine specialist providing comprehensive adult healthcare consultation for chronic disease management, preventive care, and complex medical conditions.",
	overviewImage: "/assets/internal-medicine-doctor-adult-health-consultation-DE_KEE30.webp",
	overviewAlt: "Internal medicine doctor discussing symptoms, medications, and treatment options with an adult patient during a comprehensive health evaluation.",
	overviewDescription: "Internal Medicine is a medical specialty dedicated to the comprehensive care of adults. Internal medicine physicians, also known as internists, are highly trained in diagnosing, treating, and preventing a broad range of medical conditions that affect adults throughout every stage of life.",
	overviewImportance: "Internists specialize in managing complex health issues, chronic diseases, unexplained symptoms, and conditions involving multiple organ systems. Their expertise allows them to coordinate care, interpret diagnostic findings, review medications, and provide personalized treatment plans that support long-term health and wellness.",
	conditionsTreated: "Internal medicine specialists evaluate chronic illnesses, complex medical conditions, unexplained symptoms, medication-related concerns, preventive health needs, and conditions affecting multiple body systems.",
	whenToConsult: "Schedule a visit with an internal medicine specialist if you have multiple health conditions, unexplained symptoms, chronic diseases, medication concerns, preventive care needs, or require a comprehensive adult health evaluation.",
	keyServices: [
		{
			Icon: FiClipboard,
			title: "Comprehensive Adult Health Evaluations",
			description: "Detailed assessments of overall health, medical history, risk factors, and ongoing healthcare needs."
		},
		{
			Icon: FiHeart,
			title: "Chronic Disease Management",
			description: "Long-term care for conditions such as hypertension, diabetes, high cholesterol, thyroid disorders, and other chronic illnesses."
		},
		{
			Icon: FiTool,
			title: "Medication Review & Optimization",
			description: "Evaluation of medications to ensure safety, effectiveness, and appropriate management of treatment plans."
		},
		{
			Icon: FiShield,
			title: "Preventive Health Screenings",
			description: "Routine health screenings, risk assessments, and wellness services designed to prevent disease and detect health issues early."
		},
		{
			Icon: FiSearch,
			title: "Diagnostic Evaluation of Complex Symptoms",
			description: "Investigation of unexplained symptoms and conditions involving multiple body systems."
		},
		{
			Icon: FiUsers,
			title: "Coordinated Specialty Care",
			description: "Collaboration with specialists and healthcare providers to ensure comprehensive patient care and treatment continuity."
		}
	],
	benefits: [
		{
			Icon: FiUserCheck,
			title: "Expert Adult Healthcare",
			description: "Provides specialized medical care focused exclusively on adult health concerns."
		},
		{
			Icon: FiHeart,
			title: "Comprehensive Disease Management",
			description: "Helps patients effectively manage chronic conditions and complex medical issues."
		},
		{
			Icon: FiSearch,
			title: "Early Detection & Prevention",
			description: "Identifies health risks early through screenings, evaluations, and preventive care strategies."
		},
		{
			Icon: FiUsers,
			title: "Personalized Long-Term Care",
			description: "Builds ongoing relationships that support better health outcomes and continuity of care."
		}
	],
	conditions: [
		{
			Icon: FiTool,
			name: "Medication Review",
			path: "/general-and-everyday-care/internal-medicine/medication-review"
		},
		{
			Icon: FiCrosshair,
			name: "Multi-System Complaints",
			path: "/general-and-everyday-care/internal-medicine/multi-system-complaints"
		},
		{
			Icon: FiSearch,
			name: "Preventive Screening",
			path: "/general-and-everyday-care/internal-medicine/preventive-screening"
		},
		{
			Icon: FiAlertCircle,
			name: "Undiagnosed Symptoms",
			path: "/general-and-everyday-care/internal-medicine/undiagnosed-symptoms"
		}
	],
	faqs: [
		{
			question: "What is internal medicine?",
			answer: "Internal medicine is a medical specialty focused on the prevention, diagnosis, and treatment of diseases affecting adults."
		},
		{
			question: "What does an internal medicine specialist treat?",
			answer: "Internal medicine specialists treat chronic diseases, complex medical conditions, preventive health concerns, unexplained symptoms, and adult healthcare needs."
		},
		{
			question: "How is internal medicine different from family medicine?",
			answer: "Internal medicine focuses exclusively on adult healthcare, while family medicine provides care for patients of all ages."
		},
		{
			question: "When should I see an internal medicine specialist?",
			answer: "You should consider seeing an internist for chronic disease management, complex symptoms, preventive care, or ongoing adult healthcare needs."
		},
		{
			question: "What is a medication review?",
			answer: "A medication review evaluates prescriptions, supplements, and treatment plans to ensure safety, effectiveness, and proper use."
		},
		{
			question: "Why are preventive screenings important?",
			answer: "Preventive screenings help identify health conditions early, often before symptoms develop, allowing for earlier treatment and better outcomes."
		},
		{
			question: "What are multi-system complaints?",
			answer: "Multi-system complaints involve symptoms affecting multiple organs or body systems and often require a comprehensive medical evaluation."
		},
		{
			question: "Can internal medicine specialists diagnose unexplained symptoms?",
			answer: "Yes. Internists are trained to investigate complex and undiagnosed symptoms through detailed evaluations and testing."
		},
		{
			question: "Can an internist manage diabetes?",
			answer: "Yes. Internal medicine specialists commonly manage diabetes and related health concerns."
		},
		{
			question: "Do internal medicine physicians treat hypertension?",
			answer: "Yes. They diagnose, monitor, and manage high blood pressure and cardiovascular risk factors."
		},
		{
			question: "Can internal medicine specialists coordinate specialist care?",
			answer: "Yes. Internists frequently work with specialists and coordinate treatment plans for patients with complex conditions."
		},
		{
			question: "What happens during an internal medicine appointment?",
			answer: "Your provider will review your medical history, symptoms, medications, health risks, and recommend appropriate testing or treatment."
		},
		{
			question: "Are telehealth appointments available?",
			answer: "Yes. Many consultations, follow-up visits, medication reviews, and chronic disease management appointments can be conducted virtually."
		},
		{
			question: "Can internal medicine specialists treat thyroid disorders?",
			answer: "Yes. Internists commonly diagnose and manage hypothyroidism, hyperthyroidism, and other thyroid-related conditions."
		},
		{
			question: "How often should adults have preventive screenings?",
			answer: "Screening recommendations vary based on age, health history, risk factors, and medical guidelines."
		},
		{
			question: "Can internal medicine specialists help with chronic fatigue?",
			answer: "Yes. They evaluate potential medical causes of fatigue and develop personalized treatment strategies."
		},
		{
			question: "Why is continuity of care important?",
			answer: "Long-term relationships with a healthcare provider help improve disease management, preventive care, and overall health outcomes."
		},
		{
			question: "How can I schedule an appointment with an internal medicine specialist?",
			answer: "You can schedule an appointment online, through telehealth services, or by contacting the healthcare team for assistance."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Board-Certified Specialists",
		description: "Receive care from experienced internists dedicated to comprehensive adult healthcare."
	},
	{
		Icon: FiClock,
		title: "Fast Appointments",
		description: "Schedule consultations quickly with convenient appointment availability."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect securely with internal medicine specialists through virtual consultations and follow-up visits."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Receive assistance understanding healthcare coverage, authorizations, and billing-related questions."
	},
	{
		Icon: FiUserCheck,
		title: "Personalized Care",
		description: "Benefit from individualized treatment plans based on your medical history, symptoms, and health goals."
	},
	{
		Icon: FiUsers,
		title: "Nationwide Provider Network",
		description: "Access a broad network of healthcare professionals and coordinated specialty care services."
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
function InternalMedicine({ data = SPECIALTY_DATA }) {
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
									"Ready to Connect with a",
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
	})] });
}
//#endregion
export { InternalMedicine as default };
