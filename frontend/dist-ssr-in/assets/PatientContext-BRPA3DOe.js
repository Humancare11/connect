import { t as api } from "./api-Hy3yifFV.js";
import { O as useAdmin } from "../entry-server.js";
import { t as Icon } from "./lcIcons-BKlSKnV5.js";
import { Link } from "react-router-dom";
import { useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/livechat/visitorUtils.js
var ACTIVITY = {
	browsing: "Browsing",
	chatting: "Chatting",
	waiting: "Waiting for agent",
	invited: "Invited",
	ai: "Chatting"
};
var ACTIVITY_CLASS = { ai: "chatting" };
var ACTIVITY_FILTERS = [
	["all", "All activity"],
	["browsing", "Browsing"],
	["chatting", "Chatting"],
	["waiting", "Waiting for agent"],
	["invited", "Invited"]
];
var initials = (name) => String(name || "").split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
var duration = (seconds) => {
	const s = Math.max(0, Math.floor(seconds));
	if (s >= 3600) return `${Math.floor(s / 3600)}h ${Math.floor(s % 3600 / 60)}m`;
	return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
};
var flag = (code) => /^[A-Z]{2}$/.test(code || "") ? String.fromCodePoint(...[...code].map((c) => 127462 + c.charCodeAt(0) - 65)) : "";
var pageLabel = (visitor) => visitor.page?.title || visitor.page?.path || "–";
var displayName = (visitor) => visitor.name || visitor.ip || "Visitor";
var AVATAR_COLORS = [
	"#9b5cf0",
	"#2f6fe0",
	"#c79a14",
	"#2e9e6a",
	"#d6538f"
];
var avatarColor = (visitor) => AVATAR_COLORS[[...String(visitor.visitorId)].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATAR_COLORS.length];
function localTime(timeZone, now) {
	if (!timeZone) return null;
	try {
		const date = new Date(now);
		const text = `${date.toLocaleTimeString("en-US", {
			hour: "numeric",
			minute: "2-digit",
			timeZone
		})}, ${date.toLocaleDateString("en-US", {
			weekday: "short",
			timeZone
		})}`;
		const hour = Number(date.toLocaleTimeString("en-US", {
			hour: "numeric",
			hour12: false,
			timeZone
		})) % 24;
		return {
			text,
			night: hour < 6 || hour >= 19
		};
	} catch {
		return null;
	}
}
//#endregion
//#region src/pages/admin/livechat/PatientContext.jsx
var BASE = "/api/admin/livechat";
var BUILT_IN = [
	{
		key: "followUpDate",
		label: "Follow-up date",
		type: "date"
	},
	{
		key: "preferredLanguage",
		label: "Preferred language",
		type: "text"
	},
	{
		key: "contactPreference",
		label: "Contact preference",
		type: "text"
	},
	{
		key: "reasonForContact",
		label: "Reason for contact",
		type: "text"
	}
];
function PatientContextFields({ visitorId, fields, fieldDefs }) {
	const { admin } = useAdmin();
	const defs = [...BUILT_IN, ...(fieldDefs || []).map((d) => ({
		key: d.key,
		label: d.label,
		type: "text",
		custom: true
	}))];
	const valueOf = (def, source) => (def.custom ? source?.custom?.[def.key] : source?.[def.key]) || "";
	const [initial] = useState(() => Object.fromEntries(defs.map((d) => [d.key, valueOf(d, fields)])));
	const stored = useRef(initial);
	const [values, setValues] = useState(initial);
	const [added, setAdded] = useState(() => /* @__PURE__ */ new Set());
	const [state, setState] = useState({});
	const shown = defs.filter((d) => values[d.key] || added.has(d.key));
	const hidden = defs.filter((d) => !shown.includes(d));
	const save = async (def) => {
		const value = values[def.key].trim();
		if (value === stored.current[def.key]) return;
		setState((s) => ({
			...s,
			[def.key]: "saving"
		}));
		try {
			const body = def.custom ? { custom: { [def.key]: value } } : { [def.key]: value };
			await api.put(`${BASE}/visitors/${visitorId}/context`, body);
			stored.current[def.key] = value;
			setState((s) => ({
				...s,
				[def.key]: "saved"
			}));
		} catch (err) {
			const errors = err?.response?.data?.errors;
			setState((s) => ({
				...s,
				[def.key]: errors && Object.values(errors)[0] || "Could not save."
			}));
		}
	};
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx("p", {
			className: "rt-q",
			children: "What would make the next conversation easier?"
		}),
		hidden.length > 0 && /* @__PURE__ */ jsx("div", {
			className: "rt-chips",
			children: hidden.map((def) => /* @__PURE__ */ jsxs("button", {
				type: "button",
				className: "rt-chip",
				onClick: () => setAdded(new Set([...added, def.key])),
				children: [
					/* @__PURE__ */ jsx(Icon, {
						name: "plus",
						size: 14
					}),
					" ",
					def.label
				]
			}, def.key))
		}),
		shown.map((def) => /* @__PURE__ */ jsxs("div", {
			className: "rt-field",
			children: [
				/* @__PURE__ */ jsx("label", {
					htmlFor: `pc-${def.key}`,
					children: def.label
				}),
				/* @__PURE__ */ jsx("input", {
					id: `pc-${def.key}`,
					type: def.type,
					maxLength: 200,
					autoFocus: added.has(def.key) && !values[def.key],
					value: values[def.key],
					placeholder: def.type === "date" ? "" : "Add a note",
					onChange: (e) => {
						setValues({
							...values,
							[def.key]: e.target.value
						});
						setState((s) => ({
							...s,
							[def.key]: ""
						}));
					},
					onBlur: () => save(def),
					onKeyDown: (e) => e.key === "Enter" && e.currentTarget.blur()
				}),
				state[def.key] === "saved" && /* @__PURE__ */ jsx("span", {
					className: "wk-saved",
					children: "Saved"
				}),
				state[def.key] && !["saved", "saving"].includes(state[def.key]) && /* @__PURE__ */ jsx("span", {
					className: "wk-field-error",
					children: state[def.key]
				})
			]
		}, def.key)),
		/* @__PURE__ */ jsxs("p", {
			className: "rt-q",
			style: { marginTop: 6 },
			children: [
				"Need something else?",
				/* @__PURE__ */ jsx("br", {}),
				admin?.role === "superadmin" ? /* @__PURE__ */ jsx(Link, {
					className: "rt-linkbtn",
					to: "/admin-dashboard/live-chat/settings",
					children: "Create your own field in AI agent settings."
				}) : /* @__PURE__ */ jsx("span", {
					className: "wk-muted",
					children: "A Super Admin can add more fields in AI agent settings."
				})
			]
		})
	] });
}
function TellMe({ url, hasChat = true }) {
	const [open, setOpen] = useState(false);
	const [busy, setBusy] = useState(false);
	const [text, setText] = useState("");
	const [error, setError] = useState("");
	const ask = async () => {
		if (open) {
			setOpen(false);
			return;
		}
		setOpen(true);
		if (!hasChat) {
			setText("");
			setError("No chat yet, so there is nothing to summarize.");
			return;
		}
		setBusy(true);
		setError("");
		try {
			const { data } = await api.post(url);
			setText(data.summary || "");
		} catch (err) {
			const code = err?.response?.data?.error;
			setText("");
			setError(code === "no_content" || code === "no_chat" ? "No messages yet, so there is nothing to summarize." : code === "rate_limited" ? "Too many requests. Wait a moment and try again." : "The AI summary is unavailable right now.");
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "rt-tellrow",
		children: [/* @__PURE__ */ jsx("button", {
			type: "button",
			className: "rt-tell",
			"aria-expanded": open,
			onClick: ask,
			children: "Tell me about this patient"
		}), open && /* @__PURE__ */ jsx("div", {
			className: "wk-aisum",
			role: "status",
			children: busy ? "Reading the chat…" : error || text
		})]
	});
}
//#endregion
export { ACTIVITY_FILTERS as a, duration as c, localTime as d, pageLabel as f, ACTIVITY_CLASS as i, flag as l, TellMe as n, avatarColor as o, ACTIVITY as r, displayName as s, PatientContextFields as t, initials as u };
