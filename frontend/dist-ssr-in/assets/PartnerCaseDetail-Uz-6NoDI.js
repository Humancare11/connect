import { t as useModalA11y } from "./useModalA11y-Cd-5sCeX.js";
import { a as formatMoney, i as URGENCY_META, n as STATUS_META, o as statusLabel, r as STATUS_PIPELINE, t as SERVICE_META } from "./caseConstants-CMMUjPRm.js";
import { t as partnerApi } from "./partnerApi-CIR3V1h9.js";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
//#region src/pages/partner/PartnerCaseDetail.jsx
var HIDDEN_SYSTEM_MESSAGES = new Set([
	"Case submitted.",
	"Status updated to \"assigned\".",
	"Status updated to \"in-progress\".",
	"Status updated to \"completed\".",
	"Status updated to \"invoiced\"."
]);
var chatMessages = (messages) => (messages || []).filter((m) => !(m.authorRole === "system" && HIDDEN_SYSTEM_MESSAGES.has(m.body)));
function PartnerCaseDetail() {
	const { id } = useParams();
	const navigate = useNavigate();
	const queryClient = useQueryClient();
	const [message, setMessage] = useState("");
	const [actionError, setActionError] = useState("");
	const [linkCopied, setLinkCopied] = useState(false);
	const [chatOpen, setChatOpen] = useState(false);
	const chatDrawerRef = useRef(null);
	useModalA11y(chatDrawerRef, chatOpen, () => setChatOpen(false));
	const chatEndRef = useRef(null);
	const caseQ = useQuery({
		queryKey: [
			"partner",
			"case",
			id
		],
		queryFn: () => partnerApi.getCase(id),
		refetchInterval: 2e4,
		retry: false
	});
	const messageCount = chatMessages(caseQ.data?.messages).length;
	useEffect(() => {
		if (!chatOpen) return;
		chatEndRef.current?.scrollIntoView({ block: "nearest" });
	}, [messageCount, chatOpen]);
	const invalidate = () => {
		queryClient.invalidateQueries({ queryKey: [
			"partner",
			"case",
			id
		] });
		queryClient.invalidateQueries({ queryKey: ["partner", "cases"] });
		queryClient.invalidateQueries({ queryKey: ["partner", "dashboard"] });
	};
	const sendMsg = useMutation({
		mutationFn: () => partnerApi.addMessage(id, message),
		onSuccess: () => {
			setMessage("");
			invalidate();
		},
		onError: (err) => setActionError(err.response?.data?.msg || "Could not send message.")
	});
	const cancel = useMutation({
		mutationFn: () => partnerApi.cancelCase(id),
		onSuccess: invalidate,
		onError: (err) => setActionError(err.response?.data?.msg || "Could not cancel the case.")
	});
	if (caseQ.isLoading) return /* @__PURE__ */ jsx("div", {
		className: "pt-page pt-empty",
		style: { maxWidth: "100%" },
		children: "Loading case…"
	});
	if (caseQ.isError) return /* @__PURE__ */ jsxs("div", {
		className: "pt-page pt-empty",
		style: { maxWidth: "100%" },
		children: [
			"Case not found.",
			" ",
			/* @__PURE__ */ jsx(Link, {
				to: "/partner-dashboard/cases",
				style: { color: "#0369a1" },
				children: "Back to All Cases"
			})
		]
	});
	const c = caseQ.data;
	const copyConsultationLink = async () => {
		const link = c?.videoLink;
		if (!link) return;
		setActionError("");
		try {
			if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(link);
			else {
				const ta = document.createElement("textarea");
				ta.value = link;
				ta.style.position = "fixed";
				ta.style.opacity = "0";
				document.body.appendChild(ta);
				ta.select();
				document.execCommand("copy");
				document.body.removeChild(ta);
			}
			setLinkCopied(true);
			setTimeout(() => setLinkCopied(false), 2e3);
		} catch {
			setActionError("Could not copy the link. Please copy it from the address bar after opening it.");
		}
	};
	const activeIdx = STATUS_PIPELINE.indexOf(c.status);
	const sm = STATUS_META[c.status] || {
		bg: "#e2e8f0",
		text: "#334155"
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "pt-page",
		style: { maxWidth: "100%" },
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "pt-page-head",
				children: [/* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsx("button", {
						className: "pt-btn pt-btn-ghost",
						style: { marginBottom: 10 },
						onClick: () => navigate("/partner-dashboard/cases"),
						children: "← All Cases"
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
							SERVICE_META[c.serviceType]?.label || c.serviceType,
							" ·",
							" ",
							/* @__PURE__ */ jsx("span", {
								style: { color: URGENCY_META[c.urgency]?.color },
								children: URGENCY_META[c.urgency]?.label || c.urgency
							})
						]
					})
				] }), c.status === "submitted" && /* @__PURE__ */ jsx("button", {
					className: "pt-btn pt-btn-danger",
					disabled: cancel.isPending,
					onClick: () => cancel.mutate(),
					children: cancel.isPending ? "Cancelling…" : "Cancel case"
				})]
			}),
			actionError && /* @__PURE__ */ jsx("div", {
				className: "pt-error",
				children: actionError
			}),
			c.status !== "cancelled" && /* @__PURE__ */ jsx("div", {
				className: "pt-card",
				children: /* @__PURE__ */ jsx("div", {
					className: "pt-pipeline",
					children: STATUS_PIPELINE.map((st, i) => {
						const on = i <= activeIdx;
						return /* @__PURE__ */ jsxs("div", {
							style: {
								display: "flex",
								alignItems: "center",
								flex: i < STATUS_PIPELINE.length - 1 ? 1 : "0 0 auto"
							},
							children: [/* @__PURE__ */ jsxs("div", {
								className: "pt-pipe-node",
								children: [/* @__PURE__ */ jsx("div", {
									className: `pt-pipe-circle${on ? " on" : ""}`,
									children: on ? "✓" : i + 1
								}), /* @__PURE__ */ jsx("span", {
									className: on ? "on" : "",
									children: statusLabel(st)
								})]
							}), i < STATUS_PIPELINE.length - 1 && /* @__PURE__ */ jsx("div", { style: {
								flex: 1,
								height: 2,
								margin: "0 4px 18px",
								background: i < activeIdx ? "#0ea5e9" : "#e2e8f0"
							} })]
						}, st);
					})
				})
			}),
			/* @__PURE__ */ jsx("div", {
				style: {
					display: "grid",
					gridTemplateColumns: "1fr",
					gap: 16
				},
				className: "pt-detail-cols",
				children: /* @__PURE__ */ jsxs("div", { children: [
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
								label: "Date of birth",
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
								label: "Policy / insurance ID",
								value: c.patient.policyId
							}),
							/* @__PURE__ */ jsxs("div", {
								style: {
									marginTop: 10,
									padding: "8px 10px",
									background: "#f8fafc",
									borderRadius: 8,
									borderLeft: "2px solid #0ea5e9"
								},
								children: [/* @__PURE__ */ jsx("div", {
									style: {
										fontSize: 11,
										color: "#64748b"
									},
									children: "Chief complaint"
								}), /* @__PURE__ */ jsx("div", {
									style: { fontSize: 13 },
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
								label: "State / Province",
								value: c.location?.state
							}),
							c.location?.postalCode && /* @__PURE__ */ jsx(Row, {
								label: "Pincode / ZIP code",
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
					c.assignedDoctorName && /* @__PURE__ */ jsxs("div", {
						className: "pt-card",
						children: [
							/* @__PURE__ */ jsx("p", {
								className: "pt-card-title",
								children: "Assigned physician"
							}),
							/* @__PURE__ */ jsx("div", {
								style: {
									fontSize: 14,
									fontWeight: 600
								},
								children: c.assignedDoctorName
							}),
							c.serviceType === "teleconsultation" && c.videoLink && /* @__PURE__ */ jsxs("div", {
								style: { marginTop: 10 },
								children: [/* @__PURE__ */ jsx("button", {
									type: "button",
									className: "pt-btn",
									onClick: copyConsultationLink,
									children: linkCopied ? "Link copied ✓" : "Copy consultation link"
								}), /* @__PURE__ */ jsx("p", {
									style: {
										fontSize: 11,
										color: "#94a3b8",
										margin: "8px 0 0"
									},
									children: "Share this link with the patient to join the video consultation."
								})]
							})
						]
					}),
					typeof c.amountCents === "number" && /* @__PURE__ */ jsxs("div", {
						className: "pt-card",
						children: [
							/* @__PURE__ */ jsx("p", {
								className: "pt-card-title",
								children: "Billing"
							}),
							/* @__PURE__ */ jsx(Row, {
								label: "Amount",
								value: formatMoney(c.amountCents, c.currency)
							}),
							/* @__PURE__ */ jsx(Row, {
								label: "Status",
								value: c.status === "invoiced" ? "Invoiced" : "Pending invoice"
							})
						]
					})
				] })
			}),
			!chatOpen && /* @__PURE__ */ jsxs("button", {
				type: "button",
				className: "pt-chat-fab",
				onClick: () => setChatOpen(true),
				"aria-label": "Open case messages",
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
							children: "Case messages"
						}), /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "pt-chat-drawer__close",
							onClick: () => setChatOpen(false),
							"aria-label": "Close case messages",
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
							}), "No messages yet. Send a message to reach the Humancare team about this case."]
						}) : chatMessages(c.messages).map((m) => /* @__PURE__ */ jsxs("div", {
							className: `pt-msg${m.authorRole === "partner" ? " mine" : ""}${m.authorRole === "system" ? " system" : ""}`,
							children: [m.authorRole !== "system" && /* @__PURE__ */ jsxs("div", {
								className: "pt-msg-meta",
								children: [/* @__PURE__ */ jsx("span", {
									className: "pt-msg-author",
									children: m.authorName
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
					c.status !== "cancelled" && /* @__PURE__ */ jsxs("form", {
						className: "pt-chat-form",
						onSubmit: (e) => {
							e.preventDefault();
							if (message.trim()) sendMsg.mutate();
						},
						children: [/* @__PURE__ */ jsx("input", {
							placeholder: "Type a message…",
							value: message,
							onChange: (e) => setMessage(e.target.value)
						}), /* @__PURE__ */ jsx("button", {
							type: "submit",
							className: "pt-btn",
							disabled: sendMsg.isPending || !message.trim(),
							children: sendMsg.isPending ? "Sending…" : "Send"
						})]
					})
				]
			})] }),
			linkCopied && /* @__PURE__ */ jsx("div", {
				className: "pt-toast",
				role: "status",
				children: "Consultation link copied to clipboard"
			})
		]
	});
}
function Row({ label, value }) {
	return /* @__PURE__ */ jsxs("div", {
		style: {
			display: "flex",
			justifyContent: "space-between",
			gap: 12,
			padding: "4px 0",
			fontSize: 13
		},
		children: [/* @__PURE__ */ jsx("span", {
			style: { color: "#64748b" },
			children: label
		}), /* @__PURE__ */ jsx("span", {
			style: {
				fontWeight: 500,
				textAlign: "right"
			},
			children: value || "—"
		})]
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
//#endregion
export { PartnerCaseDetail as default };
