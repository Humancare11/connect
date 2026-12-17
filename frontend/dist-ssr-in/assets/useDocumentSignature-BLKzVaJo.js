import { t as api } from "./api-Hy3yifFV.js";
import { n as blobToDataUrl } from "./visitNote-C94s5cqA.js";
import { useEffect, useState } from "react";
//#region src/hooks/useDocumentSignature.js
function useDocumentSignature(url, authRole, isSigned) {
	const [state, setState] = useState({
		url: "",
		data: ""
	});
	useEffect(() => {
		if (!isSigned || !url) return void 0;
		let cancelled = false;
		api.get(url, {
			authRole,
			responseType: "blob"
		}).then((res) => blobToDataUrl(res.data)).then((data) => {
			if (!cancelled) setState({
				url,
				data
			});
		}).catch(() => {});
		return () => {
			cancelled = true;
		};
	}, [
		url,
		authRole,
		isSigned
	]);
	return isSigned && state.url === url ? state.data : "";
}
//#endregion
export { useDocumentSignature as t };
