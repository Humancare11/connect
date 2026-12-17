import { i as ORGANIZATION_ORIGIN, s as SITE_ORIGIN } from "./routes-dH5PyfNK.js";
import { u as SEO } from "../entry-server.js";
/* empty css                      */
import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/assets/BlogImages/Migrane-Vs-Headache.webp
var Migrane_Vs_Headache_default = "/assets/Migrane-Vs-Headache-n7SVsUo3.webp";
//#endregion
//#region src/pages/Blogs/MigraineVsHeadache.jsx
var PAGE_TITLE = "Migraine vs Headache: Symptoms, Causes & Treatment";
var PAGE_DESCRIPTION = "Learn the difference between migraine and headache, including symptoms, causes, triggers, treatment options, and when to see a doctor.";
var PAGE_URL = `${SITE_ORIGIN}/migraine-vs-headache-symptoms-causes-differences-and-treatment-options`;
var PAGE_IMAGE = Migrane_Vs_Headache_default;
var TOC_ITEMS = [
	{
		id: "overview",
		label: "Migraine vs. Headache"
	},
	{
		id: "what-is-migraine",
		label: "What Is a Migraine?"
	},
	{
		id: "what-is-headache",
		label: "What Is a Headache?"
	},
	{
		id: "symptoms-comparison",
		label: "Migraine vs. Headache Symptoms"
	},
	{
		id: "differences",
		label: "What's the Difference?"
	},
	{
		id: "causes-triggers",
		label: "Causes & Triggers"
	},
	{
		id: "migraine-feel",
		label: "What Does a Migraine Feel Like?"
	},
	{
		id: "migraine-aura",
		label: "Migraine With Aura"
	},
	{
		id: "get-rid-of-migraine",
		label: "How to Get Rid of a Migraine"
	},
	{
		id: "get-rid-of-headache",
		label: "How to Get Rid of a Headache"
	},
	{
		id: "treatment",
		label: "Migraine Treatment"
	},
	{
		id: "prevention",
		label: "How to Prevent Migraines"
	},
	{
		id: "when-to-see-doctor",
		label: "When to See a Doctor"
	},
	{
		id: "online-help",
		label: "Get Online Help"
	},
	{
		id: "faq",
		label: "Frequently Asked Questions"
	},
	{
		id: "disclaimer",
		label: "Medical Disclaimer"
	}
];
var FAQ_ITEMS = [
	{
		q: "1. What is the difference between migraine and headache?",
		a: "A migraine is a neurological condition that can cause throbbing head pain along with symptoms such as nausea and sensitivity to light or sound. Headache is a broader term that includes many different types of head pain."
	},
	{
		q: "2. What does a migraine feel like?",
		a: "A migraine may feel like moderate to severe throbbing or pulsating pain, often on one side of the head. Nausea, vomiting, and sensitivity to light or sound can also occur."
	},
	{
		q: "3. How long does a migraine last?",
		a: "An untreated migraine attack can last about 4 to 72 hours. The duration and frequency vary from person to person."
	},
	{
		q: "4. Can a headache turn into a migraine?",
		a: "A headache doesn't necessarily “turn into” a migraine. Migraine is a specific neurological disorder, while headache is a broader symptom category. A healthcare professional can help determine what type of headache you are experiencing."
	},
	{
		q: "5. What triggers migraines?",
		a: "Common migraine triggers can include changes in sleep, skipped meals, stress, bright lights, strong smells, weather changes, and certain foods. Triggers vary from person to person."
	},
	{
		q: "6. Can migraines cause nausea?",
		a: "Yes. Nausea and vomiting are common migraine symptoms and may occur along with throbbing head pain."
	},
	{
		q: "7. What is migraine with aura?",
		a: "Migraine with aura involves temporary neurological symptoms, commonly visual changes, that can occur before or during a migraine attack."
	},
	{
		q: "8. How can I prevent migraines?",
		a: "Maintaining consistent sleep, eating regular meals, staying hydrated, managing stress, and identifying personal triggers may help reduce migraine attacks. A healthcare professional can also discuss preventive treatment when appropriate."
	},
	{
		q: "9. When should I see a doctor for a headache?",
		a: "Talk with a healthcare professional if headaches become more frequent, more severe, interfere with daily life, or change from your usual pattern. Seek emergency care for a sudden, severe headache or one accompanied by neurological symptoms, fever, stiff neck, confusion, seizures, or other serious warning signs."
	},
	{
		q: "10. Can I get online treatment for migraine or headache?",
		a: "Online care can be a convenient way to discuss recurring migraine or headache symptoms with a healthcare professional. However, sudden or severe headaches and neurological warning signs require urgent in-person medical evaluation."
	}
];
var SCHEMA_DATA = {
	"@context": "https://schema.org",
	"@graph": [
		{
			"@type": "MedicalWebPage",
			"@id": `${PAGE_URL}#webpage`,
			url: PAGE_URL,
			name: PAGE_TITLE,
			headline: "Migraine vs. Headache: Symptoms, Causes, Differences & Treatment Options",
			description: PAGE_DESCRIPTION,
			image: `${ORGANIZATION_ORIGIN}/single-logo.png`,
			publisher: {
				"@type": "Organization",
				name: "Humancare Connect",
				url: ORGANIZATION_ORIGIN,
				logo: {
					"@type": "ImageObject",
					url: `${ORGANIZATION_ORIGIN}/single-logo.png`
				}
			},
			about: [{
				"@type": "MedicalCondition",
				name: "Migraine"
			}, {
				"@type": "MedicalCondition",
				name: "Headache"
			}]
		},
		{
			"@type": "BreadcrumbList",
			"@id": `${PAGE_URL}#breadcrumb`,
			itemListElement: [
				{
					"@type": "ListItem",
					position: 1,
					name: "Home",
					item: SITE_ORIGIN
				},
				{
					"@type": "ListItem",
					position: 2,
					name: "Blogs",
					item: `${SITE_ORIGIN}/blogs`
				},
				{
					"@type": "ListItem",
					position: 3,
					name: "Migraine vs Headache",
					item: PAGE_URL
				}
			]
		},
		{
			"@type": "FAQPage",
			"@id": `${PAGE_URL}#faq`,
			mainEntity: FAQ_ITEMS.map((item) => ({
				"@type": "Question",
				name: item.q.replace(/^\d+\.\s*/, ""),
				acceptedAnswer: {
					"@type": "Answer",
					text: item.a
				}
			}))
		}
	]
};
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
function MigraineVsHeadache() {
	const articleRef = useRef(null);
	const [scrollPct, setScrollPct] = useState(0);
	const [wordCount, setWordCount] = useState(0);
	const [readTime, setReadTime] = useState(1);
	const [activeSection, setActiveSection] = useState("overview");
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
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(SEO, { schemaData: SCHEMA_DATA["@graph"] }), /* @__PURE__ */ jsxs("div", {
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
									children: "Neurology"
								}), /* @__PURE__ */ jsx("span", {
									className: "badge outline",
									children: "Patient Guide"
								})]
							}), /* @__PURE__ */ jsx("h1", {
								className: "article-title",
								children: "Migraine vs. Headache: Symptoms, Causes, Differences & Treatment Options"
							})]
						}), /* @__PURE__ */ jsxs("figure", {
							className: "hero-media",
							children: [/* @__PURE__ */ jsx("img", {
								src: PAGE_IMAGE,
								alt: "Migraine vs. Headache: Symptoms, Causes, Differences & Treatment Options",
								loading: "eager",
								fetchPriority: "high"
							}), /* @__PURE__ */ jsx("figcaption", { children: "Understanding the differences between migraines and headaches, their symptoms, causes, triggers, and treatment options." })]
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
										id: "overview",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Migraine vs. Headache: Symptoms, Causes, Differences & Treatment Options", /* @__PURE__ */ jsx(HeadingLink, { id: "overview" })] }),
											/* @__PURE__ */ jsxs("p", { children: [
												"The majority of people experience",
												" ",
												/* @__PURE__ */ jsx(Link, {
													to: "/general-and-everyday-care/general-physician/headache",
													children: "headaches"
												}),
												" ",
												"occasionally. Still, when the pain is very intense, the episodes are frequent, and it is accompanied by nausea and/or light sensitivity or a change in visual perception, you might ponder: is this a headache or a migraine?"
											] }),
											/* @__PURE__ */ jsxs("p", { children: [
												"A",
												" ",
												/* @__PURE__ */ jsx(Link, {
													to: "/chronic-care/neurology/migraine",
													children: "migraine"
												}),
												" ",
												"is not simply a severe headache. Actually, it is one of the neurological disorders whose characteristic symptoms include throbbing or pulsating pain and are often accompanied by the likes of nausea, vomiting and sensitivity to light and or sound. Headaches however are various types and subtypes resulting from various causes, accompanied by different symptoms and differing levels of intensity."
											] }),
											/* @__PURE__ */ jsx("p", { children: "Having a good idea about the distinction between migraine and headache is extremely helpful because it will allow you to better understand and manage your symptoms, to pinpoint the probable triggers of the symptoms, and eventually, it will help you to decide when you need medical help." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "what-is-migraine",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["What Is a Migraine?", /* @__PURE__ */ jsx(HeadingLink, { id: "what-is-migraine" })] }),
											/* @__PURE__ */ jsx("p", { children: "A migraine is a neurological disorder that can cause recurring attacks of moderate to severe head pain. A migraine headache often feels throbbing or pulsing and may affect one side of the head, although it can occur on both sides." }),
											/* @__PURE__ */ jsx("p", { children: "Migraine symptoms can include:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Throbbing or pulsating pain" }),
												/* @__PURE__ */ jsx("li", { children: "• Moderate to severe head pain" }),
												/* @__PURE__ */ jsx("li", { children: "• Nausea or vomiting" }),
												/* @__PURE__ */ jsx("li", { children: "• Sensitivity to light" }),
												/* @__PURE__ */ jsx("li", { children: "• Sensitivity to sound" }),
												/* @__PURE__ */ jsx("li", { children: "• Sensitivity to certain smells" }),
												/* @__PURE__ */ jsx("li", { children: "• Dizziness" }),
												/* @__PURE__ */ jsx("li", { children: "• Visual changes or other neurological symptoms" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Not everyone experiences the same symptoms. Some people also experience an aura before or during a migraine attack." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "what-is-headache",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["What Is a Headache?", /* @__PURE__ */ jsx(HeadingLink, { id: "what-is-headache" })] }),
											/* @__PURE__ */ jsxs("p", { children: [
												"A",
												" ",
												/* @__PURE__ */ jsx(Link, {
													to: "/general-and-everyday-care/general-physician/headache",
													children: "headache"
												}),
												" ",
												"is the sensation of pain or discomfort in and around the head area, and it is most often an indication of a problem rather than a disease itself. Different types of headaches have different causes and patterns. Tension-type headaches are one of the types of headache that are most commonly experienced and may manifest like a band pressing the head or feeling of tightness/pressure."
											] }),
											/* @__PURE__ */ jsx("p", { children: "Musculoskeletal disorders of the neck that are connected to a headache may involve the suboccipital muscles. Other headaches may involve changes on the scalp that are caused by pressure of a foreign body or growth, for example, tumors or cysts which exert pressure on the skin covering the skull or the underlying bone. The reason for the variation is that in one case, headaches are the main complaints, while in others, they may act as warning signs of some other medical condition." }),
											/* @__PURE__ */ jsx("p", { children: "For this reason, simply using the term \"headache\" does not exactly reveal the reason for your pain." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "symptoms-comparison",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Migraine Symptoms vs. Headache Symptoms", /* @__PURE__ */ jsx(HeadingLink, { id: "symptoms-comparison" })] }),
											/* @__PURE__ */ jsx("p", { children: "The symptoms can overlap, which can make it difficult to tell them apart." }),
											/* @__PURE__ */ jsx("h3", { children: "Common migraine symptoms" }),
											/* @__PURE__ */ jsx("p", { children: "Migraine symptoms often include throbbing pain, nausea, vomiting, and sensitivity to light or sound. The pain may be one-sided and can interfere with work, school, exercise, or everyday activities." }),
											/* @__PURE__ */ jsx("h3", { children: "Common headache symptoms" }),
											/* @__PURE__ */ jsx("p", { children: "The pain caused by headache could be indicative of its type. For example, a tension-type headache is known to produce some pressure or tighten feeling in head region ranging from mild to moderate level. It can of course be less disturbing than a migraine and generally does not have those accompanying features like nausea, hypersensitivity to light and sound." }),
											/* @__PURE__ */ jsx("p", { children: "Still, symptoms can differ and your physician will give you an assessment about what kind of headache you may have." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "differences",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Migraine vs. Headache: What's the Difference?", /* @__PURE__ */ jsx(HeadingLink, { id: "differences" })] }),
											/* @__PURE__ */ jsx("p", { children: "So, what is the difference between migraine and headache?" }),
											/* @__PURE__ */ jsx("div", {
												className: "table-scroll",
												children: /* @__PURE__ */ jsxs("table", {
													className: "compare",
													children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", { children: "Migraine" }), /* @__PURE__ */ jsx("th", { children: "Headache" })] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Neurological condition"
														}), /* @__PURE__ */ jsx("td", { children: "Broad term covering many conditions" })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Often throbbing or pulsating"
														}), /* @__PURE__ */ jsx("td", { children: "May feel like pressure, tightness, aching, or other pain" })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Can affect one or both sides"
														}), /* @__PURE__ */ jsx("td", { children: "Location varies by headache type" })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "May cause nausea or vomiting"
														}), /* @__PURE__ */ jsx("td", { children: "Nausea is less typical in some common headache types" })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Often includes light or sound sensitivity"
														}), /* @__PURE__ */ jsx("td", { children: "Sensory sensitivity depends on the type" })] }),
														/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", {
															scope: "row",
															children: "Can significantly interfere with daily activities"
														}), /* @__PURE__ */ jsx("td", { children: "Severity varies widely" })] })
													] })]
												})
											}),
											/* @__PURE__ */ jsx("p", { children: "A migraine can technically be considered a type of headache disorder, but not every headache is a migraine." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "causes-triggers",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["What Causes Migraines and Headaches?", /* @__PURE__ */ jsx(HeadingLink, { id: "causes-triggers" })] }),
											/* @__PURE__ */ jsx("p", { children: "Migraine causes are not completely understood, but genetics and changes in the nervous system are thought to play important roles. Certain triggers can also contribute to an attack." }),
											/* @__PURE__ */ jsx("p", { children: "Common migraine triggers may include:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Changes in sleep" }),
												/* @__PURE__ */ jsx("li", { children: "• Skipping meals" }),
												/* @__PURE__ */ jsx("li", { children: "• Stress" }),
												/* @__PURE__ */ jsx("li", { children: "• Bright lights" }),
												/* @__PURE__ */ jsx("li", { children: "• Strong smells" }),
												/* @__PURE__ */ jsx("li", { children: "• Weather changes" }),
												/* @__PURE__ */ jsx("li", { children: "• Certain foods" }),
												/* @__PURE__ */ jsx("li", { children: "• Hormonal changes" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Headache causes are broader. Stress, muscle tension, dehydration, lack of sleep, illness, eye strain, and other factors can contribute to headaches. Some headaches can also be secondary to an underlying medical condition." }),
											/* @__PURE__ */ jsx("p", { children: "If your headaches are new, unusually severe, or changing in pattern, it's important to discuss them with a healthcare professional rather than assuming they are simply stress-related." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "migraine-feel",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["What Does a Migraine Feel Like?", /* @__PURE__ */ jsx(HeadingLink, { id: "migraine-feel" })] }),
											/* @__PURE__ */ jsxs("p", { children: [
												"How does having a migraine pain feel? Migraine is an intense headache condition which usually brings a whole new level of pain that goes far beyond a simple",
												" ",
												/* @__PURE__ */ jsx(Link, {
													to: "/general-and-everyday-care/general-physician/headache",
													children: "headache"
												}),
												"."
											] }),
											/* @__PURE__ */ jsx("p", { children: "The sensation is often that of a sharp or throbbing pain which may be concentrated in different parts of the head based on the side the person is suffering from. Getting up and moving around could increase the severity of the pain. The person might feel like throwing up, feel dizzy, be unable to cope with a bright light, or a loud sound. Migraine can leave you completely powerless and brain fogged. After a migraines, one is often physically drained. Migraines range in length from 4 to 72 hours when not treated, and the individual experience still differs greatly." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "migraine-aura",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Migraine With Aura", /* @__PURE__ */ jsx(HeadingLink, { id: "migraine-aura" })] }),
											/* @__PURE__ */ jsx("p", { children: "A migraine with aura can cause temporary neurological symptoms before or during the headache phase." }),
											/* @__PURE__ */ jsx("p", { children: "Aura may include:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Seeing flashing lights, bright spots, or zigzag patterns" }),
												/* @__PURE__ */ jsx("li", { children: "• Temporary visual changes" }),
												/* @__PURE__ */ jsx("li", { children: "• Tingling or numbness" }),
												/* @__PURE__ */ jsx("li", { children: "• Difficulty speaking" }),
												/* @__PURE__ */ jsx("li", { children: "• Other temporary neurological changes" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "Aura symptoms usually develop gradually and are reversible. They can last up to about an hour." }),
											/* @__PURE__ */ jsx("p", { children: "If you experience new neurological symptoms such as sudden weakness, speech problems, or vision loss, seek immediate medical evaluation because similar symptoms can occur with serious conditions such as stroke." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "get-rid-of-migraine",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["How to Get Rid of a Migraine", /* @__PURE__ */ jsx(HeadingLink, { id: "get-rid-of-migraine" })] }),
											/* @__PURE__ */ jsx("p", { children: "In the case of a migraine, if a person wants to get rid of headache or wants to relieve the pain, the method of treatment would first and foremost depend on the severity and how frequently the person is getting migraines." }),
											/* @__PURE__ */ jsxs("p", { children: [
												"Rather than taking medicine right away, some people prefer to be in a room that is absolutely quiet and pitch-black, they hydrate themselves and decrease their sensory input for light and sound. Painkillers available on the shelves without a prescription may suffice for someone but may be just the contrary for someone else who needs specific",
												" ",
												/* @__PURE__ */ jsx(Link, {
													to: "/chronic-care/neurology/migraine",
													children: "migraine"
												}),
												" ",
												"medicine."
											] }),
											/* @__PURE__ */ jsx("p", { children: "Those whose migraines are too frequent or whose daily lives are being hampered could be referred by a physician for a preventive treatment. Also, a headache diary might be a useful way of revealing patterns and pinpointing possible triggers." }),
											/* @__PURE__ */ jsx("p", { children: "Do not overuse of pain medication. Frequent taking of treatment for headache can bring medication-overuse headaches." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "get-rid-of-headache",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["How to Get Rid of a Headache", /* @__PURE__ */ jsx(HeadingLink, { id: "get-rid-of-headache" })] }),
											/* @__PURE__ */ jsx("p", { children: "The treatment of a headache greatly varies based on the cause." }),
											/* @__PURE__ */ jsx("p", { children: "Resting, staying hydrated, decreasing exposure to screens or bright light, and taking proper over-the-counter medication can ease the headache temporarily during sporadic mild headache bouts. Though, if you regularly suffer from headaches, your headaches get worse, or they start interrupting your work, life routine, you might want to get a second opinion from a doctor." }),
											/* @__PURE__ */ jsx("p", { children: "It's not enough to just eliminate the pain for a moment. On the contrary, figuring out your headache's type and source will lead you to make better treatment decisions." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "treatment",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Migraine Treatment", /* @__PURE__ */ jsx(HeadingLink, { id: "treatment" })] }),
											/* @__PURE__ */ jsx("p", { children: "Migraine therapies generally consist of two types: acute ones used to treat migraines once they appear and those to prevent migraines from happening." }),
											/* @__PURE__ */ jsx("p", { children: "The primary form of acute treatment is used right as the migraine begins and may involve the right choice between non-prescription medicines or prescription drugs. Preventive treatment but is administered regularly to minimize the chance, intensity, or duration of subsequent migraine episodes. People who have regular or incapacitating headaches are mostly candidates." }),
											/* @__PURE__ */ jsx("p", { children: "The treatment you choose will be a function of your specific symptoms, other medications you may be on, the nature of your medical history, and the frequency of your migraines. It would be a good idea to talk to a doctor on these matters and allow him or her to decide what treatment is best for you." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "prevention",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["How to Prevent Migraines", /* @__PURE__ */ jsx(HeadingLink, { id: "prevention" })] }),
											/* @__PURE__ */ jsx("p", { children: "You may not be able to prevent every migraine, but identifying your personal triggers can help." }),
											/* @__PURE__ */ jsx("p", { children: "Try to:" }),
											/* @__PURE__ */ jsxs("ul", { children: [
												/* @__PURE__ */ jsx("li", { children: "• Keep a consistent sleep schedule" }),
												/* @__PURE__ */ jsx("li", { children: "• Avoid skipping meals" }),
												/* @__PURE__ */ jsx("li", { children: "• Stay hydrated" }),
												/* @__PURE__ */ jsx("li", { children: "• Manage stress" }),
												/* @__PURE__ */ jsx("li", { children: "• Keep track of potential triggers" }),
												/* @__PURE__ */ jsx("li", { children: "• Limit known personal triggers when possible" }),
												/* @__PURE__ */ jsx("li", { children: "• Follow your healthcare professional's treatment plan" })
											] }),
											/* @__PURE__ */ jsx("p", { children: "A migraine diary can be especially helpful. Record when attacks happen, how long they last, what you ate or drank, your sleep, stress levels, and any other noticeable patterns." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "when-to-see-doctor",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["When Should You See a Doctor for a Headache?", /* @__PURE__ */ jsx(HeadingLink, { id: "when-to-see-doctor" })] }),
											/* @__PURE__ */ jsx("p", { children: "Although most headaches are a result of non-severe factors, there are situations where certain signs may need a quicker evaluation by a health professional." }),
											/* @__PURE__ */ jsx("p", { children: "It is advisable to go to a hospital immediately if you face a severe headache all of a sudden that can be characterized as the worst headache episode in your life. And, you should not hesitate to get the necessary care if you start feeling disoriented after a headache which leads to fainting, has seizures, is accompanied by a fever with high temperature symptoms, stiffness in the neck, lack of physical sensation or muscle response in a certain part of your body, is speaking or seeing affected, or has occurred after having struck your head (or a part of your head) to may cause injury." }),
											/* @__PURE__ */ jsx("p", { children: "You can also consult a specialist with no rush if your headaches start occurring more and more often, intensifying in each case, not responding to correct therapy even if treatment is continued as recommended and they have started to seriously interfere with your work, sleep (i.e. you can't have a regular pattern of sleeping now), or daily activities." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "online-help",
										children: [
											/* @__PURE__ */ jsxs("h2", { children: ["Get Online Help for Migraine and Headache", /* @__PURE__ */ jsx(HeadingLink, { id: "online-help" })] }),
											/* @__PURE__ */ jsx("p", { children: "Recurring migraine or headache pain can make everyday life harder. You don't have to figure out your symptoms alone." }),
											/* @__PURE__ */ jsx("p", { children: "With Humancare Connect, you can connect with a healthcare professional online to discuss recurring migraines, headache symptoms, possible triggers, and treatment options." }),
											/* @__PURE__ */ jsx("p", { children: "During a virtual consultation, a healthcare professional can review your symptoms and medical history and help determine the appropriate next step. Online care can be a convenient starting point when you need guidance for migraine or headache concerns." }),
											/* @__PURE__ */ jsx("p", { children: "If your symptoms are severe, sudden, or accompanied by neurological warning signs, seek emergency medical care rather than relying on an online consultation." })
										]
									}),
									/* @__PURE__ */ jsxs("section", {
										id: "faq",
										className: "faq-section",
										children: [/* @__PURE__ */ jsx("h2", { children: "Frequently Asked Questions" }), FAQ_ITEMS.map((item, idx) => /* @__PURE__ */ jsxs("details", {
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
										id: "disclaimer",
										children: /* @__PURE__ */ jsxs("div", {
											className: "takeaway-box reveal",
											children: [/* @__PURE__ */ jsx("h3", { children: "Medical Disclaimer" }), /* @__PURE__ */ jsx("p", { children: "This article is for general educational purposes only and is not a substitute for professional medical advice, diagnosis, or treatment. If you experience a sudden, severe, or unusual headache or concerning neurological symptoms, seek immediate medical attention." })]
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
export { MigraineVsHeadache as default };
