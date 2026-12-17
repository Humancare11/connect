import { o as FAQ, u as SEO } from "../entry-server.js";
import { t as neurology_brain_and_nerve_care_default } from "./neurology-brain-and-nerve-care-DuRDRZXU.js";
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
//#region src/pages/Specialty/General&EverydayCare/FamilyMedicine.jsx
var SPECIALTY_DATA = {
	slug: "/general-and-everyday-care/family-medicine",
	name: "Family Medicine",
	categoryId: "general",
	tagline: "Comprehensive Healthcare for Every Stage of Life.",
	heroDescription: "Family Medicine specialists provide continuous, personalized healthcare for individuals and families of all ages. From preventive care and routine wellness visits to managing common illnesses and chronic conditions, family medicine focuses on building long-term relationships that support lifelong health and well-being.",
	heroImage: neurology_brain_and_nerve_care_default,
	heroAlt: "Board-certified family medicine physician providing comprehensive primary care, preventive healthcare, and wellness consultations for patients of all ages.",
	overviewImage: "/assets/family-medicine-doctor-patient-consultation-CjDFKBgK.webp",
	overviewAlt: "Family medicine physician conducting a comprehensive health examination and preventive care consultation with a patient.",
	overviewDescription: "Family Medicine is a medical specialty dedicated to providing comprehensive healthcare for patients of all ages, from children and adolescents to adults and seniors. Family medicine physicians serve as primary healthcare providers who diagnose, treat, prevent, and manage a wide range of health concerns while focusing on long-term wellness.",
	overviewImportance: "By understanding your medical history, lifestyle, and family health needs, family medicine specialists provide coordinated, patient-centered care that helps prevent illness, detect conditions early, and support better health outcomes throughout life.",
	conditionsTreated: "Family medicine specialists provide preventive care, routine health screenings, vaccinations, acute illness treatment, chronic disease management, and healthcare support for individuals and families.",
	whenToConsult: "Schedule a visit with a family medicine specialist for annual wellness exams, routine healthcare needs, vaccinations, common illnesses, chronic disease management, preventive screenings, or ongoing primary care support.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Routine Wellness Exams",
			description: "Comprehensive health evaluations, preventive screenings, and annual check-ups to monitor overall health and wellness."
		},
		{
			Icon: MdOutlineVaccines,
			title: "Vaccination & Immunization Services",
			description: "Guidance and administration of age-appropriate vaccinations to help prevent serious illnesses."
		},
		{
			Icon: FiUsers,
			title: "Family Healthcare Management",
			description: "Coordinated medical care for children, adults, and seniors within the same family."
		},
		{
			Icon: FiThermometer,
			title: "Acute Illness Treatment",
			description: "Diagnosis and treatment of common illnesses, infections, and short-term health concerns."
		},
		{
			Icon: FiDroplet,
			title: "Chronic Disease Management",
			description: "Ongoing care for conditions such as hypertension, diabetes, asthma, and other chronic health issues."
		},
		{
			Icon: MdOutlineSpa,
			title: "Preventive Healthcare Services",
			description: "Health education, screenings, lifestyle counseling, and wellness planning to support long-term health."
		}
	],
	benefits: [
		{
			Icon: FiSearch,
			title: "Continuity of Care",
			description: "Build long-term relationships with a trusted healthcare provider who understands your health history and needs."
		},
		{
			Icon: FiTrendingUp,
			title: "Preventive Health Focus",
			description: "Identify potential health risks early through regular screenings, wellness visits, and preventive care."
		},
		{
			Icon: FiShield,
			title: "Care for the Entire Family",
			description: "Receive coordinated healthcare services for children, adults, and seniors from a single healthcare team."
		},
		{
			Icon: FiHeart,
			title: "Personalized Healthcare Plans",
			description: "Benefit from treatment and wellness strategies tailored to your unique health goals and lifestyle."
		}
	],
	conditions: [
		{
			Icon: FiCalendar,
			name: "Routine Check-Ups",
			path: "/general-and-everyday-care/family-medicine/routine-check-ups"
		},
		{
			name: "Whole-Family Illnesses",
			path: "/general-and-everyday-care/family-medicine/whole-family-illnesses"
		},
		{
			name: "Vaccination Advice",
			path: "/general-and-everyday-care/family-medicine/vaccination-advice"
		}
	],
	faqs: [
		{
			question: "What is family medicine?",
			answer: "Family medicine is a medical specialty that provides comprehensive healthcare for patients of all ages, focusing on prevention, diagnosis, treatment, and long-term wellness."
		},
		{
			question: "What conditions do family medicine specialists treat?",
			answer: "Family medicine specialists treat common illnesses, chronic diseases, preventive health needs, routine check-ups, and a wide variety of primary care concerns."
		},
		{
			question: "How is family medicine different from primary care?",
			answer: "Family medicine is a type of primary care that provides healthcare for people of all ages, including children, adults, and seniors."
		},
		{
			question: "Can family medicine doctors treat children?",
			answer: "Yes. Family medicine physicians are trained to care for children, adolescents, adults, and older adults."
		},
		{
			question: "How often should I schedule a routine check-up?",
			answer: "Most adults benefit from annual wellness visits, although frequency may vary based on age, health conditions, and risk factors."
		},
		{
			question: "What happens during a routine wellness exam?",
			answer: "A wellness visit may include a physical examination, health history review, screenings, vaccinations, and preventive care recommendations."
		},
		{
			question: "Can family medicine specialists manage chronic conditions?",
			answer: "Yes. They commonly manage conditions such as diabetes, hypertension, asthma, high cholesterol, and other chronic illnesses."
		},
		{
			question: "What vaccinations do adults need?",
			answer: "Recommended vaccines vary by age, health status, lifestyle, and travel plans. Your provider can recommend an appropriate schedule."
		},
		{
			question: "Can family medicine physicians prescribe medications?",
			answer: "Yes. Family medicine providers diagnose conditions and prescribe medications when appropriate."
		},
		{
			question: "Do family medicine doctors provide preventive care?",
			answer: "Yes. Preventive care is a major focus and includes screenings, wellness exams, vaccinations, and health education."
		},
		{
			question: "Can I use telehealth for family medicine appointments?",
			answer: "Yes. Many routine consultations, follow-ups, medication reviews, and non-emergency healthcare concerns can be managed through telehealth."
		},
		{
			question: "What types of screenings are offered?",
			answer: "Screenings may include blood pressure checks, cholesterol testing, diabetes screening, cancer screenings, and other preventive evaluations."
		},
		{
			question: "Can family medicine providers coordinate specialist care?",
			answer: "Yes. Family medicine physicians often coordinate referrals and communicate with specialists when advanced care is needed."
		},
		{
			question: "Is family medicine suitable for older adults?",
			answer: "Yes. Family medicine specialists provide healthcare for patients throughout every stage of life, including seniors."
		},
		{
			question: "Can family medicine help with lifestyle changes?",
			answer: "Yes. Providers offer guidance on nutrition, exercise, weight management, stress reduction, and healthy habits."
		},
		{
			question: "When should I choose family medicine instead of urgent care?",
			answer: "Family medicine is ideal for ongoing healthcare needs, preventive care, chronic condition management, and non-emergency medical concerns."
		},
		{
			question: "Why is preventive care important?",
			answer: "Preventive care helps identify health risks early, reduce complications, and support long-term health and wellness."
		},
		{
			question: "How can I schedule an appointment with a family medicine specialist?",
			answer: "You can schedule an appointment online, through telehealth services, or by contacting the healthcare team for assistance."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Board-Certified Specialists",
		description: "Receive care from experienced family medicine providers committed to comprehensive, patient-centered healthcare."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule healthcare consultations quickly with convenient appointment availability."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect securely with family medicine providers through virtual consultations and follow-up visits."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Receive assistance understanding healthcare coverage, authorizations, and billing-related questions."
	},
	{
		Icon: FiHeart,
		title: "Personalized Care",
		description: "Benefit from healthcare plans tailored to your medical history, family needs, and wellness goals."
	},
	{
		Icon: FiGlobe,
		title: "Nationwide Provider Network",
		description: "Access a broad network of healthcare professionals and coordinated medical services wherever you are."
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
function FamilyMedicine({ data = SPECIALTY_DATA }) {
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
	}) });
}
//#endregion
export { FamilyMedicine as default };
