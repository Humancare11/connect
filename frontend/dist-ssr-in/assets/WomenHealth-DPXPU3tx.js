import { o as FAQ, u as SEO } from "../entry-server.js";
import { t as womens_healthcare_services_default } from "./womens-healthcare-services-BRrO8orM.js";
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
//#region src/pages/Categories/WomenHealth.jsx
var cat = {
	label: "Women's Mental Health",
	tagline: "Compassionate Mental Health Support for Every Stage of Womanhood.",
	headline: "Compassionate Mental Health Support  ",
	headlineAccent: "for Every Stage of Womanhood. ",
	subheadline: "Women's Mental Health focuses on the emotional, psychological, and behavioral challenges that may occur throughout different stages of life, including menstruation, pregnancy, postpartum recovery, and hormonal transitions. Our specialists provide personalized support designed to help women navigate mental health concerns with confidence and care.",
	bookingSpecialtyPlaceholder: "e.g.Lifestyle Medicine",
	specialties: [
		{
			name: " Lactation Consulting ",
			desc: "Expert breastfeeding support for latch difficulties, low milk supply, nipple pain, pumping guidance, infant feeding concerns, weaning transitions, and postpartum feeding success.",
			path: "/women-health/lactation-consulting "
		},
		{
			name: " Menopause Care  ",
			desc: " Personalized support for menopause symptoms, hot flashes, night sweats, hormone replacement therapy (HRT) guidance, sleep disturbances, mood changes, vaginal health, and healthy aging.",
			path: "/women-health/menopause-care "
		},
		{
			name: "Obstetrics & Gynaecology (OB-GYN)  ",
			desc: " Comprehensive women's healthcare for PCOS, fertility concerns, pregnancy support, birth control consultations, menstrual health, pelvic pain, vaginal infections, hormonal balance, and reproductive wellness.",
			path: "/women-health/obstetrics-and-gynaecology"
		},
		{
			name: " Women's Health ",
			desc: " Personalized care for menstrual health, hormonal concerns, fertility support, pregnancy guidance, menopause management, reproductive wellness, birth control consultations, and preventive women's healthcare.",
			path: "/women-health/women-mental-health"
		}
	],
	conditions: [
		{
			name: "Low Milk Supply",
			path: "/women-health/lactation-consulting/low-milk-supply"
		},
		{
			name: "Latch Problems",
			path: "/women-health/lactation-consulting/latch-problems"
		},
		{
			name: "Nipple Pain",
			path: "/women-health/lactation-consulting/nipple-pain"
		},
		{
			name: "Weaning Guidance",
			path: "/women-health/lactation-consulting/weaning-guidance"
		},
		{
			name: "Hot Flashes",
			path: "/women-health/menopause-care/hot-flashes"
		},
		{
			name: "HRT Guidance",
			path: "/women-health/menopause-care/hrt-guidance"
		},
		{
			name: "Menopause Symptoms",
			path: "/women-health/menopause-care/menopause-symptoms"
		},
		{
			name: "Irregular Periods",
			path: "/women-health/obstetrics-and-gynaecology/irregular-periods"
		},
		{
			name: "Birth Control",
			path: "/women-health/obstetrics-and-gynaecology/birth-control-consultation"
		},
		{
			name: "PCOS",
			path: "/women-health/obstetrics-and-gynaecology/pcos"
		},
		{
			name: "Bacterial Vaginosis",
			path: "/women-health/obstetrics-and-gynaecology/bacterial-vaginosis"
		},
		{
			name: "Menstrual Cramps",
			path: "/women-health/obstetrics-and-gynaecology/menstrual-cramps"
		},
		{
			name: "Pelvic Pain",
			path: "/women-health/obstetrics-and-gynaecology/pelvic-pain"
		},
		{
			name: "Prenatal Consultation",
			path: "/women-health/obstetrics-and-gynaecology/prenatal-consultation"
		},
		{
			name: "Fertility Concerns",
			path: "/women-health/obstetrics-and-gynaecology/fertility-concerns"
		},
		{
			name: "Perinatal Anxiety",
			path: "/women-health/women-mental-health/perinatal-anxiety"
		},
		{
			name: "PMDD",
			path: "/women-health/women-mental-health/pmdd"
		},
		{
			name: "Postnatal Depression",
			path: "/women-health/women-mental-health/postnatal-depression"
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
			label: "Women's Mental Health",
			items: [
				{
					q: "What is women's mental health?",
					a: "Women's mental health focuses on emotional and psychological well-being throughout different stages of a woman's life, including reproductive, hormonal, and life transitions."
				},
				{
					q: "Can hormonal changes affect mental health?",
					a: "Yes. Hormonal fluctuations may influence mood, emotions, sleep patterns, stress levels, and overall mental well-being."
				},
				{
					q: "When should I seek support for emotional symptoms?",
					a: "Professional support may be beneficial whenever emotional symptoms interfere with daily activities, relationships, work, or overall quality of life."
				},
				{
					q: "Can telehealth be used for women's mental health care?",
					a: "Yes. Many mental health consultations, therapy sessions, and follow-up appointments can be conducted through secure virtual healthcare services."
				}
			]
		},
		{
			label: "Pregnancy & Postpartum Mental Health",
			items: [
				{
					q: "What is perinatal anxiety?",
					a: "Perinatal anxiety refers to excessive worry, fear, or anxiety experienced during pregnancy or after childbirth."
				},
				{
					q: "Can anxiety occur during pregnancy?",
					a: "Yes. Many women experience anxiety symptoms during pregnancy and the postpartum period due to physical, emotional, and lifestyle changes."
				},
				{
					q: "What is postpartum depression?",
					a: "Postpartum depression is a mental health condition that may develop after childbirth and affect mood, energy levels, emotional well-being, and daily functioning."
				},
				{
					q: "What are common signs of postpartum depression?",
					a: "Symptoms may include persistent sadness, low mood, emotional distress, fatigue, loss of interest in activities, and difficulty coping with daily responsibilities."
				},
				{
					q: "Is postpartum depression common?",
					a: "Postpartum emotional challenges affect many individuals and should be addressed with professional support whenever symptoms become difficult to manage."
				}
			]
		},
		{
			label: "Hormonal & Mood Concerns",
			items: [
				{
					q: "What is PMDD?",
					a: "Premenstrual Dysphoric Disorder (PMDD) is a severe form of premenstrual mood symptoms that can significantly affect emotional well-being and daily life."
				},
				{
					q: "Is PMDD different from PMS?",
					a: "Yes. PMDD typically involves more severe emotional, psychological, and behavioral symptoms than typical Premenstrual Syndrome (PMS)."
				},
				{
					q: "Can sleep problems affect mental health?",
					a: "Yes. Poor sleep may contribute to emotional challenges, mood symptoms, anxiety, stress, and reduced overall well-being."
				},
				{
					q: "Can parenting stress affect emotional well-being?",
					a: "Yes. Parenting responsibilities, life transitions, and daily demands can contribute to emotional stress and mental health concerns."
				}
			]
		},
		{
			label: "Treatment & Support",
			items: [
				{
					q: "How can therapy help with women's mental health concerns?",
					a: "Therapy can provide coping strategies, emotional support, stress management techniques, and practical tools for managing mental health symptoms."
				},
				{
					q: "What happens during a women's mental health consultation?",
					a: "A healthcare professional reviews your symptoms, medical history, concerns, and goals to create a personalized care and support plan."
				},
				{
					q: "How long does treatment typically last?",
					a: "Treatment duration varies based on individual symptoms, treatment goals, response to care, and personal healthcare needs."
				},
				{
					q: "Can I receive ongoing support through virtual consultations?",
					a: "Yes. Many women benefit from ongoing virtual mental health consultations that provide consistent support, monitoring, and follow-up care."
				}
			]
		}
	],
	ctaHeadline: "Compassionate Support for Every Stage of a Woman's Life",
	ctaBody: "Connect with trusted mental health professionals for support with anxiety, postpartum depression, PMDD, emotional wellness, hormonal changes, and life's transitions through secure and confidential online consultations."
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
				to: "/category-consultant?category=women",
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
						href: "#",
						className: "hcc-booking-link",
						children: "Terms of Service"
					}),
					" ",
					"and",
					" ",
					/* @__PURE__ */ jsx("a", {
						href: "#",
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
function WomenHealth() {
	const priceInfo = useCategoryPriceInfo("women");
	const navigate = useNavigate();
	const goToBooking = () => navigate("/appointment-booking", { state: { categoryId: "women" } });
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
					backgroundImage: `url(${womens_healthcare_services_default})`,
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
								categoryCode: "women"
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
export { WomenHealth as default };
