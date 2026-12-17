import { u as SEO } from "../entry-server.js";
/* empty css                      */
import { n as telemedicine_default, t as top_telemedicine_platforms_default } from "./top-telemedicine-platforms-CnzzR7Zj.js";
import { t as telemedicine_vs_in_person_doctor_visits_default } from "./telemedicine-vs-in-person-doctor-visits-C8Wu1Sd5.js";
import { t as doctor_consultation_default } from "./doctor-consultation-HUJbCcxY.js";
import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/Blogs/TelemedicineInPerson.jsx
var TOC_ITEMS = [
	{
		id: "definition",
		label: "Quick Answer:"
	},
	{
		id: "introduction",
		label: "Introduction"
	},
	{
		id: "what-is-a-telemedicine-visit",
		label: "What Is a Telemedicine Visit?"
	},
	{
		id: "what-is-an-in-person-doctor-visit",
		label: "What Is an In-Person Doctor Visit?"
	},
	{
		id: "comparison",
		label: "Key Differences"
	},
	{
		id: "benefits",
		label: "Benefits"
	},
	{
		id: "in-person-benefits",
		label: "Benefits of In-Person Doctor Visits"
	},
	{
		id: "when-to-choose-telemedicine",
		label: "When to Choose Telemedicine?"
	},
	{
		id: "when-to-choose-in-person",
		label: "When Should You Choose an In-Person Doctor Visit?"
	},
	{
		id: "limitations",
		label: "Limitations of Telemedicine"
	},
	{
		id: "in-person-limitations",
		label: "Limitations of In-Person Doctor Visits"
	},
	{
		id: "myths-vs-facts",
		label: "Myths vs Facts"
	},
	{
		id: "faq",
		label: "FAQs"
	},
	{
		id: "key-takeaways",
		label: "Key Takeaways"
	}
];
var FAQ_ITEMS = [
	{
		q: "Is telemedicine as effective as an in-person doctor visit?",
		a: "Telemedicine can be effective for many non-emergency health concerns, follow-up care, specialist consultations, and chronic disease management. However, some conditions require in-person examination or testing."
	},
	{
		q: "What are the main differences between telemedicine and traditional doctor visits?",
		a: "The main differences include location, convenience, physical examination ability, access to specialists, and the need for travel. Both approaches have important roles in modern healthcare."
	},
	{
		q: "When is telemedicine a better option?",
		a: "Telemedicine is often a good choice for follow-up appointments, reviewing medical reports, medication discussions, chronic disease management, mental health support, and obtaining specialist opinions."
	},
	{
		q: "When should I choose an in-person doctor visit?",
		a: "Choose in-person care for emergencies, severe symptoms, conditions requiring physical examination, diagnostic tests, or medical procedures."
	},
	{
		q: "Can telemedicine replace hospitals?",
		a: "No. Telemedicine complements traditional healthcare but does not replace emergency departments, surgeries, or other medical services that require direct medical care."
	},
	{
		q: "Is telemedicine suitable for elderly patients?",
		a: "Yes. Many elderly patients benefit from telemedicine because it reduces travel and makes regular follow-up appointments more convenient."
	},
	{
		q: "Can international patients use telemedicine?",
		a: "Yes. International patients may use telemedicine for specialist consultations, medical second opinions, and discussing medical reports, depending on provider services and applicable regulations."
	},
	{
		q: "Are telemedicine consultations private and secure?",
		a: "Trusted telemedicine providers use security measures designed to protect patient information and maintain confidentiality."
	},
	{
		q: "Does insurance cover telemedicine and in-person visits?",
		a: "Coverage varies depending on the country, insurance provider, healthcare plan, and applicable regulations."
	},
	{
		q: "Which is better: telemedicine or an in-person doctor visit?",
		a: "Neither option is always better. The right choice depends on your symptoms, the urgency of your condition, and whether a physical examination, diagnostic testing, or medical procedures are required."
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
		href: "/online-doctor-consultation",
		img: doctor_consultation_default,
		alt: "Online Doctor Consultation: Benefits, Process & When to Choose Virtual Care",
		title: "Online Doctor Consultation: Benefits, Process & When to Choose Virtual Care",
		desc: "What Is an Online Doctor Consultation? (Quick Answer)",
		time: "5 min read"
	},
	{
		href: "/top-telemedicine-platforms-providers",
		img: top_telemedicine_platforms_default,
		alt: "Top Telemedicine Platforms & Providers",
		title: "Top Telemedicine Platforms & Providers: Features, Benefits & How to Choose",
		desc: "Quick Answer: What Are the Best Telemedicine Platforms?",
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
function TelemedicineInPerson() {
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
									children: "Telehealth"
								}), /* @__PURE__ */ jsx("span", {
									className: "badge outline",
									children: "Patient Guide"
								})]
							}), /* @__PURE__ */ jsx("h1", {
								className: "article-title",
								children: "Telemedicine vs In-Person Doctor Visits: Benefits, Differences & Limitations"
							})]
						}), /* @__PURE__ */ jsx("figure", {
							className: "hero-media",
							children: /* @__PURE__ */ jsx("img", {
								src: telemedicine_vs_in_person_doctor_visits_default,
								width: "1168",
								height: "586",
								alt: "Patient having a video consultation with a doctor on a laptop from home",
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
											/* @__PURE__ */ jsxs("h2", { children: ["Quick Answer: Is Telemedicine Better Than an In-Person Doctor Visit?", /* @__PURE__ */ jsx(HeadingLink, { id: "definition" })] }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine and in-person doctor visits each have unique advantages. Telemedicine provides convenience, faster access to healthcare professionals, easier follow-up care, and access to specialists without travel. In-person visits are essential for physical examinations, emergency treatment, diagnostic procedures, and complex medical situations requiring direct evaluation." }),
											/* @__PURE__ */ jsx("p", { children: "The best choice depends on your medical condition, symptoms, urgency, and the healthcare professional’s recommendation." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "introduction",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Introduction ", /* @__PURE__ */ jsx(HeadingLink, { id: "introduction" })] }),
											/* @__PURE__ */ jsx("p", { children: "Healthcare has evolved significantly with digital technology. Today, patients can receive medical guidance from home through telemedicine or visit healthcare facilities for traditional face-to-face care." }),
											/* @__PURE__ */ jsx("p", { children: "Both approaches play an important role in modern healthcare, but many patients wonder:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "Is telemedicine as effective as an in-person visit?" }),
												/* @__PURE__ */ jsx("li", { children: "When should I choose a virtual consultation?" }),
												/* @__PURE__ */ jsx("li", { children: "What are the limitations of online healthcare?" }),
												/* @__PURE__ */ jsx("li", { children: "Which option is safer and more suitable for my condition?" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "The answer is not that one option is always better than the other. Telemedicine and traditional healthcare often work together to provide complete patient care." }),
											/* @__PURE__ */ jsx("p", { children: "Understanding their differences can help you make informed healthcare decisions." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "what-is-a-telemedicine-visit",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"What Is a Telemedicine Visit?",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "what-is-a-telemedicine-visit" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "A telemedicine visit is a remote medical consultation that allows patients to connect with healthcare professionals without visiting a clinic or hospital. Consultations are conducted through secure digital communication technologies, making healthcare more accessible and convenient." }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine visits may take place using:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Video consultations" }),
												/* @__PURE__ */ jsx("li", { children: "• Phone consultations" }),
												/* @__PURE__ */ jsx("li", { children: "• Secure digital healthcare platforms" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "During a telemedicine visit, patients can discuss symptoms, review medical reports, receive specialist opinions, manage chronic conditions, and attend follow-up appointments from the comfort of their home." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "what-is-an-in-person-doctor-visit",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"What Is an In-Person Doctor Visit?",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "what-is-an-in-person-doctor-visit" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "An in-person doctor visit is a face-to-face consultation that takes place at a clinic, hospital, or other healthcare facility. It allows healthcare professionals to perform physical assessments and provide medical care that cannot be delivered remotely." }),
											/* @__PURE__ */ jsx("p", { children: "During an in-person appointment, healthcare professionals can:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Perform a physical examination" }),
												/* @__PURE__ */ jsx("li", { children: "• Conduct medical procedures" }),
												/* @__PURE__ */ jsx("li", { children: "• Perform certain diagnostic tests" }),
												/* @__PURE__ */ jsx("li", { children: "• Observe physical signs that may not be visible during a virtual consultation" }),
												/* @__PURE__ */ jsx("li", { children: "• Provide emergency and urgent medical treatment" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "In-person care remains essential for many medical conditions, particularly those requiring hands-on evaluation, diagnostic testing, procedures, or emergency treatment." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "comparison",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Key Differences Between Telemedicine and In-Person Doctor Visits ", /* @__PURE__ */ jsx(HeadingLink, { id: "comparison" })] }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine and in-person healthcare each have unique advantages. The right choice depends on your symptoms, medical needs, and whether a physical examination or emergency treatment is required." }),
											/* @__PURE__ */ jsx("div", {
												className: "table-scroll",
												children: /* @__PURE__ */ jsxs("table", {
													className: "compare",
													children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
														/* @__PURE__ */ jsx("th", { children: "Factor" }),
														/* @__PURE__ */ jsx("th", { children: "Telemedicine" }),
														/* @__PURE__ */ jsx("th", { children: "In-Person Visit" })
													] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Location"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Consult from home or any private place"
															}),
															/* @__PURE__ */ jsx("td", { children: "Requires visiting a clinic or hospital" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Travel"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "No travel required"
															}),
															/* @__PURE__ */ jsx("td", { children: "Travel required" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Waiting Time"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Often shorter"
															}),
															/* @__PURE__ */ jsx("td", { children: "May involve longer waits" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Physical Examination"
															}),
															/* @__PURE__ */ jsx("td", { children: "Limited" }),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Complete examination possible"
															})
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Access to Specialists"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Can connect with specialists in different regions"
															}),
															/* @__PURE__ */ jsx("td", { children: "Usually limited by location" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Emergency Care"
															}),
															/* @__PURE__ */ jsx("td", { children: "Not suitable" }),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Essential for emergencies"
															})
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Follow-Up Visits"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "More convenient"
															}),
															/* @__PURE__ */ jsx("td", { children: "Requires another physical visit" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Medical Procedures"
															}),
															/* @__PURE__ */ jsx("td", { children: "Not possible" }),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Available when required"
															})
														] })
													] })]
												})
											}),
											/* @__PURE__ */ jsx("p", { children: "Both telemedicine and in-person care play important roles in healthcare and often work together to provide comprehensive patient care." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "benefits",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Benefits of Telemedicine ", /* @__PURE__ */ jsx(HeadingLink, { id: "benefits" })] }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine makes healthcare more accessible by reducing travel, improving convenience, and helping patients connect with healthcare professionals from wherever they are." }),
											/* @__PURE__ */ jsxs("div", {
												className: "card-grid",
												children: [
													/* @__PURE__ */ jsxs("div", {
														className: "info-card reveal",
														children: [
															/* @__PURE__ */ jsx("div", { className: "icon" }),
															/* @__PURE__ */ jsx("h4", { children: "Greater Convenience" }),
															/* @__PURE__ */ jsx("p", { children: "Patients can receive medical guidance without spending time traveling, waiting in clinics, or arranging transportation. This is especially helpful for elderly patients, busy professionals, people with mobility limitations, and international patients." })
														]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "info-card reveal",
														children: [
															/* @__PURE__ */ jsx("div", { className: "icon" }),
															/* @__PURE__ */ jsx("h4", { children: "Better Access to Specialists" }),
															/* @__PURE__ */ jsx("p", { children: "Telemedicine removes geographical barriers, allowing patients to connect with specialists who may not be available nearby. It is particularly valuable for complex health conditions, rare diseases, medical second opinions, and chronic disease management." })
														]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "info-card reveal",
														children: [
															/* @__PURE__ */ jsx("div", { className: "icon" }),
															/* @__PURE__ */ jsx("h4", { children: "Easier Follow-Up Care" }),
															/* @__PURE__ */ jsx("p", { children: "Virtual follow-up appointments make it easier to discuss test results, medication changes, recovery progress, and long-term treatment plans without unnecessary travel, helping maintain continuity of care." })
														]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "info-card reveal",
														children: [
															/* @__PURE__ */ jsx("div", { className: "icon" }),
															/* @__PURE__ */ jsx("h4", { children: "Reduced Time and Additional Expenses" }),
															/* @__PURE__ */ jsx("p", { children: "By reducing travel requirements and minimizing time away from work or daily activities, telemedicine can help patients save both time and travel-related expenses while accessing quality healthcare." })
														]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "in-person-benefits",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Benefits of In-Person Doctor Visits",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "in-person-benefits" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "In-person healthcare remains essential for many medical situations, especially when physical examinations, diagnostic testing, or immediate treatment are required." }),
											/* @__PURE__ */ jsxs("div", {
												className: "card-grid",
												children: [
													/* @__PURE__ */ jsxs("div", {
														className: "info-card reveal",
														children: [
															/* @__PURE__ */ jsx("div", { className: "icon" }),
															/* @__PURE__ */ jsx("h4", { children: "Physical Examination" }),
															/* @__PURE__ */ jsx("p", { children: "Doctors can examine the body directly, allowing them to assess symptoms, identify physical signs, and accurately evaluate many medical conditions that cannot be fully assessed through virtual consultations." })
														]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "info-card reveal",
														children: [
															/* @__PURE__ */ jsx("div", { className: "icon" }),
															/* @__PURE__ */ jsx("h4", { children: "Diagnostic Tests and Procedures" }),
															/* @__PURE__ */ jsx("p", { children: "Certain tests and treatments require specialized equipment or direct medical intervention. These include blood tests, imaging procedures, surgeries, and other treatments that can only be performed at a healthcare facility." })
														]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "info-card reveal",
														children: [
															/* @__PURE__ */ jsx("div", { className: "icon" }),
															/* @__PURE__ */ jsx("h4", { children: "Immediate Emergency Care" }),
															/* @__PURE__ */ jsx("p", { children: "Medical emergencies such as severe chest pain, difficulty breathing, major injuries, severe bleeding, or symptoms of stroke require immediate in-person evaluation and treatment at a hospital or emergency department." })
														]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "when-to-choose-telemedicine",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"When Should You Choose Telemedicine?",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "when-to-choose-telemedicine" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine can be a convenient option for many non-emergency healthcare needs. It is particularly useful when a physical examination or immediate medical procedure is not required." }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine may be suitable for:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• General health questions and minor illnesses" }),
												/* @__PURE__ */ jsx("li", { children: "• Follow-up appointments" }),
												/* @__PURE__ */ jsx("li", { children: "• Reviewing blood tests and imaging reports" }),
												/* @__PURE__ */ jsx("li", { children: "• Chronic disease management" }),
												/* @__PURE__ */ jsx("li", { children: "• Medication discussions" }),
												/* @__PURE__ */ jsx("li", { children: "• Mental health consultations" }),
												/* @__PURE__ */ jsx("li", { children: "• Skin concerns that can be evaluated visually" }),
												/* @__PURE__ */ jsx("li", { children: "• Specialist consultations" }),
												/* @__PURE__ */ jsx("li", { children: "• Medical second opinions" }),
												/* @__PURE__ */ jsx("li", { children: "• Patients living in remote areas or international patients seeking expert opinions" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "A healthcare professional can determine whether virtual care is appropriate based on your symptoms and medical history." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "when-to-choose-in-person",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"When Should You Choose an In-Person Doctor Visit?",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "when-to-choose-in-person" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Traditional face-to-face healthcare remains essential for many medical situations, especially when physical examinations, diagnostic testing, or immediate treatment are required." }),
											/* @__PURE__ */ jsx("p", { children: "You should choose an in-person visit for:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Symptoms requiring a physical examination" }),
												/* @__PURE__ */ jsx("li", { children: "• Medical procedures and treatments" }),
												/* @__PURE__ */ jsx("li", { children: "• Diagnostic testing that cannot be done remotely" }),
												/* @__PURE__ */ jsx("li", { children: "• Worsening or severe symptoms" }),
												/* @__PURE__ */ jsx("li", { children: "• Conditions requiring direct monitoring" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Seek immediate emergency medical care for:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Severe chest pain" }),
												/* @__PURE__ */ jsx("li", { children: "• Difficulty breathing" }),
												/* @__PURE__ */ jsx("li", { children: "• Sudden weakness or facial drooping" }),
												/* @__PURE__ */ jsx("li", { children: "• Difficulty speaking or signs of stroke" }),
												/* @__PURE__ */ jsx("li", { children: "• Severe bleeding" }),
												/* @__PURE__ */ jsx("li", { children: "• Loss of consciousness" }),
												/* @__PURE__ */ jsx("li", { children: "• Serious accidents or injuries" }),
												/* @__PURE__ */ jsx("li", { children: "• Severe allergic reactions" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "If you are unsure whether your condition can be managed through telemedicine, consult a healthcare professional. They can advise whether virtual care is appropriate or if an in-person evaluation is necessary." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "limitations",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Limitations of Telemedicine ", /* @__PURE__ */ jsx(HeadingLink, { id: "limitations" })] }),
											/* @__PURE__ */ jsx("p", { children: "Although telemedicine offers many advantages, it also has certain limitations. Some healthcare needs require in-person evaluation, diagnostic testing, or medical procedures that cannot be provided remotely." }),
											/* @__PURE__ */ jsxs("div", {
												className: "card-grid",
												children: [
													/* @__PURE__ */ jsxs("div", {
														className: "info-card reveal",
														children: [
															/* @__PURE__ */ jsx("div", { className: "icon" }),
															/* @__PURE__ */ jsx("h4", { children: "Limited Physical Examination" }),
															/* @__PURE__ */ jsx("p", { children: "Healthcare professionals cannot perform a complete hands-on physical examination during a virtual consultation, which may limit the assessment of certain medical conditions." })
														]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "info-card reveal",
														children: [
															/* @__PURE__ */ jsx("div", { className: "icon" }),
															/* @__PURE__ */ jsx("h4", { children: "Dependence on Technology" }),
															/* @__PURE__ */ jsx("p", { children: "Telemedicine requires a smartphone, tablet, or computer, a stable internet connection, and basic digital skills. Technical issues may occasionally affect communication during appointments." })
														]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "info-card reveal",
														children: [
															/* @__PURE__ */ jsx("div", { className: "icon" }),
															/* @__PURE__ */ jsx("h4", { children: "Not Suitable for Every Condition" }),
															/* @__PURE__ */ jsx("p", { children: "Some medical concerns require laboratory tests, imaging studies, procedures, or direct observation by a healthcare professional, making an in-person visit necessary." })
														]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "in-person-limitations",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Limitations of In-Person Doctor Visits",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "in-person-limitations" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Traditional healthcare remains essential for many medical conditions, but it can also present practical challenges depending on a patient's location, schedule, and access to healthcare services." }),
											/* @__PURE__ */ jsxs("div", {
												className: "card-grid",
												children: [
													/* @__PURE__ */ jsxs("div", {
														className: "info-card reveal",
														children: [
															/* @__PURE__ */ jsx("div", { className: "icon" }),
															/* @__PURE__ */ jsx("h4", { children: "Travel and Time Commitment" }),
															/* @__PURE__ */ jsx("p", { children: "Patients may need to travel long distances, arrange transportation, and spend additional time waiting for appointments, making healthcare less convenient for some individuals." })
														]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "info-card reveal",
														children: [
															/* @__PURE__ */ jsx("div", { className: "icon" }),
															/* @__PURE__ */ jsx("h4", { children: "Limited Access to Specialists" }),
															/* @__PURE__ */ jsx("p", { children: "Patients living in rural or underserved areas may have limited access to experienced specialists and may need to travel to receive expert medical care." })
														]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "info-card reveal",
														children: [
															/* @__PURE__ */ jsx("div", { className: "icon" }),
															/* @__PURE__ */ jsx("h4", { children: "Scheduling Challenges" }),
															/* @__PURE__ */ jsx("p", { children: "Appointment availability may vary depending on the specialty, location, and healthcare provider, sometimes resulting in longer waiting periods before receiving care." })
														]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "myths-vs-facts",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Telemedicine Myths vs Facts",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "myths-vs-facts" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "There are many misconceptions about telemedicine. Understanding the facts can help patients make informed decisions about when virtual healthcare is the right choice." }),
											/* @__PURE__ */ jsx("div", {
												className: "table-scroll",
												children: /* @__PURE__ */ jsxs("table", {
													className: "compare",
													children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", { children: "Myth" }), /* @__PURE__ */ jsx("th", { children: "Fact" })] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Telemedicine is not real healthcare"
														}), /* @__PURE__ */ jsx("td", { children: "Qualified healthcare professionals can provide appropriate medical guidance remotely when suitable." })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Online consultations are only for minor illnesses"
														}), /* @__PURE__ */ jsx("td", { children: "Telemedicine can also support chronic disease management, specialist consultations, and medical second opinions." })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Telemedicine can replace all doctor visits"
														}), /* @__PURE__ */ jsx("td", { children: "Many conditions still require physical examinations, diagnostic testing, medical procedures, or emergency care." })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "In-person visits are always better"
														}), /* @__PURE__ */ jsx("td", { children: "The best option depends on the medical condition, patient needs, and the healthcare professional's recommendation." })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Telemedicine is complicated to use"
														}), /* @__PURE__ */ jsx("td", { children: "Most telemedicine platforms are designed to make booking and attending appointments simple and user-friendly." })] })
													] })]
												})
											}),
											/* @__PURE__ */ jsx("p", { children: "Both telemedicine and in-person healthcare have important roles. Choosing the right option depends on your symptoms, medical needs, and your healthcare professional's advice." })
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
												}), "Telemedicine and in-person healthcare each have unique benefits and limitations."] }),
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
												}), "Telemedicine provides convenience, easier access to specialists, and simpler follow-up care."] }),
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
												}), "In-person visits are necessary for emergencies, physical examinations, procedures, and certain diagnostic evaluations."] }),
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
												}), "The best healthcare approach often combines virtual care with traditional medical visits based on individual patient needs."] })
											] })]
										})
									})
								]
							})
						]
					}),
					/* @__PURE__ */ jsxs("section", {
						className: "cta-section reveal",
						children: [
							/* @__PURE__ */ jsx("h2", { children: "Get the Right Care at the Right Time with Humancare Connect" }),
							/* @__PURE__ */ jsx("p", { children: "Whether you need a convenient online consultation, a specialist opinion, or a medical second opinion, Humancare Connect helps you access experienced healthcare professionals from wherever you are." }),
							/* @__PURE__ */ jsx("p", { children: "Our telemedicine services are designed to provide secure, convenient, and patient-focused healthcare while helping you make informed decisions about your health." }),
							/* @__PURE__ */ jsx("p", { children: /* @__PURE__ */ jsx("strong", { children: "Book your online consultation today and experience expert healthcare without unnecessary travel." }) }),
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
export { TelemedicineInPerson as default };
