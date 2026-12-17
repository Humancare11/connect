import { u as SEO } from "../entry-server.js";
/* empty css                      */
import { n as telemedicine_default, t as top_telemedicine_platforms_default } from "./top-telemedicine-platforms-CnzzR7Zj.js";
import { t as telemedicine_vs_in_person_doctor_visits_default } from "./telemedicine-vs-in-person-doctor-visits-C8Wu1Sd5.js";
import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/assets/BlogImages/future-of-telemedicine.webp
var future_of_telemedicine_default = "/assets/future-of-telemedicine-FXq7UVod.webp";
//#endregion
//#region src/pages/Blogs/FutureofTelemedicine.jsx
var TOC_ITEMS = [
	{
		id: "definition",
		label: "Online Doctor Consultation"
	},
	{
		id: "introduction",
		label: "Introduction"
	},
	{
		id: "benefits",
		label: "Benefits of Teleconsultation"
	},
	{
		id: "challenges",
		label: "Challenges and Limitations"
	},
	{
		id: "comparison",
		label: "Telemedicine vs in-person care"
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
		q: "What is the future of telemedicine?",
		a: "The future of telemedicine involves artificial intelligence, remote patient monitoring, wearable devices, improved digital platforms, and more personalized virtual healthcare experiences."
	},
	{
		q: "Will AI replace doctors in the future?",
		a: "No. AI can assist healthcare professionals by improving efficiency and analyzing information, but it cannot replace medical expertise, clinical judgment, empathy, or the doctor-patient relationship."
	},
	{
		q: "What is remote patient monitoring?",
		a: "Remote patient monitoring is the use of connected devices to collect certain health information outside traditional healthcare settings, allowing healthcare professionals to review relevant data as appropriate."
	},
	{
		q: "How do wearable devices support telemedicine?",
		a: "Wearable devices can track certain health measurements such as heart rate, activity levels, and other health-related data, which may support discussions between patients and healthcare professionals."
	},
	{
		q: "Is digital healthcare safe?",
		a: "Digital healthcare can be safe when providers use secure technologies, follow privacy requirements, and maintain proper protections for patient information."
	},
	{
		q: "Will telemedicine become more common?",
		a: "Yes. Telemedicine is expected to continue growing as technology improves and healthcare systems increasingly adopt digital solutions."
	},
	{
		q: "Can telemedicine help patients in remote areas?",
		a: "Yes. Telemedicine can improve access to healthcare professionals and specialists for patients who have limited local healthcare availability."
	},
	{
		q: "What diseases can be monitored remotely?",
		a: "Remote monitoring may support the management of conditions such as diabetes, hypertension, heart disease, and certain respiratory conditions depending on the patient's needs and healthcare plan."
	},
	{
		q: "Will telemedicine replace traditional healthcare?",
		a: "No. Telemedicine is expected to complement traditional healthcare, while hospitals and clinics will continue to provide physical examinations, procedures, and emergency care."
	},
	{
		q: "How can patients prepare for the future of digital healthcare?",
		a: "Patients can stay informed about digital health tools, use trusted healthcare providers, understand privacy practices, and work with healthcare professionals to decide which technologies are suitable for their needs."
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
function FutureofTelemedicine() {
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
								children: "The Future of Telemedicine: AI, Remote Monitoring & Digital Healthcare Trends"
							})]
						}), /* @__PURE__ */ jsx("figure", {
							className: "hero-media",
							children: /* @__PURE__ */ jsx("img", {
								src: future_of_telemedicine_default,
								width: "1168",
								height: "586",
								alt: "Patient have a virtual chat with the doctor online",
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
											/* @__PURE__ */ jsxs("h2", { children: ["Quick Answer: What Is the Future of Telemedicine?", /* @__PURE__ */ jsx(HeadingLink, { id: "definition" })] }),
											/* @__PURE__ */ jsx("p", { children: "The future of telemedicine involves a combination of artificial intelligence, remote patient monitoring, wearable health technology, improved digital platforms, and more personalized virtual healthcare experiences." }),
											/* @__PURE__ */ jsx("p", { children: "These technologies may help healthcare professionals improve access to care, monitor patients remotely, and support better healthcare decisions. However, technology is expected to complement healthcare professionals—not replace the expertise, judgment, and human connection provided by doctors." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "introduction",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Introduction ", /* @__PURE__ */ jsx(HeadingLink, { id: "introduction" })] }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine has transformed healthcare by allowing patients to connect with doctors and specialists without the need to travel. What began as a convenient alternative for remote consultations is now becoming a major part of modern healthcare systems worldwide." }),
											/* @__PURE__ */ jsx("p", { children: "Advancements in artificial intelligence, wearable technology, digital health platforms, and remote monitoring are changing how healthcare is delivered." }),
											/* @__PURE__ */ jsx("p", { children: "As technology continues to evolve, the future of telemedicine is expected to focus on three major goals:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Improving access to quality healthcare" }),
												/* @__PURE__ */ jsx("li", { children: "• Providing more personalized patient experiences" }),
												/* @__PURE__ */ jsx("li", { children: "• Supporting healthcare professionals with better information and digital tools" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "This guide explains everything you need to know before booking an online doctor consultation." })
										]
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
															/* @__PURE__ */ jsx("h4", { children: "Artificial Intelligence in Telemedicine" }),
															/* @__PURE__ */ jsx("p", { children: "Artificial intelligence (AI) is helping improve digital healthcare by supporting health data analysis, clinical decision-making, administrative workflows, patient education, and symptom assessment tools. AI supports healthcare professionals but does not replace medical expertise or clinical judgment." })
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
															/* @__PURE__ */ jsx("h4", { children: "Remote Patient Monitoring (RPM)" }),
															/* @__PURE__ */ jsx("p", { children: "Connected health devices allow healthcare professionals to monitor blood pressure, blood glucose, heart rate, oxygen levels, weight, and other health indicators remotely, helping support patients with chronic conditions through timely follow-up and guidance." })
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
															/* @__PURE__ */ jsx("h4", { children: "Wearable Health Technology" }),
															/* @__PURE__ */ jsx("p", { children: "Smartwatches, fitness trackers, continuous glucose monitors, and other connected devices help patients track their health while providing valuable information that can support discussions with healthcare professionals." })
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
															/* @__PURE__ */ jsx("h4", { children: "Better Access to Specialists Worldwide" }),
															/* @__PURE__ */ jsx("p", { children: "Future telemedicine will continue reducing geographical barriers, enabling patients to access international specialists, medical second opinions, and follow-up care for complex or rare medical conditions." })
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
															/* @__PURE__ */ jsx("h4", { children: "More Personalized Digital Healthcare" }),
															/* @__PURE__ */ jsx("p", { children: "Future telemedicine platforms are expected to deliver more personalized care through improved patient portals, easier access to medical records, customized health reminders, and better communication between patients and healthcare teams." })
														]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "challenges",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Challenges and Limitations of Future Telemedicine",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "challenges" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "While digital healthcare is advancing rapidly, several challenges must be addressed to ensure telemedicine remains safe, effective, and accessible for everyone." }),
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
															/* @__PURE__ */ jsx("h4", { children: "Data Privacy & Cybersecurity" }),
															/* @__PURE__ */ jsx("p", { children: "As healthcare becomes more digital, protecting sensitive patient information remains essential. Secure platforms, protected medical records, responsible data management, and compliance with healthcare privacy regulations help ensure safe virtual care." })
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
															/* @__PURE__ */ jsx("h4", { children: "Patient Responsibility" }),
															/* @__PURE__ */ jsx("p", { children: "Patients also contribute to digital healthcare security by using trusted telemedicine platforms, protecting passwords, and accessing healthcare services through secure devices and internet connections." })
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
															/* @__PURE__ */ jsx("h4", { children: "Technology Access & Digital Literacy" }),
															/* @__PURE__ */ jsx("p", { children: "Not everyone has access to smartphones, computers, reliable internet, or the skills needed to use digital healthcare tools. Future telemedicine should focus on creating technology that is simple, inclusive, and easy for patients of all ages and backgrounds." })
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
															/* @__PURE__ */ jsx("h4", { children: "Limitations of Artificial Intelligence" }),
															/* @__PURE__ */ jsx("p", { children: "AI can support healthcare by analyzing data and improving efficiency, but it cannot replace a doctor's clinical judgment, physical examinations, human empathy, or individualized medical decision-making." })
														]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "eme-trend",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Emerging Telemedicine Trends for the Next Decade", /* @__PURE__ */ jsx(HeadingLink, { id: "how-it-works" })] }),
											/* @__PURE__ */ jsx("p", { children: "The next generation of telemedicine is expected to become more intelligent, connected, and personalized." }),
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
															children: [
																/* @__PURE__ */ jsx("h4", { children: "AI-Assisted Healthcare Tools" }),
																/* @__PURE__ */ jsx("p", { children: "Artificial intelligence is expected to play a greater role in supporting digital healthcare while healthcare professionals continue making final clinical decisions." }),
																/* @__PURE__ */ jsx("p", { children: "AI may help improve:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Appointment scheduling" }),
																	/* @__PURE__ */ jsx("li", { children: "• Patient communication" }),
																	/* @__PURE__ */ jsx("li", { children: "• Health data analysis" }),
																	/* @__PURE__ */ jsx("li", { children: "• Administrative efficiency" }),
																	/* @__PURE__ */ jsx("li", { children: "• Clinical support systems" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "AI can improve efficiency, but medical decisions should always remain under qualified healthcare professionals." })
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
																/* @__PURE__ */ jsx("h4", { children: "Expansion of Remote Patient Monitoring" }),
																/* @__PURE__ */ jsx("p", { children: "Remote patient monitoring is expected to become more common for managing long-term health conditions." }),
																/* @__PURE__ */ jsx("p", { children: "This may support patients with:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Diabetes" }),
																	/* @__PURE__ */ jsx("li", { children: "• Heart conditions" }),
																	/* @__PURE__ */ jsx("li", { children: "• High blood pressure" }),
																	/* @__PURE__ */ jsx("li", { children: "• Respiratory diseases" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "Continuous health information can help healthcare teams identify trends and provide timely guidance when appropriate." })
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
																/* @__PURE__ */ jsx("h4", { children: "Growth of Virtual Specialist Consultations" }),
																/* @__PURE__ */ jsx("p", { children: "Patients may increasingly use telemedicine to connect with specialists across different cities and countries." }),
																/* @__PURE__ */ jsx("p", { children: "This can improve access to:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Medical second opinions" }),
																	/* @__PURE__ */ jsx("li", { children: "• Specialized healthcare expertise" }),
																	/* @__PURE__ */ jsx("li", { children: "• Follow-up care after treatment" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "Virtual specialist consultations can help reduce geographical barriers and improve access to expert medical care." })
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
																/* @__PURE__ */ jsx("h4", { children: "Integration of Digital Health Records" }),
																/* @__PURE__ */ jsx("p", { children: "Future telemedicine platforms are expected to provide better integration of patient health information." }),
																/* @__PURE__ */ jsx("p", { children: "This may include:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Patient medical histories" }),
																	/* @__PURE__ */ jsx("li", { children: "• Laboratory results" }),
																	/* @__PURE__ */ jsx("li", { children: "• Imaging reports" }),
																	/* @__PURE__ */ jsx("li", { children: "• Treatment plans" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "Better data sharing can support more coordinated, informed, and efficient healthcare." })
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
																/* @__PURE__ */ jsx("h4", { children: "More Personalized Patient Experiences" }),
																/* @__PURE__ */ jsx("p", { children: "Future virtual healthcare is expected to become more personalized and patient-centered." }),
																/* @__PURE__ */ jsx("p", { children: "Future platforms may include:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Customized health recommendations" }),
																	/* @__PURE__ */ jsx("li", { children: "• Improved patient portals" }),
																	/* @__PURE__ */ jsx("li", { children: "• Automated appointment reminders" }),
																	/* @__PURE__ */ jsx("li", { children: "• Better communication between patients and healthcare providers" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "The goal is to make healthcare more convenient while keeping patients actively involved in their health decisions." })
															]
														})]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "comparison",
										children: [/* @__PURE__ */ jsxs("h2", { children: [
											"Common Myths About the Future of Telemedicine",
											" ",
											/* @__PURE__ */ jsx(HeadingLink, { id: "comparison" })
										] }), /* @__PURE__ */ jsx("div", {
											className: "table-scroll",
											children: /* @__PURE__ */ jsxs("table", {
												className: "compare",
												children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", { children: "Myth" }), /* @__PURE__ */ jsx("th", { children: "Fact" })] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
													/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
														scope: "row",
														children: "AI will replace doctors completely"
													}), /* @__PURE__ */ jsx("td", { children: "AI is expected to support healthcare professionals, not replace medical expertise and human judgment." })] }),
													/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
														scope: "row",
														children: "Telemedicine will eliminate hospitals"
													}), /* @__PURE__ */ jsx("td", { children: "Hospitals will continue to be essential for emergencies, surgeries, and complex medical procedures." })] }),
													/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
														scope: "row",
														children: "Remote monitoring means doctors watch patients constantly"
													}), /* @__PURE__ */ jsx("td", { children: "Remote monitoring systems collect health information according to the treatment plan and technology being used." })] }),
													/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
														scope: "row",
														children: "Digital healthcare is only for young people"
													}), /* @__PURE__ */ jsx("td", { children: "User-friendly technology can make telemedicine accessible for people of different age groups." })] }),
													/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
														scope: "row",
														children: "Future healthcare will be entirely virtual"
													}), /* @__PURE__ */ jsx("td", { children: "The future is likely to be a hybrid model that combines virtual care with in-person healthcare whenever appropriate." })] })
												] })]
											})
										})]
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
												}), "The future of telemedicine will likely combine AI, remote monitoring, wearable devices, and advanced digital platforms"] }),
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
												}), "Technology can improve convenience, accessibility, and healthcare efficiency."] }),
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
												}), "AI is designed to support healthcare professionals rather than replace them."] }),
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
												}), "A combination of virtual and in-person care is expected to define the future of healthcare"] }),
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
												}), "Patient privacy, cybersecurity, and equal access to technology will remain essential challenges."] })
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
							/* @__PURE__ */ jsxs("h2", { children: [" ", "Experience the Future of Healthcare with Humancare Connect"] }),
							/* @__PURE__ */ jsx("p", { children: "Healthcare is evolving, and Humancare Connect is committed to making expert medical guidance more accessible through modern telemedicine services. Connect with experienced healthcare professionals, seek specialist opinions, review medical reports, and receive convenient healthcare support from wherever you are." }),
							/* @__PURE__ */ jsx("p", { children: /* @__PURE__ */ jsxs("strong", { children: [" ", "Start your digital healthcare journey with Humancare Connect today."] }) }),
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
export { FutureofTelemedicine as default };
