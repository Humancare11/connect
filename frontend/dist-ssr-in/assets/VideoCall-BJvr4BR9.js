import { r as getUserAuthToken, t as api } from "./api-Hy3yifFV.js";
import { M as useAuth, j as useDoctorAuth } from "../entry-server.js";
import { t as uploadFileDirectToS3 } from "./directUpload-4hQNTDp5.js";
import socket, { setSocketAuthRole } from "./socket-X6-5neJ-.js";
import { A as nextJoinRetryDelay, B as canRequestPeerRestart, C as AudioOnlyOffer, D as iceRecoveryBudgetRefilled, E as createRestartRequestBackoff, F as VideoCallingImage_default, G as restartRequestAction, H as firstOfferDelay, I as useMobileCallControls, L as CallMoreMenu, N as extractDtlsFingerprint, P as extractSdpDirections, R as RATE_LIMITED_RETRY_DELAYS_MS, S as isAdaptiveVideoEnabled, T as buildCallStatsSample, U as isPeerDrivenRebuild, V as doctorNeedsPatientRebuild, W as offerBlocker, _ as PreCallCheck, a as hasEndedTrack, c as HELD_CALL_CHECK_MS, d as restartRecovered, f as shouldHoldCall, g as usePrecallCheck, h as presentedFrames, i as createLocalMediaRecovery, j as retryDebugLog, k as isTerminalDenyReason, l as RESTART_BEFORE_REBUILD_MS, m as createRemoteVideoWatch, n as MEDIA_ACQUIRE_TIMEOUT_MS, o as useSlowConnectNotice, p as REMOTE_VIDEO_CHECK_MS, r as mediaAcquireTimedOut, s as probeSocketAlive, t as ensureLocalTracksSentInAnswer, u as createHeldCallWatch, w as flagEnabled, x as useAdaptiveVideo, y as detectInAppBrowser, z as REJOIN_RESTART_HOLD_MS } from "./webrtcTransceivers-s0Pca42a.js";
import { t as VisitNoteEditor } from "./VisitNoteEditor-Dlz064kB.js";
import { t as useDoctorSignature } from "./useDoctorSignature-Bv4EgTFe.js";
import { t as SignDocumentOption } from "./SignDocumentOption-BWVXuknf.js";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { FiAlertTriangle, FiCheckCircle, FiClock, FiFileText, FiMaximize, FiMaximize2, FiMessageSquare, FiMic, FiMicOff, FiMinimize, FiMinimize2, FiMonitor, FiPaperclip, FiPhoneOff, FiRefreshCw, FiSend, FiUser, FiVideo, FiVideoOff, FiX } from "react-icons/fi";
//#region src/utils/logger.js
var isProd = Boolean(true);
function createLogger(namespace) {
	const prefix = namespace ? `[${namespace}]` : "";
	return {
		debug(...args) {
			if (isProd) return;
			console.log(prefix, ...args);
		},
		info(...args) {
			if (isProd) return;
			console.info(prefix, ...args);
		},
		warn(...args) {
			if (isProd) return;
			console.warn(prefix, ...args);
		},
		error(...args) {
			console.error(prefix, ...args);
		}
	};
}
var JOIN_CONFIRM_TIMEOUT_MS = 8e3;
var GATED_EVENTS = [
	"video-offer",
	"video-answer",
	"ice-candidate",
	"ice-restart-request",
	"request-peer-rebuild",
	"camera-state",
	"call-connected"
];
var REJOIN_DELAYS_MS = [
	500,
	2e3,
	5e3,
	1e4,
	2e4
];
var RESEND_WINDOW_MS = 5e3;
var MAX_REMEMBERED = 150;
function createRejoinBudget({ now = () => Date.now() } = {}) {
	let used = 0;
	let lastAt = 0;
	return { next() {
		const at = now();
		if (at - lastAt > 6e4) used = 0;
		if (used >= REJOIN_DELAYS_MS.length) return null;
		lastAt = at;
		used += 1;
		return REJOIN_DELAYS_MS[used - 1];
	} };
}
function createSignalingGate({ emit, currentSocketId, now = () => Date.now() }) {
	let confirmedId = "";
	let epoch = 0;
	let queue = [];
	let sent = [];
	const isOpen = () => Boolean(confirmedId) && confirmedId === currentSocketId();
	const deliver = (item) => {
		if (item.isCurrent && !item.isCurrent()) return false;
		emit(item.event, item.payload);
		if (item.event !== "ice-candidate") sent = sent.filter((s) => s.item.event !== item.event);
		sent.push({
			item,
			sentAt: now()
		});
		if (sent.length > MAX_REMEMBERED) sent.shift();
		item.onSent?.();
		return true;
	};
	function send(event, payload, { isCurrent, onSent, id } = {}) {
		const item = {
			event,
			payload,
			isCurrent,
			onSent,
			id,
			at: now()
		};
		if (isOpen()) return deliver(item) ? "sent" : "stale";
		if (event === "ice-candidate") {
			queue.push(item);
			const candidates = queue.filter((q) => q.event === event);
			if (candidates.length > 100) queue.splice(queue.indexOf(candidates[0]), 1);
			return "queued";
		}
		const index = queue.findIndex((q) => q.event === event);
		const queued = queue[index];
		if (index >= 0 && id !== void 0 && queued.id === id) queue[index] = {
			...item,
			isCurrent: isCurrent || queued.isCurrent,
			onSent: onSent || queued.onSent
		};
		else {
			if (index >= 0) queue.splice(index, 1);
			queue.push(item);
		}
		return "queued";
	}
	function confirm(socketId, forEpoch = epoch) {
		if (!socketId || socketId !== currentSocketId() || forEpoch !== epoch) return false;
		confirmedId = socketId;
		const waiting = queue;
		queue = [];
		for (const item of waiting) if (now() - item.at <= 6e4) deliver(item);
		return true;
	}
	function close() {
		confirmedId = "";
		epoch += 1;
	}
	function reset() {
		close();
		queue = [];
		sent = [];
	}
	function requeueSince(since) {
		const again = sent.filter((s) => s.sentAt >= since).map((s) => ({
			...s.item,
			at: now()
		})).filter((item) => item.event === "ice-candidate" || !queue.some((q) => q.event === item.event));
		sent = sent.filter((s) => s.sentAt < since);
		queue = [...again, ...queue];
		return again.length;
	}
	return {
		send,
		confirm,
		close,
		reset,
		requeueSince,
		isOpen,
		epochNow: () => epoch,
		pending: () => queue.map((item) => item.event)
	};
}
function candidateIsCurrent(candidate, localSdp) {
	const ufrag = candidate?.usernameFragment;
	if (!ufrag) return true;
	return String(localSdp || "").split(/\r?\n/).includes(`a=ice-ufrag:${ufrag}`);
}
var doctorRestartsItself = ({ enabled, isDoctor, peerCapabilities }) => Boolean(enabled && isDoctor && peerCapabilities && peerCapabilities.iceRestart !== true);
function doctorRestartDecision({ now, lastPeerOfferAt, lastOwnRestartAt, signalingState, makingOffer }) {
	if (makingOffer || signalingState !== "stable") return "wait";
	if (lastPeerOfferAt && now - lastPeerOfferAt < 3e3) return "wait";
	if (lastOwnRestartAt && now - lastOwnRestartAt < 7e3) return "wait";
	return "send";
}
//#endregion
//#region src/pages/VideoCall.jsx
var logger = createLogger("video-call");
function logLocalAnswerDirections(role, appointmentId, answerSdp, localStream, source) {
	const directions = extractSdpDirections(answerSdp);
	const hasLiveLocal = (kind) => Boolean(localStream && localStream.getTracks().some((t) => t.kind === kind && t.readyState !== "ended"));
	const notSendrecv = directions.filter((d) => {
		const [kind, dir] = d.split(":");
		return hasLiveLocal(kind) && dir !== "sendrecv";
	});
	hasLiveLocal("audio"), hasLiveLocal("video");
	if (notSendrecv.length > 0) logger.warn("Local answer is not sendrecv although local tracks exist:", notSendrecv);
}
var EMPTY_MED = {
	name: "",
	dosage: "",
	frequency: "",
	duration: ""
};
function loadPersistedRole(appointmentId) {
	try {
		const role = sessionStorage.getItem(`hc-vc-role-${appointmentId}`);
		return role === "doctor" || role === "user" ? role : "";
	} catch {
		return "";
	}
}
function persistRole(appointmentId, role) {
	try {
		sessionStorage.setItem(`hc-vc-role-${appointmentId}`, role);
	} catch {}
}
var RX_DRAFT_PREFIX = "hc-vc-rx-draft-";
var MAX_RX_DRAFTS = 20;
function pruneOldPrescriptionDrafts(keepKey) {
	try {
		const entries = [];
		for (let i = 0; i < sessionStorage.length; i++) {
			const key = sessionStorage.key(i);
			if (!key || !key.startsWith(RX_DRAFT_PREFIX) || key === keepKey) continue;
			let savedAt = 0;
			try {
				savedAt = JSON.parse(sessionStorage.getItem(key) || "null")?._savedAt || 0;
			} catch {}
			entries.push({
				key,
				savedAt
			});
		}
		if (entries.length < MAX_RX_DRAFTS) return;
		entries.sort((a, b) => a.savedAt - b.savedAt);
		entries.slice(0, entries.length - MAX_RX_DRAFTS + 1).forEach((entry) => sessionStorage.removeItem(entry.key));
	} catch {}
}
function loadPrescriptionDraft(appointmentId) {
	try {
		const key = `${RX_DRAFT_PREFIX}${appointmentId}`;
		pruneOldPrescriptionDrafts(key);
		const raw = sessionStorage.getItem(key);
		return raw ? JSON.parse(raw) : null;
	} catch {
		return null;
	}
}
function InCallPrescriptionModal({ appt, onClose, onSaved }) {
	const appointmentId = appt?._id || "unknown";
	const [draft] = useState(() => loadPrescriptionDraft(appointmentId));
	const [diagnosis, setDiagnosis] = useState(draft?.diagnosis || "");
	const [medicines, setMedicines] = useState(Array.isArray(draft?.medicines) && draft.medicines.length ? draft.medicines : [{ ...EMPTY_MED }]);
	const [instructions, setInstructions] = useState(draft?.instructions || "");
	const [followUpDate, setFollowUpDate] = useState(draft?.followUpDate || "");
	const signature = useDoctorSignature();
	const [sign, setSign] = useState(false);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState("");
	useEffect(() => {
		const key = `${RX_DRAFT_PREFIX}${appointmentId}`;
		const payload = JSON.stringify({
			diagnosis,
			medicines,
			instructions,
			followUpDate,
			_savedAt: Date.now()
		});
		try {
			sessionStorage.setItem(key, payload);
		} catch (err) {
			if (err?.name === "QuotaExceededError") {
				pruneOldPrescriptionDrafts(key);
				try {
					sessionStorage.setItem(key, payload);
				} catch {}
			}
		}
	}, [
		appointmentId,
		diagnosis,
		medicines,
		instructions,
		followUpDate
	]);
	const setMed = (i, k, v) => setMedicines((prev) => {
		const next = [...prev];
		next[i] = {
			...next[i],
			[k]: v
		};
		return next;
	});
	const submit = async (e) => {
		e.preventDefault();
		if (!diagnosis.trim()) {
			setError("Diagnosis is required.");
			return;
		}
		if (signature.blocked) {
			setError("Add your signature to issue this prescription.");
			return;
		}
		setSaving(true);
		setError("");
		try {
			await api.post("/api/medical/prescriptions", {
				appointmentId: appt._id,
				patientId: appt.patientId?._id || appt.patientId,
				diagnosis,
				medicines: medicines.filter((m) => m.name.trim()),
				instructions,
				followUpDate,
				sign: signature.required ? true : sign
			}, { authRole: "doctor" });
			try {
				sessionStorage.removeItem(`hc-vc-rx-draft-${appointmentId}`);
			} catch {}
			onSaved();
		} catch (err) {
			if (err.response?.data?.code === "SIGNATURE_REQUIRED") {
				setSign(false);
				signature.refresh();
			}
			setError(err.response?.data?.msg || "Failed to save prescription.");
			setSaving(false);
		}
	};
	return /* @__PURE__ */ jsx("div", {
		className: "hc-vc__rx-overlay",
		onClick: onClose,
		children: /* @__PURE__ */ jsxs("div", {
			className: "hc-vc__rx-modal",
			onClick: (e) => e.stopPropagation(),
			children: [/* @__PURE__ */ jsxs("div", {
				className: "hc-vc__rx-modal-head",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "hc-vc__rx-modal-icon",
						children: "💊"
					}),
					/* @__PURE__ */ jsx("h3", { children: "Issue Prescription" }),
					/* @__PURE__ */ jsx("button", {
						className: "hc-vc__rx-modal-close",
						onClick: onClose,
						"aria-label": "Close prescription form",
						children: "✕"
					})
				]
			}), /* @__PURE__ */ jsxs("form", {
				className: "hc-vc__rx-modal-body",
				onSubmit: submit,
				children: [
					error && /* @__PURE__ */ jsx("div", {
						className: "hc-vc__rx-error",
						children: error
					}),
					/* @__PURE__ */ jsx("label", {
						className: "hc-vc__rx-label",
						children: "Diagnosis *"
					}),
					/* @__PURE__ */ jsx("input", {
						className: "hc-vc__rx-input",
						value: diagnosis,
						onChange: (e) => setDiagnosis(e.target.value),
						placeholder: "e.g. Acute viral pharyngitis",
						autoFocus: true
					}),
					/* @__PURE__ */ jsx("label", {
						className: "hc-vc__rx-label",
						children: "Medicines"
					}),
					medicines.map((med, i) => /* @__PURE__ */ jsxs("div", {
						className: "hc-vc__rx-med-row",
						children: [
							/* @__PURE__ */ jsx("input", {
								className: "hc-vc__rx-input hc-vc__rx-med-name",
								value: med.name,
								onChange: (e) => setMed(i, "name", e.target.value),
								placeholder: "Medicine"
							}),
							/* @__PURE__ */ jsx("input", {
								className: "hc-vc__rx-input hc-vc__rx-med-sm",
								value: med.dosage,
								onChange: (e) => setMed(i, "dosage", e.target.value),
								placeholder: "Dosage"
							}),
							/* @__PURE__ */ jsx("input", {
								className: "hc-vc__rx-input hc-vc__rx-med-sm",
								value: med.frequency,
								onChange: (e) => setMed(i, "frequency", e.target.value),
								placeholder: "Frequency"
							}),
							/* @__PURE__ */ jsx("input", {
								className: "hc-vc__rx-input hc-vc__rx-med-sm",
								value: med.duration,
								onChange: (e) => setMed(i, "duration", e.target.value),
								placeholder: "Duration"
							}),
							medicines.length > 1 && /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "hc-vc__rx-med-remove",
								onClick: () => setMedicines((p) => p.filter((_, idx) => idx !== i)),
								"aria-label": `Remove medicine ${i + 1}`,
								children: "✕"
							})
						]
					}, i)),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "hc-vc__rx-add-med",
						onClick: () => setMedicines((p) => [...p, { ...EMPTY_MED }]),
						children: "+ Add Medicine"
					}),
					/* @__PURE__ */ jsx("label", {
						className: "hc-vc__rx-label",
						children: "Instructions"
					}),
					/* @__PURE__ */ jsx("textarea", {
						className: "hc-vc__rx-input hc-vc__rx-textarea",
						value: instructions,
						onChange: (e) => setInstructions(e.target.value),
						placeholder: "Diet, rest, special instructions...",
						rows: 2
					}),
					/* @__PURE__ */ jsx("label", {
						className: "hc-vc__rx-label",
						children: "Follow-up Date"
					}),
					/* @__PURE__ */ jsx("input", {
						className: "hc-vc__rx-input",
						type: "date",
						value: followUpDate,
						onChange: (e) => setFollowUpDate(e.target.value)
					}),
					/* @__PURE__ */ jsx(SignDocumentOption, {
						sig: signature,
						sign,
						onSignChange: setSign,
						noun: "prescription",
						compact: true
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "hc-vc__rx-modal-foot",
						children: [/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "hc-vc__rx-btn-ghost",
							onClick: onClose,
							children: "Cancel"
						}), /* @__PURE__ */ jsx("button", {
							type: "submit",
							className: "hc-vc__rx-btn-primary",
							disabled: saving || signature.blocked,
							children: saving ? "Saving..." : "Issue Prescription"
						})]
					})
				]
			})]
		})
	});
}
var isTurnUrl = (url) => /^turns?:/i.test(String(url || ""));
var normalizeIceUrls = (urls) => Array.isArray(urls) ? urls : [urls].filter(Boolean);
var sanitizeIceServers = (iceServers) => Array.isArray(iceServers) ? iceServers.filter((server) => server && typeof server === "object" && normalizeIceUrls(server.urls).length > 0) : [];
var validateIceServers = (iceServers) => {
	if (!iceServers.length) return "No ICE servers were returned by the server.";
	for (const server of iceServers) {
		const urls = normalizeIceUrls(server.urls);
		for (const url of urls) if (isTurnUrl(url) && (!server.username || !server.credential)) return "A TURN server is missing its credential.";
	}
	return "";
};
var getIceCandidateType = (candidate = "") => {
	if (candidate.includes(" typ host")) return "host (local)";
	if (candidate.includes(" typ srflx")) return "srflx (STUN)";
	if (candidate.includes(" typ relay")) return "relay (TURN)";
	if (candidate.includes(" typ prflx")) return "prflx";
	return "unknown";
};
var describeIceCandidate = (candidate = "") => {
	const value = String(candidate || "");
	const addressMatch = value.match(/(?:^| )(?:raddr )?([0-9]{1,3}(?:\.[0-9]{1,3}){3}|[a-z0-9-]+\.local)(?: |$)/i);
	const protocolMatch = value.match(/ (udp|tcp) /i);
	return {
		type: getIceCandidateType(value),
		protocol: protocolMatch?.[1]?.toLowerCase() || "unknown",
		address: addressMatch?.[1] || ""
	};
};
var FALLBACK_ICE_CONFIG = {
	iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }],
	iceCandidatePoolSize: 10,
	bundlePolicy: "max-bundle",
	rtcpMuxPolicy: "require"
};
var MEDIA_CONSTRAINTS = {
	audio: {
		echoCancellation: true,
		noiseSuppression: true,
		autoGainControl: true,
		channelCount: { ideal: 2 },
		sampleRate: { ideal: 48e3 },
		sampleSize: { ideal: 16 }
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
var BITRATE_PROFILE = {
	cameraVideo: 12e5,
	screenShareVideo: 2e6,
	voiceAudio: 64e3
};
var ADAPTIVE_VIDEO_ENABLED = isAdaptiveVideoEnabled(void 0);
var FULL_CAMERA_TUNING = {
	maxBitrate: BITRATE_PROFILE.cameraVideo,
	maxFramerate: 30,
	degradationPreference: "maintain-resolution"
};
var ICE_RESTART_DELAY_MS = 2500;
var CONNECTION_FAIL_TIMEOUT_MS = 25e3;
var ICE_MAX_RECOVERY_ATTEMPTS = 4;
var ICE_RECOVERY_COOLDOWN_MS = 3e4;
var OFFER_ANSWER_TIMEOUT_MS = 8e3;
var REBUILD_GRACE_MS = 5e3;
var STATS_INTERVAL_MS = 3e4;
var ORPHANED_ANSWER_RECHECK_MS = 4e3;
var MEDIA_WATCHDOG_INTERVAL_MS = 5e3;
var MEDIA_STALL_NEVER_CONNECTED_MS = 1e4;
var MEDIA_STALL_COOLDOWN_MS = 25e3;
var AUTO_REBUILD_MAX_COUNT = 3;
var AUTO_REBUILD_WINDOW_MS = 6e4;
var REBUILD_IN_PROGRESS_SAFETY_MS = 5e3;
var PENDING_OFFER_MAX_AGE_MS = 15e3;
var RETRY_MEDIA_PERMISSIONS_TIMEOUT_MS = 1e4;
var PEER_REBUILD_WAIT_MS = 6e3;
var MANUAL_RECONNECT_HOLD_MS = 5e3;
var REPORTED_VIDEO_EVENTS = {
	ice_restart_offer_sent: "ice_restart",
	ice_connection_failed: "ice_failed"
};
var isPcConnected = (peer) => !!peer && (peer.connectionState === "connected" || peer.iceConnectionState === "connected" || peer.iceConnectionState === "completed");
var WEB_CLIENT_CAPABILITIES = {
	peerRebuild: true,
	iceRestart: true
};
var DOCTOR_ICE_RESTART_ENABLED = flagEnabled(void 0);
var KEEP_LIVE_CALL_ENABLED = flagEnabled(void 0);
var PRECALL_CHECK_ENABLED = flagEnabled(void 0);
var OLD_PEER_ICE_RESTART_RECHECK_MS = 1e4;
var MAX_RECONNECT_STALL_RETRIES = 3;
var AUTH_REFRESH_FAILURE_THRESHOLD = 2;
var CHAT_SEND_COOLDOWN_MS = 300;
var TELEMETRY_QUEUE_MAX = 50;
var mediaErrorMessage = (err) => {
	if (!navigator.mediaDevices?.getUserMedia) return "Your browser blocked camera/microphone access because this page isn't loaded over a secure (HTTPS) connection.";
	switch (err?.name) {
		case "NotAllowedError":
		case "PermissionDeniedError": return "Camera/microphone permission was denied. Click the camera icon in the address bar and allow access, then retry.";
		case "NotFoundError":
		case "DevicesNotFoundError": return "No camera or microphone was found on this device.";
		case "NotReadableError":
		case "TrackStartError": return "Your camera or microphone is already in use by another app. Close it and retry.";
		default: return "Camera or microphone access failed. Check browser permissions and reload.";
	}
};
var screenShareErrorMessage = (err) => {
	switch (err?.name) {
		case "NotReadableError":
		case "TrackStartError": return "Your screen could not be captured — another app may be blocking screen capture. Close it and try again.";
		case "NotFoundError": return "No screen or window was available to share.";
		case "TypeError": return "Screen sharing isn't supported with the current browser configuration.";
		default: return "Screen sharing could not be started on this device.";
	}
};
var getConsultationMediaStream = async () => {
	try {
		return await navigator.mediaDevices.getUserMedia(MEDIA_CONSTRAINTS);
	} catch (firstErr) {
		logger.warn("High-quality media failed, trying basic constraints:", firstErr.name);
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
			logger.warn("Basic video+audio failed, trying separate devices:", secondErr.name);
			const partialStream = new MediaStream();
			let lastErr = secondErr;
			try {
				(await navigator.mediaDevices.getUserMedia({
					audio: false,
					video: MEDIA_CONSTRAINTS.video
				})).getTracks().forEach((track) => partialStream.addTrack(track));
			} catch (videoErr) {
				logger.warn("Video-only media failed:", videoErr.name);
				lastErr = videoErr;
			}
			try {
				(await navigator.mediaDevices.getUserMedia({
					audio: MEDIA_CONSTRAINTS.audio,
					video: false
				})).getTracks().forEach((track) => partialStream.addTrack(track));
			} catch (audioErr) {
				logger.warn("Audio-only media failed:", audioErr.name);
				lastErr = audioErr;
			}
			if (partialStream.getTracks().length > 0) return partialStream;
			throw lastErr;
		}
	}
};
var getDeviceCheckSummary = async () => {
	if (!navigator.mediaDevices?.enumerateDevices) return {
		camera: "unknown",
		microphone: "unknown",
		speaker: "unknown",
		labelsAvailable: false
	};
	try {
		const devices = await navigator.mediaDevices.enumerateDevices();
		return {
			camera: devices.some((device) => device.kind === "videoinput") ? "available" : "missing",
			microphone: devices.some((device) => device.kind === "audioinput") ? "available" : "missing",
			speaker: devices.some((device) => device.kind === "audiooutput") ? "available" : "unknown",
			labelsAvailable: devices.some((device) => Boolean(device.label))
		};
	} catch {
		return {
			camera: "unknown",
			microphone: "unknown",
			speaker: "unknown",
			labelsAvailable: false
		};
	}
};
var canUseScreenShare = () => typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getDisplayMedia);
var isIPhoneSafari = () => typeof navigator !== "undefined" && /iPhone|iPod/.test(navigator.userAgent || "") && /Safari/.test(navigator.userAgent || "") && !/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent || "");
var playVideoElement = async (videoEl) => {
	if (!videoEl) return true;
	try {
		const playResult = videoEl.play?.();
		if (playResult && typeof playResult.then === "function") await playResult;
		return true;
	} catch (err) {
		logger.warn("Video playback was blocked:", err?.message || err);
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
var setTrackHint = (track, hint) => {
	if (!track || !("contentHint" in track)) return;
	try {
		track.contentHint = hint;
	} catch (_) {}
};
var getSenderForKind = (pc, kind) => {
	if (!pc) return null;
	return pc.getSenders?.().find((sender) => sender.track?.kind === kind) || pc.getTransceivers?.().find((transceiver) => transceiver.receiver?.track?.kind === kind)?.sender || null;
};
var hasTransceiverForKind = (pc, kind) => Boolean(pc?.getTransceivers?.().some((transceiver) => transceiver.sender?.track?.kind === kind || transceiver.receiver?.track?.kind === kind));
var ensureMediaTransceivers = (pc, { audio = true, video = true } = {}) => {
	if (!pc?.addTransceiver || pc.signalingState === "closed") return;
	if (audio && !hasTransceiverForKind(pc, "audio")) pc.addTransceiver("audio", { direction: "sendrecv" });
	if (video && !hasTransceiverForKind(pc, "video")) pc.addTransceiver("video", { direction: "sendrecv" });
};
var ensureRecvOnlyTransceivers = (pc) => {
	if (!pc?.addTransceiver || pc.signalingState === "closed") return;
	if (!hasTransceiverForKind(pc, "audio")) pc.addTransceiver("audio", { direction: "recvonly" });
	if (!hasTransceiverForKind(pc, "video")) pc.addTransceiver("video", { direction: "recvonly" });
};
var tuneSenderQuality = async (sender, { maxBitrate, maxFramerate, scaleResolutionDownBy, maintainResolution = false } = {}) => {
	if (!sender?.track || !sender.getParameters || !sender.setParameters) return;
	try {
		const params = sender.getParameters();
		if (!params) return;
		if (!params.encodings || params.encodings.length === 0) params.encodings = [{}];
		const encoding = params.encodings[0];
		if (typeof maxBitrate === "number") encoding.maxBitrate = maxBitrate;
		if (typeof maxFramerate === "number") encoding.maxFramerate = maxFramerate;
		if (typeof scaleResolutionDownBy === "number") encoding.scaleResolutionDownBy = scaleResolutionDownBy;
		if (maintainResolution) {
			params.degradationPreference = "maintain-resolution";
			if (typeof encoding.scaleResolutionDownBy !== "number") encoding.scaleResolutionDownBy = 1;
		}
		await sender.setParameters(params);
	} catch (_) {}
};
var makeMessageKey = () => typeof crypto?.randomUUID === "function" ? crypto.randomUUID() : `msg-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
var makeOfferId = () => typeof crypto?.randomUUID === "function" ? crypto.randomUUID() : `offer-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
var fmtTime = (iso) => {
	if (!iso) return "";
	return new Date(iso).toLocaleTimeString([], {
		hour: "2-digit",
		minute: "2-digit"
	});
};
var fmtDuration = (secs) => {
	const h = Math.floor(secs / 3600);
	const m = String(Math.floor(secs % 3600 / 60)).padStart(2, "0");
	const s = String(secs % 60).padStart(2, "0");
	return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;
};
function VideoCall() {
	const { appointmentId } = useParams();
	const navigate = useNavigate();
	const location = useLocation();
	const { doctor, loading: doctorLoading } = useDoctorAuth();
	const { user, loading: userLoading } = useAuth();
	const doctorId = doctor?._id || doctor?.id || "";
	const userId = user?._id || "";
	const [appt, setAppt] = useState(null);
	const [apptLoading, setApptLoading] = useState(true);
	const [apptError, setApptError] = useState("");
	const [activeRole, setActiveRole] = useState("");
	const [sessionEnded, setSessionEnded] = useState(false);
	const [iceConfig, setIceConfig] = useState(null);
	const [iceConfigError] = useState("");
	const apptDoctorId = appt?.doctorId?._id || appt?.doctorId || "";
	const apptPatientId = appt?.patientId?._id || appt?.patientId || "";
	const requestedRole = useMemo(() => {
		const stateRole = location.state?.role;
		const queryRole = new URLSearchParams(location.search).get("role");
		const role = String(stateRole || queryRole || "").toLowerCase();
		if (role === "doctor" || role === "user") return role;
		return loadPersistedRole(appointmentId);
	}, [
		location.search,
		location.state,
		appointmentId
	]);
	const isDoctor = useMemo(() => {
		if (activeRole) return activeRole === "doctor";
		if (doctorId && apptDoctorId && String(doctorId) === String(apptDoctorId)) return true;
		if (userId && apptPatientId && String(userId) === String(apptPatientId)) return false;
		if (requestedRole) return requestedRole === "doctor";
		return !!doctor && !user;
	}, [
		activeRole,
		doctorId,
		apptDoctorId,
		userId,
		apptPatientId,
		requestedRole,
		doctor,
		user
	]);
	const currentUser = useMemo(() => {
		if (isDoctor) return {
			id: doctorId || "doctor",
			name: doctor?.name || "Doctor"
		};
		return {
			id: userId || "user",
			name: user?.name || "Patient"
		};
	}, [
		isDoctor,
		doctorId,
		doctor,
		userId,
		user
	]);
	const mainVideoRef = useRef(null);
	const pipVideoRef = useRef(null);
	const remoteAudioRef = useRef(null);
	const pageRef = useRef(null);
	const mainVideoOrientationCleanupRef = useRef(null);
	const pipVideoOrientationCleanupRef = useRef(null);
	const localStreamRef = useRef(null);
	const remoteStreamRef = useRef(null);
	const screenStreamRef = useRef(null);
	const pcRef = useRef(null);
	const pcCreatedAtRef = useRef(0);
	const lastRemoteFingerprintRef = useRef(null);
	const pcRebuildInProgressRef = useRef(false);
	const pcRebuildSafetyTimerRef = useRef(null);
	const autoRebuildTimestampsRef = useRef([]);
	const peerRebuildTimestampsRef = useRef([]);
	const peerRebuildRetryTimerRef = useRef(null);
	const pendingRemoteOfferRef = useRef(null);
	const orphanedAnswerCheckTimerRef = useRef(null);
	const mediaStallCooldownUntilRef = useRef(0);
	const remoteCamOffRef = useRef(false);
	const peerCapabilitiesRef = useRef(null);
	const oldPeerIceRestartTimerRef = useRef(null);
	const lastMediaGrowthAtRef = useRef(0);
	const waitingForOldPeerRef = useRef(false);
	const peerRebuildWaitRef = useRef(null);
	const requestPcRebuildRef = useRef(async () => "noop");
	const retryDebugPrevConnStateRef = useRef(null);
	const retryDebugPrevIceStateRef = useRef(null);
	const inCallRef = useRef(false);
	const isReadyRef = useRef(false);
	const isMutedRef = useRef(false);
	const isCamOffRef = useRef(false);
	const peerJoinedRef = useRef(false);
	const chatOpenRef = useRef(false);
	const completedRef = useRef(false);
	const completingRef = useRef(false);
	const isSwappedRef = useRef(false);
	const localLivenessCheckRef = useRef(false);
	const callTimerRef = useRef(null);
	const iceRestartTimerRef = useRef(null);
	const connectionFailTimerRef = useRef(null);
	const statsTimerRef = useRef(null);
	const pendingRemoteCandidatesRef = useRef([]);
	const joinedSocketIdRef = useRef("");
	const callConnectedReportedRef = useRef(false);
	const callStatsSnapshotRef = useRef(null);
	const lastCallSampleRef = useRef(null);
	const lastCallSampleSentRef = useRef(true);
	const callMonitoredRef = useRef(false);
	const socketDropsRef = useRef(0);
	const sendFinalCallStatsRef = useRef(() => {});
	const joinDenyAttemptRef = useRef(0);
	const joinRetryTimerRef = useRef(null);
	const makingOfferRef = useRef(false);
	const ignoreOfferRef = useRef(false);
	const ignoreOfferResetTimerRef = useRef(null);
	const createAndSendOfferRef = useRef(null);
	const settingRemoteAnswerPendingRef = useRef(false);
	const lastRttMsRef = useRef(null);
	const lastReceivedOfferIdRef = useRef(null);
	const lastPeerOfferAtRef = useRef(0);
	const lastOwnRestartAtRef = useRef(0);
	const staleResumeTimerRef = useRef(null);
	const heldCallTimerRef = useRef(null);
	const restartHoldUntilRef = useRef(0);
	const parkedRestartPcRef = useRef(null);
	const askedPatientRebuildForRef = useRef(null);
	const [videoPaused, setVideoPaused] = useState(false);
	const remoteVideoRestartRef = useRef(() => {});
	const pendingOfferIdRef = useRef(null);
	const offerAnswerTimeoutRef = useRef(null);
	const restartBackoffRef = useRef(createRestartRequestBackoff());
	const callEventQueueRef = useRef([]);
	const roomJoinAcceptedRef = useRef(false);
	const iceRecoveryAttemptsRef = useRef(0);
	const lastIceRecoveryAtRef = useRef(0);
	const pageUnloadingRef = useRef(false);
	const authRefreshFailureCountRef = useRef(0);
	const screenSharingRef = useRef(false);
	const screenShareStartInProgressRef = useRef(false);
	const screenShareStopInProgressRef = useRef(false);
	const pendingScreenShareResumeRef = useRef(null);
	const resumeScreenShareRef = useRef(() => {});
	const socketAuthRefreshedRef = useRef(false);
	const verifyingVisibilityRef = useRef(false);
	const hasConnectedOnceRef = useRef(false);
	const remoteRebindPendingRef = useRef(false);
	const reconnectStallTimerRef = useRef(null);
	const reconnectStallCountRef = useRef(0);
	const manualReconnectRef = useRef(false);
	const inlineErrorTimerRef = useRef(null);
	const telemetryQueueRef = useRef([]);
	const peerPresentRef = useRef(false);
	const kickIceRecoveryRef = useRef(() => {});
	const networkRecoveryRef = useRef(() => {});
	const networkRecoveryInProgressRef = useRef(false);
	const pendingOfferSentAtRef = useRef(0);
	const [isReady, setIsReady] = useState(false);
	const [peerJoined, setPeerJoined] = useState(false);
	const [inCall, setInCall] = useState(false);
	const mobileControls = useMobileCallControls();
	const [isRemoteConnected, setIsRemoteConnected] = useState(false);
	const [connectionState, setConnectionState] = useState("idle");
	const [callDuration, setCallDuration] = useState(0);
	const [isMuted, setIsMuted] = useState(false);
	const [isCamOff, setIsCamOff] = useState(false);
	const [isScreenSharing, setIsScreenSharing] = useState(false);
	const [isSwapped, setIsSwapped] = useState(false);
	const [isSelfViewMinimized, setIsSelfViewMinimized] = useState(false);
	const [isMainVideoPortrait, setIsMainVideoPortrait] = useState(false);
	const [isPipVideoPortrait, setIsPipVideoPortrait] = useState(false);
	const [isFullscreen, setIsFullscreen] = useState(false);
	const [camError, setCamError] = useState(false);
	const [camErrorReason, setCamErrorReason] = useState("");
	const [deviceCheck, setDeviceCheck] = useState({
		status: "idle",
		camera: "unknown",
		microphone: "unknown",
		speaker: "unknown",
		labelsAvailable: false
	});
	const [retryingMedia, setRetryingMedia] = useState(false);
	const [completing, setCompleting] = useState(false);
	const [peerLeft, setPeerLeft] = useState(false);
	const [apptClosedByOther, setApptClosedByOther] = useState("");
	const [endCallConfirm, setEndCallConfirm] = useState(false);
	const [leaveConfirm, setLeaveConfirm] = useState(false);
	const [inlineError, setInlineError] = useState("");
	const [playbackBlocked, setPlaybackBlocked] = useState(false);
	const [reconnectStalled, setReconnectStalled] = useState(false);
	const [waitingForOldPeer, setWaitingForOldPeer] = useState(false);
	const [reconnectNonce, setReconnectNonce] = useState(0);
	const [manualReconnecting, setManualReconnecting] = useState(false);
	const [joinRetryPhase, setJoinRetryPhase] = useState(null);
	const [signalingLost, setSignalingLost] = useState(false);
	const [mediaRecovery, setMediaRecovery] = useState(null);
	const localMediaRecoveryRef = useRef(null);
	const retryMediaPermissionsRef = useRef(null);
	const freshIceServersRef = useRef(null);
	const manualReconnectCooldownRef = useRef(null);
	const [isOffline, setIsOffline] = useState(typeof navigator !== "undefined" ? !navigator.onLine : false);
	const pendingLeaveRef = useRef(null);
	const [chatOpen, setChatOpen] = useState(false);
	const [messages, setMessages] = useState([]);
	const [chatInput, setChatInput] = useState("");
	const [unreadCount, setUnreadCount] = useState(0);
	const [uploadingFile, setUploadingFile] = useState(false);
	const [chatSendCoolingDown, setChatSendCoolingDown] = useState(false);
	const messagesEndRef = useRef(null);
	const fileInputRef = useRef(null);
	const chatSendCooldownTimerRef = useRef(null);
	const [notesOpen, setNotesOpen] = useState(false);
	const [pipPos, setPipPos] = useState({
		x: null,
		y: null
	});
	const pipRef = useRef(null);
	const dragRef = useRef({
		active: false,
		ox: 0,
		oy: 0,
		ex: 0,
		ey: 0
	});
	const [showCompletedOverlay, setShowCompletedOverlay] = useState(false);
	const [prescriptionNotif, setPrescriptionNotif] = useState(null);
	const [showRxModal, setShowRxModal] = useState(false);
	const [rxSavedToast, setRxSavedToast] = useState(false);
	useEffect(() => {
		inCallRef.current = inCall;
	}, [inCall]);
	useEffect(() => {
		isReadyRef.current = isReady;
	}, [isReady]);
	useEffect(() => {
		isMutedRef.current = isMuted;
	}, [isMuted]);
	useEffect(() => {
		isCamOffRef.current = isCamOff;
	}, [isCamOff]);
	useEffect(() => {
		peerJoinedRef.current = peerJoined;
	}, [peerJoined]);
	useEffect(() => {
		chatOpenRef.current = chatOpen;
	}, [chatOpen]);
	useEffect(() => {
		isSwappedRef.current = isSwapped;
	}, [isSwapped]);
	useEffect(() => {
		screenSharingRef.current = isScreenSharing;
	}, [isScreenSharing]);
	useEffect(() => {
		completingRef.current = completing;
	}, [completing]);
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
		const handleFullscreenChange = () => {
			setIsFullscreen(Boolean(document.fullscreenElement));
		};
		document.addEventListener("fullscreenchange", handleFullscreenChange);
		return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
	}, []);
	useEffect(() => {
		const handleOffline = () => setIsOffline(true);
		const handleOnline = () => {
			setIsOffline(false);
			if (!socket.connected) socket.connect();
			else probeSocketAlive(socket).then((alive) => {
				if (alive) return;
				joinedSocketIdRef.current = "";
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
		if (!chatOpen) return;
		messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [messages, chatOpen]);
	useEffect(() => {
		if (doctorLoading || userLoading) return;
		let cancelled = false;
		if (!appointmentId) {
			setApptError("No appointment ID found.");
			setApptLoading(false);
			return;
		}
		const errMsg = (err) => err?.response?.data?.msg || err?.response?.data?.message || "Could not load appointment.";
		setApptLoading(true);
		setApptError("");
		setActiveRole("");
		(async () => {
			let lastError = null;
			const roleAttempts = requestedRole === "doctor" ? ["doctor", "user"] : requestedRole === "user" ? ["user", "doctor"] : ["doctor", "user"];
			for (const role of roleAttempts) {
				if (role === "doctor" && !doctor) continue;
				if (role === "user" && !user) continue;
				try {
					const endpoint = role === "doctor" ? `/api/appointments/doctor/${appointmentId}` : `/api/appointments/patient/${appointmentId}`;
					const res = await api.get(endpoint, { authRole: role });
					if (cancelled) return;
					setAppt(res.data);
					setActiveRole(role);
					persistRole(appointmentId, role);
					setApptLoading(false);
					return;
				} catch (err) {
					lastError = err;
				}
			}
			if (cancelled) return;
			if (!user && !doctor) setApptError("Please login to access this appointment.");
			else setApptError(errMsg(lastError));
			setApptLoading(false);
		})();
		return () => {
			cancelled = true;
		};
	}, [
		appointmentId,
		doctor,
		user,
		doctorLoading,
		userLoading,
		requestedRole
	]);
	useEffect(() => {
		if (activeRole !== "doctor" && activeRole !== "user") return;
		let cancelled = false;
		let retryTimer = null;
		const RETRY_DELAYS_MS = [1e3, 2e3];
		const applyIceFallback = (reason) => {
			if (cancelled) return;
			logger.warn("[video-call] ICE config unavailable, using STUN-only fallback:", reason);
			setIceConfig(FALLBACK_ICE_CONFIG);
			showInlineMessage("Relay server unavailable - the call may not connect on some networks.", 8e3);
		};
		let refreshTimer = null;
		const scheduleIceRefresh = (ttlSeconds) => {
			if (!(ttlSeconds > 0)) return;
			refreshTimer = window.setTimeout(async () => {
				try {
					const res = await api.get("/api/rtc/ice-servers", { authRole: activeRole });
					if (cancelled) return;
					const fresh = sanitizeIceServers(res.data?.iceServers);
					if (validateIceServers(fresh)) throw new Error("unusable ICE config");
					freshIceServersRef.current = fresh;
					const pc = pcRef.current;
					if (pc && pc.signalingState !== "closed") pc.setConfiguration({
						...pc.getConfiguration(),
						iceServers: fresh
					});
					scheduleIceRefresh(Number(res.data?.ttlSeconds) || 0);
				} catch (err) {
					logger.warn("[video-call] ICE credential refresh failed, retrying in 60s:", err?.message || err);
					if (!cancelled) scheduleIceRefresh(75);
				}
			}, ttlSeconds * 800);
		};
		const attemptFetch = (attempt) => {
			api.get("/api/rtc/ice-servers", { authRole: activeRole }).then((res) => {
				if (cancelled) return;
				const iceServers = sanitizeIceServers(res.data?.iceServers);
				const error = validateIceServers(iceServers);
				if (error) {
					applyIceFallback(error);
					return;
				}
				setIceConfig({
					iceServers,
					iceCandidatePoolSize: 10,
					bundlePolicy: "max-bundle",
					rtcpMuxPolicy: "require"
				});
				freshIceServersRef.current = null;
				if (res.data?.warning === "no_turn") {
					logger.warn("[video-call] server reports no TURN relay is configured - calls across strict NATs/mobile carriers may fail.");
					showInlineMessage("Relay server unavailable - the call may not connect on some networks.", 8e3);
				}
				scheduleIceRefresh(Number(res.data?.ttlSeconds) || 0);
			}).catch((err) => {
				if (cancelled) return;
				const nextDelay = RETRY_DELAYS_MS[attempt - 1];
				if (nextDelay !== void 0) {
					retryTimer = window.setTimeout(() => {
						if (!cancelled) attemptFetch(attempt + 1);
					}, nextDelay);
					return;
				}
				applyIceFallback(err.response?.data?.msg || err.message || "Could not fetch video call configuration.");
			});
		};
		attemptFetch(1);
		return () => {
			cancelled = true;
			clearTimeout(retryTimer);
			clearTimeout(refreshTimer);
		};
	}, [activeRole]);
	const [signalGate] = useState(() => createSignalingGate({
		emit: (event, payload) => socket.emit(event, payload),
		currentSocketId: () => socket.connected ? socket.id : ""
	}));
	const joinConfirmTimerRef = useRef(null);
	const [rejoinBudget] = useState(() => createRejoinBudget());
	const roomClosedRef = useRef(false);
	const performCleanup = useCallback(() => {
		if (completedRef.current) return;
		completedRef.current = true;
		clearInterval(callTimerRef.current);
		clearTimeout(iceRestartTimerRef.current);
		clearTimeout(connectionFailTimerRef.current);
		clearTimeout(ignoreOfferResetTimerRef.current);
		clearTimeout(reconnectStallTimerRef.current);
		reconnectStallTimerRef.current = null;
		clearInterval(statsTimerRef.current);
		statsTimerRef.current = null;
		sendFinalCallStatsRef.current();
		socket.emit("leave-appointment-room", { appointmentId });
		clearTimeout(joinConfirmTimerRef.current);
		signalGate.reset();
		localStreamRef.current?.getTracks().forEach((t) => t.stop());
		screenStreamRef.current?.getTracks().forEach((t) => {
			t.onended = null;
			t.stop();
		});
		screenStreamRef.current = null;
		if (pendingScreenShareResumeRef.current) {
			pendingScreenShareResumeRef.current.getTracks().forEach((t) => {
				t.onended = null;
				if (t.readyState !== "ended") t.stop();
			});
			pendingScreenShareResumeRef.current = null;
		}
		const deadPc = pcRef.current;
		if (deadPc) {
			deadPc.ontrack = null;
			deadPc.onicecandidate = null;
			deadPc.onconnectionstatechange = null;
			deadPc.oniceconnectionstatechange = null;
			try {
				deadPc.close();
			} catch {}
		}
		pcRef.current = null;
		peerPresentRef.current = false;
		pendingRemoteCandidatesRef.current = [];
		joinedSocketIdRef.current = "";
		peerJoinedRef.current = false;
		ignoreOfferRef.current = false;
		pendingOfferIdRef.current = null;
		lastReceivedOfferIdRef.current = null;
		clearTimeout(offerAnswerTimeoutRef.current);
		offerAnswerTimeoutRef.current = null;
		restartBackoffRef.current.reset();
		screenSharingRef.current = false;
		screenShareStartInProgressRef.current = false;
		screenShareStopInProgressRef.current = false;
		socketAuthRefreshedRef.current = false;
	}, [appointmentId, signalGate]);
	const canJoinConsultation = useMemo(() => {
		return appt?.status === "confirmed";
	}, [appt]);
	const resolveHomePath = useCallback(() => {
		if (apptDoctorId && doctorId && String(apptDoctorId) === String(doctorId)) return "/doctor-dashboard/patients";
		if (apptPatientId && userId && String(apptPatientId) === String(userId)) return "/user/dashboard";
		return isDoctor ? "/doctor-dashboard/patients" : "/user/dashboard";
	}, [
		apptDoctorId,
		doctorId,
		apptPatientId,
		userId,
		isDoctor
	]);
	const showInlineMessage = useCallback((message, duration = 4e3) => {
		window.clearTimeout(inlineErrorTimerRef.current);
		setInlineError(message);
		inlineErrorTimerRef.current = window.setTimeout(() => {
			inlineErrorTimerRef.current = null;
			setInlineError("");
		}, duration);
	}, []);
	useEffect(() => () => window.clearTimeout(inlineErrorTimerRef.current), []);
	const flushTelemetryQueue = useCallback(() => {
		if (!socket.connected || !telemetryQueueRef.current.length) return;
		telemetryQueueRef.current.splice(0).forEach((payload) => socket.emit("video-telemetry", payload));
	}, []);
	const reportCallEvent = useCallback((type, reason, extra) => {
		if (!appointmentId) return;
		const queue = callEventQueueRef.current;
		queue.push({
			appointmentId,
			type,
			...reason ? { reason } : {},
			...extra
		});
		if (queue.length > 10) queue.shift();
		if (socket.connected && roomJoinAcceptedRef.current) queue.splice(0).forEach((payload) => socket.emit("call-event", payload));
	}, [appointmentId]);
	const flushCallEvents = useCallback(() => {
		roomJoinAcceptedRef.current = true;
		callEventQueueRef.current.splice(0).forEach((payload) => socket.emit("call-event", payload));
	}, []);
	const [inAppBrowser] = useState(() => detectInAppBrowser());
	const [precallMedia, setPrecallMedia] = useState(null);
	useEffect(() => {
		if (precallMedia || !(isReady || camError)) return;
		const tracks = localStreamRef.current?.getTracks() || [];
		setPrecallMedia({
			camera: tracks.some((t) => t.kind === "video" && t.readyState === "live"),
			microphone: tracks.some((t) => t.kind === "audio" && t.readyState === "live")
		});
	}, [
		isReady,
		camError,
		precallMedia
	]);
	const reportPrecheck = useCallback((checks) => reportCallEvent("precall_check", void 0, { checks }), [reportCallEvent]);
	const precallRelay = usePrecallCheck({
		enabled: PRECALL_CHECK_ENABLED,
		iceServers: iceConfig?.iceServers,
		media: precallMedia,
		inApp: inAppBrowser.isInApp,
		onComplete: reportPrecheck
	});
	const logVideoEvent = useCallback((event, details = {}) => {
		const payload = {
			appointmentId,
			event,
			role: isDoctor ? "doctor" : "user",
			timestamp: (/* @__PURE__ */ new Date()).toISOString(),
			details
		};
		console.info("[video-call]", event, details);
		if (!appointmentId) return;
		const reportType = REPORTED_VIDEO_EVENTS[event];
		if (reportType) reportCallEvent(reportType);
		if (socket.connected) {
			flushTelemetryQueue();
			socket.emit("video-telemetry", payload);
		} else {
			const queue = telemetryQueueRef.current;
			queue.push(payload);
			if (queue.length > TELEMETRY_QUEUE_MAX) queue.shift();
		}
	}, [
		appointmentId,
		isDoctor,
		flushTelemetryQueue,
		reportCallEvent
	]);
	const stopStatsCollection = useCallback(() => {
		clearInterval(statsTimerRef.current);
		statsTimerRef.current = null;
	}, []);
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
					packetsSent: 0,
					packetsReceived: 0,
					packetsLost: 0,
					bytesSent: 0,
					bytesReceived: 0,
					localCandidateType: "unknown",
					remoteCandidateType: "unknown",
					selectedPairState: "unknown"
				};
				for (const report of stats.values()) if (report.type === "candidate-pair" && report.state === "succeeded") {
					diagnostics.selectedPairState = report.state;
					if (typeof report.currentRoundTripTime === "number") diagnostics.rtt = Math.round(report.currentRoundTripTime * 1e3);
					if (typeof report.bytesSent === "number") diagnostics.bytesSent = report.bytesSent;
					if (typeof report.bytesReceived === "number") diagnostics.bytesReceived = report.bytesReceived;
					if (typeof report.packetsSent === "number") diagnostics.packetsSent = report.packetsSent;
					const localId = report.localCandidateId;
					const remoteId = report.remoteCandidateId;
					for (const inner of stats.values()) {
						if (inner.type === "local-candidate" && inner.id === localId) diagnostics.localCandidateType = inner.candidateType || inner.type;
						if (inner.type === "remote-candidate" && inner.id === remoteId) diagnostics.remoteCandidateType = inner.candidateType || inner.type;
					}
				} else if (report.type === "inbound-rtp" && !report.isRemote) {
					if (typeof report.packetsReceived === "number") diagnostics.packetsReceived += report.packetsReceived;
					if (typeof report.packetsLost === "number") diagnostics.packetsLost += report.packetsLost;
				}
				logVideoEvent("webrtc_stats", diagnostics);
				if (typeof diagnostics.rtt === "number") lastRttMsRef.current = diagnostics.rtt;
			} catch (err) {
				logger.warn("[webrtc-stats] getStats failed:", err.message);
			}
		}, STATS_INTERVAL_MS);
	}, [logVideoEvent, stopStatsCollection]);
	useEffect(() => {
		if (!appointmentId) return void 0;
		let timer = null;
		let stopped = false;
		const sendSample = (final) => {
			const sample = lastCallSampleRef.current;
			if (!sample || !socket.connected) return;
			socket.emit("call-stats", {
				appointmentId,
				...sample,
				reconnects: socketDropsRef.current,
				...final ? { final: true } : {}
			});
			lastCallSampleSentRef.current = true;
		};
		sendFinalCallStatsRef.current = () => sendSample(true);
		const tick = async () => {
			timer = null;
			try {
				const pc = pcRef.current;
				if (pc && pc.signalingState !== "closed" && pc.connectionState === "connected" && socket.connected && joinedSocketIdRef.current) {
					const report = await pc.getStats();
					const now = Date.now();
					const { sample, snapshot } = buildCallStatsSample(report, callStatsSnapshotRef.current, now, { connectionState: pc.connectionState });
					callStatsSnapshotRef.current = snapshot;
					lastCallSampleRef.current = sample;
					lastCallSampleSentRef.current = false;
					sendSample(false);
				}
			} catch (err) {
				logger.warn("[call-stats] sample failed:", err?.message || err);
			}
			if (!stopped) timer = setTimeout(tick, callMonitoredRef.current ? 3e3 : STATS_INTERVAL_MS);
		};
		const onMonitoring = (active) => {
			callMonitoredRef.current = active === true;
			if (!stopped && callMonitoredRef.current && timer) {
				clearTimeout(timer);
				timer = setTimeout(tick, 500);
			}
		};
		const onDrop = () => {
			socketDropsRef.current += 1;
		};
		socket.on("call-monitoring-active", onMonitoring);
		socket.on("disconnect", onDrop);
		timer = setTimeout(tick, 5e3);
		return () => {
			stopped = true;
			clearTimeout(timer);
			socket.off("call-monitoring-active", onMonitoring);
			socket.off("disconnect", onDrop);
			sendFinalCallStatsRef.current = () => {};
		};
	}, [appointmentId]);
	useEffect(() => {
		socket.on("disconnect", signalGate.close);
		return () => {
			socket.off("disconnect", signalGate.close);
			clearTimeout(joinConfirmTimerRef.current);
			signalGate.reset();
		};
	}, [signalGate]);
	const confirmJoin = useCallback((socketId, epoch) => {
		if (!signalGate.confirm(socketId, epoch)) return;
		clearTimeout(joinConfirmTimerRef.current);
		flushCallEvents();
	}, [signalGate, flushCallEvents]);
	const sendRequest = useCallback((event, extra) => signalGate.send(event, {
		appointmentId,
		...extra
	}, { isCurrent: () => !completedRef.current && (event === "camera-state" || peerPresentRef.current) }), [appointmentId, signalGate]);
	const emitOnlineAndJoinRoom = useCallback(() => {
		if (!socket.connected || !isReadyRef.current) return false;
		if (joinedSocketIdRef.current === socket.id) return true;
		joinedSocketIdRef.current = socket.id || "";
		setConnectionState((prev) => prev === "connected" ? prev : "connecting");
		const activeRole = isDoctor ? "doctor" : "user";
		const activeUserId = isDoctor ? doctorId : userId;
		const authToken = getUserAuthToken(activeRole);
		if (activeUserId) socket.emit("user-online", {
			userId: activeUserId,
			role: activeRole,
			token: authToken
		});
		const joinPayload = {
			appointmentId,
			userId: activeUserId,
			role: activeRole,
			token: authToken,
			capabilities: WEB_CLIENT_CAPABILITIES,
			clientInfo: { platform: "web" }
		};
		const socketId = socket.id;
		const epoch = signalGate.epochNow();
		const requestJoin = () => socket.emit("join-appointment-room", joinPayload, (result) => {
			if (result?.ok) confirmJoin(socketId, epoch);
		});
		requestJoin();
		clearTimeout(joinConfirmTimerRef.current);
		if (!signalGate.isOpen()) {
			const stillWaiting = () => socket.connected && socket.id === socketId && !signalGate.isOpen() && !completedRef.current;
			joinConfirmTimerRef.current = window.setTimeout(() => {
				if (!stillWaiting()) return;
				logVideoEvent("appointment_room_join_unconfirmed", {
					socketId,
					action: "resend"
				});
				requestJoin();
				joinConfirmTimerRef.current = window.setTimeout(() => {
					if (!stillWaiting()) return;
					logVideoEvent("appointment_room_join_unconfirmed", {
						socketId,
						action: "send_anyway"
					});
					confirmJoin(socketId, epoch);
				}, JOIN_CONFIRM_TIMEOUT_MS);
			}, JOIN_CONFIRM_TIMEOUT_MS);
		}
		logVideoEvent("appointment_room_join_requested", { socketId: socket.id });
		return true;
	}, [
		appointmentId,
		confirmJoin,
		doctorId,
		isDoctor,
		logVideoEvent,
		signalGate,
		userId
	]);
	const retryJoin = useCallback(async ({ refreshAuth = false } = {}) => {
		if (completedRef.current) return;
		if (refreshAuth) {
			try {
				await api.post("/api/auth/refresh", null, { authRole: isDoctor ? "doctor" : "user" });
			} catch {}
			if (completedRef.current) return;
			setSocketAuthRole(isDoctor ? "doctor" : "user");
			joinedSocketIdRef.current = "";
			socket.disconnect();
			socket.connect();
			return;
		}
		joinedSocketIdRef.current = "";
		if (!socket.connected) {
			socket.connect();
			return;
		}
		emitOnlineAndJoinRoom();
	}, [emitOnlineAndJoinRoom, isDoctor]);
	const retryJoinManually = useCallback(() => {
		window.clearTimeout(joinRetryTimerRef.current);
		joinDenyAttemptRef.current = 0;
		setJoinRetryPhase("retrying");
		retryJoin({ refreshAuth: true });
	}, [retryJoin]);
	useEffect(() => () => window.clearTimeout(joinRetryTimerRef.current), []);
	useEffect(() => {
		if (!canJoinConsultation || apptError) return;
		window.history.pushState(null, "", window.location.href);
		const handlePopstate = () => {
			window.history.pushState(null, "", window.location.href);
			pendingLeaveRef.current = resolveHomePath();
			setLeaveConfirm(true);
		};
		window.addEventListener("popstate", handlePopstate);
		return () => window.removeEventListener("popstate", handlePopstate);
	}, [
		canJoinConsultation,
		apptError,
		resolveHomePath
	]);
	useEffect(() => {
		if (!canJoinConsultation) return;
		pageUnloadingRef.current = false;
		const handleBeforeUnload = () => {
			pageUnloadingRef.current = true;
		};
		const handlePageShow = () => {
			pageUnloadingRef.current = false;
		};
		window.addEventListener("beforeunload", handleBeforeUnload);
		window.addEventListener("pagehide", handleBeforeUnload);
		window.addEventListener("pageshow", handlePageShow);
		return () => {
			window.removeEventListener("beforeunload", handleBeforeUnload);
			window.removeEventListener("pagehide", handleBeforeUnload);
			window.removeEventListener("pageshow", handlePageShow);
		};
	}, [canJoinConsultation]);
	const playAssignedVideos = useCallback(async () => {
		const remoteVideo = isSwappedRef.current ? pipVideoRef.current : mainVideoRef.current;
		const [mainResult, pipResult, remoteAudioResult] = await Promise.allSettled([
			playVideoElement(mainVideoRef.current),
			playVideoElement(pipVideoRef.current),
			playVideoElement(remoteAudioRef.current)
		]);
		const mainOk = mainResult.status === "fulfilled" && mainResult.value;
		const pipOk = pipResult.status === "fulfilled" && pipResult.value;
		const remoteAudioOk = remoteAudioResult.status === "fulfilled" && remoteAudioResult.value;
		const remoteOk = remoteVideo === pipVideoRef.current ? pipOk : mainOk;
		setPlaybackBlocked(Boolean(remoteStreamRef.current?.getTracks().length) && (!remoteAudioOk || Boolean(remoteVideo?.srcObject) && !remoteOk));
	}, []);
	const assignStreams = useCallback((swapped) => {
		if (mainVideoRef.current) mainVideoRef.current.srcObject = swapped ? localStreamRef.current : remoteStreamRef.current;
		if (pipVideoRef.current) pipVideoRef.current.srcObject = swapped ? remoteStreamRef.current : localStreamRef.current;
		if (remoteAudioRef.current) remoteAudioRef.current.srcObject = remoteStreamRef.current;
		playAssignedVideos();
	}, [playAssignedVideos]);
	const attachLocalMediaStream = useCallback(async (stream, pc) => {
		if (!stream || !pc || pc.signalingState === "closed") return false;
		const previousStream = localStreamRef.current;
		stream.getVideoTracks().forEach((track) => {
			track.enabled = !isCamOffRef.current;
			setTrackHint(track, "motion");
		});
		stream.getAudioTracks().forEach((track) => {
			track.enabled = !isMutedRef.current;
			setTrackHint(track, "speech");
		});
		localStreamRef.current = stream;
		if (pipVideoRef.current) pipVideoRef.current.srcObject = stream;
		ensureMediaTransceivers(pc, {
			audio: stream.getAudioTracks().length === 0,
			video: stream.getVideoTracks().length === 0
		});
		const senderTuning = stream.getTracks().map((track) => {
			const sender = getSenderForKind(pc, track.kind);
			const activeSender = sender || pc.addTrack(track, stream);
			track.kind, track.id, manualReconnectRef.current;
			return (sender ? sender.replaceTrack(track) : Promise.resolve()).then(() => tuneSenderQuality(activeSender, track.kind === "video" ? {
				maxBitrate: BITRATE_PROFILE.cameraVideo,
				maxFramerate: 30,
				maintainResolution: true
			} : { maxBitrate: BITRATE_PROFILE.voiceAudio }));
		});
		await Promise.allSettled(senderTuning);
		try {
			pc.getTransceivers().forEach((transceiver) => {
				if (transceiver.sender?.track && (transceiver.direction === "recvonly" || transceiver.direction === "inactive")) {
					transceiver.direction = "sendrecv";
					transceiver.sender.track.kind;
				}
			});
		} catch (err) {
			logger.warn("Could not adjust transceiver direction:", err?.message || err);
		}
		if (previousStream && previousStream !== stream) previousStream.getTracks().forEach((track) => track.stop());
		assignStreams(isSwappedRef.current);
		return true;
	}, [
		assignStreams,
		appointmentId,
		isDoctor
	]);
	const verifyLocalPlaybackLiveness = useCallback(async (stream, pc) => {
		if (localLivenessCheckRef.current) return;
		localLivenessCheckRef.current = true;
		try {
			await new Promise((resolve) => window.setTimeout(resolve, 1500));
			if (pc.signalingState === "closed" || localStreamRef.current !== stream) return;
			const videoTrack = stream.getVideoTracks()[0];
			if (!videoTrack || videoTrack.readyState !== "live" || !videoTrack.enabled) return;
			const localVideoEl = isSwappedRef.current ? mainVideoRef.current : pipVideoRef.current;
			if (!localVideoEl || localVideoEl.videoWidth > 0) return;
			logVideoEvent("local_video_frame_stall_detected", {});
			localVideoEl.srcObject = null;
			localVideoEl.srcObject = stream;
			await playVideoElement(localVideoEl);
			await new Promise((resolve) => window.setTimeout(resolve, 1e3));
			if (pc.signalingState === "closed" || localStreamRef.current !== stream) return;
			if (localVideoEl.videoWidth > 0) return;
			logVideoEvent("local_video_recapture_attempt", {});
			const recaptureAttempt = getConsultationMediaStream();
			if (await mediaAcquireTimedOut(recaptureAttempt)) {
				recaptureAttempt.then((s) => s.getTracks().forEach((t) => t.stop())).catch(() => {});
				return;
			}
			const freshStream = await recaptureAttempt;
			if (pc.signalingState === "closed" || localStreamRef.current !== stream) {
				freshStream.getTracks().forEach((track) => track.stop());
				return;
			}
			await attachLocalMediaStream(freshStream, pc);
		} catch (err) {
			logger.warn("[video-call] local playback liveness recovery failed:", err?.message || err);
		} finally {
			localLivenessCheckRef.current = false;
		}
	}, [
		attachLocalMediaStream,
		logVideoEvent,
		appointmentId,
		isDoctor
	]);
	const releaseManualReconnectGuard = useCallback(() => {
		if (!manualReconnectCooldownRef.current) return;
		window.clearTimeout(manualReconnectCooldownRef.current);
		manualReconnectCooldownRef.current = null;
		setManualReconnecting(false);
	}, []);
	const clearWaitingForOldPeer = useCallback(() => {
		window.clearTimeout(oldPeerIceRestartTimerRef.current);
		oldPeerIceRestartTimerRef.current = null;
		if (!waitingForOldPeerRef.current) return;
		waitingForOldPeerRef.current = false;
		setWaitingForOldPeer(false);
		setReconnectStalled(false);
	}, []);
	const cancelPeerRebuildWait = useCallback((why) => {
		const wait = peerRebuildWaitRef.current;
		if (!wait) return;
		window.clearTimeout(wait.timerId);
		peerRebuildWaitRef.current = null;
		wait.reason;
	}, [appointmentId, isDoctor]);
	const requestPcRebuild = useCallback(async (reason, options = {}) => {
		const { manual = false, offerToReplay = null, countsTowardLimit = true, handshakeFirst = false, waitCancelOn = "healthy", skipHandshake = false } = options;
		const role = isDoctor ? "doctor" : "patient";
		const log = (label, data) => /* @__PURE__ */ retryDebugLog(role, appointmentId, `requestPcRebuild:${label}`, {
			reason,
			manual,
			...data
		});
		const stashOffer = () => {
			if (offerToReplay) pendingRemoteOfferRef.current = {
				payload: offerToReplay,
				at: Date.now()
			};
		};
		if (isDoctor && !skipHandshake && (manual || handshakeFirst) && peerPresentRef.current && peerCapabilitiesRef.current?.peerRebuild !== true) {
			peerCapabilitiesRef.current;
			if (!manual && oldPeerIceRestartTimerRef.current) {
				log("COALESCED_old_peer_ice_restart_pending", {});
				return "coalesced";
			}
			if (socket.connected) sendRequest("ice-restart-request");
			else socket.connect();
			const requestedAt = Date.now();
			window.clearTimeout(oldPeerIceRestartTimerRef.current);
			oldPeerIceRestartTimerRef.current = window.setTimeout(() => {
				oldPeerIceRestartTimerRef.current = null;
				const pc = pcRef.current;
				const connected = !!pc && (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed");
				const mediaFlowedSince = lastMediaGrowthAtRef.current >= requestedAt;
				if (connected && mediaFlowedSince) return;
				waitingForOldPeerRef.current = true;
				setWaitingForOldPeer(true);
				setReconnectStalled(true);
			}, OLD_PEER_ICE_RESTART_RECHECK_MS);
			return "downgraded_ice_restart";
		}
		const peerDriven = isPeerDrivenRebuild(reason);
		const history = peerDriven ? peerRebuildTimestampsRef : autoRebuildTimestampsRef;
		if (!manual && countsTowardLimit) {
			const now = Date.now();
			history.current = history.current.filter((t) => now - t < AUTO_REBUILD_WINDOW_MS);
			const max = peerDriven ? 15 : AUTO_REBUILD_MAX_COUNT;
			if (history.current.length >= max) {
				log("BLOCKED_rate_limit", {
					recentCount: history.current.length,
					windowMs: AUTO_REBUILD_WINDOW_MS
				});
				stashOffer();
				setReconnectStalled(true);
				if (peerDriven) {
					window.clearTimeout(peerRebuildRetryTimerRef.current);
					peerRebuildRetryTimerRef.current = window.setTimeout(() => void requestPcRebuildRef.current(reason, options), history.current[0] + AUTO_REBUILD_WINDOW_MS - now + 100);
				}
				return "blocked";
			}
		}
		if (isDoctor && !skipHandshake && (manual || handshakeFirst)) {
			if (socket.connected && peerPresentRef.current) {
				if (!manual) {
					if (peerRebuildWaitRef.current) {
						log("COALESCED_waiting_for_peer", {});
						stashOffer();
						return "coalesced";
					}
					sendRequest("request-peer-rebuild");
					const timerId = window.setTimeout(() => {
						const wait = peerRebuildWaitRef.current;
						if (!wait || wait.timerId !== timerId) return;
						peerRebuildWaitRef.current = null;
						if (pcRef.current !== wait.pc) return;
						requestPcRebuildRef.current(reason, {
							...options,
							skipHandshake: true
						});
					}, PEER_REBUILD_WAIT_MS);
					peerRebuildWaitRef.current = {
						reason,
						cancelOn: waitCancelOn,
						timerId,
						pc: pcRef.current
					};
					return "waiting_for_peer";
				}
				sendRequest("request-peer-rebuild");
			}
		}
		if (pcRebuildInProgressRef.current) {
			if (!manual) {
				log("COALESCED", {});
				stashOffer();
				return "coalesced";
			}
			log("manual_preempting_in_progress_rebuild", {});
		}
		pcRebuildInProgressRef.current = true;
		window.clearTimeout(pcRebuildSafetyTimerRef.current);
		pcRebuildSafetyTimerRef.current = window.setTimeout(() => {
			pcRebuildSafetyTimerRef.current = null;
			pcRebuildInProgressRef.current = false;
		}, REBUILD_IN_PROGRESS_SAFETY_MS);
		if (!manual && countsTowardLimit) history.current.push(Date.now());
		window.clearTimeout(peerRebuildRetryTimerRef.current);
		cancelPeerRebuildWait("rebuild_started");
		window.clearTimeout(orphanedAnswerCheckTimerRef.current);
		orphanedAnswerCheckTimerRef.current = null;
		stashOffer();
		lastRemoteFingerprintRef.current = null;
		manualReconnectRef.current = true;
		setReconnectStalled(false);
		setReconnectNonce((n) => n + 1);
		log("START", { countsTowardLimit });
		if (!manual) reportCallEvent("pc_rebuild", reason);
		return "started";
	}, [
		appointmentId,
		cancelPeerRebuildWait,
		isDoctor,
		reportCallEvent,
		sendRequest
	]);
	useEffect(() => {
		requestPcRebuildRef.current = requestPcRebuild;
	}, [requestPcRebuild]);
	useEffect(() => {
		if (!canJoinConsultation) return;
		if (sessionEnded) return;
		if (!iceConfig) {
			if (iceConfigError) setApptError(`Video consultation is not configured: ${iceConfigError}`);
			return;
		}
		if (!window.RTCPeerConnection || !navigator.mediaDevices?.getUserMedia) {
			setApptError("Your browser doesn't support video calls. Please use a recent version of Chrome, Edge, Firefox, or Safari.");
			return;
		}
		let mounted = true;
		completedRef.current = false;
		roomClosedRef.current = false;
		pendingRemoteCandidatesRef.current = [];
		ignoreOfferRef.current = false;
		settingRemoteAnswerPendingRef.current = false;
		pendingOfferIdRef.current = null;
		pendingOfferSentAtRef.current = 0;
		lastReceivedOfferIdRef.current = null;
		clearTimeout(offerAnswerTimeoutRef.current);
		offerAnswerTimeoutRef.current = null;
		clearTimeout(iceRestartTimerRef.current);
		clearTimeout(ignoreOfferResetTimerRef.current);
		clearTimeout(reconnectStallTimerRef.current);
		reconnectStallTimerRef.current = null;
		setReconnectStalled(false);
		let resolveLocalReady = () => {};
		const localReadyPromise = new Promise((resolve) => {
			resolveLocalReady = resolve;
		});
		const waitForLocalReady = async (where, offerId) => {
			let timer;
			const result = await Promise.race([localReadyPromise, new Promise((resolve) => {
				timer = window.setTimeout(() => resolve("timeout"), MEDIA_ACQUIRE_TIMEOUT_MS + 2e3);
			})]);
			window.clearTimeout(timer);
			if (result === "timeout");
			return result;
		};
		const receivedOfferIds = /* @__PURE__ */ new Set();
		let offerReceived = false;
		let mediaSettled = false;
		localReadyPromise.then(() => {
			mediaSettled = true;
		});
		if (pcRef.current && pcRef.current.signalingState !== "closed") {
			manualReconnectRef.current, pcRef.current.connectionState, pcRef.current.iceConnectionState, pcRef.current.signalingState, pcCreatedAtRef.current && Date.now() - pcCreatedAtRef.current;
			pcRef.current.close();
		}
		let pc;
		try {
			pc = new RTCPeerConnection(freshIceServersRef.current ? {
				...iceConfig,
				iceServers: freshIceServersRef.current
			} : iceConfig);
		} catch (err) {
			logger.error("RTCPeerConnection construction failed:", err);
			setApptError("Could not start the video call on this browser or device.");
			return;
		}
		pcRef.current = pc;
		pcCreatedAtRef.current = Date.now();
		manualReconnectRef.current;
		logger.info("WebRTC peer connection created", { iceServers: iceConfig.iceServers.map((server) => ({
			urls: server.urls,
			hasUsername: Boolean(server.username)
		})) });
		let remoteStream = new MediaStream();
		remoteStreamRef.current = remoteStream;
		if (mainVideoRef.current) mainVideoRef.current.srcObject = remoteStream;
		const isPolitePeer = isDoctor;
		restartBackoffRef.current.reset();
		const resetIgnoredOffer = () => {
			clearTimeout(ignoreOfferResetTimerRef.current);
			ignoreOfferResetTimerRef.current = null;
			ignoreOfferRef.current = false;
		};
		const markIgnoredOffer = () => {
			ignoreOfferRef.current = true;
			clearTimeout(ignoreOfferResetTimerRef.current);
			ignoreOfferResetTimerRef.current = window.setTimeout(() => {
				ignoreOfferRef.current = false;
				ignoreOfferResetTimerRef.current = null;
			}, ICE_RESTART_DELAY_MS * 2);
		};
		const flushPendingIceCandidates = async () => {
			if (!pc.remoteDescription) return;
			const pending = pendingRemoteCandidatesRef.current.splice(0);
			for (const candidate of pending) try {
				await pc.addIceCandidate(new RTCIceCandidate(candidate));
			} catch (err) {
				logger.warn("Queued ICE candidate rejected:", err.message);
			}
		};
		const computeOfferAnswerTimeout = () => {
			const measuredRtt = lastRttMsRef.current;
			return typeof measuredRtt === "number" && measuredRtt > 0 ? Math.min(Math.max(OFFER_ANSWER_TIMEOUT_MS, measuredRtt * 3 + 5e3), 3e4) : OFFER_ANSWER_TIMEOUT_MS;
		};
		const sendOffer = (offerId, onSent) => signalGate.send("video-offer", {
			appointmentId,
			offer: pc.localDescription,
			offerId
		}, {
			id: offerId,
			isCurrent: () => pcRef.current === pc && pc.signalingState === "have-local-offer" && pendingOfferIdRef.current === offerId,
			onSent
		});
		const createAndSendOffer = async ({ iceRestart = false } = {}) => {
			if (!mounted || pc.signalingState === "closed" || makingOfferRef.current) return false;
			if (!isReadyRef.current) return false;
			const blocker = offerBlocker({
				isDoctor,
				iceRestart,
				hasRemoteDescription: Boolean(pc.remoteDescription),
				mediaSettled,
				rebuildInProgress: pcRebuildInProgressRef.current,
				socketConnected: socket.connected,
				now: Date.now(),
				holdUntil: restartHoldUntilRef.current
			});
			if (blocker !== "send") {
				logger.info("Skipping offer:", blocker);
				return false;
			}
			if (pc.signalingState !== "stable") {
				const stuckMs = pendingOfferSentAtRef.current ? Date.now() - pendingOfferSentAtRef.current : 0;
				if (!(pc.signalingState === "have-local-offer" && stuckMs > computeOfferAnswerTimeout())) {
					logger.info("Skipping offer because signaling state is", pc.signalingState);
					return false;
				}
				try {
					logVideoEvent("stale_local_offer_rollback", {
						stuckMs,
						offerId: pendingOfferIdRef.current || null
					});
					await pc.setLocalDescription({ type: "rollback" });
					if (!mounted || pc.signalingState === "closed") return false;
					pendingOfferIdRef.current = null;
					pendingOfferSentAtRef.current = 0;
					clearTimeout(offerAnswerTimeoutRef.current);
					offerAnswerTimeoutRef.current = null;
				} catch (err) {
					logger.warn("Rollback of stale local offer failed:", err.message);
					return false;
				}
				if (pc.signalingState !== "stable") return false;
			}
			try {
				makingOfferRef.current = true;
				resetIgnoredOffer();
				const offer = await pc.createOffer({
					iceRestart,
					offerToReceiveAudio: true,
					offerToReceiveVideo: true
				});
				if (!mounted || pc.signalingState === "closed") return false;
				await pc.setLocalDescription(offer);
				const offerId = makeOfferId();
				pendingOfferIdRef.current = offerId;
				pendingOfferSentAtRef.current = 0;
				manualReconnectRef.current, extractDtlsFingerprint(pc.localDescription?.sdp);
				const armAnswerTimeout = () => {
					if (pendingOfferIdRef.current !== offerId) return;
					pendingOfferSentAtRef.current = Date.now();
					const measuredRtt = lastRttMsRef.current;
					const effectiveOfferAnswerTimeoutMs = computeOfferAnswerTimeout();
					clearTimeout(offerAnswerTimeoutRef.current);
					offerAnswerTimeoutRef.current = window.setTimeout(() => {
						offerAnswerTimeoutRef.current = null;
						if (!mounted || pc.signalingState === "closed") return;
						if (pendingOfferIdRef.current !== offerId) return;
						if (pc.signalingState !== "have-local-offer") {
							pendingOfferIdRef.current = null;
							return;
						}
						logVideoEvent("offer_answer_timeout_rollback", {
							offerId,
							signalingState: pc.signalingState,
							timeoutMs: effectiveOfferAnswerTimeoutMs,
							measuredRtt
						});
						logger.warn("No answer received for offer %s within %dms (rtt=%s) — rolling back to retry.", offerId, effectiveOfferAnswerTimeoutMs, measuredRtt ?? "unknown");
						pc.setLocalDescription({ type: "rollback" }).then(() => {
							pendingOfferIdRef.current = null;
							pendingOfferSentAtRef.current = 0;
							createAndSendOffer({ iceRestart: true });
						}).catch((err) => {
							pendingOfferIdRef.current = null;
							logger.error("Rollback after offer-answer timeout failed:", err);
						});
					}, effectiveOfferAnswerTimeoutMs);
				};
				sendOffer(offerId, armAnswerTimeout);
				if (iceRestart) logVideoEvent("ice_restart_offer_sent", { signalingState: pc.signalingState });
				return true;
			} catch (err) {
				logger.error(iceRestart ? "ICE restart offer failed:" : "Offer failed:", err);
				if (iceRestart) logVideoEvent("ice_restart_offer_failed", { message: err.message });
				return false;
			} finally {
				makingOfferRef.current = false;
			}
		};
		createAndSendOfferRef.current = createAndSendOffer;
		const startConnectionWatchdog = () => {
			clearTimeout(connectionFailTimerRef.current);
			connectionFailTimerRef.current = setTimeout(() => {
				if (!mounted || pc.signalingState === "closed") return;
				if (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") return;
				logger.warn("Connection establishment timed out; requesting ICE recovery.");
				scheduleIceRestart();
			}, CONNECTION_FAIL_TIMEOUT_MS);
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
				if (!mounted || pc.signalingState === "closed") return;
				if (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") return;
				reconnectStallCountRef.current += 1;
				setReconnectStalled(true);
			}, delayMs);
		};
		const requestPeerIceRestart = () => {
			if (!peerPresentRef.current) return;
			if (!canRequestPeerRestart({
				hasRemoteDescription: Boolean(pc.remoteDescription),
				signalingState: pc.signalingState,
				rebuildInProgress: pcRebuildInProgressRef.current
			})) return;
			if (!restartBackoffRef.current.tryAcquire()) return;
			sendRequest("ice-restart-request");
			logVideoEvent("ice_restart_requested_from_peer", {
				connectionState: pc.connectionState,
				iceConnectionState: pc.iceConnectionState
			});
		};
		const scheduleIceRestart = () => {
			if (!mounted || !peerPresentRef.current || iceRestartTimerRef.current) return;
			iceRestartTimerRef.current = setTimeout(async () => {
				iceRestartTimerRef.current = null;
				if (!mounted || !peerPresentRef.current || pc.signalingState === "closed") return;
				if (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") return;
				if (typeof navigator === "undefined" || navigator.onLine !== false) {
					const now = Date.now();
					if (iceRecoveryBudgetRefilled(now, lastIceRecoveryAtRef.current, ICE_RECOVERY_COOLDOWN_MS)) iceRecoveryAttemptsRef.current = 0;
					const ownRestart = doctorRestartsItself({
						enabled: DOCTOR_ICE_RESTART_ENABLED,
						isDoctor,
						peerCapabilities: peerCapabilitiesRef.current
					});
					if (ownRestart && doctorRestartDecision({
						now,
						lastPeerOfferAt: lastPeerOfferAtRef.current,
						lastOwnRestartAt: lastOwnRestartAtRef.current,
						signalingState: pc.signalingState,
						makingOffer: makingOfferRef.current
					}) === "wait" || isDoctor && !pc.remoteDescription) {} else if (iceRecoveryAttemptsRef.current >= ICE_MAX_RECOVERY_ATTEMPTS) {
						logVideoEvent("ice_recovery_exhausted", {
							connectionState: pc.connectionState,
							iceConnectionState: pc.iceConnectionState,
							attempts: iceRecoveryAttemptsRef.current
						});
						requestPeerIceRestart();
					} else {
						iceRecoveryAttemptsRef.current += 1;
						lastIceRecoveryAtRef.current = now;
						logVideoEvent("ice_recovery_attempt", {
							attempts: iceRecoveryAttemptsRef.current,
							connectionState: pc.connectionState,
							iceConnectionState: pc.iceConnectionState
						});
						if (ownRestart) {
							lastOwnRestartAtRef.current = now;
							await createAndSendOffer({ iceRestart: true });
						} else if (isDoctor) requestPeerIceRestart();
						else await createAndSendOffer({ iceRestart: true });
					}
				}
				scheduleIceRestart();
			}, ICE_RESTART_DELAY_MS);
		};
		kickIceRecoveryRef.current = () => {
			if (!mounted || !peerPresentRef.current || pc.signalingState === "closed") return;
			if (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") return;
			scheduleIceRestart();
		};
		(async () => {
			try {
				setDeviceCheck((prev) => ({
					...prev,
					status: "checking"
				}));
				const summary = await getDeviceCheckSummary();
				if (!mounted) return;
				setDeviceCheck({
					...summary,
					status: "checking"
				});
				logVideoEvent("device_check", summary);
				const mediaAttempt = getConsultationMediaStream();
				if (await mediaAcquireTimedOut(mediaAttempt)) {
					logger.warn("getUserMedia still pending after", MEDIA_ACQUIRE_TIMEOUT_MS, "ms — continuing without local media");
					logVideoEvent("media_acquire_timeout", { timeoutMs: MEDIA_ACQUIRE_TIMEOUT_MS });
					if (mounted) {
						setCamError(true);
						setCamErrorReason("Your camera or microphone is taking too long to respond. The call will connect without it — tap Retry, or check that no other app is using it.");
						setDeviceCheck((prev) => ({
							...prev,
							status: "failed"
						}));
						setIsReady(true);
						isReadyRef.current = true;
						if (socket.connected) joinRoom();
					}
					resolveLocalReady(true);
					mediaAttempt.then(async (lateStream) => {
						if (!mounted || pc.signalingState === "closed" || pc.getSenders().some((s) => s.track && s.track.readyState === "live")) {
							lateStream.getTracks().forEach((t) => t.stop());
							return;
						}
						await attachLocalMediaStream(lateStream, pc);
						verifyLocalPlaybackLiveness(lateStream, pc);
						setCamError(false);
						setCamErrorReason("");
						setDeviceCheck((prev) => ({
							...prev,
							status: "ready"
						}));
						logVideoEvent("media_late_attached", {
							audioTracks: lateStream.getAudioTracks().length,
							videoTracks: lateStream.getVideoTracks().length
						});
						window.setTimeout(() => {
							if (mounted && pc.signalingState !== "closed") createAndSendOffer({ iceRestart: false });
						}, 200);
					}).catch((err) => {
						logVideoEvent("media_permission_failed", {
							name: err?.name,
							message: err?.message
						});
						if (mounted) setCamErrorReason(mediaErrorMessage(err));
					});
					return;
				}
				const stream = await mediaAttempt;
				if (!mounted) {
					stream.getTracks().forEach((t) => t.stop());
					return;
				}
				await attachLocalMediaStream(stream, pc);
				verifyLocalPlaybackLiveness(stream, pc);
				if (mounted) {
					setIsReady(true);
					isReadyRef.current = true;
					setCamError(false);
					setCamErrorReason("");
					setDeviceCheck((prev) => ({
						...prev,
						status: "ready"
					}));
					logVideoEvent("media_ready", {
						audioTracks: stream.getAudioTracks().length,
						videoTracks: stream.getVideoTracks().length
					});
					if (socket.connected) joinRoom();
					if (!isDoctor && peerJoinedRef.current) window.setTimeout(() => {
						if (!mounted || pc.signalingState === "closed") return;
						if (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") return;
						createAndSendOffer({ iceRestart: inCallRef.current });
					}, 300);
				}
				resolveLocalReady(true);
			} catch (err) {
				logger.error("All media attempts failed:", err.name, err.message);
				logVideoEvent("media_permission_failed", {
					name: err.name,
					message: err.message
				});
				if (mounted) {
					setCamError(true);
					setCamErrorReason(mediaErrorMessage(err));
					setDeviceCheck((prev) => ({
						...prev,
						status: "failed"
					}));
					setIsReady(true);
					isReadyRef.current = true;
					if (!isDoctor) ensureRecvOnlyTransceivers(pc);
					if (socket.connected) joinRoom();
					window.setTimeout(() => {
						if (!mounted) return;
						sendRequest("camera-state", { isCamOff: true });
					}, 500);
					if (!isDoctor && peerJoinedRef.current) window.setTimeout(() => {
						if (!mounted || pc.signalingState === "closed") return;
						if (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") return;
						createAndSendOffer({ iceRestart: inCallRef.current });
					}, 300);
				}
				resolveLocalReady(false);
			}
		})();
		pc.ontrack = (event) => {
			const incomingTracks = event.streams?.length ? event.streams.flatMap((stream) => stream.getTracks()) : [event.track].filter(Boolean);
			let trackWasReplaced = false;
			incomingTracks.forEach((track) => {
				const staleTracksOfKind = remoteStream.getTracks().filter((existing) => existing.kind === track.kind && existing.id !== track.id);
				if (staleTracksOfKind.length > 0) trackWasReplaced = true;
				staleTracksOfKind.forEach((stale) => remoteStream.removeTrack(stale));
				if (!remoteStream.getTrackById(track.id)) {
					remoteStream.addTrack(track);
					trackWasReplaced = true;
				}
				track.onmute = () => {
					logVideoEvent("remote_track_muted", {
						kind: track.kind,
						id: track.id
					});
				};
				track.onunmute = () => {
					logVideoEvent("remote_track_unmuted", {
						kind: track.kind,
						id: track.id
					});
					if (!mounted) return;
					remoteStream = new MediaStream(remoteStream.getTracks());
					remoteStreamRef.current = remoteStream;
					assignStreams(isSwappedRef.current);
					playAssignedVideos();
				};
			});
			if (trackWasReplaced) {
				remoteStream = new MediaStream(remoteStream.getTracks());
				remoteStreamRef.current = remoteStream;
			}
			incomingTracks.map((track) => ({
				kind: track.kind,
				id: track.id,
				readyState: track.readyState,
				muted: track.muted,
				enabled: track.enabled
			})), event.streams?.length, isSwappedRef.current;
			if (mounted) {
				logVideoEvent("remote_track_received", {
					tracks: incomingTracks.map((track) => ({
						id: track.id,
						kind: track.kind,
						enabled: track.enabled,
						muted: track.muted,
						readyState: track.readyState
					})),
					streamCount: event.streams?.length || 0
				});
				assignStreams(isSwappedRef.current);
				playAssignedVideos();
				setIsRemoteConnected(true);
				setPeerLeft(false);
			}
		};
		pc.onicecandidate = (e) => {
			if (e.candidate) {
				logVideoEvent("ice_candidate_gathered", describeIceCandidate(e.candidate.candidate));
				const { candidate } = e;
				signalGate.send("ice-candidate", {
					appointmentId,
					candidate
				}, { isCurrent: () => pcRef.current === pc && candidateIsCurrent(candidate, pc.localDescription?.sdp) });
			} else logVideoEvent("ice_gathering_complete", {});
		};
		const markPeerConnectionHealthy = () => {
			if (!callConnectedReportedRef.current && socket.connected) {
				callConnectedReportedRef.current = true;
				signalGate.send("call-connected", { appointmentId });
			}
			pc.connectionState, pc.iceConnectionState, remoteRebindPendingRef.current, hasConnectedOnceRef.current;
			clearTimeout(iceRestartTimerRef.current);
			clearTimeout(connectionFailTimerRef.current);
			iceRestartTimerRef.current = null;
			restartBackoffRef.current.reset();
			iceRecoveryAttemptsRef.current = 0;
			pendingOfferSentAtRef.current = 0;
			peerPresentRef.current = true;
			clearReconnectStallWatch();
			window.clearTimeout(orphanedAnswerCheckTimerRef.current);
			orphanedAnswerCheckTimerRef.current = null;
			if (peerRebuildWaitRef.current?.cancelOn === "healthy") cancelPeerRebuildWait("pc_healthy");
			clearWaitingForOldPeer();
			releaseManualReconnectGuard();
			hasConnectedOnceRef.current = true;
			setConnectionState("connected");
			setIsRemoteConnected(true);
			if (!inCallRef.current) {
				setInCall(true);
				inCallRef.current = true;
			}
			startStatsCollection(pc);
			if (remoteRebindPendingRef.current) {
				remoteRebindPendingRef.current = false;
				remoteStream = new MediaStream(remoteStream.getTracks());
				remoteStreamRef.current = remoteStream;
				assignStreams(isSwappedRef.current);
				playAssignedVideos();
			}
			resumeScreenShareRef.current();
		};
		const resyncConnectionStateFromPeerConnection = () => {
			if (!mounted || pc.signalingState === "closed") return;
			if (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") markPeerConnectionHealthy();
		};
		networkRecoveryRef.current = () => {
			if (networkRecoveryInProgressRef.current) return;
			if (!mounted || manualReconnectRef.current) return;
			const currentPc = pc;
			if (!currentPc || currentPc.signalingState === "closed" || !hasConnectedOnceRef.current) return;
			remoteRebindPendingRef.current = true;
			networkRecoveryInProgressRef.current = true;
			window.setTimeout(() => {
				networkRecoveryInProgressRef.current = false;
				if (!mounted || pcRef.current !== currentPc || currentPc.signalingState === "closed") return;
				if (!(currentPc.connectionState === "connected" || currentPc.iceConnectionState === "connected" || currentPc.iceConnectionState === "completed")) return;
				if (!remoteRebindPendingRef.current) return;
				markPeerConnectionHealthy();
			}, ICE_RESTART_DELAY_MS);
		};
		pc.onsignalingstatechange = () => {
			if (!mounted || pc.signalingState !== "stable" || parkedRestartPcRef.current !== pc) return;
			parkedRestartPcRef.current = null;
			handleIceRestartRequest();
		};
		remoteVideoRestartRef.current = () => {
			if (mounted && pc.signalingState !== "closed") createAndSendOffer({ iceRestart: true });
		};
		pc.onconnectionstatechange = () => {
			const s = pc.connectionState;
			retryDebugPrevConnStateRef.current;
			retryDebugPrevConnStateRef.current = s;
			if (!mounted) return;
			if (s === "connected") markPeerConnectionHealthy();
			else if (s === "connecting") {
				setConnectionState("connecting");
				startConnectionWatchdog();
			} else if (s === "disconnected" || s === "failed") {
				logVideoEvent("peer_connection_unhealthy", {
					state: s,
					iceConnectionState: pc.iceConnectionState
				});
				setConnectionState("disconnected");
				setIsRemoteConnected(false);
				if (hasConnectedOnceRef.current) remoteRebindPendingRef.current = true;
				scheduleIceRestart();
				if (hasConnectedOnceRef.current) startReconnectStallWatch(12e3);
			}
		};
		pc.oniceconnectionstatechange = () => {
			const s = pc.iceConnectionState;
			retryDebugPrevIceStateRef.current;
			retryDebugPrevIceStateRef.current = s;
			if (!mounted) return;
			if (s === "connected" || s === "completed") markPeerConnectionHealthy();
			else if (s === "checking") {
				if (!inCallRef.current) setConnectionState("connecting");
				startConnectionWatchdog();
			} else if (s === "failed") {
				logger.warn("ICE connection failed - connection may not work properly");
				logVideoEvent("ice_connection_failed", {
					state: s,
					connectionState: pc.connectionState
				});
				setConnectionState("disconnected");
				setIsRemoteConnected(false);
				if (hasConnectedOnceRef.current) remoteRebindPendingRef.current = true;
				scheduleIceRestart();
				if (hasConnectedOnceRef.current) startReconnectStallWatch(12e3);
			} else if (s === "disconnected") {
				logger.warn("ICE connection disconnected");
				logVideoEvent("ice_connection_disconnected", {
					state: s,
					connectionState: pc.connectionState
				});
				setConnectionState("connecting");
				if (hasConnectedOnceRef.current) remoteRebindPendingRef.current = true;
				scheduleIceRestart();
				if (hasConnectedOnceRef.current) startReconnectStallWatch(12e3);
			}
		};
		const handleOffer = async ({ offer, offerId: incomingOfferId }) => {
			if (!offer || !mounted) return;
			offerReceived = true;
			if (incomingOfferId) {
				if (receivedOfferIds.has(incomingOfferId)) return;
				receivedOfferIds.add(incomingOfferId);
			}
			lastPeerOfferAtRef.current = Date.now();
			peerPresentRef.current = true;
			try {
				setConnectionState("connecting");
				await waitForLocalReady("handleOffer:before_apply", incomingOfferId);
				if (!mounted || pc.signalingState === "closed") return;
				const offerCollision = !(!makingOfferRef.current && (pc.signalingState === "stable" || settingRemoteAnswerPendingRef.current));
				const incomingFingerprint = extractDtlsFingerprint(offer?.sdp);
				const previousFingerprint = lastRemoteFingerprintRef.current;
				const peerFingerprintChanged = incomingFingerprint != null && previousFingerprint != null && incomingFingerprint !== previousFingerprint;
				const shouldIgnoreOffer = !isPolitePeer && offerCollision && !peerFingerprintChanged;
				const retryDebugRole = isDoctor ? "doctor" : "patient";
				pcCreatedAtRef.current && Date.now() - pcCreatedAtRef.current;
				pc.signalingState, pc.connectionState, pc.iceConnectionState, makingOfferRef.current, settingRemoteAnswerPendingRef.current;
				if (peerFingerprintChanged) {
					await requestPcRebuild("fingerprint_changed", { offerToReplay: {
						offer,
						offerId: incomingOfferId
					} });
					return;
				}
				if (shouldIgnoreOffer) markIgnoredOffer();
				else resetIgnoredOffer();
				if (shouldIgnoreOffer) {
					logger.info("Ignoring colliding offer from peer.");
					return;
				}
				if (offerCollision && pc.signalingState === "have-local-offer") {
					logger.info("Rolling back local offer to accept peer offer.");
					await pc.setLocalDescription({ type: "rollback" });
					pendingOfferIdRef.current = null;
					pendingOfferSentAtRef.current = 0;
					clearTimeout(offerAnswerTimeoutRef.current);
					offerAnswerTimeoutRef.current = null;
				} else if (offerCollision) {
					logger.info("Ignoring offer while negotiation is already in progress.");
					pc.signalingState;
					return;
				}
				try {
					await pc.setRemoteDescription(new RTCSessionDescription(offer));
				} catch (err) {
					const looksLikeStalePcRenegotiation = err?.name === "InvalidAccessError" || /m-line/i.test(err?.message || "");
					err?.name, err?.message, err?.stack;
					if (looksLikeStalePcRenegotiation) {
						await requestPcRebuild("sdp_error", { offerToReplay: {
							offer,
							offerId: incomingOfferId
						} });
						return;
					}
					throw err;
				}
				if (incomingFingerprint) lastRemoteFingerprintRef.current = incomingFingerprint;
				lastReceivedOfferIdRef.current = incomingOfferId || null;
				resetIgnoredOffer();
				await flushPendingIceCandidates();
				const localReady = await waitForLocalReady("handleOffer:before_answer", incomingOfferId);
				if (!mounted) return;
				if (localReady === false) {
					setCamError(true);
					setCamErrorReason("Allow camera or microphone access, then retry to join the consultation.");
					try {
						pc.getTransceivers().forEach((t) => {
							if (!t.sender?.track && t.direction !== "recvonly" && t.direction !== "inactive") t.direction = "recvonly";
						});
					} catch (err) {
						logger.warn("Could not adjust transceiver direction for a recvonly answer:", err?.message || err);
					}
				}
				await ensureLocalTracksSentInAnswer(pc, localStreamRef.current, (label, data) => /* @__PURE__ */ retryDebugLog(retryDebugRole, appointmentId, label, data));
				if (!mounted || pc.signalingState === "closed") return;
				let answer;
				try {
					answer = await pc.createAnswer();
				} catch (err) {
					err?.name, err?.message, err?.stack;
					throw err;
				}
				logLocalAnswerDirections(retryDebugRole, appointmentId, answer?.sdp, localStreamRef.current, "handleOffer");
				try {
					await pc.setLocalDescription(answer);
				} catch (err) {
					err?.name, err?.message, err?.stack;
					throw err;
				}
				signalGate.send("video-answer", {
					appointmentId,
					answer: pc.localDescription,
					offerId: incomingOfferId
				}, { isCurrent: () => pcRef.current === pc && pc.signalingState === "stable" && lastReceivedOfferIdRef.current === incomingOfferId });
				if (!inCallRef.current) {
					setInCall(true);
					inCallRef.current = true;
				}
			} catch (err) {
				logger.error("Offer error:", err);
				err?.name, err?.message, err?.stack;
			}
		};
		const scheduleOrphanedAnswerRecheck = (reason) => {
			window.clearTimeout(orphanedAnswerCheckTimerRef.current);
			orphanedAnswerCheckTimerRef.current = window.setTimeout(() => {
				orphanedAnswerCheckTimerRef.current = null;
				if (!mounted || pcRef.current !== pc || pc.signalingState === "closed") return;
				const isHealthy = pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed";
				pc.connectionState, pc.iceConnectionState;
				if (!isHealthy) requestPcRebuild(`orphaned_answer:${reason}`, {
					handshakeFirst: true,
					waitCancelOn: "healthy"
				});
			}, ORPHANED_ANSWER_RECHECK_MS);
		};
		const handleAnswer = async ({ answer, offerId: receivedOfferId }) => {
			if (!answer || !mounted) return;
			pendingOfferIdRef.current, pc.signalingState, manualReconnectRef.current;
			try {
				if (pc.signalingState !== "have-local-offer") {
					logger.info("Ignoring stale answer while signaling state is", pc.signalingState);
					pc.signalingState;
					scheduleOrphanedAnswerRecheck("wrong_signaling_state");
					return;
				}
				const expectedOfferId = pendingOfferIdRef.current;
				if (!expectedOfferId || receivedOfferId !== expectedOfferId) {
					logVideoEvent("answer_rejected_stale", {
						expectedOfferId: expectedOfferId || null,
						receivedOfferId: receivedOfferId || null,
						signalingState: pc.signalingState,
						timestamp: (/* @__PURE__ */ new Date()).toISOString()
					});
					logger.warn("Rejecting answer: offerId mismatch (expected %s, got %s) — not applying to current RTCPeerConnection state.", expectedOfferId || "none", receivedOfferId || "none");
					scheduleOrphanedAnswerRecheck("offerid_mismatch");
					return;
				}
				const answerFingerprint = extractDtlsFingerprint(answer?.sdp);
				const knownRemoteFingerprint = lastRemoteFingerprintRef.current;
				if (answerFingerprint != null && knownRemoteFingerprint != null && answerFingerprint !== knownRemoteFingerprint) {
					await requestPcRebuild("answer_fingerprint_changed");
					return;
				}
				settingRemoteAnswerPendingRef.current = true;
				peerPresentRef.current = true;
				await pc.setRemoteDescription(new RTCSessionDescription(answer));
				if (answerFingerprint) lastRemoteFingerprintRef.current = answerFingerprint;
				pendingOfferIdRef.current = null;
				pendingOfferSentAtRef.current = 0;
				clearTimeout(offerAnswerTimeoutRef.current);
				offerAnswerTimeoutRef.current = null;
				logVideoEvent("answer_accepted", {
					offerId: receivedOfferId,
					signalingState: pc.signalingState,
					timestamp: (/* @__PURE__ */ new Date()).toISOString()
				});
				resetIgnoredOffer();
				await flushPendingIceCandidates();
				if (!inCallRef.current) {
					setInCall(true);
					inCallRef.current = true;
				}
			} catch (err) {
				logger.error("Answer error:", err);
				err?.name, err?.message, err?.stack;
			} finally {
				settingRemoteAnswerPendingRef.current = false;
			}
		};
		const handleIce = async ({ candidate }) => {
			if (!candidate || !mounted) return;
			logVideoEvent("ice_candidate_received", describeIceCandidate(candidate.candidate));
			if (!pc.remoteDescription) {
				if (ignoreOfferRef.current) {
					logger.info("Dropping ICE candidate for ignored colliding offer.");
					return;
				}
				pendingRemoteCandidatesRef.current.push(candidate);
				return;
			}
			try {
				await pc.addIceCandidate(new RTCIceCandidate(candidate));
			} catch (err) {
				if (ignoreOfferRef.current) {
					logger.info("Ignoring ICE candidate rejected after offer collision:", err.message);
					return;
				}
				logger.warn("ICE candidate rejected:", err.message);
			}
		};
		const handleIceRestartRequest = async () => {
			if (!mounted || !isReadyRef.current || !peerPresentRef.current) return;
			const action = restartRequestAction({
				hasRemoteDescription: Boolean(pc.remoteDescription),
				signalingState: pc.signalingState,
				rebuildInProgress: pcRebuildInProgressRef.current
			});
			if (action !== "process") {
				parkedRestartPcRef.current = action === "park" ? pc : null;
				logger.info("ICE restart request:", action);
				return;
			}
			if (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") return;
			const ownRestart = doctorRestartsItself({
				enabled: DOCTOR_ICE_RESTART_ENABLED,
				isDoctor,
				peerCapabilities: peerCapabilitiesRef.current
			});
			if (ownRestart && Date.now() - lastOwnRestartAtRef.current < 7e3) return;
			if (ownRestart) lastOwnRestartAtRef.current = Date.now();
			logger.info("Peer requested ICE restart.");
			logVideoEvent("ice_restart_request_received", {
				connectionState: pc.connectionState,
				iceConnectionState: pc.iceConnectionState,
				role: isDoctor ? "doctor" : "user"
			});
			await createAndSendOffer({ iceRestart: true });
		};
		const askPatientForSession = () => {
			const event = peerCapabilitiesRef.current?.peerRebuild ? "request-peer-rebuild" : "ice-restart-request";
			sendRequest(event);
			return event;
		};
		let noSessionSince = null;
		let firstOfferTries = 0;
		const firstOfferTimer = window.setInterval(() => {
			if (!(mounted && !completedRef.current && pc.signalingState !== "closed" && !pc.remoteDescription && peerPresentRef.current && isReadyRef.current && mediaSettled && socket.connected)) {
				noSessionSince = null;
				return;
			}
			const now = Date.now();
			if (noSessionSince === null) noSessionSince = now;
			if (now - noSessionSince < firstOfferDelay(firstOfferTries)) return;
			noSessionSince = now;
			firstOfferTries += 1;
			logVideoEvent("first_offer_overdue", {
				attempts: firstOfferTries,
				signalingState: pc.signalingState
			});
			if (isDoctor) askPatientForSession();
			else createAndSendOffer({ iceRestart: false });
		}, 1e3);
		let rejoinTimer = null;
		const handleNotInRoom = (event) => {
			if (!GATED_EVENTS.includes(event) && event !== "call-stats" && event !== "call-event") return;
			if (rejoinTimer || completedRef.current || roomClosedRef.current || !signalGate.isOpen()) return;
			const delay = rejoinBudget.next();
			if (delay === null) {
				logVideoEvent("signaling_rejoin_exhausted", { event });
				return;
			}
			signalGate.close();
			signalGate.requeueSince(Date.now() - RESEND_WINDOW_MS);
			logVideoEvent("signaling_not_in_room_rejoining", {
				event,
				delayMs: delay
			});
			rejoinTimer = window.setTimeout(() => {
				rejoinTimer = null;
				if (!mounted || completedRef.current || roomClosedRef.current || !socket.connected) return;
				joinedSocketIdRef.current = "";
				emitOnlineAndJoinRoom();
			}, delay);
		};
		let rateLimitedTimer = null;
		let rateLimitedTries = 0;
		const handleSignalingError = ({ event, code } = {}) => {
			if (!mounted) return;
			if (code === "not_in_room") {
				handleNotInRoom(event);
				return;
			}
			if (code !== "rate_limited" || rateLimitedTimer) return;
			if (event !== "request-peer-rebuild" && event !== "video-offer") return;
			const delay = RATE_LIMITED_RETRY_DELAYS_MS[rateLimitedTries];
			if (!delay) return;
			rateLimitedTries += 1;
			const refusedAt = Date.now();
			rateLimitedTimer = window.setTimeout(() => {
				rateLimitedTimer = null;
				if (!mounted || pc.signalingState === "closed" || !socket.connected) return;
				if (event === "video-offer") {
					if (pc.signalingState !== "have-local-offer" || !pendingOfferIdRef.current) return;
					sendOffer(pendingOfferIdRef.current);
				} else if (lastPeerOfferAtRef.current < refusedAt) sendRequest("request-peer-rebuild");
				logVideoEvent("rate_limited_event_resent", {
					event,
					attempts: rateLimitedTries
				});
			}, delay);
		};
		let deferredPeerRequestTimer = null;
		const deferPeerRebuild = (delayMs) => {
			if (deferredPeerRequestTimer) return;
			deferredPeerRequestTimer = window.setTimeout(() => {
				deferredPeerRequestTimer = null;
				if (!mounted || pcRef.current !== pc || isPcConnected(pc)) return;
				requestPcRebuild("peer_requested");
			}, delayMs);
		};
		const handlePeerRebuildRequest = () => {
			if (!mounted || completedRef.current) return;
			const pcAgeMs = pcCreatedAtRef.current ? Date.now() - pcCreatedAtRef.current : Infinity;
			const cooldownActive = Date.now() < mediaStallCooldownUntilRef.current;
			pc.connectionState, pc.iceConnectionState;
			if (!pc.remoteDescription) {
				if (pc.signalingState === "have-local-offer" && pendingOfferIdRef.current) sendOffer(pendingOfferIdRef.current);
				else createAndSendOffer({ iceRestart: false });
				return;
			}
			if (pcAgeMs < REBUILD_GRACE_MS) {
				deferPeerRebuild(REBUILD_GRACE_MS - pcAgeMs + 500);
				return;
			}
			if (cooldownActive) {
				deferPeerRebuild(3e3);
				return;
			}
			requestPcRebuild("peer_requested");
		};
		const handleCameraState = ({ isCamOff } = {}) => {
			if (!mounted) return;
			remoteCamOffRef.current = Boolean(isCamOff);
		};
		const handlePeerSocketDown = () => {
			if (!mounted || !peerPresentRef.current) return;
			waitingForOldPeerRef.current = true;
			setWaitingForOldPeer(true);
			if (!KEEP_LIVE_CALL_ENABLED || !isPcConnected(pc)) setReconnectStalled(true);
		};
		const handlePeerSocketUp = () => {
			if (!mounted) return;
			clearWaitingForOldPeer();
		};
		const scheduleStaleRebuild = (stalePc) => {
			if (staleResumeTimerRef.current) return;
			staleResumeTimerRef.current = window.setTimeout(() => {
				staleResumeTimerRef.current = null;
				if (!mounted || pcRef.current !== stalePc || !peerPresentRef.current) return;
				if (restartRecovered(stalePc)) return;
				if (!socket.connected) {
					scheduleStaleRebuild(stalePc);
					return;
				}
				logVideoEvent("peer_rejoined_pc_rebuild", { reason: "stale_resumed" });
				requestPcRebuild("stale_resumed", { countsTowardLimit: true });
			}, RESTART_BEFORE_REBUILD_MS);
		};
		const stopHoldingCall = () => {
			window.clearInterval(heldCallTimerRef.current);
			heldCallTimerRef.current = null;
		};
		const holdCall = () => {
			if (heldCallTimerRef.current) return;
			const heldPc = pc;
			const watch = createHeldCallWatch(Date.now());
			logVideoEvent("call_held_signaling_gone", {});
			heldCallTimerRef.current = window.setInterval(async () => {
				const bytes = await sampleInboundBytes(heldPc);
				if (!mounted || !heldCallTimerRef.current) return;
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
		const handlePeerJoined = (payload = {}) => {
			restartBackoffRef.current.reset();
			flushCallEvents();
			if (heldCallTimerRef.current) {
				stopHoldingCall();
				clearWaitingForOldPeer();
			}
			joinDenyAttemptRef.current = 0;
			setJoinRetryPhase(null);
			const { resumedCall, peerCapabilities } = payload || {};
			if (peerCapabilities !== void 0) peerCapabilitiesRef.current = peerCapabilities && typeof peerCapabilities === "object" ? {
				peerRebuild: peerCapabilities.peerRebuild === true,
				iceRestart: peerCapabilities.iceRestart === true
			} : null;
			else if (peerCapabilitiesRef.current === null) peerCapabilitiesRef.current = { peerRebuild: false };
			peerCapabilitiesRef.current;
			if (mounted && !completedRef.current) {
				peerJoinedRef.current = true;
				peerPresentRef.current = true;
				setPeerJoined(true);
				setPeerLeft(false);
				const existingPc = pcRef.current;
				const pcHealthy = !!existingPc && (existingPc.connectionState === "connected" || existingPc.iceConnectionState === "connected" || existingPc.iceConnectionState === "completed");
				const pcAgeMs = pcCreatedAtRef.current ? Date.now() - pcCreatedAtRef.current : Infinity;
				const staleResumed = Boolean(resumedCall && !pcHealthy && pcAgeMs > REBUILD_GRACE_MS);
				const pcNeedsRebuild = !existingPc || existingPc.signalingState === "closed" || existingPc.connectionState === "failed" || staleResumed && !KEEP_LIVE_CALL_ENABLED;
				existingPc?.connectionState, existingPc?.iceConnectionState, existingPc?.signalingState, pcRebuildInProgressRef.current;
				if (pcNeedsRebuild) {
					const rebuildReason = !existingPc ? "missing" : existingPc.connectionState === "failed" ? "failed" : existingPc.signalingState === "closed" ? "closed" : "stale_resumed";
					logVideoEvent("peer_rejoined_pc_rebuild", {
						reason: rebuildReason,
						resumedCall: Boolean(resumedCall)
					});
					requestPcRebuild(rebuildReason, { countsTowardLimit: Boolean(existingPc) });
					if (pcRebuildInProgressRef.current) return;
				}
				const currentlyConnected = !!existingPc && (existingPc.connectionState === "connected" || existingPc.iceConnectionState === "connected" || existingPc.iceConnectionState === "completed");
				if (!isDoctor && resumedCall && !pcHealthy && existingPc?.remoteDescription) {
					restartHoldUntilRef.current = Date.now() + REJOIN_RESTART_HOLD_MS;
					scheduleIceRestart();
				}
				if (existingPc && askedPatientRebuildForRef.current !== existingPc && doctorNeedsPatientRebuild({
					isDoctor,
					resumedCall,
					hasRemoteDescription: Boolean(existingPc.remoteDescription),
					signalingState: existingPc.signalingState,
					offerReceived
				})) {
					askedPatientRebuildForRef.current = existingPc;
					logVideoEvent("rejoin_new_session_requested", { event: askPatientForSession() });
				}
				if (staleResumed && !pcNeedsRebuild) {
					scheduleIceRestart();
					scheduleStaleRebuild(existingPc);
				}
				if (isReadyRef.current && !currentlyConnected) startConnectionWatchdog();
				if (isReadyRef.current && !currentlyConnected) startReconnectStallWatch(resumedCall || inCallRef.current ? 8e3 : 2e4);
				if (!isDoctor && isReadyRef.current) window.setTimeout(() => {
					if (!mounted || pc.signalingState === "closed") return;
					if (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") return;
					createAndSendOffer({ iceRestart: inCallRef.current });
				}, 300);
				if (isDoctor && resumedCall && isReadyRef.current) window.setTimeout(() => {
					if (!mounted || pc.signalingState === "closed") return;
					if (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") return;
					requestPeerIceRestart();
				}, 500);
			}
		};
		const handleParticipantLeft = (payload) => {
			if (!mounted) return;
			if (shouldHoldCall({
				enabled: KEEP_LIVE_CALL_ENABLED,
				reason: payload?.reason,
				connected: isPcConnected(pc)
			})) {
				holdCall();
				return;
			}
			stopHoldingCall();
			window.clearTimeout(staleResumeTimerRef.current);
			staleResumeTimerRef.current = null;
			peerJoinedRef.current = false;
			peerPresentRef.current = false;
			setIsRemoteConnected(false);
			setConnectionState("disconnected");
			setPeerJoined(false);
			setPeerLeft(true);
			clearReconnectStallWatch();
			clearTimeout(iceRestartTimerRef.current);
			iceRestartTimerRef.current = null;
			clearTimeout(connectionFailTimerRef.current);
			connectionFailTimerRef.current = null;
			clearTimeout(offerAnswerTimeoutRef.current);
			offerAnswerTimeoutRef.current = null;
			clearTimeout(ignoreOfferResetTimerRef.current);
			ignoreOfferResetTimerRef.current = null;
			pendingOfferIdRef.current = null;
			pendingOfferSentAtRef.current = 0;
			lastReceivedOfferIdRef.current = null;
			pendingRemoteCandidatesRef.current = [];
			makingOfferRef.current = false;
			ignoreOfferRef.current = false;
			settingRemoteAnswerPendingRef.current = false;
			restartBackoffRef.current.reset();
			iceRecoveryAttemptsRef.current = 0;
			stopStatsCollection();
			lastRemoteFingerprintRef.current = null;
			pendingRemoteOfferRef.current = null;
			remoteCamOffRef.current = false;
			peerCapabilitiesRef.current = null;
			clearWaitingForOldPeer();
			window.clearTimeout(orphanedAnswerCheckTimerRef.current);
			orphanedAnswerCheckTimerRef.current = null;
			cancelPeerRebuildWait("participant_left");
			const deadPc = pcRef.current;
			if (deadPc) {
				deadPc.ontrack = null;
				deadPc.onicecandidate = null;
				deadPc.onnegotiationneeded = null;
				deadPc.onconnectionstatechange = null;
				deadPc.oniceconnectionstatechange = null;
				try {
					deadPc.close();
				} catch {}
				pcRef.current = null;
			}
			const rs = remoteStreamRef.current;
			if (rs) rs.getTracks().forEach((track) => {
				try {
					track.stop();
				} catch {}
				rs.removeTrack(track);
			});
			assignStreams(isSwappedRef.current);
		};
		const handleChatMessage = (msg) => {
			if (mounted) {
				setMessages((prev) => [...prev, {
					...msg,
					_localKey: makeMessageKey()
				}]);
				if (!chatOpenRef.current) setUnreadCount((c) => c + 1);
			}
		};
		const handleChatHistory = (payload) => {
			confirmJoin(socket.id, signalGate.epochNow());
			flushCallEvents();
			joinDenyAttemptRef.current = 0;
			setJoinRetryPhase(null);
			if (mounted && payload?.appointmentId === appointmentId) setMessages((Array.isArray(payload.messages) ? payload.messages : []).map((msg) => ({
				...msg,
				_localKey: makeMessageKey()
			})));
		};
		const handleApptUpdated = ({ status }) => {
			if (!mounted) return;
			if (["complete", "completed"].includes(status) && !isDoctor) {
				setShowCompletedOverlay(true);
				setTimeout(() => navigate("/user/dashboard", { replace: true }), 4e3);
				return;
			}
			if (status === "cancelled" && !isDoctor) {
				performCleanup();
				setSessionEnded(true);
				setApptError("This appointment was cancelled by an administrator.");
				return;
			}
			if ([
				"complete",
				"completed",
				"cancelled"
			].includes(status) && isDoctor && !completingRef.current) setApptClosedByOther(status === "cancelled" ? "This appointment was cancelled by an administrator." : "This appointment was marked complete by an administrator.");
		};
		const handleNewPrescription = ({ diagnosis }) => {
			if (!mounted || isDoctor) return;
			setPrescriptionNotif({ diagnosis });
			setTimeout(() => setPrescriptionNotif(null), 1e4);
		};
		const handleRoomDenied = ({ msg, reason } = {}) => {
			if (!mounted) return;
			if (!isTerminalDenyReason(reason)) {
				logVideoEvent("room_join_denied_retrying", {
					reason: reason || "unknown",
					attempt: joinDenyAttemptRef.current
				});
				const delay = nextJoinRetryDelay(joinDenyAttemptRef.current);
				if (delay === null) {
					setJoinRetryPhase("failed");
					return;
				}
				joinDenyAttemptRef.current += 1;
				setJoinRetryPhase("retrying");
				window.clearTimeout(joinRetryTimerRef.current);
				joinRetryTimerRef.current = window.setTimeout(() => {
					if (!mounted) return;
					retryJoin({ refreshAuth: reason === "unauthenticated" });
				}, delay);
				return;
			}
			performCleanup();
			setSessionEnded(true);
			setApptError(msg || "Access to this call room was denied.");
		};
		const handleDuplicateSession = ({ msg } = {}) => {
			if (!mounted) return;
			performCleanup();
			setSessionEnded(true);
			setApptError(msg || "Another consultation session was started elsewhere.");
		};
		const handleAccessRevoked = ({ msg, reason } = {}) => {
			if (!mounted) return;
			roomClosedRef.current = true;
			if (reason === "completed" || reason === "cancelled") return;
			performCleanup();
			setSessionEnded(true);
			setApptError(msg || "You no longer have access to this appointment.");
		};
		socket.on("video-offer", handleOffer);
		socket.on("video-answer", handleAnswer);
		socket.on("ice-candidate", handleIce);
		socket.on("ice-restart-request", handleIceRestartRequest);
		socket.on("peer-joined", handlePeerJoined);
		socket.on("participant-left", handleParticipantLeft);
		socket.on("peer-socket-down", handlePeerSocketDown);
		socket.on("peer-socket-up", handlePeerSocketUp);
		socket.on("appointment-message", handleChatMessage);
		socket.on("appointment-chat-history", handleChatHistory);
		socket.on("appointment-updated", handleApptUpdated);
		socket.on("new-prescription", handleNewPrescription);
		socket.on("room-access-denied", handleRoomDenied);
		socket.on("duplicate-session", handleDuplicateSession);
		socket.on("appointment-access-revoked", handleAccessRevoked);
		socket.on("request-peer-rebuild", handlePeerRebuildRequest);
		socket.on("signaling-error", handleSignalingError);
		socket.on("camera-state", handleCameraState);
		const joinRoom = () => {
			setSignalingLost(false);
			emitOnlineAndJoinRoom();
			flushTelemetryQueue();
			resyncConnectionStateFromPeerConnection();
		};
		const handleSocketDisconnect = () => {
			joinedSocketIdRef.current = "";
			roomJoinAcceptedRef.current = false;
			if (!mounted) return;
			logVideoEvent("socket_disconnected_during_call", { inCall: inCallRef.current });
			setSignalingLost(true);
			if (!(pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed")) {
				setConnectionState("disconnected");
				setIsRemoteConnected(false);
			}
		};
		const handleSocketReconnect = () => {
			if (!mounted) return;
			restartBackoffRef.current.reset();
			logVideoEvent("socket_reconnected_during_call", {
				inCall: inCallRef.current,
				role: isDoctor ? "doctor" : "user"
			});
			if (isDoctor) {
				window.setTimeout(() => {
					if (!mounted || !peerPresentRef.current || !socket.connected || pc.signalingState === "closed") return;
					if (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") return;
					requestPeerIceRestart();
				}, 500);
				return;
			}
			if (!isDoctor && isReadyRef.current) {
				if (pc.remoteDescription) {
					restartHoldUntilRef.current = Date.now() + REJOIN_RESTART_HOLD_MS;
					scheduleIceRestart();
				}
				window.setTimeout(() => {
					if (!mounted || !peerPresentRef.current || !socket.connected || pc.signalingState === "closed") return;
					if (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed") return;
					createAndSendOffer({ iceRestart: inCallRef.current });
				}, 500);
			}
		};
		const sampleInboundBytes = async (pcInstance) => {
			try {
				const stats = await pcInstance.getStats();
				for (const report of stats.values()) if (report.type === "candidate-pair" && report.state === "succeeded") {
					if (typeof report.bytesReceived === "number") return report.bytesReceived;
				}
			} catch {}
			return null;
		};
		const verifyConnectionAfterVisible = async () => {
			if (verifyingVisibilityRef.current || !peerPresentRef.current) return;
			verifyingVisibilityRef.current = true;
			restartBackoffRef.current.reset();
			try {
				if (!mounted || !peerPresentRef.current || pc.signalingState === "closed") return;
				if (!(pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed")) return;
				const before = await sampleInboundBytes(pc);
				if (!mounted || pc.signalingState === "closed") return;
				await new Promise((resolve) => window.setTimeout(resolve, 1500));
				if (!mounted || pc.signalingState === "closed") return;
				if (!(pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed")) return;
				const after = await sampleInboundBytes(pc);
				if (!mounted || pc.signalingState === "closed") return;
				if (before === null || after === null || after > before) return;
				logVideoEvent("tab_resume_stale_connection_detected", {
					bytesBefore: before,
					bytesAfter: after
				});
				logger.warn("Tab resumed with a stale \"connected\" state — no inbound media progress, forcing recovery.");
				if (isDoctor) requestPeerIceRestart();
				else createAndSendOffer({ iceRestart: true });
			} finally {
				verifyingVisibilityRef.current = false;
			}
		};
		const handleVisibilityChange = () => {
			if (!mounted || document.visibilityState !== "visible") return;
			playAssignedVideos();
			if (!socket.connected) {
				socket.connect();
				return;
			}
			(async () => {
				if (await probeSocketAlive(socket)) {
					if (mounted) verifyConnectionAfterVisible();
					return;
				}
				if (!mounted) return;
				logVideoEvent("resume_socket_probe_failed", { via: "visibilitychange" });
				try {
					await api.post("/api/auth/refresh", null, { authRole: isDoctor ? "doctor" : "user" });
				} catch {}
				if (!mounted) return;
				setSocketAuthRole(isDoctor ? "doctor" : "user");
				joinedSocketIdRef.current = "";
				socket.disconnect();
				socket.connect();
			})();
		};
		setSocketAuthRole(isDoctor ? "doctor" : "user");
		if (socket.connected && !socketAuthRefreshedRef.current) {
			socketAuthRefreshedRef.current = true;
			socket.disconnect();
			socket.connect();
		} else if (socket.connected) joinRoom();
		else {
			socketAuthRefreshedRef.current = true;
			socket.connect();
		}
		socket.on("connect", joinRoom);
		socket.on("disconnect", handleSocketDisconnect);
		socket.io.on("reconnect", handleSocketReconnect);
		document.addEventListener("visibilitychange", handleVisibilityChange);
		let watchdogPrev = null;
		let watchdogStallCount = 0;
		let watchdogBusy = false;
		const mediaWatchdogTimer = window.setInterval(async () => {
			if (!mounted || pc.signalingState === "closed" || watchdogBusy) return;
			if (!peerPresentRef.current || !isReadyRef.current || heldCallTimerRef.current) {
				watchdogPrev = null;
				watchdogStallCount = 0;
				return;
			}
			watchdogBusy = true;
			try {
				const report = await pc.getStats();
				if (!mounted || pcRef.current !== pc) return;
				let videoBytes = null;
				let videoFrames = null;
				let audioBytes = null;
				report.forEach((stat) => {
					if (stat.type !== "inbound-rtp" || stat.isRemote) return;
					const kind = stat.kind || stat.mediaType;
					if (kind === "video") {
						if (typeof stat.bytesReceived === "number") videoBytes = stat.bytesReceived;
						if (typeof stat.framesDecoded === "number") videoFrames = stat.framesDecoded;
					} else if (kind === "audio") {
						if (typeof stat.bytesReceived === "number") audioBytes = stat.bytesReceived;
					}
				});
				const prev = watchdogPrev;
				watchdogPrev = {
					videoBytes,
					videoFrames,
					audioBytes
				};
				if (!prev) return;
				const grew = (now, before) => typeof now !== "number" || typeof before !== "number" || now > before;
				const audioGrew = grew(audioBytes, prev.audioBytes);
				const videoGrew = grew(videoBytes, prev.videoBytes) || grew(videoFrames, prev.videoFrames);
				if (audioGrew || videoGrew) {
					watchdogStallCount = 0;
					lastMediaGrowthAtRef.current = Date.now();
					clearWaitingForOldPeer();
					if (peerRebuildWaitRef.current?.cancelOn === "media") cancelPeerRebuildWait("media_recovered");
					return;
				}
				const pcAgeMs = pcCreatedAtRef.current ? Date.now() - pcCreatedAtRef.current : 0;
				const connected = pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed";
				const neverConnected = !connected && (pc.connectionState === "new" || pc.connectionState === "connecting") && pcAgeMs > MEDIA_STALL_NEVER_CONNECTED_MS;
				const connectedButSilent = connected && !remoteCamOffRef.current;
				if (!neverConnected && !connectedButSilent) {
					watchdogStallCount = 0;
					return;
				}
				if (Date.now() < mediaStallCooldownUntilRef.current) {
					watchdogStallCount = 0;
					return;
				}
				watchdogStallCount += 1;
				const requiredSamples = isDoctor ? 3 : 2;
				remoteCamOffRef.current, pc.connectionState;
				if (watchdogStallCount < requiredSamples) return;
				watchdogStallCount = 0;
				mediaStallCooldownUntilRef.current = Date.now() + MEDIA_STALL_COOLDOWN_MS;
				requestPcRebuild(neverConnected ? "media_never_connected" : "media_stall", {
					handshakeFirst: true,
					waitCancelOn: neverConnected ? "healthy" : "media"
				});
			} catch (err) {
				logger.warn("[media-watchdog] getStats failed:", err?.message || err);
			} finally {
				watchdogBusy = false;
			}
		}, MEDIA_WATCHDOG_INTERVAL_MS);
		if (pcRebuildInProgressRef.current) {
			pcRebuildInProgressRef.current = false;
			window.clearTimeout(pcRebuildSafetyTimerRef.current);
			pcRebuildSafetyTimerRef.current = null;
		}
		const pendingReplay = pendingRemoteOfferRef.current;
		pendingRemoteOfferRef.current = null;
		if (pendingReplay) {
			if (Date.now() - pendingReplay.at <= PENDING_OFFER_MAX_AGE_MS) {
				pendingReplay.payload?.offerId;
				handleOffer(pendingReplay.payload);
			}
		}
		return () => {
			mounted = false;
			window.clearInterval(mediaWatchdogTimer);
			window.clearTimeout(orphanedAnswerCheckTimerRef.current);
			orphanedAnswerCheckTimerRef.current = null;
			cancelPeerRebuildWait("effect_cleanup");
			resolveLocalReady(false);
			clearTimeout(iceRestartTimerRef.current);
			clearTimeout(connectionFailTimerRef.current);
			clearTimeout(ignoreOfferResetTimerRef.current);
			clearTimeout(reconnectStallTimerRef.current);
			iceRestartTimerRef.current = null;
			ignoreOfferResetTimerRef.current = null;
			reconnectStallTimerRef.current = null;
			const isManualReconnect = manualReconnectRef.current;
			manualReconnectRef.current = false;
			if (joinedSocketIdRef.current && socket.connected && !pageUnloadingRef.current && !isManualReconnect) {
				sendFinalCallStatsRef.current();
				socket.emit("leave-appointment-room", { appointmentId });
				clearTimeout(joinConfirmTimerRef.current);
				signalGate.reset();
			}
			socket.off("connect", joinRoom);
			socket.off("disconnect", handleSocketDisconnect);
			socket.io.off("reconnect", handleSocketReconnect);
			document.removeEventListener("visibilitychange", handleVisibilityChange);
			socket.off("video-offer", handleOffer);
			socket.off("video-answer", handleAnswer);
			socket.off("ice-candidate", handleIce);
			socket.off("ice-restart-request", handleIceRestartRequest);
			socket.off("peer-joined", handlePeerJoined);
			socket.off("participant-left", handleParticipantLeft);
			stopHoldingCall();
			window.clearTimeout(staleResumeTimerRef.current);
			staleResumeTimerRef.current = null;
			socket.off("peer-socket-down", handlePeerSocketDown);
			socket.off("peer-socket-up", handlePeerSocketUp);
			socket.off("appointment-message", handleChatMessage);
			socket.off("appointment-chat-history", handleChatHistory);
			socket.off("appointment-updated", handleApptUpdated);
			socket.off("new-prescription", handleNewPrescription);
			socket.off("room-access-denied", handleRoomDenied);
			socket.off("duplicate-session", handleDuplicateSession);
			socket.off("appointment-access-revoked", handleAccessRevoked);
			socket.off("request-peer-rebuild", handlePeerRebuildRequest);
			socket.off("signaling-error", handleSignalingError);
			window.clearInterval(firstOfferTimer);
			window.clearTimeout(rateLimitedTimer);
			window.clearTimeout(rejoinTimer);
			window.clearTimeout(deferredPeerRequestTimer);
			window.clearTimeout(peerRebuildRetryTimerRef.current);
			socket.off("camera-state", handleCameraState);
			pc.ontrack = null;
			pc.onicecandidate = null;
			pc.onconnectionstatechange = null;
			pc.oniceconnectionstatechange = null;
			pc.close();
			localStreamRef.current?.getTracks().forEach((t) => t.stop());
			localStreamRef.current = null;
			if (isManualReconnect && screenSharingRef.current && screenStreamRef.current) {
				screenStreamRef.current.getTracks().forEach((t) => {
					t.onended = null;
				});
				pendingScreenShareResumeRef.current = screenStreamRef.current;
			} else {
				screenStreamRef.current?.getTracks().forEach((t) => {
					t.onended = null;
					t.stop();
				});
				if (pendingScreenShareResumeRef.current) {
					pendingScreenShareResumeRef.current.getTracks().forEach((t) => {
						t.onended = null;
						if (t.readyState !== "ended") t.stop();
					});
					pendingScreenShareResumeRef.current = null;
				}
			}
			screenStreamRef.current = null;
			pendingRemoteCandidatesRef.current = [];
			joinedSocketIdRef.current = "";
			peerJoinedRef.current = false;
			ignoreOfferRef.current = false;
			pendingOfferIdRef.current = null;
			lastReceivedOfferIdRef.current = null;
			lastRttMsRef.current = null;
			clearTimeout(offerAnswerTimeoutRef.current);
			offerAnswerTimeoutRef.current = null;
			if (screenSharingRef.current) setIsScreenSharing(false);
			screenSharingRef.current = false;
			screenShareStartInProgressRef.current = false;
			screenShareStopInProgressRef.current = false;
			clearInterval(callTimerRef.current);
			stopStatsCollection();
		};
	}, [
		appt,
		canJoinConsultation,
		confirmJoin,
		rejoinBudget,
		sendRequest,
		signalGate,
		appointmentId,
		assignStreams,
		playAssignedVideos,
		isDoctor,
		attachLocalMediaStream,
		verifyLocalPlaybackLiveness,
		emitOnlineAndJoinRoom,
		retryJoin,
		logVideoEvent,
		flushTelemetryQueue,
		flushCallEvents,
		stopStatsCollection,
		performCleanup,
		requestPcRebuild,
		cancelPeerRebuildWait,
		clearWaitingForOldPeer,
		releaseManualReconnectGuard,
		reconnectNonce,
		iceConfig,
		iceConfigError,
		sessionEnded
	]);
	useEffect(() => {
		if (!KEEP_LIVE_CALL_ENABLED) return void 0;
		const watch = createRemoteVideoWatch();
		const timer = setInterval(() => {
			const pc = pcRef.current;
			const video = isSwappedRef.current ? pipVideoRef.current : mainVideoRef.current;
			const stream = remoteStreamRef.current;
			const result = watch.update(Date.now(), {
				eligible: Boolean(pc?.connectionState === "connected" && !remoteCamOffRef.current && stream?.getVideoTracks().length && document.visibilityState === "visible"),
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
	}, [assignStreams]);
	const adaptiveVideo = useAdaptiveVideo({
		enabled: ADAPTIVE_VIDEO_ENABLED,
		pcRef,
		full: FULL_CAMERA_TUNING,
		isSuspended: () => screenSharingRef.current || screenShareStartInProgressRef.current || screenShareStopInProgressRef.current
	});
	useEffect(() => {
		if (inCall) callTimerRef.current = setInterval(() => setCallDuration((d) => d + 1), 1e3);
		else clearInterval(callTimerRef.current);
		return () => clearInterval(callTimerRef.current);
	}, [inCall]);
	useEffect(() => {
		if (!inCall) return;
		authRefreshFailureCountRef.current = 0;
		const heartbeat = setInterval(() => {
			api.post("/api/auth/refresh", null, { authRole: isDoctor ? "doctor" : "user" }).then(() => {
				authRefreshFailureCountRef.current = 0;
			}).catch((err) => {
				authRefreshFailureCountRef.current += 1;
				const status = err?.response?.status;
				if (!(status === 401 || status === 403) && authRefreshFailureCountRef.current < AUTH_REFRESH_FAILURE_THRESHOLD) return;
				clearInterval(heartbeat);
				performCleanup();
				setSessionEnded(true);
				setApptError("Your session has expired. Please refresh the page and log in again to continue.");
			});
		}, 240 * 1e3);
		return () => clearInterval(heartbeat);
	}, [
		inCall,
		isDoctor,
		performCleanup
	]);
	const toggleMute = useCallback(() => {
		const next = !isMutedRef.current;
		isMutedRef.current = next;
		localStreamRef.current?.getAudioTracks().forEach((t) => {
			t.enabled = !next;
		});
		setIsMuted(next);
	}, []);
	const toggleCamera = useCallback(() => {
		const next = !isCamOffRef.current;
		isCamOffRef.current = next;
		localStreamRef.current?.getVideoTracks().forEach((t) => {
			t.enabled = !next;
		});
		setIsCamOff(next);
	}, []);
	const getVideoSender = useCallback((pc) => {
		return getSenderForKind(pc, "video");
	}, []);
	const restoreCameraAfterScreenShare = useCallback(async () => {
		const pc = pcRef.current;
		if (!pc) return;
		const camTrack = localStreamRef.current?.getVideoTracks()[0] || null;
		const sender = getVideoSender(pc);
		if (camTrack) setTrackHint(camTrack, "motion");
		if (sender) {
			await sender.replaceTrack(camTrack);
			if (camTrack) await tuneSenderQuality(sender, {
				maxBitrate: BITRATE_PROFILE.cameraVideo,
				maxFramerate: 30,
				scaleResolutionDownBy: 1,
				maintainResolution: true
			});
		}
		assignStreams(isSwappedRef.current);
	}, [assignStreams, getVideoSender]);
	const stopScreenShare = useCallback(async ({ stopTracks = true } = {}) => {
		if (screenShareStopInProgressRef.current) return;
		screenShareStopInProgressRef.current = true;
		const screenStream = screenStreamRef.current;
		screenStreamRef.current = null;
		try {
			if (screenStream) screenStream.getTracks().forEach((track) => {
				track.onended = null;
				if (stopTracks && track.readyState !== "ended") track.stop();
			});
			await restoreCameraAfterScreenShare();
			logVideoEvent("screen_share_stopped", { stopTracks });
		} catch (err) {
			logger.error("Camera restore after screen share failed:", err);
			logVideoEvent("screen_share_restore_failed", { message: err.message });
			showInlineMessage("Screen sharing stopped, but camera could not be restored. Toggle the camera or rejoin the call.");
		} finally {
			screenSharingRef.current = false;
			setIsScreenSharing(false);
			screenShareStartInProgressRef.current = false;
			screenShareStopInProgressRef.current = false;
		}
	}, [
		logVideoEvent,
		restoreCameraAfterScreenShare,
		showInlineMessage
	]);
	const startScreenShare = useCallback(async () => {
		if (screenSharingRef.current || screenShareStartInProgressRef.current || screenShareStopInProgressRef.current) return;
		const pc = pcRef.current;
		if (!pc || pc.signalingState === "closed") {
			showInlineMessage("Screen sharing isn't available right now — the other participant isn't connected.");
			return;
		}
		if (!canUseScreenShare()) {
			showInlineMessage("Screen sharing is not supported on this browser or device.");
			return;
		}
		const sender = getVideoSender(pc);
		if (!sender) {
			showInlineMessage("Screen sharing requires an active video sender. Enable camera first, then try again.");
			return;
		}
		let screen = null;
		screenShareStartInProgressRef.current = true;
		try {
			screen = await navigator.mediaDevices.getDisplayMedia({
				video: true,
				audio: false
			});
			const screenTrack = screen.getVideoTracks()[0];
			if (!screenTrack) {
				screen.getTracks().forEach((track) => track.stop());
				showInlineMessage("No screen video track was shared by the browser.");
				return;
			}
			setTrackHint(screenTrack, "detail");
			await sender.replaceTrack(screenTrack);
			await tuneSenderQuality(sender, {
				maxBitrate: BITRATE_PROFILE.screenShareVideo,
				maxFramerate: 30,
				scaleResolutionDownBy: 1,
				maintainResolution: true
			});
			screenStreamRef.current = screen;
			screenSharingRef.current = true;
			setIsScreenSharing(true);
			logVideoEvent("screen_share_started", { displaySurface: screenTrack.getSettings?.().displaySurface || "unknown" });
			screenTrack.onended = () => {
				stopScreenShare({ stopTracks: false });
			};
		} catch (err) {
			screen?.getTracks().forEach((track) => {
				track.onended = null;
				if (track.readyState !== "ended") track.stop();
			});
			try {
				await restoreCameraAfterScreenShare();
			} catch (restoreErr) {
				logger.error("Camera restore after failed screen share start failed:", restoreErr);
			}
			if (err.name !== "NotAllowedError" && err.name !== "AbortError") {
				logger.error("Screen share error:", err);
				logVideoEvent("screen_share_failed", {
					name: err.name,
					message: err.message
				});
				showInlineMessage(screenShareErrorMessage(err));
			}
		} finally {
			screenShareStartInProgressRef.current = false;
		}
	}, [
		getVideoSender,
		logVideoEvent,
		restoreCameraAfterScreenShare,
		showInlineMessage,
		stopScreenShare
	]);
	const toggleScreenShare = useCallback(() => {
		if (screenSharingRef.current) {
			stopScreenShare();
			return;
		}
		startScreenShare();
	}, [startScreenShare, stopScreenShare]);
	const resumeScreenShareIfPending = useCallback(async () => {
		const pendingScreen = pendingScreenShareResumeRef.current;
		if (!pendingScreen) return;
		pendingScreenShareResumeRef.current = null;
		const pc = pcRef.current;
		const screenTrack = pendingScreen.getVideoTracks()[0];
		if (!pc || pc.signalingState === "closed" || !screenTrack || screenTrack.readyState !== "live") {
			pendingScreen.getTracks().forEach((track) => {
				track.onended = null;
				if (track.readyState !== "ended") track.stop();
			});
			return;
		}
		const sender = getVideoSender(pc);
		if (!sender) {
			pendingScreen.getTracks().forEach((track) => {
				track.onended = null;
				if (track.readyState !== "ended") track.stop();
			});
			return;
		}
		try {
			setTrackHint(screenTrack, "detail");
			await sender.replaceTrack(screenTrack);
			await tuneSenderQuality(sender, {
				maxBitrate: BITRATE_PROFILE.screenShareVideo,
				maxFramerate: 30,
				scaleResolutionDownBy: 1,
				maintainResolution: true
			});
			screenStreamRef.current = pendingScreen;
			screenSharingRef.current = true;
			setIsScreenSharing(true);
			logVideoEvent("screen_share_resumed_after_reconnect", {});
			screenTrack.onended = () => {
				stopScreenShare({ stopTracks: false });
			};
		} catch (err) {
			logger.error("Resuming screen share after reconnect failed:", err);
			logVideoEvent("screen_share_resume_failed", { message: err.message });
			pendingScreen.getTracks().forEach((track) => {
				track.onended = null;
				if (track.readyState !== "ended") track.stop();
			});
		}
	}, [
		getVideoSender,
		logVideoEvent,
		stopScreenShare
	]);
	useEffect(() => {
		resumeScreenShareRef.current = resumeScreenShareIfPending;
	}, [resumeScreenShareIfPending]);
	const toggleSwap = useCallback(() => {
		setIsSwapped((prev) => {
			const next = !prev;
			assignStreams(next);
			return next;
		});
	}, [assignStreams]);
	const toggleSelfView = useCallback(() => {
		setIsSelfViewMinimized((prev) => !prev);
	}, []);
	useEffect(() => {
		if (isSelfViewMinimized) return;
		if (!pipVideoRef.current || !mainVideoRef.current) return;
		const frameId = requestAnimationFrame(() => {
			if (!pipVideoRef.current || !mainVideoRef.current) return;
			assignStreams(isSwapped);
			if (isScreenSharing && screenStreamRef.current) {
				const selfViewEl = isSwapped ? mainVideoRef.current : pipVideoRef.current;
				selfViewEl.srcObject = screenStreamRef.current;
				selfViewEl.play?.().catch(() => {});
			}
			pipVideoRef.current.play?.().catch(() => {});
		});
		return () => cancelAnimationFrame(frameId);
	}, [
		isSelfViewMinimized,
		isScreenSharing,
		isSwapped,
		assignStreams
	]);
	const toggleFullscreen = useCallback(async () => {
		const pageEl = pageRef.current;
		if (!pageEl) return;
		try {
			if (document.fullscreenElement) await document.exitFullscreen();
			else if (pageEl.requestFullscreen) await pageEl.requestFullscreen();
			else if (isIPhoneSafari()) showInlineMessage("Full screen is not available for this call layout on iPhone Safari.");
			else showInlineMessage("Full screen is not supported by this browser.");
		} catch (err) {
			logger.error("Fullscreen toggle failed:", err);
			logVideoEvent("fullscreen_failed", { message: err.message });
			showInlineMessage("Full screen could not be started on this device.");
		}
	}, [logVideoEvent, showInlineMessage]);
	const leaveCall = useCallback(() => {
		if (completing) return;
		setEndCallConfirm(false);
		performCleanup();
		navigate(resolveHomePath(), { replace: true });
	}, [
		completing,
		resolveHomePath,
		performCleanup,
		navigate
	]);
	const completeAppointment = useCallback(async () => {
		if (!isDoctor || completing) return;
		setEndCallConfirm(false);
		setCompleting(true);
		try {
			if (["assigned", "confirmed"].includes(appt?.status)) await api.put(`/api/appointments/${appointmentId}/complete`, null, { authRole: "doctor" });
			performCleanup();
			navigate("/doctor-dashboard/patients", { replace: true });
		} catch (err) {
			setCompleting(false);
			showInlineMessage(err.response?.data?.msg || "Failed to complete appointment. Please try again.", 5e3);
		}
	}, [
		completing,
		isDoctor,
		appt?.status,
		appointmentId,
		performCleanup,
		navigate,
		showInlineMessage
	]);
	const forceReconnect = useCallback(() => {
		if (manualReconnectCooldownRef.current) return;
		pcRef.current?.connectionState, pcRef.current?.iceConnectionState;
		setManualReconnecting(true);
		manualReconnectCooldownRef.current = window.setTimeout(() => {
			manualReconnectCooldownRef.current = null;
			setManualReconnecting(false);
		}, MANUAL_RECONNECT_HOLD_MS);
		reportCallEvent("manual_retry");
		requestPcRebuild("manual_retry", { manual: true });
	}, [
		appointmentId,
		isDoctor,
		requestPcRebuild,
		reportCallEvent
	]);
	const slowConnectSuppressedRef = useRef(false);
	slowConnectSuppressedRef.current = Boolean(manualReconnecting || joinRetryPhase || mediaRecovery);
	const slowConnect = useSlowConnectNotice(() => {
		const pc = pcRef.current;
		return {
			joined: Boolean(joinedSocketIdRef.current) || hasConnectedOnceRef.current,
			peerPresent: peerPresentRef.current,
			connected: Boolean(pc && (pc.connectionState === "connected" || pc.iceConnectionState === "connected" || pc.iceConnectionState === "completed")),
			suppressed: slowConnectSuppressedRef.current
		};
	});
	useEffect(() => () => {
		window.clearTimeout(manualReconnectCooldownRef.current);
		window.clearTimeout(oldPeerIceRestartTimerRef.current);
	}, []);
	const retryMediaPermissions = useCallback(async () => {
		if (retryingMedia) return;
		const pc = pcRef.current;
		if (!pc || pc.signalingState === "closed") {
			setCamError(true);
			setCamErrorReason("The call connection is no longer active. Rejoin the consultation and try again.");
			return;
		}
		setRetryingMedia(true);
		setCamError(false);
		setDeviceCheck((prev) => ({
			...prev,
			status: "checking"
		}));
		try {
			const summary = await getDeviceCheckSummary();
			setDeviceCheck({
				...summary,
				status: "checking"
			});
			logVideoEvent("media_retry_started", summary);
			const mediaAttempt = getConsultationMediaStream();
			if (await mediaAcquireTimedOut(mediaAttempt, RETRY_MEDIA_PERMISSIONS_TIMEOUT_MS)) {
				logVideoEvent("media_retry_timeout", { timeoutMs: RETRY_MEDIA_PERMISSIONS_TIMEOUT_MS });
				setCamError(true);
				setCamErrorReason("Your camera or microphone is taking too long to respond. Check that no other app is using it, then tap Retry again.");
				setDeviceCheck((prev) => ({
					...prev,
					status: "failed"
				}));
				mediaAttempt.then((lateStream) => lateStream.getTracks().forEach((t) => t.stop())).catch(() => {});
				return;
			}
			const stream = await mediaAttempt;
			await attachLocalMediaStream(stream, pc);
			verifyLocalPlaybackLiveness(stream, pc);
			setIsReady(true);
			isReadyRef.current = true;
			setCamError(false);
			setCamErrorReason("");
			setDeviceCheck((prev) => ({
				...prev,
				status: "ready"
			}));
			logVideoEvent("media_retry_succeeded", {
				audioTracks: stream.getAudioTracks().length,
				videoTracks: stream.getVideoTracks().length
			});
			sendRequest("camera-state", { isCamOff: false });
			emitOnlineAndJoinRoom();
			if (pc.signalingState === "have-remote-offer") {
				const answer = await pc.createAnswer();
				logLocalAnswerDirections(isDoctor ? "doctor" : "patient", appointmentId, answer?.sdp, localStreamRef.current, "retryMediaPermissions");
				await pc.setLocalDescription(answer);
				const answeredOfferId = lastReceivedOfferIdRef.current;
				signalGate.send("video-answer", {
					appointmentId,
					answer: pc.localDescription,
					offerId: answeredOfferId
				}, { isCurrent: () => pcRef.current === pc && pc.signalingState === "stable" && lastReceivedOfferIdRef.current === answeredOfferId });
			} else if (!isDoctor && peerJoinedRef.current) window.setTimeout(() => {
				const activePc = pcRef.current;
				if (!activePc || activePc.signalingState !== "stable") return;
				createAndSendOfferRef.current?.({ iceRestart: false });
			}, 400);
			else if (isDoctor && peerJoinedRef.current) sendRequest("request-peer-rebuild");
		} catch (err) {
			setCamError(true);
			setCamErrorReason(mediaErrorMessage(err));
			setDeviceCheck((prev) => ({
				...prev,
				status: "failed"
			}));
			logVideoEvent("media_retry_failed", {
				name: err.name,
				message: err.message
			});
		} finally {
			setRetryingMedia(false);
		}
	}, [
		appointmentId,
		sendRequest,
		signalGate,
		attachLocalMediaStream,
		verifyLocalPlaybackLiveness,
		emitOnlineAndJoinRoom,
		isDoctor,
		logVideoEvent,
		retryingMedia
	]);
	retryMediaPermissionsRef.current = retryMediaPermissions;
	useEffect(() => {
		if (!canJoinConsultation) return void 0;
		const recovery = createLocalMediaRecovery({
			hasProblem: () => hasEndedTrack(localStreamRef.current),
			recover: () => retryMediaPermissionsRef.current?.(),
			isActive: () => !completedRef.current && Boolean(pcRef.current) && pcRef.current.signalingState !== "closed",
			onState: setMediaRecovery,
			log: (event, details) => logVideoEvent(event, details)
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
	}, [canJoinConsultation, logVideoEvent]);
	const handleRxSaved = useCallback(() => {
		setShowRxModal(false);
		setRxSavedToast(true);
		setTimeout(() => setRxSavedToast(false), 4e3);
	}, []);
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
	const toggleChat = useCallback(() => {
		setChatOpen((prev) => {
			if (!prev) setNotesOpen(false);
			if (!prev) setUnreadCount(0);
			chatOpenRef.current = !prev;
			return !prev;
		});
	}, []);
	const toggleNotes = useCallback(() => {
		setNotesOpen((prev) => {
			const next = !prev;
			if (next) setChatOpen(false);
			return next;
		});
	}, []);
	const sendMessage = useCallback(() => {
		if (chatSendCooldownTimerRef.current) return;
		const text = chatInput.trim();
		if (!text) return;
		socket.emit("appointment-message", {
			appointmentId,
			senderId: currentUser.id,
			senderName: currentUser.name,
			text
		});
		setChatInput("");
		setChatSendCoolingDown(true);
		chatSendCooldownTimerRef.current = window.setTimeout(() => {
			chatSendCooldownTimerRef.current = null;
			setChatSendCoolingDown(false);
		}, CHAT_SEND_COOLDOWN_MS);
	}, [
		chatInput,
		appointmentId,
		currentUser
	]);
	useEffect(() => () => window.clearTimeout(chatSendCooldownTimerRef.current), []);
	const handleChatKey = useCallback((e) => {
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			sendMessage();
		}
	}, [sendMessage]);
	const handleFileChange = useCallback(async (e) => {
		const file = e.target.files?.[0];
		if (!file) return;
		e.target.value = "";
		if (file.size > 10 * 1024 * 1024) {
			showInlineMessage("File too large. Max 10 MB.");
			return;
		}
		setUploadingFile(true);
		try {
			const uploaded = await uploadFileDirectToS3(file);
			socket.emit("appointment-message", {
				appointmentId,
				senderId: currentUser.id,
				senderName: currentUser.name,
				text: "",
				fileUrl: uploaded.key,
				fileName: uploaded.name ?? file.name,
				fileType: uploaded.type ?? file.type
			});
		} catch (err) {
			showInlineMessage(err.response?.data?.msg || err.message || "File upload failed.");
		} finally {
			setUploadingFile(false);
		}
	}, [
		appointmentId,
		currentUser,
		showInlineMessage
	]);
	const otherParty = useMemo(() => {
		if (!appt) return null;
		if (isDoctor) return {
			label: "Patient",
			name: appt.patientId?.name || "Unknown Patient"
		};
		return {
			label: "Doctor",
			name: `Dr. ${appt.doctorId?.name || "Unknown"}`
		};
	}, [appt, isDoctor]);
	if (apptLoading) return /* @__PURE__ */ jsxs("div", {
		className: "hc-vc__gate",
		children: [/* @__PURE__ */ jsx("div", { className: "hc-vc__gate-spinner" }), /* @__PURE__ */ jsx("p", { children: "Loading appointment..." })]
	});
	if (apptError) return /* @__PURE__ */ jsxs("div", {
		className: "hc-vc__gate",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "hc-vc__gate-icon",
				children: /* @__PURE__ */ jsx(FiAlertTriangle, {})
			}),
			/* @__PURE__ */ jsx("h2", { children: "Access Denied" }),
			/* @__PURE__ */ jsx("p", { children: apptError }),
			/* @__PURE__ */ jsx("button", {
				className: "hc-vc__gate-btn",
				onClick: () => navigate(resolveHomePath(), { replace: true }),
				children: "Go Home"
			})
		]
	});
	if (!canJoinConsultation && [
		"pending",
		"requested",
		"upcoming",
		"assigned"
	].includes(appt?.status)) return /* @__PURE__ */ jsxs("div", {
		className: "hc-vc__gate",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "hc-vc__gate-icon",
				children: /* @__PURE__ */ jsx(FiClock, {})
			}),
			/* @__PURE__ */ jsx("h2", { children: "Appointment Pending" }),
			/* @__PURE__ */ jsx("p", { children: isDoctor ? "Confirm this appointment from your dashboard before starting the video call." : "Your appointment is awaiting the doctor's confirmation." }),
			/* @__PURE__ */ jsx("button", {
				className: "hc-vc__gate-btn",
				onClick: () => navigate(-1),
				children: "Go Back"
			})
		]
	});
	if (["complete", "completed"].includes(appt?.status) || appt?.status === "cancelled") return /* @__PURE__ */ jsxs("div", {
		className: "hc-vc__gate",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "hc-vc__gate-icon",
				children: ["complete", "completed"].includes(appt.status) ? /* @__PURE__ */ jsx(FiCheckCircle, {}) : /* @__PURE__ */ jsx(FiX, {})
			}),
			/* @__PURE__ */ jsxs("h2", { children: [
				"Appointment",
				" ",
				["complete", "completed"].includes(appt.status) ? "Complete" : "Cancelled"
			] }),
			/* @__PURE__ */ jsx("p", { children: "This appointment is no longer active." }),
			/* @__PURE__ */ jsx("button", {
				className: "hc-vc__gate-btn",
				onClick: () => navigate(-1),
				children: "Go Back"
			})
		]
	});
	const pipStyle = pipPos.x !== null ? {
		position: "fixed",
		left: `${pipPos.x}px`,
		top: `${pipPos.y}px`,
		right: "auto",
		bottom: "auto"
	} : {};
	const screenShareSupported = canUseScreenShare();
	const shareBtn = /* @__PURE__ */ jsxs("button", {
		className: `hc-vc__btn hc-vc__btn--share ${isScreenSharing ? "hc-vc__btn--active" : ""}`,
		onClick: toggleScreenShare,
		disabled: !isReady || !isScreenSharing && (!screenShareSupported || peerLeft),
		title: !screenShareSupported ? "Screen sharing is not supported on this browser" : isScreenSharing ? "Stop sharing" : peerLeft ? "Screen sharing is unavailable while the other participant is away" : "Share screen",
		children: [/* @__PURE__ */ jsx("span", {
			className: "hc-vc__btn-icon",
			children: /* @__PURE__ */ jsx(FiMonitor, {})
		}), /* @__PURE__ */ jsx("span", {
			className: "hc-vc__btn-label",
			children: isScreenSharing ? "Stop" : "Share"
		})]
	});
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
	const notesBtn = isDoctor ? /* @__PURE__ */ jsxs("button", {
		className: `hc-vc__btn ${notesOpen ? "hc-vc__btn--notes-on" : ""}`,
		onClick: toggleNotes,
		title: "Consultation notes",
		children: [/* @__PURE__ */ jsx("span", {
			className: "hc-vc__btn-icon",
			children: /* @__PURE__ */ jsx(FiFileText, {})
		}), /* @__PURE__ */ jsx("span", {
			className: "hc-vc__btn-label",
			children: "Notes"
		})]
	}) : null;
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
				}), otherParty && /* @__PURE__ */ jsxs("div", {
					className: "hc-vc__meta-party",
					children: [/* @__PURE__ */ jsx("span", {
						className: "hc-vc__meta-party-icon",
						children: /* @__PURE__ */ jsx(FiUser, {})
					}), /* @__PURE__ */ jsxs("div", {
						className: "hc-vc__meta-party-text",
						children: [/* @__PURE__ */ jsx("span", {
							className: "hc-vc__infobar-label",
							children: otherParty.label
						}), /* @__PURE__ */ jsx("span", {
							className: "hc-vc__infobar-name",
							children: otherParty.name
						})]
					})]
				})]
			}),
			isOffline && /* @__PURE__ */ jsxs("div", {
				className: "hc-vc__offline-banner",
				children: [/* @__PURE__ */ jsx(FiAlertTriangle, {}), " You're offline. Reconnecting once your internet is back."]
			}),
			inlineError && /* @__PURE__ */ jsxs("div", {
				style: {
					position: "fixed",
					top: 20,
					left: "50%",
					transform: "translateX(-50%)",
					zIndex: 1e4,
					background: "#fef2f2",
					border: "1px solid #fca5a5",
					color: "#dc2626",
					borderRadius: 10,
					padding: "12px 20px",
					fontSize: 13,
					fontWeight: 600,
					boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
					display: "flex",
					alignItems: "center",
					gap: 8,
					whiteSpace: "nowrap"
				},
				children: [
					/* @__PURE__ */ jsx(FiAlertTriangle, {}),
					" ",
					inlineError
				]
			}),
			endCallConfirm && /* @__PURE__ */ jsx("div", {
				className: "hc-vc__confirm-overlay",
				onClick: () => setEndCallConfirm(false),
				children: /* @__PURE__ */ jsxs("div", {
					className: "hc-vc__confirm-modal",
					onClick: (e) => e.stopPropagation(),
					children: [
						/* @__PURE__ */ jsx("div", {
							className: "hc-vc__confirm-icon hc-vc__confirm-icon--danger",
							children: /* @__PURE__ */ jsx(FiPhoneOff, {})
						}),
						/* @__PURE__ */ jsx("h3", {
							className: "hc-vc__confirm-title",
							children: isDoctor ? "Leave or Complete?" : "Leave Call?"
						}),
						/* @__PURE__ */ jsx("p", {
							className: "hc-vc__confirm-text",
							children: isDoctor ? "Leave only exits the video call. Complete Appointment will mark the consultation complete." : "You will leave the video call. The doctor will be notified."
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "hc-vc__confirm-actions",
							children: [
								/* @__PURE__ */ jsx("button", {
									className: "hc-vc__confirm-btn",
									onClick: () => setEndCallConfirm(false),
									children: "Stay"
								}),
								/* @__PURE__ */ jsx("button", {
									className: "hc-vc__confirm-btn hc-vc__confirm-btn--danger",
									onClick: leaveCall,
									children: "Leave Call"
								}),
								isDoctor && /* @__PURE__ */ jsx("button", {
									className: "hc-vc__confirm-btn hc-vc__confirm-btn--success",
									onClick: completeAppointment,
									disabled: completing,
									children: completing ? "Completing..." : "Complete Appointment"
								})
							]
						})
					]
				})
			}),
			deviceCheck.status !== "idle" && deviceCheck.status !== "ready" && /* @__PURE__ */ jsxs("div", {
				style: {
					position: "fixed",
					top: inlineError ? 72 : 20,
					left: "50%",
					transform: "translateX(-50%)",
					zIndex: 9999,
					background: deviceCheck.status === "failed" ? "#fef2f2" : "#eff6ff",
					border: `1px solid ${deviceCheck.status === "failed" ? "#fca5a5" : "#93c5fd"}`,
					color: deviceCheck.status === "failed" ? "#dc2626" : "#1d4ed8",
					borderRadius: 10,
					padding: "10px 16px",
					fontSize: 13,
					fontWeight: 600,
					display: "flex",
					alignItems: "center",
					gap: 8
				},
				children: [deviceCheck.status === "checking" ? /* @__PURE__ */ jsx(FiRefreshCw, {}) : /* @__PURE__ */ jsx(FiAlertTriangle, {}), deviceCheck.status === "checking" ? "Checking camera and microphone..." : "Device check failed. Review browser permissions and retry."]
			}),
			leaveConfirm && /* @__PURE__ */ jsx("div", {
				className: "hc-vc__confirm-overlay",
				onClick: () => setLeaveConfirm(false),
				children: /* @__PURE__ */ jsxs("div", {
					className: "hc-vc__confirm-modal",
					onClick: (e) => e.stopPropagation(),
					children: [
						/* @__PURE__ */ jsx("div", {
							className: "hc-vc__confirm-icon",
							children: "⚠"
						}),
						/* @__PURE__ */ jsx("h3", {
							className: "hc-vc__confirm-title",
							children: "Leave Consultation?"
						}),
						/* @__PURE__ */ jsx("p", {
							className: "hc-vc__confirm-text",
							children: "Leaving will end your consultation session. Are you sure?"
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "hc-vc__confirm-actions",
							children: [/* @__PURE__ */ jsx("button", {
								className: "hc-vc__confirm-btn",
								onClick: () => setLeaveConfirm(false),
								children: "Stay"
							}), /* @__PURE__ */ jsx("button", {
								className: "hc-vc__confirm-btn hc-vc__confirm-btn--danger",
								onClick: () => {
									setLeaveConfirm(false);
									performCleanup();
									navigate(pendingLeaveRef.current || "/user/dashboard", { replace: true });
								},
								children: "Leave"
							})]
						})
					]
				})
			}),
			showCompletedOverlay && !isDoctor && /* @__PURE__ */ jsx("div", {
				className: "hc-vc__completed-overlay",
				children: /* @__PURE__ */ jsxs("div", {
					className: "hc-vc__completed-card",
					children: [
						/* @__PURE__ */ jsx("div", {
							className: "hc-vc__completed-icon",
							children: /* @__PURE__ */ jsx(FiCheckCircle, {})
						}),
						/* @__PURE__ */ jsx("h2", { children: "Consultation Completed" }),
						/* @__PURE__ */ jsx("p", { children: "Your doctor has marked this session as complete." }),
						/* @__PURE__ */ jsx("p", {
							className: "hc-vc__completed-sub",
							children: "Redirecting to your dashboard..."
						}),
						/* @__PURE__ */ jsx("div", { className: "hc-vc__completed-spinner" })
					]
				})
			}),
			prescriptionNotif && !isDoctor && /* @__PURE__ */ jsxs("div", {
				className: "hc-vc__rx-notif",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "hc-vc__rx-notif-icon",
						children: "💊"
					}),
					/* @__PURE__ */ jsxs("span", {
						className: "hc-vc__rx-notif-text",
						children: ["Prescription issued: ", /* @__PURE__ */ jsx("strong", { children: prescriptionNotif.diagnosis })]
					}),
					/* @__PURE__ */ jsx("button", {
						className: "hc-vc__rx-notif-view",
						onClick: () => navigate("/user/my-records"),
						children: "View"
					}),
					/* @__PURE__ */ jsx("button", {
						className: "hc-vc__rx-notif-close",
						onClick: () => setPrescriptionNotif(null),
						children: /* @__PURE__ */ jsx(FiX, {})
					})
				]
			}),
			rxSavedToast && isDoctor && /* @__PURE__ */ jsxs("div", {
				className: "hc-vc__rx-saved-toast",
				children: [/* @__PURE__ */ jsx(FiCheckCircle, {}), " Prescription issued successfully"]
			}),
			/* @__PURE__ */ jsxs("div", {
				className: `hc-vc__body ${chatOpen || notesOpen ? "hc-vc__body--chat" : ""}`,
				children: [
					/* @__PURE__ */ jsxs("div", {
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
									!isRemoteConnected && !isSwapped && /* @__PURE__ */ jsxs("div", {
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
											/* @__PURE__ */ jsx("p", {
												className: "hc-vc__waiting-title",
												children: peerJoined ? hasConnectedOnceRef.current ? "Reconnecting..." : "Establishing secure connection..." : `Waiting for ${isDoctor ? "patient" : "doctor"}...`
											}),
											/* @__PURE__ */ jsx("p", {
												className: "hc-vc__waiting-sub",
												children: peerJoined ? hasConnectedOnceRef.current ? "Restoring your connection to the call." : "Both participants are ready. Video starting soon." : "Share the appointment link with the other person to begin."
											}),
											PRECALL_CHECK_ENABLED && !hasConnectedOnceRef.current && /* @__PURE__ */ jsx(PreCallCheck, {
												className: "hc-vc__precall",
												media: precallMedia,
												relay: precallRelay,
												inApp: inAppBrowser
											})
										]
									}),
									adaptiveVideo.offerAudioOnly && !isCamOff && !isScreenSharing && /* @__PURE__ */ jsx(AudioOnlyOffer, {
										onAccept: () => {
											adaptiveVideo.dismiss();
											toggleCamera();
										},
										onDismiss: adaptiveVideo.dismiss
									}),
									videoPaused && /* @__PURE__ */ jsxs("div", {
										className: "hc-vc__reconnect-stalled-notice hc-vc__video-paused",
										role: "status",
										children: [/* @__PURE__ */ jsx("span", { children: /* @__PURE__ */ jsx(FiAlertTriangle, {}) }), /* @__PURE__ */ jsx("span", { children: "Video paused - reconnecting" })]
									}),
									signalingLost && peerJoined && /* @__PURE__ */ jsxs("div", {
										className: "hc-vc__reconnect-stalled-notice",
										children: [/* @__PURE__ */ jsx("span", { children: /* @__PURE__ */ jsx(FiAlertTriangle, {}) }), /* @__PURE__ */ jsx("span", { children: "Connection to the call service lost - reconnecting. Your call continues." })]
									}),
									mediaRecovery && !(mediaRecovery.phase === "failed" && camError) && /* @__PURE__ */ jsxs("div", {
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
									joinRetryPhase && /* @__PURE__ */ jsxs("div", {
										className: "hc-vc__reconnect-stalled-notice",
										children: [
											/* @__PURE__ */ jsx("span", { children: /* @__PURE__ */ jsx(FiAlertTriangle, {}) }),
											/* @__PURE__ */ jsx("span", { children: joinRetryPhase === "failed" ? "Couldn't rejoin the call." : "Reconnecting…" }),
											joinRetryPhase === "failed" && /* @__PURE__ */ jsx("button", {
												type: "button",
												className: "hc-vc__rx-btn-primary",
												onClick: retryJoinManually,
												children: "Retry"
											})
										]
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
												onClick: () => setEndCallConfirm(true),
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
									peerLeft && /* @__PURE__ */ jsxs("div", {
										className: "hc-vc__peer-left-notice",
										children: [/* @__PURE__ */ jsx("span", { children: /* @__PURE__ */ jsx(FiPhoneOff, {}) }), /* @__PURE__ */ jsxs("span", { children: [isDoctor ? "Patient" : "Doctor", " has left the call."] })]
									})
								]
							}),
							!isSelfViewMinimized && /* @__PURE__ */ jsxs("div", {
								ref: pipRef,
								className: `hc-vc__pip ${isCamOff && !isSwapped ? "hc-vc__pip--cam-off" : ""}`,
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
									isCamOff && !isSwapped && /* @__PURE__ */ jsx("div", {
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
							}),
							peerJoined && !isRemoteConnected && /* @__PURE__ */ jsxs("div", {
								className: "hc-vc__join-toast",
								children: [
									/* @__PURE__ */ jsx("span", { className: "hc-vc__join-dot" }),
									isDoctor ? "Patient" : "Doctor",
									" joined - connecting..."
								]
							})
						]
					}),
					chatOpen && /* @__PURE__ */ jsxs("div", {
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
									onClick: toggleChat,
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
										children: [
											/* @__PURE__ */ jsx("span", { children: /* @__PURE__ */ jsx(FiMessageSquare, {}) }),
											/* @__PURE__ */ jsx("p", { children: "No messages yet." }),
											/* @__PURE__ */ jsx("p", { children: "Share notes or files here during the call." })
										]
									}),
									messages.map((msg, i) => {
										const mine = msg.senderId === currentUser.id;
										return /* @__PURE__ */ jsxs("div", {
											className: `hc-vc__msg ${mine ? "hc-vc__msg--mine" : "hc-vc__msg--theirs"}`,
											children: [
												!mine && /* @__PURE__ */ jsx("div", {
													className: "hc-vc__msg-name",
													children: msg.senderName
												}),
												msg.fileUrl ? /* @__PURE__ */ jsx("div", {
													className: "hc-vc__msg-bubble hc-vc__msg-file",
													children: msg.fileType?.startsWith("image/") ? /* @__PURE__ */ jsxs("a", {
														href: msg.fileUrl,
														target: "_blank",
														rel: "noreferrer",
														className: "hc-vc__msg-img-link",
														children: [/* @__PURE__ */ jsx("img", {
															decoding: "async",
															src: msg.fileUrl,
															alt: msg.fileName,
															className: "hc-vc__msg-img"
														}), /* @__PURE__ */ jsx("span", {
															className: "hc-vc__msg-img-name",
															children: msg.fileName
														})]
													}) : /* @__PURE__ */ jsxs("a", {
														href: msg.fileUrl,
														target: "_blank",
														rel: "noreferrer",
														download: msg.fileName,
														className: "hc-vc__msg-file-row",
														children: [
															/* @__PURE__ */ jsx("span", {
																className: "hc-vc__msg-file-icon",
																children: msg.fileType?.includes("pdf") ? "📄" : msg.fileType?.includes("word") || msg.fileType?.includes("doc") ? "📝" : msg.fileType?.includes("sheet") || msg.fileType?.includes("excel") ? "📊" : "📎"
															}),
															/* @__PURE__ */ jsx("span", {
																className: "hc-vc__msg-file-name",
																children: msg.fileName
															}),
															/* @__PURE__ */ jsx("span", {
																className: "hc-vc__msg-file-dl",
																children: "↓"
															})
														]
													})
												}) : /* @__PURE__ */ jsx("div", {
													className: "hc-vc__msg-bubble",
													children: msg.text
												}),
												/* @__PURE__ */ jsx("div", {
													className: "hc-vc__msg-time",
													children: fmtTime(msg.createdAt)
												})
											]
										}, msg._localKey ?? i);
									}),
									/* @__PURE__ */ jsx("div", { ref: messagesEndRef })
								]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "hc-vc__chat-foot",
								children: [
									/* @__PURE__ */ jsx("input", {
										ref: fileInputRef,
										type: "file",
										accept: "image/*,.pdf,.doc,.docx,.txt,.xls,.xlsx",
										style: { display: "none" },
										onChange: handleFileChange
									}),
									/* @__PURE__ */ jsx("button", {
										className: "hc-vc__chat-attach",
										onClick: () => fileInputRef.current?.click(),
										disabled: uploadingFile,
										title: "Attach file",
										"aria-label": "Attach file",
										children: uploadingFile ? /* @__PURE__ */ jsx("span", { className: "hc-vc__attach-spin" }) : /* @__PURE__ */ jsx(FiPaperclip, {})
									}),
									/* @__PURE__ */ jsx("input", {
										className: "hc-vc__chat-input",
										type: "text",
										placeholder: "Type a message...",
										value: chatInput,
										onChange: (e) => setChatInput(e.target.value),
										onKeyDown: handleChatKey,
										maxLength: 500,
										autoComplete: "off"
									}),
									/* @__PURE__ */ jsx("button", {
										className: "hc-vc__chat-send",
										onClick: sendMessage,
										disabled: !chatInput.trim() || chatSendCoolingDown,
										title: "Send",
										"aria-label": "Send message",
										children: /* @__PURE__ */ jsx(FiSend, {})
									})
								]
							})
						]
					}),
					notesOpen && isDoctor && /* @__PURE__ */ jsxs("div", {
						className: "hc-vc__notes",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "hc-vc__notes-head",
								children: [/* @__PURE__ */ jsxs("div", {
									className: "hc-vc__notes-head-left",
									children: [/* @__PURE__ */ jsx("span", {
										className: "hc-vc__notes-icon",
										children: /* @__PURE__ */ jsx(FiFileText, {})
									}), /* @__PURE__ */ jsx("span", {
										className: "hc-vc__notes-title",
										children: "Consultation Notes"
									})]
								}), /* @__PURE__ */ jsx("button", {
									className: "hc-vc__notes-close-btn",
									onClick: toggleNotes,
									title: "Close notes",
									"aria-label": "Close notes",
									children: /* @__PURE__ */ jsx(FiX, {})
								})]
							}),
							/* @__PURE__ */ jsx("div", {
								className: "hc-vc__notes-meta",
								children: /* @__PURE__ */ jsx("span", { children: otherParty?.name || "Patient" })
							}),
							/* @__PURE__ */ jsx(VisitNoteEditor, {
								appointmentId,
								variant: "panel"
							}, appointmentId)
						]
					})
				]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "hc-vc__ctrlbar",
				children: /* @__PURE__ */ jsxs("div", {
					className: "hc-vc__ctrlbar-inner",
					children: [
						/* @__PURE__ */ jsxs("button", {
							className: `hc-vc__btn ${isMuted ? "hc-vc__btn--danger" : ""}`,
							onClick: toggleMute,
							disabled: !isReady,
							title: isMuted ? "Unmute" : "Mute microphone",
							children: [/* @__PURE__ */ jsx("span", {
								className: "hc-vc__btn-icon",
								children: isMuted ? /* @__PURE__ */ jsx(FiMicOff, {}) : /* @__PURE__ */ jsx(FiMic, {})
							}), /* @__PURE__ */ jsx("span", {
								className: "hc-vc__btn-label",
								children: isMuted ? "Unmute" : "Mute"
							})]
						}),
						/* @__PURE__ */ jsxs("button", {
							className: `hc-vc__btn ${isCamOff ? "hc-vc__btn--danger" : ""}`,
							onClick: toggleCamera,
							disabled: !isReady,
							title: isCamOff ? "Turn camera on" : "Turn camera off",
							children: [/* @__PURE__ */ jsx("span", {
								className: "hc-vc__btn-icon",
								children: isCamOff ? /* @__PURE__ */ jsx(FiVideoOff, {}) : /* @__PURE__ */ jsx(FiVideo, {})
							}), /* @__PURE__ */ jsx("span", {
								className: "hc-vc__btn-label",
								children: isCamOff ? "Cam On" : "Cam Off"
							})]
						}),
						!mobileControls && shareBtn,
						inCall && isDoctor && /* @__PURE__ */ jsxs("div", {
							className: "hc-vc__timer",
							children: [/* @__PURE__ */ jsx(FiClock, {}), /* @__PURE__ */ jsx("span", { children: fmtDuration(callDuration) })]
						}),
						!mobileControls && fullBtn,
						!mobileControls && hideBtn,
						/* @__PURE__ */ jsxs("button", {
							className: `hc-vc__btn ${chatOpen ? "hc-vc__btn--chat-on" : ""}`,
							onClick: toggleChat,
							title: "Chat",
							children: [
								/* @__PURE__ */ jsx("span", {
									className: "hc-vc__btn-icon",
									children: /* @__PURE__ */ jsx(FiMessageSquare, {})
								}),
								/* @__PURE__ */ jsx("span", {
									className: "hc-vc__btn-label",
									children: "Chat"
								}),
								unreadCount > 0 && !chatOpen && /* @__PURE__ */ jsx("span", {
									className: "hc-vc__badge",
									children: unreadCount > 9 ? "9+" : unreadCount
								})
							]
						}),
						!mobileControls && notesBtn,
						/* @__PURE__ */ jsxs("button", {
							className: "hc-vc__btn hc-vc__btn--end",
							onClick: () => setEndCallConfirm(true),
							disabled: completing,
							title: isDoctor ? "Leave or complete appointment" : "Leave call",
							children: [/* @__PURE__ */ jsx("span", {
								className: "hc-vc__btn-icon",
								children: completing ? /* @__PURE__ */ jsx(FiRefreshCw, {}) : /* @__PURE__ */ jsx(FiPhoneOff, {})
							}), /* @__PURE__ */ jsx("span", {
								className: "hc-vc__btn-label",
								children: completing ? "Completing..." : "Leave Call"
							})]
						}),
						mobileControls && /* @__PURE__ */ jsxs(CallMoreMenu, { children: [
							fullBtn,
							hideBtn,
							notesBtn
						] })
					]
				})
			}),
			camError && /* @__PURE__ */ jsxs("div", {
				className: "hc-vc__error-bar",
				children: [
					/* @__PURE__ */ jsx(FiAlertTriangle, {}),
					" ",
					camErrorReason || "Camera or microphone access denied. Check browser permissions and retry.",
					/* @__PURE__ */ jsx("button", {
						onClick: retryMediaPermissions,
						disabled: retryingMedia,
						style: {
							marginLeft: 12,
							padding: "4px 12px",
							borderRadius: 6,
							background: "#fff",
							color: "#dc2626",
							border: "none",
							fontWeight: 700,
							cursor: retryingMedia ? "not-allowed" : "pointer",
							opacity: retryingMedia ? .7 : 1
						},
						children: retryingMedia ? "Retrying..." : "Retry"
					})
				]
			}),
			apptClosedByOther && isDoctor && /* @__PURE__ */ jsxs("div", {
				className: "hc-vc__error-bar",
				children: [
					/* @__PURE__ */ jsx(FiAlertTriangle, {}),
					" ",
					apptClosedByOther,
					/* @__PURE__ */ jsx("button", {
						onClick: leaveCall,
						style: {
							marginLeft: 12,
							padding: "4px 12px",
							borderRadius: 6,
							background: "#fff",
							color: "#dc2626",
							border: "none",
							fontWeight: 700,
							cursor: "pointer"
						},
						children: "Leave Call"
					})
				]
			}),
			showRxModal && isDoctor && appt && /* @__PURE__ */ jsx(InCallPrescriptionModal, {
				appt,
				onClose: () => setShowRxModal(false),
				onSaved: handleRxSaved
			})
		]
	});
}
//#endregion
export { VideoCall as default };
