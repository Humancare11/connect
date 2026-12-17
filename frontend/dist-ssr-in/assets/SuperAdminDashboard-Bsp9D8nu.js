import { t as api } from "./api-Hy3yifFV.js";
import { t as useModalA11y } from "./useModalA11y-Cd-5sCeX.js";
import { O as useAdmin, f as useConfirm } from "../entry-server.js";
import { n as HealthcareIcon, t as HEALTHCARE_ICON_OPTIONS } from "./HealthcareIcon-BpWnyyc4.js";
import { a as resolveBlogImages, i as relativizeBlogImages, t as blogImageSrc } from "./blogApi-blOAncHG.js";
import { t as BlogArticle } from "./BlogArticle-3RmgsvAl.js";
import PaymentLinkHistory from "./PaymentLinkHistory-PS2p7EBX.js";
import PaymentLinks from "./PaymentLinks-C0f6njlh.js";
import ServicesPrices, { a as formatMoney, i as checkCategoryPrices, o as isMissingForeignPrice, r as PRICE_CURRENCIES } from "./ServicesPrices-DMpmDtRn.js";
import { useNavigate } from "react-router-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
//#region src/pages/admin/HealthcareManagement.jsx
var SECTIONS = [
	{
		id: "categories",
		label: "Categories",
		singular: "Category"
	},
	{
		id: "specialties",
		label: "Specialties",
		singular: "Specialty"
	},
	{
		id: "conditions",
		label: "Conditions",
		singular: "Condition"
	}
];
var EMPTY_FORMS = {
	categories: {
		name: "",
		icon: "",
		description: "",
		price: "",
		priceEur: "",
		priceGbp: "",
		priceInr: "",
		isActive: true,
		pricingSlug: "",
		priceEurLocked: false,
		priceGbpLocked: false,
		priceInrLocked: false
	},
	specialties: {
		categoryId: "",
		name: "",
		icon: "",
		isActive: true
	},
	conditions: {
		categoryId: "",
		specialtyId: "",
		name: "",
		icon: "",
		description: "",
		isActive: true
	}
};
function cloneForm(section) {
	return { ...EMPTY_FORMS[section] };
}
function relationId(value) {
	return typeof value === "object" && value ? value._id : value || "";
}
function relationName(value) {
	return typeof value === "object" && value ? value.name : "";
}
function IconPreview({ value }) {
	return /* @__PURE__ */ jsx("span", {
		className: "hcm-icon-preview",
		children: /* @__PURE__ */ jsx(HealthcareIcon, {
			name: value,
			size: 18,
			fallback: "-"
		})
	});
}
function HealthcareManagement() {
	const confirm = useConfirm();
	const [active, setActive] = useState("categories");
	const [categories, setCategories] = useState([]);
	const [specialties, setSpecialties] = useState([]);
	const [conditions, setConditions] = useState([]);
	const [form, setForm] = useState(cloneForm("categories"));
	const [editing, setEditing] = useState(null);
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [message, setMessage] = useState({
		type: "",
		text: ""
	});
	const [priceTab, setPriceTab] = useState("USD");
	const [missingOnly, setMissingOnly] = useState(false);
	const filteredSpecialties = useMemo(() => {
		if (!form.categoryId) return specialties;
		return specialties.filter((specialty) => relationId(specialty.categoryId) === form.categoryId);
	}, [form.categoryId, specialties]);
	const stats = useMemo(() => [
		{
			label: "Categories",
			value: categories.length
		},
		{
			label: "Specialties",
			value: specialties.length
		},
		{
			label: "Conditions",
			value: conditions.length
		},
		{
			label: "Active Items",
			value: [
				...categories,
				...specialties,
				...conditions
			].filter((item) => item.isActive).length
		}
	], [
		categories,
		specialties,
		conditions
	]);
	const loadAll = async () => {
		setLoading(true);
		setMessage({
			type: "",
			text: ""
		});
		try {
			const [catRes, specRes, condRes] = await Promise.all([
				api.get("/api/superadmin/healthcare/categories"),
				api.get("/api/superadmin/healthcare/specialties"),
				api.get("/api/superadmin/healthcare/conditions")
			]);
			setCategories(catRes.data || []);
			setSpecialties(specRes.data || []);
			setConditions(condRes.data || []);
		} catch (err) {
			setMessage({
				type: "error",
				text: err.response?.data?.msg || "Failed to load healthcare data."
			});
		} finally {
			setLoading(false);
		}
	};
	useEffect(() => {
		loadAll();
	}, []);
	const switchSection = (section) => {
		setActive(section);
		setForm(cloneForm(section));
		setEditing(null);
		setMessage({
			type: "",
			text: ""
		});
	};
	const setField = (field, value) => {
		setForm((prev) => {
			const next = {
				...prev,
				[field]: value
			};
			if (field === "categoryId" && active === "conditions") next.specialtyId = "";
			return next;
		});
	};
	const resetForm = () => {
		setForm(cloneForm(active));
		setEditing(null);
	};
	const editItem = (item) => {
		setEditing(item._id);
		setMessage({
			type: "",
			text: ""
		});
		if (active === "categories") {
			setForm({
				name: item.name || "",
				icon: item.icon || "",
				description: item.description || "",
				price: item.price === null || item.price === void 0 ? "" : String(item.price),
				priceEur: item.priceEur === null || item.priceEur === void 0 ? "" : String(item.priceEur),
				priceGbp: item.priceGbp === null || item.priceGbp === void 0 ? "" : String(item.priceGbp),
				priceInr: item.priceInr === null || item.priceInr === void 0 ? "" : String(item.priceInr),
				isActive: Boolean(item.isActive),
				pricingSlug: item.pricingSlug || "",
				priceEurLocked: item.priceEur !== null && item.priceEur !== void 0,
				priceGbpLocked: item.priceGbp !== null && item.priceGbp !== void 0,
				priceInrLocked: item.priceInr !== null && item.priceInr !== void 0
			});
			return;
		}
		if (active === "specialties") {
			setForm({
				categoryId: relationId(item.categoryId),
				name: item.name || "",
				icon: item.icon || "",
				isActive: Boolean(item.isActive)
			});
			return;
		}
		const specialty = item.specialtyId;
		setForm({
			categoryId: relationId(specialty?.categoryId),
			specialtyId: relationId(specialty),
			name: item.name || "",
			icon: item.icon || "",
			description: item.description || "",
			isActive: Boolean(item.isActive)
		});
	};
	const endpoint = `/api/superadmin/healthcare/${active}`;
	const submit = async (event) => {
		event.preventDefault();
		setSaving(true);
		setMessage({
			type: "",
			text: ""
		});
		try {
			const payload = { ...form };
			if (active === "conditions") delete payload.categoryId;
			if (active === "categories") {
				const problem = checkCategoryPrices(form, !editing);
				if (problem) {
					setMessage({
						type: "error",
						text: problem
					});
					return;
				}
			}
			let res;
			if (active === "categories" && editing) {
				const { price, priceEur, priceGbp, priceInr, pricingSlug, priceEurLocked: _eurLocked, priceGbpLocked: _gbpLocked, priceInrLocked: _inrLocked, ...categoryFields } = payload;
				res = await api.put(`${endpoint}/${editing}`, categoryFields);
				try {
					const prices = { price: Number(price) };
					if (String(priceEur).trim()) prices.priceEur = Number(priceEur);
					if (String(priceGbp).trim()) prices.priceGbp = Number(priceGbp);
					if (String(priceInr).trim()) prices.priceInr = Number(priceInr);
					await api.put(`/api/pricing/${pricingSlug}`, prices);
				} catch (priceErr) {
					await loadAll();
					resetForm();
					setMessage({
						type: "error",
						text: priceErr.response?.data?.msg || "Category details saved, but the price update failed - please try again."
					});
					return;
				}
			} else if (active === "categories") {
				const { price, priceEur, priceGbp, priceInr, pricingSlug: _slug, priceEurLocked: _eurLocked, priceGbpLocked: _gbpLocked, priceInrLocked: _inrLocked, ...categoryFields } = payload;
				res = await api.post(endpoint, {
					...categoryFields,
					price: Number(price),
					priceEur: Number(priceEur),
					priceGbp: Number(priceGbp),
					priceInr: Number(priceInr)
				});
			} else res = editing ? await api.put(`${endpoint}/${editing}`, payload) : await api.post(endpoint, payload);
			await loadAll();
			resetForm();
			setMessage({
				type: "success",
				text: res.data?.msg || "Saved successfully."
			});
		} catch (err) {
			setMessage({
				type: "error",
				text: err.response?.data?.msg || "Failed to save."
			});
		} finally {
			setSaving(false);
		}
	};
	const removeItem = async (item) => {
		if (!await confirm({
			title: "Delete item",
			message: `Delete "${item.name}"? This cannot be undone.`,
			confirmText: "Delete",
			tone: "danger"
		})) return;
		setSaving(true);
		setMessage({
			type: "",
			text: ""
		});
		try {
			const res = await api.delete(`${endpoint}/${item._id}`);
			await loadAll();
			if (editing === item._id) resetForm();
			setMessage({
				type: "success",
				text: res.data?.msg || "Deleted successfully."
			});
		} catch (err) {
			setMessage({
				type: "error",
				text: err.response?.data?.msg || "Failed to delete."
			});
		} finally {
			setSaving(false);
		}
	};
	const rows = active === "categories" ? categories : active === "specialties" ? specialties : conditions;
	const missingPriceCount = categories.filter(isMissingForeignPrice).length;
	const visibleRows = active === "categories" && missingOnly ? rows.filter(isMissingForeignPrice) : rows;
	const activeSection = SECTIONS.find((section) => section.id === active);
	return /* @__PURE__ */ jsxs("div", {
		className: "hcm-page",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "dash-section",
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "hcm-eyebrow",
					children: "Super Admin"
				}),
				/* @__PURE__ */ jsx("h2", {
					className: "dash-section-title",
					style: { marginBottom: 6 },
					children: "Healthcare Management"
				}),
				/* @__PURE__ */ jsx("p", {
					className: "hcm-sub",
					children: "Manage appointment categories, specialties, and conditions for the future appointment tree API."
				}),
				/* @__PURE__ */ jsx("div", {
					className: "dash-cards",
					style: {
						marginTop: 20,
						marginBottom: 0
					},
					children: stats.map((stat) => /* @__PURE__ */ jsxs("div", {
						className: "dash-card",
						children: [/* @__PURE__ */ jsx("div", {
							className: "dash-card-label",
							children: stat.label
						}), /* @__PURE__ */ jsx("div", {
							className: "dash-card-value",
							style: { color: "#6d28d9" },
							children: stat.value
						})]
					}, stat.label))
				})
			]
		}), /* @__PURE__ */ jsxs("div", {
			className: "dash-section",
			style: { marginTop: 24 },
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "hcm-toolbar",
					children: [/* @__PURE__ */ jsx("h2", {
						className: "dash-section-title",
						style: { marginBottom: 0 },
						children: activeSection?.label
					}), /* @__PURE__ */ jsx("div", {
						className: "hcm-tabs",
						children: SECTIONS.map((section) => /* @__PURE__ */ jsx("button", {
							type: "button",
							className: `hcm-tab${active === section.id ? " active" : ""}`,
							onClick: () => switchSection(section.id),
							children: section.label
						}, section.id))
					})]
				}),
				message.text && /* @__PURE__ */ jsx("div", {
					className: message.type === "error" ? "sa-form-error" : "sa-form-success",
					style: { marginTop: 16 },
					children: message.text
				}),
				loading ? /* @__PURE__ */ jsx("p", {
					className: "dash-empty",
					children: "Loading healthcare data..."
				}) : /* @__PURE__ */ jsxs("div", {
					className: "hcm-grid",
					style: { marginTop: 20 },
					children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs("h3", {
						className: "hcm-panel-title",
						children: [
							editing ? "Edit" : "Create",
							" ",
							activeSection?.singular
						]
					}), /* @__PURE__ */ jsxs("form", {
						className: "sa-form",
						onSubmit: submit,
						children: [/* @__PURE__ */ jsxs("div", {
							className: "hcm-form-grid",
							children: [
								(active === "specialties" || active === "conditions") && /* @__PURE__ */ jsxs("div", {
									className: "hcm-field full",
									children: [/* @__PURE__ */ jsx("label", { children: "Category" }), /* @__PURE__ */ jsxs("select", {
										value: form.categoryId,
										onChange: (e) => setField("categoryId", e.target.value),
										required: true,
										children: [/* @__PURE__ */ jsx("option", {
											value: "",
											children: "Select category"
										}), categories.map((category) => /* @__PURE__ */ jsx("option", {
											value: category._id,
											children: category.name
										}, category._id))]
									})]
								}),
								active === "conditions" && /* @__PURE__ */ jsxs("div", {
									className: "hcm-field full",
									children: [/* @__PURE__ */ jsx("label", { children: "Specialty" }), /* @__PURE__ */ jsxs("select", {
										value: form.specialtyId,
										onChange: (e) => setField("specialtyId", e.target.value),
										required: true,
										children: [/* @__PURE__ */ jsx("option", {
											value: "",
											children: "Select specialty"
										}), filteredSpecialties.map((specialty) => /* @__PURE__ */ jsx("option", {
											value: specialty._id,
											children: specialty.name
										}, specialty._id))]
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "hcm-field full",
									children: [/* @__PURE__ */ jsx("label", { children: "Name" }), /* @__PURE__ */ jsx("input", {
										value: form.name,
										onChange: (e) => setField("name", e.target.value),
										maxLength: 120,
										required: true
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "hcm-field full",
									children: [
										/* @__PURE__ */ jsx("label", { children: "React Icon Name" }),
										/* @__PURE__ */ jsx("input", {
											value: form.icon,
											onChange: (e) => setField("icon", e.target.value),
											placeholder: "stethoscope, brain, heart, eye...",
											list: "healthcare-icon-options",
											maxLength: 500
										}),
										/* @__PURE__ */ jsx("datalist", {
											id: "healthcare-icon-options",
											children: HEALTHCARE_ICON_OPTIONS.map((icon) => /* @__PURE__ */ jsx("option", {
												value: icon.value,
												children: icon.label
											}, icon.value))
										})
									]
								}),
								active !== "specialties" && /* @__PURE__ */ jsxs("div", {
									className: "hcm-field full",
									children: [/* @__PURE__ */ jsx("label", { children: "Description" }), /* @__PURE__ */ jsx("textarea", {
										className: "sp-textarea",
										value: form.description,
										onChange: (e) => setField("description", e.target.value),
										maxLength: 1e3
									})]
								}),
								active === "categories" && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
									className: "hcm-field full",
									children: /* @__PURE__ */ jsx("p", {
										className: "hcm-price-help",
										children: editing ? "Enter each price by hand - nothing is converted. A price that is already set can be changed but not cleared; EUR / GBP / INR that show as empty can be filled in later." : "All four prices are required (more than 0, at most 2 decimals; up to 100,000, and up to 10,00,000 for INR). Enter each by hand - nothing is converted. INR is what customers in India pay, through Razorpay."
									})
								}), PRICE_CURRENCIES.map(({ code, symbol, field, lockField }) => {
									const locked = lockField ? form[lockField] : false;
									const required = !editing || field === "price" || locked;
									return /* @__PURE__ */ jsxs("div", {
										className: "hcm-field",
										children: [/* @__PURE__ */ jsxs("label", {
											htmlFor: `hcm-${field}`,
											children: [
												"Price (",
												code,
												") ",
												symbol,
												!required && /* @__PURE__ */ jsx("span", {
													className: "hcm-optional",
													children: " - not set"
												})
											]
										}), /* @__PURE__ */ jsx("input", {
											id: `hcm-${field}`,
											type: "number",
											min: "0.01",
											max: code === "INR" ? 1e6 : 1e5,
											step: "0.01",
											inputMode: "decimal",
											value: form[field],
											onChange: (e) => setField(field, e.target.value),
											required
										})]
									}, field);
								})] }),
								/* @__PURE__ */ jsxs("div", {
									className: "hcm-field",
									children: [/* @__PURE__ */ jsx("label", { children: "Status" }), /* @__PURE__ */ jsxs("select", {
										value: String(form.isActive),
										onChange: (e) => setField("isActive", e.target.value === "true"),
										children: [/* @__PURE__ */ jsx("option", {
											value: "true",
											children: "Active"
										}), /* @__PURE__ */ jsx("option", {
											value: "false",
											children: "Inactive"
										})]
									})]
								})
							]
						}), /* @__PURE__ */ jsxs("div", {
							className: "sp-form-actions",
							children: [/* @__PURE__ */ jsx("button", {
								className: "sa-create-btn",
								type: "submit",
								disabled: saving,
								children: saving ? "Saving..." : editing ? `Update ${activeSection?.singular}` : `+ Create ${activeSection?.singular}`
							}), editing && /* @__PURE__ */ jsx("button", {
								className: "sp-cancel-btn",
								type: "button",
								onClick: resetForm,
								disabled: saving,
								children: "Cancel"
							})]
						})]
					})] }), /* @__PURE__ */ jsxs("div", { children: [
						/* @__PURE__ */ jsxs("h3", {
							className: "hcm-panel-title",
							children: [
								activeSection?.label,
								" (",
								visibleRows.length,
								")"
							]
						}),
						active === "categories" && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
							className: "hcm-tabs hcm-price-tabs",
							role: "tablist",
							"aria-label": "Price currency",
							children: PRICE_CURRENCIES.map(({ code }) => /* @__PURE__ */ jsx("button", {
								type: "button",
								role: "tab",
								"aria-selected": priceTab === code,
								className: `hcm-tab${priceTab === code ? " active" : ""}`,
								onClick: () => setPriceTab(code),
								children: code
							}, code))
						}), missingPriceCount > 0 && /* @__PURE__ */ jsxs("div", {
							className: "hcm-banner",
							role: "status",
							children: [/* @__PURE__ */ jsxs("span", { children: [
								/* @__PURE__ */ jsx("strong", { children: missingPriceCount }),
								" ",
								missingPriceCount === 1 ? "category is" : "categories are",
								" missing EUR/GBP/INR prices."
							] }), /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "hcm-banner-btn",
								onClick: () => setMissingOnly((v) => !v),
								children: missingOnly ? "Show all categories" : "Show only these"
							})]
						})] }),
						/* @__PURE__ */ jsx("div", {
							className: "dash-table-wrap",
							children: /* @__PURE__ */ jsxs("table", {
								className: "dash-table",
								children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
									/* @__PURE__ */ jsx("th", { children: "Sr. No." }),
									/* @__PURE__ */ jsx("th", { children: "Name" }),
									active === "categories" && /* @__PURE__ */ jsxs("th", { children: [
										"Price (",
										priceTab,
										")"
									] }),
									active !== "categories" && /* @__PURE__ */ jsx("th", { children: "Category" }),
									active === "conditions" && /* @__PURE__ */ jsx("th", { children: "Specialty" }),
									/* @__PURE__ */ jsx("th", { children: "Status" }),
									/* @__PURE__ */ jsx("th", { children: "Actions" })
								] }) }), /* @__PURE__ */ jsx("tbody", { children: visibleRows.length ? visibleRows.map((item, index) => /* @__PURE__ */ jsxs("tr", {
									className: index % 2 === 0 ? "" : "alt",
									children: [
										/* @__PURE__ */ jsx("td", { children: index + 1 }),
										/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsxs("div", {
											className: "hcm-icon-cell",
											children: [/* @__PURE__ */ jsx(IconPreview, { value: item.icon }), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
												className: "hcm-row-title",
												children: item.name
											}), active !== "specialties" && item.description && /* @__PURE__ */ jsx("div", {
												className: "hcm-row-sub",
												children: item.description
											})] })]
										}) }),
										active === "categories" && /* @__PURE__ */ jsx("td", {
											className: "muted",
											children: formatMoney(item[PRICE_CURRENCIES.find((c) => c.code === priceTab).field], priceTab) || /* @__PURE__ */ jsx("span", {
												className: "hcm-not-set",
												children: "Not set"
											})
										}),
										active === "specialties" && /* @__PURE__ */ jsx("td", {
											className: "muted",
											children: relationName(item.categoryId) || "-"
										}),
										active === "conditions" && /* @__PURE__ */ jsx("td", {
											className: "muted",
											children: relationName(item.specialtyId?.categoryId) || "-"
										}),
										active === "conditions" && /* @__PURE__ */ jsx("td", {
											className: "muted",
											children: relationName(item.specialtyId) || "-"
										}),
										/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("span", {
											className: `hcm-status ${item.isActive ? "active" : "inactive"}`,
											children: item.isActive ? "Active" : "Inactive"
										}) }),
										/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsxs("div", {
											className: "actions-cell",
											children: [/* @__PURE__ */ jsx("button", {
												className: "btn-approve",
												type: "button",
												onClick: () => editItem(item),
												disabled: saving,
												children: "Edit"
											}), /* @__PURE__ */ jsx("button", {
												className: "btn-reject",
												type: "button",
												onClick: () => removeItem(item),
												disabled: saving,
												children: "Delete"
											})]
										}) })
									]
								}, item._id)) : /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", {
									colSpan: active === "conditions" ? 6 : 5,
									children: /* @__PURE__ */ jsx("div", {
										className: "hcm-muted",
										children: "No records found."
									})
								}) }) })]
							})
						})
					] })]
				})
			]
		})]
	});
}
//#endregion
//#region src/pages/admin/PartnerCompaniesTab.jsx
var EMPTY_CREATE = {
	companyName: "",
	contactPersonName: "",
	contactEmail: "",
	contactPhone: "",
	country: "",
	address: "",
	billingCurrency: "usd",
	loginEmail: "",
	password: ""
};
function PartnerCompaniesTab() {
	const confirm = useConfirm();
	const [partners, setPartners] = useState([]);
	const [loading, setLoading] = useState(true);
	const [createForm, setCreateForm] = useState(EMPTY_CREATE);
	const [creating, setCreating] = useState(false);
	const [formError, setFormError] = useState("");
	const [formSuccess, setFormSuccess] = useState("");
	const [showPassword, setShowPassword] = useState(false);
	const [busyId, setBusyId] = useState(null);
	const [editTarget, setEditTarget] = useState(null);
	const flash = (msg) => {
		setFormSuccess(msg);
		setTimeout(() => setFormSuccess(""), 4e3);
	};
	const load = () => {
		api.get("/api/superadmin/partners").then((res) => setPartners(res.data)).catch(console.error).finally(() => setLoading(false));
	};
	useEffect(load, []);
	const handleCreate = async (e) => {
		e.preventDefault();
		setFormError("");
		setFormSuccess("");
		setCreating(true);
		try {
			const res = await api.post("/api/superadmin/partners", createForm);
			setPartners((prev) => [res.data.partner, ...prev]);
			setCreateForm(EMPTY_CREATE);
			flash("Partner Company created.");
		} catch (err) {
			setFormError(err.response?.data?.msg || "Failed to create Partner Company.");
		}
		setCreating(false);
	};
	const toggleStatus = async (p) => {
		setBusyId(p._id);
		try {
			const res = await api.put(`/api/superadmin/partners/${p._id}/toggle-status`);
			setPartners((prev) => prev.map((x) => x._id === p._id ? {
				...x,
				status: res.data.status
			} : x));
			flash(res.data.msg);
		} catch (err) {
			setFormError(err.response?.data?.msg || "Failed to update status.");
		}
		setBusyId(null);
	};
	const removePartner = async (p) => {
		if (!await confirm({
			title: "Remove partner company",
			message: `Remove "${p.companyName}"? This cannot be undone.`,
			confirmText: "Remove",
			tone: "danger"
		})) return;
		setBusyId(p._id);
		try {
			await api.delete(`/api/superadmin/partners/${p._id}`);
			setPartners((prev) => prev.filter((x) => x._id !== p._id));
			flash("Partner Company removed.");
		} catch (err) {
			setFormError(err.response?.data?.msg || "Failed to remove Partner Company.");
		}
		setBusyId(null);
	};
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		editTarget && /* @__PURE__ */ jsx(EditDialog, {
			partner: editTarget,
			onClose: () => setEditTarget(null),
			onSaved: (updated, msg) => {
				setPartners((prev) => prev.map((x) => x._id === updated._id ? {
					...x,
					...updated
				} : x));
				setEditTarget(null);
				flash(msg);
			}
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "dash-section",
			children: [/* @__PURE__ */ jsx("h2", {
				className: "dash-section-title",
				children: "Create New Partner Company"
			}), /* @__PURE__ */ jsxs("form", {
				onSubmit: handleCreate,
				className: "sa-form",
				children: [
					formError && /* @__PURE__ */ jsx("div", {
						className: "sa-form-error",
						children: formError
					}),
					formSuccess && /* @__PURE__ */ jsx("div", {
						className: "sa-form-success",
						children: formSuccess
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "sa-form-row",
						children: [
							/* @__PURE__ */ jsx(Field$1, {
								label: "Company Name *",
								children: /* @__PURE__ */ jsx("input", {
									required: true,
									disabled: creating,
									value: createForm.companyName,
									onChange: (e) => setCreateForm({
										...createForm,
										companyName: e.target.value
									})
								})
							}),
							/* @__PURE__ */ jsx(Field$1, {
								label: "Contact Person",
								children: /* @__PURE__ */ jsx("input", {
									disabled: creating,
									value: createForm.contactPersonName,
									onChange: (e) => setCreateForm({
										...createForm,
										contactPersonName: e.target.value
									})
								})
							}),
							/* @__PURE__ */ jsx(Field$1, {
								label: "Contact Email",
								children: /* @__PURE__ */ jsx("input", {
									type: "email",
									disabled: creating,
									value: createForm.contactEmail,
									onChange: (e) => setCreateForm({
										...createForm,
										contactEmail: e.target.value
									})
								})
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "sa-form-row",
						children: [
							/* @__PURE__ */ jsx(Field$1, {
								label: "Contact Phone",
								children: /* @__PURE__ */ jsx("input", {
									disabled: creating,
									value: createForm.contactPhone,
									onChange: (e) => setCreateForm({
										...createForm,
										contactPhone: e.target.value
									})
								})
							}),
							/* @__PURE__ */ jsx(Field$1, {
								label: "Country",
								children: /* @__PURE__ */ jsx("input", {
									disabled: creating,
									value: createForm.country,
									onChange: (e) => setCreateForm({
										...createForm,
										country: e.target.value
									})
								})
							}),
							/* @__PURE__ */ jsx(Field$1, {
								label: "Billing Currency",
								children: /* @__PURE__ */ jsx("input", {
									disabled: creating,
									value: createForm.billingCurrency,
									onChange: (e) => setCreateForm({
										...createForm,
										billingCurrency: e.target.value
									})
								})
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "sa-form-row",
						children: [
							/* @__PURE__ */ jsx(Field$1, {
								label: "Login Email *",
								children: /* @__PURE__ */ jsx("input", {
									type: "email",
									required: true,
									disabled: creating,
									value: createForm.loginEmail,
									onChange: (e) => setCreateForm({
										...createForm,
										loginEmail: e.target.value
									})
								})
							}),
							/* @__PURE__ */ jsx(Field$1, {
								label: "Login Password *",
								children: /* @__PURE__ */ jsxs("div", {
									style: { position: "relative" },
									children: [/* @__PURE__ */ jsx("input", {
										type: showPassword ? "text" : "password",
										required: true,
										disabled: creating,
										placeholder: "8+ chars, upper/lower, number, symbol",
										value: createForm.password,
										onChange: (e) => setCreateForm({
											...createForm,
											password: e.target.value
										}),
										style: { paddingRight: 60 }
									}), /* @__PURE__ */ jsx("button", {
										type: "button",
										onClick: () => setShowPassword((v) => !v),
										tabIndex: -1,
										style: {
											position: "absolute",
											right: 10,
											top: "50%",
											transform: "translateY(-50%)",
											background: "none",
											border: "none",
											cursor: "pointer",
											color: "#64748b",
											fontSize: 12
										},
										children: showPassword ? "Hide" : "Show"
									})]
								})
							}),
							/* @__PURE__ */ jsx("div", { className: "sa-field" })
						]
					}),
					/* @__PURE__ */ jsx("button", {
						type: "submit",
						className: "sa-create-btn",
						disabled: creating,
						children: creating ? "Creating…" : "+ Create Partner Company"
					})
				]
			})]
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "dash-section",
			style: { marginTop: 24 },
			children: [/* @__PURE__ */ jsxs("h2", {
				className: "dash-section-title",
				children: [
					"All Partner Companies (",
					partners.length,
					")"
				]
			}), loading ? /* @__PURE__ */ jsx("p", {
				className: "dash-empty",
				children: "Loading partner companies…"
			}) : partners.length === 0 ? /* @__PURE__ */ jsx("p", {
				className: "dash-empty",
				children: "No Partner Companies yet. Create one above."
			}) : /* @__PURE__ */ jsx("div", {
				className: "dash-table-wrap",
				children: /* @__PURE__ */ jsxs("table", {
					className: "dash-table",
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsx("tr", { children: [
						"Code",
						"Company",
						"Login Email",
						"Cases",
						"Status",
						"Created",
						"Actions"
					].map((h) => /* @__PURE__ */ jsx("th", { children: h }, h)) }) }), /* @__PURE__ */ jsx("tbody", { children: partners.map((p, i) => /* @__PURE__ */ jsxs("tr", {
						className: i % 2 === 0 ? "" : "alt",
						children: [
							/* @__PURE__ */ jsx("td", {
								className: "muted",
								children: p.partnerCode
							}),
							/* @__PURE__ */ jsx("td", {
								className: "bold",
								children: p.companyName
							}),
							/* @__PURE__ */ jsx("td", {
								className: "muted",
								children: p.users?.[0]?.email || p.contactEmail || "—"
							}),
							/* @__PURE__ */ jsx("td", {
								className: "muted",
								children: p.caseCount ?? 0
							}),
							/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("span", {
								style: {
									display: "inline-block",
									padding: "2px 10px",
									borderRadius: 20,
									fontSize: 11,
									fontWeight: 700,
									background: p.status === "active" ? "#f0fdf4" : "#fef2f2",
									color: p.status === "active" ? "#16a34a" : "#dc2626"
								},
								children: p.status === "active" ? "Active" : "Inactive"
							}) }),
							/* @__PURE__ */ jsx("td", {
								className: "muted",
								children: p.createdAt ? new Date(p.createdAt).toLocaleDateString() : "—"
							}),
							/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsxs("div", {
								style: {
									display: "flex",
									gap: 6,
									flexWrap: "wrap"
								},
								children: [
									/* @__PURE__ */ jsx("button", {
										className: "btn-approve",
										style: {
											fontSize: 12,
											padding: "4px 12px"
										},
										onClick: () => setEditTarget(p),
										children: "Manage"
									}),
									/* @__PURE__ */ jsx("button", {
										disabled: busyId === p._id,
										onClick: () => toggleStatus(p),
										style: {
											fontSize: 12,
											padding: "4px 12px",
											borderRadius: 6,
											border: "none",
											cursor: "pointer",
											fontWeight: 600,
											background: p.status === "active" ? "#fff3cd" : "#f0fdf4",
											color: p.status === "active" ? "#92400e" : "#16a34a"
										},
										children: p.status === "active" ? "Deactivate" : "Activate"
									}),
									/* @__PURE__ */ jsx("button", {
										className: "btn-reject",
										style: {
											fontSize: 12,
											padding: "4px 12px"
										},
										disabled: busyId === p._id,
										onClick: () => removePartner(p),
										children: "Remove"
									})
								]
							}) })
						]
					}, p._id)) })]
				})
			})]
		})
	] });
}
function Field$1({ label, children }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "sa-field",
		children: [/* @__PURE__ */ jsx("label", { children: label }), children]
	});
}
function EditDialog({ partner, onClose, onSaved }) {
	const editDialogRef = useRef(null);
	useModalA11y(editDialogRef, true, onClose);
	const [profile, setProfile] = useState({
		companyName: partner.companyName || "",
		contactPersonName: partner.contactPersonName || "",
		contactEmail: partner.contactEmail || "",
		contactPhone: partner.contactPhone || "",
		country: partner.country || "",
		address: partner.address || "",
		billingCurrency: partner.billingCurrency || "usd"
	});
	const [login, setLogin] = useState({
		name: "",
		email: "",
		password: ""
	});
	const [err, setErr] = useState("");
	const [saving, setSaving] = useState(false);
	const saveProfile = async () => {
		setErr("");
		setSaving(true);
		try {
			onSaved((await api.put(`/api/superadmin/partners/${partner._id}`, profile)).data.partner, "Partner Company updated.");
		} catch (e) {
			setErr(e.response?.data?.msg || "Failed to update company.");
			setSaving(false);
		}
	};
	const saveLogin = async () => {
		setErr("");
		setSaving(true);
		try {
			await api.put(`/api/superadmin/partners/${partner._id}/login`, login);
			onSaved({ _id: partner._id }, "Partner login updated. Existing sessions were signed out.");
		} catch (e) {
			setErr(e.response?.data?.msg || "Failed to update login.");
			setSaving(false);
		}
	};
	return /* @__PURE__ */ jsx("div", {
		style: {
			position: "fixed",
			inset: 0,
			zIndex: 9999,
			background: "rgba(0,0,0,0.4)",
			display: "flex",
			alignItems: "center",
			justifyContent: "center",
			padding: 16
		},
		onClick: onClose,
		children: /* @__PURE__ */ jsxs("div", {
			ref: editDialogRef,
			role: "dialog",
			"aria-modal": "true",
			"aria-label": "Edit partner company",
			style: {
				background: "#fff",
				borderRadius: 16,
				padding: "26px 30px",
				maxWidth: 520,
				width: "100%",
				maxHeight: "88vh",
				overflowY: "auto",
				boxShadow: "0 20px 60px rgba(0,0,0,0.25)"
			},
			onClick: (e) => e.stopPropagation(),
			children: [
				/* @__PURE__ */ jsx("h3", {
					style: {
						margin: "0 0 4px",
						fontSize: 17
					},
					children: partner.companyName
				}),
				/* @__PURE__ */ jsx("p", {
					style: {
						margin: "0 0 18px",
						fontSize: 12,
						color: "#64748b"
					},
					children: partner.partnerCode
				}),
				err && /* @__PURE__ */ jsx("div", {
					className: "sa-form-error",
					style: { marginBottom: 12 },
					children: err
				}),
				/* @__PURE__ */ jsx("h4", {
					style: {
						margin: "0 0 10px",
						fontSize: 13,
						color: "#374151"
					},
					children: "Company profile"
				}),
				[
					["companyName", "Company Name"],
					["contactPersonName", "Contact Person"],
					["contactEmail", "Contact Email"],
					["contactPhone", "Contact Phone"],
					["country", "Country"],
					["address", "Address"],
					["billingCurrency", "Billing Currency"]
				].map(([k, label]) => /* @__PURE__ */ jsxs("div", {
					className: "sa-field",
					style: { marginBottom: 10 },
					children: [/* @__PURE__ */ jsx("label", { children: label }), /* @__PURE__ */ jsx("input", {
						value: profile[k],
						onChange: (e) => setProfile({
							...profile,
							[k]: e.target.value
						})
					})]
				}, k)),
				/* @__PURE__ */ jsx("button", {
					className: "sa-create-btn",
					disabled: saving,
					onClick: saveProfile,
					children: "Save company profile"
				}),
				/* @__PURE__ */ jsx("h4", {
					style: {
						margin: "22px 0 10px",
						fontSize: 13,
						color: "#374151"
					},
					children: "Login account"
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "sa-field",
					style: { marginBottom: 10 },
					children: [/* @__PURE__ */ jsx("label", { children: "New display name (optional)" }), /* @__PURE__ */ jsx("input", {
						value: login.name,
						onChange: (e) => setLogin({
							...login,
							name: e.target.value
						})
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "sa-field",
					style: { marginBottom: 10 },
					children: [/* @__PURE__ */ jsx("label", { children: "New login email (optional)" }), /* @__PURE__ */ jsx("input", {
						value: login.email,
						onChange: (e) => setLogin({
							...login,
							email: e.target.value
						})
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "sa-field",
					style: { marginBottom: 10 },
					children: [/* @__PURE__ */ jsx("label", { children: "Reset password (optional)" }), /* @__PURE__ */ jsx("input", {
						type: "password",
						value: login.password,
						onChange: (e) => setLogin({
							...login,
							password: e.target.value
						})
					})]
				}),
				/* @__PURE__ */ jsx("button", {
					className: "sa-create-btn",
					disabled: saving || !login.name && !login.email && !login.password,
					onClick: saveLogin,
					children: "Update login"
				}),
				/* @__PURE__ */ jsx("button", {
					onClick: onClose,
					style: {
						marginTop: 16,
						width: "100%",
						padding: "9px",
						borderRadius: 8,
						border: "1.5px solid #d1d5db",
						background: "#fff",
						fontWeight: 600,
						cursor: "pointer"
					},
					children: "Close"
				})
			]
		})
	});
}
//#endregion
//#region src/pages/admin/BlogEditor.jsx
var SAFE_LINK_RE = /^(https?:\/\/|mailto:|tel:|\/)/i;
function ToolButton({ active, disabled, onClick, title, children }) {
	return /* @__PURE__ */ jsx("button", {
		type: "button",
		title,
		"aria-label": title,
		"aria-pressed": !!active,
		disabled,
		onMouseDown: (e) => e.preventDefault(),
		onClick,
		style: {
			minWidth: 34,
			height: 32,
			padding: "0 8px",
			borderRadius: 6,
			border: "1px solid " + (active ? "#6d28d9" : "#e5e7eb"),
			background: active ? "#ede9fe" : "#fff",
			color: active ? "#6d28d9" : "#374151",
			fontSize: 13,
			fontWeight: 700,
			cursor: disabled ? "not-allowed" : "pointer",
			opacity: disabled ? .5 : 1
		},
		children
	});
}
function BlogEditor({ value, onChange, onUploadImage, disabled, compact = false, label = "Blog content" }) {
	const fileRef = useRef(null);
	const [uploading, setUploading] = useState(false);
	const [error, setError] = useState("");
	const editor = useEditor({
		extensions: [StarterKit.configure({
			heading: compact ? false : { levels: [
				2,
				3,
				4
			] },
			blockquote: compact ? false : void 0,
			horizontalRule: compact ? false : void 0,
			link: {
				openOnClick: false,
				autolink: false,
				HTMLAttributes: { rel: "noopener noreferrer" }
			},
			codeBlock: false,
			code: false,
			strike: false
		}), ...compact ? [] : [Image.configure({
			inline: false,
			allowBase64: false
		})]],
		content: resolveBlogImages(value || ""),
		editable: !disabled,
		shouldRerenderOnTransaction: true,
		editorProps: { attributes: {
			"aria-label": label,
			style: `min-height: ${compact ? 90 : 360}px; padding: ${compact ? "10px 12px" : "14px 16px"}; outline: none; font-size: 15px; line-height: 1.7;`
		} },
		onUpdate: ({ editor: ed }) => onChange(relativizeBlogImages(ed.isEmpty ? "" : ed.getHTML()))
	});
	if (!editor) return null;
	const setLink = () => {
		const previous = editor.getAttributes("link").href || "";
		const url = window.prompt("Link URL (https://…, mailto:, tel: or /path). Leave empty to remove the link.", previous);
		if (url === null) return;
		const trimmed = url.trim();
		if (!trimmed) {
			editor.chain().focus().extendMarkRange("link").unsetLink().run();
			return;
		}
		if (!SAFE_LINK_RE.test(trimmed)) {
			setError("Links must start with https://, http://, mailto:, tel: or /.");
			return;
		}
		setError("");
		editor.chain().focus().extendMarkRange("link").setLink({ href: trimmed }).run();
	};
	const onPickImage = async (e) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		setError("");
		setUploading(true);
		try {
			const url = await onUploadImage(file);
			const alt = window.prompt("Image description (alt text, helps accessibility and SEO):", "") || "";
			editor.chain().focus().setImage({
				src: blogImageSrc(url),
				alt: alt.trim()
			}).run();
		} catch (err) {
			setError(err.response?.data?.msg || err.message || "Image upload failed.");
		}
		setUploading(false);
	};
	const run = (fn) => () => fn(editor.chain().focus()).run();
	return /* @__PURE__ */ jsxs("div", {
		className: "blog-editor",
		style: {
			border: "1.5px solid #e5e7eb",
			borderRadius: 10,
			background: "#fff",
			overflow: "hidden"
		},
		children: [
			/* @__PURE__ */ jsxs("div", {
				role: "toolbar",
				"aria-label": "Formatting",
				style: {
					display: "flex",
					flexWrap: "wrap",
					gap: 6,
					padding: 8,
					borderBottom: "1px solid #e5e7eb",
					background: "#f9fafb"
				},
				children: [compact ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
					/* @__PURE__ */ jsx(ToolButton, {
						title: "Bold",
						active: editor.isActive("bold"),
						onClick: run((c) => c.toggleBold()),
						children: /* @__PURE__ */ jsx("b", { children: "B" })
					}),
					/* @__PURE__ */ jsx(ToolButton, {
						title: "Italic",
						active: editor.isActive("italic"),
						onClick: run((c) => c.toggleItalic()),
						children: /* @__PURE__ */ jsx("i", { children: "I" })
					}),
					/* @__PURE__ */ jsx(ToolButton, {
						title: "Bulleted list",
						active: editor.isActive("bulletList"),
						onClick: run((c) => c.toggleBulletList()),
						children: "• List"
					}),
					/* @__PURE__ */ jsx(ToolButton, {
						title: "Numbered list",
						active: editor.isActive("orderedList"),
						onClick: run((c) => c.toggleOrderedList()),
						children: "1. List"
					}),
					/* @__PURE__ */ jsx(ToolButton, {
						title: "Link",
						active: editor.isActive("link"),
						onClick: setLink,
						children: "Link"
					})
				] }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [
					/* @__PURE__ */ jsx(ToolButton, {
						title: "Heading 2 (appears in the table of contents)",
						active: editor.isActive("heading", { level: 2 }),
						onClick: run((c) => c.toggleHeading({ level: 2 })),
						children: "H2"
					}),
					/* @__PURE__ */ jsx(ToolButton, {
						title: "Heading 3",
						active: editor.isActive("heading", { level: 3 }),
						onClick: run((c) => c.toggleHeading({ level: 3 })),
						children: "H3"
					}),
					/* @__PURE__ */ jsx(ToolButton, {
						title: "Paragraph",
						active: editor.isActive("paragraph"),
						onClick: run((c) => c.setParagraph()),
						children: "¶"
					}),
					/* @__PURE__ */ jsx(ToolButton, {
						title: "Bold",
						active: editor.isActive("bold"),
						onClick: run((c) => c.toggleBold()),
						children: /* @__PURE__ */ jsx("b", { children: "B" })
					}),
					/* @__PURE__ */ jsx(ToolButton, {
						title: "Italic",
						active: editor.isActive("italic"),
						onClick: run((c) => c.toggleItalic()),
						children: /* @__PURE__ */ jsx("i", { children: "I" })
					}),
					/* @__PURE__ */ jsx(ToolButton, {
						title: "Bulleted list",
						active: editor.isActive("bulletList"),
						onClick: run((c) => c.toggleBulletList()),
						children: "• List"
					}),
					/* @__PURE__ */ jsx(ToolButton, {
						title: "Numbered list",
						active: editor.isActive("orderedList"),
						onClick: run((c) => c.toggleOrderedList()),
						children: "1. List"
					}),
					/* @__PURE__ */ jsx(ToolButton, {
						title: "Quote",
						active: editor.isActive("blockquote"),
						onClick: run((c) => c.toggleBlockquote()),
						children: "❝"
					}),
					/* @__PURE__ */ jsx(ToolButton, {
						title: "Link",
						active: editor.isActive("link"),
						onClick: setLink,
						children: "Link"
					}),
					/* @__PURE__ */ jsx(ToolButton, {
						title: "Insert image",
						disabled: uploading || disabled,
						onClick: () => fileRef.current?.click(),
						children: uploading ? "Uploading…" : "Image"
					}),
					/* @__PURE__ */ jsx(ToolButton, {
						title: "Undo",
						disabled: !editor.can().undo(),
						onClick: run((c) => c.undo()),
						children: "↶"
					}),
					/* @__PURE__ */ jsx(ToolButton, {
						title: "Redo",
						disabled: !editor.can().redo(),
						onClick: run((c) => c.redo()),
						children: "↷"
					})
				] }), /* @__PURE__ */ jsx("input", {
					ref: fileRef,
					type: "file",
					accept: "image/jpeg,image/png,image/webp,image/gif",
					hidden: true,
					onChange: onPickImage
				})]
			}),
			error && /* @__PURE__ */ jsx("div", {
				role: "alert",
				style: {
					padding: "8px 12px",
					fontSize: 13,
					color: "#b91c1c",
					background: "#fef2f2"
				},
				children: error
			}),
			/* @__PURE__ */ jsx(EditorContent, { editor })
		]
	});
}
//#endregion
//#region src/pages/admin/BlogsManager.jsx
var EMPTY_FORM = {
	title: "",
	slug: "",
	coverImage: "",
	excerpt: "",
	content: "",
	faqs: [],
	category: "",
	tags: "",
	readTime: "",
	metaTitle: "",
	metaDescription: ""
};
var faqUid = 0;
var newFaq = (question = "", answer = "") => ({
	uid: `faq-${faqUid += 1}`,
	question,
	answer
});
var MAX_FAQS = 30;
function slugify(text) {
	return String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100).replace(/-+$/g, "");
}
var fmtDate = (value) => value ? new Date(value).toLocaleDateString() : "—";
function StatusBadge({ status }) {
	const live = status === "published";
	return /* @__PURE__ */ jsx("span", {
		style: {
			display: "inline-block",
			padding: "2px 10px",
			borderRadius: 20,
			fontSize: 11,
			fontWeight: 700,
			background: live ? "#f0fdf4" : "#fef3c7",
			color: live ? "#16a34a" : "#92400e"
		},
		children: live ? "Published" : "Draft"
	});
}
function Field({ label, hint, children }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "sa-field",
		children: [
			/* @__PURE__ */ jsx("label", { children: label }),
			children,
			hint && /* @__PURE__ */ jsx("div", {
				style: {
					fontSize: 12,
					color: "#6b7280",
					marginTop: 4
				},
				children: hint
			})
		]
	});
}
function BlogsManager() {
	const confirm = useConfirm();
	const [view, setView] = useState("list");
	const [editingId, setEditingId] = useState(null);
	const [blogs, setBlogs] = useState([]);
	const [loading, setLoading] = useState(true);
	const [busyId, setBusyId] = useState(null);
	const [notice, setNotice] = useState({
		type: "",
		text: ""
	});
	const flash = (type, text) => {
		setNotice({
			type,
			text
		});
		if (type === "success") setTimeout(() => setNotice({
			type: "",
			text: ""
		}), 4e3);
	};
	const load = () => {
		api.get("/api/superadmin/blogs").then((res) => setBlogs(res.data)).catch((err) => flash("error", err.response?.data?.msg || "Could not load blogs.")).finally(() => setLoading(false));
	};
	useEffect(load, []);
	const setStatus = async (blog, status) => {
		setBusyId(blog._id);
		try {
			const res = await api.patch(`/api/superadmin/blogs/${blog._id}/status`, { status });
			setBlogs((prev) => prev.map((b) => b._id === blog._id ? {
				...b,
				...res.data
			} : b));
			flash("success", status === "published" ? `"${blog.title}" is now live.` : `"${blog.title}" was unpublished.`);
		} catch (err) {
			flash("error", err.response?.data?.msg || "Could not change status.");
		}
		setBusyId(null);
	};
	const remove = async (blog) => {
		if (!await confirm({
			title: "Delete blog",
			message: `Delete "${blog.title}"? This cannot be undone.`,
			confirmText: "Delete",
			tone: "danger"
		})) return;
		setBusyId(blog._id);
		try {
			await api.delete(`/api/superadmin/blogs/${blog._id}`);
			setBlogs((prev) => prev.filter((b) => b._id !== blog._id));
			flash("success", "Blog deleted.");
		} catch (err) {
			flash("error", err.response?.data?.msg || "Could not delete the blog.");
		}
		setBusyId(null);
	};
	if (view === "form") return /* @__PURE__ */ jsx(BlogForm, {
		blogId: editingId,
		onClose: () => {
			setView("list");
			setEditingId(null);
			load();
		}
	}, editingId || "new");
	return /* @__PURE__ */ jsxs("div", {
		className: "dash-section",
		children: [
			/* @__PURE__ */ jsxs("div", {
				style: {
					display: "flex",
					justifyContent: "space-between",
					alignItems: "center",
					gap: 12,
					flexWrap: "wrap",
					marginBottom: 16
				},
				children: [/* @__PURE__ */ jsxs("h2", {
					className: "dash-section-title",
					style: { margin: 0 },
					children: [
						"All Blogs (",
						blogs.length,
						")"
					]
				}), /* @__PURE__ */ jsx("button", {
					className: "sa-create-btn",
					onClick: () => {
						setEditingId(null);
						setView("form");
					},
					children: "+ New Blog"
				})]
			}),
			notice.text && /* @__PURE__ */ jsx("div", {
				className: notice.type === "error" ? "sa-form-error" : "sa-form-success",
				style: { marginBottom: 14 },
				children: notice.text
			}),
			loading ? /* @__PURE__ */ jsx("p", {
				className: "dash-empty",
				children: "Loading blogs…"
			}) : blogs.length === 0 ? /* @__PURE__ */ jsx("p", {
				className: "dash-empty",
				children: "No blogs yet. Create one above."
			}) : /* @__PURE__ */ jsx("div", {
				className: "dash-table-wrap",
				children: /* @__PURE__ */ jsxs("table", {
					className: "dash-table",
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsx("tr", { children: [
						"Title",
						"Status",
						"Date",
						"Actions"
					].map((h) => /* @__PURE__ */ jsx("th", { children: h }, h)) }) }), /* @__PURE__ */ jsx("tbody", { children: blogs.map((b, i) => /* @__PURE__ */ jsxs("tr", {
						className: i % 2 === 0 ? "" : "alt",
						children: [
							/* @__PURE__ */ jsxs("td", {
								className: "bold",
								children: [
									b.title,
									b.isLegacy && /* @__PURE__ */ jsx("span", {
										title: "Article body is managed in code",
										style: {
											marginLeft: 8,
											padding: "1px 8px",
											borderRadius: 20,
											fontSize: 11,
											fontWeight: 700,
											background: "#e0e7ff",
											color: "#4338ca"
										},
										children: "Legacy"
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "muted",
										style: { fontWeight: 400 },
										children: ["/", b.slug]
									})
								]
							}),
							/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx(StatusBadge, { status: b.status }) }),
							/* @__PURE__ */ jsx("td", {
								className: "muted",
								children: fmtDate(b.status === "published" ? b.publishedAt : b.updatedAt)
							}),
							/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsxs("div", {
								style: {
									display: "flex",
									gap: 6,
									flexWrap: "wrap"
								},
								children: [
									/* @__PURE__ */ jsx("button", {
										className: "btn-approve",
										style: {
											fontSize: 12,
											padding: "4px 12px"
										},
										onClick: () => {
											setEditingId(b._id);
											setView("form");
										},
										children: "Edit"
									}),
									/* @__PURE__ */ jsx("button", {
										disabled: busyId === b._id,
										onClick: () => setStatus(b, b.status === "published" ? "draft" : "published"),
										style: {
											fontSize: 12,
											padding: "4px 12px",
											borderRadius: 6,
											border: "none",
											cursor: "pointer",
											fontWeight: 600,
											background: b.status === "published" ? "#fff3cd" : "#f0fdf4",
											color: b.status === "published" ? "#92400e" : "#16a34a"
										},
										children: b.status === "published" ? "Unpublish" : "Publish"
									}),
									/* @__PURE__ */ jsx("button", {
										className: "btn-reject",
										style: {
											fontSize: 12,
											padding: "4px 12px",
											opacity: b.isLegacy ? .4 : 1
										},
										disabled: busyId === b._id || b.isLegacy,
										title: b.isLegacy ? "Legacy articles cannot be deleted. Unpublish it instead." : "Delete",
										onClick: () => remove(b),
										children: "Delete"
									})
								]
							}) })
						]
					}, b._id)) })]
				})
			})
		]
	});
}
function BlogForm({ blogId, onClose }) {
	const [form, setForm] = useState(EMPTY_FORM);
	const [meta, setMeta] = useState({
		isLegacy: false,
		status: "draft",
		publishedAt: null
	});
	const [slugTouched, setSlugTouched] = useState(!!blogId);
	const [loading, setLoading] = useState(!!blogId);
	const [saving, setSaving] = useState(false);
	const [uploadingCover, setUploadingCover] = useState(false);
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");
	const [showPreview, setShowPreview] = useState(false);
	const [savedId, setSavedId] = useState(blogId);
	useEffect(() => {
		if (!blogId) return;
		api.get(`/api/superadmin/blogs/${blogId}`).then((res) => {
			const b = res.data;
			setForm({
				title: b.title || "",
				slug: b.slug || "",
				coverImage: b.coverImage || "",
				excerpt: b.excerpt || "",
				content: b.content || "",
				faqs: (b.faqs || []).map((f) => newFaq(f.question, f.answer)),
				category: b.category || "",
				tags: (b.tags || []).join(", "),
				readTime: b.readTime ? String(b.readTime) : "",
				metaTitle: b.metaTitle || "",
				metaDescription: b.metaDescription || ""
			});
			setMeta({
				isLegacy: !!b.isLegacy,
				status: b.status,
				publishedAt: b.publishedAt
			});
		}).catch((err) => setError(err.response?.data?.msg || "Could not load the blog.")).finally(() => setLoading(false));
	}, [blogId]);
	useEffect(() => {
		if (!showPreview) return void 0;
		const onKey = (e) => e.key === "Escape" && setShowPreview(false);
		document.addEventListener("keydown", onKey);
		return () => document.removeEventListener("keydown", onKey);
	}, [showPreview]);
	const update = (patch) => setForm((f) => ({
		...f,
		...patch
	}));
	const onTitleChange = (title) => {
		update(slugTouched || meta.isLegacy ? { title } : {
			title,
			slug: slugify(title)
		});
	};
	const updateFaq = (uid, patch) => setForm((f) => ({
		...f,
		faqs: f.faqs.map((q) => q.uid === uid ? {
			...q,
			...patch
		} : q)
	}));
	const addFaq = () => setForm((f) => f.faqs.length >= MAX_FAQS ? f : {
		...f,
		faqs: [...f.faqs, newFaq()]
	});
	const removeFaq = (uid) => setForm((f) => ({
		...f,
		faqs: f.faqs.filter((q) => q.uid !== uid)
	}));
	const moveFaq = (index, dir) => setForm((f) => {
		const to = index + dir;
		if (to < 0 || to >= f.faqs.length) return f;
		const faqs = [...f.faqs];
		[faqs[index], faqs[to]] = [faqs[to], faqs[index]];
		return {
			...f,
			faqs
		};
	});
	const uploadImage = async (file) => {
		const fd = new FormData();
		fd.append("file", file);
		return (await api.post("/api/superadmin/blogs/image", fd)).data.url;
	};
	const onCoverPick = async (e) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		setError("");
		setUploadingCover(true);
		try {
			update({ coverImage: await uploadImage(file) });
		} catch (err) {
			setError(err.response?.data?.msg || "Cover image upload failed.");
		}
		setUploadingCover(false);
	};
	const save = async (status) => {
		setError("");
		setSuccess("");
		if (!form.title.trim()) return setError("Title is required.");
		if (!form.slug.trim()) return setError("Slug is required.");
		setSaving(true);
		const payload = {
			title: form.title,
			slug: form.slug,
			coverImage: form.coverImage,
			excerpt: form.excerpt,
			category: form.category,
			tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
			readTime: form.readTime ? Number(form.readTime) : null,
			metaTitle: form.metaTitle,
			metaDescription: form.metaDescription
		};
		if (!meta.isLegacy) {
			payload.content = form.content;
			payload.faqs = form.faqs.map(({ question, answer }) => ({
				question,
				answer
			}));
		}
		if (status) payload.status = status;
		try {
			const b = (savedId ? await api.put(`/api/superadmin/blogs/${savedId}`, payload) : await api.post("/api/superadmin/blogs", payload)).data;
			setSavedId(b._id);
			setSlugTouched(true);
			setForm((f) => ({
				...f,
				slug: b.slug,
				readTime: b.readTime ? String(b.readTime) : f.readTime
			}));
			setMeta({
				isLegacy: !!b.isLegacy,
				status: b.status,
				publishedAt: b.publishedAt
			});
			setSuccess(status === "published" && b.status === "published" ? "Published. The blog is live on the website." : b.status === "published" ? "Changes saved and live." : "Draft saved.");
		} catch (err) {
			setError(err.response?.data?.msg || "Could not save the blog.");
		}
		setSaving(false);
	};
	if (loading) return /* @__PURE__ */ jsx("div", {
		className: "dash-section",
		children: /* @__PURE__ */ jsx("p", {
			className: "dash-empty",
			children: "Loading blog…"
		})
	});
	const live = meta.status === "published";
	const busy = saving || uploadingCover;
	return /* @__PURE__ */ jsxs("div", {
		className: "dash-section",
		children: [
			/* @__PURE__ */ jsxs("div", {
				style: {
					display: "flex",
					justifyContent: "space-between",
					alignItems: "center",
					gap: 12,
					flexWrap: "wrap",
					marginBottom: 16
				},
				children: [/* @__PURE__ */ jsxs("h2", {
					className: "dash-section-title",
					style: { margin: 0 },
					children: [
						savedId ? "Edit Blog" : "New Blog",
						" ",
						/* @__PURE__ */ jsx(StatusBadge, { status: meta.status }),
						meta.isLegacy && /* @__PURE__ */ jsx("span", {
							style: {
								marginLeft: 8,
								fontSize: 12,
								color: "#4338ca"
							},
							children: "Legacy"
						})
					]
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "btn-view",
					style: { background: "#6b7280" },
					onClick: onClose,
					children: "← Back to list"
				})]
			}),
			error && /* @__PURE__ */ jsx("div", {
				className: "sa-form-error",
				role: "alert",
				style: { marginBottom: 14 },
				children: error
			}),
			success && /* @__PURE__ */ jsx("div", {
				className: "sa-form-success",
				role: "status",
				style: { marginBottom: 14 },
				children: success
			}),
			/* @__PURE__ */ jsxs("form", {
				className: "sa-form",
				onSubmit: (e) => e.preventDefault(),
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "sa-form-row",
						children: [/* @__PURE__ */ jsx(Field, {
							label: "Title *",
							children: /* @__PURE__ */ jsx("input", {
								disabled: busy,
								value: form.title,
								onChange: (e) => onTitleChange(e.target.value),
								maxLength: 300
							})
						}), /* @__PURE__ */ jsx(Field, {
							label: "Slug *",
							hint: meta.isLegacy ? "Fixed: this article keeps its existing URL." : `URL: /${form.slug || "your-slug"}`,
							children: /* @__PURE__ */ jsx("input", {
								disabled: busy || meta.isLegacy,
								value: form.slug,
								onChange: (e) => {
									setSlugTouched(true);
									update({ slug: slugify(e.target.value) });
								},
								maxLength: 100
							})
						})]
					}),
					/* @__PURE__ */ jsx(Field, {
						label: "Cover image",
						hint: "JPG, PNG, WEBP or GIF, up to 5 MB. Required to publish.",
						children: /* @__PURE__ */ jsxs("div", {
							style: {
								display: "flex",
								gap: 14,
								alignItems: "center",
								flexWrap: "wrap"
							},
							children: [
								form.coverImage && /* @__PURE__ */ jsx("img", {
									decoding: "async",
									src: blogImageSrc(form.coverImage),
									alt: "Cover preview",
									style: {
										width: 160,
										height: 90,
										objectFit: "cover",
										borderRadius: 8,
										border: "1px solid #e5e7eb"
									}
								}),
								/* @__PURE__ */ jsx("input", {
									type: "file",
									accept: "image/jpeg,image/png,image/webp,image/gif",
									disabled: busy,
									onChange: onCoverPick
								}),
								form.coverImage && /* @__PURE__ */ jsx("button", {
									type: "button",
									className: "btn-reject",
									style: {
										fontSize: 12,
										padding: "4px 12px"
									},
									onClick: () => update({ coverImage: "" }),
									children: "Remove"
								}),
								uploadingCover && /* @__PURE__ */ jsx("span", {
									className: "muted",
									children: "Uploading…"
								})
							]
						})
					}),
					/* @__PURE__ */ jsx(Field, {
						label: "Short description (excerpt) *",
						hint: "Shown on the blog list card.",
						children: /* @__PURE__ */ jsx("textarea", {
							rows: 3,
							disabled: busy,
							value: form.excerpt,
							onChange: (e) => update({ excerpt: e.target.value }),
							maxLength: 1e3
						})
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "sa-form-row",
						children: [
							/* @__PURE__ */ jsx(Field, {
								label: "Category",
								hint: "Shown on the article page only.",
								children: /* @__PURE__ */ jsx("input", {
									disabled: busy,
									value: form.category,
									onChange: (e) => update({ category: e.target.value }),
									maxLength: 80
								})
							}),
							/* @__PURE__ */ jsx(Field, {
								label: "Tags",
								hint: "Comma separated. The first tag is shown next to the category on the article page.",
								children: /* @__PURE__ */ jsx("input", {
									disabled: busy,
									value: form.tags,
									onChange: (e) => update({ tags: e.target.value }),
									maxLength: 200
								})
							}),
							/* @__PURE__ */ jsx(Field, {
								label: "Read time (minutes)",
								hint: "Leave empty to calculate automatically.",
								children: /* @__PURE__ */ jsx("input", {
									type: "number",
									min: 1,
									max: 120,
									disabled: busy,
									value: form.readTime,
									onChange: (e) => update({ readTime: e.target.value })
								})
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "sa-form-row",
						children: [/* @__PURE__ */ jsx(Field, {
							label: "SEO title",
							children: /* @__PURE__ */ jsx("input", {
								disabled: busy,
								value: form.metaTitle,
								onChange: (e) => update({ metaTitle: e.target.value }),
								maxLength: 200
							})
						}), /* @__PURE__ */ jsx(Field, {
							label: "SEO description",
							children: /* @__PURE__ */ jsx("textarea", {
								rows: 2,
								disabled: busy,
								value: form.metaDescription,
								onChange: (e) => update({ metaDescription: e.target.value }),
								maxLength: 400
							})
						})]
					}),
					meta.isLegacy ? /* @__PURE__ */ jsx("div", {
						className: "sa-form-success",
						style: {
							background: "#eef2ff",
							borderColor: "#c7d2fe",
							color: "#3730a3"
						},
						children: "This is a legacy article. Its body is managed in code, so only the list-card details above can be edited here."
					}) : /* @__PURE__ */ jsx(Field, {
						label: "Content",
						hint: "Use H2 headings to build the table of contents on the article page.",
						children: /* @__PURE__ */ jsx(BlogEditor, {
							value: form.content,
							onChange: (html) => update({ content: html }),
							onUploadImage: uploadImage,
							disabled: saving
						}, savedId || "new")
					}),
					!meta.isLegacy && /* @__PURE__ */ jsx(Field, {
						label: "FAQs",
						hint: `Optional. Shown as an accordion below the article, with an "FAQs" item in the table of contents. Items with an empty question or answer are not saved. Up to ${MAX_FAQS}.`,
						children: /* @__PURE__ */ jsxs("div", {
							style: {
								display: "flex",
								flexDirection: "column",
								gap: 12
							},
							children: [
								form.faqs.length === 0 && /* @__PURE__ */ jsx("p", {
									className: "muted",
									style: { margin: 0 },
									children: "No FAQs yet."
								}),
								form.faqs.map((faq, i) => /* @__PURE__ */ jsxs("div", {
									style: {
										border: "1.5px solid #e5e7eb",
										borderRadius: 10,
										padding: 12,
										background: "#fafafa"
									},
									children: [
										/* @__PURE__ */ jsxs("div", {
											style: {
												display: "flex",
												justifyContent: "space-between",
												alignItems: "center",
												gap: 8,
												flexWrap: "wrap",
												marginBottom: 8
											},
											children: [/* @__PURE__ */ jsxs("strong", {
												style: { fontSize: 13 },
												children: ["FAQ ", i + 1]
											}), /* @__PURE__ */ jsxs("div", {
												style: {
													display: "flex",
													gap: 6
												},
												children: [
													/* @__PURE__ */ jsx("button", {
														type: "button",
														className: "btn-view",
														style: {
															fontSize: 12,
															padding: "4px 10px"
														},
														disabled: busy || i === 0,
														onClick: () => moveFaq(i, -1),
														"aria-label": `Move FAQ ${i + 1} up`,
														children: "▲ Up"
													}),
													/* @__PURE__ */ jsx("button", {
														type: "button",
														className: "btn-view",
														style: {
															fontSize: 12,
															padding: "4px 10px"
														},
														disabled: busy || i === form.faqs.length - 1,
														onClick: () => moveFaq(i, 1),
														"aria-label": `Move FAQ ${i + 1} down`,
														children: "▼ Down"
													}),
													/* @__PURE__ */ jsx("button", {
														type: "button",
														className: "btn-reject",
														style: {
															fontSize: 12,
															padding: "4px 10px"
														},
														disabled: busy,
														onClick: () => removeFaq(faq.uid),
														"aria-label": `Delete FAQ ${i + 1}`,
														children: "Delete"
													})
												]
											})]
										}),
										/* @__PURE__ */ jsx("input", {
											style: {
												width: "100%",
												marginBottom: 8
											},
											placeholder: "Question",
											"aria-label": `FAQ ${i + 1} question`,
											disabled: busy,
											value: faq.question,
											onChange: (e) => updateFaq(faq.uid, { question: e.target.value }),
											maxLength: 300
										}),
										/* @__PURE__ */ jsx(BlogEditor, {
											compact: true,
											label: `FAQ ${i + 1} answer`,
											value: faq.answer,
											onChange: (html) => updateFaq(faq.uid, { answer: html }),
											disabled: saving
										})
									]
								}, faq.uid)),
								/* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsx("button", {
									type: "button",
									className: "btn-view",
									disabled: busy || form.faqs.length >= MAX_FAQS,
									onClick: addFaq,
									children: "+ Add FAQ"
								}) })
							]
						})
					}),
					/* @__PURE__ */ jsxs("div", {
						style: {
							display: "flex",
							gap: 10,
							flexWrap: "wrap"
						},
						children: [
							meta.isLegacy ? /* @__PURE__ */ jsx("a", {
								className: "btn-view",
								style: {
									textDecoration: "none",
									display: "inline-block"
								},
								href: `/${form.slug}`,
								target: "_blank",
								rel: "noopener noreferrer",
								children: "View live"
							}) : /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "btn-view",
								disabled: busy,
								onClick: () => setShowPreview(true),
								children: "Preview"
							}),
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "sa-create-btn",
								style: { background: "#6b7280" },
								disabled: busy,
								onClick: () => save("draft"),
								children: saving ? "Saving…" : live ? "Unpublish (save as draft)" : "Save Draft"
							}),
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "sa-create-btn",
								style: { background: "#059669" },
								disabled: busy,
								onClick: () => save("published"),
								children: saving ? "Saving…" : live ? "Update" : "Publish"
							})
						]
					})
				]
			}),
			showPreview && /* @__PURE__ */ jsxs("div", {
				id: "blog-preview-scroll",
				"data-lenis-prevent": true,
				role: "dialog",
				"aria-modal": "true",
				"aria-label": "Blog preview",
				style: {
					position: "fixed",
					inset: 0,
					zIndex: 1e3,
					background: "#fff",
					overflowY: "auto"
				},
				children: [/* @__PURE__ */ jsxs("div", {
					style: {
						position: "sticky",
						top: 0,
						zIndex: 70,
						display: "flex",
						justifyContent: "space-between",
						alignItems: "center",
						gap: 12,
						padding: "10px 16px",
						background: "#1f2937",
						color: "#fff",
						fontSize: 14
					},
					children: [/* @__PURE__ */ jsx("span", { children: "Preview — not saved or published" }), /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "btn-reject",
						onClick: () => setShowPreview(false),
						children: "Close preview"
					})]
				}), /* @__PURE__ */ jsx(BlogArticle, {
					preview: true,
					blog: {
						title: form.title || "Untitled",
						coverImage: form.coverImage,
						category: form.category,
						tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
						publishedAt: meta.publishedAt || (/* @__PURE__ */ new Date()).toISOString(),
						readTime: form.readTime ? Number(form.readTime) : null,
						content: form.content,
						faqs: form.faqs
					}
				})]
			})
		]
	});
}
//#endregion
//#region src/pages/admin/SuperAdminDashboard.jsx
function EyeIcon({ open }) {
	return open ? /* @__PURE__ */ jsxs("svg", {
		width: "17",
		height: "17",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [
			/* @__PURE__ */ jsx("path", { d: "M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" }),
			/* @__PURE__ */ jsx("path", { d: "M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" }),
			/* @__PURE__ */ jsx("line", {
				x1: "1",
				y1: "1",
				x2: "23",
				y2: "23"
			})
		]
	}) : /* @__PURE__ */ jsxs("svg", {
		width: "17",
		height: "17",
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		children: [/* @__PURE__ */ jsx("path", { d: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" }), /* @__PURE__ */ jsx("circle", {
			cx: "12",
			cy: "12",
			r: "3"
		})]
	});
}
function AdminsTab() {
	const [admins, setAdmins] = useState([]);
	const [loading, setLoading] = useState(true);
	const [form, setForm] = useState({
		name: "",
		email: "",
		password: "",
		role: "admin"
	});
	const [showPassword, setShowPassword] = useState(false);
	const [formError, setFormError] = useState("");
	const [formSuccess, setFormSuccess] = useState("");
	const [creating, setCreating] = useState(false);
	const [deleteConfirm, setDeleteConfirm] = useState(null);
	const fetchAdmins = () => {
		api.get("/api/superadmin/admins").then((res) => setAdmins(res.data)).catch(console.error).finally(() => setLoading(false));
	};
	useEffect(() => {
		fetchAdmins();
	}, []);
	const handleCreate = async (e) => {
		e.preventDefault();
		setFormError("");
		setFormSuccess("");
		setCreating(true);
		try {
			const res = await api.post("/api/superadmin/admins", form);
			setAdmins((prev) => [res.data.admin, ...prev]);
			setForm({
				name: "",
				email: "",
				password: "",
				role: "admin"
			});
			setFormSuccess(form.role === "paymentadmin" ? "Payment Admin created successfully!" : "Admin created successfully!");
			setTimeout(() => setFormSuccess(""), 4e3);
		} catch (err) {
			setFormError(err.response?.data?.msg || "Failed to create admin.");
		}
		setCreating(false);
	};
	const handleDelete = async (id) => {
		setDeleteConfirm(null);
		try {
			await api.delete(`/api/superadmin/admins/${id}`);
			setAdmins((prev) => prev.filter((a) => a._id !== id));
			setFormSuccess("Admin removed successfully.");
			setTimeout(() => setFormSuccess(""), 4e3);
		} catch (err) {
			setFormError(err.response?.data?.msg || "Failed to remove admin.");
		}
	};
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		deleteConfirm && /* @__PURE__ */ jsx(DeleteConfirmDialog, {
			name: deleteConfirm.name,
			onCancel: () => setDeleteConfirm(null),
			onConfirm: () => handleDelete(deleteConfirm.id)
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "dash-section",
			children: [/* @__PURE__ */ jsx("h2", {
				className: "dash-section-title",
				children: "Create New Admin"
			}), /* @__PURE__ */ jsxs("form", {
				onSubmit: handleCreate,
				className: "sa-form",
				children: [
					formError && /* @__PURE__ */ jsx("div", {
						className: "sa-form-error",
						children: formError
					}),
					formSuccess && /* @__PURE__ */ jsx("div", {
						className: "sa-form-success",
						children: formSuccess
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "sa-form-row",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "sa-field",
								children: [/* @__PURE__ */ jsx("label", { children: "Full Name" }), /* @__PURE__ */ jsx("input", {
									type: "text",
									placeholder: "e.g. Riya Sharma",
									value: form.name,
									onChange: (e) => setForm({
										...form,
										name: e.target.value
									}),
									required: true,
									disabled: creating
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "sa-field",
								children: [/* @__PURE__ */ jsx("label", { children: "Email Address" }), /* @__PURE__ */ jsx("input", {
									type: "email",
									placeholder: "admin@humancare.com",
									value: form.email,
									onChange: (e) => setForm({
										...form,
										email: e.target.value
									}),
									required: true,
									disabled: creating
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "sa-field",
								children: [/* @__PURE__ */ jsx("label", { children: "Password" }), /* @__PURE__ */ jsxs("div", {
									style: { position: "relative" },
									children: [/* @__PURE__ */ jsx("input", {
										type: showPassword ? "text" : "password",
										placeholder: "8+ chars, upper/lower, number, symbol",
										value: form.password,
										onChange: (e) => setForm({
											...form,
											password: e.target.value
										}),
										required: true,
										disabled: creating,
										style: { paddingRight: 44 }
									}), /* @__PURE__ */ jsx("button", {
										type: "button",
										onClick: () => setShowPassword(!showPassword),
										tabIndex: -1,
										style: {
											position: "absolute",
											right: 12,
											top: "50%",
											transform: "translateY(-50%)",
											background: "none",
											border: "none",
											cursor: "pointer",
											color: "#94a3b8",
											padding: 5,
											display: "flex",
											alignItems: "center"
										},
										children: /* @__PURE__ */ jsx(EyeIcon, { open: showPassword })
									})]
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "sa-field",
								children: [/* @__PURE__ */ jsx("label", { children: "Role" }), /* @__PURE__ */ jsxs("select", {
									value: form.role,
									onChange: (e) => setForm({
										...form,
										role: e.target.value
									}),
									disabled: creating,
									children: [/* @__PURE__ */ jsx("option", {
										value: "admin",
										children: "Admin"
									}), /* @__PURE__ */ jsx("option", {
										value: "paymentadmin",
										children: "Payment Admin"
									})]
								})]
							})
						]
					}),
					/* @__PURE__ */ jsx("button", {
						type: "submit",
						className: "sa-create-btn",
						disabled: creating,
						children: creating ? "Creating…" : "+ Create Admin"
					})
				]
			})]
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "dash-section",
			style: { marginTop: 24 },
			children: [/* @__PURE__ */ jsxs("h2", {
				className: "dash-section-title",
				children: [
					"All Admins (",
					admins.length,
					")"
				]
			}), loading ? /* @__PURE__ */ jsx("p", {
				className: "dash-empty",
				children: "Loading admins..."
			}) : admins.length === 0 ? /* @__PURE__ */ jsx("p", {
				className: "dash-empty",
				children: "No admins yet. Create one above."
			}) : /* @__PURE__ */ jsx("div", {
				className: "dash-table-wrap",
				children: /* @__PURE__ */ jsxs("table", {
					className: "dash-table",
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsx("tr", { children: [
						"Name",
						"Email",
						"Role",
						"Created On",
						"Action"
					].map((h) => /* @__PURE__ */ jsx("th", { children: h }, h)) }) }), /* @__PURE__ */ jsx("tbody", { children: admins.map((a, i) => /* @__PURE__ */ jsxs("tr", {
						className: i % 2 === 0 ? "" : "alt",
						children: [
							/* @__PURE__ */ jsx("td", {
								className: "bold",
								children: a.name
							}),
							/* @__PURE__ */ jsx("td", {
								className: "muted",
								children: a.email
							}),
							/* @__PURE__ */ jsx("td", {
								className: "muted",
								children: a.role === "paymentadmin" ? "Payment Admin" : "Admin"
							}),
							/* @__PURE__ */ jsx("td", {
								className: "muted",
								children: new Date(a.createdAt).toLocaleDateString("en-IN", {
									day: "numeric",
									month: "short",
									year: "numeric"
								})
							}),
							/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("button", {
								className: "btn-reject",
								onClick: () => setDeleteConfirm({
									id: a._id,
									name: a.name
								}),
								children: "Remove"
							}) })
						]
					}, a._id)) })]
				})
			})]
		})
	] });
}
function EmployeeAdminsTab() {
	const [employees, setEmployees] = useState([]);
	const [loading, setLoading] = useState(true);
	const [createForm, setCreateForm] = useState({
		name: "",
		email: "",
		password: ""
	});
	const [showPassword, setShowPassword] = useState(false);
	const [formError, setFormError] = useState("");
	const [formSuccess, setFormSuccess] = useState("");
	const [creating, setCreating] = useState(false);
	const [deleteConfirm, setDeleteConfirm] = useState(null);
	const [editTarget, setEditTarget] = useState(null);
	const editDialogRef = useRef(null);
	useModalA11y(editDialogRef, !!editTarget, () => setEditTarget(null));
	const [editForm, setEditForm] = useState({
		name: "",
		email: ""
	});
	const [editSaving, setEditSaving] = useState(false);
	const [editError, setEditError] = useState("");
	const fetchEmployees = () => {
		api.get("/api/superadmin/employee-admins").then((res) => setEmployees(res.data)).catch(console.error).finally(() => setLoading(false));
	};
	useEffect(() => {
		fetchEmployees();
	}, []);
	const handleCreate = async (e) => {
		e.preventDefault();
		setFormError("");
		setFormSuccess("");
		setCreating(true);
		try {
			const res = await api.post("/api/superadmin/employee-admins", createForm);
			setEmployees((prev) => [res.data.employee, ...prev]);
			setCreateForm({
				name: "",
				email: "",
				password: ""
			});
			setFormSuccess("Employee Admin created successfully!");
			setTimeout(() => setFormSuccess(""), 4e3);
		} catch (err) {
			setFormError(err.response?.data?.msg || "Failed to create Employee Admin.");
		}
		setCreating(false);
	};
	const handleDelete = async (id) => {
		setDeleteConfirm(null);
		try {
			await api.delete(`/api/superadmin/employee-admins/${id}`);
			setEmployees((prev) => prev.filter((e) => e._id !== id));
			setFormSuccess("Employee Admin removed.");
			setTimeout(() => setFormSuccess(""), 4e3);
		} catch (err) {
			setFormError(err.response?.data?.msg || "Failed to remove Employee Admin.");
		}
	};
	const handleToggleDisable = async (emp) => {
		try {
			const res = await api.put(`/api/superadmin/employee-admins/${emp._id}/toggle-disable`);
			setEmployees((prev) => prev.map((e) => e._id === emp._id ? {
				...e,
				accountDisabled: res.data.accountDisabled
			} : e));
			setFormSuccess(res.data.msg);
			setTimeout(() => setFormSuccess(""), 4e3);
		} catch (err) {
			setFormError(err.response?.data?.msg || "Failed to update account status.");
		}
	};
	const openEdit = (emp) => {
		setEditTarget(emp);
		setEditForm({
			name: emp.name,
			email: emp.email
		});
		setEditError("");
	};
	const handleEdit = async (e) => {
		e.preventDefault();
		setEditError("");
		setEditSaving(true);
		try {
			const res = await api.put(`/api/superadmin/employee-admins/${editTarget._id}`, editForm);
			setEmployees((prev) => prev.map((emp) => emp._id === editTarget._id ? res.data.employee : emp));
			setEditTarget(null);
			setFormSuccess("Employee Admin updated.");
			setTimeout(() => setFormSuccess(""), 4e3);
		} catch (err) {
			setEditError(err.response?.data?.msg || "Failed to update Employee Admin.");
		}
		setEditSaving(false);
	};
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		deleteConfirm && /* @__PURE__ */ jsx(DeleteConfirmDialog, {
			name: deleteConfirm.name,
			onCancel: () => setDeleteConfirm(null),
			onConfirm: () => handleDelete(deleteConfirm.id)
		}),
		editTarget && /* @__PURE__ */ jsx("div", {
			style: {
				position: "fixed",
				inset: 0,
				zIndex: 9999,
				background: "rgba(0,0,0,0.4)",
				display: "flex",
				alignItems: "center",
				justifyContent: "center",
				padding: 16
			},
			onClick: () => setEditTarget(null),
			children: /* @__PURE__ */ jsxs("div", {
				ref: editDialogRef,
				role: "dialog",
				"aria-modal": "true",
				"aria-label": "Edit Employee Admin",
				style: {
					background: "#fff",
					borderRadius: 16,
					padding: "28px 32px",
					maxWidth: 440,
					width: "100%",
					boxShadow: "0 20px 60px rgba(0,0,0,0.25)"
				},
				onClick: (e) => e.stopPropagation(),
				children: [
					/* @__PURE__ */ jsx("h3", {
						style: {
							margin: "0 0 20px",
							fontSize: 17,
							color: "#111827"
						},
						children: "Edit Employee Admin"
					}),
					editError && /* @__PURE__ */ jsx("div", {
						className: "sa-form-error",
						style: { marginBottom: 12 },
						children: editError
					}),
					/* @__PURE__ */ jsxs("form", {
						onSubmit: handleEdit,
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "sa-field",
								style: { marginBottom: 14 },
								children: [/* @__PURE__ */ jsx("label", { children: "Full Name" }), /* @__PURE__ */ jsx("input", {
									type: "text",
									value: editForm.name,
									onChange: (e) => setEditForm({
										...editForm,
										name: e.target.value
									}),
									required: true,
									disabled: editSaving
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "sa-field",
								style: { marginBottom: 20 },
								children: [/* @__PURE__ */ jsx("label", { children: "Email Address" }), /* @__PURE__ */ jsx("input", {
									type: "email",
									value: editForm.email,
									onChange: (e) => setEditForm({
										...editForm,
										email: e.target.value
									}),
									required: true,
									disabled: editSaving
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								style: {
									display: "flex",
									gap: 10,
									justifyContent: "flex-end"
								},
								children: [/* @__PURE__ */ jsx("button", {
									type: "button",
									onClick: () => setEditTarget(null),
									style: {
										padding: "9px 20px",
										borderRadius: 8,
										border: "1.5px solid #d1d5db",
										background: "#fff",
										color: "#374151",
										fontSize: 13,
										fontWeight: 600,
										cursor: "pointer"
									},
									children: "Cancel"
								}), /* @__PURE__ */ jsx("button", {
									type: "submit",
									disabled: editSaving,
									style: {
										padding: "9px 22px",
										borderRadius: 8,
										border: "none",
										background: "#0369a1",
										color: "#fff",
										fontSize: 13,
										fontWeight: 700,
										cursor: "pointer",
										opacity: editSaving ? .7 : 1
									},
									children: editSaving ? "Saving…" : "Save Changes"
								})]
							})
						]
					})
				]
			})
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "dash-section",
			children: [/* @__PURE__ */ jsx("h2", {
				className: "dash-section-title",
				children: "Create New Employee Admin"
			}), /* @__PURE__ */ jsxs("form", {
				onSubmit: handleCreate,
				className: "sa-form",
				children: [
					formError && /* @__PURE__ */ jsx("div", {
						className: "sa-form-error",
						children: formError
					}),
					formSuccess && /* @__PURE__ */ jsx("div", {
						className: "sa-form-success",
						children: formSuccess
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "sa-form-row",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "sa-field",
								children: [/* @__PURE__ */ jsx("label", { children: "Full Name" }), /* @__PURE__ */ jsx("input", {
									type: "text",
									placeholder: "e.g. Priya Nair",
									value: createForm.name,
									onChange: (e) => setCreateForm({
										...createForm,
										name: e.target.value
									}),
									required: true,
									disabled: creating
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "sa-field",
								children: [/* @__PURE__ */ jsx("label", { children: "Email Address" }), /* @__PURE__ */ jsx("input", {
									type: "email",
									placeholder: "employee@humancare.com",
									value: createForm.email,
									onChange: (e) => setCreateForm({
										...createForm,
										email: e.target.value
									}),
									required: true,
									disabled: creating
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "sa-field",
								children: [/* @__PURE__ */ jsx("label", { children: "Password" }), /* @__PURE__ */ jsxs("div", {
									style: { position: "relative" },
									children: [/* @__PURE__ */ jsx("input", {
										type: showPassword ? "text" : "password",
										placeholder: "8+ chars, upper/lower, number, symbol",
										value: createForm.password,
										onChange: (e) => setCreateForm({
											...createForm,
											password: e.target.value
										}),
										required: true,
										disabled: creating,
										style: { paddingRight: 44 }
									}), /* @__PURE__ */ jsx("button", {
										type: "button",
										onClick: () => setShowPassword(!showPassword),
										tabIndex: -1,
										style: {
											position: "absolute",
											right: 12,
											top: "50%",
											transform: "translateY(-50%)",
											background: "none",
											border: "none",
											cursor: "pointer",
											color: "#94a3b8",
											padding: 5,
											display: "flex",
											alignItems: "center"
										},
										children: /* @__PURE__ */ jsx(EyeIcon, { open: showPassword })
									})]
								})]
							})
						]
					}),
					/* @__PURE__ */ jsx("button", {
						type: "submit",
						className: "sa-create-btn",
						disabled: creating,
						children: creating ? "Creating…" : "+ Create Employee Admin"
					})
				]
			})]
		}),
		/* @__PURE__ */ jsxs("div", {
			className: "dash-section",
			style: { marginTop: 24 },
			children: [/* @__PURE__ */ jsxs("h2", {
				className: "dash-section-title",
				children: [
					"All Employee Admins (",
					employees.length,
					")"
				]
			}), loading ? /* @__PURE__ */ jsx("p", {
				className: "dash-empty",
				children: "Loading employee admins..."
			}) : employees.length === 0 ? /* @__PURE__ */ jsx("p", {
				className: "dash-empty",
				children: "No Employee Admins yet. Create one above."
			}) : /* @__PURE__ */ jsx("div", {
				className: "dash-table-wrap",
				children: /* @__PURE__ */ jsxs("table", {
					className: "dash-table",
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsx("tr", { children: [
						"Name",
						"Email",
						"Status",
						"Created On",
						"Actions"
					].map((h) => /* @__PURE__ */ jsx("th", { children: h }, h)) }) }), /* @__PURE__ */ jsx("tbody", { children: employees.map((emp, i) => /* @__PURE__ */ jsxs("tr", {
						className: i % 2 === 0 ? "" : "alt",
						children: [
							/* @__PURE__ */ jsx("td", {
								className: "bold",
								children: emp.name
							}),
							/* @__PURE__ */ jsx("td", {
								className: "muted",
								children: emp.email
							}),
							/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("span", {
								style: {
									display: "inline-block",
									padding: "2px 10px",
									borderRadius: 20,
									fontSize: 11,
									fontWeight: 700,
									background: emp.accountDisabled ? "#fef2f2" : "#f0fdf4",
									color: emp.accountDisabled ? "#dc2626" : "#16a34a"
								},
								children: emp.accountDisabled ? "Disabled" : "Active"
							}) }),
							/* @__PURE__ */ jsx("td", {
								className: "muted",
								children: new Date(emp.createdAt).toLocaleDateString("en-IN", {
									day: "numeric",
									month: "short",
									year: "numeric"
								})
							}),
							/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsxs("div", {
								style: {
									display: "flex",
									gap: 6,
									flexWrap: "wrap"
								},
								children: [
									/* @__PURE__ */ jsx("button", {
										className: "btn-approve",
										onClick: () => openEdit(emp),
										style: {
											fontSize: 12,
											padding: "4px 12px"
										},
										children: "Edit"
									}),
									/* @__PURE__ */ jsx("button", {
										onClick: () => handleToggleDisable(emp),
										style: {
											fontSize: 12,
											padding: "4px 12px",
											borderRadius: 6,
											border: "none",
											cursor: "pointer",
											fontWeight: 600,
											background: emp.accountDisabled ? "#f0fdf4" : "#fff3cd",
											color: emp.accountDisabled ? "#16a34a" : "#92400e"
										},
										children: emp.accountDisabled ? "Enable" : "Disable"
									}),
									/* @__PURE__ */ jsx("button", {
										className: "btn-reject",
										onClick: () => setDeleteConfirm({
											id: emp._id,
											name: emp.name
										}),
										style: {
											fontSize: 12,
											padding: "4px 12px"
										},
										children: "Remove"
									})
								]
							}) })
						]
					}, emp._id)) })]
				})
			})]
		})
	] });
}
function DeleteConfirmDialog({ name, onCancel, onConfirm }) {
	const removeDialogRef = useRef(null);
	useModalA11y(removeDialogRef, true, onCancel);
	return /* @__PURE__ */ jsx("div", {
		style: {
			position: "fixed",
			inset: 0,
			zIndex: 9999,
			background: "rgba(0,0,0,0.4)",
			display: "flex",
			alignItems: "center",
			justifyContent: "center",
			padding: 16
		},
		onClick: onCancel,
		children: /* @__PURE__ */ jsxs("div", {
			ref: removeDialogRef,
			role: "alertdialog",
			"aria-modal": "true",
			"aria-label": "Remove account",
			style: {
				background: "#fff",
				borderRadius: 14,
				padding: "28px 32px",
				maxWidth: 400,
				width: "100%",
				textAlign: "center",
				boxShadow: "0 20px 60px rgba(0,0,0,0.25)"
			},
			onClick: (e) => e.stopPropagation(),
			children: [
				/* @__PURE__ */ jsx("div", {
					style: {
						fontSize: 36,
						marginBottom: 12
					},
					children: "⚠"
				}),
				/* @__PURE__ */ jsx("h3", {
					style: {
						margin: "0 0 8px",
						fontSize: 17,
						color: "#111827"
					},
					children: "Remove Account?"
				}),
				/* @__PURE__ */ jsxs("p", {
					style: {
						margin: "0 0 6px",
						fontSize: 14,
						color: "#374151"
					},
					children: [
						"You are about to remove ",
						/* @__PURE__ */ jsx("strong", { children: name }),
						"."
					]
				}),
				/* @__PURE__ */ jsx("p", {
					style: {
						margin: "0 0 24px",
						fontSize: 13,
						color: "#6b7280"
					},
					children: "This action cannot be undone."
				}),
				/* @__PURE__ */ jsxs("div", {
					style: {
						display: "flex",
						gap: 10,
						justifyContent: "center"
					},
					children: [/* @__PURE__ */ jsx("button", {
						onClick: onCancel,
						style: {
							padding: "9px 20px",
							borderRadius: 8,
							border: "1.5px solid #d1d5db",
							background: "#fff",
							color: "#374151",
							fontSize: 13,
							fontWeight: 600,
							cursor: "pointer"
						},
						children: "Cancel"
					}), /* @__PURE__ */ jsx("button", {
						onClick: onConfirm,
						style: {
							padding: "9px 22px",
							borderRadius: 8,
							border: "none",
							background: "#dc2626",
							color: "#fff",
							fontSize: 13,
							fontWeight: 700,
							cursor: "pointer"
						},
						children: "Yes, Remove"
					})]
				})
			]
		})
	});
}
function SuperAdminDashboard() {
	const { admin: user, loading: authLoading, logout: contextLogout } = useAdmin();
	const [activeTab, setActiveTab] = useState("admins");
	const navigate = useNavigate();
	useEffect(() => {
		if (!authLoading && (!user || user.role !== "superadmin")) navigate("/adminauth");
	}, [
		user,
		authLoading,
		navigate
	]);
	const handleLogout = async () => {
		await contextLogout();
		navigate("/adminauth");
	};
	if (authLoading || !user) return null;
	return /* @__PURE__ */ jsxs("div", {
		className: "dash-wrapper",
		children: [/* @__PURE__ */ jsxs("aside", {
			className: "dash-sidebar",
			style: { background: "#1e1b4b" },
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "dash-sidebar-brand",
					children: [/* @__PURE__ */ jsx("div", {
						className: "dash-brand-mark",
						style: { background: "#6d28d9" },
						children: "H"
					}), /* @__PURE__ */ jsx("span", { children: "Humancare" })]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "dash-profile",
					children: [
						/* @__PURE__ */ jsx("div", {
							className: "dash-avatar",
							style: { background: "#6d28d9" },
							children: user.name?.[0]?.toUpperCase()
						}),
						/* @__PURE__ */ jsx("div", {
							className: "dash-profile-name",
							children: user.name
						}),
						/* @__PURE__ */ jsx("div", {
							className: "dash-profile-email",
							children: user.email
						}),
						/* @__PURE__ */ jsx("span", {
							className: "dash-role-badge",
							style: { background: "#6d28d9" },
							children: "Super Admin"
						})
					]
				}),
				/* @__PURE__ */ jsxs("nav", {
					className: "dash-nav",
					children: [
						/* @__PURE__ */ jsx("button", {
							className: `dash-nav-item${activeTab === "admins" ? " active" : ""}`,
							onClick: () => setActiveTab("admins"),
							children: "Manage Admins"
						}),
						/* @__PURE__ */ jsx("button", {
							className: `dash-nav-item${activeTab === "employeeAdmins" ? " active" : ""}`,
							onClick: () => setActiveTab("employeeAdmins"),
							children: "Employee Admins"
						}),
						/* @__PURE__ */ jsx("button", {
							className: `dash-nav-item${activeTab === "partnerCompanies" ? " active" : ""}`,
							onClick: () => setActiveTab("partnerCompanies"),
							children: "Partner Companies"
						}),
						/* @__PURE__ */ jsx("button", {
							className: `dash-nav-item${activeTab === "healthcareManagement" ? " active" : ""}`,
							onClick: () => setActiveTab("healthcareManagement"),
							children: "Healthcare Management"
						}),
						/* @__PURE__ */ jsx("button", {
							className: `dash-nav-item${activeTab === "paymentLinks" ? " active" : ""}`,
							onClick: () => setActiveTab("paymentLinks"),
							children: "Payment Links"
						}),
						/* @__PURE__ */ jsx("button", {
							className: `dash-nav-item${activeTab === "paymentHistory" ? " active" : ""}`,
							onClick: () => setActiveTab("paymentHistory"),
							children: "Payment History"
						}),
						/* @__PURE__ */ jsx("button", {
							className: `dash-nav-item${activeTab === "servicesPrices" ? " active" : ""}`,
							onClick: () => setActiveTab("servicesPrices"),
							children: "Services Price"
						}),
						/* @__PURE__ */ jsx("button", {
							className: `dash-nav-item${activeTab === "blogs" ? " active" : ""}`,
							onClick: () => setActiveTab("blogs"),
							children: "Blogs"
						}),
						/* @__PURE__ */ jsx("button", {
							className: "dash-nav-item",
							onClick: () => navigate("/admin-dashboard"),
							children: "Admin Dashboard"
						})
					]
				}),
				/* @__PURE__ */ jsx("button", {
					className: "dash-logout",
					onClick: handleLogout,
					children: "Logout"
				})
			]
		}), /* @__PURE__ */ jsxs("main", {
			className: "dash-main",
			id: "main-content",
			tabIndex: -1,
			children: [/* @__PURE__ */ jsxs("header", {
				className: "dash-topbar",
				style: { borderBottom: "1px solid #ede9fe" },
				children: [/* @__PURE__ */ jsx("div", {
					className: "dash-topbar-title",
					style: { color: "#6d28d9" },
					children: "Super Admin Portal"
				}), /* @__PURE__ */ jsxs("span", {
					className: "dash-topbar-user",
					children: ["Welcome, ", user.name]
				})]
			}), /* @__PURE__ */ jsxs("div", {
				className: "dash-content",
				children: [
					activeTab === "admins" && /* @__PURE__ */ jsx(AdminsTab, {}),
					activeTab === "employeeAdmins" && /* @__PURE__ */ jsx(EmployeeAdminsTab, {}),
					activeTab === "partnerCompanies" && /* @__PURE__ */ jsx(PartnerCompaniesTab, {}),
					activeTab === "servicesPrices" && /* @__PURE__ */ jsx(ServicesPrices, {}),
					activeTab === "blogs" && /* @__PURE__ */ jsx(BlogsManager, {}),
					activeTab === "healthcareManagement" && /* @__PURE__ */ jsx(HealthcareManagement, {}),
					activeTab === "paymentLinks" && /* @__PURE__ */ jsx("div", {
						className: "sa-payment-scope",
						children: /* @__PURE__ */ jsx(PaymentLinks, {})
					}),
					activeTab === "paymentHistory" && /* @__PURE__ */ jsx("div", {
						className: "sa-payment-scope",
						children: /* @__PURE__ */ jsx(PaymentLinkHistory, {})
					})
				]
			})]
		})]
	});
}
//#endregion
export { SuperAdminDashboard as default };
