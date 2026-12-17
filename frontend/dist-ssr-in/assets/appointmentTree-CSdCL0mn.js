import { t as slugify } from "./slug-Czj_LexC.js";
//#region src/utils/appointmentTree.js
function normalizeAppointmentTree(tree) {
	return (Array.isArray(tree) ? tree : []).map((category) => ({
		id: category._id,
		pricingSlug: category.pricingSlug || "",
		icon: category.icon || "stethoscope",
		label: category.name || "Untitled Category",
		description: category.description || "",
		price: Number.isFinite(Number(category.price)) ? Number(category.price) : 0,
		currency: category.currency || "USD",
		specialties: (Array.isArray(category.specialties) ? category.specialties : []).map((specialty) => ({
			id: specialty._id,
			name: specialty.name || "Untitled Specialty",
			icon: specialty.icon || "stethoscope",
			conditions: (Array.isArray(specialty.conditions) ? specialty.conditions : []).map((condition) => [
				condition.name || "Untitled Condition",
				condition.icon || "stethoscope",
				condition._id,
				condition.description || ""
			])
		}))
	}));
}
function selectionMatchesRoute(selection, { categorySlug, specialtySlug, conditionSlug }) {
	if (!selection) return false;
	if (!categorySlug || !specialtySlug || !conditionSlug) return true;
	if (selection.isServiceBooking) return false;
	return slugify(selection.catLabel || "") === categorySlug && slugify(selection.specName || "") === specialtySlug && (slugify(selection.condName || "") === conditionSlug || conditionSlug === "general-consultation" && selection.condName === "General Consultation");
}
function selectionFromUrl(tree, { categorySlug, specialtySlug, conditionSlug }) {
	const cat = (tree || []).find((c) => slugify(c.label) === categorySlug);
	const spec = cat?.specialties.find((s) => slugify(s.name) === specialtySlug);
	if (!cat || !spec) return null;
	let condName = null;
	let condIco = null;
	if (conditionSlug === "general-consultation") {
		condName = "General Consultation";
		condIco = "stethoscope";
	} else {
		const match = spec.conditions.find(([name]) => slugify(name) === conditionSlug);
		if (match) {
			condName = match[0];
			condIco = match[1];
		}
	}
	if (!condName) return null;
	const price = Number(cat.price);
	const priceAvailable = Number.isFinite(price) && price > 0;
	return {
		specName: spec.name,
		specIco: spec.icon,
		catId: cat.id,
		pricingSlug: cat.pricingSlug || "",
		catLabel: cat.label,
		cost: priceAvailable ? price : void 0,
		currency: cat.currency || "USD",
		condName,
		condIco
	};
}
//#endregion
export { selectionFromUrl as n, selectionMatchesRoute as r, normalizeAppointmentTree as t };
