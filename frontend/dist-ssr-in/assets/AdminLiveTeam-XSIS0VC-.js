import { t as api } from "./api-Hy3yifFV.js";
import { O as useAdmin } from "../entry-server.js";
import { t as hub } from "./liveChatHub-C_CUeVbR.js";
import { t as NotificationsBanner } from "./NotificationsBanner-B4MxCnhd.js";
import { useEffect, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/livechat/AdminLiveTeam.jsx
var BASE = "/api/admin/livechat";
var initials = (name) => String(name || "").split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
function formatSeconds(seconds) {
	if (seconds === null || seconds === void 0) return "–";
	const s = Math.round(seconds);
	if (s < 60) return `${s}s`;
	return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
}
function NameCell({ agent, canEdit, onSave }) {
	const [editing, setEditing] = useState(false);
	const [value, setValue] = useState(agent.displayName);
	const [error, setError] = useState("");
	if (!editing) return /* @__PURE__ */ jsxs("span", {
		className: "lcp-name-edit",
		children: [agent.displayName, canEdit && /* @__PURE__ */ jsx("button", {
			type: "button",
			className: "lcp-btn lcp-btn--small",
			onClick: () => setEditing(true),
			"aria-label": `Edit the name patients see for ${agent.name}`,
			children: "Edit"
		})]
	});
	return /* @__PURE__ */ jsxs("form", {
		className: "lcp-name-edit",
		onSubmit: async (event) => {
			event.preventDefault();
			const result = await onSave(agent.userId, value);
			if (result.ok) setEditing(false);
			else setError(result.error);
		},
		children: [
			/* @__PURE__ */ jsx("input", {
				value,
				maxLength: 40,
				onChange: (e) => setValue(e.target.value),
				"aria-label": "Name patients see",
				autoFocus: true
			}),
			/* @__PURE__ */ jsx("button", {
				type: "submit",
				className: "lcp-btn lcp-btn--primary lcp-btn--small",
				children: "Save"
			}),
			/* @__PURE__ */ jsx("button", {
				type: "button",
				className: "lcp-btn lcp-btn--small",
				onClick: () => setEditing(false),
				children: "Cancel"
			}),
			error && /* @__PURE__ */ jsx("span", {
				className: "lcp-field-error",
				children: error
			})
		]
	});
}
function AdminLiveTeam() {
	const { admin } = useAdmin();
	const me = String(admin?._id || admin?.id || "");
	const [data, setData] = useState(null);
	const [error, setError] = useState("");
	const [version, setVersion] = useState(0);
	useEffect(() => hub.acquire(me), [me]);
	useEffect(() => {
		let cancelled = false;
		api.get(`${BASE}/team`).then(({ data: body }) => {
			if (!cancelled) {
				setData(body);
				setError("");
			}
		}).catch(() => {
			if (!cancelled) setError("Could not load the team.");
		});
		return () => {
			cancelled = true;
		};
	}, [version]);
	useEffect(() => {
		const timer = window.setInterval(() => setVersion((v) => v + 1), 3e4);
		const off = hub.on((event) => {
			if (event === "chat:updated" || event === "queue:new") setVersion((v) => v + 1);
		});
		return () => {
			window.clearInterval(timer);
			off();
		};
	}, []);
	const saveName = async (userId, displayName) => {
		try {
			await api.put(`${BASE}/team/${userId}/display-name`, { displayName });
			setVersion((v) => v + 1);
			return { ok: true };
		} catch (err) {
			return {
				ok: false,
				error: err?.response?.data?.errors?.displayName || err?.response?.data?.errors?.aiDisplayName || "Could not save the name."
			};
		}
	};
	const setReviewer = async (userId, enabled) => {
		try {
			await api.put(`${BASE}/team/${userId}/reviewer`, { enabled });
			setError("");
		} catch {
			setError("Could not change AI Review access.");
		}
		setVersion((v) => v + 1);
	};
	const rows = data?.agents || [];
	const ai = data?.ai;
	return /* @__PURE__ */ jsxs("div", {
		className: "lcp",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "lcp-title",
				children: /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("div", {
					className: "lcp-eyebrow",
					children: "Humancare Admin · Live Chat"
				}), /* @__PURE__ */ jsx("h2", { children: "Team" })] })
			}),
			/* @__PURE__ */ jsx(NotificationsBanner, {}),
			error && /* @__PURE__ */ jsx("div", {
				className: "lcp-error",
				children: error
			}),
			/* @__PURE__ */ jsx("div", {
				className: "lcp-table-wrap",
				children: /* @__PURE__ */ jsxs("table", {
					className: "lcp-table",
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("th", { children: "Name" }),
						/* @__PURE__ */ jsx("th", { children: "Role" }),
						/* @__PURE__ */ jsx("th", { children: "Name patients see" }),
						/* @__PURE__ */ jsx("th", { children: "Open chats" }),
						/* @__PURE__ */ jsx("th", { children: "Chats today" }),
						/* @__PURE__ */ jsx("th", { children: "Avg first reply" }),
						/* @__PURE__ */ jsx("th", { children: "AI Review" })
					] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
						ai && /* @__PURE__ */ jsxs("tr", { children: [
							/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsxs("div", {
								className: "lcp-who",
								children: [/* @__PURE__ */ jsx("span", {
									className: "lcp-av lcp-av--ai",
									children: "AI"
								}), ai.name]
							}) }),
							/* @__PURE__ */ jsx("td", {
								className: "lcp-muted",
								children: ai.role
							}),
							/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx(NameCell, {
								agent: {
									...ai,
									userId: "ai",
									name: ai.name
								},
								canEdit: admin?.role === "superadmin",
								onSave: saveName
							}) }),
							/* @__PURE__ */ jsx("td", {
								className: "lcp-mono",
								children: ai.openChats
							}),
							/* @__PURE__ */ jsx("td", {
								className: "lcp-mono",
								children: ai.chatsToday
							}),
							/* @__PURE__ */ jsx("td", {
								className: "lcp-mono",
								children: formatSeconds(ai.avgFirstReplySeconds)
							}),
							/* @__PURE__ */ jsx("td", {
								className: "lcp-muted",
								children: "–"
							})
						] }),
						rows.map((agent) => /* @__PURE__ */ jsxs("tr", { children: [
							/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsxs("div", {
								className: "lcp-who",
								children: [
									/* @__PURE__ */ jsx("span", {
										className: "lcp-av",
										children: initials(agent.name)
									}),
									agent.name,
									agent.userId === me ? /* @__PURE__ */ jsx("span", {
										className: "lcp-muted",
										children: " (you)"
									}) : null
								]
							}) }),
							/* @__PURE__ */ jsx("td", {
								className: "lcp-muted",
								children: agent.role
							}),
							/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx(NameCell, {
								agent,
								canEdit: agent.userId === me || admin?.role === "superadmin",
								onSave: saveName
							}) }),
							/* @__PURE__ */ jsx("td", {
								className: "lcp-mono",
								children: agent.openChats
							}),
							/* @__PURE__ */ jsx("td", {
								className: "lcp-mono",
								children: agent.chatsToday
							}),
							/* @__PURE__ */ jsx("td", {
								className: "lcp-mono",
								children: formatSeconds(agent.avgFirstReplySeconds)
							}),
							/* @__PURE__ */ jsx("td", { children: agent.role === "Super admin" ? /* @__PURE__ */ jsx("span", {
								className: "lcp-muted",
								children: "Always"
							}) : /* @__PURE__ */ jsxs("label", {
								className: "lcp-check",
								children: [
									/* @__PURE__ */ jsx("input", {
										type: "checkbox",
										checked: Boolean(agent.reviewer),
										disabled: admin?.role !== "superadmin",
										onChange: (e) => setReviewer(agent.userId, e.target.checked),
										"aria-label": `Allow ${agent.name} to use AI Review`
									}),
									" ",
									"Allowed"
								]
							}) })
						] }, agent.userId)),
						data && rows.length === 0 && /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", {
							colSpan: 7,
							className: "lcp-muted",
							style: {
								textAlign: "center",
								padding: 24
							},
							children: "No agents yet"
						}) })
					] })]
				})
			}),
			/* @__PURE__ */ jsxs("p", {
				className: "lcp-note",
				children: [
					"\"Chats today\" counts the chats an agent took today (",
					data?.timeZone || "support time zone",
					"). \"Avg first reply\" is the time from a chat entering the Queue to the agent's first message. A new name applies the next time that agent takes a chat. You can change your own name; a Super Admin can change anyone's."
				]
			})
		]
	});
}
//#endregion
export { AdminLiveTeam as default };
