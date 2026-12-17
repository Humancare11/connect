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
//#region src/assets/HomeImageCategories/travel-and-global-care.webp
var travel_and_global_care_default = "/assets/travel-and-global-care-Wi2s85mY.webp";
//#endregion
//#region src/pages/Categories/TravelGlobalCare.jsx
var cat = {
	label: "Trevel & Global Care",
	tagline: "Caring for your little ones",
	headline: "Global Healthcare Support ",
	headlineAccent: "for Your Journey",
	subheadline: "Stay connected to trusted healthcare professionals with virtual healthcare services designed for travel health concerns, international healthcare needs, and medical guidance wherever life takes you.",
	bookingSpecialtyPlaceholder: "e.g. Adolescent Medicine",
	specialties: [{
		name: "Travel Medicine ",
		desc: "Expert travel health support for pre-travel consultations, vaccination guidance, malaria prevention, traveler's diarrhea, altitude sickness, post-travel illness evaluations, and destination-specific health risks.",
		path: "/travel-and-global-care/travel-medicine "
	}, {
		name: " Global Cross-Border Care",
		desc: "International healthcare support for travelers, expatriates, medical tourists, medication refill assistance, specialist referrals, chronic care follow-ups, and secure telemedicine consultations across borders.",
		path: "/travel-and-global-care/global-cross-border-care "
	}],
	conditions: [
		{
			name: "Pre-Travel Vaccination",
			path: "/travel-and-global-care/travel-medicine/pre-travel-vaccinations"
		},
		{
			name: "Malaria Prevention",
			path: "/travel-and-global-care/travel-medicine/malaria-prevention"
		},
		{
			name: "Altitude Sickness ",
			path: "/travel-and-global-care/travel-medicine/altitude-sickness"
		},
		{
			name: "Post-Travel Symptoms",
			path: "/travel-and-global-care/travel-medicine/post-travel-symptoms"
		},
		{
			name: "Traveler's Diarrhea",
			path: "/travel-and-global-care/travel-medicine/travelers-diarrhea"
		},
		{
			name: "Food Poisoning While Traveling",
			path: "/travel-and-global-care/travel-medicine/food-poisoning-while-traveling"
		},
		{
			name: "Travel-Related Fever",
			path: "/travel-and-global-care/travel-medicine/travel-related-fever"
		},
		{
			name: "Cross-Border Consultation",
			path: "/travel-and-global-care/global-cross-border-care/cross-border-consultation"
		},
		{
			name: "International Medical Assistance",
			path: "/travel-and-global-care/global-cross-border-care/international-medical-assistance"
		},
		{
			name: "Medication Refill While Traveling",
			path: "/travel-and-global-care/global-cross-border-care/medication-refill-while-traveling"
		},
		{
			name: "Referral Coordination Overseas",
			path: "/travel-and-global-care/global-cross-border-care/referral-coordination-overseas"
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
			label: "Travel Health Services",
			items: [
				{
					q: "What is Travel & Global Care?",
					a: "Travel & Global Care provides access to virtual healthcare services for individuals who need medical guidance before, during, or after international travel and while living or working abroad."
				},
				{
					q: "Can I consult a doctor online while traveling?",
					a: "Yes, online doctor consultations allow you to connect with healthcare professionals and receive medical advice for many non-emergency health concerns while you are away from home."
				},
				{
					q: "What health concerns can be addressed through Travel & Global Care?",
					a: "Healthcare professionals can provide guidance for common illnesses, minor infections, allergies, digestive issues, medication questions, travel-related health concerns, and general medical advice."
				},
				{
					q: "Can I receive medical advice before an international trip?",
					a: "Yes, virtual consultations can help you prepare for travel by discussing health risks, preventive measures, vaccinations, medications, and general travel wellness recommendations."
				},
				{
					q: "Is virtual healthcare useful for people living abroad?",
					a: "Yes, virtual healthcare offers a convenient way for expatriates and international residents to access trusted medical guidance and maintain continuity in their healthcare journey."
				}
			]
		},
		{
			label: "Travel Health Support",
			items: [
				{
					q: "Can I get help with a health issue in a different country?",
					a: "Yes, online healthcare can provide medical guidance for many non-emergency concerns and help you understand the appropriate next steps for your health needs."
				},
				{
					q: "Can I discuss my current medications during a travel consultation?",
					a: "Yes, healthcare professionals can review your medications, discuss concerns related to travel, and provide guidance on managing your health while away."
				},
				{
					q: "Can Travel & Global Care support ongoing medical conditions while I am away?",
					a: "Yes, virtual healthcare can provide guidance for managing chronic health concerns and maintaining communication with healthcare professionals during travel."
				},
				{
					q: "Can I get a second opinion while traveling or living abroad?",
					a: "Yes, Humancare Connect provides access to experienced healthcare professionals who can offer additional medical insights and guidance for your health concerns."
				},
				{
					q: "Is Travel & Global Care suitable for families traveling with children?",
					a: "Yes, families can use virtual healthcare services for common child and family health concerns while traveling, helping them receive timely medical support."
				}
			]
		},
		{
			label: "Consultations & Treatment",
			items: [
				{
					q: "Can I get a prescription through an online travel consultation?",
					a: "When medically appropriate and permitted by applicable regulations, healthcare professionals may provide prescriptions or treatment recommendations based on your medical needs."
				},
				{
					q: "What should I prepare before a travel health consultation?",
					a: "It is helpful to have your travel plans, symptoms, medical history, current medications, allergies, and previous medical records available during your consultation."
				},
				{
					q: "Can online consultations help with travel-related illnesses?",
					a: "Yes, healthcare professionals can assess symptoms, provide medical guidance, recommend treatment options, and advise whether in-person medical care is necessary."
				},
				{
					q: "Can I access healthcare support before, during, and after travel?",
					a: "Yes, Travel & Global Care supports travelers throughout their journey with preventive guidance, medical consultations, and follow-up care when needed."
				}
			]
		},
		{
			label: "Patient Support & Safety",
			items: [
				{
					q: "Is my health information secure during international online consultations?",
					a: "Yes, Humancare Connect uses secure virtual healthcare technology and follows strict privacy practices to protect your personal health information."
				},
				{
					q: "What are the benefits of virtual Travel & Global Care?",
					a: "Virtual Travel & Global Care offers convenience, timely medical guidance, easier access to healthcare professionals, and peace of mind during international travel."
				},
				{
					q: "When should I seek emergency medical attention instead of a virtual consultation?",
					a: "You should seek immediate emergency care for severe injuries, difficulty breathing, chest pain, sudden serious illness, or any life-threatening medical emergency."
				},
				{
					q: "Why choose Humancare Connect for Travel & Global Care?",
					a: "Humancare Connect provides secure online doctor consultations with trusted healthcare professionals, delivering convenient, reliable, and personalized healthcare support across borders."
				}
			]
		}
	],
	ctaHeadline: "Healthcare Support Wherever Life Takes You",
	ctaBody: "Stay connected to trusted healthcare professionals before, during, and after travel. Get expert medical guidance, travel health advice, medication support, and ongoing care wherever you are in the world."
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
				to: "/category-consultant?category=travel",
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
function TravelGlobalCare() {
	const priceInfo = useCategoryPriceInfo("travel");
	const navigate = useNavigate();
	const goToBooking = () => navigate("/appointment-booking", { state: { categoryId: "travel" } });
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
					backgroundImage: `url(${travel_and_global_care_default})`,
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
								categoryCode: "travel"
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
export { TravelGlobalCare as default };
