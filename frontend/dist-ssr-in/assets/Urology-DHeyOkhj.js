import { o as FAQ, u as SEO } from "../entry-server.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCalendar, FiCheckCircle, FiDroplet, FiGlobe, FiHeart, FiMonitor, FiSearch, FiShield, FiTarget, FiThermometer, FiTrendingUp, FiUsers, FiZap } from "react-icons/fi";
import { MdOutlineSpa, MdOutlineVaccines } from "react-icons/md";
import "react-icons/gi";
//#endregion
//#region src/pages/Specialty/MensHealth/Urology.jsx
var SPECIALTY_DATA = {
	slug: "urology",
	name: "Urology",
	categoryId: "men",
	tagline: "Expert Care for Urinary and Reproductive Health.",
	heroDescription: "Urology specialists diagnose and treat conditions affecting the urinary tract, kidneys, bladder, and male reproductive system. From urinary tract infections and kidney stones to bladder concerns and urinary incontinence, urology care helps patients maintain healthy urinary function, prevent complications, and improve overall quality of life.",
	heroImage: "/assets/urology-specialist-urinary-kidney-care-BzYz02WU.webp",
	heroAlt: "Urology specialist providing diagnosis and treatment for kidney, bladder, urinary tract, and male reproductive health conditions",
	overviewImage: "/assets/board-certified-urology-specialist-consultation-BDbAcAbf.webp",
	overviewAlt: "Board-certified urology specialist consulting with a patient about urinary and kidney health",
	overviewDescription: "Urology is a medical specialty focused on diagnosing, treating, and preventing conditions affecting the urinary system, including the kidneys, bladder, ureters, and urethra. Urologists also provide care for male reproductive health concerns and urinary conditions that can impact daily comfort and overall wellness.",
	overviewImportance: "Through comprehensive evaluations, diagnostic testing, personalized treatment plans, and preventive care, urology specialists help patients manage urinary symptoms, protect kidney health, and improve long-term urinary function.",
	conditionsTreated: "Urology specialists diagnose and manage bladder problems, kidney stones, urinary tract infections, urinary incontinence, blood in urine, and other urinary health conditions.",
	whenToConsult: "Schedule a consultation if you experience painful urination, blood in urine, urinary leakage, frequent urination, kidney stone symptoms, bladder concerns, or recurring urinary tract infections.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Urinary Health Evaluations",
			description: "Comprehensive assessments for urinary symptoms, bladder concerns, and kidney-related conditions."
		},
		{
			Icon: FiThermometer,
			title: "Kidney Stone Management",
			description: "Diagnosis, treatment recommendations, and preventive strategies for kidney stone care."
		},
		{
			Icon: MdOutlineVaccines,
			title: "Bladder Function Assessment",
			description: "Evaluation of bladder control issues, urinary frequency, urgency, and urinary retention."
		},
		{
			Icon: FiDroplet,
			title: "UTI Diagnosis & Treatment",
			description: "Care for urinary tract infections and recurrent urinary symptoms."
		},
		{
			Icon: MdOutlineSpa,
			title: "Male Urological Health Support",
			description: "Evaluation and management of urinary and reproductive health concerns affecting men."
		},
		{
			Icon: FiUsers,
			title: "Preventive Urology Care",
			description: "Routine screenings and wellness strategies to maintain urinary tract and kidney health."
		}
	],
	benefits: [
		{
			Icon: FiSearch,
			title: "Early Detection",
			description: "Identify urinary and kidney conditions before they become more serious."
		},
		{
			Icon: FiTrendingUp,
			title: "Improved Comfort",
			description: "Reduce symptoms such as pain, urgency, frequency, and urinary discomfort."
		},
		{
			Icon: FiShield,
			title: "Better Kidney Health",
			description: "Protect kidney function through early diagnosis and ongoing monitoring."
		},
		{
			Icon: FiHeart,
			title: "Enhanced Quality of Life",
			description: "Improve daily comfort, confidence, and overall urinary health."
		}
	],
	conditions: [
		{
			Icon: FiActivity,
			name: "Urinary Incontinence",
			desc: "Spinning sensation and balance issues",
			path: "/mens-health/urology/urinary-incontinence"
		},
		{
			Icon: FiDroplet,
			name: "Urinary Tract Infections (UTI)",
			desc: "Relief for sore throat and swollen tonsils",
			path: "/mens-health/urology/urinary-tract-infection"
		},
		{
			Icon: FiShield,
			name: "Kidney Stones",
			desc: "Fever and illness in children",
			path: "/mens-health/urology/kidney-stones"
		},
		{
			Icon: FiTarget,
			name: "Bladder problems",
			desc: "Red, itchy, irritated skin in kids",
			path: "/mens-health/urology/bladder-problems"
		},
		{
			Icon: FiAlertCircle,
			name: "Prostate Health",
			desc: "Common concerns affecting prostate function",
			path: "/mens-health/men-health/prostate-health"
		}
	],
	faqs: [
		{
			question: "What is urology?",
			answer: "Urology is the medical specialty focused on conditions affecting the urinary tract, kidneys, bladder, and male reproductive system."
		},
		{
			question: "What conditions do urologists treat?",
			answer: "Urologists commonly treat kidney stones, urinary tract infections, urinary incontinence, bladder problems, blood in urine, and urinary symptoms."
		},
		{
			question: "When should I see a urologist?",
			answer: "You should consult a urologist if you experience urinary symptoms, blood in urine, kidney stone symptoms, urinary leakage, or recurrent infections."
		},
		{
			question: "What causes blood in urine?",
			answer: "Blood in urine can be caused by infections, kidney stones, bladder conditions, or other urinary tract disorders."
		},
		{
			question: "What are the symptoms of kidney stones?",
			answer: "Symptoms may include severe side pain, nausea, blood in urine, painful urination, and urinary urgency."
		},
		{
			question: "What is urinary incontinence?",
			answer: "Urinary incontinence is the loss of bladder control that may cause accidental urine leakage."
		},
		{
			question: "What causes urinary tract infections?",
			answer: "UTIs are usually caused by bacteria entering the urinary tract and multiplying within the system."
		},
		{
			question: "Are urinary tract infections common?",
			answer: "Yes. UTIs are among the most common urinary conditions and can affect both men and women."
		},
		{
			question: "Why do I urinate frequently?",
			answer: "Frequent urination may be related to infections, bladder conditions, medications, diabetes, or other health concerns."
		},
		{
			question: "Can kidney stones be prevented?",
			answer: "In many cases, hydration, dietary changes, and medical guidance can help reduce the risk of kidney stones."
		},
		{
			question: "What causes urinary urgency?",
			answer: "Urinary urgency may result from infections, bladder irritation, overactive bladder, or other urinary conditions."
		},
		{
			question: "Can urologists treat recurring UTIs?",
			answer: "Yes. Urologists can evaluate underlying causes and develop treatment plans to reduce recurrence."
		},
		{
			question: "Are telehealth appointments available for urology?",
			answer: "Yes. Many consultations, follow-up visits, and symptom evaluations can be conducted through secure telehealth appointments."
		},
		{
			question: "How are bladder problems diagnosed?",
			answer: "Diagnosis may include medical history review, symptom evaluation, physical examination, and diagnostic testing."
		},
		{
			question: "Can urology specialists help with men's health concerns?",
			answer: "Yes. Urologists commonly evaluate and manage male urinary and reproductive health conditions."
		},
		{
			question: "What are common signs of urinary problems?",
			answer: "Common symptoms include painful urination, urgency, frequency, blood in urine, leakage, and pelvic discomfort."
		},
		{
			question: "How can I maintain urinary health?",
			answer: "Stay hydrated, practice healthy lifestyle habits, seek prompt treatment for infections, and attend regular health screenings."
		},
		{
			question: "How can I schedule an appointment with a urology specialist?",
			answer: "You can book an appointment online and connect with a qualified urology specialist through virtual or in-person care options."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Board-Certified Specialists",
		description: "Receive care from experienced providers specializing in urinary and kidney health."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule consultations quickly with convenient appointment availability."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect securely with specialists through virtual consultations and follow-up visits."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Receive assistance understanding healthcare coverage, authorizations, and billing-related questions."
	},
	{
		Icon: FiHeart,
		title: "Personalized Care",
		description: "Benefit from individualized treatment plans tailored to your symptoms and health goals."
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
function Urology({ data = SPECIALTY_DATA }) {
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
								" specialists diagnose and manage a wide range of urinary tract, kidney, bladder, and male reproductive health conditions."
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced urology specialists with advanced technology to make urinary healthcare more accessible, convenient, and personalized." })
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
								children: "Get expert care for urinary symptoms, kidney concerns, bladder health, and preventive urological care. Schedule an appointment today and receive personalized treatment designed to improve your health and quality of life."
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
export { Urology as default };
