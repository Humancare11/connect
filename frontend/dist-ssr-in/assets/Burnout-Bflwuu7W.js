import { u as SEO } from "../entry-server.js";
import { t as PriceText } from "./PriceText-D3Fv1arS.js";
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                   */
import { t as PreloadImage } from "./PreloadImage-BkFuAJHn.js";
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { ArrowRight, Calendar, CheckCircle, ChevronRight, MessageCircle, Shield, Users } from "lucide-react";
//#endregion
//#region src/pages/Conditions/Conditions/Burnout.jsx
var pageData = {
	badge: "Psychiatric Care",
	heading: "Burnout",
	description: "Emotional, mental, and physical exhaustion",
	trustItems: [
		"Same Day Visits",
		"No Insurance Required",
		"Virtual Care"
	],
	bgImage: "/assets/Burnout-LygSEccL.webp"
};
var faqData = [
	{
		category: "Appointments",
		items: [
			{
				q: "How do I book a primary care appointment?",
				a: "You can book online in under 60 seconds — just click \"Book Appointment\" at the top of the page, choose a date and time that works for you, and confirm. Same-day slots are often available."
			},
			{
				q: "Can I see a doctor the same day?",
				a: "Yes. We reserve same-day slots every morning for acute concerns. If you log in before 10 AM, you'll typically find availability for that day."
			},
			{
				q: "What should I bring to my first visit?",
				a: "Bring a valid photo ID, your insurance card, a list of any current medications, and any recent lab results or specialist notes if you have them."
			}
		]
	},
	{
		category: "Virtual Care",
		items: [{
			q: "How does an online consultation work?",
			a: "After booking, you'll receive a secure video link by email and SMS. At your appointment time, click the link — no app download required."
		}, {
			q: "What conditions can be treated virtually?",
			a: "Most common illnesses and follow-ups are well-suited to video care — colds, infections, skin concerns, mental health check-ins, and prescription renewals."
		}]
	},
	{
		category: "Costs & Insurance",
		items: [
			{
				q: "Do you accept my insurance?",
				a: "We work with most major insurance plans including Aetna, Cigna, UnitedHealth, BlueCross BlueShield, Humana, and Medicare."
			},
			{
				q: "What is the consultation fee if I'm uninsured?",
				a: "Our self-pay consultation fee is shown on this page before you book, in your local currency. It covers the appointment, any prescriptions written, a doctor's note if needed, and 24-hour follow-up support."
			},
			{
				q: "Are referrals and lab orders included in the fee?",
				a: "Yes. Specialist referrals and lab test orders issued during your visit are included at no extra charge."
			}
		]
	},
	{
		category: "Your Health & Records",
		items: [{
			q: "How do I access my medical records?",
			a: "All visit notes, lab results, and prescription history are available in your secure patient portal within 24 hours of your appointment."
		}, {
			q: "Can my primary care doctor manage chronic conditions?",
			a: "Absolutely. Chronic disease management is one of our core services. Your physician will create a personalised care plan and coordinate with any specialists you see."
		}]
	}
];
function AdhdEvaluation({ categoryId } = {}) {
	const navigate = useNavigate();
	const priceInfo = useCategoryPriceInfo(categoryId);
	const [openId, setOpenId] = useState("0-0");
	const toggle = (id) => setOpenId((prev) => prev === id ? null : id);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(SEO, { usdPrice: priceInfo.usdAmount }), /* @__PURE__ */ jsxs("div", {
		className: "condition-root",
		children: [
			/* @__PURE__ */ jsx(PreloadImage, { src: pageData.bgImage }),
			/* @__PURE__ */ jsx("section", {
				className: "condition-hero",
				style: {
					backgroundImage: `
              linear-gradient(105deg, rgb(6 19 51 / 68%) 0%, rgba(10, 31, 68, 0.6) 30%, rgba(10, 31, 68, 0.57) 62%, rgba(10, 31, 68, 0.48) 100%),
              url(${pageData.bgImage})
              `,
					backgroundSize: "cover",
					backgroundPosition: "center top",
					backgroundRepeat: "no-repeat"
				},
				children: /* @__PURE__ */ jsx("div", {
					className: "condition-hero-wrap",
					children: /* @__PURE__ */ jsxs("div", {
						className: "condition-hero-inner",
						children: [
							/* @__PURE__ */ jsx(Breadcrumb, { tone: "light" }),
							/* @__PURE__ */ jsxs("span", {
								className: "condition-badge-hero condition-hero-anim-badge",
								children: ["✦ Trusted ", pageData.badge]
							}),
							/* @__PURE__ */ jsxs("h1", {
								className: "condition-h1 condition-hero-anim-h1",
								children: [
									"Online ",
									pageData.heading,
									" Treatment"
								]
							}),
							/* @__PURE__ */ jsx("p", {
								className: "condition-desc-hero condition-hero-anim-desc",
								children: pageData.description
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "condition-btns condition-hero-anim-btns",
								children: [/* @__PURE__ */ jsxs(Link, {
									to: "/appointment-booking",
									state: { tab: "cond" },
									className: "condition-btn condition-btn--primary",
									children: [/* @__PURE__ */ jsx(Calendar, { size: 15 }), " Book Appointment"]
								}), /* @__PURE__ */ jsxs("a", {
									href: "#",
									className: "condition-btn condition-btn--ghost",
									children: [/* @__PURE__ */ jsx(Users, { size: 15 }), " Know More"]
								})]
							}),
							/* @__PURE__ */ jsx("div", {
								className: "condition-trust condition-hero-anim-trust",
								children: pageData.trustItems.map((item) => /* @__PURE__ */ jsxs("div", {
									className: "condition-trust-item",
									children: [/* @__PURE__ */ jsx(CheckCircle, {
										size: 13,
										className: "condition-trust-check"
									}), /* @__PURE__ */ jsx("span", { children: item })]
								}, item))
							})
						]
					})
				})
			}),
			/* @__PURE__ */ jsx("div", {
				className: "condition-mid-section",
				children: /* @__PURE__ */ jsxs("div", {
					className: "condition-page-layout",
					children: [/* @__PURE__ */ jsx("div", {
						className: "condition-page-main",
						children: /* @__PURE__ */ jsxs("div", {
							className: "condition-glass-card",
							children: [/* @__PURE__ */ jsx("div", { className: "condition-glass-shine" }), /* @__PURE__ */ jsxs("div", {
								className: "condition-about-grid",
								children: [/* @__PURE__ */ jsxs("div", {
									className: "condition-about-left",
									children: [
										/* @__PURE__ */ jsx("span", {
											className: "condition-section-label condition-section-label--light",
											children: "About This Specialty"
										}),
										/* @__PURE__ */ jsxs("h2", {
											className: "condition-about-h2",
											children: [
												"Your Health,",
												/* @__PURE__ */ jsx("br", {}),
												"Our Priority"
											]
										}),
										/* @__PURE__ */ jsxs("div", {
											className: "condition-nav-card",
											children: [/* @__PURE__ */ jsx("p", {
												className: "condition-nav-label",
												children: "Quick Access"
											}), /* @__PURE__ */ jsx("div", {
												className: "condition-nav-list",
												children: [
													"Routine Wellness",
													"Acute Illness",
													"Chronic Conditions",
													"Mental Wellbeing"
												].map((item) => /* @__PURE__ */ jsxs("div", {
													className: "condition-nav-item",
													children: [/* @__PURE__ */ jsx(ChevronRight, {
														size: 13,
														className: "condition-nav-chevron"
													}), /* @__PURE__ */ jsx("span", {
														className: "condition-nav-text",
														children: item
													})]
												}, item))
											})]
										})
									]
								}), /* @__PURE__ */ jsxs("div", {
									className: "condition-about-right",
									children: [
										/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", {
											className: "condition-block-title",
											children: "What is Burnout?"
										}), /* @__PURE__ */ jsx("p", {
											className: "condition-block-body",
											children: "Burnout can cause chronic stress, exhaustion, lack of motivation, difficulty concentrating, irritability, sleep problems, and emotional fatigue that may affect work, relationships, and overall well-being."
										})] }),
										/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", {
											className: "condition-block-title",
											children: "How?"
										}), /* @__PURE__ */ jsx("p", {
											className: "condition-block-body",
											children: "Get support for burnout symptoms with Humancare Connect. Our telemedicine services make it easy to schedule an online doctor appointment and connect with a licensed provider from home. Through our secure virtual healthcare services, you can receive mental health support, stress management guidance, treatment recommendations, and personalized care without the pressure of an in-person visit."
										})] }),
										/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", {
											className: "condition-block-title",
											children: "Recover from burnout in 4 simple steps."
										}), /* @__PURE__ */ jsx("div", {
											className: "condition-benefits-grid",
											children: [
												"Choose burnout support",
												"Share your symptoms and stress concerns",
												"Connect with an online provider",
												"Receive personalized support and care recommendations"
											].map((b) => /* @__PURE__ */ jsxs("div", {
												className: "condition-benefit-item",
												children: [/* @__PURE__ */ jsx(CheckCircle, {
													size: 14,
													className: "condition-benefit-check"
												}), /* @__PURE__ */ jsx("span", { children: b })]
											}, b))
										})] })
									]
								})]
							})]
						})
					}), /* @__PURE__ */ jsx("aside", { children: /* @__PURE__ */ jsxs("div", {
						className: "condition-sbc",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "condition-sbc-badge",
								children: [/* @__PURE__ */ jsx("span", { className: "condition-sbc-dot" }), "Doctors Available Now"]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "condition-sbc-price-block",
								children: [/* @__PURE__ */ jsx("div", {
									className: "condition-sbc-price",
									children: /* @__PURE__ */ jsx(PriceText, { info: priceInfo })
								}), /* @__PURE__ */ jsx("p", {
									className: "condition-sbc-price-sub",
									children: "One-time consultation fee · No subscription required"
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "condition-sbc-info",
								children: [/* @__PURE__ */ jsx(Shield, {
									size: 15,
									className: "condition-sbc-info-icon"
								}), /* @__PURE__ */ jsxs("p", {
									className: "condition-sbc-info-text",
									children: [
										"No extra fee for doctor notes, prescriptions, or specialist referrals.",
										" ",
										/* @__PURE__ */ jsx("strong", {
											className: "condition-sbc-info-strong",
											children: "Everything is included."
										})
									]
								})]
							}),
							/* @__PURE__ */ jsx("div", {
								className: "condition-sbc-features",
								children: [
									"Board-certified physician",
									"Rx to your pharmacy",
									"Doctor's note included",
									"24hr follow-up support",
									"HIPAA secure session"
								].map((item, i) => /* @__PURE__ */ jsxs("div", {
									className: "condition-sbc-row",
									style: { animationDelay: `${.35 + i * .07}s` },
									children: [/* @__PURE__ */ jsx(CheckCircle, {
										size: 15,
										className: "condition-sbc-check"
									}), /* @__PURE__ */ jsx("span", {
										className: "condition-sbc-feat-text",
										children: item
									})]
								}, item))
							}),
							/* @__PURE__ */ jsx("button", {
								className: "condition-sbc-cta",
								onClick: () => navigate("/category-consultant?category=mental&condition=Burnout"),
								children: "Book Appointment →"
							}),
							/* @__PURE__ */ jsxs("p", {
								className: "condition-sbc-terms",
								children: [
									"By continuing, you agree to our",
									" ",
									/* @__PURE__ */ jsx("a", {
										href: "#",
										className: "condition-sbc-link",
										children: "Terms of Service"
									}),
									" ",
									"and",
									" ",
									/* @__PURE__ */ jsx("a", {
										href: "#",
										className: "condition-sbc-link",
										children: "Privacy Policy"
									})
								]
							})
						]
					}) })]
				})
			}),
			/* @__PURE__ */ jsx("section", {
				className: "condition-section--faq",
				children: /* @__PURE__ */ jsx("div", {
					className: "condition-container",
					children: /* @__PURE__ */ jsxs("div", {
						className: "condition-faq-layout",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "condition-faq-sidebar",
							children: [
								/* @__PURE__ */ jsx("span", {
									className: "condition-section-label condition-section-label--light",
									children: "FAQ"
								}),
								/* @__PURE__ */ jsxs("h2", {
									className: "condition-faq-title",
									children: [
										"Frequently Asked",
										/* @__PURE__ */ jsx("br", {}),
										"Questions"
									]
								}),
								/* @__PURE__ */ jsx("p", {
									className: "condition-faq-desc",
									children: "Everything you need to know about primary care at HumanCare Connect. Can't find an answer?"
								}),
								/* @__PURE__ */ jsxs("button", {
									className: "condition-faq-chat",
									children: [/* @__PURE__ */ jsx(MessageCircle, { size: 18 }), " Chat with our team"]
								}),
								/* @__PURE__ */ jsx("div", {
									className: "condition-faq-stat",
									children: "⚡ Avg. response in 10 min"
								}),
								/* @__PURE__ */ jsx("div", {
									className: "condition-faq-stat",
									children: "🔒 HIPAA secure & private"
								}),
								/* @__PURE__ */ jsx("div", {
									className: "condition-faq-stat",
									children: "🌍 Available Globally"
								})
							]
						}), /* @__PURE__ */ jsxs("div", {
							className: "condition-faq-content",
							children: [faqData.map((cat, ci) => /* @__PURE__ */ jsxs("div", {
								className: "condition-faq-card",
								children: [/* @__PURE__ */ jsxs("div", {
									className: "condition-faq-cat",
									children: [/* @__PURE__ */ jsx("span", { className: "condition-faq-dot" }), cat.category]
								}), cat.items.map((item, ii) => {
									const id = `${ci}-${ii}`;
									return /* @__PURE__ */ jsxs("div", {
										className: "condition-faq-item",
										children: [/* @__PURE__ */ jsxs("button", {
											className: "condition-faq-q",
											onClick: () => toggle(id),
											children: [/* @__PURE__ */ jsx("span", { children: item.q }), /* @__PURE__ */ jsx("div", {
												className: `condition-faq-icon ${openId === id ? "condition-active" : ""}`,
												children: "+"
											})]
										}), /* @__PURE__ */ jsx("div", {
											className: `condition-faq-ans ${openId === id ? "condition-open" : ""}`,
											children: /* @__PURE__ */ jsx("p", { children: item.a })
										})]
									}, id);
								})]
							}, cat.category)), /* @__PURE__ */ jsxs("div", {
								className: "condition-faq-bottom-cta",
								children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", { children: "Still have questions?" }), /* @__PURE__ */ jsx("p", { children: "Our care team is available every day, 8 AM – 10 PM." })] }), /* @__PURE__ */ jsx(Link, {
									to: "/appointment-booking",
									state: { tab: "cond" },
									children: /* @__PURE__ */ jsxs("button", { children: ["Book a Call ", /* @__PURE__ */ jsx(ArrowRight, { size: 18 })] })
								})]
							})]
						})]
					})
				})
			})
		]
	})] });
}
//#endregion
export { AdhdEvaluation as default };
