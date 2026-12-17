import { o as FAQ, u as SEO } from "../entry-server.js";
import { t as general_everyday_healthcare_services_default } from "./general-everyday-healthcare-services-CFFb5SwG.js";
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
//#region src/pages/Categories/GeneralEverydayCare.jsx
var cat = {
	label: "General & Everyday Care",
	tagline: "General & Everyday Care",
	headline: "Reliable General & Everyday Care,",
	headlineAccent: "When You Need It ",
	subheadline: "Connect with experienced healthcare professionals for common illnesses, routine health concerns, preventive care, and everyday medical guidance. Our convenient online doctor consultations make it easier to receive personalized, patient-centered care that fits your lifestyle.",
	bookingSpecialtyPlaceholder: "e.g. General Physician",
	specialties: [
		{
			name: "Family Medicine",
			desc: "Comprehensive healthcare for individuals and families of all ages, including preventive care, routine checkups, chronic condition management, vaccinations, and everyday medical needs. ",
			path: "/general-and-everyday-care/family-medicine"
		},
		{
			name: "General Physician (GP)",
			desc: " Trusted primary healthcare for common illnesses, preventive care, chronic condition management, routine checkups, and everyday medical concerns for adults and families. ",
			path: "/general-and-everyday-care/general-physician"
		},
		{
			name: "Internal Medicine",
			desc: "Expert adult healthcare for chronic conditions, preventive screenings, medication reviews, complex symptoms, and personalized care focused on long-term health and wellness.",
			path: "/general-and-everyday-care/internal-medicine"
		}
	],
	conditions: [
		{
			name: "Routine Check-Ups",
			path: "/general-and-everyday-care/family-medicine/routine-check-ups"
		},
		{
			name: "Vaccination Advice",
			path: "/general-and-everyday-care/family-medicine/vaccination-advice"
		},
		{
			name: "Whole-Family Illnesses",
			path: "/general-and-everyday-care/family-medicine/whole-family-illnesses"
		},
		{
			name: "Fever",
			path: "/general-and-everyday-care/general-physician/fever"
		},
		{
			name: "Cold & flu",
			path: "/general-and-everyday-care/general-physician/cold-and-flu"
		},
		{
			name: "Cough",
			path: "/general-and-everyday-care/general-physician/cough"
		},
		{
			name: "Body aches",
			path: "/general-and-everyday-care/general-physician/body-aches"
		},
		{
			name: "Headache",
			path: "/general-and-everyday-care/general-physician/headache"
		},
		{
			name: "Sinus Infection",
			path: "/general-and-everyday-care/general-physician/sinus-infection"
		},
		{
			name: "Minor Infections",
			path: "/general-and-everyday-care/general-physician/minor-infections"
		},
		{
			name: "Fatigue",
			path: "/general-and-everyday-care/general-physician/fatigue"
		},
		{
			name: "Nausea & Vomiting",
			path: "/general-and-everyday-care/general-physician/nausea-and-vomiting"
		},
		{
			name: "Pink eye",
			path: "/general-and-everyday-care/general-physician/pink-eye"
		},
		{
			name: "Undiagnosed symptoms",
			path: "/general-and-everyday-care/internal-medicine/undiagnosed-symptoms"
		},
		{
			name: "Multi-system complaints",
			path: "/general-and-everyday-care/internal-medicine/multi-system-complaints"
		},
		{
			name: "Preventive Screening",
			path: "/general-and-everyday-care/internal-medicine/preventive-screening"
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
			label: "General Healthcare",
			items: [
				{
					q: "What is General & Everyday Care?",
					a: "General & Everyday Care provides medical support for common illnesses, routine health concerns, preventive healthcare, and everyday symptoms through convenient online doctor consultations."
				},
				{
					q: "What conditions can be treated through General & Everyday Care?",
					a: "Healthcare professionals can provide guidance for common conditions such as colds, flu symptoms, fever, allergies, cough, sore throat, headaches, digestive concerns, skin conditions, and other non-emergency health issues."
				},
				{
					q: "When should I book an online doctor consultation?",
					a: "You should consider a virtual consultation when you experience new symptoms, ongoing discomfort, mild illnesses, or need professional medical advice without waiting for an in-person appointment."
				},
				{
					q: "Is virtual General & Everyday Care suitable for all ages?",
					a: "Yes, online healthcare can support many common health concerns for adults and children depending on their medical condition and individual healthcare needs."
				},
				{
					q: "Can General & Everyday Care help with preventive health?",
					a: "Yes, healthcare professionals can provide preventive healthcare advice, wellness recommendations, and guidance to help maintain your overall health."
				}
			]
		},
		{
			label: "Common Conditions",
			items: [
				{
					q: "Can I consult a doctor online for cold, flu, or fever symptoms?",
					a: "Yes, online doctor consultations can help evaluate symptoms such as fever, cough, congestion, body aches, and other common seasonal illnesses."
				},
				{
					q: "Can online healthcare help with allergies?",
					a: "Yes, healthcare professionals can assess allergy symptoms, discuss possible triggers, recommend management options, and determine whether additional medical care is required."
				},
				{
					q: "Can I receive medical advice for headaches and body aches?",
					a: "Yes, virtual consultations can help evaluate headaches, minor pain, and everyday discomforts while providing appropriate medical guidance."
				},
				{
					q: "Can I discuss more than one health concern during a consultation?",
					a: "Yes, you can discuss multiple symptoms or health questions during a consultation, allowing your healthcare professional to understand your overall health needs."
				}
			]
		},
		{
			label: "Consultations & Treatment",
			items: [
				{
					q: "Can online doctors diagnose common illnesses?",
					a: "Healthcare professionals can assess your symptoms, provide medical guidance, recommend appropriate treatment options, and advise whether further testing or in-person evaluation is needed."
				},
				{
					q: "Can I receive prescriptions during a virtual consultation?",
					a: "When medically appropriate and permitted by applicable regulations, healthcare professionals may provide prescriptions or treatment recommendations based on your health needs."
				},
				{
					q: "What information should I prepare before my online appointment?",
					a: "Having details about your symptoms, medical history, current medications, allergies, and previous treatments can help your healthcare professional provide better guidance."
				},
				{
					q: "Can virtual consultations help with follow-up care?",
					a: "Yes, online consultations can support follow-up appointments by allowing healthcare professionals to review your progress, discuss recovery, and address ongoing concerns."
				},
				{
					q: "Can I discuss medications during an online consultation?",
					a: "Yes, healthcare professionals can review your current medications, answer your questions, and provide guidance regarding your treatment plan."
				},
				{
					q: "Can I get a doctor's note or sick note through an online consultation?",
					a: "When medically appropriate and permitted by applicable regulations, healthcare professionals may provide a doctor's note, sick note, or other necessary medical documentation based on your consultation and health condition."
				}
			]
		},
		{
			label: "Patient Support & Safety",
			items: [
				{
					q: "How quickly can I connect with a healthcare professional?",
					a: "Humancare Connect offers convenient access to healthcare professionals, allowing patients to receive timely medical guidance without long waiting periods."
				},
				{
					q: "Are online doctor consultations private and secure?",
					a: "Yes, Humancare Connect prioritizes patient confidentiality and uses secure virtual healthcare technology to protect your personal health information."
				},
				{
					q: "What are the benefits of virtual General & Everyday Care?",
					a: "Virtual healthcare provides convenience, easier access to trusted healthcare professionals, personalized medical support, and the ability to receive care from the comfort of your home."
				},
				{
					q: "When should I seek emergency medical attention instead of a virtual visit?",
					a: "You should seek immediate emergency care for severe chest pain, difficulty breathing, serious injuries, uncontrolled bleeding, sudden weakness, or other life-threatening symptoms."
				},
				{
					q: "Is General & Everyday Care a replacement for emergency services?",
					a: "No, virtual General & Everyday Care is intended for non-emergency health concerns and routine medical support. Emergency situations require immediate in-person medical care."
				},
				{
					q: "Why choose Humancare Connect for General & Everyday Care?",
					a: "Humancare Connect provides secure online doctor consultations with trusted healthcare professionals, delivering convenient, compassionate, and patient-centered healthcare designed around your everyday needs."
				}
			]
		}
	],
	ctaHeadline: "Everyday Healthcare Made Simple",
	ctaBody: "Get trusted medical guidance for common illnesses, preventive care, follow-up appointments, and everyday health concerns through secure online consultations with experienced healthcare professionals."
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
				to: "/category-consultant?category=general",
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
function GeneralEverydayCare() {
	const priceInfo = useCategoryPriceInfo("general");
	const navigate = useNavigate();
	const goToBooking = () => navigate("/appointment-booking", { state: { categoryId: "general" } });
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
					backgroundImage: `url(${general_everyday_healthcare_services_default})`,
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
								categoryCode: "general"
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
export { GeneralEverydayCare as default };
