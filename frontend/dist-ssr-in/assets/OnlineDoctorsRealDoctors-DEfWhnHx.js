import { u as SEO } from "../entry-server.js";
/* empty css                      */
import { n as telemedicine_default, t as top_telemedicine_platforms_default } from "./top-telemedicine-platforms-CnzzR7Zj.js";
import { t as telemedicine_vs_in_person_doctor_visits_default } from "./telemedicine-vs-in-person-doctor-visits-C8Wu1Sd5.js";
import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/assets/BlogImages/real-doctors.webp
var real_doctors_default = "/assets/real-doctors-CKdyf8cw.webp";
//#endregion
//#region src/pages/Blogs/OnlineDoctorsRealDoctors.jsx
var TOC_ITEMS = [
	{
		id: "definition",
		label: "Are Online Doctors Real Doctors?"
	},
	{
		id: "introduction",
		label: "Introduction"
	},
	{
		id: "licensed",
		label: "Are Online Doctors Licensed?"
	},
	{
		id: "credentials",
		label: "How Credentials Are Verified"
	},
	{
		id: "quality-of-care",
		label: "Quality of Care"
	},
	{
		id: "what-can-help",
		label: "What Online Doctors Can Help With"
	},
	{
		id: "safety",
		label: "Are Online Doctors Safe & Reliable?"
	},
	{
		id: "choose-doctor",
		label: "How to Choose a Trustworthy Doctor"
	},
	{
		id: "red-flags",
		label: "Red Flags to Avoid"
	},
	{
		id: "comparison",
		label: "Online vs In-Person Doctors"
	},
	{
		id: "myths",
		label: "Common Myths"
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
		q: "Are online doctors actual licensed doctors?",
		a: "Yes. Reputable telemedicine services work with qualified healthcare professionals who meet licensing and professional requirements applicable to their region of practice."
	},
	{
		q: "Do online doctors have the same qualifications as traditional doctors?",
		a: "The method of consultation does not change a doctor's medical education, training, or professional responsibilities. The difference is that care is delivered through digital communication."
	},
	{
		q: "Can online doctors diagnose medical conditions?",
		a: "Online doctors can assess many health concerns by reviewing symptoms, medical history, and available reports. Some conditions may require physical examinations, tests, or in-person evaluations."
	},
	{
		q: "Can online doctors prescribe medications?",
		a: "Depending on local laws, regulations, and the patient's medical situation, doctors may prescribe certain medications during online consultations where legally permitted."
	},
	{
		q: "Are online consultations safe and private?",
		a: "Yes. Trusted telemedicine platforms use secure technologies and privacy practices to help protect patient information and confidentiality."
	},
	{
		q: "Can I consult a specialist online?",
		a: "Yes. Many specialists, including cardiologists, neurologists, dermatologists, orthopedic specialists, and oncologists, may offer telemedicine consultations when appropriate."
	},
	{
		q: "How can I verify an online doctor's credentials?",
		a: "Check the information provided by the telemedicine platform regarding the doctor's qualifications, specialty, clinical experience, and professional background."
	},
	{
		q: "Are online doctors suitable for second opinions?",
		a: "Yes. Telemedicine makes it easier to obtain medical second opinions by allowing specialists to review medical records, imaging studies, and treatment plans."
	},
	{
		q: "When should I choose an in-person doctor instead?",
		a: "You should seek in-person care for emergencies, severe symptoms, conditions requiring physical examination, diagnostic procedures, or treatments that cannot be performed remotely."
	},
	{
		q: "How do I choose the best online doctor?",
		a: "Choose a healthcare professional based on qualifications, relevant experience, specialty, communication quality, privacy standards, and the reputation of the telemedicine provider."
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
function OnlineDoctorsRealDoctors() {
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
									children: "Patient Guide"
								})]
							}), /* @__PURE__ */ jsx("h1", {
								className: "article-title",
								children: "Are Online Doctors Real Doctors? Understanding Credentials & Quality of Care"
							})]
						}), /* @__PURE__ */ jsx("figure", {
							className: "hero-media",
							children: /* @__PURE__ */ jsx("img", {
								src: real_doctors_default,
								width: "1168",
								height: "586",
								alt: "Licensed doctor speaking with a patient during a secure video consultation",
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
											/* @__PURE__ */ jsxs("h2", { children: ["Quick Answer: Are Online Doctors Real Doctors?", /* @__PURE__ */ jsx(HeadingLink, { id: "definition" })] }),
											/* @__PURE__ */ jsx("p", { children: "Yes, online doctors can be real, qualified healthcare professionals. Telemedicine consultations are provided by licensed and appropriately qualified doctors and healthcare professionals who offer medical services remotely through secure digital platforms." }),
											/* @__PURE__ */ jsx("p", { children: "However, the qualifications, licensing requirements, and scope of practice depend on the country, region, and the healthcare provider. Patients should always choose reputable telemedicine services that clearly provide information about their doctors' credentials, specialties, and professional experience." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "introduction",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Introduction ", /* @__PURE__ */ jsx(HeadingLink, { id: "introduction" })] }),
											/* @__PURE__ */ jsx("p", { children: "The rise of telemedicine has changed how people access healthcare. Patients can now speak with doctors through video calls, phone consultations, and secure digital platforms without visiting a hospital or clinic." }),
											/* @__PURE__ */ jsx("p", { children: "Despite the convenience of virtual healthcare, many patients have concerns:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "Are online doctors actually licensed physicians?" }),
												/* @__PURE__ */ jsx("li", { children: "Can a doctor diagnose me without seeing me in person?" }),
												/* @__PURE__ */ jsx("li", { children: "Is the quality of online healthcare the same as a clinic visit?" }),
												/* @__PURE__ */ jsx("li", { children: "How do I know if a telemedicine doctor is qualified?" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "These questions are natural because healthcare decisions require trust and confidence." }),
											/* @__PURE__ */ jsx("p", { children: "The truth is that telemedicine does not create a different type of doctor. It changes the method of communication. A qualified doctor providing a virtual consultation is still the same medical professional who may also practice in hospitals, clinics, or private practices." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "licensed",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Are Online Doctors Licensed Healthcare Professionals?", /* @__PURE__ */ jsx(HeadingLink, { id: "licensed" })] }),
											/* @__PURE__ */ jsx("p", { children: "In reputable telemedicine services, doctors are required to meet the same professional standards expected in traditional healthcare." }),
											/* @__PURE__ */ jsx("p", { children: "They generally have:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Medical degrees and professional qualifications" }),
												/* @__PURE__ */ jsx("li", { children: "• Required training and clinical experience" }),
												/* @__PURE__ */ jsx("li", { children: "• Licensing or registration according to applicable laws and regulations" }),
												/* @__PURE__ */ jsx("li", { children: "• Expertise in specific areas of medicine" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "A virtual consultation does not reduce a doctor's education, training, or professional responsibility." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "credentials",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["How Are Online Doctor Credentials Verified?", /* @__PURE__ */ jsx(HeadingLink, { id: "credentials" })] }),
											/* @__PURE__ */ jsx("p", { children: "Trusted telemedicine providers usually have processes to confirm the qualifications of healthcare professionals working on their platforms." }),
											/* @__PURE__ */ jsx("p", { children: "This may include reviewing:" }),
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
																	children: [/* @__PURE__ */ jsx("path", {
																		d: "M12 3l8 4-8 4-8-4 8-4z",
																		stroke: "currentColor",
																		strokeWidth: "1.7",
																		strokeLinejoin: "round"
																	}), /* @__PURE__ */ jsx("path", {
																		d: "M4 11v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	})]
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "Medical Education" }),
															/* @__PURE__ */ jsx("p", { children: "Medical education and degrees earned by the healthcare professional." })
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
																		x: "4",
																		y: "4",
																		width: "16",
																		height: "16",
																		rx: "2",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	}), /* @__PURE__ */ jsx("path", {
																		d: "M8 12h8M8 16h5",
																		stroke: "currentColor",
																		strokeWidth: "1.7",
																		strokeLinecap: "round"
																	})]
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "Licenses & Registrations" }),
															/* @__PURE__ */ jsx("p", { children: "Professional licenses or registrations where applicable, according to regional regulations." })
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
															/* @__PURE__ */ jsx("h4", { children: "Clinical Experience" }),
															/* @__PURE__ */ jsx("p", { children: "Years of hands-on clinical experience treating patients." })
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
																		d: "M12 21s-7.5-4.6-9.5-9.3C.9 8 2.7 4.3 6.4 4.3c2 0 3.6 1.1 4.6 2.5 1-1.4 2.6-2.5 4.6-2.5 3.7 0 5.5 3.7 3.9 7.4C19.5 16.4 12 21 12 21z",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	})
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "Specialty Training" }),
															/* @__PURE__ */ jsx("p", { children: "Specialty training and certifications relevant to the doctor's field." })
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
															/* @__PURE__ */ jsx("h4", { children: "Professional Background" }),
															/* @__PURE__ */ jsx("p", { children: "Overall professional background and credentials of the healthcare provider." })
														]
													})
												]
											}),
											/* @__PURE__ */ jsx("p", { children: "Patients can also check available information provided by the healthcare platform about the doctor's expertise and experience." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "quality-of-care",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Do Online Doctors Provide the Same Quality of Care?", /* @__PURE__ */ jsx(HeadingLink, { id: "quality-of-care" })] }),
											/* @__PURE__ */ jsx("p", { children: "The quality of healthcare depends on factors such as the doctor's expertise, the accuracy of the medical information available, and whether telemedicine is appropriate for the medical situation." }),
											/* @__PURE__ */ jsx("p", { children: "For many non-emergency healthcare needs, online consultations can provide effective access to medical advice, follow-up care, chronic disease management, mental health support, specialist opinions, and medical second opinions." }),
											/* @__PURE__ */ jsx("p", { children: "However, telemedicine has limitations. Some conditions require:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• A physical examination" }),
												/* @__PURE__ */ jsx("li", { children: "• Laboratory testing" }),
												/* @__PURE__ */ jsx("li", { children: "• Medical imaging" }),
												/* @__PURE__ */ jsx("li", { children: "• Procedures or emergency treatment" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "In these situations, the doctor may recommend an in-person appointment or emergency care." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "what-can-help",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["What Can Online Doctors Help With?", /* @__PURE__ */ jsx(HeadingLink, { id: "what-can-help" })] }),
											/* @__PURE__ */ jsx("p", { children: "Online doctors may assist with many healthcare needs, including:" }),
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
																/* @__PURE__ */ jsx("h4", { children: "General Medical Consultations" }),
																/* @__PURE__ */ jsx("p", { children: "Patients may discuss:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Common illnesses" }),
																	/* @__PURE__ */ jsx("li", { children: "• Mild symptoms" }),
																	/* @__PURE__ */ jsx("li", { children: "• General health questions" }),
																	/* @__PURE__ */ jsx("li", { children: "• Medication concerns" })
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
																/* @__PURE__ */ jsx("h4", { children: "Chronic Disease Follow-Ups" }),
																/* @__PURE__ */ jsx("p", { children: "Virtual healthcare can support ongoing management of conditions such as:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Diabetes" }),
																	/* @__PURE__ */ jsx("li", { children: "• High blood pressure" }),
																	/* @__PURE__ */ jsx("li", { children: "• Asthma" }),
																	/* @__PURE__ */ jsx("li", { children: "• Thyroid disorders" })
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
															children: [
																/* @__PURE__ */ jsx("h4", { children: "Specialist Consultations" }),
																/* @__PURE__ */ jsx("p", { children: "Patients may connect with specialists for:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Cardiology discussions" }),
																	/* @__PURE__ */ jsx("li", { children: "• Neurology consultations" }),
																	/* @__PURE__ */ jsx("li", { children: "• Orthopedic concerns" }),
																	/* @__PURE__ */ jsx("li", { children: "• Dermatology evaluations" }),
																	/* @__PURE__ */ jsx("li", { children: "• Oncology second opinions" })
																] })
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
															children: [/* @__PURE__ */ jsx("h4", { children: "Medical Second Opinions" }), /* @__PURE__ */ jsx("p", { children: "Patients with complex diagnoses or major treatment decisions may use telemedicine to obtain additional expert opinions by sharing medical records, imaging studies, and treatment history." })]
														})]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "safety",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Are Online Doctors Safe and Reliable?", /* @__PURE__ */ jsx(HeadingLink, { id: "safety" })] }),
											/* @__PURE__ */ jsx("p", { children: "Online doctors can be safe and reliable when patients use trusted telemedicine providers." }),
											/* @__PURE__ */ jsxs("div", {
												className: "callout tip reveal",
												children: [/* @__PURE__ */ jsx("div", {
													className: "icon",
													"aria-hidden": "true"
												}), /* @__PURE__ */ jsxs("div", { children: [
													/* @__PURE__ */ jsx("h4", { children: "A reliable provider should offer:" }),
													/* @__PURE__ */ jsxs("ul", { children: [
														/* @__PURE__ */ jsx("li", { children: "• Qualified healthcare professionals" }),
														/* @__PURE__ */ jsx("li", { children: "• Secure communication technology" }),
														/* @__PURE__ */ jsx("li", { children: "• Patient privacy protections" }),
														/* @__PURE__ */ jsx("li", { children: "• Clear information about services" }),
														/* @__PURE__ */ jsx("li", { children: "• Transparent appointment processes" })
													] }),
													/* @__PURE__ */ jsx("p", { children: "Patients should avoid unverified platforms that do not provide clear information about healthcare professionals or privacy practices." })
												] })]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "choose-doctor",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["How to Choose a Trustworthy Online Doctor", /* @__PURE__ */ jsx(HeadingLink, { id: "choose-doctor" })] }),
											/* @__PURE__ */ jsx("p", { children: "Choosing the right online doctor is essential for receiving safe and reliable healthcare. Before booking a virtual appointment, consider the following factors." }),
											/* @__PURE__ */ jsxs("div", {
												className: "myth-grid",
												children: [
													/* @__PURE__ */ jsxs("div", {
														className: "myth-card fact reveal",
														children: [/* @__PURE__ */ jsx("span", {
															className: "tag",
															children: "1. Verify Qualifications & Experience"
														}), /* @__PURE__ */ jsx("p", { children: "Look for healthcare professionals whose qualifications, training, experience, and areas of expertise are clearly provided by the telemedicine platform, including medical education, years of clinical experience, specialty, and experience treating conditions similar to yours." })]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "myth-card fact reveal",
														children: [/* @__PURE__ */ jsx("span", {
															className: "tag",
															children: "2. Choose a Reputable Provider"
														}), /* @__PURE__ */ jsx("p", { children: "A trusted telemedicine provider should offer clear information about healthcare professionals, secure communication systems, transparent consultation processes, reliable patient support, and privacy protections." })]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "myth-card fact reveal",
														children: [/* @__PURE__ */ jsx("span", {
															className: "tag",
															children: "3. Match the Doctor to Your Needs"
														}), /* @__PURE__ */ jsx("p", { children: "Different medical concerns may require different specialists — a dermatologist for skin concerns, a cardiologist for heart-related discussions, an endocrinologist for hormonal conditions, or an oncologist for cancer-related second opinions." })]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "myth-card fact reveal",
														children: [/* @__PURE__ */ jsx("span", {
															className: "tag",
															children: "4. Prepare Your Medical Information"
														}), /* @__PURE__ */ jsx("p", { children: "Doctors can provide better guidance when they understand your complete health history. Keep ready previous medical reports, blood test results, imaging studies, current medications, and your questions." })]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "red-flags",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Red Flags to Avoid When Choosing an Online Doctor", /* @__PURE__ */ jsx(HeadingLink, { id: "red-flags" })] }),
											/* @__PURE__ */ jsx("p", { children: "Be cautious of healthcare services that:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Do not clearly explain doctor qualifications" }),
												/* @__PURE__ */ jsx("li", { children: "• Promise guaranteed cures or unrealistic results" }),
												/* @__PURE__ */ jsx("li", { children: "• Do not explain privacy or security practices" }),
												/* @__PURE__ */ jsx("li", { children: "• Offer consultations without understanding your medical history" }),
												/* @__PURE__ */ jsx("li", { children: "• Provide unclear pricing or hidden charges" }),
												/* @__PURE__ */ jsx("li", { children: "• Do not offer proper patient support" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "A trustworthy healthcare provider focuses on transparency, patient safety, and appropriate medical guidance." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "comparison",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Online Doctors vs In-Person Doctors", /* @__PURE__ */ jsx(HeadingLink, { id: "comparison" })] }),
											/* @__PURE__ */ jsx("div", {
												className: "table-scroll",
												children: /* @__PURE__ */ jsxs("table", {
													className: "compare",
													children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
														/* @__PURE__ */ jsx("th", { children: "Factor" }),
														/* @__PURE__ */ jsx("th", { children: "Online Doctors" }),
														/* @__PURE__ */ jsx("th", { children: "In-Person Doctors" })
													] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Medical Qualifications"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Same professional qualifications and licensing requirements according to applicable regulations"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Same professional standards"
															})
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Consultation Method"
															}),
															/* @__PURE__ */ jsx("td", { children: "Video calls, phone calls, or secure digital platforms" }),
															/* @__PURE__ */ jsx("td", { children: "Face-to-face clinic or hospital visits" })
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
																children: "Convenience"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "High, no travel required"
															}),
															/* @__PURE__ */ jsx("td", { children: "Requires travel and waiting time" })
														] }),
														/* @__PURE__ */ jsxs("tr", { children: [
															/* @__PURE__ */ jsx("th", {
																scope: "row",
																children: "Follow-Up Care"
															}),
															/* @__PURE__ */ jsx("td", {
																className: "good",
																children: "Convenient for many situations"
															}),
															/* @__PURE__ */ jsx("td", { children: "Requires another visit" })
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
														] })
													] })]
												})
											}),
											/* @__PURE__ */ jsx("p", { children: "The main difference is not the doctor's knowledge—it is the way the consultation takes place." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "myths",
										children: [/* @__PURE__ */ jsxs("h2", { children: ["Common Myths About Online Doctors", /* @__PURE__ */ jsx(HeadingLink, { id: "myths" })] }), /* @__PURE__ */ jsx("div", {
											className: "table-scroll",
											children: /* @__PURE__ */ jsxs("table", {
												className: "compare",
												children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", { children: "Myth" }), /* @__PURE__ */ jsx("th", { children: "Fact" })] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
													/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
														scope: "row",
														children: "Online doctors are not real doctors"
													}), /* @__PURE__ */ jsx("td", {
														className: "good",
														children: "Qualified online doctors have the same medical education and professional responsibilities as doctors seen in clinics, subject to applicable regulations"
													})] }),
													/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
														scope: "row",
														children: "Online healthcare is low quality"
													}), /* @__PURE__ */ jsx("td", {
														className: "good",
														children: "Telemedicine can provide effective care for many non-emergency concerns, follow-ups, specialist consultations, and second opinions"
													})] }),
													/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
														scope: "row",
														children: "Doctors cannot understand my condition online"
													}), /* @__PURE__ */ jsx("td", {
														className: "good",
														children: "Doctors can evaluate many concerns through discussion, medical history, and review of reports, although some situations require physical examinations or tests"
													})] }),
													/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
														scope: "row",
														children: "Online consultations are unsafe"
													}), /* @__PURE__ */ jsx("td", {
														className: "good",
														children: "Trusted telemedicine providers use security measures to protect patient information and confidentiality"
													})] }),
													/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
														scope: "row",
														children: "Telemedicine can replace every hospital visit"
													}), /* @__PURE__ */ jsx("td", { children: "Emergency care, procedures, and many physical examinations still require in-person treatment" })] })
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
												}), "Online doctors can be qualified healthcare professionals with the same medical training and responsibilities as traditional doctors."] }),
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
												}), "The main difference between online and in-person care is the method of communication, not the doctor's expertise."] }),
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
												}), "Telemedicine can provide effective care for many non-emergency concerns, specialist consultations, follow-up care, and medical second opinions."] }),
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
												}), "Patients should choose trusted telemedicine providers that prioritize qualified doctors, privacy, security, and transparent healthcare practices."] }),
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
												}), "Some medical conditions still require physical examinations, testing, or emergency treatment."] })
											] })]
										})
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "why-choose-us",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Connect with Qualified Healthcare Professionals Through Humancare Connect ", /* @__PURE__ */ jsx(HeadingLink, { id: "why-choose-us" })] }),
											/* @__PURE__ */ jsx("p", { children: "At Humancare Connect, we believe quality healthcare should be accessible, trustworthy, and convenient. Our telemedicine services connect patients with experienced healthcare professionals for online consultations, specialist advice, follow-up care, and medical second opinions." }),
											/* @__PURE__ */ jsxs("p", { children: [
												"Receive expert medical guidance from the comfort of your home while maintaining privacy, security, and a patient-focused healthcare experience.",
												/* @__PURE__ */ jsx("br", {}),
												/* @__PURE__ */ jsx("br", {}),
												"Book your online consultation today and connect with trusted healthcare professionals wherever you are."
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
							/* @__PURE__ */ jsx("h2", { children: "Want to Consult a Verified, Qualified Doctor Online?" }),
							/* @__PURE__ */ jsx("p", { children: "Connect with experienced, credentialed doctors and specialists through Humancare Connect's online doctor consultation services. Whether you need guidance for a health concern, a specialist opinion, follow-up care, or a medical second opinion, we make expert healthcare more accessible and convenient." }),
							/* @__PURE__ */ jsx("p", { children: /* @__PURE__ */ jsx("strong", { children: "Book your online doctor consultation today and receive trusted healthcare guidance from anywhere in the world." }) }),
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
export { OnlineDoctorsRealDoctors as default };
