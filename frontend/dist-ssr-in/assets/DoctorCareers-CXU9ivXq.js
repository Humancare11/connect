import { t as api } from "./api-Hy3yifFV.js";
import { o as FAQ, u as SEO } from "../entry-server.js";
import "react-router-dom";
import { useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { FaArrowRight, FaBaby, FaBrain, FaCircleCheck, FaClipboardCheck, FaClipboardList, FaClock, FaCloudArrowUp, FaComments, FaFileShield, FaFileSignature, FaGlobe, FaHeadset, FaHeart, FaHeartPulse, FaHouseLaptop, FaLaptopMedical, FaPlaneDeparture, FaRocket, FaShieldHalved, FaStethoscope, FaTruckMedical, FaUserDoctor, FaUsers, FaVenus } from "react-icons/fa6";
//#region src/assets/Career/Network-Trusted-by-Doctors.webp
var Network_Trusted_by_Doctors_default = "/assets/Network-Trusted-by-Doctors-bhBAcU0N.webp";
//#endregion
//#region src/pages/DoctorCareers.jsx
var WHY_JOIN = [
	{
		icon: /* @__PURE__ */ jsx(FaClock, {}),
		title: "Flexible Schedule",
		desc: "Choose when you're available and manage your consultation hours around your existing practice or personal commitments. You're always in control of your schedule."
	},
	{
		icon: /* @__PURE__ */ jsx(FaHouseLaptop, {}),
		title: "Practice From Anywhere",
		desc: "Provide secure virtual consultations from your clinic, home, or wherever your professional responsibilities take you. All you need is a reliable internet connection."
	},
	{
		icon: /* @__PURE__ */ jsx(FaGlobe, {}),
		title: "Expand Your Professional Reach",
		desc: "Connect with patients beyond geographical boundaries and make quality healthcare more accessible through a trusted U.S. telemedicine platform."
	},
	{
		icon: /* @__PURE__ */ jsx(FaShieldHalved, {}),
		title: "Secure & Reliable Platform",
		desc: "Deliver virtual consultations with confidence using a platform designed with patient privacy, security, and reliability at its core."
	},
	{
		icon: /* @__PURE__ */ jsx(FaClipboardList, {}),
		title: "Simple & Efficient Workflow",
		desc: "Manage appointments, consultation records, and patient interactions through an intuitive platform designed to support your daily practice."
	},
	{
		icon: /* @__PURE__ */ jsx(FaHeadset, {}),
		title: "Dedicated Doctor Support",
		desc: "From onboarding to ongoing assistance, our Doctor Success Team is here to help you every step of the way so you can focus on delivering exceptional care."
	}
];
var BENEFITS_CHECKLIST = [
	"Reach more patients through one trusted telemedicine platform.",
	"Practice securely with HIPAA-compliant virtual consultations.",
	"Maintain complete clinical autonomy in every consultation.",
	"Choose consultation hours that fit your professional lifestyle.",
	"Receive dedicated onboarding and ongoing physician support.",
	"Be part of a growing community shaping the future of digital healthcare."
];
var SPECIALTIES = [
	{
		icon: /* @__PURE__ */ jsx(FaStethoscope, {}),
		name: "Family Medicine",
		desc: "Comprehensive care for patients of all ages."
	},
	{
		icon: /* @__PURE__ */ jsx(FaHeartPulse, {}),
		name: "Internal Medicine",
		desc: "Manage chronic and complex adult conditions."
	},
	{
		icon: /* @__PURE__ */ jsx(FaBaby, {}),
		name: "Pediatrics",
		desc: "Virtual care for infants, children, and teens."
	},
	{
		icon: /* @__PURE__ */ jsx(FaVenus, {}),
		name: "Women's Health",
		desc: "Reproductive and general wellness care for women."
	},
	{
		icon: /* @__PURE__ */ jsx(FaBrain, {}),
		name: "Mental Health",
		desc: "Therapy and psychiatric support delivered virtually."
	},
	{
		icon: /* @__PURE__ */ jsx(FaPlaneDeparture, {}),
		name: "Travel Medicine",
		desc: "Pre-travel consults, vaccines, and guidance."
	},
	{
		icon: /* @__PURE__ */ jsx(FaTruckMedical, {}),
		name: "Urgent Care",
		desc: "Timely triage and treatment for acute concerns."
	},
	{
		icon: /* @__PURE__ */ jsx(FaFileShield, {}),
		name: "Preventive Care",
		desc: "Screenings, wellness visits, and health coaching."
	}
];
var REQUIREMENTS = [
	"Passionate about improving patient access to quality healthcare",
	"Committed to delivering exceptional virtual care",
	"Ready to expand your professional reach",
	"Comfortable using secure digital healthcare solutions",
	"Dedicated to patient-first, ethical medical practice",
	"Looking for flexibility without compromising quality",
	"Excited to be part of a trusted  healthcare network"
];
var PROCESS_STEPS = [
	{
		icon: /* @__PURE__ */ jsx(FaFileSignature, {}),
		title: "Submit Your Application",
		desc: "Complete a short application with your professional details, medical specialty, and contact information."
	},
	{
		icon: /* @__PURE__ */ jsx(FaClipboardCheck, {}),
		title: "Verify Your Credentials",
		desc: "Our team reviews your medical license, qualifications, and professional credentials to ensure a trusted healthcare network."
	},
	{
		icon: /* @__PURE__ */ jsx(FaComments, {}),
		title: "Complete Your Onboarding",
		desc: "Meet with our Doctor Success Team and get familiar with the platform, consultation workflow, and best practices."
	},
	{
		icon: /* @__PURE__ */ jsx(FaLaptopMedical, {}),
		title: "Activate Your Profile",
		desc: "Once approved, your professional profile goes live, making it easy for eligible patients to connect with you through Humancare Connect."
	},
	{
		icon: /* @__PURE__ */ jsx(FaRocket, {}),
		title: "Start Delivering Virtual Care",
		desc: "Set your availability, manage your schedule, and begin providing secure, HIPAA-compliant virtual consultations while making a meaningful impact on patients lives."
	}
];
var BENEFITS_FEATURES = [
	{
		icon: /* @__PURE__ */ jsx(FaClock, {}),
		title: "Flexible Scheduling",
		desc: "Set your own availability and provide virtual consultations at times that fit your professional and personal commitments."
	},
	{
		icon: /* @__PURE__ */ jsx(FaGlobe, {}),
		title: "U.S. Patient Reach",
		desc: "Expand your practice by connecting with patients across the U.S. through one trusted telemedicine platform."
	},
	{
		icon: /* @__PURE__ */ jsx(FaShieldHalved, {}),
		title: "HIPAA-Compliant Platform",
		desc: "Conduct secure virtual consultations using encrypted technology built to protect patient privacy and sensitive health information."
	},
	{
		icon: /* @__PURE__ */ jsx(FaHeadset, {}),
		title: "Dedicated Doctor Support",
		desc: "Our Doctor Success Team is here to assist you with onboarding, technical guidance, and ongoing platform support."
	},
	{
		icon: /* @__PURE__ */ jsx(FaLaptopMedical, {}),
		title: "Modern Telemedicine Technology",
		desc: "Experience an intuitive platform designed to simplify virtual consultations and create a seamless experience for both doctors and patients."
	},
	{
		icon: /* @__PURE__ */ jsx(FaUserDoctor, {}),
		title: "Clinical Independence",
		desc: "Maintain complete control over your medical decisions while delivering personalized, patient-centered care."
	},
	{
		icon: /* @__PURE__ */ jsx(FaUsers, {}),
		title: "Grow Your Professional Presence",
		desc: "Strengthen your digital practice and connect with more patients through a trusted healthcare network."
	},
	{
		icon: /* @__PURE__ */ jsx(FaHeart, {}),
		title: "Meaningful Patient Impact",
		desc: "Help make quality healthcare more accessible by providing timely, compassionate care to patients wherever they are."
	}
];
var DOCTOR_FAQS = [
	{
		title: "Application & Verification",
		items: [
			{
				question: "Who can apply to become a partner doctor with Humancare Connect?",
				answer: "Licensed physicians and qualified healthcare professionals who meet the applicable licensing and credential requirements can apply to join our telemedicine network."
			},
			{
				question: "How do I apply?",
				answer: "Simply complete the online application form with your professional details. Our Doctor Success Team will review your application and guide you through the next steps."
			},
			{
				question: "What documents will I need?",
				answer: "You'll typically need a valid medical license, professional identification, relevant certifications, and any supporting documents required for credential verification."
			},
			{
				question: "How does the credential verification process work?",
				answer: "Our team carefully reviews your medical credentials and professional standing to help maintain a trusted network of healthcare professionals."
			}
		]
	},
	{
		title: "Practice & Flexibility",
		items: [
			{
				question: "Can I continue working at my clinic or hospital?",
				answer: "Yes. Humancare Connect is designed to complement your existing practice, allowing you to offer virtual consultations alongside your regular professional commitments."
			},
			{
				question: "Can I choose my own consultation schedule?",
				answer: "Absolutely. You decide when you're available and can update your schedule based on your professional and personal commitments."
			},
			{
				question: "Do I need previous telemedicine experience?",
				answer: "No. Whether you're new to virtual care or already experienced, our onboarding process helps you become familiar with the platform."
			},
			{
				question: "What medical specialties are welcome?",
				answer: "Humancare Connect welcomes healthcare professionals from a wide range of medical specialties, depending on licensing and platform requirements."
			}
		]
	},
	{
		title: "Security & Consultation",
		items: [
			{
				question: "Is the platform HIPAA compliant?",
				answer: "Yes. Humancare Connect uses HIPAA-compliant technology with secure encryption and privacy-focused features to help protect patient health information."
			},
			{
				question: "How do virtual consultations take place?",
				answer: "Consultations are conducted through our secure telemedicine platform using video, audio, or other supported communication methods."
			},
			{
				question: "Can I provide consultations from home?",
				answer: "Yes. As long as you have a secure internet connection and a private environment suitable for patient consultations, you can practice from virtually anywhere."
			},
			{
				question: "What technology do I need?",
				answer: "A computer or laptop with a webcam and microphone, along with a stable high-speed internet connection, is recommended for the best consultation experience."
			}
		]
	},
	{
		title: "Support & Commitments",
		items: [
			{
				question: "Will I receive onboarding support?",
				answer: "Yes. Our Doctor Success Team guides onboarding and is available to assist you with platform-related questions."
			},
			{
				question: "Can I update my availability later?",
				answer: "Yes. You can modify your consultation availability whenever needed to fit your changing schedule."
			},
			{
				question: "Will I have access to technical support?",
				answer: "Yes. Our support team is available to help with technical issues and platform-related assistance whenever you need it."
			},
			{
				question: "Is there a long-term commitment?",
				answer: "No. You have the flexibility to manage your participation according to your professional availability and preferences."
			}
		]
	},
	{
		title: "Privacy & Growth",
		items: [
			{
				question: "How is patient privacy protected?",
				answer: "Patient information is safeguarded through secure technologies, encrypted communication, and privacy-focused platform practices."
			},
			{
				question: "Can I grow my professional presence on Humancare Connect?",
				answer: "Yes. By maintaining a complete professional profile and consistently delivering high-quality patient care, you can strengthen your visibility within the platform."
			},
			{
				question: "What makes Humancare Connect different?",
				answer: "Humancare Connect combines secure technology, flexible scheduling, dedicated physician support, and a patient-first approach to help healthcare professionals deliver exceptional virtual care."
			},
			{
				question: "How soon can I start consulting?",
				answer: "Once your application, credential verification, and onboarding are successfully completed, you'll be ready to begin offering virtual consultations."
			},
			{
				question: "Who can I contact if I have additional questions?",
				answer: "Our Doctor Success Team is always available to answer your questions and guide you through every stage of your journey with Humancare Connect."
			}
		]
	}
];
var INITIAL_FORM_STATE = {
	fullName: "",
	email: "",
	phone: "",
	specialty: "",
	license: "",
	experience: "",
	states: "",
	message: ""
};
var fadeUp = {
	hidden: {
		opacity: 0,
		y: 28
	},
	show: {
		opacity: 1,
		y: 0,
		transition: {
			duration: .6,
			ease: "easeOut"
		}
	}
};
var staggerContainer = {
	hidden: {},
	show: { transition: { staggerChildren: .08 } }
};
function FeatureCard({ icon, title, desc }) {
	return /* @__PURE__ */ jsxs(motion.div, {
		className: "dc-card dc-feature-card",
		variants: fadeUp,
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "dc-icon-badge",
				children: icon
			}),
			/* @__PURE__ */ jsx("h3", { children: title }),
			/* @__PURE__ */ jsx("p", { children: desc })
		]
	});
}
function ChecklistItem({ text }) {
	return /* @__PURE__ */ jsxs("li", {
		className: "dc-checklist-item",
		children: [/* @__PURE__ */ jsx(FaCircleCheck, {
			className: "dc-check-icon",
			"aria-hidden": "true"
		}), /* @__PURE__ */ jsx("span", { children: text })]
	});
}
function TimelineStep({ step, index, total }) {
	return /* @__PURE__ */ jsxs(motion.div, {
		className: "dc-timeline-step",
		variants: fadeUp,
		children: [/* @__PURE__ */ jsxs("div", {
			className: "dc-timeline-marker",
			children: [/* @__PURE__ */ jsx("div", {
				className: "dc-timeline-icon",
				children: step.icon
			}), index < total - 1 && /* @__PURE__ */ jsx("div", {
				className: "dc-timeline-line",
				"aria-hidden": "true"
			})]
		}), /* @__PURE__ */ jsxs("div", {
			className: "dc-timeline-content",
			children: [
				/* @__PURE__ */ jsxs("span", {
					className: "dc-timeline-step-number",
					children: ["Step ", index + 1]
				}),
				/* @__PURE__ */ jsx("h4", { children: step.title }),
				/* @__PURE__ */ jsx("p", { children: step.desc })
			]
		})]
	});
}
function BenefitTile({ icon, title, desc }) {
	return /* @__PURE__ */ jsxs(motion.div, {
		className: "dc-benefit-tile",
		variants: fadeUp,
		children: [/* @__PURE__ */ jsx("div", {
			className: "dc-icon-badge dc-icon-badge--sm",
			children: icon
		}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h4", { children: title }), /* @__PURE__ */ jsx("p", { children: desc })] })]
	});
}
var RESUME_EXTENSIONS = [
	".pdf",
	".doc",
	".docx"
];
var MAX_RESUME_SIZE = 5 * 1024 * 1024;
var EMAIL_RE = /^\S+@\S+\.\S+$/;
function validateApplication(formData, resume) {
	if ([
		"fullName",
		"email",
		"phone",
		"specialty",
		"license",
		"experience",
		"states"
	].some((key) => !String(formData[key]).trim())) return "Please fill in all required fields.";
	if (!EMAIL_RE.test(formData.email.trim())) return "Enter a valid email address.";
	if (!resume) return "Please attach your resume / CV.";
	const ext = resume.name.slice(resume.name.lastIndexOf(".")).toLowerCase();
	if (!RESUME_EXTENSIONS.includes(ext)) return "Resume must be a PDF, DOC or DOCX file.";
	if (resume.size > MAX_RESUME_SIZE) return "Resume is too large. Maximum size is 5 MB.";
	return "";
}
function ApplicationForm() {
	const [formData, setFormData] = useState(INITIAL_FORM_STATE);
	const [fileName, setFileName] = useState("");
	const [resume, setResume] = useState(null);
	const [submitting, setSubmitting] = useState(false);
	const [submitError, setSubmitError] = useState("");
	const [submitted, setSubmitted] = useState(false);
	const handleChange = (e) => {
		const { name, value } = e.target;
		setFormData((prev) => ({
			...prev,
			[name]: value
		}));
	};
	const handleFileChange = (e) => {
		const file = e.target.files?.[0];
		setFileName(file ? file.name : "");
		setResume(file || null);
	};
	const handleSubmit = async (e) => {
		e.preventDefault();
		if (submitting) return;
		const validationError = validateApplication(formData, resume);
		if (validationError) {
			setSubmitError(validationError);
			return;
		}
		const payload = new FormData();
		payload.append("fullName", formData.fullName.trim());
		payload.append("email", formData.email.trim());
		payload.append("phone", formData.phone.trim());
		payload.append("specialty", formData.specialty);
		payload.append("medicalLicenseNumber", formData.license.trim());
		payload.append("yearsOfExperience", String(formData.experience).trim());
		payload.append("statesLicensedIn", formData.states.trim());
		payload.append("practiceDescription", formData.message.trim());
		payload.append("resume", resume);
		setSubmitError("");
		setSubmitting(true);
		try {
			const { data } = await api.post("/api/careers/apply", payload);
			if (data.success) {
				setFormData(INITIAL_FORM_STATE);
				setFileName("");
				setResume(null);
				setSubmitted(true);
			} else setSubmitError(data.message || "We couldn't submit your application. Please try again.");
		} catch (error) {
			setSubmitError(error.response?.data?.message || "Unable to submit your application right now. Please check your connection and try again.");
		} finally {
			setSubmitting(false);
		}
	};
	if (submitted) return /* @__PURE__ */ jsxs(motion.div, {
		className: "dc-form-success",
		initial: {
			opacity: 0,
			y: 12
		},
		animate: {
			opacity: 1,
			y: 0
		},
		transition: {
			duration: .4,
			ease: "easeOut"
		},
		children: [
			/* @__PURE__ */ jsx(FaCircleCheck, { "aria-hidden": "true" }),
			/* @__PURE__ */ jsx("h3", { children: "Application Submitted Successfully!" }),
			/* @__PURE__ */ jsx("p", { children: "Thank you for your application. Our team will review your information and get back to you if there is a suitable opportunity." })
		]
	});
	return /* @__PURE__ */ jsxs("form", {
		className: "dc-form",
		onSubmit: handleSubmit,
		noValidate: true,
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "dc-form-grid",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "dc-form-group",
						children: [/* @__PURE__ */ jsx("label", {
							htmlFor: "fullName",
							children: "Full Name"
						}), /* @__PURE__ */ jsx("input", {
							id: "fullName",
							name: "fullName",
							type: "text",
							required: true,
							value: formData.fullName,
							onChange: handleChange,
							placeholder: "Dr. Jane Smith",
							autoComplete: "name"
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-form-group",
						children: [/* @__PURE__ */ jsx("label", {
							htmlFor: "email",
							children: "Email Address"
						}), /* @__PURE__ */ jsx("input", {
							id: "email",
							name: "email",
							type: "email",
							required: true,
							value: formData.email,
							onChange: handleChange,
							placeholder: "jane.smith@email.com",
							autoComplete: "email"
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-form-group",
						children: [/* @__PURE__ */ jsx("label", {
							htmlFor: "phone",
							children: "Phone Number"
						}), /* @__PURE__ */ jsx("input", {
							id: "phone",
							name: "phone",
							type: "tel",
							required: true,
							value: formData.phone,
							onChange: handleChange,
							placeholder: "(555) 123-4567",
							autoComplete: "tel"
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-form-group",
						children: [/* @__PURE__ */ jsx("label", {
							htmlFor: "specialty",
							children: "Specialty"
						}), /* @__PURE__ */ jsxs("select", {
							id: "specialty",
							name: "specialty",
							required: true,
							value: formData.specialty,
							onChange: handleChange,
							children: [
								/* @__PURE__ */ jsx("option", {
									value: "",
									disabled: true,
									children: "Select your specialty"
								}),
								SPECIALTIES.map((s) => /* @__PURE__ */ jsx("option", {
									value: s.name,
									children: s.name
								}, s.name)),
								/* @__PURE__ */ jsx("option", {
									value: "Other",
									children: "Other"
								})
							]
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-form-group",
						children: [/* @__PURE__ */ jsx("label", {
							htmlFor: "license",
							children: "Medical License Number"
						}), /* @__PURE__ */ jsx("input", {
							id: "license",
							name: "license",
							type: "text",
							required: true,
							value: formData.license,
							onChange: handleChange,
							placeholder: "License #"
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-form-group",
						children: [/* @__PURE__ */ jsx("label", {
							htmlFor: "experience",
							children: "Years of Experience"
						}), /* @__PURE__ */ jsx("input", {
							id: "experience",
							name: "experience",
							type: "number",
							min: "0",
							required: true,
							value: formData.experience,
							onChange: handleChange,
							placeholder: "e.g. 8"
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-form-group dc-form-group--full",
						children: [/* @__PURE__ */ jsx("label", {
							htmlFor: "states",
							children: "State(s) Licensed In"
						}), /* @__PURE__ */ jsx("input", {
							id: "states",
							name: "states",
							type: "text",
							required: true,
							value: formData.states,
							onChange: handleChange,
							placeholder: "e.g. California, Texas, New York"
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-form-group dc-form-group--full",
						children: [/* @__PURE__ */ jsx("label", {
							htmlFor: "resume",
							children: "Resume / CV"
						}), /* @__PURE__ */ jsxs("div", {
							className: "dc-form-file-wrap",
							children: [/* @__PURE__ */ jsxs("label", {
								className: "dc-form-file",
								htmlFor: "resume",
								children: [/* @__PURE__ */ jsx(FaCloudArrowUp, { "aria-hidden": "true" }), /* @__PURE__ */ jsx("span", { children: fileName || "Upload your resume (PDF or DOC)" })]
							}), /* @__PURE__ */ jsx("input", {
								id: "resume",
								name: "resume",
								type: "file",
								accept: ".pdf,.doc,.docx",
								className: "dc-form-file-input",
								onChange: handleFileChange
							})]
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "dc-form-group dc-form-group--full",
						children: [/* @__PURE__ */ jsx("label", {
							htmlFor: "message",
							children: "Tell us about your practice (optional)"
						}), /* @__PURE__ */ jsx("textarea", {
							id: "message",
							name: "message",
							rows: "4",
							value: formData.message,
							onChange: handleChange,
							placeholder: "Share your background, availability, or anything else we should know."
						})]
					})
				]
			}),
			submitError && /* @__PURE__ */ jsx("p", {
				className: "dc-form-error",
				role: "alert",
				children: submitError
			}),
			/* @__PURE__ */ jsxs("button", {
				type: "submit",
				className: "dc-btn dc-btn--primary dc-btn--lg dc-form-submit",
				disabled: submitting,
				"aria-busy": submitting,
				children: [
					submitting ? "Submitting…" : "Submit Application",
					" ",
					/* @__PURE__ */ jsx(FaArrowRight, { "aria-hidden": "true" })
				]
			}),
			/* @__PURE__ */ jsx("p", {
				className: "dc-form-note",
				children: "By submitting, you agree to be contacted by our recruitment team regarding this application."
			})
		]
	});
}
function DoctorCareers() {
	const [activeSlide, setActiveSlide] = useState(0);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(SEO, {}), /* @__PURE__ */ jsxs("div", {
		className: "doctor-careers-page",
		children: [
			/* @__PURE__ */ jsx("section", { children: /* @__PURE__ */ jsx("div", {
				className: "corp-hero doctor-careers-hero",
				children: /* @__PURE__ */ jsxs("div", {
					className: "corp-hero-inner",
					children: [/* @__PURE__ */ jsx("h1", { children: "The Future of Healthcare Needs Doctors Like You." }), /* @__PURE__ */ jsx("p", { children: "Join a trusted telemedicine platform built for licensed healthcare professionals who want to make a greater impact. Humancare Connect helps doctors connect with patients through secure virtual consultations, giving you the flexibility to practice from anywhere while delivering timely, high-quality care." })]
				})
			}) }),
			/* @__PURE__ */ jsx("section", {
				className: "dc-section",
				id: "why-join",
				children: /* @__PURE__ */ jsxs("div", {
					className: "dc-container",
					children: [/* @__PURE__ */ jsxs(motion.div, {
						className: "dc-section-header",
						initial: "hidden",
						whileInView: "show",
						viewport: {
							once: true,
							amount: .3
						},
						variants: fadeUp,
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "dc-eyebrow",
								children: "WHY DOCTORS CHOOSE HUMANCARE CONNECT"
							}),
							/* @__PURE__ */ jsx("h2", { children: "Built Around the Way Modern Doctors Practice" }),
							/* @__PURE__ */ jsx("p", { children: "Healthcare is evolving, and so is the way doctors connect with patients. Humancare Connect combines flexible virtual care, secure technology, and dedicated support to help you deliver exceptional healthcare wherever your expertise is needed." })
						]
					}), /* @__PURE__ */ jsx(motion.div, {
						className: "dc-grid dc-grid--3",
						initial: "hidden",
						whileInView: "show",
						viewport: {
							once: true,
							amount: .15
						},
						variants: staggerContainer,
						children: WHY_JOIN.map((item) => /* @__PURE__ */ jsx(FeatureCard, { ...item }, item.title))
					})]
				})
			}),
			/* @__PURE__ */ jsx("section", {
				className: "dc-section dc-section--muted",
				children: /* @__PURE__ */ jsxs("div", {
					className: "dc-container dc-about-grid",
					children: [/* @__PURE__ */ jsx(motion.div, {
						className: "dc-about-image",
						initial: {
							opacity: 0,
							x: -24
						},
						whileInView: {
							opacity: 1,
							x: 0
						},
						viewport: {
							once: true,
							amount: .3
						},
						transition: {
							duration: .6,
							ease: "easeOut"
						},
						children: /* @__PURE__ */ jsx("img", {
							decoding: "async",
							src: Network_Trusted_by_Doctors_default,
							alt: "Network Trusted by Doctors",
							width: "1226",
							height: "968",
							loading: "lazy"
						})
					}), /* @__PURE__ */ jsxs(motion.div, {
						className: "dc-about-content",
						initial: "hidden",
						whileInView: "show",
						viewport: {
							once: true,
							amount: .3
						},
						variants: staggerContainer,
						children: [
							/* @__PURE__ */ jsx(motion.span, {
								className: "dc-eyebrow",
								variants: fadeUp,
								children: "ABOUT WORKING WITH HUMANCARE CONNECT"
							}),
							/* @__PURE__ */ jsx(motion.h2, {
								variants: fadeUp,
								children: "Join the Network Trusted by Doctors Who Want to Make a Bigger Impact."
							}),
							/* @__PURE__ */ jsxs(motion.p, {
								variants: fadeUp,
								children: [
									"Your expertise deserves a platform that respects your profession. Humancare Connect combines secure HIPAA-compliant technology, a patient-first approach, and dedicated physician support to help you deliver exceptional virtual care with confidence. Whether you're expanding your practice or embracing the future of healthcare, you'll be joining a community committed to clinical excellence, professional independence, and better patient outcomes.",
									/* @__PURE__ */ jsx("br", {}),
									/* @__PURE__ */ jsx("br", {}),
									"What You'll Experience"
								]
							}),
							/* @__PURE__ */ jsx(motion.ul, {
								className: "dc-checklist",
								variants: fadeUp,
								children: BENEFITS_CHECKLIST.map((text) => /* @__PURE__ */ jsx(ChecklistItem, { text }, text))
							})
						]
					})]
				})
			}),
			/* @__PURE__ */ jsx("section", {
				className: "dc-section",
				id: "apply",
				children: /* @__PURE__ */ jsxs("div", {
					className: "dc-container dc-application-container",
					children: [/* @__PURE__ */ jsxs(motion.div, {
						className: "dc-section-header",
						initial: "hidden",
						whileInView: "show",
						viewport: {
							once: true,
							amount: .3
						},
						variants: fadeUp,
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "dc-eyebrow",
								children: "JOIN OUR DOCTOR NETWORK"
							}),
							/* @__PURE__ */ jsx("h2", { children: "Start Your Application" }),
							/* @__PURE__ */ jsx("p", { children: "Take the first step toward joining Humancare Connect's network of licensed healthcare professionals. Submit your application below, and our team will be in touch to guide you through the next steps." })
						]
					}), /* @__PURE__ */ jsx(motion.div, {
						className: "dc-application-form-wrap",
						initial: {
							opacity: 0,
							y: 24
						},
						whileInView: {
							opacity: 1,
							y: 0
						},
						viewport: {
							once: true,
							amount: .15
						},
						transition: {
							duration: .5,
							ease: "easeOut"
						},
						children: /* @__PURE__ */ jsx(ApplicationForm, {})
					})]
				})
			}),
			/* @__PURE__ */ jsx("section", {
				className: "dc-section dc-section--muted",
				children: /* @__PURE__ */ jsxs("div", {
					className: "dc-container dc-requirements-grid",
					children: [/* @__PURE__ */ jsxs(motion.div, {
						initial: "hidden",
						whileInView: "show",
						viewport: {
							once: true,
							amount: .3
						},
						variants: staggerContainer,
						children: [
							/* @__PURE__ */ jsx(motion.span, {
								className: "dc-eyebrow",
								variants: fadeUp,
								children: "JOIN OUR DOCTOR COMMUNITY"
							}),
							/* @__PURE__ */ jsx(motion.h2, {
								variants: fadeUp,
								children: "If This Sounds Like You, Let's Build the Future of Healthcare Together."
							}),
							/* @__PURE__ */ jsx(motion.p, {
								variants: fadeUp,
								children: "We're looking for healthcare professionals who believe great care shouldn't be limited by location. If you're committed to clinical excellence, compassionate care, and embracing the future of medicine, Humancare Connect is the right place for you."
							})
						]
					}), /* @__PURE__ */ jsx(motion.ul, {
						className: "dc-checklist dc-checklist--card",
						initial: "hidden",
						whileInView: "show",
						viewport: {
							once: true,
							amount: .15
						},
						variants: staggerContainer,
						children: REQUIREMENTS.map((text) => /* @__PURE__ */ jsx(ChecklistItem, { text }, text))
					})]
				})
			}),
			/* @__PURE__ */ jsx("section", {
				className: "dc-section",
				children: /* @__PURE__ */ jsxs("div", {
					className: "dc-container",
					children: [/* @__PURE__ */ jsxs(motion.div, {
						className: "dc-section-header",
						initial: "hidden",
						whileInView: "show",
						viewport: {
							once: true,
							amount: .3
						},
						variants: fadeUp,
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "dc-eyebrow",
								children: "HOW IT WORKS"
							}),
							/* @__PURE__ */ jsx("h2", { children: "Your Journey to Becoming a Partner Doctor" }),
							/* @__PURE__ */ jsx("p", { children: "Joining Humancare Connect is straightforward. From the onboarding application, our team supports you every step of the way so you can start delivering exceptional virtual care with confidence." })
						]
					}), /* @__PURE__ */ jsx(motion.div, {
						className: "dc-timeline",
						initial: "hidden",
						whileInView: "show",
						viewport: {
							once: true,
							amount: .1
						},
						variants: staggerContainer,
						children: PROCESS_STEPS.map((step, idx) => /* @__PURE__ */ jsx(TimelineStep, {
							step,
							index: idx,
							total: PROCESS_STEPS.length
						}, step.title))
					})]
				})
			}),
			/* @__PURE__ */ jsx("section", {
				className: "dc-section dc-section--muted",
				children: /* @__PURE__ */ jsxs("div", {
					className: "dc-container",
					children: [/* @__PURE__ */ jsxs(motion.div, {
						className: "dc-section-header",
						initial: "hidden",
						whileInView: "show",
						viewport: {
							once: true,
							amount: .3
						},
						variants: fadeUp,
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "dc-eyebrow",
								children: "BENEFITS OF JOINING"
							}),
							/* @__PURE__ */ jsx("h2", { children: "Everything You Need to Deliver Exceptional Virtual Care" }),
							/* @__PURE__ */ jsxs("p", { children: ["Join a platform designed to help you focus on what matters most: your patients. From secure technology to dedicated support, Humancare Connect empowers you to practice with confidence.", " "] })
						]
					}), /* @__PURE__ */ jsx(motion.div, {
						className: "dc-benefit-list",
						initial: "hidden",
						whileInView: "show",
						viewport: {
							once: true,
							amount: .1
						},
						variants: staggerContainer,
						children: BENEFITS_FEATURES.map((item) => /* @__PURE__ */ jsx(BenefitTile, { ...item }, item.title))
					})]
				})
			}),
			/* @__PURE__ */ jsx(FAQ, {
				badge: "FAQ",
				title: "Common questions from physicians",
				description: "Everything you need to know about joining and practicing with Humancare Connect. Can't find an answer? Contact our Doctor Success Team.",
				sections: DOCTOR_FAQS.map((group) => ({
					title: group.title,
					items: group.items.map((item) => ({
						question: item.question,
						answer: item.answer
					}))
				}))
			}),
			/* @__PURE__ */ jsx("section", {
				className: "dc-section dc-final-cta-section",
				id: "get-started",
				children: /* @__PURE__ */ jsx("div", {
					className: "dc-container",
					children: /* @__PURE__ */ jsxs(motion.div, {
						className: "dc-final-cta-card",
						initial: {
							opacity: 0,
							y: 28
						},
						whileInView: {
							opacity: 1,
							y: 0
						},
						viewport: {
							once: true,
							amount: .3
						},
						transition: {
							duration: .6,
							ease: "easeOut"
						},
						children: [/* @__PURE__ */ jsx("div", {
							className: "dc-final-cta-glow",
							"aria-hidden": "true"
						}), /* @__PURE__ */ jsxs("div", {
							className: "dc-final-cta-inner",
							children: [/* @__PURE__ */ jsx(motion.h2, {
								initial: "hidden",
								whileInView: "show",
								viewport: {
									once: true,
									amount: .4
								},
								variants: fadeUp,
								children: "The Future of Patient Care Starts With Doctors Like You."
							}), /* @__PURE__ */ jsx(motion.p, {
								initial: "hidden",
								whileInView: "show",
								viewport: {
									once: true,
									amount: .4
								},
								variants: fadeUp,
								children: "Join Humancare Connect's trusted network of healthcare professionals and help redefine how quality healthcare is delivered. Practice with confidence through a secure, HIPAA-compliant telemedicine platform built for modern medicine"
							})]
						})]
					})
				})
			})
		]
	})] });
}
//#endregion
export { DoctorCareers as default };
