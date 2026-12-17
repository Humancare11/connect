import { t as api } from "./api-Hy3yifFV.js";
import { t as slugify } from "./slug-Czj_LexC.js";
import { o as FAQ, u as SEO } from "../entry-server.js";
import { n as HealthcareIcon } from "./HealthcareIcon-BpWnyyc4.js";
import { t as normalizeAppointmentTree } from "./appointmentTree-CSdCL0mn.js";
import { t as RetryButton } from "./RetryButton-CH53e589.js";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/AppointmentBooking.jsx
function escapeRegExp(str) {
	return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function matchQuery(text, q) {
	if (!q) return true;
	if (!text) return false;
	return new RegExp(`\\b${escapeRegExp(q)}`, "i").test(text);
}
function buildFlatHelpers(tree) {
	const specialties = [];
	const conditions = [];
	tree.forEach((cat) => cat.specialties.forEach((s) => {
		specialties.push({
			...s,
			catId: cat.id,
			catLabel: cat.label
		});
		s.conditions.forEach(([name, icon]) => conditions.push({
			name,
			icon,
			to: s.name,
			catId: cat.id,
			catLabel: cat.label,
			cost: s.cost,
			currency: s.currency,
			priceAvailable: s.priceAvailable,
			priceMessage: s.priceMessage
		}));
	}));
	return {
		specialties,
		conditions
	};
}
function Breadcrumb({ items, onNavigate }) {
	return /* @__PURE__ */ jsx("div", {
		className: "hcc-breadcrumb",
		children: items.map((item, i) => /* @__PURE__ */ jsxs("span", {
			className: "hcc-bc-item",
			children: [i > 0 && /* @__PURE__ */ jsx("span", {
				className: "hcc-bc-sep",
				children: ">"
			}), i < items.length - 1 ? /* @__PURE__ */ jsx("button", {
				className: "hcc-bc-link",
				onClick: () => onNavigate(i),
				children: item
			}) : /* @__PURE__ */ jsx("span", {
				className: "hcc-bc-current",
				children: item
			})]
		}, i))
	});
}
var APPOINTMENT_FAQS = [
	{
		title: "Finding a Doctor",
		items: [
			{
				question: "How do I choose the right online doctor for my symptoms?",
				answer: "You can find the right online doctor by reviewing provider specialties, areas of expertise, experience, and availability. Choosing a doctor who matches your health concerns helps ensure you receive personalized and appropriate care."
			},
			{
				question: "Can I search for doctors by specialty?",
				answer: "Yes. Humancare Connect allows you to search for providers based on medical specialty, helping you find the right doctor for your specific health needs."
			},
			{
				question: "Can I view a doctor’s qualifications before booking an appointment?",
				answer: "Yes. You can review provider information, professional background, specialties, and available appointment times before selecting your doctor."
			},
			{
				question: "How do I know which specialist I need?",
				answer: "If you are unsure which provider is right for your symptoms, you can explore available specialties or get assistance in choosing the most appropriate healthcare professional."
			}
		]
	},
	{
		title: "Booking & Availability",
		items: [
			{
				question: "Can I choose a specific doctor for my virtual appointment?",
				answer: "Yes. You can select your preferred healthcare provider based on specialty, availability, and your personal healthcare preferences."
			},
			{
				question: "What information should I provide when booking an online doctor appointment?",
				answer: "You may be asked to share basic details such as your symptoms, medical history, current medications, and the reason for your visit to help your provider prepare for the consultation."
			},
			{
				question: "How can I prepare for my first online doctor visit?",
				answer: "Before your appointment, make sure you have a stable internet connection, a quiet environment, your medical information, medication list, and any questions you want to discuss."
			},
			{
				question: "Can I book an appointment for a future date and time?",
				answer: "Yes. You can choose from available appointment slots and schedule a virtual doctor visit at a time that works best for your schedule."
			}
		]
	},
	{
		title: "Rescheduling & Records",
		items: [
			{
				question: "Can I reschedule or cancel my online appointment?",
				answer: "Yes. Online appointment management allows you to modify or cancel your appointment in accordance with the platform’s scheduling policies."
			},
			{
				question: "Will my doctor have access to my previous medical information?",
				answer: "You can share relevant medical records, previous diagnoses, medications, and test results to help your provider better understand your healthcare needs."
			},
			{
				question: "Can I upload reports or medical documents before my appointment?",
				answer: "Yes. Digital healthcare platforms may allow patients to securely upload medical records, lab reports, prescriptions, and other relevant documents before a consultation."
			},
			{
				question: "What happens after my online doctor appointment is completed?",
				answer: "After your consultation, your provider may share treatment recommendations, prescriptions when appropriate, follow-up instructions, or suggest additional medical evaluation if needed."
			}
		]
	},
	{
		title: "Care & Follow-Up",
		items: [
			{
				question: "Can I schedule follow-up appointments with the same doctor?",
				answer: "Yes. When available, you can continue your care journey by scheduling follow-up appointments with the same provider for continuity of care."
			},
			{
				question: "Can family members have separate appointments with different doctors?",
				answer: "Yes. Family members can book individual appointments with healthcare providers based on their own symptoms and medical requirements."
			},
			{
				question: "How do I find available doctors near my preferred appointment time?",
				answer: "You can search for available providers, compare schedules, and select a doctor whose appointment times best match your availability."
			},
			{
				question: "Why book your online doctor appointment through Humancare Connect?",
				answer: "Humancare Connect makes it simple to find qualified healthcare providers, compare available doctors, choose convenient appointment times, and receive secure virtual care tailored to your health needs."
			}
		]
	}
];
function Ab() {
	const navigate = useNavigate();
	const { catSlug, specSlug } = useParams();
	const { state: locationState } = useLocation();
	const [appointmentTree, setAppointmentTree] = useState([]);
	const [treeLoading, setTreeLoading] = useState(true);
	const [treeError, setTreeError] = useState("");
	const [drillLevel, setDrillLevel] = useState("cat");
	const [activeCat, setActiveCat] = useState(null);
	const [activeSpec, setActiveSpec] = useState(null);
	const [browseTab, setBrowseTab] = useState(() => locationState?.tab === "cond" || locationState?.tab === "spec" ? locationState.tab : null);
	useEffect(() => {
		setBrowseTab(locationState?.tab === "cond" || locationState?.tab === "spec" ? locationState.tab : null);
	}, [locationState]);
	const [query, setQuery] = useState("");
	const [searchFocused, setSearchFocused] = useState(false);
	const searchWrapRef = useRef(null);
	const fetchAppointmentTree = useCallback(async ({ silent = false } = {}) => {
		if (!silent) setTreeLoading(true);
		try {
			setAppointmentTree(normalizeAppointmentTree((await api.get("/api/appointment-tree")).data));
			setTreeError("");
		} catch (err) {
			setTreeError(err.response?.data?.msg || "Unable to load healthcare categories.");
		} finally {
			if (!silent) setTreeLoading(false);
		}
	}, []);
	useEffect(() => {
		fetchAppointmentTree();
	}, [fetchAppointmentTree]);
	useEffect(() => {
		const refresh = () => fetchAppointmentTree({ silent: true });
		const intervalId = window.setInterval(refresh, 3e4);
		window.addEventListener("focus", refresh);
		return () => {
			window.clearInterval(intervalId);
			window.removeEventListener("focus", refresh);
		};
	}, [fetchAppointmentTree]);
	const enrichedTree = useMemo(() => {
		return appointmentTree.map((cat) => {
			const price = Number(cat.price);
			const priceAvailable = Number.isFinite(price) && price > 0;
			return {
				...cat,
				currency: "USD",
				specialties: cat.specialties.map((specialty) => ({
					...specialty,
					cost: priceAvailable ? price : void 0,
					currency: "USD",
					priceAvailable,
					priceMessage: "No valid database price is configured for this category."
				}))
			};
		});
	}, [appointmentTree]);
	useEffect(() => {
		if (!activeCat) return;
		const refreshedCat = enrichedTree.find((cat) => cat.id === activeCat.id);
		if (!refreshedCat) {
			setActiveCat(null);
			setActiveSpec(null);
			setDrillLevel("cat");
			return;
		}
		setActiveCat(refreshedCat);
		if (activeSpec) {
			const refreshedSpec = refreshedCat.specialties.find((spec) => spec.id === activeSpec.id);
			if (refreshedSpec) setActiveSpec({
				...refreshedSpec,
				catId: refreshedCat.id,
				catLabel: refreshedCat.label
			});
			else {
				setActiveSpec(null);
				setDrillLevel("spec");
			}
		}
	}, [
		enrichedTree,
		activeCat?.id,
		activeSpec?.id
	]);
	useEffect(() => {
		if (treeLoading) return;
		if (!catSlug) {
			if (drillLevel !== "cat" && !browseTab) {
				setActiveCat(null);
				setActiveSpec(null);
				setDrillLevel("cat");
			}
			return;
		}
		const cat = enrichedTree.find((c) => slugify(c.label) === catSlug);
		if (!cat) {
			navigate("/appointment-booking", { replace: true });
			return;
		}
		if (!specSlug) {
			setActiveCat(cat);
			setActiveSpec(null);
			setDrillLevel("spec");
			return;
		}
		const spec = cat.specialties.find((s) => slugify(s.name) === specSlug);
		if (!spec) {
			navigate(`/appointment-booking/${catSlug}`, { replace: true });
			return;
		}
		setActiveCat(cat);
		setActiveSpec({
			...spec,
			catId: cat.id,
			catLabel: cat.label
		});
		setDrillLevel("cond");
	}, [
		treeLoading,
		enrichedTree,
		catSlug,
		specSlug
	]);
	const { specialties: flatSpecialties, conditions: flatConditions } = useMemo(() => buildFlatHelpers(enrichedTree), [enrichedTree]);
	useEffect(() => {
		if (!searchFocused) return;
		const handleClickOutside = (e) => {
			if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) setSearchFocused(false);
		};
		document.addEventListener("mousedown", handleClickOutside);
		return () => document.removeEventListener("mousedown", handleClickOutside);
	}, [searchFocused]);
	const tabs = [
		{
			id: "cat",
			num: "01",
			label: "Categories"
		},
		{
			id: "spec",
			num: "02",
			label: "Specialties"
		},
		{
			id: "cond",
			num: "03",
			label: "Conditions"
		}
	];
	const activeTabId = browseTab ?? drillLevel;
	const q = query.trim().toLowerCase();
	const visibleFlatSpecialties = useMemo(() => flatSpecialties.filter((s) => !q || s.name.toLowerCase().includes(q)), [q, flatSpecialties]);
	const visibleFlatConditions = useMemo(() => flatConditions.filter((c) => !q || c.name.toLowerCase().includes(q) || c.to.toLowerCase().includes(q)), [q, flatConditions]);
	const visibleCats = useMemo(() => enrichedTree.filter((c) => !q || c.label?.toLowerCase().includes(q) || c.specialties.some((s) => s.name.toLowerCase().includes(q))), [q, enrichedTree]);
	const trimmedQuery = query.trim();
	const searchResults = useMemo(() => {
		if (!trimmedQuery) return {
			categories: [],
			specialties: [],
			conditions: []
		};
		return {
			categories: enrichedTree.filter((c) => matchQuery(c.label, trimmedQuery)).slice(0, 4),
			specialties: flatSpecialties.filter((s) => matchQuery(s.name, trimmedQuery)).slice(0, 5),
			conditions: flatConditions.filter((c) => matchQuery(c.name, trimmedQuery)).slice(0, 6)
		};
	}, [
		trimmedQuery,
		enrichedTree,
		flatSpecialties,
		flatConditions
	]);
	const hasSearchResults = searchResults.categories.length > 0 || searchResults.specialties.length > 0 || searchResults.conditions.length > 0;
	const showSearchDropdown = searchFocused && trimmedQuery.length > 0;
	const handleTabSwitch = (tabId) => {
		if (tabId === "cat") {
			setBrowseTab(null);
			setDrillLevel("cat");
			setActiveCat(null);
			setActiveSpec(null);
			if (catSlug) navigate("/appointment-booking", { replace: true });
		} else if (tabId === "spec") setBrowseTab("spec");
		else setBrowseTab("cond");
		setQuery("");
	};
	const handleOpenCat = (cat) => {
		setBrowseTab(null);
		setActiveCat(cat);
		setDrillLevel("spec");
		setQuery("");
		navigate(`/appointment-booking/${slugify(cat.label)}`);
	};
	const handleOpenSpec = (specialty) => {
		setBrowseTab(null);
		setActiveSpec(specialty);
		setDrillLevel("cond");
		setQuery("");
		navigate(`/appointment-booking/${slugify(specialty.catLabel)}/${slugify(specialty.name)}`);
	};
	const handleSelectCond = (condName, condIcon, specialty) => {
		const catSlugForUrl = slugify(specialty.catLabel);
		const specSlugForUrl = slugify(specialty.name);
		const condSlugForUrl = condName === "General Consultation" && condIcon === "stethoscope" ? "general-consultation" : slugify(condName);
		const pricingSlug = enrichedTree.find((c) => c.id === specialty.catId)?.pricingSlug || "";
		navigate(`/appointment-booking/${catSlugForUrl}/${specSlugForUrl}/${condSlugForUrl}`, { state: { selection: {
			specName: specialty.name,
			specIco: specialty.icon,
			catId: specialty.catId,
			pricingSlug,
			catLabel: specialty.catLabel,
			cost: specialty.cost,
			currency: specialty.currency ?? "USD",
			condName,
			condIco: condIcon
		} } });
	};
	const handleFlatCondClick = (condition) => {
		const specialty = flatSpecialties.find((s) => s.name === condition.to && s.catId === condition.catId);
		if (specialty) handleSelectCond(condition.name, condition.icon, specialty);
	};
	const handleFlatSpecClick = (specialty) => {
		const cat = enrichedTree.find((c) => c.id === specialty.catId);
		setBrowseTab(null);
		setActiveCat(cat);
		setActiveSpec(specialty);
		setDrillLevel("cond");
		setQuery("");
		if (cat) navigate(`/appointment-booking/${slugify(cat.label)}/${slugify(specialty.name)}`);
	};
	const handleSelectSearchResult = (type, item) => {
		setSearchFocused(false);
		if (type === "category") handleOpenCat(item);
		else if (type === "specialty") handleFlatSpecClick(item);
		else if (type === "condition") handleFlatCondClick(item);
	};
	const handleSearchKeyDown = (e) => {
		if (e.key === "Escape") {
			setSearchFocused(false);
			e.currentTarget.blur();
		}
	};
	const handleBreadcrumb = (idx) => {
		if (idx === 0) {
			setDrillLevel("cat");
			setActiveCat(null);
			setActiveSpec(null);
			navigate("/appointment-booking");
		}
		if (idx === 1) {
			setDrillLevel("spec");
			setActiveSpec(null);
			if (activeCat) navigate(`/appointment-booking/${slugify(activeCat.label)}`);
		}
	};
	const handleCardClick = (e, action) => {
		const selection = window.getSelection();
		if (selection && selection.toString().length > 0) return;
		action();
	};
	const breadcrumbItems = ["All Categories"];
	if (activeCat) breadcrumbItems.push(activeCat.label);
	if (activeSpec) breadcrumbItems.push(activeSpec.name);
	const searchPlaceholder = activeTabId === "cat" ? "Search categories..." : activeTabId === "spec" ? "Search specialties..." : "Search conditions / symptoms...";
	const drillConditions = activeSpec ? activeSpec.conditions : [];
	const activeCatIndex = activeCat ? enrichedTree.findIndex((c) => c.id === activeCat.id) : -1;
	const catNumLabel = activeCatIndex >= 0 ? String(activeCatIndex + 1).padStart(2, "0") : null;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx(SEO, {}),
		/* @__PURE__ */ jsx("section", {
			className: "hcc-sx",
			children: /* @__PURE__ */ jsxs("div", {
				className: "wrap",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "head",
						children: [/* @__PURE__ */ jsx("h1", { children: "Find the right online doctor for your needs." }), /* @__PURE__ */ jsx("p", {
							className: "lead",
							children: "Book an online doctor appointment in minutes and access secure virtual healthcare services without long wait times or unnecessary clinic visits."
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "top-controls",
						children: [/* @__PURE__ */ jsx("div", {
							className: "tab-bar-wrap",
							children: /* @__PURE__ */ jsx("div", {
								className: "switch",
								children: tabs.map((t) => /* @__PURE__ */ jsxs("button", {
									"data-tab": t.id,
									className: activeTabId === t.id ? "active" : "",
									onClick: () => handleTabSwitch(t.id),
									children: [/* @__PURE__ */ jsx("span", {
										className: "tab-num",
										children: t.num
									}), /* @__PURE__ */ jsx("span", {
										className: "tab-label",
										children: t.label
									})]
								}, t.id))
							})
						}), /* @__PURE__ */ jsx("div", {
							className: "toolbar",
							children: /* @__PURE__ */ jsxs("div", {
								className: "search-wrap",
								ref: searchWrapRef,
								children: [/* @__PURE__ */ jsxs("div", {
									className: "search",
									children: [/* @__PURE__ */ jsxs("svg", {
										width: "19",
										height: "19",
										viewBox: "0 0 24 24",
										fill: "none",
										stroke: "currentColor",
										strokeWidth: "2",
										children: [/* @__PURE__ */ jsx("circle", {
											cx: "11",
											cy: "11",
											r: "7"
										}), /* @__PURE__ */ jsx("path", { d: "m21 21-4.3-4.3" })]
									}), /* @__PURE__ */ jsx("input", {
										value: query,
										onChange: (e) => setQuery(e.target.value),
										onFocus: () => setSearchFocused(true),
										onKeyDown: handleSearchKeyDown,
										placeholder: searchPlaceholder,
										autoComplete: "off",
										role: "combobox",
										"aria-expanded": showSearchDropdown,
										"aria-autocomplete": "list",
										"aria-controls": "hcc-search-listbox"
									})]
								}), showSearchDropdown && /* @__PURE__ */ jsx("div", {
									className: "search-dropdown",
									id: "hcc-search-listbox",
									role: "listbox",
									children: hasSearchResults ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
										searchResults.categories.length > 0 && /* @__PURE__ */ jsxs("div", {
											className: "search-group",
											children: [/* @__PURE__ */ jsx("div", {
												className: "search-group-label",
												children: "Categories"
											}), searchResults.categories.map((c) => /* @__PURE__ */ jsxs("button", {
												type: "button",
												role: "option",
												"aria-selected": "false",
												className: "search-result",
												onMouseDown: (e) => e.preventDefault(),
												onClick: () => handleSelectSearchResult("category", c),
												children: [
													/* @__PURE__ */ jsx("span", {
														className: "search-result-ico",
														children: /* @__PURE__ */ jsx(HealthcareIcon, {
															name: c.icon,
															size: 18
														})
													}),
													/* @__PURE__ */ jsx("span", {
														className: "search-result-text",
														children: /* @__PURE__ */ jsx("span", {
															className: "search-result-name",
															children: c.label
														})
													}),
													/* @__PURE__ */ jsx("span", {
														className: "search-result-type",
														children: "Category"
													})
												]
											}, `cat-${c.id}`))]
										}),
										searchResults.specialties.length > 0 && /* @__PURE__ */ jsxs("div", {
											className: "search-group",
											children: [/* @__PURE__ */ jsx("div", {
												className: "search-group-label",
												children: "Specialties"
											}), searchResults.specialties.map((s) => /* @__PURE__ */ jsxs("button", {
												type: "button",
												role: "option",
												"aria-selected": "false",
												className: "search-result",
												onMouseDown: (e) => e.preventDefault(),
												onClick: () => handleSelectSearchResult("specialty", s),
												children: [
													/* @__PURE__ */ jsx("span", {
														className: "search-result-ico",
														children: /* @__PURE__ */ jsx(HealthcareIcon, {
															name: s.icon,
															size: 18
														})
													}),
													/* @__PURE__ */ jsxs("span", {
														className: "search-result-text",
														children: [/* @__PURE__ */ jsx("span", {
															className: "search-result-name",
															children: s.name
														}), /* @__PURE__ */ jsx("span", {
															className: "search-result-sub",
															children: s.catLabel
														})]
													}),
													/* @__PURE__ */ jsx("span", {
														className: "search-result-type",
														children: "Specialty"
													})
												]
											}, `spec-${s.catId}-${s.id || s.name}`))]
										}),
										searchResults.conditions.length > 0 && /* @__PURE__ */ jsxs("div", {
											className: "search-group",
											children: [/* @__PURE__ */ jsx("div", {
												className: "search-group-label",
												children: "Conditions / Symptoms"
											}), searchResults.conditions.map((c, i) => /* @__PURE__ */ jsxs("button", {
												type: "button",
												role: "option",
												"aria-selected": "false",
												className: "search-result",
												onMouseDown: (e) => e.preventDefault(),
												onClick: () => handleSelectSearchResult("condition", c),
												children: [
													/* @__PURE__ */ jsx("span", {
														className: "search-result-ico",
														children: /* @__PURE__ */ jsx(HealthcareIcon, {
															name: c.icon,
															size: 18
														})
													}),
													/* @__PURE__ */ jsxs("span", {
														className: "search-result-text",
														children: [/* @__PURE__ */ jsx("span", {
															className: "search-result-name",
															children: c.name
														}), /* @__PURE__ */ jsxs("span", {
															className: "search-result-sub",
															children: [
																c.to,
																" · ",
																c.catLabel
															]
														})]
													}),
													/* @__PURE__ */ jsx("span", {
														className: "search-result-type",
														children: "Condition"
													})
												]
											}, `cond-${c.catId}-${c.to}-${c.name}-${i}`))]
										})
									] }) : /* @__PURE__ */ jsxs("div", {
										className: "search-empty",
										children: [
											"No matches for \"",
											trimmedQuery,
											"\""
										]
									})
								})]
							})
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "content-card",
						children: [
							!browseTab && /* @__PURE__ */ jsxs(Fragment$1, { children: [
								drillLevel !== "cat" && /* @__PURE__ */ jsx("div", {
									style: { padding: "28px 40px 0" },
									children: /* @__PURE__ */ jsx(Breadcrumb, {
										items: breadcrumbItems,
										onNavigate: handleBreadcrumb
									})
								}),
								drillLevel === "cat" && /* @__PURE__ */ jsx("div", {
									className: "panel",
									children: /* @__PURE__ */ jsx("div", {
										className: "catgrid",
										children: visibleCats.length ? visibleCats.map((c) => {
											const specialtyCount = c.specialties.length;
											const conditionCount = c.specialties.reduce((n, s) => n + s.conditions.length, 0);
											const description = c.description || "No description added yet.";
											return /* @__PURE__ */ jsxs("div", {
												role: "button",
												tabIndex: 0,
												onKeyDown: (e) => {
													if (e.target !== e.currentTarget) return;
													if (e.key === "Enter" || e.key === " ") {
														e.preventDefault();
														((e) => handleCardClick(e, () => handleOpenCat(c)))(e);
													}
												},
												className: "catcard",
												onClick: (e) => handleCardClick(e, () => handleOpenCat(c)),
												children: [
													/* @__PURE__ */ jsx("div", {
														className: "ic",
														children: /* @__PURE__ */ jsx(HealthcareIcon, {
															name: c.icon,
															size: 30
														})
													}),
													/* @__PURE__ */ jsx("h3", { children: c.label }),
													/* @__PURE__ */ jsxs("div", {
														className: "meta",
														children: [
															specialtyCount,
															" ",
															specialtyCount === 1 ? "specialty" : "specialties",
															" ",
															"- ",
															conditionCount,
															" ",
															conditionCount === 1 ? "condition" : "conditions"
														]
													}),
													" ",
													/* @__PURE__ */ jsx("div", {
														className: "samp",
														children: description
													}),
													/* @__PURE__ */ jsx("div", {
														className: "go",
														children: "Explore → "
													})
												]
											}, c.id);
										}) : /* @__PURE__ */ jsxs("div", {
											className: "empty",
											children: [
												/* @__PURE__ */ jsx("div", {
													className: "big",
													children: "Search"
												}),
												treeLoading ? "Loading categories..." : treeError || "No categories match.",
												treeError && !treeLoading && /* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsx(RetryButton, { onRetry: () => fetchAppointmentTree() }) })
											]
										})
									})
								}),
								drillLevel === "spec" && activeCat && /* @__PURE__ */ jsxs("div", {
									className: "panel",
									children: [/* @__PURE__ */ jsxs("div", {
										className: "hcc-level-label",
										children: [
											catNumLabel && /* @__PURE__ */ jsxs(Fragment$1, { children: [catNumLabel, " -"] }),
											/* @__PURE__ */ jsx("span", {
												style: { fontSize: 20 },
												children: /* @__PURE__ */ jsx(HealthcareIcon, {
													name: activeCat.icon,
													size: 20
												})
											}),
											activeCat.label
										]
									}), /* @__PURE__ */ jsx("div", {
										className: "grid",
										children: activeCat.specialties.filter((s) => !q || s.name.toLowerCase().includes(q)).map((s) => {
											const specialtyWithCat = {
												...s,
												catId: activeCat.id,
												catLabel: activeCat.label
											};
											return /* @__PURE__ */ jsxs("div", {
												role: "button",
												tabIndex: 0,
												onKeyDown: (e) => {
													if (e.target !== e.currentTarget) return;
													if (e.key === "Enter" || e.key === " ") {
														e.preventDefault();
														((e) => handleCardClick(e, () => handleOpenSpec(specialtyWithCat)))(e);
													}
												},
												className: "spec",
												onClick: (e) => handleCardClick(e, () => handleOpenSpec(specialtyWithCat)),
												children: [
													/* @__PURE__ */ jsx("div", {
														className: "ic",
														children: /* @__PURE__ */ jsx(HealthcareIcon, {
															name: s.icon,
															size: 30
														})
													}),
													/* @__PURE__ */ jsx("h3", { children: s.name }),
													/* @__PURE__ */ jsxs("div", {
														className: "spec-footer",
														children: [/* @__PURE__ */ jsxs("div", {
															className: "count",
															children: [
																s.conditions.length,
																" ",
																s.conditions.length === 1 ? "condition" : "conditions"
															]
														}), /* @__PURE__ */ jsx("div", {
															className: "book-link",
															children: "Book →"
														})]
													})
												]
											}, s.id || s.name);
										})
									})]
								}),
								drillLevel === "cond" && activeSpec && /* @__PURE__ */ jsxs("div", {
									className: "panel",
									children: [/* @__PURE__ */ jsxs("div", {
										className: "hcc-level-label",
										children: [
											/* @__PURE__ */ jsx("span", {
												style: { fontSize: 20 },
												children: /* @__PURE__ */ jsx(HealthcareIcon, {
													name: activeSpec.icon,
													size: 20
												})
											}),
											activeSpec.name,
											" - select your condition"
										]
									}), /* @__PURE__ */ jsxs("div", {
										className: "condgrid",
										children: [drillConditions.filter(([name]) => !q || name.toLowerCase().includes(q)).map(([name, icon]) => /* @__PURE__ */ jsxs("div", {
											role: "button",
											tabIndex: 0,
											onKeyDown: (e) => {
												if (e.target !== e.currentTarget) return;
												if (e.key === "Enter" || e.key === " ") {
													e.preventDefault();
													((e) => handleCardClick(e, () => handleSelectCond(name, icon, activeSpec)))(e);
												}
											},
											className: "condcard",
											onClick: (e) => handleCardClick(e, () => handleSelectCond(name, icon, activeSpec)),
											children: [
												/* @__PURE__ */ jsx("div", {
													className: "condcard-ico",
													children: /* @__PURE__ */ jsx(HealthcareIcon, {
														name: icon,
														size: 23
													})
												}),
												/* @__PURE__ */ jsx("div", {
													className: "condcard-name",
													children: name
												}),
												/* @__PURE__ */ jsx("div", {
													className: "book-link",
													children: "Book →"
												})
											]
										}, name)), /* @__PURE__ */ jsxs("div", {
											role: "button",
											tabIndex: 0,
											onKeyDown: (e) => {
												if (e.target !== e.currentTarget) return;
												if (e.key === "Enter" || e.key === " ") {
													e.preventDefault();
													((e) => handleCardClick(e, () => handleSelectCond("General Consultation", "stethoscope", activeSpec)))(e);
												}
											},
											className: `condcard condcard-other${!activeSpec.priceAvailable ? " condcard--disabled" : ""}`,
											onClick: (e) => handleCardClick(e, () => handleSelectCond("General Consultation", "stethoscope", activeSpec)),
											children: [/* @__PURE__ */ jsx("div", {
												className: "condcard-ico",
												children: /* @__PURE__ */ jsx(HealthcareIcon, {
													name: "stethoscope",
													size: 23
												})
											}), /* @__PURE__ */ jsxs("div", {
												className: "condcard-body",
												children: [/* @__PURE__ */ jsx("div", {
													className: "condcard-name",
													children: "Other / not listed"
												}), /* @__PURE__ */ jsx("div", {
													className: "condcard-desc",
													children: activeSpec.name
												})]
											})]
										})]
									})]
								})
							] }),
							browseTab === "spec" && /* @__PURE__ */ jsx("div", {
								className: "panel",
								children: /* @__PURE__ */ jsx("div", {
									className: "grid",
									children: visibleFlatSpecialties.length ? visibleFlatSpecialties.map((s) => /* @__PURE__ */ jsxs("div", {
										role: "button",
										tabIndex: 0,
										onKeyDown: (e) => {
											if (e.target !== e.currentTarget) return;
											if (e.key === "Enter" || e.key === " ") {
												e.preventDefault();
												((e) => handleCardClick(e, () => handleFlatSpecClick(s)))(e);
											}
										},
										className: "spec",
										onClick: (e) => handleCardClick(e, () => handleFlatSpecClick(s)),
										children: [
											/* @__PURE__ */ jsx("div", {
												className: "ic",
												children: /* @__PURE__ */ jsx(HealthcareIcon, {
													name: s.icon,
													size: 30
												})
											}),
											/* @__PURE__ */ jsx("h3", { children: s.name }),
											/* @__PURE__ */ jsxs("div", {
												className: "spec-footer",
												children: [/* @__PURE__ */ jsxs("div", {
													className: "count",
													children: [
														s.conditions.length,
														" ",
														s.conditions.length === 1 ? "condition" : "conditions"
													]
												}), /* @__PURE__ */ jsx("div", {
													className: "book-link",
													children: "Book →"
												})]
											})
										]
									}, (s.id || s.name) + s.catId)) : /* @__PURE__ */ jsxs("div", {
										className: "empty",
										children: [/* @__PURE__ */ jsx("div", {
											className: "big",
											children: "Search"
										}), "No specialties found."]
									})
								})
							}),
							browseTab === "cond" && /* @__PURE__ */ jsx("div", {
								className: "panel",
								children: /* @__PURE__ */ jsx("div", {
									className: "condgrid",
									children: visibleFlatConditions.length ? visibleFlatConditions.map((c, i) => /* @__PURE__ */ jsxs("div", {
										role: "button",
										tabIndex: 0,
										onKeyDown: (e) => {
											if (e.target !== e.currentTarget) return;
											if (e.key === "Enter" || e.key === " ") {
												e.preventDefault();
												((e) => handleCardClick(e, () => handleFlatCondClick(c)))(e);
											}
										},
										className: `condcard${!c.priceAvailable ? " condcard--disabled" : ""}`,
										onClick: (e) => handleCardClick(e, () => handleFlatCondClick(c)),
										children: [
											/* @__PURE__ */ jsx("div", {
												className: "condcard-ico",
												children: /* @__PURE__ */ jsx(HealthcareIcon, {
													name: c.icon,
													size: 23
												})
											}),
											/* @__PURE__ */ jsx("div", {
												className: "condcard-name",
												children: c.name
											}),
											/* @__PURE__ */ jsx("div", {
												className: "book-link",
												children: "Book →"
											})
										]
									}, i)) : /* @__PURE__ */ jsxs("div", {
										className: "empty",
										children: [/* @__PURE__ */ jsx("div", {
											className: "big",
											children: "Search"
										}), "No conditions match."]
									})
								})
							})
						]
					})
				]
			})
		}),
		/* @__PURE__ */ jsx(FAQ, {
			badge: "FAQ",
			title: "Frequently Asked Questions",
			description: "Everything you need to know about booking online doctor appointments, qualifications, and preparing for your visit.",
			sections: APPOINTMENT_FAQS
		})
	] });
}
//#endregion
export { Ab as default };
