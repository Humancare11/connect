import { u as SEO } from "../entry-server.js";
/* empty css                      */
import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/assets/BlogImages/telemedicine-safe.webp
var telemedicine_safe_default = "/assets/telemedicine-safe-CH7Gc2pE.webp";
//#endregion
//#region src/pages/Blogs/TelemedicineSafe.jsx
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
		id: "privacy-security",
		label: "Why Privacy and Security Matter"
	},
	{
		id: "protect-patient-info",
		label: "How Telemedicine Platforms Protect Patient Information"
	},
	{
		id: "doctor-patient-confidentiality",
		label: "Doctor-Patient Confidentiality"
	},
	{
		id: "telemedicine-security-risks",
		label: "Common Security Risks"
	},
	{
		id: "protect-privacy-telemedicine",
		label: "How Patients Can Protect Their Privacy"
	},
	{
		id: "eme-trend",
		label: "Choose a Secure Telemedicine Provider"
	},
	{
		id: "privacy-myths-facts",
		label: "Myths vs Facts"
	},
	{
		id: "telemedicine-vs-in-person-privacy",
		label: "Is Telemedicine Safer ?"
	},
	{
		id: "when-to-avoid-telemedicine",
		label: "When to Avoid Telemedicine?"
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
		q: "Is telemedicine safe to use?",
		a: "Yes. Telemedicine can be safe when you use a trusted provider that follows appropriate privacy practices and uses secure technology to protect patient information."
	},
	{
		q: "Are online doctor consultations private?",
		a: "Yes. Healthcare providers use secure communication methods and confidentiality practices to protect patient discussions and medical information."
	},
	{
		q: "Can someone access my medical records during a telemedicine appointment?",
		a: "Trusted providers restrict access to patient information through security controls, authentication procedures, and appropriate privacy practices."
	},
	{
		q: "Are telemedicine video calls recorded?",
		a: "Recording policies vary depending on the provider, patient consent requirements, and applicable laws. Patients can ask their provider about their specific practices."
	},
	{
		q: "Is it safe to share medical reports online?",
		a: "Yes, when reports are shared through secure and approved channels provided by a trusted telemedicine service."
	},
	{
		q: "How can I protect my privacy during a virtual consultation?",
		a: "Use a private location, avoid public Wi-Fi, use strong passwords, keep your devices updated, and only use official healthcare platforms."
	},
	{
		q: "Are telemedicine doctors real and qualified professionals?",
		a: "Telemedicine consultations can be provided by qualified and appropriately licensed healthcare professionals according to applicable regulations."
	},
	{
		q: "Can telemedicine replace hospital visits?",
		a: "No. Telemedicine is suitable for many non-emergency healthcare needs but cannot replace emergency treatment, surgeries, or situations requiring physical examinations."
	},
	{
		q: "What security features should a telemedicine platform have?",
		a: "Look for secure communication, protected medical records, identity verification measures, clear privacy policies, and reliable patient support."
	},
	{
		q: "Is telemedicine suitable for international patients?",
		a: "Yes. Many telemedicine services support international patients seeking specialist consultations, medical second opinions, and medical guidance, depending on applicable regulations and provider services."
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
function TelemedicineSafe() {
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
								children: "Is Telemedicine Safe? Understanding Privacy, Security & Patient Confidentiality"
							})]
						}), /* @__PURE__ */ jsx("figure", {
							className: "hero-media",
							children: /* @__PURE__ */ jsx("img", {
								src: telemedicine_safe_default,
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
											/* @__PURE__ */ jsxs("h2", { children: ["Quick Answer: Is Telemedicine Safe?", /* @__PURE__ */ jsx(HeadingLink, { id: "definition" })] }),
											/* @__PURE__ */ jsx("p", { children: "Yes, telemedicine can be a safe and secure way to receive healthcare when provided through reputable healthcare organizations using appropriate security practices and following applicable privacy and healthcare regulations." }),
											/* @__PURE__ */ jsx("p", { children: "Secure telemedicine platforms are designed to protect patient information, maintain confidentiality, and provide private communication between patients and healthcare professionals. However, patients should also take precautions such as using secure internet connections and choosing trusted providers." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "introduction",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Introduction ", /* @__PURE__ */ jsx(HeadingLink, { id: "introduction" })] }),
											/* @__PURE__ */ jsx("p", { children: "The ability to consult a doctor from home has transformed healthcare, making medical advice more convenient and accessible. However, many patients hesitate to use virtual healthcare because they are concerned about the safety of sharing personal medical information online." }),
											/* @__PURE__ */ jsx("p", { children: "Questions such as “Is my medical data protected?” and “Can someone access my online consultation?” are common and understandable." }),
											/* @__PURE__ */ jsx("p", { children: "Healthcare information is among the most sensitive types of personal information. Therefore, privacy, security, and confidentiality are essential components of every telemedicine service" }),
											/* @__PURE__ */ jsx("p", { children: "Modern telemedicine platforms use various security measures to protect patient information, but understanding how these protections work helps patients make informed decisions when choosing a telemedicine provider." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "privacy-security",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Why Privacy and Security Matter in Telemedicine",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "privacy-security" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "During a telemedicine appointment, patients may share sensitive health information with healthcare professionals. Protecting this information is essential to maintain patient privacy and confidentiality." }),
											/* @__PURE__ */ jsx("p", { children: "Patients may share:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Personal details" }),
												/* @__PURE__ */ jsx("li", { children: "• Medical history" }),
												/* @__PURE__ */ jsx("li", { children: "• Current symptoms" }),
												/* @__PURE__ */ jsx("li", { children: "• Prescriptions" }),
												/* @__PURE__ */ jsx("li", { children: "• Blood reports" }),
												/* @__PURE__ */ jsx("li", { children: "• Imaging reports such as X-rays, CT scans, or MRI scans" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Healthcare records contain sensitive personal information. A trusted telemedicine provider should use secure systems and follow applicable healthcare privacy requirements to help protect patient confidentiality and medical information." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "protect-patient-info",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"How Telemedicine Platforms Protect Patient Information",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "protect-patient-info" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Modern telemedicine platforms use multiple layers of security to protect patient data." }),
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
																		d: "M12 3l8 4v5c0 5-3.4 8.8-8 10-4.6-1.2-8-5-8-10V7l8-4z",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	}), /* @__PURE__ */ jsx("path", {
																		d: "M9.5 12l2 2 3-4",
																		stroke: "currentColor",
																		strokeWidth: "1.7",
																		strokeLinecap: "round",
																		strokeLinejoin: "round"
																	})]
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "Secure Communication Technology" }),
															/* @__PURE__ */ jsx("p", { children: "Virtual consultations usually take place through secure platforms designed to protect conversations and medical information from unauthorized access. Patients should avoid sharing sensitive health information through unsecured channels or unknown websites." })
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
																		y: "10",
																		width: "16",
																		height: "10",
																		rx: "2",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	}), /* @__PURE__ */ jsx("path", {
																		d: "M8 10V7a4 4 0 018 0v3",
																		stroke: "currentColor",
																		strokeWidth: "1.7",
																		strokeLinecap: "round"
																	})]
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "Access Controls and User Authentication" }),
															/* @__PURE__ */ jsx("p", { children: "Reliable telemedicine systems use secure login methods and identity verification to help ensure only authorized individuals can access patient information and medical records." })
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
																	children: [
																		/* @__PURE__ */ jsx("path", {
																			d: "M6 3h9l3 3v15H6z",
																			stroke: "currentColor",
																			strokeWidth: "1.7"
																		}),
																		/* @__PURE__ */ jsx("path", {
																			d: "M15 3v3h3",
																			stroke: "currentColor",
																			strokeWidth: "1.7"
																		}),
																		/* @__PURE__ */ jsx("path", {
																			d: "M9 11h6M9 15h6",
																			stroke: "currentColor",
																			strokeWidth: "1.7",
																			strokeLinecap: "round"
																		})
																	]
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "Secure Storage of Medical Records" }),
															/* @__PURE__ */ jsx("p", { children: "Healthcare providers often use secure digital systems to store medical documents, consultation records, and health reports while limiting unauthorized access and maintaining patient confidentiality." })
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
																		d: "M8 12l2.5 2.5L16 9",
																		stroke: "currentColor",
																		strokeWidth: "1.7",
																		strokeLinecap: "round",
																		strokeLinejoin: "round"
																	})]
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "Healthcare Privacy Standards and Regulations" }),
															/* @__PURE__ */ jsx("p", { children: "Telemedicine providers may follow applicable healthcare privacy and data protection requirements depending on the regions where they operate, helping protect how patient information is collected, stored, used, and shared." })
														]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "doctor-patient-confidentiality",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Doctor-Patient Confidentiality in Telemedicine",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "doctor-patient-confidentiality" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Patient confidentiality is a fundamental part of healthcare, whether a consultation takes place in person or through a telemedicine platform. Healthcare professionals are generally expected to protect patient information and maintain confidentiality in accordance with applicable laws, regulations, and professional standards." }),
											/* @__PURE__ */ jsx("p", { children: "Medical information should only be shared in appropriate circumstances as permitted by applicable legal and professional requirements. This helps safeguard patient privacy while supporting safe and effective healthcare." }),
											/* @__PURE__ */ jsx("p", { children: "Patients should feel comfortable discussing their symptoms, medical history, medications, and health concerns honestly. Providing accurate and complete information helps healthcare professionals better understand the patient's condition and provide appropriate medical guidance." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "telemedicine-security-risks",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Common Telemedicine Security Risks",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "telemedicine-security-risks" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine platforms are generally designed with security measures to protect patient information. However, like any digital service, no system is completely free from risk. Understanding common security risks can help patients take simple steps to protect their personal health information." }),
											/* @__PURE__ */ jsx("p", { children: "Potential concerns may include:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Using unsecured public Wi-Fi networks" }),
												/* @__PURE__ */ jsx("li", { children: "• Weak passwords or poor account security" }),
												/* @__PURE__ */ jsx("li", { children: "• Sharing medical information through unofficial channels" }),
												/* @__PURE__ */ jsx("li", { children: "• Unauthorized access due to compromised devices" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "By using trusted telemedicine platforms, securing personal devices, and following good online safety practices, patients can help reduce these risks and better protect their healthcare information." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "protect-privacy-telemedicine",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"How Patients Can Protect Their Privacy During a Telemedicine Appointment",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "protect-privacy-telemedicine" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine providers play an important role in protecting patient information, but patients can also take simple steps to improve their own digital safety and privacy during virtual consultations." }),
											/* @__PURE__ */ jsx("p", { children: "Follow these best practices:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Use a private and quiet location for your consultation" }),
												/* @__PURE__ */ jsx("li", { children: "• Avoid using public Wi-Fi when discussing sensitive medical information" }),
												/* @__PURE__ */ jsx("li", { children: "• Use strong and unique passwords for healthcare accounts" }),
												/* @__PURE__ */ jsx("li", { children: "• Keep your phone, computer, or tablet updated" }),
												/* @__PURE__ */ jsx("li", { children: "• Log out of healthcare platforms after using shared devices" }),
												/* @__PURE__ */ jsx("li", { children: "• Share medical records only through approved and secure channels" }),
												/* @__PURE__ */ jsx("li", { children: "• Verify that you are using the official website or application of your telemedicine provider" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "These simple precautions can help reduce privacy risks and create a safer, more secure virtual healthcare experience." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "eme-trend",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["How to Choose a Secure Telemedicine Provider", /* @__PURE__ */ jsx(HeadingLink, { id: "how-it-works" })] }),
											/* @__PURE__ */ jsx("p", { children: "Not all online healthcare platforms offer the same level of privacy and security. Before booking an appointment, consider the following factors." }),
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
																/* @__PURE__ */ jsx("h4", { children: "Secure Communication Platform" }),
																/* @__PURE__ */ jsx("p", { children: "Choose a telemedicine provider that uses secure communication systems designed to protect virtual consultations and patient information." }),
																/* @__PURE__ */ jsx("p", { children: "Look for features such as:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Secure video consultations" }),
																	/* @__PURE__ */ jsx("li", { children: "• Protected messaging systems" }),
																	/* @__PURE__ */ jsx("li", { children: "• Secure sharing of medical information" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "Secure communication helps reduce the risk of unauthorized access to sensitive healthcare information." })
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
																/* @__PURE__ */ jsx("h4", { children: "Clear Privacy Policies" }),
																/* @__PURE__ */ jsx("p", { children: "A trustworthy telemedicine provider should clearly explain how patient information is collected, stored, used, and protected." }),
																/* @__PURE__ */ jsx("p", { children: "Review information about:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Data collection practices" }),
																	/* @__PURE__ */ jsx("li", { children: "• Storage and protection of medical records" }),
																	/* @__PURE__ */ jsx("li", { children: "• Patient privacy policies" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "Transparent privacy practices help patients understand how their healthcare information is managed." })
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
																/* @__PURE__ */ jsx("h4", { children: "Qualified Healthcare Professionals" }),
																/* @__PURE__ */ jsx("p", { children: "Choose providers that work with qualified and appropriately licensed healthcare professionals according to applicable regulations." }),
																/* @__PURE__ */ jsx("p", { children: "Consider:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Professional qualifications" }),
																	/* @__PURE__ */ jsx("li", { children: "• Clinical experience" }),
																	/* @__PURE__ */ jsx("li", { children: "• Areas of medical specialization" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "Qualified healthcare professionals are essential for safe and reliable virtual healthcare." })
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
																/* @__PURE__ */ jsx("h4", { children: "Secure Medical Record Handling" }),
																/* @__PURE__ */ jsx("p", { children: "A reliable telemedicine platform should provide secure methods for uploading, storing, and accessing medical documents." }),
																/* @__PURE__ */ jsx("p", { children: "Look for:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Secure document uploads" }),
																	/* @__PURE__ */ jsx("li", { children: "• Protected medical record storage" }),
																	/* @__PURE__ */ jsx("li", { children: "• Controlled access to patient information" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "Proper record management helps maintain patient confidentiality and supports continuity of care." })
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
																/* @__PURE__ */ jsx("h4", { children: "Reliable Patient Support" }),
																/* @__PURE__ */ jsx("p", { children: "Good customer support helps patients use the platform confidently and resolve issues quickly when needed." }),
																/* @__PURE__ */ jsx("p", { children: "Reliable support should assist with:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Technical issues" }),
																	/* @__PURE__ */ jsx("li", { children: "• Appointment scheduling" }),
																	/* @__PURE__ */ jsx("li", { children: "• Platform guidance" }),
																	/* @__PURE__ */ jsx("li", { children: "• General service-related questions" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "Responsive patient support contributes to a smoother, safer, and more reliable telemedicine experience." })
															]
														})]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "privacy-myths-facts",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Telemedicine Privacy Myths vs Facts",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "privacy-myths-facts" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "There are many misconceptions about privacy and security in telemedicine. Understanding the facts can help patients make informed decisions when choosing virtual healthcare services." }),
											/* @__PURE__ */ jsx("div", {
												className: "table-scroll",
												children: /* @__PURE__ */ jsxs("table", {
													className: "compare",
													children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", { children: "Myth" }), /* @__PURE__ */ jsx("th", { children: "Fact" })] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Online doctor consultations are not private"
														}), /* @__PURE__ */ jsx("td", { children: "Trusted telemedicine platforms use security measures designed to protect patient confidentiality." })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Anyone can access my medical records"
														}), /* @__PURE__ */ jsx("td", { children: "Access to health information is typically restricted to authorized individuals according to applicable policies and regulations." })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Telemedicine is less professional than in-person care"
														}), /* @__PURE__ */ jsx("td", { children: "Virtual healthcare follows professional standards and can be appropriate for many non-emergency healthcare needs." })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Video consultations are always recorded"
														}), /* @__PURE__ */ jsx("td", { children: "Recording practices depend on the provider, patient consent requirements, and applicable laws." })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Telemedicine is only for minor illnesses"
														}), /* @__PURE__ */ jsx("td", { children: "It can also support specialist consultations, chronic disease management, and medical second opinions when appropriate." })] })
													] })]
												})
											}),
											/* @__PURE__ */ jsx("p", { children: "Choosing a trusted telemedicine provider and understanding how your information is protected can help you use virtual healthcare with greater confidence." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "telemedicine-vs-in-person-privacy",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Is Telemedicine Safer Than In-Person Healthcare?",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "telemedicine-vs-in-person-privacy" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Both telemedicine and traditional healthcare have important responsibilities when it comes to protecting patient privacy and maintaining confidentiality. The safety of either approach depends on the healthcare provider's practices, the technology used, and patient awareness." }),
											/* @__PURE__ */ jsx("p", { children: "In a physical clinic or hospital, healthcare providers protect medical records and maintain patient confidentiality through established healthcare procedures. Similarly, trusted telemedicine providers use digital security measures to help protect virtual consultations, medical records, and other patient information." }),
											/* @__PURE__ */ jsx("p", { children: "Choosing a reputable healthcare provider, using secure technology, and following good privacy practices can help create a safe healthcare experience, whether your consultation takes place online or in person." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "when-to-avoid-telemedicine",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"When Should You Avoid Telemedicine?",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "when-to-avoid-telemedicine" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine can be a safe and effective option for many non-emergency healthcare needs, but it is not appropriate for every medical situation. Some conditions require immediate in-person evaluation, physical examination, diagnostic testing, or emergency treatment." }),
											/* @__PURE__ */ jsx("p", { children: "Seek immediate in-person medical care if you experience:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Severe chest pain" }),
												/* @__PURE__ */ jsx("li", { children: "• Difficulty breathing" }),
												/* @__PURE__ */ jsx("li", { children: "• Symptoms of stroke, such as sudden weakness or difficulty speaking" }),
												/* @__PURE__ */ jsx("li", { children: "• Severe bleeding" }),
												/* @__PURE__ */ jsx("li", { children: "• Loss of consciousness" }),
												/* @__PURE__ */ jsx("li", { children: "• Major injuries or accidents" }),
												/* @__PURE__ */ jsx("li", { children: "• Severe allergic reactions" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Certain medical conditions may also require a physical examination, diagnostic testing, imaging studies, or procedures that cannot be performed remotely. A healthcare professional can help determine whether an in-person visit is necessary based on your symptoms and medical needs." })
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
												}), "Telemedicine can provide a safe and secure way to access healthcare when using trusted providers"] }),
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
												}), "Patient privacy and confidentiality remain essential in virtual healthcare."] }),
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
												}), "Secure technology, proper data protection practices, and patient awareness help improve telemedicine safety."] }),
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
												}), "Patients should choose providers with strong privacy policies, secure systems, and qualified healthcare professionals"] }),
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
												}), "Emergency situations and conditions requiring physical examinations still require in-person medical care."] })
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
							/* @__PURE__ */ jsx("h2", { children: " Your Privacy Matters at Humancare Connect" }),
							/* @__PURE__ */ jsx("p", { children: "At Humancare Connect, we understand that trust is essential in healthcare. Our telemedicine services are designed to provide a convenient and secure way for patients to connect with experienced healthcare professionals while maintaining respect for patient privacy and confidentiality." }),
							/* @__PURE__ */ jsx("p", { children: "Whether you need an online consultation, specialist guidance, or a medical second opinion, we aim to make quality healthcare accessible with a patient-focused approach." }),
							/* @__PURE__ */ jsx("p", { children: /* @__PURE__ */ jsx("strong", { children: "Book your secure online consultation with Humancare Connect today and receive expert healthcare guidance from wherever you are." }) }),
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
export { TelemedicineSafe as default };
