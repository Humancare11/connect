//#region src/utils/visitNoteDraft.js
var PREFIX = "hc-vne-draft-";
function backupOwner(token) {
	try {
		const part = String(token || "").split(".")[1];
		if (!part) return "anon";
		const json = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
		return String(json.id || "anon");
	} catch {
		return "anon";
	}
}
var KEY = (owner, appointmentId) => `${PREFIX}${owner}-${appointmentId}`;
function clearAllBackups(storage = globalThis.sessionStorage) {
	try {
		const keys = [];
		for (let i = 0; i < (storage?.length || 0); i += 1) keys.push(storage.key(i));
		keys.filter((k) => k && k.startsWith(PREFIX)).forEach((k) => storage.removeItem(k));
	} catch {}
}
function clearBackup(owner, appointmentId, storage = globalThis.sessionStorage) {
	try {
		storage?.removeItem(KEY(owner, appointmentId));
	} catch {}
}
/**
* Merge a freshly loaded server note with what the doctor already typed (before the load finished) and with the
* local backup of text that never reached the server (e.g. the connection dropped). Nothing typed is ever dropped:
* when the server has newer, different text in the same field, both are kept (server text first).
*
* @param server   fields as stored on the server
* @param typed    fields currently in the form
* @param touched  Set of keys the doctor edited before the load finished
* @param backup   { base: {key: serverValueWhenBackedUp}, value: {key: unsavedText} } or null
*/
function mergeLoaded(server, typed, touched = /* @__PURE__ */ new Set(), backup = null) {
	const out = { ...server };
	for (const key of Object.keys(server)) {
		const candidates = [];
		if (backup?.value && typeof backup.value[key] === "string" && backup.value[key] !== server[key]) {
			const sameBase = (backup.base?.[key] ?? "") === server[key];
			candidates.push({
				text: backup.value[key],
				replaces: sameBase
			});
		}
		if (touched.has(key) && typeof typed?.[key] === "string" && typed[key] !== server[key]) candidates.push({
			text: typed[key],
			replaces: false
		});
		let merged = server[key];
		for (const c of candidates) {
			if (!c.text.trim() || merged.includes(c.text)) continue;
			merged = c.replaces && merged === server[key] ? c.text : merged ? `${merged}\n${c.text}` : c.text;
		}
		out[key] = merged;
	}
	return out;
}
function diffFields(current, saved) {
	const diff = {};
	for (const key of Object.keys(saved)) if (current[key] !== saved[key]) diff[key] = current[key];
	return diff;
}
function readBackup(owner, appointmentId, storage = globalThis.sessionStorage) {
	try {
		const raw = storage?.getItem(KEY(owner, appointmentId));
		const parsed = raw ? JSON.parse(raw) : null;
		return parsed && typeof parsed === "object" && parsed.value ? parsed : null;
	} catch {
		return null;
	}
}
function writeBackup(owner, appointmentId, saved, current, storage = globalThis.sessionStorage) {
	try {
		const diff = diffFields(current, saved);
		const keys = Object.keys(diff);
		if (!keys.length) {
			storage?.removeItem(KEY(owner, appointmentId));
			return;
		}
		const base = {};
		for (const k of keys) base[k] = saved[k];
		storage?.setItem(KEY(owner, appointmentId), JSON.stringify({
			base,
			value: diff,
			at: Date.now()
		}));
	} catch {}
}
var isPermanentLoadError = (err) => {
	const status = err?.response?.status;
	return status >= 400 && status < 500 && ![
		401,
		408,
		429
	].includes(status);
};
var isFinalisedLockError = (err) => err?.response?.status === 409 && /finalised|visit note/i.test(String(err?.response?.data?.msg || ""));
//#endregion
export { isFinalisedLockError as a, readBackup as c, diffFields as i, writeBackup as l, clearAllBackups as n, isPermanentLoadError as o, clearBackup as r, mergeLoaded as s, backupOwner as t };
