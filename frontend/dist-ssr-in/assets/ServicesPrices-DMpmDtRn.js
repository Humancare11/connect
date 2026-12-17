import { t as api } from "./api-Hy3yifFV.js";
import { f as useConfirm } from "../entry-server.js";
import { useEffect, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/healthcarePrices.js
var PRICE_CURRENCIES = [
	{
		code: "USD",
		symbol: "$",
		field: "price",
		lockField: null
	},
	{
		code: "EUR",
		symbol: "€",
		field: "priceEur",
		lockField: "priceEurLocked"
	},
	{
		code: "GBP",
		symbol: "£",
		field: "priceGbp",
		lockField: "priceGbpLocked"
	},
	{
		code: "INR",
		symbol: "₹",
		field: "priceInr",
		lockField: "priceInrLocked"
	}
];
var MAX_PRICE = 1e5;
var MAX_PRICE_INR = 1e6;
var maxPriceFor = (code) => code === "INR" ? MAX_PRICE_INR : MAX_PRICE;
var MIN_PRICE = .01;
var minPriceFor = (code) => code === "INR" ? 1 : MIN_PRICE;
var isUnset = (value) => value === null || value === void 0;
function formatMoney(value, currency) {
	if (value === null || value === void 0 || value === "") return null;
	const amount = Number(value);
	if (!Number.isFinite(amount)) return null;
	return `${PRICE_CURRENCIES.find((c) => c.code === currency)?.symbol || "$"}${amount.toLocaleString(currency === "INR" ? "en-IN" : "en-US", {
		minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
		maximumFractionDigits: 2
	})}`;
}
var isMissingForeignPrice = (category) => isUnset(category.priceEur) || isUnset(category.priceGbp) || isUnset(category.priceInr);
function checkCategoryPrices(form, creating) {
	for (const { code, field, lockField } of PRICE_CURRENCIES) {
		const label = `${code} price`;
		const required = field === "price" || creating || Boolean(lockField && form[lockField]);
		const text = String(form[field] ?? "").trim();
		if (!text) {
			if (!required) continue;
			return creating || field === "price" ? `${label} is required.` : `${label} cannot be cleared once it is set.`;
		}
		const value = Number(text);
		const max = maxPriceFor(code);
		if (!/^\d+(\.\d+)?$/.test(text) || !(value > 0)) return `${label} must be greater than 0.`;
		if (value < minPriceFor(code)) return `${label} must be at least ${minPriceFor(code)}.`;
		if (value > max) return `${label} must not be more than ${max.toLocaleString(code === "INR" ? "en-IN" : "en-US")}.`;
		if (!/^\d+(\.\d{1,2})?$/.test(text)) return `${label} can have at most 2 decimal places.`;
	}
	return "";
}
//#endregion
//#region src/pages/admin/ServicesPrices.jsx
var isSet = (value) => value !== null && value !== void 0;
var text = (value) => isSet(value) ? String(value) : "";
function ServicesPrices() {
	const confirm = useConfirm();
	const emptyForm = {
		name: "",
		price: "",
		priceEur: "",
		priceGbp: "",
		priceInr: "",
		priceEurLocked: false,
		priceGbpLocked: false,
		priceInrLocked: false,
		icon: "",
		description: "",
		slug: ""
	};
	const [services, setServices] = useState([]);
	const [form, setForm] = useState(emptyForm);
	const [editingId, setEditingId] = useState("");
	const [loading, setLoading] = useState(true);
	const [saving, setSaving] = useState(false);
	const [message, setMessage] = useState("");
	const [error, setError] = useState("");
	const [priceTab, setPriceTab] = useState("USD");
	const [missingOnly, setMissingOnly] = useState(false);
	const loadServices = async () => {
		setLoading(true);
		try {
			const res = await api.get("/api/services/admin");
			setServices(Array.isArray(res.data) ? res.data : []);
		} catch (err) {
			setError(err.response?.data?.msg || "Failed to load services.");
		} finally {
			setLoading(false);
		}
	};
	useEffect(() => {
		loadServices();
	}, []);
	const resetForm = () => {
		setForm(emptyForm);
		setEditingId("");
		setError("");
	};
	const handleSubmit = async (e) => {
		e.preventDefault();
		setError("");
		setMessage("");
		const problem = checkCategoryPrices(form, !editingId);
		if (problem) {
			setError(problem);
			return;
		}
		setSaving(true);
		const payload = {
			name: form.name.trim(),
			price: Number(form.price),
			icon: form.icon.trim(),
			description: form.description.trim(),
			...editingId && form.slug.trim() ? { slug: form.slug.trim() } : {}
		};
		for (const { field } of PRICE_CURRENCIES) if (field !== "price" && String(form[field]).trim()) payload[field] = Number(form[field]);
		try {
			const saved = (editingId ? await api.put(`/api/services/${editingId}`, payload) : await api.post("/api/services", payload)).data.service;
			const shown = {
				...saved,
				priceEur: saved.priceEur ?? null,
				priceGbp: saved.priceGbp ?? null,
				priceInr: saved.priceInr ?? null
			};
			setServices((prev) => {
				if (editingId) return prev.map((service) => service._id === shown._id ? shown : service);
				return [...prev, shown].sort((a, b) => a.name.localeCompare(b.name));
			});
			setMessage(editingId ? "Service updated." : "Service created.");
			resetForm();
		} catch (err) {
			setError(err.response?.data?.msg || "Failed to save service.");
		} finally {
			setSaving(false);
		}
	};
	const handleEdit = (service) => {
		setEditingId(service._id);
		setForm({
			name: service.name || "",
			price: text(service.price),
			priceEur: text(service.priceEur),
			priceGbp: text(service.priceGbp),
			priceInr: text(service.priceInr),
			priceEurLocked: isSet(service.priceEur),
			priceGbpLocked: isSet(service.priceGbp),
			priceInrLocked: isSet(service.priceInr),
			icon: service.icon || "",
			description: service.description || "",
			slug: service.slug || ""
		});
		setError("");
		setMessage("");
	};
	const handleDelete = async (service) => {
		if (!await confirm({
			title: "Delete service",
			message: `Delete ${service.name}?`,
			confirmText: "Delete",
			tone: "danger"
		})) return;
		setError("");
		setMessage("");
		try {
			await api.delete(`/api/services/${service._id}`);
			setServices((prev) => prev.filter((item) => item._id !== service._id));
			if (editingId === service._id) resetForm();
			setMessage("Service deleted.");
		} catch (err) {
			setError(err.response?.data?.msg || "Failed to delete service.");
		}
	};
	const renderIcon = (icon) => {
		const value = String(icon || "").trim();
		if (/^(https?:)?\/\//.test(value) || value.startsWith("/") || value.startsWith("data:image/")) return /* @__PURE__ */ jsx("img", {
			decoding: "async",
			className: "sp-icon-img",
			src: value,
			alt: ""
		});
		return /* @__PURE__ */ jsx("span", {
			className: "sp-icon-text",
			children: value
		});
	};
	const copySlug = async (slug) => {
		try {
			await navigator.clipboard.writeText(slug);
			setMessage(`Copied slug "${slug}" to clipboard.`);
		} catch {}
	};
	const tabField = PRICE_CURRENCIES.find((c) => c.code === priceTab).field;
	const missingCount = services.filter(isMissingForeignPrice).length;
	const visibleServices = missingOnly ? services.filter(isMissingForeignPrice) : services;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("div", {
		className: "dash-section",
		children: [/* @__PURE__ */ jsx("h2", {
			className: "dash-section-title",
			children: editingId ? "Edit Service" : "Create New Service"
		}), /* @__PURE__ */ jsxs("form", {
			onSubmit: handleSubmit,
			className: "sa-form",
			children: [
				error && /* @__PURE__ */ jsx("div", {
					className: "sa-form-error",
					children: error
				}),
				message && /* @__PURE__ */ jsx("div", {
					className: "sa-form-success",
					children: message
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "sa-form-row",
					children: [/* @__PURE__ */ jsxs("div", {
						className: "sa-field",
						children: [/* @__PURE__ */ jsx("label", { children: "Service Name" }), /* @__PURE__ */ jsx("input", {
							type: "text",
							value: form.name,
							onChange: (e) => setForm({
								...form,
								name: e.target.value
							}),
							placeholder: "Online Doctor Consultation",
							required: true,
							disabled: saving
						})]
					}), /* @__PURE__ */ jsxs("div", {
						className: "sa-field",
						children: [/* @__PURE__ */ jsx("label", { children: "Icon" }), /* @__PURE__ */ jsx("input", {
							type: "text",
							value: form.icon,
							onChange: (e) => setForm({
								...form,
								icon: e.target.value
							}),
							placeholder: "stethoscope or /icon.png",
							required: true,
							disabled: saving
						})]
					})]
				}),
				/* @__PURE__ */ jsx("div", {
					className: "sa-field",
					children: /* @__PURE__ */ jsx("p", {
						className: "hcm-price-help",
						children: editingId ? "Enter each price by hand - nothing is converted. A price that is already set can be changed but not cleared; EUR / GBP / INR that show as empty can be filled in later." : "All four prices are required (more than 0, at most 2 decimals; at least 0.01, or 1 for INR; up to 100,000, and up to 10,00,000 for INR). Enter each by hand - nothing is converted. INR is what customers in India pay, through Razorpay."
					})
				}),
				/* @__PURE__ */ jsx("div", {
					className: "sa-form-row",
					children: PRICE_CURRENCIES.map(({ code, symbol, field, lockField }) => {
						const required = !editingId || field === "price" || Boolean(lockField && form[lockField]);
						return /* @__PURE__ */ jsxs("div", {
							className: "sa-field",
							children: [/* @__PURE__ */ jsxs("label", {
								htmlFor: `sp-${field}`,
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
								id: `sp-${field}`,
								type: "number",
								min: code === "INR" ? "1" : "0.01",
								max: code === "INR" ? MAX_PRICE_INR : MAX_PRICE,
								step: "0.01",
								inputMode: "decimal",
								value: form[field],
								onChange: (e) => setForm({
									...form,
									[field]: e.target.value
								}),
								placeholder: code === "INR" ? "1499" : "25",
								required,
								disabled: saving
							})]
						}, field);
					})
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "sa-field",
					children: [/* @__PURE__ */ jsx("label", { children: "Description" }), /* @__PURE__ */ jsx("textarea", {
						className: "sp-textarea",
						value: form.description,
						onChange: (e) => setForm({
							...form,
							description: e.target.value
						}),
						placeholder: "Short service description",
						required: true,
						disabled: saving
					})]
				}),
				editingId && /* @__PURE__ */ jsxs("div", {
					className: "sa-field",
					children: [/* @__PURE__ */ jsx("label", { children: "Slug (used by the website to look up this service's price — changing it will break any page still using the old slug)" }), /* @__PURE__ */ jsx("input", {
						type: "text",
						value: form.slug,
						onChange: (e) => setForm({
							...form,
							slug: e.target.value
						}),
						placeholder: "auto-generated-from-name",
						disabled: saving
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "sp-form-actions",
					children: [/* @__PURE__ */ jsx("button", {
						type: "submit",
						className: "sa-create-btn",
						disabled: saving,
						children: saving ? "Saving..." : editingId ? "Update Service" : "+ Create Service"
					}), editingId && /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "sp-cancel-btn",
						onClick: resetForm,
						disabled: saving,
						children: "Cancel"
					})]
				})
			]
		})]
	}), /* @__PURE__ */ jsxs("div", {
		className: "dash-section",
		style: { marginTop: 24 },
		children: [
			/* @__PURE__ */ jsxs("h2", {
				className: "dash-section-title",
				children: [
					"All Services (",
					visibleServices.length,
					")"
				]
			}),
			/* @__PURE__ */ jsx("div", {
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
			}),
			missingCount > 0 && /* @__PURE__ */ jsxs("div", {
				className: "hcm-banner",
				role: "status",
				children: [/* @__PURE__ */ jsxs("span", { children: [
					/* @__PURE__ */ jsx("strong", { children: missingCount }),
					" ",
					missingCount === 1 ? "service is" : "services are",
					" missing EUR/GBP/INR prices."
				] }), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "hcm-banner-btn",
					onClick: () => setMissingOnly((v) => !v),
					children: missingOnly ? "Show all services" : "Show only these"
				})]
			}),
			loading ? /* @__PURE__ */ jsx("p", {
				className: "dash-empty",
				children: "Loading services..."
			}) : services.length === 0 ? /* @__PURE__ */ jsx("p", {
				className: "dash-empty",
				children: "No services yet. Create one above."
			}) : /* @__PURE__ */ jsx("div", {
				className: "dash-table-wrap",
				children: /* @__PURE__ */ jsxs("table", {
					className: "dash-table",
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("th", { children: "Icon" }),
						/* @__PURE__ */ jsx("th", { children: "Name" }),
						/* @__PURE__ */ jsx("th", { children: "Slug" }),
						/* @__PURE__ */ jsx("th", { children: "Description" }),
						/* @__PURE__ */ jsxs("th", { children: [
							"Price (",
							priceTab,
							")"
						] }),
						/* @__PURE__ */ jsx("th", { children: "Actions" })
					] }) }), /* @__PURE__ */ jsx("tbody", { children: visibleServices.map((service, index) => /* @__PURE__ */ jsxs("tr", {
						className: index % 2 === 0 ? "" : "alt",
						children: [
							/* @__PURE__ */ jsx("td", { children: renderIcon(service.icon) }),
							/* @__PURE__ */ jsx("td", {
								className: "bold",
								children: service.name
							}),
							/* @__PURE__ */ jsx("td", {
								className: "muted",
								children: /* @__PURE__ */ jsx("code", {
									style: { cursor: "pointer" },
									title: "Click to copy",
									onClick: () => copySlug(service.slug),
									children: service.slug
								})
							}),
							/* @__PURE__ */ jsx("td", {
								className: "muted",
								children: service.description
							}),
							/* @__PURE__ */ jsx("td", {
								className: "muted",
								children: formatMoney(service[tabField], priceTab) || /* @__PURE__ */ jsx("span", {
									className: "hcm-not-set",
									children: "Not set"
								})
							}),
							/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsxs("div", {
								className: "actions-cell",
								children: [/* @__PURE__ */ jsx("button", {
									className: "btn-approve",
									type: "button",
									onClick: () => handleEdit(service),
									children: "Edit"
								}), /* @__PURE__ */ jsx("button", {
									className: "btn-reject",
									type: "button",
									onClick: () => handleDelete(service),
									children: "Delete"
								})]
							}) })
						]
					}, service._id)) })]
				})
			})
		]
	})] });
}
//#endregion
export { formatMoney as a, ServicesPrices as default, checkCategoryPrices as i, MAX_PRICE_INR as n, isMissingForeignPrice as o, PRICE_CURRENCIES as r, MAX_PRICE as t };
