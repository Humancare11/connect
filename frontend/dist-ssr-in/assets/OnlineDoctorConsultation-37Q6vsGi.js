import { u as SEO } from "../entry-server.js";
/* empty css                      */
import { n as telemedicine_default, t as top_telemedicine_platforms_default } from "./top-telemedicine-platforms-CnzzR7Zj.js";
import { t as telemedicine_vs_in_person_doctor_visits_default } from "./telemedicine-vs-in-person-doctor-visits-C8Wu1Sd5.js";
import { t as doctor_consultation_default } from "./doctor-consultation-HUJbCcxY.js";
import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/Blogs/OnlineDoctorConsultation.jsx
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
		id: "how-it-works",
		label: "How Online Doctor Consultation Work?"
	},
	{
		id: "benefits",
		label: "Benefits of Online Doctor Consultation"
	},
	{
		id: "when",
		label: "When Should You Choose an Online Doctor Consultation?"
	},
	{
		id: "when-not",
		label: "When Is an Online Doctor Consultation Not the Right Choice?"
	},
	{
		id: "comparison",
		label: "Telemedicine vs in-person care"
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
		id: "choose-online-doctor",
		label: "How to Choose the Best Online Doctor"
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
		id: "Why-choose-us",
		label: "Why Choose Us?"
	}
];
var FAQ_ITEMS = [
	{
		q: "What is an online doctor consultation?",
		a: "An online doctor consultation allows patients to speak with healthcare professionals remotely through video calls, phone calls, or secure digital platforms."
	},
	{
		q: "How does an online doctor consultation work?",
		a: "Patients book an appointment, share relevant health information, connect with the doctor virtually, discuss symptoms, and receive medical guidance."
	},
	{
		q: "Are online doctor consultations effective?",
		a: "Yes. They can be effective for many non-emergency concerns, follow-ups, chronic disease management, specialist advice, and medical second opinions."
	},
	{
		q: "Can doctors diagnose health problems online?",
		a: "Doctors can evaluate many conditions based on symptoms, medical history, and reports, but some cases require physical examinations or additional tests."
	},
	{
		q: "Can I get a prescription during an online consultation?",
		a: "Depending on local laws and your medical situation, healthcare professionals may prescribe certain medications where legally permitted."
	},
	{
		q: "What conditions can be treated through online consultations?",
		a: "They may be useful for common illnesses, skin concerns, mental health support, chronic disease follow-ups, medication reviews, and specialist discussions."
	},
	{
		q: "Can I consult a specialist online?",
		a: "Yes. Many specialties, including cardiology, oncology, neurology, orthopedics, and dermatology, may offer virtual consultations where appropriate."
	},
	{
		q: "Are online doctors real doctors?",
		a: "Online consultations can be provided by qualified and licensed healthcare professionals according to applicable regulations."
	},
	{
		q: "Are online consultations private?",
		a: "Trusted telemedicine platforms use security measures designed to protect patient information and confidentiality."
	},
	{
		q: "What technology do I need for an online appointment?",
		a: "You usually need a smartphone, tablet, or computer, a stable internet connection, and a camera and microphone for video consultations."
	},
	{
		q: "Can international patients use online doctor consultation services?",
		a: "Yes. International patients can discuss reports, seek specialist opinions, and understand treatment options remotely, depending on applicable regulations."
	},
	{
		q: "How much does an online doctor consultation cost?",
		a: "Costs vary based on the healthcare provider, doctor specialty, consultation type, and location."
	},
	{
		q: "When should I choose an online doctor consultation?",
		a: "Virtual care may be suitable for non-emergency symptoms, follow-ups, reviewing test results, medication discussions, and obtaining second opinions."
	},
	{
		q: "When should I avoid online doctor consultations?",
		a: "Avoid relying on online consultations for emergencies such as chest pain, breathing difficulty, severe injuries, or symptoms of stroke."
	},
	{
		q: "How should I prepare for my online doctor appointment?",
		a: "Keep your medical records, medication list, previous reports, and questions ready, and ensure your device and internet connection are working properly."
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
function OnlineDoctorConsultation() {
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
								children: "Online Doctor Consultation: Benefits, Process & When to Choose Virtual Care"
							})]
						}), /* @__PURE__ */ jsxs("figure", {
							className: "hero-media",
							children: [/* @__PURE__ */ jsx("img", {
								src: doctor_consultation_default,
								width: "1168",
								height: "586",
								alt: "Patient waiting in line to consult doctor vs Patient having a video consultation with a doctor on a laptop from home",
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
											/* @__PURE__ */ jsxs("h2", { children: ["What Is an Online Doctor Consultation? (Quick Answer)", /* @__PURE__ */ jsx(HeadingLink, { id: "definition" })] }),
											/* @__PURE__ */ jsx("p", { children: "An online doctor consultation is a virtual healthcare appointment where patients connect with doctors or specialists through video calls, phone calls, or secure digital platforms. It allows patients to discuss symptoms, share medical reports, receive professional medical guidance, and understand the next steps in their care without visiting a clinic or hospital in person." }),
											/* @__PURE__ */ jsx("p", { children: "Online consultations are commonly used for general health concerns, specialist advice, chronic disease follow-ups, mental health support, and medical second opinions." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "introduction",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Introduction ", /* @__PURE__ */ jsx(HeadingLink, { id: "introduction" })] }),
											/* @__PURE__ */ jsx("p", { children: "Healthcare has become more accessible with the rise of digital technology. Patients no longer need to travel long distances or wait for hours in a clinic for every medical concern." }),
											/* @__PURE__ */ jsx("p", { children: "An online doctor consultation provides a convenient way to connect with healthcare professionals from home. Whether you need advice for a new health concern, a follow-up after treatment, or an expert second opinion, virtual care can make healthcare faster and easier to access." }),
											/* @__PURE__ */ jsx("p", { children: "However, many patients still have important questions:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "Is an online doctor consultation effective?" }),
												/* @__PURE__ */ jsx("li", { children: "What happens during a virtual appointment?" }),
												/* @__PURE__ */ jsx("li", { children: "Can a doctor diagnose a condition online?" }),
												/* @__PURE__ */ jsx("li", { children: "When should I choose virtual care instead of visiting a hospital?" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "This guide explains everything you need to know before booking an online doctor consultation." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "how-it-works",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["How Does an Online Doctor Consultation Work?", /* @__PURE__ */ jsx(HeadingLink, { id: "how-it-works" })] }),
											/* @__PURE__ */ jsx("p", { children: "The process of an online consultation is simple and patient-friendly." }),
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
																/* @__PURE__ */ jsx("h4", { children: "Book Your Appointment" }),
																/* @__PURE__ */ jsx("p", { children: "Patients choose a doctor or specialist and schedule a convenient appointment through a secure telemedicine platform." }),
																/* @__PURE__ */ jsx("p", { children: "During booking, you may provide:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Basic health information" }),
																	/* @__PURE__ */ jsx("li", { children: "• Reason for consultation" }),
																	/* @__PURE__ */ jsx("li", { children: "• Previous medical history" }),
																	/* @__PURE__ */ jsx("li", { children: "• Preferred specialty or doctor" })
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
																/* @__PURE__ */ jsx("h4", { children: "Prepare Your Medical Records" }),
																/* @__PURE__ */ jsx("p", { children: "Before your appointment, keep your relevant medical documents ready so the doctor can better understand your health concerns." }),
																/* @__PURE__ */ jsx("p", { children: "This may include:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Previous prescriptions" }),
																	/* @__PURE__ */ jsx("li", { children: "• Blood test reports" }),
																	/* @__PURE__ */ jsx("li", { children: "• X-rays, CT scans, or MRI reports" }),
																	/* @__PURE__ */ jsx("li", { children: "• Current medication list" }),
																	/* @__PURE__ */ jsx("li", { children: "• Details of existing medical conditions" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "Having complete information helps the doctor understand your health concerns better." })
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
																/* @__PURE__ */ jsx("h4", { children: "Meet the Doctor Virtually" }),
																/* @__PURE__ */ jsx("p", { children: "At the scheduled time, you can connect with the doctor through a secure telemedicine platform using your preferred consultation method." }),
																/* @__PURE__ */ jsx("p", { children: "You can connect through:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Video consultation" }),
																	/* @__PURE__ */ jsx("li", { children: "• Phone consultation" }),
																	/* @__PURE__ */ jsx("li", { children: "• Secure online platform" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "During the appointment, the doctor may ask about:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Your symptoms" }),
																	/* @__PURE__ */ jsx("li", { children: "• Duration and severity of symptoms" }),
																	/* @__PURE__ */ jsx("li", { children: "• Medical history" }),
																	/* @__PURE__ */ jsx("li", { children: "• Current medications" }),
																	/* @__PURE__ */ jsx("li", { children: "• Previous treatments" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "The doctor will then provide medical guidance and recommend appropriate next steps." })
															]
														})]
													})
												]
											})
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
															/* @__PURE__ */ jsx("h4", { children: "Convenient Healthcare Access" }),
															/* @__PURE__ */ jsx("p", { children: "Patients can receive medical guidance from the comfort of their home without unnecessary travel or long waiting times, making healthcare more convenient and accessible." })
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
															/* @__PURE__ */ jsx("p", { children: "Telemedicine can make it easier to connect with specialists who may not be available locally, helping patients receive expert medical guidance more quickly." })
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
															/* @__PURE__ */ jsx("p", { children: "Patients with ongoing health concerns can maintain regular communication with healthcare professionals through virtual follow-up appointments, supporting continuity of care." })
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
															/* @__PURE__ */ jsx("p", { children: "Online healthcare platforms reduce geographical barriers, allowing international patients to seek specialist opinions, review medical records, and discuss treatment options remotely." })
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
															/* @__PURE__ */ jsx("p", { children: "By reducing travel requirements and improving convenience, telemedicine can help patients save valuable time and reduce additional expenses associated with clinic visits." })
														]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "when",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"When Should You Choose an Online Doctor Consultation?",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "when" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Virtual care may be suitable for:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Mild illnesses and common symptoms" }),
												/* @__PURE__ */ jsx("li", { children: "• Follow-up appointments" }),
												/* @__PURE__ */ jsx("li", { children: "• Chronic disease management" }),
												/* @__PURE__ */ jsx("li", { children: "• Mental health consultations" }),
												/* @__PURE__ */ jsx("li", { children: "• Skin concerns that can be visually assessed" }),
												/* @__PURE__ */ jsx("li", { children: "• Reviewing test results" }),
												/* @__PURE__ */ jsx("li", { children: "• Medication discussions" }),
												/* @__PURE__ */ jsx("li", { children: "• Specialist consultations" }),
												/* @__PURE__ */ jsx("li", { children: "• Medical second opinions" })
											] })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "when-not",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"When Is an Online Doctor Consultation Not the Right Choice?",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "when-not" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "An in-person visit is the safer choice for:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Medical emergencies (chest pain, difficulty breathing, severe bleeding, stroke symptoms)" }),
												/* @__PURE__ */ jsx("li", { children: "• Severe injuries or suspected fractures" }),
												/* @__PURE__ */ jsx("li", { children: "• Conditions requiring a hands-on physical examination" }),
												/* @__PURE__ */ jsx("li", { children: "• Cases needing imaging, lab work, or in-person testing" }),
												/* @__PURE__ */ jsx("li", { children: "• Symptoms that are worsening rapidly or unclear over video" }),
												/* @__PURE__ */ jsx("li", { children: "• Situations requiring immediate procedures or treatment" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "If you're experiencing a life-threatening emergency, call your local emergency number instead of booking a virtual visit." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "comparison",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Online Doctor Consultation vs In-Person Doctor Visit",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "comparison" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Both online doctor consultations and in-person doctor visits play important roles in healthcare. The most appropriate option depends on your medical condition, symptoms, and whether a physical examination or emergency care is required." }),
											/* @__PURE__ */ jsx("div", {
												className: "table-scroll",
												children: /* @__PURE__ */ jsxs("table", {
													className: "compare",
													children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
														/* @__PURE__ */ jsx("th", { children: "Feature" }),
														/* @__PURE__ */ jsx("th", { children: "Online Doctor Consultation" }),
														/* @__PURE__ */ jsx("th", { children: "In-Person Doctor Visit" })
													] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Convenience"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Consult from home"
															}),
															/* @__PURE__ */ jsx("td", { children: "Requires clinic or hospital visit" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Access to Specialists"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Wider access to specialists"
															}),
															/* @__PURE__ */ jsx("td", { children: "Usually limited by location" })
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
															/* @__PURE__ */ jsx("td", { children: "May be longer" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Follow-up Care"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "More convenient"
															}),
															/* @__PURE__ */ jsx("td", { children: "Requires another visit" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Physical Examination"
															}),
															/* @__PURE__ */ jsx("td", { children: "Limited" }),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Complete examination"
															})
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Emergency Treatment"
															}),
															/* @__PURE__ */ jsx("td", { children: "Not suitable" }),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Required for emergencies"
															})
														] })
													] })]
												})
											}),
											/* @__PURE__ */ jsx("p", { children: "Both methods are valuable and often work together to provide complete healthcare." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "safety",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Is an Online Doctor Consultation Safe?",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "safety" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Yes, online consultations can be safe when conducted through trusted healthcare providers that use secure communication systems and follow appropriate privacy and medical standards." }),
											/* @__PURE__ */ jsxs("div", {
												className: "callout tip reveal",
												children: [/* @__PURE__ */ jsx("div", {
													className: "icon",
													"aria-hidden": "true"
												}), /* @__PURE__ */ jsxs("div", { children: [
													/* @__PURE__ */ jsx("h4", { children: "For a safer experience:" }),
													/* @__PURE__ */ jsxs("ul", { children: [
														/* @__PURE__ */ jsx("li", { children: "• Use a private and quiet location" }),
														/* @__PURE__ */ jsx("li", { children: "• Avoid public Wi-Fi when discussing sensitive health information" }),
														/* @__PURE__ */ jsx("li", { children: "• Use trusted telemedicine platforms" }),
														/* @__PURE__ */ jsx("li", { children: "• Verify the healthcare professional’s credentials" })
													] }),
													/* @__PURE__ */ jsx("p", { children: "Protecting patient privacy and maintaining confidentiality are essential parts of quality virtual healthcare." })
												] })]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "cost",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"How Much Does an Online Doctor Consultation Cost?",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "cost" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "The cost of an online consultation varies depending on several factors:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Doctor’s specialty" }),
												/* @__PURE__ */ jsx("li", { children: "• Country or location" }),
												/* @__PURE__ */ jsx("li", { children: "• Type of consultation" }),
												/* @__PURE__ */ jsx("li", { children: "• Duration and complexity of the medical concern" }),
												/* @__PURE__ */ jsx("li", { children: "• Healthcare provider’s pricing" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Some health insurance plans may cover online consultations depending on the provider, policy, and local regulations. Patients should confirm coverage and costs before booking an appointment." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "choose-online-doctor",
										children: [/* @__PURE__ */ jsxs("h2", { children: [
											"How to Choose the Best Online Doctor Consultation Service",
											" ",
											/* @__PURE__ */ jsx(HeadingLink, { id: "choose-online-doctor" })
										] }), /* @__PURE__ */ jsxs("div", {
											className: "myth-grid",
											children: [
												/* @__PURE__ */ jsxs("div", {
													className: "myth-card fact reveal",
													children: [/* @__PURE__ */ jsx("span", {
														className: "tag",
														children: "Qualified Doctors"
													}), /* @__PURE__ */ jsx("p", { children: "Choose a service that connects you with licensed and experienced healthcare professionals." })]
												}),
												/* @__PURE__ */ jsxs("div", {
													className: "myth-card fact reveal",
													children: [/* @__PURE__ */ jsx("span", {
														className: "tag",
														children: "Medical Specialties"
													}), /* @__PURE__ */ jsx("p", { children: "Ensure the platform offers access to the specialists you may need." })]
												}),
												/* @__PURE__ */ jsxs("div", {
													className: "myth-card fact reveal",
													children: [/* @__PURE__ */ jsx("span", {
														className: "tag",
														children: "Privacy & Security"
													}), /* @__PURE__ */ jsx("p", { children: "Check whether the provider uses secure systems to protect your medical information." })]
												}),
												/* @__PURE__ */ jsxs("div", {
													className: "myth-card fact reveal",
													children: [/* @__PURE__ */ jsx("span", {
														className: "tag",
														children: "Easy Appointments"
													}), /* @__PURE__ */ jsx("p", { children: "A good platform should make scheduling, communication, and sharing medical records simple." })]
												}),
												/* @__PURE__ */ jsxs("div", {
													className: "myth-card fact reveal",
													children: [/* @__PURE__ */ jsx("span", {
														className: "tag",
														children: "Patient Support"
													}), /* @__PURE__ */ jsx("p", { children: "Reliable customer assistance can help resolve technical or appointment-related issues." })]
												})
											]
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
												}), "Online doctor consultations allow patients to receive healthcare remotely."] }),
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
												}), "They provide convenience, faster access, and easier specialist consultations."] }),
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
												}), "Virtual care is useful for many non-emergency concerns, chronic disease follow-ups, and second opinions."] }),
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
												}), "Emergency situations and conditions requiring physical examinations need in-person medical care."] }),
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
												}), "Choosing a trusted telemedicine provider helps ensure a safe and effective healthcare experience."] })
											] })]
										})
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "why-choose-us",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Why Choose Humancare Connect for Online Doctor Consultations? ", /* @__PURE__ */ jsx(HeadingLink, { id: "why" })] }),
											/* @__PURE__ */ jsx("p", { children: "Access expert healthcare from the comfort of your home with Humancare Connect. Connect with experienced doctors and specialists, discuss your health concerns, review medical reports, and receive professional guidance without unnecessary travel." }),
											/* @__PURE__ */ jsxs("p", { children: [
												"Whether you need a routine consultation, specialist advice, or a medical second opinion, Humancare Connect helps make quality healthcare more accessible.",
												/* @__PURE__ */ jsx("br", {}),
												/* @__PURE__ */ jsx("br", {}),
												"Book your online doctor consultation today and take the next step toward convenient, patient-focused healthcare."
											] })
										]
									})
								]
							})
						]
					}),
					/* @__PURE__ */ jsxs("section", {
						className: "cta-section reveal",
						children: [
							/* @__PURE__ */ jsx("h2", { children: "Need Expert Medical Advice Without Leaving Your Home?" }),
							/* @__PURE__ */ jsx("p", { children: "Connect with experienced doctors and specialists through Humancare Connect’s online doctor consultation services. Whether you need guidance for a health concern, a specialist opinion, follow-up care, or a medical second opinion, we make expert healthcare more accessible and convenient." }),
							/* @__PURE__ */ jsx("p", { children: /* @__PURE__ */ jsxs("strong", { children: [" ", "Book your online doctor consultation today and receive trusted healthcare guidance from anywhere in the world."] }) }),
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
export { OnlineDoctorConsultation as default };
