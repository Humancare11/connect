import { o as FAQ, u as SEO } from "../entry-server.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCalendar, FiCheckCircle, FiClock, FiHeart, FiMonitor, FiRefreshCw, FiShield, FiTarget, FiTool, FiUserCheck, FiUsers } from "react-icons/fi";
import { MdOutlineSpa } from "react-icons/md";
import "react-icons/gi";
//#endregion
//#region src/pages/Specialty/Women'sHealth/LactationConsulting.jsx
var SPECIALTY_DATA = {
	slug: "lactation-consulting",
	name: "Lactation Consulting",
	categoryId: "women",
	tagline: "Expert Breastfeeding Support for Parents and Babies.",
	heroDescription: "Lactation Consulting provides professional support for breastfeeding, infant feeding, milk supply concerns, and feeding challenges experienced during the postpartum period. Whether you're a first-time parent or have previous breastfeeding experience, lactation specialists help you navigate feeding concerns with confidence and personalized care. From improving latch techniques to addressing milk supply concerns and planning weaning transitions, lactation consultants provide evidence-based guidance designed to support both parent and baby.",
	heroImage: "/assets/lactation-consulting-breastfeeding-support-BWEQX0pp.webp",
	heroAlt: "Lactation consultant providing breastfeeding support and infant feeding guidance to a new mother",
	overviewImage: "/assets/lactation-consant-breastfeeding-consultation-DJZ2_EKt.webp",
	overviewAlt: "Lactation consultant assisting a mother with breastfeeding techniques during a consultation",
	overviewDescription: "Lactation Consulting is a specialized healthcare service focused on supporting breastfeeding families through education, assessment, and personalized feeding guidance. Lactation consultants help parents overcome common breastfeeding challenges, improve feeding experiences, and ensure babies receive adequate nutrition during early development.",
	overviewImportance: "Support may include breastfeeding assessments, feeding technique guidance, milk supply evaluations, pumping recommendations, and assistance with transitioning between feeding stages.",
	conditionsTreated: "Lactation consultants commonly help with latch difficulties, low milk supply concerns, nipple discomfort, breastfeeding challenges, pumping support, infant feeding questions, and weaning transitions.",
	whenToConsult: "Consider a lactation consultation if breastfeeding is painful, your baby has difficulty feeding, you are concerned about milk supply, experiencing nipple pain, or need guidance with pumping or weaning.",
	keyServices: [
		{
			Icon: FiHeart,
			title: "Breastfeeding Assessments",
			description: "Comprehensive evaluations of breastfeeding techniques, feeding effectiveness, and infant feeding patterns."
		},
		{
			Icon: FiTarget,
			title: "Latch Support",
			description: "Personalized guidance to improve infant latch and feeding comfort."
		},
		{
			Icon: FiActivity,
			title: "Milk Supply Evaluations",
			description: "Assessment of milk production concerns and strategies to support healthy breastfeeding."
		},
		{
			Icon: FiTool,
			title: "Pumping Guidance",
			description: "Recommendations for breast pump use, milk storage, and feeding schedules."
		},
		{
			Icon: FiRefreshCw,
			title: "Weaning Support",
			description: "Step-by-step guidance for transitioning from breastfeeding to other feeding methods."
		},
		{
			Icon: MdOutlineSpa,
			title: "Postpartum Feeding Education",
			description: "Practical education and support for breastfeeding success during the postpartum period."
		}
	],
	benefits: [
		{
			Icon: FiHeart,
			title: "Improved Feeding Success",
			description: "Receive expert support that promotes effective feeding and infant nutrition."
		},
		{
			Icon: FiUserCheck,
			title: "Increased Parent Confidence",
			description: "Gain reassurance and practical strategies for common breastfeeding concerns."
		},
		{
			Icon: FiShield,
			title: "Enhanced Comfort",
			description: "Address pain, discomfort, and feeding challenges more effectively."
		},
		{
			Icon: FiUsers,
			title: "Personalized Support",
			description: "Receive guidance tailored to your baby's needs and feeding goals."
		}
	],
	conditions: [
		{
			Icon: FiTarget,
			name: "Low Milk Supply",
			desc: "Support for breastfeeding milk production",
			path: "/women-health/lactation-consulting/low-milk-supply"
		},
		{
			Icon: FiActivity,
			name: "Latch Problems",
			desc: "Breastfeeding latch assessment and guidance",
			path: "/women-health/lactation-consulting/latch-problems"
		},
		{
			Icon: FiShield,
			name: "Nipple Pain",
			desc: "Evaluation and treatment of breastfeeding pain",
			path: "/women-health/lactation-consulting/nipple-pain"
		},
		{
			Icon: FiRefreshCw,
			name: "Weaning Guidance",
			desc: "Support for transitioning from breastfeeding",
			path: "/women-health/lactation-consulting/weaning-guidance"
		}
	],
	faqs: [
		{
			question: "What is a lactation consultant?",
			answer: "A lactation consultant is a healthcare professional who specializes in breastfeeding and infant feeding support."
		},
		{
			question: "When should I schedule a lactation consultation?",
			answer: "You can seek support during pregnancy, immediately after birth, or anytime breastfeeding concerns arise."
		},
		{
			question: "What causes latch problems?",
			answer: "Latch difficulties can occur for various reasons involving feeding technique, infant positioning, or feeding coordination."
		},
		{
			question: "How can I tell if my baby is feeding effectively?",
			answer: "A lactation consultant can evaluate feeding patterns, weight gain, and feeding efficiency."
		},
		{
			question: "What causes low milk supply?",
			answer: "Milk supply concerns can be influenced by feeding frequency, health factors, hydration, stress, and other variables."
		},
		{
			question: "Is nipple pain normal during breastfeeding?",
			answer: "Some discomfort may occur initially, but persistent pain should be evaluated by a professional."
		},
		{
			question: "Can telehealth be used for lactation support?",
			answer: "Yes. Many breastfeeding concerns can be effectively addressed through virtual consultations."
		},
		{
			question: "What is weaning?",
			answer: "Weaning is the gradual transition from breastfeeding to alternative feeding methods."
		},
		{
			question: "Can lactation consultants help with pumping?",
			answer: "Yes. Consultants can provide guidance regarding pumping schedules, techniques, and milk storage."
		},
		{
			question: "What is combination feeding?",
			answer: "Combination feeding involves using breastfeeding alongside formula feeding or other supplemental feeding methods."
		},
		{
			question: "Can I breastfeed after returning to work?",
			answer: "Many parents successfully continue breastfeeding while working with proper planning and support."
		},
		{
			question: "How often should newborns feed?",
			answer: "Feeding frequency varies depending on age, growth needs, and individual circumstances."
		},
		{
			question: "Can stress affect milk supply?",
			answer: "Stress may influence breastfeeding experiences and should be discussed during consultations."
		},
		{
			question: "What should I do if breastfeeding becomes painful?",
			answer: "Persistent discomfort should be evaluated to identify and address potential causes."
		},
		{
			question: "Is lactation support only for first-time parents?",
			answer: "No. Parents at any stage of their breastfeeding journey may benefit from professional support."
		},
		{
			question: "Can lactation consultants help with feeding transitions?",
			answer: "Yes. They provide guidance for weaning and other feeding transitions."
		},
		{
			question: "What should I bring to a lactation consultation?",
			answer: "Be prepared to discuss feeding patterns, concerns, health history, and your feeding goals."
		},
		{
			question: "How can I schedule a lactation consultation?",
			answer: "You can book an appointment online and connect with a lactation specialist through secure telemedicine services."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Experienced Lactation Specialists",
		description: "Receive guidance from professionals trained in breastfeeding and infant feeding support."
	},
	{
		Icon: FiClock,
		title: "Fast Appointments",
		description: "Schedule consultations quickly during critical feeding stages."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect securely from home for convenient breastfeeding support."
	},
	{
		Icon: FiHeart,
		title: "Family-Centered Care",
		description: "Receive care designed around the needs of both parent and baby."
	},
	{
		Icon: FiUserCheck,
		title: "Personalized Feeding Plans",
		description: "Every recommendation is tailored to your feeding goals and circumstances."
	},
	{
		Icon: FiRefreshCw,
		title: "Ongoing Support",
		description: "Access continued guidance throughout your breastfeeding and weaning journey."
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
function LactationConsulting({ data = SPECIALTY_DATA }) {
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
									children: "Women's Health "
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
							/* @__PURE__ */ jsx("p", { children: "Our lactation consultants provide support for a wide range of breastfeeding and infant feeding concerns." })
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
								children: "Connect with a lactation consultant for personalized breastfeeding guidance, milk supply support, latch assessments, pumping recommendations, and weaning assistance. Get expert help to support a healthy feeding journey for you and your baby."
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
export { LactationConsulting as default };
