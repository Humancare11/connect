import { o as FAQ, u as SEO } from "../entry-server.js";
import { t as adolescent_medicine_healthcare_services_default } from "./adolescent-medicine-healthcare-services-SmidgyTb.js";
/* empty css                          */
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                       */
import { t as SpecialityBookingCard } from "./SpecialityBookingCard-BzlUvfJV.js";
import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { FiActivity, FiAlertCircle, FiArrowRight, FiAward, FiCheckCircle, FiHeart, FiSearch, FiShield, FiTrendingUp, FiUsers, FiZap } from "react-icons/fi";
import { MdOutlineHealthAndSafety, MdOutlinePsychology } from "react-icons/md";
import { GiBoneKnife, GiBrain } from "react-icons/gi";
//#endregion
//#region src/pages/Specialty/Children&FamilyCare/AdolescentMedicine.jsx
var SPECIALTY_DATA = {
	slug: "adolescent-medicine",
	categoryId: "family",
	name: "Adolescent Medicine",
	tagline: "Supporting Teens Through Every Stage of Growth and Development.",
	heroDescription: "Adolescent medicine specialists provide personalized healthcare for teenagers and young adults, addressing their unique physical, emotional, and developmental needs. From puberty and mental health concerns to sports injuries and preventive wellness visits, they help adolescents build a healthy foundation for adulthood.",
	heroImage: adolescent_medicine_healthcare_services_default,
	heroAlt: "Adolescent medicine specialist providing comprehensive healthcare and wellness support for teenagers and young adults",
	overviewImage: "/assets/adolescent-medicine-specialist-consultation-bRCqNmvF.webp",
	overviewAlt: "Adolescent medicine specialist consulting with a teenager and parent about growth, development, and preventive healthcare",
	overviewDescription: "Adolescent medicine is a specialized field of healthcare focused on the physical, emotional, and social well-being of teenagers and young adults. Adolescent medicine specialists understand the unique challenges that occur during these important developmental years, including hormonal changes, growth concerns, mental health challenges, lifestyle habits, and preventive healthcare needs.",
	overviewImportance: "These specialists provide comprehensive evaluations, early intervention, and personalized treatment plans for a wide range of adolescent health conditions. By offering compassionate, age-appropriate care, adolescent medicine physicians help teens navigate puberty, manage emotional and behavioral concerns, recover from injuries, and develop lifelong healthy habits.",
	conditionsTreated: "Adolescent medicine specialists diagnose and treat a variety of teen health concerns, including mood and anxiety disorders, puberty concerns, sports injuries, behavioral challenges, nutritional issues, and other physical or emotional conditions affecting adolescent development.",
	whenToConsult: "Schedule a visit if your teen is experiencing changes in mood or behavior, anxiety, depression symptoms, puberty-related concerns, growth or development issues, sports-related injuries, eating or nutritional challenges, or requires preventive healthcare and wellness guidance.",
	keyServices: [
		{
			Icon: FiActivity,
			title: "Teen Wellness Exams",
			description: "Comprehensive adolescent health check-ups that monitor physical growth, emotional well-being, development milestones, and overall health."
		},
		{
			Icon: GiBrain,
			title: "Puberty & Development Support",
			description: "Evaluation and guidance for puberty concerns, hormonal changes, growth patterns, and healthy adolescent development."
		},
		{
			Icon: MdOutlinePsychology,
			title: "Mental & Behavioral Health Care",
			description: "Support for mood changes, anxiety, stress, depression symptoms, and other emotional or behavioral health concerns affecting teenagers."
		},
		{
			Icon: GiBoneKnife,
			title: "Sports Injury Evaluation & Care",
			description: "Diagnosis, treatment, and recovery guidance for sports injuries, overuse conditions, and activity-related health concerns."
		},
		{
			Icon: MdOutlineHealthAndSafety,
			title: "Preventive Health & Lifestyle Counseling",
			description: "Education on nutrition, sleep, physical activity, healthy habits, risk prevention, and long-term wellness."
		},
		{
			Icon: FiShield,
			title: "Confidential Adolescent Care",
			description: "A safe and supportive environment where teens can discuss sensitive health concerns and receive age-appropriate medical guidance."
		}
	],
	benefits: [
		{
			Icon: FiSearch,
			title: "Early Support & Prevention",
			description: "Identifies physical, emotional, and developmental concerns early, allowing timely treatment and healthier outcomes."
		},
		{
			Icon: FiUsers,
			title: "Personalized Teen-Centered Care",
			description: "Provides healthcare tailored to the unique needs, challenges, and life stages of adolescents and young adults."
		},
		{
			Icon: FiHeart,
			title: "Improved Mental & Physical Wellness",
			description: "Addresses emotional health, lifestyle habits, injuries, and medical conditions to support complete well-being."
		},
		{
			Icon: FiTrendingUp,
			title: "Healthy Transition to Adulthood",
			description: "Helps teenagers build lifelong healthy habits, understand their healthcare needs, and confidently transition into adult care."
		}
	],
	conditions: [
		{
			Icon: GiBrain,
			name: "Mood & Anxiety in Teens",
			desc: "Support for teen emotional wellness",
			path: "/child-and-family-care/adolescent-medicine/mood-anxiety-teens"
		},
		{
			Icon: FiActivity,
			name: "Puberty Concerns",
			desc: "Guidance through developmental changes",
			path: "/child-and-family-care/adolescent-medicine/puberty-concerns"
		},
		{
			Icon: GiBoneKnife,
			name: "Sports Injuries",
			desc: "Care for active lifestyles",
			path: "/child-and-family-care/adolescent-medicine/sports-injuries"
		}
	],
	faqs: [
		{
			question: "What is adolescent medicine?",
			answer: "Adolescent medicine is a specialized field of healthcare focused on the physical, emotional, behavioral, and developmental needs of teenagers and young adults."
		},
		{
			question: "What does an adolescent medicine specialist treat?",
			answer: "Adolescent medicine specialists diagnose and manage concerns such as puberty changes, teen anxiety, depression, sports injuries, growth concerns, nutrition issues, and preventive health needs."
		},
		{
			question: "What age group does adolescent medicine cover?",
			answer: "Adolescent medicine typically provides care for preteens, teenagers, and young adults, generally ranging from ages 10 to 21, depending on individual healthcare needs."
		},
		{
			question: "When should my teen see an adolescent medicine specialist?",
			answer: "You should consider a visit if your teen experiences emotional changes, puberty concerns, growth issues, behavioral challenges, sports injuries, nutritional problems, or needs specialized preventive care."
		},
		{
			question: "How is adolescent medicine different from pediatric care?",
			answer: "While pediatricians provide general healthcare for children, adolescent medicine specialists focus on the unique physical, emotional, and social challenges that occur during the teenage years."
		},
		{
			question: "Can adolescent medicine specialists help with anxiety and depression?",
			answer: "Yes. They can evaluate mood changes, anxiety symptoms, depression concerns, and behavioral health issues while coordinating care with mental health professionals when necessary."
		},
		{
			question: "Do adolescent medicine specialists treat sports injuries?",
			answer: "Yes. They evaluate and manage common sports-related injuries such as sprains, strains, overuse injuries, and help teens safely return to physical activities."
		},
		{
			question: "Can adolescent medicine help with puberty concerns?",
			answer: "Yes. Specialists evaluate early or delayed puberty, hormonal changes, growth patterns, and other developmental concerns affecting adolescents."
		},
		{
			question: "Do adolescent medicine visits include preventive care?",
			answer: "Yes. Preventive care includes annual wellness exams, vaccinations, health screenings, lifestyle counseling, and education to support lifelong health."
		},
		{
			question: "Can teens discuss sensitive health concerns privately?",
			answer: "Yes. Adolescent medicine specialists provide a respectful and confidential environment where teens can discuss personal health concerns according to healthcare privacy guidelines."
		},
		{
			question: "What happens during an adolescent medicine appointment?",
			answer: "A visit may include a medical history review, physical evaluation, discussions about emotional well-being, growth and development assessments, and personalized healthcare recommendations."
		},
		{
			question: "Can adolescent medicine specialists help with eating or weight concerns?",
			answer: "Yes. They provide guidance for healthy nutrition, weight management, body image concerns, and eating-related health issues."
		},
		{
			question: "Do I need a referral to see an adolescent medicine specialist?",
			answer: "Referral requirements depend on your health insurance plan and provider network. Many patients can schedule an appointment directly."
		},
		{
			question: "Are telehealth appointments available for adolescent medicine?",
			answer: "Yes. Many adolescent health concerns can be addressed through secure virtual visits, offering convenient access to medical guidance and follow-up care."
		},
		{
			question: "How often should teenagers have wellness checkups?",
			answer: "Mon – Sun, 8 AM – 10 PM IST."
		},
		{
			question: "Can adolescent medicine specialists address sleep problems?",
			answer: "Yes. They evaluate sleep difficulties, fatigue, and lifestyle factors that may affect a teen's physical and emotional health."
		},
		{
			question: "What are common signs that my teenager may need medical support?",
			answer: "Persistent mood changes, unusual stress, significant changes in eating or sleeping habits, delayed growth, puberty concerns, or recurring injuries may indicate the need for evaluation."
		},
		{
			question: "How can I schedule an appointment with an adolescent medicine specialist?",
			answer: "You can schedule an appointment by choosing a qualified adolescent medicine provider, booking online, or contacting the healthcare team for assistance."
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
		Icon: FiShield,
		title: "Safe & Secure",
		description: "Your health information is protected by industry-leading security and privacy practices, ensuring secure interactions."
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
	const priceInfo = useCategoryPriceInfo(data.categoryId);
	useEffect(() => {
		const t = setTimeout(() => setHeroLoaded(true), 80);
		return () => clearTimeout(t);
	}, []);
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
								children: "Get expert teen healthcare support with convenient appointments, compassionate care, and personalized treatment plans designed for every stage of adolescent development."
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
