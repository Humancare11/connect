import { o as FAQ, u as SEO } from "../entry-server.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCalendar, FiCheckCircle, FiDroplet, FiGlobe, FiHeart, FiMonitor, FiSearch, FiShield, FiThermometer, FiTrendingUp, FiUsers, FiZap } from "react-icons/fi";
import { MdOutlineSpa, MdOutlineVaccines } from "react-icons/md";
import "react-icons/gi";
//#endregion
//#region src/pages/Specialty/MentalHealth/PsychologyCounseling.jsx
var SPECIALTY_DATA = {
	slug: "psychology-counseling",
	name: "Psychology Counseling",
	categoryId: "mental",
	tagline: "Compassionate Support for Life's Emotional Challenges.",
	heroDescription: "Psychology counseling provides a safe, supportive space to explore thoughts, emotions, behaviors, and life experiences. Whether you're facing stress, grief, relationship difficulties, trauma, or self-esteem concerns, counseling can help you develop healthier coping strategies, improve emotional well-being, and build resilience for everyday life. Through personalized counseling and evidence-based therapeutic approaches, psychology specialists help individuals navigate challenges, strengthen emotional health, and achieve personal growth.",
	heroImage: "/assets/psychology-counseling-mental-health-support-therapy-O0ZKn-9V.webp",
	heroAlt: "Licensed psychology counselor providing mental health support, therapy, stress management, and emotional wellness counseling",
	overviewImage: "/assets/psychology-counseling-session-emotional-wellness-CFwO5HyX.webp",
	overviewAlt: "Psychology counseling session helping patients with emotional wellness, stress management, trauma support, and personal growth",
	overviewDescription: "Psychology counseling focuses on helping individuals understand and manage emotional, behavioral, and interpersonal challenges. Licensed counselors and psychologists provide professional support for life transitions, stress, grief, relationships, trauma, self-esteem concerns, and emotional well-being.",
	overviewImportance: "Counseling is not only for mental health conditions. Many people seek counseling to improve coping skills, strengthen relationships, build confidence, process difficult experiences, and develop healthier ways of managing life's challenges.",
	conditionsTreated: "Psychology counselors help individuals manage grief and loss, low self-esteem, relationship stress, trauma, emotional distress, stress management concerns, and personal growth challenges.",
	whenToConsult: "Consider counseling if you're experiencing emotional difficulties, relationship challenges, overwhelming stress, low confidence, grief, trauma, or life changes that are affecting your daily well-being.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Individual Counseling",
			description: "One-on-one sessions focused on emotional wellness, self-discovery, and personal growth."
		},
		{
			Icon: FiThermometer,
			title: "Stress Management Counseling",
			description: "Support for managing everyday stress, burnout, and overwhelming life demands."
		},
		{
			Icon: MdOutlineVaccines,
			title: "Relationship Counseling Support",
			description: "Guidance for communication challenges, interpersonal conflicts, and relationship concerns."
		},
		{
			Icon: FiDroplet,
			title: "Trauma-Informed Care",
			description: "Compassionate support for processing difficult experiences and emotional healing."
		},
		{
			Icon: MdOutlineSpa,
			title: "Self-Esteem & Confidence Building",
			description: "Strategies to improve self-worth, confidence, resilience, and emotional well-being."
		},
		{
			Icon: FiUsers,
			title: "Life Transition Counseling",
			description: "Support for navigating major life changes, career shifts, family changes, and personal challenges."
		}
	],
	benefits: [
		{
			Icon: FiSearch,
			title: "Improved Emotional Health",
			description: "Develop healthier ways to manage emotions and life's challenges."
		},
		{
			Icon: FiTrendingUp,
			title: "Stronger Relationships",
			description: "Improve communication, emotional awareness, and interpersonal connections."
		},
		{
			Icon: FiShield,
			title: "Better Stress Management",
			description: "Learn practical coping strategies for stress and emotional resilience."
		},
		{
			Icon: FiHeart,
			title: "Personal Growth & Self-Confidence",
			description: "Build self-awareness, confidence, and skills for long-term well-being."
		}
	],
	conditions: [
		{
			Icon: FiHeart,
			name: "Grief and Loss",
			desc: "Emotional pain after a loss",
			path: "/mental-health/psychology-counseling/grief-and-loss"
		},
		{
			Icon: FiTrendingUp,
			name: "Low Self-Esteem",
			desc: "Building confidence and self worth",
			path: "/mental-health/psychology-counseling/low-self-esteem"
		},
		{
			Icon: FiUsers,
			name: "Relationship Stress",
			desc: "Red, itchy, irritated skin in kids",
			path: "/mental-health/psychology-counseling/relationship-stress"
		},
		{
			Icon: FiZap,
			name: "Stress",
			desc: "Red, itchy, irritated skin in kids",
			path: "/mental-health/psychology-counseling/stress"
		}
	],
	faqs: [
		{
			question: "What is psychology counseling?",
			answer: "Psychology counseling is a professional service that helps individuals manage emotional, behavioral, and life-related challenges."
		},
		{
			question: "What issues can counseling help with?",
			answer: "Counseling can help with stress, grief, relationship concerns, trauma, self-esteem issues, life transitions, and emotional wellness."
		},
		{
			question: "Do I need a mental health diagnosis to see a counselor?",
			answer: "No. Many people seek counseling for personal growth, stress management, and life challenges without having a mental health diagnosis."
		},
		{
			question: "What is grief counseling?",
			answer: "Grief counseling helps individuals process loss, cope with emotions, and adapt to life after significant changes or bereavement."
		},
		{
			question: "Can counseling improve self-esteem?",
			answer: "Yes. Counseling can help identify negative thought patterns and develop healthier self-confidence and self-worth."
		},
		{
			question: "How can counseling help with stress?",
			answer: "Counselors provide coping strategies, emotional support, and practical tools to manage stress effectively."
		},
		{
			question: "What is trauma-informed counseling?",
			answer: "Trauma-informed counseling provides compassionate care that recognizes and addresses the impact of difficult experiences."
		},
		{
			question: "Can counseling help relationship problems?",
			answer: "Yes. Counseling can improve communication, conflict resolution, emotional understanding, and relationship dynamics."
		},
		{
			question: "Is counseling confidential?",
			answer: "Yes. Counseling sessions follow strict privacy and confidentiality standards."
		},
		{
			question: "How long does counseling take?",
			answer: "The length of counseling varies depending on individual goals, concerns, and progress."
		},
		{
			question: "Can counseling help with life transitions?",
			answer: "Yes. Counselors often help individuals navigate major personal, professional, and family life changes."
		},
		{
			question: "What happens during the first counseling session?",
			answer: "The counselor will discuss your concerns, goals, personal history, and determine the best approach for support."
		},
		{
			question: "Can counseling help with workplace stress?",
			answer: "Yes. Counseling can provide strategies for managing stress, burnout, workplace challenges, and work-life balance."
		},
		{
			question: "Is telehealth counseling effective?",
			answer: "Many individuals find virtual counseling convenient, effective, and comfortable for ongoing support."
		},
		{
			question: "Can counseling help build confidence?",
			answer: "Yes. Counselors help individuals develop self-awareness, challenge negative beliefs, and improve confidence."
		},
		{
			question: "What are healthy coping skills?",
			answer: "Healthy coping skills include stress management techniques, emotional regulation strategies, mindfulness, and problem-solving approaches."
		},
		{
			question: "How often should I attend counseling sessions?",
			answer: "Session frequency depends on your goals, concerns, and recommendations from your counselor."
		},
		{
			question: "How can I schedule an appointment with a psychology counselor?",
			answer: "You can book an appointment online and connect with a licensed psychology counselor through virtual or in-person care options."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Licensed Mental Health Professionals",
		description: "Receive care from experienced counselors trained in emotional wellness and personal growth."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule counseling sessions quickly with flexible appointment options."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect securely with counselors from the comfort and privacy of your home."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Receive assistance understanding healthcare coverage, authorizations, and billing-related questions."
	},
	{
		Icon: FiHeart,
		title: "Personalized Care",
		description: "Benefit from counseling plans tailored to your personal experiences, goals, and challenges."
	},
	{
		Icon: FiGlobe,
		title: "Nationwide Provider Network",
		description: "Access trusted mental health professionals and coordinated support services."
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
function PsychologyCounseling({ data = SPECIALTY_DATA }) {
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
								" provide support for a wide range of emotional, behavioral, and life-related challenges."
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced psychology counselors with advanced technology to make emotional wellness support more accessible, convenient, and personalized." })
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
								children: "Take the next step toward emotional wellness, personal growth, and healthier coping strategies. Schedule a counseling session and receive compassionate support designed around your unique needs and goals."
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
export { PsychologyCounseling as default };
