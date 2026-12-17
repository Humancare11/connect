import { t as VisitNoteEditor } from "./VisitNoteEditor-Dlz064kB.js";
/* empty css                     */
import { useNavigate, useParams } from "react-router-dom";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/doctors/VisitNoteDraft.jsx
function VisitNoteDraft() {
	const { appointmentId } = useParams();
	const navigate = useNavigate();
	return /* @__PURE__ */ jsxs("div", {
		className: "dn-page",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "dn-header",
			children: [/* @__PURE__ */ jsxs("div", { children: [
				/* @__PURE__ */ jsx("span", {
					className: "dn-eyebrow",
					children: "Visit Note"
				}),
				/* @__PURE__ */ jsx("h2", {
					className: "dn-title",
					children: "Consultation note"
				}),
				/* @__PURE__ */ jsx("p", {
					className: "dn-subtitle",
					children: "Auto-saves as you type. Review & Finalise when you are ready to sign."
				})
			] }), /* @__PURE__ */ jsx("button", {
				type: "button",
				className: "dn-btn dn-btn--ghost",
				onClick: () => navigate("/doctor-dashboard/appointments"),
				children: "← Appointments"
			})]
		}), /* @__PURE__ */ jsx("section", {
			className: "dn-editor",
			children: /* @__PURE__ */ jsx(VisitNoteEditor, {
				appointmentId,
				variant: "page"
			}, appointmentId)
		})]
	});
}
//#endregion
export { VisitNoteDraft as default };
