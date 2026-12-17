import "../entry-server.js";
import { t as FileBubble } from "./FileBubble-CqjJm6aQ.js";
import { t as Icon } from "./lcIcons-BKlSKnV5.js";
import { a as timeOf, i as stamp, r as dayWord, t as DeleteChatsDialog } from "./DeleteChatsDialog-CYbsWh_Q.js";
import { c as duration, d as localTime, l as flag, n as TellMe, t as PatientContextFields, u as initials } from "./PatientContext-BRPA3DOe.js";
import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/livechat/LanguageSwitch.jsx
function LanguageSwitch({ view, onChoose, translating }) {
	return /* @__PURE__ */ jsxs("span", {
		className: "cm-view",
		children: [/* @__PURE__ */ jsxs("span", {
			className: "wk-seg",
			role: "group",
			"aria-label": "Message language",
			children: [/* @__PURE__ */ jsx("button", {
				type: "button",
				"aria-pressed": view === "original",
				onClick: () => onChoose("original"),
				children: "Original"
			}), /* @__PURE__ */ jsx("button", {
				type: "button",
				"aria-pressed": view === "en",
				onClick: () => onChoose("en"),
				children: "English"
			})]
		}), translating && /* @__PURE__ */ jsx("span", {
			className: "wk-small wk-muted",
			children: "Translating…"
		})]
	});
}
//#endregion
//#region src/pages/admin/livechat/Composer.jsx
var EMOJIS = [
	"👋",
	"🙂",
	"😊",
	"🙏",
	"👍",
	"✅",
	"🎉",
	"❤️",
	"😅",
	"🤝",
	"📎",
	"⏳",
	"💳",
	"📅",
	"🩺",
	"💊",
	"📞",
	"✉️",
	"🔄",
	"⭐",
	"👌",
	"😉",
	"🙌"
];
var FILE_TYPES = [
	"application/pdf",
	"image/jpeg",
	"image/png"
];
var FILE_EXTENSIONS = [
	"pdf",
	"jpg",
	"jpeg",
	"png"
];
var MAX_FILE_BYTES = 10 * 1024 * 1024;
var hashAt = (text, caret) => {
	const m = /(^|\s)#([^\s#]*)$/.exec(text.slice(0, caret));
	return m ? {
		filter: m[2].toLowerCase(),
		start: caret - m[2].length - 1
	} : null;
};
var Composer = forwardRef(function Composer({ conversation: c, notesOnly, heldByOther, mine, closed, busy, canned, language, canDetect, onDetect, view, onChooseView, translating, onSend, onNote, onSuggest, onTranslateReply, onAttach, onTyping, onNotice }, ref) {
	const [draft, setDraft] = useState("");
	const [caret, setCaret] = useState(0);
	const [noteMode, setNoteMode] = useState(false);
	const [englishSource, setEnglishSource] = useState("");
	const [suggesting, setSuggesting] = useState(false);
	const [replying, setReplying] = useState(false);
	const [attaching, setAttaching] = useState(false);
	const [detecting, setDetecting] = useState(false);
	const [detectNote, setDetectNote] = useState("");
	const [pop, setPop] = useState("");
	const [active, setActive] = useState(0);
	const inputRef = useRef(null);
	const fileRef = useRef(null);
	const noting = noteMode || notesOnly;
	const replies = useMemo(() => canned?.replies || [], [canned]);
	useImperativeHandle(ref, () => ({ startNote() {
		setNoteMode(true);
		setPop("");
		window.setTimeout(() => inputRef.current?.focus(), 0);
	} }));
	useEffect(() => {
		const el = inputRef.current;
		if (!el) return;
		el.style.height = "auto";
		el.style.height = `${Math.min(el.scrollHeight, 150)}px`;
	}, [draft]);
	useEffect(() => {
		if (!pop) return void 0;
		const close = (event) => {
			if (event.type === "keydown" ? event.key === "Escape" : !event.target.closest?.(".pop, [data-pop]")) setPop("");
		};
		document.addEventListener("mousedown", close);
		document.addEventListener("keydown", close);
		return () => {
			document.removeEventListener("mousedown", close);
			document.removeEventListener("keydown", close);
		};
	}, [pop]);
	const hash = noting || notesOnly ? null : hashAt(draft, caret);
	const shown = useMemo(() => {
		if (!hash) return replies;
		return replies.filter((r) => !hash.filter || `${r.title} ${r.text}`.toLowerCase().includes(hash.filter));
	}, [hash, replies]);
	const hashOpen = Boolean(hash) && replies.length > 0;
	const repliesOpen = hashOpen || pop === "canned";
	const focusAt = (position) => {
		window.setTimeout(() => {
			const el = inputRef.current;
			if (!el) return;
			el.focus();
			el.setSelectionRange(position, position);
			setCaret(position);
		}, 0);
	};
	const insert = (text, { from = caret, to = caret } = {}) => {
		setDraft(draft.slice(0, from) + text + draft.slice(to));
		focusAt(from + text.length);
	};
	const pickReply = (reply) => {
		const text = reply.text.replaceAll("{agentName}", canned.agentName || "Support");
		if (!notesOnly) setNoteMode(false);
		if (hash) insert(text, {
			from: hash.start,
			to: caret
		});
		else if (!draft.trim()) {
			setDraft(text);
			focusAt(text.length);
		} else insert(text);
		setPop("");
		setActive(0);
	};
	const submit = async (event) => {
		event?.preventDefault();
		const text = draft.trim();
		if (!text || busy) return;
		if (noting ? await onNote(text) : await onSend(text, englishSource || void 0)) {
			setDraft("");
			setEnglishSource("");
			setPop("");
		}
	};
	const suggest = async () => {
		setSuggesting(true);
		const text = await onSuggest();
		setSuggesting(false);
		if (text) {
			setNoteMode(false);
			setDraft(text);
			focusAt(text.length);
		}
	};
	const translate = async () => {
		const text = draft.trim();
		if (!text || replying || !language) return;
		setReplying(true);
		onNotice("");
		const res = await onTranslateReply(text);
		setReplying(false);
		if (!res.ok) {
			onNotice(res.status === 429 ? "Too many translations, wait a moment" : "Translation unavailable right now");
			return;
		}
		setEnglishSource(text);
		setDraft(res.text);
		focusAt(res.text.length);
	};
	const DETECT_NOTES = {
		english: "This chat looks English.",
		cap: "AI daily limit reached.",
		failed: "Could not detect. Try again.",
		busy: "Try again in a moment.",
		no_text: "Not enough text yet."
	};
	const detect = async () => {
		if (detecting) return;
		setDetecting(true);
		setDetectNote("");
		const res = await onDetect();
		setDetecting(false);
		if (!res?.language) setDetectNote(DETECT_NOTES[res?.reason] || DETECT_NOTES.failed);
	};
	const attach = async (event) => {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (!file) return;
		const extension = String(file.name).split(".").pop().toLowerCase();
		if (!FILE_EXTENSIONS.includes(extension) || file.type && !FILE_TYPES.includes(file.type)) return onNotice("Only PDF, JPG or PNG files can be sent.");
		if (file.size > MAX_FILE_BYTES) return onNotice("That file is over 10 MB.");
		if (file.size === 0) return onNotice("That file is empty.");
		onNotice("");
		setAttaching(true);
		await onAttach(file);
		setAttaching(false);
	};
	const onKeyDown = (e) => {
		if (hashOpen && shown.length) {
			if (e.key === "ArrowDown" || e.key === "ArrowUp") {
				e.preventDefault();
				setActive((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + shown.length) % shown.length);
				return;
			}
			if ((e.key === "Enter" || e.key === "Tab") && !e.shiftKey) {
				e.preventDefault();
				pickReply(shown[Math.min(active, shown.length - 1)]);
				return;
			}
			if (e.key === "Escape") {
				e.preventDefault();
				setDraft(draft.slice(0, hash.start) + draft.slice(caret));
				return;
			}
		}
		if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
			e.preventDefault();
			submit();
		}
	};
	let placeholder = "Enter message";
	if (noting) placeholder = heldByOther ? `${c.assignee?.name} is handling this chat. Add a note for your team…` : "Write a note for your team…";
	return /* @__PURE__ */ jsx("div", {
		className: "cm",
		children: /* @__PURE__ */ jsx("div", {
			className: "cm-inner",
			children: /* @__PURE__ */ jsxs("form", {
				className: `cm-box${noting ? " is-note" : ""}`,
				onSubmit: submit,
				autoComplete: "off",
				children: [
					!noting && englishSource && /* @__PURE__ */ jsxs("div", {
						className: "cm-src",
						children: [
							/* @__PURE__ */ jsxs("span", { children: ["Your English: ", englishSource] }),
							/* @__PURE__ */ jsx("span", {
								"aria-hidden": "true",
								children: "·"
							}),
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "wk-link",
								onClick: () => {
									setDraft(englishSource);
									setEnglishSource("");
									focusAt(englishSource.length);
								},
								children: "Undo translation"
							})
						]
					}),
					/* @__PURE__ */ jsx("textarea", {
						ref: inputRef,
						className: "cm-text",
						rows: 1,
						maxLength: 2e3,
						value: draft,
						placeholder,
						"aria-label": noting ? "Internal note" : "Reply to the patient",
						"data-lenis-prevent": true,
						onChange: (e) => {
							setDraft(e.target.value);
							setCaret(e.target.selectionStart);
							setActive(0);
							if (!noting && mine && e.target.value) onTyping();
						},
						onSelect: (e) => setCaret(e.target.selectionStart),
						onKeyDown
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "cm-bar",
						children: [
							/* @__PURE__ */ jsxs("button", {
								type: "button",
								className: "cm-mode",
								"data-pop": true,
								onClick: () => setPop(pop === "mode" ? "" : "mode"),
								"aria-expanded": pop === "mode",
								children: [
									noting ? "Note" : "Message",
									" ",
									/* @__PURE__ */ jsx(Icon, {
										name: "chevD",
										size: 16
									})
								]
							}),
							/* @__PURE__ */ jsx("span", {
								className: "cm-sep",
								"aria-hidden": "true"
							}),
							language && /* @__PURE__ */ jsxs(Fragment$1, { children: [
								/* @__PURE__ */ jsx(LanguageSwitch, {
									view,
									onChoose: onChooseView,
									translating
								}),
								!noting && !closed && /* @__PURE__ */ jsxs("button", {
									type: "button",
									className: "cm-ic cm-tr",
									disabled: replying || busy || !draft.trim() || Boolean(englishSource),
									title: "Type in English, translate, check, then send",
									onClick: translate,
									children: [/* @__PURE__ */ jsx(Icon, { name: "translate" }), /* @__PURE__ */ jsx("span", { children: replying ? "Translating…" : `To ${language.name}` })]
								}),
								/* @__PURE__ */ jsx("span", {
									className: "cm-sep",
									"aria-hidden": "true"
								})
							] }),
							!language && canDetect && onDetect && !closed && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("span", {
								className: "cm-nolang",
								role: "status",
								children: [/* @__PURE__ */ jsx("span", { children: detectNote || "Language not detected" }), /* @__PURE__ */ jsx("button", {
									type: "button",
									className: "wk-link",
									disabled: detecting,
									onClick: detect,
									children: detecting ? "Detecting…" : "Detect language"
								})]
							}), /* @__PURE__ */ jsx("span", {
								className: "cm-sep",
								"aria-hidden": "true"
							})] }),
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "cm-ic",
								"data-pop": true,
								disabled: notesOnly,
								"aria-expanded": repliesOpen,
								title: "Saved replies (type # in the box)",
								"aria-label": "Saved replies",
								onClick: () => setPop(pop === "canned" ? "" : "canned"),
								children: /* @__PURE__ */ jsx(Icon, { name: "hash" })
							}),
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: `cm-ic is-ai${suggesting ? " spin" : ""}`,
								onClick: suggest,
								disabled: suggesting || busy || closed,
								title: "Suggest a reply with AI",
								"aria-label": "Suggest a reply with AI",
								children: /* @__PURE__ */ jsx(Icon, { name: "wand" })
							}),
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "cm-ic",
								"data-pop": true,
								onClick: () => setPop(pop === "emoji" ? "" : "emoji"),
								"aria-expanded": pop === "emoji",
								title: "Emoji",
								"aria-label": "Emoji",
								children: /* @__PURE__ */ jsx(Icon, { name: "smile" })
							}),
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: `cm-ic${attaching ? " spin" : ""}`,
								disabled: notesOnly || busy || attaching,
								onClick: () => fileRef.current?.click(),
								title: "Attach a file (PDF, JPG or PNG, up to 10 MB)",
								"aria-label": "Attach a file",
								children: /* @__PURE__ */ jsx(Icon, { name: "plus" })
							}),
							/* @__PURE__ */ jsx("input", {
								ref: fileRef,
								type: "file",
								hidden: true,
								accept: ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png",
								onChange: attach
							}),
							/* @__PURE__ */ jsx("span", {
								className: "cm-hint",
								children: "Enter to send ·"
							}),
							/* @__PURE__ */ jsx("button", {
								type: "submit",
								className: "cm-send",
								disabled: busy || !draft.trim(),
								children: noting ? "Save note" : "Send"
							})
						]
					}),
					pop === "mode" && /* @__PURE__ */ jsxs("div", {
						className: "pop pop--mode",
						role: "menu",
						children: [/* @__PURE__ */ jsxs("button", {
							type: "button",
							className: `pop-item${!noting ? " is-sel" : ""}`,
							disabled: notesOnly,
							onClick: () => {
								setNoteMode(false);
								setPop("");
								inputRef.current?.focus();
							},
							children: [/* @__PURE__ */ jsx("b", { children: "Message" }), /* @__PURE__ */ jsx("span", { children: "Visible to the patient" })]
						}), /* @__PURE__ */ jsxs("button", {
							type: "button",
							className: `pop-item${noting ? " is-sel" : ""}`,
							onClick: () => {
								setNoteMode(true);
								setPop("");
								inputRef.current?.focus();
							},
							children: [/* @__PURE__ */ jsx("b", { children: "Internal note" }), /* @__PURE__ */ jsx("span", { children: "Only your team sees this" })]
						})]
					}),
					repliesOpen && /* @__PURE__ */ jsxs("div", {
						className: "pop pop--canned",
						role: "menu",
						"aria-label": "Saved replies",
						"data-lenis-prevent": true,
						children: [
							replies.length === 0 && /* @__PURE__ */ jsxs("div", {
								className: "pop-item",
								style: { pointerEvents: "none" },
								children: [/* @__PURE__ */ jsx("b", { children: "No saved replies yet" }), /* @__PURE__ */ jsx("span", { children: "A Super Admin adds them in AI agent settings." })]
							}),
							replies.length > 0 && shown.length === 0 && /* @__PURE__ */ jsx("div", {
								className: "pop-item",
								style: { pointerEvents: "none" },
								children: /* @__PURE__ */ jsxs("b", { children: [
									"No saved reply matches “",
									hash?.filter,
									"”"
								] })
							}),
							shown.map((r, i) => /* @__PURE__ */ jsxs("button", {
								type: "button",
								className: `pop-item${hashOpen && i === Math.min(active, shown.length - 1) ? " is-sel" : ""}`,
								onMouseDown: (e) => e.preventDefault(),
								onClick: () => pickReply(r),
								children: [/* @__PURE__ */ jsx("b", { children: r.title }), /* @__PURE__ */ jsx("span", { children: r.text.replaceAll("{agentName}", canned.agentName || "Support") })]
							}, r.id))
						]
					}),
					pop === "emoji" && /* @__PURE__ */ jsx("div", {
						className: "pop pop--emoji",
						children: EMOJIS.map((emoji) => /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "pop-em",
							"aria-label": `Insert ${emoji}`,
							onMouseDown: (e) => e.preventDefault(),
							onClick: () => {
								insert(emoji);
								setPop("");
							},
							children: emoji
						}, emoji))
					})
				]
			})
		})
	});
});
//#endregion
//#region src/pages/admin/livechat/ChatConversation.jsx
var groupKey = (m) => !m ? "" : m.sender === "patient" ? "p" : m.sender === "ai" ? "ai" : m.sender === "agent" ? `a:${m.agentName || ""}` : "";
function TranslatedText({ text, translation, shownOriginal, onToggleOriginal }) {
	if (!translation) return text;
	const from = translation.fromName || "the original language";
	if (shownOriginal) return /* @__PURE__ */ jsxs(Fragment$1, { children: [text, /* @__PURE__ */ jsxs("span", {
		className: "wk-trans",
		children: [
			"Original (",
			from,
			") ·",
			" ",
			/* @__PURE__ */ jsx("button", {
				type: "button",
				className: "wk-link",
				onClick: onToggleOriginal,
				children: "Show English"
			})
		]
	})] });
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [translation.text, /* @__PURE__ */ jsxs("span", {
		className: "wk-trans",
		children: [
			"Translated from ",
			from,
			" ·",
			" ",
			/* @__PURE__ */ jsx("button", {
				type: "button",
				className: "wk-link",
				onClick: onToggleOriginal,
				children: "Show original"
			})
		]
	})] });
}
function Message({ m, first, c, aiName, onOpenFile, onFileUrl, onDownloadFile, translation, shownOriginal, onToggleOriginal }) {
	if (m.sender === "system") return /* @__PURE__ */ jsx("div", {
		className: "mrow sysrow",
		children: /* @__PURE__ */ jsxs("div", {
			className: "wk-sys",
			children: [
				/* @__PURE__ */ jsx(TranslatedText, {
					text: m.text,
					translation,
					shownOriginal,
					onToggleOriginal
				}),
				" · ",
				timeOf(m.at),
				m.internal ? " · team only" : ""
			]
		})
	});
	if (m.sender === "note") return /* @__PURE__ */ jsx("div", {
		className: "mrow is-first",
		children: /* @__PURE__ */ jsxs("div", {
			className: "wk-msg wk-note",
			children: [/* @__PURE__ */ jsxs("span", {
				className: "wk-txt",
				children: [
					/* @__PURE__ */ jsx("b", { children: "Internal note:" }),
					" ",
					m.text
				]
			}), /* @__PURE__ */ jsxs("span", {
				className: "wk-meta",
				children: [
					"Team only · ",
					m.agentName ? `${m.agentName} · ` : "",
					timeOf(m.at)
				]
			})]
		})
	});
	const body = m.file ? /* @__PURE__ */ jsx(FileBubble, {
		file: m.file,
		getUrl: onFileUrl,
		onOpen: onOpenFile,
		onDownload: onDownloadFile,
		prefix: "wk"
	}) : /* @__PURE__ */ jsx(TranslatedText, {
		text: m.text,
		translation,
		shownOriginal,
		onToggleOriginal
	});
	if (m.sender === "patient") {
		const name = c.name || c.ip || "Patient";
		return /* @__PURE__ */ jsxs("div", {
			className: `mrow${first ? " is-first" : ""}`,
			children: [first ? /* @__PURE__ */ jsx("span", {
				className: `wk-av sm${c.name ? "" : " wk-av--anon"}`,
				children: c.name ? initials(c.name) : "P"
			}) : /* @__PURE__ */ jsx("span", { className: "mg-sp" }), /* @__PURE__ */ jsxs("div", {
				className: "mcol",
				children: [first && /* @__PURE__ */ jsx("span", {
					className: "mlabel",
					children: name
				}), /* @__PURE__ */ jsxs("div", {
					className: "wk-msg wk-left",
					children: [/* @__PURE__ */ jsx("span", {
						className: "wk-txt",
						children: body
					}), /* @__PURE__ */ jsx("span", {
						className: "wk-meta",
						children: stamp(m.at)
					})]
				})]
			})]
		});
	}
	const ai = m.sender === "ai";
	const label = ai ? aiName : m.agentName || "Agent";
	return /* @__PURE__ */ jsxs("div", {
		className: `mrow right${first ? " is-first" : ""}`,
		children: [/* @__PURE__ */ jsxs("div", {
			className: "mcol",
			children: [first && /* @__PURE__ */ jsx("span", {
				className: "mlabel",
				children: label
			}), /* @__PURE__ */ jsxs("div", {
				className: `wk-msg wk-right${ai ? " wk-ai" : ""}`,
				children: [/* @__PURE__ */ jsxs("span", {
					className: "wk-txt",
					children: [body, m.sourceText ? /* @__PURE__ */ jsxs("span", {
						className: "wk-source",
						children: [
							"Your English: ",
							m.sourceText,
							c.language ? ` (sent in ${c.language.name})` : ""
						]
					}) : null]
				}), /* @__PURE__ */ jsx("span", {
					className: "wk-meta",
					children: stamp(m.at)
				})]
			})]
		}), first ? /* @__PURE__ */ jsx("span", {
			className: `wk-av sm ${ai ? "ai" : "me"}`,
			children: ai ? "AI" : initials(m.agentName || "Agent")
		}) : /* @__PURE__ */ jsx("span", { className: "mg-sp" })]
	});
}
function ChatConversation({ readOnly = false, detail, me, role, typing, canned, busy, error, panelOpen, onTogglePanel, onTakeOver, onHandBack, onResolve, onSend, onNote, onSuggest, onTyping, onOpenFile, onFileUrl, onDownloadFile, onBlockIp, onDetect, onDelete, onDownload, onSendFile, onTranslate, onTranslateReply, onSetView }) {
	const { conversation: c, messages } = detail;
	const bodyRef = useRef(null);
	const composerRef = useRef(null);
	const [menu, setMenu] = useState("");
	const [info, setInfo] = useState("");
	const [detected, setDetected] = useState(null);
	const language = c.language || detected || null;
	const canDetect = !language && c.languageUnknown === true;
	const runDetect = async () => {
		const res = onDetect ? await onDetect() : null;
		if (res?.language) setDetected(res.language);
		return res || {
			language: null,
			reason: "failed"
		};
	};
	const [view, setView] = useState(detail.view === "en" ? "en" : "original");
	const [translations, setTranslations] = useState({});
	const [originals, setOriginals] = useState(() => /* @__PURE__ */ new Set());
	const [translating, setTranslating] = useState(false);
	const [transError, setTransError] = useState("");
	const asked = useRef(/* @__PURE__ */ new Set());
	const mounted = useRef(true);
	const archived = c.mode === "archived";
	const closed = archived && !c.joinable;
	const mine = c.assignee?.id === me;
	const heldByOther = c.mode === "live" && !mine;
	const superadmin = role === "superadmin";
	const canDelete = superadmin && archived && typeof onDelete === "function";
	const showMore = Boolean(c.ip) && !readOnly || canDelete;
	const [deleting, setDeleting] = useState(null);
	const canTakeOver = !readOnly && !closed && (c.mode === "ai" || c.mode === "queue" || archived || heldByOther && superadmin);
	const canHandBack = !readOnly && c.mode === "live" && (mine || superadmin);
	const canResolve = !readOnly && !closed && !archived && (!heldByOther || superadmin);
	const notesOnly = closed || heldByOther;
	const atBottom = useRef(true);
	const forceBottom = useRef(true);
	const seenCount = useRef(0);
	const [unseen, setUnseen] = useState(0);
	const onBodyScroll = () => {
		const el = bodyRef.current;
		if (!el) return;
		atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
		if (atBottom.current) setUnseen(0);
	};
	useLayoutEffect(() => {
		const el = bodyRef.current;
		if (!el) return;
		const added = Math.max(0, messages.length - seenCount.current);
		seenCount.current = messages.length;
		if (forceBottom.current || atBottom.current) {
			el.scrollTop = el.scrollHeight;
			forceBottom.current = false;
			atBottom.current = true;
			if (added) Promise.resolve().then(() => setUnseen(0));
		} else if (added) Promise.resolve().then(() => setUnseen((n) => n + added));
	}, [messages.length, typing]);
	useEffect(() => {
		const el = bodyRef.current;
		if (!el || typeof ResizeObserver === "undefined") return void 0;
		let height = el.clientHeight;
		const watch = new ResizeObserver(() => {
			if (el.clientHeight !== height && atBottom.current) el.scrollTop = el.scrollHeight;
			height = el.clientHeight;
		});
		watch.observe(el);
		return () => watch.disconnect();
	}, []);
	const jumpToNewest = () => {
		const el = bodyRef.current;
		if (el) el.scrollTo({
			top: el.scrollHeight,
			behavior: "smooth"
		});
		setUnseen(0);
	};
	const andScroll = (fn) => async (...args) => {
		forceBottom.current = true;
		const ok = await fn(...args);
		if (!ok) forceBottom.current = false;
		return ok;
	};
	useEffect(() => {
		if (!menu) return void 0;
		const close = (event) => {
			if (event.type === "keydown" ? event.key === "Escape" : !event.target.closest?.(".pop, [data-more]")) setMenu("");
		};
		document.addEventListener("mousedown", close);
		document.addEventListener("keydown", close);
		return () => {
			document.removeEventListener("mousedown", close);
			document.removeEventListener("keydown", close);
		};
	}, [menu]);
	const englishView = Boolean(language) && view === "en";
	useEffect(() => {
		if (!englishView) return void 0;
		const wanted = messages.filter((m) => [
			"patient",
			"ai",
			"agent",
			"system"
		].includes(m.sender) && !m.internal && !m.file && m.text && !m.translation && !asked.current.has(m.id));
		if (!wanted.length) return void 0;
		wanted.forEach((m) => asked.current.add(m.id));
		Promise.resolve().then(() => setTranslating(true));
		onTranslate(wanted.map((m) => m.id)).then((res) => {
			if (!mounted.current) return;
			setTranslating(false);
			if (!res.ok) {
				wanted.forEach((m) => asked.current.delete(m.id));
				setTransError("Translation unavailable right now");
				return;
			}
			(res.data.failed || []).forEach((id) => asked.current.delete(id));
			setTransError(res.data.failed?.length ? "Some messages could not be translated right now" : "");
			setTranslations((t) => ({
				...t,
				...res.data.translations
			}));
		});
	}, [
		englishView,
		messages,
		onTranslate
	]);
	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
		};
	}, []);
	const chooseView = (next) => {
		setView(next);
		setTransError("");
		onSetView(next);
	};
	const translationOf = (m) => englishView ? translations[m.id] || m.translation || null : null;
	const toggleOriginal = (id) => setOriginals((s) => {
		const next = new Set(s);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		return next;
	});
	const copyLink = async () => {
		const url = `${window.location.origin}/admin-dashboard/live-chat/${c.everLive ? "agent-chats" : "ai-chats"}/${c.conversationId}`;
		try {
			await navigator.clipboard.writeText(url);
			setInfo("Chat link copied");
		} catch {
			setInfo(`Chat link: ${url}`);
		}
	};
	const startedAt = detail.panel?.info?.startedAt || c.startedAt;
	const heading = c.name || c.ip || "Visitor";
	return /* @__PURE__ */ jsxs("div", {
		className: "wk-chat",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "wk-head",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "wk-head-t",
					children: [/* @__PURE__ */ jsx("strong", { children: heading }), heldByOther && /* @__PURE__ */ jsxs("span", {
						className: "wk-small wk-muted",
						children: ["held by ", c.assignee?.name]
					})]
				}), /* @__PURE__ */ jsxs("div", {
					className: "wk-actions",
					children: [
						canTakeOver && /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "wk-btn wk-btn--go",
							onClick: onTakeOver,
							disabled: busy,
							children: heldByOther ? `Take over from ${c.assignee?.name}` : "Take over chat"
						}),
						canHandBack && /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "wk-btn wk-btn--ai",
							onClick: onHandBack,
							disabled: busy,
							children: "Hand back to AI"
						}),
						canResolve && /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "wk-btn",
							onClick: onResolve,
							disabled: busy,
							children: "Resolve"
						}),
						!readOnly && /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "hic",
							onClick: () => composerRef.current?.startNote(),
							title: "Add an internal note",
							"aria-label": "Add an internal note",
							children: /* @__PURE__ */ jsx(Icon, { name: "note" })
						}),
						/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "hic",
							onClick: onDownload,
							title: "Download transcript",
							"aria-label": "Download transcript",
							children: /* @__PURE__ */ jsx(Icon, { name: "download" })
						}),
						/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "hic",
							onClick: copyLink,
							title: "Copy chat link",
							"aria-label": "Copy chat link",
							children: /* @__PURE__ */ jsx(Icon, { name: "link" })
						}),
						/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "hic pn",
							onClick: onTogglePanel,
							"aria-pressed": panelOpen,
							title: "Show or hide patient details",
							"aria-label": "Toggle patient details",
							children: /* @__PURE__ */ jsx(Icon, { name: "panel" })
						}),
						showMore && /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "hic",
							"data-more": true,
							onClick: () => setMenu(menu === "more" ? "" : "more"),
							title: "More",
							"aria-label": "More actions",
							"aria-expanded": menu === "more",
							children: /* @__PURE__ */ jsx(Icon, { name: "dots" })
						}),
						menu === "more" && showMore && /* @__PURE__ */ jsxs("div", {
							className: "pop pop--more",
							role: "menu",
							children: [c.ip && !readOnly && /* @__PURE__ */ jsxs("button", {
								type: "button",
								className: "pop-item danger",
								disabled: busy,
								onClick: () => {
									setMenu("");
									onBlockIp();
								},
								children: [/* @__PURE__ */ jsxs("b", { children: ["Block IP ", c.ip] }), /* @__PURE__ */ jsx("span", { children: "Closes its chats" })]
							}), canDelete && /* @__PURE__ */ jsxs("button", {
								type: "button",
								className: "pop-item danger",
								onClick: () => {
									setMenu("");
									setDeleting({
										busy: false,
										error: ""
									});
								},
								children: [/* @__PURE__ */ jsx("b", { children: "Delete chat" }), /* @__PURE__ */ jsx("span", { children: "Moves it to Trash for 30 days" })]
							})]
						})
					]
				})]
			}),
			error || transError ? /* @__PURE__ */ jsx("div", {
				className: "wk-error",
				role: "alert",
				children: error || transError
			}) : info ? /* @__PURE__ */ jsx("div", {
				className: "wk-info",
				role: "status",
				children: info
			}) : null,
			/* @__PURE__ */ jsxs("div", {
				className: "wk-bodywrap",
				children: [/* @__PURE__ */ jsxs("div", {
					className: "wk-body",
					ref: bodyRef,
					onScroll: onBodyScroll,
					"data-lenis-prevent": true,
					children: [
						/* @__PURE__ */ jsx("div", {
							className: "divider",
							children: /* @__PURE__ */ jsxs("span", { children: [
								"Started · ",
								dayWord(startedAt),
								" ",
								timeOf(startedAt)
							] })
						}),
						messages.map((m, i) => /* @__PURE__ */ jsx(Message, {
							m,
							first: !groupKey(m) || groupKey(m) !== groupKey(messages[i - 1]),
							c,
							aiName: detail.aiName || "Connect AI",
							onOpenFile,
							onFileUrl,
							onDownloadFile,
							translation: translationOf(m),
							shownOriginal: originals.has(m.id),
							onToggleOriginal: () => toggleOriginal(m.id)
						}, m.id)),
						typing && /* @__PURE__ */ jsxs("div", {
							className: "wk-typing",
							children: [
								/* @__PURE__ */ jsxs("span", {
									className: "wk-dots",
									children: [
										/* @__PURE__ */ jsx("i", {}),
										/* @__PURE__ */ jsx("i", {}),
										/* @__PURE__ */ jsx("i", {})
									]
								}),
								" ",
								heading,
								" is typing…"
							]
						})
					]
				}), unseen > 0 && /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "wk-jump",
					onClick: jumpToNewest,
					children: "↓ New messages"
				})]
			}),
			readOnly ? /* @__PURE__ */ jsxs("div", {
				className: "wk-readonly",
				children: [/* @__PURE__ */ jsx("span", { children: "Read-only: this chat is in the Archive." }), language && /* @__PURE__ */ jsx(LanguageSwitch, {
					view,
					onChoose: chooseView,
					translating
				})]
			}) : /* @__PURE__ */ jsx(Composer, {
				ref: composerRef,
				conversation: c,
				notesOnly,
				heldByOther,
				mine,
				closed,
				busy,
				canned,
				language,
				canDetect,
				onDetect: onDetect ? runDetect : void 0,
				view,
				onChooseView: chooseView,
				translating,
				onSend: andScroll(onSend),
				onNote: andScroll(onNote),
				onSuggest,
				onTranslateReply,
				onAttach: andScroll(onSendFile),
				onTyping,
				onNotice: setTransError
			}),
			deleting && /* @__PURE__ */ jsx(DeleteChatsDialog, {
				title: "Delete chat",
				count: 1,
				countLabel: "will be moved to Trash",
				description: "It disappears from the lists, Archive and reports, and the patient cannot reopen it. You can restore it from Trash for 30 days.",
				confirmLabel: "Move to Trash",
				busy: deleting.busy,
				error: deleting.error,
				onCancel: () => setDeleting(null),
				onConfirm: async () => {
					setDeleting({
						busy: true,
						error: ""
					});
					const r = await onDelete();
					if (mounted.current && r && r.ok === false) setDeleting({
						busy: false,
						error: r.error || "Could not delete this chat."
					});
				}
			})
		]
	});
}
//#endregion
//#region src/pages/admin/livechat/ChatDetailsPanel.jsx
var KEY = "hcLiveChatPanelSections";
var defaultOpen = (key, hasName) => ({
	qual: !hasName,
	ctx: false
})[key] ?? true;
function readSections() {
	try {
		return JSON.parse(localStorage.getItem(KEY)) || {};
	} catch {
		return {};
	}
}
function Section({ id, title, badge, hasName, sections, onToggle, children }) {
	const open = sections[id] ?? defaultOpen(id, hasName);
	return /* @__PURE__ */ jsxs("details", {
		open,
		onToggle: (e) => e.currentTarget.open !== open && onToggle(id, e.currentTarget.open),
		children: [/* @__PURE__ */ jsx("summary", { children: /* @__PURE__ */ jsxs("span", { children: [title, badge !== void 0 && /* @__PURE__ */ jsx("small", { children: badge })] }) }), /* @__PURE__ */ jsx("div", {
			className: "wk-dbody",
			children
		})]
	});
}
function ContactForm({ contact, onSave }) {
	const [values, setValues] = useState({
		name: contact.name,
		phone: contact.phone,
		email: contact.email
	});
	const [errors, setErrors] = useState({});
	const [saved, setSaved] = useState(false);
	const change = (field) => (e) => {
		setSaved(false);
		setValues((v) => ({
			...v,
			[field]: e.target.value
		}));
	};
	return /* @__PURE__ */ jsxs("form", {
		className: "wk-dbody-form",
		onSubmit: async (e) => {
			e.preventDefault();
			const result = await onSave(values);
			setErrors(result.ok ? {} : result.errors || { form: "Could not save." });
			setSaved(result.ok);
		},
		children: [
			/* @__PURE__ */ jsx("input", {
				placeholder: "Name",
				value: values.name,
				onChange: change("name"),
				"aria-label": "Name"
			}),
			/* @__PURE__ */ jsx("input", {
				placeholder: "Phone",
				value: values.phone,
				onChange: change("phone"),
				"aria-label": "Phone"
			}),
			/* @__PURE__ */ jsx("input", {
				placeholder: "Email",
				type: "email",
				value: values.email,
				onChange: change("email"),
				"aria-label": "Email"
			}),
			Object.values(errors).map((message) => /* @__PURE__ */ jsx("span", {
				className: "wk-field-error",
				children: message
			}, message)),
			/* @__PURE__ */ jsx("button", {
				type: "submit",
				className: "wk-btn wk-btn--go",
				children: "Save contact"
			}),
			saved && /* @__PURE__ */ jsx("span", {
				className: "wk-saved",
				children: "Saved"
			})
		]
	});
}
function Tags({ tags, onSave }) {
	const [text, setText] = useState("");
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
		className: "wk-tags",
		children: tags.map((tag) => /* @__PURE__ */ jsxs("span", {
			className: "wk-ctag",
			children: [tag, /* @__PURE__ */ jsx("button", {
				type: "button",
				"aria-label": `Remove tag ${tag}`,
				onClick: () => onSave(tags.filter((t) => t !== tag)),
				children: "×"
			})]
		}, tag))
	}), /* @__PURE__ */ jsx("form", {
		onSubmit: (e) => {
			e.preventDefault();
			const tag = text.trim();
			if (tag) onSave([...tags, tag]);
			setText("");
		},
		children: /* @__PURE__ */ jsx("input", {
			value: text,
			onChange: (e) => setText(e.target.value),
			placeholder: "+ Add a tag (e.g. booking, refund)",
			maxLength: 40,
			"aria-label": "Add a tag"
		})
	})] });
}
function PatientPanel({ detail, now, onSaveContact, onSaveTags, readOnly = false }) {
	const { conversation: c, panel: p } = detail;
	const [sections, setSections] = useState(readSections);
	const toggle = (id, open) => setSections((current) => {
		const next = {
			...current,
			[id]: open
		};
		try {
			localStorage.setItem(KEY, JSON.stringify(next));
		} catch {}
		return next;
	});
	const hasName = Boolean(p.contact.name);
	const location = [
		p.location.city,
		p.location.state,
		p.location.country
	].filter(Boolean).join(", ");
	const closed = c.mode === "archived";
	const activity = !p.visit.online ? "Left the website" : c.mode === "queue" ? "Waiting for agent" : c.mode === "archived" ? "Chat ended" : "Chatting";
	const trackedPages = p.pages.length > 0;
	const startMs = new Date(p.info.liveStartedAt || p.info.startedAt).getTime();
	const endMs = closed && p.info.closedAt ? new Date(p.info.closedAt).getTime() : now;
	const sectionProps = {
		sections,
		onToggle: toggle,
		hasName
	};
	const local = localTime(p.timeZone, now);
	return /* @__PURE__ */ jsxs("aside", {
		className: "wk-profile",
		"aria-label": "Patient",
		"data-lenis-prevent": true,
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "wk-phead",
				children: [/* @__PURE__ */ jsxs("span", {
					className: `wk-av wk-av--lg${hasName ? "" : " wk-av--anon"}`,
					children: [hasName ? initials(p.contact.name) : "V", /* @__PURE__ */ jsx("i", { className: p.visit.online ? "" : "is-gone" })]
				}), /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("b", { children: p.contact.name || c.ip || "Visitor" }), /* @__PURE__ */ jsx("small", { children: activity })] })]
			}),
			/* @__PURE__ */ jsxs("ul", {
				className: "wk-facts",
				children: [
					/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx(Icon, {
						name: "mail",
						size: 16
					}), p.contact.email ? /* @__PURE__ */ jsx("span", {
						className: "wk-link",
						children: p.contact.email
					}) : /* @__PURE__ */ jsx("span", {
						className: "wk-add",
						children: "No email yet"
					})] }),
					/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx(Icon, {
						name: "phone",
						size: 16
					}), p.contact.phone ? /* @__PURE__ */ jsx("span", {
						className: "wk-mono",
						children: p.contact.phone
					}) : /* @__PURE__ */ jsx("span", {
						className: "wk-add",
						children: "Add phone number"
					})] }),
					/* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsx(Icon, {
						name: "pin",
						size: 16
					}), location ? /* @__PURE__ */ jsxs("span", { children: [
						location,
						" ",
						flag(p.location.countryCode)
					] }) : /* @__PURE__ */ jsx("span", {
						className: "wk-add",
						children: "Location unknown"
					})] }),
					local && /* @__PURE__ */ jsxs("li", { children: [
						/* @__PURE__ */ jsx(Icon, {
							name: local.night ? "moon" : "sun",
							size: 16
						}),
						local.text,
						" (their time)"
					] })
				]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "wk-schips",
				children: [
					/* @__PURE__ */ jsxs("span", {
						title: "Chats",
						children: [
							/* @__PURE__ */ jsx(Icon, {
								name: "chat",
								size: 14
							}),
							" ",
							p.counts.chats
						]
					}),
					/* @__PURE__ */ jsxs("span", {
						title: "Support tickets",
						children: [
							/* @__PURE__ */ jsx(Icon, {
								name: "ticket",
								size: 14
							}),
							" ",
							p.counts.tickets
						]
					}),
					/* @__PURE__ */ jsxs("span", {
						title: "Visits",
						children: [
							/* @__PURE__ */ jsx(Icon, {
								name: "globe",
								size: 14
							}),
							" ",
							p.counts.visits
						]
					}),
					/* @__PURE__ */ jsx("span", {
						className: p.returning ? "is-ret" : "is-first",
						children: p.returning ? "Returning visitor" : "First visit"
					})
				]
			}),
			!readOnly && /* @__PURE__ */ jsx(TellMe, { url: `/api/admin/livechat/conversations/${c.conversationId}/summary` }, c.conversationId),
			/* @__PURE__ */ jsx(Section, {
				id: "qual",
				title: "Qualification",
				badge: hasName ? "Contact saved" : "Add contact",
				...sectionProps,
				children: readOnly ? /* @__PURE__ */ jsxs("dl", {
					className: "wk-kv",
					children: [
						/* @__PURE__ */ jsx("dt", { children: "Name" }),
						/* @__PURE__ */ jsx("dd", { children: p.contact.name || "–" }),
						/* @__PURE__ */ jsx("dt", { children: "Email" }),
						/* @__PURE__ */ jsx("dd", { children: p.contact.email || "–" }),
						/* @__PURE__ */ jsx("dt", { children: "Phone" }),
						/* @__PURE__ */ jsx("dd", { children: p.contact.phone || "–" })
					]
				}) : /* @__PURE__ */ jsx(ContactForm, {
					contact: p.contact,
					onSave: onSaveContact
				}, `${c.conversationId}:${p.contact.email}:${p.contact.name}`)
			}),
			/* @__PURE__ */ jsxs(Section, {
				id: "ctx",
				title: "Patient context",
				...sectionProps,
				children: [
					!readOnly && /* @__PURE__ */ jsx(PatientContextFields, {
						visitorId: c.visitorId,
						fields: p.fields,
						fieldDefs: p.fieldDefs
					}, c.visitorId),
					/* @__PURE__ */ jsxs("dl", {
						className: "wk-kv",
						children: [
							/* @__PURE__ */ jsx("dt", { children: "Topic" }),
							/* @__PURE__ */ jsx("dd", { children: p.context.topic || "–" }),
							/* @__PURE__ */ jsx("dt", { children: "Source" }),
							/* @__PURE__ */ jsx("dd", { children: p.context.source || "–" }),
							/* @__PURE__ */ jsx("dt", { children: "Cookies" }),
							/* @__PURE__ */ jsx("dd", { children: {
								accepted: "Accepted",
								declined: "Declined"
							}[p.context.cookieChoice] || "Not answered" })
						]
					}),
					/* @__PURE__ */ jsx("div", {
						className: "wk-aisum",
						children: p.context.summary
					})
				]
			}),
			/* @__PURE__ */ jsx(Section, {
				id: "info",
				title: "Chat info",
				...sectionProps,
				children: /* @__PURE__ */ jsxs("dl", {
					className: "wk-kv",
					children: [
						/* @__PURE__ */ jsx("dt", { children: "Assignee" }),
						/* @__PURE__ */ jsx("dd", { children: p.info.assignee ? p.info.assignee.name : c.mode === "ai" ? "AI agent" : "Nobody yet (queue)" }),
						/* @__PURE__ */ jsx("dt", { children: "Chat ID" }),
						/* @__PURE__ */ jsx("dd", {
							className: "wk-mono",
							children: p.info.chatId
						}),
						/* @__PURE__ */ jsx("dt", { children: p.info.liveStartedAt ? "Live duration" : "Duration" }),
						/* @__PURE__ */ jsx("dd", {
							className: "wk-mono",
							children: duration((endMs - startMs) / 1e3)
						}),
						(closed || p.info.rating) && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("dt", { children: "Rating" }), /* @__PURE__ */ jsx("dd", { children: p.info.rating ? /* @__PURE__ */ jsxs("span", {
							className: "wk-rating",
							children: ["★".repeat(p.info.rating.stars), "☆".repeat(5 - p.info.rating.stars)]
						}) : "Not rated" })] }),
						/* @__PURE__ */ jsx("dt", { children: "Started on" }),
						/* @__PURE__ */ jsx("dd", {
							className: "wk-link",
							children: p.info.startedPage.path ? `…humancareconnect.co${p.info.startedPage.path}` : "–"
						}),
						p.info.aiNotice && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("dt", { children: "AI notice" }), /* @__PURE__ */ jsxs("dd", { children: [
							"AI notice accepted: ",
							new Date(p.info.aiNotice.acceptedAt).toLocaleString(),
							" · policy ",
							p.info.aiNotice.policyVersion || "–"
						] })] }),
						p.info.safety && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("dt", { children: "AI Review" }), /* @__PURE__ */ jsx("dd", { children: p.info.safety.reviewStatus === "reviewed" ? `Reviewed: ${p.info.safety.reviewOutcome === "issue" ? "Issue" : "OK"}${p.info.safety.reviewedAt ? ` · ${new Date(p.info.safety.reviewedAt).toLocaleString()}` : ""}` : "Flagged as medical · not reviewed yet" })] })
					]
				})
			}),
			/* @__PURE__ */ jsx(Section, {
				id: "tags",
				title: "Chat tags",
				...sectionProps,
				children: readOnly ? /* @__PURE__ */ jsx("span", {
					className: "wk-small wk-muted",
					children: p.tags.length ? p.tags.join(", ") : "No tags"
				}) : /* @__PURE__ */ jsx(Tags, {
					tags: p.tags,
					onSave: onSaveTags
				})
			}),
			/* @__PURE__ */ jsx(Section, {
				id: "recent",
				title: "Recent conversations",
				...sectionProps,
				children: p.recent.length ? /* @__PURE__ */ jsx("ul", {
					className: "wk-pages",
					children: p.recent.map((r) => /* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsxs("span", { children: [
						r.topic || "Chat",
						/* @__PURE__ */ jsx("br", {}),
						/* @__PURE__ */ jsx("small", {
							className: "wk-muted",
							children: r.status
						})
					] }), /* @__PURE__ */ jsx("span", {
						className: "wk-mono",
						children: new Date(r.startedAt).toLocaleDateString([], {
							month: "short",
							day: "numeric"
						})
					})] }, r.conversationId))
				}) : /* @__PURE__ */ jsx("span", {
					className: "wk-muted",
					children: "No earlier conversations"
				})
			}),
			/* @__PURE__ */ jsx(Section, {
				id: "pages",
				title: "Visited pages",
				badge: p.pages.length,
				...sectionProps,
				children: trackedPages ? /* @__PURE__ */ jsx("ol", {
					className: "wk-tl",
					children: [...p.pages].reverse().map((page, i) => /* @__PURE__ */ jsxs("li", {
						className: page.current ? "is-cur" : "",
						children: [
							/* @__PURE__ */ jsx("b", {
								title: page.title,
								children: page.title || page.path
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "wk-link",
								children: ["humancareconnect.co", page.path === "/" ? "" : page.path]
							}),
							/* @__PURE__ */ jsx("span", {
								className: "wk-mono",
								children: duration(page.current && i === 0 ? page.seconds + Math.max(0, (now - detail.fetchedAt) / 1e3) : page.seconds)
							})
						]
					}, `${page.enteredAt}-${page.path}`))
				}) : /* @__PURE__ */ jsx("div", {
					className: "wk-note-line",
					children: "Not tracked. This visitor has not accepted cookies, so only the chat is recorded."
				})
			}),
			/* @__PURE__ */ jsx(Section, {
				id: "visit",
				title: "Visit info",
				...sectionProps,
				children: /* @__PURE__ */ jsxs("dl", {
					className: "wk-kv",
					children: [
						/* @__PURE__ */ jsx("dt", { children: "Device" }),
						/* @__PURE__ */ jsxs("dd", { children: [
							/* @__PURE__ */ jsx(Icon, {
								name: p.visit.device === "Mobile" ? "mobile" : "monitor",
								size: 14
							}),
							" ",
							[
								p.visit.device,
								p.visit.os,
								p.visit.browser
							].filter(Boolean).join(" · ") || "–"
						] }),
						/* @__PURE__ */ jsx("dt", { children: "Referring page" }),
						/* @__PURE__ */ jsx("dd", { children: p.visit.referrer || "Direct" }),
						/* @__PURE__ */ jsx("dt", { children: "Visit duration" }),
						/* @__PURE__ */ jsx("dd", {
							className: "wk-mono",
							children: p.visit.online ? duration((now - new Date(p.visit.joinedAt).getTime()) / 1e3) : "–"
						}),
						/* @__PURE__ */ jsx("dt", { children: "IP" }),
						/* @__PURE__ */ jsx("dd", {
							className: "wk-mono",
							children: p.visit.ip || "–"
						}),
						/* @__PURE__ */ jsx("dt", { children: "Location" }),
						/* @__PURE__ */ jsx("dd", { children: location || "–" })
					]
				})
			})
		]
	});
}
//#endregion
export { ChatConversation as n, PatientPanel as t };
