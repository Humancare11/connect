import { t as api } from "./api-Hy3yifFV.js";
import { createContext, useContext, useEffect, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/api/emailApi.js
var BASE = "/api/admin/email";
var RAW = { skipUrlNormalize: true };
var emailApi = {
	mailboxes: () => api.get(`${BASE}/mailboxes`, RAW).then((r) => r.data),
	admins: () => api.get(`${BASE}/admins`, RAW).then((r) => r.data),
	list: (params = {}) => api.get(`${BASE}/messages`, {
		params,
		...RAW
	}).then((r) => r.data),
	get: (id) => api.get(`${BASE}/messages/${id}`, RAW).then((r) => r.data),
	recordView: (id) => api.post(`${BASE}/messages/${id}/view`, null, RAW).then((r) => r.data),
	send: (formData) => api.post(`${BASE}/send`, formData, RAW).then((r) => r.data),
	reply: (id, formData) => api.post(`${BASE}/messages/${id}/reply`, formData, RAW).then((r) => r.data),
	signatureImageBlob: (id) => api.get(`${BASE}/messages/${id}/signature-image`, {
		responseType: "blob",
		...RAW
	}).then((r) => r.data),
	markSpam: (id) => api.post(`${BASE}/messages/${id}/spam`, null, RAW).then((r) => r.data),
	notSpam: (id) => api.post(`${BASE}/messages/${id}/not-spam`, null, RAW).then((r) => r.data),
	async downloadAttachment(attachment) {
		const res = await api.get(`${BASE}/attachments/${attachment.id}`, {
			responseType: "blob",
			...RAW
		});
		const url = URL.createObjectURL(res.data);
		const link = document.createElement("a");
		link.href = url;
		link.download = attachment.filename;
		document.body.appendChild(link);
		link.click();
		link.remove();
		setTimeout(() => URL.revokeObjectURL(url), 1e4);
	}
};
var SIGNATURE_BASE = "/api/admin/email/signatures";
var signaturesApi = {
	get: () => api.get(SIGNATURE_BASE, RAW).then((r) => r.data),
	setAutoAdd: (autoAdd) => api.patch(SIGNATURE_BASE, { autoAdd }, RAW).then((r) => r.data),
	uploadImage: (file) => {
		const fd = new FormData();
		fd.append("image", file);
		return api.put(`${SIGNATURE_BASE}/image`, fd, RAW).then((r) => r.data);
	},
	removeImage: () => api.delete(`${SIGNATURE_BASE}/image`, RAW).then((r) => r.data),
	imageBlob: () => api.get(`${SIGNATURE_BASE}/image`, {
		responseType: "blob",
		...RAW
	}).then((r) => r.data)
};
var MAILBOX_BASE = "/api/superadmin/email/mailboxes";
var mailIdsApi = {
	list: () => api.get(MAILBOX_BASE, RAW).then((r) => r.data),
	check: (address) => api.post(`${MAILBOX_BASE}/check`, { address }, RAW).then((r) => r.data),
	add: (payload) => api.post(MAILBOX_BASE, payload, RAW).then((r) => r.data),
	update: (id, patch) => api.patch(`${MAILBOX_BASE}/${id}`, patch, RAW).then((r) => r.data)
};
var SETTINGS_BASE = "/api/superadmin/email/settings";
var trackingSettingsApi = {
	get: () => api.get(SETTINGS_BASE, RAW).then((r) => r.data),
	update: (patch) => api.patch(SETTINGS_BASE, patch, RAW).then((r) => r.data),
	addOptOut: (address, note) => api.post(`${SETTINGS_BASE}/opt-outs`, {
		address,
		note
	}, RAW).then((r) => r.data),
	removeOptOut: (id) => api.delete(`${SETTINGS_BASE}/opt-outs/${id}`, RAW).then((r) => r.data)
};
function apiMessage(err, fallback = "Something went wrong. Please try again.") {
	return err?.response?.data?.msg || fallback;
}
//#endregion
//#region src/pages/admin/email/useAuthImage.js
function useAuthImage(load, key) {
	const [state, setState] = useState({
		url: "",
		failed: false
	});
	useEffect(() => {
		if (!key) {
			setState({
				url: "",
				failed: false
			});
			return;
		}
		let cancelled = false;
		let objectUrl = "";
		setState({
			url: "",
			failed: false
		});
		Promise.resolve().then(load).then((blob) => {
			if (cancelled) return;
			if (!blob) {
				setState({
					url: "",
					failed: true
				});
				return;
			}
			objectUrl = URL.createObjectURL(blob);
			setState({
				url: objectUrl,
				failed: false
			});
		}).catch(() => {
			if (!cancelled) setState({
				url: "",
				failed: true
			});
		});
		return () => {
			cancelled = true;
			if (objectUrl) URL.revokeObjectURL(objectUrl);
		};
	}, [key]);
	return state;
}
//#endregion
//#region src/pages/admin/email/SignatureView.jsx
function shownSize({ width, height, displayWidth, displayHeight }) {
	if (displayWidth && displayHeight) return {
		width: displayWidth,
		height: displayHeight
	};
	const w = Math.min(420, width);
	return {
		width: w,
		height: Math.round(w * height / width)
	};
}
function AuthImage({ load, cacheKey, width, height, alt, className, maxWidth }) {
	const { url, failed } = useAuthImage(load, cacheKey);
	if (url) return /* @__PURE__ */ jsx("img", {
		className,
		src: url,
		alt,
		width,
		height,
		style: maxWidth ? { maxWidth } : void 0
	});
	return /* @__PURE__ */ jsx("div", {
		className: `${className} sg-img-wait`,
		style: {
			width: Math.min(width, maxWidth || width),
			height: 40
		},
		role: failed ? "alert" : void 0,
		children: failed ? "The image could not be loaded." : ""
	});
}
function SignatureImage({ signature, className = "sg-img", maxWidth, alt = "Signature" }) {
	if (!signature?.image) return null;
	const { bytes } = signature.image;
	const { width, height } = shownSize(signature.image);
	return /* @__PURE__ */ jsx(AuthImage, {
		load: () => signaturesApi.imageBlob(),
		cacheKey: `${signature.updatedAt}:${bytes}`,
		width,
		height,
		alt,
		className,
		maxWidth
	});
}
function SentSignatureImage({ messageId, image, className = "sg-img" }) {
	return /* @__PURE__ */ jsx(AuthImage, {
		load: () => emailApi.signatureImageBlob(messageId),
		cacheKey: `${messageId}:${image.width}x${image.height}`,
		width: shownSize(image).width,
		height: shownSize(image).height,
		alt: image.alt || "Signature",
		className
	});
}
//#endregion
//#region src/pages/admin/email/emailUtils.js
var EMAIL_BASE = "/admin-dashboard/email";
var FOLDERS = [
	{
		id: "inbox",
		label: "Received"
	},
	{
		id: "sent",
		label: "Sent"
	},
	{
		id: "spam",
		label: "Spam"
	},
	{
		id: "all",
		label: "All mail"
	}
];
var FOLDER_IDS = FOLDERS.map((f) => f.id);
var withMb = (path, mb, extra = "") => {
	const params = new URLSearchParams(extra);
	if (mb) params.set("mb", mb);
	const qs = params.toString();
	return qs ? `${path}?${qs}` : path;
};
var folderPath = (folder, mb, extra) => withMb(`${EMAIL_BASE}/${folder}`, mb, extra);
var messagePath = (id, mb) => withMb(`${EMAIL_BASE}/mail/${id}`, mb);
var EmailShellContext = createContext(null);
var useEmailShell = () => useContext(EmailShellContext);
var AVATAR_COLORS = [
	"#2f6fd0",
	"#b2457e",
	"#7a5ac8",
	"#c0711a",
	"#0d7a6f",
	"#b4372f",
	"#5b6bc0",
	"#2e7d32"
];
function hashColor(key) {
	let h = 0;
	for (const ch of String(key || "")) h = h * 31 + ch.charCodeAt(0) >>> 0;
	return AVATAR_COLORS[h % AVATAR_COLORS.length];
}
function initials(name) {
	return String(name || "?").split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "?";
}
var firstName = (name) => String(name || "").split(/\s+/)[0] || "Someone";
var roleLabel = (role) => role === "superadmin" ? "Super Admin" : role === "admin" ? "Admin" : "";
var personLabel = (p) => p?.name && p.name.trim() || p?.address || "Unknown";
var OUTSIDE_LABEL = "Gmail";
var OUTSIDE_NOTE = "Sent from the Gmail website, outside the dashboard";
var recipientsLabel = (list = []) => list.length ? `${personLabel(list[0])}${list.length > 1 ? ` +${list.length - 1}` : ""}` : "";
var sameDay = (a, b) => a.toDateString() === b.toDateString();
function fmtTime(value) {
	const d = new Date(value);
	return sameDay(d, /* @__PURE__ */ new Date()) ? d.toLocaleTimeString("en-IN", {
		hour: "numeric",
		minute: "2-digit"
	}) : d.toLocaleDateString("en-IN", {
		day: "numeric",
		month: "short"
	});
}
var fmtFull = (value) => new Date(value).toLocaleString("en-IN", {
	weekday: "short",
	day: "numeric",
	month: "short",
	hour: "numeric",
	minute: "2-digit"
});
function dateFromPreset(preset, now = /* @__PURE__ */ new Date()) {
	if (preset === "today") return new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
	if (preset === "7d") return (/* @__PURE__ */ new Date(now.getTime() - 7 * 864e5)).toISOString();
	if (preset === "month") return new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
}
var fmtSize = (n) => n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`;
function extClass(name) {
	const e = String(name).split(".").pop().toLowerCase();
	if (e === "pdf") return "pdf";
	if ([
		"png",
		"jpg",
		"jpeg",
		"gif",
		"webp"
	].includes(e)) return "img";
	if (["doc", "docx"].includes(e)) return "doc";
	if ([
		"xls",
		"xlsx",
		"csv"
	].includes(e)) return "xls";
	return "oth";
}
var ALLOWED_EXTENSIONS = [
	"jpg",
	"jpeg",
	"png",
	"gif",
	"webp",
	"pdf",
	"txt",
	"csv",
	"doc",
	"docx",
	"xls",
	"xlsx",
	"ppt",
	"pptx",
	"zip"
];
var ACCEPT_ATTR = ALLOWED_EXTENSIONS.map((e) => `.${e}`).join(",");
function addFiles(current, incoming) {
	const next = [...current];
	for (const file of incoming) {
		const ext = file.name.split(".").pop().toLowerCase();
		if (!ALLOWED_EXTENSIONS.includes(ext)) return {
			files: current,
			error: `"${file.name}": this file type is not allowed.`
		};
		if (file.size > 10485760) return {
			files: current,
			error: `"${file.name}" is larger than 10 MB.`
		};
		next.push(file);
	}
	if (next.length > 10) return {
		files: current,
		error: `You can attach up to 10 files.`
	};
	if (next.reduce((n, f) => n + f.size, 0) > 18874368) return {
		files: current,
		error: "Attachments are over 18 MB in total."
	};
	return {
		files: next,
		error: ""
	};
}
var EMAIL_RE = /^[^\s@<>(),;:"[\]\\]+@[^\s@<>(),;:"[\]\\]+\.[^\s@<>(),;:"[\]\\]+$/;
var newRequestId = () => typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
var READ_LABELS = {
	replied: "Replied",
	downloaded: "Downloaded",
	clicked: "Clicked",
	receipt: "Read receipt",
	opened: "Opened",
	opened_apple: "Opened (Apple — may be automatic)",
	pending: "Not opened yet",
	automated: "Only automatic loads seen",
	unavailable: "Tracking unavailable"
};
var TRACKING_FILTER_OPTIONS = Object.entries(READ_LABELS);
var READ_STATUS_HELP = [
	["replied", "The client answered in the same conversation. The strongest sign. It says nothing about whether other recipients read it."],
	["downloaded", "Someone used a secure download link. A security scanner is ignored, but one that looks like a normal browser from an unknown address can still count."],
	["clicked", "Someone used a link in the mail. Scanners that open every link at delivery are filtered, but a scanner we do not know can still count."],
	["receipt", "The recipient's mail app confirmed the mail was displayed. Very few mail apps ever send this, and the recipient can decline."],
	["opened", "The recipient's mail app loaded the tracking image. Not proof the mail was read: a preview, a scanner or an image-loading setting can do it."],
	["opened_apple", "Apple Mail loads images by itself on the recipient's behalf. It may not mean the mail was opened. Never shown as a plain Opened."],
	["pending", "Nothing has loaded the image. The mail may be unopened, or the recipient's mail app blocks images (common in Outlook and many company mailboxes)."],
	["automated", "Only security scanners, previews or prefetch loaded the image. The recipient may or may not have opened it."],
	["unavailable", "Tracking was not on for this mail (switched off, opted out, sent from Gmail, or older mail), so nothing can be said."]
].map(([key, text]) => ({
	key,
	label: READ_LABELS[key],
	text
}));
var TRACKING_REASONS = {
	tracking_off: "Open tracking was not switched on when this mail was sent.",
	mail_off: "Tracking was switched off for this mail.",
	internal_recipients: "Sent to a company address while “Track mail to company addresses” was switched off.",
	opted_out: "A recipient has opted out of tracking.",
	outside_dashboard: "Sent from Gmail, outside the dashboard."
};
var INTERNAL_NOTE = "Includes our own staff. An open may be a colleague, not the client.";
function internalCaveat(addresses, tracking) {
	if (!tracking?.available || tracking.trackInternal === false) return "";
	const domain = `@${String(tracking.companyDomain || "").toLowerCase()}`;
	if (domain === "@") return "";
	return addresses.some((a) => String(a || "").trim().toLowerCase().replace(/>$/, "").endsWith(domain)) ? INTERNAL_NOTE : "";
}
var times = (s) => {
	const n = s.count > 1 ? `${s.count}× · ` : "";
	const last = s.last && s.last !== s.first ? `, last ${fmtFull(s.last)}` : "";
	return `${n}${s.first ? `first ${fmtFull(s.first)}` : "recorded"}${last}`;
};
function signalRows(sig = {}) {
	const rows = [];
	if (sig.replied) rows.push({
		label: "Replied",
		text: sig.replied.at ? fmtFull(sig.replied.at) : "The recipient replied"
	});
	if (sig.downloaded) rows.push({
		label: "Downloaded",
		text: times(sig.downloaded)
	});
	if (sig.clicked) rows.push({
		label: "Clicked",
		text: times(sig.clicked)
	});
	if (sig.receipt) {
		const when = sig.receipt.at ? fmtFull(sig.receipt.at) : "Received";
		rows.push({
			label: "Read receipt",
			text: sig.receipt.by ? `${when} · ${sig.receipt.by}` : when
		});
	}
	if (sig.opened) rows.push({
		label: "Opened",
		text: times(sig.opened)
	});
	if (sig.openedApple) rows.push({
		label: "Opened (Apple)",
		text: times(sig.openedApple)
	});
	return rows;
}
function trackingInfo(t) {
	if (!t) return null;
	const rows = signalRows(t.signals);
	if (t.receiptRequested && !t.signals?.receipt) rows.push({
		label: "Read receipt",
		text: "Requested, none received (most mail apps never send one)"
	});
	const status = t.readStatus || "unavailable";
	const who = t.multiRecipient ? " We cannot tell which recipient did it." : "";
	const staff = t.includesInternal ? " One recipient is a company address, so this may be a colleague rather than the client." : "";
	const DETAIL = {
		replied: "The recipient replied to this mail.",
		downloaded: `A recipient used a download link.${who}`,
		clicked: `A recipient used a link in the mail.${who}`,
		receipt: "The recipient's mail app confirmed the mail was displayed.",
		opened: `The recipient's mail app loaded the tracking image, so it isn't proof the mail was read.${who}${staff}`,
		opened_apple: "Apple Mail loads images automatically on the recipient's behalf (Mail Privacy Protection), so this may not mean the mail was opened.",
		pending: "Nothing has loaded the image. The mail may be unopened, or their mail app blocks images.",
		automated: "A security scanner, preview or mail-app prefetch loaded the image. The recipient may or may not have opened it."
	};
	if (status === "unavailable") return {
		kind: "na",
		text: READ_LABELS.unavailable,
		detail: TRACKING_REASONS[t.reason] || "Tracking is not available for this mail.",
		rows
	};
	let text = READ_LABELS[status];
	if (status === "opened") {
		if (t.multiRecipient) text = "Opened (by at least one recipient)";
		if (t.includesInternal) text = "Opened (may include our own staff)";
	}
	return {
		kind: status,
		text,
		detail: DETAIL[status],
		rows
	};
}
var POLL_MS = 45e3;
var POLL_MS_LIVE = 9e4;
var livePush = false;
var setLivePush = (on) => {
	livePush = Boolean(on);
};
var pollMs = () => livePush ? POLL_MS_LIVE : POLL_MS;
//#endregion
//#region src/pages/admin/email/EmailParts.jsx
var PATHS = {
	inbox: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("path", { d: "M3 13h5l2 3h4l2-3h5" }), /* @__PURE__ */ jsx("path", { d: "M5.5 5h13L21 13v6H3v-6z" })] }),
	sent: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("path", { d: "M21 3 10 14" }), /* @__PURE__ */ jsx("path", { d: "m21 3-7 18-4-7-7-4z" })] }),
	spam: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("path", { d: "M12 3 3 20h18z" }), /* @__PURE__ */ jsx("path", { d: "M12 10v4M12 17h.01" })] }),
	all: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("rect", {
		x: "3",
		y: "4",
		width: "18",
		height: "16",
		rx: "2"
	}), /* @__PURE__ */ jsx("path", { d: "M3 10h18" })] }),
	back: /* @__PURE__ */ jsx("path", { d: "M19 12H5M12 19l-7-7 7-7" }),
	reply: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("path", { d: "M9 14 4 9l5-5" }), /* @__PURE__ */ jsx("path", { d: "M4 9h10a6 6 0 0 1 6 6v4" })] }),
	clip: /* @__PURE__ */ jsx("path", { d: "m21 11-8.6 8.6a5 5 0 0 1-7-7L14 4a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4L15.5 7" }),
	open: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("path", { d: "M3 9l9-6 9 6v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" }), /* @__PURE__ */ jsx("path", { d: "m3 9 9 6 9-6" })] }),
	eye: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("path", { d: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" }), /* @__PURE__ */ jsx("circle", {
		cx: "12",
		cy: "12",
		r: "3"
	})] }),
	filter: /* @__PURE__ */ jsx("path", { d: "M3 5h18M6 12h12M10 19h4" }),
	search: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("circle", {
		cx: "11",
		cy: "11",
		r: "7"
	}), /* @__PURE__ */ jsx("path", { d: "m20 20-3.5-3.5" })] }),
	compose: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("path", { d: "M12 20h9" }), /* @__PURE__ */ jsx("path", { d: "M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" })] }),
	mailbox: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("rect", {
		x: "3",
		y: "5",
		width: "18",
		height: "14",
		rx: "2"
	}), /* @__PURE__ */ jsx("path", { d: "m3 7 9 6 9-6" })] }),
	expand: /* @__PURE__ */ jsx("path", { d: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" }),
	refresh: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("path", { d: "M21 12a9 9 0 1 1-3-6.7" }), /* @__PURE__ */ jsx("path", { d: "M21 4v5h-5" })] }),
	upload: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("path", { d: "M12 16V4M7 9l5-5 5 5" }), /* @__PURE__ */ jsx("path", { d: "M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" })] }),
	lock: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("rect", {
		x: "5",
		y: "11",
		width: "14",
		height: "9",
		rx: "2"
	}), /* @__PURE__ */ jsx("path", { d: "M8 11V8a4 4 0 0 1 8 0v3" })] })
};
function Icon({ name, size = 20 }) {
	return /* @__PURE__ */ jsx("svg", {
		className: "em-ico",
		width: size,
		height: size,
		viewBox: "0 0 24 24",
		"aria-hidden": "true",
		children: PATHS[name]
	});
}
function Avatar({ name, colorKey, large = false, external = false }) {
	const label = external ? initials(String(name || "?").split(" ").slice(0, 2).join(" ")) : initials(name);
	return /* @__PURE__ */ jsx("span", {
		className: `em-av${large ? " lg" : ""}`,
		style: { background: external ? "#6b7f80" : hashColor(colorKey || name) },
		"aria-hidden": "true",
		children: label
	});
}
function MailboxChip({ mailbox, full = false }) {
	if (!mailbox) return null;
	return /* @__PURE__ */ jsxs("span", {
		className: "em-mbox",
		title: mailbox.address,
		style: {
			color: mailbox.color,
			background: `${mailbox.color}1f`
		},
		children: [
			/* @__PURE__ */ jsx(Icon, {
				name: "mailbox",
				size: 14
			}),
			mailbox.displayName,
			full && /* @__PURE__ */ jsx("small", { children: mailbox.address })
		]
	});
}
function GmailMark({ large = false, small = false, title = "Sent from the Gmail website" }) {
	return /* @__PURE__ */ jsx("span", {
		className: `em-gm${large ? " lg" : ""}${small ? " sm" : ""}`,
		title,
		"aria-hidden": "true",
		children: "G"
	});
}
function FirstViewed({ firstViewed, readInGmail = false }) {
	if (!firstViewed && readInGmail) return /* @__PURE__ */ jsxs("span", {
		className: "em-m seen",
		title: "Read in Gmail by someone on the team. Gmail does not say who.",
		children: [/* @__PURE__ */ jsx(GmailMark, {
			small: true,
			title: "Read in Gmail"
		}), "Read in Gmail"]
	});
	if (!firstViewed) return /* @__PURE__ */ jsxs("span", {
		className: "em-m none",
		children: [/* @__PURE__ */ jsx(Icon, {
			name: "eye",
			size: 14
		}), "Not viewed"]
	});
	return /* @__PURE__ */ jsxs("span", {
		className: "em-m seen",
		title: `First viewed by ${firstViewed.by.name}, ${fmtFull(firstViewed.at)}`,
		children: [/* @__PURE__ */ jsx(Icon, {
			name: "eye",
			size: 14
		}), firstName(firstViewed.by.name)]
	});
}
var STRONG = new Set([
	"replied",
	"downloaded",
	"clicked",
	"receipt",
	"opened"
]);
function TrackingBadge({ tracking }) {
	const info = trackingInfo(tracking);
	if (!info || info.kind === "na") return null;
	const short = {
		opened_apple: "Opened (Apple)",
		pending: "Not opened yet",
		automated: "Auto load only"
	};
	const n = info.kind === "opened" && tracking.openCount > 1 ? ` · ${tracking.openCount}×` : "";
	return /* @__PURE__ */ jsxs("span", {
		className: `em-m ${STRONG.has(info.kind) ? "open" : "none"}`,
		title: `${info.text}. ${info.detail}`,
		children: [/* @__PURE__ */ jsx(Icon, {
			name: "open",
			size: 14
		}), (short[info.kind] || info.text) + n]
	});
}
function SignatureStrip({ field }) {
	const { signature, loading, use, setUse } = field;
	if (loading) return null;
	const href = "/admin-dashboard/email/settings/my-signature";
	if (!signature?.image) return /* @__PURE__ */ jsxs("div", {
		className: "em-sigstrip",
		children: [/* @__PURE__ */ jsx("span", {
			className: "em-sub",
			children: "No signature yet."
		}), /* @__PURE__ */ jsx("a", {
			className: "em-sig-link",
			href,
			target: "_blank",
			rel: "noreferrer",
			children: "Upload one"
		})]
	});
	return /* @__PURE__ */ jsxs("div", {
		className: `em-sigstrip has-image${use ? "" : " off"}`,
		children: [/* @__PURE__ */ jsxs("div", {
			className: "em-sigstrip-top",
			children: [/* @__PURE__ */ jsxs("label", {
				className: "em-trkopt",
				children: [/* @__PURE__ */ jsx("input", {
					type: "checkbox",
					checked: use,
					onChange: (e) => setUse(e.target.checked)
				}), "Add my signature"]
			}), /* @__PURE__ */ jsx("a", {
				className: "em-sig-link",
				href,
				target: "_blank",
				rel: "noreferrer",
				children: "Change"
			})]
		}), /* @__PURE__ */ jsx(SignatureImage, {
			signature,
			className: "sg-img sg-thumb",
			maxWidth: 420
		})]
	});
}
var SECURE_LINKS_WARNING = "Don't use for medical reports, prescriptions or ID documents — anyone with the link can download until it expires.";
function SecureLinksToggle({ checked, onChange, days }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "em-securebox",
		children: [/* @__PURE__ */ jsxs("label", {
			className: "em-trkopt",
			children: [
				/* @__PURE__ */ jsx("input", {
					type: "checkbox",
					checked,
					onChange: (e) => onChange(e.target.checked)
				}),
				"Send attachments as secure links",
				days ? /* @__PURE__ */ jsxs("small", {
					className: "em-sub",
					children: [
						" · expire after ",
						days,
						" day",
						days === 1 ? "" : "s"
					]
				}) : null
			]
		}), /* @__PURE__ */ jsx("small", {
			className: "em-trkwarn em-securewarn",
			children: SECURE_LINKS_WARNING
		})]
	});
}
function shortUrl(url) {
	try {
		const u = new URL(url);
		const path = u.pathname === "/" ? "" : u.pathname;
		const text = `${u.host}${path}${u.search ? "?…" : ""}`;
		return text.length > 70 ? `${text.slice(0, 69)}…` : text;
	} catch {
		return String(url).slice(0, 70);
	}
}
function TrackingNote({ tracking }) {
	const info = trackingInfo(tracking);
	if (!info) return null;
	return /* @__PURE__ */ jsxs("div", {
		className: "em-trkbox",
		"aria-label": "Read status",
		children: [
			/* @__PURE__ */ jsx("span", {
				className: "em-views-h",
				children: "Read status"
			}),
			/* @__PURE__ */ jsx("span", {
				className: `em-tag em-trk em-trk-${info.kind}`,
				children: info.text
			}),
			/* @__PURE__ */ jsx("small", {
				className: "em-sub",
				children: info.detail
			}),
			tracking.files?.length > 0 && /* @__PURE__ */ jsx("ul", {
				className: "em-trk-rows em-trk-links",
				"aria-label": "Secure download links",
				children: tracking.files.map((f) => /* @__PURE__ */ jsxs("li", { children: [
					/* @__PURE__ */ jsx("b", { children: f.count > 0 ? `${f.count}× downloaded` : "Not downloaded" }),
					/* @__PURE__ */ jsx("span", {
						title: f.filename,
						children: f.filename
					}),
					/* @__PURE__ */ jsxs("small", {
						className: "em-sub",
						children: [
							f.expired ? " · link expired " : " · link valid until ",
							fmtFull(f.expiresAt),
							f.last ? ` · last download ${fmtFull(f.last)}` : ""
						]
					})
				] }, f.index))
			}),
			tracking.links?.length > 0 && /* @__PURE__ */ jsx("ul", {
				className: "em-trk-rows em-trk-links",
				"aria-label": "Tracked links",
				children: tracking.links.map((l) => /* @__PURE__ */ jsxs("li", { children: [
					/* @__PURE__ */ jsx("b", {
						title: l.url,
						children: l.count > 0 ? `${l.count}×` : "Not clicked"
					}),
					/* @__PURE__ */ jsx("span", {
						title: l.url,
						children: shortUrl(l.url)
					}),
					l.last ? /* @__PURE__ */ jsxs("small", {
						className: "em-sub",
						children: [" · last ", fmtFull(l.last)]
					}) : null
				] }, l.index))
			}),
			/* @__PURE__ */ jsxs("details", {
				className: "em-trkhelp",
				children: [
					/* @__PURE__ */ jsx("summary", { children: "What do these statuses mean?" }),
					/* @__PURE__ */ jsx("ul", { children: READ_STATUS_HELP.map((h) => /* @__PURE__ */ jsxs("li", { children: [
						/* @__PURE__ */ jsx("b", { children: h.label }),
						" — ",
						h.text
					] }, h.key)) }),
					/* @__PURE__ */ jsx("p", {
						className: "em-sub",
						children: "The strongest signal wins. None of them proves a person read the mail."
					})
				]
			}),
			info.rows.length > 0 && /* @__PURE__ */ jsx("ul", {
				className: "em-trk-rows",
				children: info.rows.map((r) => /* @__PURE__ */ jsxs("li", { children: [
					/* @__PURE__ */ jsx("b", { children: r.label }),
					" ",
					/* @__PURE__ */ jsx("span", { children: r.text })
				] }, r.label))
			})
		]
	});
}
function AttachmentList({ items, onOpen, onRemove }) {
	if (!items?.length) return null;
	return /* @__PURE__ */ jsx("div", {
		className: "em-atts",
		children: items.map((f, i) => {
			const name = f.filename || f.name;
			return /* @__PURE__ */ jsxs("div", {
				className: "em-att",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: `em-ext ${extClass(name)}`,
						children: name.split(".").pop().toUpperCase().slice(0, 4)
					}),
					onOpen ? /* @__PURE__ */ jsxs("button", {
						type: "button",
						className: "em-att-main",
						onClick: () => onOpen(f),
						title: `Download ${name}`,
						children: [/* @__PURE__ */ jsx("span", {
							className: "em-att-nm",
							children: name
						}), /* @__PURE__ */ jsx("span", {
							className: "em-att-sz",
							children: fmtSize(f.size)
						})]
					}) : /* @__PURE__ */ jsxs("span", {
						className: "em-att-main",
						children: [/* @__PURE__ */ jsx("span", {
							className: "em-att-nm",
							children: name
						}), /* @__PURE__ */ jsx("span", {
							className: "em-att-sz",
							children: fmtSize(f.size)
						})]
					}),
					onRemove && /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "em-att-rm",
						onClick: () => onRemove(i),
						"aria-label": `Remove ${name}`,
						children: "×"
					})
				]
			}, f.id || `${name}-${i}`);
		})
	});
}
//#endregion
export { pollMs as A, mailIdsApi as B, fmtFull as C, messagePath as D, internalCaveat as E, useEmailShell as F, trackingSettingsApi as H, SentSignatureImage as I, SignatureImage as L, roleLabel as M, setLivePush as N, newRequestId as O, trackingInfo as P, apiMessage as R, firstName as S, folderPath as T, signaturesApi as V, OUTSIDE_LABEL as _, Icon as a, addFiles as b, SignatureStrip as c, ACCEPT_ATTR as d, EMAIL_BASE as f, FOLDER_IDS as g, FOLDERS as h, GmailMark as i, recipientsLabel as j, personLabel as k, TrackingBadge as l, EmailShellContext as m, Avatar as n, MailboxChip as o, EMAIL_RE as p, FirstViewed as r, SecureLinksToggle as s, AttachmentList as t, TrackingNote as u, OUTSIDE_NOTE as v, fmtTime as w, dateFromPreset as x, TRACKING_FILTER_OPTIONS as y, emailApi as z };
