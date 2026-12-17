import { u as SEO } from "../entry-server.js";
/* empty css                      */
import { t as top_telemedicine_platforms_default } from "./top-telemedicine-platforms-CnzzR7Zj.js";
import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/Blogs/TopTelemedicinePlatforms.jsx
var TOC_ITEMS = [
	{
		id: "definition",
		label: "Quick Answer"
	},
	{
		id: "introduction",
		label: "Introduction"
	},
	{
		id: "features",
		label: "Features"
	},
	{
		id: "benefits",
		label: "Benefits of Using Telemedicine"
	},
	{
		id: "compare-platforms",
		label: "How to Compare Telemedicine Platforms"
	},
	{
		id: "platform-comparison-checklist",
		label: "Provider Comparison"
	},
	{
		id: "avoid",
		label: "Red Flags to Avoid"
	},
	{
		id: "choose-platform",
		label: "How to Choose the Right Telemedicine Platform for Your Needs"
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
		q: "What is a telemedicine platform?",
		a: "A telemedicine platform is a digital healthcare service that allows patients to communicate with doctors and healthcare professionals through video calls, phone consultations, or secure online systems."
	},
	{
		q: "How do I choose the best telemedicine platform?",
		a: "Compare doctor qualifications, medical specialties, technology, privacy practices, appointment availability, patient support, and the range of healthcare services offered."
	},
	{
		q: "Are telemedicine platforms safe?",
		a: "Trusted telemedicine platforms use security measures designed to protect patient information and maintain confidentiality."
	},
	{
		q: "Can I consult specialists through telemedicine platforms?",
		a: "Yes. Many platforms provide access to specialists in areas such as cardiology, oncology, neurology, orthopedics, dermatology, and other fields where virtual consultations are appropriate."
	},
	{
		q: "Can I get a medical second opinion online?",
		a: "Yes. Telemedicine makes it possible to share medical records and receive expert opinions on diagnoses and treatment options remotely."
	},
	{
		q: "Can international patients use telemedicine services?",
		a: "Yes. Many telemedicine providers support international patients through online consultations and medical report reviews, depending on applicable regulations and services offered."
	},
	{
		q: "What technology is required for a telemedicine consultation?",
		a: "Most appointments require a smartphone, tablet, or computer, a stable internet connection, and access to the provider's communication platform."
	},
	{
		q: "Are online doctors qualified healthcare professionals?",
		a: "Telemedicine consultations can be provided by qualified and licensed healthcare professionals according to the laws and regulations of their practice location."
	},
	{
		q: "How much do telemedicine services cost?",
		a: "Costs vary depending on the healthcare provider, medical specialty, type of consultation, and location."
	},
	{
		q: "Can telemedicine replace hospital visits?",
		a: "No. Telemedicine is useful for many non-emergency healthcare needs but cannot replace emergency care, surgeries, or situations requiring physical examinations."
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
function TopTelemedicinePlatforms() {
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
								children: "Top Telemedicine Platforms & Providers: Features, Benefits & How to Choose"
							})]
						}), /* @__PURE__ */ jsxs("figure", {
							className: "hero-media",
							children: [/* @__PURE__ */ jsx("img", {
								src: top_telemedicine_platforms_default,
								width: "1168",
								height: "586",
								alt: "Patient having a video consultation with a doctor on a laptop from home",
								loading: "eager",
								fetchPriority: "high"
							}), /* @__PURE__ */ jsx("figcaption", { children: "A virtual consultation in progress — patient and physician connected by video from home." })]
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
											/* @__PURE__ */ jsxs("h2", { children: ["Quick Answer: What Are the Best Telemedicine Platforms?", /* @__PURE__ */ jsx(HeadingLink, { id: "definition" })] }),
											/* @__PURE__ */ jsx("p", { children: "The best telemedicine platforms provide access to qualified healthcare professionals, multiple medical specialties, secure technology, easy appointment scheduling, transparent communication, and reliable patient support." }),
											/* @__PURE__ */ jsx("p", { children: "The right choice depends on your healthcare needs, the type of specialists required, privacy standards, availability, costs, and the overall patient experience." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "introduction",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Introduction ", /* @__PURE__ */ jsx(HeadingLink, { id: "introduction" })] }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine has transformed the way patients access healthcare. Instead of traveling long distances or waiting for appointments, patients can now connect with healthcare professionals through secure online platforms from the comfort of their homes." }),
											/* @__PURE__ */ jsx("p", { children: "As virtual healthcare becomes more popular, many patients ask:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Which telemedicine platform is best for my healthcare needs?" }),
												/* @__PURE__ */ jsx("li", { children: "• What features should I compare when choosing a telemedicine provider?" }),
												/* @__PURE__ */ jsx("li", { children: "• Are online healthcare providers safe and secure?" }),
												/* @__PURE__ */ jsx("li", { children: "• How do I choose the right telemedicine platform?" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "The answer depends on several factors, including medical expertise, available specialties, technology, convenience, and patient support." }),
											/* @__PURE__ */ jsx("p", { children: "This guide explains the most important features of telemedicine platforms, their benefits, and how to choose the best provider for your healthcare journey." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "factors-to-consider",
										children: [/* @__PURE__ */ jsxs("h2", { children: ["Important Features of a Good Telemedicine Platform", /* @__PURE__ */ jsx(HeadingLink, { id: "factors-to-consider" })] }), /* @__PURE__ */ jsxs("div", {
											className: "timeline",
											children: [
												/* @__PURE__ */ jsxs("div", {
													className: "t-step reveal",
													children: [/* @__PURE__ */ jsx("div", {
														className: "t-num",
														children: "1"
													}), /* @__PURE__ */ jsxs("div", {
														className: "t-body",
														children: [
															/* @__PURE__ */ jsx("h4", { children: "Qualified Doctors and Specialists" }),
															/* @__PURE__ */ jsx("p", { children: "The quality of any telemedicine service depends on the healthcare professionals behind it." }),
															/* @__PURE__ */ jsx("p", { children: "A reliable platform should provide access to qualified healthcare professionals across different specialties such as:" }),
															/* @__PURE__ */ jsxs("ul", { children: [
																/* @__PURE__ */ jsx("li", { children: "• Cardiology" }),
																/* @__PURE__ */ jsx("li", { children: "• Oncology" }),
																/* @__PURE__ */ jsx("li", { children: "• Neurology" }),
																/* @__PURE__ */ jsx("li", { children: "• Orthopedics" }),
																/* @__PURE__ */ jsx("li", { children: "• Dermatology" }),
																/* @__PURE__ */ jsx("li", { children: "• Gastroenterology" }),
																/* @__PURE__ */ jsx("li", { children: "• Endocrinology" })
															] }),
															/* @__PURE__ */ jsx("p", { children: "Specialist availability is particularly important for patients with chronic conditions or those seeking medical second opinions." })
														]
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
															/* @__PURE__ */ jsx("h4", { children: "Multiple Consultation Options" }),
															/* @__PURE__ */ jsx("p", { children: "Different patients have different healthcare needs. A good telemedicine provider may offer:" }),
															/* @__PURE__ */ jsxs("ul", { children: [
																/* @__PURE__ */ jsx("li", { children: "• Video consultations" }),
																/* @__PURE__ */ jsx("li", { children: "• Phone consultations" }),
																/* @__PURE__ */ jsx("li", { children: "• Follow-up appointments" }),
																/* @__PURE__ */ jsx("li", { children: "• Medical report reviews" }),
																/* @__PURE__ */ jsx("li", { children: "• Specialist opinions" }),
																/* @__PURE__ */ jsx("li", { children: "• Medical second opinions" })
															] }),
															/* @__PURE__ */ jsx("p", { children: "Flexible consultation options improve accessibility and patient convenience." })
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
														children: [
															/* @__PURE__ */ jsx("h4", { children: "Secure Technology and Patient Privacy" }),
															/* @__PURE__ */ jsx("p", { children: "Medical information is personal and should be protected." }),
															/* @__PURE__ */ jsx("p", { children: "When evaluating telemedicine platforms, look for:" }),
															/* @__PURE__ */ jsxs("ul", { children: [
																/* @__PURE__ */ jsx("li", { children: "• Secure communication systems" }),
																/* @__PURE__ */ jsx("li", { children: "• Protected medical records" }),
																/* @__PURE__ */ jsx("li", { children: "• Clear privacy policies" }),
																/* @__PURE__ */ jsx("li", { children: "• Safe document-sharing processes" })
															] }),
															/* @__PURE__ */ jsx("p", { children: "Choosing a provider that prioritizes security helps protect patient confidentiality." })
														]
													})]
												}),
												/* @__PURE__ */ jsxs("div", {
													className: "t-step reveal",
													children: [/* @__PURE__ */ jsx("div", {
														className: "t-num",
														children: "4"
													}), /* @__PURE__ */ jsxs("div", {
														className: "t-body",
														children: [
															/* @__PURE__ */ jsx("h4", { children: "Easy Appointment Scheduling" }),
															/* @__PURE__ */ jsx("p", { children: "A good telemedicine experience should be simple from start to finish." }),
															/* @__PURE__ */ jsx("p", { children: "Look for platforms that provide:" }),
															/* @__PURE__ */ jsxs("ul", { children: [
																/* @__PURE__ */ jsx("li", { children: "• User-friendly websites or applications" }),
																/* @__PURE__ */ jsx("li", { children: "• Simple appointment booking" }),
																/* @__PURE__ */ jsx("li", { children: "• Easy report uploading" }),
																/* @__PURE__ */ jsx("li", { children: "• Clear appointment instructions" }),
																/* @__PURE__ */ jsx("li", { children: "• Reliable technical support" })
															] }),
															/* @__PURE__ */ jsx("p", { children: "A seamless booking process and dependable technology help create a better patient experience." })
														]
													})]
												}),
												/* @__PURE__ */ jsxs("div", {
													className: "t-step reveal",
													children: [/* @__PURE__ */ jsx("div", {
														className: "t-num",
														children: "5"
													}), /* @__PURE__ */ jsxs("div", {
														className: "t-body",
														children: [
															/* @__PURE__ */ jsx("h4", { children: "Access to International Healthcare Expertise" }),
															/* @__PURE__ */ jsx("p", { children: "Some patients seek medical guidance beyond their local healthcare system. International telemedicine services can help patients:" }),
															/* @__PURE__ */ jsxs("ul", { children: [
																/* @__PURE__ */ jsx("li", { children: "• Connect with specialists" }),
																/* @__PURE__ */ jsx("li", { children: "• Obtain medical second opinions" }),
																/* @__PURE__ */ jsx("li", { children: "• Share reports remotely" }),
																/* @__PURE__ */ jsx("li", { children: "• Understand treatment options before medical travel" })
															] }),
															/* @__PURE__ */ jsx("p", { children: "This is especially valuable for complex diseases and advanced treatment decisions." })
														]
													})]
												})
											]
										})]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "benefits",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Benefits of Using Telemedicine Platforms",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "benefits" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine platforms make healthcare more accessible by reducing travel, improving convenience, and connecting patients with qualified healthcare professionals from virtually anywhere." }),
											/* @__PURE__ */ jsxs("div", {
												className: "card-grid",
												children: [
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
																		d: "M12 21s-7.5-4.6-9.5-9.3C.9 8 2.7 4.3 6.4 4.3c2 0 3.6 1.1 4.6 2.5 1-1.4 2.6-2.5 4.6-2.5 3.7 0 5.5 3.7 3.9 7.4C19.5 16.4 12 21 12 21z",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	})
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "Convenient Healthcare Access" }),
															/* @__PURE__ */ jsx("p", { children: "Patients can receive medical guidance from home without unnecessary travel and long waiting times." })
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
																		d: "M3 12h4l3-8 4 16 3-8h4",
																		stroke: "currentColor",
																		strokeWidth: "1.7",
																		strokeLinecap: "round",
																		strokeLinejoin: "round"
																	})
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "Faster Access to Specialists" }),
															/* @__PURE__ */ jsx("p", { children: "Telemedicine can make it easier to connect with specialists who may not be available locally." })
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
																	children: [/* @__PURE__ */ jsx("path", {
																		d: "M12 8v4l3 2",
																		stroke: "currentColor",
																		strokeWidth: "1.7",
																		strokeLinecap: "round"
																	}), /* @__PURE__ */ jsx("circle", {
																		cx: "12",
																		cy: "12",
																		r: "9",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	})]
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "Better Follow-Up Care" }),
															/* @__PURE__ */ jsx("p", { children: "Patients with ongoing health concerns can maintain regular communication with healthcare professionals through virtual appointments." })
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
																	children: [/* @__PURE__ */ jsx("path", {
																		d: "M8 10h8M8 14h5",
																		stroke: "currentColor",
																		strokeWidth: "1.7",
																		strokeLinecap: "round"
																	}), /* @__PURE__ */ jsx("path", {
																		d: "M21 12c0 4.4-4 8-9 8-1.4 0-2.8-.3-4-.8L3 20l1-4.3C3.4 14.4 3 13.2 3 12c0-4.4 4-8 9-8s9 3.6 9 8z",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	})]
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "Improved Access for International Patients" }),
															/* @__PURE__ */ jsx("p", { children: "Online healthcare platforms reduce geographical barriers and make expert opinions more accessible across different regions." })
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
																	children: [/* @__PURE__ */ jsx("rect", {
																		x: "3",
																		y: "4",
																		width: "18",
																		height: "16",
																		rx: "2",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	}), /* @__PURE__ */ jsx("path", {
																		d: "M8 2v4M16 2v4M3 10h18",
																		stroke: "currentColor",
																		strokeWidth: "1.7",
																		strokeLinecap: "round"
																	})]
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "Cost and Time Savings" }),
															/* @__PURE__ */ jsx("p", { children: "By reducing travel requirements and improving convenience, telemedicine can save valuable time and additional expenses associated with clinic visits." })
														]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "compare-platforms",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"How to Compare Telemedicine Platforms",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "compare-platforms" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Choosing the best telemedicine platform depends on your healthcare needs. Before booking an appointment, compare providers based on medical expertise, technology, convenience, privacy, and patient support." }),
											/* @__PURE__ */ jsx("p", { children: "Consider the following factors:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Availability of experienced doctors and specialists" }),
												/* @__PURE__ */ jsx("li", { children: "• Range of healthcare services offered" }),
												/* @__PURE__ */ jsx("li", { children: "• Appointment availability and flexibility" }),
												/* @__PURE__ */ jsx("li", { children: "• Ease of using the platform" }),
												/* @__PURE__ */ jsx("li", { children: "• Security and patient privacy standards" }),
												/* @__PURE__ */ jsx("li", { children: "• Ability to upload and review medical records" }),
												/* @__PURE__ */ jsx("li", { children: "• Follow-up care options" }),
												/* @__PURE__ */ jsx("li", { children: "• Support for international patients" }),
												/* @__PURE__ */ jsx("li", { children: "• Transparent pricing and payment options" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "A platform that meets these criteria can provide a smoother and more reliable healthcare experience." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "platform-comparison-checklist",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Telemedicine Platform Comparison Checklist",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "platform-comparison-checklist" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Use this checklist to compare different telemedicine platforms and choose the one that best meets your healthcare needs." }),
											/* @__PURE__ */ jsx("div", {
												className: "table-scroll",
												children: /* @__PURE__ */ jsxs("table", {
													className: "compare",
													children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", { children: "Factor" }), /* @__PURE__ */ jsx("th", { children: "What to Look For" })] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Doctors & Specialists"
														}), /* @__PURE__ */ jsx("td", { children: "Qualified healthcare professionals across multiple specialties" })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Consultation Types"
														}), /* @__PURE__ */ jsx("td", { children: "Video, phone, follow-ups, and second opinions" })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Technology"
														}), /* @__PURE__ */ jsx("td", { children: "Easy-to-use platform with reliable communication" })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Privacy & Security"
														}), /* @__PURE__ */ jsx("td", { children: "Secure handling of personal health information" })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Appointment Process"
														}), /* @__PURE__ */ jsx("td", { children: "Simple booking and flexible scheduling" })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Medical Records"
														}), /* @__PURE__ */ jsx("td", { children: "Secure sharing of reports, scans, and prescriptions" })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Patient Support"
														}), /* @__PURE__ */ jsx("td", { children: "Quick assistance for appointments and technical issues" })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "International Services"
														}), /* @__PURE__ */ jsx("td", { children: "Support for patients seeking healthcare across borders" })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Pricing"
														}), /* @__PURE__ */ jsx("td", { children: "Clear and transparent consultation fees" })] })
													] })]
												})
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "avoid",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Red Flags to Avoid When Choosing a Telemedicine Provider",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "avoid" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Not every online healthcare platform provides the same quality of service. Be cautious if a provider:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Does not clearly mention doctor qualifications" }),
												/* @__PURE__ */ jsx("li", { children: "• Makes unrealistic promises or guarantees outcomes" }),
												/* @__PURE__ */ jsx("li", { children: "• Has unclear pricing or hidden charges" }),
												/* @__PURE__ */ jsx("li", { children: "• Provides limited information about privacy and security" }),
												/* @__PURE__ */ jsx("li", { children: "• Does not offer proper patient support" }),
												/* @__PURE__ */ jsx("li", { children: "• Has a complicated appointment process" }),
												/* @__PURE__ */ jsx("li", { children: "• Does not explain follow-up care options" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "A trustworthy telemedicine provider should be transparent, patient-focused, and committed to safe healthcare practices." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "choose-platform",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"How to Choose the Right Telemedicine Platform for Your Needs",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "choose-platform" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "The best telemedicine platform depends on your medical situation. Consider the following recommendations based on your healthcare needs." }),
											/* @__PURE__ */ jsxs("div", {
												className: "card-grid",
												children: [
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
																		d: "M12 21s-7.5-4.6-9.5-9.3C.9 8 2.7 4.3 6.4 4.3c2 0 3.6 1.1 4.6 2.5 1-1.4 2.6-2.5 4.6-2.5 3.7 0 5.5 3.7 3.9 7.4C19.5 16.4 12 21 12 21z",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	})
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "For General Health Concerns" }),
															/* @__PURE__ */ jsx("p", { children: "Choose a provider that offers convenient appointments, qualified healthcare professionals, and easy communication." })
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
																		d: "M3 12h4l3-8 4 16 3-8h4",
																		stroke: "currentColor",
																		strokeWidth: "1.7",
																		strokeLinecap: "round",
																		strokeLinejoin: "round"
																	})
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "For Specialist Consultations" }),
															/* @__PURE__ */ jsx("p", { children: "Look for access to experienced specialists and the ability to share medical reports, scans, and previous treatment information." })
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
																	children: [/* @__PURE__ */ jsx("path", {
																		d: "M12 8v4l3 2",
																		stroke: "currentColor",
																		strokeWidth: "1.7",
																		strokeLinecap: "round"
																	}), /* @__PURE__ */ jsx("circle", {
																		cx: "12",
																		cy: "12",
																		r: "9",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	})]
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "For Chronic Disease Management" }),
															/* @__PURE__ */ jsx("p", { children: "Choose a platform that supports regular follow-ups, medication discussions, and long-term healthcare communication." })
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
																	children: [/* @__PURE__ */ jsx("path", {
																		d: "M8 10h8M8 14h5",
																		stroke: "currentColor",
																		strokeWidth: "1.7",
																		strokeLinecap: "round"
																	}), /* @__PURE__ */ jsx("path", {
																		d: "M21 12c0 4.4-4 8-9 8-1.4 0-2.8-.3-4-.8L3 20l1-4.3C3.4 14.4 3 13.2 3 12c0-4.4 4-8 9-8s9 3.6 9 8z",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	})]
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "For Medical Second Opinions" }),
															/* @__PURE__ */ jsx("p", { children: "Select a provider with experienced specialists who can review complex cases, diagnostic reports, and treatment plans." })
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
																	children: [/* @__PURE__ */ jsx("rect", {
																		x: "3",
																		y: "4",
																		width: "18",
																		height: "16",
																		rx: "2",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	}), /* @__PURE__ */ jsx("path", {
																		d: "M8 2v4M16 2v4M3 10h18",
																		stroke: "currentColor",
																		strokeWidth: "1.7",
																		strokeLinecap: "round"
																	})]
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "For International Patients" }),
															/* @__PURE__ */ jsx("p", { children: "Choose a service that provides secure report sharing, specialist access, and guidance for patients seeking healthcare expertise beyond their country." })
														]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "faq",
										className: "faq-section",
										children: [/* @__PURE__ */ jsx("h2", { children: "Frequently Asked Questions (FAQs)" }), FAQ_ITEMS.map((item, idx) => /* @__PURE__ */ jsxs("details", {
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
											}), "Key Takeaways"] }), /* @__PURE__ */ jsxs("ul", { children: [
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
												}), "The best telemedicine platform depends on your healthcare needs."] }),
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
												}), "Look for qualified doctors, multiple specialties, secure technology, and strong patient support."] }),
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
												}), "Telemedicine can provide convenient access to general healthcare, specialist consultations, chronic disease follow-ups, and medical second opinions."] }),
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
												}), "Always choose a trusted provider with transparent processes and a patient-focused approach."] })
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
							/* @__PURE__ */ jsx("h2", { children: "Access Trusted Virtual Healthcare with Humancare Connect" }),
							/* @__PURE__ */ jsxs("p", { children: [
								"At ",
								/* @__PURE__ */ jsx("strong", { children: "Humancare Connect" }),
								", we make healthcare accessible through convenient telemedicine services. Connect with experienced healthcare professionals, seek specialist advice, share medical reports securely, and receive guidance without unnecessary travel."
							] }),
							/* @__PURE__ */ jsx("p", { children: "Whether you need an online doctor consultation, specialist opinion, or medical second opinion, Humancare Connect is here to support your healthcare journey." }),
							/* @__PURE__ */ jsx("p", { children: /* @__PURE__ */ jsx("strong", { children: "Book your online consultation today and experience accessible, patient-centered virtual healthcare." }) }),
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
					})
				]
			}) })
		]
	})] });
}
//#endregion
export { TopTelemedicinePlatforms as default };
