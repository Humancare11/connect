import { u as SEO } from "../entry-server.js";
/* empty css                      */
import { n as telemedicine_default, t as top_telemedicine_platforms_default } from "./top-telemedicine-platforms-CnzzR7Zj.js";
import { t as telemedicine_vs_in_person_doctor_visits_default } from "./telemedicine-vs-in-person-doctor-visits-C8Wu1Sd5.js";
import { t as telemedicine_services_default } from "./telemedicine-services-XYvOcsAj.js";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/Blogs/Telemedicine.jsx
var TOC_ITEMS = [
	{
		id: "definition",
		label: "What is telemedicine?"
	},
	{
		id: "introduction",
		label: "Introduction"
	},
	{
		id: "meaning",
		label: "Meaning & definition"
	},
	{
		id: "modern-healthcare",
		label: "Why Is Telemedicine Important in Modern Healthcare?"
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
		id: "technology",
		label: "Technology Behind Telemedicine"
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
		href: "/telemedicine-services",
		img: telemedicine_services_default,
		alt: "Doctor reviewing patient chart",
		title: "Telemedicine Services: Everything You Need to Know About Virtual Healthcare",
		desc: "What Are Telemedicine Services?",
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
function Telemedicine() {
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
								children: "What Is Telemedicine? Complete Guide to Meaning, Benefits, Types & How It Works"
							})]
						}), /* @__PURE__ */ jsxs("figure", {
							className: "hero-media",
							children: [/* @__PURE__ */ jsx("img", {
								src: telemedicine_default,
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
											/* @__PURE__ */ jsxs("h2", { children: ["What Is Telemedicine?", /* @__PURE__ */ jsx(HeadingLink, { id: "definition" })] }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine refers to the delivery of healthcare services remotely through digital technologies, including video consultations, phone calls, mobile applications, and secure online platforms. It enables the patients to get the consultation of doctors and healthcare professionals without visiting the hospital or a clinic physically." }),
											/* @__PURE__ */ jsx("p", { children: "General health issues, specialist consults, follow-up visits, chronic disease management, mental health care, preventive care and medical second opinions can all be managed with telemedicine. It makes healthcare more accessible by overcoming geographical boundaries and making medical services more convenient for patients." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "introduction",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Introduction ", /* @__PURE__ */ jsx(HeadingLink, { id: "introduction" })] }),
											/* @__PURE__ */ jsx("p", { children: "A lot has changed within the healthcare industry in recent years. Previously, it was only possible to obtain medical help if a person visited a clinic, scheduled an appointment, and visited a doctor in person. Although traditional healthcare is still important, thanks to technological advances, it has become possible to introduce a new approach to connecting patients and doctors through telemedicine." }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine makes it possible for patients to contact a medical expert anywhere in the world via smartphones, computer, or any other device with internet access. Regardless of whether a person needs consultations concerning a common disease, follow-up after surgery, treatment of chronic illness, or second opinion by a specialist living thousands of miles away, telemedicine can be helpful." }),
											/* @__PURE__ */ jsx("p", { children: "Digital healthcare has revolutionized the experience of obtaining medical services. Nowadays, millions of people across the globe take advantage of telemedicine because of its convenience and quick access to specialists." }),
											/* @__PURE__ */ jsx("p", { children: "However, many people still ask important questions:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "What does telemedicine actually mean?" }),
												/* @__PURE__ */ jsx("li", { children: "How does a telemedicine appointment work?" }),
												/* @__PURE__ */ jsx("li", { children: "Are online doctors trustworthy?" }),
												/* @__PURE__ */ jsx("li", { children: "What medical conditions can be treated through telemedicine?" }),
												/* @__PURE__ */ jsx("li", { children: "Is telemedicine safe and secure?" }),
												/* @__PURE__ */ jsx("li", { children: "What are its advantages and limitations?" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "This comprehensive guide answers these questions and explains everything patients should know about telemedicine." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "meaning",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Telemedicine Meaning and Definition", /* @__PURE__ */ jsx(HeadingLink, { id: "meaning" })] }),
											/* @__PURE__ */ jsx("p", { children: "The term telemedicine combines two words:" }),
											/* @__PURE__ */ jsxs("ul", { children: [/* @__PURE__ */ jsx("li", { children: "• Tele – meaning distance" }), /* @__PURE__ */ jsx("li", { children: "• Medicine – meaning medical care" })] }),
											/* @__PURE__ */ jsx("p", { children: "In simple terms, telemedicine means delivering medical care from a distance using communication technologies." }),
											/* @__PURE__ */ jsx("p", { children: "The telemedicine physician can communicate with the patient via video calls, phone, messages, or dedicated health care platform. The doctor during a virtual consultation can talk about symptoms, consider medical history, assess the results or medical images, give medical advice, recommend treatment alternatives, and determine if a visit to the clinic is required." }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine plays a key role in digital health care and has become one of the most crucial solutions in providing good-quality medical care." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "modern-healthcare",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Why Is Telemedicine Important in Modern Healthcare?",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "modern-healthcare" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Access to quality healthcare is not equal for everyone. Many patients face challenges such as:" }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine makes it possible for patients to contact a medical expert anywhere in the world via smartphones, computer, or any other device with internet access. Regardless of whether a person needs consultations concerning a common disease, follow-up after surgery, treatment of chronic illness, or second opinion by a specialist living thousands of miles away, telemedicine can be helpful." }),
											/* @__PURE__ */ jsx("p", { children: "Digital healthcare has revolutionized the experience of obtaining medical services. Nowadays, millions of people across the globe take advantage of telemedicine because of its convenience and quick access to specialists." }),
											/* @__PURE__ */ jsx("p", { children: "However, many people still ask important questions:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Living far from experienced specialists" }),
												/* @__PURE__ */ jsx("li", { children: "• Long waiting times for appointments" }),
												/* @__PURE__ */ jsx("li", { children: "• Difficulty traveling due to illness or disability" }),
												/* @__PURE__ */ jsx("li", { children: "• Busy personal and professional schedules" }),
												/* @__PURE__ */ jsx("li", { children: "Limited access to specific medical expertise in their region" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine helps overcome many of these barriers by connecting patients with healthcare providers remotely." }),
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
															/* @__PURE__ */ jsx("h4", { children: "Better Access to Medical Specialists" }),
															/* @__PURE__ */ jsxs("p", { children: [
																"A patient living in a small city or a different country may not have access to highly experienced specialists. Through telemedicine services, patients can consult doctors from other regions without immediately traveling long distances. ",
																/* @__PURE__ */ jsx("br", {}),
																"This is particularly valuable for complex medical conditions where expert opinions can influence important treatment decisions."
															] })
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
															/* @__PURE__ */ jsxs("p", { children: [
																"One of the biggest advantages of telemedicine is convenience. Patients can attend a medical consultation from their home, office, or any location with internet access.",
																/* @__PURE__ */ jsx("br", {}),
																"This reduces travel time, transportation costs, and the stress associated with visiting a healthcare facility."
															] })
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
															/* @__PURE__ */ jsx("h4", { children: " Support for Chronic Disease Management" }),
															/* @__PURE__ */ jsx("p", { children: "Patients with long-term health conditions often require regular medical follow-ups. Telemedicine can help patients maintain communication with healthcare providers, discuss symptoms, review treatment progress, and receive guidance for ongoing care." })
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
															/* @__PURE__ */ jsx("h4", { children: "Faster Medical Second Opinions" }),
															/* @__PURE__ */ jsxs("p", { children: [
																"Many patients seek a second opinion before undergoing major procedures or making important treatment decisions.",
																/* @__PURE__ */ jsx("br", {}),
																"Through telemedicine, patients can share medical reports, imaging scans, and health records with specialists across different locations and receive expert guidance remotely."
															] })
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
															/* @__PURE__ */ jsx("h4", { children: "Reduced Unnecessary Hospital Visits" }),
															/* @__PURE__ */ jsx("p", { children: "Not every medical concern requires an immediate physical visit to a hospital or clinic. For many non-emergency situations, telemedicine provides a convenient first step to discuss symptoms and receive professional medical advice." })
														]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "how-it-works",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["How Does Telemedicine Work?", /* @__PURE__ */ jsx(HeadingLink, { id: "how-it-works" })] }),
											/* @__PURE__ */ jsxs("p", { children: [
												"How does telemedicine work?” is one of the most popular questions asked by patients.",
												/* @__PURE__ */ jsx("br", {}),
												/* @__PURE__ */ jsx("br", {}),
												"The procedure is supposed to be simple and easy for patients of all ages to access. A telemedicine visit is the means through which patients are able to interact with medical personnel without being in the same physical space as them via technology."
											] }),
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
																/* @__PURE__ */ jsx("h4", { children: "Schedule a Telemedicine Appointment" }),
																/* @__PURE__ */ jsx("p", { children: "The journey begins by booking an online appointment with a doctor or specialist. Patients can schedule their consultation through a healthcare website, mobile application, telephone call, or a secure telemedicine platform." }),
																/* @__PURE__ */ jsx("p", { children: "You can choose the type of consultation that best suits your healthcare needs:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• General physician consultation" }),
																	/* @__PURE__ */ jsx("li", { children: "• Specialist consultation" }),
																	/* @__PURE__ */ jsx("li", { children: "• Follow-up appointment" }),
																	/* @__PURE__ */ jsx("li", { children: "• Medical second opinion" }),
																	/* @__PURE__ */ jsx("li", { children: "• Chronic disease management consultation" })
																] })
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
																/* @__PURE__ */ jsx("h4", { children: "Share Medical Information" }),
																/* @__PURE__ */ jsx("p", { children: "Before your consultation, you may be asked to provide important medical information so the doctor can better understand your condition and offer personalized medical guidance." }),
																/* @__PURE__ */ jsx("p", { children: "This may include:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Medical history" }),
																	/* @__PURE__ */ jsx("li", { children: "• Current symptoms" }),
																	/* @__PURE__ */ jsx("li", { children: "• Previous diagnoses" }),
																	/* @__PURE__ */ jsx("li", { children: "• Current medications" }),
																	/* @__PURE__ */ jsx("li", { children: "• Allergies" }),
																	/* @__PURE__ */ jsx("li", { children: "• Laboratory reports" }),
																	/* @__PURE__ */ jsx("li", { children: "• Medical scans and imaging reports" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "Providing complete and accurate information helps the doctor make a more informed clinical assessment and recommend the most appropriate treatment." })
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
																/* @__PURE__ */ jsx("h4", { children: "Connect With the Doctor Online" }),
																/* @__PURE__ */ jsx("p", { children: "At your scheduled appointment time, you will connect with your healthcare professional through a secure telemedicine platform. Depending on the service, consultations may take place through video, telephone, or secure messaging." }),
																/* @__PURE__ */ jsx("h5", { children: "Video Consultation" }),
																/* @__PURE__ */ jsx("p", { children: "Video consultations are the most widely used form of telemedicine because they allow doctors and patients to communicate face-to-face remotely." }),
																/* @__PURE__ */ jsx("p", { children: "During a video consultation, the doctor may:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Discuss your symptoms" }),
																	/* @__PURE__ */ jsx("li", { children: "• Observe visible signs such as skin conditions or swelling" }),
																	/* @__PURE__ */ jsx("li", { children: "• Assess your overall appearance" }),
																	/* @__PURE__ */ jsx("li", { children: "• Explain treatment options" }),
																	/* @__PURE__ */ jsx("li", { children: "• Answer your questions" })
																] }),
																/* @__PURE__ */ jsx("h5", { children: "Telephone Consultation" }),
																/* @__PURE__ */ jsx("p", { children: "Phone consultations are useful for discussing symptoms, reviewing medications, receiving follow-up advice, or obtaining general health guidance." }),
																/* @__PURE__ */ jsx("h5", { children: "Secure Messaging" }),
																/* @__PURE__ */ jsx("p", { children: "Some telemedicine services also offer secure text-based messaging, allowing patients to ask non-emergency questions, share updates, and receive medical instructions from their healthcare provider." })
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
																/* @__PURE__ */ jsx("h4", { children: "Receive Medical Advice & Treatment Guidance" }),
																/* @__PURE__ */ jsx("p", { children: "After reviewing your symptoms, medical history, and any reports you have shared, the doctor will provide medical advice tailored to your health condition." }),
																/* @__PURE__ */ jsx("p", { children: "You may receive:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• A possible diagnosis or clinical assessment" }),
																	/* @__PURE__ */ jsx("li", { children: "• Advice on managing symptoms" }),
																	/* @__PURE__ */ jsx("li", { children: "• Lifestyle recommendations" }),
																	/* @__PURE__ */ jsx("li", { children: "• Suggestions for additional tests or investigations" }),
																	/* @__PURE__ */ jsx("li", { children: "• Guidance on whether an in-person examination is necessary" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "Depending on local regulations and the healthcare provider's policies, doctors may also issue electronic prescriptions where legally appropriate." })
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
																/* @__PURE__ */ jsx("h4", { children: "Follow-Up Care" }),
																/* @__PURE__ */ jsx("p", { children: "Healthcare does not always end after a single consultation. Many patients benefit from follow-up appointments to ensure their treatment is working effectively and their health continues to improve." }),
																/* @__PURE__ */ jsx("p", { children: "Follow-up consultations may be recommended to:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Monitor recovery" }),
																	/* @__PURE__ */ jsx("li", { children: "• Discuss test results" }),
																	/* @__PURE__ */ jsx("li", { children: "• Adjust treatment plans" }),
																	/* @__PURE__ */ jsx("li", { children: "• Manage chronic conditions" }),
																	/* @__PURE__ */ jsx("li", { children: "• Track long-term health progress" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "Telemedicine makes follow-up care more convenient by reducing unnecessary travel while allowing patients to stay connected with their healthcare providers from the comfort of home." })
															]
														})]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "types",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Types of Telemedicine ", /* @__PURE__ */ jsx(HeadingLink, { id: "types" })] }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine includes several different approaches to delivering healthcare remotely. Understanding these types helps patients choose the most suitable service for their healthcare needs. Each type is designed to improve access to medical care while making consultations more convenient and efficient." }),
											/* @__PURE__ */ jsxs("div", {
												className: "content-block",
												children: [
													/* @__PURE__ */ jsx("h3", { children: "1. Real-Time Interactive Telemedicine" }),
													/* @__PURE__ */ jsxs("p", { children: [
														"Also known as ",
														/* @__PURE__ */ jsx("strong", { children: "live telemedicine" }),
														", this involves real-time communication between a patient and a healthcare provider. It is the most common form of telemedicine and is widely used for routine medical consultations, follow-up visits, and specialist opinions."
													] }),
													/* @__PURE__ */ jsx("p", { children: "Common examples include:" }),
													/* @__PURE__ */ jsxs("ul", { children: [
														/* @__PURE__ */ jsx("li", { children: "• Video consultations" }),
														/* @__PURE__ */ jsx("li", { children: "• Telephone appointments" }),
														/* @__PURE__ */ jsx("li", { children: "• Live virtual meetings with doctors" })
													] })
												]
											}),
											/* @__PURE__ */ jsxs("div", {
												className: "content-block",
												children: [
													/* @__PURE__ */ jsx("h3", { children: "2. Store-and-Forward Telemedicine" }),
													/* @__PURE__ */ jsx("p", { children: "Store-and-forward telemedicine allows medical information to be collected and securely sent to a healthcare specialist for review at a later time. The specialist evaluates the information and provides recommendations without requiring a live consultation." }),
													/* @__PURE__ */ jsx("p", { children: "Patients may share:" }),
													/* @__PURE__ */ jsxs("ul", { children: [
														/* @__PURE__ */ jsx("li", { children: "• Medical images" }),
														/* @__PURE__ */ jsx("li", { children: "• Laboratory reports" }),
														/* @__PURE__ */ jsx("li", { children: "• X-rays" }),
														/* @__PURE__ */ jsx("li", { children: "• MRI or CT scan reports" }),
														/* @__PURE__ */ jsx("li", { children: "• Patient medical records" })
													] }),
													/* @__PURE__ */ jsxs("p", { children: [
														"This model is commonly used in specialties such as",
														/* @__PURE__ */ jsx("strong", { children: " radiology" }),
														", ",
														/* @__PURE__ */ jsx("strong", { children: "dermatology" }),
														", and",
														/* @__PURE__ */ jsx("strong", { children: " pathology" }),
														"."
													] })
												]
											}),
											/* @__PURE__ */ jsxs("div", {
												className: "content-block",
												children: [
													/* @__PURE__ */ jsx("h3", { children: "3. Remote Patient Monitoring (RPM)" }),
													/* @__PURE__ */ jsx("p", { children: "Remote Patient Monitoring (RPM) uses digital devices to collect and transmit patient health information directly to healthcare professionals. This enables doctors to monitor a patient's condition without requiring frequent clinic visits." }),
													/* @__PURE__ */ jsx("p", { children: "Common health measurements include:" }),
													/* @__PURE__ */ jsxs("ul", { children: [
														/* @__PURE__ */ jsx("li", { children: "• Blood pressure" }),
														/* @__PURE__ */ jsx("li", { children: "• Blood glucose levels" }),
														/* @__PURE__ */ jsx("li", { children: "• Heart rate" }),
														/* @__PURE__ */ jsx("li", { children: "• Oxygen saturation" }),
														/* @__PURE__ */ jsx("li", { children: "• Body weight" })
													] }),
													/* @__PURE__ */ jsx("p", { children: "This approach is especially beneficial for patients living with chronic medical conditions who require regular monitoring and ongoing care." })
												]
											}),
											/* @__PURE__ */ jsxs("div", {
												className: "content-block",
												children: [
													/* @__PURE__ */ jsx("h3", { children: "4. Mobile Health (mHealth)" }),
													/* @__PURE__ */ jsx("p", { children: "Mobile Health (mHealth) refers to healthcare services delivered through smartphones, tablets, wearable devices, and mobile health applications. It helps patients stay connected with their healthcare providers and actively manage their health." }),
													/* @__PURE__ */ jsx("p", { children: "Examples include:" }),
													/* @__PURE__ */ jsxs("ul", { children: [
														/* @__PURE__ */ jsx("li", { children: "• Medication reminders" }),
														/* @__PURE__ */ jsx("li", { children: "• Health tracking apps" }),
														/* @__PURE__ */ jsx("li", { children: "• Fitness monitoring" }),
														/* @__PURE__ */ jsx("li", { children: "• Appointment reminders" }),
														/* @__PURE__ */ jsx("li", { children: "• Communication with healthcare providers" })
													] }),
													/* @__PURE__ */ jsx("p", { children: "mHealth makes it easier for patients to stay engaged in their healthcare journey while supporting better long-term health management." })
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "technology",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Technology Behind Telemedicine",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "technology" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Modern telemedicine relies on several technologies that allow doctors and patients to communicate effectively and securely." }),
											/* @__PURE__ */ jsx("p", { children: "These technologies include:" }),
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
															/* @__PURE__ */ jsx("h4", { children: "Secure Video Conferencing Platforms" }),
															/* @__PURE__ */ jsx("p", { children: "High-quality video communication enables real-time doctor-patient interaction while maintaining privacy and confidentiality." })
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
															/* @__PURE__ */ jsx("h4", { children: "Electronic Health Records (EHR)" }),
															/* @__PURE__ */ jsx("p", { children: "Digital health records allow doctors to access patient history, previous treatments, test reports, and other important information more efficiently." })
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
															/* @__PURE__ */ jsx("h4", { children: " Mobile Applications" }),
															/* @__PURE__ */ jsx("p", { children: "Healthcare apps allow patients to:" }),
															/* @__PURE__ */ jsxs("ul", { children: [
																/* @__PURE__ */ jsx("li", { children: "• Book appointments" }),
																/* @__PURE__ */ jsx("li", { children: "• Receive reminders" }),
																/* @__PURE__ */ jsx("li", { children: "• Track health metrics" }),
																/* @__PURE__ */ jsx("li", { children: "• Communicate with healthcare providers" })
															] })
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
															/* @__PURE__ */ jsx("h4", { children: "Digital Medical Devices" }),
															/* @__PURE__ */ jsx("p", { children: "Connected devices such as blood pressure monitors, glucose monitors, and wearable sensors help healthcare professionals monitor patient health remotely." })
														]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "comparison",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Telemedicine vs Traditional Healthcare: Understanding the Difference ", /* @__PURE__ */ jsx(HeadingLink, { id: "comparison" })] }),
											/* @__PURE__ */ jsx("p", { children: "Both telemedicine and in-person healthcare have important roles in modern medicine. The right choice depends on the patient's medical condition, urgency, and healthcare needs." }),
											/* @__PURE__ */ jsx("div", {
												className: "table-scroll",
												children: /* @__PURE__ */ jsxs("table", {
													className: "compare",
													children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
														/* @__PURE__ */ jsx("th", { children: "Feature" }),
														/* @__PURE__ */ jsx("th", { children: "Telemedicine" }),
														/* @__PURE__ */ jsx("th", { children: "Traditional Healthcare" })
													] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Location"
															}),
															/* @__PURE__ */ jsx("td", { children: "Access from home or any location" }),
															/* @__PURE__ */ jsx("td", { children: "Requires travel to a clinic or hospital" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Convenience"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Very convenient"
															}),
															/* @__PURE__ */ jsx("td", { children: "May involve waiting and travel time" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Access to Specialists"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Can connect with specialists globally"
															}),
															/* @__PURE__ */ jsx("td", { children: "Usually limited to local availability" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Follow-up Visits"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Easier and faster"
															}),
															/* @__PURE__ */ jsx("td", { children: "Requires physical visits" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Physical Examination"
															}),
															/* @__PURE__ */ jsx("td", { children: "Limited" }),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Complete hands-on examination"
															})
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
																children: "Cost and Travel Expenses"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Often lower due to reduced travel"
															}),
															/* @__PURE__ */ jsx("td", { children: "May include transportation and other expenses" })
														] })
													] })]
												})
											})
										]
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
export { Telemedicine as default };
