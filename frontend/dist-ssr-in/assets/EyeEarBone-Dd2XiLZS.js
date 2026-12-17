import { o as FAQ, u as SEO } from "../entry-server.js";
import { t as eye_ear_bone_specialty_care_default } from "./eye-ear-bone-specialty-care--9NRJ0cc.js";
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
//#region src/pages/Categories/EyeEarBone.jsx
var cat = {
	label: "Eye, Ear & Bone Care",
	tagline: "EEB",
	headline: "Expert Eye, Ear & Bone Care ",
	headlineAccent: " Designed Around Your Health",
	subheadline: "Connect with experienced healthcare professionals for personalized care for vision concerns, hearing issues, ear conditions, and bone and joint health providing expert medical guidance to support your comfort, mobility, and overall well-being.",
	bookingSpecialtyPlaceholder: "e.g. ENT",
	specialties: [
		{
			name: "ENT (Ear, Nose & Throat)",
			desc: "Specialized care for ear infections, sinus problems, sore throats, hearing concerns, vertigo, voice disorders, and conditions affecting the ear, nose, and throat. ",
			path: "/eye-ear-bone/ear-nose-throat"
		},
		{
			name: "Ophthalmology",
			desc: "Expert eye care for dry eyes, vision changes, eye infections, redness, eye strain, and long-term vision health with personalized treatment and support.",
			path: "/eye-ear-bone/ophthalmology"
		},
		{
			name: "Orthopedics",
			desc: "Specialized care for joint pain, arthritis, back and neck pain, sports injuries, muscle strains, and musculoskeletal conditions to improve mobility and quality of life.",
			path: "/eye-ear-bone/orthopedics"
		}
	],
	conditions: [
		{
			name: "Ear Infection",
			path: "/eye-ear-bone/ear-nose-throat/ear-infection"
		},
		{
			name: "Ear Pain",
			path: "/eye-ear-bone/ear-nose-throat/ear-pain"
		},
		{
			name: "Hoarseness",
			path: "/eye-ear-bone/ear-nose-throat/hoarseness"
		},
		{
			name: "Nasal Congestion",
			path: "/eye-ear-bone/ear-nose-throat/nasal-congestion"
		},
		{
			name: "Sore Throat",
			path: "/eye-ear-bone/ear-nose-throat/sore-throat"
		},
		{
			name: "Tonsillitis",
			path: "/eye-ear-bone/ear-nose-throat/tonsillitis"
		},
		{
			name: "Vertigo",
			path: "/eye-ear-bone/ear-nose-throat/vertigo"
		},
		{
			name: "Eye Redness",
			path: "/eye-ear-bone/ophthalmology/eye-redness"
		},
		{
			name: "Dry eyes",
			path: "/eye-ear-bone/ophthalmology/dry-eyes"
		},
		{
			name: "Vision changes",
			path: "/eye-ear-bone/ophthalmology/vision-changes"
		},
		{
			name: "Eye irritation",
			path: "/eye-ear-bone/ophthalmology/eye-irritation"
		},
		{
			name: "Stye",
			path: "/eye-ear-bone/ophthalmology/stye"
		},
		{
			name: "Eye-strain",
			path: "/eye-ear-bone/ophthalmology/eye-strain"
		},
		{
			name: "Back pain",
			path: "/eye-ear-bone/orthopedics/back-pain"
		},
		{
			name: "Neck pain",
			path: "/eye-ear-bone/orthopedics/neck-pain"
		},
		{
			name: "Knee pain",
			path: "/eye-ear-bone/orthopedics/knee-pain"
		},
		{
			name: "Muscle Strains",
			path: "/eye-ear-bone/orthopedics/muscle-strain"
		},
		{
			name: "Osteoarthritis",
			path: "/eye-ear-bone/orthopedics/osteoarthritis"
		},
		{
			name: "Arthritis Advice",
			path: "/eye-ear-bone/orthopedics/arthritis"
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
			label: "Chronic Care Management",
			items: [
				{
					q: "What is chronic care management?",
					a: "Chronic care management involves ongoing medical support for individuals living with long-term health conditions such as diabetes, high blood pressure, heart disease, asthma, arthritis, and other chronic illnesses. It focuses on monitoring symptoms, managing treatment plans, and improving overall quality of life."
				},
				{
					q: "What conditions can be managed through virtual chronic care?",
					a: "Virtual chronic care can support a wide range of long-term conditions, including diabetes, hypertension, thyroid disorders, respiratory conditions, digestive disorders, chronic pain, and other ongoing health concerns."
				},
				{
					q: "How can online doctor consultations help manage chronic conditions?",
					a: "Online doctor consultations provide convenient access to healthcare professionals who can review symptoms, discuss treatment options, monitor progress, and provide personalized medical guidance as part of your long-term care plan."
				},
				{
					q: "Are online chronic care consultations effective?",
					a: "Yes, virtual chronic care can be an effective way to manage many ongoing health conditions by providing regular medical guidance, treatment follow-ups, and easier access to healthcare professionals."
				},
				{
					q: "How often should I schedule chronic care appointments?",
					a: "The frequency of appointments depends on your specific health condition, symptoms, and your healthcare professional’s recommendations for ongoing care."
				}
			]
		},
		{
			label: "Expert Medical Opinions",
			items: [
				{
					q: "What is an expert medical opinion?",
					a: "An expert medical opinion allows you to consult with an experienced healthcare professional to gain additional insight about a diagnosis, treatment recommendation, or complex health concern."
				},
				{
					q: "When should I seek a second medical opinion?",
					a: "You may consider a second medical opinion when facing a new diagnosis, considering surgery, managing a complex condition, experiencing ongoing symptoms, or wanting more confidence in your treatment decisions."
				},
				{
					q: "Can I get a second opinion without visiting a clinic?",
					a: "Yes, virtual healthcare makes it possible to connect with qualified healthcare professionals online and receive expert medical guidance from the comfort of your home."
				},
				{
					q: "Can I consult a specialist for a complex health condition?",
					a: "Yes, Humancare Connect provides access to experienced healthcare professionals and specialists who can offer expert insights and personalized recommendations for complex medical concerns."
				}
			]
		},
		{
			label: "Consultations & Treatment",
			items: [
				{
					q: "Can doctors adjust my treatment plan during an online consultation?",
					a: "Healthcare professionals can review your current treatment plan, discuss your progress, and provide recommendations or adjustments when medically appropriate and permitted by applicable regulations."
				},
				{
					q: "What information should I prepare for a chronic care consultation?",
					a: "Before your appointment, prepare details about your medical history, current symptoms, medications, previous test results, and any questions or concerns you would like to discuss."
				},
				{
					q: "Can virtual chronic care help prevent complications?",
					a: "Regular follow-ups and proper medical guidance can help patients better understand their condition, follow treatment recommendations, and identify potential concerns that may require further evaluation."
				},
				{
					q: "Can I discuss multiple health concerns during one consultation?",
					a: "Yes, patients can discuss multiple symptoms or health concerns during a consultation, allowing healthcare professionals to better understand their overall health needs."
				},
				{
					q: "What happens if my condition requires in-person treatment?",
					a: "If your healthcare professional determines that physical examinations, diagnostic tests, or emergency treatment are necessary, they will advise you to seek appropriate in-person medical care."
				}
			]
		},
		{
			label: "Patient Support & Benefits",
			items: [
				{
					q: "What are the benefits of online chronic care management?",
					a: "Virtual chronic care offers convenience, continuous medical support, easier access to healthcare professionals, personalized care plans, and reduced barriers to receiving regular healthcare."
				},
				{
					q: "Can chronic care consultations include lifestyle and wellness advice?",
					a: "Yes, healthcare professionals may provide guidance related to nutrition, physical activity, sleep habits, stress management, and healthy lifestyle choices that support long-term health."
				},
				{
					q: "Is virtual chronic care suitable for older adults?",
					a: "Yes, virtual chronic care can be a convenient option for older adults who require ongoing medical guidance, medication reviews, and routine health monitoring."
				},
				{
					q: "How quickly can I connect with a healthcare professional for chronic care?",
					a: "Humancare Connect offers convenient access to healthcare professionals, helping patients receive timely medical guidance without unnecessary delays."
				},
				{
					q: "Is my medical information secure during virtual consultations?",
					a: "Yes, Humancare Connect prioritizes patient privacy and uses secure virtual healthcare technology to protect your personal health information and maintain confidentiality."
				},
				{
					q: "Why choose Humancare Connect for chronic care and expert medical opinions?",
					a: "Humancare Connect provides secure online doctor consultations, access to trusted healthcare professionals, personalized chronic condition support, and expert medical opinions to help you take control of your long-term health with confidence."
				}
			]
		}
	],
	ctaHeadline: "Expert Chronic Care Support, Wherever You Are",
	ctaBody: "Manage long-term health conditions with confidence through continuous medical support, specialist guidance, personalized care plans, and expert medical opinions—all from the comfort of your home."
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
				to: "/category-consultant?category=eeb",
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
	const navigate = useNavigate();
	const content = /* @__PURE__ */ jsxs(motion.div, {
		className: "hcc-condition-card",
		tabIndex: cond.path ? 0 : -1,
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
		onKeyDown: (e) => {
			if (!cond.path && (e.key === "Enter" || e.key === " ") && cond.path) {
				e.preventDefault();
				navigate(cond.path);
			}
		},
		style: { cursor: cond.path ? "pointer" : "default" },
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
function EyeEarBone() {
	const priceInfo = useCategoryPriceInfo("eeb");
	const navigate = useNavigate();
	const goToBooking = () => navigate("/appointment-booking", { state: { categoryId: "eeb" } });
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
					backgroundImage: `url(${eye_ear_bone_specialty_care_default})`,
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
								categoryCode: "eeb"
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
export { EyeEarBone as default };
