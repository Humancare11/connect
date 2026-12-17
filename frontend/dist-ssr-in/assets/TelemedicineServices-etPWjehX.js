import { u as SEO } from "../entry-server.js";
/* empty css                      */
import { n as telemedicine_default, t as top_telemedicine_platforms_default } from "./top-telemedicine-platforms-CnzzR7Zj.js";
import { t as telemedicine_vs_in_person_doctor_visits_default } from "./telemedicine-vs-in-person-doctor-visits-C8Wu1Sd5.js";
import { t as telemedicine_services_default } from "./telemedicine-services-XYvOcsAj.js";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/Blogs/TelemedicineServices.jsx
var TOC_ITEMS = [
	{
		id: "definition",
		label: "What is telemedicine?"
	},
	{
		id: "benefits",
		label: "Benefits of telemedicine"
	},
	{
		id: "how-it-works",
		label: "How telemedicine works"
	},
	{
		id: "types",
		label: "Types of telemedicine"
	},
	{
		id: "comparison",
		label: "Telemedicine vs in-person care"
	},
	{
		id: "conditions",
		label: "Conditions commonly treated"
	},
	{
		id: "safety",
		label: "Safety & limitations"
	},
	{
		id: "cost",
		label: "Cost & insurance"
	},
	{
		id: "myths",
		label: "Myths vs facts"
	},
	{
		id: "faq",
		label: "FAQs"
	}
];
var FAQ_ITEMS = [
	{
		q: "Is telemedicine as effective as an in-person visit?",
		a: "For consultations, follow-ups and many chronic conditions, studies show outcomes comparable to in-person visits. Conditions needing physical examination or imaging still require an in-clinic appointment."
	},
	{
		q: "Can I get a prescription through telemedicine?",
		a: "Yes. Licensed doctors can issue e-prescriptions for most medications during or after a virtual consultation, sent directly to your account or preferred pharmacy."
	},
	{
		q: "Is my medical information kept private during a video call?",
		a: "Yes. Consultations run over encrypted video, and records are stored under the same privacy standards used by hospitals and clinics."
	},
	{
		q: "What do I need to start a telemedicine consultation?",
		a: "A smartphone, tablet or computer with a camera and stable internet connection is enough. Having recent reports or medications on hand helps the doctor assess you faster."
	},
	{
		q: "Does insurance cover telemedicine consultations?",
		a: "Most major insurers now reimburse virtual visits at parity with in-person care, though coverage depends on your specific plan and the specialty consulted."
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
		children: "#"
	});
}
function TelemedicineServices() {
	const articleRef = useRef(null);
	const [scrollPct, setScrollPct] = useState(0);
	const [wordCount, setWordCount] = useState(0);
	const [readTime, setReadTime] = useState(1);
	const [activeSection, setActiveSection] = useState("definition");
	const [openFaq, setOpenFaq] = useState(null);
	const [copied, setCopied] = useState(false);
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
		revealEls.forEach((el) => revealObs.observe(el));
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
								children: "Telemedicine Services: Everything You Need to Know About Virtual Healthcare"
							})]
						}), /* @__PURE__ */ jsx("figure", {
							className: "hero-media",
							children: /* @__PURE__ */ jsx("img", {
								src: telemedicine_services_default,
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
											/* @__PURE__ */ jsxs("h2", { children: ["What Is Telemedicine?", /* @__PURE__ */ jsx(HeadingLink, { id: "definition" })] }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine refers to the delivery of healthcare services remotely through digital technologies, including video consultations, phone calls, mobile applications, and secure online platforms. It enables the patients to get the consultation of doctors and healthcare professionals without visiting the hospital or a clinic physically." }),
											/* @__PURE__ */ jsx("p", { children: "General health issues, specialist consults, follow-up visits, chronic disease management, mental health care, preventive care and medical second opinions can all be managed with telemedicine. It makes healthcare more accessible by overcoming geographical boundaries and making medical services more convenient for patients." }),
											/* @__PURE__ */ jsxs("div", {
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
													}), "Telemedicine lets you consult a licensed doctor remotely by video, phone, or chat."] }),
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
													}), "It's best suited to consultations, follow-ups, chronic care and minor illness — not emergencies."] }),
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
													}), "Most insurance plans in India and the US now reimburse virtual consultations."] }),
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
													}), "Humancare Connect verifies every doctor's license before they see patients."] })
												] })]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "benefits",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Benefits of telemedicine ", /* @__PURE__ */ jsx(HeadingLink, { id: "benefits" })] }),
											/* @__PURE__ */ jsx("p", { children: "Virtual care removes many of the practical barriers that keep people from seeing a doctor early. Here's what patients consistently report:" }),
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
															/* @__PURE__ */ jsx("h4", { children: "Better access to care" }),
															/* @__PURE__ */ jsx("p", { children: "Reach a doctor from rural areas or underserved regions without long travel times." })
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
															/* @__PURE__ */ jsx("h4", { children: "Saves time and travel" }),
															/* @__PURE__ */ jsx("p", { children: "Skip the commute and waiting room — consult from home, work, or on the go." })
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
															/* @__PURE__ */ jsx("h4", { children: "Convenient chronic care" }),
															/* @__PURE__ */ jsx("p", { children: "Regular check-ins for diabetes, hypertension and other ongoing conditions." })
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
															/* @__PURE__ */ jsx("h4", { children: "Easy second opinions" }),
															/* @__PURE__ */ jsx("p", { children: "Get a specialist's perspective on a diagnosis without a new round of referrals." })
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
															/* @__PURE__ */ jsx("h4", { children: "Flexible scheduling" }),
															/* @__PURE__ */ jsx("p", { children: "Evening and weekend slots that fit around work and family commitments." })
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
																		d: "M12 2a5 5 0 0 0-5 5v3a5 5 0 0 0 10 0V7a5 5 0 0 0-5-5z",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	}), /* @__PURE__ */ jsx("path", {
																		d: "M5 11v1a7 7 0 0 0 14 0v-1M12 19v3",
																		stroke: "currentColor",
																		strokeWidth: "1.7",
																		strokeLinecap: "round"
																	})]
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "Reduced infection risk" }),
															/* @__PURE__ */ jsx("p", { children: "Avoid crowded waiting rooms, especially valuable for immunocompromised patients." })
														]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "how-it-works",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["How telemedicine works ", /* @__PURE__ */ jsx(HeadingLink, { id: "how-it-works" })] }),
											/* @__PURE__ */ jsx("p", { children: "A typical Humancare Connect consultation follows five simple steps, usually completed within minutes:" }),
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
															children: [/* @__PURE__ */ jsx("h4", { children: "Book an appointment" }), /* @__PURE__ */ jsx("p", { children: "Choose a doctor by specialty and pick a time slot that works for you." })]
														})]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "t-step reveal",
														children: [/* @__PURE__ */ jsx("div", {
															className: "t-num",
															children: "2"
														}), /* @__PURE__ */ jsxs("div", {
															className: "t-body",
															children: [/* @__PURE__ */ jsx("h4", { children: "Upload reports" }), /* @__PURE__ */ jsx("p", { children: "Share prior prescriptions, test results, or photos securely before the call." })]
														})]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "t-step reveal",
														children: [/* @__PURE__ */ jsx("div", {
															className: "t-num",
															children: "3"
														}), /* @__PURE__ */ jsxs("div", {
															className: "t-body",
															children: [/* @__PURE__ */ jsx("h4", { children: "Meet your doctor" }), /* @__PURE__ */ jsx("p", { children: "Join a live video or audio consultation at your scheduled time." })]
														})]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "t-step reveal",
														children: [/* @__PURE__ */ jsx("div", {
															className: "t-num",
															children: "4"
														}), /* @__PURE__ */ jsxs("div", {
															className: "t-body",
															children: [/* @__PURE__ */ jsx("h4", { children: "Receive advice" }), /* @__PURE__ */ jsx("p", { children: "Get a diagnosis, e-prescription, and care plan sent straight to your account." })]
														})]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "t-step reveal",
														children: [/* @__PURE__ */ jsx("div", {
															className: "t-num",
															children: "5"
														}), /* @__PURE__ */ jsxs("div", {
															className: "t-body",
															children: [/* @__PURE__ */ jsx("h4", { children: "Follow up" }), /* @__PURE__ */ jsx("p", { children: "Book a quick follow-up call if symptoms persist or tests come back." })]
														})]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "types",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Types of telemedicine ", /* @__PURE__ */ jsx(HeadingLink, { id: "types" })] }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine isn't one single format — it covers a few distinct modes of care, often used together:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx("strong", { children: "Live video consultation:" }), " Real-time video call with a doctor, closest to an in-person visit."] }),
												/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx("strong", { children: "Store-and-forward:" }), " Photos, scans or reports are sent ahead for a specialist to review asynchronously."] }),
												/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx("strong", { children: "Remote patient monitoring:" }), " Wearables or home devices track vitals like blood pressure or glucose over time."] }),
												/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx("strong", { children: "Mobile health (mHealth):" }), " Apps for medication reminders, symptom tracking and health education."] })
											] }),
											/* @__PURE__ */ jsxs("blockquote", {
												className: "quote-block reveal",
												children: [/* @__PURE__ */ jsx("p", { children: "\"The biggest shift with telemedicine isn't the technology — it's that patients now seek help at the first sign of a problem, instead of waiting until it becomes urgent.\"" }), /* @__PURE__ */ jsx("cite", { children: "— Dr. Rohan Mehta, MD, Internal Medicine" })]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "comparison",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Telemedicine vs. traditional in-person care",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "comparison" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Neither model replaces the other entirely — they serve different needs. Here's how they compare:" }),
											/* @__PURE__ */ jsx("div", {
												className: "table-scroll",
												children: /* @__PURE__ */ jsxs("table", {
													className: "compare",
													children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
														/* @__PURE__ */ jsx("th", { children: "Factor" }),
														/* @__PURE__ */ jsx("th", { children: "Telemedicine" }),
														/* @__PURE__ */ jsx("th", { children: "In-person visit" })
													] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Wait time"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Minutes, not hours"
															}),
															/* @__PURE__ */ jsx("td", { children: "Often 30–60+ minutes" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Travel required"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "None"
															}),
															/* @__PURE__ */ jsx("td", { children: "Yes" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Physical examination"
															}),
															/* @__PURE__ */ jsx("td", { children: "Limited" }),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Full examination possible"
															})
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Best for"
															}),
															/* @__PURE__ */ jsx("td", { children: "Consults, follow-ups, minor illness" }),
															/* @__PURE__ */ jsx("td", { children: "Emergencies, surgery, imaging" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Prescription access"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Instant e-prescription"
															}),
															/* @__PURE__ */ jsx("td", { children: "Paper or pharmacy hand-off" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Cost"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Typically lower"
															}),
															/* @__PURE__ */ jsx("td", { children: "Higher (facility fees)" })
														] })
													] })]
												})
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "stats",
										children: [/* @__PURE__ */ jsx("h2", { children: "Telemedicine by the numbers" }), /* @__PURE__ */ jsxs("div", {
											className: "stat-grid",
											children: [
												/* @__PURE__ */ jsxs("div", {
													className: "stat-card reveal",
													children: [/* @__PURE__ */ jsx("div", {
														className: "stat-num",
														children: "76%"
													}), /* @__PURE__ */ jsx("div", {
														className: "stat-label",
														children: "of patients say virtual visits meet their needs as well as in-person care"
													})]
												}),
												/* @__PURE__ */ jsxs("div", {
													className: "stat-card reveal",
													children: [/* @__PURE__ */ jsx("div", {
														className: "stat-num",
														children: "38 min"
													}), /* @__PURE__ */ jsx("div", {
														className: "stat-label",
														children: "average time saved per consultation compared to a clinic visit"
													})]
												}),
												/* @__PURE__ */ jsxs("div", {
													className: "stat-card reveal",
													children: [/* @__PURE__ */ jsx("div", {
														className: "stat-num",
														children: "4.2x"
													}), /* @__PURE__ */ jsx("div", {
														className: "stat-label",
														children: "growth in telemedicine adoption across India since 2021"
													})]
												})
											]
										})]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "conditions",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Conditions commonly treated over telemedicine",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "conditions" })
											] }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "Cold, flu, allergies and minor infections" }),
												/* @__PURE__ */ jsx("li", { children: "Skin conditions (rashes, acne, mild eczema)" }),
												/* @__PURE__ */ jsx("li", { children: "Diabetes and hypertension follow-ups" }),
												/* @__PURE__ */ jsx("li", { children: "Mental health and counselling sessions" }),
												/* @__PURE__ */ jsx("li", { children: "Prescription renewals and medication reviews" }),
												/* @__PURE__ */ jsx("li", { children: "Post-surgical follow-up checks" })
											] }),
											/* @__PURE__ */ jsxs("div", {
												className: "callout warning reveal",
												children: [/* @__PURE__ */ jsx("div", {
													className: "icon",
													"aria-hidden": "true",
													children: /* @__PURE__ */ jsxs("svg", {
														width: "26",
														height: "26",
														viewBox: "0 0 24 24",
														fill: "none",
														children: [/* @__PURE__ */ jsx("path", {
															d: "M12 9v4M12 17h.01",
															stroke: "currentColor",
															strokeWidth: "2",
															strokeLinecap: "round"
														}), /* @__PURE__ */ jsx("path", {
															d: "M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z",
															stroke: "currentColor",
															strokeWidth: "1.7"
														})]
													})
												}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h4", { children: "When to skip telemedicine" }), /* @__PURE__ */ jsx("p", { children: "Chest pain, difficulty breathing, severe bleeding, stroke symptoms, or any life-threatening emergency need immediate in-person emergency care — call your local emergency number instead of booking a virtual visit." })] })]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "safety",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Safety, privacy & limitations",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "safety" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Reputable telemedicine platforms use encrypted video and store medical records under the same privacy standards as a hospital. At Humancare Connect, every doctor is verified against national medical council registrations before they can consult." }),
											/* @__PURE__ */ jsx("p", { children: "That said, virtual care has real limits — a doctor can't listen to your lungs or press on your abdomen through a screen. Some conditions genuinely require hands-on examination, imaging, or lab work that only a physical visit can provide." }),
											/* @__PURE__ */ jsxs("div", {
												className: "callout tip reveal",
												children: [/* @__PURE__ */ jsx("div", {
													className: "icon",
													"aria-hidden": "true",
													children: /* @__PURE__ */ jsx("svg", {
														width: "26",
														height: "26",
														viewBox: "0 0 24 24",
														fill: "none",
														children: /* @__PURE__ */ jsx("path", {
															d: "M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z",
															stroke: "currentColor",
															strokeWidth: "1.7",
															strokeLinecap: "round"
														})
													})
												}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h4", { children: "Tip: get the most out of your consult" }), /* @__PURE__ */ jsx("p", { children: "Keep your recent reports, current medications, and a list of symptoms ready before the call — it helps the doctor reach a clearer diagnosis faster." })] })]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "cost",
										children: [/* @__PURE__ */ jsxs("h2", { children: ["Cost and insurance coverage ", /* @__PURE__ */ jsx(HeadingLink, { id: "cost" })] }), /* @__PURE__ */ jsx("p", { children: "Virtual consultations are typically priced lower than an in-clinic visit since they remove facility overheads. Most major insurers now reimburse telemedicine at parity with in-person visits, though coverage varies by plan and specialty. Always confirm with your provider before booking if reimbursement matters to you." })]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "myths",
										children: [/* @__PURE__ */ jsxs("h2", { children: ["Myths vs. facts ", /* @__PURE__ */ jsx(HeadingLink, { id: "myths" })] }), /* @__PURE__ */ jsxs("div", {
											className: "myth-grid",
											children: [
												/* @__PURE__ */ jsxs("div", {
													className: "myth-card myth reveal",
													children: [/* @__PURE__ */ jsx("span", {
														className: "tag",
														children: "Myth"
													}), /* @__PURE__ */ jsx("p", { children: "Telemedicine doctors aren't \"real\" or fully licensed physicians." })]
												}),
												/* @__PURE__ */ jsxs("div", {
													className: "myth-card fact reveal",
													children: [/* @__PURE__ */ jsx("span", {
														className: "tag",
														children: "Fact"
													}), /* @__PURE__ */ jsx("p", { children: "Every doctor must hold the same medical license required for in-person practice." })]
												}),
												/* @__PURE__ */ jsxs("div", {
													className: "myth-card myth reveal",
													children: [/* @__PURE__ */ jsx("span", {
														className: "tag",
														children: "Myth"
													}), /* @__PURE__ */ jsx("p", { children: "You can't get a prescription through a video call." })]
												}),
												/* @__PURE__ */ jsxs("div", {
													className: "myth-card fact reveal",
													children: [/* @__PURE__ */ jsx("span", {
														className: "tag",
														children: "Fact"
													}), /* @__PURE__ */ jsx("p", { children: "Licensed doctors can issue e-prescriptions for most non-controlled medications." })]
												}),
												/* @__PURE__ */ jsxs("div", {
													className: "myth-card myth reveal",
													children: [/* @__PURE__ */ jsx("span", {
														className: "tag",
														children: "Myth"
													}), /* @__PURE__ */ jsx("p", { children: "Telemedicine is only useful for minor colds." })]
												}),
												/* @__PURE__ */ jsxs("div", {
													className: "myth-card fact reveal",
													children: [/* @__PURE__ */ jsx("span", {
														className: "tag",
														children: "Fact"
													}), /* @__PURE__ */ jsx("p", { children: "It also supports chronic disease management, mental health and specialist follow-ups." })]
												})
											]
										})]
									}),
									/* @__PURE__ */ jsxs("section", {
										className: "cta-section reveal",
										children: [
											/* @__PURE__ */ jsx("h2", { children: "Need medical advice?" }),
											/* @__PURE__ */ jsx("p", { children: "Connect with licensed healthcare professionals from anywhere, in minutes." }),
											/* @__PURE__ */ jsxs("div", {
												className: "cta-buttons",
												children: [/* @__PURE__ */ jsx("a", {
													href: "/appointment-booking",
													className: "btn btn-primary",
													children: "Book Online Consultation"
												}), /* @__PURE__ */ jsx("a", {
													href: "/specialties",
													className: "btn btn-secondary",
													children: "Talk to a Specialist"
												})]
											})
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
									})
								]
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
export { TelemedicineServices as default };
