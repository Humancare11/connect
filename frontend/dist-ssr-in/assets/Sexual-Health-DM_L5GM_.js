import { o as FAQ, u as SEO } from "../entry-server.js";
import { t as sexual_health_treatment_services_default } from "./sexual-health-treatment-services-eaXyzyuQ.js";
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
//#region src/pages/Categories/Sexual-Health.jsx
var cat = {
	label: "Sexual Health",
	tagline: "Sexual Health",
	headline: "Confidential Sexual Health Care, ",
	headlineAccent: "Designed Around Your Needs",
	subheadline: "Connect with experienced healthcare professionals for personalized sexual health support, intimate health concerns, preventive care, and medical guidance through secure online doctor consultations.",
	bookingSpecialtyPlaceholder: "e.g. Sexual Health",
	specialties: [{
		name: " Sexual Health",
		desc: " Confidential care for STI concerns, HIV prevention, PrEP guidance, herpes, chlamydia, gonorrhea, partner exposure risks, and overall sexual wellness. ",
		path: "/sexual-health/sexual-health-and-wellness"
	}],
	conditions: [
		{
			name: "Chlamydia",
			path: "/sexual-health/sexual-health-and-wellness/chlamydia"
		},
		{
			name: "Gonorrhea",
			path: "/sexual-health/sexual-health-and-wellness/gonorrhea"
		},
		{
			name: "Herpes",
			path: "/sexual-health/sexual-health-and-wellness/herpes"
		},
		{
			name: "HIV Prevention / PrEP Guidance",
			path: "/sexual-health/sexual-health-and-wellness/hiv-prevention-guidance"
		},
		{
			name: "Partner Exposure Concerns",
			path: "/sexual-health/sexual-health-and-wellness/partner-exposure-concerns"
		},
		{
			name: "Safe Sex Counseling",
			path: "/sexual-health/sexual-health-and-wellness/safe-sex-counseling"
		},
		{
			name: "STI Consultation",
			path: "/sexual-health/sexual-health-and-wellness/sti-consultation"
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
	faqGroups: [{
		label: "Sexual Health",
		items: [
			{
				q: "What is sexual health care?",
				a: "Sexual health care focuses on maintaining physical, emotional, and reproductive well-being related to sexuality. It includes prevention, diagnosis, treatment guidance, and support for a wide range of sexual health concerns."
			},
			{
				q: "What sexual health concerns can be discussed during an online consultation?",
				a: "Virtual consultations can help address concerns such as sexually transmitted infections (STIs), changes in sexual function, discomfort during intimacy, reproductive health questions, and other sexual wellness concerns."
			},
			{
				q: "Can I talk to a doctor online about sexually transmitted infections (STIs)?",
				a: "Yes, healthcare professionals can discuss STI symptoms, risk factors, testing recommendations, treatment options, and steps to protect your sexual health."
			},
			{
				q: "Is online sexual health care private and confidential?",
				a: "Yes, Humancare Connect prioritizes patient confidentiality and uses secure virtual healthcare technology to protect your personal health information."
			},
			{
				q: "Can I receive treatment recommendations for sexual health concerns?",
				a: "Yes, healthcare professionals can evaluate symptoms, provide medical guidance, and recommend appropriate treatment options when necessary."
			},
			{
				q: "Can I discuss concerns about sexual performance or desire?",
				a: "Yes, online consultations provide a private, judgment-free space to discuss concerns related to sexual desire, performance, satisfaction, and overall sexual wellness."
			},
			{
				q: "Can virtual consultations help with erectile dysfunction or other sexual function concerns?",
				a: "Yes, healthcare professionals can assess symptoms, discuss possible causes, and recommend appropriate treatment options or next steps for sexual function concerns."
			},
			{
				q: "Can I get advice about safe sex and sexual wellness?",
				a: "Yes, healthcare professionals can provide education on safe sexual practices, contraception, STI prevention, and maintaining healthy sexual relationships."
			},
			{
				q: "What should I prepare before a sexual health consultation?",
				a: "Be ready to discuss your symptoms, medical history, medications, sexual health concerns, and any questions you want to ask your healthcare professional."
			},
			{
				q: "Can I discuss birth control or contraception during an online consultation?",
				a: "Yes, healthcare professionals can guide you on birth control methods, contraception options, and help determine what may be suitable for your needs."
			},
			{
				q: "Can online consultations help with pain or discomfort during intimacy?",
				a: "Yes, doctors can evaluate symptoms, identify possible causes, and recommend appropriate care or further medical evaluation if needed."
			},
			{
				q: "Can I receive prescriptions through an online sexual health consultation?",
				a: "When medically appropriate and permitted by applicable regulations, healthcare professionals may provide prescriptions or treatment recommendations based on your condition."
			},
			{
				q: "How often should I get sexual health checkups?",
				a: "The frequency of sexual health screenings depends on your age, medical history, sexual activity, and individual risk factors as advised by your healthcare professional."
			},
			{
				q: "Can I seek a second opinion for a sexual health condition?",
				a: "Yes, Humancare Connect allows you to connect with experienced healthcare professionals for additional medical guidance and expert opinions."
			},
			{
				q: "Are sexual health concerns common?",
				a: "Yes, sexual health concerns are common and can affect people of different ages. Consulting a healthcare professional can help you understand symptoms and treatment options."
			},
			{
				q: "What are the benefits of virtual sexual health care?",
				a: "Virtual sexual health consultations provide privacy, convenience, easy access to healthcare professionals, and a comfortable environment to discuss sensitive concerns."
			},
			{
				q: "When should I seek immediate medical attention instead of an online consultation?",
				a: "You should seek urgent in-person medical care for severe pain, heavy bleeding, serious injuries, or any symptoms that require emergency evaluation."
			},
			{
				q: "Why choose Humancare Connect for sexual health care?",
				a: "Humancare Connect provides secure online consultations with trusted healthcare professionals, offering confidential, compassionate, and personalized sexual healthcare support."
			}
		]
	}],
	ctaHeadline: "Care That Supports Your Mind & Body",
	ctaBody: "Get trusted online support for everyday healthcare needs and mental wellness through secure consultations with experienced healthcare professionals. Whether it's physical symptoms or emotional well-being, we're here to help you feel better, every day."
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
				to: "/category-consultant?category=sexual",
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
function SexualHealth() {
	const priceInfo = useCategoryPriceInfo("sexual");
	const navigate = useNavigate();
	const goToBooking = () => navigate("/appointment-booking", { state: { categoryId: "sexual" } });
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
					backgroundImage: `url(${sexual_health_treatment_services_default})`,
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
								categoryCode: "sexual"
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
export { SexualHealth as default };
