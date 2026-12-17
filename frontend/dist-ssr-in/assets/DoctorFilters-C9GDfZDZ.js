import { useCallback, useEffect, useMemo, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { Country, State } from "country-state-city";
//#region src/hooks/useDoctorFilters.js
var EMPTY = {
	name: "",
	country: "",
	language: "",
	state: "",
	city: "",
	minPrice: "",
	maxPrice: ""
};
function doctorDisplayName(row) {
	return `${row?.firstName || ""} ${row?.surname || ""}`.trim() || row?.doctorId?.name || "";
}
var norm = (v) => String(v || "").trim().toLowerCase();
function stateLabel(country, code) {
	if (!code) return "";
	return (country ? State.getStateByCodeAndCountry(code, country) : null)?.name || code;
}
function countryLabel(code) {
	return Country.getCountryByCode(code)?.name || code;
}
var toOptions = (map) => [...map.entries()].map(([value, label]) => ({
	value,
	label
})).sort((a, b) => a.label.localeCompare(b.label));
/**
* Shared filters for the admin doctor listings (Manage Doctors, Our Doctors).
* `rows` are Enrollment records; filtering is client-side because both lists are fully loaded.
*/
function useDoctorFilters(rows) {
	const [filters, setFilters] = useState(EMPTY);
	const [debouncedName, setDebouncedName] = useState("");
	useEffect(() => {
		const t = setTimeout(() => setDebouncedName(filters.name), 300);
		return () => clearTimeout(t);
	}, [filters.name]);
	return {
		filters,
		setFilter: useCallback((key, value) => {
			setFilters((prev) => {
				const next = {
					...prev,
					[key]: value
				};
				if (key === "country") {
					next.state = "";
					next.city = "";
				}
				if (key === "state") next.city = "";
				return next;
			});
		}, []),
		reset: useCallback(() => {
			setFilters(EMPTY);
			setDebouncedName("");
		}, []),
		options: useMemo(() => {
			const list = Array.isArray(rows) ? rows : [];
			const countries = /* @__PURE__ */ new Map();
			const languages = /* @__PURE__ */ new Map();
			const states = /* @__PURE__ */ new Map();
			const cities = /* @__PURE__ */ new Map();
			list.forEach((r) => {
				if (r.country) countries.set(r.country, countryLabel(r.country));
				(r.languagesKnown || []).forEach((l) => {
					const k = norm(l);
					if (k && !languages.has(k)) languages.set(k, String(l).trim());
				});
				if (filters.country && r.country === filters.country && r.state) {
					states.set(r.state, stateLabel(r.country, r.state));
					if (filters.state && r.state === filters.state && r.city) {
						const k = norm(r.city);
						if (!cities.has(k)) cities.set(k, String(r.city).trim());
					}
				}
			});
			return {
				countries: toOptions(countries),
				languages: toOptions(languages),
				states: toOptions(states),
				cities: toOptions(cities)
			};
		}, [
			rows,
			filters.country,
			filters.state
		]),
		active: useMemo(() => Object.values(filters).some((v) => String(v).trim() !== ""), [filters]),
		applyFilters: useCallback((list) => {
			const q = norm(debouncedName);
			const min = filters.minPrice === "" ? null : Number(filters.minPrice);
			const max = filters.maxPrice === "" ? null : Number(filters.maxPrice);
			const lang = norm(filters.language);
			const city = norm(filters.city);
			return list.filter((r) => {
				if (q && !norm(doctorDisplayName(r)).includes(q)) return false;
				if (filters.country && r.country !== filters.country) return false;
				if (lang && !(r.languagesKnown || []).some((l) => norm(l) === lang)) return false;
				if (filters.state && r.state !== filters.state) return false;
				if (city && norm(r.city) !== city) return false;
				if (min !== null || max !== null) {
					const fee = r.consultantFees;
					if (fee === null || fee === void 0 || fee === "" || !Number.isFinite(Number(fee))) return false;
					if (min !== null && Number(fee) < min) return false;
					if (max !== null && Number(fee) > max) return false;
				}
				return true;
			});
		}, [
			debouncedName,
			filters.country,
			filters.language,
			filters.state,
			filters.city,
			filters.minPrice,
			filters.maxPrice
		])
	};
}
//#endregion
//#region src/components/admin/DoctorFilters.jsx
function DoctorFilters({ filters, setFilter, reset, options, active }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "adp-filters",
		role: "search",
		"aria-label": "Doctor filters",
		children: [
			/* @__PURE__ */ jsx("input", {
				className: "adp-filter-input",
				"aria-label": "Filter by doctor name",
				placeholder: "Name",
				value: filters.name,
				onChange: (e) => setFilter("name", e.target.value)
			}),
			/* @__PURE__ */ jsxs("select", {
				className: "adp-filter-input",
				"aria-label": "Country",
				value: filters.country,
				onChange: (e) => setFilter("country", e.target.value),
				children: [/* @__PURE__ */ jsx("option", {
					value: "",
					children: "All countries"
				}), options.countries.map((o) => /* @__PURE__ */ jsx("option", {
					value: o.value,
					children: o.label
				}, o.value))]
			}),
			/* @__PURE__ */ jsxs("select", {
				className: "adp-filter-input",
				"aria-label": "Language",
				value: filters.language,
				onChange: (e) => setFilter("language", e.target.value),
				children: [/* @__PURE__ */ jsx("option", {
					value: "",
					children: "All languages"
				}), options.languages.map((o) => /* @__PURE__ */ jsx("option", {
					value: o.value,
					children: o.label
				}, o.value))]
			}),
			/* @__PURE__ */ jsxs("select", {
				className: "adp-filter-input",
				"aria-label": "State",
				value: filters.state,
				disabled: !filters.country,
				onChange: (e) => setFilter("state", e.target.value),
				children: [/* @__PURE__ */ jsx("option", {
					value: "",
					children: filters.country ? "All states" : "State (pick country)"
				}), options.states.map((o) => /* @__PURE__ */ jsx("option", {
					value: o.value,
					children: o.label
				}, o.value))]
			}),
			/* @__PURE__ */ jsxs("select", {
				className: "adp-filter-input",
				"aria-label": "City",
				value: filters.city,
				disabled: !filters.state,
				onChange: (e) => setFilter("city", e.target.value),
				children: [/* @__PURE__ */ jsx("option", {
					value: "",
					children: filters.state ? "All cities" : "City (pick state)"
				}), options.cities.map((o) => /* @__PURE__ */ jsx("option", {
					value: o.value,
					children: o.label
				}, o.value))]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "adp-filter-range",
				children: [
					/* @__PURE__ */ jsx("input", {
						className: "adp-filter-input",
						type: "number",
						min: "0",
						inputMode: "decimal",
						"aria-label": "Minimum fee",
						placeholder: "Min fee",
						value: filters.minPrice,
						onChange: (e) => setFilter("minPrice", e.target.value)
					}),
					/* @__PURE__ */ jsx("span", {
						"aria-hidden": "true",
						children: "-"
					}),
					/* @__PURE__ */ jsx("input", {
						className: "adp-filter-input",
						type: "number",
						min: "0",
						inputMode: "decimal",
						"aria-label": "Maximum fee",
						placeholder: "Max fee",
						value: filters.maxPrice,
						onChange: (e) => setFilter("maxPrice", e.target.value)
					})
				]
			}),
			/* @__PURE__ */ jsx("button", {
				type: "button",
				className: "adp-btn adp-btn--view",
				onClick: reset,
				disabled: !active,
				children: "Clear filters"
			})
		]
	});
}
//#endregion
export { useDoctorFilters as n, DoctorFilters as t };
