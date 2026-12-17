import { o as FAQ, u as SEO } from "../entry-server.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCalendar, FiCheckCircle, FiClock, FiHeart, FiMonitor, FiRefreshCw, FiSearch, FiShield, FiTarget, FiTrendingUp, FiUserCheck, FiUsers } from "react-icons/fi";
import "react-icons/md";
import "react-icons/gi";
//#endregion
//#region src/pages/Specialty/Women'sHealth/ObstetricsGynaecology.jsx
var SPECIALTY_DATA = {
	slug: "obstetrics-and-gynaecology",
	name: "Obstetrics & Gynaecology (OB-GYN)",
	categoryId: "women",
	tagline: "Comprehensive Women's Healthcare for Every Stage of Life.",
	heroDescription: "Obstetrics & Gynaecology (OB-GYN) focuses on women's reproductive health, pregnancy care, hormonal wellness, fertility support, and gynecological conditions. From adolescence through menopause, OB-GYN specialists provide personalized healthcare designed to support physical, reproductive, and emotional well-being.Whether you're managing menstrual concerns, planning a pregnancy, exploring birth control options, addressing fertility challenges, or seeking routine gynecological care, our specialists are here to help.",
	heroImage: "/assets/obstetrics-gynaecology-ob-gyn-womens-health-specialist-consultation-Cy-aJfdt.webp",
	heroAlt: "OB-GYN specialist providing women's healthcare consultation for pregnancy, fertility, reproductive health, and gynecological care",
	overviewImage: "/assets/ob-gyn-womens-health-examination-reproductive-care-D8zl4SKu.webp",
	overviewAlt: "OB-GYN specialist performing a women's reproductive health examination and gynecological consultation",
	overviewDescription: "OB-GYN specialists provide care for menstrual disorders, PCOS, fertility concerns, pregnancy care, birth control management, pelvic pain, vaginal infections, hormonal health concerns, and reproductive wellness.",
	overviewImportance: "Consider an OB-GYN consultation if you're experiencing menstrual irregularities, pelvic pain, fertility concerns, vaginal symptoms, pregnancy-related questions, hormonal changes, or need preventive women's healthcare.",
	conditionsTreated: "Menopause care specialists help manage hot flashes, night sweats, mood changes, sleep disturbances, hormonal fluctuations, vaginal dryness, sexual health concerns, and menopause-related wellness challenges.",
	whenToConsult: "Consider a menopause consultation if you're experiencing symptoms that interfere with daily life, have questions about hormone therapy, or want guidance navigating hormonal changes during midlife.",
	keyServices: [
		{
			Icon: FiHeart,
			title: "Women's Wellness Exams",
			description: "Routine reproductive health evaluations and preventive screenings."
		},
		{
			Icon: FiShield,
			title: "Birth Control Counseling",
			description: "Personalized contraceptive guidance and family planning support."
		},
		{
			Icon: FiActivity,
			title: "Fertility Evaluations",
			description: "Assessment and support for fertility concerns and reproductive planning."
		},
		{
			Icon: FiCalendar,
			title: "Pregnancy Care Support",
			description: "Prenatal guidance and ongoing pregnancy-related healthcare consultations."
		},
		{
			Icon: FiSearch,
			title: "Hormonal Health Management",
			description: "Evaluation and support for hormonal imbalances and reproductive health concerns."
		},
		{
			Icon: FiUsers,
			title: "Gynecological Care",
			description: "Comprehensive care for menstrual, vaginal, pelvic, and reproductive health conditions."
		}
	],
	benefits: [
		{
			Icon: FiHeart,
			title: "Reproductive Health Support",
			description: "Receive expert guidance for fertility, pregnancy, and gynecological wellness."
		},
		{
			Icon: FiSearch,
			title: "Early Detection",
			description: "Identify health concerns before they become more serious."
		},
		{
			Icon: FiUserCheck,
			title: "Personalized Care",
			description: "Treatment plans tailored to your age, symptoms, and health goals."
		},
		{
			Icon: FiTrendingUp,
			title: "Lifelong Women's Health",
			description: "Support through adolescence, reproductive years, pregnancy, and menopause."
		}
	],
	conditions: [
		{
			Icon: FiShield,
			name: "Irregular Periods",
			desc: "Evaluation of menstrual cycle irregularities",
			path: "/women-health/obstetrics-and-gynaecology/irregular-periods"
		},
		{
			Icon: FiUserCheck,
			name: "Birth Control",
			desc: "Contraception counseling and guidance",
			path: "/women-health/obstetrics-and-gynaecology/birth-control-consultation"
		},
		{
			Icon: FiActivity,
			name: "PCOS",
			desc: "Management of polycystic ovary syndrome",
			path: "/women-health/obstetrics-and-gynaecology/pcos"
		},
		{
			Icon: FiCalendar,
			name: "Bacterial Vaginosis",
			desc: "Diagnosis and treatment guidance",
			path: "/women-health/obstetrics-and-gynaecology/bacterial-vaginosis"
		},
		{
			Icon: FiHeart,
			name: "Menstrual Cramps",
			desc: "Relief and management of period pain",
			path: "/women-health/obstetrics-and-gynaecology/menstrual-cramps"
		},
		{
			Icon: FiTarget,
			name: "Pelvic Pain",
			desc: "Assessment of pelvic discomfort and pain",
			path: "/women-health/obstetrics-and-gynaecology/pelvic-pain"
		},
		{
			Icon: FiActivity,
			name: "Prenatal Consultation",
			desc: "Virtual prenatal care and guidance",
			path: "/women-health/obstetrics-and-gynaecology/prenatal-consultation"
		},
		{
			Icon: FiHeart,
			name: "Fertility Concerns",
			desc: "Consultation for fertility and conception",
			path: "/women-health/obstetrics-and-gynaecology/fertility-concerns"
		},
		{
			Icon: FiActivity,
			name: "Vaginal Yeast Infection",
			desc: "Itching, irritation, and vaginal discomfort",
			path: "/women-health/obstetrics-and-gynaecology/vaginal-yeast-infection"
		}
	],
	faqs: [
		{
			question: "What does an OB-GYN specialize in?",
			answer: "An OB-GYN specializes in women's reproductive health, pregnancy care, fertility, hormonal health, and gynecological conditions."
		},
		{
			question: "How often should I see an OB-GYN?",
			answer: "Routine wellness visits are generally recommended, though frequency may vary based on age, health history, and individual needs."
		},
		{
			question: "What causes irregular periods?",
			answer: "Irregular periods may be influenced by hormonal changes, stress, medical conditions, lifestyle factors, or reproductive health concerns."
		},
		{
			question: "What is PCOS?",
			answer: "Polycystic Ovary Syndrome (PCOS) is a hormonal condition that can affect menstrual cycles, fertility, and overall health."
		},
		{
			question: "When should I seek help for fertility concerns?",
			answer: "Many individuals seek evaluation after experiencing difficulty conceiving despite regular attempts over time."
		},
		{
			question: "What happens during a birth control consultation?",
			answer: "A provider reviews your health history, goals, and preferences to discuss appropriate contraceptive options."
		},
		{
			question: "What is bacterial vaginosis?",
			answer: "Bacterial vaginosis is a common vaginal condition caused by an imbalance of naturally occurring bacteria."
		},
		{
			question: "How can an OB-GYN help with painful periods?",
			answer: "Specialists can evaluate underlying causes and recommend treatment options to improve symptom management."
		},
		{
			question: "What causes pelvic pain?",
			answer: "Pelvic pain may be associated with reproductive, hormonal, urinary, gastrointestinal, or musculoskeletal conditions."
		},
		{
			question: "When should I schedule a prenatal consultation?",
			answer: "Prenatal consultations are beneficial when planning pregnancy or after learning you are pregnant."
		},
		{
			question: "What are common symptoms of a yeast infection?",
			answer: "Symptoms may include itching, irritation, discomfort, redness, and abnormal discharge."
		},
		{
			question: "Can telehealth be used for OB-GYN consultations?",
			answer: "Yes. Many women's health concerns can be discussed through secure virtual healthcare services."
		},
		{
			question: "What is family planning?",
			answer: "Family planning involves making informed decisions about pregnancy timing, contraception, and reproductive goals."
		},
		{
			question: "Can hormonal imbalances affect fertility?",
			answer: "Hormonal changes can sometimes influence ovulation, menstrual cycles, and reproductive health."
		},
		{
			question: "What women's health concerns are commonly treated through telemedicine?",
			answer: "Many non-emergency concerns, including menstrual issues, contraception counseling, fertility discussions, and symptom evaluations, can be addressed virtually."
		},
		{
			question: "Can an OB-GYN help during menopause transitions?",
			answer: "Yes. OB-GYN specialists often provide support for hormonal changes and symptoms experienced during menopause."
		},
		{
			question: "What should I prepare before an OB-GYN appointment?",
			answer: "Be ready to discuss symptoms, menstrual history, medications, reproductive goals, and any health concerns."
		},
		{
			question: "Is preventive gynecological care important?",
			answer: "Yes. Preventive care supports early detection, reproductive wellness, and long-term health."
		},
		{
			question: "Can OB-GYN specialists help with pregnancy planning?",
			answer: "Yes. They provide guidance regarding fertility, prenatal health, nutrition, and pregnancy preparation."
		},
		{
			question: "How can I schedule an OB-GYN consultation?",
			answer: "You can book an appointment online and connect with an experienced OB-GYN specialist through secure telemedicine services."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Experienced Women's Health Specialists",
		description: "Receive care from providers experienced in gynecology, fertility, and reproductive health."
	},
	{
		Icon: FiClock,
		title: "Fast Appointments",
		description: "Schedule consultations quickly and conveniently."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Access women's healthcare services securely from home."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Receive assistance understanding healthcare coverage and care options."
	},
	{
		Icon: FiUserCheck,
		title: "Personalized Treatment Plans",
		description: "Every care plan is tailored to your symptoms, goals, and health history."
	},
	{
		Icon: FiRefreshCw,
		title: "Continuity of Care",
		description: "Receive ongoing support through every stage of your reproductive health journey."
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
function ObstetricsGynaecology({ data = SPECIALTY_DATA }) {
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
							/* @__PURE__ */ jsx("p", { children: "Our OB-GYN specialists provide expert care for a wide range of reproductive and gynecological health concerns." })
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced OB-GYN specialists with advanced telemedicine technology to provide convenient, compassionate, and personalized women's healthcare." })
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
									"Ready to Connect with an",
									/* @__PURE__ */ jsx("span", { children: data.name }),
									" Specialist?"
								]
							}),
							/* @__PURE__ */ jsx("p", {
								className: "sp-cta__sub",
								children: "Whether you're seeking fertility support, pregnancy guidance, menstrual health care, contraception counseling, or routine women's healthcare, our specialists are here to help you achieve your health goals with confidence and compassion."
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
export { ObstetricsGynaecology as default };
