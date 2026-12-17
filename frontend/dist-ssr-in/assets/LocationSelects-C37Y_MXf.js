import { t as api } from "./api-Hy3yifFV.js";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { useQuery } from "@tanstack/react-query";
//#region src/utils/phone.js
var INDIA_MOBILE_REGEX = /^[6-9]\d{9}$/;
var GENERIC_E164 = /^\+[1-9]\d{7,14}$/;
var INDIA_MOBILE_MESSAGE = "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8 or 9.";
var GENERIC_MOBILE_MESSAGE = "Enter a valid mobile number with country code.";
function getMobileError(input) {
	const value = String(input || "").replace(/[\s\-().]/g, "");
	if (!value) return "Enter mobile number";
	if (value.startsWith("+91")) return INDIA_MOBILE_REGEX.test(value.slice(3)) ? "" : INDIA_MOBILE_MESSAGE;
	return GENERIC_E164.test(value) ? "" : GENERIC_MOBILE_MESSAGE;
}
//#endregion
//#region src/api/locationApi.js
/**
* Get all countries
*/
var getCountries = async () => {
	return (await api.get("/api/locations/countries")).data.countries;
};
/**
* Get states by country
*/
var getStates = async (country) => {
	return (await api.get(`/api/locations/states/${encodeURIComponent(country)}`)).data.states;
};
//#endregion
//#region src/hooks/useCountries.js
function useCountries() {
	return useQuery({
		queryKey: ["countries"],
		queryFn: getCountries,
		staleTime: 1e3 * 60 * 60 * 24
	});
}
//#endregion
//#region src/hooks/useStates.js
function useStates(country) {
	return useQuery({
		queryKey: ["states", country],
		queryFn: () => getStates(country),
		enabled: !!country,
		staleTime: 1e3 * 60 * 60 * 24
	});
}
//#endregion
//#region src/components/LocationSelects.jsx
var sameText = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
/**
* Country → State / Province → City fields backed by the same
* /api/locations endpoints as the rest of the app.
*
* Country and State are always dropdowns, never free text — a country with
* no subdivisions in the dataset (e.g. Guam, Gibraltar) shows State disabled
* with "No states available" instead, and that country's State is optional.
* City is always a plain, optional text field.
*
* Stored values can be names, legacy ISO codes ("IN") or state free text from
* before this was a dropdown-only field, so any current value that isn't in
* a list is added as an extra option instead of being silently blanked on
* save (it still shows, just inside a disabled control if its country turns
* out to have no states).
*
* Props
*   country / state / city   current values (strings)
*   onChange(next)           called with the full { country, state, city }
*   fieldComponent           wrapper component ({ label, icon, children }) so the
*                            host page controls label / spacing styling
*   inputStyle, selectStyle, onFocus, onBlur   host styling for the controls
*   layout                   omit for the default two-row block (Country+State,
*                             then City). "countryState" renders only the
*                             Country+State row. "cityOnly" renders just the
*                             City field with no wrapping row div, so a host
*                             page can place it inside its own row (e.g. next
*                             to a phone field).
*/
function LocationSelects({ country, state, city, onChange, fieldComponent, inputStyle, selectStyle, onFocus, onBlur, layout }) {
	const Field = fieldComponent;
	const { data: countries = [], isLoading: loadingCountries, error: countriesError } = useCountries();
	const resolvedCountry = countries.find((c) => sameText(c.name, country) || sameText(c.isoCode, country)) || null;
	const listCountry = resolvedCountry?.name || "";
	const { data: states = [], isLoading: loadingStates, error: statesError, refetch: refetchStates } = useStates(listCountry);
	const matchedState = states.find((s) => sameText(s.name, state)) || null;
	const noStatesForCountry = Boolean(listCountry) && !loadingStates && !statesError && states.length === 0;
	const set = (patch) => onChange({
		country,
		state,
		city,
		...patch
	});
	const countryValue = resolvedCountry?.name || country || "";
	const stateValue = matchedState?.name || state || "";
	const countryStateRow = /* @__PURE__ */ jsxs("div", {
		className: "ps-form-row",
		style: {
			display: "grid",
			gridTemplateColumns: "1fr 1fr",
			gap: "18px"
		},
		children: [/* @__PURE__ */ jsx(Field, {
			label: "Country",
			icon: "🌍",
			children: /* @__PURE__ */ jsxs("select", {
				autoComplete: "country-name",
				style: selectStyle,
				id: "country",
				name: "country",
				value: countryValue,
				onChange: (e) => set({
					country: e.target.value,
					state: "",
					city: ""
				}),
				onFocus,
				onBlur,
				disabled: loadingCountries,
				children: [
					/* @__PURE__ */ jsx("option", {
						value: "",
						children: loadingCountries ? "Loading countries..." : countriesError ? "Failed to load countries" : "Select country"
					}),
					countryValue && !resolvedCountry && /* @__PURE__ */ jsx("option", {
						value: countryValue,
						children: countryValue
					}),
					countries.map((c) => /* @__PURE__ */ jsx("option", {
						value: c.name,
						children: c.name
					}, c.isoCode))
				]
			})
		}), /* @__PURE__ */ jsxs(Field, {
			label: "State / Province",
			icon: "📍",
			children: [/* @__PURE__ */ jsxs("select", {
				autoComplete: "address-level1",
				style: selectStyle,
				id: "state",
				name: "state",
				value: stateValue,
				onChange: (e) => set({
					state: e.target.value,
					city: ""
				}),
				onFocus,
				onBlur,
				disabled: !listCountry || loadingStates || Boolean(statesError) || noStatesForCountry,
				children: [
					/* @__PURE__ */ jsx("option", {
						value: "",
						children: !listCountry ? "Select country first" : loadingStates ? "Loading..." : statesError ? "Failed to load states" : noStatesForCountry ? "No states available" : "Select state / province"
					}),
					stateValue && !matchedState && /* @__PURE__ */ jsx("option", {
						value: stateValue,
						children: stateValue
					}),
					states.map((s) => /* @__PURE__ */ jsx("option", {
						value: s.name,
						children: s.name
					}, s.isoCode))
				]
			}), statesError && /* @__PURE__ */ jsx("button", {
				type: "button",
				onClick: () => refetchStates(),
				style: {
					background: "none",
					border: "none",
					padding: "4px 0 0",
					margin: 0,
					color: "#2563eb",
					fontSize: 12,
					fontWeight: 600,
					cursor: "pointer",
					textAlign: "left"
				},
				children: "Retry"
			})]
		})]
	});
	const cityField = /* @__PURE__ */ jsx(Field, {
		label: "City",
		icon: "🏙️",
		children: /* @__PURE__ */ jsx("input", {
			autoComplete: "address-level2",
			style: inputStyle,
			type: "text",
			id: "city",
			name: "city",
			value: city || "",
			maxLength: 100,
			onChange: (e) => set({ city: e.target.value }),
			placeholder: "City",
			onFocus,
			onBlur,
			disabled: !listCountry
		})
	});
	if (layout === "countryState") return countryStateRow;
	if (layout === "cityOnly") return cityField;
	return /* @__PURE__ */ jsxs(Fragment, { children: [countryStateRow, /* @__PURE__ */ jsx("div", {
		className: "ps-form-row",
		style: {
			display: "grid",
			gridTemplateColumns: "1fr 1fr",
			gap: "18px"
		},
		children: cityField
	})] });
}
//#endregion
export { getMobileError as n, LocationSelects as t };
