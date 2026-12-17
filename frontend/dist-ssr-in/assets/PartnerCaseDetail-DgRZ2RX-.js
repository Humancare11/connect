import { t as useModalA11y } from "./useModalA11y-Cd-5sCeX.js";
import { t as adminPartnerApi } from "./adminPartnerApi-DOSba798.js";
import { a as formatMoney, i as URGENCY_META, n as STATUS_META, o as statusLabel, t as SERVICE_META } from "./caseConstants-CMMUjPRm.js";
import { useNavigate, useParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
//#region src/pages/admin/PartnerCaseDetail.jsx
var NEXT_STATUS = {
	submitted: ["assigned", "cancelled"],
	assigned: ["in-progress", "cancelled"],
	"in-progress": ["completed", "cancelled"],
	completed: ["invoiced"],
	invoiced: [],
	cancelled: []
};
var HIDDEN_SYSTEM_MESSAGES = new Set([
	"Case submitted.",
	"Status updated to \"assigned\".",
	"Status updated to \"in-progress\".",
	"Status updated to \"completed\".",
	"Status updated to \"invoiced\"."
]);
var chatMessages = (messages) => (messages || []).filter((m) => !(m.authorRole === "system" && HIDDEN_SYSTEM_MESSAGES.has(m.body)));
function AdminPartnerCaseDetail() {
	const { id } = useParams();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const [err, setErr] = useState("");
	const [message, setMessage] = useState("");
	const [doctorId, setDoctorId] = useState("");
	const [videoLink, setVideoLink] = useState("");
	const [amount, setAmount] = useState("");
	const [notes, setNotes] = useState("");
	const [notesDirty, setNotesDirty] = useState(false);
	const [chatOpen, setChatOpen] = useState(false);
	const chatDrawerRef = useRef(null);
	useModalA11y(chatDrawerRef, chatOpen, () => setChatOpen(false));
	const chatEndRef = useRef(null);
	const caseQ = useQuery({
		queryKey: [
			"admin",
			"partner-case",
			id
		],
		queryFn: () => adminPartnerApi.getCase(id),
		retry: false,
		onSuccess: (d) => {
			if (!notesDirty) setNotes(d.adminNotes || "");
		}
	});
	const doctorsQ = useQuery({
		queryKey: ["admin", "approved-doctors"],
		queryFn: adminPartnerApi.listDoctors
	});
	const messageCount = chatMessages(caseQ.data?.messages).length;
	useEffect(() => {
		if (!chatOpen) return;
		chatEndRef.current?.scrollIntoView({ block: "nearest" });
	}, [messageCount, chatOpen]);
	const invalidate = () => {
		queryClient.invalidateQueries({ queryKey: [
			"admin",
			"partner-case",
			id
		] });
		queryClient.invalidateQueries({ queryKey: ["admin", "partner-cases"] });
	};
	const onErr = (e) => setErr(e.response?.data?.msg || "Action failed.");
	const mStatus = useMutation({
		mutationFn: (s) => adminPartnerApi.setStatus(id, s),
		onSuccess: invalidate,
		onError: onErr
	});
	const mAssign = useMutation({
		mutationFn: () => adminPartnerApi.assign(id, doctorId, videoLink),
		onSuccess: () => {
			setDoctorId("");
			setVideoLink("");
			invalidate();
		},
		onError: onErr
	});
	const mBilling = useMutation({
		mutationFn: () => adminPartnerApi.setBilling(id, Math.round(Number(amount) * 100), c?.currency || "usd"),
		onSuccess: () => {
			setAmount("");
			invalidate();
		},
		onError: onErr
	});
	const mNotes = useMutation({
		mutationFn: () => adminPartnerApi.setNotes(id, notes),
		onSuccess: () => {
			setNotesDirty(false);
			invalidate();
		},
		onError: onErr
	});
	const mMsg = useMutation({
		mutationFn: () => adminPartnerApi.addMessage(id, message),
		onSuccess: () => {
			setMessage("");
			invalidate();
		},
		onError: onErr
	});
	if (caseQ.isLoading) return /* @__PURE__ */ jsx("div", {
		className: "pt-page pt-empty",
		style: { maxWidth: "100%" },
		children: "Loading…"
	});
	if (caseQ.isError) return /* @__PURE__ */ jsx("div", {
		className: "pt-page pt-empty",
		style: { maxWidth: "100%" },
		children: "Case not found."
	});
	const c = caseQ.data;
	const sm = STATUS_META[c.status] || {
		bg: "#e2e8f0",
		text: "#334155"
	};
	const transitions = NEXT_STATUS[c.status] || [];
	return /* @__PURE__ */ jsxs("div", {
		className: "pt-page",
		style: { maxWidth: "100%" },
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "pt-page-head",
				children: /* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("button", {
						className: "pt-btn pt-btn-ghost",
						style: { marginBottom: 10 },
						onClick: () => navigate("/admin-dashboard/partner-cases"),
						children: "← Partners Cases"
					}),
					/* @__PURE__ */ jsxs("h1", {
						className: "pt-page-title",
						children: [
							c.caseNumber,
							" ",
							/* @__PURE__ */ jsx("span", {
								className: "pt-badge",
								style: {
									background: sm.bg,
									color: sm.text,
									marginLeft: 8
								},
								children: statusLabel(c.status)
							})
						]
					}),
					/* @__PURE__ */ jsxs("p", {
						className: "pt-page-sub",
						children: [
							c.partner?.companyName,
							" (",
							c.partner?.partnerCode,
							") ·",
							" ",
							SERVICE_META[c.serviceType]?.label || c.serviceType,
							" ·",
							" ",
							/* @__PURE__ */ jsx("span", {
								style: { color: URGENCY_META[c.urgency]?.color },
								children: URGENCY_META[c.urgency]?.label || c.urgency
							})
						]
					})
				] })
			}),
			err && /* @__PURE__ */ jsx("div", {
				className: "pt-error",
				children: err
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "pt-detail-cols",
				style: {
					display: "grid",
					gridTemplateColumns: "1fr 1fr",
					gap: 16
				},
				children: [/* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsxs("div", {
						className: "pt-card",
						children: [
							/* @__PURE__ */ jsx("p", {
								className: "pt-card-title",
								children: "Patient"
							}),
							/* @__PURE__ */ jsx(Row, {
								label: "Name",
								value: c.patient?.name
							}),
							/* @__PURE__ */ jsx(Row, {
								label: "DOB",
								value: c.patient?.dob
							}),
							/* @__PURE__ */ jsx(Row, {
								label: "Gender",
								value: c.patient?.gender
							}),
							/* @__PURE__ */ jsx(Row, {
								label: "Phone",
								value: c.patient?.phone
							}),
							/* @__PURE__ */ jsx(Row, {
								label: "Language",
								value: c.patient?.language
							}),
							c.patient?.policyId && /* @__PURE__ */ jsx(Row, {
								label: "Policy ID",
								value: c.patient.policyId
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "pt-highlight-box",
								children: [/* @__PURE__ */ jsx("div", {
									className: "pt-highlight-label",
									children: "Chief complaint"
								}), /* @__PURE__ */ jsx("div", {
									className: "pt-highlight-value",
									children: c.patient?.complaint || "—"
								})]
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "pt-card",
						children: [
							/* @__PURE__ */ jsx("p", {
								className: "pt-card-title",
								children: "Location"
							}),
							/* @__PURE__ */ jsx(Row, {
								label: "Country",
								value: c.location?.country
							}),
							/* @__PURE__ */ jsx(Row, {
								label: "State",
								value: c.location?.state
							}),
							c.location?.postalCode && /* @__PURE__ */ jsx(Row, {
								label: "Pincode / ZIP",
								value: c.location.postalCode
							}),
							c.location?.pharmacyAddress && /* @__PURE__ */ jsx(Row, {
								label: "Pharmacy",
								value: c.location.pharmacyAddress
							}),
							c.location?.clinicName && /* @__PURE__ */ jsx(Row, {
								label: "Clinic",
								value: c.location.clinicName
							}),
							c.location?.address && /* @__PURE__ */ jsx(Row, {
								label: "Address",
								value: c.location.address
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "pt-card",
						children: [/* @__PURE__ */ jsx("p", {
							className: "pt-card-title",
							children: "Status history"
						}), (c.statusHistory || []).length === 0 ? /* @__PURE__ */ jsx("span", {
							className: "pt-hint",
							children: "No history yet."
						}) : /* @__PURE__ */ jsx("div", {
							className: "pt-history-list",
							children: (c.statusHistory || []).map((h, i) => /* @__PURE__ */ jsxs("div", {
								className: "pt-history-item",
								children: [
									/* @__PURE__ */ jsx("span", { className: "pt-history-dot" }),
									/* @__PURE__ */ jsx("span", {
										className: "pt-history-status",
										children: statusLabel(h.status)
									}),
									/* @__PURE__ */ jsxs("span", { children: ["· ", new Date(h.at).toLocaleString()] }),
									h.byName ? /* @__PURE__ */ jsxs("span", { children: ["· ", h.byName] }) : null
								]
							}, i))
						})]
					})
				] }), /* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsxs("div", {
						className: "pt-card",
						children: [
							/* @__PURE__ */ jsx("p", {
								className: "pt-card-title",
								children: "Manage"
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "pt-field",
								children: [/* @__PURE__ */ jsx("label", { children: "Advance status" }), /* @__PURE__ */ jsxs("div", {
									className: "pt-manage-actions",
									children: [transitions.length === 0 && /* @__PURE__ */ jsx("span", {
										className: "pt-hint",
										children: "No further transitions."
									}), transitions.map((s) => /* @__PURE__ */ jsxs("button", {
										className: "pt-btn pt-btn-ghost",
										disabled: mStatus.isPending,
										onClick: () => mStatus.mutate(s),
										children: ["→ ", statusLabel(s)]
									}, s))]
								})]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "pt-field",
								children: [/* @__PURE__ */ jsx("label", { children: "Assign doctor" }), /* @__PURE__ */ jsxs("select", {
									value: doctorId,
									onChange: (e) => setDoctorId(e.target.value),
									children: [/* @__PURE__ */ jsx("option", {
										value: "",
										children: "Select a doctor…"
									}), (doctorsQ.data || []).filter((e) => e.doctorId?._id).map((e) => /* @__PURE__ */ jsxs("option", {
										value: e.doctorId._id,
										children: [
											(e.firstName || e.doctorId?.name || "") + " " + (e.surname || ""),
											" — ",
											e.specialization || "General"
										]
									}, e._id))]
								})]
							}),
							c.serviceType === "teleconsultation" && /* @__PURE__ */ jsxs("div", {
								className: "pt-field",
								children: [/* @__PURE__ */ jsx("label", { children: "Video link (optional)" }), /* @__PURE__ */ jsx("input", {
									value: videoLink,
									onChange: (e) => setVideoLink(e.target.value),
									placeholder: "https://…"
								})]
							}),
							/* @__PURE__ */ jsx("button", {
								className: "pt-btn",
								disabled: !doctorId || mAssign.isPending,
								onClick: () => mAssign.mutate(),
								children: mAssign.isPending ? "Assigning…" : "Assign"
							}),
							c.assignedDoctor?.name && /* @__PURE__ */ jsxs("p", {
								className: "pt-hint",
								children: ["Currently: ", /* @__PURE__ */ jsx("strong", { children: c.assignedDoctor.name })]
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "pt-card",
						children: [
							/* @__PURE__ */ jsx("p", {
								className: "pt-card-title",
								children: "Billing"
							}),
							/* @__PURE__ */ jsx(Row, {
								label: "Current amount",
								value: formatMoney(c.amountCents, c.currency)
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "pt-field",
								style: { marginTop: 8 },
								children: [/* @__PURE__ */ jsxs("label", { children: [
									"Set amount (",
									(c.currency || "usd").toUpperCase(),
									")"
								] }), /* @__PURE__ */ jsx("input", {
									type: "number",
									min: "0",
									step: "0.01",
									value: amount,
									onChange: (e) => setAmount(e.target.value),
									placeholder: "e.g. 120.00"
								})]
							}),
							/* @__PURE__ */ jsx("button", {
								className: "pt-btn",
								disabled: amount === "" || mBilling.isPending,
								onClick: () => mBilling.mutate(),
								children: mBilling.isPending ? "Saving…" : "Save amount"
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "pt-card",
						children: [
							/* @__PURE__ */ jsx("p", {
								className: "pt-card-title",
								children: "Internal notes (not visible to partner)"
							}),
							/* @__PURE__ */ jsx("div", {
								className: "pt-field",
								children: /* @__PURE__ */ jsx("textarea", {
									rows: 4,
									value: notes,
									onChange: (e) => {
										setNotes(e.target.value);
										setNotesDirty(true);
									}
								})
							}),
							/* @__PURE__ */ jsx("button", {
								className: "pt-btn",
								disabled: !notesDirty || mNotes.isPending,
								onClick: () => mNotes.mutate(),
								children: mNotes.isPending ? "Saving…" : "Save notes"
							})
						]
					})
				] })]
			}),
			!chatOpen && /* @__PURE__ */ jsxs("button", {
				type: "button",
				className: "pt-chat-fab",
				onClick: () => setChatOpen(true),
				"aria-label": "Open messages",
				children: [
					/* @__PURE__ */ jsx(ChatIcon, {}),
					"Messages",
					messageCount > 0 && /* @__PURE__ */ jsx("span", {
						className: "pt-chat-fab__count",
						children: messageCount
					})
				]
			}),
			chatOpen && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
				className: "pt-chat-overlay",
				onClick: () => setChatOpen(false)
			}), /* @__PURE__ */ jsxs("aside", {
				className: "pt-chat-drawer",
				ref: chatDrawerRef,
				role: "dialog",
				"aria-modal": "true",
				"aria-label": "Case messages",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "pt-chat-drawer__head",
						children: [/* @__PURE__ */ jsx("p", {
							className: "pt-chat-drawer__title",
							children: "Messages"
						}), /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "pt-chat-drawer__close",
							onClick: () => setChatOpen(false),
							"aria-label": "Close messages",
							children: "×"
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "pt-chat",
						children: [chatMessages(c.messages).length === 0 ? /* @__PURE__ */ jsxs("div", {
							className: "pt-chat-empty",
							children: [/* @__PURE__ */ jsx("span", {
								className: "pt-chat-empty__icon",
								"aria-hidden": "true",
								children: "💬"
							}), "No messages yet. Replies you send here are visible to the partner."]
						}) : chatMessages(c.messages).map((m) => /* @__PURE__ */ jsxs("div", {
							className: `pt-msg${m.authorRole === "admin" ? " mine" : ""}${m.authorRole === "system" ? " system" : ""}`,
							children: [m.authorRole !== "system" && /* @__PURE__ */ jsxs("div", {
								className: "pt-msg-meta",
								children: [/* @__PURE__ */ jsxs("span", {
									className: "pt-msg-author",
									children: [
										m.authorName,
										" (",
										m.authorRole,
										")"
									]
								}), /* @__PURE__ */ jsx("span", {
									className: "pt-msg-time",
									children: new Date(m.createdAt).toLocaleString()
								})]
							}), /* @__PURE__ */ jsx("div", {
								className: "pt-msg-bubble",
								children: m.body
							})]
						}, m._id)), /* @__PURE__ */ jsx("div", { ref: chatEndRef })]
					}),
					/* @__PURE__ */ jsxs("form", {
						className: "pt-chat-form",
						onSubmit: (e) => {
							e.preventDefault();
							if (message.trim()) mMsg.mutate();
						},
						children: [/* @__PURE__ */ jsx("input", {
							placeholder: "Reply to the partner…",
							value: message,
							onChange: (e) => setMessage(e.target.value)
						}), /* @__PURE__ */ jsx("button", {
							type: "submit",
							className: "pt-btn",
							disabled: mMsg.isPending || !message.trim(),
							children: mMsg.isPending ? "Sending…" : "Send"
						})]
					})
				]
			})] })
		]
	});
}
function ChatIcon() {
	return /* @__PURE__ */ jsx("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "2",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		"aria-hidden": "true",
		children: /* @__PURE__ */ jsx("path", { d: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" })
	});
}
function Row({ label, value }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "pt-row",
		children: [/* @__PURE__ */ jsx("span", {
			className: "pt-row-label",
			children: label
		}), /* @__PURE__ */ jsx("span", {
			className: "pt-row-value",
			children: value || "—"
		})]
	});
}
//#endregion
export { AdminPartnerCaseDetail as default };
