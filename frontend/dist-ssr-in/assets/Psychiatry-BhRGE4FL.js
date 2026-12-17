import { o as FAQ, u as SEO } from "../entry-server.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiBriefcase, FiCalendar, FiCheckCircle, FiCompass, FiDroplet, FiGlobe, FiHeart, FiMonitor, FiMoon, FiSearch, FiShield, FiThermometer, FiTrendingUp, FiUsers, FiZap } from "react-icons/fi";
import { MdOutlineSpa, MdOutlineVaccines } from "react-icons/md";
import "react-icons/gi";
//#endregion
//#region src/pages/Specialty/MentalHealth/Psychiatry.jsx
var SPECIALTY_DATA = {
	slug: "psychiatry",
	name: "Psychiatry",
	categoryId: "mental",
	tagline: "Compassionate Mental Health Care Designed Around You.",
	heroDescription: "Psychiatry specialists diagnose, treat, and manage mental health conditions that affect emotions, thoughts, behaviors, relationships, and overall well-being. Whether you're experiencing anxiety, depression, sleep difficulties, attention challenges, or mood disorders, psychiatric care provides personalized support to help you feel better and improve your quality of life.",
	heroImage: "/assets/psychiatry-mental-health-specialist-consultation-banner-CebDET9V.webp",
	heroAlt: "Board-certified psychiatrist providing a mental health consultation for anxiety, depression, ADHD, PTSD, and emotional wellness.",
	overviewImage: "/assets/psychiatrist-patient-mental-health-evaluation-consultation-BNCfHHHN.webp",
	overviewAlt: "Psychiatrist discussing mental health symptoms and personalized treatment options with a patient during a behavioral health consultation.",
	overviewDescription: "Psychiatry is a medical specialty focused on the diagnosis, treatment, prevention, and management of mental health conditions. Psychiatrists are medical doctors trained to evaluate emotional, psychological, and behavioral concerns while providing comprehensive treatment plans tailored to individual needs.",
	overviewImportance: "Mental health conditions can affect every aspect of life, including work performance, relationships, sleep quality, physical health, and overall happiness. Through early intervention, ongoing support, and personalized treatment, psychiatric care helps individuals manage symptoms and improve daily functioning.",
	conditionsTreated: "Psychiatry specialists diagnose and manage anxiety, depression, ADHD, bipolar disorder, PTSD, insomnia, OCD, panic attacks, and other mental health conditions.",
	whenToConsult: "Schedule a psychiatric consultation if you experience persistent sadness, excessive worry, panic attacks, mood changes, sleep disturbances, concentration difficulties, emotional distress, or symptoms affecting daily life.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Psychiatric Evaluations",
			description: "Comprehensive mental health assessments to understand symptoms, concerns, and treatment needs."
		},
		{
			Icon: FiThermometer,
			title: "Medication Management",
			description: "Personalized medication evaluations, adjustments, monitoring, and ongoing psychiatric care."
		},
		{
			Icon: MdOutlineVaccines,
			title: "Anxiety & Mood Disorder Treatment",
			description: "Evidence-based treatment plans for anxiety, depression, bipolar disorder, and related conditions."
		},
		{
			Icon: FiDroplet,
			title: "ADHD Assessments & Support",
			description: "Evaluation and treatment options for attention, focus, impulsivity, and executive functioning challenges."
		},
		{
			Icon: MdOutlineSpa,
			title: "Sleep & Behavioral Health Support",
			description: "Care for insomnia, sleep-related concerns, emotional wellness, and mental health conditions."
		},
		{
			Icon: FiUsers,
			title: "Ongoing Mental Health Care",
			description: "Long-term support, symptom monitoring, and personalized treatment planning."
		}
	],
	benefits: [
		{
			Icon: FiSearch,
			title: "Improved Emotional Well-Being",
			description: "Reduce symptoms and improve emotional balance, resilience, and overall wellness."
		},
		{
			Icon: FiTrendingUp,
			title: "Better Daily Functioning",
			description: "Support work performance, relationships, focus, productivity, and quality of life."
		},
		{
			Icon: FiShield,
			title: "Personalized Treatment",
			description: "Receive individualized care plans based on your symptoms, goals, and health history."
		},
		{
			Icon: FiHeart,
			title: "Long-Term Mental Health Support",
			description: "Build sustainable strategies to manage symptoms and maintain mental wellness."
		}
	],
	conditions: [
		{
			Icon: FiActivity,
			name: "ADHD Evaluation",
			desc: "Attention, focus, and hyperactivity concerns",
			path: "/mental-health/psychiatry/adhd-evaluation"
		},
		{
			name: "Anxiety",
			desc: "Excessive worry, stress, and nervousness",
			path: "/mental-health/psychiatry/anxiety"
		},
		{
			Icon: FiTrendingUp,
			name: "Bipolar disorder follow-up",
			desc: "Red, itchy, irritated skin in kids",
			path: "/mental-health/psychiatry/bipolar-disorder-follow-up"
		},
		{
			Icon: FiHeart,
			name: "Depression",
			desc: "Red, itchy, irritated skin in kids",
			path: "/mental-health/psychiatry/depression"
		},
		{
			Icon: FiMoon,
			name: "PTSD",
			desc: "Red, itchy, irritated skin in kids",
			path: "/mental-health/psychiatry/ptsd"
		},
		{
			Icon: FiShield,
			name: "OCD",
			desc: "Red, itchy, irritated skin in kids",
			path: "/mental-health/psychiatry/ocd"
		},
		{
			Icon: FiAlertCircle,
			name: "PTSD (Post-Traumatic Stress Disorder)",
			desc: "Red, itchy, irritated skin in kids",
			path: "/mental-health/psychiatry/ptsd"
		},
		{
			Icon: FiCompass,
			name: "Panic attacks",
			desc: "Red, itchy, irritated skin in kids",
			path: "/mental-health/psychiatry/panic-attacks"
		},
		{
			Icon: FiBriefcase,
			name: "Insomnia",
			desc: "Red, itchy, irritated skin in kids",
			path: "/mental-health/psychiatry/insomnia"
		}
	],
	faqs: [
		{
			question: "What is psychiatry?",
			answer: "Psychiatry is the medical specialty focused on diagnosing, treating, and preventing mental health conditions."
		},
		{
			question: "What conditions do psychiatrists treat?",
			answer: "Psychiatrists commonly treat anxiety, depression, ADHD, bipolar disorder, PTSD, OCD, insomnia, panic attacks, and other mental health concerns."
		},
		{
			question: "How is a psychiatrist different from a therapist?",
			answer: "Psychiatrists are medical doctors who can diagnose conditions, prescribe medications, and provide treatment plans, while therapists primarily provide counseling and psychotherapy."
		},
		{
			question: "When should I see a psychiatrist?",
			answer: "Consider seeing a psychiatrist if symptoms are affecting your daily life, relationships, work performance, sleep, or emotional well-being."
		},
		{
			question: "Can psychiatrists prescribe medication?",
			answer: "Yes. Psychiatrists are licensed medical doctors who can prescribe and manage medications when appropriate."
		},
		{
			question: "What is ADHD?",
			answer: "ADHD is a condition that can affect attention, focus, organization, impulse control, and executive functioning."
		},
		{
			question: "What are common symptoms of anxiety?",
			answer: "Symptoms may include excessive worry, nervousness, racing thoughts, restlessness, and physical tension."
		},
		{
			question: "What causes depression?",
			answer: "Depression can result from a combination of biological, psychological, environmental, and life-related factors."
		},
		{
			question: "What is bipolar disorder?",
			answer: "Bipolar disorder is a mood condition characterized by episodes of elevated mood and periods of depression."
		},
		{
			question: "What is PTSD?",
			answer: "PTSD is a condition that may develop after experiencing or witnessing a traumatic event."
		},
		{
			question: "What are panic attacks?",
			answer: "Panic attacks are sudden episodes of intense fear that may cause rapid heartbeat, dizziness, sweating, and shortness of breath."
		},
		{
			question: "Can insomnia affect mental health?",
			answer: "Yes. Poor sleep can significantly impact mood, concentration, stress levels, and emotional well-being."
		},
		{
			question: "What is OCD?",
			answer: "Obsessive-Compulsive Disorder involves recurring unwanted thoughts and repetitive behaviors performed to reduce anxiety."
		},
		{
			question: "Are psychiatric appointments confidential?",
			answer: "Yes. Psychiatric services follow strict privacy and confidentiality standards."
		},
		{
			question: "Can telehealth be used for psychiatry appointments?",
			answer: "Yes. Many psychiatric evaluations, medication reviews, and follow-up visits can be conducted virtually."
		},
		{
			question: "How long does psychiatric treatment take?",
			answer: "Treatment duration varies depending on individual needs, symptoms, treatment goals, and progress."
		},
		{
			question: "Can psychiatry help improve quality of life?",
			answer: "Yes. Effective treatment can improve emotional wellness, relationships, productivity, and overall daily functioning."
		},
		{
			question: "How can I schedule an appointment with a psychiatry specialist?",
			answer: "You can book an appointment online and connect with a qualified psychiatry specialist through virtual or in-person care options."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Board-Certified Specialists",
		description: "Receive care from experienced psychiatry providers dedicated to evidence-based mental healthcare."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule consultations quickly with convenient appointment availability."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect securely with psychiatry specialists from the comfort and privacy of your home."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Receive assistance understanding healthcare coverage, authorizations, and billing-related questions."
	},
	{
		Icon: FiHeart,
		title: "Personalized Care",
		description: "Benefit from treatment plans tailored to your symptoms, goals, and mental health needs."
	},
	{
		Icon: FiGlobe,
		title: "Nationwide Provider Network",
		description: "Access trusted mental health professionals and coordinated specialty care services."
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
function Psychiatry({ data = SPECIALTY_DATA }) {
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
						height: "520",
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
									children: "Mental health"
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
								})
							]
						}), /* @__PURE__ */ jsx(SpecialityBookingCard, {
							priceInfo,
							categoryId: data.categoryId,
							name: data.name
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
								" specialists provide expert care for a wide range of mental health, emotional wellness, and behavioral health concerns."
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced psychiatry specialists with advanced technology to make mental healthcare more accessible, convenient, and personalized." })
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
								children: "Take the first step toward better mental health and emotional well-being. Schedule an appointment with a psychiatry specialist and receive personalized care designed to support your goals, symptoms, and overall quality of life."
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
export { Psychiatry as default };
