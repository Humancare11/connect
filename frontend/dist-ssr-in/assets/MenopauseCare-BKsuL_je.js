import { o as FAQ, u as SEO } from "../entry-server.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCalendar, FiCheckCircle, FiClock, FiHeart, FiMonitor, FiMoon, FiRefreshCw, FiSearch, FiShield, FiTrendingUp, FiUserCheck } from "react-icons/fi";
import "react-icons/md";
import "react-icons/gi";
//#endregion
//#region src/pages/Specialty/Women'sHealth/MenopauseCare.jsx
var SPECIALTY_DATA = {
	slug: "menopause-care",
	name: "Menopause Care",
	categoryId: "women",
	tagline: "Personalized Support Through Every Stage of Menopause.",
	heroDescription: "Menopause is a natural phase of life that brings hormonal changes affecting physical, emotional, and overall well-being. Menopause Care focuses on helping women understand, manage, and navigate these changes with confidence through personalized treatment plans and evidence-based healthcare support.Whether you're experiencing hot flashes, sleep disturbances, mood changes, or exploring hormone replacement therapy options, menopause specialists provide compassionate care designed to improve comfort, health, and quality of life.",
	heroImage: "/assets/menopause-care-specialist-womens-health-consultation-BgS7P8IP.webp",
	heroAlt: "Menopause care specialist providing women's hormonal health consultation",
	overviewImage: "/assets/menopause-specialist-hormonal-health-patient-consultation-C9dcmVz_.webp",
	overviewAlt: "Menopause specialist consulting with a patient about hormonal health and wellness",
	overviewDescription: "Menopause Care is a specialized area of women's healthcare focused on supporting women during perimenopause, menopause, and postmenopause. As estrogen and other hormone levels change, women may experience symptoms that affect daily life, sleep, emotional health, sexual wellness, and overall health.",
	overviewImportance: "Menopause specialists help patients understand their symptoms, evaluate treatment options, manage hormonal changes, and create individualized care plans that support long-term wellness and healthy aging.",
	conditionsTreated: "Menopause care specialists help manage hot flashes, night sweats, mood changes, sleep disturbances, hormonal fluctuations, vaginal dryness, sexual health concerns, and menopause-related wellness challenges.",
	whenToConsult: "Consider a menopause consultation if you're experiencing symptoms that interfere with daily life, have questions about hormone therapy, or want guidance navigating hormonal changes during midlife.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Menopause Symptom Management",
			description: "Comprehensive evaluation and treatment strategies for menopause-related symptoms."
		},
		{
			Icon: FiShield,
			title: "Hormone Replacement Therapy (HRT) Guidance",
			description: "Personalized discussions about HRT options, benefits, risks, and suitability."
		},
		{
			Icon: FiSearch,
			title: "Hormonal Health Assessments",
			description: "Evaluation of symptoms and hormone-related health concerns."
		},
		{
			Icon: FiMoon,
			title: "Sleep & Wellness Support",
			description: "Strategies to improve sleep quality, energy levels, and overall well-being."
		},
		{
			Icon: FiHeart,
			title: "Sexual Health Consultations",
			description: "Support for intimacy concerns, vaginal health, and sexual wellness during menopause."
		},
		{
			Icon: FiTrendingUp,
			title: "Healthy Aging Planning",
			description: "Long-term wellness strategies that support bone, heart, and overall health."
		}
	],
	benefits: [
		{
			Icon: FiHeart,
			title: "Improved Quality of Life",
			description: "Reduce symptom burden and improve daily comfort and well-being."
		},
		{
			Icon: FiActivity,
			title: "Better Symptom Control",
			description: "Receive personalized treatment recommendations based on your health needs."
		},
		{
			Icon: FiSearch,
			title: "Informed Treatment Decisions",
			description: "Understand available options and make confident healthcare choices."
		},
		{
			Icon: FiTrendingUp,
			title: "Long-Term Health Support",
			description: "Promote healthy aging and address wellness concerns beyond menopause."
		}
	],
	conditions: [
		{
			Icon: FiActivity,
			name: "Hot Flashes",
			desc: "Management of menopause-related hot flashes",
			path: "/women-health/menopause-care/hot-flashes"
		},
		{
			Icon: FiShield,
			name: "HRT Guidance",
			desc: "Hormone replacement therapy consultation",
			path: "/women-health/menopause-care/hrt-guidance"
		},
		{
			Icon: FiHeart,
			name: "Menopause Symptoms",
			desc: "Care for menopause-related symptoms",
			path: "/women-health/menopause-care/menopause-symptoms"
		}
	],
	faqs: [
		{
			question: "What is menopause?",
			answer: "Menopause is a natural stage of life that marks the end of menstrual cycles and reproductive years."
		},
		{
			question: "At what age does menopause usually occur?",
			answer: "Menopause commonly occurs between ages 45 and 55, although timing varies among individuals."
		},
		{
			question: "What is perimenopause?",
			answer: "Perimenopause is the transitional period leading up to menopause when hormone levels begin to change."
		},
		{
			question: "What are the most common menopause symptoms?",
			answer: "Common symptoms include hot flashes, night sweats, mood changes, sleep disturbances, and vaginal dryness."
		},
		{
			question: "What causes hot flashes?",
			answer: "Hot flashes are believed to result from hormonal changes affecting the body's temperature regulation system."
		},
		{
			question: "Can menopause affect sleep?",
			answer: "Yes. Many women experience insomnia, night sweats, or disrupted sleep during menopause."
		},
		{
			question: "What is hormone replacement therapy (HRT)?",
			answer: "HRT is a treatment option that may help manage certain menopause-related symptoms for eligible individuals."
		},
		{
			question: "Is HRT right for everyone?",
			answer: "No. Treatment decisions should be based on individual health history, symptoms, and personal preferences."
		},
		{
			question: "Can menopause affect mood?",
			answer: "Yes. Hormonal fluctuations may contribute to mood changes, irritability, and emotional symptoms."
		},
		{
			question: "Why does menopause affect sexual health?",
			answer: "Hormonal changes may influence vaginal comfort, libido, and overall sexual wellness."
		},
		{
			question: "What is postmenopause?",
			answer: "Postmenopause refers to the stage after menopause has occurred and menstrual periods have permanently stopped."
		},
		{
			question: "Can telehealth be used for menopause care?",
			answer: "Yes. Many menopause consultations and follow-up visits can be conducted virtually."
		},
		{
			question: "How long do menopause symptoms last?",
			answer: "The duration varies significantly between individuals and symptom types."
		},
		{
			question: "Can lifestyle changes help manage menopause symptoms?",
			answer: "Healthy nutrition, physical activity, stress management, and good sleep habits may support overall well-being."
		},
		{
			question: "Is menopause a medical condition?",
			answer: "No. Menopause is a natural life stage, though symptoms may benefit from medical support."
		},
		{
			question: "Can menopause affect long-term health?",
			answer: "Hormonal changes may influence bone health, heart health, and overall wellness over time."
		},
		{
			question: "When should I speak with a menopause specialist?",
			answer: "You should consider consulting a specialist if symptoms affect your quality of life or if you have questions about treatment options."
		},
		{
			question: "How can I schedule a menopause care consultation?",
			answer: "You can book an appointment online and connect with a menopause specialist through secure telemedicine services."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Experienced Women's Health Providers",
		description: "Receive support from healthcare professionals experienced in menopause and hormonal health."
	},
	{
		Icon: FiClock,
		title: "Fast Appointments",
		description: "Schedule consultations quickly and conveniently."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect securely from home through virtual healthcare services."
	},
	{
		Icon: FiUserCheck,
		title: "Personalized Treatment Plans",
		description: "Receive recommendations tailored to your symptoms, goals, and medical history."
	},
	{
		Icon: FiRefreshCw,
		title: "Ongoing Care Support",
		description: "Access continued guidance as your healthcare needs evolve."
	},
	{
		Icon: FiHeart,
		title: "Whole-Person Care",
		description: "Address physical, emotional, and lifestyle factors affecting menopause wellness."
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
function MenopauseCare({ data = SPECIALTY_DATA }) {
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
									children: "Women's Health"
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
							/* @__PURE__ */ jsx("p", { children: "Our menopause care specialists provide support for a wide range of menopause-related concerns and hormonal health needs." })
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
								children: "Connect with a menopause care specialist for personalized support, symptom management, hormonal health guidance, and treatment recommendations designed to help you thrive through every stage of menopause."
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
export { MenopauseCare as default };
