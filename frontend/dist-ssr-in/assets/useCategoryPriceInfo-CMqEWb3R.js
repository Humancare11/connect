import { C as resolveCategoryPrice, D as usePricingMeta, E as usePrices, g as useSiteCurrency } from "../entry-server.js";
import { t as usePrerendered } from "./prerenderData-DXdvMMKy.js";
import { useLocation } from "react-router-dom";
//#region src/hooks/useCategoryPrice.js
/**
* Maps each public condition/specialty URL path to its parent category ID.
*/
var URL_CATEGORY_MAP = {
	"/dehydration": "general",
	"/vomiting": "general",
	"/weight-and-nutrition/lifestyle-medicine/sleep-hygiene": "mental",
	"/child-and-family-care/adolescent-medicine/mood-anxiety-teens": "family",
	"/weight-and-nutrition/nutrition-and-dietetics/pregnancy-nutrition": "women",
	"/childhood-allergies": "family",
	"/child-and-family-care/pediatrics/ear-pain-children": "family",
	"/child-and-family-care/pediatrics/feeding-concerns": "family",
	"/growth-development": "family",
	"/mild-asthma-symptoms": "family",
	"/child-and-family-care/pediatrics/pediatric-cold-flu": "family",
	"/child-and-family-care/pediatrics/pediatric-fever": "family",
	"/pink-eye-children": "family",
	"/child-and-family-care/adolescent-medicine/puberty-concerns": "family",
	"/child-and-family-care/pediatrics/skin-rash-in-children": "family",
	"/sore-throat-children": "family",
	"/stomach-pain-children": "family",
	"/vomiting-diarrhea-children": "family",
	"/child-family-care": "family",
	"/weight-and-nutrition/weight-management/obesity": "weight",
	"/weight-and-nutrition/weight-management/binge-eating": "weight",
	"/weight-and-nutrition/nutrition-and-dietetics/cholesterol-lowering-diet": "weight",
	"/weight-and-nutrition/nutrition-and-dietetics/diabetic-diet": "weight",
	"/weight-and-nutrition/lifestyle-medicine/diet-and-exercise-planning": "weight",
	"/weight-and-nutrition/nutrition-and-dietetics/food-intolerance-planning": "weight",
	"/glp-program-eligibility": "weight",
	"/weight-and-nutrition/lifestyle-medicine/healthy-habit-coaching": "weight",
	"/metabolic-syndrome": "weight",
	"/weight-and-nutrition/nutrition-and-dietetics/sports-nutrition": "weight",
	"/weight-and-nutrition/weight-management/weight-loss-planning": "weight",
	"/online-second-medical-opinion/cancer-second-opinion": "chronic",
	"/chronic-care/cardiology/chest-pain": "chronic",
	"/chronic-kidney-disease": "chronic",
	"/chronic-care/neurology/chronic-migraine": "chronic",
	"/online-second-medical-opinion/complex-diagnosis-review": "chronic",
	"/chronic-care/gastroenterology/fatty-liver": "chronic",
	"/heart-disease": "chronic",
	"/chronic-care/cardiology/high-blood-pressure": "chronic",
	"/chronic-care/cardiology/high-cholesterol": "chronic",
	"/hormone-imblance": "chronic",
	"/chronic-care/neurology/memory-concerns": "chronic",
	"/chronic-care/neurology/numbness-and-tingling": "chronic",
	"/chronic-care/endocrinology/osteoporosis": "chronic",
	"/chronic-care/cardiology/palpitations": "chronic",
	"/chronic-care/pulmonology/post-covid-concerns": "chronic",
	"/chronic-care/cardiology/pre-op-cardiac-clearance": "chronic",
	"/chronic-care/neurology/seizures-epilepsy-follow-up": "chronic",
	"/chronic-care/pulmonology/sleep-apnea-screening": "chronic",
	"/online-second-medical-opinion/surgery-second-opinion": "chronic",
	"/chronic-care/endocrinology/thyroid-disorders": "chronic",
	"/online-second-medical-opinion/treatment-plan-review": "chronic",
	"/chronic-care/neurology/tremor": "chronic",
	"/chronic-care/endocrinology/type-2-diabetes": "chronic",
	"/chronic-care/gastroenterology/abdominal-pain": "chronic",
	"/chronic-care/gastroenterology/bloating": "chronic",
	"/gastritis": "chronic",
	"/hemorrhoids": "chronic",
	"/indigestion": "chronic",
	"/chronic-care/gastroenterology/irritable-bowel-syndrome": "chronic",
	"/eye-ear-bone/orthopedics/arthritis": "eeb",
	"/eye-ear-bone/orthopedics/back-pain": "eeb",
	"/eye-ear-bone/ophthalmology/dry-eyes": "eeb",
	"/eye-ear-bone/ear-nose-throat/ear-infection": "eeb",
	"/eye-ear-bone/ear-nose-throat/ear-pain": "eeb",
	"/eye-ear-bone/ophthalmology/eye-redness": "eeb",
	"/eye-ear-bone/ophthalmology/eye-strain": "eeb",
	"/eye-ear-bone/ear-nose-throat/hoarseness": "eeb",
	"/joint-pain": "eeb",
	"/eye-ear-bone/orthopedics/knee-pain": "eeb",
	"/eye-ear-bone/orthopedics/muscle-strain": "eeb",
	"/eye-ear-bone/ear-nose-throat/nasal-congestion": "eeb",
	"/eye-ear-bone/orthopedics/neck-pain": "eeb",
	"/eye-ear-bone/orthopedics/osteoarthritis": "eeb",
	"/rheumatoid-arthritis": "eeb",
	"/child-and-family-care/adolescent-medicine/sports-injuries": "eeb",
	"/eye-ear-bone/ophthalmology/stye": "eeb",
	"/swollen-feet-ankles": "eeb",
	"/eye-ear-bone/ear-nose-throat/tonsillitis": "eeb",
	"/eye-ear-bone/ophthalmology/vision-changes": "eeb",
	"/travel-and-global-care/travel-medicine/travelers-diarrhea": "travel",
	"/sp-demo": "general"
};
//#endregion
//#region src/hooks/useCategoryPriceInfo.js
/**
* The price of a category in the visitor's currency: { amount, currency, loading, unavailable }.
*
* Reads the shared pricing table (PricingProvider, already refreshed every 30s) and the server-decided currency
* (CurrencyProvider), so a page makes no request of its own. `loading` is true until both are known (show a skeleton);
* `unavailable` is true when there is no price at all (show "Price unavailable" - there is no made-up fallback price).
* `usdAmount` is always the category's USD price when it is known (the live table, or while loading the build-time data embedded in
* a prerendered page): PriceText keeps it in the markup, hidden behind the skeleton, so crawlers and the first hydrated render see
* the USD price; a booking selection carries it as its USD `cost`.
* `categoryId` is the pricing slug (e.g. "general"); without it the current URL decides, from URL_CATEGORY_MAP.
*/
function useCategoryPriceInfo(categoryId) {
	const { pathname } = useLocation();
	const prices = usePrices();
	const { loading: pricesLoading, error } = usePricingMeta();
	const { currency, loading: currencyLoading } = useSiteCurrency();
	const prerenderedPrices = usePrerendered("pricing:usd");
	const slug = categoryId ?? URL_CATEGORY_MAP[pathname];
	const loading = currencyLoading || prices === null && pricesLoading && !error;
	const usd = Number(slug && (prices?.[slug]?.price ?? prerenderedPrices?.[slug]?.price) || 0);
	const usdAmount = usd > 0 ? usd : null;
	if (loading) return {
		amount: null,
		currency,
		loading: true,
		unavailable: false,
		usdAmount
	};
	const info = slug && prices ? resolveCategoryPrice(prices[slug], currency) : null;
	if (!info) return {
		amount: null,
		currency,
		loading: false,
		unavailable: true,
		usdAmount
	};
	return {
		...info,
		loading: false,
		unavailable: false,
		usdAmount
	};
}
//#endregion
export { useCategoryPriceInfo as t };
