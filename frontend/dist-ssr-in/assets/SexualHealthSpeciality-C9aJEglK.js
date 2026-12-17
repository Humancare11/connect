import { o as FAQ, u as SEO } from "../entry-server.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCalendar, FiCheckCircle, FiCompass, FiDroplet, FiGlobe, FiHeart, FiMonitor, FiSearch, FiShield, FiThermometer, FiTrendingUp, FiUsers, FiZap } from "react-icons/fi";
import { MdOutlineSpa, MdOutlineVaccines } from "react-icons/md";
import "react-icons/gi";
//#endregion
//#region src/pages/Specialty/SexualHealth/SexualHealthSpeciality.jsx
var SPECIALTY_DATA = {
	slug: "sexual-health-speciality",
	name: "Sexual Health",
	categoryId: "sexual",
	tagline: "Confidential Care for Your Sexual Health and Wellness.",
	heroDescription: "Sexual health is an important part of overall well-being. Sexual health specialists provide confidential, judgment-free care for sexually transmitted infections (STIs), HIV prevention, sexual wellness concerns, partner exposure risks, and preventive sexual healthcare. Through personalized treatment plans and evidence-based medical care, patients receive the support they need to protect their health and make informed decisions. Whether you need testing guidance, treatment support, prevention counseling, or answers to sexual health questions, our specialists are here to help.",
	heroImage: "/assets/sexual-health-specialist-consultation-DNN9n8fW.webp",
	heroAlt: "Expert medical opinion specialist reviewing patient diagnosis and treatment plans",
	overviewImage: "/assets/sexual-health-doctor-patient-consultation-BEwLXNA8.webp",
	overviewAlt: "Sexual health doctor consulting a patient about STI testing, HIV prevention, and sexual wellness",
	overviewDescription: "Sexual Health is a healthcare specialty focused on preventing, diagnosing, treating, and managing conditions related to sexual wellness and reproductive health. This includes STI evaluations, HIV prevention strategies, sexual health education, risk reduction counseling, and treatment for common sexually transmitted infections.",
	overviewImportance: "Regular sexual health care promotes early detection, effective treatment, healthier relationships, and improved overall wellness. Access to confidential care helps patients take proactive steps toward protecting their health and the health of their partners.",
	conditionsTreated: "Sexual health specialists diagnose and manage chlamydia, gonorrhea, herpes, STI-related concerns, HIV prevention needs, partner exposure concerns, and sexual wellness issues.",
	whenToConsult: "Schedule a sexual health consultation if you have symptoms of an STI, concerns after sexual exposure, questions about HIV prevention, sexual wellness concerns, or need confidential sexual health guidance.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "STI Evaluations",
			description: "Assessment of symptoms, risk factors, and concerns related to sexually transmitted infections."
		},
		{
			Icon: FiThermometer,
			title: "HIV Prevention & PrEP Guidance",
			description: "Personalized guidance on HIV prevention strategies, PrEP eligibility, and sexual health protection."
		},
		{
			Icon: MdOutlineVaccines,
			title: "Sexual Wellness Consultations",
			description: "Confidential discussions about sexual health concerns, wellness goals, and preventive care."
		},
		{
			Icon: FiDroplet,
			title: "Partner Exposure Counseling",
			description: "Support and guidance after potential exposure to sexually transmitted infections."
		},
		{
			Icon: MdOutlineSpa,
			title: "STI Treatment Support",
			description: "Evidence-based treatment recommendations and follow-up care for common sexually transmitted infections."
		},
		{
			Icon: FiUsers,
			title: "Preventive Sexual Health Care",
			description: "Education, screening recommendations, and risk-reduction strategies for long-term sexual wellness."
		}
	],
	benefits: [
		{
			Icon: FiSearch,
			title: "Early Detection",
			description: "Identify infections and concerns early for faster treatment and better outcomes."
		},
		{
			Icon: FiTrendingUp,
			title: "Confidential Care",
			description: "Receive professional medical support in a safe, private, and judgment-free environment."
		},
		{
			Icon: FiShield,
			title: "Reduced Health Risks",
			description: "Prevent complications through timely diagnosis, treatment, and prevention strategies."
		},
		{
			Icon: FiHeart,
			title: "Better Sexual Wellness",
			description: "Support healthy relationships, informed decisions, and long-term sexual health."
		}
	],
	conditions: [
		{
			Icon: FiHeart,
			name: "Chlamydia",
			desc: "Common sexually transmitted bacterial infection",
			path: "/sexual-health/sexual-health-and-wellness/chlamydia"
		},
		{
			Icon: FiTrendingUp,
			name: "Gonorrhea",
			desc: "Common bacterial sexually transmitted infection",
			path: "/sexual-health/sexual-health-and-wellness/gonorrhea"
		},
		{
			Icon: FiUsers,
			name: "Herpes",
			desc: "Viral infection causing painful sores",
			path: "/sexual-health/sexual-health-and-wellness/herpes"
		},
		{
			Icon: FiZap,
			name: "HIV Prevention / PrEP Guidance",
			desc: "Preventive care for HIV protection",
			path: "/sexual-health/sexual-health-and-wellness/hiv-prevention-guidance"
		},
		{
			Icon: FiShield,
			name: "Partner Exposure Concerns",
			desc: "Concerns after sexual exposure",
			path: "/sexual-health/sexual-health-and-wellness/partner-exposure-concerns"
		},
		{
			Icon: FiCompass,
			name: "Safe Sex Counseling",
			desc: "Guidance for healthier intimate relationships",
			path: "/sexual-health/sexual-health-and-wellness/safe-sex-counseling"
		},
		{
			Icon: FiActivity,
			name: "STI Consultation",
			desc: "Testing, treatment, and sexual health support",
			path: "/sexual-health/sexual-health-and-wellness/sti-consultation"
		}
	],
	faqs: [
		{
			question: "What is sexual health care?",
			answer: "Sexual health care focuses on preventing, diagnosing, and treating conditions related to sexual wellness and sexually transmitted infections."
		},
		{
			question: "What conditions do sexual health specialists treat?",
			answer: "They commonly address STIs, HIV prevention concerns, herpes, chlamydia, gonorrhea, partner exposure risks, and sexual wellness issues."
		},
		{
			question: "What is PrEP?",
			answer: "PrEP is a preventive medication that can significantly reduce the risk of HIV infection in eligible individuals."
		},
		{
			question: "When should I get tested for an STI?",
			answer: "Testing may be recommended if you have symptoms, a new partner, potential exposure, or concerns about your sexual health."
		},
		{
			question: "What are common STI symptoms?",
			answer: "Symptoms may include unusual discharge, pain during urination, sores, itching, rashes, or pelvic discomfort, although many infections have no symptoms."
		},
		{
			question: "Is sexual health care confidential?",
			answer: "Yes. Sexual health services follow strict privacy and confidentiality standards."
		},
		{
			question: "Can chlamydia be treated?",
			answer: "Yes. Chlamydia is typically treatable when diagnosed and managed appropriately."
		},
		{
			question: "What is gonorrhea?",
			answer: "Gonorrhea is a common sexually transmitted infection that can affect multiple parts of the body."
		},
		{
			question: "Can herpes be cured?",
			answer: "While herpes cannot currently be cured, symptoms can often be effectively managed with medical care."
		},
		{
			question: "What should I do after possible STI exposure?",
			answer: "Seek medical guidance as soon as possible to discuss testing, prevention options, and treatment recommendations."
		},
		{
			question: "What is safe sex counseling?",
			answer: "Safe sex counseling provides education and guidance to help reduce risks and support sexual wellness."
		},
		{
			question: "Are telehealth appointments available for sexual health concerns?",
			answer: "Yes. Many sexual health consultations can be conducted securely through telehealth services."
		},
		{
			question: "How often should I have sexual health screenings?",
			answer: "Screening frequency depends on your age, risk factors, sexual activity, and healthcare provider recommendations."
		},
		{
			question: "What is HPV?",
			answer: "HPV is a common virus that can affect sexual health and may require monitoring or preventive care."
		},
		{
			question: "Can I discuss sexual wellness concerns during a consultation?",
			answer: "Yes. Sexual health specialists provide confidential guidance on a wide range of wellness concerns."
		},
		{
			question: "Can sexual health specialists help with prevention strategies?",
			answer: "Yes. Prevention education, risk reduction planning, and sexual wellness guidance are key parts of sexual healthcare."
		},
		{
			question: "Why is early STI detection important?",
			answer: "Early diagnosis can help prevent complications, reduce transmission risks, and improve treatment outcomes."
		},
		{
			question: "How can I schedule an appointment with a sexual health specialist?",
			answer: "You can book an appointment online and connect with a qualified sexual health specialist through virtual or in-person care options."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Board-Certified Specialists",
		description: "Receive care from experienced healthcare providers trained in sexual health and wellness."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule consultations quickly with flexible appointment availability."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect securely with specialists from the privacy and comfort of your home."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Receive assistance understanding healthcare coverage, authorizations, and billing-related questions."
	},
	{
		Icon: FiHeart,
		title: "Personalized Care",
		description: "Benefit from treatment plans tailored to your symptoms, concerns, and wellness goals."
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
function SexualHealth({ data = SPECIALTY_DATA }) {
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
									children: "Sexual health"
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
								" specialists provide confidential care for a wide range of sexual wellness and sexually transmitted infection concerns."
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced sexual health specialists with advanced technology to make confidential healthcare more accessible, convenient, and personalized." })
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
								children: "Take control of your sexual health with confidential, professional care. Schedule an appointment with a sexual health specialist and receive personalized support for STI concerns, prevention strategies, and long-term wellness."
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
export { SexualHealth as default };
