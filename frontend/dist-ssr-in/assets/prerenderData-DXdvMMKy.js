import { t as PrerenderDataContext } from "../entry-server.js";
import { useContext } from "react";
//#region src/seo/prerenderData.js
var clientData = null;
function usePrerendered(key) {
	const source = useContext(PrerenderDataContext) || clientData;
	return source && key in source ? source[key] : null;
}
//#endregion
export { usePrerendered as t };
