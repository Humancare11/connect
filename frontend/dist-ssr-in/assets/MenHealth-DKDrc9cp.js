import { o as FAQ, u as SEO } from "../entry-server.js";
import { t as mens_health_wellness_services_default } from "./mens-health-wellness-services-DS8Mq_ak.js";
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
//#region src/pages/Categories/MenHealth.jsx
var cat = {
	label: "Men's Health",
	tagline: "Men's Health",
	headline: "Comprehensive Men's Health Care, Designed Around",
	headlineAccent: " Your Well-Being ",
	subheadline: "Connect with experienced healthcare professionals for personalized men's health services, preventive care, sexual wellness, hormonal health concerns, and everyday medical guidance through secure online doctor consultations.",
	bookingSpecialtyPlaceholder: "e.g.Men's Health",
	specialties: [{
		name: "Men's Health",
		desc: " Expert care for testosterone imbalance, erectile dysfunction, prostate health, fertility concerns, hair loss, sexual wellness, and healthy aging with personalized treatment plans.  ",
		path: "/mens-health/men-health"
	}, {
		name: "Urology",
		desc: "Specialized care for urinary tract conditions, kidney stones, bladder problems, UTIs, urinary incontinence, and male urological health with personalized treatment and support.",
		path: "/mens-health/urology"
	}],
	conditions: [
		{
			name: "Erectile Dysfunction",
			path: "/mens-health/men-health/erectile-dysfunction"
		},
		{
			name: "Low Testosterone Symptoms",
			path: "/mens-health/men-health/low-testosterone-symptoms"
		},
		{
			name: "Hair Loss",
			path: "/mens-health/men-health/hair-loss"
		},
		{
			name: "Low Libido",
			path: "/mens-health/men-health/low-libido"
		},
		{
			name: "Prostate Health",
			path: "/mens-health/men-health/prostate-health"
		},
		{
			name: "Blood in urine",
			path: "/mens-health/urology/blood-in-urine"
		},
		{
			name: "Bladder problems",
			path: "/mens-health/urology/bladder-problems"
		},
		{
			name: "Kidney Stones",
			path: "/mens-health/urology/kidney-stones"
		},
		{
			name: "Urinary Tract Infections (UTI)",
			path: "/mens-health/urology/urinary-tract-infection"
		},
		{
			name: "Urinary Incontinence",
			path: "/mens-health/urology/urinary-incontinence"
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
			label: "Men's Health Care",
			items: [
				{
					q: "What is men's health care?",
					a: "Men's health care focuses on preventing, diagnosing, and managing health concerns that commonly affect men, including physical health, sexual wellness, hormonal balance, and overall well-being."
				},
				{
					q: "What men's health concerns can be discussed during an online consultation?",
					a: "Virtual consultations can address concerns such as erectile dysfunction, low testosterone symptoms, hair loss, urinary issues, sexual health concerns, stress, fatigue, and general health questions."
				},
				{
					q: "Can I talk to a doctor online about erectile dysfunction?",
					a: "Yes, healthcare professionals can discuss erectile dysfunction symptoms, possible causes, available treatment options, and recommend the appropriate next steps based on your health needs."
				},
				{
					q: "Can online doctors help with low testosterone concerns?",
					a: "Yes, doctors can evaluate symptoms related to hormonal changes, recommend appropriate testing when necessary, and provide medical guidance for managing testosterone-related concerns."
				},
				{
					q: "Can I receive treatment recommendations for hair loss?",
					a: "Yes, healthcare professionals can assess hair thinning or hair loss concerns, discuss potential causes, and recommend suitable treatment options."
				}
			]
		},
		{
			label: "Sexual & Urinary Health",
			items: [
				{
					q: "Can I discuss urinary problems during a virtual consultation?",
					a: "Yes, online doctor consultations can help address concerns such as frequent urination, painful urination, difficulty urinating, or changes in urinary habits."
				},
				{
					q: "Can I discuss sexual health concerns online?",
					a: "Yes, virtual consultations provide a private and comfortable environment to discuss sexual wellness concerns, performance issues, sexually transmitted infections, and other intimate health questions."
				},
				{
					q: "Can online consultations help with stress, fatigue, and low energy?",
					a: "Yes, doctors can evaluate ongoing fatigue, stress, changes in energy levels, and related health concerns to identify possible causes and recommend appropriate care."
				},
				{
					q: "Can I discuss healthy aging and age-related concerns?",
					a: "Yes, healthcare professionals can provide guidance on healthy aging, hormonal changes, energy levels, sexual wellness, and maintaining overall health as you age."
				}
			]
		},
		{
			label: "Consultations & Treatment",
			items: [
				{
					q: "Can online men's health consultations help with preventive care?",
					a: "Yes, healthcare professionals can provide preventive health guidance, wellness recommendations, health screening advice, and lifestyle support to maintain long-term health."
				},
				{
					q: "What should I prepare before a men's health consultation?",
					a: "Prepare details about your symptoms, medical history, current medications, previous test results, and any health concerns you would like to discuss with your healthcare professional."
				},
				{
					q: "Can I get a second opinion for a men's health condition?",
					a: "Yes, Humancare Connect provides access to experienced healthcare professionals who can offer additional medical guidance and expert opinions."
				},
				{
					q: "Can I receive prescriptions through an online consultation?",
					a: "When medically appropriate and permitted by applicable regulations, healthcare professionals may provide prescriptions or treatment recommendations based on your condition."
				},
				{
					q: "Are virtual men's health consultations suitable for routine health concerns?",
					a: "Yes, virtual healthcare is a convenient option for discussing everyday health concerns, preventive care, and general medical questions."
				},
				{
					q: "How can I schedule an appointment with a men's health specialist?",
					a: "You can book an appointment online and connect with a qualified men's health specialist through virtual or in-person care options."
				}
			]
		},
		{
			label: "Patient Support & Privacy",
			items: [
				{
					q: "Is online men's health care private and confidential?",
					a: "Yes, Humancare Connect prioritizes patient confidentiality and uses secure virtual healthcare technology to protect personal health information."
				},
				{
					q: "How quickly can I connect with a healthcare professional?",
					a: "Humancare Connect provides convenient access to healthcare professionals, helping patients receive timely medical guidance without unnecessary waiting."
				},
				{
					q: "What are the benefits of virtual men's health care?",
					a: "Virtual men's health care offers convenience, privacy, personalized medical support, easier access to healthcare professionals, and quality care from the comfort of your home."
				},
				{
					q: "Why choose Humancare Connect for men's health care?",
					a: "Humancare Connect provides secure online doctor consultations with trusted healthcare professionals, delivering confidential, compassionate, and patient-centered care designed around men's unique healthcare needs."
				}
			]
		}
	],
	ctaHeadline: "Confidential Men's Healthcare, Wherever You Are",
	ctaBody: "Connect with experienced healthcare professionals for men's health concerns, sexual wellness, hormonal health, preventive care, healthy aging, and ongoing support through secure online consultations designed around your needs."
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
				to: "/category-consultant?category=men",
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
function MenHealth() {
	const priceInfo = useCategoryPriceInfo("men");
	const navigate = useNavigate();
	const goToBooking = () => navigate("/appointment-booking", { state: { categoryId: "men" } });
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
					backgroundImage: `url(${mens_health_wellness_services_default})`,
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
								categoryCode: "men"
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
export { MenHealth as default };
