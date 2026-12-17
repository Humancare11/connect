import { o as FAQ, u as SEO } from "../entry-server.js";
import { t as orthopedic_bone_joint_care_default } from "./orthopedic-bone-joint-care-MQOnQba1.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCalendar, FiCheckCircle, FiCompass, FiDroplet, FiGlobe, FiHeart, FiLayers, FiMonitor, FiSearch, FiShield, FiThermometer, FiTrendingUp, FiUsers, FiZap } from "react-icons/fi";
import { MdOutlineSpa, MdOutlineVaccines } from "react-icons/md";
import "react-icons/gi";
//#endregion
//#region src/pages/Specialty/EyeEarAndBone/Orthopedics.jsx
var SPECIALTY_DATA = {
	slug: "orthopedics",
	name: "Orthopedics",
	categoryId: "eeb",
	tagline: "Expert Care for Bones, Joints, Muscles, and Mobility.",
	heroDescription: "Orthopedic specialists diagnose and treat conditions affecting the bones, joints, muscles, ligaments, tendons, and spine. From arthritis and back pain to knee injuries and muscle strains, orthopedic care focuses on reducing pain, restoring mobility, improving function, and helping patients maintain an active lifestyle.",
	heroImage: orthopedic_bone_joint_care_default,
	heroAlt: "Board-certified orthopedic specialist consulting with a patient for bone, joint, muscle, spine, and mobility care.",
	overviewImage: "/assets/orthopedic-doctor-bone-joint-examination-bwY7Vbfx.webp",
	overviewAlt: "Orthopedic specialist evaluating a patient's knee, joints, and mobility during a musculoskeletal examination.",
	overviewDescription: "Orthopedics is a medical specialty focused on the prevention, diagnosis, treatment, and rehabilitation of conditions affecting the musculoskeletal system. Orthopedic specialists care for injuries, chronic pain conditions, joint disorders, arthritis, and mobility-related concerns that impact daily activities and overall quality of life.",
	overviewImportance: "Through comprehensive evaluations, personalized treatment plans, rehabilitation guidance, and ongoing care, orthopedic specialists help patients improve movement, reduce discomfort, and achieve long-term musculoskeletal health.",
	conditionsTreated: "Orthopedic specialists diagnose and manage arthritis, osteoarthritis, back pain, knee pain, neck pain, muscle strains, joint injuries, and other conditions affecting bones, muscles, and joints.",
	whenToConsult: "Schedule a visit with an orthopedic specialist if you experience persistent joint pain, stiffness, swelling, limited mobility, back pain, neck pain, sports injuries, muscle strains, or musculoskeletal discomfort that affects your daily activities.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Joint Pain Evaluation & Treatment",
			description: "Comprehensive assessments and treatment plans for joint pain, stiffness, inflammation, and mobility concerns."
		},
		{
			Icon: FiThermometer,
			title: "Spine & Back Pain Management",
			description: "Diagnosis and care for back pain, neck pain, spinal conditions, and musculoskeletal discomfort."
		},
		{
			Icon: MdOutlineVaccines,
			title: "Arthritis & Osteoarthritis Care",
			description: "Long-term management strategies to reduce pain, improve joint function, and maintain mobility."
		},
		{
			Icon: FiDroplet,
			title: "Sports & Muscle Injury Treatment",
			description: "Evaluation and treatment of muscle strains, soft tissue injuries, and activity-related orthopedic conditions."
		},
		{
			Icon: MdOutlineSpa,
			title: "Mobility & Rehabilitation Support",
			description: "Personalized recommendations to improve movement, flexibility, strength, and overall physical function."
		},
		{
			Icon: FiUsers,
			title: "Preventive Orthopedic Care",
			description: "Ongoing monitoring and lifestyle guidance to help prevent future injuries and joint complications."
		}
	],
	benefits: [
		{
			Icon: FiSearch,
			title: "Reduced Pain & Discomfort",
			description: "Helps manage chronic and acute musculoskeletal pain through personalized treatment plans."
		},
		{
			Icon: FiTrendingUp,
			title: "Improved Mobility & Function",
			description: "Supports healthy movement and restores physical function for daily activities."
		},
		{
			Icon: FiShield,
			title: "Faster Recovery from Injuries",
			description: "Provides targeted treatment strategies to promote healing and rehabilitation."
		},
		{
			Icon: FiHeart,
			title: "Long-Term Joint & Bone Health",
			description: "Helps protect bones, joints, and muscles from future complications and degeneration."
		}
	],
	conditions: [
		{
			Icon: FiActivity,
			name: "Back pain",
			desc: "Pain, pressure, and ear discomfort",
			path: "/eye-ear-bone/orthopedics/back-pain"
		},
		{
			Icon: FiTrendingUp,
			name: "Neck pain",
			desc: "Relief for voice and throat changes",
			path: "/eye-ear-bone/orthopedics/neck-pain"
		},
		{
			Icon: FiShield,
			name: "Knee pain",
			desc: "Relief for a blocked nose",
			path: "/eye-ear-bone/orthopedics/knee-pain"
		},
		{
			Icon: FiZap,
			name: "Muscle Strains",
			desc: "Pain, irritation, or a scratchy throat",
			path: "/eye-ear-bone/orthopedics/muscle-strain"
		},
		{
			Icon: FiCompass,
			name: "Osteoarthritis",
			desc: "Relief for sore throat and swollen tonsils",
			path: "/eye-ear-bone/orthopedics/osteoarthritis"
		},
		{
			Icon: FiLayers,
			name: "Arthritis Advice",
			desc: "Spinning sensation and balance issues",
			path: "/eye-ear-bone/orthopedics/arthritis"
		}
	],
	faqs: [
		{
			question: "What is orthopedics?",
			answer: "Orthopedics is the medical specialty focused on diagnosing and treating conditions affecting bones, joints, muscles, ligaments, tendons, and the spine."
		},
		{
			question: "What conditions do orthopedic specialists treat?",
			answer: "Orthopedic specialists treat arthritis, osteoarthritis, back pain, neck pain, knee pain, sports injuries, muscle strains, and joint disorders."
		},
		{
			question: "When should I see an orthopedic specialist?",
			answer: "You should seek orthopedic care if you experience persistent joint pain, stiffness, swelling, reduced mobility, or musculoskeletal injuries."
		},
		{
			question: "What is arthritis?",
			answer: "Arthritis is a condition that causes joint inflammation, pain, stiffness, and reduced movement."
		},
		{
			question: "What is osteoarthritis?",
			answer: "Osteoarthritis is a degenerative joint condition that occurs when protective cartilage gradually wears down over time."
		},
		{
			question: "What causes back pain?",
			answer: "Back pain may result from muscle strain, poor posture, spinal conditions, arthritis, injuries, or repetitive movements."
		},
		{
			question: "What causes knee pain?",
			answer: "Knee pain can be caused by arthritis, ligament injuries, tendon problems, cartilage damage, overuse, or trauma."
		},
		{
			question: "What is a muscle strain?",
			answer: "A muscle strain occurs when muscle fibers are overstretched or torn due to overuse, improper movement, or injury."
		},
		{
			question: "When should neck pain be evaluated?",
			answer: "Neck pain should be evaluated if it persists, worsens, limits movement, or is associated with numbness, weakness, or neurological symptoms."
		},
		{
			question: "Can orthopedic specialists help with sports injuries?",
			answer: "Yes. Orthopedic specialists diagnose and treat injuries affecting muscles, joints, ligaments, tendons, and bones related to sports and physical activity."
		},
		{
			question: "What treatments are commonly used in orthopedics?",
			answer: "Treatment may include physical therapy, medications, activity modification, rehabilitation, injections, and preventive care strategies."
		},
		{
			question: "Can arthritis be cured?",
			answer: "While most forms of arthritis cannot be cured, symptoms can often be effectively managed to improve quality of life and mobility."
		},
		{
			question: "Are telehealth orthopedic appointments available?",
			answer: "Yes. Many consultations, follow-up visits, treatment discussions, and rehabilitation guidance can be provided through telehealth."
		},
		{
			question: "How can I improve joint health?",
			answer: "Regular exercise, maintaining a healthy weight, proper posture, stretching, and following medical recommendations can support joint health."
		},
		{
			question: "What are common signs of joint problems?",
			answer: "Symptoms may include pain, swelling, stiffness, reduced mobility, weakness, instability, and difficulty performing daily activities."
		},
		{
			question: "Can orthopedic conditions affect mobility?",
			answer: "Yes. Many musculoskeletal conditions can impact movement, balance, flexibility, strength, and overall physical function."
		},
		{
			question: "How can I prevent orthopedic injuries?",
			answer: "Proper warm-ups, strength training, safe exercise techniques, good posture, and injury prevention strategies can reduce risk."
		},
		{
			question: "How can I schedule an appointment with an orthopedic specialist?",
			answer: "You can schedule an appointment online, through telehealth services, or by contacting the healthcare team for assistance."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: "Board-Certified Specialists",
		description: "Receive care from experienced orthopedic providers dedicated to evidence-based musculoskeletal treatment."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule orthopedic consultations quickly with convenient appointment availability."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect securely with orthopedic specialists through virtual consultations and follow-up visits."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Receive assistance understanding healthcare coverage, authorizations, and billing-related questions."
	},
	{
		Icon: FiHeart,
		title: "Personalized Care",
		description: "Benefit from individualized treatment plans tailored to your symptoms, activity level, and health goals."
	},
	{
		Icon: FiGlobe,
		title: "Global Provider Network",
		description: "Access a broad network of orthopedic specialists and coordinated healthcare services."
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
function Orthopedics({ data = SPECIALTY_DATA }) {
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
						height: "1178",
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
									children: "Eye, Ear & Bone Care"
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
								" specialists diagnose and manage a wide range of eye and vision conditions to help protect your sight and improve overall eye health."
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced orthopedic specialists with advanced technology to make musculoskeletal care more accessible, convenient, and personalized." })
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
								children: "Take the next step toward better mobility, reduced pain, and improved musculoskeletal health. Schedule an in-person or virtual visit with an orthopedic specialist today and receive personalized care designed to keep you moving."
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
export { Orthopedics as default };
