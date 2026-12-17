import { t as api } from "./api-Hy3yifFV.js";
import { n as apiBaseOf } from "../entry-server.js";
import socket from "./socket-X6-5neJ-.js";
import { A as nextJoinRetryDelay, C as AudioOnlyOffer, D as iceRecoveryBudgetRefilled, E as createRestartRequestBackoff, F as VideoCallingImage_default, I as useMobileCallControls, L as CallMoreMenu, N as extractDtlsFingerprint, O as isRetryableDirectCode, S as isAdaptiveVideoEnabled, T as buildCallStatsSample, U as isPeerDrivenRebuild, _ as PreCallCheck, a as hasEndedTrack, b as isAndroidUserAgent, c as HELD_CALL_CHECK_MS, d as restartRecovered, f as shouldHoldCall, g as usePrecallCheck, h as presentedFrames, i as createLocalMediaRecovery, j as retryDebugLog, l as RESTART_BEFORE_REBUILD_MS, m as createRemoteVideoWatch, o as useSlowConnectNotice, p as REMOTE_VIDEO_CHECK_MS, r as mediaAcquireTimedOut, s as probeSocketAlive, t as ensureLocalTracksSentInAnswer, u as createHeldCallWatch, v as buildAndroidChromeIntentUrl, w as flagEnabled, x as useAdaptiveVideo, y as detectInAppBrowser } from "./webrtcTransceivers-s0Pca42a.js";
import { Link, useParams } from "react-router-dom";
import { useCallback, useEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { FiAlertTriangle, FiClock, FiMaximize, FiMaximize2, FiMessageSquare, FiMic, FiMicOff, FiMinimize, FiMinimize2, FiPhoneOff, FiRefreshCw, FiSend, FiUser, FiVideo, FiVideoOff, FiX } from "react-icons/fi";
//#region src/utils/rtcIceConfig.js
var parseCsv = (value) => String(value || "").split(",").map((item) => item.trim()).filter(Boolean);
var isTurnUrl = (url) => /^turns?:/i.test(String(url || ""));
var normalizeIceUrls = (urls) => Array.isArray(urls) ? urls : parseCsv(urls);
var isSupportedIceUrl = (url) => /^(stun|stuns|turn|turns):/i.test(String(url || ""));
var sanitizeIceCredential = (value) => typeof value === "string" ? value.trim() : value;
var sanitizeIceServers = (iceServers) => {
	if (!Array.isArray(iceServers)) return [];
	return iceServers.reduce((servers, server) => {
		if (!server || typeof server !== "object") return servers;
		const urls = normalizeIceUrls(server.urls).filter(isSupportedIceUrl);
		if (!urls.length) return servers;
		const sanitized = { urls: urls.length === 1 ? urls[0] : urls };
		const username = sanitizeIceCredential(server.username);
		const credential = sanitizeIceCredential(server.credential);
		if (username) sanitized.username = username;
		if (credential) sanitized.credential = credential;
		if (server.credentialType === "password" || server.credentialType === "oauth") sanitized.credentialType = server.credentialType;
		servers.push(sanitized);
		return servers;
	}, []);
};
var validateIceServers = (iceServers) => {
	if (!Array.isArray(iceServers) || iceServers.length === 0) return "No ICE servers are configured.";
	for (const server of iceServers) {
		const urls = normalizeIceUrls(server?.urls);
		if (!urls.length) return "An ICE server is missing urls.";
		for (const url of urls) if (isTurnUrl(url)) {
			if (!server.username || !server.credential) return "TURN servers require username and credential.";
		}
	}
	return "";
};
var hasTurnServer = (iceServers) => Array.isArray(iceServers) && iceServers.some((server) => normalizeIceUrls(server?.urls).some(isTurnUrl));
var DEFAULT_STUN_URLS = ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"];
var buildStunOnlyConfig = (stunUrlsCsv) => {
	const configured = parseCsv(stunUrlsCsv).filter((url) => /^stuns?:/i.test(url));
	return {
		iceServers: (configured.length ? configured : DEFAULT_STUN_URLS).map((urls) => ({ urls })),
		iceCandidatePoolSize: 10,
		bundlePolicy: "max-bundle",
		rtcpMuxPolicy: "require"
	};
};
var configuredStunUrls = () => {
	try {
		return "stun:stun.l.google.com:19302";
	} catch {
		return "";
	}
};
var STUN_ONLY_CONFIG = buildStunOnlyConfig(configuredStunUrls());
//#endregion
//#region src/utils/directPinRunner.js
var PIN_RETRY_DELAYS_MS = [
	1e3,
	2e3,
	4e3
];
var PIN_RESPONSE_TIMEOUT_MS = 12e3;
function createPinActionRunner({ emit, onGiveUp, delaysMs = PIN_RETRY_DELAYS_MS, responseTimeoutMs = PIN_RESPONSE_TIMEOUT_MS, setTimer = setTimeout, clearTimer = clearTimeout }) {
	let action = null;
	let attempt = 0;
	let timer = null;
	const clear = () => {
		if (timer !== null) clearTimer(timer);
		timer = null;
	};
	const send = () => {
		if (!action) return;
		emit(action);
		clear();
		timer = setTimer(() => {
			timer = null;
			retryOrGiveUp();
		}, responseTimeoutMs);
	};
	function retryOrGiveUp() {
		if (!action) return false;
		if (attempt >= delaysMs.length) {
			action = null;
			attempt = 0;
			clear();
			onGiveUp();
			return false;
		}
		const delay = delaysMs[attempt];
		attempt += 1;
		clear();
		timer = setTimer(() => {
			timer = null;
			send();
		}, delay);
		return true;
	}
	return {
		start(nextAction) {
			clear();
			action = nextAction;
			attempt = 0;
			send();
		},
		serverError() {
			return retryOrGiveUp();
		},
		done() {
			clear();
			action = null;
			attempt = 0;
		},
		get active() {
			return action !== null;
		}
	};
}
//#endregion
//#region src/utils/micLevelMeter.js
function createMicLevelMeter(stream) {
	const audioTracks = stream?.getAudioTracks?.() ?? [];
	if (audioTracks.length === 0) return null;
	const AudioContextImpl = window.AudioContext || window.webkitAudioContext;
	if (!AudioContextImpl) return null;
	let ctx;
	let source;
	let analyser;
	try {
		ctx = new AudioContextImpl();
		source = ctx.createMediaStreamSource(new MediaStream([audioTracks[0]]));
		analyser = ctx.createAnalyser();
		analyser.fftSize = 2048;
		analyser.smoothingTimeConstant = .6;
		source.connect(analyser);
	} catch {
		ctx?.close?.().catch(() => {});
		return null;
	}
	const data = new Uint8Array(analyser.frequencyBinCount);
	let stopped = false;
	let smoothedLevel = 0;
	return {
		getLevel() {
			if (stopped) return 0;
			analyser.getByteTimeDomainData(data);
			let sumSquares = 0;
			for (let i = 0; i < data.length; i++) {
				const normalized = (data[i] - 128) / 128;
				sumSquares += normalized * normalized;
			}
			const rms = Math.sqrt(sumSquares / data.length);
			const raw = Math.min(1, rms * 4);
			smoothedLevel = smoothedLevel * .7 + raw * .3;
			return smoothedLevel;
		},
		stop() {
			if (stopped) return;
			stopped = true;
			try {
				source.disconnect();
				analyser.disconnect();
			} catch {}
			ctx.close().catch(() => {});
		}
	};
}
//#endregion
//#region src/pages/DirectVideoCall.jsx
var MEDIA_CONSTRAINTS = {
	audio: {
		echoCancellation: true,
		noiseSuppression: true,
		autoGainControl: true
	},
	video: {
		width: {
			ideal: 1280,
			max: 1920
		},
		height: {
			ideal: 720,
			max: 1080
		},
		frameRate: {
			ideal: 30,
			max: 30
		},
		facingMode: "user"
	}
};
var mediaErrorMessage = (err) => {
	if (!navigator.mediaDevices?.getUserMedia) return "Your browser blocked camera/microphone access because this page isn't loaded over a secure (HTTPS) connection.";
	switch (err?.name) {
		case "NotAllowedError":
		case "PermissionDeniedError": return "Camera/microphone permission was denied. You can still join without them, or allow access and retry.";
		case "NotFoundError":
		case "DevicesNotFoundError": return "No camera or microphone was found on this device. You can still join without them.";
		case "NotReadableError":
		case "TrackStartError": return "Your camera or microphone is already in use by another app. Close it and retry.";
		default: return "Camera or microphone access failed. You can still join without them.";
	}
};
async function getCallMediaStream() {
	try {
		return await navigator.mediaDevices.getUserMedia(MEDIA_CONSTRAINTS);
	} catch {
		try {
			return await navigator.mediaDevices.getUserMedia({
				audio: {
					echoCancellation: true,
					noiseSuppression: true,
					autoGainControl: true
				},
				video: true
			});
		} catch (secondErr) {
			const partialStream = new MediaStream();
			let lastErr = secondErr;
			try {
				(await navigator.mediaDevices.getUserMedia({
					audio: false,
					video: MEDIA_CONSTRAINTS.video
				})).getTracks().forEach((track) => partialStream.addTrack(track));
			} catch (videoErr) {
				lastErr = videoErr;
			}
			try {
				(await navigator.mediaDevices.getUserMedia({
					audio: MEDIA_CONSTRAINTS.audio,
					video: false
				})).getTracks().forEach((track) => partialStream.addTrack(track));
			} catch (audioErr) {
				lastErr = audioErr;
			}
			if (partialStream.getTracks().length > 0) return partialStream;
			throw lastErr;
		}
	}
}
var ROOM_ERROR_MESSAGES = {
	not_found: "This meeting link is invalid.",
	expired: "This meeting link has expired.",
	closed: "This meeting has ended.",
	full: "This meeting already has two participants.",
	invalid: "This meeting link is invalid.",
	server_error: "Something went wrong while checking this link. Please try again."
};
var NAME_STORAGE_KEY = "dvc-guest-name";
var SESSION_TOKEN_KEY_PREFIX = "dvc-session-";
function getStoredSessionToken(roomId) {
	try {
		return localStorage.getItem(`${SESSION_TOKEN_KEY_PREFIX}${roomId}`) || "";
	} catch {
		return "";
	}
}
function storeSessionToken(roomId, token) {
	try {
		if (token) localStorage.setItem(`${SESSION_TOKEN_KEY_PREFIX}${roomId}`, token);
		else localStorage.removeItem(`${SESSION_TOKEN_KEY_PREFIX}${roomId}`);
	} catch {}
}
function roleLabel(role) {
	return role === "doctor" ? "Doctor" : role === "patient" ? "Patient" : "";
}
function getOrCreateGuestId(roomId) {
	const key = `dvc-guest-id-${roomId}`;
	let id = "";
	try {
		id = localStorage.getItem(key) || "";
	} catch {
		id = "";
	}
	if (!id) {
		id = typeof crypto?.randomUUID === "function" ? crypto.randomUUID() : `guest-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
		try {
			localStorage.setItem(key, id);
		} catch {}
	}
	return id;
}
var fmtDuration = (secs) => {
	return `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
};
var fmtTime = (iso) => {
	if (!iso) return "";
	return new Date(iso).toLocaleTimeString([], {
		hour: "2-digit",
		minute: "2-digit"
	});
};
var makeMessageKey = () => typeof crypto?.randomUUID === "function" ? crypto.randomUUID() : `msg-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
var makeOfferId = () => typeof crypto?.randomUUID === "function" ? crypto.randomUUID() : `offer-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
var CHAT_SEND_COOLDOWN_MS = 300;
var CONNECTION_STATS_INTERVAL_MS = 5e3;
var DIRECT_CALL_STATS_DEFAULT_INTERVAL_MS = 5e3;
var DIRECT_CALL_STATS_WATCHED_INTERVAL_MS = 1500;
var MUTED_REMINDER_LEVEL_THRESHOLD = .15;
var MUTED_REMINDER_SUSTAIN_MS = 1e3;
var MUTED_REMINDER_COOLDOWN_MS = 8e3;
var MUTED_REMINDER_TOAST_MS = 3e3;
var RETRY_MEDIA_TIMEOUT_MS = 1e4;
var ICE_RESTART_DELAY_MS = 2500;
var ICE_MAX_RECOVERY_ATTEMPTS = 4;
var ICE_RECOVERY_COOLDOWN_MS = 3e4;
var OFFER_ANSWER_TIMEOUT_MS = 8e3;
var PENDING_OFFER_MAX_AGE_MS = 15e3;
var RECONNECT_STALL_MS = 12e3;
var MAX_RECONNECT_STALL_RETRIES = 3;
var CONNECTION_FAIL_TIMEOUT_MS = 25e3;
var REBUILD_GRACE_MS = 3e3;
var ORPHANED_ANSWER_RECHECK_MS = 4e3;
var MEDIA_STALL_NEVER_CONNECTED_MS = 1e4;
var MEDIA_STALL_COOLDOWN_MS = 25e3;
var AUTO_REBUILD_MAX_COUNT = 3;
var AUTO_REBUILD_WINDOW_MS = 6e4;
var KEEP_LIVE_CALL_ENABLED = flagEnabled(void 0);
var PRECALL_CHECK_ENABLED = flagEnabled(void 0);
var ADAPTIVE_VIDEO_ENABLED = isAdaptiveVideoEnabled(void 0);
var FULL_CAMERA_TUNING = {};
var isPcConnected = (peer) => !!peer && (peer.connectionState === "connected" || peer.iceConnectionState === "connected" || peer.iceConnectionState === "completed");
var ICE_FETCH_RETRY_DELAYS_MS = [1200];
async function fetchDirectRoomIceConfig(roomId) {
	for (let attempt = 0; attempt <= ICE_FETCH_RETRY_DELAYS_MS.length; attempt += 1) try {
		const iceServers = sanitizeIceServers((await api.get(`/api/direct-video-room/${roomId}/ice-servers`, { timeout: 6e3 })).data?.iceServers);
		const validationError = validateIceServers(iceServers);
		if (!validationError && iceServers.length) return {
			iceServers,
			iceCandidatePoolSize: STUN_ONLY_CONFIG.iceCandidatePoolSize,
			bundlePolicy: "max-bundle",
			rtcpMuxPolicy: "require"
		};
		console.error("[direct-video-call] /ice-servers returned an unusable config — falling back to STUN only:", validationError || "no ICE servers in response");
		break;
	} catch (err) {
		const nextDelay = ICE_FETCH_RETRY_DELAYS_MS[attempt];
		if (nextDelay === void 0) {
			console.warn("[direct-video-call] /ice-servers fetch failed, falling back to STUN only:", err.message);
			break;
		}
		await new Promise((resolve) => setTimeout(resolve, nextDelay));
	}
	return STUN_ONLY_CONFIG;
}
var playVideoElement = async (videoEl) => {
	if (!videoEl) return true;
	try {
		const playResult = videoEl.play?.();
		if (playResult && typeof playResult.then === "function") await playResult;
		return true;
	} catch (err) {
		console.warn("Video playback was blocked:", err?.message || err);
		return false;
	}
};
var watchVideoOrientation = (videoEl, onOrientationChange) => {
	if (!videoEl) return () => {};
	const update = () => {
		const { videoWidth, videoHeight } = videoEl;
		if (videoWidth && videoHeight) onOrientationChange(videoHeight > videoWidth);
	};
	update();
	videoEl.addEventListener("loadedmetadata", update);
	videoEl.addEventListener("resize", update);
	return () => {
		videoEl.removeEventListener("loadedmetadata", update);
		videoEl.removeEventListener("resize", update);
	};
};
var deriveConnectionQuality = (diagnostics, previousSample) => {
	if (diagnostics.rtt === null) return "unknown";
	let lossRatio = 0;
	if (previousSample) {
		const deltaReceived = diagnostics.packetsReceived - previousSample.packetsReceived;
		const deltaLost = diagnostics.packetsLost - previousSample.packetsLost;
		if (deltaLost > 0 && deltaReceived + deltaLost > 0) lossRatio = deltaLost / (deltaReceived + deltaLost);
	}
	if (diagnostics.rtt > 400 || lossRatio > .08) return "poor";
	if (diagnostics.rtt > 200 || lossRatio > .03) return "weak";
	return "good";
};
function PinInput({ value, onChange, disabled }) {
	const inputs = useRef([]);
	const digits = (value + "      ").slice(0, 6).split("");
	const move = (i) => inputs.current[i]?.focus();
	const handleChange = (i, e) => {
		const ch = e.target.value.replace(/\D/g, "").slice(-1);
		const arr = [...digits];
		arr[i] = ch || " ";
		onChange(arr.join("").trimEnd().replace(/ /g, ""));
		if (ch && i < 5) move(i + 1);
	};
	const handleKey = (i, e) => {
		if (e.key === "Backspace") {
			const arr = [...digits];
			if (arr[i].trim()) {
				arr[i] = " ";
				onChange(arr.join("").trimEnd().replace(/ /g, ""));
			} else if (i > 0) {
				arr[i - 1] = " ";
				onChange(arr.join("").trimEnd().replace(/ /g, ""));
				move(i - 1);
			}
		}
	};
	const handlePaste = (e) => {
		e.preventDefault();
		const text = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
		onChange(text);
		move(Math.min(text.length, 5));
	};
	return /* @__PURE__ */ jsx("div", {
		className: "dvcall-pin-boxes",
		children: [
			0,
			1,
			2,
			3,
			4,
			5
		].map((i) => /* @__PURE__ */ jsx("input", {
			ref: (el) => {
				inputs.current[i] = el;
			},
			type: "text",
			inputMode: "numeric",
			maxLength: 1,
			value: digits[i].trim(),
			disabled,
			onChange: (e) => handleChange(i, e),
			onKeyDown: (e) => handleKey(i, e),
			onPaste: handlePaste,
			className: "dvcall-pin-box",
			"aria-label": `PIN digit ${i + 1}`,
			autoFocus: i === 0
		}, i))
	});
}
function DirectVideoCall() {
	const { roomId } = useParams();
	const guestIdRef = useRef(getOrCreateGuestId(roomId));
	const [tabId] = useState(() => typeof crypto?.randomUUID === "function" ? crypto.randomUUID() : `tab-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
	const [stage, setStage] = useState("checking");
	const stageRef = useRef("checking");
	useEffect(() => {
		stageRef.current = stage;
	}, [stage]);
	const [errorInfo, setErrorInfo] = useState(null);
	const [hasPin, setHasPin] = useState(false);
	const [role, setRole] = useState("");
	const roleRef = useRef("");
	const sessionTokenRef = useRef("");
	const [pinDigits, setPinDigits] = useState("");
	const [pinVerifying, setPinVerifying] = useState(false);
	const [pinError, setPinError] = useState("");
	const [pinBlocked, setPinBlocked] = useState(false);
	const [pinConflictRole, setPinConflictRole] = useState("");
	const [takingOver, setTakingOver] = useState(false);
	const [endedReason, setEndedReason] = useState("left");
	const [closedMsg, setClosedMsg] = useState("");
	const [guestName, setGuestName] = useState(() => {
		try {
			return localStorage.getItem(NAME_STORAGE_KEY) || "";
		} catch {
			return "";
		}
	});
	const [previewMicOn, setPreviewMicOn] = useState(true);
	const [previewCamOn, setPreviewCamOn] = useState(true);
	const [previewError, setPreviewError] = useState("");
	const [previewMicLevel, setPreviewMicLevel] = useState(0);
	const [networkCheck, setNetworkCheck] = useState({
		status: "checking",
		msg: ""
	});
	const [joining, setJoining] = useState(false);
	const [previewAttempt, setPreviewAttempt] = useState(0);
	const [nameError, setNameError] = useState("");
	const [roomFullHint, setRoomFullHint] = useState(false);
	const [inAppBrowser] = useState(() => detectInAppBrowser());
	const [inAppBannerDismissed, setInAppBannerDismissed] = useState(false);
	const [linkCopied, setLinkCopied] = useState(false);
	const copyMeetingLink = useCallback(async () => {
		try {
			await navigator.clipboard.writeText(window.location.href);
			setLinkCopied(true);
			setTimeout(() => setLinkCopied(false), 1800);
		} catch {}
	}, []);
	const [callStatus, setCallStatus] = useState("waiting");
	const beingMonitoredRef = useRef(false);
	const [peerLeftNotice, setPeerLeftNotice] = useState(false);
	const [peerName, setPeerName] = useState("");
	const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
	const [micOn, setMicOn] = useState(true);
	const [camOn, setCamOn] = useState(true);
	const [peerMicOff, setPeerMicOff] = useState(false);
	const [peerCamOff, setPeerCamOff] = useState(false);
	const [chatOpen, setChatOpen] = useState(false);
	const [messages, setMessages] = useState([]);
	const [chatText, setChatText] = useState("");
	const [duration, setDuration] = useState(0);
	const [chatSendCoolingDown, setChatSendCoolingDown] = useState(false);
	const [isOffline, setIsOffline] = useState(typeof navigator !== "undefined" ? !navigator.onLine : false);
	const [isSwapped, setIsSwapped] = useState(false);
	const [isSelfViewMinimized, setIsSelfViewMinimized] = useState(false);
	const [isMainVideoPortrait, setIsMainVideoPortrait] = useState(false);
	const [isPipVideoPortrait, setIsPipVideoPortrait] = useState(false);
	const [isFullscreen, setIsFullscreen] = useState(false);
	const mobileControls = useMobileCallControls();
	const [playbackBlocked, setPlaybackBlocked] = useState(false);
	const [pipPos, setPipPos] = useState({
		x: null,
		y: null
	});
	const [localAudioMissing, setLocalAudioMissing] = useState(false);
	const [retryingInCallMedia, setRetryingInCallMedia] = useState(false);
	const retryingInCallMediaRef = useRef(false);
	const [iceRelayWarning, setIceRelayWarning] = useState(false);
	const previewVideoRef = useRef(null);
	const nameInputRef = useRef(null);
	const mainVideoRef = useRef(null);
	const pipVideoRef = useRef(null);
	const remoteAudioRef = useRef(null);
	const mainVideoOrientationCleanupRef = useRef(null);
	const pipVideoOrientationCleanupRef = useRef(null);
	const localStreamRef = useRef(null);
	const localMediaPromiseRef = useRef(null);
	const remoteStreamRef = useRef(new MediaStream());
	const pcRef = useRef(null);
	const pcSetupGenerationRef = useRef(0);
	const peerRebuildInProgressRef = useRef(false);
	const cleanupDoneRef = useRef(false);
	const micOnRef = useRef(true);
	const camOnRef = useRef(true);
	const previewMicOnRef = useRef(true);
	const previewCamOnRef = useRef(true);
	const isInitiatorRef = useRef(false);
	const resumedSessionRef = useRef(false);
	const peerPresentRef = useRef(false);
	const isSwappedRef = useRef(false);
	const makingOfferRef = useRef(false);
	const ignoreOfferRef = useRef(false);
	const ignoreOfferResetTimerRef = useRef(null);
	const pendingCandidatesRef = useRef([]);
	const pendingRemoteOfferRef = useRef(null);
	const mountedRef = useRef(true);
	const startedRef = useRef(false);
	const joinedRef = useRef(false);
	const timerRef = useRef(null);
	const chatEndRef = useRef(null);
	const chatSendCooldownTimerRef = useRef(null);
	const pageRef = useRef(null);
	const pipRef = useRef(null);
	const dragRef = useRef({
		active: false,
		ox: 0,
		oy: 0,
		ex: 0,
		ey: 0
	});
	const statsTimerRef = useRef(null);
	const lastStatsSampleRef = useRef(null);
	const lastRouteRef = useRef({});
	const staleResumeTimerRef = useRef(null);
	const heldCallTimerRef = useRef(null);
	const [videoPaused, setVideoPaused] = useState(false);
	const remoteVideoRestartRef = useRef(() => {});
	const peerCamOffRef = useRef(false);
	const lastRttRef = useRef(null);
	const lastJitterRef = useRef(null);
	const lastQualityRef = useRef("unknown");
	const directCallStatsTimerRef = useRef(null);
	const lastStatsEmitAtRef = useRef(0);
	const iceConfigPromiseRef = useRef(null);
	const iceRestartTimerRef = useRef(null);
	const iceRecoveryAttemptsRef = useRef(0);
	const lastIceRecoveryAtRef = useRef(0);
	const restartBackoffRef = useRef(createRestartRequestBackoff());
	const hasConnectedOnceRef = useRef(false);
	const remoteRebindPendingRef = useRef(false);
	const lastRemoteFingerprintRef = useRef(null);
	const pcCreatedAtRef = useRef(0);
	const autoRebuildTimestampsRef = useRef([]);
	const peerRebuildTimestampsRef = useRef([]);
	const orphanedAnswerCheckTimerRef = useRef(null);
	const mediaStallSampleRef = useRef(null);
	const mediaStallConsecutiveCountRef = useRef(0);
	const mediaStallCooldownUntilRef = useRef(0);
	const retryDebugPrevConnStateRef = useRef(null);
	const retryDebugPrevIceStateRef = useRef(null);
	const connectionFailTimerRef = useRef(null);
	const reconnectStallTimerRef = useRef(null);
	const reconnectStallCountRef = useRef(0);
	const pendingOfferIdRef = useRef(null);
	const offerAnswerTimeoutRef = useRef(null);
	const reconnectInProgressRef = useRef(false);
	const verifyingVisibilityRef = useRef(false);
	const setupPeerConnectionRef = useRef(() => {});
	const requestPcRebuildRef = useRef(async () => {});
	const armConnectWatchdogsRef = useRef(() => {});
	const kickIceRecoveryRef = useRef(() => {});
	const networkRecoveryRef = useRef(() => {});
	const networkRecoveryInProgressRef = useRef(false);
	const [reconnectStalled, setReconnectStalled] = useState(false);
	const [joinRetryPhase, setJoinRetryPhase] = useState(null);
	const [mediaRecovery, setMediaRecovery] = useState(null);
	const localMediaRecoveryRef = useRef(null);
	const pinRunnerRef = useRef(null);
	const joinDenyAttemptRef = useRef(0);
	const joinedOnceRef = useRef(false);
	const joinRetryTimerRef = useRef(null);
	const rejoinRoomRef = useRef(() => {});
	const [waitingForOldPeer, setWaitingForOldPeer] = useState(false);
	const waitingForOldPeerRef = useRef(false);
	const clearWaitingForOldPeer = useCallback(() => {
		if (!waitingForOldPeerRef.current) return;
		waitingForOldPeerRef.current = false;
		setWaitingForOldPeer(false);
		setReconnectStalled(false);
	}, []);
	const [manualReconnecting, setManualReconnecting] = useState(false);
	const manualReconnectCooldownTimerRef = useRef(null);
	const releaseManualReconnectGuard = useCallback(() => {
		if (!reconnectInProgressRef.current) return;
		reconnectInProgressRef.current = false;
		setManualReconnecting(false);
		clearTimeout(manualReconnectCooldownTimerRef.current);
		manualReconnectCooldownTimerRef.current = null;
	}, []);
	useEffect(() => {
		if (chatOpen) chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [messages, chatOpen]);
	useEffect(() => {
		mountedRef.current = true;
		return () => {
			mountedRef.current = false;
		};
	}, []);
	useEffect(() => {
		isSwappedRef.current = isSwapped;
	}, [isSwapped]);
	useEffect(() => {
		micOnRef.current = micOn;
	}, [micOn]);
	useEffect(() => {
		camOnRef.current = camOn;
	}, [camOn]);
	useEffect(() => {
		previewMicOnRef.current = previewMicOn;
	}, [previewMicOn]);
	useEffect(() => {
		previewCamOnRef.current = previewCamOn;
	}, [previewCamOn]);
	useEffect(() => {
		const handleOffline = () => {
			setIsOffline(true);
			if (stageRef.current === "call" && socket.connected) socket.emit("direct-call-problem", {
				roomId,
				reason: "network_lost"
			});
		};
		const handleOnline = () => {
			setIsOffline(false);
			if (!socket.connected) socket.connect();
			else probeSocketAlive(socket).then((alive) => {
				if (alive) return;
				socket.disconnect();
				socket.connect();
			});
			restartBackoffRef.current.reset();
			kickIceRecoveryRef.current();
			networkRecoveryRef.current();
		};
		window.addEventListener("offline", handleOffline);
		window.addEventListener("online", handleOnline);
		return () => {
			window.removeEventListener("offline", handleOffline);
			window.removeEventListener("online", handleOnline);
		};
	}, []);
	useEffect(() => {
		const handlePageHide = () => {
			if (stageRef.current !== "call" || !navigator.sendBeacon) return;
			const url = `${apiBaseOf("")}/api/direct-video-room/${roomId}/leaving?guestId=${encodeURIComponent(guestIdRef.current)}`;
			navigator.sendBeacon(url);
		};
		window.addEventListener("pagehide", handlePageHide);
		return () => window.removeEventListener("pagehide", handlePageHide);
	}, [roomId]);
	useEffect(() => {
		const handleFullscreenChange = () => {
			setIsFullscreen(Boolean(document.fullscreenElement));
		};
		document.addEventListener("fullscreenchange", handleFullscreenChange);
		return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
	}, []);
	useEffect(() => {
		let alive = true;
		api.get(`/api/direct-video-room/${roomId}/status`).then((res) => {
			if (!alive) return;
			if (!res.data?.valid) {
				const reason = res.data?.reason || "not_found";
				setStage("error");
				setErrorInfo({
					code: reason,
					msg: ROOM_ERROR_MESSAGES[reason] || ROOM_ERROR_MESSAGES.not_found
				});
				return;
			}
			setRoomFullHint(Boolean(res.data?.full));
			const pinRoom = Boolean(res.data?.hasPin);
			setHasPin(pinRoom);
			if (pinRoom) {
				const stored = getStoredSessionToken(roomId);
				if (stored) {
					sessionTokenRef.current = stored;
					setStage("prejoin");
					return;
				}
				setStage("pin");
				return;
			}
			setStage("prejoin");
		}).catch((err) => {
			if (!alive) return;
			const reason = err.response?.status === 404 ? "not_found" : "server_error";
			setStage("error");
			setErrorInfo({
				code: reason,
				msg: ROOM_ERROR_MESSAGES[reason]
			});
		});
		return () => {
			alive = false;
		};
	}, [roomId]);
	useEffect(() => {
		if (stage !== "pin") return;
		const handlePinOk = ({ role: grantedRole, sessionToken: token } = {}) => {
			pinRunnerRef.current?.done();
			setPinVerifying(false);
			setTakingOver(false);
			setPinConflictRole("");
			setRole(grantedRole || "");
			roleRef.current = grantedRole || "";
			sessionTokenRef.current = token || "";
			storeSessionToken(roomId, token || "");
			setStage("prejoin");
		};
		const handlePinError = ({ msg, blocked, code } = {}) => {
			if (code === "server_error" && pinRunnerRef.current?.serverError()) return;
			pinRunnerRef.current?.done();
			setPinVerifying(false);
			setTakingOver(false);
			setPinBlocked(Boolean(blocked));
			setPinError(msg || "Incorrect PIN. Please check and try again.");
			if (!blocked) setPinDigits("");
		};
		const handlePinConflict = ({ role: conflictRole } = {}) => {
			pinRunnerRef.current?.done();
			setPinVerifying(false);
			setPinError("");
			setPinConflictRole(conflictRole || "");
		};
		socket.on("direct-pin-ok", handlePinOk);
		socket.on("direct-pin-error", handlePinError);
		socket.on("direct-pin-conflict", handlePinConflict);
		if (!socket.connected) socket.connect();
		return () => {
			socket.off("direct-pin-ok", handlePinOk);
			socket.off("direct-pin-error", handlePinError);
			socket.off("direct-pin-conflict", handlePinConflict);
		};
	}, [stage, roomId]);
	const getPinRunner = useCallback(() => {
		if (!pinRunnerRef.current) pinRunnerRef.current = createPinActionRunner({
			emit: (action) => {
				if (!socket.connected) socket.connect();
				if (action.type === "takeover") socket.emit("direct-session-takeover", {
					roomId,
					pin: action.pin,
					guestId: guestIdRef.current,
					role: action.role
				});
				else socket.emit("verify-direct-pin", {
					roomId,
					pin: action.pin,
					guestId: guestIdRef.current
				});
			},
			onGiveUp: () => {
				console.warn("[direct-video-call] PIN request got no usable answer after retries");
				setPinVerifying(false);
				setTakingOver(false);
				setPinError("We couldn't reach the meeting service. Check your connection and press Verify again.");
			}
		});
		return pinRunnerRef.current;
	}, [roomId]);
	useEffect(() => () => pinRunnerRef.current?.done(), []);
	const submitPin = useCallback((event) => {
		event?.preventDefault();
		if (pinVerifying || pinDigits.length !== 6) return;
		setPinError("");
		setPinBlocked(false);
		setPinConflictRole("");
		setPinVerifying(true);
		getPinRunner().start({
			type: "verify",
			pin: pinDigits
		});
	}, [
		pinVerifying,
		pinDigits,
		getPinRunner
	]);
	const confirmTakeover = useCallback(() => {
		if (!pinConflictRole || pinVerifying) return;
		setPinError("");
		setPinVerifying(true);
		setTakingOver(true);
		getPinRunner().start({
			type: "takeover",
			pin: pinDigits,
			role: pinConflictRole
		});
	}, [
		pinConflictRole,
		pinDigits,
		pinVerifying,
		getPinRunner
	]);
	const cancelTakeover = useCallback(() => {
		setPinConflictRole("");
		setPinDigits("");
	}, []);
	useEffect(() => {
		if (stage !== "prejoin") return;
		setPreviewError("");
		let cancelled = false;
		let micMeter = null;
		let micMeterRaf = null;
		const stopMicMeter = () => {
			if (micMeterRaf) cancelAnimationFrame(micMeterRaf);
			micMeterRaf = null;
			micMeter?.stop();
			micMeter = null;
			setPreviewMicLevel(0);
		};
		const startMicMeter = (stream) => {
			stopMicMeter();
			micMeter = createMicLevelMeter(stream);
			if (!micMeter) return;
			const tick = () => {
				if (cancelled) return;
				setPreviewMicLevel(micMeter.getLevel());
				micMeterRaf = requestAnimationFrame(tick);
			};
			tick();
		};
		const mediaPromise = getCallMediaStream();
		localMediaPromiseRef.current = mediaPromise;
		const adopt = (stream) => {
			if (cancelled && !joinedRef.current) {
				stream.getTracks().forEach((track) => track.stop());
				return;
			}
			localStreamRef.current = stream;
			if (!cancelled) {
				if (previewVideoRef.current) {
					previewVideoRef.current.muted = true;
					previewVideoRef.current.srcObject = stream;
				}
				setPreviewMicOn(stream.getAudioTracks().length > 0);
				setPreviewCamOn(stream.getVideoTracks().length > 0);
				setPreviewError("");
				setPrecallMedia({
					camera: stream.getVideoTracks().length > 0,
					microphone: stream.getAudioTracks().length > 0
				});
				startMicMeter(stream);
			}
		};
		(async () => {
			const timedOut = await mediaAcquireTimedOut(mediaPromise, RETRY_MEDIA_TIMEOUT_MS);
			if (cancelled) return;
			if (timedOut) {
				isInitiatorRef.current;
				setPreviewError("Camera/microphone access is taking too long. Check permissions and try again, or join without them.");
				setPrecallMedia({
					camera: false,
					microphone: false
				});
				mediaPromise.then(adopt).catch((err) => {
					if (!cancelled) setPreviewError(mediaErrorMessage(err));
				});
				return;
			}
			try {
				adopt(await mediaPromise);
			} catch (err) {
				if (!cancelled) {
					setPreviewError(mediaErrorMessage(err));
					setPrecallMedia({
						camera: false,
						microphone: false
					});
				}
			}
		})();
		return () => {
			cancelled = true;
			stopMicMeter();
			if (!joinedRef.current) {
				const stream = localStreamRef.current;
				if (stream) {
					stream.getTracks().forEach((track) => track.stop());
					localStreamRef.current = null;
				}
				localMediaPromiseRef.current = null;
			}
		};
	}, [
		stage,
		previewAttempt,
		roomId
	]);
	const [precallServers, setPrecallServers] = useState(null);
	const [precallMedia, setPrecallMedia] = useState(null);
	const precallSummaryRef = useRef(null);
	const precallRoomJoinedRef = useRef(false);
	const sendPrecheck = useCallback(() => {
		if (!precallRoomJoinedRef.current || !precallSummaryRef.current || !socket.connected) return;
		socket.emit("direct-precall-check", {
			roomId,
			checks: precallSummaryRef.current
		});
		precallSummaryRef.current = null;
	}, [roomId]);
	const keepPrecheck = useCallback((checks) => {
		precallSummaryRef.current = checks;
		sendPrecheck();
	}, [sendPrecheck]);
	const precallRelay = usePrecallCheck({
		enabled: PRECALL_CHECK_ENABLED,
		iceServers: precallServers,
		media: precallMedia,
		inApp: inAppBrowser.isInApp,
		onComplete: keepPrecheck
	});
	useEffect(() => {
		if (stage !== "prejoin") return;
		let cancelled = false;
		setNetworkCheck({
			status: "checking",
			msg: ""
		});
		const startedAt = Date.now();
		api.get(`/api/direct-video-room/${roomId}/ice-servers`, { timeout: 6e3 }).then((res) => {
			if (cancelled) return;
			const latencyMs = Date.now() - startedAt;
			setPrecallServers(res.data?.iceServers || []);
			const noTurn = res.data?.warning === "no_turn";
			setNetworkCheck({
				status: noTurn ? "warning" : "ok",
				msg: noTurn ? `Reachable (~${latencyMs}ms), but relay servers are unavailable — calls on strict networks may struggle to connect.` : `Reachable (~${latencyMs}ms).`
			});
		}).catch(() => {
			if (cancelled) return;
			setNetworkCheck({
				status: "error",
				msg: "Could not reach the call server to check your connection. You can still try to join."
			});
		});
		return () => {
			cancelled = true;
		};
	}, [stage, roomId]);
	const startCallTimer = useCallback(() => {
		if (timerRef.current) return;
		timerRef.current = setInterval(() => {
			setDuration((d) => d + 1);
		}, 1e3);
	}, []);
	const stopCallTimer = useCallback(() => {
		clearInterval(timerRef.current);
		timerRef.current = null;
	}, []);
	const stopStatsCollection = useCallback(() => {
		clearInterval(statsTimerRef.current);
		statsTimerRef.current = null;
		lastStatsSampleRef.current = null;
	}, []);
	const evaluateMediaStallWatchdog = useCallback((pc, statsReport) => {
		if (heldCallTimerRef.current) return;
		if (Date.now() < mediaStallCooldownUntilRef.current) return;
		const pcAgeMs = pcCreatedAtRef.current ? Date.now() - pcCreatedAtRef.current : 0;
		let videoBytesReceived = null;
		let videoFramesDecoded = null;
		let audioBytesReceived = null;
		for (const report of statsReport.values()) {
			if (report.type !== "inbound-rtp" || report.isRemote) continue;
			if (report.kind === "video" || report.mediaType === "video") {
				videoBytesReceived = typeof report.bytesReceived === "number" ? report.bytesReceived : null;
				videoFramesDecoded = typeof report.framesDecoded === "number" ? report.framesDecoded : null;
			} else if (report.kind === "audio" || report.mediaType === "audio") audioBytesReceived = typeof report.bytesReceived === "number" ? report.bytesReceived : null;
		}
		const prev = mediaStallSampleRef.current;
		mediaStallSampleRef.current = {
			videoBytesReceived,
			videoFramesDecoded,
			audioBytesReceived
		};
		if (!prev) return;
		const grew = (now, before) => typeof now !== "number" || typeof before !== "number" || now > before;
		if (grew(audioBytesReceived, prev.audioBytesReceived)) {
			mediaStallConsecutiveCountRef.current = 0;
			clearWaitingForOldPeer();
			return;
		}
		const remoteCameraLooksOff = (remoteStreamRef.current?.getVideoTracks?.()[0])?.muted === true;
		const videoGrew = grew(videoBytesReceived, prev.videoBytesReceived) || grew(videoFramesDecoded, prev.videoFramesDecoded);
		const neverConnected = (pc.connectionState === "new" || pc.connectionState === "connecting") && pcAgeMs > MEDIA_STALL_NEVER_CONNECTED_MS;
		const connectedButSilent = pc.connectionState === "connected" && !videoGrew && !remoteCameraLooksOff;
		isInitiatorRef.current;
		if (!neverConnected && !connectedButSilent) {
			mediaStallConsecutiveCountRef.current = 0;
			if (videoGrew) clearWaitingForOldPeer();
			return;
		}
		mediaStallConsecutiveCountRef.current += 1;
		const requiredSamples = isInitiatorRef.current ? 2 : 3;
		pc.connectionState, mediaStallConsecutiveCountRef.current;
		if (mediaStallConsecutiveCountRef.current < requiredSamples) return;
		mediaStallConsecutiveCountRef.current = 0;
		mediaStallCooldownUntilRef.current = Date.now() + MEDIA_STALL_COOLDOWN_MS;
		requestPcRebuildRef.current(neverConnected ? "media_never_connected" : "media_stall", {});
	}, [roomId, clearWaitingForOldPeer]);
	const startStatsCollection = useCallback((pc) => {
		stopStatsCollection();
		statsTimerRef.current = setInterval(async () => {
			if (!pc || pc.signalingState === "closed") {
				stopStatsCollection();
				return;
			}
			try {
				const stats = await pc.getStats();
				const diagnostics = {
					rtt: null,
					packetsReceived: 0,
					packetsLost: 0
				};
				let jitterSum = 0;
				let jitterStreams = 0;
				for (const report of stats.values()) if (report.type === "candidate-pair" && report.state === "succeeded") {
					if (typeof report.currentRoundTripTime === "number") diagnostics.rtt = Math.round(report.currentRoundTripTime * 1e3);
				} else if (report.type === "inbound-rtp" && !report.isRemote) {
					if (typeof report.packetsReceived === "number") diagnostics.packetsReceived += report.packetsReceived;
					if (typeof report.packetsLost === "number") diagnostics.packetsLost += report.packetsLost;
					if (typeof report.jitter === "number") {
						jitterSum += report.jitter;
						jitterStreams += 1;
					}
				}
				const quality = deriveConnectionQuality(diagnostics, lastStatsSampleRef.current);
				lastStatsSampleRef.current = {
					packetsReceived: diagnostics.packetsReceived,
					packetsLost: diagnostics.packetsLost
				};
				lastRttRef.current = diagnostics.rtt;
				lastJitterRef.current = jitterStreams > 0 ? Math.round(jitterSum / jitterStreams * 1e3) : null;
				lastQualityRef.current = quality;
				const { sample: routeSample } = buildCallStatsSample(stats, null, Date.now());
				lastRouteRef.current = {
					iceType: routeSample.iceType,
					relayProtocol: routeSample.relayProtocol,
					turnHost: routeSample.turnHost
				};
				evaluateMediaStallWatchdog(pc, stats);
			} catch (err) {
				console.warn("[direct-video-call] getStats failed:", err.message);
			}
		}, CONNECTION_STATS_INTERVAL_MS);
	}, [stopStatsCollection, evaluateMediaStallWatchdog]);
	useEffect(() => {
		if (stage !== "call") return void 0;
		directCallStatsTimerRef.current = setInterval(() => {
			if (!socket.connected) return;
			const intervalMs = beingMonitoredRef.current ? DIRECT_CALL_STATS_WATCHED_INTERVAL_MS : DIRECT_CALL_STATS_DEFAULT_INTERVAL_MS;
			const now = Date.now();
			if (now - lastStatsEmitAtRef.current < intervalMs) return;
			lastStatsEmitAtRef.current = now;
			const sample = lastStatsSampleRef.current;
			socket.emit("direct-call-stats", {
				roomId,
				...lastRouteRef.current,
				micOn: micOnRef.current,
				camOn: camOnRef.current,
				connectionState: pcRef.current?.connectionState || "unknown",
				rtt: lastRttRef.current,
				jitter: lastJitterRef.current,
				quality: lastQualityRef.current,
				packetLoss: sample && sample.packetsReceived + sample.packetsLost > 0 ? sample.packetsLost / (sample.packetsReceived + sample.packetsLost) : null
			});
		}, DIRECT_CALL_STATS_WATCHED_INTERVAL_MS);
		return () => {
			clearInterval(directCallStatsTimerRef.current);
			directCallStatsTimerRef.current = null;
		};
	}, [roomId, stage]);
	const playAssignedVideos = useCallback(async () => {
		const mainOk = await playVideoElement(mainVideoRef.current);
		const pipOk = await playVideoElement(pipVideoRef.current);
		const remoteAudioOk = await playVideoElement(remoteAudioRef.current);
		const remoteVideoEl = isSwappedRef.current ? pipVideoRef.current : mainVideoRef.current;
		const remoteVideoOk = remoteVideoEl === pipVideoRef.current ? pipOk : mainOk;
		setPlaybackBlocked(Boolean(remoteStreamRef.current?.getTracks().length) && (!remoteAudioOk || Boolean(remoteVideoEl?.srcObject) && !remoteVideoOk));
	}, []);
	const assignStreams = useCallback((swapped) => {
		if (mainVideoRef.current) mainVideoRef.current.srcObject = swapped ? localStreamRef.current : remoteStreamRef.current;
		if (pipVideoRef.current) pipVideoRef.current.srcObject = swapped ? remoteStreamRef.current : localStreamRef.current;
		if (remoteAudioRef.current) remoteAudioRef.current.srcObject = remoteStreamRef.current;
		playAssignedVideos();
	}, [playAssignedVideos]);
	const setMainVideoRef = useCallback((node) => {
		mainVideoRef.current = node;
		if (node) node.muted = true;
		mainVideoOrientationCleanupRef.current?.();
		mainVideoOrientationCleanupRef.current = node ? watchVideoOrientation(node, setIsMainVideoPortrait) : null;
	}, []);
	const setPipVideoRef = useCallback((node) => {
		pipVideoRef.current = node;
		if (node) node.muted = true;
		pipVideoOrientationCleanupRef.current?.();
		pipVideoOrientationCleanupRef.current = node ? watchVideoOrientation(node, setIsPipVideoPortrait) : null;
	}, []);
	useEffect(() => {
		if (isSelfViewMinimized) return;
		const frameId = requestAnimationFrame(() => {
			assignStreams(isSwappedRef.current);
		});
		return () => cancelAnimationFrame(frameId);
	}, [isSelfViewMinimized, assignStreams]);
	const mutedReminderMeterRef = useRef(null);
	const mutedReminderRafRef = useRef(null);
	const mutedReminderCreditMsRef = useRef(0);
	const mutedReminderLastTickAtRef = useRef(0);
	const mutedReminderLastShownAtRef = useRef(0);
	const [showMutedToast, setShowMutedToast] = useState(false);
	const stopMutedReminderMeter = useCallback(() => {
		if (mutedReminderRafRef.current) cancelAnimationFrame(mutedReminderRafRef.current);
		mutedReminderRafRef.current = null;
		const current = mutedReminderMeterRef.current;
		if (current) {
			current.meter.stop();
			current.meterTrack.stop();
		}
		mutedReminderMeterRef.current = null;
		mutedReminderCreditMsRef.current = 0;
		mutedReminderLastTickAtRef.current = 0;
	}, []);
	const setupMutedReminderMeter = useCallback((stream) => {
		stopMutedReminderMeter();
		const audioTrack = stream?.getAudioTracks?.()[0];
		if (!audioTrack) return;
		let meterTrack;
		try {
			meterTrack = audioTrack.clone();
		} catch {
			return;
		}
		meterTrack.enabled = true;
		const meter = createMicLevelMeter(new MediaStream([meterTrack]));
		if (!meter) {
			meterTrack.stop();
			return;
		}
		mutedReminderMeterRef.current = {
			meter,
			meterTrack
		};
		const tick = () => {
			if (!mountedRef.current) return;
			const now = Date.now();
			const dt = mutedReminderLastTickAtRef.current ? now - mutedReminderLastTickAtRef.current : 16;
			mutedReminderLastTickAtRef.current = now;
			const level = meter.getLevel();
			if (!micOnRef.current) {
				if (level > MUTED_REMINDER_LEVEL_THRESHOLD) mutedReminderCreditMsRef.current = Math.min(MUTED_REMINDER_SUSTAIN_MS, mutedReminderCreditMsRef.current + dt);
				else mutedReminderCreditMsRef.current = Math.max(0, mutedReminderCreditMsRef.current - dt * .2);
				if (mutedReminderCreditMsRef.current >= MUTED_REMINDER_SUSTAIN_MS && now - mutedReminderLastShownAtRef.current >= MUTED_REMINDER_COOLDOWN_MS) {
					mutedReminderLastShownAtRef.current = now;
					mutedReminderCreditMsRef.current = 0;
					setShowMutedToast(true);
					window.setTimeout(() => {
						if (mountedRef.current) setShowMutedToast(false);
					}, MUTED_REMINDER_TOAST_MS);
				}
			} else mutedReminderCreditMsRef.current = 0;
			mutedReminderRafRef.current = requestAnimationFrame(tick);
		};
		tick();
	}, [stopMutedReminderMeter]);
	const cleanupCall = useCallback(() => {
		stopMutedReminderMeter();
		beingMonitoredRef.current = false;
		clearInterval(directCallStatsTimerRef.current);
		directCallStatsTimerRef.current = null;
		if (cleanupDoneRef.current) return;
		cleanupDoneRef.current = true;
		socket.emit("leave-direct-room", { roomId });
		clearTimeout(iceRestartTimerRef.current);
		iceRestartTimerRef.current = null;
		clearTimeout(reconnectStallTimerRef.current);
		reconnectStallTimerRef.current = null;
		clearTimeout(connectionFailTimerRef.current);
		connectionFailTimerRef.current = null;
		clearTimeout(offerAnswerTimeoutRef.current);
		offerAnswerTimeoutRef.current = null;
		clearTimeout(orphanedAnswerCheckTimerRef.current);
		orphanedAnswerCheckTimerRef.current = null;
		clearTimeout(manualReconnectCooldownTimerRef.current);
		manualReconnectCooldownTimerRef.current = null;
		clearTimeout(ignoreOfferResetTimerRef.current);
		ignoreOfferResetTimerRef.current = null;
		ignoreOfferRef.current = false;
		pendingOfferIdRef.current = null;
		pendingRemoteOfferRef.current = null;
		pendingCandidatesRef.current = [];
		peerPresentRef.current = false;
		pcSetupGenerationRef.current += 1;
		localMediaPromiseRef.current = null;
		setReconnectStalled(false);
		const pc = pcRef.current;
		if (pc) {
			pc.onicecandidate = null;
			pc.ontrack = null;
			pc.onnegotiationneeded = null;
			pc.onconnectionstatechange = null;
			pc.oniceconnectionstatechange = null;
			pc.close();
			pcRef.current = null;
		}
		const stream = localStreamRef.current;
		if (stream) {
			stream.getTracks().forEach((track) => track.stop());
			localStreamRef.current = null;
		}
		stopCallTimer();
		stopStatsCollection();
	}, [
		roomId,
		stopCallTimer,
		stopStatsCollection,
		stopMutedReminderMeter
	]);
	useEffect(() => {
		peerCamOffRef.current = peerCamOff;
	}, [peerCamOff]);
	useEffect(() => {
		if (stage !== "call" || !KEEP_LIVE_CALL_ENABLED) return void 0;
		const watch = createRemoteVideoWatch();
		const timer = setInterval(() => {
			const video = isSwappedRef.current ? pipVideoRef.current : mainVideoRef.current;
			const stream = remoteStreamRef.current;
			const result = watch.update(Date.now(), {
				eligible: Boolean(pcRef.current?.connectionState === "connected" && !peerCamOffRef.current && stream?.getVideoTracks().length && document.visibilityState === "visible"),
				frames: presentedFrames(video)
			});
			setVideoPaused(result !== "ok");
			if (result === "reattach") {
				remoteStreamRef.current = new MediaStream(stream.getTracks());
				assignStreams(isSwappedRef.current);
			} else if (result === "restart") remoteVideoRestartRef.current();
		}, REMOTE_VIDEO_CHECK_MS);
		return () => {
			clearInterval(timer);
			setVideoPaused(false);
		};
	}, [stage, assignStreams]);
	useEffect(() => {
		if (stage !== "call") return;
		if (startedRef.current) return;
		if (!window.RTCPeerConnection || !navigator.mediaDevices?.getUserMedia) {
			setStage("error");
			setErrorInfo({
				code: "unsupported_browser",
				msg: "Your browser doesn't support video calls. Please use a recent version of Chrome, Edge, Firefox, or Safari."
			});
			return;
		}
		startedRef.current = true;
		iceConfigPromiseRef.current = fetchDirectRoomIceConfig(roomId);
		const flushPendingCandidates = async () => {
			const pc = pcRef.current;
			if (!pc) return;
			const queued = pendingCandidatesRef.current;
			pendingCandidatesRef.current = [];
			for (const candidate of queued) try {
				await pc.addIceCandidate(candidate);
			} catch (err) {
				console.error("[direct-video-call] queued ICE candidate failed", err);
			}
		};
		const clearOfferAnswerTimeout = () => {
			clearTimeout(offerAnswerTimeoutRef.current);
			offerAnswerTimeoutRef.current = null;
		};
		const resetIgnoredOffer = () => {
			clearTimeout(ignoreOfferResetTimerRef.current);
			ignoreOfferResetTimerRef.current = null;
			ignoreOfferRef.current = false;
		};
		const markIgnoredOffer = () => {
			resetIgnoredOffer();
			ignoreOfferRef.current = true;
			ignoreOfferResetTimerRef.current = window.setTimeout(resetIgnoredOffer, ICE_RESTART_DELAY_MS * 2);
		};
		const safeRollback = async (pc) => {
			try {
				await pc.setLocalDescription({ type: "rollback" });
				return true;
			} catch (err) {
				console.warn("[direct-video-call] SDP rollback unsupported or failed:", err?.message || err);
				return false;
			}
		};
		const armOfferAnswerTimeout = (offerId) => {
			clearOfferAnswerTimeout();
			offerAnswerTimeoutRef.current = window.setTimeout(async () => {
				offerAnswerTimeoutRef.current = null;
				const pc = pcRef.current;
				if (!mountedRef.current || !pc || pc.signalingState === "closed") return;
				if (pendingOfferIdRef.current !== offerId) return;
				if (pc.signalingState !== "have-local-offer") {
					pendingOfferIdRef.current = null;
					return;
				}
				console.warn(`[direct-video-call] no answer received for offer ${offerId} within ${OFFER_ANSWER_TIMEOUT_MS}ms — rolling back to retry.`);
				try {
					const rolledBack = await safeRollback(pc);
					pendingOfferIdRef.current = null;
					if (!rolledBack) {
						createAndSendIceRestartOffer();
						return;
					}
					const stashedOffer = takeStashedOffer();
					if (stashedOffer) handleOffer(stashedOffer);
					else createAndSendIceRestartOffer();
				} catch (err) {
					pendingOfferIdRef.current = null;
					console.error("[direct-video-call] rollback after offer-answer timeout failed", err);
				}
			}, OFFER_ANSWER_TIMEOUT_MS);
		};
		const createAndSendIceRestartOffer = async () => {
			const pc = pcRef.current;
			if (!pc || makingOfferRef.current) return;
			if (pc.signalingState !== "stable") return;
			try {
				makingOfferRef.current = true;
				const offer = await pc.createOffer({ iceRestart: true });
				if (!mountedRef.current || pc.signalingState === "closed") return;
				await pc.setLocalDescription(offer);
				const offerId = makeOfferId();
				pendingOfferIdRef.current = offerId;
				isInitiatorRef.current, reconnectInProgressRef.current, extractDtlsFingerprint(pc.localDescription?.sdp);
				socket.emit("direct-video-offer", {
					roomId,
					offer: pc.localDescription,
					offerId
				});
				armOfferAnswerTimeout(offerId);
			} catch (err) {
				console.error("[direct-video-call] ICE restart offer failed", err);
			} finally {
				makingOfferRef.current = false;
			}
		};
		const cancelOrphanedAnswerRecheck = () => {
			clearTimeout(orphanedAnswerCheckTimerRef.current);
			orphanedAnswerCheckTimerRef.current = null;
		};
		const requestPcRebuild = async (reason, options = {}) => {
			const { offerToReplay, manual = false } = options;
			isInitiatorRef.current;
			const peerDriven = isPeerDrivenRebuild(reason);
			const history = peerDriven ? peerRebuildTimestampsRef : autoRebuildTimestampsRef;
			if (!manual) {
				const now = Date.now();
				history.current = history.current.filter((t) => now - t < AUTO_REBUILD_WINDOW_MS);
				if (history.current.length >= (peerDriven ? 15 : AUTO_REBUILD_MAX_COUNT)) {
					history.current.length;
					if (offerToReplay && peerPresentRef.current) pendingRemoteOfferRef.current = offerToReplay;
					setReconnectStalled(true);
					return;
				}
			}
			if (peerRebuildInProgressRef.current) {
				if (!manual) {
					if (offerToReplay && peerPresentRef.current) pendingRemoteOfferRef.current = offerToReplay;
					return;
				}
			}
			peerRebuildInProgressRef.current = true;
			if (!manual) history.current.push(Date.now());
			try {
				cancelOrphanedAnswerRecheck();
				if (offerToReplay) pendingRemoteOfferRef.current = offerToReplay;
				const stalePc = pcRef.current;
				if (stalePc) {
					stalePc.connectionState, stalePc.iceConnectionState, stalePc.signalingState, pcCreatedAtRef.current && Date.now() - pcCreatedAtRef.current;
					stalePc.onicecandidate = null;
					stalePc.ontrack = null;
					stalePc.onnegotiationneeded = null;
					stalePc.onconnectionstatechange = null;
					stalePc.oniceconnectionstatechange = null;
					stalePc.close();
				}
				pcRef.current = null;
				pendingCandidatesRef.current = [];
				pendingOfferIdRef.current = null;
				makingOfferRef.current = false;
				resetIgnoredOffer();
				clearOfferAnswerTimeout();
				clearTimeout(iceRestartTimerRef.current);
				iceRestartTimerRef.current = null;
				clearTimeout(connectionFailTimerRef.current);
				connectionFailTimerRef.current = null;
				iceRecoveryAttemptsRef.current = 0;
				restartBackoffRef.current.reset();
				lastRemoteFingerprintRef.current = null;
				mediaStallSampleRef.current = null;
				mediaStallConsecutiveCountRef.current = 0;
				pcSetupGenerationRef.current += 1;
				await setupPeerConnectionRef.current();
			} finally {
				peerRebuildInProgressRef.current = false;
			}
		};
		const scheduleOrphanedAnswerRecheck = (reason) => {
			isInitiatorRef.current;
			const checkPc = pcRef.current;
			const checkGeneration = pcSetupGenerationRef.current;
			cancelOrphanedAnswerRecheck();
			orphanedAnswerCheckTimerRef.current = window.setTimeout(() => {
				orphanedAnswerCheckTimerRef.current = null;
				if (!mountedRef.current || pcRef.current !== checkPc || pcSetupGenerationRef.current !== checkGeneration) return;
				const pc = checkPc;
				const isHealthy = pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed";
				pc.connectionState, pc.iceConnectionState;
				if (!isHealthy) requestPcRebuild(`orphaned_answer:${reason}`);
			}, ORPHANED_ANSWER_RECHECK_MS);
		};
		const takeStashedOffer = () => {
			const stashed = pendingRemoteOfferRef.current;
			pendingRemoteOfferRef.current = null;
			if (!stashed) return null;
			if (Date.now() - (stashed.receivedAt || Date.now()) <= PENDING_OFFER_MAX_AGE_MS) return stashed;
			isInitiatorRef.current, stashed.offerId;
			return null;
		};
		const handleOffer = async (incoming = {}) => {
			const payload = incoming.receivedAt ? incoming : {
				...incoming,
				receivedAt: Date.now()
			};
			const { offer, offerId: incomingOfferId } = payload;
			if (!offer) return;
			const pc = pcRef.current;
			const retryDebugRole = isInitiatorRef.current ? "initiator" : "guest";
			if (!pc) {
				peerPresentRef.current;
				if (peerPresentRef.current) pendingRemoteOfferRef.current = payload;
				return;
			}
			pcCreatedAtRef.current && Date.now() - pcCreatedAtRef.current;
			const incomingFingerprint = extractDtlsFingerprint(offer?.sdp);
			const previousFingerprint = lastRemoteFingerprintRef.current;
			const peerFingerprintChanged = incomingFingerprint != null && previousFingerprint != null && incomingFingerprint !== previousFingerprint;
			const polite = !isInitiatorRef.current;
			const offerCollision = makingOfferRef.current || pc.signalingState !== "stable";
			if (!polite && offerCollision && !peerFingerprintChanged) markIgnoredOffer();
			else resetIgnoredOffer();
			pc.signalingState, pc.connectionState, pc.iceConnectionState, makingOfferRef.current, ignoreOfferRef.current;
			if (peerFingerprintChanged) {
				await requestPcRebuild("fingerprint_changed", { offerToReplay: payload });
				return;
			}
			if (ignoreOfferRef.current) return;
			try {
				if (offerCollision && pc.signalingState === "have-local-offer") {
					const rolledBack = await safeRollback(pc);
					pendingOfferIdRef.current = null;
					clearOfferAnswerTimeout();
					if (!rolledBack) {
						if (polite && peerPresentRef.current) pendingRemoteOfferRef.current = payload;
						return;
					}
				} else if (offerCollision) {
					pc.signalingState;
					if (polite && peerPresentRef.current) pendingRemoteOfferRef.current = payload;
					return;
				}
				if (pc.signalingState !== "stable" && pc.signalingState !== "have-remote-offer") {
					pc.signalingState;
					if (polite && peerPresentRef.current) pendingRemoteOfferRef.current = payload;
					return;
				}
				try {
					await pc.setRemoteDescription(offer);
				} catch (err) {
					const looksLikeStalePcRenegotiation = err?.name === "InvalidAccessError" || /m-line/i.test(err?.message || "");
					err?.name, err?.message, err?.stack;
					if (looksLikeStalePcRenegotiation) {
						await requestPcRebuild("sdp_error", { offerToReplay: payload });
						return;
					}
					throw err;
				}
				lastRemoteFingerprintRef.current = incomingFingerprint;
				await flushPendingCandidates();
				await ensureLocalTracksSentInAnswer(pc, localStreamRef.current, (label, data) => /* @__PURE__ */ retryDebugLog(retryDebugRole, roomId, label, data));
				if (!mountedRef.current || pc.signalingState === "closed") return;
				let answer;
				try {
					answer = await pc.createAnswer();
				} catch (err) {
					err?.name, err?.message, err?.stack;
					throw err;
				}
				try {
					await pc.setLocalDescription(answer);
				} catch (err) {
					err?.name, err?.message, err?.stack;
					throw err;
				}
				socket.emit("direct-video-answer", {
					roomId,
					answer: pc.localDescription,
					offerId: incomingOfferId
				});
			} catch (err) {
				console.error("[direct-video-call] offer handling failed", err);
				err?.name, err?.message, err?.stack;
				if (polite && peerPresentRef.current && !pendingRemoteOfferRef.current) pendingRemoteOfferRef.current = payload;
			}
		};
		const handleAnswer = async ({ answer, offerId: receivedOfferId } = {}) => {
			const pc = pcRef.current;
			if (!pc || !answer) return;
			isInitiatorRef.current;
			pendingOfferIdRef.current, pc.signalingState, reconnectInProgressRef.current;
			if (pc.signalingState !== "have-local-offer") {
				pc.signalingState;
				scheduleOrphanedAnswerRecheck("wrong_signaling_state");
				return;
			}
			const expectedOfferId = pendingOfferIdRef.current;
			if (!expectedOfferId || receivedOfferId !== expectedOfferId) {
				console.warn(`[direct-video-call] rejecting stale answer (expected ${expectedOfferId || "none"}, got ${receivedOfferId || "none"})`);
				scheduleOrphanedAnswerRecheck("offerid_mismatch");
				return;
			}
			const answerFingerprint = extractDtlsFingerprint(answer?.sdp);
			const knownRemoteFingerprint = lastRemoteFingerprintRef.current;
			if (answerFingerprint != null && knownRemoteFingerprint != null && answerFingerprint !== knownRemoteFingerprint) {
				await requestPcRebuild("answer_fingerprint_changed");
				return;
			}
			resetIgnoredOffer();
			try {
				await pc.setRemoteDescription(answer);
				if (answerFingerprint) lastRemoteFingerprintRef.current = answerFingerprint;
				pendingOfferIdRef.current = null;
				clearOfferAnswerTimeout();
				await flushPendingCandidates();
				const stashedOffer = takeStashedOffer();
				if (stashedOffer) handleOffer(stashedOffer);
			} catch (err) {
				console.error("[direct-video-call] answer handling failed", err);
				err?.name, err?.message, err?.stack;
			}
		};
		const handleIceCandidate = async ({ candidate } = {}) => {
			if (!candidate) return;
			const pc = pcRef.current;
			if (!pc || !pc.remoteDescription || !pc.remoteDescription.type) {
				if (peerPresentRef.current) pendingCandidatesRef.current.push(candidate);
				return;
			}
			try {
				await pc.addIceCandidate(candidate);
			} catch (err) {
				if (!ignoreOfferRef.current) console.error("[direct-video-call] addIceCandidate failed", err);
			}
		};
		const scheduleStaleRebuild = (stalePc) => {
			if (staleResumeTimerRef.current) return;
			staleResumeTimerRef.current = window.setTimeout(() => {
				staleResumeTimerRef.current = null;
				if (!mountedRef.current || pcRef.current !== stalePc || !peerPresentRef.current) return;
				if (restartRecovered(stalePc)) return;
				if (!socket.connected) {
					scheduleStaleRebuild(stalePc);
					return;
				}
				requestPcRebuild("peer_joined_unhealthy_resume");
			}, RESTART_BEFORE_REBUILD_MS);
		};
		const stopHoldingCall = () => {
			window.clearInterval(heldCallTimerRef.current);
			heldCallTimerRef.current = null;
		};
		const holdCall = (heldPc) => {
			if (heldCallTimerRef.current) return;
			const watch = createHeldCallWatch(Date.now());
			heldCallTimerRef.current = window.setInterval(async () => {
				const bytes = await sampleInboundBytes(heldPc);
				if (!mountedRef.current || !heldCallTimerRef.current) return;
				if (pcRef.current !== heldPc) {
					stopHoldingCall();
					return;
				}
				if (watch.update(Date.now(), {
					connected: isPcConnected(heldPc),
					bytes
				}) === "end") handleParticipantLeft();
			}, HELD_CALL_CHECK_MS);
		};
		const handlePeerJoined = ({ name, resumedCall } = {}) => {
			if (!mountedRef.current) return;
			restartBackoffRef.current.reset();
			if (heldCallTimerRef.current) {
				stopHoldingCall();
				clearWaitingForOldPeer();
			}
			peerPresentRef.current = true;
			setPeerLeftNotice(false);
			setPeerName(name || "");
			setPeerMicOff(false);
			setPeerCamOff(false);
			announceMediaState();
			const resuming = resumedCall || resumedSessionRef.current;
			const existingPc = pcRef.current;
			const existingPcHealthy = !!existingPc && (existingPc.connectionState === "connected" || existingPc.iceConnectionState === "connected" || existingPc.iceConnectionState === "completed");
			const pcAgeMs = pcCreatedAtRef.current ? Date.now() - pcCreatedAtRef.current : Infinity;
			const staleResumed = Boolean(existingPc && resuming && !existingPcHealthy && pcAgeMs > REBUILD_GRACE_MS);
			const pcNeedsTeardown = Boolean(existingPc && (existingPc.signalingState === "closed" || existingPc.connectionState === "failed" || staleResumed && !KEEP_LIVE_CALL_ENABLED));
			isInitiatorRef.current, existingPc?.connectionState, existingPc?.iceConnectionState, existingPc?.signalingState, peerRebuildInProgressRef.current;
			const hadConnection = existingPcHealthy;
			setCallStatus((prev) => {
				if (prev === "connected") return prev;
				return resuming ? "reconnecting" : "connecting";
			});
			if (pcNeedsTeardown) requestPcRebuild("peer_joined_unhealthy_resume");
			else if (!peerRebuildInProgressRef.current) setupPeerConnection();
			startConnectionWatchdog();
			startReconnectStallWatch(resuming ? 8e3 : 2e4);
			if (staleResumed && !pcNeedsTeardown) {
				scheduleIceRestart();
				scheduleStaleRebuild(existingPc);
			}
			if (resumedCall && hadConnection) window.setTimeout(() => {
				const pc = pcRef.current;
				if (!mountedRef.current || !pc || pc.signalingState === "closed") return;
				if (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") return;
				if (isInitiatorRef.current) createAndSendIceRestartOffer();
				else requestPeerIceRestart();
			}, 500);
		};
		const handleDirectPeerSocketDown = () => {
			if (!mountedRef.current || !peerPresentRef.current) return;
			isInitiatorRef.current;
			waitingForOldPeerRef.current = true;
			setWaitingForOldPeer(true);
			if (!KEEP_LIVE_CALL_ENABLED || !isPcConnected(pcRef.current)) setReconnectStalled(true);
		};
		const handleDirectPeerSocketUp = () => {
			if (!mountedRef.current) return;
			isInitiatorRef.current;
			clearWaitingForOldPeer();
		};
		const handleParticipantLeft = (payload) => {
			if (!mountedRef.current) return;
			const currentPc = pcRef.current;
			if (shouldHoldCall({
				enabled: KEEP_LIVE_CALL_ENABLED,
				reason: payload?.reason,
				connected: isPcConnected(currentPc)
			})) {
				holdCall(currentPc);
				return;
			}
			stopHoldingCall();
			window.clearTimeout(staleResumeTimerRef.current);
			staleResumeTimerRef.current = null;
			peerPresentRef.current = false;
			setPeerLeftNotice(true);
			setPeerName("");
			setCallStatus("waiting");
			clearReconnectStallWatch();
			clearOfferAnswerTimeout();
			clearTimeout(iceRestartTimerRef.current);
			iceRestartTimerRef.current = null;
			clearTimeout(connectionFailTimerRef.current);
			connectionFailTimerRef.current = null;
			pendingOfferIdRef.current = null;
			pendingRemoteOfferRef.current = null;
			pendingCandidatesRef.current = [];
			restartBackoffRef.current.reset();
			iceRecoveryAttemptsRef.current = 0;
			makingOfferRef.current = false;
			resetIgnoredOffer();
			pcSetupGenerationRef.current += 1;
			iceConfigPromiseRef.current = fetchDirectRoomIceConfig(roomId);
			stopStatsCollection();
			cancelOrphanedAnswerRecheck();
			mediaStallSampleRef.current = null;
			mediaStallConsecutiveCountRef.current = 0;
			lastRemoteFingerprintRef.current = null;
			clearWaitingForOldPeer();
			const pc = pcRef.current;
			if (pc) {
				pc.onicecandidate = null;
				pc.ontrack = null;
				pc.onnegotiationneeded = null;
				pc.onconnectionstatechange = null;
				pc.oniceconnectionstatechange = null;
				pc.close();
				pcRef.current = null;
			}
			const remoteStream = remoteStreamRef.current;
			remoteStream.getTracks().forEach((track) => {
				track.stop();
				remoteStream.removeTrack(track);
			});
			assignStreams(isSwappedRef.current);
		};
		const handleRoomClosed = ({ msg } = {}) => {
			if (!mountedRef.current) return;
			setEndedReason("closed");
			setClosedMsg(msg || "");
			cleanupCall();
			setStage("ended");
		};
		const handleDuplicateSession = () => {
			if (!mountedRef.current) return;
			cleanupCall();
			setStage("error");
			setErrorInfo({
				code: "duplicate_session",
				msg: "This meeting was opened in another tab or window."
			});
		};
		const handleSeatTakenOver = () => {
			if (!mountedRef.current) return;
			cleanupCall();
			setStage("error");
			setErrorInfo({
				code: "seat_taken_over",
				msg: "This call is now open in another browser or device."
			});
		};
		const handlePresencePing = (_data, ack) => {
			if (typeof ack === "function") ack();
		};
		const handleMediaState = ({ isMicOff, isCamOff } = {}) => {
			if (!mountedRef.current) return;
			setPeerMicOff(Boolean(isMicOff));
			setPeerCamOff(Boolean(isCamOff));
		};
		const handleMonitoringActive = (active) => {
			if (!mountedRef.current) return;
			beingMonitoredRef.current = Boolean(active);
		};
		const handleRoomError = ({ code, msg } = {}) => {
			if (!mountedRef.current) return;
			cleanupCall();
			if (code === "pin_required") {
				storeSessionToken(roomId, "");
				sessionTokenRef.current = "";
				setPinError("");
				setStage("pin");
				return;
			}
			setStage("error");
			setErrorInfo({
				code: code || "server_error",
				msg: msg || ROOM_ERROR_MESSAGES.server_error
			});
		};
		const handleSessionSuperseded = ({ msg } = {}) => {
			if (!mountedRef.current) return;
			cleanupCall();
			storeSessionToken(roomId, "");
			sessionTokenRef.current = "";
			setPinError(msg || "Your session has ended. Please enter the PIN again.");
			setPinDigits("");
			setStage("pin");
		};
		const handleIceRestartRequest = async () => {
			const pc = pcRef.current;
			if (!pc) return;
			if (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") return;
			await createAndSendIceRestartOffer();
		};
		const clearReconnectStallWatch = () => {
			clearTimeout(reconnectStallTimerRef.current);
			reconnectStallTimerRef.current = null;
			reconnectStallCountRef.current = 0;
			setReconnectStalled(false);
		};
		const startReconnectStallWatch = (delayMs) => {
			if (reconnectStallTimerRef.current) return;
			reconnectStallTimerRef.current = setTimeout(() => {
				reconnectStallTimerRef.current = null;
				const pc = pcRef.current;
				if (!mountedRef.current || !pc || pc.signalingState === "closed") return;
				if (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") return;
				reconnectStallCountRef.current += 1;
				setReconnectStalled(true);
				if (socket.connected) socket.emit("direct-call-problem", {
					roomId,
					reason: "ice_failed"
				});
			}, delayMs);
		};
		const requestPeerIceRestart = () => {
			if (!restartBackoffRef.current.tryAcquire()) return;
			socket.emit("direct-ice-restart-request", { roomId });
		};
		const scheduleIceRestart = () => {
			if (!mountedRef.current || !peerPresentRef.current || iceRestartTimerRef.current) return;
			iceRestartTimerRef.current = setTimeout(async () => {
				iceRestartTimerRef.current = null;
				const pc = pcRef.current;
				if (!mountedRef.current || !peerPresentRef.current || !pc || pc.signalingState === "closed") return;
				if (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") return;
				if (typeof navigator === "undefined" || navigator.onLine !== false) {
					const now = Date.now();
					if (iceRecoveryBudgetRefilled(now, lastIceRecoveryAtRef.current, ICE_RECOVERY_COOLDOWN_MS)) iceRecoveryAttemptsRef.current = 0;
					if (iceRecoveryAttemptsRef.current >= ICE_MAX_RECOVERY_ATTEMPTS) requestPeerIceRestart();
					else {
						iceRecoveryAttemptsRef.current += 1;
						lastIceRecoveryAtRef.current = now;
						if (isInitiatorRef.current) await createAndSendIceRestartOffer();
						else requestPeerIceRestart();
					}
				}
				scheduleIceRestart();
			}, ICE_RESTART_DELAY_MS);
		};
		const startConnectionWatchdog = () => {
			clearTimeout(connectionFailTimerRef.current);
			connectionFailTimerRef.current = setTimeout(() => {
				connectionFailTimerRef.current = null;
				const pc = pcRef.current;
				if (!mountedRef.current || !peerPresentRef.current || !pc || pc.signalingState === "closed") return;
				if (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") return;
				console.warn("[direct-video-call] connection establishment timed out — requesting ICE recovery.");
				scheduleIceRestart();
			}, CONNECTION_FAIL_TIMEOUT_MS);
		};
		armConnectWatchdogsRef.current = () => {
			startConnectionWatchdog();
			startReconnectStallWatch(hasConnectedOnceRef.current ? 8e3 : 2e4);
		};
		const refreshRemoteStreamBinding = () => {
			remoteStreamRef.current = new MediaStream(remoteStreamRef.current.getTracks());
			assignStreams(isSwappedRef.current);
		};
		const handleConnectedState = () => {
			const retryDebugPc = pcRef.current;
			isInitiatorRef.current, retryDebugPc?.connectionState, retryDebugPc?.iceConnectionState, remoteRebindPendingRef.current, hasConnectedOnceRef.current;
			clearTimeout(iceRestartTimerRef.current);
			iceRestartTimerRef.current = null;
			clearTimeout(connectionFailTimerRef.current);
			connectionFailTimerRef.current = null;
			iceRecoveryAttemptsRef.current = 0;
			restartBackoffRef.current.reset();
			clearReconnectStallWatch();
			cancelOrphanedAnswerRecheck();
			releaseManualReconnectGuard();
			if (!hasConnectedOnceRef.current) socket.emit("direct-call-connected", { roomId });
			hasConnectedOnceRef.current = true;
			peerPresentRef.current = true;
			resumedSessionRef.current = false;
			if (!mountedRef.current) return;
			setCallStatus("connected");
			setPeerLeftNotice(false);
			startCallTimer();
			const pc = pcRef.current;
			if (pc) startStatsCollection(pc);
			if (remoteRebindPendingRef.current) {
				remoteRebindPendingRef.current = false;
				refreshRemoteStreamBinding();
			}
		};
		const resyncConnectionStateFromPeerConnection = () => {
			const pc = pcRef.current;
			if (!mountedRef.current || !pc || pc.signalingState === "closed") return;
			if (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") handleConnectedState();
		};
		networkRecoveryRef.current = () => {
			if (networkRecoveryInProgressRef.current) return;
			if (!mountedRef.current || reconnectInProgressRef.current) return;
			const pc = pcRef.current;
			if (!pc || pc.signalingState === "closed" || !hasConnectedOnceRef.current) return;
			remoteRebindPendingRef.current = true;
			networkRecoveryInProgressRef.current = true;
			window.setTimeout(() => {
				networkRecoveryInProgressRef.current = false;
				const currentPc = pcRef.current;
				if (!mountedRef.current || currentPc !== pc || pc.signalingState === "closed") return;
				if (!(pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed")) return;
				if (!remoteRebindPendingRef.current) return;
				handleConnectedState();
			}, ICE_RESTART_DELAY_MS);
		};
		const handleChatMessage = ({ senderName, text, createdAt } = {}) => {
			if (!mountedRef.current || !text) return;
			setMessages((prev) => [...prev, {
				senderName,
				text,
				createdAt,
				mine: false,
				_localKey: makeMessageKey()
			}]);
		};
		const ensureLocalMedia = async () => {
			if (!localStreamRef.current) {
				let stream = null;
				let timedOut = false;
				const pendingMedia = localMediaPromiseRef.current || getCallMediaStream();
				try {
					timedOut = await mediaAcquireTimedOut(pendingMedia);
					if (!timedOut) stream = await pendingMedia || null;
				} catch {
					stream = null;
				}
				if (timedOut && mountedRef.current) {
					console.warn("[direct-video-call] getUserMedia still pending — continuing without local media");
					isInitiatorRef.current;
					pendingMedia.then((lateStream) => {
						const latePc = pcRef.current;
						if (!lateStream || !mountedRef.current || !latePc || latePc.signalingState === "closed" || latePc.getSenders().some((s) => s.track && s.track.readyState === "live")) return;
						lateStream.getTracks().forEach((track) => {
							track.enabled = track.kind === "audio" ? micOnRef.current : camOnRef.current;
							const transceiver = latePc.getTransceivers().find((t) => t.receiver?.track?.kind === track.kind && !t.sender.track);
							if (transceiver) {
								transceiver.sender.replaceTrack(track).catch(() => {});
								transceiver.direction = "sendrecv";
							} else latePc.addTrack(track, lateStream);
						});
						localStreamRef.current = lateStream;
						setLocalAudioMissing(lateStream.getAudioTracks().length === 0);
						assignStreams(isSwappedRef.current);
						setupMutedReminderMeter(lateStream);
						isInitiatorRef.current;
					}).catch(() => {});
				}
				if (!mountedRef.current) {
					stream?.getTracks().forEach((track) => track.stop());
					return null;
				}
				if (localStreamRef.current) {
					if (stream && stream !== localStreamRef.current) stream.getTracks().forEach((track) => track.stop());
				} else if (stream) {
					stream.getAudioTracks().forEach((track) => {
						track.enabled = micOnRef.current;
					});
					stream.getVideoTracks().forEach((track) => {
						track.enabled = camOnRef.current;
					});
					localStreamRef.current = stream;
					assignStreams(isSwappedRef.current);
				}
			}
			const stream = localStreamRef.current;
			setLocalAudioMissing((stream?.getAudioTracks().length ?? 0) === 0);
			return stream;
		};
		const setupPeerConnection = async () => {
			if (pcRef.current) return;
			const generation = pcSetupGenerationRef.current += 1;
			const isStale = () => !mountedRef.current || pcRef.current || pcSetupGenerationRef.current !== generation || !peerPresentRef.current;
			const iceConfig = await iceConfigPromiseRef.current || STUN_ONLY_CONFIG;
			if (isStale()) return;
			if (mountedRef.current) setIceRelayWarning(!hasTurnServer(iceConfig?.iceServers));
			const stream = await ensureLocalMedia();
			if (isStale()) return;
			setupMutedReminderMeter(stream);
			let pc;
			try {
				pc = new RTCPeerConnection(iceConfig);
			} catch (err) {
				console.error("[direct-video-call] RTCPeerConnection construction failed:", err);
				handleRoomError({
					code: "server_error",
					msg: "Could not start the video call on this browser or device."
				});
				return;
			}
			if (isStale()) {
				pc.close();
				return;
			}
			pcRef.current = pc;
			pcCreatedAtRef.current = Date.now();
			isInitiatorRef.current, reconnectInProgressRef.current;
			pc.onicecandidate = (event) => {
				if (event.candidate) socket.emit("direct-ice-candidate", {
					roomId,
					candidate: event.candidate
				});
			};
			pc.ontrack = (event) => {
				const remoteStream = remoteStreamRef.current;
				const incomingTracks = event.streams?.[0] ? event.streams[0].getTracks() : [event.track].filter(Boolean);
				let trackWasReplaced = false;
				incomingTracks.forEach((track) => {
					const staleTracksOfKind = remoteStream.getTracks().filter((existing) => existing.kind === track.kind && existing.id !== track.id);
					if (staleTracksOfKind.length > 0) trackWasReplaced = true;
					staleTracksOfKind.forEach((stale) => remoteStream.removeTrack(stale));
					if (!remoteStream.getTrackById(track.id)) {
						remoteStream.addTrack(track);
						trackWasReplaced = true;
					}
					track.onunmute = () => {
						if (!mountedRef.current) return;
						refreshRemoteStreamBinding();
					};
				});
				isInitiatorRef.current, incomingTracks.map((track) => ({
					kind: track.kind,
					id: track.id,
					readyState: track.readyState,
					muted: track.muted,
					enabled: track.enabled
				})), event.streams?.length, isSwappedRef.current;
				if (trackWasReplaced) refreshRemoteStreamBinding();
				else assignStreams(isSwappedRef.current);
			};
			pc.onnegotiationneeded = async () => {
				if (pc.signalingState !== "stable" || makingOfferRef.current || ignoreOfferRef.current) return;
				try {
					makingOfferRef.current = true;
					const offer = await pc.createOffer();
					if (pc.signalingState !== "stable") return;
					await pc.setLocalDescription(offer);
					const offerId = makeOfferId();
					pendingOfferIdRef.current = offerId;
					isInitiatorRef.current, reconnectInProgressRef.current, extractDtlsFingerprint(pc.localDescription?.sdp);
					socket.emit("direct-video-offer", {
						roomId,
						offer: pc.localDescription,
						offerId
					});
					armOfferAnswerTimeout(offerId);
				} catch (err) {
					console.error("[direct-video-call] negotiationneeded failed", err);
				} finally {
					makingOfferRef.current = false;
				}
			};
			pc.onconnectionstatechange = () => {
				isInitiatorRef.current, retryDebugPrevConnStateRef.current, pc.connectionState;
				retryDebugPrevConnStateRef.current = pc.connectionState;
				if (!mountedRef.current) return;
				if (pc.connectionState === "connected") handleConnectedState();
				else if ((pc.connectionState === "disconnected" || pc.connectionState === "failed") && peerPresentRef.current) {
					setCallStatus("reconnecting");
					stopStatsCollection();
					if (hasConnectedOnceRef.current) remoteRebindPendingRef.current = true;
					scheduleIceRestart();
					if (hasConnectedOnceRef.current) startReconnectStallWatch(RECONNECT_STALL_MS);
				} else if (pc.connectionState === "connecting" && peerPresentRef.current) startConnectionWatchdog();
			};
			pc.oniceconnectionstatechange = () => {
				isInitiatorRef.current, retryDebugPrevIceStateRef.current, pc.iceConnectionState;
				retryDebugPrevIceStateRef.current = pc.iceConnectionState;
				if (!mountedRef.current) return;
				if (pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") handleConnectedState();
				else if ((pc.iceConnectionState === "failed" || pc.iceConnectionState === "disconnected") && peerPresentRef.current) {
					setCallStatus("reconnecting");
					stopStatsCollection();
					if (hasConnectedOnceRef.current) remoteRebindPendingRef.current = true;
					scheduleIceRestart();
					if (hasConnectedOnceRef.current) startReconnectStallWatch(RECONNECT_STALL_MS);
				} else if (pc.iceConnectionState === "checking" && peerPresentRef.current) startConnectionWatchdog();
			};
			if (stream) stream.getTracks().forEach((track) => {
				pc.addTrack(track, stream);
				isInitiatorRef.current, track.kind, track.id;
			});
			const localAudioCount = stream ? stream.getAudioTracks().length : 0;
			const localVideoCount = stream ? stream.getVideoTracks().length : 0;
			try {
				if (localAudioCount === 0) pc.addTransceiver("audio", { direction: "recvonly" });
				if (localVideoCount === 0) pc.addTransceiver("video", { direction: "recvonly" });
			} catch (err) {
				console.warn("[direct-video-call] addTransceiver fallback failed", err);
			}
			const bufferedOffer = takeStashedOffer();
			if (bufferedOffer) handleOffer(bufferedOffer);
		};
		setupPeerConnectionRef.current = setupPeerConnection;
		remoteVideoRestartRef.current = () => void createAndSendIceRestartOffer();
		requestPcRebuildRef.current = requestPcRebuild;
		kickIceRecoveryRef.current = () => {
			const pc = pcRef.current;
			if (!mountedRef.current || !peerPresentRef.current || !pc || pc.signalingState === "closed") return;
			if (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") return;
			scheduleIceRestart();
		};
		const handleRoomJoined = ({ isInitiator, resumedCall, role: joinedRole } = {}) => {
			if (!mountedRef.current) return;
			isInitiatorRef.current = !!isInitiator;
			if (joinedRole) {
				roleRef.current = joinedRole;
				setRole(joinedRole);
			}
			if (resumedCall) resumedSessionRef.current = true;
			setCallStatus((prev) => {
				if (prev === "connected") return prev;
				if (resumedCall) return "reconnecting";
				return isInitiator ? "connecting" : "waiting";
			});
			announceMediaState();
			if (inAppBrowser.isInApp && socket.connected) socket.emit("direct-call-problem", {
				roomId,
				reason: "in_app_browser"
			});
		};
		const joinRoom = () => {
			socket.emit("join-direct-room", {
				roomId,
				guestId: guestIdRef.current,
				name: guestName,
				sessionToken: sessionTokenRef.current,
				tabId
			});
			resyncConnectionStateFromPeerConnection();
		};
		const handleSocketReconnect = () => {
			if (!mountedRef.current) return;
			restartBackoffRef.current.reset();
			window.setTimeout(() => {
				const pc = pcRef.current;
				if (!mountedRef.current || !peerPresentRef.current || !socket.connected || !pc || pc.signalingState === "closed") return;
				if (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") return;
				if (isInitiatorRef.current) createAndSendIceRestartOffer();
				else requestPeerIceRestart();
			}, 500);
		};
		const sampleInboundBytes = async (pc) => {
			try {
				const stats = await pc.getStats();
				for (const report of stats.values()) if (report.type === "candidate-pair" && report.state === "succeeded") {
					if (typeof report.bytesReceived === "number") return report.bytesReceived;
				}
			} catch {}
			return null;
		};
		const handleVisibilityChange = async () => {
			if (document.visibilityState !== "visible" || !mountedRef.current) return;
			playAssignedVideos();
			if (!socket.connected) {
				socket.connect();
				return;
			}
			if (!await probeSocketAlive(socket)) {
				if (!mountedRef.current) return;
				console.warn("[direct-video-call] resume socket probe failed - forcing reconnect");
				socket.disconnect();
				socket.connect();
				return;
			}
			if (verifyingVisibilityRef.current) return;
			verifyingVisibilityRef.current = true;
			restartBackoffRef.current.reset();
			try {
				const pc = pcRef.current;
				if (!pc || pc.signalingState === "closed") return;
				if (!(pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed")) return;
				const before = await sampleInboundBytes(pc);
				if (!mountedRef.current || pcRef.current !== pc) return;
				await new Promise((resolve) => window.setTimeout(resolve, 1500));
				if (!mountedRef.current || pcRef.current !== pc) return;
				if (!(pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed")) return;
				const after = await sampleInboundBytes(pc);
				if (!mountedRef.current || pcRef.current !== pc) return;
				if (before === null || after === null || after > before) return;
				console.warn("[direct-video-call] tab resumed with a stale \"connected\" state — no inbound media progress, forcing recovery.");
				if (!isInitiatorRef.current) requestPeerIceRestart();
				else createAndSendIceRestartOffer();
			} finally {
				verifyingVisibilityRef.current = false;
			}
		};
		socket.on("connect", joinRoom);
		socket.io.on("reconnect", handleSocketReconnect);
		rejoinRoomRef.current = joinRoom;
		const handleJoinRefused = (payload = {}) => {
			if (!mountedRef.current) return;
			if (!isRetryableDirectCode(payload.code) || payload.code === "full" && !joinedOnceRef.current) {
				handleRoomError(payload);
				return;
			}
			const delay = nextJoinRetryDelay(joinDenyAttemptRef.current);
			if (delay === null) {
				setJoinRetryPhase("failed");
				return;
			}
			joinDenyAttemptRef.current += 1;
			setJoinRetryPhase("retrying");
			window.clearTimeout(joinRetryTimerRef.current);
			joinRetryTimerRef.current = window.setTimeout(() => {
				if (!mountedRef.current) return;
				if (socket.connected) joinRoom();
				else socket.connect();
			}, delay);
		};
		const handleJoinAccepted = (payload) => {
			joinedOnceRef.current = true;
			joinDenyAttemptRef.current = 0;
			window.clearTimeout(joinRetryTimerRef.current);
			setJoinRetryPhase(null);
			precallRoomJoinedRef.current = true;
			sendPrecheck();
			handleRoomJoined(payload);
		};
		socket.on("direct-room-joined", handleJoinAccepted);
		socket.on("direct-room-error", handleJoinRefused);
		socket.on("direct-peer-joined", handlePeerJoined);
		socket.on("direct-participant-left", handleParticipantLeft);
		socket.on("direct-peer-socket-down", handleDirectPeerSocketDown);
		socket.on("direct-peer-socket-up", handleDirectPeerSocketUp);
		socket.on("direct-room-closed", handleRoomClosed);
		socket.on("direct-duplicate-session", handleDuplicateSession);
		socket.on("direct-seat-taken-over", handleSeatTakenOver);
		socket.on("direct-session-superseded", handleSessionSuperseded);
		socket.on("presence-ping", handlePresencePing);
		socket.on("direct-media-state", handleMediaState);
		socket.on("direct-monitoring-active", handleMonitoringActive);
		socket.on("direct-video-offer", handleOffer);
		socket.on("direct-video-answer", handleAnswer);
		socket.on("direct-ice-candidate", handleIceCandidate);
		socket.on("direct-ice-restart-request", handleIceRestartRequest);
		socket.on("direct-room-message", handleChatMessage);
		document.addEventListener("visibilitychange", handleVisibilityChange);
		assignStreams(isSwappedRef.current);
		if (socket.connected) joinRoom();
		else socket.connect();
		return () => {
			startedRef.current = false;
			socket.off("connect", joinRoom);
			socket.io.off("reconnect", handleSocketReconnect);
			window.clearTimeout(joinRetryTimerRef.current);
			socket.off("direct-room-joined", handleJoinAccepted);
			socket.off("direct-room-error", handleJoinRefused);
			socket.off("direct-peer-joined", handlePeerJoined);
			socket.off("direct-participant-left", handleParticipantLeft);
			stopHoldingCall();
			window.clearTimeout(staleResumeTimerRef.current);
			staleResumeTimerRef.current = null;
			socket.off("direct-peer-socket-down", handleDirectPeerSocketDown);
			socket.off("direct-peer-socket-up", handleDirectPeerSocketUp);
			socket.off("direct-room-closed", handleRoomClosed);
			socket.off("direct-duplicate-session", handleDuplicateSession);
			socket.off("direct-seat-taken-over", handleSeatTakenOver);
			socket.off("direct-session-superseded", handleSessionSuperseded);
			socket.off("presence-ping", handlePresencePing);
			socket.off("direct-media-state", handleMediaState);
			socket.off("direct-monitoring-active", handleMonitoringActive);
			socket.off("direct-video-offer", handleOffer);
			socket.off("direct-video-answer", handleAnswer);
			socket.off("direct-ice-candidate", handleIceCandidate);
			socket.off("direct-ice-restart-request", handleIceRestartRequest);
			socket.off("direct-room-message", handleChatMessage);
			document.removeEventListener("visibilitychange", handleVisibilityChange);
			cleanupCall();
		};
	}, [stage, roomId]);
	const retryPreview = useCallback(() => {
		setPreviewAttempt((n) => n + 1);
	}, []);
	const togglePreviewMic = useCallback(() => {
		const audioTracks = localStreamRef.current?.getAudioTracks() ?? [];
		if (audioTracks.length === 0) return;
		const next = !previewMicOnRef.current;
		audioTracks.forEach((track) => {
			track.enabled = next;
		});
		previewMicOnRef.current = next;
		setPreviewMicOn(next);
	}, []);
	const togglePreviewCam = useCallback(() => {
		const videoTracks = localStreamRef.current?.getVideoTracks() ?? [];
		if (videoTracks.length === 0) return;
		const next = !previewCamOnRef.current;
		videoTracks.forEach((track) => {
			track.enabled = next;
		});
		previewCamOnRef.current = next;
		setPreviewCamOn(next);
	}, []);
	const joinMeeting = useCallback((event) => {
		event.preventDefault();
		if (joining) return;
		if (!hasPin) {
			const trimmedName = guestName.trim().slice(0, 60);
			if (!trimmedName) {
				setNameError("Please enter your name so the other participant knows who joined (or type \"Guest\").");
				setGuestName("");
				nameInputRef.current?.focus();
				return;
			}
			setGuestName(trimmedName);
			try {
				localStorage.setItem(NAME_STORAGE_KEY, trimmedName);
			} catch {}
		}
		setNameError("");
		setJoining(true);
		micOnRef.current = previewMicOn;
		camOnRef.current = previewCamOn;
		setMicOn(previewMicOn);
		setCamOn(previewCamOn);
		joinedRef.current = true;
		setStage("call");
	}, [
		joining,
		guestName,
		previewMicOn,
		previewCamOn,
		hasPin
	]);
	const announceMediaState = useCallback(() => {
		if (!socket.connected) return;
		socket.emit("direct-media-state", {
			roomId,
			isMicOff: !micOnRef.current,
			isCamOff: !camOnRef.current
		});
	}, [roomId]);
	const toggleMic = useCallback(() => {
		const audioTracks = localStreamRef.current?.getAudioTracks() ?? [];
		if (audioTracks.length === 0) return;
		const next = !micOnRef.current;
		audioTracks.forEach((track) => {
			track.enabled = next;
		});
		micOnRef.current = next;
		setMicOn(next);
		announceMediaState();
	}, [announceMediaState]);
	const toggleCam = useCallback(() => {
		const videoTracks = localStreamRef.current?.getVideoTracks() ?? [];
		if (videoTracks.length === 0) return;
		const next = !camOnRef.current;
		videoTracks.forEach((track) => {
			track.enabled = next;
		});
		camOnRef.current = next;
		setCamOn(next);
		announceMediaState();
	}, [announceMediaState]);
	const retryInCallMedia = useCallback(async () => {
		const pc = pcRef.current;
		if (!pc || pc.signalingState === "closed" || retryingInCallMediaRef.current) return;
		retryingInCallMediaRef.current = true;
		setRetryingInCallMedia(true);
		try {
			const pendingMedia = getCallMediaStream();
			if (await mediaAcquireTimedOut(pendingMedia, RETRY_MEDIA_TIMEOUT_MS)) {
				isInitiatorRef.current;
				pendingMedia.then((stream) => stream.getTracks().forEach((track) => track.stop())).catch(() => {});
				throw new Error("Camera/microphone access is taking too long. Check permissions and try again.");
			}
			const fresh = await pendingMedia;
			if (!mountedRef.current || pcRef.current !== pc || pc.signalingState === "closed") {
				fresh.getTracks().forEach((track) => track.stop());
				return;
			}
			const base = localStreamRef.current || new MediaStream();
			fresh.getTracks().forEach((track) => {
				track.enabled = track.kind === "audio" ? micOnRef.current : camOnRef.current;
				const sender = pc.getSenders().find((s) => s.track && s.track.kind === track.kind);
				if (sender) {
					const previous = sender.track;
					sender.replaceTrack(track).catch((err) => console.warn("[direct-video-call] replaceTrack during retry failed", err));
					if (previous && previous !== track) {
						previous.stop();
						base.removeTrack(previous);
					}
				} else pc.addTrack(track, base);
				if (!base.getTrackById(track.id)) base.addTrack(track);
			});
			localStreamRef.current = base;
			setLocalAudioMissing(base.getAudioTracks().length === 0);
			assignStreams(isSwappedRef.current);
			setupMutedReminderMeter(base);
		} catch (err) {
			console.warn("[direct-video-call] in-call media retry failed:", err?.message || err);
			const problemReason = err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError" ? "permission_denied" : err?.name === "NotReadableError" || err?.name === "TrackStartError" ? "device_busy" : "";
			if (problemReason && socket.connected) socket.emit("direct-call-problem", {
				roomId,
				reason: problemReason
			});
		} finally {
			retryingInCallMediaRef.current = false;
			if (mountedRef.current) setRetryingInCallMedia(false);
		}
	}, [
		assignStreams,
		roomId,
		setupMutedReminderMeter
	]);
	const retryInCallMediaRef = useRef(null);
	retryInCallMediaRef.current = retryInCallMedia;
	useEffect(() => {
		if (stage !== "call") return void 0;
		const recovery = createLocalMediaRecovery({
			hasProblem: () => hasEndedTrack(localStreamRef.current),
			recover: () => retryInCallMediaRef.current?.(),
			isActive: () => mountedRef.current && stageRef.current === "call" && Boolean(pcRef.current) && pcRef.current.signalingState !== "closed",
			onState: setMediaRecovery,
			log: (event, details) => console.info(`[direct-video-call] ${event}`, details)
		});
		localMediaRecoveryRef.current = recovery;
		const poll = window.setInterval(() => recovery.check("poll"), 2e3);
		const onDeviceChange = () => recovery.check("devicechange", { force: true });
		const onVisible = () => {
			if (document.visibilityState === "visible") recovery.check("visible", { force: true });
		};
		navigator.mediaDevices?.addEventListener?.("devicechange", onDeviceChange);
		document.addEventListener("visibilitychange", onVisible);
		return () => {
			window.clearInterval(poll);
			navigator.mediaDevices?.removeEventListener?.("devicechange", onDeviceChange);
			document.removeEventListener("visibilitychange", onVisible);
			localMediaRecoveryRef.current = null;
		};
	}, [stage]);
	const adaptiveVideo = useAdaptiveVideo({
		enabled: ADAPTIVE_VIDEO_ENABLED,
		pcRef,
		full: FULL_CAMERA_TUNING
	});
	const toggleSwap = useCallback(() => {
		const next = !isSwappedRef.current;
		isSwappedRef.current = next;
		setIsSwapped(next);
		assignStreams(next);
	}, [assignStreams]);
	const toggleSelfView = useCallback(() => {
		setIsSelfViewMinimized((prev) => !prev);
	}, []);
	const toggleFullscreen = useCallback(async () => {
		const pageEl = pageRef.current;
		if (!pageEl) return;
		try {
			if (document.fullscreenElement) await document.exitFullscreen();
			else if (pageEl.requestFullscreen) await pageEl.requestFullscreen();
		} catch (err) {
			console.error("[direct-video-call] Fullscreen toggle failed:", err);
		}
	}, []);
	const leaveCall = useCallback(() => {
		setLeaveConfirmOpen(false);
		cleanupCall();
		setStage("ended");
	}, [cleanupCall]);
	const slowConnectSuppressedRef = useRef(false);
	slowConnectSuppressedRef.current = Boolean(manualReconnecting || joinRetryPhase);
	const slowConnect = useSlowConnectNotice(() => {
		const pc = pcRef.current;
		return {
			joined: joinedOnceRef.current || hasConnectedOnceRef.current,
			peerPresent: peerPresentRef.current,
			connected: Boolean(pc && (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed")),
			suppressed: slowConnectSuppressedRef.current
		};
	});
	const requestLeave = useCallback(() => {
		setLeaveConfirmOpen(true);
	}, []);
	const cancelLeave = useCallback(() => {
		setLeaveConfirmOpen(false);
	}, []);
	useEffect(() => {
		if (stage !== "call") return;
		window.history.pushState(null, "", window.location.href);
		const handlePopState = () => {
			window.history.pushState(null, "", window.location.href);
			setLeaveConfirmOpen(true);
		};
		const handleBeforeUnload = (event) => {
			event.preventDefault();
			event.returnValue = "";
			return "";
		};
		window.addEventListener("popstate", handlePopState);
		window.addEventListener("beforeunload", handleBeforeUnload);
		return () => {
			window.removeEventListener("popstate", handlePopState);
			window.removeEventListener("beforeunload", handleBeforeUnload);
		};
	}, [stage]);
	const forceReconnect = useCallback(() => {
		if (reconnectInProgressRef.current) return;
		isInitiatorRef.current, pcRef.current?.connectionState, pcRef.current?.iceConnectionState;
		reconnectInProgressRef.current = true;
		setManualReconnecting(true);
		setReconnectStalled(false);
		clearTimeout(reconnectStallTimerRef.current);
		reconnectStallTimerRef.current = null;
		iceConfigPromiseRef.current = fetchDirectRoomIceConfig(roomId);
		setCallStatus("connecting");
		armConnectWatchdogsRef.current();
		manualReconnectCooldownTimerRef.current = window.setTimeout(releaseManualReconnectGuard, 5e3);
		if (socket.connected) {
			socket.emit("direct-manual-retry", { roomId });
			requestPcRebuildRef.current("manual_retry", { manual: true });
		} else {
			socket.connect();
			releaseManualReconnectGuard();
		}
	}, [roomId, releaseManualReconnectGuard]);
	const sendChatMessage = useCallback((event) => {
		event.preventDefault();
		if (chatSendCooldownTimerRef.current) return;
		const text = chatText.trim();
		if (!text) return;
		socket.emit("direct-room-message", {
			roomId,
			text
		});
		setMessages((prev) => [...prev, {
			senderName: guestName || "You",
			text,
			createdAt: (/* @__PURE__ */ new Date()).toISOString(),
			mine: true,
			_localKey: makeMessageKey()
		}]);
		setChatText("");
		setChatSendCoolingDown(true);
		chatSendCooldownTimerRef.current = window.setTimeout(() => {
			chatSendCooldownTimerRef.current = null;
			setChatSendCoolingDown(false);
		}, CHAT_SEND_COOLDOWN_MS);
	}, [
		chatText,
		roomId,
		guestName
	]);
	useEffect(() => () => window.clearTimeout(chatSendCooldownTimerRef.current), []);
	const handlePipPointerDown = useCallback((e) => {
		if (e.target.closest("button")) return;
		e.preventDefault();
		const rect = pipRef.current.getBoundingClientRect();
		dragRef.current = {
			active: true,
			ox: e.clientX - rect.left,
			oy: e.clientY - rect.top,
			ex: rect.left,
			ey: rect.top
		};
		pipRef.current.setPointerCapture(e.pointerId);
	}, []);
	const handlePipPointerMove = useCallback((e) => {
		if (!dragRef.current.active) return;
		const { ox, oy } = dragRef.current;
		const pip = pipRef.current;
		const w = pip?.offsetWidth ?? 200;
		const h = pip?.offsetHeight ?? 140;
		setPipPos({
			x: Math.max(8, Math.min(e.clientX - ox, window.innerWidth - w - 8)),
			y: Math.max(8, Math.min(e.clientY - oy, window.innerHeight - h - 8))
		});
	}, []);
	const handlePipPointerUp = useCallback(() => {
		dragRef.current.active = false;
	}, []);
	if (stage === "checking") return /* @__PURE__ */ jsxs("div", {
		className: "hc-vc__gate",
		children: [/* @__PURE__ */ jsx("div", { className: "hc-vc__gate-spinner" }), /* @__PURE__ */ jsx("p", { children: "Checking your meeting link..." })]
	});
	if (stage === "error") return /* @__PURE__ */ jsxs("div", {
		className: "hc-vc__gate",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "hc-vc__gate-icon",
				children: /* @__PURE__ */ jsx(FiAlertTriangle, {})
			}),
			/* @__PURE__ */ jsx("h2", { children: "Can't join this meeting" }),
			/* @__PURE__ */ jsx("p", { children: errorInfo?.msg }),
			/* @__PURE__ */ jsx(Link, {
				to: "/",
				className: "hc-vc__gate-btn",
				children: "Return Home"
			})
		]
	});
	if (stage === "ended") return /* @__PURE__ */ jsxs("div", {
		className: "hc-vc__gate",
		children: [
			/* @__PURE__ */ jsx("h2", { children: "Call ended" }),
			/* @__PURE__ */ jsx("p", { children: endedReason === "closed" ? closedMsg || "This meeting was ended by the admin." : "You have left the meeting." }),
			/* @__PURE__ */ jsx(Link, {
				to: "/",
				className: "hc-vc__gate-btn",
				children: "Return Home"
			})
		]
	});
	if (stage === "pin") return /* @__PURE__ */ jsx("div", {
		className: "dvcall-page dvcall-page--center",
		children: /* @__PURE__ */ jsxs("div", {
			className: "dvcall-pin-card",
			children: [
				/* @__PURE__ */ jsx("h2", { children: "Enter your meeting PIN" }),
				/* @__PURE__ */ jsx("p", {
					className: "dvcall-pin-card__subtitle",
					children: "Ask whoever shared this link for your 6-digit PIN. It decides whether you join as the Doctor or the Patient."
				}),
				pinConflictRole ? /* @__PURE__ */ jsxs("div", {
					className: "dvcall-pin-conflict",
					role: "alert",
					children: [
						/* @__PURE__ */ jsx(FiAlertTriangle, {}),
						/* @__PURE__ */ jsx("p", { children: "This PIN is already in use on another device or tab right now. If that's you on another device, you can disconnect it and join here instead." }),
						/* @__PURE__ */ jsxs("div", {
							className: "dvcall-pin-conflict__actions",
							children: [/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "dvcall-btn-primary",
								disabled: pinVerifying,
								onClick: confirmTakeover,
								children: pinVerifying && takingOver ? "Disconnecting other device…" : "Disconnect other device and join here"
							}), /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "dvcall-btn-secondary",
								onClick: cancelTakeover,
								children: "Cancel"
							})]
						})
					]
				}) : /* @__PURE__ */ jsxs("form", {
					className: "dvcall-pin-form",
					onSubmit: submitPin,
					children: [
						/* @__PURE__ */ jsx(PinInput, {
							value: pinDigits,
							onChange: setPinDigits,
							disabled: pinVerifying || pinBlocked
						}),
						pinError && /* @__PURE__ */ jsx("p", {
							className: "dvcall-prejoin-form__error",
							role: "alert",
							children: pinError
						}),
						/* @__PURE__ */ jsx("button", {
							type: "submit",
							className: "dvcall-btn-primary",
							disabled: pinVerifying || pinBlocked || pinDigits.length !== 6,
							children: pinVerifying ? "Checking…" : "Continue"
						})
					]
				})
			]
		})
	});
	if (stage === "prejoin") return /* @__PURE__ */ jsx("div", {
		className: "dvcall-page dvcall-page--center",
		children: /* @__PURE__ */ jsxs("div", {
			className: "dvcall-prejoin-card",
			children: [
				/* @__PURE__ */ jsx("h2", { children: "Ready to join?" }),
				inAppBrowser.isInApp && !inAppBannerDismissed && /* @__PURE__ */ jsxs("div", {
					className: "dvcall-inapp-banner",
					role: "status",
					children: [
						/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "dvcall-inapp-banner__dismiss",
							"aria-label": "Dismiss",
							onClick: () => setInAppBannerDismissed(true),
							children: /* @__PURE__ */ jsx(FiX, {})
						}),
						/* @__PURE__ */ jsxs("p", { children: [
							"For a better call, open this link in ",
							isAndroidUserAgent() ? "Chrome" : "Safari",
							" instead of the ",
							inAppBrowser.name,
							" browser."
						] }),
						/* @__PURE__ */ jsxs("div", {
							className: "dvcall-inapp-banner__actions",
							children: [isAndroidUserAgent() && (() => {
								const intentUrl = buildAndroidChromeIntentUrl(window.location.href);
								return intentUrl ? /* @__PURE__ */ jsx("a", {
									className: "dvcall-btn-secondary",
									href: intentUrl,
									children: "Open in Chrome"
								}) : null;
							})(), /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "dvcall-btn-secondary",
								onClick: copyMeetingLink,
								children: linkCopied ? "Copied!" : "Copy link"
							})]
						}),
						!isAndroidUserAgent() && /* @__PURE__ */ jsx("p", {
							className: "dvcall-inapp-banner__hint",
							children: "Paste the link into Safari to continue — iOS doesn't allow opening it there automatically."
						})
					]
				}),
				roomFullHint && /* @__PURE__ */ jsx("p", {
					className: "dvcall-prejoin-form__error",
					role: "status",
					children: "This meeting looks full (two participants already joined). You can still try — you'll be let back in if one of them is you."
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "dvcall-prejoin-preview",
					children: [
						/* @__PURE__ */ jsx("video", {
							ref: previewVideoRef,
							autoPlay: true,
							playsInline: true,
							muted: true
						}),
						previewError && /* @__PURE__ */ jsxs("div", {
							className: "dvcall-prejoin-preview__error",
							children: [/* @__PURE__ */ jsx(FiAlertTriangle, {}), /* @__PURE__ */ jsx("span", { children: previewError })]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "dvcall-prejoin-preview__controls",
							children: [/* @__PURE__ */ jsx("button", {
								type: "button",
								className: `dvcall-ctrl ${!previewMicOn ? "dvcall-ctrl--off" : ""}`,
								onClick: togglePreviewMic,
								children: previewMicOn ? /* @__PURE__ */ jsx(FiMic, {}) : /* @__PURE__ */ jsx(FiMicOff, {})
							}), /* @__PURE__ */ jsx("button", {
								type: "button",
								className: `dvcall-ctrl ${!previewCamOn ? "dvcall-ctrl--off" : ""}`,
								onClick: togglePreviewCam,
								children: previewCamOn ? /* @__PURE__ */ jsx(FiVideo, {}) : /* @__PURE__ */ jsx(FiVideoOff, {})
							})]
						})
					]
				}),
				previewMicOn && /* @__PURE__ */ jsx("div", {
					className: "dvcall-mic-meter",
					"aria-hidden": "true",
					children: /* @__PURE__ */ jsx("div", {
						className: "dvcall-mic-meter__fill",
						style: { width: `${Math.round(previewMicLevel * 100)}%` }
					})
				}),
				previewError && /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "dvcall-btn-secondary",
					onClick: retryPreview,
					children: "Retry Camera/Mic"
				}),
				networkCheck.status !== "checking" && networkCheck.msg && /* @__PURE__ */ jsx("p", {
					className: `dvcall-network-check dvcall-network-check--${networkCheck.status}`,
					role: "status",
					children: networkCheck.msg
				}),
				PRECALL_CHECK_ENABLED && /* @__PURE__ */ jsx(PreCallCheck, {
					className: "dvcall-precall",
					media: precallMedia,
					relay: precallRelay
				}),
				/* @__PURE__ */ jsxs("form", {
					className: "dvcall-prejoin-form",
					onSubmit: joinMeeting,
					children: [
						hasPin ? role && /* @__PURE__ */ jsxs("p", {
							className: "dvcall-prejoin-role",
							children: ["Joining as ", /* @__PURE__ */ jsx("strong", { children: roleLabel(role) })]
						}) : /* @__PURE__ */ jsx("input", {
							ref: nameInputRef,
							type: "text",
							value: guestName,
							maxLength: 60,
							placeholder: "Your name",
							"aria-label": "Your name",
							"aria-invalid": nameError ? "true" : void 0,
							onChange: (e) => {
								setGuestName(e.target.value);
								if (nameError) setNameError("");
							},
							autoFocus: true
						}),
						nameError && /* @__PURE__ */ jsx("p", {
							className: "dvcall-prejoin-form__error",
							role: "alert",
							children: nameError
						}),
						/* @__PURE__ */ jsx("button", {
							type: "submit",
							className: "dvcall-btn-primary",
							disabled: joining,
							children: joining ? "Joining…" : "Join now"
						})
					]
				})
			]
		})
	});
	const waitingForPeer = callStatus === "waiting";
	const connecting = callStatus === "connecting";
	const reconnecting = callStatus === "reconnecting";
	const connected = callStatus === "connected";
	const pipStyle = pipPos.x !== null ? {
		position: "fixed",
		left: `${pipPos.x}px`,
		top: `${pipPos.y}px`,
		right: "auto",
		bottom: "auto"
	} : {};
	const fullBtn = /* @__PURE__ */ jsxs("button", {
		className: `hc-vc__btn ${isFullscreen ? "hc-vc__btn--active" : ""}`,
		onClick: toggleFullscreen,
		title: isFullscreen ? "Exit full screen" : "Full screen",
		children: [/* @__PURE__ */ jsx("span", {
			className: "hc-vc__btn-icon",
			children: isFullscreen ? /* @__PURE__ */ jsx(FiMinimize, {}) : /* @__PURE__ */ jsx(FiMaximize, {})
		}), /* @__PURE__ */ jsx("span", {
			className: "hc-vc__btn-label",
			children: isFullscreen ? "Exit" : "Full"
		})]
	});
	const hideBtn = /* @__PURE__ */ jsxs("button", {
		className: `hc-vc__btn ${isSelfViewMinimized ? "hc-vc__btn--active" : ""}`,
		onClick: toggleSelfView,
		title: isSelfViewMinimized ? "Show self view" : "Minimize self view",
		children: [/* @__PURE__ */ jsx("span", {
			className: "hc-vc__btn-icon",
			children: isSelfViewMinimized ? /* @__PURE__ */ jsx(FiMaximize2, {}) : /* @__PURE__ */ jsx(FiMinimize2, {})
		}), /* @__PURE__ */ jsx("span", {
			className: "hc-vc__btn-label",
			children: isSelfViewMinimized ? "Show Me" : "Hide Me"
		})]
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "hc-vc__page",
		ref: pageRef,
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "hc-vc__ctrlbar-meta",
				children: [/* @__PURE__ */ jsx("div", {
					className: "hc-vc__meta-left",
					children: /* @__PURE__ */ jsx("div", {
						className: "hc-vc__logo-mark",
						children: /* @__PURE__ */ jsx("img", {
							decoding: "async",
							src: VideoCallingImage_default,
							alt: "Humancare Connect",
							className: "hc-vc__logo-img"
						})
					})
				}), /* @__PURE__ */ jsxs("div", {
					className: "hc-vc__meta-party",
					children: [
						/* @__PURE__ */ jsx("span", {
							className: "hc-vc__meta-party-icon",
							children: /* @__PURE__ */ jsx(FiUser, {})
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "hc-vc__meta-party-text",
							children: [/* @__PURE__ */ jsx("span", {
								className: "hc-vc__infobar-label",
								children: "Participant"
							}), /* @__PURE__ */ jsx("span", {
								className: "hc-vc__infobar-name",
								children: peerName || "Guest"
							})]
						}),
						connected && (peerMicOff || peerCamOff) && /* @__PURE__ */ jsxs("div", {
							className: "hc-vc__peer-media-badges",
							children: [peerMicOff && /* @__PURE__ */ jsxs("span", {
								className: "hc-vc__peer-media-badge",
								children: [
									/* @__PURE__ */ jsx(FiMicOff, {}),
									" ",
									peerName || "Guest",
									"'s mic is off"
								]
							}), peerCamOff && /* @__PURE__ */ jsxs("span", {
								className: "hc-vc__peer-media-badge",
								children: [
									/* @__PURE__ */ jsx(FiVideoOff, {}),
									" ",
									peerName || "Guest",
									"'s camera is off"
								]
							})]
						})
					]
				})]
			}),
			isOffline && /* @__PURE__ */ jsxs("div", {
				className: "hc-vc__offline-banner",
				children: [/* @__PURE__ */ jsx(FiAlertTriangle, {}), " You're offline. Reconnecting once your internet is back."]
			}),
			iceRelayWarning && !isOffline && /* @__PURE__ */ jsxs("div", {
				className: "hc-vc__offline-banner hc-vc__relay-warning",
				children: [/* @__PURE__ */ jsx(FiAlertTriangle, {}), " Connection relay unavailable — this call may not connect on some networks."]
			}),
			showMutedToast && /* @__PURE__ */ jsxs("div", {
				className: "dvcall-muted-toast",
				role: "status",
				children: [/* @__PURE__ */ jsx(FiMicOff, {}), " You're muted"]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: `hc-vc__body ${chatOpen ? "hc-vc__body--chat" : ""}`,
				children: [/* @__PURE__ */ jsxs("div", {
					className: "hc-vc__stage",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "hc-vc__main-wrap",
							children: [
								/* @__PURE__ */ jsx("video", {
									ref: setMainVideoRef,
									autoPlay: true,
									playsInline: true,
									muted: true,
									className: `hc-vc__main-video${isSwapped ? " hc-vc__video--local" : ""}${isMainVideoPortrait ? " hc-vc__main-video--portrait" : ""}`
								}),
								mediaRecovery && /* @__PURE__ */ jsxs("div", {
									className: "hc-vc__reconnect-stalled-notice",
									children: [
										/* @__PURE__ */ jsx("span", { children: /* @__PURE__ */ jsx(FiAlertTriangle, {}) }),
										/* @__PURE__ */ jsx("span", { children: mediaRecovery.phase === "failed" ? "Your camera or microphone stopped and could not be restored." : "Your camera or microphone stopped - reconnecting it…" }),
										mediaRecovery.phase === "failed" && /* @__PURE__ */ jsx("button", {
											type: "button",
											className: "hc-vc__rx-btn-primary",
											onClick: () => localMediaRecoveryRef.current?.retryNow(),
											children: "Retry"
										})
									]
								}),
								localAudioMissing && /* @__PURE__ */ jsxs("div", {
									className: "hc-vc__local-audio-notice",
									children: [
										/* @__PURE__ */ jsx(FiMicOff, {}),
										/* @__PURE__ */ jsx("span", { children: "Your microphone isn't available — the other participant can't hear you. Check permissions or close any app using the mic." }),
										/* @__PURE__ */ jsx("button", {
											type: "button",
											className: "hc-vc__local-audio-retry",
											onClick: retryInCallMedia,
											disabled: retryingInCallMedia,
											children: retryingInCallMedia ? "Retrying…" : "Retry"
										})
									]
								}),
								!connected && /* @__PURE__ */ jsxs("div", {
									className: "hc-vc__waiting",
									children: [
										/* @__PURE__ */ jsx("div", {
											className: "hc-vc__waiting-ring",
											children: /* @__PURE__ */ jsx("div", {
												className: "hc-vc__waiting-avatar-wrap",
												children: /* @__PURE__ */ jsx("span", {
													className: "hc-vc__waiting-icon",
													children: /* @__PURE__ */ jsx(FiUser, {})
												})
											})
										}),
										/* @__PURE__ */ jsxs("p", {
											className: "hc-vc__waiting-title",
											children: [
												waitingForPeer && "Waiting for the other participant to join...",
												connecting && `Connecting${peerName ? ` to ${peerName}` : ""}...`,
												reconnecting && "Reconnecting..."
											]
										}),
										/* @__PURE__ */ jsxs("p", {
											className: "hc-vc__waiting-sub",
											children: [
												waitingForPeer && "Share the meeting link with the other person to begin.",
												connecting && "Both participants are ready. Video starting soon.",
												reconnecting && "Restoring your connection to the call."
											]
										})
									]
								}),
								joinRetryPhase && /* @__PURE__ */ jsxs("div", {
									className: "hc-vc__reconnect-stalled-notice",
									children: [
										/* @__PURE__ */ jsx("span", { children: /* @__PURE__ */ jsx(FiAlertTriangle, {}) }),
										/* @__PURE__ */ jsx("span", { children: joinRetryPhase === "failed" ? "Couldn't rejoin the call." : "Reconnecting…" }),
										joinRetryPhase === "failed" && /* @__PURE__ */ jsx("button", {
											type: "button",
											className: "hc-vc__rx-btn-primary",
											onClick: () => {
												joinDenyAttemptRef.current = 0;
												setJoinRetryPhase("retrying");
												rejoinRoomRef.current();
											},
											children: "Retry"
										})
									]
								}),
								adaptiveVideo.offerAudioOnly && camOn && /* @__PURE__ */ jsx(AudioOnlyOffer, {
									onAccept: () => {
										adaptiveVideo.dismiss();
										toggleCam();
									},
									onDismiss: adaptiveVideo.dismiss
								}),
								videoPaused && /* @__PURE__ */ jsxs("div", {
									className: "hc-vc__reconnect-stalled-notice hc-vc__video-paused",
									role: "status",
									children: [/* @__PURE__ */ jsx("span", { children: /* @__PURE__ */ jsx(FiAlertTriangle, {}) }), /* @__PURE__ */ jsx("span", { children: "Video paused - reconnecting" })]
								}),
								(reconnectStalled || manualReconnecting || KEEP_LIVE_CALL_ENABLED && waitingForOldPeer) && !slowConnect && /* @__PURE__ */ jsxs("div", {
									className: "hc-vc__reconnect-stalled-notice",
									children: [
										/* @__PURE__ */ jsx("span", { children: /* @__PURE__ */ jsx(FiAlertTriangle, {}) }),
										/* @__PURE__ */ jsx("span", { children: manualReconnecting ? "Reconnecting to the call…" : waitingForOldPeer ? "Waiting for the other person to reconnect…" : reconnectStallCountRef.current >= MAX_RECONNECT_STALL_RETRIES ? "Still unable to reconnect. You can keep trying or end the call." : "Reconnection is taking longer than expected." }),
										(reconnectStalled || manualReconnecting) && /* @__PURE__ */ jsx("button", {
											type: "button",
											className: "hc-vc__rx-btn-primary",
											onClick: forceReconnect,
											disabled: manualReconnecting,
											children: manualReconnecting ? "Reconnecting…" : "Retry"
										}),
										reconnectStallCountRef.current >= MAX_RECONNECT_STALL_RETRIES && /* @__PURE__ */ jsx("button", {
											type: "button",
											className: "hc-vc__rx-btn-ghost",
											onClick: leaveCall,
											children: "End Call"
										})
									]
								}),
								slowConnect && /* @__PURE__ */ jsxs("div", {
									className: "hc-vc__reconnect-stalled-notice",
									role: "status",
									children: [
										/* @__PURE__ */ jsx("span", { children: /* @__PURE__ */ jsx(FiAlertTriangle, {}) }),
										/* @__PURE__ */ jsx("span", { children: "Connection is taking longer than usual. Still trying…" }),
										/* @__PURE__ */ jsx("button", {
											type: "button",
											className: "hc-vc__rx-btn-primary",
											onClick: forceReconnect,
											children: "Retry"
										}),
										/* @__PURE__ */ jsx("button", {
											type: "button",
											className: "hc-vc__rx-btn-ghost",
											onClick: leaveCall,
											children: "Leave"
										})
									]
								}),
								playbackBlocked && /* @__PURE__ */ jsx("button", {
									type: "button",
									className: "hc-vc__playback-unblock",
									onClick: () => void playAssignedVideos(),
									children: "Tap to resume audio/video"
								}),
								peerLeftNotice && !connected && /* @__PURE__ */ jsxs("div", {
									className: "hc-vc__peer-left-notice",
									children: [/* @__PURE__ */ jsx("span", { children: /* @__PURE__ */ jsx(FiPhoneOff, {}) }), /* @__PURE__ */ jsx("span", { children: "The other participant left the meeting." })]
								})
							]
						}),
						!isSelfViewMinimized && /* @__PURE__ */ jsxs("div", {
							ref: pipRef,
							className: `hc-vc__pip ${!camOn && !isSwapped ? "hc-vc__pip--cam-off" : ""}`,
							style: pipStyle,
							onPointerDown: handlePipPointerDown,
							onPointerMove: handlePipPointerMove,
							onPointerUp: handlePipPointerUp,
							children: [
								/* @__PURE__ */ jsx("video", {
									ref: setPipVideoRef,
									autoPlay: true,
									playsInline: true,
									muted: true,
									className: `hc-vc__pip-video${!isSwapped ? " hc-vc__video--local" : ""}${isPipVideoPortrait ? " hc-vc__pip-video--portrait" : ""}`
								}),
								!camOn && !isSwapped && /* @__PURE__ */ jsx("div", {
									className: "hc-vc__pip-cam-off",
									children: /* @__PURE__ */ jsx("span", { children: /* @__PURE__ */ jsx(FiVideoOff, {}) })
								}),
								/* @__PURE__ */ jsx("button", {
									className: "hc-vc__pip-min-btn",
									onClick: toggleSelfView,
									title: "Minimize self view",
									"aria-label": "Minimize self view",
									children: /* @__PURE__ */ jsx(FiMinimize2, {})
								}),
								/* @__PURE__ */ jsx("button", {
									className: "hc-vc__pip-swap-btn",
									onClick: toggleSwap,
									title: "Swap view",
									"aria-label": "Swap view",
									children: /* @__PURE__ */ jsx(FiRefreshCw, {})
								})
							]
						}),
						isSelfViewMinimized && /* @__PURE__ */ jsxs("button", {
							className: "hc-vc__pip-restore-btn",
							onClick: toggleSelfView,
							title: "Show self view",
							"aria-label": "Show self view",
							children: [/* @__PURE__ */ jsx(FiMaximize2, {}), /* @__PURE__ */ jsx("span", { children: "Self View" })]
						}),
						/* @__PURE__ */ jsx("audio", {
							ref: remoteAudioRef,
							autoPlay: true,
							playsInline: true,
							style: {
								position: "absolute",
								width: 1,
								height: 1,
								opacity: 0,
								pointerEvents: "none"
							}
						})
					]
				}), chatOpen && /* @__PURE__ */ jsxs("div", {
					className: "hc-vc__chat",
					children: [
						/* @__PURE__ */ jsxs("div", {
							className: "hc-vc__chat-head",
							children: [/* @__PURE__ */ jsxs("div", {
								className: "hc-vc__chat-head-left",
								children: [/* @__PURE__ */ jsx("span", {
									className: "hc-vc__chat-icon",
									children: /* @__PURE__ */ jsx(FiMessageSquare, {})
								}), /* @__PURE__ */ jsx("span", {
									className: "hc-vc__chat-title",
									children: "In-call Chat"
								})]
							}), /* @__PURE__ */ jsx("button", {
								className: "hc-vc__chat-close-btn",
								onClick: () => setChatOpen(false),
								title: "Close chat",
								"aria-label": "Close chat",
								children: /* @__PURE__ */ jsx(FiX, {})
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "hc-vc__chat-body",
							children: [
								messages.length === 0 && /* @__PURE__ */ jsxs("div", {
									className: "hc-vc__chat-empty",
									children: [/* @__PURE__ */ jsx("span", { children: /* @__PURE__ */ jsx(FiMessageSquare, {}) }), /* @__PURE__ */ jsx("p", { children: "No messages yet." })]
								}),
								messages.map((msg, i) => /* @__PURE__ */ jsxs("div", {
									className: `hc-vc__msg ${msg.mine ? "hc-vc__msg--mine" : "hc-vc__msg--theirs"}`,
									children: [
										!msg.mine && /* @__PURE__ */ jsx("div", {
											className: "hc-vc__msg-name",
											children: msg.senderName
										}),
										/* @__PURE__ */ jsx("div", {
											className: "hc-vc__msg-bubble",
											children: msg.text
										}),
										/* @__PURE__ */ jsx("div", {
											className: "hc-vc__msg-time",
											children: fmtTime(msg.createdAt)
										})
									]
								}, msg._localKey ?? i)),
								/* @__PURE__ */ jsx("div", { ref: chatEndRef })
							]
						}),
						/* @__PURE__ */ jsxs("form", {
							className: "hc-vc__chat-foot",
							onSubmit: sendChatMessage,
							children: [/* @__PURE__ */ jsx("input", {
								className: "hc-vc__chat-input",
								type: "text",
								placeholder: "Type a message...",
								value: chatText,
								maxLength: 2e3,
								onChange: (e) => setChatText(e.target.value),
								autoComplete: "off"
							}), /* @__PURE__ */ jsx("button", {
								className: "hc-vc__chat-send",
								type: "submit",
								disabled: !chatText.trim() || chatSendCoolingDown,
								title: "Send",
								"aria-label": "Send message",
								children: /* @__PURE__ */ jsx(FiSend, {})
							})]
						})
					]
				})]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "hc-vc__ctrlbar",
				children: /* @__PURE__ */ jsxs("div", {
					className: "hc-vc__ctrlbar-inner",
					children: [
						/* @__PURE__ */ jsxs("button", {
							className: `hc-vc__btn ${!micOn ? "hc-vc__btn--danger" : ""}`,
							onClick: toggleMic,
							title: micOn ? "Mute microphone" : "Unmute",
							children: [/* @__PURE__ */ jsx("span", {
								className: "hc-vc__btn-icon",
								children: micOn ? /* @__PURE__ */ jsx(FiMic, {}) : /* @__PURE__ */ jsx(FiMicOff, {})
							}), /* @__PURE__ */ jsx("span", {
								className: "hc-vc__btn-label",
								children: micOn ? "Mute" : "Unmute"
							})]
						}),
						/* @__PURE__ */ jsxs("button", {
							className: `hc-vc__btn ${!camOn ? "hc-vc__btn--danger" : ""}`,
							onClick: toggleCam,
							title: camOn ? "Turn camera off" : "Turn camera on",
							children: [/* @__PURE__ */ jsx("span", {
								className: "hc-vc__btn-icon",
								children: camOn ? /* @__PURE__ */ jsx(FiVideo, {}) : /* @__PURE__ */ jsx(FiVideoOff, {})
							}), /* @__PURE__ */ jsx("span", {
								className: "hc-vc__btn-label",
								children: camOn ? "Cam Off" : "Cam On"
							})]
						}),
						connected && /* @__PURE__ */ jsxs("div", {
							className: "hc-vc__timer",
							children: [/* @__PURE__ */ jsx(FiClock, {}), /* @__PURE__ */ jsx("span", { children: fmtDuration(duration) })]
						}),
						!mobileControls && fullBtn,
						!mobileControls && hideBtn,
						/* @__PURE__ */ jsxs("button", {
							className: `hc-vc__btn ${chatOpen ? "hc-vc__btn--chat-on" : ""}`,
							onClick: () => setChatOpen((v) => !v),
							title: "Chat",
							children: [/* @__PURE__ */ jsx("span", {
								className: "hc-vc__btn-icon",
								children: /* @__PURE__ */ jsx(FiMessageSquare, {})
							}), /* @__PURE__ */ jsx("span", {
								className: "hc-vc__btn-label",
								children: "Chat"
							})]
						}),
						/* @__PURE__ */ jsxs("button", {
							className: "hc-vc__btn hc-vc__btn--end",
							onClick: requestLeave,
							title: "Leave call",
							children: [/* @__PURE__ */ jsx("span", {
								className: "hc-vc__btn-icon",
								children: /* @__PURE__ */ jsx(FiPhoneOff, {})
							}), /* @__PURE__ */ jsx("span", {
								className: "hc-vc__btn-label",
								children: "Leave Call"
							})]
						}),
						mobileControls && /* @__PURE__ */ jsxs(CallMoreMenu, { children: [fullBtn, hideBtn] })
					]
				})
			}),
			leaveConfirmOpen && /* @__PURE__ */ jsx("div", {
				className: "hc-vc__confirm-overlay",
				onClick: cancelLeave,
				children: /* @__PURE__ */ jsxs("div", {
					className: "hc-vc__confirm-modal",
					onClick: (e) => e.stopPropagation(),
					role: "dialog",
					"aria-modal": "true",
					"aria-labelledby": "dvcall-leave-title",
					children: [
						/* @__PURE__ */ jsx("div", {
							className: "hc-vc__confirm-icon",
							children: "⚠"
						}),
						/* @__PURE__ */ jsx("h3", {
							className: "hc-vc__confirm-title",
							id: "dvcall-leave-title",
							children: "Leave this meeting?"
						}),
						/* @__PURE__ */ jsx("p", {
							className: "hc-vc__confirm-text",
							children: "You'll be disconnected from the call. You can rejoin with the same link while the meeting is still active."
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "hc-vc__confirm-actions",
							children: [/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "hc-vc__confirm-btn",
								onClick: cancelLeave,
								autoFocus: true,
								children: "Stay"
							}), /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "hc-vc__confirm-btn hc-vc__confirm-btn--danger",
								onClick: leaveCall,
								children: "Leave"
							})]
						})
					]
				})
			})
		]
	});
}
//#endregion
export { DirectVideoCall as default };
