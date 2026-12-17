import { r as getUserAuthToken } from "./api-Hy3yifFV.js";
import { O as useAdmin, f as useConfirm } from "../entry-server.js";
import { A as pollMs, E as internalCaveat, N as setLivePush, O as newRequestId, R as apiMessage, T as folderPath, a as Icon, b as addFiles, c as SignatureStrip, d as ACCEPT_ATTR, f as EMAIL_BASE, h as FOLDERS, m as EmailShellContext, p as EMAIL_RE, s as SecureLinksToggle, t as AttachmentList, z as emailApi } from "./EmailParts-2NS1eXzB.js";
import { r as messageOf } from "./signatureUtils-BTe6TtA6.js";
import { t as useSignatureChoice } from "./useSignatureChoice-DNu91n-g.js";
/* empty css               */
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
//#region src/pages/admin/email/EmailComposer.jsx
function EmailComposer({ mailboxes, tracking, defaultMailboxId, adminName, onClose, onSent }) {
	const confirm = useConfirm();
	const [from, setFrom] = useState(defaultMailboxId || mailboxes[0]?.id || "");
	const [secure, setSecure] = useState(false);
	const [to, setTo] = useState("");
	const [cc, setCc] = useState("");
	const [subject, setSubject] = useState("");
	const [body, setBody] = useState("");
	const bodyRef = useRef(null);
	const signature = useSignatureChoice();
	const [files, setFiles] = useState([]);
	const [full, setFull] = useState(false);
	const [error, setError] = useState("");
	const requestId = useRef(newRequestId());
	const toRef = useRef(null);
	useEffect(() => {
		toRef.current?.focus();
	}, []);
	const dirty = Boolean(to || cc || subject || messageOf(body) || files.length);
	const askDiscard = () => confirm({
		title: "Discard message",
		message: "Discard this message?",
		confirmText: "Discard",
		tone: "danger"
	});
	const close = async () => {
		if (dirty && !await askDiscard()) return;
		onClose();
	};
	useEffect(() => {
		const onKey = (e) => {
			if (e.key !== "Escape") return;
			if (full) setFull(false);
			else if (!dirty) onClose();
			else askDiscard().then((ok) => ok && onClose());
		};
		document.addEventListener("keydown", onKey);
		return () => document.removeEventListener("keydown", onKey);
	}, [
		full,
		dirty,
		onClose
	]);
	const send = useMutation({
		mutationFn: () => {
			const fd = new FormData();
			fd.append("from", from);
			fd.append("to", to.trim());
			fd.append("cc", cc.trim());
			fd.append("subject", subject.trim());
			fd.append("body", body.trim());
			if (signature.use) fd.append("signature", "1");
			fd.append("clientRequestId", requestId.current);
			if (tracking?.secureLinks && secure && files.length) fd.append("secureLinks", "1");
			files.forEach((f) => fd.append("files", f));
			return emailApi.send(fd);
		},
		onSuccess: (res) => onSent(res.message),
		onError: (err) => setError(apiMessage(err))
	});
	const submit = (e) => {
		e.preventDefault();
		if (send.isPending) return;
		const recipients = to.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
		if (!recipients.length || !recipients.every((r) => EMAIL_RE.test(r))) return setError("Enter a valid email address.");
		if (cc.trim() && !cc.split(/[,;]/).map((s) => s.trim()).filter(Boolean).every((r) => EMAIL_RE.test(r))) return setError("One of the Cc addresses is not valid.");
		if (!subject.trim() || !messageOf(body)) return setError("Subject and message are both required.");
		setError("");
		send.mutate();
	};
	const onFiles = (e) => {
		const result = addFiles(files, Array.from(e.target.files));
		setFiles(result.files);
		setError(result.error);
		e.target.value = "";
	};
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [full && /* @__PURE__ */ jsx("div", {
		className: "em-c-scrim",
		onClick: () => setFull(false)
	}), /* @__PURE__ */ jsxs("div", {
		className: `em-compose${full ? " full" : ""}`,
		role: "dialog",
		"aria-labelledby": "em-c-title",
		"data-lenis-prevent": true,
		children: [/* @__PURE__ */ jsxs("div", {
			className: "em-c-head",
			children: [/* @__PURE__ */ jsx("span", {
				id: "em-c-title",
				children: "New Message"
			}), /* @__PURE__ */ jsxs("span", {
				className: "em-c-btns",
				children: [/* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: () => setFull(!full),
					"aria-label": full ? "Exit full view" : "Full view",
					title: full ? "Exit full view" : "Full view",
					children: /* @__PURE__ */ jsx(Icon, {
						name: "expand",
						size: 16
					})
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: close,
					"aria-label": "Close",
					title: "Close",
					children: "×"
				})]
			})]
		}), /* @__PURE__ */ jsxs("form", {
			onSubmit: submit,
			noValidate: true,
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "em-c-row",
					children: [/* @__PURE__ */ jsx("label", {
						htmlFor: "em-c-from",
						children: "From"
					}), /* @__PURE__ */ jsx("select", {
						id: "em-c-from",
						value: from,
						onChange: (e) => setFrom(e.target.value),
						children: mailboxes.map((m) => /* @__PURE__ */ jsxs("option", {
							value: m.id,
							children: [
								m.displayName,
								" — ",
								m.address
							]
						}, m.id))
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "em-c-row",
					children: [/* @__PURE__ */ jsx("label", {
						htmlFor: "em-c-to",
						children: "To"
					}), /* @__PURE__ */ jsx("input", {
						id: "em-c-to",
						ref: toRef,
						type: "text",
						inputMode: "email",
						placeholder: "client@example.com",
						value: to,
						onChange: (e) => setTo(e.target.value)
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "em-c-row",
					children: [/* @__PURE__ */ jsx("label", {
						htmlFor: "em-c-cc",
						children: "Cc"
					}), /* @__PURE__ */ jsx("input", {
						id: "em-c-cc",
						type: "text",
						inputMode: "email",
						value: cc,
						onChange: (e) => setCc(e.target.value)
					})]
				}),
				/* @__PURE__ */ jsx("div", {
					className: "em-c-row",
					children: /* @__PURE__ */ jsx("input", {
						type: "text",
						placeholder: "Subject",
						"aria-label": "Subject",
						value: subject,
						onChange: (e) => setSubject(e.target.value)
					})
				}),
				/* @__PURE__ */ jsx("textarea", {
					ref: bodyRef,
					"aria-label": "Message",
					value: body,
					onChange: (e) => setBody(e.target.value)
				}),
				/* @__PURE__ */ jsx(SignatureStrip, { field: signature }),
				/* @__PURE__ */ jsxs("div", {
					className: "em-c-foot",
					children: [
						/* @__PURE__ */ jsx(AttachmentList, {
							items: files,
							onRemove: (i) => setFiles(files.filter((_, idx) => idx !== i))
						}),
						/* @__PURE__ */ jsx("button", {
							type: "submit",
							className: "em-btn em-btn-primary",
							disabled: send.isPending || !mailboxes.length,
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
								"aria-label": "Attach files"
							}), /* @__PURE__ */ jsx(Icon, { name: "clip" })]
						}),
						/* @__PURE__ */ jsxs("span", {
							className: "em-hint",
							children: ["Sent by ", /* @__PURE__ */ jsx("b", { children: adminName })]
						}),
						tracking?.available && internalCaveat(`${to},${cc}`.split(/[,;\s]+/), tracking) ? /* @__PURE__ */ jsx("small", {
							className: "em-trkwarn",
							children: internalCaveat(`${to},${cc}`.split(/[,;\s]+/), tracking)
						}) : null,
						tracking?.secureLinks && files.length > 0 && /* @__PURE__ */ jsx(SecureLinksToggle, {
							checked: secure,
							onChange: setSecure,
							days: tracking.secureLinkDays
						}),
						error && /* @__PURE__ */ jsx("div", {
							className: "em-errtext",
							role: "alert",
							children: error
						})
					]
				})
			]
		})]
	})] });
}
//#endregion
//#region src/pages/admin/email/useEmailLive.js
var LIST_REFRESH_DELAY_MS = 400;
var parseTransports = (value) => {
	const list = String(value || "").split(",").map((t) => t.trim()).filter(Boolean);
	return list.length ? list : ["polling", "websocket"];
};
var adminToken = () => getUserAuthToken("admin") || getUserAuthToken("superadmin") || "";
function useEmailLive(queryClient) {
	useEffect(() => {
		const url = window.location.origin;
		const socket = io(url, {
			path: "/socket.io/",
			transports: parseTransports(void 0),
			withCredentials: true,
			reconnection: true,
			reconnectionDelayMax: 3e4,
			auth: (cb) => cb({ token: adminToken() })
		});
		let timer = null;
		const refresh = () => {
			clearTimeout(timer);
			timer = setTimeout(() => {
				queryClient.invalidateQueries({ queryKey: ["email", "mailboxes"] });
				queryClient.invalidateQueries({ queryKey: ["email", "list"] });
			}, LIST_REFRESH_DELAY_MS);
		};
		socket.on("connect", () => socket.emit("email-watch", { token: adminToken() }));
		socket.on("email-watching", () => {
			setLivePush(true);
			refresh();
		});
		socket.on("email-watch-denied", () => setLivePush(false));
		socket.on("disconnect", () => setLivePush(false));
		socket.on("connect_error", () => setLivePush(false));
		socket.on("email-changed", refresh);
		return () => {
			clearTimeout(timer);
			setLivePush(false);
			socket.off();
			socket.disconnect();
		};
	}, [queryClient]);
}
//#endregion
//#region src/pages/admin/email/EmailLayout.jsx
function parseLocation(pathname, search, state) {
	const parts = pathname.replace(EMAIL_BASE, "").replace(/^\/+/, "").split("/").filter(Boolean);
	const mbParam = new URLSearchParams(search).get("mb") || "";
	if (parts[0] === "box") return {
		kind: "list",
		mbParam: mbParam || parts[1],
		folder: parts[2]
	};
	if (parts[0] === "mail") {
		const from = String(state?.from || "").replace(EMAIL_BASE, "").split("?")[0].split("/").filter(Boolean);
		return {
			kind: "mail",
			mbParam,
			folder: from[0] === "box" ? from[2] : from[0]
		};
	}
	return {
		kind: "list",
		mbParam,
		folder: parts[0]
	};
}
function EmailLayout() {
	const { admin } = useAdmin();
	const navigate = useNavigate();
	const location = useLocation();
	const qc = useQueryClient();
	useEmailLive(qc);
	const [compose, setCompose] = useState(null);
	const [toast, setToast] = useState("");
	const toastTimer = useRef(null);
	const searchTimer = useRef(null);
	const [search, setSearch] = useState(() => new URLSearchParams(location.search).get("q") || "");
	const mailboxesQ = useQuery({
		queryKey: ["email", "mailboxes"],
		queryFn: emailApi.mailboxes,
		refetchInterval: pollMs,
		staleTime: 0,
		refetchOnWindowFocus: true
	});
	const mailboxes = useMemo(() => mailboxesQ.data?.mailboxes || [], [mailboxesQ.data]);
	const counts = mailboxesQ.data?.counts || {
		received: 0,
		spam: 0
	};
	const trackingData = mailboxesQ.data?.tracking;
	const tracking = useMemo(() => trackingData || { available: false }, [trackingData]);
	const showToast = useCallback((message) => {
		setToast(message);
		clearTimeout(toastTimer.current);
		toastTimer.current = setTimeout(() => setToast(""), 3500);
	}, []);
	const resetSearch = useCallback(() => {
		clearTimeout(searchTimer.current);
		setSearch("");
	}, []);
	const refreshCounts = useCallback(() => qc.invalidateQueries({ queryKey: ["email", "mailboxes"] }), [qc]);
	const here = parseLocation(location.pathname, location.search, location.state);
	const mailboxesReady = mailboxesQ.isSuccess;
	const selectedMailboxId = !mailboxesReady ? "" : here.mbParam === "all" ? "" : mailboxes.find((m) => m.id === here.mbParam)?.id || mailboxes[0]?.id || "";
	const mbValue = selectedMailboxId || (mailboxes.length ? "all" : "");
	const selectedMailbox = mailboxes.find((m) => m.id === selectedMailboxId) || null;
	const spamCount = selectedMailbox ? selectedMailbox.spam || 0 : counts.spam;
	const receivedCount = selectedMailbox ? selectedMailbox.unread : counts.received;
	const onSearch = (value) => {
		setSearch(value);
		clearTimeout(searchTimer.current);
		searchTimer.current = setTimeout(() => {
			const onList = here.kind === "list";
			const base = onList ? location.pathname : folderPath("inbox");
			const params = new URLSearchParams(location.search);
			if (!onList) {
				for (const k of [...params.keys()]) if (k !== "mb") params.delete(k);
			}
			params.delete("page");
			if (value.trim()) params.set("q", value.trim());
			else params.delete("q");
			const qs = params.toString();
			navigate(`${base}${qs ? `?${qs}` : ""}`, { replace: true });
		}, 300);
	};
	const chooseMailbox = (id) => {
		clearTimeout(searchTimer.current);
		const params = new URLSearchParams();
		params.set("mb", id);
		if (search.trim()) params.set("q", search.trim());
		navigate(`${EMAIL_BASE}/${FOLDERS.some((f) => f.id === here.folder) ? here.folder : "inbox"}?${params.toString()}`);
	};
	const shell = useMemo(() => ({
		admin,
		mailboxes,
		mailboxesReady,
		selectedMailboxId,
		mbValue,
		tracking,
		showToast,
		refreshCounts,
		clearSearchText: resetSearch,
		openCompose: () => setCompose({
			key: Date.now(),
			mailboxId: selectedMailboxId
		})
	}), [
		admin,
		mailboxes,
		mailboxesReady,
		selectedMailboxId,
		mbValue,
		tracking,
		showToast,
		refreshCounts,
		resetSearch
	]);
	const folderCounts = {
		inbox: receivedCount,
		spam: spamCount
	};
	const switcher = [...mailboxes.map((m) => ({
		id: m.id,
		label: m.displayName,
		title: m.address,
		color: m.color,
		unread: m.unread
	})), {
		id: "all",
		label: "All",
		title: "All mail IDs",
		unread: counts.received
	}];
	return /* @__PURE__ */ jsx(EmailShellContext.Provider, {
		value: shell,
		children: /* @__PURE__ */ jsxs("div", {
			className: "em-root",
			children: [
				/* @__PURE__ */ jsxs("div", {
					className: "em-srow",
					children: [/* @__PURE__ */ jsxs("label", {
						className: "em-search",
						children: [/* @__PURE__ */ jsx(Icon, { name: "search" }), /* @__PURE__ */ jsx("input", {
							type: "search",
							placeholder: "Search mail",
							"aria-label": "Search mail",
							value: search,
							onChange: (e) => onSearch(e.target.value)
						})]
					}), mailboxes.length > 0 && /* @__PURE__ */ jsxs("div", {
						className: "em-mbsw",
						children: [/* @__PURE__ */ jsx("span", {
							className: "em-mbsw-lab",
							children: "Mail ID"
						}), /* @__PURE__ */ jsx("div", {
							className: "em-seg",
							role: "group",
							"aria-label": "Choose mail ID",
							children: switcher.map((o) => /* @__PURE__ */ jsxs("button", {
								type: "button",
								title: o.title,
								"aria-pressed": mbValue === o.id,
								className: mbValue === o.id ? "on" : "",
								onClick: () => chooseMailbox(o.id),
								children: [
									o.color && /* @__PURE__ */ jsx("span", {
										className: "em-dot",
										style: { background: o.color }
									}),
									o.label,
									o.unread > 0 && /* @__PURE__ */ jsx("span", {
										className: "em-seg-n",
										children: o.unread
									})
								]
							}, o.id))
						})]
					})]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "em-shell",
					children: [/* @__PURE__ */ jsxs("nav", {
						className: "em-rail",
						"aria-label": "Mail folders",
						children: [
							/* @__PURE__ */ jsxs("button", {
								className: "em-compose-btn",
								onClick: () => shell.openCompose(),
								disabled: !mailboxes.length,
								children: [/* @__PURE__ */ jsx(Icon, { name: "compose" }), "Compose"]
							}),
							/* @__PURE__ */ jsx("div", {
								className: "em-nav",
								children: FOLDERS.map((f) => /* @__PURE__ */ jsxs(NavLink, {
									to: folderPath(f.id, here.mbParam),
									onClick: resetSearch,
									className: `em-nav-item${here.folder === f.id ? " on" : ""}`,
									children: [
										/* @__PURE__ */ jsx(Icon, { name: f.id }),
										/* @__PURE__ */ jsx("span", {
											className: "em-lbl",
											children: f.label
										}),
										/* @__PURE__ */ jsx("span", {
											className: `em-count${f.id === "spam" ? " dim" : ""}`,
											children: folderCounts[f.id] || ""
										})
									]
								}, f.id))
							}),
							mailboxesQ.isSuccess && !mailboxes.length && /* @__PURE__ */ jsx("div", {
								className: "em-sub em-rail-note",
								children: "No mail IDs are set up yet."
							}),
							/* @__PURE__ */ jsxs(Link, {
								to: `${EMAIL_BASE}/settings/my-signature`,
								className: "em-manage",
								children: [/* @__PURE__ */ jsx(Icon, {
									name: "compose",
									size: 16
								}), "My signature"]
							}),
							admin?.role === "superadmin" && /* @__PURE__ */ jsxs(Link, {
								to: `/admin-dashboard/email/settings/mail-ids`,
								className: "em-manage",
								children: [/* @__PURE__ */ jsx(Icon, {
									name: "mailbox",
									size: 16
								}), "Manage Mail IDs"]
							})
						]
					}), /* @__PURE__ */ jsx("section", {
						className: "em-pane",
						"aria-live": "polite",
						children: /* @__PURE__ */ jsx(Outlet, {})
					})]
				}),
				createPortal(/* @__PURE__ */ jsxs("div", {
					className: "em-root",
					children: [compose && /* @__PURE__ */ jsx(EmailComposer, {
						mailboxes,
						tracking,
						defaultMailboxId: compose.mailboxId,
						adminName: admin.name,
						onClose: () => setCompose(null),
						onSent: (message) => {
							setCompose(null);
							showToast(`Sent from ${message.mailbox.address} · by ${admin.name}`);
							qc.invalidateQueries({ queryKey: ["email"] });
							navigate(folderPath("sent", message.mailbox?.id || here.mbParam));
						}
					}, compose.key), toast && /* @__PURE__ */ jsx("div", {
						className: "em-toast",
						role: "status",
						children: toast
					})]
				}), document.body)
			]
		})
	});
}
//#endregion
export { EmailLayout as default };
