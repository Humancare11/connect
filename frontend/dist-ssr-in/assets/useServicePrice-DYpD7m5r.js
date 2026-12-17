import { t as api } from "./api-Hy3yifFV.js";
import { T as servicePriceInfo, g as useSiteCurrency } from "../entry-server.js";
import { t as usePrerendered } from "./prerenderData-DXdvMMKy.js";
import { useEffect, useState } from "react";
//#region src/hooks/useServicePrice.js
function useServiceRecord(slug) {
	const [state, setState] = useState({
		slug: "",
		record: null,
		loading: Boolean(slug)
	});
	useEffect(() => {
		let cancelled = false;
		if (!slug) return void 0;
		api.get(`/api/services/by-slug/${encodeURIComponent(slug)}`).then((res) => {
			if (!cancelled) setState({
				slug,
				record: res.data || null,
				loading: false
			});
		}).catch(() => {
			if (!cancelled) setState({
				slug,
				record: null,
				loading: false
			});
		});
		return () => {
			cancelled = true;
		};
	}, [slug]);
	if (!slug) return {
		record: null,
		loading: false
	};
	if (state.slug !== slug) return {
		record: null,
		loading: true
	};
	return {
		record: state.record,
		loading: state.loading
	};
}
/**
* The price of a service in the visitor's currency: { priceInfo, price, priceLoading }.
* `priceInfo` ({ amount, currency, loading, unavailable }) is for PriceText / BookingCard: a skeleton while the currency or the
* service is loading, "Price unavailable" when there is no price - no made-up fallback price. `price` is the service's USD price
* (null until known).
*/
function useServicePrice(slug) {
	const { currency, loading: currencyLoading } = useSiteCurrency();
	const { record, loading } = useServiceRecord(slug);
	const prerendered = usePrerendered("services:usd");
	const priceInfo = servicePriceInfo({
		record,
		loading,
		currency,
		currencyLoading,
		usdFallback: slug ? prerendered?.[slug]?.price : null
	});
	const usd = Number(record?.price);
	return {
		priceInfo,
		price: Number.isFinite(usd) && usd > 0 ? usd : null,
		priceLoading: priceInfo.loading
	};
}
//#endregion
export { useServiceRecord as n, useServicePrice as t };
