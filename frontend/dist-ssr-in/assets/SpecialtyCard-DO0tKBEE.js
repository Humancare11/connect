import { Link } from "react-router-dom";
import { jsx, jsxs } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { FiArrowRight } from "react-icons/fi";
//#region src/components/SpecialtyCard.jsx
function SpecialtyCard({ sp, index = 0 }) {
	const path = sp.path?.trim();
	const card = /* @__PURE__ */ jsxs(motion.div, {
		className: "hcc-specialty-card",
		initial: {
			opacity: 0,
			y: 14
		},
		whileInView: {
			opacity: 1,
			y: 0
		},
		viewport: { once: true },
		transition: { delay: Math.min(index * .04, .4) },
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "hcc-specialty-name",
				children: sp.name
			}),
			/* @__PURE__ */ jsx("p", {
				className: "hcc-specialty-desc",
				children: sp.desc
			}),
			path && /* @__PURE__ */ jsxs("div", {
				className: "hcc-specialty-footer",
				children: ["Learn more ", /* @__PURE__ */ jsx(FiArrowRight, { size: 13 })]
			})
		]
	});
	return path ? /* @__PURE__ */ jsx(Link, {
		to: path,
		className: "hcc-specialty-link",
		"aria-label": `View ${sp.name}`,
		children: card
	}) : card;
}
//#endregion
export { SpecialtyCard as t };
