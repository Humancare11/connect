import { o as FAQ, u as SEO } from "../entry-server.js";
import { t as child_family_care_services_default } from "./child-family-care-services-Brc1UkTu.js";
import { t as PriceText } from "./PriceText-D3Fv1arS.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as SpecialtyCard } from "./SpecialtyCard-DO0tKBEE.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { FiActivity, FiArrowRight, FiCalendar, FiCheckCircle, FiHeart, FiMapPin, FiShield, FiUser, FiVideo } from "react-icons/fi";
//#region src/pages/Categories/ChildFamilyCare.jsx
var cat = {
	label: "Children & Family Care",
	tagline: "Caring for your little ones",
	headline: "Compassionate Children & Family Care,",
	headlineAccent: "Whenever You Need It",
	subheadline: "Connect with experienced healthcare professionals for personalized family healthcare, pediatric support, and everyday medical guidance, delivering convenient, compassionate care for every stage of life.",
	bookingSpecialtyPlaceholder: "e.g. Adolescent Medicine",
	specialties: [{
		name: "Adolescent Medicine",
		desc: "Adolescent Medicine Comprehensive health care for teenagers and young adults with support for puberty, mental health, growth, nutrition, sports injuries and overall adolescent wellness",
		path: "/child-and-family-care/adolescent-medicine"
	}, {
		name: "Pediatrics",
		desc: "Kids’ Care Comprehensive care for infants, children and teens, from routine wellness exams and vaccinations to illness treatment, developmental support and preventive care that promotes healthy growth.",
		path: "/child-and-family-care/pediatrics"
	}],
	conditions: [
		{
			name: "Mood & Anxiety in Teens",
			path: "/child-and-family-care/adolescent-medicine/mood-anxiety-teens"
		},
		{
			name: "Puberty Concerns",
			path: "/child-and-family-care/adolescent-medicine/puberty-concerns"
		},
		{
			name: "Sports Injuries",
			path: "/child-and-family-care/adolescent-medicine/sports-injuries"
		},
		{
			name: "Ear Pain in Children",
			path: "/child-and-family-care/pediatrics/ear-pain-children"
		},
		{
			name: "Feeding Concerns",
			path: "/child-and-family-care/pediatrics/feeding-concerns"
		},
		{
			name: "Pediatric Cold & Flu",
			path: "/child-and-family-care/pediatrics/pediatric-cold-flu"
		},
		{
			name: "Pediatric Fever",
			path: "/child-and-family-care/pediatrics/pediatric-fever"
		},
		{
			name: "Skin Rash in Children",
			path: "/child-and-family-care/pediatrics/skin-rash-in-children"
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
			label: "General Care",
			items: [
				{
					q: "What is online children and family care?",
					a: "Online children and family care allows you to connect with licensed healthcare professionals through virtual doctor consultations for common illnesses, health concerns, preventive care, and general medical guidance for children and family members."
				},
				{
					q: "What health concerns can be treated through virtual children and family care?",
					a: "Virtual children and family care can help address common concerns such as colds, flu symptoms, fever, allergies, skin conditions, minor infections, digestive issues, and other non-emergency health conditions."
				},
				{
					q: "When should I schedule an online doctor consultation for my child?",
					a: "You should consider an online doctor consultation when your child has symptoms that need medical advice, such as a persistent fever, cough, rash, stomach discomfort, allergies, or other health concerns that are not life-threatening."
				},
				{
					q: "Can online doctors provide treatment recommendations for children?",
					a: "Yes, healthcare professionals can evaluate symptoms, provide medical guidance, recommend appropriate treatment options, and advise whether an in-person examination is necessary."
				},
				{
					q: "Are virtual doctor visits safe and effective for children?",
					a: "Yes, virtual healthcare provides a convenient and secure way for families to receive professional medical advice for many everyday health concerns while avoiding unnecessary travel and waiting rooms."
				}
			]
		},
		{
			label: "Child Wellness",
			items: [
				{
					q: "Can I speak with a doctor about my child's growth and development?",
					a: "Yes, children and family care consultations can include discussions about your child's growth, developmental milestones, nutrition, sleep habits, and overall wellness."
				},
				{
					q: "Is children and family care available for newborns and infants?",
					a: "Healthcare professionals can provide guidance for many newborn and infant concerns, including feeding, sleep, minor illnesses, and general wellness. Emergency situations require immediate in-person medical care."
				},
				{
					q: "Can virtual healthcare help with childhood allergies?",
					a: "Yes, online healthcare professionals can evaluate allergy symptoms, discuss possible triggers, recommend management strategies, and determine whether additional care is needed."
				},
				{
					q: "Can I consult a doctor for my child's fever online?",
					a: "Yes, virtual consultations can help assess fever symptoms, provide care recommendations, and guide you on whether your child needs further medical attention."
				},
				{
					q: "Can I use virtual family care for preventive health advice?",
					a: "Yes, online consultations can provide preventive health guidance, wellness advice, nutrition support, and recommendations for maintaining your family's overall health."
				}
			]
		},
		{
			label: "Virtual Consultations",
			items: [
				{
					q: "Can online family healthcare help with common illnesses?",
					a: "Yes, virtual family healthcare can support common conditions such as colds, seasonal illnesses, allergies, minor infections, and general health concerns for both children and adults."
				},
				{
					q: "Do online doctors prescribe medications for children?",
					a: "When medically appropriate and permitted by applicable regulations, healthcare professionals may provide prescriptions or treatment recommendations based on the child's condition and consultation."
				},
				{
					q: "What information should I prepare before my child's virtual appointment?",
					a: "It is helpful to have your child's symptoms, medical history, current medications, allergies, and any recent health changes ready before the consultation."
				},
				{
					q: "Can doctors diagnose illnesses during a virtual consultation?",
					a: "Healthcare professionals can assess many common conditions through a virtual consultation. However, some situations may require physical examinations, testing, or in-person care."
				},
				{
					q: "How quickly can my family connect with a healthcare professional?",
					a: "Humancare Connect offers convenient access to healthcare professionals, allowing families to receive timely medical guidance without long waits."
				}
			]
		},
		{
			label: "Family Support & Safety",
			items: [
				{
					q: "Can I get medical advice for my entire family through Humancare Connect?",
					a: "Yes, Humancare Connect provides convenient virtual healthcare services designed to support children, adults, and families with a wide range of everyday health concerns."
				},
				{
					q: "Is my family's medical information secure during online consultations?",
					a: "Yes, Humancare Connect prioritizes patient privacy and uses secure virtual healthcare technology to protect personal health information and maintain confidentiality."
				},
				{
					q: "What are the benefits of online children and family healthcare?",
					a: "Virtual healthcare offers convenience, easier access to healthcare professionals, personalized medical guidance, reduced travel time, and support from the comfort of your home."
				},
				{
					q: "When should I choose in-person emergency care instead of a virtual visit?",
					a: "You should seek immediate emergency medical care for serious symptoms such as difficulty breathing, severe injuries, seizures, unconsciousness, or any other urgent medical emergency."
				},
				{
					q: "Why choose Humancare Connect for children and family care?",
					a: "Humancare Connect provides secure online doctor consultations with trusted healthcare professionals, making it easier for families to access compassionate, personalized, and convenient healthcare whenever they need it."
				}
			]
		}
	],
	ctaHeadline: "Comprehensive Family Care, Wherever You Are",
	ctaBody: "Connect with trusted healthcare professionals for children, infants, and the entire family. Get expert medical guidance, treatment recommendations, and preventive care from the comfort of home."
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
				to: "/category-consultant?category=family",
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
	useNavigate();
	return /* @__PURE__ */ jsx(motion.div, {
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
		children: cond.path ? /* @__PURE__ */ jsxs(Link, {
			to: cond.path,
			className: "hcc-condition-link",
			"aria-label": `View ${cond.name}`,
			style: {
				display: "block",
				color: "inherit",
				textDecoration: "none"
			},
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "hcc-condition-name",
					children: cond.name
				}),
				/* @__PURE__ */ jsx("p", {
					className: "hcc-condition-desc",
					children: cond.desc
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "hcc-condition-expand",
					children: ["Learn more ", /* @__PURE__ */ jsx(FiArrowRight, { size: 13 })]
				})
			]
		}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
			className: "hcc-condition-name",
			children: cond.name
		}), /* @__PURE__ */ jsx("p", {
			className: "hcc-condition-desc",
			children: cond.desc
		})] })
	});
}
function ChildFamilyCare() {
	const priceInfo = useCategoryPriceInfo("family");
	const navigate = useNavigate();
	const goToBooking = () => navigate("/appointment-booking", { state: { categoryId: "family" } });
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
					backgroundImage: `url(${child_family_care_services_default})`,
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
								categoryCode: "family"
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
export { ChildFamilyCare as default };
