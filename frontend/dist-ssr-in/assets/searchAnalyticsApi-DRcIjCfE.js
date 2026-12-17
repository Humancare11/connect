import { t as api } from "./api-Hy3yifFV.js";
//#region src/api/searchAnalyticsApi.js
var SEARCH_ANALYTICS_BASE = "/api/admin/search-analytics";
var RAW = { skipUrlNormalize: true };
function getSearchAnalytics(path, params, signal) {
	return api.get(`${SEARCH_ANALYTICS_BASE}${path}`, {
		params,
		signal,
		...RAW
	});
}
//#endregion
export { getSearchAnalytics as t };
