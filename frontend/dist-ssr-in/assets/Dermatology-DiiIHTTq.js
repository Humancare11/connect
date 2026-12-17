import { o as FAQ, u as SEO } from "../entry-server.js";
import { t as dermatology_skin_care_services_default } from "./dermatology-skin-care-services-B8zUievS.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCalendar, FiCheckCircle, FiCompass, FiDroplet, FiGlobe, FiHeart, FiLayers, FiMonitor, FiSearch, FiShield, FiTarget, FiThermometer, FiTrendingUp, FiUsers, FiZap } from "react-icons/fi";
import { MdOutlineSpa, MdOutlineVaccines } from "react-icons/md";
import "react-icons/gi";
//#endregion
//#region src/pages/Specialty/SkinAndHair/Dermatology.jsx
var SPECIALTY_DATA = {
	slug: "dermatology",
	name: "Dermatology",
	categoryId: "skin",
	tagline: "Expert Care for Healthy Skin, Hair, and Nails.",
	heroDescription: "Dermatology specialists diagnose, treat, and manage conditions affecting the skin, hair, and nails. Whether you're dealing with acne, eczema, psoriasis, hair loss, skin infections, or chronic skin concerns, dermatology care helps restore skin health, improve confidence, and support overall wellness. Using evidence-based treatments and personalized care plans, dermatologists help patients manage symptoms, prevent complications, and achieve healthier skin, hair, and nails at every stage of life.",
	heroImage: dermatology_skin_care_services_default,
	heroAlt: "Board-certified dermatologist providing skin, hair, and nail consultation for acne, eczema, psoriasis, and other dermatology conditions.",
	overviewImage: "/assets/dermatologist-patient-skin-consultation-R_f2s8iQ.webp",
	overviewAlt: "Dermatologist examining a patient's skin during a comprehensive dermatology consultation for skin, hair, and nail health.",
	overviewDescription: "Dermatology is the medical specialty focused on diagnosing and treating conditions affecting the skin, hair, nails, and related structures. Skin is the body's largest organ and plays an important role in protecting overall health, making early diagnosis and treatment essential.",
	overviewImportance: "Dermatology specialists evaluate both common and complex skin concerns, helping patients manage chronic conditions, treat infections, improve cosmetic concerns, and maintain long-term skin health through preventive care and personalized treatment plans.",
	conditionsTreated: "Dermatologists diagnose and manage acne, eczema, psoriasis, rosacea, hair loss, hives, fungal skin infections, nail disorders, cold sores, and skin growth concerns.",
	whenToConsult: "Schedule a dermatology consultation if you experience persistent rashes, acne breakouts, skin irritation, itching, hair thinning, nail changes, suspicious skin growths, or any skin condition affecting your quality of life.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Skin Condition Evaluations",
			description: "Comprehensive assessments for rashes, skin irritation, infections, and chronic skin concerns."
		},
		{
			Icon: FiThermometer,
			title: "Acne & Scar Management",
			description: "Personalized treatment plans for acne breakouts, blemishes, and acne-related skin concerns."
		},
		{
			Icon: MdOutlineVaccines,
			title: "Hair Loss Evaluations",
			description: "Assessment of hair thinning, scalp conditions, and hair growth concerns."
		},
		{
			Icon: FiDroplet,
			title: "Nail Health Consultations",
			description: "Diagnosis and treatment recommendations for nail infections, damage, and abnormalities."
		},
		{
			Icon: MdOutlineSpa,
			title: "Skin Lesion & Mole Assessments",
			description: "Evaluation of moles, skin growths, and changes in skin appearance."
		},
		{
			Icon: FiUsers,
			title: "Chronic Skin Disease Management",
			description: "Ongoing care for eczema, psoriasis, rosacea, and other long-term skin conditions."
		}
	],
	benefits: [
		{
			Icon: FiSearch,
			title: "Healthier Skin",
			description: "Receive expert treatment that improves skin health, appearance, and comfort."
		},
		{
			Icon: FiTrendingUp,
			title: "Early Detection",
			description: "Identify skin conditions and concerns before they become more serious."
		},
		{
			Icon: FiShield,
			title: "Improved Confidence",
			description: "Address visible skin concerns that may impact self-esteem and daily life."
		},
		{
			Icon: FiHeart,
			title: "Long-Term Skin Wellness",
			description: "Develop preventive strategies to maintain healthy skin, hair, and nails."
		}
	],
	conditions: [
		{
			Icon: FiActivity,
			name: "Acne",
			path: "/skin-and-hair-care/dermatology/acne",
			description: "Clogged pores causing breakouts"
		},
		{
			Icon: FiZap,
			name: "Cold Sores",
			path: "/skin-and-hair-care/dermatology/cold-sores",
			description: "Painful blisters around the mouth"
		},
		{
			Icon: FiDroplet,
			name: "Eczema",
			path: "/skin-and-hair-care/dermatology/eczema",
			description: "Dry, itchy, inflamed skin"
		},
		{
			Icon: FiShield,
			name: "Fungal Skin Infection",
			path: "/skin-and-hair-care/dermatology/fungal-skin-infection",
			description: "Itchy, red, irritated skin patches"
		},
		{
			Icon: FiTrendingUp,
			name: "Hair Loss",
			path: "/skin-and-hair-care/dermatology/hair-loss",
			description: "Thinning hair and excessive shedding"
		},
		{
			Icon: FiAlertCircle,
			name: "Hives",
			path: "/skin-and-hair-care/dermatology/hives",
			description: "Raised, itchy skin welts"
		},
		{
			Icon: FiSearch,
			name: "Mole & Skin Checks",
			path: "/skin-and-hair-care/dermatology/mole-skin-checks",
			description: "Early evaluation of skin changes"
		},
		{
			Icon: FiTarget,
			name: "Nail Problems",
			path: "/skin-and-hair-care/dermatology/nail-problems",
			description: "Expert care for nail concerns"
		},
		{
			Icon: FiLayers,
			name: "Psoriasis",
			path: "/skin-and-hair-care/dermatology/psoriasis",
			description: "Chronic skin condition causing flare-ups"
		},
		{
			Icon: FiHeart,
			name: "Rosacea",
			path: "/skin-and-hair-care/dermatology/rosacea",
			description: "Redness and facial skin irritation"
		},
		{
			Icon: FiCompass,
			name: "Skin Rashes",
			path: "/skin-and-hair-care/dermatology/skin-rash",
			description: "Red, itchy, irritated skin"
		},
		{
			Icon: FiUsers,
			name: "Warts",
			path: "/skin-and-hair-care/dermatology/warts",
			description: "Small rough bumps on the skin"
		}
	],
	faqs: [
		{
			question: "What is dermatology?",
			answer: "Dermatology is the medical specialty focused on diagnosing and treating conditions affecting the skin, hair, and nails."
		},
		{
			question: "What conditions do dermatologists treat?",
			answer: "Dermatologists commonly treat acne, eczema, psoriasis, rosacea, fungal infections, hair loss, nail disorders, and skin growth concerns."
		},
		{
			question: "When should I see a dermatologist?",
			answer: "You should seek dermatology care if you experience persistent skin symptoms, unusual skin changes, hair loss, or nail concerns."
		},
		{
			question: "What causes acne?",
			answer: "Acne can be influenced by hormones, genetics, stress, skincare products, and excess oil production."
		},
		{
			question: "What is eczema?",
			answer: "Eczema is a chronic skin condition that causes dry, itchy, inflamed, and irritated skin."
		},
		{
			question: "Is psoriasis contagious?",
			answer: "No. Psoriasis is an immune-related skin condition and cannot be spread from person to person."
		},
		{
			question: "What causes hair loss?",
			answer: "Hair loss may be related to genetics, hormonal changes, stress, nutritional factors, medical conditions, or scalp disorders."
		},
		{
			question: "What are hives?",
			answer: "Hives are itchy, raised welts that may occur due to allergies, infections, medications, or other triggers."
		},
		{
			question: "What is rosacea?",
			answer: "Rosacea is a chronic skin condition that commonly causes facial redness, visible blood vessels, and skin sensitivity."
		},
		{
			question: "Should I be concerned about changing moles?",
			answer: "Any new or changing mole should be evaluated by a healthcare professional."
		},
		{
			question: "Can dermatologists treat nail problems?",
			answer: "Yes. Dermatologists diagnose and manage a wide variety of nail conditions and infections."
		},
		{
			question: "What causes fungal skin infections?",
			answer: "Fungal infections are caused by fungi that grow on the skin, scalp, or nails, often in warm and moist environments."
		},
		{
			question: "Are telehealth dermatology appointments effective?",
			answer: "Many skin conditions can be evaluated through secure virtual consultations, especially for initial assessments and follow-up care."
		},
		{
			question: "How can I keep my skin healthy?",
			answer: "Healthy skin habits include sun protection, hydration, proper skincare, and routine health evaluations."
		},
		{
			question: "What is a skin check?",
			answer: "A skin check is an examination of the skin to identify suspicious lesions, moles, growths, or skin changes."
		},
		{
			question: "Can dermatologists help with cosmetic skin concerns?",
			answer: "Yes. Many dermatologists provide guidance for acne scars, pigmentation issues, and overall skin appearance."
		},
		{
			question: "How often should I have my skin evaluated?",
			answer: "The frequency depends on your age, skin type, family history, and personal risk factors."
		},
		{
			question: "How can I schedule an appointment with a dermatology specialist?",
			answer: "You can book an appointment online and connect with a qualified dermatology specialist through virtual or in-person care options."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Board-Certified Specialists",
		description: "Receive care from experienced providers trained in dermatology and skin health."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule consultations quickly with convenient appointment availability."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect securely with dermatology specialists from anywhere using virtual healthcare services."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Receive assistance understanding healthcare coverage, authorizations, and billing-related questions."
	},
	{
		Icon: FiHeart,
		title: "Personalized Care",
		description: "Benefit from treatment plans tailored to your skin type, symptoms, and health goals."
	},
	{
		Icon: FiGlobe,
		title: "Nationwide Provider Network",
		description: "Access trusted dermatology professionals and coordinated specialty care services."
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
function Dermatology({ data = SPECIALTY_DATA }) {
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
									children: "Dermatology "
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
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "sp-hero__actions",
									children: [/* @__PURE__ */ jsxs("a", {
										href: "/specialties",
										className: "sp-btn sp-btn--primary",
										children: [/* @__PURE__ */ jsx(FiSearch, { size: 17 }), "Find Specialists"]
									}), /* @__PURE__ */ jsxs("a", {
										href: "/specialties",
										className: "sp-btn sp-btn--ghost",
										children: [/* @__PURE__ */ jsx(FiCalendar, { size: 17 }), "Book Appointment"]
									})]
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
							/* @__PURE__ */ jsxs("p", { children: [
								"Our ",
								data.name.toLowerCase(),
								" specialists provide expert care for a wide range of skin, hair, and nail conditions."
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced dermatology specialists with advanced technology to make skin care more accessible, convenient, and personalized." })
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
								children: "Get expert care for acne, eczema, psoriasis, hair loss, skin infections, and other dermatology concerns. Schedule an appointment today and receive personalized treatment designed to help you look and feel your best."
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
export { Dermatology as default };
