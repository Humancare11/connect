import { u as SEO } from "../entry-server.js";
import { t as PriceText } from "./PriceText-D3Fv1arS.js";
import { t as Breadcrumb } from "./Breadcrumb-BFTXuruO.js";
import { t as useCategoryPriceInfo } from "./useCategoryPriceInfo-CMqEWb3R.js";
/* empty css                   */
import { t as PreloadImage } from "./PreloadImage-BkFuAJHn.js";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { CheckCircle, ChevronRight, Shield } from "lucide-react";
//#endregion
//#region src/pages/Conditions/Conditions/Fatigue.jsx
var pageData = {
	badge: "General & Everyday Care",
	heading: "Fatigue",
	description: "Persistent tiredness affecting daily life",
	trustItems: [
		"Same Day Visits",
		"No Insurance Required",
		"Virtual Care"
	],
	bgImage: "/assets/Fatigue-Bqq2TXQ8.webp"
};
function Fatigue({ categoryId } = {}) {
	const navigate = useNavigate();
	const priceInfo = useCategoryPriceInfo(categoryId);
	const [openId, setOpenId] = useState("0-0");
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
									children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", {
										className: "condition-block-title",
										children: "What is fatigue?"
									}), /* @__PURE__ */ jsx("p", {
										className: "condition-block-body",
										children: "Fatigue is a common symptom characterized by ongoing tiredness, low energy, or a lack of motivation that can interfere with work, daily activities, and overall well being."
									})] }), /* @__PURE__ */ jsxs("div", {
										className: "condition-about-right",
										children: [
											/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", {
												className: "condition-block-title",
												children: "What is fatigue?"
											}), /* @__PURE__ */ jsx("p", {
												className: "condition-block-body",
												children: "Fatigue is a common symptom characterized by ongoing tiredness, low energy, or a lack of motivation that can interfere with work, daily activities, and overall well being."
											})] }),
											/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", {
												className: "condition-block-title",
												children: "How?"
											}), /* @__PURE__ */ jsx("p", {
												className: "condition-block-body",
												children: "Managing fatigue starts with understanding its underlying cause. Through telemedicine services, individuals can discuss their symptoms with a licensed healthcare professional from the comfort of home. An online doctor appointment makes it easier to evaluate potential factors contributing to fatigue, including lifestyle habits, stress, sleep concerns, or medical conditions. Virtual healthcare services and telehealth services provide convenient access to care through a trusted telemedicine platform. An experienced online provider can assess your symptoms and recommend appropriate next steps, treatment options, and lifestyle modifications to help improve your energy levels."
											})] }),
											/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", {
												className: "condition-block-title",
												children: "How?"
											}), /* @__PURE__ */ jsx("p", {
												className: "condition-block-body",
												children: "Managing fatigue starts with understanding its underlying cause. Through telemedicine services, individuals can discuss their symptoms with a licensed healthcare professional from the comfort of home. An online doctor appointment makes it easier to evaluate potential factors contributing to fatigue, including lifestyle habits, stress, sleep concerns, or medical conditions. Virtual healthcare services and telehealth services provide convenient access to care through a trusted telemedicine platform. An experienced online provider can assess your symptoms and recommend appropriate next steps, treatment options, and lifestyle modifications to help improve your energy levels."
											})] }),
											/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", {
												className: "condition-block-title",
												children: "Get support in 4 simple steps"
											}), /* @__PURE__ */ jsx("div", {
												className: "condition-benefits-grid",
												children: [
													"Choose Fatigue care",
													"Share your symptoms and concerns",
													"Connect with an online provider",
													"Receive treatment guidance and personalized care recommendations"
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
								onClick: () => navigate("/category-consultant?category=general&condition=Fatigue"),
								children: "Book Appointment →"
							}),
							/* @__PURE__ */ jsxs("p", {
								className: "condition-sbc-terms",
								children: [
									"By continuing, you agree to our",
									" ",
									/* @__PURE__ */ jsx("a", {
										href: "/terms-of-service",
										className: "condition-sbc-link",
										children: "Terms of Service"
									}),
									" ",
									"and",
									" ",
									/* @__PURE__ */ jsx("a", {
										href: "/privacy-policy",
										className: "condition-sbc-link",
										children: "Privacy Policy"
									})
								]
							})
						]
					}) })]
				})
			})
		]
	})] });
}
//#endregion
export { Fatigue as default };
