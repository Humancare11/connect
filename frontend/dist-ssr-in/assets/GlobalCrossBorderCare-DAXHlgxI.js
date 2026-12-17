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
//#region src/pages/Specialty/TravelAndGlobalCare/GlobalCrossBorderCare.jsx
var SPECIALTY_DATA = {
	slug: "global-cross-border-care",
	name: "Global Cross-Border Care",
	categoryId: "travel",
	tagline: "Healthcare Support Wherever Life Takes You.",
	heroDescription: "Global Cross-Border Care helps patients access trusted medical guidance, specialist consultations, medication support, and healthcare coordination across countries and regions. Whether you're traveling, living abroad, relocating internationally, or seeking medical guidance from another country, our healthcare professionals provide convenient access to quality care through secure telemedicine services. With personalized support and international care coordination, patients can stay connected to healthcare providers no matter where they are in the world.",
	heroImage: "/assets/aglobal-cross-border-care-telemedicine-consultation-BH3YpYnJ.webp",
	heroAlt: "Global Cross-Border Care telemedicine consultation with international healthcare specialists",
	overviewImage: "/assets/global-cross-border-healthcare-support-specialists-CgwEOrqC.webp",
	overviewAlt: "Healthcare specialists providing global cross-border medical support and virtual care",
	overviewDescription: "Global Cross-Border Care is designed to support individuals who need healthcare access while traveling internationally, living overseas, relocating to a new country, or managing healthcare needs across multiple locations. Through virtual healthcare services and telemedicine consultations, patients can receive medical guidance, treatment recommendations, medication assistance, and referral support from experienced providers.",
	overviewImportance: "This specialty helps bridge healthcare gaps by making medical expertise more accessible regardless of geographic location, ensuring continuity of care and peace of mind wherever you may be.",
	conditionsTreated: "Providers offer support for general medical concerns, medication management, travel-related health needs, chronic condition follow-ups, referral coordination, and healthcare navigation while abroad.",
	whenToConsult: "Consider a cross-border consultation if you need medical advice while traveling, require medication support overseas, need specialist referrals, or want continuity of care across different countries.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Cross-Border Medical Consultations",
			description: "Virtual consultations with healthcare providers while traveling or living internationally."
		},
		{
			Icon: FiThermometer,
			title: "International Medical Assistance",
			description: "Medical guidance and healthcare navigation support for patients abroad."
		},
		{
			Icon: MdOutlineVaccines,
			title: "Medication Refill Assistance",
			description: "Help with ongoing medication management and refill planning during international travel."
		},
		{
			Icon: FiDroplet,
			title: "Referral Coordination Services",
			description: "Support connecting with specialists, healthcare facilities, and medical resources across regions."
		},
		{
			Icon: MdOutlineSpa,
			title: "Chronic Care Continuity",
			description: "Ongoing monitoring and support for chronic health conditions while away from home."
		},
		{
			Icon: FiUsers,
			title: "Travel Health Guidance",
			description: "Personalized healthcare recommendations related to international travel and wellness."
		}
	],
	benefits: [
		{
			Icon: FiSearch,
			title: "Continuity of Care",
			description: "Maintain access to trusted healthcare support regardless of location."
		},
		{
			Icon: FiTrendingUp,
			title: "Convenient Access",
			description: "Receive professional medical guidance without geographic limitations."
		},
		{
			Icon: FiShield,
			title: "Better Healthcare Navigation",
			description: "Get assistance understanding healthcare systems and resources abroad."
		},
		{
			Icon: FiHeart,
			title: "Peace of Mind",
			description: "Travel and live internationally with confidence knowing healthcare support is available."
		}
	],
	conditions: [
		{
			Icon: FiActivity,
			name: "Referral Coordination Overseas",
			desc: "Specialist referrals across countries",
			path: "/travel-and-global-care/global-cross-border-care/referral-coordination-overseas"
		},
		{
			Icon: FiGlobe,
			name: "Medication Refill While Traveling",
			desc: "Prescription refill support abroad",
			path: "/travel-and-global-care/global-cross-border-care/medication-refill-while-traveling"
		},
		{
			Icon: FiDroplet,
			name: "International Medical Assistance",
			desc: "Medical support while traveling abroad",
			path: "/travel-and-global-care/global-cross-border-care/international-medical-assistance"
		},
		{
			Icon: FiCompass,
			name: "Cross-Border Consultation",
			desc: "Healthcare guidance across locations",
			path: "/travel-and-global-care/global-cross-border-care/cross-border-consultation"
		}
	],
	faqs: [
		{
			question: "What is Global Cross-Border Care?",
			answer: "Global Cross-Border Care provides healthcare support for individuals traveling, living, or receiving care across different countries."
		},
		{
			question: "Can I speak with a doctor while traveling internationally?",
			answer: "Yes. Telemedicine consultations allow patients to connect with healthcare providers from many locations worldwide."
		},
		{
			question: "What is a cross-border consultation?",
			answer: "A cross-border consultation is a virtual healthcare appointment designed for patients seeking medical guidance from another country or region."
		},
		{
			question: "Can I get medical advice while living abroad?",
			answer: "Yes. Healthcare professionals can provide guidance, follow-up care, and continuity-of-care support remotely."
		},
		{
			question: "Can I receive help with medication refills while traveling?",
			answer: "Providers can assist with medication management, refill planning, and treatment continuity discussions."
		},
		{
			question: "What is international medical assistance?",
			answer: "International medical assistance helps patients navigate healthcare concerns, treatment needs, and healthcare systems while abroad."
		},
		{
			question: "Can I get a second medical opinion internationally?",
			answer: "Yes. Virtual consultations can provide additional medical perspectives and guidance."
		},
		{
			question: "How does referral coordination work?",
			answer: "Healthcare providers can help connect patients with specialists, healthcare facilities, and appropriate medical resources."
		},
		{
			question: "Is telemedicine useful for travelers?",
			answer: "Yes. Telemedicine offers convenient access to healthcare support without requiring in-person visits."
		},
		{
			question: "Can I manage chronic conditions while overseas?",
			answer: "Yes. Ongoing follow-up care and chronic disease monitoring can often be supported through telehealth services."
		},
		{
			question: "What types of health concerns can be discussed?",
			answer: "Patients can discuss many non-emergency medical concerns, ongoing treatments, wellness questions, and healthcare planning needs."
		},
		{
			question: "Can providers review my medical records?",
			answer: "Yes. Medical documentation can often be reviewed to support continuity of care and treatment planning."
		},
		{
			question: "Is Global Cross-Border Care confidential?",
			answer: "Yes. All consultations follow strict privacy and security standards."
		},
		{
			question: "Can I use these services before relocating internationally?",
			answer: "Yes. Healthcare professionals can provide guidance and preparation support before relocation."
		},
		{
			question: "How does telehealth improve healthcare access internationally?",
			answer: "Telehealth removes geographic barriers and helps patients stay connected with healthcare professionals from virtually anywhere."
		},
		{
			question: "Can I access care from different time zones?",
			answer: "Appointment availability may vary, but flexible scheduling options are often available."
		},
		{
			question: "Is Global Cross-Border Care appropriate for emergencies?",
			answer: "No. Medical emergencies should always be addressed through local emergency services immediately."
		},
		{
			question: "How can I schedule a Global Cross-Border Care appointment?",
			answer: "You can book an appointment online and connect with an experienced healthcare provider through secure telemedicine services."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Board-Certified Providers",
		description: "Connect with experienced healthcare professionals dedicated to quality patient care."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule consultations quickly regardless of your location."
	},
	{
		Icon: FiMonitor,
		title: "Secure Telehealth Access",
		description: "Access healthcare services through secure, encrypted virtual consultations."
	},
	{
		Icon: FiShield,
		title: "Care Coordination Support",
		description: "Receive assistance with referrals, records, treatment planning, and healthcare navigation."
	},
	{
		Icon: FiHeart,
		title: "Personalized Healthcare",
		description: "Benefit from treatment recommendations tailored to your health history and needs."
	},
	{
		Icon: FiGlobe,
		title: "Global Accessibility",
		description: "Stay connected to professional healthcare support wherever you are in the world."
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
function GlobalCrossBorderCare({ data = SPECIALTY_DATA }) {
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
								/* @__PURE__ */ jsxs("span", {
									className: "sp-hero__badge",
									children: ["Global & Crosss Border Care", " "]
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
								" specialists support a wide range of international healthcare and continuity-of-care needs."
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced healthcare professionals with advanced telemedicine technology to provide seamless global healthcare access and personalized medical support." })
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
								children: "Connect with experienced healthcare professionals for international medical assistance, cross-border consultations, medication support, and healthcare coordination. Receive trusted medical guidance wherever life takes you."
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
export { GlobalCrossBorderCare as default };
