import { n as apiBaseOf, r as DEFAULT_AI_NAME } from "../entry-server.js";
import { t as FileBubble } from "./FileBubble-CqjJm6aQ.js";
import { useNavigate } from "react-router-dom";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/features/livechat/ContactForm.jsx
var EMAIL_RE = /^\S+@\S+\.\S{2,}$/;
function validate({ name, email, phone }) {
	const errors = {};
	if (name.trim().length < 2) errors.name = "Please enter your full name.";
	if (!EMAIL_RE.test(email.trim())) errors.email = "Please enter a valid email, like you@example.com.";
	if (phone.trim()) {
		const digits = phone.replace(/\D/g, "");
		if (digits.length < 7 || digits.length > 15) errors.phone = "That phone number doesn't look right. Include the country code, or leave it empty.";
	}
	return errors;
}
var PRIVACY_URL = "/privacy-policy#website-chat";
function ContactForm({ onSubmit, aiName, reply = false, showNotice = false, heldText = "" }) {
	const [values, setValues] = useState({
		name: "",
		email: "",
		phone: ""
	});
	const [honeypot, setHoneypot] = useState("");
	const [errors, setErrors] = useState({});
	const [busy, setBusy] = useState(false);
	const change = (field) => (event) => {
		setValues((v) => ({
			...v,
			[field]: event.target.value
		}));
		setErrors((e) => e[field] || e.form ? {
			...e,
			[field]: void 0,
			form: void 0
		} : e);
	};
	const submit = async (event) => {
		event.preventDefault();
		const found = validate(values);
		setErrors(found);
		if (Object.keys(found).length) return;
		if (honeypot.trim() !== "") {
			setHoneypot("");
			setErrors({ form: "Please try again." });
			return;
		}
		setBusy(true);
		const result = await onSubmit({
			name: values.name.trim(),
			email: values.email.trim(),
			phone: values.phone.trim(),
			hcRefNote: honeypot,
			aiNoticeAccepted: showNotice
		});
		setBusy(false);
		if (!result.ok) {
			setHoneypot("");
			setErrors(result.errors || {});
		}
	};
	const firstError = errors.form || errors.name || errors.email || errors.phone;
	return /* @__PURE__ */ jsxs("form", {
		className: "lcw-cform",
		onSubmit: submit,
		noValidate: true,
		children: [
			heldText && /* @__PURE__ */ jsxs("div", {
				className: "lcw-held",
				role: "note",
				children: [/* @__PURE__ */ jsx("span", {
					className: "lcw-held-text",
					children: heldText
				}), /* @__PURE__ */ jsx("small", { children: "Waiting to send. Your message is sent as soon as you start the chat." })]
			}),
			/* @__PURE__ */ jsx("h3", { children: reply ? "Reply to Humancare Connect" : "Welcome to Humancare Connect 👋" }),
			/* @__PURE__ */ jsx("p", { children: reply ? "Please share a few details so we can pass your reply on. You'll then see the message from our team." : `Please share a few details so we can help you. You'll then chat with ${aiName}, or with a live agent anytime.` }),
			/* @__PURE__ */ jsxs("label", { children: ["Full name *", /* @__PURE__ */ jsx("input", {
				value: values.name,
				onChange: change("name"),
				autoComplete: "name",
				placeholder: "e.g. Emma Wilson",
				maxLength: 80,
				"aria-invalid": Boolean(errors.name)
			})] }),
			/* @__PURE__ */ jsxs("label", { children: ["Email *", /* @__PURE__ */ jsx("input", {
				type: "email",
				value: values.email,
				onChange: change("email"),
				autoComplete: "email",
				placeholder: "you@example.com",
				maxLength: 254,
				"aria-invalid": Boolean(errors.email)
			})] }),
			/* @__PURE__ */ jsxs("label", { children: [
				"Phone ",
				/* @__PURE__ */ jsx("span", { children: "(optional)" }),
				/* @__PURE__ */ jsx("input", {
					type: "tel",
					inputMode: "tel",
					value: values.phone,
					onChange: change("phone"),
					autoComplete: "tel",
					placeholder: "+1 302 303 9993",
					maxLength: 24,
					"aria-invalid": Boolean(errors.phone)
				})
			] }),
			/* @__PURE__ */ jsx("div", {
				className: "lcw-hp",
				"aria-hidden": "true",
				children: /* @__PURE__ */ jsxs("label", {
					htmlFor: "hc-ref-note",
					children: ["Leave this empty", /* @__PURE__ */ jsx("input", {
						id: "hc-ref-note",
						name: "hc_ref_note",
						type: "text",
						tabIndex: -1,
						autoComplete: "hc-no-fill",
						"data-lpignore": "true",
						"data-1p-ignore": "true",
						"data-form-type": "other",
						value: honeypot,
						onChange: (e) => setHoneypot(e.target.value)
					})]
				})
			}),
			firstError && /* @__PURE__ */ jsx("span", {
				className: "lcw-err",
				role: "alert",
				children: firstError
			}),
			showNotice && /* @__PURE__ */ jsx("div", {
				className: "lcw-notice",
				children: /* @__PURE__ */ jsxs("p", { children: [
					aiName,
					" is an automated assistant, not a doctor. It can't diagnose or give medical advice. Your messages may be processed by our service providers under HIPAA agreements. See our",
					" ",
					/* @__PURE__ */ jsx("a", {
						href: PRIVACY_URL,
						target: "_blank",
						rel: "noopener noreferrer",
						children: "Privacy Policy"
					}),
					"."
				] })
			}),
			/* @__PURE__ */ jsx("button", {
				type: "submit",
				disabled: busy,
				children: busy ? "Starting…" : "Start chat"
			}),
			showNotice && /* @__PURE__ */ jsxs("p", {
				className: "lcw-notice-agree",
				children: [
					"By starting the chat, you agree to this notice and our",
					" ",
					/* @__PURE__ */ jsx("a", {
						href: PRIVACY_URL,
						target: "_blank",
						rel: "noopener noreferrer",
						children: "Privacy Policy"
					}),
					"."
				]
			})
		]
	});
}
//#endregion
//#region src/features/livechat/greeterConfig.js
var VIDEO_VERSION = "?v=1";
var WEBM_SRC = `/livechat/doctor.webm${VIDEO_VERSION}`;
var MP4_SRC = `/livechat/doctor.mp4${VIDEO_VERSION}`;
var POSTER_SRC = `/livechat/poster.jpg${VIDEO_VERSION}`;
var ALPHA_WEBM_SRC = `/livechat/doctor-alpha.webm${VIDEO_VERSION}`;
var IOS_MP4_SRC = `/livechat/doctor-ios.mp4${VIDEO_VERSION}`;
var CHAR_CENTER = .43;
var START_TIMEOUT_MS = 2500;
var AVATAR_MS = 4200;
var CHAT_MS = 4500;
var REDUCED = "(prefers-reduced-motion: reduce)";
var prefersReducedMotion = () => typeof window !== "undefined" && Boolean(window.matchMedia?.(REDUCED).matches);
var saveDataOn = () => typeof navigator !== "undefined" && Boolean(navigator.connection?.saveData);
var canUseVideo = () => !prefersReducedMotion() && !saveDataOn();
var introPlayed = false;
var introPlayedThisLoad = () => introPlayed;
var markIntroPlayed = () => {
	introPlayed = true;
};
function isSafari(userAgent, maxTouchPoints = 0) {
	const ua = String(userAgent || "");
	if (/iPad|iPhone|iPod/.test(ua)) return true;
	if (/Macintosh/.test(ua) && maxTouchPoints > 1) return true;
	return /Safari\//.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|Edg|OPR|Android/.test(ua);
}
function canPlayAlphaIntro() {
	if (typeof document === "undefined" || typeof navigator === "undefined") return false;
	if (isSafari(navigator.userAgent, navigator.maxTouchPoints)) return false;
	try {
		return Boolean(document.createElement("video").canPlayType("video/webm; codecs=\"vp9\""));
	} catch {
		return false;
	}
}
var introVideoKind = () => canPlayAlphaIntro() ? "alpha" : "ios";
function shouldPlayIntro({ reduced, saveData, played, open, invite }) {
	return !(reduced || saveData || played || open || invite);
}
function nextStep(phase) {
	if (phase === "avatar") return {
		next: "dark",
		ms: AVATAR_MS
	};
	if (phase === "dark") return {
		next: "chat",
		ms: 500
	};
	return {
		next: "avatar",
		ms: CHAT_MS
	};
}
function keepLooping(video) {
	let stopped = false;
	let handle = 0;
	const nearEnd = () => Number.isFinite(video.duration) && video.currentTime >= 4 && video.duration - video.currentTime < .15;
	const check = () => {
		if (!stopped && !video.paused && nearEnd()) video.currentTime = 4;
	};
	const onEnded = () => {
		if (stopped || document.hidden) return;
		video.currentTime = 4;
		video.play().catch(() => {});
	};
	const frame = () => {
		check();
		if (!stopped) handle = video.requestVideoFrameCallback(frame);
	};
	video.addEventListener("timeupdate", check);
	video.addEventListener("ended", onEnded);
	if (typeof video.requestVideoFrameCallback === "function") handle = video.requestVideoFrameCallback(frame);
	return () => {
		stopped = true;
		video.removeEventListener("timeupdate", check);
		video.removeEventListener("ended", onEnded);
		if (handle && typeof video.cancelVideoFrameCallback === "function") video.cancelVideoFrameCallback(handle);
	};
}
function watchSources(video, onFail) {
	const handler = (event) => {
		if (event.target === video || event.target === video.lastElementChild) onFail();
	};
	video.addEventListener("error", handler, true);
	return () => video.removeEventListener("error", handler, true);
}
function mute(video) {
	if (!video) return;
	video.muted = true;
	video.defaultMuted = true;
}
//#endregion
//#region src/features/livechat/LauncherButton.jsx
function LauncherButton({ unread = 0, onOpen, buttonRef, avatar = true, arrive = false }) {
	const [phase, setPhase] = useState("avatar");
	const [ready, setReady] = useState(false);
	const [failed, setFailed] = useState(false);
	const [tabHidden, setTabHidden] = useState(() => typeof document !== "undefined" && document.hidden);
	const videoRef = useRef(null);
	const useVideo = avatar && !failed;
	const shown = useVideo && ready ? phase : "chat";
	useEffect(() => {
		const onVisibility = () => setTabHidden(document.hidden);
		document.addEventListener("visibilitychange", onVisibility);
		return () => document.removeEventListener("visibilitychange", onVisibility);
	}, []);
	useEffect(() => {
		const video = videoRef.current;
		if (!video) return void 0;
		mute(video);
		const onSeeked = () => {
			if (video.currentTime >= 3.95) setReady(true);
		};
		const toStart = () => {
			if (video.currentTime < 3.95) video.currentTime = 4;
			else onSeeked();
		};
		video.addEventListener("loadedmetadata", toStart);
		video.addEventListener("seeked", onSeeked);
		const stopWatching = watchSources(video, () => setFailed(true));
		const stopLooping = keepLooping(video);
		if (video.readyState >= 1) toStart();
		return () => {
			video.removeEventListener("loadedmetadata", toStart);
			video.removeEventListener("seeked", onSeeked);
			stopWatching();
			stopLooping();
		};
	}, [useVideo]);
	const shouldPlay = useVideo && ready && !tabHidden && phase !== "chat";
	useEffect(() => {
		const video = videoRef.current;
		if (!video) return;
		if (!shouldPlay) {
			video.pause();
			return;
		}
		video.play().catch((error) => {
			if (error?.name === "NotAllowedError") setFailed(true);
		});
	}, [shouldPlay]);
	useEffect(() => {
		if (!useVideo || tabHidden || phase === "avatar" && !ready) return void 0;
		const { next, ms } = nextStep(phase);
		const timer = setTimeout(() => setPhase(next), ms);
		return () => clearTimeout(timer);
	}, [
		useVideo,
		tabHidden,
		phase,
		ready
	]);
	return /* @__PURE__ */ jsxs("button", {
		ref: buttonRef,
		type: "button",
		className: `lcw-launcher lcw-launcher--round lcw-ph-${shown}${arrive ? " lcw-launcher--arrive" : ""}`,
		onClick: onOpen,
		"aria-label": "Open chat",
		"aria-expanded": "false",
		children: [
			useVideo && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("span", {
				className: "lcw-gr-cav",
				"aria-hidden": "true",
				children: [/* @__PURE__ */ jsxs("video", {
					ref: videoRef,
					muted: true,
					playsInline: true,
					preload: "auto",
					poster: POSTER_SRC,
					tabIndex: -1,
					children: [/* @__PURE__ */ jsx("source", {
						src: WEBM_SRC,
						type: "video/webm; codecs=\"vp9\""
					}), /* @__PURE__ */ jsx("source", {
						src: MP4_SRC,
						type: "video/mp4"
					})]
				}), /* @__PURE__ */ jsxs("span", {
					className: "lcw-gr-live",
					children: [/* @__PURE__ */ jsx("i", {}), "LIVE"]
				})]
			}), /* @__PURE__ */ jsxs("svg", {
				className: "lcw-gr-ring",
				viewBox: "0 0 72 72",
				"aria-hidden": "true",
				focusable: "false",
				children: [/* @__PURE__ */ jsx("circle", {
					className: "lcw-gr-track",
					cx: "36",
					cy: "36",
					r: "34"
				}), /* @__PURE__ */ jsx("circle", {
					className: "lcw-gr-prog",
					cx: "36",
					cy: "36",
					r: "34"
				})]
			})] }),
			/* @__PURE__ */ jsx("svg", {
				className: "lcw-gr-chatico",
				width: "30",
				height: "30",
				viewBox: "0 0 24 24",
				fill: "none",
				"aria-hidden": "true",
				focusable: "false",
				children: /* @__PURE__ */ jsx("path", {
					d: "M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v9.5A1.5 1.5 0 0 1 19 17h-5.2l-2.3 2.8L9.2 17H5a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 5 4.5z",
					stroke: "currentColor",
					strokeWidth: "2.4",
					strokeLinejoin: "round"
				})
			}),
			unread > 0 && /* @__PURE__ */ jsx("span", {
				className: "lcw-badge",
				children: unread
			})
		]
	});
}
//#endregion
//#region src/features/livechat/composerBox.js
function fitTextarea(el, maxPx) {
	if (!el) return 0;
	el.style.height = "auto";
	const wanted = el.scrollHeight;
	const height = Math.min(wanted, maxPx);
	el.style.height = `${height}px`;
	el.style.overflowY = wanted > maxPx ? "auto" : "hidden";
	return height;
}
var isCoarsePointer = () => typeof window !== "undefined" && Boolean(window.matchMedia?.("(pointer: coarse)").matches);
function enterSends({ key, shiftKey = false, isComposing = false }, coarse = false) {
	return key === "Enter" && !shiftKey && !isComposing && !coarse;
}
//#endregion
//#region src/features/livechat/DoctorGreeter.jsx
var EASE = "cubic-bezier(.55,0,.25,1)";
var TICK_MS = 250;
var SendIcon = () => /* @__PURE__ */ jsx("svg", {
	width: "20",
	height: "20",
	viewBox: "0 0 24 24",
	fill: "none",
	"aria-hidden": "true",
	focusable: "false",
	children: /* @__PURE__ */ jsx("path", {
		d: "M12 19V5M5.5 11.5L12 5l6.5 6.5",
		stroke: "currentColor",
		strokeWidth: "2.2",
		strokeLinecap: "round",
		strokeLinejoin: "round"
	})
});
function DoctorGreeter({ stage, video = true, introKind = "alpha", unread = 0, text, setText, onOpen, onSettled }) {
	const [mode, setMode] = useState(stage === "intro" ? "intro" : "compact");
	const [pillShown, setPillShown] = useState(false);
	const [playing, setPlaying] = useState(false);
	const [arrive, setArrive] = useState(false);
	const [popIn] = useState(() => stage !== "intro");
	const introVideoRef = useRef(null);
	const docRef = useRef(null);
	const slotRef = useRef(null);
	const inputRef = useRef(null);
	const circRef = useRef(null);
	const focusedRef = useRef(false);
	const [focused, setFocused] = useState(false);
	const textRef = useRef(text);
	const refocusRef = useRef(false);
	textRef.current = text;
	const away = mode === "intro" && !pillShown;
	useEffect(() => {
		if (mode === "intro") markIntroPlayed();
	}, []);
	useEffect(() => {
		if (stage !== "intro" && mode === "intro") setMode("compact");
	}, [stage, mode]);
	const toCompact = () => {
		setMode("compact");
		onSettled?.();
	};
	useEffect(() => {
		if (mode !== "intro") return void 0;
		const el = introVideoRef.current;
		if (!el) return void 0;
		mute(el);
		let started = false;
		let shown = false;
		const giveUp = () => {
			if (!started) toCompact();
		};
		const start = () => {
			el.play().catch(giveUp);
		};
		const reveal = () => {
			if (shown || !started) return;
			shown = true;
			setPlaying(true);
		};
		const onPlaying = () => {
			started = true;
			clearTimeout(timer);
			if (typeof el.requestVideoFrameCallback === "function") el.requestVideoFrameCallback(reveal);
			else if (el.currentTime > 0) reveal();
		};
		const onTime = () => {
			if (!shown && el.currentTime > 0) reveal();
			if (shown && el.currentTime >= 3.2) setPillShown(true);
		};
		const onVisibility = () => {
			if (document.hidden) el.pause();
			else if (started) el.play().catch(() => {});
			else start();
		};
		const timer = setTimeout(() => {
			if (!document.hidden) giveUp();
		}, START_TIMEOUT_MS);
		el.addEventListener("playing", onPlaying);
		el.addEventListener("timeupdate", onTime);
		document.addEventListener("visibilitychange", onVisibility);
		const stopWatching = watchSources(el, () => toCompact());
		const stopLooping = keepLooping(el);
		if (el.readyState >= 3) start();
		else el.addEventListener("canplay", start, { once: true });
		return () => {
			clearTimeout(timer);
			el.removeEventListener("playing", onPlaying);
			el.removeEventListener("timeupdate", onTime);
			el.removeEventListener("canplay", start);
			document.removeEventListener("visibilitychange", onVisibility);
			stopWatching();
			stopLooping();
			el.pause();
		};
	}, [mode]);
	useEffect(() => {
		if (mode !== "intro" || !playing) return void 0;
		let elapsed = 0;
		const timer = setInterval(() => {
			if (document.hidden || focusedRef.current || textRef.current.trim()) return;
			elapsed += TICK_MS;
			if (elapsed >= 1e4) {
				clearInterval(timer);
				setMode("fly");
			}
		}, TICK_MS);
		return () => clearInterval(timer);
	}, [mode, playing]);
	useLayoutEffect(() => {
		if (mode !== "fly") return void 0;
		const doc = docRef.current;
		const slot = slotRef.current;
		const animations = [];
		let done = false;
		const finish = () => {
			if (done) return;
			done = true;
			clearTimeout(timer);
			refocusRef.current = Boolean(doc && document.activeElement === doc);
			setArrive(true);
			toCompact();
		};
		const timer = setTimeout(finish, 810);
		if (!doc || !slot || typeof doc.animate !== "function") {
			finish();
			return () => clearTimeout(timer);
		}
		const d = doc.getBoundingClientRect();
		const c = slot.getBoundingClientRect();
		const dx = c.left + c.width / 2 - (d.left + d.width * CHAR_CENTER);
		const dy = c.top + c.height / 2 - (d.top + d.height * .54);
		const scale = c.width / (d.width * .9);
		doc.style.transformOrigin = `${CHAR_CENTER * 100}% 54%`;
		const move = doc.animate([{ transform: "none" }, { transform: `translate(${dx}px, ${dy}px) scale(${scale})` }], {
			duration: 750,
			easing: EASE,
			fill: "forwards"
		});
		animations.push(move, doc.animate([{ opacity: 1 }, { opacity: 0 }], {
			duration: 200,
			delay: 620,
			fill: "forwards"
		}));
		move.finished.then(finish, () => {});
		return () => {
			done = true;
			clearTimeout(timer);
			animations.forEach((animation) => animation.cancel());
		};
	}, [mode]);
	useLayoutEffect(() => {
		if (mode === "compact" && refocusRef.current) {
			refocusRef.current = false;
			circRef.current?.focus();
		}
	}, [mode]);
	useEffect(() => {
		const vv = window.visualViewport;
		if (!focused || !vv) return void 0;
		const root = document.documentElement;
		const update = () => root.style.setProperty("--lcw-kb", `${Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))}px`);
		update();
		vv.addEventListener("resize", update);
		vv.addEventListener("scroll", update);
		return () => {
			vv.removeEventListener("resize", update);
			vv.removeEventListener("scroll", update);
			root.style.removeProperty("--lcw-kb");
		};
	}, [focused]);
	useLayoutEffect(() => {
		fitTextarea(inputRef.current, 132);
	}, [text, mode]);
	const open = () => onOpen(text.trim());
	const typing = text.trim().length > 0;
	return /* @__PURE__ */ jsxs("div", {
		className: `lcw-gr-mini${popIn ? " is-pop" : ""}`,
		style: { "--gr-shift": `18px` },
		children: [
			/* @__PURE__ */ jsxs("form", {
				className: `lcw-gr-minif${away ? " is-away" : ""}${typing ? " is-typing" : ""}`,
				autoComplete: "off",
				inert: away,
				onSubmit: (event) => {
					event.preventDefault();
					if (!text.trim()) inputRef.current?.focus();
					else open();
				},
				children: [/* @__PURE__ */ jsx("textarea", {
					ref: inputRef,
					rows: 1,
					value: text,
					maxLength: 500,
					"data-lenis-prevent": true,
					enterKeyHint: "send",
					placeholder: "Write a message…",
					"aria-label": "Write a message",
					autoComplete: "off",
					onChange: (event) => setText(event.target.value),
					onFocus: () => {
						focusedRef.current = true;
						setFocused(true);
					},
					onBlur: () => {
						focusedRef.current = false;
						setFocused(false);
					},
					onKeyDown: (event) => {
						if (event.key === "Escape") event.currentTarget.blur();
						if (enterSends({
							key: event.key,
							shiftKey: event.shiftKey,
							isComposing: event.nativeEvent?.isComposing
						}, isCoarsePointer())) {
							event.preventDefault();
							event.currentTarget.form?.requestSubmit();
						}
					}
				}), /* @__PURE__ */ jsx("button", {
					type: "submit",
					"aria-label": "Send message",
					children: /* @__PURE__ */ jsx(SendIcon, {})
				})]
			}),
			/* @__PURE__ */ jsx("span", {
				ref: slotRef,
				className: `lcw-gr-slot${mode === "fly" ? " is-hidden" : ""}`,
				children: mode !== "intro" && /* @__PURE__ */ jsx(LauncherButton, {
					buttonRef: circRef,
					unread,
					avatar: video,
					arrive,
					onOpen: open
				})
			}),
			mode !== "compact" && /* @__PURE__ */ jsx("button", {
				ref: docRef,
				type: "button",
				className: `lcw-gr-doc${introKind === "ios" ? " lcw-gr-doc--ios" : ""}${playing ? " is-playing" : ""}`,
				onClick: open,
				"aria-label": "Open chat",
				"aria-expanded": "false",
				children: introKind === "ios" ? /* @__PURE__ */ jsx("video", {
					ref: introVideoRef,
					muted: true,
					playsInline: true,
					preload: "auto",
					"aria-hidden": "true",
					tabIndex: -1,
					disablePictureInPicture: true,
					disableRemotePlayback: true,
					children: /* @__PURE__ */ jsx("source", {
						src: IOS_MP4_SRC,
						type: "video/mp4"
					})
				}) : /* @__PURE__ */ jsx("video", {
					ref: introVideoRef,
					muted: true,
					playsInline: true,
					preload: "auto",
					"aria-hidden": "true",
					tabIndex: -1,
					disablePictureInPicture: true,
					disableRemotePlayback: true,
					children: /* @__PURE__ */ jsx("source", {
						src: ALPHA_WEBM_SRC,
						type: "video/webm; codecs=\"vp9\""
					})
				})
			})
		]
	});
}
//#endregion
//#region src/features/livechat/timeline.js
function buildTimeline(messages = [], outbox = [], { skewMs = 12e4 } = {}) {
	const items = messages.map((message) => ({
		kind: "message",
		key: message.id,
		message
	}));
	const claimed = /* @__PURE__ */ new Set();
	for (const entry of outbox) {
		const sentAt = Date.parse(entry.at) || 0;
		const saved = messages.find((m) => m.sender === "patient" && !claimed.has(m.id) && m.text === entry.text && (Date.parse(m.at) || 0) >= sentAt - skewMs);
		if (saved) {
			claimed.add(saved.id);
			continue;
		}
		items.push({
			kind: "outbox",
			key: entry.id,
			entry
		});
	}
	return items;
}
//#endregion
//#region src/features/livechat/EndChatDialog.jsx
function EndChatDialog({ onEnd, onCancel }) {
	const [clear, setClear] = useState(false);
	const [busy, setBusy] = useState(false);
	const titleId = useId();
	return /* @__PURE__ */ jsx("div", {
		className: "lcw-dialog-backdrop",
		onClick: onCancel,
		children: /* @__PURE__ */ jsxs("div", {
			className: "lcw-dialog",
			role: "dialog",
			"aria-modal": "true",
			"aria-labelledby": titleId,
			onClick: (event) => event.stopPropagation(),
			children: [
				/* @__PURE__ */ jsx("h3", {
					id: titleId,
					children: "End this chat?"
				}),
				/* @__PURE__ */ jsxs("label", {
					className: "lcw-dialog-check",
					children: [/* @__PURE__ */ jsx("input", {
						type: "checkbox",
						checked: clear,
						onChange: (event) => setClear(event.target.checked)
					}), /* @__PURE__ */ jsx("span", { children: "Also clear this chat from this device" })]
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "lcw-dialog-actions",
					children: [/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "lcw-dialog-cancel",
						onClick: onCancel,
						disabled: busy,
						children: "Cancel"
					}), /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "lcw-dialog-end",
						disabled: busy,
						onClick: async () => {
							setBusy(true);
							await onEnd(clear);
						},
						children: "End chat"
					})]
				})
			]
		})
	});
}
//#endregion
//#region src/features/livechat/InviteBubble.jsx
function InviteBubble({ agentName, onReply, onLater }) {
	const name = agentName || "Our team";
	return /* @__PURE__ */ jsxs("div", {
		className: "lcw-peek",
		role: "alertdialog",
		"aria-label": "New message from Humancare Connect support",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "lcw-peek-head",
				children: [/* @__PURE__ */ jsx("span", {
					className: "lcw-av lcw-av--xs",
					children: String(name).slice(0, 2).toUpperCase()
				}), /* @__PURE__ */ jsxs("span", { children: [name, " · Humancare Connect support"] })]
			}),
			/* @__PURE__ */ jsxs("p", { children: [name, " from Humancare Connect support sent you a message"] }),
			/* @__PURE__ */ jsxs("div", {
				className: "lcw-peek-actions",
				children: [/* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: onLater,
					children: "Later"
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "is-go",
					onClick: onReply,
					children: "Reply"
				})]
			})
		]
	});
}
//#endregion
//#region src/features/livechat/QuickOptions.jsx
var svg = (children, fill = "none") => /* @__PURE__ */ jsx("svg", {
	viewBox: "0 0 24 24",
	fill,
	stroke: fill === "none" ? "currentColor" : "none",
	strokeWidth: "1.8",
	"aria-hidden": "true",
	children
});
var ICONS = {
	stethoscope: svg(/* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx("rect", {
			x: "4",
			y: "3",
			width: "16",
			height: "18",
			rx: "2"
		}),
		/* @__PURE__ */ jsx("circle", {
			cx: "12",
			cy: "10",
			r: "2.5"
		}),
		/* @__PURE__ */ jsx("path", { d: "M8 17c.6-2 2.1-3 4-3s3.4 1 4 3" })
	] })),
	pill: svg(/* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("rect", {
		x: "6",
		y: "3",
		width: "12",
		height: "4",
		rx: "1"
	}), /* @__PURE__ */ jsx("path", { d: "M5 10h14M5 14h14M5 18h14" })] })),
	clipboard: svg(/* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("circle", {
		cx: "12",
		cy: "12",
		r: "9"
	}), /* @__PURE__ */ jsx("path", { d: "M12 7v6M12 16.5v.5" })] })),
	document: svg(/* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("path", { d: "M6 3h8l4 4v14H6z" }), /* @__PURE__ */ jsx("path", { d: "M14 3v4h4" })] })),
	dots: svg(/* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("circle", {
		cx: "12",
		cy: "12",
		r: "10",
		fill: "currentColor",
		stroke: "none"
	}), /* @__PURE__ */ jsx("text", {
		x: "12",
		y: "16.5",
		textAnchor: "middle",
		fontSize: "13",
		fontWeight: "700",
		fill: "#fff",
		fontFamily: "Inter",
		children: "?"
	})] }), "currentColor"),
	agent: svg(/* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx("path", { d: "M4 14v-2a8 8 0 0 1 16 0v2" }),
		/* @__PURE__ */ jsx("rect", {
			x: "3",
			y: "13",
			width: "4",
			height: "6",
			rx: "1.5"
		}),
		/* @__PURE__ */ jsx("rect", {
			x: "17",
			y: "13",
			width: "4",
			height: "6",
			rx: "1.5"
		}),
		/* @__PURE__ */ jsx("path", { d: "M19 19c0 1.5-2 2.5-5 2.5" })
	] }))
};
function QuickOptions({ options, onPick, disabled }) {
	if (!options?.length) return null;
	return /* @__PURE__ */ jsx("div", {
		className: "lcw-opts",
		role: "group",
		"aria-label": "Quick options",
		children: options.map((option) => /* @__PURE__ */ jsxs("button", {
			type: "button",
			className: `lcw-opt${option.key === "live" ? " lcw-opt--live" : ""}`,
			onClick: () => onPick(option.key),
			disabled,
			children: [
				ICONS[option.icon] || ICONS.dots,
				/* @__PURE__ */ jsx("span", {
					className: "lcw-opt-label",
					children: option.label
				}),
				/* @__PURE__ */ jsx("span", {
					className: "lcw-opt-chev",
					"aria-hidden": "true",
					children: "›"
				})
			]
		}, option.key))
	});
}
//#endregion
//#region src/features/livechat/RatingCard.jsx
function RatingCard({ rating, canRate, onRate }) {
	const [hover, setHover] = useState(0);
	const [sending, setSending] = useState(false);
	if (rating) return /* @__PURE__ */ jsxs("div", {
		className: "lcw-rating",
		role: "status",
		children: ["Thanks for your feedback! ", /* @__PURE__ */ jsx("span", {
			className: "lcw-stars-done",
			children: "★".repeat(rating.stars)
		})]
	});
	if (!canRate) return null;
	return /* @__PURE__ */ jsxs("div", {
		className: "lcw-rating",
		children: ["How did we do?", /* @__PURE__ */ jsx("div", {
			className: "lcw-stars",
			onMouseLeave: () => setHover(0),
			children: [
				1,
				2,
				3,
				4,
				5
			].map((n) => /* @__PURE__ */ jsx("button", {
				type: "button",
				className: n <= hover ? "is-on" : "",
				"aria-label": `${n} star${n === 1 ? "" : "s"}`,
				disabled: sending,
				onMouseEnter: () => setHover(n),
				onFocus: () => setHover(n),
				onClick: async () => {
					setSending(true);
					await onRate(n);
					setSending(false);
				},
				children: "★"
			}, n))
		})]
	});
}
//#endregion
//#region src/features/livechat/chime.js
var CHIME_MIN_GAP_MS = 1500;
var CLAIM_KEY = "hcLiveChatChimeClaim";
var JOINED_LINE = /\bjoined the chat$/i;
var RESOLVED_LINE = /^chat resolved$/i;
function isChimeMessage(message) {
	if (!message) return false;
	if (message.sender === "ai" || message.sender === "agent") return true;
	if (message.sender === "system") {
		const text = String(message.text || "").trim();
		return JOINED_LINE.test(text) || RESOLVED_LINE.test(text);
	}
	return false;
}
function createChimeGate({ now = () => Date.now(), minGapMs = CHIME_MIN_GAP_MS } = {}) {
	let last = -Infinity;
	return { allow() {
		const t = now();
		if (t - last < minGapMs) return false;
		last = t;
		return true;
	} };
}
function claimChime(id, { storage, now = () => Date.now() } = {}) {
	let area = storage;
	try {
		area || (area = window.localStorage);
	} catch {
		return true;
	}
	try {
		const t = now();
		const raw = area.getItem("hcLiveChatChimeClaim") || "";
		const at = raw.lastIndexOf("|");
		if (at > 0 && raw.slice(0, at) === String(id) && t - Number(raw.slice(at + 1)) < 4e3) return false;
		const mine = `${id}|${t}`;
		area.setItem(CLAIM_KEY, mine);
		return area.getItem(CLAIM_KEY) === mine;
	} catch {
		return true;
	}
}
var audio = null;
var installed = false;
function installChimeUnlock() {
	if (installed || typeof window === "undefined") return;
	installed = true;
	const events = [
		"pointerdown",
		"keydown",
		"touchend"
	];
	const unlock = () => {
		try {
			const Ctx = window.AudioContext || window.webkitAudioContext;
			if (Ctx && !audio) audio = new Ctx();
			const resumed = audio?.resume?.();
			if (audio && audio.state === "running") events.forEach((name) => window.removeEventListener(name, unlock, true));
			else resumed?.then?.(() => audio.state === "running" && events.forEach((name) => window.removeEventListener(name, unlock, true))).catch?.(() => {});
		} catch {}
	};
	events.forEach((name) => window.addEventListener(name, unlock, true));
}
function playWidgetChime() {
	if (!audio || audio.state !== "running") return false;
	try {
		const start = audio.currentTime;
		[784, 988].forEach((freq, i) => {
			const osc = audio.createOscillator();
			const gain = audio.createGain();
			osc.type = "sine";
			osc.frequency.value = freq;
			const t = start + i * .12;
			gain.gain.setValueAtTime(1e-4, t);
			gain.gain.exponentialRampToValueAtTime(.1, t + .02);
			gain.gain.exponentialRampToValueAtTime(1e-4, t + .28);
			osc.connect(gain).connect(audio.destination);
			osc.start(t);
			osc.stop(t + .3);
		});
		return true;
	} catch {
		return false;
	}
}
//#endregion
//#region src/features/livechat/useLiveChat.js
var API_BASE = apiBaseOf("");
var SOCKET_URL = typeof window !== "undefined" ? window.location.origin : "";
var TOKEN_KEY = "hcLiveChatToken";
var ID_KEY = "hcLiveChatVisitorId";
var OPEN_KEY = "hcLiveChatOpen";
var INVITE_KEY = "hcLiveChatInviteDismissed";
var MAX_FILE_BYTES = 10 * 1024 * 1024;
var FILE_EXTENSIONS = [
	"pdf",
	"jpg",
	"jpeg",
	"png"
];
var FILE_TYPES = [
	"application/pdf",
	"image/jpeg",
	"image/png"
];
var UPLOAD_ERRORS = {
	file_too_large: "That file is over 10 MB. Please send a smaller file.",
	unsupported_type: "Only PDF, JPG or PNG files can be sent.",
	extension_mismatch: "That file doesn't look like a PDF, JPG or PNG. Please check it and try again.",
	empty_file: "That file is empty.",
	too_many_files: "You've reached the limit of files for this chat. Please email support@humancareconnect.co.",
	rate_limited: "You're sending files too quickly. Please wait a few minutes.",
	no_conversation: "We couldn't find your chat. Please try again.",
	unauthorized: "Please fill in your details to start the chat.",
	blocked: "Chat is not available right now.",
	storage_failed: "We couldn't save that file. Please try again.",
	storage_not_configured: "File sharing isn't available right now. Please email support@humancareconnect.co."
};
function linkProblem(err, verb) {
	if (err?.code === "storage_not_configured") return UPLOAD_ERRORS.storage_not_configured;
	return `We couldn't ${verb} that file. Please try again in a moment.`;
}
function fileProblem(file) {
	if (!file) return "Choose a file first.";
	const extension = String(file.name || "").split(".").pop().toLowerCase();
	if (!FILE_EXTENSIONS.includes(extension) || file.type && !FILE_TYPES.includes(file.type)) return UPLOAD_ERRORS.unsupported_type;
	if (file.size > MAX_FILE_BYTES) return UPLOAD_ERRORS.file_too_large;
	if (file.size === 0) return UPLOAD_ERRORS.empty_file;
	return "";
}
var store = {
	get(key, area = "local") {
		try {
			return (area === "session" ? sessionStorage : localStorage).getItem(key) || "";
		} catch {
			return "";
		}
	},
	set(key, value, area = "local") {
		try {
			(area === "session" ? sessionStorage : localStorage).setItem(key, value);
		} catch {}
	},
	remove(key, area = "local") {
		try {
			(area === "session" ? sessionStorage : localStorage).removeItem(key);
		} catch {}
	}
};
var startDetails = () => {
	let tz = "";
	try {
		tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
	} catch {
		tz = "";
	}
	const consent = store.get("cookieConsent");
	return {
		path: window.location.pathname,
		title: document.title || "",
		tz,
		cookies: consent === "accepted" ? "accepted" : consent === "rejected" ? "declined" : "unknown"
	};
};
var AI_TYPING_MAX_MS = 25e3;
var ERRORS = {
	rate_limited: "You're sending messages too quickly. Please wait a moment.",
	message_too_long: "Messages can be up to 1,000 characters.",
	empty_message: "",
	chat_limit: "You've reached today's chat limit. Please try again tomorrow or email support@humancareconnect.co.",
	contact_required: "Please fill in your details to start the chat.",
	no_conversation: "We couldn't find your chat. Please try again.",
	server_error: "Something went wrong. Please try again."
};
function useLiveChat() {
	const [phase, setPhase] = useState(() => store.get(TOKEN_KEY) ? "loading" : "form");
	const [conversation, setConversation] = useState(null);
	const [firstName, setFirstName] = useState("");
	const [aiTyping, setAiTyping] = useState(false);
	const [agentTyping, setAgentTyping] = useState("");
	const [uploading, setUploading] = useState(false);
	const [outbox, setOutbox] = useState([]);
	const outboxSeq = useRef(0);
	const [invite, setInvite] = useState(() => {
		const pending = typeof window !== "undefined" ? window.__hcChatInvite : null;
		return pending && store.get(INVITE_KEY, "session") !== pending.conversationId ? pending : null;
	});
	const [connection, setConnection] = useState("connecting");
	const [notice, setNotice] = useState("");
	const [limitReached, setLimitReached] = useState(false);
	const [unread, setUnread] = useState(0);
	const [open, setOpenState] = useState(() => store.get(OPEN_KEY, "session") === "1");
	const socketRef = useRef(null);
	const connectingRef = useRef(null);
	const openRef = useRef(open);
	useEffect(() => {
		openRef.current = open;
	}, [open]);
	const chimeGate = useRef(createChimeGate());
	const chimedIds = useRef(/* @__PURE__ */ new Set());
	const conversationRef = useRef(null);
	useEffect(() => {
		conversationRef.current = conversation;
	}, [conversation]);
	useEffect(() => {
		installChimeUnlock();
	}, []);
	const chime = useCallback((key) => {
		if (chimedIds.current.has(key)) return;
		chimedIds.current.add(key);
		if (chimedIds.current.size > 200) chimedIds.current = new Set([...chimedIds.current].slice(-100));
		if (!chimeGate.current.allow() || !claimChime(key)) return;
		playWidgetChime();
	}, []);
	const setOpen = useCallback((value) => {
		setOpenState(value);
		store.set(OPEN_KEY, value ? "1" : "0", "session");
		if (value) setUnread(0);
	}, []);
	const emit = useCallback((event, payload) => new Promise((resolve) => {
		const socket = socketRef.current;
		if (!socket) return resolve({
			ok: false,
			error: "server_error"
		});
		const timer = setTimeout(() => resolve({
			ok: false,
			error: "server_error"
		}), 15e3);
		const done = (reply) => {
			clearTimeout(timer);
			resolve(reply || {
				ok: false,
				error: "server_error"
			});
		};
		if (payload === void 0) socket.emit(event, done);
		else socket.emit(event, payload, done);
	}), []);
	const resume = useCallback(async (announce = false) => {
		const res = await emit("chat:resume");
		if (res.needContact) {
			store.remove(TOKEN_KEY);
			setPhase("form");
			return;
		}
		if (res.ok) {
			const before = conversationRef.current;
			if (announce && before && res.conversation?.conversationId === before.conversationId) {
				const known = new Set(before.messages.map((m) => m.id));
				const fresh = (res.conversation.messages || []).filter((m) => !known.has(m.id) && isChimeMessage(m));
				if (fresh.length) chime(`resume-${fresh[fresh.length - 1].id}`);
			}
			setFirstName(res.firstName || "");
			setConversation(res.conversation || null);
			setPhase("chat");
		}
	}, [emit, chime]);
	const connect = useCallback(() => {
		if (socketRef.current) return connectingRef.current;
		const token = store.get(TOKEN_KEY);
		if (!token) return Promise.reject(/* @__PURE__ */ new Error("no token"));
		connectingRef.current = (async () => {
			const { io } = await import("socket.io-client");
			const socket = io(`${SOCKET_URL}/livechat`, {
				path: "/socket.io/",
				transports: ["websocket", "polling"],
				auth: {
					chatToken: token,
					referrer: document.referrer || ""
				},
				withCredentials: false,
				reconnectionDelay: 1500,
				reconnectionDelayMax: 2e4
			});
			socketRef.current = socket;
			socket.on("chat:message", ({ conversationId, message }) => {
				const shown = conversationRef.current;
				if (shown && shown.conversationId === conversationId && !shown.messages.some((m) => m.id === message.id) && isChimeMessage(message)) chime(message.id);
				setConversation((current) => {
					if (!current || current.conversationId !== conversationId) return current;
					if (current.messages.some((m) => m.id === message.id)) return current;
					return {
						...current,
						messages: [...current.messages, message]
					};
				});
				if (message.sender === "agent") setAgentTyping("");
				if (message.sender !== "patient") setAiTyping(false);
				if (message.sender !== "patient" && !openRef.current) setUnread((n) => n + 1);
			});
			socket.on("chat:state", (state) => setConversation(state));
			socket.on("chat:typing", ({ from, typing, name }) => {
				if (from === "ai") setAiTyping(Boolean(typing));
				if (from === "agent") setAgentTyping(typing ? name || "Support" : "");
			});
			let first = true;
			socket.on("connect", () => {
				setConnection("online");
				if (!first) resume(true);
				first = false;
			});
			socket.on("disconnect", () => setConnection("offline"));
			socket.on("connect_error", (err) => {
				if (String(err?.message).includes("invalid_token") || String(err?.message).includes("Invalid namespace")) {
					socket.close();
					socketRef.current = null;
					connectingRef.current = null;
					if (String(err.message).includes("invalid_token")) {
						store.remove(TOKEN_KEY);
						setPhase("form");
					}
				}
			});
			await new Promise((resolve, reject) => {
				const timer = setTimeout(() => reject(/* @__PURE__ */ new Error("connect timeout")), 1e4);
				socket.once("connect", () => {
					clearTimeout(timer);
					resolve();
				});
			});
		})();
		connectingRef.current.catch(() => {
			connectingRef.current = null;
		});
		return connectingRef.current;
	}, [resume, chime]);
	useEffect(() => {
		if (!store.get(TOKEN_KEY)) return void 0;
		let cancelled = false;
		connect().then(() => cancelled ? null : resume()).catch(() => setPhase((p) => p === "loading" ? "chat" : p));
		return () => {
			cancelled = true;
		};
	}, [connect, resume]);
	useEffect(() => () => {
		socketRef.current?.close();
		socketRef.current = null;
		connectingRef.current = null;
	}, []);
	const startedRef = useRef(false);
	useEffect(() => {
		if (!open || phase !== "chat" || conversation || startedRef.current) return;
		startedRef.current = true;
		emit("chat:start", startDetails()).then((res) => {
			startedRef.current = false;
			if (res.ok) setConversation(res.conversation);
			else if (res.error === "chat_limit") setLimitReached(true);
			else setNotice(ERRORS[res.error] || ERRORS.server_error);
		});
	}, [
		open,
		phase,
		conversation,
		emit
	]);
	const submitContact = useCallback(async ({ name, email, phone, hcRefNote, aiNoticeAccepted }) => {
		let body;
		try {
			const res = await fetch(`${API_BASE}/api/livechat/contact`, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({
					name,
					email,
					phone,
					hcRefNote,
					...aiNoticeAccepted ? { aiNoticeAccepted: true } : {},
					visitorId: store.get(ID_KEY) || void 0
				})
			});
			body = await res.json().catch(() => ({}));
			if (res.status === 429) return {
				ok: false,
				errors: { form: "Too many attempts. Please wait a few minutes and try again." }
			};
		} catch {
			return {
				ok: false,
				errors: { form: "We couldn't reach the server. Please check your connection and try again." }
			};
		}
		if (!body.ok) return {
			ok: false,
			errors: body.errors || { form: ERRORS.server_error }
		};
		if (!body.token) return {
			ok: false,
			errors: { form: "Something went wrong. Please reload the page and try again." }
		};
		store.set(TOKEN_KEY, body.token);
		store.set(ID_KEY, body.visitorId);
		setFirstName(body.firstName || "");
		try {
			await connect();
			await resume();
		} catch {
			return {
				ok: false,
				errors: { form: "We couldn't start the chat. Please try again." }
			};
		}
		return { ok: true };
	}, [connect, resume]);
	const waitOnline = useCallback(async (maxMs = 8e3) => {
		const until = Date.now() + maxMs;
		while (Date.now() < until && !socketRef.current?.connected) await new Promise((resolve) => setTimeout(resolve, 250));
	}, []);
	const send = useCallback(async (text, retryId) => {
		setNotice("");
		const id = retryId || `out-${Date.now()}-${outboxSeq.current += 1}`;
		setOutbox((list) => retryId ? list.map((m) => m.id === id ? {
			...m,
			status: "sending"
		} : m) : [...list, {
			id,
			text,
			at: (/* @__PURE__ */ new Date()).toISOString(),
			status: "sending"
		}]);
		await waitOnline();
		let res = await emit("chat:message", { text });
		if (!res.ok && res.error === "no_conversation") {
			const started = await emit("chat:start", startDetails());
			if (started.ok) {
				setConversation(started.conversation);
				res = await emit("chat:message", { text });
			}
		}
		if (res.ok) setOutbox((list) => list.filter((m) => m.id !== id));
		else {
			setOutbox((list) => list.map((m) => m.id === id ? {
				...m,
				status: "failed"
			} : m));
			setNotice(ERRORS[res.error] ?? ERRORS.server_error);
		}
		return Boolean(res.ok);
	}, [emit, waitOnline]);
	const retrySend = useCallback((id) => {
		const failed = outbox.find((m) => m.id === id && m.status === "failed");
		if (failed) send(failed.text, id);
	}, [outbox, send]);
	useEffect(() => {
		if (!aiTyping) return void 0;
		const timer = setTimeout(() => setAiTyping(false), AI_TYPING_MAX_MS);
		return () => clearTimeout(timer);
	}, [aiTyping]);
	const pickOption = useCallback(async (key) => {
		setNotice("");
		const res = await emit("chat:option", { key });
		if (!res.ok) setNotice(ERRORS[res.error] ?? ERRORS.server_error);
	}, [emit]);
	const endChat = useCallback(async (clear) => {
		await emit("chat:end", { clear: Boolean(clear) });
		if (clear) {
			store.remove(TOKEN_KEY);
			store.remove(ID_KEY);
			store.remove(OPEN_KEY, "session");
			store.remove(INVITE_KEY, "session");
			socketRef.current?.close();
			socketRef.current = null;
			connectingRef.current = null;
			setConversation(null);
			setOutbox([]);
			setFirstName("");
			setUnread(0);
			setNotice("");
			setPhase("form");
		}
		setOpen(false);
	}, [emit, setOpen]);
	const rate = useCallback(async (stars) => {
		setNotice("");
		const res = await emit("chat:rate", { stars });
		if (!res.ok) setNotice(res.error === "already_rated" || res.error === "nothing_to_rate" ? "" : ERRORS.server_error);
		return Boolean(res.ok);
	}, [emit]);
	const uploadFile = useCallback(async (file) => {
		setNotice("");
		const problem = fileProblem(file);
		if (problem) {
			setNotice(problem);
			return false;
		}
		setUploading(true);
		try {
			const form = new FormData();
			form.append("file", file);
			const res = await fetch(`${API_BASE}/api/livechat/upload`, {
				method: "POST",
				headers: { authorization: `Bearer ${store.get(TOKEN_KEY)}` },
				body: form
			});
			const body = await res.json().catch(() => ({}));
			if (!res.ok || !body.ok) {
				setNotice(UPLOAD_ERRORS[body.error] || (res.status === 429 ? UPLOAD_ERRORS.rate_limited : "We couldn't send that file. Please try again."));
				return false;
			}
			return true;
		} catch {
			setNotice("We couldn't reach the server. Please check your connection and try again.");
			return false;
		} finally {
			setUploading(false);
		}
	}, []);
	const fileUrl = useCallback(async (file, purpose = "open") => {
		const res = await fetch(`${API_BASE}/api/livechat/files/${encodeURIComponent(file.id)}/url?purpose=${encodeURIComponent(purpose)}`, { headers: { authorization: `Bearer ${store.get(TOKEN_KEY)}` } });
		const body = await res.json().catch(() => ({}));
		if (!res.ok || !body.url) throw Object.assign(/* @__PURE__ */ new Error("no link"), { code: body.error || "" });
		return body.url;
	}, []);
	const openFile = useCallback(async (file) => {
		const tab = window.open("", "_blank");
		if (tab) tab.opener = null;
		try {
			const url = await fileUrl(file, "open");
			if (tab) tab.location.href = url;
			else setNotice("Your browser blocked the new tab. Please allow pop-ups to open the file.");
		} catch (err) {
			tab?.close();
			setNotice(linkProblem(err, "open"));
		}
	}, [fileUrl]);
	const downloadFile = useCallback(async (file) => {
		try {
			const url = await fileUrl(file, "download");
			const link = document.createElement("a");
			link.href = url;
			link.rel = "noopener";
			link.style.display = "none";
			document.body.appendChild(link);
			link.click();
			link.remove();
		} catch (err) {
			setNotice(linkProblem(err, "download"));
		}
	}, [fileUrl]);
	const dismissInvite = useCallback(() => {
		setInvite((current) => {
			if (current) store.set(INVITE_KEY, current.conversationId, "session");
			return null;
		});
	}, []);
	useEffect(() => {
		const onInvite = (event) => {
			const next = event.detail;
			if (next && store.get(INVITE_KEY, "session") !== next.conversationId) setInvite(next);
		};
		window.addEventListener("hc:chat-invite", onInvite);
		return () => window.removeEventListener("hc:chat-invite", onInvite);
	}, []);
	const talkToAgent = useCallback(async () => {
		setNotice("");
		const res = await emit("chat:agent");
		if (!res.ok) setNotice(ERRORS[res.error] ?? ERRORS.server_error);
	}, [emit]);
	const switchToAi = useCallback(async () => {
		setNotice("");
		const res = await emit("chat:switch-ai");
		if (!res.ok) setNotice(ERRORS[res.error] ?? ERRORS.server_error);
	}, [emit]);
	const typingTimer = useRef(null);
	const notifyTyping = useCallback(() => {
		const socket = socketRef.current;
		if (!socket) return;
		socket.emit("chat:typing", { typing: true });
		clearTimeout(typingTimer.current);
		typingTimer.current = setTimeout(() => socket.emit("chat:typing", { typing: false }), 1800);
	}, []);
	return {
		phase,
		conversation,
		firstName,
		aiTyping,
		agentTyping,
		uploading,
		outbox,
		retrySend,
		invite: conversation ? null : invite,
		connection,
		notice,
		limitReached,
		limitMessage: ERRORS.chat_limit,
		unread,
		open,
		setOpen,
		submitContact,
		send,
		pickOption,
		talkToAgent,
		switchToAi,
		endChat,
		rate,
		uploadFile,
		fileUrl,
		openFile,
		downloadFile,
		dismissInvite,
		notifyTyping,
		dismissNotice: () => setNotice("")
	};
}
//#endregion
//#region src/features/livechat/LiveChatWidget.jsx
var MAX_CHARS = 1e3;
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
var initialsOf = (name) => String(name || "").trim().slice(0, 2).toUpperCase() || "HS";
var AGENT_LINK = "#talk-to-live-agent";
function PageLinks({ links, onNavigate, onAgent, canRequestAgent }) {
	const navigate = useNavigate();
	const shown = (links || []).filter((link) => link.url !== AGENT_LINK || canRequestAgent);
	if (!shown.length) return null;
	return /* @__PURE__ */ jsx("div", {
		className: "lcw-links",
		children: shown.map((link) => link.url === AGENT_LINK ? /* @__PURE__ */ jsxs("button", {
			type: "button",
			className: "lcw-link",
			onClick: onAgent,
			children: [/* @__PURE__ */ jsx("span", { children: link.title }), /* @__PURE__ */ jsx("span", {
				"aria-hidden": "true",
				children: "→"
			})]
		}, link.url) : /* @__PURE__ */ jsxs("a", {
			className: "lcw-link",
			href: link.url,
			onClick: (event) => {
				if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
				event.preventDefault();
				navigate(link.url);
				onNavigate?.();
			},
			children: [/* @__PURE__ */ jsx("span", { children: link.title }), /* @__PURE__ */ jsx("span", {
				"aria-hidden": "true",
				children: link.url.startsWith("/appointment-booking") ? "Book →" : "Learn more & book →"
			})]
		}, link.url))
	});
}
function Message({ message, aiName, onNavigate, files, onAgent, canRequestAgent }) {
	if (message.sender === "system") return /* @__PURE__ */ jsx("div", {
		className: "lcw-sys",
		children: message.text
	});
	if (message.sender === "patient") return /* @__PURE__ */ jsxs("div", {
		className: "lcw-msg lcw-msg--right",
		children: [message.file ? /* @__PURE__ */ jsx(FileBubble, {
			file: message.file,
			getUrl: files.url,
			onOpen: files.open,
			onDownload: files.download,
			prefix: "lcw"
		}) : message.text, /* @__PURE__ */ jsx("span", {
			className: "lcw-meta",
			children: timeOf(message.at)
		})]
	});
	const isAgent = message.sender === "agent";
	return /* @__PURE__ */ jsxs("div", {
		className: "lcw-bot",
		children: [/* @__PURE__ */ jsx("span", {
			className: "lcw-av lcw-av--sm",
			children: isAgent ? initialsOf(message.agentName) : "HC"
		}), /* @__PURE__ */ jsxs("div", {
			className: "lcw-bw",
			children: [
				/* @__PURE__ */ jsx("span", {
					className: "lcw-bn",
					children: isAgent ? message.agentName || "Humancare Connect support" : aiName
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "lcw-msg lcw-msg--left",
					children: [message.file ? /* @__PURE__ */ jsx(FileBubble, {
						file: message.file,
						getUrl: files.url,
						onOpen: files.open,
						onDownload: files.download,
						prefix: "lcw"
					}) : message.text, /* @__PURE__ */ jsx("span", {
						className: "lcw-meta",
						children: timeOf(message.at)
					})]
				}),
				/* @__PURE__ */ jsx(PageLinks, {
					links: message.links,
					onNavigate,
					onAgent,
					canRequestAgent
				})
			]
		})]
	});
}
function LiveChatWidget({ configAiName = DEFAULT_AI_NAME, showAiNotice = false }) {
	const chat = useLiveChat();
	const { phase, conversation, open, setOpen } = chat;
	const [draft, setDraft] = useState("");
	const [confirmEnd, setConfirmEnd] = useState(false);
	const [stage, setStage] = useState(() => shouldPlayIntro({
		reduced: prefersReducedMotion(),
		saveData: saveDataOn(),
		played: introPlayedThisLoad(),
		open,
		invite: Boolean(chat.invite)
	}) ? "intro" : "compact");
	const [introKind] = useState(introVideoKind);
	const [video] = useState(canUseVideo);
	const [pill, setPill] = useState("");
	const [held, setHeld] = useState("");
	const heldRef = useRef("");
	const holdText = (value) => {
		heldRef.current = value;
		setHeld(value);
	};
	const bodyRef = useRef(null);
	const inputRef = useRef(null);
	const fileRef = useRef(null);
	const fileActions = {
		url: chat.fileUrl,
		open: chat.openFile,
		download: chat.downloadFile
	};
	const mode = conversation?.mode;
	const waiting = mode === "queue";
	const withAgent = mode === "live";
	const ended = mode === "archived";
	const canContinue = ended && Boolean(conversation?.canContinue);
	const agentName = conversation?.agent?.name || "";
	const aiName = conversation?.aiName || configAiName;
	useEffect(() => {
		const el = bodyRef.current;
		if (el) el.scrollTop = el.scrollHeight;
	}, [
		conversation?.messages.length ?? 0,
		chat.outbox.length,
		chat.aiTyping,
		open,
		phase,
		conversation?.options?.length
	]);
	useEffect(() => {
		if (open && phase === "chat") inputRef.current?.focus();
	}, [open, phase]);
	useEffect(() => {
		document.documentElement.classList.toggle("lcw-open", open);
		return () => document.documentElement.classList.remove("lcw-open");
	}, [open]);
	const openWithText = (text) => {
		setStage("compact");
		setPill("");
		holdText(text);
		setOpen(true);
	};
	useEffect(() => {
		if (stage === "intro" && (chat.unread > 0 || chat.invite)) setStage("compact");
	}, [
		stage,
		chat.unread,
		chat.invite
	]);
	useLayoutEffect(() => {
		const box = inputRef.current;
		if (!box) return;
		const body = bodyRef.current;
		const pinned = body ? body.scrollHeight - body.scrollTop - body.clientHeight < 80 : false;
		const before = box.offsetHeight;
		fitTextarea(box, 120);
		if (pinned && body && box.offsetHeight !== before) body.scrollTop = body.scrollHeight;
	}, [
		draft,
		open,
		phase
	]);
	const submit = (event) => {
		event?.preventDefault?.();
		const text = draft.trim();
		if (!text || phase !== "chat" || !conversation) return;
		setDraft("");
		inputRef.current?.focus();
		chat.send(text);
	};
	let status = "Online";
	if (waiting) status = conversation.emailFollowUp ? "Message received" : "Connecting to our team";
	if (withAgent) status = "Live agent · Humancare Connect support";
	const afterNavigate = () => {
		if (window.matchMedia?.("(max-width: 520px)").matches) setOpen(false);
	};
	const limitReached = chat.limitReached && !conversation;
	const locked = phase !== "chat" || !conversation || ended && !canContinue;
	useEffect(() => {
		if (!held) return;
		if (!open) {
			setPill(held);
			holdText("");
			return;
		}
		if (phase !== "chat") return;
		if (limitReached || conversation && locked) {
			setDraft(heldRef.current);
			holdText("");
			return;
		}
		if (!conversation) return;
		const text = heldRef.current;
		if (!text) return;
		holdText("");
		chat.send(text);
	}, [
		held,
		open,
		phase,
		conversation,
		locked,
		limitReached
	]);
	return /* @__PURE__ */ jsxs("div", {
		className: "lcw-root",
		children: [
			open && /* @__PURE__ */ jsxs("section", {
				className: "lcw-window",
				role: "dialog",
				"aria-label": "Humancare Connect chat",
				"data-lenis-prevent": true,
				children: [
					/* @__PURE__ */ jsxs("header", {
						className: "lcw-head",
						children: [
							/* @__PURE__ */ jsx("div", {
								className: "lcw-av lcw-av--lg",
								children: withAgent ? initialsOf(agentName) : "HC"
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "lcw-who",
								children: [/* @__PURE__ */ jsx("strong", { children: withAgent ? agentName || "Humancare Connect support" : aiName }), /* @__PURE__ */ jsx("small", { children: /* @__PURE__ */ jsx("span", {
									title: status,
									children: status
								}) })]
							}),
							phase === "chat" && conversation?.canRequestAgent && /* @__PURE__ */ jsxs("button", {
								type: "button",
								className: "lcw-live",
								onClick: chat.talkToAgent,
								title: "Talk to a live agent",
								children: [/* @__PURE__ */ jsxs("svg", {
									viewBox: "0 0 24 24",
									fill: "none",
									stroke: "currentColor",
									strokeWidth: "2",
									"aria-hidden": "true",
									children: [
										/* @__PURE__ */ jsx("path", { d: "M4 14v-2a8 8 0 0 1 16 0v2" }),
										/* @__PURE__ */ jsx("rect", {
											x: "3",
											y: "13",
											width: "4",
											height: "6",
											rx: "1.5"
										}),
										/* @__PURE__ */ jsx("rect", {
											x: "17",
											y: "13",
											width: "4",
											height: "6",
											rx: "1.5"
										})
									]
								}), /* @__PURE__ */ jsx("span", { children: "Talk to live agent" })]
							}),
							phase === "chat" && !conversation?.canRequestAgent && conversation?.canSwitchToAi && /* @__PURE__ */ jsxs("button", {
								type: "button",
								className: "lcw-live",
								onClick: chat.switchToAi,
								title: "Switch back to the AI assistant",
								children: [/* @__PURE__ */ jsxs("svg", {
									viewBox: "0 0 24 24",
									fill: "none",
									stroke: "currentColor",
									strokeWidth: "2",
									"aria-hidden": "true",
									children: [/* @__PURE__ */ jsx("rect", {
										x: "4",
										y: "7",
										width: "16",
										height: "12",
										rx: "3"
									}), /* @__PURE__ */ jsx("path", { d: "M12 7V4M9 13h.01M15 13h.01" })]
								}), /* @__PURE__ */ jsx("span", { children: "Switch to AI" })]
							}),
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "lcw-x",
								onClick: () => setOpen(false),
								"aria-label": "Minimize chat",
								children: "–"
							}),
							/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "lcw-x",
								onClick: () => setConfirmEnd(true),
								"aria-label": "End chat",
								children: "✕"
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "lcw-body",
						ref: bodyRef,
						"aria-live": "polite",
						"data-lenis-prevent": true,
						children: [
							phase === "form" && /* @__PURE__ */ jsx(ContactForm, {
								aiName,
								onSubmit: chat.submitContact,
								reply: Boolean(chat.invite),
								showNotice: showAiNotice,
								heldText: held
							}),
							phase === "loading" && /* @__PURE__ */ jsx("div", {
								className: "lcw-sys",
								children: "Loading your chat…"
							}),
							phase === "chat" && !conversation && limitReached && /* @__PURE__ */ jsx("div", {
								className: "lcw-sys",
								role: "alert",
								children: chat.limitMessage
							}),
							phase === "chat" && !conversation && !limitReached && /* @__PURE__ */ jsx("div", {
								className: "lcw-sys",
								children: "Starting your chat…"
							}),
							phase === "chat" && conversation && /* @__PURE__ */ jsxs(Fragment$1, { children: [
								buildTimeline(conversation.messages, chat.outbox).map((item) => {
									if (item.kind === "message") return /* @__PURE__ */ jsx(Message, {
										message: item.message,
										aiName,
										onNavigate: afterNavigate,
										files: fileActions,
										onAgent: chat.talkToAgent,
										canRequestAgent: Boolean(conversation?.canRequestAgent)
									}, item.key);
									const m = item.entry;
									return m.status === "failed" ? /* @__PURE__ */ jsxs("button", {
										type: "button",
										className: "lcw-msg lcw-msg--right lcw-msg--failed",
										onClick: () => chat.retrySend(m.id),
										children: [m.text, /* @__PURE__ */ jsx("span", {
											className: "lcw-meta",
											children: "Not sent – tap to retry"
										})]
									}, item.key) : /* @__PURE__ */ jsxs("div", {
										className: "lcw-msg lcw-msg--right lcw-msg--sending",
										children: [m.text, /* @__PURE__ */ jsx("span", {
											className: "lcw-meta",
											children: "Sending…"
										})]
									}, item.key);
								}),
								/* @__PURE__ */ jsx(QuickOptions, {
									options: conversation.options,
									onPick: chat.pickOption
								}),
								ended && (conversation.canRate || conversation.rating) && /* @__PURE__ */ jsx(RatingCard, {
									rating: conversation.rating,
									canRate: conversation.canRate,
									onRate: chat.rate
								}),
								chat.agentTyping && /* @__PURE__ */ jsxs("div", {
									className: "lcw-typing",
									children: [
										/* @__PURE__ */ jsxs("span", {
											className: "lcw-dots",
											children: [
												/* @__PURE__ */ jsx("i", {}),
												/* @__PURE__ */ jsx("i", {}),
												/* @__PURE__ */ jsx("i", {})
											]
										}),
										" ",
										chat.agentTyping,
										" is typing"
									]
								}),
								chat.aiTyping && /* @__PURE__ */ jsxs("div", {
									className: "lcw-typing",
									children: [
										/* @__PURE__ */ jsxs("span", {
											className: "lcw-dots",
											children: [
												/* @__PURE__ */ jsx("i", {}),
												/* @__PURE__ */ jsx("i", {}),
												/* @__PURE__ */ jsx("i", {})
											]
										}),
										" ",
										aiName,
										" is typing"
									]
								})
							] })
						]
					}),
					/* @__PURE__ */ jsxs("footer", {
						className: `lcw-foot${locked ? " lcw-foot--locked" : ""}`,
						children: [
							chat.notice && /* @__PURE__ */ jsx("div", {
								className: "lcw-notice",
								role: "alert",
								children: chat.notice
							}),
							chat.connection === "offline" && phase === "chat" && /* @__PURE__ */ jsx("div", {
								className: "lcw-notice",
								children: "Reconnecting…"
							}),
							chat.uploading && /* @__PURE__ */ jsx("div", {
								className: "lcw-note",
								children: "Uploading your file…"
							}),
							/* @__PURE__ */ jsxs("form", {
								className: "lcw-composer",
								onSubmit: submit,
								children: [
									/* @__PURE__ */ jsx("input", {
										ref: fileRef,
										type: "file",
										hidden: true,
										accept: ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png",
										onChange: async (event) => {
											const file = event.target.files?.[0];
											event.target.value = "";
											if (file) await chat.uploadFile(file);
										}
									}),
									/* @__PURE__ */ jsx("button", {
										type: "button",
										className: "lcw-attach",
										"aria-label": "Attach a report (PDF, JPG or PNG, up to 10 MB)",
										title: "Attach a report (PDF, JPG or PNG, up to 10 MB)",
										disabled: locked || chat.uploading,
										onClick: () => fileRef.current?.click(),
										children: "📎"
									}),
									/* @__PURE__ */ jsx("textarea", {
										ref: inputRef,
										rows: 1,
										value: draft,
										maxLength: MAX_CHARS,
										"data-lenis-prevent": true,
										enterKeyHint: "send",
										onChange: (event) => {
											setDraft(event.target.value);
											if (event.target.value) chat.notifyTyping();
										},
										onKeyDown: (event) => {
											if (!enterSends({
												key: event.key,
												shiftKey: event.shiftKey,
												isComposing: event.nativeEvent?.isComposing
											}, isCoarsePointer())) return;
											event.preventDefault();
											submit();
										},
										placeholder: ended && !canContinue ? "Chat is unavailable" : limitReached ? "Chat is unavailable today" : locked ? "Fill in the form to start" : "Type a message…",
										autoComplete: "off",
										disabled: locked,
										"aria-label": "Your message"
									}),
									/* @__PURE__ */ jsx("button", {
										type: "submit",
										className: "lcw-send",
										"aria-label": "Send",
										disabled: locked || !draft.trim(),
										children: "➤"
									})
								]
							})
						]
					}),
					confirmEnd && /* @__PURE__ */ jsx(EndChatDialog, {
						onCancel: () => setConfirmEnd(false),
						onEnd: async (clear) => {
							if (clear) holdText("");
							await chat.endChat(clear);
							setConfirmEnd(false);
						}
					})
				]
			}),
			!open && chat.invite && /* @__PURE__ */ jsx(InviteBubble, {
				agentName: chat.invite.agentName,
				onReply: () => setOpen(true),
				onLater: chat.dismissInvite
			}),
			open ? /* @__PURE__ */ jsx("button", {
				type: "button",
				className: "lcw-launcher",
				onClick: () => setOpen(false),
				"aria-expanded": "true",
				children: "✕ Close"
			}) : /* @__PURE__ */ jsx(DoctorGreeter, {
				stage,
				video,
				introKind,
				unread: chat.unread,
				text: pill,
				setText: setPill,
				onOpen: openWithText,
				onSettled: () => setStage("compact")
			})
		]
	});
}
//#endregion
export { LiveChatWidget as default };
