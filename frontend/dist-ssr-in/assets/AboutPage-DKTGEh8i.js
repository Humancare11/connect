import { u as SEO } from "../entry-server.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
//#region src/assets/AboutUsPage/why-humancare-connect-healthcare.webp
var why_humancare_connect_healthcare_default = "/assets/why-humancare-connect-healthcare-D5tPWfOH.webp";
//#endregion
//#region src/assets/AboutUsPage/global-healthcare-professionals-network.webp
var global_healthcare_professionals_network_default = "/assets/global-healthcare-professionals-network-s8WTgeNT.webp";
//#endregion
//#region src/assets/AboutUsPage/patient-virtual-healthcare-experience.webp
var patient_virtual_healthcare_experience_default = "/assets/patient-virtual-healthcare-experience-BysdjpWi.webp";
//#endregion
//#region src/assets/AboutUsPage/doctor-telemedicine-consultation.webp
var doctor_telemedicine_consultation_default = "/assets/doctor-telemedicine-consultation-hMCdZIJM.webp";
//#endregion
//#region src/pages/AboutPage.jsx
function Rv({ children, className = "", delay = 0 }) {
	return /* @__PURE__ */ jsx("div", {
		className: `reveal reveal--visible ${className}`,
		style: { transitionDelay: `${delay}ms` },
		children
	});
}
function PhotoSlot({ label, image, icon, className = "", variant = "blue" }) {
	return /* @__PURE__ */ jsxs("div", {
		className: `photo-slot photo-slot--${variant} ${className}`,
		children: [
			/* @__PURE__ */ jsx("div", { className: "photo-slot__texture" }),
			/* @__PURE__ */ jsx("div", { className: "photo-slot__sheen" }),
			image ? /* @__PURE__ */ jsx("img", {
				decoding: "async",
				src: image,
				alt: label,
				className: "photo-slot__image",
				loading: "lazy"
			}) : /* @__PURE__ */ jsxs("div", {
				className: "photo-slot__content",
				children: [/* @__PURE__ */ jsx("div", {
					className: "photo-slot__icon",
					children: icon
				}), /* @__PURE__ */ jsx("span", {
					className: "photo-slot__label",
					children: label
				})]
			})
		]
	});
}
function ArrowIcon() {
	return /* @__PURE__ */ jsx("svg", {
		className: "step-arrow",
		width: "34",
		height: "34",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: /* @__PURE__ */ jsx("path", { d: "M5 12h14M13 6l6 6-6 6" })
	});
}
var problems = [
	{
		num: "01",
		title: "Trusted Care, Made Accessible",
		body: "Finding the right healthcare provider should never feel uncertain. Humancare Connect connects patients with experienced healthcare professionals through a secure and reliable virtual healthcare platform."
	},
	{
		num: "02",
		title: "Transparent & Convenient Healthcare",
		body: "We believe patients deserve clarity and convenience. Our online doctor consultations provide a straightforward way to receive professional medical guidance without unnecessary delays."
	},
	{
		num: "03",
		title: "Connected Care That Puts Patients First",
		body: "Healthcare is a journey, not a single appointment. That’s why we focus on creating a seamless digital healthcare experience where patients receive continuous, personalized support whenever they need it."
	}
];
var steps = [
	{
		n: 1,
		title: "Share Your Health Concern",
		body: "Tell us about your symptoms or healthcare needs, and we'll help connect you with the right medical professional for the appropriate care.",
		color: "navy"
	},
	{
		n: 2,
		title: "Know Your Consultation Cost",
		body: "No hidden fees or surprises. View transparent consultation pricing upfront so you can make informed healthcare decisions with confidence.",
		color: "blue"
	},
	{
		n: 3,
		title: "Connect With a Trusted Doctor",
		body: "Meet with licensed healthcare professionals through secure online doctor consultations and receive expert medical guidance, diagnosis, and treatment recommendations where applicable.",
		color: "gold"
	},
	{
		n: 4,
		title: "Experience Continuous Care",
		body: "Your healthcare journey doesn't end after one appointment. Stay connected with ongoing support, medical records, and a more personalised virtual healthcare experience.",
		color: "navy"
	}
];
var networkStats = [
	{
		value: 11,
		label: "Clinical categories",
		suffix: ""
	},
	{
		value: 30,
		label: "Medical specialties",
		suffix: "+"
	},
	{
		value: 140,
		label: "Conditions covered",
		suffix: "+"
	}
];
var solveCards = [
	{
		color: "blue",
		title: "Verified Healthcare Professionals",
		body: "Your health deserves trusted expertise. Every healthcare professional on our platform is carefully verified, ensuring you receive care from qualified and experienced medical providers.",
		icon: /* @__PURE__ */ jsxs("svg", {
			width: "24",
			height: "24",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "#2563EB",
			strokeWidth: "2",
			strokeLinecap: "round",
			strokeLinejoin: "round",
			children: [/* @__PURE__ */ jsx("path", { d: "M9 12l2 2 4-4" }), /* @__PURE__ */ jsx("path", { d: "M12 3l7 4v5c0 4.5-3 8-7 9-4-1-7-4.5-7-9V7l7-4z" })]
		})
	},
	{
		color: "gold",
		title: "Transparent Consultation Pricing",
		body: "No hidden costs or unexpected fees. We believe healthcare should be straightforward, with clear consultation pricing that helps you make informed decisions with confidence.",
		icon: /* @__PURE__ */ jsxs("svg", {
			width: "24",
			height: "24",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "#C97B1A",
			strokeWidth: "2",
			strokeLinecap: "round",
			strokeLinejoin: "round",
			children: [/* @__PURE__ */ jsx("circle", {
				cx: "12",
				cy: "12",
				r: "9"
			}), /* @__PURE__ */ jsx("path", { d: "M12 7v5l3 2" })]
		})
	},
	{
		color: "navy",
		title: "Secure & Connected Healthcare Experience",
		body: "Your healthcare journey should be simple and seamless. With secure technology and protected health information, we make it easier to stay connected with your care and medical history.",
		icon: /* @__PURE__ */ jsxs("svg", {
			width: "24",
			height: "24",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "#1E3A5F",
			strokeWidth: "2",
			strokeLinecap: "round",
			strokeLinejoin: "round",
			children: [
				/* @__PURE__ */ jsx("circle", {
					cx: "12",
					cy: "12",
					r: "9"
				}),
				/* @__PURE__ */ jsx("path", { d: "M3 12h18" }),
				/* @__PURE__ */ jsx("path", { d: "M12 3c2.5 2.6 4 5.7 4 9s-1.5 6.4-4 9c-2.5-2.6-4-5.7-4-9s1.5-6.4 4-9z" })
			]
		})
	},
	{
		color: "blue",
		title: "Fast Access to the Right Care",
		body: "Getting medical support should not mean waiting for days. Our streamlined virtual healthcare platform helps you connect with the right healthcare professional quickly and conveniently.",
		icon: /* @__PURE__ */ jsxs("svg", {
			width: "24",
			height: "24",
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "#2563EB",
			strokeWidth: "2",
			strokeLinecap: "round",
			strokeLinejoin: "round",
			children: [/* @__PURE__ */ jsx("path", { d: "M12 2v4M12 18v4M2 12h4M18 12h4" }), /* @__PURE__ */ jsx("circle", {
				cx: "12",
				cy: "12",
				r: "4"
			})]
		})
	}
];
var services = [
	{
		title: "Primary & Everyday Care",
		body: "Receive convenient online doctor consultations for common illnesses, preventive care, general health concerns, prescriptions, and routine medical guidance."
	},
	{
		title: "Specialty Care & Expert Consultations",
		body: "Connect with experienced specialists across various medical fields, including mental health, pediatrics, dermatology, cardiology, and many other areas of healthcare."
	},
	{
		title: "Advanced Care & Second Opinions",
		body: "Access expert medical opinions for complex health conditions, helping you make confident and informed decisions about your treatment journey."
	},
	{
		title: "Healthcare for Travelers",
		body: "Stay connected to trusted medical support wherever life takes you with accessible virtual healthcare designed for modern lifestyles."
	},
	{
		title: "Corporate Healthcare Solutions",
		body: "Support your workforce with convenient telehealth services, employee healthcare programs, and scalable virtual care solutions designed for organizations."
	}
];
var offices = [{
	label: "United States",
	name: "Humancare Connect, Inc.",
	lines: ["4 Peddlers Row, 1091", "Newark, DE 19702, USA"],
	email: "support@humancareconnect.co",
	mapUrl: "https://maps.app.goo.gl/iSYoP4DP1GNhks1z6"
}];
function AboutPage() {
	return /* @__PURE__ */ jsxs(Fragment, { children: [/* @__PURE__ */ jsx(SEO, {}), /* @__PURE__ */ jsxs("div", {
		className: "about-page",
		children: [
			/* @__PURE__ */ jsx("section", { children: /* @__PURE__ */ jsx("div", {
				className: "corp-hero about-page-hero",
				children: /* @__PURE__ */ jsxs("div", {
					className: "corp-hero-inner",
					children: [/* @__PURE__ */ jsx("h1", { children: "One Connection to Better Healthcare." }), /* @__PURE__ */ jsx("p", { children: "At Humancare Connect, we make quality healthcare more accessible for patients across the United States. Through secure online doctor consultations and virtual care services, we connect individuals, families, and organizations with licensed U.S. providers, right from the comfort of home." })]
				})
			}) }),
			/* @__PURE__ */ jsx("section", {
				id: "why",
				className: "section section--white",
				children: /* @__PURE__ */ jsx("div", {
					className: "container",
					children: /* @__PURE__ */ jsxs("div", {
						className: "why__grid",
						children: [/* @__PURE__ */ jsx(Rv, { children: /* @__PURE__ */ jsxs("div", {
							className: "why__left",
							children: [/* @__PURE__ */ jsxs("h2", {
								className: "heading heading--lg why__heading",
								children: [
									"Why We",
									/* @__PURE__ */ jsx("br", {}),
									"Started"
								]
							}), /* @__PURE__ */ jsx("div", {
								className: "why__img-wrap",
								children: /* @__PURE__ */ jsx("img", {
									decoding: "async",
									src: why_humancare_connect_healthcare_default,
									width: "1790",
									height: "1860",
									alt: "Healthcare professionals collaborating to improve access to virtual healthcare services",
									className: "why__img",
									loading: "lazy"
								})
							})]
						}) }), /* @__PURE__ */ jsx(Rv, {
							delay: 100,
							children: /* @__PURE__ */ jsxs("div", { children: [
								/* @__PURE__ */ jsx("p", {
									className: "why__intro",
									children: "Humancare Connect was founded with a simple vision: to transform the way people experience healthcare by making it more accessible, convenient, and connected."
								}),
								/* @__PURE__ */ jsx("p", {
									className: "why__body",
									children: "With years of experience in healthcare and telemedicine, we recognized the need for a smarter approach, one that removes unnecessary barriers and gives patients seamless access to trusted healthcare professionals."
								}),
								/* @__PURE__ */ jsx("blockquote", {
									className: "quote",
									children: "That’s why we created Humancare Connect: a secure virtual healthcare platform designed to deliver online doctor consultations and personalized medical support whenever you need it."
								}),
								/* @__PURE__ */ jsx("p", {
									className: "why__closing",
									children: "We believe great healthcare is not just about treating symptoms, it's about providing peace of mind, building lasting trust, and ensuring every patient receives the quality care they deserve."
								})
							] })
						})]
					})
				})
			}),
			/* @__PURE__ */ jsxs("section", {
				className: "section section--navy",
				children: [
					/* @__PURE__ */ jsx("div", { className: "section__glow section__glow--bl" }),
					/* @__PURE__ */ jsx("div", { className: "section__glow section__glow--tr" }),
					/* @__PURE__ */ jsxs("div", {
						className: "container",
						children: [
							/* @__PURE__ */ jsx(Rv, {}),
							/* @__PURE__ */ jsxs(Rv, {
								delay: 80,
								children: [/* @__PURE__ */ jsxs("h2", {
									className: "heading heading--lg problem__title",
									children: [
										"The Healthcare",
										" ",
										/* @__PURE__ */ jsx("span", {
											className: "text-blue",
											children: "Challenges We’re Solving"
										})
									]
								}), /* @__PURE__ */ jsx("p", {
									className: "heading heading--lg problem__desc",
									children: "Healthcare should be simple, transparent, and built around the patient. Yet too many people still face challenges like long wait times, limited access to trusted medical professionals, unclear costs, and disconnected care experiences"
								})]
							}),
							/* @__PURE__ */ jsx("div", {
								className: "grid grid--3",
								children: problems.map((p, i) => /* @__PURE__ */ jsx(Rv, {
									delay: i * 90,
									children: /* @__PURE__ */ jsxs("div", {
										className: "problem-card",
										children: [
											/* @__PURE__ */ jsx("div", {
												className: "problem-card__top",
												children: /* @__PURE__ */ jsx("div", {
													className: "problem-card__num",
													children: p.num
												})
											}),
											/* @__PURE__ */ jsx("h4", {
												className: "problem-card__title",
												children: p.title
											}),
											/* @__PURE__ */ jsx("p", {
												className: "problem-card__body",
												children: p.body
											})
										]
									})
								}, p.num))
							})
						]
					})
				]
			}),
			/* @__PURE__ */ jsx("section", {
				id: "how",
				className: "section section--bg",
				children: /* @__PURE__ */ jsxs("div", {
					className: "container",
					children: [/* @__PURE__ */ jsx(Rv, { children: /* @__PURE__ */ jsxs("div", {
						className: "section-head",
						children: [/* @__PURE__ */ jsx("h2", {
							className: "heading heading--lg section-head__title",
							children: "Healthcare Made Simple, From Start to Finish"
						}), /* @__PURE__ */ jsx("p", {
							className: "section-head__lead",
							children: "Getting the care you need shouldn’t be complicated. Humancare Connect makes online healthcare easy with a seamless virtual care experience designed around your needs."
						})]
					}) }), /* @__PURE__ */ jsx("div", {
						className: "grid grid--4",
						children: steps.map((s, i) => /* @__PURE__ */ jsx(Rv, {
							delay: i * 90,
							children: /* @__PURE__ */ jsxs("div", {
								className: "step-card",
								children: [
									/* @__PURE__ */ jsx("div", {
										className: `step-card__num step-card__num--${s.color}`,
										children: s.n
									}),
									i < steps.length - 1 && /* @__PURE__ */ jsx(ArrowIcon, {}),
									/* @__PURE__ */ jsx("h4", {
										className: "step-card__title",
										children: s.title
									}),
									/* @__PURE__ */ jsx("p", {
										className: "step-card__body",
										children: s.body
									})
								]
							})
						}, s.n))
					})]
				})
			}),
			/* @__PURE__ */ jsx("section", {
				className: "section section--white",
				children: /* @__PURE__ */ jsxs("div", {
					className: "container",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "network__top",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "network__copy",
							children: [/* @__PURE__ */ jsx("h2", {
								className: "heading heading--lg section-head__title",
								children: "A Trusted Network of Healthcare Professionals"
							}), /* @__PURE__ */ jsxs("p", {
								className: "section-head__lead",
								children: [
									"Quality healthcare starts with the right connection. At Humancare Connect, we have built a trusted network of licensed healthcare professionals across multiple specialties, ensuring patients receive the right care from the right medical expert.",
									/* @__PURE__ */ jsx("br", {}),
									/* @__PURE__ */ jsx("br", {}),
									"Our virtual healthcare platform is designed around quality, accessibility, and trust making it simple to connect with experienced doctors, receive personalized medical guidance, and experience seamless healthcare whenever you need it."
								]
							})]
						}), /* @__PURE__ */ jsx("div", {
							className: "network__img-wrap",
							children: /* @__PURE__ */ jsx("img", {
								decoding: "async",
								src: patient_virtual_healthcare_experience_default,
								width: "1790",
								height: "1860",
								alt: "Licensed healthcare professionals providing trusted online medical consultations",
								className: "network__img",
								loading: "lazy"
							})
						})]
					}), /* @__PURE__ */ jsx("div", {
						className: "stats-grid",
						children: networkStats.map((s, i) => /* @__PURE__ */ jsxs("div", {
							className: "stats-cell",
							children: [/* @__PURE__ */ jsxs("div", {
								className: "stats-cell__num",
								children: [s.value, s.suffix && /* @__PURE__ */ jsx("span", {
									className: "text-blue",
									children: s.suffix
								})]
							}), /* @__PURE__ */ jsx("div", {
								className: "stats-cell__label",
								children: s.label
							})]
						}, i))
					})]
				})
			}),
			/* @__PURE__ */ jsx("section", {
				className: "section section--bg",
				children: /* @__PURE__ */ jsxs("div", {
					className: "container",
					children: [/* @__PURE__ */ jsx(Rv, { children: /* @__PURE__ */ jsxs("div", {
						className: "section-head",
						children: [/* @__PURE__ */ jsx("h2", {
							className: "heading heading--lg section-head__title",
							children: "Care You Can Trust, Every Step of the Way"
						}), /* @__PURE__ */ jsx("p", {
							className: "section-head__lead",
							children: "At Humancare Connect, every part of our virtual healthcare experience is designed to provide confidence, clarity, and continuous support so you always feel informed and cared for."
						})]
					}) }), /* @__PURE__ */ jsx("div", {
						className: "grid grid--2",
						children: solveCards.map((c, i) => /* @__PURE__ */ jsx(Rv, {
							delay: i * 70,
							children: /* @__PURE__ */ jsxs("div", {
								className: `solve-card solve-card--${c.color}`,
								children: [
									/* @__PURE__ */ jsx("div", { className: "solve-card__glow" }),
									/* @__PURE__ */ jsx("div", {
										className: "solve-card__icon",
										children: c.icon
									}),
									/* @__PURE__ */ jsx("h3", {
										className: "solve-card__title",
										children: c.title
									}),
									/* @__PURE__ */ jsx("p", {
										className: "solve-card__body",
										children: c.body
									})
								]
							})
						}, c.title))
					})]
				})
			}),
			/* @__PURE__ */ jsx("section", {
				id: "services",
				className: "section section--white",
				children: /* @__PURE__ */ jsxs("div", {
					className: "container",
					children: [/* @__PURE__ */ jsx(Rv, { children: /* @__PURE__ */ jsxs("div", {
						className: "section-head",
						children: [/* @__PURE__ */ jsx("h2", {
							className: "heading heading--lg section-head__title",
							children: "Comprehensive Healthcare, Designed Around Your Needs"
						}), /* @__PURE__ */ jsx("p", {
							className: "section-head__lead",
							children: "Humancare Connect offers a complete range of virtual healthcare services from everyday medical concerns to specialized expert care. Our patient-centered approach makes it easy to find the right healthcare professional based on your unique health needs."
						})]
					}) }), /* @__PURE__ */ jsx("div", {
						className: "grid grid--3 grid--services",
						children: services.map((s, i) => /* @__PURE__ */ jsx(Rv, {
							delay: i * 50,
							children: /* @__PURE__ */ jsxs("div", {
								className: `service-card${s.featured ? " service-card--featured" : ""}`,
								children: [
									s.featured && /* @__PURE__ */ jsx("div", { className: "service-card__glow" }),
									/* @__PURE__ */ jsx("span", {
										className: "service-card__tier",
										children: s.tier
									}),
									/* @__PURE__ */ jsx("h4", {
										className: "service-card__title",
										children: s.title
									}),
									/* @__PURE__ */ jsx("p", {
										className: "service-card__body",
										children: s.body
									})
								]
							})
						}, s.title))
					})]
				})
			}),
			/* @__PURE__ */ jsx("section", {
				id: "trust",
				className: "section section--bg",
				children: /* @__PURE__ */ jsxs("div", {
					className: "container",
					children: [/* @__PURE__ */ jsx(Rv, { children: /* @__PURE__ */ jsxs("div", {
						className: "section-head",
						children: [/* @__PURE__ */ jsx("h2", {
							className: "heading heading--lg section-head__title",
							children: "Built on Trust. Designed for Better Care."
						}), /* @__PURE__ */ jsx("p", {
							className: "section-head__lead",
							children: "At Humancare Connect, trust is at the heart of every consultation. We create a healthcare experience where patients feel confident, and healthcare professionals are empowered to deliver their best care."
						})]
					}) }), /* @__PURE__ */ jsxs("div", {
						className: "trust-grid",
						children: [
							/* @__PURE__ */ jsx(Rv, { children: /* @__PURE__ */ jsxs("div", {
								className: "trust-panel",
								children: [/* @__PURE__ */ jsx(PhotoSlot, {
									label: "Reassured Patient",
									image: global_healthcare_professionals_network_default,
									variant: "blue",
									className: "photo-slot--panel photo-slot--no-sheen"
								}), /* @__PURE__ */ jsxs("div", {
									className: "trust-panel__text",
									children: [/* @__PURE__ */ jsx("h3", {
										className: "trust-panel__title",
										children: "Patients Feel Confident"
									}), /* @__PURE__ */ jsx("p", {
										className: "trust-panel__body",
										children: "From verified healthcare professionals to transparent consultation pricing and secure virtual visits, we ensure every patient knows who they are connecting with and what to expect before their care begins."
									})]
								})]
							}) }),
							/* @__PURE__ */ jsx(Rv, {
								delay: 80,
								children: /* @__PURE__ */ jsxs("div", {
									className: "trust-panel",
									children: [/* @__PURE__ */ jsxs("div", {
										className: "trust-panel__text trust-panel__text--first",
										children: [/* @__PURE__ */ jsx("h3", {
											className: "trust-panel__title",
											children: "Healthcare Professionals Deliver Their Best"
										}), /* @__PURE__ */ jsx("p", {
											className: "trust-panel__body",
											children: "Our platform allows doctors to focus on what matters most providing quality patient care. With a streamlined virtual healthcare experience and a trusted care environment, healthcare professionals can deliver personalized medical support with confidence."
										})]
									}), /* @__PURE__ */ jsx(PhotoSlot, {
										label: "Doctor at Work",
										image: doctor_telemedicine_consultation_default,
										variant: "gold",
										className: "photo-slot--panel photo-slot--no-sheen"
									})]
								})
							}),
							/* @__PURE__ */ jsx(Rv, {
								delay: 120,
								className: "trust-privacy-wrap",
								children: /* @__PURE__ */ jsxs("div", {
									className: "trust-privacy",
									children: [
										/* @__PURE__ */ jsx("div", { className: "trust-privacy__glow" }),
										/* @__PURE__ */ jsx("div", {
											className: "trust-privacy__icon",
											children: /* @__PURE__ */ jsxs("svg", {
												width: "30",
												height: "30",
												viewBox: "0 0 24 24",
												fill: "none",
												stroke: "#fff",
												strokeWidth: "1.6",
												strokeLinecap: "round",
												strokeLinejoin: "round",
												children: [/* @__PURE__ */ jsx("rect", {
													x: "4",
													y: "11",
													width: "16",
													height: "10",
													rx: "2"
												}), /* @__PURE__ */ jsx("path", { d: "M8 11V8a4 4 0 0 1 8 0v3" })]
											})
										}),
										/* @__PURE__ */ jsxs("div", {
											className: "trust-privacy__text",
											children: [
												/* @__PURE__ */ jsx("h3", { children: "Your Privacy. Our Priority." }),
												/* @__PURE__ */ jsx("p", { children: "At Humancare Connect, we understand that your health information is personal and deserves the highest level of protection. That’s why our virtual healthcare platform is built with secure technology, strict privacy practices, and a commitment to protecting patient confidentiality." }),
												/* @__PURE__ */ jsx("p", {
													style: { marginTop: 10 },
													children: "From secure online doctor consultations to protected medical records, we are dedicated to providing a safe and trusted digital healthcare experience where your privacy always comes first."
												})
											]
										}),
										/* @__PURE__ */ jsx("div", {
											className: "trust-privacy__badges",
											children: ["HIPAA-aligned", "Encrypted"].map((b) => /* @__PURE__ */ jsx("span", {
												className: "badge",
												children: b
											}, b))
										})
									]
								})
							})
						]
					})]
				})
			}),
			/* @__PURE__ */ jsx("section", {
				id: "contact",
				className: "section section--white",
				children: /* @__PURE__ */ jsx("div", {
					className: "container",
					children: /* @__PURE__ */ jsxs("div", {
						className: "contact-grid",
						children: [/* @__PURE__ */ jsxs(Rv, { children: [/* @__PURE__ */ jsx("h2", {
							className: "heading heading--md contact__title",
							children: "Let's Connect"
						}), /* @__PURE__ */ jsxs("p", {
							className: "contact__lead",
							children: [
								"Whether you're looking for trusted online healthcare, a healthcare professional interested in joining our network, or an organization exploring virtual healthcare solutions, our team is here to help.",
								/* @__PURE__ */ jsx("br", {}),
								/* @__PURE__ */ jsx("br", {}),
								"Get in touch with Humancare Connect and discover how we’re making quality healthcare more accessible, connected, and patient-centered."
							]
						})] }), /* @__PURE__ */ jsx(Rv, {
							delay: 80,
							children: /* @__PURE__ */ jsx("div", {
								className: "address-list",
								children: offices.map((addr) => /* @__PURE__ */ jsxs("div", {
									className: "address-card",
									children: [
										/* @__PURE__ */ jsx("div", {
											className: "address-card__label",
											children: addr.label
										}),
										/* @__PURE__ */ jsx("h4", {
											className: "address-card__name",
											children: addr.name
										}),
										/* @__PURE__ */ jsxs("p", {
											className: "address-card__lines",
											children: [addr.mapUrl ? /* @__PURE__ */ jsx("a", {
												href: addr.mapUrl,
												target: "_blank",
												rel: "noopener noreferrer",
												className: "address-card__map-link",
												children: addr.lines.map((l) => /* @__PURE__ */ jsxs("span", { children: [l, /* @__PURE__ */ jsx("br", {})] }, l))
											}) : addr.lines.map((l) => /* @__PURE__ */ jsxs("span", { children: [l, /* @__PURE__ */ jsx("br", {})] }, l)), /* @__PURE__ */ jsx("a", {
												href: `mailto:${addr.email}`,
												className: "address-card__email",
												children: addr.email
											})]
										})
									]
								}, addr.label))
							})
						})]
					})
				})
			})
		]
	})] });
}
//#endregion
export { AboutPage as default };
