import { t as child_family_care_services_default } from "./child-family-care-services-Brc1UkTu.js";
import { t as chronic_care_expert_medical_opinion_default } from "./chronic-care-expert-medical-opinion-CtYJBXBs.js";
import { t as eye_ear_bone_specialty_care_default } from "./eye-ear-bone-specialty-care--9NRJ0cc.js";
import { t as general_everyday_healthcare_services_default } from "./general-everyday-healthcare-services-CFFb5SwG.js";
import { t as mens_health_wellness_services_default } from "./mens-health-wellness-services-DS8Mq_ak.js";
import { t as womens_healthcare_services_default } from "./womens-healthcare-services-BRrO8orM.js";
import { t as sexual_health_treatment_services_default } from "./sexual-health-treatment-services-eaXyzyuQ.js";
import { t as mental_health_counseling_services_default } from "./mental-health-counseling-services-C638L_uS.js";
import { t as adolescent_medicine_healthcare_services_default } from "./adolescent-medicine-healthcare-services-SmidgyTb.js";
import { t as pediatrics_child_healthcare_services_default } from "./pediatrics-child-healthcare-services-Dg0Lz5pd.js";
import { t as ent_ear_nose_throat_specialist_default } from "./ent-ear-nose-throat-specialist-D22Dt6by.js";
import { t as ophthalmology_eye_care_services_default } from "./ophthalmology-eye-care-services-CtFzCmjr.js";
import { t as orthopedic_bone_joint_care_default } from "./orthopedic-bone-joint-care-MQOnQba1.js";
import { t as neurology_brain_and_nerve_care_default } from "./neurology-brain-and-nerve-care-DuRDRZXU.js";
import { t as behavioral_health_mental_wellness_default } from "./behavioral-health-mental-wellness-CJR5uOIu.js";
import { t as dermatology_skin_care_services_default } from "./dermatology-skin-care-services-B8zUievS.js";
import { t as fever_diagnosis_treatment_services_default } from "./fever-diagnosis-treatment-services-C9cJulUa.js";
import { t as headache_treatment_medical_care_default } from "./headache-treatment-medical-care-36wn8-WW.js";
import { t as cold_cough_treatment_services_default } from "./cold-cough-treatment-services-DQyMfDDV.js";
import { t as chest_pain_medical_evaluation_default } from "./chest-pain-medical-evaluation-DMQyEWn1.js";
import { t as joint_pain_orthopedic_care_default } from "./joint-pain-orthopedic-care-chR2XKgl.js";
import { t as eye_problems_vision_care_services_default } from "./eye-problems-vision-care-services-CULTSemO.js";
import { t as stress_management_mental_wellness_default } from "./stress-management-mental-wellness-BD2Esaes.js";
import { t as skin_issues_dermatology_services_default } from "./skin-issues-dermatology-services-DId9MCxR.js";
import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
//#region src/components/Aa.jsx
function SpecialtiesSection() {
	const [activeTab, setActiveTab] = useState("categories");
	const pillRef = useRef(null);
	const tabRefs = useRef([]);
	const wrapperRef = useRef(null);
	useEffect(() => {
		const pill = pillRef.current;
		const idx = activeTab === "categories" ? 0 : activeTab === "specialties" ? 1 : 2;
		const tab = tabRefs.current[idx];
		const updatePill = () => {
			if (pill && tab) {
				pill.style.width = tab.offsetWidth + "px";
				pill.style.left = tab.offsetLeft + "px";
			}
		};
		const raf = requestAnimationFrame(updatePill);
		const ro = new ResizeObserver(() => requestAnimationFrame(updatePill));
		if (pill && pill.parentElement) ro.observe(pill.parentElement);
		return () => {
			cancelAnimationFrame(raf);
			ro.disconnect();
		};
	}, [activeTab]);
	const { scrollYProgress } = useScroll({
		target: wrapperRef,
		offset: ["start end", "start 0.52"]
	});
	const smoothProgress = useSpring(scrollYProgress, {
		stiffness: 70,
		damping: 18,
		restDelta: .001
	});
	const scale = useTransform(smoothProgress, [0, 1], [.86, 1]);
	const opacity = useTransform(smoothProgress, [
		0,
		.3,
		1
	], [
		0,
		.55,
		1
	]);
	const y = useTransform(smoothProgress, [0, 1], [56, 0]);
	const handleTabChange = (tab) => {
		if (tab === activeTab) return;
		setActiveTab(tab);
	};
	const data = activeTab === "categories" ? [
		{
			img: child_family_care_services_default,
			name: "Child & Family Care",
			alt: "Child and Family Care healthcare services for children and families",
			specialties: "2 Specialties",
			conditions: "8 Conditions",
			path: "/child-and-family-care"
		},
		{
			img: chronic_care_expert_medical_opinion_default,
			name: "Chronic Care ",
			alt: "Specialized chronic disease management and expert medical consultation services",
			specialties: "5 Specialties",
			conditions: "29 Conditions",
			path: "/chronic-care"
		},
		{
			img: eye_ear_bone_specialty_care_default,
			name: "Eye Ear Bone",
			alt: "Eye care, ENT, and orthopedic healthcare services",
			specialties: "3 Specialties",
			conditions: "19 Conditions",
			path: "/eye-ear-bone"
		},
		{
			img: general_everyday_healthcare_services_default,
			name: "General Everyday Care",
			alt: "Primary care and everyday healthcare services",
			specialties: "3 Specialties",
			conditions: "17 Conditions",
			path: "/general-and-everyday-care"
		},
		{
			img: mens_health_wellness_services_default,
			name: "Men Health",
			alt: "Men's health services including preventive care, wellness, and treatment",
			specialties: "2 Specialties",
			conditions: "10 Conditions",
			path: "/mens-health"
		},
		{
			img: womens_healthcare_services_default,
			name: "Women Health",
			alt: "Women's healthcare services including wellness, reproductive, and preventive care",
			specialties: "4 Specialties",
			conditions: "19 Conditions",
			path: "/women-health"
		},
		{
			img: sexual_health_treatment_services_default,
			name: "Sexual Health",
			alt: "Confidential sexual health services, STI care, and reproductive health support",
			specialties: "1 Specialties",
			conditions: "7 Conditions",
			path: "/sexual-health"
		},
		{
			img: mental_health_counseling_services_default,
			name: "Mental Health",
			alt: "Mental health counseling, therapy, and emotional wellness support services",
			specialties: "3 Specialties",
			conditions: "17 Conditions",
			path: "/mental-health"
		}
	] : activeTab === "specialties" ? [
		{
			img: adolescent_medicine_healthcare_services_default,
			name: "Adolescent Medicine",
			alt: "Adolescent medicine healthcare services for teenagers and young adults",
			conditions: "3 Conditions",
			path: "/child-and-family-care/adolescent-medicine"
		},
		{
			img: pediatrics_child_healthcare_services_default,
			name: "Pediatrics",
			alt: "Pediatric healthcare services for infants children and adolescents",
			conditions: "5 Conditions",
			path: "/child-and-family-care/pediatrics"
		},
		{
			img: ent_ear_nose_throat_specialist_default,
			name: "Ear, Nose, Throat",
			alt: "ENT specialist services for ear nose and throat conditions",
			conditions: "7 Conditions",
			path: "/eye-ear-bone/ear-nose-throat"
		},
		{
			img: ophthalmology_eye_care_services_default,
			name: "Opthalmology",
			alt: "Ophthalmology services for eye care vision health and eye diseases",
			conditions: "6 Conditions",
			path: "/eye-ear-bone/ophthalmology"
		},
		{
			img: orthopedic_bone_joint_care_default,
			name: "Orthopedics",
			alt: "Orthopedic services for bone joint muscle and spine conditions",
			conditions: "6 Conditions",
			path: "/eye-ear-bone/orthopedics"
		},
		{
			img: neurology_brain_and_nerve_care_default,
			name: "Family Medicine",
			alt: "Family Medicine specialists provide continuous, personalized healthcare for individuals and families of all ages",
			conditions: "3 Conditions",
			path: "/general-and-everyday-care/family-medicine"
		},
		{
			img: behavioral_health_mental_wellness_default,
			name: "Behaviorial Health",
			alt: "Behavioral health services for mental emotional and psychological wellness",
			conditions: "4 Conditions",
			path: "/mental-health/behavioral-health"
		},
		{
			img: dermatology_skin_care_services_default,
			name: "Dermatology",
			alt: "Dermatology services for skin hair and nail conditions",
			conditions: "12 Conditions",
			path: "/skin-and-hair-care/dermatology"
		}
	] : [
		{
			img: fever_diagnosis_treatment_services_default,
			name: "Fever",
			alt: "Fever diagnosis and treatment services",
			path: "/general-and-everyday-care/general-physician/fever"
		},
		{
			img: headache_treatment_medical_care_default,
			name: "Headache",
			alt: "Headache evaluation and treatment services",
			path: "/general-and-everyday-care/general-physician/headache"
		},
		{
			img: cold_cough_treatment_services_default,
			name: "Cold & Flu",
			alt: "Fever, chills, cough, congestion, body aches, and fatigue caused by common viral infections.",
			path: "/general-and-everyday-care/general-physician/cold-and-flu"
		},
		{
			img: chest_pain_medical_evaluation_default,
			name: "Chest Pain",
			alt: "Chest pain evaluation and medical care services",
			path: "/chronic-care/cardiology/chest-pain"
		},
		{
			img: joint_pain_orthopedic_care_default,
			name: "Joint Pain",
			alt: "Joint pain diagnosis and orthopedic treatment services",
			path: "/joint-pain"
		},
		{
			img: eye_problems_vision_care_services_default,
			name: "Eye Strain",
			alt: "Eye strain diagnosis and vision care services",
			path: "/eye-ear-bone/ophthalmology/eye-strain"
		},
		{
			img: stress_management_mental_wellness_default,
			name: "Stress",
			alt: "Stress management and mental wellness support services",
			path: "/mental-health/psychology-counseling/stress"
		},
		{
			img: skin_issues_dermatology_services_default,
			name: "Skin Rash",
			alt: "Red, itchy, irritated skin",
			path: "/skin-and-hair-care/dermatology/skin-rash"
		}
	];
	const ctaLink = activeTab === "categories" ? "/categories" : activeTab === "specialties" ? "/specialties" : "/conditions";
	const ctaLabel = activeTab === "categories" ? "View All Categories" : activeTab === "specialties" ? "View All Specialties" : "View All Conditions";
	return /* @__PURE__ */ jsx(motion.section, {
		ref: wrapperRef,
		className: "aa-section",
		id: "specialties",
		style: {
			scale,
			opacity,
			y
		},
		children: /* @__PURE__ */ jsxs("div", {
			className: "aa-container",
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "aa-header",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "aa-header-content",
						children: [/* @__PURE__ */ jsx("span", {
							className: "aa-eyebrow",
							children: "Discover Care"
						}), /* @__PURE__ */ jsx("h2", {
							className: "aa-title",
							children: "Discover the Care That's Right for You."
						})]
					}), /* @__PURE__ */ jsxs("div", {
						className: "aa-tabs",
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "aa-pill",
								ref: pillRef
							}),
							/* @__PURE__ */ jsx("button", {
								ref: (el) => tabRefs.current[0] = el,
								className: `aa-tab${activeTab === "categories" ? " aa-tab-active" : ""}`,
								onClick: () => handleTabChange("categories"),
								children: "Categories"
							}),
							/* @__PURE__ */ jsx("button", {
								ref: (el) => tabRefs.current[1] = el,
								className: `aa-tab${activeTab === "specialties" ? " aa-tab-active" : ""}`,
								onClick: () => handleTabChange("specialties"),
								children: "Specialties"
							}),
							/* @__PURE__ */ jsx("button", {
								ref: (el) => tabRefs.current[2] = el,
								className: `aa-tab${activeTab === "conditions" ? " aa-tab-active" : ""}`,
								onClick: () => handleTabChange("conditions"),
								children: "Conditions"
							})
						]
					})]
				}),
				/* @__PURE__ */ jsx("div", {
					className: "aa-grid-wrapper",
					children: /* @__PURE__ */ jsx("div", {
						className: "aa-grid",
						children: data.map((item, index) => /* @__PURE__ */ jsxs(Link, {
							to: item.path || "#",
							className: "aa-card",
							style: { animationDelay: `${index * 55}ms` },
							children: [
								/* @__PURE__ */ jsx("div", {
									className: "aa-card-img",
									children: /* @__PURE__ */ jsx("img", {
										decoding: "async",
										src: item.img,
										alt: item.alt || item.name,
										title: item.name,
										loading: "lazy",
										width: "400",
										height: "300"
									})
								}),
								/* @__PURE__ */ jsx("div", { className: "aa-card-gradient" }),
								/* @__PURE__ */ jsxs("div", {
									className: "aa-card-glass",
									children: [/* @__PURE__ */ jsx("h3", {
										className: "aa-name",
										children: item.name
									}), /* @__PURE__ */ jsx("div", {
										className: "aa-count-wrap",
										children: activeTab === "conditions" ? /* @__PURE__ */ jsx("p", {
											className: "aa-count",
											children: item.count
										}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("p", {
											className: "aa-count",
											children: item.specialties
										}), /* @__PURE__ */ jsx("p", {
											className: "aa-count",
											children: item.conditions
										})] })
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "aa-card-body",
									children: [/* @__PURE__ */ jsx("h3", {
										className: "aa-name",
										children: item.name
									}), activeTab === "conditions" ? /* @__PURE__ */ jsx("p", {
										className: "aa-count",
										children: item.count
									}) : /* @__PURE__ */ jsx("p", {
										className: "aa-count",
										children: item.conditions
									})]
								})
							]
						}, `${activeTab}-${index}`))
					})
				}),
				/* @__PURE__ */ jsx("div", {
					className: "aa-bottom-btn-wrap",
					children: /* @__PURE__ */ jsxs(Link, {
						to: ctaLink,
						className: "aa-bottom-btn",
						children: [/* @__PURE__ */ jsx("span", { children: ctaLabel }), /* @__PURE__ */ jsx("span", {
							className: "aa-btn-arrow",
							children: "→"
						})]
					})
				})
			]
		})
	});
}
//#endregion
export { SpecialtiesSection as default };
