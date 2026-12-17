import { u as SEO } from "../entry-server.js";
/* empty css                      */
import { n as telemedicine_default, t as top_telemedicine_platforms_default } from "./top-telemedicine-platforms-CnzzR7Zj.js";
import { t as telemedicine_vs_in_person_doctor_visits_default } from "./telemedicine-vs-in-person-doctor-visits-C8Wu1Sd5.js";
import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/assets/BlogImages/telemedicine-appointment.webp
var telemedicine_appointment_default = "/assets/telemedicine-appointment-D2W8niSb.webp";
//#endregion
//#region src/pages/Blogs/HowTelemedicineAppointmentWork.jsx
var TOC_ITEMS = [
	{
		id: "definition",
		label: "Quick Answer "
	},
	{
		id: "introduction",
		label: "Introduction"
	},
	{
		id: "before-your-appointment",
		label: "Before Telemedicine Appointment"
	},
	{
		id: "common-situations",
		label: "Where Telemedicine Appointments Are Helpful"
	},
	{
		id: "benefits",
		label: "Benefits of Telemedicine Appointments"
	},
	{
		id: "who-should-consider",
		label: " Who Should Consider an Appointment?"
	},
	{
		id: "not-appropriate",
		label: "When it is Not Appropriate?"
	},
	{
		id: "emergency-care",
		label: "Emergency Situations"
	},
	{
		id: "privacy-safety",
		label: "Safety and Privacy"
	},
	{
		id: "costs",
		label: "Telemedicine Appointment Costs"
	},
	{
		id: "myths-vs-facts",
		label: "Myths vs Facts"
	},
	{
		id: "future",
		label: "Future of Telemedicine"
	},
	{
		id: "why-humancare-connect",
		label: "Why Choose Us"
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
		q: "What is a telemedicine appointment?",
		a: "A telemedicine appointment is a virtual healthcare consultation where patients communicate with doctors or healthcare professionals using video calls, phone calls, or secure digital platforms. It allows patients to receive medical guidance without visiting a clinic or hospital physically."
	},
	{
		q: "How long does a telemedicine appointment usually take?",
		a: "The duration of a telemedicine appointment depends on the healthcare concern, the complexity of the case, and the healthcare provider. Many virtual consultations may last anywhere from a few minutes to longer discussions for complex medical issues or specialist opinions."
	},
	{
		q: "What should I do before my first telemedicine appointment?",
		a: "Before your appointment, write down your symptoms and health concerns, prepare a list of questions for the doctor, keep your medications available, collect previous medical records, reports, and imaging studies, test your internet connection, camera, and microphone, and choose a quiet and private place for the consultation. Good preparation helps make the appointment more productive."
	},
	{
		q: "What happens during a telemedicine appointment?",
		a: "During a telemedicine appointment, the doctor reviews your symptoms, medical history, medications, and available reports. The healthcare professional may ask detailed questions, discuss possible causes of your concerns, recommend further testing if needed, and provide treatment guidance or next steps."
	},
	{
		q: "Can a doctor diagnose a medical condition during an online appointment?",
		a: "In many situations, healthcare professionals can assess symptoms and review medical information during a virtual consultation. However, some conditions require physical examinations, laboratory tests, imaging studies, or additional procedures before a diagnosis can be confirmed."
	},
	{
		q: "Can doctors prescribe medication through telemedicine?",
		a: "Depending on local laws, regulations, and the patient's clinical situation, healthcare professionals may prescribe certain medications during telemedicine appointments where legally allowed."
	},
	{
		q: "Are telemedicine appointments private and secure?",
		a: "Yes, telemedicine appointments can be private and secure when provided through trusted healthcare platforms that use appropriate security measures and follow applicable healthcare privacy requirements. Patients should also protect their privacy by using secure internet connections and attending consultations from a private environment."
	},
	{
		q: "What technology do I need for a telemedicine visit?",
		a: "Most telemedicine appointments require a smartphone, tablet, laptop, or desktop computer, a working camera and microphone for video consultations, a stable internet connection, and access to the telemedicine platform or application."
	},
	{
		q: "Can I use telemedicine for specialist consultations?",
		a: "Yes. Many specialists provide telemedicine consultations, including specialists in cardiology, oncology, neurology, orthopedics, dermatology, and other fields where virtual care is appropriate."
	},
	{
		q: "Can I get a second opinion through telemedicine?",
		a: "Yes. Telemedicine allows patients to connect with specialists, share diagnostic reports, discuss treatment plans, and receive expert second opinions without unnecessary travel. This can be especially helpful for complex conditions, major surgeries, or cancer treatment decisions."
	},
	{
		q: "Are telemedicine appointments suitable for elderly patients?",
		a: "Yes. Telemedicine can be very beneficial for elderly patients because it reduces travel, minimizes physical strain, and makes regular follow-up appointments more convenient. Family members or caregivers can also assist older adults during virtual consultations when needed."
	},
	{
		q: "Can international patients book telemedicine appointments?",
		a: "Yes. International patients can use telemedicine to discuss health concerns, review medical reports, obtain specialist opinions, and understand possible treatment options. Service availability depends on local regulations and healthcare provider capabilities."
	},
	{
		q: "How much does an online doctor appointment cost?",
		a: "The cost varies based on the doctor's specialty, the country or region, the complexity of the consultation, and the healthcare provider's pricing. Some insurance plans may cover telemedicine services depending on applicable policies and regulations."
	},
	{
		q: "What conditions can be treated during a telemedicine appointment?",
		a: "Many non-emergency conditions can be addressed through telemedicine, including common illnesses, skin concerns, mental health consultations, chronic disease follow-ups, medication discussions, specialist consultations, and medical second opinions. However, some conditions require in-person examinations or emergency care."
	},
	{
		q: "What are the advantages of a telemedicine appointment?",
		a: "The main benefits include convenience, reduced travel time, faster access to healthcare professionals, easier specialist access, better follow-up care, and improved access for international and rural patients."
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
function HowTelemedicineAppointmentWork() {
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
								children: "How Does a Telemedicine Appointment Work? A Complete Step-by-Step Guide"
							})]
						}), /* @__PURE__ */ jsx("figure", {
							className: "hero-media",
							children: /* @__PURE__ */ jsx("img", {
								src: telemedicine_appointment_default,
								width: "1168",
								height: "586",
								alt: "Process of Telemedicine Appointment Working",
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
											/* @__PURE__ */ jsxs("h2", { children: ["Quick Answer: How Does a Telemedicine Appointment Work?", /* @__PURE__ */ jsx(HeadingLink, { id: "definition" })] }),
											/* @__PURE__ */ jsx("p", { children: "A telemedicine appointment is a virtual healthcare visit where patients communicate with doctors through video calls, phone calls, or secure digital platforms. The process usually includes scheduling an appointment, sharing medical information, connecting with the healthcare professional remotely, discussing symptoms and medical history, receiving medical guidance, and arranging follow-up care if needed." }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine appointments make healthcare more convenient by reducing the need for travel while allowing patients to receive professional medical advice from their home or any private location with an internet connection." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "introduction",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Introduction ", /* @__PURE__ */ jsx(HeadingLink, { id: "introduction" })] }),
											/* @__PURE__ */ jsx("p", { children: "Visiting a doctor traditionally involved traveling to a clinic, waiting for your appointment, and having an in-person consultation. While face-to-face medical care remains essential in many situations, digital technology has created a more convenient way to access healthcare — telemedicine appointments." }),
											/* @__PURE__ */ jsx("p", { children: "Today, patients can speak with doctors, specialists, and healthcare professionals through secure online platforms without leaving their homes. This is particularly helpful for people with busy schedules, elderly patients, individuals living far from specialists, and international patients seeking expert medical opinions." }),
											/* @__PURE__ */ jsx("p", { children: "However, many people who have never used virtual healthcare often ask:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "What happens during an online doctor appointment?" }),
												/* @__PURE__ */ jsx("li", { children: "How should I prepare for a telemedicine visit?" }),
												/* @__PURE__ */ jsx("li", { children: "What technology do I need?" }),
												/* @__PURE__ */ jsx("li", { children: "Will the doctor be able to understand my health concerns remotely?" }),
												/* @__PURE__ */ jsx("li", { children: "Is a virtual appointment private and secure?" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Understanding the telemedicine process can help patients feel more comfortable and prepared before their first virtual consultation." }),
											/* @__PURE__ */ jsx("p", { children: "This complete guide explains every stage of a telemedicine appointment, from booking the consultation to receiving follow-up care." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "before-your-appointment",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Before Your Telemedicine Appointment: Getting Started",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "before-your-appointment" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "A successful virtual healthcare visit begins before you speak with a doctor. Proper preparation helps healthcare professionals better understand your condition and provide appropriate medical guidance." }),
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
																/* @__PURE__ */ jsx("h4", { children: "Choose the Right Telemedicine Provider" }),
																/* @__PURE__ */ jsx("p", { children: "Start by selecting a trusted telemedicine provider that offers the healthcare services you need. A reliable platform should make the consultation process simple while maintaining high standards of patient care." }),
																/* @__PURE__ */ jsx("p", { children: "When comparing providers, consider:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Qualified healthcare professionals" }),
																	/* @__PURE__ */ jsx("li", { children: "• Availability of specialists" }),
																	/* @__PURE__ */ jsx("li", { children: "• Patient support services" }),
																	/* @__PURE__ */ jsx("li", { children: "• Privacy and data security practices" }),
																	/* @__PURE__ */ jsx("li", { children: "• Easy appointment scheduling" }),
																	/* @__PURE__ */ jsx("li", { children: "• Transparent consultation fees" })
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
																/* @__PURE__ */ jsx("h4", { children: "Schedule Your Online Doctor Appointment" }),
																/* @__PURE__ */ jsx("p", { children: "After choosing a provider, book your appointment through the available platform. Most providers allow scheduling through a website, mobile app, patient portal, or customer support." }),
																/* @__PURE__ */ jsx("p", { children: "You may be asked to provide:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Your name and contact information" }),
																	/* @__PURE__ */ jsx("li", { children: "• Basic medical history" }),
																	/* @__PURE__ */ jsx("li", { children: "• Reason for the consultation" }),
																	/* @__PURE__ */ jsx("li", { children: "• Preferred doctor or specialty" }),
																	/* @__PURE__ */ jsx("li", { children: "• Preferred appointment date and time" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "Selecting the appropriate healthcare professional helps ensure you receive guidance suited to your medical needs." })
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
																/* @__PURE__ */ jsx("h4", { children: "Prepare Your Medical Information" }),
																/* @__PURE__ */ jsx("p", { children: "Before your appointment, gather important medical documents so your healthcare professional can better understand your health history and current condition." }),
																/* @__PURE__ */ jsx("p", { children: "Prepare the following if available:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Previous medical records" }),
																	/* @__PURE__ */ jsx("li", { children: "• Blood test results" }),
																	/* @__PURE__ */ jsx("li", { children: "• X-rays, CT scans, or MRI reports" }),
																	/* @__PURE__ */ jsx("li", { children: "• Current medications" }),
																	/* @__PURE__ */ jsx("li", { children: "• Allergy information" }),
																	/* @__PURE__ */ jsx("li", { children: "• Previous treatments or surgeries" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "Complete medical records are especially valuable when seeking specialist consultations or medical second opinions." })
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
																/* @__PURE__ */ jsx("h4", { children: "Prepare Your Technology and Environment" }),
																/* @__PURE__ */ jsx("p", { children: "A successful telemedicine visit depends on having the right technology and a comfortable environment before your consultation begins." }),
																/* @__PURE__ */ jsx("p", { children: "Before your appointment:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Use a smartphone, tablet, laptop, or desktop computer" }),
																	/* @__PURE__ */ jsx("li", { children: "• Ensure your camera and microphone work properly" }),
																	/* @__PURE__ */ jsx("li", { children: "• Test your internet connection" }),
																	/* @__PURE__ */ jsx("li", { children: "• Charge your device or keep it connected to power" }),
																	/* @__PURE__ */ jsx("li", { children: "• Choose a quiet, private location" }),
																	/* @__PURE__ */ jsx("li", { children: "• Ensure good lighting for video consultations" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "Proper preparation helps create a smoother consultation and improves communication with your healthcare professional." })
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
																/* @__PURE__ */ jsx("h4", { children: "Connect With Your Doctor Online" }),
																/* @__PURE__ */ jsx("p", { children: "At your scheduled appointment time, join the telemedicine platform using your preferred device. Depending on the provider, consultations may be conducted through different communication methods." }),
																/* @__PURE__ */ jsx("p", { children: "Common consultation options include:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Video consultations for face-to-face interaction" }),
																	/* @__PURE__ */ jsx("li", { children: "• Telephone consultations for suitable follow-up care" }),
																	/* @__PURE__ */ jsx("li", { children: "• Secure messaging for non-emergency communication" }),
																	/* @__PURE__ */ jsx("li", { children: "• Medical report and document sharing" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "During the consultation, your healthcare professional will discuss your symptoms, review your medical information, answer your questions, and recommend the appropriate next steps based on your individual healthcare needs." })
															]
														})]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "t-step reveal",
														children: [/* @__PURE__ */ jsx("div", {
															className: "t-num",
															children: "6"
														}), /* @__PURE__ */ jsxs("div", {
															className: "t-body",
															children: [
																/* @__PURE__ */ jsx("h4", { children: "Discuss Your Symptoms and Medical History" }),
																/* @__PURE__ */ jsx("p", { children: "During your consultation, your healthcare professional will ask detailed questions to better understand your condition and provide appropriate medical guidance." }),
																/* @__PURE__ */ jsx("p", { children: "You may be asked about:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• When your symptoms started" }),
																	/* @__PURE__ */ jsx("li", { children: "• How severe your symptoms are" }),
																	/* @__PURE__ */ jsx("li", { children: "• What makes your symptoms better or worse" }),
																	/* @__PURE__ */ jsx("li", { children: "• Previous medical conditions" }),
																	/* @__PURE__ */ jsx("li", { children: "• Current medications" }),
																	/* @__PURE__ */ jsx("li", { children: "• Allergies" }),
																	/* @__PURE__ */ jsx("li", { children: "• Family medical history" }),
																	/* @__PURE__ */ jsx("li", { children: "• Previous treatments or surgeries" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "Providing complete and accurate information helps your healthcare professional understand your health concerns and recommend appropriate next steps." })
															]
														})]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "t-step reveal",
														children: [/* @__PURE__ */ jsx("div", {
															className: "t-num",
															children: "7"
														}), /* @__PURE__ */ jsxs("div", {
															className: "t-body",
															children: [
																/* @__PURE__ */ jsx("h4", { children: "Share Medical Reports and Diagnostic Results" }),
																/* @__PURE__ */ jsx("p", { children: "Most telemedicine platforms allow patients to securely upload medical documents before or during the consultation, giving doctors important information for evaluation." }),
																/* @__PURE__ */ jsx("p", { children: "Documents may include:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Blood test reports" }),
																	/* @__PURE__ */ jsx("li", { children: "• X-rays" }),
																	/* @__PURE__ */ jsx("li", { children: "• MRI scans" }),
																	/* @__PURE__ */ jsx("li", { children: "• CT scan reports" }),
																	/* @__PURE__ */ jsx("li", { children: "• Pathology reports" }),
																	/* @__PURE__ */ jsx("li", { children: "• Previous prescriptions" }),
																	/* @__PURE__ */ jsx("li", { children: "• Hospital discharge summaries" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "Sharing complete medical records is especially valuable for specialist consultations and medical second opinions." })
															]
														})]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "t-step reveal",
														children: [/* @__PURE__ */ jsx("div", {
															className: "t-num",
															children: "8"
														}), /* @__PURE__ */ jsxs("div", {
															className: "t-body",
															children: [
																/* @__PURE__ */ jsx("h4", { children: "Receive Doctor Evaluation and Medical Guidance" }),
																/* @__PURE__ */ jsx("p", { children: "After reviewing your symptoms, medical history, and available reports, your healthcare professional will explain their assessment and discuss the most appropriate recommendations." }),
																/* @__PURE__ */ jsx("p", { children: "You may receive:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Possible causes of your symptoms" }),
																	/* @__PURE__ */ jsx("li", { children: "• Guidance for managing your condition" }),
																	/* @__PURE__ */ jsx("li", { children: "• Lifestyle recommendations where appropriate" }),
																	/* @__PURE__ */ jsx("li", { children: "• Advice on additional tests if needed" }),
																	/* @__PURE__ */ jsx("li", { children: "• Recommendations for in-person care when necessary" }),
																	/* @__PURE__ */ jsx("li", { children: "• Prescriptions where permitted by applicable laws" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "Some conditions require physical examinations, laboratory tests, imaging, or medical procedures, and your doctor may recommend an in-person visit when additional evaluation is necessary." })
															]
														})]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "t-step reveal",
														children: [/* @__PURE__ */ jsx("div", {
															className: "t-num",
															children: "9"
														}), /* @__PURE__ */ jsxs("div", {
															className: "t-body",
															children: [
																/* @__PURE__ */ jsx("h4", { children: "Review Your Treatment Plan and Next Steps" }),
																/* @__PURE__ */ jsx("p", { children: "Before your consultation ends, your healthcare professional will explain the next stage of your care and answer any questions you may have." }),
																/* @__PURE__ */ jsx("p", { children: "Your treatment plan may include:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Treatment recommendations" }),
																	/* @__PURE__ */ jsx("li", { children: "• Lifestyle and self-care guidance" }),
																	/* @__PURE__ */ jsx("li", { children: "• Recommended diagnostic tests" }),
																	/* @__PURE__ */ jsx("li", { children: "• Follow-up appointments" }),
																	/* @__PURE__ */ jsx("li", { children: "• Referrals to specialists when appropriate" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "Understanding your treatment plan helps you confidently manage your health after the consultation." })
															]
														})]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "t-step reveal",
														children: [/* @__PURE__ */ jsx("div", {
															className: "t-num",
															children: "10"
														}), /* @__PURE__ */ jsxs("div", {
															className: "t-body",
															children: [
																/* @__PURE__ */ jsx("h4", { children: "Attend Follow-Up Telemedicine Appointments" }),
																/* @__PURE__ */ jsx("p", { children: "Healthcare often requires ongoing communication. Follow-up virtual appointments help healthcare professionals monitor your progress and make adjustments when needed." }),
																/* @__PURE__ */ jsx("p", { children: "Follow-up visits can help you:" }),
																/* @__PURE__ */ jsxs("ul", { children: [
																	/* @__PURE__ */ jsx("li", { children: "• Monitor recovery" }),
																	/* @__PURE__ */ jsx("li", { children: "• Discuss changes in symptoms" }),
																	/* @__PURE__ */ jsx("li", { children: "• Review test results" }),
																	/* @__PURE__ */ jsx("li", { children: "• Adjust treatment plans" }),
																	/* @__PURE__ */ jsx("li", { children: "• Manage long-term medical conditions" })
																] }),
																/* @__PURE__ */ jsx("p", { children: "Regular follow-up appointments support continuity of care while reducing unnecessary travel and making healthcare more convenient." })
															]
														})]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "common-situations",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Common Situations Where Telemedicine Appointments Are Helpful ", /* @__PURE__ */ jsx(HeadingLink, { id: "common-situations" })] }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine can be a convenient option for many non-emergency healthcare needs, allowing patients to receive timely medical guidance without unnecessary travel." }),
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
															/* @__PURE__ */ jsx("h4", { children: "General Health Concerns" }),
															/* @__PURE__ */ jsx("p", { children: "Telemedicine is suitable for discussing many common non-emergency medical concerns, including:" }),
															/* @__PURE__ */ jsxs("ul", { children: [
																/* @__PURE__ */ jsx("li", { children: "• Cold or flu symptoms" }),
																/* @__PURE__ */ jsx("li", { children: "• Allergies" }),
																/* @__PURE__ */ jsx("li", { children: "• Minor infections" }),
																/* @__PURE__ */ jsx("li", { children: "• Digestive concerns" }),
																/* @__PURE__ */ jsx("li", { children: "• Headaches" })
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
															/* @__PURE__ */ jsx("h4", { children: "Chronic Disease Follow-Ups" }),
															/* @__PURE__ */ jsx("p", { children: "Virtual appointments can support ongoing monitoring and management of long-term health conditions such as:" }),
															/* @__PURE__ */ jsxs("ul", { children: [
																/* @__PURE__ */ jsx("li", { children: "• Diabetes" }),
																/* @__PURE__ */ jsx("li", { children: "• High blood pressure" }),
																/* @__PURE__ */ jsx("li", { children: "• Asthma" }),
																/* @__PURE__ */ jsx("li", { children: "• Thyroid disorders" })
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
															/* @__PURE__ */ jsx("h4", { children: "Specialist Consultations" }),
															/* @__PURE__ */ jsx("p", { children: "Patients can connect with specialists across multiple medical specialties, including:" }),
															/* @__PURE__ */ jsxs("ul", { children: [
																/* @__PURE__ */ jsx("li", { children: "• Cardiology" }),
																/* @__PURE__ */ jsx("li", { children: "• Neurology" }),
																/* @__PURE__ */ jsx("li", { children: "• Orthopedics" }),
																/* @__PURE__ */ jsx("li", { children: "• Dermatology" }),
																/* @__PURE__ */ jsx("li", { children: "• Oncology second opinions" })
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
															/* @__PURE__ */ jsx("h4", { children: "Reviewing Medical Reports" }),
															/* @__PURE__ */ jsx("p", { children: "Telemedicine is an effective way to review medical documents and discuss treatment progress, including:" }),
															/* @__PURE__ */ jsxs("ul", { children: [
																/* @__PURE__ */ jsx("li", { children: "• Blood test results" }),
																/* @__PURE__ */ jsx("li", { children: "• Imaging reports" }),
																/* @__PURE__ */ jsx("li", { children: "• Treatment progress" }),
																/* @__PURE__ */ jsx("li", { children: "• Previous diagnoses" })
															] })
														]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "benefits",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Benefits of Telemedicine Appointments",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "benefits" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine appointments make healthcare more convenient, accessible, and efficient by allowing patients to connect with qualified healthcare professionals without unnecessary travel." }),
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
															/* @__PURE__ */ jsx("h4", { children: "Convenience and Comfort" }),
															/* @__PURE__ */ jsx("p", { children: "Consult healthcare professionals from the comfort of your home while avoiding:" }),
															/* @__PURE__ */ jsxs("ul", { children: [
																/* @__PURE__ */ jsx("li", { children: "• Long travel times" }),
																/* @__PURE__ */ jsx("li", { children: "• Transportation difficulties" }),
																/* @__PURE__ */ jsx("li", { children: "• Waiting rooms" }),
																/* @__PURE__ */ jsx("li", { children: "• Time away from work or family" })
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
															/* @__PURE__ */ jsx("h4", { children: "Faster Access to Healthcare Professionals" }),
															/* @__PURE__ */ jsx("p", { children: "Virtual appointments often provide quicker access to medical guidance for:" }),
															/* @__PURE__ */ jsxs("ul", { children: [
																/* @__PURE__ */ jsx("li", { children: "• Minor health concerns" }),
																/* @__PURE__ */ jsx("li", { children: "• Follow-up consultations" }),
																/* @__PURE__ */ jsx("li", { children: "• Medication discussions" }),
																/* @__PURE__ */ jsx("li", { children: "• Test report reviews" }),
																/* @__PURE__ */ jsx("li", { children: "• Specialist consultations" })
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
															/* @__PURE__ */ jsx("h4", { children: "Access to Specialists" }),
															/* @__PURE__ */ jsx("p", { children: "Connect with experienced specialists across multiple medical fields, including:" }),
															/* @__PURE__ */ jsxs("ul", { children: [
																/* @__PURE__ */ jsx("li", { children: "• Cardiology" }),
																/* @__PURE__ */ jsx("li", { children: "• Oncology" }),
																/* @__PURE__ */ jsx("li", { children: "• Neurology" }),
																/* @__PURE__ */ jsx("li", { children: "• Orthopedics" }),
																/* @__PURE__ */ jsx("li", { children: "• Dermatology" }),
																/* @__PURE__ */ jsx("li", { children: "• Gastroenterology" })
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
															/* @__PURE__ */ jsx("h4", { children: "Medical Second Opinions" }),
															/* @__PURE__ */ jsx("p", { children: "Securely share important medical documents to receive expert second opinions, including:" }),
															/* @__PURE__ */ jsxs("ul", { children: [
																/* @__PURE__ */ jsx("li", { children: "• Medical records" }),
																/* @__PURE__ */ jsx("li", { children: "• Blood reports" }),
																/* @__PURE__ */ jsx("li", { children: "• Imaging scans" }),
																/* @__PURE__ */ jsx("li", { children: "• Previous treatment plans" })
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
															/* @__PURE__ */ jsx("h4", { children: "Better Continuity of Care" }),
															/* @__PURE__ */ jsx("p", { children: "Telemedicine supports ongoing healthcare by making it easier to:" }),
															/* @__PURE__ */ jsxs("ul", { children: [
																/* @__PURE__ */ jsx("li", { children: "• Monitor long-term conditions" }),
																/* @__PURE__ */ jsx("li", { children: "• Review recovery progress" }),
																/* @__PURE__ */ jsx("li", { children: "• Discuss medication changes" }),
																/* @__PURE__ */ jsx("li", { children: "• Evaluate test results" }),
																/* @__PURE__ */ jsx("li", { children: "• Schedule follow-up appointments" })
															] })
														]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "who-should-consider",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Who Should Consider a Telemedicine Appointment?",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "who-should-consider" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine can benefit many patients by making healthcare more convenient, accessible, and easier to fit into everyday life. It is particularly helpful for the following groups:" }),
											/* @__PURE__ */ jsxs("div", {
												className: "points-grid",
												children: [
													/* @__PURE__ */ jsxs("div", {
														className: "point-card reveal",
														children: [/* @__PURE__ */ jsx("h4", { children: "Elderly Patients" }), /* @__PURE__ */ jsx("p", { children: "Older adults with mobility challenges or chronic health conditions can receive medical guidance from home, reducing the need for frequent travel while maintaining regular communication with healthcare professionals." })]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "point-card reveal",
														children: [/* @__PURE__ */ jsx("h4", { children: "Busy Professionals" }), /* @__PURE__ */ jsx("p", { children: "People with demanding schedules can save time by avoiding travel and long waiting periods, making it easier to keep up with routine consultations and follow-up appointments." })]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "point-card reveal",
														children: [/* @__PURE__ */ jsx("h4", { children: "Patients in Rural or Remote Areas" }), /* @__PURE__ */ jsx("p", { children: "Individuals with limited access to nearby hospitals or specialists can connect with qualified healthcare professionals from different cities or regions through virtual consultations." })]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "point-card reveal",
														children: [/* @__PURE__ */ jsx("h4", { children: "International Patients" }), /* @__PURE__ */ jsx("p", { children: "Telemedicine allows international patients to discuss medical concerns, securely share reports and imaging studies, obtain specialist opinions, and understand treatment options before medical travel, especially for complex conditions." })]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "point-card reveal",
														children: [/* @__PURE__ */ jsx("h4", { children: "Patients Managing Chronic Conditions" }), /* @__PURE__ */ jsx("p", { children: "Patients with long-term conditions such as diabetes, high blood pressure, heart disease, asthma, or thyroid disorders can use regular virtual follow-up appointments to monitor their health and discuss ongoing treatment with their healthcare providers." })]
													})
												]
											})
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "not-appropriate",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"When Is a Telemedicine Appointment Not Appropriate?",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "not-appropriate" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "While telemedicine is a convenient option for many non-emergency healthcare needs, some medical situations require an in-person evaluation, diagnostic testing, or immediate medical attention." }),
											/* @__PURE__ */ jsxs("div", {
												className: "points-grid",
												children: [
													/* @__PURE__ */ jsxs("div", {
														className: "point-card reveal",
														children: [/* @__PURE__ */ jsx("h4", { children: "Severe Injuries" }), /* @__PURE__ */ jsx("p", { children: "Serious injuries such as fractures, deep wounds, or major trauma require immediate in-person assessment and treatment." })]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "point-card reveal",
														children: [/* @__PURE__ */ jsx("h4", { children: "Conditions Requiring Surgery" }), /* @__PURE__ */ jsx("p", { children: "Medical conditions that need surgical procedures or direct medical intervention must be managed at a hospital or healthcare facility." })]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "point-card reveal",
														children: [/* @__PURE__ */ jsx("h4", { children: "Physical Examinations" }), /* @__PURE__ */ jsx("p", { children: "Some symptoms can only be properly evaluated through a hands-on physical examination performed by a healthcare professional." })]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "point-card reveal",
														children: [/* @__PURE__ */ jsx("h4", { children: "Emergency Medical Conditions" }), /* @__PURE__ */ jsx("p", { children: "Severe chest pain, difficulty breathing, signs of stroke, severe bleeding, or loss of consciousness require immediate emergency medical care rather than a virtual consultation." })]
													}),
													/* @__PURE__ */ jsxs("div", {
														className: "point-card reveal",
														children: [/* @__PURE__ */ jsx("h4", { children: "Diagnostic Tests and Procedures" }), /* @__PURE__ */ jsx("p", { children: "Certain laboratory tests, imaging studies, and specialized diagnostic procedures must be performed in person to support accurate diagnosis and treatment." })]
													})
												]
											}),
											/* @__PURE__ */ jsx("p", { children: "If a virtual consultation does not provide enough information, your healthcare professional may recommend an in-person visit for further evaluation or treatment." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "emergency-care",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Emergency Situations That Require Immediate In-Person Medical Care ", /* @__PURE__ */ jsx(HeadingLink, { id: "emergency-care" })] }),
											/* @__PURE__ */ jsxs("p", { children: [
												"Telemedicine should not be used for life-threatening emergencies.",
												/* @__PURE__ */ jsx("br", {}),
												/* @__PURE__ */ jsx("br", {}),
												"Seek immediate emergency medical assistance if you experience:"
											] }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Severe chest pain" }),
												/* @__PURE__ */ jsx("li", { children: "• Difficulty breathing" }),
												/* @__PURE__ */ jsx("li", { children: "• Sudden weakness or paralysis" }),
												/* @__PURE__ */ jsx("li", { children: "• Signs of stroke, such as difficulty speaking or facial drooping" }),
												/* @__PURE__ */ jsx("li", { children: "• Heavy bleeding" }),
												/* @__PURE__ */ jsx("li", { children: "• Loss of consciousness" }),
												/* @__PURE__ */ jsx("li", { children: "• Severe allergic reactions" }),
												/* @__PURE__ */ jsx("li", { children: "• Major accidents or injuries" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Immediate emergency services or the nearest emergency department should be contacted in these situations." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "privacy-safety",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Is a Telemedicine Appointment Safe and Private?",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "privacy-safety" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Patient safety and confidentiality are essential parts of virtual healthcare." }),
											/* @__PURE__ */ jsx("p", { children: "Reputable telemedicine providers use secure technologies and follow appropriate healthcare privacy and data protection practices to protect patient information." }),
											/* @__PURE__ */ jsx("p", { children: "Patients can improve their privacy by:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Using a secure internet connection" }),
												/* @__PURE__ */ jsx("li", { children: "• Attending appointments in a private location" }),
												/* @__PURE__ */ jsx("li", { children: "• Avoiding public Wi-Fi when discussing sensitive health information" }),
												/* @__PURE__ */ jsx("li", { children: "• Choosing trusted telemedicine providers" })
											] })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "costs",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Understanding Telemedicine Appointment Costs",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "costs" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "The cost of a telemedicine appointment depends on multiple factors, including:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Type of healthcare professional" }),
												/* @__PURE__ */ jsx("li", { children: "• Medical specialty" }),
												/* @__PURE__ */ jsx("li", { children: "• Country or region" }),
												/* @__PURE__ */ jsx("li", { children: "• Duration and complexity of the consultation" }),
												/* @__PURE__ */ jsx("li", { children: "• Healthcare provider's pricing structure" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "In some regions, health insurance may cover certain telemedicine services depending on the patient’s insurance plan and local regulations." }),
											/* @__PURE__ */ jsx("p", { children: "Patients should check with both their healthcare provider and insurance company to understand their coverage and potential out-of-pocket costs." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "costs",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"Understanding Telemedicine Appointment Costs",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "costs" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "The cost of a telemedicine appointment depends on multiple factors, including:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Type of healthcare professional" }),
												/* @__PURE__ */ jsx("li", { children: "• Medical specialty" }),
												/* @__PURE__ */ jsx("li", { children: "• Country or region" }),
												/* @__PURE__ */ jsx("li", { children: "• Duration and complexity of the consultation" }),
												/* @__PURE__ */ jsx("li", { children: "• Healthcare provider's pricing structure" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "In some regions, health insurance may cover certain telemedicine services depending on the patient’s insurance plan and local regulations." }),
											/* @__PURE__ */ jsx("p", { children: "Patients should check with both their healthcare provider and insurance company to understand their coverage and potential out-of-pocket costs." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "myths-vs-facts",
										children: [/* @__PURE__ */ jsxs("h2", { children: [
											"Telemedicine Appointment Myths vs Facts",
											" ",
											/* @__PURE__ */ jsx(HeadingLink, { id: "myths-vs-facts" })
										] }), /* @__PURE__ */ jsx("div", {
											className: "table-scroll",
											children: /* @__PURE__ */ jsxs("table", {
												className: "compare",
												children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", { children: "Myth" }), /* @__PURE__ */ jsx("th", { children: "Fact" })] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
													/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
														scope: "row",
														children: "Online doctor appointments are not real medical consultations"
													}), /* @__PURE__ */ jsx("td", { children: "Qualified healthcare professionals can provide appropriate medical guidance remotely where suitable." })] }),
													/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
														scope: "row",
														children: "Telemedicine is only useful for minor illnesses"
													}), /* @__PURE__ */ jsx("td", { children: "Telemedicine can also support specialist consultations, chronic disease management, and medical second opinions." })] }),
													/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
														scope: "row",
														children: "A virtual appointment can replace every hospital visit"
													}), /* @__PURE__ */ jsx("td", { children: "Some conditions require physical examinations, tests, procedures, or emergency treatment." })] }),
													/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
														scope: "row",
														children: "Telemedicine is not secure"
													}), /* @__PURE__ */ jsx("td", { children: "Reputable platforms use security measures designed to protect patient information." })] }),
													/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
														scope: "row",
														children: "Older adults cannot use telemedicine"
													}), /* @__PURE__ */ jsx("td", { children: "Many elderly patients successfully use virtual healthcare with appropriate support." })] })
												] })]
											})
										})]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "future",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: [
												"The Future of Telemedicine Appointments",
												" ",
												/* @__PURE__ */ jsx(HeadingLink, { id: "future" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Telemedicine continues to evolve with advancements in digital healthcare technology, making virtual care more accessible, efficient, and patient-centered." }),
											/* @__PURE__ */ jsx("p", { children: "Future developments may include:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Better video communication systems" }),
												/* @__PURE__ */ jsx("li", { children: "• Improved patient portals" }),
												/* @__PURE__ */ jsx("li", { children: "• Remote monitoring devices" }),
												/* @__PURE__ */ jsx("li", { children: "• Artificial intelligence-assisted healthcare tools" }),
												/* @__PURE__ */ jsx("li", { children: "• More personalized virtual healthcare experiences" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "These advancements aim to improve convenience and healthcare accessibility while supporting healthcare professionals in delivering effective care." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "why-humancare-connect",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Why Choose Humancare Connect for Your Telemedicine Appointment? ", /* @__PURE__ */ jsx(HeadingLink, { id: "why-humancare-connect" })] }),
											/* @__PURE__ */ jsx("p", { children: "At Humancare Connect, we aim to make quality healthcare accessible and convenient for patients across different regions. Our telemedicine services connect you with experienced healthcare professionals through a secure and patient-centered virtual care experience." }),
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
																	children: [/* @__PURE__ */ jsx("circle", {
																		cx: "12",
																		cy: "8",
																		r: "4",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	}), /* @__PURE__ */ jsx("path", {
																		d: "M4 20c1.5-4 5-6 8-6s6.5 2 8 6",
																		stroke: "currentColor",
																		strokeWidth: "1.7",
																		strokeLinecap: "round"
																	})]
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "Experienced Healthcare Professionals" }),
															/* @__PURE__ */ jsx("p", { children: "Connect with qualified doctors and specialists who can review your concerns, evaluate your medical information, and guide you through the next steps of your healthcare journey." })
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
																		d: "M12 3v18M3 12h18",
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
															/* @__PURE__ */ jsx("h4", { children: "Specialist Consultations" }),
															/* @__PURE__ */ jsx("p", { children: "Access expert opinions across multiple medical specialties without the need for unnecessary travel, helping you receive the care and guidance you need more conveniently." })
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
																		d: "M12 6v6l4 2",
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
															/* @__PURE__ */ jsx("h4", { children: "Medical Second Opinions" }),
															/* @__PURE__ */ jsx("p", { children: "Receive additional expert insights on complex diagnoses, major treatment decisions, and ongoing treatment plans to help you make informed healthcare decisions." })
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
																		d: "M12 3C7 3 3 7 3 12s4 9 9 9 9-4 9-9-4-9-9-9z",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	}), /* @__PURE__ */ jsx("path", {
																		d: "M3 12h18M12 3c2.5 2.5 4 5.8 4 9s-1.5 6.5-4 9c-2.5-2.5-4-5.8-4-9s1.5-6.5 4-9z",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	})]
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "International Patient Support" }),
															/* @__PURE__ */ jsx("p", { children: "Patients from different countries can securely share medical reports, discuss treatment options, and seek specialist guidance remotely before planning further care." })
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
																		d: "M5 12h14M12 5v14",
																		stroke: "currentColor",
																		strokeWidth: "1.7",
																		strokeLinecap: "round"
																	}), /* @__PURE__ */ jsx("rect", {
																		x: "3",
																		y: "3",
																		width: "18",
																		height: "18",
																		rx: "3",
																		stroke: "currentColor",
																		strokeWidth: "1.7"
																	})]
																})
															}),
															/* @__PURE__ */ jsx("h4", { children: "Convenient and Patient-Centered Care" }),
															/* @__PURE__ */ jsx("p", { children: "Our goal is to simplify healthcare by providing an easy, secure, and patient-focused way to connect with healthcare professionals from the comfort of your home." })
														]
													})
												]
											}),
											/* @__PURE__ */ jsx("p", { children: "Book your telemedicine appointment with Humancare Connect today and take the first step toward accessible, modern healthcare." })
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
												}), "A telemedicine appointment allows patients to consult healthcare professionals remotely using secure digital technology."] }),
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
												}), "The process typically involves booking an appointment, preparing medical information, attending the virtual consultation, receiving medical guidance, and scheduling follow-up care when necessary."] }),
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
												}), "Telemedicine provides convenient access to doctors, specialists, and second opinions without unnecessary travel."] }),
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
												}), "It is suitable for many non-emergency healthcare needs but does not replace emergency medical treatment or situations requiring physical examination."] }),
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
												}), "Choosing a trusted telemedicine provider helps ensure a safe, private, and effective healthcare experience."] })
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
							/* @__PURE__ */ jsx("h2", { children: "Ready to Schedule Your Telemedicine Appointment?" }),
							/* @__PURE__ */ jsx("p", { children: "Getting expert medical guidance is now easier than ever. With Humancare Connect, you can connect with experienced healthcare professionals from the comfort and privacy of your home." }),
							/* @__PURE__ */ jsx("p", { children: "Our telemedicine services allow you to:" }),
							/* @__PURE__ */ jsxs("ul", { children: [
								/* @__PURE__ */ jsx("li", { children: "Book convenient online doctor appointments" }),
								/* @__PURE__ */ jsx("li", { children: "Consult experienced specialists" }),
								/* @__PURE__ */ jsx("li", { children: "Share medical reports and receive expert guidance" }),
								/* @__PURE__ */ jsx("li", { children: "Obtain medical second opinions for complex health concerns" }),
								/* @__PURE__ */ jsx("li", { children: "Receive follow-up care without unnecessary travel" })
							] }),
							/* @__PURE__ */ jsx("p", { children: "Whether you are seeking a routine consultation, specialist advice, or a second opinion, Humancare Connect is here to make quality healthcare more accessible." }),
							/* @__PURE__ */ jsx("p", { children: /* @__PURE__ */ jsx("strong", { children: "Book your telemedicine appointment today and take the first step toward convenient, personalized healthcare." }) }),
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
export { HowTelemedicineAppointmentWork as default };
