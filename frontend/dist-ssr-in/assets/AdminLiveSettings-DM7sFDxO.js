import { t as api } from "./api-Hy3yifFV.js";
import { O as useAdmin } from "../entry-server.js";
import { t as hub } from "./liveChatHub-C_CUeVbR.js";
import { useEffect, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/livechat/AdminLiveSettings.jsx
var BASE = "/api/admin/livechat";
var ICONS = [
	["stethoscope", "Doctor"],
	["pill", "Prescription"],
	["clipboard", "Clipboard"],
	["document", "Document"],
	["dots", "Question mark"],
	["agent", "Headset"]
];
var AI_MODES = [[
	"ai_first",
	"AI first, agents can take over",
	"The AI answers every chat right away. Any agent can step in."
], [
	"ai_off",
	"AI off (agents only)",
	"Every chat goes to the Queue. The AI only helps agents with suggested replies."
]];
var EDITABLE = [
	"aiMode",
	"followUpMinutes",
	"inactiveMinutes",
	"aiDisplayName",
	"agentDisplayName",
	"greeting",
	"unavailableMessage",
	"businessFacts",
	"aiMayLinkConditionPages",
	"showAiNotice",
	"policyVersion",
	"dailySpendCapUsd",
	"handoffRules",
	"quickOptions",
	"customFields"
];
var MAX_CUSTOM_FIELDS = 10;
var pick = (settings) => Object.fromEntries(EDITABLE.map((k) => [k, k === "customFields" ? settings[k] || [] : settings[k]]));
var slug = (label, taken) => {
	const base = String(label).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 24) || "option";
	let key = base;
	for (let i = 2; taken.includes(key); i += 1) key = `${base}_${i}`;
	return key;
};
function ErrorText({ errors, name }) {
	return errors[name] ? /* @__PURE__ */ jsx("span", {
		className: "lcp-field-error",
		children: errors[name]
	}) : null;
}
function AdminLiveSettings() {
	const { admin } = useAdmin();
	const me = String(admin?._id || admin?.id || "");
	const [form, setForm] = useState(null);
	const [canEdit, setCanEdit] = useState(false);
	const [errors, setErrors] = useState({});
	const [message, setMessage] = useState("");
	const [saving, setSaving] = useState(false);
	const [audit, setAudit] = useState([]);
	const [canned, setCanned] = useState([]);
	const [loadError, setLoadError] = useState("");
	const [linkPages, setLinkPages] = useState([]);
	const [version, setVersion] = useState(0);
	const [cannedError, setCannedError] = useState("");
	const [priceInfo, setPriceInfo] = useState(null);
	const [warnings, setWarnings] = useState([]);
	useEffect(() => hub.acquire(me), [me]);
	useEffect(() => {
		let cancelled = false;
		Promise.all([
			api.get(`${BASE}/settings`),
			api.get(`${BASE}/settings/audit`, { params: { limit: 50 } }),
			api.get(`${BASE}/canned-replies`, { params: { all: 1 } })
		]).then(([s, a, c]) => {
			if (cancelled) return;
			setForm((current) => current || pick(s.data.settings));
			setCanEdit(Boolean(s.data.canEdit));
			setLinkPages(s.data.linkPages || []);
			setAudit(a.data.entries || []);
			setCanned(c.data.replies || []);
		}).catch(() => {
			if (!cancelled) setLoadError("Could not load the settings.");
		});
		return () => {
			cancelled = true;
		};
	}, [version]);
	useEffect(() => {
		let cancelled = false;
		api.get(`${BASE}/prices`).then((res) => !cancelled && setPriceInfo(res.data)).catch(() => !cancelled && setPriceInfo({ failed: true }));
		return () => {
			cancelled = true;
		};
	}, [version]);
	if (loadError) return /* @__PURE__ */ jsx("div", {
		className: "lcp",
		children: /* @__PURE__ */ jsx("div", {
			className: "lcp-error",
			children: loadError
		})
	});
	if (!form) return /* @__PURE__ */ jsx("div", {
		className: "lcp lcp-muted",
		children: "Loading…"
	});
	const set = (key, value) => {
		setMessage("");
		setForm((f) => ({
			...f,
			[key]: value
		}));
		setErrors((e) => ({
			...e,
			[key]: void 0
		}));
	};
	const setRule = (key, value) => set("handoffRules", {
		...form.handoffRules,
		[key]: value
	});
	const setOption = (index, patch) => set("quickOptions", form.quickOptions.map((o, i) => i === index ? {
		...o,
		...patch
	} : o));
	const moveOption = (index, by) => {
		const next = [...form.quickOptions];
		const target = index + by;
		if (target < 0 || target >= next.length) return;
		[next[index], next[target]] = [next[target], next[index]];
		set("quickOptions", next);
	};
	const save = async () => {
		setSaving(true);
		setMessage("");
		try {
			const { data } = await api.put(`${BASE}/settings`, form);
			setForm(pick(data.settings));
			setErrors({});
			setMessage(data.changed ? `Saved. ${data.changed} change${data.changed === 1 ? "" : "s"} applied now.` : "Nothing changed.");
			setWarnings(data.warnings || []);
			setVersion((v) => v + 1);
		} catch (err) {
			const body = err?.response?.data;
			if (body?.errors) {
				setErrors(body.errors);
				setMessage("Please fix the highlighted fields. Nothing was saved.");
			} else setMessage(err?.response?.status === 403 ? "Only a Super Admin can save settings." : "Could not save. Please try again.");
		} finally {
			setSaving(false);
		}
	};
	const cannedCall = async (request) => {
		setCannedError("");
		try {
			await request();
			setVersion((v) => v + 1);
			return true;
		} catch (err) {
			const e = err?.response?.data?.errors;
			setCannedError(e ? Object.values(e).join(" ") : "Could not save the reply.");
			return false;
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "lcp",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "lcp-title",
				children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
					className: "lcp-eyebrow",
					children: "Live Chat"
				}), /* @__PURE__ */ jsx("h2", { children: "AI agent settings" })] }), /* @__PURE__ */ jsx("span", {
					className: "lcp-muted",
					children: "Changes apply to new chats straight away. No restart."
				})]
			}),
			!canEdit && /* @__PURE__ */ jsx("div", {
				className: "lcp-viewonly",
				children: "View only. Ask a Super Admin to change these settings. You can change your own display name on the Team page."
			}),
			/* @__PURE__ */ jsxs("fieldset", {
				disabled: !canEdit,
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "lcp-grid",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "lcp-panel",
								children: [
									/* @__PURE__ */ jsx("h3", { children: "When should the AI answer?" }),
									AI_MODES.map(([value, label, help]) => /* @__PURE__ */ jsxs("label", {
										className: "lcp-radio",
										children: [/* @__PURE__ */ jsx("input", {
											type: "radio",
											name: "aiMode",
											checked: form.aiMode === value,
											onChange: () => set("aiMode", value)
										}), /* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("b", { children: label }), /* @__PURE__ */ jsx("small", { children: help })] })]
									}, value)),
									/* @__PURE__ */ jsx(ErrorText, {
										errors,
										name: "aiMode"
									})
								]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "lcp-panel",
								children: [
									/* @__PURE__ */ jsx("h3", { children: "Handing a chat to a live agent" }),
									/* @__PURE__ */ jsxs("label", {
										className: "lcp-check",
										children: [/* @__PURE__ */ jsx("input", {
											type: "checkbox",
											checked: true,
											disabled: true
										}), " Contact form before any chat: name and email required, phone optional (always on)"]
									}),
									/* @__PURE__ */ jsxs("label", {
										className: "lcp-check",
										children: [/* @__PURE__ */ jsx("input", {
											type: "checkbox",
											checked: form.handoffRules.onPatientRequest,
											onChange: (e) => setRule("onPatientRequest", e.target.checked)
										}), " The patient asks for a person"]
									}),
									/* @__PURE__ */ jsxs("label", {
										className: "lcp-check",
										children: [/* @__PURE__ */ jsx("input", {
											type: "checkbox",
											checked: form.handoffRules.onAccountOrPayment !== false,
											onChange: (e) => setRule("onAccountOrPayment", e.target.checked)
										}), " Account issue: a specific booking, payment, refund, prescription or account problem"]
									}),
									/* @__PURE__ */ jsxs("label", {
										className: "lcp-check",
										children: [/* @__PURE__ */ jsx("input", {
											type: "checkbox",
											checked: form.handoffRules.onTechnicalIssue !== false,
											onChange: (e) => setRule("onTechnicalIssue", e.target.checked)
										}), " Technical issue: the site, login, video call or an upload is not working"]
									}),
									/* @__PURE__ */ jsxs("label", {
										className: "lcp-check",
										children: [/* @__PURE__ */ jsx("input", {
											type: "checkbox",
											checked: true,
											disabled: true
										}), " Emergency: the patient describes an emergency (always on)"]
									}),
									/* @__PURE__ */ jsxs("label", {
										className: "lcp-check",
										children: [/* @__PURE__ */ jsx("input", {
											type: "checkbox",
											checked: form.handoffRules.onComplaint !== false,
											onChange: (e) => setRule("onComplaint", e.target.checked)
										}), " Complaint: the patient is upset or asks for a manager"]
									}),
									/* @__PURE__ */ jsxs("label", {
										className: "lcp-check",
										children: [/* @__PURE__ */ jsx("input", {
											type: "checkbox",
											checked: form.handoffRules.onUnsure,
											onChange: (e) => setRule("onUnsure", e.target.checked)
										}), " Unanswered after two tries: a Humancare question the AI could not answer twice in a row"]
									}),
									/* @__PURE__ */ jsx("span", {
										className: "lcp-help",
										children: "Off-topic or personal questions never go to an agent; after three in a row the patient is reminded they can tap \"Talk to live agent\"."
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "lcp-field",
										children: [
											/* @__PURE__ */ jsx("label", {
												htmlFor: "maxAi",
												children: "AI replies per chat (1-200)"
											}),
											/* @__PURE__ */ jsx("input", {
												id: "maxAi",
												type: "number",
												min: "1",
												max: "200",
												value: form.handoffRules.maxAiRepliesPerChat,
												onChange: (e) => setRule("maxAiRepliesPerChat", Number(e.target.value))
											}),
											/* @__PURE__ */ jsx(ErrorText, {
												errors,
												name: "handoffRules.maxAiRepliesPerChat"
											})
										]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "lcp-field",
										children: [
											/* @__PURE__ */ jsx("label", {
												htmlFor: "grace",
												children: "If the agent holding a chat goes offline, return it to the Queue after (seconds)"
											}),
											/* @__PURE__ */ jsx("input", {
												id: "grace",
												type: "number",
												min: "0",
												max: "3600",
												value: form.handoffRules.agentOfflineGraceSeconds,
												onChange: (e) => setRule("agentOfflineGraceSeconds", Number(e.target.value))
											}),
											/* @__PURE__ */ jsx(ErrorText, {
												errors,
												name: "handoffRules.agentOfflineGraceSeconds"
											})
										]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "lcp-field",
										children: [
											/* @__PURE__ */ jsx("label", {
												htmlFor: "followUpMinutes",
												children: "Email notice after (minutes, 1-30)"
											}),
											/* @__PURE__ */ jsx("input", {
												id: "followUpMinutes",
												type: "number",
												min: "1",
												max: "30",
												value: form.followUpMinutes ?? 1,
												onChange: (e) => set("followUpMinutes", Number(e.target.value))
											}),
											/* @__PURE__ */ jsx("span", {
												className: "lcp-help",
												children: "A patient waiting in the Queue with no admin reply after this long is told \"Our team will connect with you by email\" and gets one generic follow-up email. The chat stays in the Queue."
											}),
											/* @__PURE__ */ jsx(ErrorText, {
												errors,
												name: "followUpMinutes"
											})
										]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "lcp-field",
										children: [
											/* @__PURE__ */ jsx("label", {
												htmlFor: "inactiveMinutes",
												children: "Archive an inactive chat after (minutes, 5-60)"
											}),
											/* @__PURE__ */ jsx("input", {
												id: "inactiveMinutes",
												type: "number",
												min: "5",
												max: "60",
												value: form.inactiveMinutes ?? 10,
												onChange: (e) => set("inactiveMinutes", Number(e.target.value))
											}),
											/* @__PURE__ */ jsx("span", {
												className: "lcp-help",
												children: "When the last message is from the AI or an admin and the patient writes nothing for this long, the chat moves to Archived as \"Inactive\" and the patient is told they can write again to continue. Chats in the Queue are never archived this way."
											}),
											/* @__PURE__ */ jsx(ErrorText, {
												errors,
												name: "inactiveMinutes"
											})
										]
									})
								]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "lcp-panel",
								children: [
									/* @__PURE__ */ jsx("h3", { children: "What the AI says" }),
									/* @__PURE__ */ jsxs("label", {
										className: "lcp-check",
										children: [/* @__PURE__ */ jsx("input", {
											type: "checkbox",
											checked: true,
											disabled: true
										}), " Never give medical advice: no diagnosis, treatment, medicines or test interpretation. The AI says it cannot and points to a Humancare doctor (always on)"]
									}),
									/* @__PURE__ */ jsxs("label", {
										className: "lcp-check",
										children: [
											/* @__PURE__ */ jsx("input", {
												type: "checkbox",
												checked: form.aiMayLinkConditionPages !== false,
												onChange: (e) => set("aiMayLinkConditionPages", e.target.checked)
											}),
											" ",
											"AI may link condition pages"
										]
									}),
									/* @__PURE__ */ jsx("span", {
										className: "lcp-help",
										children: "For a medical question the AI always gives the booking link. When this is on it may also show one matching condition page. When off, only the booking link."
									}),
									/* @__PURE__ */ jsxs("label", {
										className: "lcp-check",
										children: [/* @__PURE__ */ jsx("input", {
											type: "checkbox",
											checked: form.showAiNotice === true,
											onChange: (e) => set("showAiNotice", e.target.checked)
										}), " Show AI notice"]
									}),
									/* @__PURE__ */ jsx("span", {
										className: "lcp-help",
										children: "Shows the AI notice above Start chat in the widget and records, when a visitor starts a chat, the time they accepted it and the policy version below. Keep this off until the \"Website chat\" section of the Privacy Policy is published. When on, widgets that are open in a browser must be refreshed before a new chat can start."
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "lcp-field",
										children: [
											/* @__PURE__ */ jsx("label", {
												htmlFor: "policyVersion",
												children: "Privacy policy version"
											}),
											/* @__PURE__ */ jsx("input", {
												id: "policyVersion",
												value: form.policyVersion || "",
												maxLength: 20,
												onChange: (e) => set("policyVersion", e.target.value)
											}),
											/* @__PURE__ */ jsx("span", {
												className: "lcp-help",
												children: "Stored with every acceptance, e.g. v1. Changing it asks returning visitors to accept the notice again."
											}),
											/* @__PURE__ */ jsx(ErrorText, {
												errors,
												name: "policyVersion"
											})
										]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "lcp-field",
										children: [
											/* @__PURE__ */ jsx("label", {
												htmlFor: "greeting",
												children: "Greeting"
											}),
											/* @__PURE__ */ jsx("textarea", {
												id: "greeting",
												value: form.greeting,
												maxLength: 600,
												onChange: (e) => set("greeting", e.target.value)
											}),
											/* @__PURE__ */ jsxs("span", {
												className: "lcp-help",
												children: [
													"Use ",
													"{firstName}",
													" for the patient's first name."
												]
											}),
											/* @__PURE__ */ jsx(ErrorText, {
												errors,
												name: "greeting"
											})
										]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "lcp-field",
										children: [
											/* @__PURE__ */ jsx("label", {
												htmlFor: "unavail",
												children: "Message when the AI is unavailable"
											}),
											/* @__PURE__ */ jsx("textarea", {
												id: "unavail",
												value: form.unavailableMessage,
												maxLength: 600,
												onChange: (e) => set("unavailableMessage", e.target.value)
											}),
											/* @__PURE__ */ jsx(ErrorText, {
												errors,
												name: "unavailableMessage"
											})
										]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "lcp-field",
										children: [
											/* @__PURE__ */ jsx("label", {
												htmlFor: "facts",
												children: "Business facts the AI may use"
											}),
											/* @__PURE__ */ jsx("textarea", {
												id: "facts",
												style: { minHeight: 120 },
												value: form.businessFacts,
												maxLength: 8e3,
												onChange: (e) => set("businessFacts", e.target.value)
											}),
											/* @__PURE__ */ jsx("span", {
												className: "lcp-help",
												children: "Plain facts only (holidays, how booking works). Never put patient information here."
											}),
											/* @__PURE__ */ jsx(ErrorText, {
												errors,
												name: "businessFacts"
											})
										]
									})
								]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "lcp-panel",
								id: "ai-prices",
								children: [
									/* @__PURE__ */ jsx("h3", { children: "Prices the AI may quote" }),
									/* @__PURE__ */ jsxs("span", {
										className: "lcp-help",
										children: [
											"Read only. The AI quotes the same prices the website charges, in the visitor's own currency. Change a price in",
											" ",
											/* @__PURE__ */ jsx("a", {
												href: "/services-prices",
												children: "Services Prices"
											}),
											" or in the Healthcare Management tab of the",
											" ",
											/* @__PURE__ */ jsx("a", {
												href: "/superadmin-dashboard",
												children: "Super Admin dashboard"
											}),
											"; the chat uses the new price within seconds (at most 5 minutes). A service without a price is never guessed: the AI says the exact price is shown when the patient books."
										]
									}),
									!priceInfo && /* @__PURE__ */ jsx("p", {
										className: "lcp-muted",
										children: "Loading the prices…"
									}),
									priceInfo?.failed && /* @__PURE__ */ jsx("div", {
										className: "lcp-error",
										children: "Could not load the prices."
									}),
									priceInfo?.services && /* @__PURE__ */ jsx("div", {
										className: "lcp-table-wrap",
										style: { marginTop: 10 },
										children: /* @__PURE__ */ jsxs("table", {
											className: "lcp-table",
											style: { minWidth: 0 },
											children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
												/* @__PURE__ */ jsx("th", { children: "Service" }),
												/* @__PURE__ */ jsx("th", { children: "USD" }),
												priceInfo.multiCurrency && /* @__PURE__ */ jsx("th", { children: "EUR" }),
												priceInfo.multiCurrency && /* @__PURE__ */ jsx("th", { children: "GBP" }),
												priceInfo.inr && /* @__PURE__ */ jsx("th", { children: "INR" }),
												/* @__PURE__ */ jsx("th", { children: "Comes from" })
											] }) }), /* @__PURE__ */ jsx("tbody", { children: priceInfo.services.map((row) => /* @__PURE__ */ jsxs("tr", { children: [
												/* @__PURE__ */ jsx("td", { children: row.name }),
												[
													"USD",
													"EUR",
													"GBP",
													"INR"
												].filter((code) => code === "USD" || priceInfo.multiCurrency && code !== "INR" || priceInfo.inr && code === "INR").map((code) => {
													const cell = row.prices[code];
													return /* @__PURE__ */ jsx("td", {
														title: cell && cell.currency !== code ? `No ${code} price yet: checkout charges the ${cell.currency} price` : void 0,
														children: cell ? `${cell.text}${cell.currency !== code ? " *" : ""}` : "no price"
													}, code);
												}),
												/* @__PURE__ */ jsxs("td", {
													className: "lcp-muted",
													children: [
														row.source === "service" ? "Services Prices" : "Healthcare Management",
														": ",
														row.ref
													]
												})
											] }, row.key)) })]
										})
									}),
									priceInfo?.multiCurrency && /* @__PURE__ */ jsx("span", {
										className: "lcp-help",
										children: "* No price in that currency yet, so checkout (and the AI) uses the USD price."
									})
								]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "lcp-panel",
								children: [
									/* @__PURE__ */ jsx("h3", { children: "Agents and limits" }),
									/* @__PURE__ */ jsxs("div", {
										className: "lcp-field",
										children: [
											/* @__PURE__ */ jsx("label", {
												htmlFor: "aiName",
												children: "Name patients see for the AI"
											}),
											/* @__PURE__ */ jsx("input", {
												id: "aiName",
												type: "text",
												value: form.aiDisplayName,
												maxLength: 40,
												onChange: (e) => set("aiDisplayName", e.target.value)
											}),
											/* @__PURE__ */ jsxs("span", {
												className: "lcp-help",
												children: [
													"Shown in the chat window and to your team. Use ",
													"{aiName}",
													" in the messages below to insert it."
												]
											}),
											/* @__PURE__ */ jsx(ErrorText, {
												errors,
												name: "aiDisplayName"
											})
										]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "lcp-field",
										children: [
											/* @__PURE__ */ jsx("label", {
												htmlFor: "agentName",
												children: "Default agent name shown to patients"
											}),
											/* @__PURE__ */ jsx("input", {
												id: "agentName",
												type: "text",
												value: form.agentDisplayName,
												maxLength: 40,
												onChange: (e) => set("agentDisplayName", e.target.value)
											}),
											/* @__PURE__ */ jsx("span", {
												className: "lcp-help",
												children: "Used when an agent has not set their own name. Agents set theirs on the Team page."
											}),
											/* @__PURE__ */ jsx(ErrorText, {
												errors,
												name: "agentDisplayName"
											})
										]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "lcp-field",
										children: [
											/* @__PURE__ */ jsx("label", {
												htmlFor: "cap",
												children: "Daily AI spend cap (USD)"
											}),
											/* @__PURE__ */ jsx("input", {
												id: "cap",
												type: "number",
												min: "0",
												max: "1000",
												step: "0.5",
												value: form.dailySpendCapUsd,
												onChange: (e) => set("dailySpendCapUsd", Number(e.target.value))
											}),
											/* @__PURE__ */ jsx("span", {
												className: "lcp-help",
												children: "When the day's AI cost reaches this, patients see the \"AI unavailable\" message and live chat keeps working."
											}),
											/* @__PURE__ */ jsx(ErrorText, {
												errors,
												name: "dailySpendCapUsd"
											})
										]
									})
								]
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "lcp-panel",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "lcp-panel-head",
								children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", { children: "Quick options shown after the greeting" }), /* @__PURE__ */ jsx("span", {
									className: "lcp-help",
									children: "Clicking one sends its label as the patient's message and shows its reply. The \"live\" option sends the patient to an agent."
								})] }), /* @__PURE__ */ jsx("button", {
									type: "button",
									className: "lcp-btn lcp-btn--small",
									disabled: form.quickOptions.length >= 8,
									onClick: () => set("quickOptions", [...form.quickOptions, {
										key: slug("New option", form.quickOptions.map((o) => o.key)),
										label: "New option",
										icon: "dots",
										reply: ""
									}]),
									children: "Add an option"
								})]
							}),
							/* @__PURE__ */ jsx(ErrorText, {
								errors,
								name: "quickOptions"
							}),
							form.quickOptions.map((o, i) => /* @__PURE__ */ jsxs("div", {
								className: "lcp-option",
								children: [
									/* @__PURE__ */ jsxs("div", {
										className: "lcp-option-top",
										children: [
											/* @__PURE__ */ jsx("input", {
												type: "text",
												value: o.label,
												maxLength: 80,
												"aria-label": "Label",
												onChange: (e) => setOption(i, { label: e.target.value })
											}),
											/* @__PURE__ */ jsx("select", {
												value: o.icon,
												"aria-label": "Icon",
												onChange: (e) => setOption(i, { icon: e.target.value }),
												children: ICONS.map(([id, label]) => /* @__PURE__ */ jsx("option", {
													value: id,
													children: label
												}, id))
											}),
											/* @__PURE__ */ jsxs("div", {
												className: "lcp-option-actions",
												children: [
													/* @__PURE__ */ jsx("button", {
														type: "button",
														className: "lcp-btn lcp-btn--small",
														onClick: () => moveOption(i, -1),
														disabled: i === 0,
														"aria-label": "Move up",
														children: "↑"
													}),
													/* @__PURE__ */ jsx("button", {
														type: "button",
														className: "lcp-btn lcp-btn--small",
														onClick: () => moveOption(i, 1),
														disabled: i === form.quickOptions.length - 1,
														"aria-label": "Move down",
														children: "↓"
													}),
													/* @__PURE__ */ jsx("button", {
														type: "button",
														className: "lcp-btn lcp-btn--small lcp-btn--danger",
														onClick: () => set("quickOptions", form.quickOptions.filter((_, j) => j !== i)),
														children: "Remove"
													})
												]
											})
										]
									}),
									o.key === "live" ? /* @__PURE__ */ jsx("span", {
										className: "lcp-help",
										children: "This option sends the patient to a live agent, so it has no reply text."
									}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("textarea", {
										value: o.reply,
										maxLength: 1200,
										"aria-label": "Reply",
										placeholder: "What the AI answers when this option is picked",
										onChange: (e) => setOption(i, { reply: e.target.value })
									}), /* @__PURE__ */ jsxs("select", {
										value: o.link || "",
										"aria-label": "Page button",
										onChange: (e) => setOption(i, { link: e.target.value }),
										children: [/* @__PURE__ */ jsx("option", {
											value: "",
											children: "No page button"
										}), linkPages.map((p) => /* @__PURE__ */ jsxs("option", {
											value: p.url,
											children: ["Page button: ", p.title]
										}, p.url))]
									})] }),
									/* @__PURE__ */ jsx(ErrorText, {
										errors,
										name: `quickOptions.${i}.key`
									}),
									/* @__PURE__ */ jsx(ErrorText, {
										errors,
										name: `quickOptions.${i}.label`
									}),
									/* @__PURE__ */ jsx(ErrorText, {
										errors,
										name: `quickOptions.${i}.icon`
									}),
									/* @__PURE__ */ jsx(ErrorText, {
										errors,
										name: `quickOptions.${i}.reply`
									}),
									/* @__PURE__ */ jsxs("span", {
										className: "lcp-help",
										children: [
											"Use ",
											"{price:general-consultation}",
											" (or prescription-refills, second-opinion, doctor-notes, mental-health, lab-requisitions, chronic-care-management, fit-to-fly) for a price: it follows the Super Admin pricing."
										]
									}),
									/* @__PURE__ */ jsx(ErrorText, {
										errors,
										name: `quickOptions.${i}.link`
									})
								]
							}, `${o.key}-${i}`))
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "lcp-panel",
						style: { marginTop: 14 },
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "lcp-panel-head",
								children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", { children: "Patient context fields" }), /* @__PURE__ */ jsxs("span", {
									className: "lcp-help",
									children: [
										"Extra text fields your team can fill in about a patient, next to Follow-up date, Preferred language, Contact preference and Reason for contact. Up to ",
										MAX_CUSTOM_FIELDS,
										". Renaming a field keeps what was already written; removing one hides it."
									]
								})] }), /* @__PURE__ */ jsx("button", {
									type: "button",
									className: "lcp-btn lcp-btn--small",
									disabled: form.customFields.length >= MAX_CUSTOM_FIELDS,
									onClick: () => set("customFields", [...form.customFields, {
										key: slug("Field", form.customFields.map((f) => f.key)),
										label: ""
									}]),
									children: "Add a field"
								})]
							}),
							/* @__PURE__ */ jsx(ErrorText, {
								errors,
								name: "customFields"
							}),
							form.customFields.length === 0 && /* @__PURE__ */ jsx("span", {
								className: "lcp-muted",
								children: "No custom fields yet."
							}),
							form.customFields.map((field, i) => /* @__PURE__ */ jsxs("div", { children: [
								/* @__PURE__ */ jsxs("div", {
									className: "lcp-row lcp-row--price",
									style: { gridTemplateColumns: "1fr auto" },
									children: [/* @__PURE__ */ jsx("input", {
										type: "text",
										value: field.label,
										maxLength: 40,
										placeholder: "Field name (e.g. Insurer)",
										"aria-label": "Field name",
										onChange: (e) => set("customFields", form.customFields.map((f, j) => j === i ? {
											...f,
											label: e.target.value
										} : f))
									}), /* @__PURE__ */ jsx("button", {
										type: "button",
										className: "lcp-btn lcp-btn--small lcp-btn--danger",
										onClick: () => set("customFields", form.customFields.filter((_, j) => j !== i)),
										children: "Remove"
									})]
								}),
								/* @__PURE__ */ jsx(ErrorText, {
									errors,
									name: `customFields.${i}.label`
								}),
								/* @__PURE__ */ jsx(ErrorText, {
									errors,
									name: `customFields.${i}.key`
								})
							] }, field.key))
						]
					})
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "lcp-savebar",
				children: [
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "lcp-btn lcp-btn--primary",
						onClick: save,
						disabled: !canEdit || saving,
						children: saving ? "Saving…" : "Save changes"
					}),
					message && /* @__PURE__ */ jsx("span", {
						className: message.startsWith("Saved") ? "lcp-saved" : message.startsWith("Nothing") ? "lcp-muted" : "lcp-field-error",
						role: "status",
						children: message
					}),
					warnings.map((w) => /* @__PURE__ */ jsxs("span", {
						className: "lcp-field-error",
						role: "alert",
						children: ["Heads up: ", w.message]
					}, w.field)),
					!canEdit && /* @__PURE__ */ jsx("span", {
						className: "lcp-muted",
						children: "Only a Super Admin can save."
					})
				]
			}),
			/* @__PURE__ */ jsx(CannedReplies, {
				canned,
				canEdit,
				error: cannedError,
				call: cannedCall
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "lcp-panel",
				style: { marginTop: 14 },
				children: [
					/* @__PURE__ */ jsx("h3", { children: "Change log" }),
					/* @__PURE__ */ jsx("span", {
						className: "lcp-help",
						children: "Who changed what and when (the last 50 saves)."
					}),
					/* @__PURE__ */ jsx("div", {
						className: "lcp-table-wrap lcp-log",
						style: { marginTop: 10 },
						children: /* @__PURE__ */ jsxs("table", {
							className: "lcp-table",
							style: { minWidth: 640 },
							children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
								/* @__PURE__ */ jsx("th", { children: "When" }),
								/* @__PURE__ */ jsx("th", { children: "Who" }),
								/* @__PURE__ */ jsx("th", { children: "What changed" })
							] }) }), /* @__PURE__ */ jsxs("tbody", { children: [audit.map((entry) => /* @__PURE__ */ jsxs("tr", { children: [
								/* @__PURE__ */ jsx("td", {
									className: "lcp-mono",
									children: new Date(entry.at).toLocaleString()
								}),
								/* @__PURE__ */ jsxs("td", { children: [entry.actor.name || "Unknown", /* @__PURE__ */ jsx("div", {
									className: "lcp-muted",
									children: entry.actor.role
								})] }),
								/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("ul", { children: entry.changes.map((c, i) => /* @__PURE__ */ jsxs("li", {
									style: {
										overflowWrap: "anywhere",
										whiteSpace: "pre-wrap"
									},
									children: [
										/* @__PURE__ */ jsx("b", { children: c.field.replace(/^cannedReply/, "savedReply") }),
										": ",
										/* @__PURE__ */ jsx("span", {
											className: "lcp-muted",
											children: c.before || "(empty)"
										}),
										" → ",
										c.after || "(empty)"
									]
								}, i)) }) })
							] }, entry.id)), audit.length === 0 && /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", {
								colSpan: 3,
								className: "lcp-muted",
								children: "No changes yet"
							}) })] })]
						})
					})
				]
			})
		]
	});
}
function CannedReplies({ canned, canEdit, error, call }) {
	const [editing, setEditing] = useState(null);
	const [draft, setDraft] = useState({
		title: "",
		text: "",
		active: true
	});
	const begin = (reply) => {
		setEditing(reply ? reply.id : "new");
		setDraft(reply ? {
			title: reply.title,
			text: reply.text,
			active: reply.active
		} : {
			title: "",
			text: "",
			active: true
		});
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "lcp-panel",
		style: { marginTop: 14 },
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "lcp-panel-head",
				children: [/* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h3", { children: "Saved replies" }), /* @__PURE__ */ jsxs("span", {
					className: "lcp-help",
					children: [
						"Ready-made replies in the chat. Use ",
						"{agentName}",
						" for the agent's display name."
					]
				})] }), canEdit && /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "lcp-btn lcp-btn--small",
					onClick: () => begin(null),
					children: "Add a reply"
				})]
			}),
			error && /* @__PURE__ */ jsx("div", {
				className: "lcp-error",
				children: error
			}),
			editing && canEdit && /* @__PURE__ */ jsxs("form", {
				className: "lcp-option",
				onSubmit: async (event) => {
					event.preventDefault();
					if (await call(() => editing === "new" ? api.post(`${BASE}/canned-replies`, draft) : api.put(`${BASE}/canned-replies/${editing}`, draft))) setEditing(null);
				},
				children: [
					/* @__PURE__ */ jsx("input", {
						type: "text",
						value: draft.title,
						maxLength: 80,
						placeholder: "Title (shown on the button)",
						"aria-label": "Title",
						onChange: (e) => setDraft({
							...draft,
							title: e.target.value
						})
					}),
					/* @__PURE__ */ jsx("textarea", {
						value: draft.text,
						maxLength: 1e3,
						placeholder: "The reply",
						"aria-label": "Reply text",
						onChange: (e) => setDraft({
							...draft,
							text: e.target.value
						})
					}),
					/* @__PURE__ */ jsxs("label", {
						className: "lcp-check",
						style: { margin: 0 },
						children: [/* @__PURE__ */ jsx("input", {
							type: "checkbox",
							checked: draft.active,
							onChange: (e) => setDraft({
								...draft,
								active: e.target.checked
							})
						}), " Show in chats"]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "lcp-option-actions",
						children: [/* @__PURE__ */ jsx("button", {
							type: "submit",
							className: "lcp-btn lcp-btn--primary lcp-btn--small",
							children: "Save reply"
						}), /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "lcp-btn lcp-btn--small",
							onClick: () => setEditing(null),
							children: "Cancel"
						})]
					})
				]
			}),
			canned.map((reply) => /* @__PURE__ */ jsxs("div", {
				className: "lcp-option",
				style: { opacity: reply.active ? 1 : .6 },
				children: [/* @__PURE__ */ jsxs("div", {
					className: "lcp-option-top",
					style: { gridTemplateColumns: "1fr auto" },
					children: [/* @__PURE__ */ jsxs("b", { children: [reply.title, !reply.active && /* @__PURE__ */ jsx("span", {
						className: "lcp-muted",
						children: " (hidden)"
					})] }), canEdit && /* @__PURE__ */ jsxs("div", {
						className: "lcp-option-actions",
						children: [/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "lcp-btn lcp-btn--small",
							onClick: () => begin(reply),
							children: "Edit"
						}), /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "lcp-btn lcp-btn--small lcp-btn--danger",
							onClick: () => window.confirm(`Delete the saved reply "${reply.title}"?`) && call(() => api.delete(`${BASE}/canned-replies/${reply.id}`)),
							children: "Delete"
						})]
					})]
				}), /* @__PURE__ */ jsx("span", {
					className: "lcp-muted",
					children: reply.text
				})]
			}, reply.id)),
			canned.length === 0 && /* @__PURE__ */ jsx("span", {
				className: "lcp-muted",
				children: "No saved replies yet."
			})
		]
	});
}
//#endregion
export { AdminLiveSettings as default };
