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
//#region src/assets/HomeImageCategories/weight-and-nutrition-services.webp
var weight_and_nutrition_services_default = "/assets/weight-and-nutrition-services-CkESzMlJ.webp";
//#endregion
//#region src/pages/Categories/WeightNutrition.jsx
var cat = {
	label: "Weigtht & Nutrition Support",
	tagline: "Weigtht & Nutrition Support",
	headline: "Personalized Weigtht & Nutrition Support ",
	headlineAccent: "for a Healthier You ",
	subheadline: "Connect with experienced healthcare professionals for weight management, healthy eating guidance, nutritional concerns, and personalized wellness support through secure online doctor consultations.",
	bookingSpecialtyPlaceholder: "e.g.Lifestyle Medicine",
	specialties: [
		{
			name: "Lifestyle Medicine",
			desc: "Personalized support for healthy habit coaching, nutrition planning, exercise guidance, sleep improvement, stress management, weight management, preventive wellness, and long-term health optimization.",
			path: "/weight-and-nutrition/lifestyle-medicine"
		},
		{
			name: "Nutrition & Dietetics ",
			desc: "Personalized nutrition support for diabetic diets, cholesterol management, weight loss, pregnancy nutrition, sports nutrition, food intolerance planning, healthy eating habits, and long-term wellness goals.",
			path: "/weight-and-nutrition/nutrition-and-dietetics "
		},
		{
			name: " Weight Management",
			desc: " Personalized support for weight loss, obesity management, binge eating concerns, GLP-1 eligibility assessments, nutrition planning, appetite control, and sustainable long-term weight management.",
			path: "/weight-and-nutrition/weight-management"
		}
	],
	conditions: [
		{
			name: "Healthy-Habit Coaching",
			path: "/weight-and-nutrition/lifestyle-medicine/healthy-habit-coaching"
		},
		{
			name: "Diet & Exercise Planning",
			path: "/weight-and-nutrition/lifestyle-medicine/diet-and-exercise-planning"
		},
		{
			name: "Sleep Hygiene",
			path: "/weight-and-nutrition/lifestyle-medicine/sleep-hygiene"
		},
		{
			name: "Diabetic Diet",
			path: "/weight-and-nutrition/nutrition-and-dietetics/diabetic-diet"
		},
		{
			name: "Cholesterol-Lowering Diet",
			path: "/weight-and-nutrition/nutrition-and-dietetics/cholesterol-lowering-diet"
		},
		{
			name: "Food-Intolerance Planning",
			path: "/weight-and-nutrition/nutrition-and-dietetics/food-intolerance-planning"
		},
		{
			name: "Pregnancy Nutrition",
			path: "/weight-and-nutrition/nutrition-and-dietetics/pregnancy-nutrition"
		},
		{
			name: "Sports Nutrition",
			path: "/weight-and-nutrition/nutrition-and-dietetics/sports-nutrition"
		},
		{
			name: "Obesity",
			path: "/weight-and-nutrition/weight-management/obesity"
		},
		{
			name: "Weight-Loss Planning",
			path: "/weight-and-nutrition/weight-management/weight-loss-planning"
		},
		{
			name: "Binge Eating",
			path: "/weight-and-nutrition/weight-management/binge-eating"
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
			label: "Weight & Nutrition Care",
			items: [
				{
					q: "What is Weight & Nutrition care?",
					a: "Weight & Nutrition care focuses on helping individuals achieve and maintain a healthy lifestyle through personalized nutrition guidance, weight management strategies, and professional medical support."
				},
				{
					q: "Can I get help with weight loss through an online consultation?",
					a: "Yes, healthcare professionals can evaluate your health goals, discuss factors affecting your weight, and provide personalized guidance for safe and sustainable weight management."
				},
				{
					q: "Can virtual consultations help with weight gain concerns?",
					a: "Yes, online consultations can help identify possible causes of unintentional weight loss or difficulty gaining weight and provide recommendations to support healthy weight goals."
				},
				{
					q: "Can I receive personalized nutrition advice online?",
					a: "Yes, healthcare professionals can provide guidance on balanced eating habits, dietary choices, meal planning, and nutrition strategies based on your individual health needs."
				},
				{
					q: "Can nutrition affect chronic health conditions?",
					a: "Yes, proper nutrition can play an important role in managing conditions such as diabetes, high blood pressure, heart disease, and other long-term health concerns."
				}
			]
		},
		{
			label: "Weight Management",
			items: [
				{
					q: "Can I discuss my eating habits with a healthcare professional?",
					a: "Yes, virtual consultations provide a comfortable way to discuss eating patterns, nutritional challenges, and lifestyle habits that may affect your overall health."
				},
				{
					q: "Can online doctors help with obesity or overweight concerns?",
					a: "Yes, healthcare professionals can discuss weight-related concerns, assess potential health risks, and create a personalized approach to support healthy weight management."
				},
				{
					q: "Can I get guidance for healthy weight maintenance?",
					a: "Yes, professional support can help you develop sustainable habits involving nutrition, physical activity, and overall wellness to maintain a healthy weight."
				},
				{
					q: "Can I receive a second opinion about my diet or weight management plan?",
					a: "Yes, Humancare Connect provides access to experienced healthcare professionals who can review your current approach and provide additional medical guidance."
				},
				{
					q: "Is Weight & Nutrition care suitable for long-term wellness?",
					a: "Yes, consistent nutrition support and healthy lifestyle guidance can contribute to long-term wellness, improved energy levels, and better overall health."
				}
			]
		},
		{
			label: "Nutrition & Wellness",
			items: [
				{
					q: "Can I receive advice for vitamin or nutritional deficiencies?",
					a: "Yes, healthcare professionals can discuss symptoms related to possible deficiencies, recommend appropriate evaluations, and provide nutritional guidance."
				},
				{
					q: "Can Weight & Nutrition care support digestive health?",
					a: "Yes, nutrition and eating habits can influence digestive health, and healthcare professionals can provide guidance for concerns related to food choices and overall gut wellness."
				},
				{
					q: "Can nutrition consultations help improve overall wellness?",
					a: "Yes, personalized nutrition guidance can support energy levels, immune function, healthy aging, and overall physical well-being."
				},
				{
					q: "Can healthcare professionals help create healthy eating plans?",
					a: "Yes, nutrition consultations may include recommendations for balanced meal planning and healthy eating habits tailored to your goals and lifestyle."
				}
			]
		},
		{
			label: "Patient Support & Safety",
			items: [
				{
					q: "What should I prepare before a weight and nutrition consultation?",
					a: "It is helpful to share your current weight goals, medical history, medications, dietary habits, exercise routine, and any previous health assessments."
				},
				{
					q: "Are online Weight & Nutrition consultations private and secure?",
					a: "Yes, Humancare Connect prioritizes patient privacy and uses secure virtual healthcare technology to protect your personal health information and consultation details."
				},
				{
					q: "What are the benefits of virtual Weight & Nutrition care?",
					a: "Virtual consultations provide convenient access to healthcare professionals, personalized nutrition support, flexible scheduling, and ongoing guidance to help you achieve your health goals."
				},
				{
					q: "Why choose Humancare Connect for Weight & Nutrition care?",
					a: "Humancare Connect provides secure online doctor consultations with trusted healthcare professionals, delivering personalized nutrition guidance, compassionate support, and practical weight management solutions tailored to your individual needs."
				}
			]
		}
	],
	ctaHeadline: "Personalized Nutrition & Weight Support for a Healthier You",
	ctaBody: "Connect with trusted healthcare professionals for expert nutrition guidance, healthy weight management strategies, wellness support, and personalized recommendations designed to help you achieve your long-term health goals."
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
				to: "/category-consultant?category=weight",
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
function WeightNutrition() {
	const priceInfo = useCategoryPriceInfo("weight");
	const navigate = useNavigate();
	const goToBooking = () => navigate("/appointment-booking", { state: { categoryId: "weight" } });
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
					backgroundImage: `url(${weight_and_nutrition_services_default})`,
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
								categoryCode: "weight"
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
						stats: [
							"Avg. response in 10 min",
							"HIPAA secure & private",
							"Available Globally"
						],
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
export { WeightNutrition as default };
