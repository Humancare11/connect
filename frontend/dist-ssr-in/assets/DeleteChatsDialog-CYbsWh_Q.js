import { useEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/livechat/chatUtils.js
var timeOf = (iso) => {
	try {
		return new Date(iso).toLocaleTimeString([], {
			hour: "numeric",
			minute: "2-digit"
		});
	} catch {
		return "";
	}
};
var stamp = (iso) => Date.now() - new Date(iso).getTime() < 6e4 ? "Now" : timeOf(iso);
var dayWord = (iso) => {
	try {
		return new Date(iso).toDateString() === (/* @__PURE__ */ new Date()).toDateString() ? "Today" : new Date(iso).toLocaleDateString([], {
			month: "short",
			day: "numeric"
		});
	} catch {
		return "";
	}
};
var CLOSED_LABEL = {
	patient_left: "Left",
	patient_ended: "Ended by patient",
	blocked: "Blocked",
	inactive: "Inactive"
};
//#endregion
//#region src/pages/admin/livechat/DeleteChatsDialog.jsx
function DeleteChatsDialog({ title, count, countLabel = "", description, confirmLabel = "Delete", requireTyping = false, busy = false, error = "", onConfirm, onCancel }) {
	const [typed, setTyped] = useState("");
	const inputRef = useRef(null);
	const cancelRef = useRef(null);
	useEffect(() => {
		(requireTyping ? inputRef : cancelRef).current?.focus();
		const onKey = (event) => {
			if (event.key === "Escape" && !busy) onCancel();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [
		requireTyping,
		busy,
		onCancel
	]);
	const ready = !requireTyping || typed === "DELETE";
	const noun = count === 1 ? "chat" : "chats";
	return /* @__PURE__ */ jsx("div", {
		className: "dc-backdrop",
		role: "presentation",
		onMouseDown: (e) => e.target === e.currentTarget && !busy && onCancel(),
		children: /* @__PURE__ */ jsxs("div", {
			className: "dc-dialog",
			role: "alertdialog",
			"aria-modal": "true",
			"aria-labelledby": "dc-title",
			"aria-describedby": "dc-desc",
			children: [
				/* @__PURE__ */ jsx("h2", {
					id: "dc-title",
					children: title
				}),
				/* @__PURE__ */ jsxs("p", {
					className: "dc-count",
					children: [
						/* @__PURE__ */ jsx("b", { children: count === null ? "…" : count }),
						" ",
						noun,
						countLabel ? ` ${countLabel}` : ""
					]
				}),
				/* @__PURE__ */ jsx("p", {
					id: "dc-desc",
					className: "wk-muted",
					children: description
				}),
				requireTyping && /* @__PURE__ */ jsxs("label", {
					className: "dc-type",
					children: [/* @__PURE__ */ jsxs("span", { children: [
						"Type ",
						/* @__PURE__ */ jsx("b", { children: "DELETE" }),
						" to confirm"
					] }), /* @__PURE__ */ jsx("input", {
						ref: inputRef,
						value: typed,
						onChange: (e) => setTyped(e.target.value),
						autoComplete: "off",
						spellCheck: false,
						"aria-label": "Type DELETE to confirm"
					})]
				}),
				error && /* @__PURE__ */ jsx("div", {
					className: "wk-error",
					role: "alert",
					children: error
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "dc-actions",
					children: [/* @__PURE__ */ jsx("button", {
						ref: cancelRef,
						type: "button",
						className: "wk-btn",
						onClick: onCancel,
						disabled: busy,
						children: "Cancel"
					}), /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "wk-btn dc-danger",
						disabled: !ready || busy || !count,
						onClick: () => onConfirm(typed),
						children: busy ? "Working…" : confirmLabel
					})]
				})
			]
		})
	});
}
//#endregion
export { timeOf as a, stamp as i, CLOSED_LABEL as n, dayWord as r, DeleteChatsDialog as t };
