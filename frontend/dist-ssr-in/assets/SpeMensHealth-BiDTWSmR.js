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
//#region src/pages/Specialty/MensHealth/SpeMensHealth.jsx
var SPECIALTY_DATA = {
	slug: "mens-health",
	name: "Men's Health",
	categoryId: "men",
	tagline: "Personalized Healthcare Designed for Men's Unique Health Needs.",
	heroDescription: "Men's health specialists focus on the physical, hormonal, sexual, and preventive healthcare needs of men throughout every stage of life. From managing hormone imbalances and sexual wellness concerns to supporting prostate health and healthy aging, men's health care provides personalized treatment plans that help men feel their best and maintain long-term wellness.",
	heroImage: "/assets/mens-health-specialist-consultation-D2WOvi6K.webp",
	heroAlt: "Men's health specialist consulting with a male patient about preventive care, hormone health, and overall wellness",
	overviewImage: "/assets/mens-health-wellness-consultation-TPckzeml.webp",
	overviewAlt: "Men's health specialist providing a personalized wellness and preventive healthcare consultation",
	overviewDescription: "Men's Health is a specialized area of healthcare dedicated to preventing, diagnosing, and treating conditions that commonly affect men. These services focus on sexual health, hormone balance, reproductive wellness, prostate care, preventive screenings, and age-related health concerns.",
	overviewImportance: "Regular men's health evaluations can help identify health risks early, improve quality of life, support physical performance, and promote healthy aging. By addressing concerns proactively, men can maintain better overall health, energy levels, and long-term wellness.",
	conditionsTreated: "Men's health specialists diagnose and manage erectile dysfunction, low testosterone, low libido, prostate concerns, hair loss, fertility issues, urinary symptoms, and other health conditions affecting men's well-being.",
	whenToConsult: "Schedule a men's health consultation if you experience changes in sexual function, hormone-related symptoms, hair loss, urinary concerns, fatigue, reduced energy levels, fertility issues, or would like preventive health screening and wellness guidance.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Men's Wellness Evaluations",
			description: "Comprehensive health assessments focused on preventive care, risk factors, and long-term wellness."
		},
		{
			Icon: FiThermometer,
			title: "Hormone Health & Testosterone Management",
			description: "Evaluation and treatment of hormonal imbalances affecting energy, mood, muscle health, and sexual wellness."
		},
		{
			Icon: MdOutlineVaccines,
			title: "Sexual Health Support",
			description: "Personalized care for erectile dysfunction, low libido, performance concerns, and men's sexual health needs."
		},
		{
			Icon: FiDroplet,
			title: "Prostate Health Monitoring",
			description: "Routine screenings, evaluations, and preventive care for prostate-related health concerns."
		},
		{
			Icon: MdOutlineSpa,
			title: "Fertility & Reproductive Health Consultations",
			description: "Assessment of male reproductive health, fertility concerns, and family planning goals."
		},
		{
			Icon: FiUsers,
			title: "Healthy Aging & Lifestyle Optimization",
			description: "Guidance on fitness, nutrition, sleep, stress management, and strategies to support healthy aging."
		}
	],
	benefits: [
		{
			Icon: FiSearch,
			title: "Improved Quality of Life",
			description: "Address common health concerns that impact confidence, energy, relationships, and overall well-being."
		},
		{
			Icon: FiTrendingUp,
			title: "Hormonal Balance",
			description: "Support healthy testosterone levels and improve physical, mental, and emotional wellness."
		},
		{
			Icon: FiShield,
			title: "Preventive Healthcare",
			description: "Identify health risks early through screenings, evaluations, and proactive medical care."
		},
		{
			Icon: FiHeart,
			title: "Healthy Aging",
			description: "Receive personalized strategies to maintain strength, vitality, and wellness as you age."
		}
	],
	conditions: [
		{
			Icon: FiActivity,
			name: "Erectile Dysfunction",
			desc: "Difficulty getting or maintaining erections",
			path: "/mens-health/men-health/erectile-dysfunction"
		},
		{
			Icon: FiTrendingUp,
			name: "Low Testosterone Symptoms",
			desc: "Low hormone levels affecting energy",
			path: "/mens-health/men-health/low-testosterone-symptoms"
		},
		{
			Icon: FiHeart,
			name: "Hair Loss",
			desc: "Thinning hair and excessive shedding",
			path: "/mens-health/men-health/hair-loss"
		},
		{
			Icon: FiZap,
			name: "Low Libido",
			desc: "Support for changes in sexual desire",
			path: "/mens-health/men-health/low-libido"
		},
		{
			Icon: FiShield,
			name: "Prostate Health",
			desc: "Common concerns affecting prostate function",
			path: "/mens-health/men-health/prostate-health"
		}
	],
	faqs: [
		{
			question: "What is men's health care?",
			answer: "Men's health care focuses on preventing, diagnosing, and treating health conditions that commonly affect men throughout different stages of life."
		},
		{
			question: "What conditions do men's health specialists treat?",
			answer: "They commonly treat erectile dysfunction, low testosterone, low libido, prostate concerns, fertility issues, hair loss, and preventive health needs."
		},
		{
			question: "When should I see a men's health specialist?",
			answer: "If you experience hormone-related symptoms, sexual health concerns, urinary issues, hair loss, or changes in energy levels, a consultation may be beneficial."
		},
		{
			question: "What are symptoms of low testosterone?",
			answer: "Symptoms may include fatigue, reduced energy, low libido, mood changes, decreased muscle mass, and difficulty concentrating."
		},
		{
			question: "Can low testosterone affect overall health?",
			answer: "Yes. Testosterone levels can impact energy, mood, physical performance, sexual health, and overall well-being."
		},
		{
			question: "What causes erectile dysfunction?",
			answer: "Erectile dysfunction may result from medical conditions, stress, hormonal imbalances, medications, lifestyle factors, or aging."
		},
		{
			question: "Is hair loss common in men?",
			answer: "Yes. Male pattern hair loss is one of the most common health concerns affecting men."
		},
		{
			question: "Why is prostate health important?",
			answer: "Regular prostate evaluations can help identify concerns early and support long-term urinary and reproductive health."
		},
		{
			question: "Can men's health specialists help with fertility concerns?",
			answer: "Yes. Specialists evaluate reproductive health, hormone levels, and other factors that may affect fertility."
		},
		{
			question: "What causes low libido?",
			answer: "Low libido may be influenced by hormone changes, stress, relationship factors, sleep issues, or medical conditions."
		},
		{
			question: "How often should men have preventive health screenings?",
			answer: "Screening recommendations vary by age, family history, and risk factors, but regular evaluations are important."
		},
		{
			question: "Are men's health consultations confidential?",
			answer: "Yes. All consultations are conducted with strict privacy and confidentiality standards."
		},
		{
			question: "Can telehealth be used for men's health appointments?",
			answer: "Yes. Many men's health concerns can be evaluated and managed through secure virtual consultations."
		},
		{
			question: "What are common signs of hormone imbalance in men?",
			answer: "Fatigue, low libido, mood changes, weight gain, reduced muscle mass, and decreased motivation are common symptoms."
		},
		{
			question: "Can lifestyle changes improve men's health?",
			answer: "Healthy nutrition, regular exercise, quality sleep, and stress management can significantly improve overall health."
		},
		{
			question: "What is included in a men's wellness evaluation?",
			answer: "A wellness evaluation may include health screenings, hormone assessments, risk factor reviews, and preventive care recommendations."
		},
		{
			question: "What is healthy aging for men?",
			answer: "Healthy aging focuses on maintaining physical, mental, sexual, and emotional wellness as men get older."
		},
		{
			question: "How can I schedule an appointment with a men's health specialist?",
			answer: "You can book an appointment online and connect with a qualified men's health specialist through virtual or in-person care options."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Board-Certified Specialists",
		description: "Receive care from experienced providers trained in men's health and wellness."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule consultations quickly with convenient appointment availability."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect with specialists from anywhere through secure virtual healthcare visits."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Our team helps navigate coverage, authorizations, and healthcare benefits."
	},
	{
		Icon: FiHeart,
		title: "Personalized Care",
		description: "Receive customized treatment plans tailored to your goals, symptoms, and health history."
	},
	{
		Icon: FiGlobe,
		title: "Nationwide Provider Network",
		description: "Access trusted specialists and coordinated healthcare services through a broad provider network."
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
function SpeMensHealth({ data = SPECIALTY_DATA }) {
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
									children: "Men's Health"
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
								" specialists provide expert care for a wide range of conditions affecting hormonal health, sexual wellness, reproductive health, and overall well-being."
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced men's health specialists with advanced technology to make healthcare more accessible, convenient, and personalized." })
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
								children: "Book an appointment with an experienced men's health specialist and receive personalized care for hormone health, sexual wellness, preventive care, and healthy aging. Virtual and in-person appointment options are available."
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
export { SpeMensHealth as default };
