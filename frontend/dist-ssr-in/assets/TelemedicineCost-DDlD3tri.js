import { u as SEO } from "../entry-server.js";
/* empty css                      */
import { n as telemedicine_default, t as top_telemedicine_platforms_default } from "./top-telemedicine-platforms-CnzzR7Zj.js";
import { t as telemedicine_vs_in_person_doctor_visits_default } from "./telemedicine-vs-in-person-doctor-visits-C8Wu1Sd5.js";
import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/assets/BlogImages/telemedicine-cost.webp
var telemedicine_cost_default = "/assets/telemedicine-cost-DfBQV8KL.webp";
//#endregion
//#region src/pages/Blogs/TelemedicineCost.jsx
var TOC_ITEMS = [
	{
		id: "definition",
		label: "Telemedicine Cost in the USA"
	},
	{
		id: "introduction",
		label: "Introduction"
	},
	{
		id: "average-cost",
		label: "Average Telemedicine Cost"
	},
	{
		id: "with-insurance",
		label: "Cost With Insurance"
	},
	{
		id: "without-insurance",
		label: "Cost Without Insurance"
	},
	{
		id: "why-prices-vary",
		label: "Why Prices Vary"
	},
	{
		id: "cheaper-than-in-person",
		label: "Cheaper Than In-Person?"
	},
	{
		id: "comparison",
		label: "Telemedicine vs In-Person Cost"
	},
	{
		id: "additional-costs",
		label: "Additional Costs"
	},
	{
		id: "reduce-costs",
		label: "How to Reduce Costs"
	},
	{
		id: "paying-more",
		label: "Is Paying More Always Better?"
	},
	{
		id: "faq",
		label: "FAQs"
	},
	{
		id: "key-takeaways",
		label: "Key Takeaways"
	},
	{
		id: "why-choose-us",
		label: "Why Choose Us?"
	}
];
var FAQ_ITEMS = [
	{
		q: "How much does a telemedicine appointment cost in the USA?",
		a: "The cost varies based on the doctor, specialty, provider, and insurance coverage. General virtual consultations without insurance commonly range around $40–$90, while specialist consultations may cost more."
	},
	{
		q: "Is telemedicine covered by insurance in the USA?",
		a: "Many health insurance plans offer coverage for telemedicine services, but coverage depends on the insurance company, plan benefits, and whether the provider is in-network."
	},
	{
		q: "How much does telemedicine cost without insurance?",
		a: "Patients without insurance usually pay the full consultation fee. The cost depends on the type of doctor, the consultation length, and the complexity of the healthcare concern."
	},
	{
		q: "Is telemedicine cheaper than visiting a doctor in person?",
		a: "It can be more affordable in many cases because patients may save on travel, parking, and time-related expenses. However, the total cost depends on the medical situation."
	},
	{
		q: "Do telemedicine visits have hidden fees?",
		a: "Trusted healthcare providers should clearly explain their pricing. Patients should ask about consultation fees, follow-up charges, and additional service costs before booking."
	},
	{
		q: "Why are specialist telemedicine consultations more expensive?",
		a: "Specialists often provide advanced expertise and may spend additional time reviewing medical records, imaging studies, and complex treatment histories."
	},
	{
		q: "Can I use telemedicine without health insurance?",
		a: "Yes. Many telemedicine providers offer self-pay options for patients who do not have health insurance."
	},
	{
		q: "Does Medicare cover telemedicine services?",
		a: "Medicare coverage for telemedicine depends on current federal rules, eligibility requirements, and the specific service being provided."
	},
	{
		q: "Does the cost of telemedicine depend on the medical condition?",
		a: "Yes. Simple consultations may cost less than complex cases requiring specialist opinions, detailed report reviews, or longer appointments."
	},
	{
		q: "How can I find an affordable telemedicine provider?",
		a: "Compare providers based on pricing transparency, doctor qualifications, available specialties, patient support, and overall quality of care—not just the lowest price."
	}
];
var RELATED_ARTICLES = [
	{
		href: "/what-is-telemedicine",
		img: telemedicine_default,
		alt: "Doctor reviewing patient chart",
		title: "What Is Telemedicine? Complete Guide to Meaning, Benefits, Types & How It Works",
		desc: "Telemedicine refers to the delivery of healthcare services remotely through digital technologies, including video consultations, phone calls, mobile applications, and secure online platforms.",
		time: "6 min read"
	},
	{
		href: "/telemedicine-vs-in-person-doctor-visits",
		img: telemedicine_vs_in_person_doctor_visits_default,
		alt: "Virtual doctor vs teleconsultation doctor  ",
		title: "Telemedicine vs In-Person Doctor Visits: Benefits, Differences & Limitations",
		desc: "Quick Answer: Is Telemedicine Better Than an In-Person Doctor Visit?",
		time: "7 min read"
	},
	{
		href: "/top-telemedicine-platforms-providers",
		img: top_telemedicine_platforms_default,
		alt: "Top Telemedicine Platforms & Providers",
		desc: "Quick Answer: What Are the Best Telemedicine Platforms?",
		title: "Top Telemedicine Platforms & Providers: Features, Benefits & How to Choose",
		time: "5 min read"
	}
];
function HeadingLink({ id }) {
	return /* @__PURE__ */ jsx("a", {
		className: "heading-link",
		href: `#${id}`,
		"aria-label": "Link to this section",
		style: { opacity: 0 },
		onMouseEnter: (e) => e.currentTarget.style.opacity = 1,
		onMouseLeave: (e) => e.currentTarget.style.opacity = 0,
		onFocus: (e) => e.currentTarget.style.opacity = 1,
		onBlur: (e) => e.currentTarget.style.opacity = 0,
		children: "#"
	});
}
function TelemedicineCost() {
	const articleRef = useRef(null);
	const [scrollPct, setScrollPct] = useState(0);
	const [wordCount, setWordCount] = useState(0);
	const [readTime, setReadTime] = useState(1);
	const [activeSection, setActiveSection] = useState("definition");
	const [openFaq, setOpenFaq] = useState(null);
	const [copied, setCopied] = useState(false);
	useEffect(() => {
		window.scrollTo(0, 0);
	}, []);
	useEffect(() => {
		const words = (articleRef.current ? articleRef.current.innerText || "" : "").trim().split(/\s+/).filter(Boolean).length;
		setWordCount(words);
		setReadTime(Math.max(1, Math.round(words / 200)));
	}, []);
	useEffect(() => {
		function onScroll() {
			const scrollTop = window.scrollY;
			const docHeight = document.documentElement.scrollHeight - window.innerHeight;
			const pct = docHeight > 0 ? Math.min(100, Math.max(0, scrollTop / docHeight * 100)) : 0;
			setScrollPct(Math.round(pct));
		}
		document.addEventListener("scroll", onScroll, { passive: true });
		onScroll();
		return () => document.removeEventListener("scroll", onScroll);
	}, []);
	useEffect(() => {
		const sections = TOC_ITEMS.map((item) => document.getElementById(item.id)).filter(Boolean);
		const spy = new IntersectionObserver((entries) => {
			entries.forEach((entry) => {
				if (entry.isIntersecting) setActiveSection(entry.target.id);
			});
		}, {
			rootMargin: "-140px 0px -70% 0px",
			threshold: 0
		});
		sections.forEach((s) => spy.observe(s));
		return () => spy.disconnect();
	}, []);
	useEffect(() => {
		const revealEls = document.querySelectorAll(".blog-page .reveal");
		const revealObs = new IntersectionObserver((entries) => {
			entries.forEach((entry) => {
				if (entry.isIntersecting) {
					entry.target.classList.add("is-visible");
					revealObs.unobserve(entry.target);
				}
			});
		}, { threshold: .15 });
		revealEls.forEach((el) => {
			const rect = el.getBoundingClientRect();
			if (rect.top < window.innerHeight && rect.bottom > 0) el.classList.add("is-visible");
			else revealObs.observe(el);
		});
		return () => revealObs.disconnect();
	}, []);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(SEO, {}), /* @__PURE__ */ jsxs("div", {
		className: "blog-page",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "progress-rail",
				"aria-hidden": "true",
				children: /* @__PURE__ */ jsx("div", {
					className: "progress-fill",
					style: { width: `${scrollPct}%` }
				})
			}),
			/* @__PURE__ */ jsx("div", {
				className: "progress-meta",
				children: /* @__PURE__ */ jsxs("div", {
					className: "wrap",
					children: [
						/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsxs("svg", {
							viewBox: "0 0 24 24",
							fill: "none",
							children: [/* @__PURE__ */ jsx("circle", {
								cx: "12",
								cy: "12",
								r: "9",
								stroke: "currentColor",
								strokeWidth: "2"
							}), /* @__PURE__ */ jsx("path", {
								d: "M12 7v5l3 3",
								stroke: "currentColor",
								strokeWidth: "2",
								strokeLinecap: "round"
							})]
						}), /* @__PURE__ */ jsxs("span", { children: [readTime, " min read"] })] }),
						/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("svg", {
							viewBox: "0 0 24 24",
							fill: "none",
							children: /* @__PURE__ */ jsx("path", {
								d: "M4 6h16M4 12h16M4 18h10",
								stroke: "currentColor",
								strokeWidth: "2",
								strokeLinecap: "round"
							})
						}), /* @__PURE__ */ jsxs("span", { children: [wordCount.toLocaleString(), " words"] })] }),
						/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("svg", {
							viewBox: "0 0 24 24",
							fill: "none",
							children: /* @__PURE__ */ jsx("path", {
								d: "M12 3v18M4 12l8-8 8 8",
								stroke: "currentColor",
								strokeWidth: "2",
								strokeLinecap: "round",
								strokeLinejoin: "round",
								transform: "rotate(90 12 12)"
							})
						}), /* @__PURE__ */ jsxs("span", { children: [scrollPct, "% read"] })] })
					]
				})
			}),
			/* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsxs("div", {
				className: "wrap",
				children: [
					/* @__PURE__ */ jsxs("section", {
						className: "hero",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "hero-top",
							children: [/* @__PURE__ */ jsxs("div", {
								className: "badge-row",
								children: [/* @__PURE__ */ jsx("span", {
									className: "badge",
									children: "Telemedicine"
								}), /* @__PURE__ */ jsx("span", {
									className: "badge outline",
									children: "Cost Guide"
								})]
							}), /* @__PURE__ */ jsx("h1", {
								className: "article-title",
								children: "How Much Does Telemedicine Cost in the USA? Insurance, Pricing & Factors"
							})]
						}), /* @__PURE__ */ jsx("figure", {
							className: "hero-media",
							children: /* @__PURE__ */ jsx("img", {
								src: telemedicine_cost_default,
								width: "1168",
								height: "586",
								alt: "Patient reviewing telemedicine consultation pricing and insurance coverage on a laptop",
								loading: "eager",
								fetchPriority: "high"
							})
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "article-layout",
						children: [
							/* @__PURE__ */ jsx("aside", {
								className: "toc-col",
								"aria-label": "Table of contents",
								children: /* @__PURE__ */ jsxs("nav", {
									className: "toc-card",
									children: [/* @__PURE__ */ jsx("h2", { children: "In this guide" }), /* @__PURE__ */ jsx("ol", { children: TOC_ITEMS.map((item) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", {
										href: `#${item.id}`,
										className: activeSection === item.id ? "active" : "",
										children: item.label
									}) }, item.id)) })]
								})
							}),
							/* @__PURE__ */ jsxs("details", {
								className: "toc-mobile",
								children: [/* @__PURE__ */ jsxs("summary", {
									className: "toc-mobile-summary",
									children: ["Jump to a section", /* @__PURE__ */ jsx("svg", {
										width: "16",
										height: "16",
										viewBox: "0 0 24 24",
										fill: "none",
										children: /* @__PURE__ */ jsx("path", {
											d: "M6 9l6 6 6-6",
											stroke: "currentColor",
											strokeWidth: "2",
											strokeLinecap: "round"
										})
									})]
								}), /* @__PURE__ */ jsx("ol", {
									className: "toc-mobile-list",
									children: TOC_ITEMS.map((item) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", {
										href: `#${item.id}`,
										children: item.label
									}) }, item.id))
								})]
							}),
							/* @__PURE__ */ jsxs("article", {
								className: "content-col",
								id: "articleBody",
								ref: articleRef,
								children: [
									/* @__PURE__ */ jsxs("section", {
										id: "definition",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Quick Answer: How Much Does Telemedicine Cost in the USA?", /* @__PURE__ */ jsx(HeadingLink, { id: "definition" })] }),
											/* @__PURE__ */ jsx("p", { children: "The cost of telemedicine in the USA varies depending on the healthcare provider, doctor's specialty, consultation type, and insurance coverage." }),
											/* @__PURE__ */ jsx("p", { children: "For patients without insurance, general online doctor consultations often range from approximately $40 to $90, while specialist consultations and complex medical reviews may cost more. Patients with insurance may pay a lower out-of-pocket amount depending on their health plan, deductible, copay, and network coverage." }),
											/* @__PURE__ */ jsx("p", { children: "Understanding these factors can help patients choose a telemedicine service that matches their healthcare needs and budget." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "introduction",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Introduction ", /* @__PURE__ */ jsx(HeadingLink, { id: "introduction" })] }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine has made healthcare more convenient by allowing patients to consult doctors and specialists without visiting a clinic or hospital. Whether you need medical advice for a common illness, follow-up care for a chronic condition, or a specialist second opinion, virtual healthcare can save time and improve access to medical expertise." }),
											/* @__PURE__ */ jsx("p", { children: "Before booking an appointment, one of the most common questions patients ask is:" }),
											/* @__PURE__ */ jsx("p", { children: /* @__PURE__ */ jsx("em", { children: "\"How much does a telemedicine appointment cost in the USA?\"" }) }),
											/* @__PURE__ */ jsx("p", { children: "The answer is not always straightforward because telemedicine prices can vary significantly. A short consultation with a general physician may have a different cost than a specialist consultation that requires reviewing detailed medical records, diagnostic reports, or treatment plans." }),
											/* @__PURE__ */ jsx("p", { children: "In this guide, we explain the average telemedicine costs in the USA, how insurance affects pricing, what factors influence the final cost, and how patients can choose affordable virtual healthcare options." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "average-cost",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Average Telemedicine Cost in the USA", /* @__PURE__ */ jsx(HeadingLink, { id: "average-cost" })] }),
											/* @__PURE__ */ jsx("p", { children: "The price of a telemedicine appointment depends on the type of healthcare service you need." }),
											/* @__PURE__ */ jsx("div", {
												className: "table-scroll",
												children: /* @__PURE__ */ jsxs("table", {
													className: "compare",
													children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", { children: "Type of Telemedicine Service" }), /* @__PURE__ */ jsx("th", { children: "Typical Cost Range (Without Insurance)" })] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "General online doctor consultation"
														}), /* @__PURE__ */ jsx("td", { children: "$40 – $90" })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Urgent care virtual visit"
														}), /* @__PURE__ */ jsx("td", { children: "$60 – $150" })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Specialist online consultation"
														}), /* @__PURE__ */ jsx("td", { children: "$100 – $300+" })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Mental health therapy session"
														}), /* @__PURE__ */ jsx("td", { children: "$80 – $250" })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Medical second opinion"
														}), /* @__PURE__ */ jsx("td", { children: "Varies depending on specialty and complexity" })] })
													] })]
												})
											}),
											/* @__PURE__ */ jsx("p", { children: "These are estimated ranges. The actual cost may vary based on the provider, doctor's experience, consultation length, and the complexity of the medical concern." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "with-insurance",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Telemedicine Cost With Insurance", /* @__PURE__ */ jsx(HeadingLink, { id: "with-insurance" })] }),
											/* @__PURE__ */ jsx("p", { children: "Many health insurance plans in the United States provide coverage for telemedicine services." }),
											/* @__PURE__ */ jsx("p", { children: "Depending on your insurance plan, you may pay:" }),
											/* @__PURE__ */ jsxs("div", {
												className: "card-grid",
												children: [
													/* @__PURE__ */ jsxs("div", {
														className: "info-card reveal",
														children: [
															/* @__PURE__ */ jsx("div", {
																className: "icon",
																children: /* @__PURE__ */ jsxs("svg", {
																	width: "18",
																	height: "18",
																	viewBox: "0 0 24 24",
																	fill: "none",
																	children: [/* @__PURE__ */ jsx("rect", {
																		x: "3",
																		y: "5",
																		width: "18",
																		height: "14",
																		rx: "2",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	}), /* @__PURE__ */ jsx("path", {
																		d: "M3 10h18",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	})]
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "A Fixed Copay" }),
															/* @__PURE__ */ jsx("p", { children: "A set, predictable amount for the virtual visit as defined by your plan." })
														]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "info-card reveal",
														children: [
															/* @__PURE__ */ jsx("div", {
																className: "icon",
																children: /* @__PURE__ */ jsx("svg", {
																	width: "18",
																	height: "18",
																	viewBox: "0 0 24 24",
																	fill: "none",
																	children: /* @__PURE__ */ jsx("path", {
																		d: "M4 6h16M4 12h16M4 18h10",
																		stroke: "currentColor",
																		strokeWidth: "1.7",
																		strokeLinecap: "round"
																	})
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "Coinsurance" }),
															/* @__PURE__ */ jsx("p", { children: "A percentage of the consultation cost that you're responsible for paying." })
														]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "info-card reveal",
														children: [
															/* @__PURE__ */ jsx("div", {
																className: "icon",
																children: /* @__PURE__ */ jsxs("svg", {
																	width: "18",
																	height: "18",
																	viewBox: "0 0 24 24",
																	fill: "none",
																	children: [/* @__PURE__ */ jsx("circle", {
																		cx: "12",
																		cy: "12",
																		r: "9",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	}), /* @__PURE__ */ jsx("path", {
																		d: "M12 8v4l3 2",
																		stroke: "currentColor",
																		strokeWidth: "1.7",
																		strokeLinecap: "round"
																	})]
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "Your Deductible" }),
															/* @__PURE__ */ jsx("p", { children: "The deductible amount owed before insurance starts covering services." })
														]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "info-card reveal",
														children: [
															/* @__PURE__ */ jsx("div", {
																className: "icon",
																children: /* @__PURE__ */ jsx("svg", {
																	width: "18",
																	height: "18",
																	viewBox: "0 0 24 24",
																	fill: "none",
																	children: /* @__PURE__ */ jsx("path", {
																		d: "M5 13l4 4L19 7",
																		stroke: "currentColor",
																		strokeWidth: "1.7",
																		strokeLinecap: "round",
																		strokeLinejoin: "round"
																	})
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "No Additional Cost" }),
															/* @__PURE__ */ jsx("p", { children: "Some covered telemedicine services may come at no additional cost to you." })
														]
													})
												]
											}),
											/* @__PURE__ */ jsx("p", { children: "The exact amount depends on your insurance company, healthcare plan, and whether the telemedicine provider is within your insurance network." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "without-insurance",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Telemedicine Cost Without Insurance", /* @__PURE__ */ jsx(HeadingLink, { id: "without-insurance" })] }),
											/* @__PURE__ */ jsx("p", { children: "Patients without health insurance usually pay the full consultation fee." }),
											/* @__PURE__ */ jsx("p", { children: "The final cost depends on several factors, such as:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• The type of doctor or specialist" }),
												/* @__PURE__ */ jsx("li", { children: "• The duration of the consultation" }),
												/* @__PURE__ */ jsx("li", { children: "• The complexity of the medical issue" }),
												/* @__PURE__ */ jsx("li", { children: "• Additional services such as detailed report reviews or second opinions" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Even without insurance, telemedicine can sometimes be a more affordable option compared with traditional healthcare visits because patients may save money on travel, transportation, and time away from work." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "why-prices-vary",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Why Do Telemedicine Prices Vary?", /* @__PURE__ */ jsx(HeadingLink, { id: "why-prices-vary" })] }),
											/* @__PURE__ */ jsx("p", { children: "Not every virtual appointment costs the same. Several factors influence the final price." }),
											/* @__PURE__ */ jsxs("div", {
												className: "timeline",
												children: [
													/* @__PURE__ */ jsxs("div", {
														className: "t-step reveal",
														children: [/* @__PURE__ */ jsx("div", {
															className: "t-num",
															children: "1"
														}), /* @__PURE__ */ jsxs("div", {
															className: "t-body",
															children: [/* @__PURE__ */ jsx("h4", { children: "Doctor's Specialty" }), /* @__PURE__ */ jsx("p", { children: "A consultation with a general physician is usually less expensive than a consultation with a highly specialized doctor, such as an oncologist, neurologist, or cardiologist." })]
														})]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "t-step reveal",
														children: [/* @__PURE__ */ jsx("div", {
															className: "t-num",
															children: "2"
														}), /* @__PURE__ */ jsxs("div", {
															className: "t-body",
															children: [
																/* @__PURE__ */ jsx("h4", { children: "Consultation Complexity" }),
																/* @__PURE__ */ jsx("p", { children: "A simple discussion about common symptoms may cost less than a complex medical review involving:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Multiple diagnostic reports" }),
																	/* @__PURE__ */ jsx("li", { children: "• Imaging studies" }),
																	/* @__PURE__ */ jsx("li", { children: "• Previous treatment records" }),
																	/* @__PURE__ */ jsx("li", { children: "• Second opinion requests" })
																] })
															]
														})]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "t-step reveal",
														children: [/* @__PURE__ */ jsx("div", {
															className: "t-num",
															children: "3"
														}), /* @__PURE__ */ jsxs("div", {
															className: "t-body",
															children: [/* @__PURE__ */ jsx("h4", { children: "Length of Appointment" }), /* @__PURE__ */ jsx("p", { children: "Longer appointments generally require more time from the healthcare professional and may have a higher cost." })]
														})]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "t-step reveal",
														children: [/* @__PURE__ */ jsx("div", {
															className: "t-num",
															children: "4"
														}), /* @__PURE__ */ jsxs("div", {
															className: "t-body",
															children: [/* @__PURE__ */ jsx("h4", { children: "Healthcare Provider and Platform" }), /* @__PURE__ */ jsx("p", { children: "Every telemedicine provider has its own pricing structure, technology services, doctor network, and patient support system." })]
														})]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "t-step reveal",
														children: [/* @__PURE__ */ jsx("div", {
															className: "t-num",
															children: "5"
														}), /* @__PURE__ */ jsxs("div", {
															className: "t-body",
															children: [/* @__PURE__ */ jsx("h4", { children: "Insurance Coverage" }), /* @__PURE__ */ jsx("p", { children: "Patients with insurance may have significantly lower out-of-pocket expenses depending on their benefits and provider network." })]
														})]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "cheaper-than-in-person",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Is Telemedicine Cheaper Than an In-Person Doctor Visit?", /* @__PURE__ */ jsx(HeadingLink, { id: "cheaper-than-in-person" })] }),
											/* @__PURE__ */ jsx("p", { children: "In many situations, telemedicine can be a more affordable and convenient healthcare option compared with traditional doctor visits. However, the total cost depends on the type of medical service, the provider, insurance coverage, and whether additional tests or procedures are needed." }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine may help patients save money by reducing:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Travel expenses" }),
												/* @__PURE__ */ jsx("li", { children: "• Transportation costs" }),
												/* @__PURE__ */ jsx("li", { children: "• Parking fees" }),
												/* @__PURE__ */ jsx("li", { children: "• Time away from work" }),
												/* @__PURE__ */ jsx("li", { children: "• Childcare or caregiver arrangements" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "However, if a medical condition requires physical examinations, laboratory tests, imaging studies, or procedures, additional in-person healthcare costs may still apply." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "comparison",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Telemedicine Cost vs In-Person Doctor Visit", /* @__PURE__ */ jsx(HeadingLink, { id: "comparison" })] }),
											/* @__PURE__ */ jsx("div", {
												className: "table-scroll",
												children: /* @__PURE__ */ jsxs("table", {
													className: "compare",
													children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
														/* @__PURE__ */ jsx("th", { children: "Cost Factor" }),
														/* @__PURE__ */ jsx("th", { children: "Telemedicine" }),
														/* @__PURE__ */ jsx("th", { children: "In-Person Visit" })
													] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Consultation Fee"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Often lower or comparable depending on service"
															}),
															/* @__PURE__ */ jsx("td", { children: "Varies by doctor and facility" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Travel Expenses"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "No travel required"
															}),
															/* @__PURE__ */ jsx("td", { children: "Transportation and parking costs may apply" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Time Commitment"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Usually lower"
															}),
															/* @__PURE__ */ jsx("td", { children: "Often includes travel and waiting time" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Follow-Up Visits"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "More convenient and may reduce additional expenses"
															}),
															/* @__PURE__ */ jsx("td", { children: "May require another trip to the healthcare facility" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Diagnostic Tests"
															}),
															/* @__PURE__ */ jsx("td", { children: "Not performed during the virtual visit" }),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Can be ordered or performed depending on the facility"
															})
														] })
													] })]
												})
											}),
											/* @__PURE__ */ jsx("p", { children: "Both options have an important role in healthcare, and the most suitable choice depends on your medical needs." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "additional-costs",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Are There Any Additional Telemedicine Costs?", /* @__PURE__ */ jsx(HeadingLink, { id: "additional-costs" })] }),
											/* @__PURE__ */ jsx("p", { children: "Before booking a virtual appointment, patients should understand whether additional charges may apply." }),
											/* @__PURE__ */ jsx("p", { children: "Potential costs may include:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Specialist consultation fees" }),
												/* @__PURE__ */ jsx("li", { children: "• Extended appointment charges" }),
												/* @__PURE__ */ jsx("li", { children: "• Detailed medical record or report review" }),
												/* @__PURE__ */ jsx("li", { children: "• Follow-up consultations" }),
												/* @__PURE__ */ jsx("li", { children: "• Additional diagnostic tests recommended after the appointment" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Choosing a provider with transparent pricing helps avoid unexpected expenses." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "reduce-costs",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["How to Reduce Telemedicine Costs", /* @__PURE__ */ jsx(HeadingLink, { id: "reduce-costs" })] }),
											/* @__PURE__ */ jsx("p", { children: "Patients can make virtual healthcare more affordable by following these strategies." }),
											/* @__PURE__ */ jsxs("div", {
												className: "myth-grid",
												children: [
													/* @__PURE__ */ jsxs("div", {
														className: "myth-card fact reveal",
														children: [/* @__PURE__ */ jsx("span", {
															className: "tag",
															children: "1. Check Your Insurance Coverage"
														}), /* @__PURE__ */ jsx("p", { children: "Before scheduling an appointment, confirm whether your health insurance covers telemedicine services and whether the provider is within your network." })]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "myth-card fact reveal",
														children: [/* @__PURE__ */ jsx("span", {
															className: "tag",
															children: "2. Compare Healthcare Providers"
														}), /* @__PURE__ */ jsx("p", { children: "Different telemedicine providers have different pricing structures, specialties, and services. Comparing options can help you find the best balance between quality, convenience, and cost." })]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "myth-card fact reveal",
														children: [/* @__PURE__ */ jsx("span", {
															className: "tag",
															children: "3. Choose the Right Type of Consultation"
														}), /* @__PURE__ */ jsx("p", { children: "A general medical concern may not always require a specialist consultation. Choosing the appropriate healthcare professional can help reduce unnecessary costs." })]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "myth-card fact reveal",
														children: [/* @__PURE__ */ jsx("span", {
															className: "tag",
															children: "4. Prepare Your Medical Information"
														}), /* @__PURE__ */ jsx("p", { children: "Having your previous reports, medication lists, and health history ready can make your consultation more efficient and help the healthcare professional understand your situation." })]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "paying-more",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Is Paying More for Telemedicine Always Better?", /* @__PURE__ */ jsx(HeadingLink, { id: "paying-more" })] }),
											/* @__PURE__ */ jsx("p", { children: "A higher consultation price does not always mean better healthcare." }),
											/* @__PURE__ */ jsx("p", { children: "When comparing telemedicine services, consider:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Doctor qualifications and experience" }),
												/* @__PURE__ */ jsx("li", { children: "• Availability of specialists" }),
												/* @__PURE__ */ jsx("li", { children: "• Patient privacy and security" }),
												/* @__PURE__ */ jsx("li", { children: "• Quality of patient support" }),
												/* @__PURE__ */ jsx("li", { children: "• Ease of scheduling appointments" }),
												/* @__PURE__ */ jsx("li", { children: "• Transparency in pricing" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "The best telemedicine provider should offer a balance of medical expertise, convenience, security, and fair pricing." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "faq",
										className: "faq-section",
										children: [/* @__PURE__ */ jsx("h2", { children: "Frequently asked questions" }), FAQ_ITEMS.map((item, idx) => /* @__PURE__ */ jsxs("details", {
											className: "faq-item",
											open: openFaq === idx,
											onToggle: (e) => setOpenFaq(e.currentTarget.open ? idx : null),
											children: [/* @__PURE__ */ jsxs("summary", {
												className: "faq-q",
												children: [item.q, /* @__PURE__ */ jsx("svg", {
													className: "chev",
													width: "18",
													height: "18",
													viewBox: "0 0 24 24",
													fill: "none",
													children: /* @__PURE__ */ jsx("path", {
														d: "M6 9l6 6 6-6",
														stroke: "currentColor",
														strokeWidth: "2",
														strokeLinecap: "round",
														strokeLinejoin: "round"
													})
												})]
											}), /* @__PURE__ */ jsx("div", {
												className: "faq-a",
												children: item.a
											})]
										}, item.q))]
									}),
									/* @__PURE__ */ jsx("section", {
										id: "key-takeaways",
										children: /* @__PURE__ */ jsxs("div", {
											className: "takeaway-box reveal",
											children: [/* @__PURE__ */ jsxs("h3", { children: [/* @__PURE__ */ jsxs("svg", {
												width: "16",
												height: "16",
												viewBox: "0 0 24 24",
												fill: "none",
												children: [/* @__PURE__ */ jsx("path", {
													d: "M9 12l2 2 4-4",
													stroke: "#7FB3FF",
													strokeWidth: "2.5",
													strokeLinecap: "round",
													strokeLinejoin: "round"
												}), /* @__PURE__ */ jsx("circle", {
													cx: "12",
													cy: "12",
													r: "9",
													stroke: "#7FB3FF",
													strokeWidth: "1.5"
												})]
											}), "Key takeaways"] }), /* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx("svg", {
													width: "18",
													height: "18",
													viewBox: "0 0 24 24",
													fill: "none",
													children: /* @__PURE__ */ jsx("path", {
														d: "M5 13l4 4L19 7",
														stroke: "currentColor",
														strokeWidth: "2.5",
														strokeLinecap: "round",
														strokeLinejoin: "round"
													})
												}), "Telemedicine costs in the USA vary depending on the healthcare provider, medical specialty, consultation type, and insurance coverage."] }),
												/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx("svg", {
													width: "18",
													height: "18",
													viewBox: "0 0 24 24",
													fill: "none",
													children: /* @__PURE__ */ jsx("path", {
														d: "M5 13l4 4L19 7",
														stroke: "currentColor",
														strokeWidth: "2.5",
														strokeLinecap: "round",
														strokeLinejoin: "round"
													})
												}), "Patients with insurance may have lower out-of-pocket expenses, while self-pay patients should compare pricing and available services."] }),
												/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx("svg", {
													width: "18",
													height: "18",
													viewBox: "0 0 24 24",
													fill: "none",
													children: /* @__PURE__ */ jsx("path", {
														d: "M5 13l4 4L19 7",
														stroke: "currentColor",
														strokeWidth: "2.5",
														strokeLinecap: "round",
														strokeLinejoin: "round"
													})
												}), "Virtual healthcare may reduce travel and time-related expenses compared with some in-person visits."] }),
												/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx("svg", {
													width: "18",
													height: "18",
													viewBox: "0 0 24 24",
													fill: "none",
													children: /* @__PURE__ */ jsx("path", {
														d: "M5 13l4 4L19 7",
														stroke: "currentColor",
														strokeWidth: "2.5",
														strokeLinecap: "round",
														strokeLinejoin: "round"
													})
												}), "Choosing a provider with qualified doctors, transparent pricing, and secure technology is essential."] })
											] })]
										})
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "why-choose-us",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Affordable and Convenient Virtual Healthcare with Humancare Connect ", /* @__PURE__ */ jsx(HeadingLink, { id: "why-choose-us" })] }),
											/* @__PURE__ */ jsx("p", { children: "Access expert medical guidance without unnecessary travel through Humancare Connect's telemedicine services. Connect with experienced healthcare professionals, discuss your health concerns, review medical reports, and receive specialist opinions from the comfort of your home." }),
											/* @__PURE__ */ jsx("p", { children: "Book your online consultation today and take a convenient step toward quality healthcare." })
										]
									})
								]
							})
						]
					}),
					/* @__PURE__ */ jsxs("section", {
						className: "cta-section reveal",
						children: [
							/* @__PURE__ */ jsx("h2", { children: "Ready for Affordable, Transparent Virtual Healthcare?" }),
							/* @__PURE__ */ jsx("p", { children: "Connect with experienced doctors and specialists through Humancare Connect's online consultation services. Get clear pricing, review your medical reports, and receive expert guidance without unnecessary travel or hidden fees." }),
							/* @__PURE__ */ jsx("p", { children: /* @__PURE__ */ jsx("strong", { children: "Book your online doctor consultation today and take a convenient step toward quality, affordable healthcare." }) }),
							/* @__PURE__ */ jsx("div", {
								className: "cta-buttons",
								children: /* @__PURE__ */ jsx(Link, {
									to: "/appointment-booking",
									state: { tab: "spec" },
									className: "btn btn-primary",
									children: "Book Online Consultation"
								})
							})
						]
					}),
					/* @__PURE__ */ jsxs("section", {
						className: "related-section",
						"aria-label": "Related articles",
						children: [
							/* @__PURE__ */ jsx("div", {
								className: "eyebrow",
								style: { marginBottom: "8px" },
								children: "Keep reading"
							}),
							/* @__PURE__ */ jsx("h2", {
								style: {
									fontFamily: "var(--font-display)",
									fontWeight: 800,
									fontSize: "26px",
									color: "var(--navy-900)",
									margin: "0 0 24px"
								},
								children: "Related articles"
							}),
							/* @__PURE__ */ jsx("div", {
								className: "related-grid",
								children: RELATED_ARTICLES.map((article) => /* @__PURE__ */ jsxs("a", {
									href: article.href,
									className: "related-card",
									children: [/* @__PURE__ */ jsx("div", {
										className: "thumb",
										children: /* @__PURE__ */ jsx("img", {
											decoding: "async",
											src: article.img,
											alt: article.alt,
											loading: "lazy"
										})
									}), /* @__PURE__ */ jsxs("div", {
										className: "body",
										children: [
											/* @__PURE__ */ jsx("span", {
												className: "cat",
												children: article.cat
											}),
											/* @__PURE__ */ jsx("h4", { children: article.title }),
											/* @__PURE__ */ jsx("p", { children: article.desc }),
											/* @__PURE__ */ jsx("span", {
												className: "rtime",
												children: article.time
											})
										]
									})]
								}, article.title))
							})
						]
					})
				]
			}) })
		]
	})] });
}
//#endregion
export { TelemedicineCost as default };
