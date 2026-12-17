import { useEffect, useState } from "react";
//#region src/hooks/usePrefersReducedMotion.js
var QUERY = "(prefers-reduced-motion: reduce)";
function usePrefersReducedMotion() {
	const [reduced, setReduced] = useState(false);
	useEffect(() => {
		const mq = window.matchMedia?.(QUERY);
		if (!mq) return void 0;
		const update = () => setReduced(mq.matches);
		update();
		mq.addEventListener?.("change", update);
		return () => mq.removeEventListener?.("change", update);
	}, []);
	return reduced;
}
//#endregion
export { usePrefersReducedMotion as t };
