import { t as api } from "./api-Hy3yifFV.js";
import { n as blobToDataUrl } from "./visitNote-C94s5cqA.js";
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/components/VisitNoteDownload.jsx
var VisitNoteSlip = lazy(() => import("./VisitNoteSlip-CMzNGTgp.js").then((m) => {
	var _globalThis;
	((_globalThis = globalThis).__ssrLazy || (_globalThis.__ssrLazy = /* @__PURE__ */ new Set())).add("src/components/VisitNoteSlip");
	return m;
}));
var SCOPE = {
	doctor: {
		prefix: "/api/consultation-reports/doctor",
		authRole: "doctor"
	},
	user: {
		prefix: "/api/consultation-reports/mine",
		authRole: "user"
	},
	admin: {
		prefix: "/api/consultation-reports/admin",
		authRole: "admin"
	}
};
/**
* "Download PDF" button for list rows. Renders the Visit Note paper off-screen, fetches its signature through the
* authenticated API, and captures it with the same generator the Prescription Preview uses.
*/
function VisitNoteDownload({ report, role, className = "vn-btn", children = "Download PDF" }) {
	const slipRef = useRef(null);
	const [job, setJob] = useState(null);
	const [error, setError] = useState("");
	const { prefix, authRole } = SCOPE[role];
	const start = async () => {
		setError("");
		let url = "";
		try {
			url = await blobToDataUrl((await api.get(`${prefix}/${report._id}/signature`, {
				authRole,
				responseType: "blob"
			})).data);
		} catch {}
		setJob({ url });
	};
	useEffect(() => {
		if (!job) return void 0;
		let cancelled = false;
		(async () => {
			try {
				for (let i = 0; i < 50 && !slipRef.current; i += 1) await new Promise((r) => setTimeout(r, 60));
				const el = slipRef.current;
				if (!el) throw new Error("slip not ready");
				await Promise.all([...el.querySelectorAll("img")].map((img) => img.decode ? img.decode().catch(() => {}) : null));
				const { downloadPrescriptionPDF } = await import("./RxSlip-D9ZXsQCg.js");
				await downloadPrescriptionPDF(el, `visit-note_${report.reportNumber}.pdf`);
			} catch {
				if (!cancelled) setError("Could not generate the PDF.");
			} finally {
				if (!cancelled) setJob(null);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [job, report.reportNumber]);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("button", {
		type: "button",
		className,
		onClick: start,
		disabled: !!job,
		title: error || void 0,
		children: job ? "Preparing…" : error ? "Retry download" : children
	}), job && /* @__PURE__ */ jsx("div", {
		className: "dp-rx-offscreen dp-rx-inner",
		"aria-hidden": "true",
		children: /* @__PURE__ */ jsx(Suspense, {
			fallback: null,
			children: /* @__PURE__ */ jsx(VisitNoteSlip, {
				slipRef,
				report,
				signatureUrl: job.url
			})
		})
	})] });
}
//#endregion
export { VisitNoteDownload as t };
