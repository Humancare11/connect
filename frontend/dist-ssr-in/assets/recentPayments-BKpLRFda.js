import { useMemo, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/B2cInvoiceFields.jsx
function B2cInvoiceFields({ person, onPersonChange, serviceState, currency, totalText, children }) {
	const { services, updateService, addService, removeService } = serviceState;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsxs("section", {
			className: "pl-section",
			children: [
				/* @__PURE__ */ jsx("h3", {
					className: "pl-section__title",
					children: "Customer"
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "pl-form-grid pl-form-grid--2",
					children: [/* @__PURE__ */ jsxs("label", {
						className: "pl-field",
						children: [/* @__PURE__ */ jsx("span", { children: "Full name *" }), /* @__PURE__ */ jsx("input", {
							className: "pl-input",
							type: "text",
							maxLength: 120,
							required: true,
							value: person.name,
							onChange: (event) => onPersonChange("name", event.target.value),
							placeholder: "Rahul Mehta"
						})]
					}), /* @__PURE__ */ jsxs("label", {
						className: "pl-field",
						children: [/* @__PURE__ */ jsx("span", { children: "Email *" }), /* @__PURE__ */ jsx("input", {
							className: "pl-input",
							type: "email",
							maxLength: 254,
							required: true,
							value: person.email,
							onChange: (event) => onPersonChange("email", event.target.value),
							placeholder: "name@gmail.com"
						})]
					})]
				}),
				/* @__PURE__ */ jsx("p", {
					className: "pl-hint",
					children: "Only the name and email are printed on the invoice."
				})
			]
		}),
		children,
		/* @__PURE__ */ jsxs("section", {
			className: "pl-section",
			children: [
				/* @__PURE__ */ jsx("h3", {
					className: "pl-section__title",
					children: "Services"
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "pl-items",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "pl-item-row pl-item-row--service pl-item-row--head",
							"aria-hidden": "true",
							children: [
								/* @__PURE__ */ jsx("span", { children: "Description" }),
								/* @__PURE__ */ jsxs("span", { children: [
									"Amount (",
									currency,
									")"
								] }),
								/* @__PURE__ */ jsx("span", {})
							]
						}),
						services.map((service) => /* @__PURE__ */ jsxs("div", {
							className: "pl-item-row pl-item-row--service",
							children: [
								/* @__PURE__ */ jsx("input", {
									className: "pl-input",
									type: "text",
									maxLength: 200,
									required: true,
									value: service.description,
									onChange: (event) => updateService(service.id, "description", event.target.value),
									placeholder: "Tele Consultation",
									"aria-label": "Description"
								}),
								/* @__PURE__ */ jsx("input", {
									className: "pl-input",
									type: "number",
									min: "0.01",
									step: "0.01",
									required: true,
									value: service.amount,
									onChange: (event) => updateService(service.id, "amount", event.target.value),
									placeholder: "0.00",
									"aria-label": "Amount"
								}),
								/* @__PURE__ */ jsx("button", {
									className: "pl-item-row__remove",
									type: "button",
									disabled: services.length === 1,
									onClick: () => removeService(service.id),
									"aria-label": "Remove service",
									children: "×"
								})
							]
						}, service.id)),
						/* @__PURE__ */ jsx("button", {
							className: "pl-link-btn pl-items__add",
							type: "button",
							onClick: addService,
							children: "+ Add Item"
						})
					]
				}),
				/* @__PURE__ */ jsx("dl", {
					className: "pl-totals",
					children: /* @__PURE__ */ jsxs("div", {
						className: "pl-totals__total",
						children: [/* @__PURE__ */ jsx("dt", { children: "Total" }), /* @__PURE__ */ jsx("dd", { children: totalText })]
					})
				})
			]
		})
	] });
}
function computeItemAmountCents(item) {
	const quantity = Number(item.quantity);
	const rate = Number(item.rate);
	if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(rate) || rate < 0) return 0;
	const rateCents = Math.round(rate * 100);
	return Math.round(quantity * rateCents);
}
//#endregion
//#region src/pages/admin/useB2cServices.js
var newService = (id) => ({
	id,
	description: "",
	amount: ""
});
var serviceCents = (service) => computeItemAmountCents({
	quantity: "1",
	rate: service.amount
});
function useB2cServices() {
	const [services, setServices] = useState([newService(1)]);
	const nextId = useRef(2);
	const updateService = (id, key, value) => setServices((prev) => prev.map((service) => service.id === id ? {
		...service,
		[key]: value
	} : service));
	const addService = () => setServices((prev) => [...prev, newService(nextId.current++)]);
	const removeService = (id) => setServices((prev) => prev.length > 1 ? prev.filter((service) => service.id !== id) : prev);
	const resetServices = () => {
		nextId.current = 2;
		setServices([newService(1)]);
	};
	const subtotal = useMemo(() => services.reduce((sum, service) => sum + serviceCents(service), 0), [services]);
	const count = services.filter((service) => serviceCents(service) > 0).length;
	const toPayload = () => services.map((service) => ({
		description: service.description,
		quantity: 1,
		amount: Number(service.amount)
	}));
	return {
		services,
		updateService,
		addService,
		removeService,
		resetServices,
		subtotal,
		count,
		toPayload
	};
}
//#endregion
//#region src/pages/admin/recentPayments.js
function splitDateTime(formatted) {
	const text = String(formatted ?? "");
	const at = text.indexOf(", ");
	return at === -1 ? {
		date: text,
		time: ""
	} : {
		date: text.slice(0, at),
		time: text.slice(at + 2)
	};
}
function personOf(link) {
	const invoice = link?.invoice;
	return {
		name: link?.customerName || invoice?.clientName || "-",
		email: link?.customerEmail || invoice?.clientEmail || ""
	};
}
//#endregion
export { B2cInvoiceFields as i, splitDateTime as n, useB2cServices as r, personOf as t };
