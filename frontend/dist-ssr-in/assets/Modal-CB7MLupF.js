import { t as useModalA11y } from "./useModalA11y-Cd-5sCeX.js";
import { useEffect, useId, useRef } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { createPortal } from "react-dom";
//#region src/components/ui/Modal.jsx
var lockCount = 0;
var prevOverflow = "";
function useScrollLock(active) {
	useEffect(() => {
		if (!active) return void 0;
		if (lockCount === 0) {
			prevOverflow = document.body.style.overflow;
			document.body.style.overflow = "hidden";
		}
		lockCount += 1;
		return () => {
			lockCount -= 1;
			if (lockCount === 0) document.body.style.overflow = prevOverflow;
		};
	}, [active]);
}
function Modal({ open, onClose, title, description, children, actions, role = "dialog", dismissible = true, initialFocus, className = "" }) {
	const panelRef = useRef(null);
	const titleId = useId();
	const descId = useId();
	useScrollLock(open);
	useModalA11y(panelRef, open, dismissible ? onClose : null, { initialFocus });
	if (!open || typeof document === "undefined") return null;
	return createPortal(/* @__PURE__ */ jsx("div", {
		className: "hc-modal-backdrop",
		"data-lenis-prevent": true,
		onMouseDown: (e) => {
			if (dismissible && e.target === e.currentTarget) onClose?.();
		},
		children: /* @__PURE__ */ jsxs("div", {
			ref: panelRef,
			className: `hc-modal ${className}`.trim(),
			role,
			"aria-modal": "true",
			"aria-labelledby": title ? titleId : void 0,
			"aria-describedby": description ? descId : void 0,
			children: [
				title && /* @__PURE__ */ jsx("h2", {
					id: titleId,
					className: "hc-modal__title",
					children: title
				}),
				description && /* @__PURE__ */ jsx("p", {
					id: descId,
					className: "hc-modal__desc",
					children: description
				}),
				children,
				actions && /* @__PURE__ */ jsx("div", {
					className: "hc-modal__actions",
					children: actions
				})
			]
		})
	}), document.body);
}
//#endregion
export { Modal as t };
