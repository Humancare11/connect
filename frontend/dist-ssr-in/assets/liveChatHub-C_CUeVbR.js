import { t as api } from "./api-Hy3yifFV.js";
import { A as postToTabs, k as onTabMessage } from "../entry-server.js";
import "socket.io-client";
//#region src/pages/admin/livechat/liveChatTabs.js
var LIVECHAT_HOME = "/admin-dashboard/live-chat";
var HEARTBEAT_MS = 5e3;
var isLiveChatTab = false;
var goTo = null;
var validPath = (path) => typeof path === "string" && (path === "/admin-dashboard/live-chat" || path.startsWith(`/admin-dashboard/live-chat/`));
onTabMessage((message) => {
	switch (message?.type) {
		case "lc:heartbeat": break;
		case "lc:closed": break;
		case "lc:who":
			if (isLiveChatTab) postToTabs({ type: "lc:heartbeat" });
			break;
		default:
	}
});
postToTabs({ type: "lc:who" });
function registerLiveChatTab(navigate) {
	isLiveChatTab = true;
	goTo = navigate;
	postToTabs({ type: "lc:heartbeat" });
	const timer = window.setInterval(() => postToTabs({ type: "lc:heartbeat" }), HEARTBEAT_MS);
	const closed = () => postToTabs({ type: "lc:closed" });
	window.addEventListener("pagehide", closed);
	return () => {
		window.clearInterval(timer);
		window.removeEventListener("pagehide", closed);
		isLiveChatTab = false;
		goTo = null;
		closed();
	};
}
var inLiveChatTab = () => isLiveChatTab && Boolean(goTo);
function openLiveChat(path = LIVECHAT_HOME) {
	const target = validPath(path) ? path : LIVECHAT_HOME;
	if (inLiveChatTab()) {
		goTo(target);
		window.focus();
		return;
	}
	window.open(target, "_blank");
}
//#endregion
//#region src/pages/admin/livechat/liveChatNotify.js
var DISMISS_KEY = "hcLiveChatNotifyDismissed";
var audio = null;
var unlockInstalled = false;
var read = (key) => {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
};
var write = (key, value) => {
	try {
		localStorage.setItem(key, value);
	} catch {}
};
var audioUnlocked = () => Boolean(audio && audio.state === "running");
var audioListeners = /* @__PURE__ */ new Set();
var tellAudioListeners = () => audioListeners.forEach((listener) => listener());
function subscribeAudioState(listener) {
	audioListeners.add(listener);
	return () => audioListeners.delete(listener);
}
function installAudioUnlock() {
	if (unlockInstalled || typeof window === "undefined") return;
	unlockInstalled = true;
	const done = () => {
		window.removeEventListener("pointerdown", unlock);
		window.removeEventListener("keydown", unlock);
	};
	const unlock = () => {
		try {
			const Ctx = window.AudioContext || window.webkitAudioContext;
			if (Ctx && !audio) {
				audio = new Ctx();
				audio.onstatechange = tellAudioListeners;
			}
			const resumed = audio?.resume?.();
			if (audio?.state === "running") done();
			else resumed?.then?.(() => audio.state === "running" && done()).catch?.(() => {});
		} catch {}
		tellAudioListeners();
	};
	window.addEventListener("pointerdown", unlock);
	window.addEventListener("keydown", unlock);
}
var notificationsSupported = () => typeof window !== "undefined" && "Notification" in window;
var notificationPermission = () => notificationsSupported() ? Notification.permission : "denied";
var bannerDismissed = () => read(DISMISS_KEY) === "1";
var dismissBanner = () => write(DISMISS_KEY, "1");
async function requestNotificationPermission() {
	if (!notificationsSupported()) return "denied";
	try {
		return await Notification.requestPermission();
	} catch {
		return Notification.permission;
	}
}
function createVisitorSoundGate({ now = () => Date.now() } = {}) {
	let primed = false;
	let lastPlayedAt = -Infinity;
	const seen = /* @__PURE__ */ new Map();
	const prune = (t) => {
		for (const [id, at] of seen) if (t - at > 18e5) seen.delete(id);
	};
	return {
		prime(visitorIds) {
			const t = now();
			prune(t);
			visitorIds.forEach((id) => seen.set(id, t));
			primed = true;
		},
		unprime() {
			primed = false;
		},
		shouldPlay({ visitorId, known }) {
			const t = now();
			prune(t);
			const wasSeen = seen.has(visitorId);
			seen.set(visitorId, t);
			if (!primed || known || wasSeen) return false;
			if (t - lastPlayedAt < 1e4) return false;
			lastPlayedAt = t;
			return true;
		}
	};
}
var VOICE_MAX_SPEAK_MS = 6e3;
var VOICE_GAP_MS = 1200;
var VOICE_PHRASES = {
	visitor: "New visitor",
	form: "New chat form submitted",
	ai: "AI chat started",
	queue: "Patient wants a live agent"
};
function createVoiceGate({ now = () => Date.now(), speak = (text, options) => speakPhrase(text, options), setTimer = (fn, ms) => setTimeout(fn, ms), clearTimer = (id) => clearTimeout(id) } = {}) {
	let current = null;
	let seq = 0;
	let lastEnd = -Infinity;
	let lastVisitorAt = -Infinity;
	let pumpTimer = null;
	let safetyTimer = null;
	const queue = [];
	const recent = /* @__PURE__ */ new Map();
	function finish(id) {
		if (!current || current.id !== id) return;
		clearTimer(safetyTimer);
		current = null;
		lastEnd = now();
		pump();
	}
	function start(kind, interrupt) {
		clearTimer(safetyTimer);
		const id = ++seq;
		current = {
			id,
			kind
		};
		safetyTimer = setTimer(() => finish(id), VOICE_MAX_SPEAK_MS);
		let started = false;
		try {
			started = speak(VOICE_PHRASES[kind], {
				interrupt,
				onEnd: () => finish(id)
			}) !== false;
		} catch {
			started = false;
		}
		if (!started) finish(id);
	}
	function pump() {
		clearTimer(pumpTimer);
		pumpTimer = null;
		if (current || !queue.length) return;
		const wait = lastEnd + VOICE_GAP_MS - now();
		if (wait > 0) {
			pumpTimer = setTimer(pump, wait);
			return;
		}
		start(queue.shift(), false);
	}
	return {
		request({ kind, key = "", unlocked }) {
			if (!VOICE_PHRASES[kind] || !unlocked) return "dropped";
			const t = now();
			for (const [k, at] of recent) if (t - at > 6e4) recent.delete(k);
			const repeatKey = `${kind}:${key}`;
			if (key && recent.has(repeatKey)) return "dropped";
			if (kind === "visitor") {
				if (current || queue.length) return "dropped";
				if (t - lastVisitorAt < 1e4) return "dropped";
				lastVisitorAt = t;
				if (key) recent.set(repeatKey, t);
				queue.push(kind);
				pump();
				return current ? "spoken" : "queued";
			}
			if (kind === "queue" && current?.kind === "visitor") {
				if (key) recent.set(repeatKey, t);
				start(kind, true);
				return "spoken";
			}
			if (queue.length >= 5) return "dropped";
			if (key) recent.set(repeatKey, t);
			queue.push(kind);
			pump();
			return current ? "spoken" : "queued";
		},
		_state: () => ({
			speaking: current?.kind || "",
			queued: queue.length
		})
	};
}
function speakPhrase(text, { interrupt = false, onEnd = () => {}, synth, Utterance } = {}) {
	try {
		const engine = synth || (typeof window !== "undefined" ? window.speechSynthesis : null);
		const Make = Utterance || (typeof window !== "undefined" ? window.SpeechSynthesisUtterance : null);
		if (!engine || !Make) return false;
		if (interrupt) engine.cancel();
		const utterance = new Make(text);
		utterance.lang = "en-US";
		utterance.volume = 1;
		utterance.rate = 1;
		const voice = (engine.getVoices?.() || []).find((v) => /^en([-_]|$)/i.test(v.lang || ""));
		if (voice) utterance.voice = voice;
		utterance.onend = onEnd;
		utterance.onerror = onEnd;
		engine.speak(utterance);
		return true;
	} catch {
		return false;
	}
}
var beats = (a, b) => {
	for (const key of [
		"lc",
		"activated",
		"visible",
		"random"
	]) if (a[key] !== b[key]) return a[key] > b[key];
	return String(a.tabId) > String(b.tabId);
};
function createSpeakerElection({ post = () => {}, tabId = Math.random().toString(36).slice(2), random = Math.random, rank = () => ({
	lc: 0,
	activated: 1,
	visible: 1
}), setTimer = (fn, ms) => setTimeout(fn, ms) } = {}) {
	const claims = /* @__PURE__ */ new Map();
	return {
		run(key, win) {
			const mine = {
				tabId,
				random: random(),
				...rank()
			};
			post({
				type: "lcv:claim",
				key,
				claim: mine
			});
			setTimer(() => {
				const others = claims.get(key) || [];
				claims.delete(key);
				if (others.every((other) => beats(mine, other))) win();
			}, 600);
		},
		handleTabMessage(message) {
			if (message?.type !== "lcv:claim" || typeof message.key !== "string" || !message.claim) return;
			if (message.claim.tabId === tabId) return;
			const list = claims.get(message.key) || [];
			list.push(message.claim);
			claims.set(message.key, list);
			if (claims.size > 300) for (const old of [...claims.keys()].slice(0, 100)) claims.delete(old);
		}
	};
}
//#endregion
//#region src/pages/admin/livechat/liveChatHub.js
var ENABLED = false;
typeof window !== "undefined" && window.location.origin;
var socket = null;
createVisitorSoundGate();
createVoiceGate();
var voiceElection = createSpeakerElection({
	post: postToTabs,
	rank: () => ({
		lc: inLiveChatTab() ? 1 : 0,
		activated: typeof navigator !== "undefined" && navigator.userActivation ? navigator.userActivation.hasBeenActive ? 1 : 0 : 1,
		visible: typeof document === "undefined" || document.visibilityState === "visible" ? 1 : 0
	})
});
onTabMessage((message) => voiceElection.handleTabMessage(message));
var refs = 0;
var releaseTimer = null;
var unreadTimer = null;
var snapshot = {
	enabled: ENABLED,
	status: "off",
	visitors: /* @__PURE__ */ new Map(),
	clockOffset: 0,
	unread: {
		ai: 0,
		live: 0
	},
	toasts: []
};
var listeners = /* @__PURE__ */ new Set();
var eventListeners = /* @__PURE__ */ new Set();
function set(patch) {
	snapshot = {
		...snapshot,
		...patch
	};
	listeners.forEach((listener) => listener());
}
async function refreshUnread() {
	try {
		const { data } = await api.get("/api/admin/livechat/unread", {
			authRole: "admin",
			skipAuthRefresh: false
		});
		if (data?.ok) set({ unread: {
			ai: data.ai,
			live: data.live
		} });
	} catch {}
}
var recoveryTimer = null;
function resetRecovery() {
	clearTimeout(recoveryTimer);
	recoveryTimer = null;
}
function connect() {}
function disconnect() {
	clearTimeout(unreadTimer);
	resetRecovery();
	socket?.close();
	socket = null;
	set({
		status: "off",
		visitors: /* @__PURE__ */ new Map(),
		toasts: []
	});
}
var hub = {
	enabled: ENABLED,
	subscribe(listener) {
		listeners.add(listener);
		return () => listeners.delete(listener);
	},
	getSnapshot: () => snapshot,
	on(listener) {
		eventListeners.add(listener);
		return () => eventListeners.delete(listener);
	},
	acquire(userId) {
		refs += 1;
		clearTimeout(releaseTimer);
		if (userId && snapshot.agentId !== userId) set({ agentId: userId });
		connect();
		return () => {
			refs -= 1;
			if (refs <= 0) releaseTimer = setTimeout(() => refs <= 0 && disconnect(), 3e3);
		};
	},
	emit(event, payload) {
		socket?.emit(event, payload);
	},
	setActiveConversation(id) {},
	refreshUnread,
	dismissToast(id) {
		set({ toasts: snapshot.toasts.filter((t) => t.id !== id) });
	}
};
//#endregion
export { dismissBanner as a, notificationsSupported as c, inLiveChatTab as d, openLiveChat as f, bannerDismissed as i, requestNotificationPermission as l, speakPhrase as n, installAudioUnlock as o, registerLiveChatTab as p, audioUnlocked as r, notificationPermission as s, hub as t, subscribeAudioState as u };
