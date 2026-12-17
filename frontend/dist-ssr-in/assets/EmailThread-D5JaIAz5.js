import { C as fmtFull, E as internalCaveat, F as useEmailShell, I as SentSignatureImage, M as roleLabel, O as newRequestId, P as trackingInfo, R as apiMessage, a as Icon, b as addFiles, c as SignatureStrip, d as ACCEPT_ATTR, h as FOLDERS, i as GmailMark, k as personLabel, n as Avatar, o as MailboxChip, s as SecureLinksToggle, t as AttachmentList, u as TrackingNote, w as fmtTime, z as emailApi } from "./EmailParts-2NS1eXzB.js";
import { r as messageOf } from "./signatureUtils-BTe6TtA6.js";
import { t as useSignatureChoice } from "./useSignatureChoice-DNu91n-g.js";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
//#region src/pages/admin/email/EmailThread.jsx
function MessageText({ m }) {
	const si = m.signatureImage;
	const text = /* @__PURE__ */ jsx("div", {
		className: "em-msg-body",
		children: m.text || "(no text)"
	});
	if (!si) return text;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [text, /* @__PURE__ */ jsx("div", {
		className: "sg-sent",
		children: /* @__PURE__ */ jsx(SentSignatureImage, {
			messageId: m.id,
			image: si
		})
	})] });
}
function MessageBlock({ m, onDownload, showTracking }) {
	const outbound = m.direction === "out";
	const senderName = m.sentBy?.name || "Gmail";
	const name = outbound ? `${senderName} (via ${m.mailbox?.displayName || "company ID"})` : personLabel(m.from);
	const addr = outbound ? m.mailbox?.address : m.from.address;
	const to = [...m.to.map((a) => a.address), ...m.cc.length ? [`cc: ${m.cc.map((a) => a.address).join(", ")}`] : []].join(", ");
	return /* @__PURE__ */ jsxs("div", {
		className: "em-msg",
		children: [outbound ? m.sentBy ? /* @__PURE__ */ jsx(Avatar, {
			name: senderName,
			colorKey: m.sentBy.id,
			large: true
		}) : /* @__PURE__ */ jsx(GmailMark, { large: true }) : /* @__PURE__ */ jsx(Avatar, {
			name: personLabel(m.from),
			external: true,
			large: true
		}), /* @__PURE__ */ jsxs("div", {
			style: { minWidth: 0 },
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "em-msg-top",
					children: [/* @__PURE__ */ jsxs("div", { children: [
						/* @__PURE__ */ jsx("b", { children: name }),
						" ",
						/* @__PURE__ */ jsxs("span", {
							className: "em-addr",
							children: [
								"<",
								addr,
								">"
							]
						}),
						/* @__PURE__ */ jsxs("span", {
							className: "em-to",
							children: ["to ", to]
						})
					] }), /* @__PURE__ */ jsx("span", {
						className: "em-time",
						children: fmtFull(m.messageDate)
					})]
				}),
				/* @__PURE__ */ jsx(MessageText, { m }),
				/* @__PURE__ */ jsx(AttachmentList, {
					items: m.attachments.filter((a) => !a.isInline),
					onOpen: onDownload
				}),
				outbound && showTracking && /* @__PURE__ */ jsx(TrackingNote, { tracking: m.tracking })
			]
		})]
	});
}
function InfoBox({ icon, label, children }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "em-ibox",
		children: [/* @__PURE__ */ jsx("span", {
			className: "em-ibox-ic",
			children: icon
		}), /* @__PURE__ */ jsxs("div", {
			className: "em-ibox-main",
			children: [/* @__PURE__ */ jsx("div", {
				className: "em-ibox-k",
				children: label
			}), children]
		})]
	});
}
function InfoBoxes({ m, views }) {
	const outbound = m.direction === "out";
	const info = trackingInfo(m.tracking);
	const first = views[0];
	return /* @__PURE__ */ jsxs("div", {
		className: "em-info",
		children: [
			outbound && /* @__PURE__ */ jsxs(InfoBox, {
				icon: m.sentBy ? /* @__PURE__ */ jsx(Avatar, {
					name: m.sentBy.name,
					colorKey: m.sentBy.id
				}) : /* @__PURE__ */ jsx(GmailMark, {}),
				label: "Sent by",
				children: [m.sentBy ? /* @__PURE__ */ jsx("b", { children: m.sentBy.name }) : /* @__PURE__ */ jsx("b", { children: "Gmail website" }), /* @__PURE__ */ jsx("small", { children: m.sentBy ? [roleLabel(m.sentBy.role), fmtFull(m.messageDate)].filter(Boolean).join(" · ") : `Sent from the Gmail website, outside the dashboard · ${fmtFull(m.messageDate)}` })]
			}),
			!outbound && m.repliedAt && /* @__PURE__ */ jsxs(InfoBox, {
				icon: /* @__PURE__ */ jsx(Avatar, { name: m.repliedByName }),
				label: "Replied",
				children: [
					/* @__PURE__ */ jsx("b", { children: m.repliedByName || "Someone" }),
					" replied",
					/* @__PURE__ */ jsx("small", { children: fmtFull(m.repliedAt) })
				]
			}),
			outbound && info && /* @__PURE__ */ jsxs(InfoBox, {
				icon: /* @__PURE__ */ jsx(Icon, {
					name: "open",
					size: 20
				}),
				label: "Read status",
				children: [/* @__PURE__ */ jsx("b", {
					className: info.kind !== "na" && info.kind !== "pending" && info.kind !== "automated" ? "em-ok" : void 0,
					children: info.text
				}), /* @__PURE__ */ jsx("small", { children: info.detail })]
			}),
			!outbound && /* @__PURE__ */ jsxs(InfoBox, {
				icon: /* @__PURE__ */ jsx(Icon, {
					name: "eye",
					size: 20
				}),
				label: "Viewed by",
				children: [first ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
					/* @__PURE__ */ jsx("b", { children: first.admin.name }),
					" first",
					/* @__PURE__ */ jsx("ol", {
						className: "em-views",
						children: views.map((v) => /* @__PURE__ */ jsxs("li", {
							title: v.count > 1 ? `Opened ${v.count} times, last ${fmtFull(v.lastAt)}` : void 0,
							children: [
								/* @__PURE__ */ jsx(Avatar, {
									name: v.admin.name,
									colorKey: v.admin.id
								}),
								/* @__PURE__ */ jsx("span", { children: v.admin.name.split(/\s+/)[0] }),
								/* @__PURE__ */ jsxs("span", {
									className: "em-n",
									children: [fmtTime(v.firstAt), v.count > 1 ? ` · ×${v.count}` : ""]
								})
							]
						}, v.admin.id))
					})
				] }) : !m.readInGmail && /* @__PURE__ */ jsx("small", { children: "Nobody yet" }), m.readInGmail && /* @__PURE__ */ jsxs("small", {
					className: "em-gmailread",
					children: [/* @__PURE__ */ jsx(GmailMark, {
						small: true,
						title: "Read in Gmail"
					}), "Read in Gmail (not by name)"]
				})]
			})
		]
	});
}
function ReplyBox({ message, reply, adminName, tracking, onSent, onCancel }) {
	const [body, setBody] = useState("");
	const bodyRef = useRef(null);
	const signature = useSignatureChoice();
	const [secure, setSecure] = useState(false);
	const [files, setFiles] = useState([]);
	const [error, setError] = useState("");
	const [conflict, setConflict] = useState(null);
	const requestId = useRef(newRequestId());
	const mailbox = message.mailbox;
	const send = useMutation({
		mutationFn: ({ confirm }) => {
			const fd = new FormData();
			fd.append("body", body.trim());
			if (signature.use) fd.append("signature", "1");
			fd.append("clientRequestId", requestId.current);
			if (confirm) fd.append("confirm", "1");
			if (tracking?.secureLinks && secure && files.length) fd.append("secureLinks", "1");
			files.forEach((f) => fd.append("files", f));
			return emailApi.reply(message.id, fd);
		},
		onSuccess: () => onSent(),
		onError: (err) => {
			const data = err.response?.data;
			if (err.response?.status === 409 && data?.code === "ALREADY_REPLIED") {
				setError("");
				setConflict(data);
			} else {
				setConflict(null);
				setError(apiMessage(err));
			}
		}
	});
	const submit = (e, confirm = false) => {
		e?.preventDefault();
		if (send.isPending) return;
		if (!messageOf(body)) {
			setError("The reply is empty.");
			return;
		}
		setError("");
		send.mutate({ confirm });
	};
	const onFiles = (e) => {
		const result = addFiles(files, Array.from(e.target.files));
		setFiles(result.files);
		setError(result.error);
		e.target.value = "";
	};
	return /* @__PURE__ */ jsxs("form", {
		className: "em-replybox",
		onSubmit: submit,
		noValidate: true,
		"data-lenis-prevent": true,
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "em-rb-head",
				children: [
					/* @__PURE__ */ jsx(Icon, { name: "reply" }),
					/* @__PURE__ */ jsxs("span", { children: [
						"Reply to ",
						/* @__PURE__ */ jsx("b", {
							className: "mono",
							children: reply.to.address
						}),
						" from"
					] }),
					/* @__PURE__ */ jsx(MailboxChip, {
						mailbox,
						full: true
					}),
					/* @__PURE__ */ jsxs("span", { children: ["· as ", /* @__PURE__ */ jsx("b", { children: adminName })] })
				]
			}),
			/* @__PURE__ */ jsx("textarea", {
				ref: bodyRef,
				"aria-label": "Reply message",
				placeholder: "Write your reply…",
				value: body,
				onChange: (e) => setBody(e.target.value),
				autoFocus: true
			}),
			/* @__PURE__ */ jsx(SignatureStrip, { field: signature }),
			conflict && /* @__PURE__ */ jsxs("div", {
				className: "em-banner warn",
				role: "alert",
				children: [/* @__PURE__ */ jsxs("span", { children: [
					/* @__PURE__ */ jsx("b", { children: conflict.repliedByName || "Someone" }),
					" already replied to this mail",
					conflict.repliedAt ? ` (${fmtFull(conflict.repliedAt)})` : "",
					". Send your reply anyway?"
				] }), /* @__PURE__ */ jsxs("span", {
					className: "em-banner-actions",
					children: [/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "em-btn em-btn-primary",
						disabled: send.isPending,
						onClick: () => submit(null, true),
						children: "Send anyway"
					}), /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "em-btn em-btn-ghost",
						onClick: () => setConflict(null),
						children: "Cancel"
					})]
				})]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "em-rb-foot",
				children: [
					/* @__PURE__ */ jsx(AttachmentList, {
						items: files,
						onRemove: (i) => setFiles(files.filter((_, idx) => idx !== i))
					}),
					/* @__PURE__ */ jsx("button", {
						type: "submit",
						className: "em-btn em-btn-primary",
						disabled: send.isPending,
						children: send.isPending ? "Sending…" : "Send"
					}),
					/* @__PURE__ */ jsxs("label", {
						className: "em-attach-lbl",
						title: "Attach files",
						children: [/* @__PURE__ */ jsx("input", {
							type: "file",
							multiple: true,
							accept: ACCEPT_ATTR,
							onChange: onFiles,
							"aria-label": "Attach files to reply"
						}), /* @__PURE__ */ jsx(Icon, { name: "clip" })]
					}),
					tracking?.available && internalCaveat([message.from?.address], tracking) ? /* @__PURE__ */ jsx("small", {
						className: "em-trkwarn",
						children: internalCaveat([message.from?.address], tracking)
					}) : null,
					tracking?.secureLinks && files.length > 0 && /* @__PURE__ */ jsx(SecureLinksToggle, {
						checked: secure,
						onChange: setSecure,
						days: tracking.secureLinkDays
					}),
					error && /* @__PURE__ */ jsx("span", {
						className: "em-errtext",
						role: "alert",
						children: error
					}),
					/* @__PURE__ */ jsx("span", { style: { flex: 1 } }),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "em-btn em-btn-ghost",
						onClick: onCancel,
						children: "Discard"
					})
				]
			})
		]
	});
}
function EmailThread() {
	const { messageId } = useParams();
	const navigate = useNavigate();
	const location = useLocation();
	const qc = useQueryClient();
	const { admin, mailboxes, showToast, refreshCounts, tracking } = useEmailShell();
	const [replyOpen, setReplyOpen] = useState(false);
	const [actionError, setActionError] = useState("");
	const backTo = location.state?.from || `/admin-dashboard/email/inbox`;
	const folderId = (backTo.match(/\/(inbox|sent|spam|all)(?:\?|$)/) || [])[1];
	const messageQ = useQuery({
		queryKey: [
			"email",
			"message",
			messageId
		],
		queryFn: () => emailApi.get(messageId),
		staleTime: 0,
		refetchOnWindowFocus: false
	});
	const viewedFor = useRef(null);
	useEffect(() => {
		if (viewedFor.current === messageId) return;
		viewedFor.current = messageId;
		emailApi.recordView(messageId).then(() => {
			qc.invalidateQueries({ queryKey: [
				"email",
				"message",
				messageId
			] });
			qc.invalidateQueries({ queryKey: ["email", "list"] });
			qc.invalidateQueries({ queryKey: ["email", "mailboxes"] });
		}).catch(() => {});
	}, [messageId, qc]);
	const spamMutation = useMutation({
		mutationFn: (toSpam) => toSpam ? emailApi.markSpam(messageId) : emailApi.notSpam(messageId),
		onSuccess: (_res, toSpam) => {
			qc.invalidateQueries({ queryKey: ["email"] });
			if (toSpam) {
				showToast("Mail moved to Spam");
				navigate(backTo);
			} else showToast("Mail moved to Received");
		},
		onError: (err) => setActionError(apiMessage(err))
	});
	const download = async (attachment) => {
		setActionError("");
		try {
			await emailApi.downloadAttachment(attachment);
		} catch (err) {
			const blob = err.response?.data;
			let msg = "Could not download the file.";
			if (blob instanceof Blob) try {
				msg = JSON.parse(await blob.text()).msg || msg;
			} catch {}
			setActionError(msg);
		}
	};
	if (messageQ.isLoading) return /* @__PURE__ */ jsx("div", {
		className: "em-empty",
		children: "Loading…"
	});
	if (messageQ.isError) return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
		className: "em-toolbar",
		children: /* @__PURE__ */ jsx("button", {
			className: "em-icon-btn",
			onClick: () => navigate(backTo),
			"aria-label": "Back to list",
			title: "Back",
			children: /* @__PURE__ */ jsx(Icon, { name: "back" })
		})
	}), /* @__PURE__ */ jsx("div", {
		className: "em-empty em-err",
		children: apiMessage(messageQ.error, "This mail could not be loaded.")
	})] });
	const { message: m, thread, views, reply } = messageQ.data;
	const outbound = m.direction === "out";
	const folderLabel = FOLDERS.find((f) => f.id === folderId)?.label || "Mail";
	const mbParam = new URLSearchParams(location.search).get("mb");
	const mailboxLabel = mbParam === "all" ? "All mail IDs" : mailboxes.find((x) => x.id === mbParam)?.displayName || m.mailbox?.displayName || "";
	const afterReply = () => {
		setReplyOpen(false);
		showToast(`Reply sent from ${m.mailbox.address} · by ${admin.name}`);
		qc.invalidateQueries({ queryKey: ["email"] });
		refreshCounts();
	};
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("div", {
		className: "em-toolbar",
		children: [/* @__PURE__ */ jsx("button", {
			className: "em-icon-btn",
			onClick: () => navigate(backTo),
			"aria-label": "Back to list",
			title: "Back",
			children: /* @__PURE__ */ jsx(Icon, { name: "back" })
		}), /* @__PURE__ */ jsxs("span", {
			className: "em-sub",
			children: [folderLabel, mailboxLabel ? ` · ${mailboxLabel}` : ""]
		})]
	}), /* @__PURE__ */ jsxs("div", {
		className: "em-reader",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "em-read-head",
				children: [/* @__PURE__ */ jsx("h2", { children: m.subject || "(no subject)" }), /* @__PURE__ */ jsxs("div", {
					className: "em-chips",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "em-sub",
							children: outbound ? "Sent from" : "Received on"
						}),
						/* @__PURE__ */ jsx(MailboxChip, {
							mailbox: m.mailbox,
							full: true
						}),
						m.isSpam && /* @__PURE__ */ jsx("span", {
							className: "em-tag em-tag-spam",
							children: "Spam"
						})
					]
				})]
			}),
			m.isSpam && /* @__PURE__ */ jsx("div", {
				className: "em-banner spam",
				children: /* @__PURE__ */ jsxs("span", { children: [
					"Gmail marked this mail as ",
					/* @__PURE__ */ jsx("b", { children: "spam" }),
					". Do not open links. Attachments cannot be downloaded until you mark it as not spam."
				] })
			}),
			outbound && m.status === "failed" && /* @__PURE__ */ jsx("div", {
				className: "em-banner spam",
				children: /* @__PURE__ */ jsxs("span", { children: ["This mail was not delivered", m.failureReason ? `: ${m.failureReason}` : "."] })
			}),
			/* @__PURE__ */ jsx(InfoBoxes, {
				m,
				views
			}),
			actionError && /* @__PURE__ */ jsx("div", {
				className: "em-banner spam",
				role: "alert",
				children: /* @__PURE__ */ jsx("span", { children: actionError })
			}),
			thread.map((t) => /* @__PURE__ */ jsx(MessageBlock, {
				m: t,
				onDownload: download,
				showTracking: t.id !== m.id
			}, t.id)),
			reply.allowed && replyOpen ? /* @__PURE__ */ jsx(ReplyBox, {
				message: m,
				reply,
				adminName: admin.name,
				tracking,
				onSent: afterReply,
				onCancel: () => setReplyOpen(false)
			}) : /* @__PURE__ */ jsxs("div", {
				className: "em-reply-actions",
				children: [reply.allowed && /* @__PURE__ */ jsxs("button", {
					className: "em-btn em-btn-ghost",
					onClick: () => setReplyOpen(true),
					children: [/* @__PURE__ */ jsx(Icon, {
						name: "reply",
						size: 18
					}), "Reply"]
				}), !outbound && /* @__PURE__ */ jsx("button", {
					className: "em-btn em-btn-ghost",
					disabled: spamMutation.isPending,
					onClick: () => spamMutation.mutate(!m.isSpam),
					children: m.isSpam ? "Not spam" : "Mark as spam"
				})]
			})
		]
	})] });
}
//#endregion
export { MessageText, EmailThread as default };
