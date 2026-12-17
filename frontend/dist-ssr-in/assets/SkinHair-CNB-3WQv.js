import { o as FAQ, u as SEO } from "../entry-server.js";
import { t as PriceText } from "./PriceText-D3Fv1arS.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as SpecialtyCard } from "./SpecialtyCard-DO0tKBEE.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { FiActivity, FiArrowRight, FiCalendar, FiCheckCircle, FiHeart, FiMapPin, FiShield, FiUser, FiVideo } from "react-icons/fi";
//#region src/assets/HomeImageCategories/skin-and-hair-services.webp
var skin_and_hair_services_default = "/assets/skin-and-hair-services-CZug9z3J.webp";
//#endregion
//#region src/pages/Categories/SkinHair.jsx
var cat = {
	label: "Skin & Hair Care",
	tagline: "Skin & Hair",
	headline: "Healthy Skin & Hair Care,",
	headlineAccent: " Personalized for You ",
	subheadline: "Connect with experienced healthcare professionals for skin concerns, hair health issues, scalp conditions, and personalized dermatology guidance through secure online doctor consultations.",
	bookingSpecialtyPlaceholder: "e.g. Skin Care",
	specialties: [{
		name: " Dermatology ",
		desc: " Expert care for acne, eczema, psoriasis, rosacea, hair loss, fungal skin infections, hives, nail disorders, skin rashes, and long-term skin, hair, and nail health. ",
		path: "/skin-and-hair-care/dermatology"
	}],
	conditions: [
		{
			name: "Acne",
			path: "/skin-and-hair-care/dermatology/acne"
		},
		{
			name: "Cold Sores",
			path: "/skin-and-hair-care/dermatology/cold-sores"
		},
		{
			name: "Eczema",
			path: "/skin-and-hair-care/dermatology/eczema"
		},
		{
			name: "Fungal Skin Infection",
			path: "/skin-and-hair-care/dermatology/fungal-skin-infection"
		},
		{
			name: "Hair Loss",
			path: "/skin-and-hair-care/dermatology/hair-loss"
		},
		{
			name: "Hives",
			path: "/skin-and-hair-care/dermatology/hives"
		},
		{
			name: "Mole & Skin Checks",
			path: "/skin-and-hair-care/dermatology/mole-skin-checks"
		},
		{
			name: "Nail Problems",
			path: "/skin-and-hair-care/dermatology/nail-problems"
		},
		{
			name: "Psoriasis",
			path: "/skin-and-hair-care/dermatology/psoriasis"
		},
		{
			name: "Rosacea",
			path: "/skin-and-hair-care/dermatology/rosacea"
		},
		{
			name: "Skin Rash",
			path: "/skin-and-hair-care/dermatology/skin-rash"
		},
		{
			name: "Warts",
			path: "/skin-and-hair-care/dermatology/warts"
		}
	],
	treatments: [
		{
			icon: /* @__PURE__ */ jsx(FiVideo, {}),
			title: "Video Consultation",
			desc: "Consult a pediatrician or family doctor from home — no waiting rooms."
		},
		{
			icon: /* @__PURE__ */ jsx(FiMapPin, {}),
			title: "In-Person Visit",
			desc: "Physical check-ups, vaccinations, and examinations at partner clinics."
		},
		{
			icon: /* @__PURE__ */ jsx(FiActivity, {}),
			title: "Growth Monitoring",
			desc: "Regular tracking of your child's height, weight, and developmental progress."
		},
		{
			icon: /* @__PURE__ */ jsx(FiCalendar, {}),
			title: "Follow-Up Care",
			desc: "Structured follow-up plans for ongoing conditions and chronic care."
		},
		{
			icon: /* @__PURE__ */ jsx(FiShield, {}),
			title: "Vaccination Support",
			desc: "Guidance on immunization schedules and catch-up vaccine planning."
		},
		{
			icon: /* @__PURE__ */ jsx(FiUser, {}),
			title: "Specialist Referrals",
			desc: "Warm referrals to pediatric specialists when your child needs targeted care."
		}
	],
	faqGroups: [
		{
			label: "Skin & Hair Care",
			items: [
				{
					q: "What is virtual skin and hair care?",
					a: "Virtual skin and hair care allows you to consult healthcare professionals online for concerns related to your skin, hair, and scalp while receiving personalized medical guidance and treatment recommendations."
				},
				{
					q: "What skin conditions can be addressed through online consultations?",
					a: "Online consultations can help with common skin concerns such as acne, eczema, rashes, dry skin, itching, redness, allergies, infections, and other non-emergency dermatology concerns."
				},
				{
					q: "Can I consult a doctor online for acne treatment?",
					a: "Yes, healthcare professionals can assess your acne concerns, discuss possible causes, recommend treatment options, and provide guidance on managing your skin health."
				},
				{
					q: "Can online consultations help with hair loss?",
					a: "Yes, healthcare professionals can evaluate hair thinning, excessive shedding, and other hair loss concerns, discuss potential causes, and recommend appropriate treatment options."
				},
				{
					q: "Can I get help for scalp problems through virtual care?",
					a: "Yes, online doctor consultations can help address scalp concerns such as dandruff, itching, irritation, dryness, and other scalp-related conditions."
				}
			]
		},
		{
			label: "Common Skin & Hair Concerns",
			items: [
				{
					q: "Is virtual skin and hair care suitable for all ages?",
					a: "Yes, virtual consultations can support many common skin and hair concerns affecting children, teenagers, and adults depending on their individual healthcare needs."
				},
				{
					q: "Can I discuss changes in moles or unusual skin spots online?",
					a: "Yes, healthcare professionals can review your concerns and advise whether further in-person evaluation, testing, or specialized dermatology care is needed."
				},
				{
					q: "Can online doctors help with skin allergies and rashes?",
					a: "Yes, doctors can evaluate symptoms, identify possible triggers, provide treatment guidance, and recommend the appropriate next steps for your condition."
				},
				{
					q: "Can online consultations help with anti-aging skin concerns?",
					a: "Yes, healthcare professionals can provide guidance for concerns such as fine lines, wrinkles, uneven skin tone, and maintaining healthy aging skin."
				},
				{
					q: "Can I get advice for chronic skin conditions?",
					a: "Yes, virtual consultations can support the management of ongoing skin concerns such as eczema, psoriasis, and recurring skin irritation with professional medical guidance."
				}
			]
		},
		{
			label: "Consultations & Treatment",
			items: [
				{
					q: "Can I receive prescriptions during a skin or hair consultation?",
					a: "When medically appropriate and permitted by applicable regulations, healthcare professionals may provide prescriptions or treatment recommendations based on your condition."
				},
				{
					q: "What information should I prepare before my skin and hair consultation?",
					a: "It helps to share details about your symptoms, medical history, current medications, skincare or hair care products you use, and any recent changes in your condition."
				},
				{
					q: "Can I receive guidance for skincare routines and healthy hair habits?",
					a: "Yes, healthcare professionals can recommend appropriate skincare practices, hair care routines, and lifestyle adjustments based on your individual needs."
				},
				{
					q: "Can I get a second opinion for a skin or hair concern?",
					a: "Yes, Humancare Connect allows you to connect with experienced healthcare professionals for additional insights and expert medical opinions regarding your condition."
				}
			]
		},
		{
			label: "Patient Support & Safety",
			items: [
				{
					q: "Are my photos and medical information secure during a virtual consultation?",
					a: "Yes, Humancare Connect prioritizes patient privacy and uses secure virtual healthcare technology to protect your personal health information and consultation details."
				},
				{
					q: "When should I seek emergency care for a skin condition?",
					a: "You should seek immediate medical attention for severe allergic reactions, rapidly spreading infections, severe burns, or any serious symptoms that require urgent care."
				},
				{
					q: "What are the benefits of online skin and hair care?",
					a: "Virtual skin and hair consultations provide convenient access to healthcare professionals, personalized treatment guidance, timely medical advice, and support from the comfort of your home."
				},
				{
					q: "Why choose Humancare Connect for skin and hair care?",
					a: "Humancare Connect provides secure online doctor consultations with trusted healthcare professionals, offering convenient, personalized, and compassionate support for your skin, hair, and scalp health."
				}
			]
		}
	],
	ctaHeadline: "Healthy Skin & Hair Starts with Expert Care",
	ctaBody: "Connect with trusted healthcare professionals online for personalized support with acne, hair loss, scalp concerns, skin conditions, skincare guidance, and overall skin and hair wellness—all from the comfort of your home."
};
function BookingForm({ specialtyPlaceholder, categoryCode }) {
	const [form, setForm] = useState({
		name: "",
		phone: "",
		date: "",
		time: "",
		type: "",
		specialty: ""
	});
	const [submitted, setSubmitted] = useState(false);
	const priceInfo = useCategoryPriceInfo(categoryCode);
	if (submitted) return /* @__PURE__ */ jsxs("div", {
		className: "hcc-book-card",
		style: { textAlign: "center" },
		children: [
			/* @__PURE__ */ jsx("div", {
				style: {
					fontSize: 48,
					marginBottom: 16
				},
				children: "✅"
			}),
			/* @__PURE__ */ jsx("div", {
				className: "hcc-book-title",
				children: "Appointment Requested!"
			}),
			/* @__PURE__ */ jsx("p", {
				style: {
					fontSize: 13,
					color: "var(--muted)",
					marginTop: 8,
					lineHeight: 1.6
				},
				children: "We'll confirm your slot via call or SMS within 15 minutes."
			})
		]
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "hcc-booking-card",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "hcc-booking-price-block",
				children: [/* @__PURE__ */ jsx("div", {
					className: "hcc-booking-price",
					children: /* @__PURE__ */ jsx(PriceText, { info: priceInfo })
				}), /* @__PURE__ */ jsxs("p", {
					className: "hcc-booking-price-sub",
					children: [/* @__PURE__ */ jsx("span", { children: "One-time consultation fee" }), /* @__PURE__ */ jsx("span", { children: "No subscription required" })]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "hcc-booking-info",
				children: [/* @__PURE__ */ jsx(FiShield, {
					size: 15,
					className: "hcc-booking-info-icon"
				}), /* @__PURE__ */ jsxs("p", {
					className: "hcc-booking-info-text",
					children: [
						"No extra fee for doctor notes, prescriptions, or specialist referrals.",
						" ",
						/* @__PURE__ */ jsx("strong", {
							className: "hcc-booking-info-strong",
							children: "Everything is included."
						})
					]
				})]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "hcc-booking-features",
				children: [
					"Board-certified physician",
					"Prescription Refills",
					"Doctor's note included",
					"HIPAA secure session"
				].map((item, i) => /* @__PURE__ */ jsxs("div", {
					className: "hcc-booking-feature-row",
					style: { animationDelay: `${.35 + i * .07}s` },
					children: [/* @__PURE__ */ jsx(FiCheckCircle, {
						size: 15,
						className: "hcc-booking-check"
					}), /* @__PURE__ */ jsx("span", {
						className: "hcc-booking-feature-text",
						children: item
					})]
				}, item))
			}),
			/* @__PURE__ */ jsx(Link, {
				to: "/category-consultant?category=skin",
				children: /* @__PURE__ */ jsx("button", {
					className: "hcc-booking-cta",
					children: "Book Appointment →"
				})
			}),
			/* @__PURE__ */ jsxs("p", {
				className: "hcc-booking-terms",
				children: [
					"By continuing, you agree to our",
					" ",
					/* @__PURE__ */ jsx("a", {
						href: "/terms-of-service",
						className: "hcc-booking-link",
						children: "Terms of Service"
					}),
					" ",
					"and",
					" ",
					/* @__PURE__ */ jsx("a", {
						href: "/privacy-policy",
						className: "hcc-booking-link",
						children: "Privacy Policy"
					})
				]
			})
		]
	});
}
function ConditionCard({ cond, index }) {
	const content = /* @__PURE__ */ jsxs(motion.div, {
		className: "hcc-condition-card",
		initial: {
			opacity: 0,
			y: 14
		},
		animate: {
			opacity: 1,
			y: 0
		},
		exit: {
			opacity: 0,
			scale: .96
		},
		transition: { delay: Math.min(index * .04, .4) },
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "hcc-condition-name",
				children: cond.name
			}),
			/* @__PURE__ */ jsx("p", {
				className: "hcc-condition-desc",
				children: cond.desc
			}),
			cond.path && /* @__PURE__ */ jsxs("div", {
				className: "hcc-condition-expand",
				children: ["Learn more ", /* @__PURE__ */ jsx(FiArrowRight, { size: 11 })]
			})
		]
	});
	return cond.path ? /* @__PURE__ */ jsx(Link, {
		to: cond.path,
		className: "hcc-condition-link",
		"aria-label": cond.name,
		children: content
	}) : content;
}
function SkinHair() {
	const priceInfo = useCategoryPriceInfo("skin");
	const navigate = useNavigate();
	const goToBooking = () => navigate("/appointment-booking", { state: { categoryId: "skin" } });
	return /* @__PURE__ */ jsxs("div", {
		style: {
			fontFamily: "var(--font-primary)",
			background: "var(--bg)",
			color: "var(--navy)",
			minHeight: "100vh"
		},
		children: [
			/* @__PURE__ */ jsx(SEO, { usdPrice: priceInfo.usdAmount }),
			/* @__PURE__ */ jsxs("section", {
				className: "hcc-hero",
				style: {
					backgroundImage: `url(${skin_and_hair_services_default})`,
					backgroundSize: "cover",
					backgroundPosition: "center"
				},
				children: [
					/* @__PURE__ */ jsx("div", { className: "hcc-hero-overlay" }),
					/* @__PURE__ */ jsx("div", { className: "hcc-hero-deco-1" }),
					/* @__PURE__ */ jsx("div", { className: "hcc-hero-deco-2" }),
					/* @__PURE__ */ jsx(FiHeart, {
						className: "hcc-hero-icon",
						style: {
							top: 48,
							right: 420,
							fontSize: 48
						}
					}),
					/* @__PURE__ */ jsx(FiShield, {
						className: "hcc-hero-icon",
						style: {
							bottom: 60,
							right: 500,
							fontSize: 36
						}
					}),
					/* @__PURE__ */ jsx(FiActivity, {
						className: "hcc-hero-icon",
						style: {
							top: 140,
							right: 340,
							fontSize: 30
						}
					}),
					/* @__PURE__ */ jsx(FiCheckCircle, {
						className: "hcc-hero-icon",
						style: {
							bottom: 120,
							right: 420,
							fontSize: 28
						}
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "hcc-inner",
						children: [/* @__PURE__ */ jsxs(motion.div, {
							initial: {
								opacity: 0,
								y: 28
							},
							animate: {
								opacity: 1,
								y: 0
							},
							transition: { duration: .55 },
							children: [
								/* @__PURE__ */ jsx(Breadcrumb, { tone: "light" }),
								/* @__PURE__ */ jsxs("div", {
									className: "hcc-badge",
									children: [
										/* @__PURE__ */ jsx("span", { className: "hcc-badge-dot" }),
										"Trusted ",
										cat.label
									]
								}),
								/* @__PURE__ */ jsxs("h1", {
									className: "hcc-headline",
									children: [
										cat.headline,
										/* @__PURE__ */ jsx("br", {}),
										/* @__PURE__ */ jsx("span", {
											style: { color: "var(--blue-lt)" },
											children: cat.headlineAccent
										})
									]
								}),
								/* @__PURE__ */ jsx("p", {
									className: "hcc-subline",
									children: cat.subheadline
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "hcc-trust-row",
									children: [
										/* @__PURE__ */ jsxs("div", {
											className: "hcc-trust-item",
											children: [/* @__PURE__ */ jsx(FiCheckCircle, { size: 14 }), " Same Day Visits"]
										}),
										/* @__PURE__ */ jsxs("div", {
											className: "hcc-trust-item",
											children: [/* @__PURE__ */ jsx(FiShield, { size: 14 }), " No Insurance Required"]
										}),
										/* @__PURE__ */ jsxs("div", {
											className: "hcc-trust-item",
											children: [/* @__PURE__ */ jsx(FiVideo, { size: 14 }), " Virtual Care"]
										})
									]
								})
							]
						}), /* @__PURE__ */ jsx(motion.div, {
							initial: {
								opacity: 0,
								y: 32
							},
							animate: {
								opacity: 1,
								y: 0
							},
							transition: {
								duration: .55,
								delay: .15
							},
							children: /* @__PURE__ */ jsx(BookingForm, {
								specialtyPlaceholder: cat.bookingSpecialtyPlaceholder,
								categoryCode: "skin"
							})
						})]
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "hcc-body",
				children: [
					cat.specialties?.length > 0 && /* @__PURE__ */ jsxs("section", {
						className: "hcc-section",
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "hcc-section-eyebrow",
								children: "Expertise"
							}),
							/* @__PURE__ */ jsx("h2", {
								className: "hcc-section-title",
								children: "Specialties Covered"
							}),
							/* @__PURE__ */ jsxs("p", {
								className: "hcc-section-sub",
								children: [
									"All ",
									cat.label,
									" specialties available on Humancare Connect."
								]
							}),
							/* @__PURE__ */ jsx("div", {
								className: "hcc-specialty-grid",
								children: cat.specialties.map((sp, i) => /* @__PURE__ */ jsx(SpecialtyCard, {
									sp,
									index: i
								}, i))
							})
						]
					}),
					cat.conditions?.length > 0 && /* @__PURE__ */ jsxs("section", {
						className: "hcc-section",
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "hcc-section-eyebrow",
								children: "Conditions"
							}),
							/* @__PURE__ */ jsx("h2", {
								className: "hcc-section-title",
								children: "Conditions We Treat"
							}),
							/* @__PURE__ */ jsx("p", {
								className: "hcc-section-sub",
								children: "Click on any condition to learn more."
							}),
							/* @__PURE__ */ jsx("div", {
								className: "hcc-condition-grid",
								children: cat.conditions.map((cond, i) => /* @__PURE__ */ jsx(ConditionCard, {
									cond,
									index: i
								}, cond.name))
							})
						]
					}),
					cat.treatments?.length > 0 && /* @__PURE__ */ jsxs("section", {
						className: "hcc-section",
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "hcc-section-eyebrow",
								children: "Care Options"
							}),
							/* @__PURE__ */ jsx("h2", {
								className: "hcc-section-title",
								children: "Treatment & Care Pathways"
							}),
							/* @__PURE__ */ jsx("p", {
								className: "hcc-section-sub",
								children: "Multiple ways to access quality care for your child, on your terms."
							}),
							/* @__PURE__ */ jsx("div", {
								className: "hcc-treatment-grid",
								children: cat.treatments.map((t, i) => /* @__PURE__ */ jsxs(motion.div, {
									className: "hcc-treatment-card",
									initial: {
										opacity: 0,
										y: 16
									},
									whileInView: {
										opacity: 1,
										y: 0
									},
									viewport: { once: true },
									transition: { delay: i * .06 },
									children: [
										/* @__PURE__ */ jsx("div", {
											className: "hcc-treatment-icon",
											children: t.icon
										}),
										/* @__PURE__ */ jsx("div", {
											className: "hcc-treatment-title",
											children: t.title
										}),
										/* @__PURE__ */ jsx("p", {
											className: "hcc-treatment-desc",
											children: t.desc
										})
									]
								}, i))
							})
						]
					}),
					cat.faqGroups?.length > 0 && /* @__PURE__ */ jsx(FAQ, {
						badge: "FAQ",
						title: "Frequently Asked Questions",
						description: `Everything you need to know about ${cat.label} care at Humancare Connect. Can't find an answer?`,
						sections: cat.faqGroups.map((group) => ({
							title: group.label,
							items: group.items.map((faq) => ({
								question: faq.q || faq.question,
								answer: faq.a || faq.answer
							}))
						}))
					})
				]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "hcc-mobile-cta",
				children: /* @__PURE__ */ jsx("button", {
					className: "hcc-btn-primary",
					style: {
						flex: 1,
						justifyContent: "center",
						borderRadius: 12
					},
					onClick: goToBooking,
					children: "Book Appointment"
				})
			})
		]
	});
}
//#endregion
export { SkinHair as default };
