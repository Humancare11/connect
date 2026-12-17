import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { createPortal } from "react-dom";
import { FiMoreHorizontal, FiX } from "react-icons/fi";
//#region src/utils/negotiationRules.js
var REJOIN_RESTART_HOLD_MS = 2500;
function offerBlocker({ isDoctor, iceRestart, hasRemoteDescription, mediaSettled, rebuildInProgress, socketConnected, now, holdUntil }) {
	if (rebuildInProgress) return "rebuild_in_progress";
	if (!mediaSettled) return "media_not_ready";
	if (!socketConnected) return "signaling_down";
	if (isDoctor && !hasRemoteDescription) return "doctor_has_no_session";
	if (iceRestart && hasRemoteDescription && now < holdUntil) return "waiting_for_rejoin";
	return "send";
}
var canRequestPeerRestart = ({ hasRemoteDescription, signalingState, rebuildInProgress }) => Boolean(hasRemoteDescription && signalingState === "stable" && !rebuildInProgress);
function restartRequestAction({ hasRemoteDescription, signalingState, rebuildInProgress }) {
	if (rebuildInProgress || !hasRemoteDescription) return "drop";
	return signalingState === "stable" ? "process" : "park";
}
var doctorNeedsPatientRebuild = ({ isDoctor, resumedCall, hasRemoteDescription, signalingState, offerReceived }) => Boolean(isDoctor && resumedCall && !offerReceived && !hasRemoteDescription && signalingState === "stable");
var PEER_REBUILD_REASONS = [
	"fingerprint_changed",
	"answer_fingerprint_changed",
	"sdp_error",
	"peer_requested"
];
var isPeerDrivenRebuild = (reason) => PEER_REBUILD_REASONS.includes(reason);
var FIRST_OFFER_DELAYS_MS = [
	1e4,
	15e3,
	2e4,
	3e4
];
var firstOfferDelay = (tries) => FIRST_OFFER_DELAYS_MS[Math.min(tries, FIRST_OFFER_DELAYS_MS.length - 1)];
var RATE_LIMITED_RETRY_DELAYS_MS = [
	3e3,
	6e3,
	12e3
];
//#endregion
//#region src/components/CallMoreMenu.jsx
var ITEM_SELECTOR = "button:not(:disabled)";
function CallMoreMenu({ children }) {
	const [open, setOpen] = useState(false);
	const [wrapEl, setWrapEl] = useState(null);
	const triggerRef = useRef(null);
	const drawerRef = useRef(null);
	const drawerId = useId();
	const titleId = useId();
	const portalTarget = wrapEl ? wrapEl.closest(".hc-vc__page") || document.body : null;
	const close = useCallback((returnFocus) => {
		setOpen(false);
		if (returnFocus) triggerRef.current?.focus();
	}, []);
	useEffect(() => {
		if (!open) return;
		const drawer = drawerRef.current;
		(drawer?.querySelector(ITEM_SELECTOR) || drawer)?.focus();
	}, [open]);
	useEffect(() => {
		if (!open) return void 0;
		const onKeyDown = (e) => {
			if (e.key === "Escape") {
				e.preventDefault();
				close(true);
				return;
			}
			if (e.key !== "Tab") return;
			const drawer = drawerRef.current;
			if (!drawer) return;
			const items = Array.from(drawer.querySelectorAll(ITEM_SELECTOR));
			if (!items.length) {
				e.preventDefault();
				return;
			}
			const first = items[0];
			const last = items[items.length - 1];
			const active = document.activeElement;
			if (e.shiftKey && (active === first || !drawer.contains(active))) {
				e.preventDefault();
				last.focus();
			} else if (!e.shiftKey && (active === last || !drawer.contains(active))) {
				e.preventDefault();
				first.focus();
			}
		};
		document.addEventListener("keydown", onKeyDown);
		return () => document.removeEventListener("keydown", onKeyDown);
	}, [open, close]);
	const onListClick = (e) => {
		if (e.target.closest("button")) close(true);
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "hc-vc__more",
		ref: setWrapEl,
		children: [/* @__PURE__ */ jsxs("button", {
			type: "button",
			ref: triggerRef,
			className: `hc-vc__btn hc-vc__btn--more ${open ? "hc-vc__btn--active" : ""}`,
			onClick: () => setOpen((v) => !v),
			"aria-haspopup": "dialog",
			"aria-expanded": open,
			"aria-controls": open ? drawerId : void 0,
			"aria-label": "More options",
			title: "More",
			children: [/* @__PURE__ */ jsx("span", {
				className: "hc-vc__btn-icon",
				children: open ? /* @__PURE__ */ jsx(FiX, {}) : /* @__PURE__ */ jsx(FiMoreHorizontal, {})
			}), /* @__PURE__ */ jsx("span", {
				className: "hc-vc__btn-label",
				children: "More"
			})]
		}), open && portalTarget && createPortal(/* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("div", {
			className: "hc-vc__drawer-backdrop",
			onClick: () => close(true),
			"aria-hidden": "true"
		}), /* @__PURE__ */ jsxs("div", {
			id: drawerId,
			ref: drawerRef,
			className: "hc-vc__drawer",
			role: "dialog",
			"aria-modal": "true",
			"aria-labelledby": titleId,
			tabIndex: -1,
			children: [
				/* @__PURE__ */ jsx("div", {
					className: "hc-vc__drawer-handle",
					"aria-hidden": "true"
				}),
				/* @__PURE__ */ jsx("h2", {
					className: "hc-vc__drawer-title",
					id: titleId,
					children: "More Options"
				}),
				/* @__PURE__ */ jsx("div", {
					className: "hc-vc__drawer-list",
					onClick: onListClick,
					children
				})
			]
		})] }), portalTarget)]
	});
}
//#endregion
//#region src/hooks/useMobileCallControls.js
var MOBILE_CONTROLS_QUERY = "(max-width: 480px)";
var readMatch = () => typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(MOBILE_CONTROLS_QUERY).matches : false;
function useMobileCallControls() {
	const [matches, setMatches] = useState(readMatch);
	useEffect(() => {
		if (typeof window.matchMedia !== "function") return void 0;
		const mql = window.matchMedia(MOBILE_CONTROLS_QUERY);
		const onChange = (e) => setMatches(e.matches);
		if (mql.addEventListener) {
			mql.addEventListener("change", onChange);
			return () => mql.removeEventListener("change", onChange);
		}
		mql.addListener(onChange);
		return () => mql.removeListener(onChange);
	}, []);
	return matches;
}
//#endregion
//#region src/assets/VideoCallingImage.png
var VideoCallingImage_default = "/assets/VideoCallingImage-bF8Zu7FD.png";
//#endregion
//#region src/utils/webrtcSdp.js
function extractDtlsFingerprint(sdp) {
	if (!sdp) return null;
	const match = /a=fingerprint:\S+\s+(\S+)/i.exec(sdp);
	return match ? match[1] : null;
}
function extractSdpDirections(sdp) {
	if (!sdp) return [];
	return sdp.split(/\r?\nm=/).slice(1).map((section) => {
		const kind = section.split(" ")[0];
		const match = /a=(sendrecv|sendonly|recvonly|inactive)/.exec(section);
		return `${kind}:${match ? match[1] : "?"}`;
	});
}
//#endregion
//#region src/utils/retryDebug.js
function retryDebugLog(role, callId, label, data) {}
function retryDebugPollInboundVideoStats(pc, role, callId, label) {}
//#endregion
//#region src/utils/roomDenyRetry.js
var TERMINAL_DENY_REASONS = new Set([
	"appointment_ended",
	"not_participant",
	"appointment_not_found"
]);
var RETRYABLE_DIRECT_CODES = new Set(["full", "server_error"]);
var JOIN_RETRY_DELAYS_MS = [
	1e3,
	2e3,
	4e3,
	8e3,
	15e3
];
var isTerminalDenyReason = (reason) => TERMINAL_DENY_REASONS.has(reason);
var isRetryableDirectCode = (code) => RETRYABLE_DIRECT_CODES.has(code);
var nextJoinRetryDelay = (attempt) => attempt >= 0 && attempt < JOIN_RETRY_DELAYS_MS.length ? JOIN_RETRY_DELAYS_MS[attempt] : null;
//#endregion
//#region src/utils/iceRecoveryBudget.js
var iceRecoveryBudgetRefilled = (now, lastAttemptAt, cooldownMs) => now - lastAttemptAt > cooldownMs;
//#endregion
//#region src/utils/retryBackoff.js
var RESTART_REQUEST_DELAYS_MS = [
	5e3,
	1e4,
	15e3
];
function createRestartRequestBackoff(delays = RESTART_REQUEST_DELAYS_MS) {
	let sent = 0;
	let lastSentAt = 0;
	return {
		tryAcquire(now = Date.now()) {
			if (sent > 0 && now - lastSentAt < delays[Math.min(sent, delays.length) - 1]) return false;
			sent += 1;
			lastSentAt = now;
			return true;
		},
		reset() {
			sent = 0;
			lastSentAt = 0;
		}
	};
}
//#endregion
//#region src/utils/callStatsSample.js
var classifyQuality = ({ rtt, packetLoss }) => {
	if (rtt === null && packetLoss === null) return "unknown";
	if (packetLoss !== null && packetLoss > .1 || rtt !== null && rtt > 500) return "poor";
	if (packetLoss !== null && packetLoss > .03 || rtt !== null && rtt > 250) return "weak";
	return "good";
};
var finite$1 = (v) => typeof v === "number" && Number.isFinite(v);
var turnHostOf = (url) => /^turns?:([a-z0-9.-]+)/i.exec(String(url || ""))?.[1]?.toLowerCase() || "";
function buildCallStatsSample(report, previous, nowMs, extra = {}) {
	let rtt = null;
	let jitterSec = null;
	let iceType = "";
	let relayProtocol = "";
	let turnHost = "";
	let packetsReceived = 0;
	let packetsLost = 0;
	let bytesIn = 0;
	let bytesOut = 0;
	let resolution = "";
	const byId = /* @__PURE__ */ new Map();
	report.forEach((r) => byId.set(r.id, r));
	let selectedPair = null;
	report.forEach((r) => {
		if (r.type === "transport" && r.selectedCandidatePairId && byId.has(r.selectedCandidatePairId)) selectedPair = byId.get(r.selectedCandidatePairId);
	});
	if (!selectedPair) report.forEach((r) => {
		if (r.type === "candidate-pair" && (r.selected || r.nominated && r.state === "succeeded")) selectedPair = r;
	});
	if (selectedPair) {
		if (finite$1(selectedPair.currentRoundTripTime)) rtt = Math.round(selectedPair.currentRoundTripTime * 1e3);
		const local = byId.get(selectedPair.localCandidateId);
		const remote = byId.get(selectedPair.remoteCandidateId);
		const types = [local?.candidateType, remote?.candidateType];
		iceType = types.includes("relay") ? "relay" : types.find((t) => [
			"host",
			"srflx",
			"prflx"
		].includes(t)) || "";
		if (local?.candidateType === "relay") {
			relayProtocol = [
				"udp",
				"tcp",
				"tls"
			].includes(local.relayProtocol) ? local.relayProtocol : "";
			turnHost = turnHostOf(local.url);
		}
	}
	report.forEach((r) => {
		if (r.type === "inbound-rtp" && !r.isRemote) {
			if (finite$1(r.packetsReceived)) packetsReceived += r.packetsReceived;
			if (finite$1(r.packetsLost)) packetsLost += Math.max(0, r.packetsLost);
			if (finite$1(r.bytesReceived)) bytesIn += r.bytesReceived;
			if (r.kind === "video" && finite$1(r.frameWidth) && finite$1(r.frameHeight) && r.frameWidth > 0) resolution = `${r.frameWidth}x${r.frameHeight}`;
			if (finite$1(r.jitter)) jitterSec = Math.max(jitterSec ?? 0, r.jitter);
		} else if (r.type === "outbound-rtp" && !r.isRemote) {
			if (finite$1(r.bytesSent)) bytesOut += r.bytesSent;
		}
	});
	const total = packetsReceived + packetsLost;
	let packetLoss = total > 0 ? packetsLost / total : null;
	if (previous && total - previous.packets > 0) packetLoss = Math.max(0, packetsLost - previous.lost) / (total - previous.packets);
	let bitrateKbps = null;
	let outKbps = null;
	if (previous && nowMs > previous.at) {
		const secs = (nowMs - previous.at) / 1e3;
		if (bytesIn >= previous.bytesIn) bitrateKbps = Math.round((bytesIn - previous.bytesIn) * 8 / 1e3 / secs);
		if (bytesOut >= previous.bytesOut) outKbps = Math.round((bytesOut - previous.bytesOut) * 8 / 1e3 / secs);
	}
	const pl = packetLoss === null ? null : Math.min(1, Math.round(packetLoss * 1e3) / 1e3);
	const sample = {
		rtt,
		packetLoss: pl,
		jitter: jitterSec === null ? null : Math.round(jitterSec * 1e3),
		bitrateKbps,
		outKbps,
		iceType,
		relayProtocol,
		turnHost,
		resolution,
		quality: classifyQuality({
			rtt,
			packetLoss: pl
		}),
		...extra
	};
	Object.keys(sample).forEach((k) => {
		if (sample[k] === null || sample[k] === "" || sample[k] === void 0) delete sample[k];
	});
	return {
		sample,
		snapshot: {
			at: nowMs,
			bytesIn,
			bytesOut,
			packets: total,
			lost: packetsLost
		}
	};
}
//#endregion
//#region src/utils/featureFlags.js
var flagEnabled = (value) => String(value ?? "").trim().toLowerCase() !== "false";
//#endregion
//#region src/components/AudioOnlyOffer.jsx
function AudioOnlyOffer({ onAccept, onDismiss }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "hc-audio-only",
		role: "status",
		"data-testid": "audio-only-offer",
		children: [/* @__PURE__ */ jsx("span", { children: "Your connection is weak. Turning your camera off may help the sound." }), /* @__PURE__ */ jsxs("div", {
			className: "hc-audio-only__actions",
			children: [/* @__PURE__ */ jsx("button", {
				type: "button",
				className: "hc-audio-only__accept",
				onClick: onAccept,
				children: "Turn camera off"
			}), /* @__PURE__ */ jsx("button", {
				type: "button",
				className: "hc-audio-only__dismiss",
				onClick: onDismiss,
				children: "Not now"
			})]
		})]
	});
}
//#endregion
//#region src/utils/adaptiveVideo.js
var isAdaptiveVideoEnabled = (value) => value === "true";
var VIDEO_LEVELS = [
	null,
	{
		maxBitrate: 6e5,
		scale: 1.5,
		maxFramerate: 24
	},
	{
		maxBitrate: 3e5,
		scale: 2,
		maxFramerate: 20
	},
	{
		maxBitrate: 15e4,
		scale: 4,
		maxFramerate: 15
	}
];
var UP_AFTER_MS = 3e4;
var UP_AFTER_MAX_MS = 24e4;
var finite = (v) => typeof v === "number" && Number.isFinite(v);
function sendingStats(report) {
	let loss = null;
	let rttMs = null;
	report.forEach((r) => {
		if (r.type !== "remote-inbound-rtp") return;
		if (finite(r.fractionLost)) loss = Math.max(loss ?? 0, r.fractionLost);
		if (finite(r.roundTripTime)) rttMs = Math.max(rttMs ?? 0, r.roundTripTime * 1e3);
	});
	return {
		loss,
		rttMs
	};
}
function createAdaptiveVideo() {
	let level = 0;
	let offerAudioOnly = false;
	let badSince = null;
	let goodSince = null;
	let lastAt = null;
	let lastUpAt = null;
	let upWait = UP_AFTER_MS;
	const pause = () => {
		badSince = null;
		goodSince = null;
		lastAt = null;
	};
	return {
		pause,
		update(now, { loss, rttMs }) {
			if (lastAt !== null && now - lastAt > 8e3) pause();
			lastAt = now;
			const bad = loss !== null && loss > .05 || rttMs !== null && rttMs > 400;
			const good = !bad && (loss !== null || rttMs !== null) && (loss === null || loss < .02) && (rttMs === null || rttMs < 250);
			if (bad) {
				goodSince = null;
				badSince ?? (badSince = now);
				if (now - badSince >= 1e4) {
					badSince = now;
					if (level < VIDEO_LEVELS.length - 1) {
						level += 1;
						if (lastUpAt !== null && now - lastUpAt < 6e4) upWait = Math.min(upWait * 2, UP_AFTER_MAX_MS);
						lastUpAt = null;
					} else offerAudioOnly = true;
				}
			} else if (good) {
				badSince = null;
				goodSince ?? (goodSince = now);
				if (level > 0 && now - goodSince >= upWait) {
					goodSince = now;
					lastUpAt = now;
					level -= 1;
					offerAudioOnly = false;
				} else if (level === 0 && now - goodSince >= 24e4) upWait = UP_AFTER_MS;
			} else {
				badSince = null;
				goodSince = null;
			}
			return {
				level,
				offerAudioOnly
			};
		}
	};
}
var lowered = /* @__PURE__ */ new WeakSet();
var assign = (target, key, value) => {
	if (value === void 0) delete target[key];
	else target[key] = value;
};
async function applyVideoLevel(sender, level, full = {}) {
	if (!sender?.track || !sender.getParameters || !sender.setParameters) return false;
	const target = VIDEO_LEVELS[level];
	if (!target && !lowered.has(sender)) return false;
	const params = sender.getParameters();
	const encoding = params?.encodings?.[0];
	if (!encoding) return false;
	const maxBitrate = target ? Math.min(target.maxBitrate, full.maxBitrate ?? Infinity) : full.maxBitrate;
	const scale = target ? target.scale : 1;
	const maxFramerate = target ? target.maxFramerate : full.maxFramerate;
	if (target && encoding.maxBitrate === maxBitrate && encoding.scaleResolutionDownBy === scale && encoding.maxFramerate === maxFramerate) return false;
	assign(encoding, "maxBitrate", maxBitrate);
	assign(encoding, "maxFramerate", maxFramerate);
	encoding.scaleResolutionDownBy = scale;
	assign(params, "degradationPreference", target ? "balanced" : full.degradationPreference);
	await sender.setParameters(params);
	if (target) lowered.add(sender);
	else lowered.delete(sender);
	return true;
}
//#endregion
//#region src/utils/useAdaptiveVideo.js
var CHECK_MS = 2e3;
function useAdaptiveVideo({ enabled, pcRef, full, isSuspended }) {
	const [offer, setOffer] = useState(false);
	const [dismissed, setDismissed] = useState(false);
	const suspendedRef = useRef(isSuspended);
	suspendedRef.current = isSuspended;
	useEffect(() => {
		if (!enabled) return void 0;
		const controller = createAdaptiveVideo();
		let busy = false;
		const timer = setInterval(async () => {
			if (busy) return;
			busy = true;
			try {
				const pc = pcRef.current;
				if (!pc || pc.connectionState !== "connected" || suspendedRef.current?.()) {
					controller.pause();
					return;
				}
				const report = await pc.getStats();
				const { level, offerAudioOnly } = controller.update(Date.now(), sendingStats(report));
				if (suspendedRef.current?.() || pcRef.current !== pc) return;
				if (await applyVideoLevel(pc.getSenders().find((s) => s.track?.kind === "video"), level, full)) console.info(`[adaptive-video] level ${level}`);
				setOffer(offerAudioOnly);
				if (!offerAudioOnly) setDismissed(false);
			} catch (err) {
				console.warn("[adaptive-video]", err?.message || err);
			} finally {
				busy = false;
			}
		}, CHECK_MS);
		return () => {
			clearInterval(timer);
			setOffer(false);
		};
	}, [
		enabled,
		pcRef,
		full
	]);
	const dismiss = useCallback(() => setDismissed(true), []);
	return {
		offerAudioOnly: offer && !dismissed,
		dismiss
	};
}
//#endregion
//#region src/utils/inAppBrowser.js
var IN_APP_BROWSERS = [
	{
		name: "Facebook",
		pattern: /FBAN|FBAV|FB_IAB/i
	},
	{
		name: "Instagram",
		pattern: /Instagram/i
	},
	{
		name: "WhatsApp",
		pattern: /WhatsApp/i
	},
	{
		name: "Messenger",
		pattern: /Messenger/i
	},
	{
		name: "Line",
		pattern: /\bLine\//i
	},
	{
		name: "Twitter",
		pattern: /Twitter/i
	}
];
function detectInAppBrowser(userAgent = typeof navigator !== "undefined" ? navigator.userAgent : "") {
	if (!userAgent) return {
		isInApp: false,
		name: ""
	};
	for (const { name, pattern } of IN_APP_BROWSERS) if (pattern.test(userAgent)) return {
		isInApp: true,
		name
	};
	return {
		isInApp: false,
		name: ""
	};
}
function buildAndroidChromeIntentUrl(httpsUrl) {
	try {
		const u = new URL(httpsUrl);
		return `intent://${`${u.host}${u.pathname}${u.search}${u.hash}`}#Intent;scheme=https;package=com.android.chrome;end;`;
	} catch {
		return null;
	}
}
function isAndroidUserAgent(userAgent = typeof navigator !== "undefined" ? navigator.userAgent : "") {
	return /Android/i.test(userAgent);
}
//#endregion
//#region src/utils/precallCheck.js
var RELAY_TIMEOUT_MS = 1e4;
var TRANSPORTS = [
	"udp",
	"tcp",
	"tls"
];
var transportOf = (url) => {
	if (/^turns:/i.test(url)) return "tls";
	if (!/^turn:/i.test(url)) return "";
	return /[?&]transport=tcp/i.test(url) ? "tcp" : "udp";
};
var relayServersFor = (iceServers, transport) => (Array.isArray(iceServers) ? iceServers : []).flatMap((server) => {
	const urls = [].concat(server?.urls || []).filter((url) => transportOf(String(url)) === transport);
	return urls.length && server.username && server.credential ? [{
		urls,
		username: server.username,
		credential: server.credential
	}] : [];
});
function gathersRelayCandidate(iceServers, { PeerConnection = globalThis.RTCPeerConnection, timeoutMs = RELAY_TIMEOUT_MS } = {}) {
	return new Promise((resolve) => {
		let pc = null;
		let timer = null;
		let done = false;
		const finish = (result) => {
			if (done) return;
			done = true;
			clearTimeout(timer);
			try {
				pc?.close();
			} catch {}
			resolve(result);
		};
		try {
			pc = new PeerConnection({
				iceServers,
				iceTransportPolicy: "relay"
			});
			timer = setTimeout(() => finish(false), timeoutMs);
			pc.onicecandidateerror = (event) => {
				console.warn("[precall] relay error", {
					url: event.url,
					code: event.errorCode,
					text: event.errorText
				});
			};
			pc.onicecandidate = (event) => {
				if (!event.candidate) finish(false);
				else if (/ typ relay/.test(event.candidate.candidate || "")) finish(true);
			};
			pc.createDataChannel("precall");
			Promise.resolve(pc.createOffer()).then((offer) => pc.setLocalDescription(offer)).catch(() => finish(false));
		} catch {
			finish(false);
		}
	});
}
async function testRelays(iceServers, options) {
	const results = await Promise.all(TRANSPORTS.map(async (transport) => {
		const servers = relayServersFor(iceServers, transport);
		if (!servers.length) return [transport, "not_tested"];
		return [transport, await gathersRelayCandidate(servers, options) ? "pass" : "fail"];
	}));
	return Object.fromEntries(results);
}
function summarizePrecheck({ media, relay, inApp }) {
	const summary = {
		camera: media.camera ? "pass" : "fail",
		microphone: media.microphone ? "pass" : "fail",
		browser: inApp ? "fail" : "pass"
	};
	for (const transport of TRANSPORTS) if (relay[transport] === "pass" || relay[transport] === "fail") summary[transport] = relay[transport];
	return summary;
}
function relayMessage(relay) {
	if (!relay) return {
		status: "checking",
		text: "Checking the connection..."
	};
	const tested = TRANSPORTS.filter((t) => relay[t] !== "not_tested");
	const failed = tested.filter((t) => relay[t] === "fail");
	if (!tested.length) return {
		status: "warn",
		text: "The call relay could not be tested."
	};
	if (!failed.length) return {
		status: "ok",
		text: "Call relay reachable."
	};
	if (failed.length === tested.length) return {
		status: "warn",
		text: "Could not reach the call relay. If the call does not connect, try another network."
	};
	return {
		status: "warn",
		text: `Your network blocks ${failed.map((t) => t.toUpperCase()).join(" and ")}. The call should still work.`
	};
}
//#endregion
//#region src/components/PreCallCheck.jsx
function Row({ status, children }) {
	return /* @__PURE__ */ jsxs("li", {
		className: `hc-precall__row hc-precall__row--${status}`,
		children: [/* @__PURE__ */ jsx("span", {
			"aria-hidden": "true",
			children: status === "ok" ? "✓" : status === "warn" ? "!" : "…"
		}), /* @__PURE__ */ jsx("span", { children })]
	});
}
var deviceRow = (name, available) => available === void 0 ? {
	status: "checking",
	text: `Checking the ${name}...`
} : available ? {
	status: "ok",
	text: `${name[0].toUpperCase()}${name.slice(1)} ready.`
} : {
	status: "warn",
	text: `No ${name}. Allow it in your browser settings.`
};
function InAppWarning({ name }) {
	const [copied, setCopied] = useState(false);
	const android = isAndroidUserAgent();
	const intentUrl = android ? buildAndroidChromeIntentUrl(window.location.href) : null;
	const copy = () => navigator.clipboard?.writeText(window.location.href).then(() => setCopied(true)).catch(() => {});
	return /* @__PURE__ */ jsxs("div", {
		className: "hc-precall__inapp",
		role: "status",
		children: [/* @__PURE__ */ jsxs("p", { children: [
			"For a better call, open this page in ",
			android ? "Chrome" : "Safari",
			" instead of the ",
			name,
			" browser."
		] }), /* @__PURE__ */ jsxs("div", { children: [intentUrl && /* @__PURE__ */ jsx("a", {
			href: intentUrl,
			children: "Open in Chrome"
		}), /* @__PURE__ */ jsx("button", {
			type: "button",
			onClick: copy,
			children: copied ? "Copied!" : "Copy link"
		})] })]
	});
}
function PreCallCheck({ media, relay, inApp, className = "" }) {
	const camera = deviceRow("camera", media?.camera);
	const microphone = deviceRow("microphone", media?.microphone);
	const connection = relayMessage(relay);
	return /* @__PURE__ */ jsxs("div", {
		className: `hc-precall ${className}`.trim(),
		"data-testid": "precall-check",
		children: [inApp?.isInApp && /* @__PURE__ */ jsx(InAppWarning, { name: inApp.name }), /* @__PURE__ */ jsxs("ul", { children: [
			/* @__PURE__ */ jsx(Row, {
				status: camera.status,
				children: camera.text
			}),
			/* @__PURE__ */ jsx(Row, {
				status: microphone.status,
				children: microphone.text
			}),
			/* @__PURE__ */ jsx(Row, {
				status: connection.status,
				children: connection.text
			})
		] })]
	});
}
//#endregion
//#region src/utils/usePrecallCheck.js
function usePrecallCheck({ enabled, iceServers, media, inApp, onComplete }) {
	const [relay, setRelay] = useState(null);
	const startedRef = useRef(false);
	const reportedRef = useRef(false);
	useEffect(() => {
		if (!enabled || startedRef.current || !iceServers) return;
		startedRef.current = true;
		testRelays(iceServers).then(setRelay);
	}, [enabled, iceServers]);
	useEffect(() => {
		if (!enabled || reportedRef.current || !relay || !media) return;
		reportedRef.current = true;
		onComplete?.(summarizePrecheck({
			media,
			relay,
			inApp
		}));
	}, [
		enabled,
		relay,
		media,
		inApp,
		onComplete
	]);
	return relay;
}
//#endregion
//#region src/utils/remoteVideoWatch.js
var REMOTE_VIDEO_STALL_MS = 5e3;
var REMOTE_VIDEO_CHECK_MS = 1e3;
function createRemoteVideoWatch(stallMs = REMOTE_VIDEO_STALL_MS) {
	let lastFrames = null;
	let since = 0;
	let stage = 0;
	const reset = () => {
		lastFrames = null;
		stage = 0;
	};
	return {
		reset,
		update(now, { eligible, frames }) {
			if (!eligible || typeof frames !== "number") {
				reset();
				return "ok";
			}
			if (lastFrames === null) {
				lastFrames = frames;
				since = now;
				return stage ? "stalled" : "ok";
			}
			if (frames > lastFrames) {
				lastFrames = frames;
				since = now;
				stage = 0;
				return "ok";
			}
			lastFrames = frames;
			if (now - since < stallMs) return stage ? "stalled" : "ok";
			since = now;
			if (stage === 0) {
				stage = 1;
				return "reattach";
			}
			if (stage === 1) {
				stage = 2;
				return "restart";
			}
			return "stalled";
		}
	};
}
function presentedFrames(video) {
	const total = video?.getVideoPlaybackQuality?.().totalVideoFrames;
	return typeof total === "number" ? total : null;
}
//#endregion
//#region src/utils/keepLiveCall.js
var RESTART_BEFORE_REBUILD_MS = 12e3;
var HELD_CALL_CHECK_MS = 2e3;
var HELD_CALL_SILENCE_MS = 1e4;
var restartRecovered = (pc) => pc.connectionState ? pc.connectionState === "connected" : pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed";
var shouldHoldCall = ({ enabled, reason, connected }) => Boolean(enabled && reason === "grace_expired" && connected);
function createHeldCallWatch(startedAt, silenceMs = HELD_CALL_SILENCE_MS) {
	let lastBytes = null;
	let lastFlowAt = startedAt;
	return { update(now, { connected, bytes }) {
		const known = typeof bytes === "number";
		if (connected && (!known || lastBytes === null || bytes > lastBytes)) lastFlowAt = now;
		if (known) lastBytes = bytes;
		return now - lastFlowAt >= silenceMs ? "end" : "keep";
	} };
}
//#endregion
//#region src/utils/socketLiveness.js
var SOCKET_PROBE_TIMEOUT_MS = 3e3;
function probeSocketAlive(socket, timeoutMs = SOCKET_PROBE_TIMEOUT_MS) {
	return new Promise((resolve) => {
		if (!socket || !socket.connected) {
			resolve(false);
			return;
		}
		try {
			socket.timeout(timeoutMs).emit("hc-ping", {}, (err) => resolve(!err));
		} catch {
			resolve(false);
		}
	});
}
//#endregion
//#region src/utils/slowConnectNotice.js
var SLOW_CONNECT_MS = 3e4;
function createSlowConnectTracker({ delayMs = SLOW_CONNECT_MS, now = Date.now } = {}) {
	let since = null;
	return {
		update({ joined, peerPresent, connected, suppressed }) {
			if (!joined || !peerPresent || connected) {
				since = null;
				return false;
			}
			if (since === null) since = now();
			return !suppressed && now() - since >= delayMs;
		},
		reset() {
			since = null;
		}
	};
}
function useSlowConnectNotice(getStatus) {
	const [visible, setVisible] = useState(false);
	const getStatusRef = useRef(getStatus);
	useEffect(() => {
		getStatusRef.current = getStatus;
	});
	useEffect(() => {
		const tracker = createSlowConnectTracker();
		const id = setInterval(() => setVisible(tracker.update(getStatusRef.current())), 1e3);
		return () => {
			clearInterval(id);
			tracker.reset();
		};
	}, []);
	return visible;
}
//#endregion
//#region src/utils/localMediaRecovery.js
var hasEndedTrack = (stream) => Boolean(stream) && stream.getTracks().some((track) => track.readyState === "ended");
var DEFAULT_RECOVERY_DELAYS_MS = [
	500,
	3e3,
	8e3
];
var realSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function createLocalMediaRecovery({ hasProblem, recover, isActive = () => true, onState = () => {}, delaysMs = DEFAULT_RECOVERY_DELAYS_MS, sleep = realSleep, log = () => {} }) {
	let running = false;
	let failed = false;
	const run = async () => {
		running = true;
		onState({ phase: "recovering" });
		for (let attempt = 0; attempt < delaysMs.length; attempt += 1) {
			await sleep(delaysMs[attempt]);
			if (!isActive()) {
				running = false;
				return;
			}
			try {
				await recover();
			} catch (err) {
				log("local_media_recover_attempt_failed", {
					attempt: attempt + 1,
					error: err?.message || String(err)
				});
			}
			if (!hasProblem()) {
				running = false;
				failed = false;
				log("local_media_recovered", { attempt: attempt + 1 });
				onState(null);
				return;
			}
		}
		running = false;
		failed = true;
		log("local_media_recovery_gave_up", { attempts: delaysMs.length });
		onState({ phase: "failed" });
	};
	return {
		check(reason, { force = false } = {}) {
			if (!isActive() || running) return;
			if (!hasProblem()) {
				if (failed) {
					failed = false;
					onState(null);
				}
				return;
			}
			if (failed && !force) return;
			failed = false;
			log("local_media_problem_detected", { reason });
			run();
		},
		retryNow() {
			if (!isActive() || running) return;
			failed = false;
			run();
		},
		get running() {
			return running;
		},
		get failed() {
			return failed;
		}
	};
}
//#endregion
//#region src/utils/mediaTimeout.js
var MEDIA_ACQUIRE_TIMEOUT_MS = 8e3;
function mediaAcquireTimedOut(promise, ms = MEDIA_ACQUIRE_TIMEOUT_MS) {
	let timer;
	return Promise.race([Promise.resolve(promise).then(() => false, () => false), new Promise((resolve) => {
		timer = setTimeout(() => resolve(true), ms);
	})]).finally(() => clearTimeout(timer));
}
//#endregion
//#region src/utils/webrtcTransceivers.js
async function ensureLocalTracksSentInAnswer(pc, localStream, log = () => {}) {
	try {
		const transceivers = pc.getTransceivers();
		log("answer:transceivers_before_createAnswer", transceivers.map((t) => ({
			mid: t.mid,
			direction: t.direction,
			currentDirection: t.currentDirection,
			receiverKind: t.receiver?.track?.kind ?? null,
			senderTrackKind: t.sender?.track?.kind ?? null,
			senderTrackState: t.sender?.track?.readyState ?? null
		})));
		const liveLocalTracks = (localStream?.getTracks() || []).filter((t) => t.readyState === "live");
		const attached = new Set(transceivers.map((t) => t.sender?.track).filter(Boolean));
		for (const t of transceivers) {
			if (t.currentDirection === "stopped") continue;
			if (t.direction !== "recvonly" && t.direction !== "inactive") continue;
			const senderTrack = t.sender?.track;
			if (senderTrack) {
				if (senderTrack.readyState === "live") {
					const was = t.direction;
					t.direction = "sendrecv";
					log("answer:transceiver_forced_sendrecv", {
						mid: t.mid,
						was,
						kind: senderTrack.kind
					});
				}
				continue;
			}
			const kind = t.receiver?.track?.kind;
			const spare = liveLocalTracks.find((tr) => tr.kind === kind && !attached.has(tr));
			if (!spare) continue;
			try {
				await t.sender.replaceTrack(spare);
				attached.add(spare);
				const was = t.direction;
				t.direction = "sendrecv";
				log("answer:transceiver_attached_spare_track", {
					mid: t.mid,
					was,
					kind
				});
			} catch (err) {
				log("answer:transceiver_attach_failed", {
					mid: t.mid,
					kind,
					message: err?.message
				});
			}
		}
	} catch (err) {
		log("answer:ensureLocalTracksSent_ERROR", { message: err?.message });
	}
}
//#endregion
export { nextJoinRetryDelay as A, canRequestPeerRestart as B, AudioOnlyOffer as C, iceRecoveryBudgetRefilled as D, createRestartRequestBackoff as E, VideoCallingImage_default as F, restartRequestAction as G, firstOfferDelay as H, useMobileCallControls as I, CallMoreMenu as L, retryDebugPollInboundVideoStats as M, extractDtlsFingerprint as N, isRetryableDirectCode as O, extractSdpDirections as P, RATE_LIMITED_RETRY_DELAYS_MS as R, isAdaptiveVideoEnabled as S, buildCallStatsSample as T, isPeerDrivenRebuild as U, doctorNeedsPatientRebuild as V, offerBlocker as W, PreCallCheck as _, hasEndedTrack as a, isAndroidUserAgent as b, HELD_CALL_CHECK_MS as c, restartRecovered as d, shouldHoldCall as f, usePrecallCheck as g, presentedFrames as h, createLocalMediaRecovery as i, retryDebugLog as j, isTerminalDenyReason as k, RESTART_BEFORE_REBUILD_MS as l, createRemoteVideoWatch as m, MEDIA_ACQUIRE_TIMEOUT_MS as n, useSlowConnectNotice as o, REMOTE_VIDEO_CHECK_MS as p, mediaAcquireTimedOut as r, probeSocketAlive as s, ensureLocalTracksSentInAnswer as t, createHeldCallWatch as u, buildAndroidChromeIntentUrl as v, flagEnabled as w, useAdaptiveVideo as x, detectInAppBrowser as y, REJOIN_RESTART_HOLD_MS as z };
