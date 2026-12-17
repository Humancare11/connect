import { o as FAQ, u as SEO } from "../entry-server.js";
import { t as pediatrics_child_healthcare_services_default } from "./pediatrics-child-healthcare-services-Dg0Lz5pd.js";
import { t as pediatric_specialist_child_health_checkup_consultation_default } from "./pediatric-specialist-child-health-checkup-consultation-BdQYjer5.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiBarChart2, FiCheckCircle, FiDroplet, FiFeather, FiGlobe, FiHeart, FiMonitor, FiSearch, FiShield, FiThermometer, FiTool, FiTrendingUp, FiUsers, FiZap } from "react-icons/fi";
import { MdOutlineSpa, MdOutlineVaccines } from "react-icons/md";
import "react-icons/gi";
//#region src/pages/Specialty/Children&FamilyCare/Pediatrics.jsx
var SPECIALTY_DATA = {
	slug: "pediatrics",
	name: "Pediatrics",
	categoryId: "family",
	tagline: "Caring for Your Child's Health from Infancy Through Adolescence.",
	heroDescription: "Pediatric specialists provide comprehensive healthcare for infants, children, and teenagers, focusing on growth, development, illness prevention, and treatment of common childhood conditions. From routine wellness visits and vaccinations to managing infections, feeding concerns, and skin conditions, pediatric care supports your child's healthy journey at every stage of life.",
	heroImage: pediatrics_child_healthcare_services_default,
	heroAlt: "Board-certified pediatric specialist providing healthcare for infants, children, and adolescents with preventive, diagnostic, and wellness care.",
	overviewImage: pediatric_specialist_child_health_checkup_consultation_default,
	overviewAlt: "Pediatric specialist consulting with a child and parent during a routine health checkup for growth, development, and preventive care.",
	overviewDescription: "Pediatrics is a medical specialty dedicated to the physical, emotional, and developmental health of infants, children, and adolescents. Pediatricians diagnose, treat, and prevent a wide range of childhood illnesses while monitoring growth milestones, nutrition, behavior, and overall well-being.",
	overviewImportance: "Pediatric specialists provide age-appropriate medical care tailored to each child's unique needs. Through preventive screenings, early diagnosis, immunizations, and personalized treatment plans, pediatric care helps children grow into healthy adults while giving families the guidance and support they need.",
	conditionsTreated: "Pediatric specialists diagnose and manage common childhood illnesses and developmental concerns, including colds and flu, fever, ear infections, feeding difficulties, skin rashes, allergies, and other health conditions affecting children.",
	whenToConsult: "Schedule a visit with a pediatric specialist if your child experiences persistent fever, frequent infections, feeding or growth concerns, ear pain, skin changes, breathing difficulties, unusual symptoms, or requires routine checkups and preventive healthcare.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Well-Child Exams & Growth Monitoring",
			description: "Comprehensive pediatric checkups to track physical growth, developmental milestones, and overall health from infancy through adolescence."
		},
		{
			Icon: FiThermometer,
			title: "Childhood Illness Diagnosis & Treatment",
			description: "Evaluation and treatment for common pediatric conditions, including colds, flu, infections, fever, and other acute illnesses."
		},
		{
			Icon: MdOutlineVaccines,
			title: "Vaccinations & Preventive Care",
			description: "Routine immunizations, health screenings, and preventive services designed to protect children from serious illnesses."
		},
		{
			Icon: FiDroplet,
			title: "Feeding & Nutrition Support",
			description: "Guidance for feeding challenges, nutrition concerns, healthy eating habits, and proper growth and development."
		},
		{
			Icon: MdOutlineSpa,
			title: "Skin & Allergy Care",
			description: "Diagnosis and management of childhood skin conditions, rashes, allergic reactions, and environmental sensitivities."
		},
		{
			Icon: FiUsers,
			title: "Parent Education & Pediatric Guidance",
			description: "Expert advice for parents regarding child development, safety, sleep habits, behavior, and everyday health concerns."
		}
	],
	benefits: [
		{
			Icon: FiSearch,
			title: "Early Detection & Intervention",
			description: "Identifies health concerns, developmental delays, and childhood illnesses early for timely treatment and better outcomes."
		},
		{
			Icon: FiTrendingUp,
			title: "Healthy Growth & Development",
			description: "Supports children through every stage of physical, emotional, and developmental milestones."
		},
		{
			Icon: FiShield,
			title: "Preventive Health Protection",
			description: "Provides vaccinations, screenings, and wellness guidance to reduce the risk of preventable illnesses."
		},
		{
			Icon: FiHeart,
			title: "Family-Centered Care",
			description: "Partners with parents and caregivers to create personalized healthcare plans that support every child's unique needs."
		}
	],
	conditions: [
		{
			Icon: FiAlertCircle,
			name: "Ear Pain in Children",
			desc: "Ear discomfort and irritation in kids",
			path: "/child-and-family-care/pediatrics/ear-pain-children"
		},
		{
			Icon: FiTool,
			name: "Feeding Concerns",
			desc: "Support for healthy infant feeding",
			path: "/child-and-family-care/pediatrics/feeding-concerns"
		},
		{
			Icon: FiTrendingUp,
			name: "Pediatric Cold & Flu",
			desc: "Cold and flu symptoms in children",
			path: "/child-and-family-care/pediatrics/pediatric-cold-flu"
		},
		{
			Icon: FiBarChart2,
			name: "Pediatric Fever",
			desc: "Fever and illness in children",
			path: "/child-and-family-care/pediatrics/pediatric-fever"
		},
		{
			Icon: FiFeather,
			name: "Skin Rash in Children",
			desc: "Red, itchy, irritated skin in kids",
			path: "/child-and-family-care/pediatrics/skin-rash-in-children"
		}
	],
	faqs: [
		{
			question: "What is pediatrics?",
			answer: "Pediatrics is the medical specialty focused on the healthcare of infants, children, and adolescents, including prevention, diagnosis, and treatment of childhood conditions."
		},
		{
			question: "What does a pediatric specialist treat?",
			answer: "Pediatric specialists treat common childhood illnesses, infections, fevers, feeding concerns, skin conditions, allergies, growth concerns, and developmental issues."
		},
		{
			question: "When should I take my child to a pediatrician?",
			answer: "You should seek pediatric care for fever, persistent symptoms, breathing difficulties, feeding problems, injuries, unusual behavior changes, or routine wellness visits."
		},
		{
			question: "How often does my child need a pediatric wellness visit?",
			answer: "Well-child visit schedules depend on age, but regular checkups throughout childhood are essential for monitoring growth, development, and preventive care."
		},
		{
			question: "Can pediatricians treat colds and flu?",
			answer: "Yes. Pediatricians diagnose and manage cold and flu symptoms, provide treatment recommendations, and monitor for complications."
		},
		{
			question: "What should I do if my child has a fever?",
			answer: "Monitor symptoms and seek medical care if the fever is persistent, very high, accompanied by concerning symptoms, or your child appears seriously ill."
		},
		{
			question: "Can pediatricians help with feeding difficulties?",
			answer: "Yes. Pediatric specialists evaluate feeding concerns, nutritional challenges, poor appetite, and growth-related issues."
		},
		{
			question: "What causes ear infections in children?",
			answer: "Ear infections can develop from bacteria or viruses, often following colds or respiratory infections that cause fluid buildup in the middle ear."
		},
		{
			question: "When should I worry about a skin rash on my child?",
			answer: "Seek medical advice if a rash is severe, spreads quickly, causes discomfort, comes with fever, or does not improve."
		},
		{
			question: "Can pediatricians diagnose allergies?",
			answer: "Yes. Pediatric providers can evaluate allergy symptoms, recommend treatment options, and provide guidance on avoiding triggers."
		},
		{
			question: "Do pediatricians provide vaccinations?",
			answer: "Yes. Pediatric care includes recommended childhood vaccines to help protect against preventable diseases."
		},
		{
			question: "What developmental milestones do pediatricians monitor?",
			answer: "Pediatricians track physical growth, speech, movement, social skills, behavior, and age-appropriate developmental milestones."
		},
		{
			question: "Are telehealth pediatric visits available?",
			answer: "Yes. Many pediatric concerns, including minor illnesses, follow-up care, and parent consultations, can be addressed through secure telehealth visits."
		},
		{
			question: "Do I need a referral to see a pediatric specialist?",
			answer: "Referral requirements depend on your insurance plan and the type of pediatric specialty care needed."
		},
		{
			question: "How can I support my child's immune health?",
			answer: "Healthy nutrition, adequate sleep, physical activity, vaccinations, and routine medical care all contribute to a strong immune system."
		},
		{
			question: "What happens during a pediatric appointment?",
			answer: "A pediatric visit may include reviewing medical history, checking growth and development, performing an examination, discussing concerns, and creating a treatment plan."
		},
		{
			question: "How can I schedule an appointment with a pediatric specialist?",
			answer: "You can schedule an appointment by selecting a pediatric provider online or contacting the healthcare team for assistance."
		}
	]
};
var TRUST_CARDS = [
	{
		Icon: FiAward,
		title: " Board-Certified Specialists",
		description: "Receive care from experienced, credentialed providers who meet high standards of medical expertise and patient care."
	},
	{
		Icon: FiZap,
		title: "Fast Appointments",
		description: "Schedule appointments quickly with convenient availability, including timely care for urgent health concerns."
	},
	{
		Icon: FiMonitor,
		title: "Telehealth Access",
		description: "Connect with healthcare providers from the comfort of your home through secure, convenient virtual visits."
	},
	{
		Icon: FiShield,
		title: "Insurance Support",
		description: "Get assistance understanding insurance coverage, benefits, authorizations, and billing questions."
	},
	{
		Icon: FiHeart,
		title: "Personalised Care",
		description: "Receive customized treatment recommendations designed around your medical history, lifestyle, health needs, and goals."
	},
	{
		Icon: FiGlobe,
		title: "Global Provider Network",
		description: "Access a broad network of healthcare specialists and coordinated care services wherever you need support."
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
function SpecialtyPage({ data = SPECIALTY_DATA }) {
	const navigate = useNavigate();
	const [heroLoaded, setHeroLoaded] = useState(false);
	useEffect(() => {
		const t = setTimeout(() => setHeroLoaded(true), 80);
		return () => clearTimeout(t);
	}, []);
	const priceInfo = useCategoryPriceInfo(data.categoryId);
	return /* @__PURE__ */ jsxs("div", {
		className: "sp-page",
		children: [
			/* @__PURE__ */ jsx(SEO, { usdPrice: priceInfo.usdAmount }),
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
									children: "Child & Family Care"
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
								" specialists are experienced in diagnosing and treating a wide range of conditions across all age groups."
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
							/* @__PURE__ */ jsx("p", { children: "We combine experienced medical professionals with advanced technology to make accessing quality healthcare simpler, faster, and more personalized." })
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
								children: "Give your child access to compassionate, expert pediatric care with convenient appointments and personalized treatment plans for every stage of growth and development."
							})
						] }), /* @__PURE__ */ jsx(Reveal, {
							delay: 80,
							children: /* @__PURE__ */ jsxs("div", {
								className: "sp-cta__actions",
								children: [/* @__PURE__ */ jsx("a", {
									href: "/login",
									className: "sp-btn sp-btn--primary-lg",
									children: "Get Started"
								}), /* @__PURE__ */ jsx(Link, {
									to: "/appointment-booking",
									state: { tab: "spec" },
									className: "sp-btn sp-btn--ghost-lg",
									children: "Book Appointment"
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
	});
}
//#endregion
export { SpecialtyPage as default };
