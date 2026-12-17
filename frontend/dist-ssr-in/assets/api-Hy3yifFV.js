import axios from "axios";
//#region src/utils/binaryPayload.js
function isBinaryPayload(data) {
	if (!data || typeof data !== "object") return false;
	if (typeof Blob !== "undefined" && data instanceof Blob) return true;
	if (typeof ArrayBuffer !== "undefined" && (data instanceof ArrayBuffer || ArrayBuffer.isView(data))) return true;
	return false;
}
async function describeBlobError(err, fallback = "Download failed. Please try again.") {
	const res = err?.response;
	if (!res) return `${fallback} (${err?.message || "no response from the server"})`;
	let msg = "";
	try {
		const raw = typeof res.data?.text === "function" ? await res.data.text() : "";
		try {
			msg = JSON.parse(raw)?.msg || "";
		} catch {
			msg = "";
		}
		if (!msg && raw && !/^\s*</.test(raw)) msg = raw.trim().slice(0, 160);
	} catch {}
	const status = [res.status, res.statusText].filter(Boolean).join(" ");
	return `${msg || fallback}${status ? ` (HTTP ${status})` : ""}`;
}
//#endregion
//#region src/utils/uploadUrls.js
var UPLOAD_URL_RE = /^(https?:\/\/[^/]+)\/(?:api\/)?(uploads\/.+)$/;
var UPLOAD_PATH_RE = /^\/(?:api\/)?(uploads\/.+)$/;
var STRUCTURED_UPLOAD_KEY_RE = /^(uploads|doctors|patients|employee-tasks)\/.+$/;
var RAW_UPLOAD_KEY_FIELDS = new Set(["key", "storageKey"]);
var SITE_ORIGINS = new Set([
	"https://humancareconnect.co",
	"https://www.humancareconnect.co",
	"https://humancareconnect.in",
	"https://www.humancareconnect.in"
]);
var originOf = (value) => {
	try {
		return new URL(value).origin;
	} catch {
		return "";
	}
};
function createUploadUrlNormalizer(apiUrl, pageOrigin = "") {
	const apiBase = String(apiUrl || "").replace(/\/+$/, "");
	const apiOrigin = originOf(apiBase);
	const isOwnOrigin = (origin) => {
		if (!origin) return false;
		if (apiBase) return origin === apiOrigin;
		return origin === pageOrigin || SITE_ORIGINS.has(origin);
	};
	function normalize(data, fieldName = "") {
		if (!data) return data;
		if (typeof data === "string") {
			if (RAW_UPLOAD_KEY_FIELDS.has(fieldName)) return data;
			if (STRUCTURED_UPLOAD_KEY_RE.test(data)) return `${apiBase}/api/uploads/${data}`;
			const pathMatch = UPLOAD_PATH_RE.exec(data);
			if (pathMatch) return `${apiBase}/api/${pathMatch[pathMatch.length - 1]}`;
			const urlMatch = UPLOAD_URL_RE.exec(data);
			if (urlMatch && isOwnOrigin(originOf(data))) return `${apiBase}/api/${urlMatch[urlMatch.length - 1]}`;
			return data;
		}
		if (Array.isArray(data)) return data.map((item) => normalize(item, fieldName));
		if (typeof data === "object") {
			const out = {};
			for (const [k, v] of Object.entries(data)) out[k] = normalize(v, k);
			return out;
		}
		return data;
	}
	return normalize;
}
//#endregion
//#region src/utils/session.js
var SESSION_ACTIVITY_EVENT = "hc:session-activity";
var SESSION_EXPIRED_EVENT = "hc:session-expired";
var ROLE_TIMEOUT_MS = {
	admin: 1800 * 1e3,
	superadmin: 3600 * 1e3,
	doctor: 3600 * 1e3,
	user: 2700 * 1e3,
	employeeadmin: 1800 * 1e3,
	partner: 1800 * 1e3
};
var LOGOUT_PATH_BY_ROLE = {
	admin: "/adminauth",
	superadmin: "/adminauth",
	doctor: "/doctor-login",
	user: "/login",
	employeeadmin: "/employee-admin-login",
	partner: "/partner-login"
};
function getActiveSessionRole({ admin, doctor, user }) {
	if (admin) return admin.role === "superadmin" ? "superadmin" : "admin";
	if (doctor) return "doctor";
	if (user) return "user";
	return null;
}
function getLogoutRedirectPath(role) {
	return LOGOUT_PATH_BY_ROLE[role] || "/login";
}
var KEEP_ON_LOGOUT = ["hc-livechat-theme", "hcLiveChatSound"];
function clearClientSession() {
	if (typeof window === "undefined") return;
	try {
		const kept = KEEP_ON_LOGOUT.map((key) => [key, window.localStorage.getItem(key)]).filter(([, value]) => value !== null);
		window.localStorage.clear();
		window.sessionStorage.clear();
		kept.forEach(([key, value]) => window.localStorage.setItem(key, value));
	} catch (_err) {}
	const cookieNames = [
		"userToken",
		"userRefreshToken",
		"doctorToken",
		"doctorRefreshToken",
		"adminToken",
		"adminRefreshToken",
		"employeeAdminToken",
		"employeeAdminRefreshToken",
		"partnerToken",
		"partnerRefreshToken"
	];
	const expires = "Thu, 01 Jan 1970 00:00:00 GMT";
	cookieNames.forEach((name) => {
		document.cookie = `${name}=; path=/; expires=${expires};`;
		document.cookie = `${name}=; path=/; SameSite=None; Secure; expires=${expires};`;
	});
}
function dispatchSessionActivity() {
	if (typeof window === "undefined") return;
	window.dispatchEvent(new Event(SESSION_ACTIVITY_EVENT));
}
//#endregion
//#region src/api.js
var AUTH_BOOTSTRAP_URL_RE = /\/api\/(auth\/refresh|auth\/login|doctor\/login|auth\/[a-z-]*-login|auth\/google(-doctor)?)\b/;
var AUTH_ROLES = new Set([
	"user",
	"doctor",
	"admin",
	"superadmin",
	"paymentadmin",
	"employeeadmin",
	"partner"
]);
var TOKEN_ROLE_ALIASES = {
	superadmin: "admin",
	paymentadmin: "admin"
};
var authTokens = {
	user: {
		accessToken: "",
		refreshToken: ""
	},
	doctor: {
		accessToken: "",
		refreshToken: ""
	},
	admin: {
		accessToken: "",
		refreshToken: ""
	},
	employeeadmin: {
		accessToken: "",
		refreshToken: ""
	},
	partner: {
		accessToken: "",
		refreshToken: ""
	}
};
var activeAuthRole = "";
var normalizeAuthRole = (role = "") => {
	const value = String(role || "").toLowerCase();
	return TOKEN_ROLE_ALIASES[value] || value;
};
var inferAuthRoleFromUrl = (url = "") => {
	const value = String(url || "");
	if (value.startsWith("/api/doctor")) return "doctor";
	if (value.startsWith("/api/notes")) return "doctor";
	if (value === "/api/consultation-reports" || value.startsWith("/api/consultation-reports/doctor")) return "doctor";
	if (value.startsWith("/api/consultation-reports/mine")) return "user";
	if (value.startsWith("/api/consultation-reports/admin")) return "admin";
	if (value.startsWith("/api/appointments/doctor")) return "doctor";
	if (/^\/api\/appointments\/[^/]+\/(confirm|complete|cancel)\b/.test(value)) return "doctor";
	if (value.startsWith("/api/auth/google-doctor")) return "doctor";
	if (value.startsWith("/api/appointments/patient")) return "user";
	if (value.startsWith("/api/auth/me")) return "user";
	if (value.startsWith("/api/auth/logout")) return "user";
	if (value.startsWith("/api/auth/login") || value.startsWith("/api/auth/google")) return "user";
	if (value.startsWith("/api/auth/employee-admin")) return "employeeadmin";
	if (value.startsWith("/api/employee-admin")) return "employeeadmin";
	if (value.startsWith("/api/auth/partner")) return "partner";
	if (value.startsWith("/api/partner")) return "partner";
	if (value.startsWith("/api/admin") || value.startsWith("/api/superadmin") || value.startsWith("/api/auth/admin") || value.startsWith("/api/auth/payment-admin") || value.startsWith("/api/payments/admin") || value.startsWith("/api/pricing") || value.startsWith("/api/services")) return "admin";
	if (value.startsWith("/api/auth/refresh")) return activeAuthRole;
	return activeAuthRole;
};
var getRoleTokens = (role = "") => authTokens[normalizeAuthRole(role)] || null;
var api = axios.create({
	baseURL: "",
	withCredentials: true
});
function setAuthTokenForRole(role = "user", nextAccessToken = "", nextRefreshToken = "") {
	const normalizedRole = normalizeAuthRole(role);
	const tokens = getRoleTokens(normalizedRole);
	if (!tokens) return;
	tokens.accessToken = nextAccessToken || "";
	tokens.refreshToken = nextRefreshToken || "";
	activeAuthRole = normalizedRole;
}
function setUserAuthToken(nextAccessToken = "", nextRefreshToken = "", role = "user") {
	setAuthTokenForRole(role, nextAccessToken, nextRefreshToken);
}
function setActiveAuthRole(role = "") {
	const normalizedRole = normalizeAuthRole(role);
	if (normalizedRole) activeAuthRole = normalizedRole;
}
function clearAuthTokenForRole(role = "") {
	const normalizedRole = normalizeAuthRole(role);
	if (!normalizedRole) {
		Object.values(authTokens).forEach((tokens) => {
			tokens.accessToken = "";
			tokens.refreshToken = "";
		});
		activeAuthRole = "";
		return;
	}
	const tokens = getRoleTokens(normalizedRole);
	if (!tokens) return;
	tokens.accessToken = "";
	tokens.refreshToken = "";
	if (activeAuthRole === normalizedRole) activeAuthRole = "";
}
function clearUserAuthToken(role = "") {
	clearAuthTokenForRole(role);
}
function getUserAuthToken(role = activeAuthRole || "user") {
	return getRoleTokens(role)?.accessToken || "";
}
api.interceptors.request.use((config) => {
	dispatchSessionActivity();
	const url = config.url || "";
	const role = normalizeAuthRole(config.authRole || inferAuthRoleFromUrl(url));
	const tokens = getRoleTokens(role);
	const token = url.includes("/api/auth/refresh") ? tokens?.refreshToken : tokens?.accessToken;
	config.headers = config.headers || {};
	if (role && AUTH_ROLES.has(role)) config.headers["X-Auth-Role"] = role;
	if (token) config.headers.Authorization = `Bearer ${token}`;
	else delete config.headers.Authorization;
	return config;
});
var refreshPromisesByRole = /* @__PURE__ */ new Map();
api.interceptors.response.use((response) => {
	if (response.data?.accessToken) {
		const role = normalizeAuthRole(response.data.role || response.data.user?.role || response.data.doctor && "doctor") || normalizeAuthRole(response.config?.authRole || inferAuthRoleFromUrl(response.config?.url || ""));
		const currentRefreshToken = getRoleTokens(role)?.refreshToken || "";
		setAuthTokenForRole(role, response.data.accessToken, response.data.refreshToken || currentRefreshToken);
	}
	if (response.data && !response.config?.skipUrlNormalize && !isBinaryPayload(response.data)) response.data = _deepNormalizeUrls(response.data);
	return response;
}, async (error) => {
	const original = error.config;
	const status = error.response?.status;
	const url = original?.url || "";
	if (status === 401 && original && !original._retry && !original.skipAuthRefresh && !AUTH_BOOTSTRAP_URL_RE.test(url)) {
		const role = normalizeAuthRole(original.authRole || inferAuthRoleFromUrl(url));
		if (!role) return Promise.reject(error);
		original._retry = true;
		if (!refreshPromisesByRole.has(role)) refreshPromisesByRole.set(role, api.post("/api/auth/refresh", null, {
			authRole: role,
			skipAuthRefresh: true
		}).then((res) => {
			setAuthTokenForRole(role, res.data?.accessToken, res.data?.refreshToken);
			return res;
		}).finally(() => refreshPromisesByRole.delete(role)));
		try {
			await refreshPromisesByRole.get(role);
			return api(original);
		} catch {
			clearAuthTokenForRole(role);
			window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT, { detail: { role } }));
		}
	}
	return Promise.reject(error);
});
var _deepNormalizeUrls = createUploadUrlNormalizer("", typeof window !== "undefined" ? window.location.origin : "");
function normalizeFileUrl(url) {
	return _deepNormalizeUrls(url);
}
//#endregion
export { setActiveAuthRole as a, SESSION_ACTIVITY_EVENT as c, dispatchSessionActivity as d, getActiveSessionRole as f, normalizeFileUrl as i, SESSION_EXPIRED_EVENT as l, describeBlobError as m, clearUserAuthToken as n, setUserAuthToken as o, getLogoutRedirectPath as p, getUserAuthToken as r, ROLE_TIMEOUT_MS as s, api as t, clearClientSession as u };
