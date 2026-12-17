import { a as setActiveAuthRole, c as SESSION_ACTIVITY_EVENT, d as dispatchSessionActivity, f as getActiveSessionRole, l as SESSION_EXPIRED_EVENT, n as clearUserAuthToken, p as getLogoutRedirectPath, s as ROLE_TIMEOUT_MS, t as api, u as clearClientSession } from "./assets/api-Hy3yifFV.js";
import { n as clearAllBackups } from "./assets/visitNoteDraft-BXNDwkdC.js";
import { t as useModalA11y } from "./assets/useModalA11y-Cd-5sCeX.js";
import { t as Modal } from "./assets/Modal-CB7MLupF.js";
import { t as Button } from "./assets/Button-Bfc4r4HW.js";
import { a as SEO_ROUTES, c as getRouteSeo, d as isNoindexPath, i as ORGANIZATION_ORIGIN, l as hreflangLinks, n as IS_IN_SITE, o as SITE_NAME, r as OG_LOCALE, s as SITE_ORIGIN, u as isIndexable } from "./assets/routes-dH5PyfNK.js";
import { a as categories, n as onRouteChange, o as conditions, s as specialties, t as installBookingSource } from "./assets/bookingSource-DwHOEJPz.js";
import { renderToPipeableStream } from "react-dom/server";
import { Writable } from "node:stream";
import { Link, Navigate, Route, Routes, StaticRouter, useLocation, useNavigate, useParams } from "react-router-dom";
import { Helmet, HelmetProvider } from "react-helmet-async";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { Component, Fragment, Suspense, createContext, lazy, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { createPortal } from "react-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig, motion } from "framer-motion";
import { FaEnvelope, FaFacebookF, FaInstagram, FaLinkedinIn, FaMapMarkerAlt, FaPhoneAlt, FaUserCircle, FaYoutube } from "react-icons/fa";
import { Activity, Baby, Brain, Eye, Heart, Mars, Salad, Sparkles, Stethoscope, Venus } from "lucide-react";
import { FaThreads, FaXTwitter } from "react-icons/fa6";
import { TextWidget } from "@livechat/widget-react";
//#region src/utils/googleAuth.js
var isGoogleEnabled = (clientId) => Boolean(String(clientId ?? "").trim());
var GOOGLE_CLIENT_ID = String("574194100669-5cc0mb00rhaa3grcgpdhs1udhn25rbfa.apps.googleusercontent.com").trim();
var googleEnabled = isGoogleEnabled(GOOGLE_CLIENT_ID);
//#endregion
//#region src/context/AuthContext.jsx
var AuthContext = createContext(null);
function AuthProvider({ children }) {
	const [user, setUser] = useState(null);
	const [loading, setLoading] = useState(true);
	useEffect(() => {
		const path = window.location.pathname;
		if (!(path.startsWith("/user") || path.startsWith("/appointment") || path.startsWith("/medical") || path.startsWith("/patient") || path.startsWith("/video-call"))) {
			setLoading(false);
			return;
		}
		setActiveAuthRole("user");
		let cancelled = false;
		(async () => {
			try {
				const res = await api.get("/api/auth/me", {
					authRole: "user",
					skipAuthRefresh: true
				});
				if (!cancelled) setUser(res.data.user);
			} catch {
				try {
					await api.post("/api/auth/refresh", null, {
						authRole: "user",
						skipAuthRefresh: true
					});
					const res = await api.get("/api/auth/me", {
						authRole: "user",
						skipAuthRefresh: true
					});
					if (!cancelled) setUser(res.data.user);
				} catch {
					if (!cancelled) setUser(null);
				}
			} finally {
				if (!cancelled) setLoading(false);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, []);
	const login = useCallback((userData) => setUser(userData), []);
	const logout = useCallback(async () => {
		try {
			await api.post("/api/auth/logout", null, { authRole: "user" });
		} catch {}
		clearUserAuthToken();
		clearClientSession();
		setUser(null);
	}, []);
	const updateUser = useCallback((userData) => setUser(userData), []);
	return /* @__PURE__ */ jsx(AuthContext.Provider, {
		value: {
			user,
			loading,
			login,
			logout,
			updateUser
		},
		children
	});
}
var useAuth = () => useContext(AuthContext);
//#endregion
//#region src/context/DoctorAuthContext.jsx
var DoctorAuthContext = createContext(null);
function DoctorAuthProvider({ children }) {
	const [doctor, setDoctor] = useState(null);
	const [loading, setLoading] = useState(true);
	useEffect(() => {
		const path = window.location.pathname;
		if (!(path === "/doctor-login" || path.startsWith("/doctor-dashboard") || path.startsWith("/video-call"))) {
			setLoading(false);
			return;
		}
		setActiveAuthRole("doctor");
		let cancelled = false;
		(async () => {
			try {
				const res = await api.get("/api/doctor/me", {
					authRole: "doctor",
					skipAuthRefresh: true
				});
				if (!cancelled) setDoctor(res.data.doctor);
			} catch {
				try {
					await api.post("/api/auth/refresh", null, {
						authRole: "doctor",
						skipAuthRefresh: true
					});
					const res = await api.get("/api/doctor/me", {
						authRole: "doctor",
						skipAuthRefresh: true
					});
					if (!cancelled) setDoctor(res.data.doctor);
				} catch {
					if (!cancelled) setDoctor(null);
				}
			} finally {
				if (!cancelled) setLoading(false);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, []);
	const login = useCallback((doctorData) => setDoctor(doctorData), []);
	const logout = useCallback(async () => {
		clearAllBackups();
		try {
			await api.post("/api/doctor/logout", null, { authRole: "doctor" });
		} catch {}
		clearUserAuthToken();
		clearClientSession();
		setDoctor(null);
	}, []);
	const updateDoctor = useCallback((doctorData) => setDoctor(doctorData), []);
	return /* @__PURE__ */ jsx(DoctorAuthContext.Provider, {
		value: {
			doctor,
			loading,
			login,
			logout,
			updateDoctor
		},
		children
	});
}
var useDoctorAuth = () => useContext(DoctorAuthContext);
//#endregion
//#region src/utils/crossTab.js
var CHANNEL = "hc-cross-tab";
var FALLBACK_KEY = "hcCrossTab";
var channel = null;
var channelTried = false;
var listeners = /* @__PURE__ */ new Set();
function getChannel() {
	if (channelTried) return channel;
	channelTried = true;
	try {
		if (typeof BroadcastChannel !== "undefined") {
			channel = new BroadcastChannel(CHANNEL);
			channel.onmessage = (event) => listeners.forEach((listener) => listener(event.data));
		}
	} catch {
		channel = null;
	}
	if (!channel && typeof window !== "undefined") window.addEventListener("storage", (event) => {
		if (event.key !== FALLBACK_KEY || !event.newValue) return;
		try {
			const { message } = JSON.parse(event.newValue);
			listeners.forEach((listener) => listener(message));
		} catch {}
	});
	return channel;
}
function postToTabs(message) {
	try {
		const ch = getChannel();
		if (ch) ch.postMessage(message);
		else localStorage.setItem(FALLBACK_KEY, JSON.stringify({
			message,
			n: Math.random()
		}));
	} catch {}
}
function onTabMessage(listener) {
	getChannel();
	listeners.add(listener);
	return () => listeners.delete(listener);
}
var ACTIVITY_EVERY_MS = 2e4;
var INPUT_EVENTS = [
	"mousemove",
	"mousedown",
	"keydown",
	"touchstart",
	"scroll"
];
var broadcastLogout = () => postToTabs({ type: "session:logout" });
function startSessionSync({ onRemoteActivity, onRemoteLogout }) {
	let last = 0;
	const share = () => {
		const now = Date.now();
		if (now - last < ACTIVITY_EVERY_MS) return;
		last = now;
		postToTabs({ type: "session:activity" });
	};
	INPUT_EVENTS.forEach((name) => window.addEventListener(name, share, { passive: true }));
	const off = onTabMessage((message) => {
		if (message?.type === "session:activity") onRemoteActivity();
		else if (message?.type === "session:logout") onRemoteLogout();
	});
	return () => {
		INPUT_EVENTS.forEach((name) => window.removeEventListener(name, share));
		off();
	};
}
//#endregion
//#region src/context/AdminContext.jsx
var AdminContext = createContext(null);
function AdminProvider({ children }) {
	const [admin, setAdmin] = useState(null);
	const [loading, setLoading] = useState(true);
	useEffect(() => {
		const path = window.location.pathname;
		if (!(path === "/adminauth" || path === "/payment-admin-login" || path.startsWith("/admin") || path.startsWith("/superadmin") || path.startsWith("/payment-admin"))) {
			setLoading(false);
			return;
		}
		setActiveAuthRole("admin");
		let cancelled = false;
		(async () => {
			try {
				const res = await api.get("/api/auth/admin-me", {
					authRole: "admin",
					skipAuthRefresh: true
				});
				if (!cancelled) setAdmin(res.data.user);
			} catch {
				try {
					await api.post("/api/auth/refresh", null, {
						authRole: "admin",
						skipAuthRefresh: true
					});
					const res = await api.get("/api/auth/admin-me", {
						authRole: "admin",
						skipAuthRefresh: true
					});
					if (!cancelled) setAdmin(res.data.user);
				} catch {
					if (!cancelled) setAdmin(null);
				}
			} finally {
				if (!cancelled) setLoading(false);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, []);
	const login = useCallback((adminData) => setAdmin(adminData), []);
	const logout = useCallback(async () => {
		try {
			await api.post("/api/auth/admin-logout", null, { authRole: "admin" });
		} catch {}
		clearUserAuthToken();
		clearClientSession();
		setAdmin(null);
		broadcastLogout();
	}, []);
	const roleRef = useRef("");
	useEffect(() => {
		roleRef.current = admin?.role || "";
	}, [admin]);
	const signedIn = Boolean(admin);
	useEffect(() => {
		if (!signedIn) return void 0;
		return startSessionSync({
			onRemoteActivity: dispatchSessionActivity,
			onRemoteLogout: () => {
				const role = roleRef.current;
				clearUserAuthToken();
				clearClientSession();
				setAdmin(null);
				window.location.assign(role === "paymentadmin" ? "/payment-admin-login" : "/adminauth");
			}
		});
	}, [signedIn]);
	return /* @__PURE__ */ jsx(AdminContext.Provider, {
		value: {
			admin,
			loading,
			login,
			logout
		},
		children
	});
}
var useAdmin = () => useContext(AdminContext);
//#endregion
//#region src/context/PricingContext.jsx
var PricingContext = createContext(null);
var PricingMetaContext = createContext({
	loading: true,
	error: null
});
function PricingProvider({ children }) {
	const [prices, setPrices] = useState(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);
	const fetchPrices = useCallback(async ({ silent = false } = {}) => {
		if (!silent) setLoading(true);
		try {
			setPrices((await api.get("/api/pricing")).data);
			setError(null);
		} catch (err) {
			setError(err);
		} finally {
			if (!silent) setLoading(false);
		}
	}, []);
	useEffect(() => {
		fetchPrices();
	}, [fetchPrices]);
	useEffect(() => {
		const refresh = () => fetchPrices({ silent: true });
		const intervalId = window.setInterval(refresh, 3e4);
		window.addEventListener("focus", refresh);
		return () => {
			window.clearInterval(intervalId);
			window.removeEventListener("focus", refresh);
		};
	}, [fetchPrices]);
	return /* @__PURE__ */ jsx(PricingMetaContext.Provider, {
		value: {
			loading,
			error,
			refresh: fetchPrices
		},
		children: /* @__PURE__ */ jsx(PricingContext.Provider, {
			value: prices,
			children
		})
	});
}
function usePrices() {
	return useContext(PricingContext);
}
function usePricingMeta() {
	return useContext(PricingMetaContext);
}
//#endregion
//#region src/utils/currencyDisplay.js
var SUPPORTED_CURRENCIES = [
	"USD",
	"EUR",
	"GBP",
	"INR"
];
var SYMBOLS = {
	USD: "$",
	EUR: "€",
	GBP: "£",
	INR: "₹"
};
function normalizeCurrency(value) {
	const code = String(value || "").trim().toUpperCase();
	return SUPPORTED_CURRENCIES.includes(code) ? code : "USD";
}
var currencySymbol = (currency) => SYMBOLS[normalizeCurrency(currency)];
var currencyChangeNotice = (currency) => `Prices updated to your current location (${currencySymbol(currency)} ${normalizeCurrency(currency)})`;
function formatPrice(amount, currency = "USD") {
	if (amount === null || amount === void 0 || amount === "") return "";
	const value = Number(amount);
	if (!Number.isFinite(value)) return "";
	const digits = Math.abs(value % 1) < 1e-9 ? 0 : 2;
	const locale = normalizeCurrency(currency) === "INR" ? "en-IN" : "en-US";
	return `${currencySymbol(currency)}${value.toLocaleString(locale, {
		minimumFractionDigits: digits,
		maximumFractionDigits: digits
	})}`;
}
var positive = (value) => {
	const n = Number(value);
	return Number.isFinite(n) && n > 0 ? n : null;
};
function resolveCategoryPrice(record, currency = "USD") {
	if (!record) return null;
	const wanted = normalizeCurrency(currency);
	if (wanted === "EUR") {
		const eur = positive(record.priceEur);
		if (eur) return {
			amount: eur,
			currency: "EUR"
		};
	}
	if (wanted === "GBP") {
		const gbp = positive(record.priceGbp);
		if (gbp) return {
			amount: gbp,
			currency: "GBP"
		};
	}
	if (wanted === "INR") {
		const inr = positive(record.priceInr);
		if (inr) return {
			amount: inr,
			currency: "INR"
		};
	}
	const usd = positive(record.price);
	return usd ? {
		amount: usd,
		currency: "USD"
	} : null;
}
function priceTextState(info) {
	if (!info || info.loading) return {
		kind: "skeleton",
		text: formatPrice(info?.usdAmount, "USD")
	};
	const text = formatPrice(info.amount, info.currency);
	if (!text) return {
		kind: "unavailable",
		text: "Price unavailable"
	};
	return {
		kind: "price",
		text
	};
}
function priceRecordFor(selection, prices) {
	if (!prices || !selection) return void 0;
	for (const key of [selection.pricingSlug, selection.catId]) if (key && prices[key]) return prices[key];
	const label = String(selection.catLabel || "").trim().toLowerCase();
	if (!label) return void 0;
	return Object.values(prices).find((record) => String(record?.label || "").trim().toLowerCase() === label);
}
function servicePriceInfo({ record, loading = false, currency, currencyLoading = false, usdFallback = null }) {
	const usd = positive(record?.price) || positive(usdFallback);
	if (currencyLoading || loading && !record) return {
		amount: null,
		currency: normalizeCurrency(currency),
		loading: true,
		unavailable: false,
		usdAmount: usd
	};
	const info = record ? resolveCategoryPrice(record, currency) : null;
	if (!info) return {
		amount: null,
		currency: normalizeCurrency(currency),
		loading: false,
		unavailable: true,
		usdAmount: usd
	};
	return {
		...info,
		loading: false,
		unavailable: false,
		usdAmount: usd
	};
}
function selectionPriceInfo({ selection, prices, currency, currencyLoading = false, pricesLoading = false, serviceRecord = null, serviceLoading = false }) {
	const usdCost = positive(selection?.cost);
	if (selection?.isServiceBooking) {
		if (currencyLoading) return {
			amount: null,
			currency: "USD",
			loading: true,
			unavailable: false
		};
		const wantedForService = normalizeCurrency(currency);
		const usdService = usdCost || positive(serviceRecord?.price);
		if (wantedForService !== "USD") {
			if (serviceLoading && !serviceRecord) return {
				amount: null,
				currency: wantedForService,
				loading: true,
				unavailable: false
			};
			const native = serviceRecord ? resolveCategoryPrice(serviceRecord, wantedForService) : null;
			if (native && native.currency === wantedForService) return {
				...native,
				loading: false,
				unavailable: false
			};
		}
		return {
			amount: usdService,
			currency: "USD",
			loading: false,
			unavailable: !usdService
		};
	}
	if (currencyLoading) return {
		amount: null,
		currency: "USD",
		loading: true,
		unavailable: false
	};
	const wanted = normalizeCurrency(currency);
	if (wanted === "USD") {
		const fromTable = prices ? resolveCategoryPrice(priceRecordFor(selection, prices), "USD") : null;
		const amount = usdCost || fromTable?.amount || null;
		return {
			amount,
			currency: "USD",
			loading: false,
			unavailable: !amount
		};
	}
	if (pricesLoading && !prices) return {
		amount: null,
		currency: wanted,
		loading: true,
		unavailable: false
	};
	if (!prices) return {
		amount: null,
		currency: wanted,
		loading: false,
		unavailable: true
	};
	const info = prices ? resolveCategoryPrice(priceRecordFor(selection, prices), wanted) : null;
	if (info) return {
		...info,
		loading: false,
		unavailable: false
	};
	return {
		amount: usdCost,
		currency: "USD",
		loading: false,
		unavailable: !usdCost
	};
}
function paymentStepState(info) {
	if (!info || info.loading) return "loading";
	const amount = Number(info.amount);
	return Number.isFinite(amount) && amount > 0 ? "ready" : "unavailable";
}
var paymentStepKey = (info) => `${normalizeCurrency(info?.currency)}:${Number(info?.amount) || 0}`;
function paypalProviderProps(clientId, currency) {
	const code = normalizeCurrency(currency);
	return {
		key: `paypal-${code}`,
		options: {
			"client-id": clientId,
			currency: code,
			intent: "capture"
		}
	};
}
//#endregion
//#region src/utils/currencyLoader.js
var CURRENCY_CACHE_KEY = "hc:currency:v2";
var RETRY_DELAYS_MS = [
	400,
	1e3,
	2500,
	5e3
];
var BACKGROUND_RETRY_MS = 2e4;
var MAX_RETRY_AFTER_MS = 1e4;
var RECHECK_MIN_INTERVAL_MS = 2e4;
var defaultWait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
var CACHEABLE_SOURCES = new Set(["ip"]);
function readCachedCurrency(storage, identity) {
	try {
		const raw = storage?.getItem(CURRENCY_CACHE_KEY);
		if (!raw) return null;
		const data = JSON.parse(raw);
		if (!data || data.identity !== identity) return null;
		if (!SUPPORTED_CURRENCIES.includes(data.currency) || !CACHEABLE_SOURCES.has(data.source)) return null;
		return {
			currency: data.currency,
			source: data.source
		};
	} catch {
		return null;
	}
}
function writeCachedCurrency(storage, identity, { currency, source }) {
	try {
		storage?.setItem(CURRENCY_CACHE_KEY, JSON.stringify({
			identity,
			currency,
			source,
			at: Date.now()
		}));
	} catch {}
}
function delayFor(error, fallbackMs) {
	const seconds = Number(error?.response?.headers?.["retry-after"]);
	if (Number.isFinite(seconds) && seconds > 0) return Math.min(seconds * 1e3, MAX_RETRY_AFTER_MS);
	return fallbackMs;
}
function createCurrencyLoader({ fetchCurrency, onChange, storage = null, identity = "", wait = defaultWait, delays = RETRY_DELAYS_MS, backgroundMs = BACKGROUND_RETRY_MS, maxBackgroundRetries = 30, warn = (...args) => console.warn(...args), now = () => Date.now(), recheckMinMs = RECHECK_MIN_INTERVAL_MS, onCurrencyChanged = () => {} }) {
	let sequence = 0;
	let disposed = false;
	let state = {
		currency: "USD",
		loading: true,
		source: ""
	};
	let lastGood = null;
	const set = (next) => {
		state = next;
		if (!disposed) onChange(state);
	};
	const ask = async () => {
		let data;
		try {
			data = await Promise.resolve(fetchCurrency());
		} catch (err) {
			throw err || /* @__PURE__ */ new Error("currency request failed");
		}
		if (data?.source === "error") throw new Error("the server could not place the visitor");
		return data;
	};
	function accept(data) {
		const result = {
			currency: normalizeCurrency(data?.currency),
			source: String(data?.source || "")
		};
		lastGood = result;
		if (CACHEABLE_SOURCES.has(result.source)) writeCachedCurrency(storage, identity, result);
		set({
			...result,
			loading: false
		});
	}
	let lastRecheckAt = 0;
	let recheckInFlight = null;
	function recheck({ force = false } = {}) {
		const unchanged = (extra = {}) => ({
			changed: false,
			currency: state.currency,
			ok: false,
			skipped: false,
			...extra
		});
		if (disposed) return Promise.resolve(unchanged({ skipped: true }));
		if (state.loading) return Promise.resolve(unchanged({ skipped: true }));
		if (recheckInFlight) return recheckInFlight;
		if (!force && lastRecheckAt && now() - lastRecheckAt < recheckMinMs) return Promise.resolve(unchanged({ skipped: true }));
		lastRecheckAt = now();
		const mine = sequence;
		recheckInFlight = (async () => {
			try {
				let data;
				try {
					data = await ask();
				} catch {
					return unchanged();
				}
				if (disposed || mine !== sequence) return unchanged({ skipped: true });
				const fresh = {
					currency: normalizeCurrency(data?.currency),
					source: String(data?.source || "")
				};
				if (fresh.currency === state.currency) {
					if (CACHEABLE_SOURCES.has(fresh.source)) {
						writeCachedCurrency(storage, identity, fresh);
						if (state.source !== fresh.source) set({
							...fresh,
							loading: false
						});
					}
					return unchanged({ ok: true });
				}
				const from = state.currency;
				accept(data);
				try {
					onCurrencyChanged({
						from,
						to: fresh.currency
					});
				} catch {}
				return {
					changed: true,
					currency: fresh.currency,
					ok: true,
					skipped: false
				};
			} finally {
				recheckInFlight = null;
			}
		})();
		return recheckInFlight;
	}
	async function load() {
		const mine = ++sequence;
		lastRecheckAt = now();
		const cached = readCachedCurrency(storage, identity);
		if (cached) {
			lastGood = cached;
			set({
				...cached,
				loading: false
			});
			try {
				const data = await ask();
				if (mine !== sequence) return;
				const fresh = {
					currency: normalizeCurrency(data?.currency),
					source: String(data?.source || "")
				};
				if (CACHEABLE_SOURCES.has(fresh.source) && (fresh.currency !== cached.currency || fresh.source !== cached.source)) accept(data);
				else if (CACHEABLE_SOURCES.has(fresh.source)) writeCachedCurrency(storage, identity, fresh);
			} catch {}
			return;
		}
		set({
			...state,
			loading: true
		});
		let lastError = null;
		for (let attempt = 0; attempt <= delays.length; attempt += 1) {
			if (attempt > 0) await wait(delayFor(lastError, delays[attempt - 1]));
			if (mine !== sequence) return;
			try {
				const data = await ask();
				if (mine !== sequence) return;
				accept(data);
				return;
			} catch (err) {
				if (mine !== sequence) return;
				lastError = err;
			}
		}
		warn(`[currency] could not load the visitor's currency after ${delays.length + 1} tries; showing ${lastGood?.currency || "USD"} until it can`);
		set({
			currency: lastGood?.currency || "USD",
			loading: false,
			source: "error"
		});
		for (let retry = 0; retry < maxBackgroundRetries; retry += 1) {
			await wait(delayFor(lastError, backgroundMs));
			if (mine !== sequence) return;
			try {
				const data = await ask();
				if (mine !== sequence) return;
				accept(data);
				return;
			} catch (err) {
				if (mine !== sequence) return;
				lastError = err;
			}
		}
	}
	return {
		load,
		recheck,
		getState: () => state,
		dispose() {
			disposed = true;
			sequence += 1;
		}
	};
}
//#endregion
//#region src/context/CurrencyContext.jsx
var noRecheck = async () => ({
	changed: false,
	currency: "USD",
	ok: false,
	skipped: true
});
var CurrencyContext = createContext({
	currency: "USD",
	loading: false,
	source: "",
	recheck: noRecheck
});
var NOTICE_MS = 8e3;
var CURRENCY_IDENTITY = "ip";
var fetchCurrency = async () => {
	return (await api.get("/api/geo/currency", { skipAuthRefresh: true })).data;
};
var sessionStore = () => {
	try {
		return typeof window !== "undefined" ? window.sessionStorage : null;
	} catch {
		return null;
	}
};
function CurrencyProvider({ children }) {
	const [state, setState] = useState({
		currency: "USD",
		loading: true,
		source: ""
	});
	const [notice, setNotice] = useState("");
	const loaderRef = useRef(null);
	useEffect(() => {
		const onCurrencyChanged = ({ to }) => setNotice(currencyChangeNotice(to));
		const loader = createCurrencyLoader({
			fetchCurrency,
			onChange: setState,
			storage: sessionStore(),
			identity: CURRENCY_IDENTITY,
			onCurrencyChanged
		});
		loaderRef.current = loader;
		loader.load();
		const onVisible = () => {
			if (typeof document !== "undefined" && document.visibilityState === "visible") loader.recheck();
		};
		if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisible);
		return () => {
			if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisible);
			loaderRef.current = null;
			loader.dispose();
		};
	}, []);
	useEffect(() => {
		if (!notice) return void 0;
		const timer = setTimeout(() => setNotice(""), NOTICE_MS);
		return () => clearTimeout(timer);
	}, [notice]);
	const recheck = useCallback((options) => loaderRef.current ? loaderRef.current.recheck(options) : noRecheck(), []);
	const value = useMemo(() => ({
		...state,
		recheck
	}), [state, recheck]);
	return /* @__PURE__ */ jsxs(CurrencyContext.Provider, {
		value,
		children: [children, notice && /* @__PURE__ */ jsx("div", {
			role: "status",
			"aria-live": "polite",
			"data-testid": "currency-change-notice",
			style: {
				position: "fixed",
				left: "50%",
				bottom: 20,
				transform: "translateX(-50%)",
				zIndex: 1e4,
				maxWidth: "calc(100vw - 32px)",
				padding: "10px 16px",
				borderRadius: 8,
				background: "#12263f",
				color: "#fff",
				fontSize: 14,
				lineHeight: 1.4,
				boxShadow: "0 4px 16px rgba(0,0,0,.25)"
			},
			children: notice
		})]
	});
}
var useSiteCurrency = () => useContext(CurrencyContext);
function CurrencyRouteWatcher() {
	const { recheck } = useSiteCurrency();
	const { pathname } = useLocation();
	const first = useRef(true);
	useEffect(() => {
		if (first.current) {
			first.current = false;
			return;
		}
		recheck();
	}, [pathname, recheck]);
	return null;
}
//#endregion
//#region src/context/EmployeeAdminContext.jsx
var EmployeeAdminContext = createContext(null);
function EmployeeAdminProvider({ children }) {
	const [employeeAdmin, setEmployeeAdmin] = useState(null);
	const [loading, setLoading] = useState(true);
	useEffect(() => {
		const path = window.location.pathname;
		if (!(path === "/employee-admin-login" || path.startsWith("/employee"))) {
			setLoading(false);
			return;
		}
		api.get("/api/auth/employee-admin-me", {
			authRole: "employeeadmin",
			skipAuthRefresh: true
		}).then((res) => setEmployeeAdmin(res.data.user)).catch(() => setEmployeeAdmin(null)).finally(() => setLoading(false));
	}, []);
	const login = useCallback((userData) => setEmployeeAdmin(userData), []);
	const logout = useCallback(async () => {
		try {
			await api.post("/api/auth/employee-admin-logout", null, { authRole: "employeeadmin" });
		} catch {}
		clearUserAuthToken();
		clearClientSession();
		setEmployeeAdmin(null);
	}, []);
	return /* @__PURE__ */ jsx(EmployeeAdminContext.Provider, {
		value: {
			employeeAdmin,
			loading,
			login,
			logout
		},
		children
	});
}
var useEmployeeAdmin = () => useContext(EmployeeAdminContext);
//#endregion
//#region src/context/PartnerContext.jsx
var PartnerContext = createContext(null);
function PartnerProvider({ children }) {
	const [partnerUser, setPartnerUser] = useState(null);
	const [partner, setPartner] = useState(null);
	const [loading, setLoading] = useState(true);
	useEffect(() => {
		const path = window.location.pathname;
		if (!(path === "/partner-login" || path.startsWith("/partner"))) {
			setLoading(false);
			return;
		}
		api.get("/api/auth/partner-me", {
			authRole: "partner",
			skipAuthRefresh: true
		}).then((res) => {
			setPartnerUser(res.data.user);
			setPartner(res.data.partner);
		}).catch(() => {
			setPartnerUser(null);
			setPartner(null);
		}).finally(() => setLoading(false));
	}, []);
	const login = useCallback((userData, companyData) => {
		setPartnerUser(userData);
		setPartner(companyData || null);
	}, []);
	const logout = useCallback(async () => {
		try {
			await api.post("/api/auth/partner-logout", null, { authRole: "partner" });
		} catch {}
		clearUserAuthToken("partner");
		clearClientSession();
		setPartnerUser(null);
		setPartner(null);
	}, []);
	return /* @__PURE__ */ jsx(PartnerContext.Provider, {
		value: {
			partnerUser,
			partner,
			loading,
			login,
			logout
		},
		children
	});
}
var usePartner = () => useContext(PartnerContext);
//#endregion
//#region src/components/ui/Toast.jsx
var MAX_TOASTS = 3;
var DURATION = {
	success: 4e3,
	info: 4e3,
	error: 6e3
};
var ToastContext = createContext(null);
var noop = () => {};
var FALLBACK = {
	success: noop,
	error: noop,
	info: noop
};
function useToast() {
	return useContext(ToastContext) || FALLBACK;
}
function ToastProvider({ children }) {
	const [toasts, setToasts] = useState([]);
	const nextId = useRef(1);
	const timers = useRef(/* @__PURE__ */ new Map());
	const dismiss = useCallback((id) => {
		clearTimeout(timers.current.get(id));
		timers.current.delete(id);
		setToasts((list) => list.filter((t) => t.id !== id));
	}, []);
	const push = useCallback((type, message, options = {}) => {
		if (!message) return;
		const id = nextId.current++;
		const action = options.action?.label && options.action?.onClick ? options.action : null;
		setToasts((list) => [...list, {
			id,
			type,
			message: String(message),
			action
		}].slice(-MAX_TOASTS));
		timers.current.set(id, setTimeout(() => dismiss(id), options.duration || DURATION[type]));
	}, [dismiss]);
	const api = useMemo(() => ({
		success: (m, o) => push("success", m, o),
		error: (m, o) => push("error", m, o),
		info: (m, o) => push("info", m, o)
	}), [push]);
	return /* @__PURE__ */ jsxs(ToastContext.Provider, {
		value: api,
		children: [children, /* @__PURE__ */ jsx("div", {
			className: "hc-toasts",
			"aria-live": "polite",
			children: toasts.map((t) => /* @__PURE__ */ jsxs("div", {
				className: `hc-toast hc-toast--${t.type}`,
				role: t.type === "error" ? "alert" : "status",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "hc-toast__msg",
						children: t.message
					}),
					t.action && /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "hc-toast__action",
						onClick: () => {
							dismiss(t.id);
							t.action.onClick();
						},
						children: t.action.label
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "hc-toast__close",
						"aria-label": "Dismiss notification",
						onClick: () => dismiss(t.id),
						children: "×"
					})
				]
			}, t.id))
		})]
	});
}
//#endregion
//#region src/components/ui/ConfirmDialog.jsx
var ConfirmContext = createContext(null);
function useConfirm() {
	return useContext(ConfirmContext) || (() => Promise.resolve(false));
}
function ConfirmProvider({ children }) {
	const [state, setState] = useState(null);
	const resolver = useRef(null);
	const confirm = useCallback((options) => new Promise((resolve) => {
		resolver.current?.(false);
		resolver.current = resolve;
		setState({
			tone: "default",
			confirmText: "Confirm",
			cancelText: "Cancel",
			...options
		});
	}), []);
	const settle = (value) => {
		resolver.current?.(value);
		resolver.current = null;
		setState(null);
	};
	const danger = state?.tone === "danger";
	return /* @__PURE__ */ jsxs(ConfirmContext.Provider, {
		value: confirm,
		children: [children, /* @__PURE__ */ jsx(Modal, {
			open: !!state,
			role: "alertdialog",
			className: state?.className,
			title: state?.title,
			description: state?.message,
			onClose: () => settle(false),
			initialFocus: danger ? ".hc-confirm__cancel" : ".hc-confirm__ok",
			actions: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(Button, {
				variant: "secondary",
				className: "hc-confirm__cancel",
				onClick: () => settle(false),
				children: state?.cancelText
			}), /* @__PURE__ */ jsx(Button, {
				variant: danger ? "danger" : "primary",
				className: "hc-confirm__ok",
				onClick: () => settle(true),
				children: state?.confirmText
			})] })
		})]
	});
}
//#endregion
//#region src/AppProviders.jsx
var queryClient = new QueryClient({ defaultOptions: { queries: {
	retry: 2,
	refetchOnWindowFocus: false,
	staleTime: 1e3 * 60 * 5
} } });
function GoogleScope({ children }) {
	return googleEnabled ? /* @__PURE__ */ jsx(GoogleOAuthProvider, {
		clientId: GOOGLE_CLIENT_ID,
		children
	}) : children;
}
function AppProviders({ children }) {
	return /* @__PURE__ */ jsx(QueryClientProvider, {
		client: queryClient,
		children: /* @__PURE__ */ jsx(ToastProvider, { children: /* @__PURE__ */ jsx(ConfirmProvider, { children: /* @__PURE__ */ jsx(GoogleScope, { children: /* @__PURE__ */ jsx(AuthProvider, { children: /* @__PURE__ */ jsx(DoctorAuthProvider, { children: /* @__PURE__ */ jsx(AdminProvider, { children: /* @__PURE__ */ jsx(EmployeeAdminProvider, { children: /* @__PURE__ */ jsx(PartnerProvider, { children: /* @__PURE__ */ jsx(CurrencyProvider, { children: /* @__PURE__ */ jsx(PricingProvider, { children }) }) }) }) }) }) }) }) }) })
	});
}
//#endregion
//#region src/seo/redirects.js
var REDIRECTS = [
	{
		from: "/doctor-note-or-sick-notes",
		to: "/doctors-note"
	},
	{
		from: "/medical-certificate",
		to: "/doctors-note"
	},
	{
		from: "/prescription-refill",
		to: "/online-prescription-refills"
	},
	{
		from: "/second-medical-opinion",
		to: "/online-second-medical-opinion"
	},
	{
		from: "/expert-medical-opinion",
		to: "/online-second-medical-opinion"
	},
	{
		from: "/chronic-care-and-expert-opinion/cardiology",
		to: "/chronic-care/cardiology"
	},
	{
		from: "/mental-health-support",
		to: "/mental-health"
	},
	{
		from: "/ent",
		to: "/eye-ear-bone/ear-nose-throat"
	},
	{
		from: "/mild-asthma-symptoms",
		to: "/chronic-care/pulmonology/asthma"
	},
	{
		from: "/chronic-care/neurology/chronic-migraine",
		to: "/chronic-care/neurology/migraine"
	},
	{
		from: "/mens-health/urology/mens-health/urology/urinary-tract-infection",
		to: "/mens-health/urology/urinary-tract-infection"
	},
	{
		from: "/bladder-infection",
		to: "/mens-health/urology/urinary-tract-infection"
	},
	{
		from: "/urinary-tract-infection",
		to: "/mens-health/urology/urinary-tract-infection"
	},
	{
		from: "/contact",
		to: "/contact-us"
	},
	{
		from: "/specialists",
		to: "/specialties"
	},
	{
		from: "/export-medical-opinion",
		to: "/online-second-medical-opinion"
	},
	{
		from: "/terms",
		to: "/terms-of-service"
	},
	{
		from: "/privacy",
		to: "/privacy-policy"
	},
	{
		from: "/mens-health-men-health",
		to: "/mens-health/men-health"
	},
	{
		from: "/weight-and-nurtrition",
		to: "/weight-and-nutrition"
	},
	{
		from: "/weight-and-nurtrition/lifestyle-medicine",
		to: "/weight-and-nutrition/lifestyle-medicine"
	},
	{
		from: "/weight-and-nurtrition/lifestyle-medicine/diet-and-exercise-planning",
		to: "/weight-and-nutrition/lifestyle-medicine/diet-and-exercise-planning"
	},
	{
		from: "/weight-and-nurtrition/lifestyle-medicine/healthy-habit-coaching",
		to: "/weight-and-nutrition/lifestyle-medicine/healthy-habit-coaching"
	},
	{
		from: "/weight-and-nurtrition/lifestyle-medicine/sleep-hygiene",
		to: "/weight-and-nutrition/lifestyle-medicine/sleep-hygiene"
	},
	{
		from: "/weight-and-nurtrition/nutrition-and-dietetics",
		to: "/weight-and-nutrition/nutrition-and-dietetics"
	},
	{
		from: "/weight-and-nurtrition/nutrition-and-dietetics/cholesterol-lowering-diet",
		to: "/weight-and-nutrition/nutrition-and-dietetics/cholesterol-lowering-diet"
	},
	{
		from: "/weight-and-nurtrition/nutrition-and-dietetics/diabetic-diet",
		to: "/weight-and-nutrition/nutrition-and-dietetics/diabetic-diet"
	},
	{
		from: "/weight-and-nurtrition/nutrition-and-dietetics/food-intolerance-planning",
		to: "/weight-and-nutrition/nutrition-and-dietetics/food-intolerance-planning"
	},
	{
		from: "/weight-and-nurtrition/nutrition-and-dietetics/pregnancy-nutrition",
		to: "/weight-and-nutrition/nutrition-and-dietetics/pregnancy-nutrition"
	},
	{
		from: "/weight-and-nurtrition/nutrition-and-dietetics/sports-nutrition",
		to: "/weight-and-nutrition/nutrition-and-dietetics/sports-nutrition"
	},
	{
		from: "/weight-and-nurtrition/weight-management",
		to: "/weight-and-nutrition/weight-management"
	},
	{
		from: "/weight-and-nurtrition/weight-management/binge-eating",
		to: "/weight-and-nutrition/weight-management/binge-eating"
	},
	{
		from: "/weight-and-nurtrition/weight-management/obesity",
		to: "/weight-and-nutrition/weight-management/obesity"
	},
	{
		from: "/weight-and-nurtrition/weight-management/weight-loss-planning",
		to: "/weight-and-nutrition/weight-management/weight-loss-planning"
	},
	{
		from: "/are-online-doctors-real-doctors-understanding-credentials-quality-of-care",
		to: "/are-online-doctors-real-doctors"
	},
	{
		from: "/chronic-medication-management",
		to: "/chronic-care-management"
	},
	{
		from: "/conditions-treated-through-telemedicine",
		to: "/what-medical-conditions-can-be-treated-through-telemedicine-complete-list"
	},
	{
		from: "/the-future-of-telemedicine-ai-remote-monitoring-digital-healthcare-trends",
		to: "/future-of-telemedicine"
	},
	{
		from: "/is-telemedicine-safe-understanding-privacy-security-patient-confidentiality",
		to: "/is-telemedicine-safe"
	},
	{
		from: "/migraine-vs-headache-symptoms-causes-differences-treatment-options",
		to: "/migraine-vs-headache-symptoms-causes-differences-and-treatment-options"
	},
	{
		from: "/online-doctor-consultation-benefits-process-when-to-choose-virtual-care",
		to: "/online-doctor-consultation"
	},
	{
		from: "/telehealth-for-hypertension-can-you-treat-high-blood-pressure-online",
		to: "/telehealth-for-hypertension"
	},
	{
		from: "/how-much-does-telemedicine-cost-in-the-usa-insurance-pricing-factors",
		to: "/telemedicine-cost-usa"
	},
	{
		from: "/telemedicine-vs-in-person-doctor-visits-benefits-differences-limitations",
		to: "/telemedicine-vs-in-person-doctor-visits"
	},
	{
		from: "/top-telemedicine-platforms-provider",
		to: "/top-telemedicine-platforms-providers"
	},
	{
		from: "/uti-symptoms-causes-treatment-&-when-to-see-a-doctor",
		to: "/uti-symptoms-causes-treatment-when-to-see-a-doctor"
	}
];
//#endregion
//#region src/seo/schema.js
var LOGO_URL = `${ORGANIZATION_ORIGIN}/single-logo.png`;
var ORG_ID = `${ORGANIZATION_ORIGIN}/#organization`;
var IN_LANGUAGE = IS_IN_SITE ? "en-IN" : "en-US";
var SITE_ID = `${SITE_ORIGIN}/#website`;
var SEGMENT_LABELS = {
	"child-and-family-care": "Children & Family Care",
	"chronic-care": "Chronic Care",
	"eye-ear-bone": "Eye, Ear & Bone",
	"general-and-everyday-care": "General & Everyday Care",
	"mens-health": "Men's Health",
	"mental-health": "Mental Health",
	"sexual-health": "Sexual Health",
	"skin-and-hair-care": "Skin & Hair Care",
	"travel-and-global-care": "Travel & Global Care",
	"weight-and-nutrition": "Weight & Nutrition",
	"women-health": "Women's Health"
};
var SMALL_WORDS = new Set([
	"and",
	"of",
	"in",
	"for",
	"to",
	"the",
	"a",
	"with",
	"or",
	"vs"
]);
function labelFor(segment) {
	if (SEGMENT_LABELS[segment]) return SEGMENT_LABELS[segment];
	return segment.split("-").map((w, i) => i > 0 && SMALL_WORDS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}
function organization() {
	return {
		"@type": "MedicalOrganization",
		"@id": ORG_ID,
		name: SITE_NAME,
		url: ORGANIZATION_ORIGIN + "/",
		logo: LOGO_URL,
		description: SEO_ROUTES["/"]?.description || void 0
	};
}
function website() {
	return {
		"@type": "WebSite",
		"@id": SITE_ID,
		name: SITE_NAME,
		url: SITE_ORIGIN + "/",
		inLanguage: IN_LANGUAGE,
		publisher: { "@id": ORG_ID }
	};
}
function webPage(type, ctx) {
	if (!ctx.canonical || !ctx.title) return null;
	return {
		"@type": type,
		"@id": `${ctx.canonical}#webpage`,
		url: ctx.canonical,
		name: ctx.title,
		description: ctx.description || void 0,
		inLanguage: IN_LANGUAGE,
		isPartOf: { "@id": SITE_ID },
		publisher: { "@id": ORG_ID },
		primaryImageOfPage: ctx.image ? {
			"@type": "ImageObject",
			url: ctx.image
		} : void 0,
		reviewedBy: ctx.review?.reviewedBy ? {
			"@type": "Person",
			name: ctx.review.reviewedBy
		} : void 0,
		lastReviewed: ctx.review?.lastReviewed || void 0
	};
}
function breadcrumbItems(path) {
	const segments = String(path || "/").split("/").filter(Boolean);
	const items = [{
		name: "Home",
		path: "/"
	}];
	segments.forEach((seg, i) => {
		const prefix = "/" + segments.slice(0, i + 1).join("/");
		if (!(i === segments.length - 1) && (!SEO_ROUTES[prefix] || isNoindexPath(prefix))) return;
		items.push({
			name: labelFor(seg),
			path: prefix
		});
	});
	return items;
}
function breadcrumb(ctx) {
	if (!ctx.canonical || ctx.path === "/") return null;
	const items = breadcrumbItems(ctx.path).map((it) => ({
		name: it.name,
		url: SITE_ORIGIN + it.path
	}));
	if (items.length < 2) return null;
	return {
		"@type": "BreadcrumbList",
		itemListElement: items.map((it, i) => ({
			"@type": "ListItem",
			position: i + 1,
			name: it.name,
			item: it.url
		}))
	};
}
function offerName(title) {
	return String(title || "").split(/\s+\|\s+/)[0].trim();
}
function serviceOffer(ctx) {
	const price = Number(ctx.offer?.price);
	const name = ctx.offer?.name || offerName(ctx.title);
	if (!ctx.canonical || !name || !Number.isFinite(price) || price <= 0) return null;
	return {
		"@type": "Service",
		"@id": `${ctx.canonical}#service`,
		name,
		url: ctx.canonical,
		provider: { "@id": ORG_ID },
		mainEntityOfPage: { "@id": `${ctx.canonical}#webpage` },
		offers: {
			"@type": "Offer",
			price: price.toFixed(2),
			priceCurrency: "USD",
			url: ctx.canonical,
			availability: "https://schema.org/InStock",
			seller: { "@id": ORG_ID }
		}
	};
}
var BUILDERS = {
	Organization: organization,
	MedicalOrganization: organization,
	WebSite: website,
	MedicalWebPage: (ctx) => webPage("MedicalWebPage", ctx),
	WebPage: (ctx) => webPage("WebPage", ctx),
	BreadcrumbList: breadcrumb,
	Service: serviceOffer
};
var DEFAULT_SCHEMA_TYPES = ["MedicalWebPage", "BreadcrumbList"];
function buildSchema(ctx) {
	if (!ctx || !ctx.canonical) return [];
	const types = [...ctx.types || DEFAULT_SCHEMA_TYPES];
	if (ctx.offer && !types.includes("Service")) types.push("Service");
	const seen = /* @__PURE__ */ new Set();
	const nodes = [];
	for (const t of types) {
		const build = BUILDERS[t];
		if (!build || seen.has(build)) continue;
		seen.add(build);
		const node = build(ctx);
		if (node) nodes.push(JSON.parse(JSON.stringify(node)));
	}
	return nodes;
}
function schemaScriptContent(nodes) {
	const list = (Array.isArray(nodes) ? nodes : [nodes]).filter((n) => n && typeof n === "object" && Object.keys(n).length > 0);
	if (list.length === 0) return null;
	return JSON.stringify({
		"@context": "https://schema.org",
		"@graph": list
	}).replace(/</g, "\\u003c");
}
//#endregion
//#region src/components/Seo.jsx
var ROBOTS_INDEX = "index, follow, max-image-preview:large";
var ROBOTS_NOINDEX = "noindex, nofollow";
var absolute = (url) => url && !/^https?:\/\//i.test(url) ? SITE_ORIGIN + url : url;
function SeoTags({ title, description, robots, image, canonical: canonicalOverride, type = "website", schemaData, usdPrice }) {
	const { pathname } = useLocation();
	const { path, entry, noindex: routeNoindex, canonical: routeCanonical } = getRouteSeo(pathname);
	const canonical = canonicalOverride || routeCanonical;
	const noindex = routeNoindex || /noindex/i.test(robots || "");
	const alternates = !noindex && canonical && canonical.startsWith(SITE_ORIGIN) ? hreflangLinks(canonical.slice(SITE_ORIGIN.length) || "/") : [];
	const finalTitle = title ?? entry?.title;
	const finalDescription = description ?? entry?.description;
	const finalImage = absolute(image || "/og-default.jpg");
	const usingDefaultImage = !image;
	let jsonLd = null;
	if (!noindex) jsonLd = schemaScriptContent(schemaData ? [].concat(schemaData) : buildSchema({
		path,
		canonical,
		title: finalTitle,
		description: finalDescription,
		image: finalImage,
		types: entry?.schema,
		review: entry,
		offer: usdPrice ? { price: usdPrice } : void 0
	}));
	return /* @__PURE__ */ jsxs(Helmet, { children: [
		finalTitle && /* @__PURE__ */ jsx("title", { children: finalTitle }),
		finalDescription && /* @__PURE__ */ jsx("meta", {
			name: "description",
			content: finalDescription
		}),
		/* @__PURE__ */ jsx("meta", {
			name: "robots",
			content: noindex ? ROBOTS_NOINDEX : ROBOTS_INDEX
		}),
		!noindex && canonical && /* @__PURE__ */ jsx("link", {
			rel: "canonical",
			href: canonical
		}),
		alternates.map((alt) => /* @__PURE__ */ jsx("link", {
			rel: "alternate",
			hrefLang: alt.hrefLang,
			href: alt.href
		}, alt.hrefLang)),
		!noindex && /* @__PURE__ */ jsx("meta", {
			property: "og:type",
			content: type
		}),
		!noindex && /* @__PURE__ */ jsx("meta", {
			property: "og:locale",
			content: OG_LOCALE
		}),
		!noindex && /* @__PURE__ */ jsx("meta", {
			property: "og:site_name",
			content: "Humancare Connect"
		}),
		!noindex && finalTitle && /* @__PURE__ */ jsx("meta", {
			property: "og:title",
			content: finalTitle
		}),
		!noindex && finalDescription && /* @__PURE__ */ jsx("meta", {
			property: "og:description",
			content: finalDescription
		}),
		!noindex && canonical && /* @__PURE__ */ jsx("meta", {
			property: "og:url",
			content: canonical
		}),
		!noindex && /* @__PURE__ */ jsx("meta", {
			property: "og:image",
			content: finalImage
		}),
		!noindex && /* @__PURE__ */ jsx("meta", {
			property: "og:image:alt",
			content: finalTitle || "Humancare Connect"
		}),
		!noindex && usingDefaultImage && /* @__PURE__ */ jsx("meta", {
			property: "og:image:width",
			content: "1200"
		}),
		!noindex && usingDefaultImage && /* @__PURE__ */ jsx("meta", {
			property: "og:image:height",
			content: "630"
		}),
		!noindex && /* @__PURE__ */ jsx("meta", {
			name: "twitter:card",
			content: "summary_large_image"
		}),
		!noindex && /* @__PURE__ */ jsx("meta", {
			name: "twitter:site",
			content: "@humancareconnect"
		}),
		!noindex && finalTitle && /* @__PURE__ */ jsx("meta", {
			name: "twitter:title",
			content: finalTitle
		}),
		!noindex && finalDescription && /* @__PURE__ */ jsx("meta", {
			name: "twitter:description",
			content: finalDescription
		}),
		!noindex && /* @__PURE__ */ jsx("meta", {
			name: "twitter:image",
			content: finalImage
		}),
		jsonLd && /* @__PURE__ */ jsx("script", {
			type: "application/ld+json",
			children: jsonLd
		})
	] });
}
var SEO = (props) => {
	const { pathname } = useLocation();
	if (getRouteSeo(pathname).noindex) return null;
	return /* @__PURE__ */ jsx(SeoTags, { ...props });
};
//#endregion
//#region src/seo/RouteSeo.jsx
function RouteSeo() {
	const { pathname } = useLocation();
	const { entry, noindex } = getRouteSeo(pathname);
	if (!noindex && !entry?.global) return null;
	return /* @__PURE__ */ jsx(SeoTags, {});
}
//#endregion
//#region src/analytics/gtm.js
var GTM_ID = "GTM-5DQTLVD4";
var CONSENT_KEY = "cookieConsent";
var CONSENT_EVENT = "hc:cookie-consent";
var GTM_EXCLUDED_PREFIXES = [
	"/admin",
	"/adminauth",
	"/superadmin",
	"/payment-admin",
	"/employee",
	"/partner",
	"/doctor-dashboard",
	"/doctor-login",
	"/login",
	"/user",
	"/pay",
	"/payment",
	"/video-call",
	"/direct-video-call"
];
var EXTRA_EXCLUDED = ["/services-prices"];
function isGtmAllowedPath(pathname) {
	const lower = String(pathname || "/").toLowerCase();
	if (EXTRA_EXCLUDED.some((p) => lower === p || lower.startsWith(`${p}/`))) return false;
	return !GTM_EXCLUDED_PREFIXES.some((prefix) => lower === prefix || lower.startsWith(`${prefix}/`) || lower.startsWith(`${prefix}-`));
}
function hasAnalyticsConsent(storage) {
	try {
		return (storage || (typeof window !== "undefined" ? window.localStorage : null))?.getItem(CONSENT_KEY) === "accepted";
	} catch {
		return false;
	}
}
function loadGtm(win = typeof window !== "undefined" ? window : void 0) {
	try {
		if (!win || win.__gtmLoaded) return false;
		win.__gtmLoaded = true;
		win.dataLayer = win.dataLayer || [];
		win.dataLayer.push({
			"gtm.start": (/* @__PURE__ */ new Date()).getTime(),
			event: "gtm.js"
		});
		const script = win.document.createElement("script");
		script.async = true;
		script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
		win.document.head.appendChild(script);
		return true;
	} catch {
		return false;
	}
}
function loadGtmIfAllowed(pathname, win) {
	const w = win || (typeof window !== "undefined" ? window : void 0);
	if (!w || !isGtmAllowedPath(pathname) || !hasAnalyticsConsent(w.localStorage)) return false;
	return loadGtm(w);
}
//#endregion
//#region src/analytics/AnalyticsLoader.jsx
function AnalyticsLoader() {
	const { pathname } = useLocation();
	useEffect(() => {
		loadGtmIfAllowed(pathname);
	}, [pathname]);
	useEffect(() => {
		const onConsent = (event) => {
			if (event?.detail?.value === "accepted") loadGtmIfAllowed(window.location.pathname);
		};
		window.addEventListener(CONSENT_EVENT, onConsent);
		return () => window.removeEventListener(CONSENT_EVENT, onConsent);
	}, []);
	return null;
}
//#endregion
//#region src/components/BookingSourceTracker.jsx
function BookingSourceTracker() {
	const { pathname } = useLocation();
	const previous = useRef(null);
	useEffect(() => {
		installBookingSource();
	}, []);
	useEffect(() => {
		onRouteChange(previous.current, pathname);
		previous.current = pathname;
	}, [pathname]);
	return null;
}
//#endregion
//#region src/assets/NewLogo.webp
var NewLogo_default = "/assets/NewLogo-C9VTlf9S.webp";
//#endregion
//#region src/assets/logo-2.webp
var logo_2_default = "/assets/logo-2-kAMsaeFy.webp";
//#endregion
//#region src/components/Header.jsx
var HelpIcons = {
	"Child & Family Care": /* @__PURE__ */ jsx(Baby, {
		size: 18,
		strokeWidth: 1.8
	}),
	"Chronic Care": /* @__PURE__ */ jsx(Activity, {
		size: 18,
		strokeWidth: 1.8
	}),
	"Eye, Ear & Bone": /* @__PURE__ */ jsx(Eye, {
		size: 18,
		strokeWidth: 1.8
	}),
	"General & Everyday Care": /* @__PURE__ */ jsx(Stethoscope, {
		size: 18,
		strokeWidth: 1.8
	}),
	"Men's Health": /* @__PURE__ */ jsx(Mars, {
		size: 18,
		strokeWidth: 1.8
	}),
	"Mental Health": /* @__PURE__ */ jsx(Brain, {
		size: 18,
		strokeWidth: 1.8
	}),
	"Sexual Health": /* @__PURE__ */ jsx(Heart, {
		size: 18,
		strokeWidth: 1.8
	}),
	"Skin & Hair": /* @__PURE__ */ jsx(Sparkles, {
		size: 18,
		strokeWidth: 1.8
	}),
	"Weight & Nutrition": /* @__PURE__ */ jsx(Salad, {
		size: 18,
		strokeWidth: 1.8
	}),
	"Women's Health": /* @__PURE__ */ jsx(Venus, {
		size: 18,
		strokeWidth: 1.8
	})
};
var helpRoutes = {
	"Child & Family Care": "/child-and-family-care",
	"Chronic Care": "/chronic-care",
	"Eye, Ear & Bone": "/eye-ear-bone",
	"General & Everyday Care": "/general-and-everyday-care",
	"Men's Health": "/mens-health",
	"Mental Health": "/mental-health",
	"Sexual Health": "/sexual-health",
	"Skin & Hair": "/skin-and-hair-care",
	"Weight & Nutrition": "/weight-and-nutrition",
	"Women's Health": "/women-health"
};
var keepPillBehaviour = (e) => {
	if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
	e.preventDefault();
};
var helpDesc = {
	"Child & Family Care": "Pediatrics, Adolescent Medicine",
	"Chronic Care": "Cardiology, Endocrinology, Neurology, Pulmonology",
	"Eye, Ear & Bone": "Ophthalmology, Orthopedics, ENT",
	"General & Everyday Care": "Family Medicine, Internal Medicine , General Physician",
	"Men's Health": "Men's Health, Urology",
	"Mental Health": "Behavioral Health,Psychiatry,Psychology",
	"Sexual Health": "Sexual Health",
	"Skin & Hair": "Dermatology",
	"Weight & Nutrition": "Lifestyle Medicine, Nutrition & Dietetics, Weight Management",
	"Women's Health": "Menopause Care, OB-GYN, Women Mental Health"
};
function Header() {
	const { user } = useAuth();
	const [isScrolled, setIsScrolled] = useState(false);
	const [mobileOpen, setMobileOpen] = useState(false);
	const [helpOpen, setHelpOpen] = useState(false);
	const pillRef = useRef(null);
	const navMenuRef = useRef(null);
	const helpWrapRef = useRef(null);
	const headerRef = useRef(null);
	useModalA11y(headerRef, mobileOpen, () => setMobileOpen(false), { initialFocus: ".mobile-menu a" });
	const location = useLocation();
	const helpItems = [
		"Child & Family Care",
		"Chronic Care",
		"Eye, Ear & Bone",
		"General & Everyday Care",
		"Men's Health",
		"Mental Health",
		"Sexual Health",
		"Skin & Hair",
		"Weight & Nutrition",
		"Women's Health"
	];
	useEffect(() => {
		setMobileOpen(false);
	}, [location.pathname]);
	useEffect(() => {
		setHelpOpen(false);
	}, [location.pathname]);
	const [helpRender, setHelpRender] = useState(false);
	const helpDropdownRef = useRef(null);
	const [helpBox, setHelpBox] = useState(null);
	useLayoutEffect(() => {
		if (!helpRender) {
			setHelpBox(null);
			return;
		}
		const measure = () => {
			const el = helpDropdownRef.current;
			if (!el) return;
			const r = el.getBoundingClientRect();
			const w = el.offsetWidth;
			const h = el.offsetHeight;
			setHelpBox({
				left: r.left + r.width / 2 - w / 2,
				top: r.top + r.height / 2 - h / 2,
				width: w,
				height: h
			});
		};
		measure();
		window.addEventListener("resize", measure);
		return () => window.removeEventListener("resize", measure);
	}, [helpRender]);
	useEffect(() => {
		if (helpOpen) {
			setHelpRender(true);
			return;
		}
		const tid = setTimeout(() => setHelpRender(false), 220);
		return () => clearTimeout(tid);
	}, [helpOpen]);
	const navItems = [
		...location.pathname !== "/" ? [{
			label: "Home",
			link: "/"
		}] : [],
		{
			label: "About Us",
			link: "/about-us"
		},
		{
			label: "Book Appointment",
			link: "/appointment-booking"
		},
		{
			label: "Corporates",
			link: "/corporates"
		},
		{
			label: "Blogs",
			link: "/blogs"
		}
	];
	useEffect(() => {
		const handleScroll = () => {
			setIsScrolled(window.scrollY > 40);
		};
		handleScroll();
		window.addEventListener("scroll", handleScroll, { passive: true });
		return () => window.removeEventListener("scroll", handleScroll);
	}, []);
	const positionPill = useCallback((pill, navMenu, item) => {
		if (!pill || !navMenu || !item) return;
		const navRect = navMenu.getBoundingClientRect();
		const itemRect = item.getBoundingClientRect();
		const relLeft = itemRect.left - navRect.left;
		pill.style.left = `${relLeft}px`;
		pill.style.width = `${itemRect.width}px`;
		pill.style.opacity = "1";
		pill.style.background = "rgba(255,255,255,.28)";
		pill.style.boxShadow = "inset 0 1px 0 rgba(255,255,255,.55)";
		pill.style.border = "1px solid rgba(255,255,255,.38)";
	}, []);
	useEffect(() => {
		const pill = pillRef.current;
		const navMenu = navMenuRef.current;
		if (!pill || !navMenu) return;
		const items = Array.from(navMenu.querySelectorAll(".nav-item"));
		pill.style.transition = "none";
		pill.style.opacity = "0";
		requestAnimationFrame(() => {
			pill.style.transition = "";
		});
		const onEnter = (e) => {
			if (e.currentTarget.classList.contains("active")) {
				pill.style.opacity = "0";
				return;
			}
			positionPill(pill, navMenu, e.currentTarget);
		};
		const onLeave = () => {
			pill.style.opacity = "0";
		};
		const onResize = () => {
			pill.style.opacity = "0";
		};
		items.forEach((el) => el.addEventListener("mouseenter", onEnter));
		navMenu.addEventListener("mouseleave", onLeave);
		window.addEventListener("resize", onResize, { passive: true });
		return () => {
			items.forEach((el) => el.removeEventListener("mouseenter", onEnter));
			navMenu.removeEventListener("mouseleave", onLeave);
			window.removeEventListener("resize", onResize);
		};
	}, [location.pathname, positionPill]);
	useEffect(() => {
		if (!helpOpen) return;
		const handleOutside = (e) => {
			if (helpWrapRef.current && !helpWrapRef.current.contains(e.target)) setHelpOpen(false);
		};
		const handleEsc = (e) => {
			if (e.key === "Escape") setHelpOpen(false);
		};
		const handleScrollClose = (e) => {
			if (helpWrapRef.current && e.target instanceof Node && helpWrapRef.current.contains(e.target)) return;
			setHelpOpen(false);
		};
		window.addEventListener("scroll", handleScrollClose, {
			passive: true,
			capture: true
		});
		const tid = setTimeout(() => {
			document.addEventListener("mousedown", handleOutside);
			document.addEventListener("keydown", handleEsc);
		}, 0);
		return () => {
			clearTimeout(tid);
			window.removeEventListener("scroll", handleScrollClose, { capture: true });
			document.removeEventListener("mousedown", handleOutside);
			document.removeEventListener("keydown", handleEsc);
		};
	}, [helpOpen]);
	useEffect(() => {
		const updateHeaderHeight = () => {
			const el = headerRef.current;
			if (!el) return;
			const h = el.getBoundingClientRect().height;
			el.style.setProperty("--header-h", `${Math.round(h + 12)}px`);
		};
		updateHeaderHeight();
		window.addEventListener("resize", updateHeaderHeight, { passive: true });
		const tid = setTimeout(updateHeaderHeight, 320);
		return () => {
			window.removeEventListener("resize", updateHeaderHeight);
			clearTimeout(tid);
		};
	}, [isScrolled, helpOpen]);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx("a", {
			href: "#main-content",
			className: "skip-to-content-link",
			children: "Skip to content"
		}),
		/* @__PURE__ */ jsxs("header", {
			ref: headerRef,
			className: `glass-header ${isScrolled ? "shrink" : ""}`,
			children: [/* @__PURE__ */ jsxs("div", {
				className: "nav-container",
				children: [
					/* @__PURE__ */ jsxs(Link, {
						to: "/",
						className: `logo ${isScrolled ? "scrolled" : ""}`,
						children: [/* @__PURE__ */ jsx("img", {
							src: NewLogo_default,
							alt: "Humancare Logo",
							className: "logo-full",
							width: "400",
							height: "400",
							decoding: "async",
							fetchPriority: "low"
						}), /* @__PURE__ */ jsx("img", {
							src: logo_2_default,
							alt: "Humancare Mini Logo",
							className: "logo-mini",
							width: "256",
							height: "256",
							decoding: "async",
							fetchPriority: "low"
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "nav-center",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "help-slider-wrap",
							ref: helpWrapRef,
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: `help-slider magnetic ${helpOpen ? "help-slider--open" : ""}`,
									onClick: () => setHelpOpen((o) => !o),
									role: "button",
									"aria-haspopup": "true",
									"aria-expanded": helpOpen,
									tabIndex: 0,
									onKeyDown: (e) => {
										if (e.key === "Enter" || e.key === " ") {
											e.preventDefault();
											setHelpOpen((o) => !o);
										}
									},
									children: [/* @__PURE__ */ jsx("span", {
										className: "help-label",
										children: "GET HELP FOR"
									}), /* @__PURE__ */ jsx("div", {
										className: "help-slide-wrapper",
										children: /* @__PURE__ */ jsxs("div", {
											className: `help-slide-track ${helpOpen ? "paused" : ""}`,
											children: [helpItems.map((item, i) => /* @__PURE__ */ jsx(Link, {
												to: helpRoutes[item],
												className: "help-slide-item",
												onClick: keepPillBehaviour,
												children: item
											}, i)), helpItems.map((item, i) => /* @__PURE__ */ jsx(Link, {
												to: helpRoutes[item],
												className: "help-slide-item",
												onClick: keepPillBehaviour,
												"aria-hidden": "true",
												tabIndex: -1,
												children: item
											}, `d-${i}`))]
										})
									})]
								}),
								helpRender && helpBox && createPortal(/* @__PURE__ */ jsx("div", {
									className: `help-backdrop${helpOpen ? "" : " is-closing"}`,
									style: helpBox,
									"aria-hidden": "true"
								}), document.body),
								helpRender && /* @__PURE__ */ jsxs("div", {
									ref: helpDropdownRef,
									className: `help-dropdown${helpOpen ? "" : " is-closing"}`,
									role: "menu",
									"aria-label": "Care categories",
									children: [/* @__PURE__ */ jsx("p", {
										className: "help-dropdown-heading",
										children: "Browse by Care Category"
									}), /* @__PURE__ */ jsx("ul", {
										className: "help-dropdown-list",
										children: helpItems.map((item) => /* @__PURE__ */ jsx("li", {
											role: "none",
											children: /* @__PURE__ */ jsxs(Link, {
												to: helpRoutes[item],
												className: "help-dropdown-item",
												role: "menuitem",
												onClick: () => setHelpOpen(false),
												children: [
													/* @__PURE__ */ jsx("span", {
														className: "help-dropdown-icon",
														children: HelpIcons[item]
													}),
													/* @__PURE__ */ jsxs("span", {
														className: "help-dropdown-text",
														children: [/* @__PURE__ */ jsx("span", {
															className: "help-dropdown-label",
															children: item
														}), /* @__PURE__ */ jsx("span", {
															className: "help-dropdown-desc",
															children: helpDesc[item]
														})]
													}),
													/* @__PURE__ */ jsx("span", {
														className: "help-dropdown-arrow",
														children: /* @__PURE__ */ jsx("svg", {
															width: "14",
															height: "14",
															viewBox: "0 0 14 14",
															fill: "none",
															stroke: "currentColor",
															strokeWidth: "2",
															strokeLinecap: "round",
															strokeLinejoin: "round",
															children: /* @__PURE__ */ jsx("path", { d: "M3 7h8M7 3l4 4-4 4" })
														})
													})
												]
											})
										}, item))
									})]
								})
							]
						}), /* @__PURE__ */ jsxs("nav", {
							className: "nav-menu",
							ref: navMenuRef,
							children: [/* @__PURE__ */ jsx("span", {
								className: "nav-pill",
								ref: pillRef,
								"aria-hidden": "true"
							}), navItems.map((item, i) => /* @__PURE__ */ jsx(Link, {
								to: item.link,
								state: item.state,
								className: `nav-item ${location.pathname === item.link ? "active" : ""}`,
								"data-source": item.link === "/appointment-booking" ? "header" : void 0,
								children: item.label
							}, i))]
						})]
					}),
					/* @__PURE__ */ jsx("div", {
						className: "auth-buttons",
						children: user ? /* @__PURE__ */ jsx(Link, {
							to: "/user/dashboard",
							className: "profile-icon",
							children: /* @__PURE__ */ jsx(FaUserCircle, {})
						}) : /* @__PURE__ */ jsxs("div", {
							className: "auth-combined magnetic",
							children: [
								/* @__PURE__ */ jsx(Link, {
									to: "/login",
									className: "auth-link",
									children: "Login"
								}),
								/* @__PURE__ */ jsx("span", {
									className: "divider",
									children: "/"
								}),
								/* @__PURE__ */ jsx(Link, {
									to: "/login",
									className: "auth-link",
									children: "Register"
								})
							]
						})
					}),
					/* @__PURE__ */ jsxs("button", {
						className: `hamburger ${mobileOpen ? "open" : ""}`,
						onClick: () => setMobileOpen((o) => !o),
						"aria-label": mobileOpen ? "Close menu" : "Open menu",
						"aria-expanded": mobileOpen,
						children: [
							/* @__PURE__ */ jsx("span", {}),
							/* @__PURE__ */ jsx("span", {}),
							/* @__PURE__ */ jsx("span", {})
						]
					})
				]
			}), /* @__PURE__ */ jsxs("div", {
				className: `mobile-menu ${mobileOpen ? "open" : ""}`,
				role: mobileOpen ? "dialog" : void 0,
				"aria-modal": mobileOpen ? "true" : void 0,
				"aria-label": mobileOpen ? "Main menu" : void 0,
				children: [navItems.map((item, i) => /* @__PURE__ */ jsx(Link, {
					to: item.link,
					state: item.state,
					className: `mobile-nav-item ${location.pathname === item.link ? "active" : ""}`,
					onClick: () => setMobileOpen(false),
					"data-source": item.link === "/appointment-booking" ? "header" : void 0,
					children: item.label
				}, i)), /* @__PURE__ */ jsx("div", {
					className: "mobile-auth",
					children: user ? /* @__PURE__ */ jsx(Link, {
						to: "/user/dashboard",
						className: "mobile-auth-link mobile-auth-cta",
						onClick: () => setMobileOpen(false),
						children: "My Account"
					}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(Link, {
						to: "/login",
						className: "mobile-auth-link",
						onClick: () => setMobileOpen(false),
						children: "Login"
					}), /* @__PURE__ */ jsx(Link, {
						to: "/login",
						className: "mobile-auth-link mobile-auth-cta",
						onClick: () => setMobileOpen(false),
						children: "Register"
					})] })
				})]
			})]
		}),
		mobileOpen && /* @__PURE__ */ jsx("div", {
			className: "mobile-overlay",
			onClick: () => setMobileOpen(false),
			"aria-hidden": "true"
		})
	] });
}
//#endregion
//#region src/assets/HCC_FInal_logo-1.webp
var HCC_FInal_logo_1_default = "/assets/HCC_FInal_logo-1-BT8Gt_uo.webp";
//#endregion
//#region src/components/Footer.jsx
function Footer() {
	return /* @__PURE__ */ jsxs("footer", {
		className: "footer",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "footer-container",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "footer-brand",
						children: [/* @__PURE__ */ jsx(Link, {
							to: "/",
							className: "footer-logo-link",
							children: /* @__PURE__ */ jsx("img", {
								src: HCC_FInal_logo_1_default,
								alt: "Humancare Connect Logo",
								className: "footer-logo-full",
								width: "600",
								height: "600",
								loading: "lazy",
								decoding: "async"
							})
						}), /* @__PURE__ */ jsxs("div", {
							className: "footer-contact-list",
							children: [
								/* @__PURE__ */ jsxs("div", {
									className: "footer-contact-item",
									children: [/* @__PURE__ */ jsx("span", {
										className: "footer-contact-icon",
										children: /* @__PURE__ */ jsx(FaMapMarkerAlt, {})
									}), /* @__PURE__ */ jsx("span", {
										className: "footer-contact-text",
										children: /* @__PURE__ */ jsxs("a", {
											href: "https://maps.app.goo.gl/aWhXUTTm8uUhstgs9",
											children: [
												"4 Peddlers Row, 1091 Newark,",
												/* @__PURE__ */ jsx("br", {}),
												"DE 19702, USA"
											]
										})
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "footer-contact-item",
									children: [/* @__PURE__ */ jsx("span", {
										className: "footer-contact-icon",
										children: /* @__PURE__ */ jsx(FaPhoneAlt, {})
									}), /* @__PURE__ */ jsx("a", {
										href: "tel:+13023039993",
										className: "footer-contact-text",
										children: "+1 (302) 303-9993"
									})]
								}),
								/* @__PURE__ */ jsxs("div", {
									className: "footer-contact-item",
									children: [/* @__PURE__ */ jsx("span", {
										className: "footer-contact-icon",
										children: /* @__PURE__ */ jsx(FaEnvelope, {})
									}), /* @__PURE__ */ jsx("a", {
										href: "mailto:support@humancareconnect.co",
										className: "footer-contact-text",
										children: "support@humancareconnect.co"
									})]
								}),
								/* @__PURE__ */ jsx("div", { children: /* @__PURE__ */ jsx("a", {
									href: "https://www.legitscript.com/websites/?checker_keywords=humancareconnect.co",
									target: "_blank",
									rel: "noopener noreferrer",
									title: "Verify LegitScript Approval for www.humancareconnect.co",
									children: /* @__PURE__ */ jsx("img", {
										src: "https://static.legitscript.com/seals/51191758.png",
										alt: "Verify Approval for www.humancareconnect.co",
										className: "legit-logo",
										width: "73",
										height: "79",
										loading: "lazy",
										decoding: "async"
									})
								}) })
							]
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "footer-col",
						children: [
							/* @__PURE__ */ jsx("h5", { children: "Navigation " }),
							/* @__PURE__ */ jsx("a", {
								href: "/about-us",
								children: "About Us"
							}),
							/* @__PURE__ */ jsx(Link, {
								to: "/appointment-booking",
								"data-source": "footer",
								children: "Book Appointment"
							}),
							/* @__PURE__ */ jsx("a", {
								href: "/corporates",
								children: "Corporates"
							}),
							/* @__PURE__ */ jsx("a", {
								href: "/blogs",
								children: "Blogs"
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "footer-col",
						children: [
							/* @__PURE__ */ jsx("h5", { children: "Services " }),
							/* @__PURE__ */ jsx("a", {
								href: "/online-prescription-refills",
								children: "Online Prescription Refill"
							}),
							/* @__PURE__ */ jsx(Link, {
								to: "/appointment-booking",
								state: { tab: "spec" },
								"data-source": "footer",
								children: "Online Doctor Consultation"
							}),
							/* @__PURE__ */ jsx("a", {
								href: "/doctors-note",
								children: "Sick Notes"
							}),
							/* @__PURE__ */ jsx("a", {
								href: "/lab-requisitions",
								children: " Lab Requisition "
							}),
							/* @__PURE__ */ jsx("a", {
								href: "/fit-to-fly-certificate",
								children: "Fit to Fly Certifications"
							}),
							/* @__PURE__ */ jsx("a", {
								href: "/online-second-medical-opinion",
								children: "Online Second Medical Opinion"
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "footer-col",
						children: [
							/* @__PURE__ */ jsx("h5", { children: "Legal & Company Compliance" }),
							/* @__PURE__ */ jsx("a", {
								href: "/refund-cancellation-policy",
								children: "Refund & Cancellation Policy"
							}),
							/* @__PURE__ */ jsx("a", {
								href: "/provider-terms-of-service",
								children: "Provider Terms of Service"
							}),
							/* @__PURE__ */ jsx("a", {
								href: "/privacy-policy",
								children: "Privacy Policy"
							}),
							/* @__PURE__ */ jsx("a", {
								href: "/terms-of-service",
								children: "Terms of Service"
							}),
							/* @__PURE__ */ jsx("a", {
								href: "/hipaa-notice-of-privacy-practices",
								children: "Notice of Privacy Practices"
							}),
							/* @__PURE__ */ jsx("a", {
								href: "/california-privacy-rights-notice",
								children: "California Privacy Rights Notice"
							}),
							/* @__PURE__ */ jsx("a", {
								href: "/cookie-policy",
								children: "Cookie Policy"
							}),
							/* @__PURE__ */ jsx("a", {
								href: "/accessibility-statement",
								children: "Accessibility Statement"
							}),
							/* @__PURE__ */ jsx("a", {
								href: "/account-deletion-policy",
								children: "Account Deletion Policy"
							})
						]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "footer-col",
						children: [
							/* @__PURE__ */ jsx("h5", { children: "Support" }),
							/* @__PURE__ */ jsx("a", {
								href: "/doctor-login",
								children: "Doctor Login"
							}),
							/* @__PURE__ */ jsx("a", {
								href: "/support-center",
								children: "Support Center"
							}),
							/* @__PURE__ */ jsx("a", {
								href: "/career",
								children: "Careers"
							}),
							/* @__PURE__ */ jsx("a", {
								href: "/contact-us",
								children: "Contact Us"
							})
						]
					})
				]
			}),
			/* @__PURE__ */ jsx("div", {
				className: "footer-watermark-wrap",
				"aria-hidden": "true",
				children: /* @__PURE__ */ jsx("div", {
					className: "footer-bg-text",
					children: "HUMANCARE CONNECT"
				})
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "footer-bottom",
				children: [/* @__PURE__ */ jsxs("span", { children: [
					"© 2026 Humancare Connect, Inc. ·",
					" ",
					/* @__PURE__ */ jsx("a", {
						href: "https://db-ip.com",
						target: "_blank",
						rel: "noopener noreferrer",
						children: "IP Geolocation by DB-IP"
					})
				] }), /* @__PURE__ */ jsxs("div", {
					className: "footer-socials",
					children: [
						/* @__PURE__ */ jsx("a", {
							href: "https://x.com/HCCofficial_",
							className: "soc-btn",
							"aria-label": "X / Twitter",
							target: "_blank",
							rel: "noopener noreferrer",
							children: /* @__PURE__ */ jsx(FaXTwitter, {})
						}),
						/* @__PURE__ */ jsx("a", {
							href: "https://www.linkedin.com/company/122144245",
							className: "soc-btn",
							"aria-label": "LinkedIn",
							target: "_blank",
							rel: "noopener noreferrer",
							children: /* @__PURE__ */ jsx(FaLinkedinIn, {})
						}),
						/* @__PURE__ */ jsx("a", {
							href: "https://www.youtube.com/@HumancareConnect",
							className: "soc-btn",
							"aria-label": "YouTube",
							target: "_blank",
							rel: "noopener noreferrer",
							children: /* @__PURE__ */ jsx(FaYoutube, {})
						}),
						/* @__PURE__ */ jsx("a", {
							href: "https://www.facebook.com/profile.php?id=61589783051065",
							className: "soc-btn",
							"aria-label": "Facebook",
							target: "_blank",
							rel: "noopener noreferrer",
							children: /* @__PURE__ */ jsx(FaFacebookF, {})
						}),
						/* @__PURE__ */ jsx("a", {
							href: "https://www.instagram.com/humancareconnect/",
							className: "soc-btn",
							"aria-label": "Instagram",
							target: "_blank",
							rel: "noopener noreferrer",
							children: /* @__PURE__ */ jsx(FaInstagram, {})
						}),
						/* @__PURE__ */ jsx("a", {
							href: "https://www.threads.com/@humancareconnect",
							className: "soc-btn",
							"aria-label": "Threads",
							target: "_blank",
							rel: "noopener noreferrer",
							children: /* @__PURE__ */ jsx(FaThreads, {})
						})
					]
				})]
			})
		]
	});
}
//#endregion
//#region src/seo/relatedLinks.js
var NEXT = 5;
var MAX_LINKS = 10;
var EXTRA_CONDITIONS = [{
	route: "/burnout",
	title: "Burnout",
	category: "mental-health",
	specialty: ""
}];
var SERVICE_PAGES = [
	["/general-consultation", "General Consultation"],
	["/primary-care-provider", "Primary Care Provider"],
	["/online-prescription-refills", "Online Prescription Refills"],
	["/online-second-medical-opinion", "Online Second Medical Opinion"],
	["/doctors-note", "Doctor's Note"],
	["/doctors-note-sick-notes", "Doctor's Note & Sick Notes"],
	["/fit-to-fly-certificate", "Fit to Fly Certificate"],
	["/lab-requisitions", "Lab Requisitions"],
	["/chronic-care-management", "Chronic Care Management"],
	["/weight-loss-programs", "Weight Loss Programs"],
	["/service-sexual-health", "Sexual Health Services"],
	["/corporates", "Corporate Telemedicine"]
];
var ARTICLE_PAGES = [
	"/what-is-telemedicine",
	"/telemedicine-services",
	"/how-does-a-telemedicine-appointment-work",
	"/online-doctor-consultation",
	"/top-telemedicine-platforms-providers",
	"/is-telemedicine-safe",
	"/telemedicine-vs-in-person-doctor-visits",
	"/telemedicine-cost-usa",
	"/are-online-doctors-real-doctors",
	"/future-of-telemedicine",
	"/migraine-vs-headache-symptoms-causes-differences-and-treatment-options",
	"/telehealth-for-hypertension"
];
var shortTitle = (route) => String(SEO_ROUTES[route]?.title || route).split(" | ")[0].trim();
var link = (href, label) => ({
	href,
	label
});
var ring = (list, index, count) => {
	const out = [];
	for (let k = 1; k <= Math.min(count, list.length - 1); k++) out.push(list[(index + k) % list.length]);
	return out;
};
var capped = (links) => {
	const seen = /* @__PURE__ */ new Set();
	return links.filter((l) => l && !seen.has(l.href) && seen.add(l.href)).slice(0, MAX_LINKS);
};
var indexRoutes = new Set(conditions.map((c) => c.route));
var MAP_CONDITIONS = Object.keys(SEO_ROUTES).filter((route) => route.split("/").length === 4 && !indexRoutes.has(route) && isIndexable(route)).map((route) => {
	const [, category, specialty] = route.split("/");
	return {
		route,
		title: shortTitle(route),
		category,
		specialty
	};
});
var conditionPages = [
	...conditions,
	...MAP_CONDITIONS,
	...EXTRA_CONDITIONS
].filter((c) => isIndexable(c.route));
var byRoute = /* @__PURE__ */ new Map();
for (const c of conditionPages) if (!byRoute.has(c.route)) byRoute.set(c.route, c);
var conditionRings = /* @__PURE__ */ new Map();
for (const c of byRoute.values()) {
	if (!conditionRings.has(c.category)) conditionRings.set(c.category, []);
	conditionRings.get(c.category).push(c);
}
for (const list of conditionRings.values()) list.sort((a, b) => (a.specialty || "").localeCompare(b.specialty || "") || a.route.localeCompare(b.route));
var hubFor = (c) => {
	const specialty = specialties.find((s) => s.id === c.specialty && (!s.category || s.category === c.category));
	if (specialty && isIndexable(specialty.route)) return link(specialty.route, specialty.title);
	const parent = c.route.split("/").slice(0, -1).join("/");
	if (parent && isIndexable(parent)) return link(parent, shortTitle(parent));
	const category = categories.find((k) => k.id === c.category);
	if (category && isIndexable(category.route)) return link(category.route, category.title);
	if (isIndexable(`/${c.category}`)) return link(`/${c.category}`, shortTitle(`/${c.category}`));
	return null;
};
var services = SERVICE_PAGES.filter(([route]) => isIndexable(route));
var categoryHubs = categories.filter((k) => isIndexable(k.route));
var articles = ARTICLE_PAGES.filter((route) => isIndexable(route));
var conditionNames = [...byRoute.values()].filter((c) => c.title && c.title.length >= 3).sort((a, b) => b.title.length - a.title.length);
function conditionsMentionedIn(text, limit = 3) {
	const hay = ` ${String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, " ")} `;
	const out = [];
	for (const c of conditionNames) {
		const name = c.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
		if (name && hay.includes(` ${name} `) && !out.some((o) => o.title === c.title)) out.push(c);
		if (out.length >= limit) break;
	}
	return out.map((c) => link(c.route, c.title));
}
function articleLinks(path, title) {
	const index = articles.indexOf(path);
	let start = index;
	if (start < 0) {
		let h = 0;
		for (const ch of String(path)) h = h * 31 + ch.charCodeAt(0) >>> 0;
		start = articles.length ? h % articles.length : 0;
	}
	const others = articles.length ? index >= 0 ? ring(articles, index, 3) : [
		0,
		1,
		2
	].map((k) => articles[(start + k) % articles.length]) : [];
	const conditions = conditionsMentionedIn(title || shortTitle(path));
	const fallback = isIndexable("/general-consultation") ? [link("/general-consultation", "General Consultation")] : [];
	return {
		heading: "Related reading",
		links: capped([
			...others.filter((r) => r !== path).map((r) => link(r, shortTitle(r))),
			...conditions.length ? conditions : fallback,
			isIndexable("/about-us") ? link("/about-us", "About Humancare Connect") : null
		])
	};
}
function relatedLinksFor(path) {
	const condition = byRoute.get(path);
	if (condition) {
		const list = conditionRings.get(condition.category);
		const next = ring(list, list.indexOf(condition), NEXT);
		return {
			heading: "Related conditions",
			links: capped([hubFor(condition), ...next.map((c) => link(c.route, c.title))])
		};
	}
	const serviceIndex = services.findIndex(([route]) => route === path);
	if (serviceIndex >= 0) return {
		heading: "More services",
		links: capped([
			...ring(services, serviceIndex, NEXT).map(([route, label]) => link(route, label)),
			isIndexable("/medical-services") ? link("/medical-services", "All services") : null,
			isIndexable("/telehealth-informed-consent") ? link("/telehealth-informed-consent", "Telehealth Informed Consent") : null
		])
	};
	const categoryIndex = categoryHubs.findIndex((k) => k.route === path);
	if (categoryIndex >= 0) return {
		heading: "Other care categories",
		links: capped([...ring(categoryHubs, categoryIndex, NEXT).map((k) => link(k.route, k.title)), isIndexable("/categories") ? link("/categories", "All categories") : null])
	};
	if (articles.includes(path)) return articleLinks(path);
	return null;
}
//#endregion
//#region src/components/RelatedLinks/RelatedLinks.jsx
function RelatedLinksBlock({ block }) {
	if (!block || !block.links.length) return null;
	return /* @__PURE__ */ jsx("nav", {
		className: "related-links",
		"aria-label": block.heading,
		children: /* @__PURE__ */ jsxs("div", {
			className: "related-links__inner",
			children: [/* @__PURE__ */ jsx("h2", {
				className: "related-links__title",
				children: block.heading
			}), /* @__PURE__ */ jsx("ul", {
				className: "related-links__list",
				children: block.links.map((l) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx(Link, {
					to: l.href,
					className: "related-links__link",
					children: l.label
				}) }, l.href))
			})]
		})
	});
}
function RelatedLinks() {
	const { pathname } = useLocation();
	return /* @__PURE__ */ jsx(RelatedLinksBlock, { block: relatedLinksFor(getRouteSeo(pathname).path) });
}
//#endregion
//#region src/seo/faqSchema.js
function textOf(node) {
	if (node == null || typeof node === "boolean") return "";
	if (typeof node === "string" || typeof node === "number") return String(node);
	if (Array.isArray(node)) return node.map(textOf).join("");
	if (typeof node === "object" && node.props) return textOf(node.props.children);
	return "";
}
var clean = (s) => s.replace(/\s+/g, " ").trim();
function faqPageNode(items) {
	const mainEntity = [];
	for (const item of items || []) {
		const name = clean(textOf(item?.question));
		const text = clean(textOf(item?.answer));
		if (!name || !text) continue;
		mainEntity.push({
			"@type": "Question",
			name,
			acceptedAnswer: {
				"@type": "Answer",
				text
			}
		});
	}
	return mainEntity.length ? {
		"@context": "https://schema.org",
		"@type": "FAQPage",
		mainEntity
	} : null;
}
function faqPageScript(items) {
	const node = faqPageNode(items);
	return node ? JSON.stringify(node).replace(/</g, "\\u003c") : null;
}
//#endregion
//#region src/components/FAQ/FAQ.jsx
/**
* FAQ — fully data-driven, reusable two-column FAQ block.
*
* <FAQ
*   badge="FAQ"
*   title="Frequently Asked Questions"
*   description="..."
*   stats={["Chat with our team", "Avg. response in 2 mins", "HIPAA secure & private", "Available in all 50 states"]}
*   sections={[{ title: "Appoin
* ments", items: [{ question, answer }] }]}
*   cta={{ title, description, button, href, onClick }}
*   initialLimit={4}
* />
*/
function FAQ$1({ badge, title, description, stats = [], sections = [], cta, className = "", initialLimit = 4 }) {
	const [isExpanded, setIsExpanded] = useState(false);
	let globalIndex = 0;
	const sectionsWithGlobalIndices = sections.map((section) => {
		const items = section.items.map((item) => {
			const idx = globalIndex;
			globalIndex++;
			return {
				...item,
				globalIndex: idx
			};
		});
		return {
			...section,
			items
		};
	});
	const hasMore = globalIndex > initialLimit;
	const faqSchema = faqPageScript(sections.flatMap((section) => section.items));
	return /* @__PURE__ */ jsxs("section", {
		className: `faq${isExpanded ? " faq--expanded" : ""}${className ? ` ${className}` : ""}`,
		children: [faqSchema && /* @__PURE__ */ jsx("script", {
			type: "application/ld+json",
			dangerouslySetInnerHTML: { __html: faqSchema }
		}), /* @__PURE__ */ jsxs("div", {
			className: "faq__inner",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "faq__main",
				children: [/* @__PURE__ */ jsxs("aside", {
					className: "faq__side",
					children: [
						badge && /* @__PURE__ */ jsxs("span", {
							className: "faq__badge",
							children: [/* @__PURE__ */ jsx("span", {
								className: "faq__badge-dot",
								"aria-hidden": "true"
							}), badge]
						}),
						title && /* @__PURE__ */ jsx("h2", {
							className: "faq__title",
							children: title
						}),
						description && /* @__PURE__ */ jsx("p", {
							className: "faq__description",
							children: description
						}),
						stats.length > 0 && /* @__PURE__ */ jsx("ul", {
							className: "faq__stats",
							children: stats.map((stat, i) => /* @__PURE__ */ jsx(FAQStat, {
								stat,
								index: i
							}, typeof stat === "string" ? `${stat}-${i}` : `${stat.label ?? "stat"}-${i}`))
						})
					]
				}), /* @__PURE__ */ jsxs("div", {
					className: "faq__groups",
					children: [sectionsWithGlobalIndices.map((section, index) => /* @__PURE__ */ jsx(FAQSection, {
						section,
						initialLimit,
						isExpanded
					}, `${section.title ?? "section"}-${index}`)), hasMore && /* @__PURE__ */ jsx("div", {
						className: "faq__view-more-container",
						children: /* @__PURE__ */ jsxs("button", {
							type: "button",
							className: `faq__view-more-btn${isExpanded ? " faq__view-more-btn--expanded" : ""}`,
							onClick: () => setIsExpanded(!isExpanded),
							children: [isExpanded ? "View Less" : "View More", /* @__PURE__ */ jsx(ChevronDownIcon, {})]
						})
					})]
				})]
			}), cta && /* @__PURE__ */ jsx(FAQCta, { cta })]
		})]
	});
}
function FAQStat({ stat, index }) {
	const data = typeof stat === "string" ? { label: stat } : stat;
	const isPrimary = index === 0;
	const inner = /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("span", {
		className: "faq__stat-icon",
		children: /* @__PURE__ */ jsx(data.icon || (isPrimary ? ChatIcon : DEFAULT_STAT_ICONS[(index - 1) % DEFAULT_STAT_ICONS.length]), {})
	}), /* @__PURE__ */ jsx("span", {
		className: "faq__stat-label",
		children: data.label
	})] });
	const linkClass = `faq__stat-link${isPrimary ? " faq__stat-link--primary" : ""}`;
	let body;
	if (data.href) body = /* @__PURE__ */ jsx("a", {
		href: data.href,
		className: linkClass,
		onClick: data.onClick,
		children: inner
	});
	else if (data.onClick) body = /* @__PURE__ */ jsx("button", {
		type: "button",
		className: linkClass,
		onClick: data.onClick,
		children: inner
	});
	else body = /* @__PURE__ */ jsx("div", {
		className: linkClass,
		children: inner
	});
	return /* @__PURE__ */ jsx("li", {
		className: `faq__stat${isPrimary ? " faq__stat--primary" : ""}`,
		children: body
	});
}
function FAQSection({ section, initialLimit, isExpanded }) {
	const [openIndex, setOpenIndex] = useState(0);
	const uid = useId();
	const isSectionExtra = section.items.every((item) => item.globalIndex >= initialLimit);
	return /* @__PURE__ */ jsxs(motion.div, {
		initial: isSectionExtra ? {
			height: 0,
			opacity: 0,
			overflow: "hidden"
		} : void 0,
		animate: isSectionExtra ? {
			height: isExpanded ? "auto" : 0,
			opacity: isExpanded ? 1 : 0
		} : void 0,
		transition: {
			duration: .35,
			ease: [
				.04,
				.62,
				.23,
				.98
			]
		},
		style: { overflow: "hidden" },
		className: `faq__group${isSectionExtra && !isExpanded ? " faq__group--collapsed-extra" : ""}`,
		children: [/* @__PURE__ */ jsxs("p", {
			className: "faq__group-title",
			children: [/* @__PURE__ */ jsx("span", {
				className: "faq__group-marker",
				"aria-hidden": "true"
			}), section.title]
		}), /* @__PURE__ */ jsx("ul", {
			className: "faq__accordion",
			children: section.items.map((item, i) => {
				const isOpen = openIndex === i;
				const isExtra = item.globalIndex >= initialLimit;
				const panelId = `${uid}-panel-${i}`;
				const triggerId = `${uid}-trigger-${i}`;
				return /* @__PURE__ */ jsxs(motion.li, {
					initial: isExtra ? {
						height: 0,
						opacity: 0,
						overflow: "hidden"
					} : void 0,
					animate: isExtra ? {
						height: isExpanded ? "auto" : 0,
						opacity: isExpanded ? 1 : 0
					} : void 0,
					transition: {
						duration: .35,
						ease: [
							.04,
							.62,
							.23,
							.98
						]
					},
					style: { overflow: "hidden" },
					className: "faq__item",
					children: [/* @__PURE__ */ jsx("h3", {
						className: "faq__item-heading",
						children: /* @__PURE__ */ jsxs("button", {
							type: "button",
							id: triggerId,
							className: "faq__trigger",
							"aria-expanded": isOpen,
							"aria-controls": panelId,
							onClick: () => setOpenIndex(isOpen ? -1 : i),
							children: [/* @__PURE__ */ jsx("span", {
								className: "faq__question",
								children: item.question
							}), /* @__PURE__ */ jsx("span", {
								className: `faq__icon${isOpen ? " faq__icon--open" : ""}`,
								"aria-hidden": "true",
								children: /* @__PURE__ */ jsx(PlusIcon, {})
							})]
						})
					}), /* @__PURE__ */ jsx("div", {
						id: panelId,
						role: "region",
						"aria-labelledby": triggerId,
						className: `faq__panel${isOpen ? " faq__panel--open" : ""}`,
						style: { gridTemplateRows: isOpen ? "1fr" : "0fr" },
						children: /* @__PURE__ */ jsx("div", {
							className: "faq__panel-inner",
							children: /* @__PURE__ */ jsx("p", {
								className: "faq__answer",
								children: item.answer
							})
						})
					})]
				}, item.question);
			})
		})]
	});
}
function FAQCta({ cta }) {
	const { title, description, button, href, onClick } = cta;
	let buttonEl = null;
	if (button) {
		const buttonInner = /* @__PURE__ */ jsxs(Fragment$1, { children: [button, /* @__PURE__ */ jsx(ArrowIcon, {})] });
		buttonEl = href ? /* @__PURE__ */ jsx("a", {
			href,
			className: "faq__cta-button",
			onClick,
			children: buttonInner
		}) : /* @__PURE__ */ jsx("button", {
			type: "button",
			className: "faq__cta-button",
			onClick,
			children: buttonInner
		});
	}
	return /* @__PURE__ */ jsxs("div", {
		className: "faq__cta",
		children: [/* @__PURE__ */ jsxs("div", {
			className: "faq__cta-copy",
			children: [title && /* @__PURE__ */ jsx("h3", {
				className: "faq__cta-title",
				children: title
			}), description && /* @__PURE__ */ jsx("p", {
				className: "faq__cta-description",
				children: description
			})]
		}), buttonEl]
	});
}
function ChatIcon() {
	return /* @__PURE__ */ jsx("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		width: "16",
		height: "16",
		children: /* @__PURE__ */ jsx("path", {
			d: "M4 12.2C4 7.9 7.8 4.5 12.2 4.5C16.6 4.5 20.2 7.9 20.2 12.2C20.2 16.5 16.6 19.9 12.2 19.9C10.9 19.9 9.7 19.6 8.6 19.1L4 20.2L5.2 16.2C4.4 15 4 13.6 4 12.2Z",
			stroke: "currentColor",
			strokeWidth: "1.6",
			strokeLinejoin: "round"
		})
	});
}
function ArrowIcon() {
	return /* @__PURE__ */ jsx("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		width: "14",
		height: "14",
		children: /* @__PURE__ */ jsx("path", {
			d: "M5 12H19M19 12L13 6M19 12L13 18",
			stroke: "currentColor",
			strokeWidth: "2",
			strokeLinecap: "round",
			strokeLinejoin: "round"
		})
	});
}
function PlusIcon() {
	return /* @__PURE__ */ jsx("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		width: "14",
		height: "14",
		children: /* @__PURE__ */ jsx("path", {
			d: "M12 5V19M5 12H19",
			stroke: "currentColor",
			strokeWidth: "2",
			strokeLinecap: "round"
		})
	});
}
function ChevronDownIcon() {
	return /* @__PURE__ */ jsx("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		width: "16",
		height: "16",
		className: "faq__view-more-icon",
		children: /* @__PURE__ */ jsx("path", {
			d: "M6 9L12 15L18 9",
			stroke: "currentColor",
			strokeWidth: "2",
			strokeLinecap: "round",
			strokeLinejoin: "round"
		})
	});
}
function BoltIcon() {
	return /* @__PURE__ */ jsx("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		width: "16",
		height: "16",
		children: /* @__PURE__ */ jsx("path", {
			d: "M12.5 3L5 13.5H11L10 21L18.5 9.5H12.5L12.5 3Z",
			stroke: "currentColor",
			strokeWidth: "1.6",
			strokeLinejoin: "round"
		})
	});
}
function ShieldIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		width: "16",
		height: "16",
		children: [/* @__PURE__ */ jsx("path", {
			d: "M12 3.5L19 6.3V11.3C19 15.9 16 19.5 12 20.7C8 19.5 5 15.9 5 11.3V6.3L12 3.5Z",
			stroke: "currentColor",
			strokeWidth: "1.6",
			strokeLinejoin: "round"
		}), /* @__PURE__ */ jsx("path", {
			d: "M9.2 12L11.2 14L15 10",
			stroke: "currentColor",
			strokeWidth: "1.6",
			strokeLinecap: "round",
			strokeLinejoin: "round"
		})]
	});
}
function GlobeIcon() {
	return /* @__PURE__ */ jsxs("svg", {
		viewBox: "0 0 24 24",
		fill: "none",
		width: "16",
		height: "16",
		children: [/* @__PURE__ */ jsx("circle", {
			cx: "12",
			cy: "12",
			r: "8",
			stroke: "currentColor",
			strokeWidth: "1.6"
		}), /* @__PURE__ */ jsx("path", {
			d: "M4 12H20M12 4C14.2 6.4 15.3 9.1 15.3 12C15.3 14.9 14.2 17.6 12 20C9.8 17.6 8.7 14.9 8.7 12C8.7 9.1 9.8 6.4 12 4Z",
			stroke: "currentColor",
			strokeWidth: "1.6"
		})]
	});
}
var DEFAULT_STAT_ICONS = [
	BoltIcon,
	ShieldIcon,
	GlobeIcon
];
//#endregion
//#region src/components/PageReview/PageReview.jsx
function PageReview() {
	const { pathname } = useLocation();
	const { entry, noindex } = getRouteSeo(pathname);
	if (!entry || noindex) return null;
	const { reviewedBy, lastReviewed, references, faq } = entry;
	const refs = Array.isArray(references) ? references.filter((r) => r && r.title && r.url) : [];
	const questions = Array.isArray(faq) ? faq.filter((q) => q && q.question && q.answer) : [];
	if (!reviewedBy && !lastReviewed && !refs.length && !questions.length) return null;
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [questions.length > 0 && /* @__PURE__ */ jsx(FAQ$1, {
		badge: "FAQ",
		title: "Frequently Asked Questions",
		sections: [{
			title: "",
			items: questions
		}]
	}), (reviewedBy || lastReviewed || refs.length > 0) && /* @__PURE__ */ jsx("aside", {
		className: "page-review",
		"aria-label": "Medical review and references",
		children: /* @__PURE__ */ jsxs("div", {
			className: "page-review__inner",
			children: [(reviewedBy || lastReviewed) && /* @__PURE__ */ jsxs("p", {
				className: "page-review__meta",
				children: [reviewedBy && /* @__PURE__ */ jsxs("span", { children: ["Medically reviewed by ", /* @__PURE__ */ jsx("strong", { children: reviewedBy })] }), lastReviewed && /* @__PURE__ */ jsxs("span", { children: ["Last reviewed ", /* @__PURE__ */ jsx("time", {
					dateTime: lastReviewed,
					children: lastReviewed
				})] })]
			}), refs.length > 0 && /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("h2", {
				className: "page-review__title",
				children: "References"
			}), /* @__PURE__ */ jsx("ol", {
				className: "page-review__refs",
				children: refs.map((r) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", {
					href: r.url,
					target: "_blank",
					rel: "noopener noreferrer",
					children: r.title
				}) }, r.url))
			})] })]
		})
	})] });
}
//#endregion
//#region \0@oxc-project+runtime@0.121.0/helpers/typeof.js
function _typeof(o) {
	"@babel/helpers - typeof";
	return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o) {
		return typeof o;
	} : function(o) {
		return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o;
	}, _typeof(o);
}
//#endregion
//#region \0@oxc-project+runtime@0.121.0/helpers/toPrimitive.js
function toPrimitive(t, r) {
	if ("object" != _typeof(t) || !t) return t;
	var e = t[Symbol.toPrimitive];
	if (void 0 !== e) {
		var i = e.call(t, r || "default");
		if ("object" != _typeof(i)) return i;
		throw new TypeError("@@toPrimitive must return a primitive value.");
	}
	return ("string" === r ? String : Number)(t);
}
//#endregion
//#region \0@oxc-project+runtime@0.121.0/helpers/toPropertyKey.js
function toPropertyKey(t) {
	var i = toPrimitive(t, "string");
	return "symbol" == _typeof(i) ? i : i + "";
}
//#endregion
//#region \0@oxc-project+runtime@0.121.0/helpers/defineProperty.js
function _defineProperty(e, r, t) {
	return (r = toPropertyKey(r)) in e ? Object.defineProperty(e, r, {
		value: t,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[r] = t, e;
}
//#endregion
//#region src/components/CallErrorBoundary.jsx
var CallErrorBoundary = class extends Component {
	constructor(..._args) {
		super(..._args);
		_defineProperty(this, "state", { crashed: false });
	}
	static getDerivedStateFromError() {
		return { crashed: true };
	}
	componentDidCatch(error, info) {
		console.error("[video-call] fatal render error", error, info);
	}
	render() {
		if (this.state.crashed) return /* @__PURE__ */ jsxs("div", {
			style: {
				minHeight: "100vh",
				display: "flex",
				flexDirection: "column",
				alignItems: "center",
				justifyContent: "center",
				gap: 12,
				padding: 24,
				textAlign: "center",
				background: "#0d1f35",
				color: "#f1f5f9"
			},
			children: [
				/* @__PURE__ */ jsx("h2", {
					style: {
						margin: 0,
						fontSize: 20
					},
					children: "Something went wrong"
				}),
				/* @__PURE__ */ jsx("p", {
					style: {
						margin: 0,
						color: "#94a3b8",
						maxWidth: 360
					},
					children: "The video call crashed unexpectedly. Please reload the page to try again."
				}),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: () => window.location.reload(),
					style: {
						marginTop: 8,
						padding: "9px 22px",
						borderRadius: 8,
						border: "none",
						background: "#2563eb",
						color: "#fff",
						fontSize: 13,
						fontWeight: 700,
						cursor: "pointer"
					},
					children: "Reload Page"
				})
			]
		});
		return this.props.children;
	}
};
//#endregion
//#region src/components/ui/ErrorBoundary.jsx
var ErrorBoundary = class extends Component {
	constructor(..._args) {
		super(..._args);
		_defineProperty(this, "state", { crashed: false });
	}
	static getDerivedStateFromError() {
		return { crashed: true };
	}
	componentDidCatch(error, info) {
		console.error("[ui] render error", error, info);
	}
	componentDidUpdate(prevProps) {
		if (this.state.crashed && prevProps.resetKey !== this.props.resetKey) this.setState({ crashed: false });
	}
	render() {
		if (!this.state.crashed) return this.props.children;
		return /* @__PURE__ */ jsxs("div", {
			className: "hc-eb",
			role: "alert",
			children: [
				/* @__PURE__ */ jsx("h1", {
					className: "hc-eb__title",
					children: "Something went wrong"
				}),
				/* @__PURE__ */ jsx("p", {
					className: "hc-eb__text",
					children: "An unexpected error occurred while showing this page. Reloading usually fixes it."
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "hc-eb__actions",
					children: [/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "hc-eb__btn",
						onClick: () => window.location.reload(),
						children: "Reload page"
					}), /* @__PURE__ */ jsx("a", {
						className: "hc-eb__link",
						href: "/",
						children: "Go to Home"
					})]
				})
			]
		});
	}
};
//#endregion
//#region src/components/ui/PageH1.jsx
function PageH1({ children }) {
	return /* @__PURE__ */ jsx("h1", {
		className: "sr-only",
		children
	});
}
//#endregion
//#region src/components/ui/RouteFallback.jsx
function RouteFallback({ delay = 300 }) {
	const [show, setShow] = useState(false);
	useEffect(() => {
		const t = setTimeout(() => setShow(true), delay);
		return () => clearTimeout(t);
	}, [delay]);
	return /* @__PURE__ */ jsx("div", {
		className: "hc-route-loading",
		children: show && /* @__PURE__ */ jsxs("div", {
			className: "hc-route-spinner",
			role: "status",
			children: [/* @__PURE__ */ jsx("span", {
				className: "hc-route-spinner__ring",
				"aria-hidden": "true"
			}), /* @__PURE__ */ jsx("span", {
				className: "sr-only",
				children: "Loading…"
			})]
		})
	});
}
//#endregion
//#region src/components/ui/HasMainContext.js
var HasMainContext = createContext(true);
//#endregion
//#region src/features/livechat/useVisitorTracker.js
typeof window !== "undefined" && window.location.origin;
var UNTRACKED_PREFIXES = [
	"/admin",
	"/adminauth",
	"/superadmin",
	"/payment-admin",
	"/employee",
	"/partner",
	"/doctor-dashboard",
	"/doctor-login",
	"/login",
	"/user",
	"/pay",
	"/payment",
	"/video-call",
	"/direct-video-call"
];
var isTrackablePath = (pathname) => {
	const lower = String(pathname || "/").toLowerCase();
	return !UNTRACKED_PREFIXES.some((prefix) => lower === prefix || lower.startsWith(`${prefix}/`) || lower.startsWith(`${prefix}-`));
};
function useVisitorTracker() {
	const { pathname } = useLocation();
	useRef(null);
	const pathRef = useRef(pathname);
	pathRef.current = pathname;
	useEffect(() => {}, []);
	useEffect(() => {}, [pathname]);
}
//#endregion
//#region src/features/livechat/LiveChatTracker.jsx
function LiveChatTracker() {
	useVisitorTracker();
	return null;
}
//#endregion
//#region src/features/livechat/aiName.js
var DEFAULT_AI_NAME = "Connect AI";
//#endregion
//#region src/features/livechat/apiBase.js
var apiBaseOf = (value) => String(value || "").replace(/\/+$/, "");
//#endregion
//#region src/features/livechat/LiveChatWidgetLoader.jsx
apiBaseOf("");
lazy(() => import("./assets/LiveChatWidget-lalCt6il.js").then((m) => {
	var _globalThis;
	((_globalThis = globalThis).__ssrLazy || (_globalThis.__ssrLazy = /* @__PURE__ */ new Set())).add("src/features/livechat/LiveChatWidget");
	return m;
}));
function LiveChatWidgetLoader() {
	const { pathname } = useLocation();
	const [serverOn, setServerOn] = useState(false);
	const [aiName, setAiName] = useState(DEFAULT_AI_NAME);
	const [showAiNotice, setShowAiNotice] = useState(false);
	useEffect(() => {}, [isTrackablePath(pathname) && pathname !== "/cookies", serverOn]);
	return null;
}
//#endregion
//#region src/pages/admin/legacyRedirects.jsx
function RedirectToBooking({ assign = false, callReport = false }) {
	const { id } = useParams();
	return /* @__PURE__ */ jsx(Navigate, {
		to: `/admin-dashboard/appointments/${id}${assign ? "/assign" : ""}${callReport ? "/call-report" : ""}`,
		replace: true
	});
}
var legacyAdminRedirects = /* @__PURE__ */ jsxs(Fragment, { children: [
	/* @__PURE__ */ jsx(Route, {
		path: "/admin-dashboard/category-consultations",
		element: /* @__PURE__ */ jsx(Navigate, {
			to: "/admin-dashboard/appointments?tab=all",
			replace: true
		})
	}),
	/* @__PURE__ */ jsx(Route, {
		path: "/admin-dashboard/category-consultations/assign-doctor/:id",
		element: /* @__PURE__ */ jsx(RedirectToBooking, { assign: true })
	}),
	/* @__PURE__ */ jsx(Route, {
		path: "/admin-dashboard/category-consultations/:id",
		element: /* @__PURE__ */ jsx(RedirectToBooking, {})
	}),
	/* @__PURE__ */ jsx(Route, {
		path: "/admin-dashboard/category-consultations/:id/call-report",
		element: /* @__PURE__ */ jsx(RedirectToBooking, { callReport: true })
	})
] });
//#endregion
//#region src/App.jsx
var CookieBanner = lazy(() => import("./assets/CookieBanner-D-Q1kt52.js").then((m) => {
	var _globalThis;
	((_globalThis = globalThis).__ssrLazy || (_globalThis.__ssrLazy = /* @__PURE__ */ new Set())).add("src/components/CookieBanner");
	return m;
}));
var NotFound = lazy(() => import("./assets/NotFound-ASEnj00M.js").then((m) => {
	var _globalThis2;
	((_globalThis2 = globalThis).__ssrLazy || (_globalThis2.__ssrLazy = /* @__PURE__ */ new Set())).add("src/components/NotFound");
	return m;
}));
var Home = lazy(() => import("./assets/Home-BrAYIB72.js").then((m) => {
	var _globalThis3;
	((_globalThis3 = globalThis).__ssrLazy || (_globalThis3.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Home");
	return m;
}));
var Services = lazy(() => import("./assets/Services-ClSGvsb1.js").then((m) => {
	var _globalThis4;
	((_globalThis4 = globalThis).__ssrLazy || (_globalThis4.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Services");
	return m;
}));
var Blogs = lazy(() => import("./assets/Blogs-BS9XGG77.js").then((m) => {
	var _globalThis5;
	((_globalThis5 = globalThis).__ssrLazy || (_globalThis5.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Blogs/Blogs");
	return m;
}));
var BlogPost = lazy(() => import("./assets/BlogPost-CN56VkUM.js").then((m) => {
	var _globalThis6;
	((_globalThis6 = globalThis).__ssrLazy || (_globalThis6.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Blogs/BlogPost");
	return m;
}));
var Corporates = lazy(() => import("./assets/Corporates-a3Z5BFu9.js").then((m) => {
	var _globalThis7;
	((_globalThis7 = globalThis).__ssrLazy || (_globalThis7.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Corporates");
	return m;
}));
var Contact = lazy(() => import("./assets/Contact-Ckei_mRc.js").then((m) => {
	var _globalThis8;
	((_globalThis8 = globalThis).__ssrLazy || (_globalThis8.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Contact");
	return m;
}));
var AppointmentBooking = lazy(() => import("./assets/AppointmentBooking-Ba-neWCN.js").then((m) => {
	var _globalThis9;
	((_globalThis9 = globalThis).__ssrLazy || (_globalThis9.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/AppointmentBooking");
	return m;
}));
var Login = lazy(() => import("./assets/Login-B2UmJ9-6.js").then((m) => {
	var _globalThis10;
	((_globalThis10 = globalThis).__ssrLazy || (_globalThis10.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Login");
	return m;
}));
var BookAppointment = lazy(() => import("./assets/BookAppointment-CH5AT8Bn.js").then((m) => {
	var _globalThis11;
	((_globalThis11 = globalThis).__ssrLazy || (_globalThis11.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/BookAppointment");
	return m;
}));
var VideoCall = lazy(() => import("./assets/VideoCall-BJvr4BR9.js").then((m) => {
	var _globalThis12;
	((_globalThis12 = globalThis).__ssrLazy || (_globalThis12.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/VideoCall");
	return m;
}));
var DirectVideoCall = lazy(() => import("./assets/DirectVideoCall-C14-gXUh.js").then((m) => {
	var _globalThis13;
	((_globalThis13 = globalThis).__ssrLazy || (_globalThis13.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/DirectVideoCall");
	return m;
}));
var AboutPage = lazy(() => import("./assets/AboutPage-DKTGEh8i.js").then((m) => {
	var _globalThis14;
	((_globalThis14 = globalThis).__ssrLazy || (_globalThis14.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/AboutPage");
	return m;
}));
var Telemedicine = lazy(() => import("./assets/Telemedicine-CXJbCEfl.js").then((m) => {
	var _globalThis15;
	((_globalThis15 = globalThis).__ssrLazy || (_globalThis15.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Blogs/Telemedicine");
	return m;
}));
var TelemedicineServices = lazy(() => import("./assets/TelemedicineServices-etPWjehX.js").then((m) => {
	var _globalThis16;
	((_globalThis16 = globalThis).__ssrLazy || (_globalThis16.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Blogs/TelemedicineServices");
	return m;
}));
var HowTelemedicineAppointmentWork = lazy(() => import("./assets/HowTelemedicineAppointmentWork-xpWgYMtI.js").then((m) => {
	var _globalThis17;
	((_globalThis17 = globalThis).__ssrLazy || (_globalThis17.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Blogs/HowTelemedicineAppointmentWork");
	return m;
}));
var OnlineDoctorConsultation = lazy(() => import("./assets/OnlineDoctorConsultation-37Q6vsGi.js").then((m) => {
	var _globalThis18;
	((_globalThis18 = globalThis).__ssrLazy || (_globalThis18.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Blogs/OnlineDoctorConsultation");
	return m;
}));
var TopTelemedicinePlatforms = lazy(() => import("./assets/TopTelemedicinePlatforms-BcpQHENm.js").then((m) => {
	var _globalThis19;
	((_globalThis19 = globalThis).__ssrLazy || (_globalThis19.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Blogs/TopTelemedicinePlatforms");
	return m;
}));
var TelemedicineSafe = lazy(() => import("./assets/TelemedicineSafe-C2tQ2C5o.js").then((m) => {
	var _globalThis20;
	((_globalThis20 = globalThis).__ssrLazy || (_globalThis20.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Blogs/TelemedicineSafe");
	return m;
}));
var TelemedicineInPerson = lazy(() => import("./assets/TelemedicineInPerson-BE0W7Drx.js").then((m) => {
	var _globalThis21;
	((_globalThis21 = globalThis).__ssrLazy || (_globalThis21.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Blogs/TelemedicineInPerson");
	return m;
}));
var TelemedicineCost = lazy(() => import("./assets/TelemedicineCost-DDlD3tri.js").then((m) => {
	var _globalThis22;
	((_globalThis22 = globalThis).__ssrLazy || (_globalThis22.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Blogs/TelemedicineCost");
	return m;
}));
var OnlineDoctorRealDoctor = lazy(() => import("./assets/OnlineDoctorsRealDoctors-DEfWhnHx.js").then((m) => {
	var _globalThis23;
	((_globalThis23 = globalThis).__ssrLazy || (_globalThis23.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Blogs/OnlineDoctorsRealDoctors");
	return m;
}));
var FutureofTelemedicine = lazy(() => import("./assets/FutureofTelemedicine-DDoGTBhu.js").then((m) => {
	var _globalThis24;
	((_globalThis24 = globalThis).__ssrLazy || (_globalThis24.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Blogs/FutureofTelemedicine");
	return m;
}));
var MigraineVsHeadache = lazy(() => import("./assets/MigraineVsHeadache-CKc-POGe.js").then((m) => {
	var _globalThis25;
	((_globalThis25 = globalThis).__ssrLazy || (_globalThis25.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Blogs/MigraineVsHeadache");
	return m;
}));
var TelehealthforHypertension = lazy(() => import("./assets/TelehealthforHypertension-Sd3VcCDT.js").then((m) => {
	var _globalThis26;
	((_globalThis26 = globalThis).__ssrLazy || (_globalThis26.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Blogs/TelehealthforHypertension");
	return m;
}));
var PCP = lazy(() => import("./assets/PCP-CO7W9Ndb.js").then((m) => {
	var _globalThis27;
	((_globalThis27 = globalThis).__ssrLazy || (_globalThis27.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/PCP");
	return m;
}));
var DoctorCareers = lazy(() => import("./assets/DoctorCareers-CXU9ivXq.js").then((m) => {
	var _globalThis28;
	((_globalThis28 = globalThis).__ssrLazy || (_globalThis28.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/DoctorCareers");
	return m;
}));
var FAQ = lazy(() => import("./assets/FAQPage-lBokvATW.js").then((m) => {
	var _globalThis29;
	((_globalThis29 = globalThis).__ssrLazy || (_globalThis29.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/FAQPage");
	return m;
}));
var ChildFamilyCare = lazy(() => import("./assets/ChildFamilyCare-e49uKXCP.js").then((m) => {
	var _globalThis30;
	((_globalThis30 = globalThis).__ssrLazy || (_globalThis30.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Categories/ChildFamilyCare");
	return m;
}));
var ChronicCareExpertOpinion = lazy(() => import("./assets/ChronicCareExpertOpinion-ClLZwUUs.js").then((m) => {
	var _globalThis31;
	((_globalThis31 = globalThis).__ssrLazy || (_globalThis31.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Categories/ChronicCareExpertOpinion");
	return m;
}));
var EyeEarBone = lazy(() => import("./assets/EyeEarBone-Dd2XiLZS.js").then((m) => {
	var _globalThis32;
	((_globalThis32 = globalThis).__ssrLazy || (_globalThis32.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Categories/EyeEarBone");
	return m;
}));
var GeneralEverydayCare = lazy(() => import("./assets/GeneralEverydayCare-B6yVFHA6.js").then((m) => {
	var _globalThis33;
	((_globalThis33 = globalThis).__ssrLazy || (_globalThis33.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Categories/GeneralEverydayCare");
	return m;
}));
var MenHealth = lazy(() => import("./assets/MenHealth-DKDrc9cp.js").then((m) => {
	var _globalThis34;
	((_globalThis34 = globalThis).__ssrLazy || (_globalThis34.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Categories/MenHealth");
	return m;
}));
var MentalHealth = lazy(() => import("./assets/MentalHealth-D0K2TrI1.js").then((m) => {
	var _globalThis35;
	((_globalThis35 = globalThis).__ssrLazy || (_globalThis35.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Categories/MentalHealth");
	return m;
}));
var CategorySexualHealth = lazy(() => import("./assets/Sexual-Health-DM_L5GM_.js").then((m) => {
	var _globalThis36;
	((_globalThis36 = globalThis).__ssrLazy || (_globalThis36.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Categories/Sexual-Health");
	return m;
}));
var SkinHair = lazy(() => import("./assets/SkinHair-CNB-3WQv.js").then((m) => {
	var _globalThis37;
	((_globalThis37 = globalThis).__ssrLazy || (_globalThis37.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Categories/SkinHair");
	return m;
}));
var TravelGlobalCare = lazy(() => import("./assets/TravelGlobalCare-DrTpqjXt.js").then((m) => {
	var _globalThis38;
	((_globalThis38 = globalThis).__ssrLazy || (_globalThis38.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Categories/TravelGlobalCare");
	return m;
}));
var WeightNurtrition = lazy(() => import("./assets/WeightNutrition-D82m_O_S.js").then((m) => {
	var _globalThis39;
	((_globalThis39 = globalThis).__ssrLazy || (_globalThis39.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Categories/WeightNutrition");
	return m;
}));
var WomenHealth = lazy(() => import("./assets/WomenHealth-DPXPU3tx.js").then((m) => {
	var _globalThis40;
	((_globalThis40 = globalThis).__ssrLazy || (_globalThis40.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Categories/WomenHealth");
	return m;
}));
var Arthritis = lazy(() => import("./assets/Arthritis-DYqbkKFx.js").then((m) => {
	var _globalThis41;
	((_globalThis41 = globalThis).__ssrLazy || (_globalThis41.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Arthritis");
	return m;
}));
var CancerSecond = lazy(() => import("./assets/CancerSecondOpinion-B0ODt7Hc.js").then((m) => {
	var _globalThis42;
	((_globalThis42 = globalThis).__ssrLazy || (_globalThis42.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/CancerSecondOpinion");
	return m;
}));
var ChestPain = lazy(() => import("./assets/ChestPain-DOTdRMbK.js").then((m) => {
	var _globalThis43;
	((_globalThis43 = globalThis).__ssrLazy || (_globalThis43.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/ChestPain");
	return m;
}));
var ChronicKidney = lazy(() => import("./assets/ChronicKidneyDisease-CeyW4S-7.js").then((m) => {
	var _globalThis44;
	((_globalThis44 = globalThis).__ssrLazy || (_globalThis44.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/ChronicKidneyDisease");
	return m;
}));
var ComplexDiagnosis = lazy(() => import("./assets/ComplexDiagnosisReview-D7MTntvr.js").then((m) => {
	var _globalThis45;
	((_globalThis45 = globalThis).__ssrLazy || (_globalThis45.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/ComplexDiagnosisReview");
	return m;
}));
var FattyLiver = lazy(() => import("./assets/FattyLiver-DRsXrgNZ.js").then((m) => {
	var _globalThis46;
	((_globalThis46 = globalThis).__ssrLazy || (_globalThis46.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/FattyLiver");
	return m;
}));
var HeartDisease = lazy(() => import("./assets/HeartDisease-C_K03bou.js").then((m) => {
	var _globalThis47;
	((_globalThis47 = globalThis).__ssrLazy || (_globalThis47.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/HeartDisease");
	return m;
}));
var HighBloodPressure = lazy(() => import("./assets/HighBloodPressure-B8SzSKp8.js").then((m) => {
	var _globalThis48;
	((_globalThis48 = globalThis).__ssrLazy || (_globalThis48.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/HighBloodPressure");
	return m;
}));
var HighCholesterol = lazy(() => import("./assets/HighCholesterol-3Tuqoc3q.js").then((m) => {
	var _globalThis49;
	((_globalThis49 = globalThis).__ssrLazy || (_globalThis49.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/HighCholesterol");
	return m;
}));
var HormoneImblance = lazy(() => import("./assets/HormoneImbalance-DPosZpHt.js").then((m) => {
	var _globalThis50;
	((_globalThis50 = globalThis).__ssrLazy || (_globalThis50.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/HormoneImbalance");
	return m;
}));
var MemoryConcerns = lazy(() => import("./assets/MemoryConcerns-B72YEcuK.js").then((m) => {
	var _globalThis51;
	((_globalThis51 = globalThis).__ssrLazy || (_globalThis51.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/MemoryConcerns");
	return m;
}));
var Obesity = lazy(() => import("./assets/Obesity-BVtG0s6I.js").then((m) => {
	var _globalThis52;
	((_globalThis52 = globalThis).__ssrLazy || (_globalThis52.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Obesity");
	return m;
}));
var Osteoarthritis = lazy(() => import("./assets/Osteoarthritis-BkGsKLhs.js").then((m) => {
	var _globalThis53;
	((_globalThis53 = globalThis).__ssrLazy || (_globalThis53.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Osteoarthritis");
	return m;
}));
var Osteoporosis = lazy(() => import("./assets/Osteoporosis-CghyhmnR.js").then((m) => {
	var _globalThis54;
	((_globalThis54 = globalThis).__ssrLazy || (_globalThis54.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Osteoporosis");
	return m;
}));
var Palpitations = lazy(() => import("./assets/Palpitations-BTqWluiB.js").then((m) => {
	var _globalThis55;
	((_globalThis55 = globalThis).__ssrLazy || (_globalThis55.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Palpitations");
	return m;
}));
var PostCovidConcerns = lazy(() => import("./assets/PostCovidConcerns-CTY_b6Ub.js").then((m) => {
	var _globalThis56;
	((_globalThis56 = globalThis).__ssrLazy || (_globalThis56.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/PostCovidConcerns");
	return m;
}));
var PreOpCardiacClearance = lazy(() => import("./assets/PreOpCardiacClearance-CDEwXVdm.js").then((m) => {
	var _globalThis57;
	((_globalThis57 = globalThis).__ssrLazy || (_globalThis57.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/PreOpCardiacClearance");
	return m;
}));
var RheumatoidArthritis = lazy(() => import("./assets/RheumatoidArthritis-IIZz0tkt.js").then((m) => {
	var _globalThis58;
	((_globalThis58 = globalThis).__ssrLazy || (_globalThis58.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/RheumatoidArthritis");
	return m;
}));
var SeizuresEpilepsyFollowUp = lazy(() => import("./assets/SeizuresEpilepsyFollowUp-1dRzrNn3.js").then((m) => {
	var _globalThis59;
	((_globalThis59 = globalThis).__ssrLazy || (_globalThis59.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/SeizuresEpilepsyFollowUp");
	return m;
}));
var SleepApnea = lazy(() => import("./assets/SleepApnea-z1Q4cHjI.js").then((m) => {
	var _globalThis60;
	((_globalThis60 = globalThis).__ssrLazy || (_globalThis60.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/SleepApnea");
	return m;
}));
var SurgerySecondOpinion = lazy(() => import("./assets/SurgerySecondOpinion-Cydq6RQp.js").then((m) => {
	var _globalThis61;
	((_globalThis61 = globalThis).__ssrLazy || (_globalThis61.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/SurgerySecondOpinion");
	return m;
}));
var ThyroidDisorders = lazy(() => import("./assets/ThyroidDisorders-BSgsU_23.js").then((m) => {
	var _globalThis62;
	((_globalThis62 = globalThis).__ssrLazy || (_globalThis62.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/ThyroidDisorders");
	return m;
}));
var TreatmentPlanReview = lazy(() => import("./assets/TreatmentPlanReview-wf4qCq_i.js").then((m) => {
	var _globalThis63;
	((_globalThis63 = globalThis).__ssrLazy || (_globalThis63.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/TreatmentPlanReview");
	return m;
}));
var Tremor = lazy(() => import("./assets/Tremor-DEfjrHv7.js").then((m) => {
	var _globalThis64;
	((_globalThis64 = globalThis).__ssrLazy || (_globalThis64.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Tremor");
	return m;
}));
var TypeTwoDiabetes = lazy(() => import("./assets/TypeTwoDiabetes-heZlCCIx.js").then((m) => {
	var _globalThis65;
	((_globalThis65 = globalThis).__ssrLazy || (_globalThis65.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/TypeTwoDiabetes");
	return m;
}));
var AbdominalPain = lazy(() => import("./assets/AbdominalPain-BmnMLD2R.js").then((m) => {
	var _globalThis66;
	((_globalThis66 = globalThis).__ssrLazy || (_globalThis66.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/AbdominalPain");
	return m;
}));
var BingeEating = lazy(() => import("./assets/BingeEating-CfA88Scl.js").then((m) => {
	var _globalThis67;
	((_globalThis67 = globalThis).__ssrLazy || (_globalThis67.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/BingeEating");
	return m;
}));
var Bloating = lazy(() => import("./assets/Bloating-DqIFg_A_.js").then((m) => {
	var _globalThis68;
	((_globalThis68 = globalThis).__ssrLazy || (_globalThis68.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Bloating");
	return m;
}));
var CholesterolLoweringDiet = lazy(() => import("./assets/CholesterolLoweringDiet-BDW0oQBo.js").then((m) => {
	var _globalThis69;
	((_globalThis69 = globalThis).__ssrLazy || (_globalThis69.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/CholesterolLoweringDiet");
	return m;
}));
var Dehydration = lazy(() => import("./assets/Dehydration-Cs64GZwT.js").then((m) => {
	var _globalThis70;
	((_globalThis70 = globalThis).__ssrLazy || (_globalThis70.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Dehydration");
	return m;
}));
var DiabeticDiet = lazy(() => import("./assets/DiabeticDiet-DnHjSoBh.js").then((m) => {
	var _globalThis71;
	((_globalThis71 = globalThis).__ssrLazy || (_globalThis71.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/DiabeticDiet");
	return m;
}));
var DietExercisePlanning = lazy(() => import("./assets/DietExercisePlanning-CW_eGz-b.js").then((m) => {
	var _globalThis72;
	((_globalThis72 = globalThis).__ssrLazy || (_globalThis72.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/DietExercisePlanning");
	return m;
}));
var FoodIntolerancePlanning = lazy(() => import("./assets/FoodIntolerancePlanning-CAob-emS.js").then((m) => {
	var _globalThis73;
	((_globalThis73 = globalThis).__ssrLazy || (_globalThis73.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/FoodIntolerancePlanning");
	return m;
}));
var Gastritis = lazy(() => import("./assets/Gastritis-DbCBKXXa.js").then((m) => {
	var _globalThis74;
	((_globalThis74 = globalThis).__ssrLazy || (_globalThis74.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Gastritis");
	return m;
}));
var GlpProgramEligibility = lazy(() => import("./assets/GlpProgramEligibility-B7rPOvx6.js").then((m) => {
	var _globalThis75;
	((_globalThis75 = globalThis).__ssrLazy || (_globalThis75.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/GlpProgramEligibility");
	return m;
}));
var HealthyHabitCoaching = lazy(() => import("./assets/HealthyHabitCoaching-wuMyw-CF.js").then((m) => {
	var _globalThis76;
	((_globalThis76 = globalThis).__ssrLazy || (_globalThis76.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/HealthyHabitCoaching");
	return m;
}));
var Hemorrhoids = lazy(() => import("./assets/Hemorrhoids-8BitHOfk.js").then((m) => {
	var _globalThis77;
	((_globalThis77 = globalThis).__ssrLazy || (_globalThis77.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Hemorrhoids");
	return m;
}));
var Indigestion = lazy(() => import("./assets/Indigestion-BGqDC6d3.js").then((m) => {
	var _globalThis78;
	((_globalThis78 = globalThis).__ssrLazy || (_globalThis78.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Indigestion");
	return m;
}));
var IrritableBowelSyndrome = lazy(() => import("./assets/IrritableBowelSyndrome-WqcgsYHz.js").then((m) => {
	var _globalThis79;
	((_globalThis79 = globalThis).__ssrLazy || (_globalThis79.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/IrritableBowelSyndrome");
	return m;
}));
var PregnancyNutrition = lazy(() => import("./assets/PregnancyNutrition-C_zUwLCR.js").then((m) => {
	var _globalThis80;
	((_globalThis80 = globalThis).__ssrLazy || (_globalThis80.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/PregnancyNutrition");
	return m;
}));
var SleepHygiene = lazy(() => import("./assets/SleepHygiene-Dw41molo.js").then((m) => {
	var _globalThis81;
	((_globalThis81 = globalThis).__ssrLazy || (_globalThis81.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/SleepHygiene");
	return m;
}));
var SportNutrition = lazy(() => import("./assets/SportsNutrition-BSaiFNqx.js").then((m) => {
	var _globalThis82;
	((_globalThis82 = globalThis).__ssrLazy || (_globalThis82.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/SportsNutrition");
	return m;
}));
var MetabolicSyndrome = lazy(() => import("./assets/MetabolicSyndrome-B8AtXSwz.js").then((m) => {
	var _globalThis83;
	((_globalThis83 = globalThis).__ssrLazy || (_globalThis83.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/MetabolicSyndrome");
	return m;
}));
var Vomiting = lazy(() => import("./assets/Vomiting-DJ1KKbk2.js").then((m) => {
	var _globalThis84;
	((_globalThis84 = globalThis).__ssrLazy || (_globalThis84.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Vomiting");
	return m;
}));
var WeightLossPlanning = lazy(() => import("./assets/WeightLossPlanning-C1azPNdT.js").then((m) => {
	var _globalThis85;
	((_globalThis85 = globalThis).__ssrLazy || (_globalThis85.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/WeightLossPlanning");
	return m;
}));
var BackPain = lazy(() => import("./assets/BackPain-BE7MeAyJ.js").then((m) => {
	var _globalThis86;
	((_globalThis86 = globalThis).__ssrLazy || (_globalThis86.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/BackPain");
	return m;
}));
var DryEyes = lazy(() => import("./assets/DryEyes-CyUWLaCt.js").then((m) => {
	var _globalThis87;
	((_globalThis87 = globalThis).__ssrLazy || (_globalThis87.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/DryEyes");
	return m;
}));
var EarPain = lazy(() => import("./assets/EarPain-DenuQ0J1.js").then((m) => {
	var _globalThis88;
	((_globalThis88 = globalThis).__ssrLazy || (_globalThis88.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/EarPain");
	return m;
}));
var EyeRedness = lazy(() => import("./assets/EyeRedness-dgpJTRwQ.js").then((m) => {
	var _globalThis89;
	((_globalThis89 = globalThis).__ssrLazy || (_globalThis89.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/EyeRedness");
	return m;
}));
var EyeStrain = lazy(() => import("./assets/EyeStrain-DOKvq6vr.js").then((m) => {
	var _globalThis90;
	((_globalThis90 = globalThis).__ssrLazy || (_globalThis90.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/EyeStrain");
	return m;
}));
var Hoarseness = lazy(() => import("./assets/Hoarseness-DDbp8p-s.js").then((m) => {
	var _globalThis91;
	((_globalThis91 = globalThis).__ssrLazy || (_globalThis91.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Hoarseness");
	return m;
}));
var KneePain = lazy(() => import("./assets/KneePain-DntqxauR.js").then((m) => {
	var _globalThis92;
	((_globalThis92 = globalThis).__ssrLazy || (_globalThis92.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/KneePain");
	return m;
}));
var MuscleStrain = lazy(() => import("./assets/MuscleStrain-CLebZHpv.js").then((m) => {
	var _globalThis93;
	((_globalThis93 = globalThis).__ssrLazy || (_globalThis93.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/MuscleStrain");
	return m;
}));
var NasalCongestion = lazy(() => import("./assets/NasalCongestion-C3w37urZ.js").then((m) => {
	var _globalThis94;
	((_globalThis94 = globalThis).__ssrLazy || (_globalThis94.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/NasalCongestion");
	return m;
}));
var NeckPain = lazy(() => import("./assets/NeckPain-CFfhgQBh.js").then((m) => {
	var _globalThis95;
	((_globalThis95 = globalThis).__ssrLazy || (_globalThis95.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/NeckPain");
	return m;
}));
var Burnout = lazy(() => import("./assets/Burnout-Bflwuu7W.js").then((m) => {
	var _globalThis96;
	((_globalThis96 = globalThis).__ssrLazy || (_globalThis96.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Burnout");
	return m;
}));
var NumbnessAndTingling = lazy(() => import("./assets/NumbnessAndTingling-2c1qGXcO.js").then((m) => {
	var _globalThis97;
	((_globalThis97 = globalThis).__ssrLazy || (_globalThis97.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/NumbnessAndTingling");
	return m;
}));
var Stye = lazy(() => import("./assets/Stye-DRAoqSAz.js").then((m) => {
	var _globalThis98;
	((_globalThis98 = globalThis).__ssrLazy || (_globalThis98.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Stye");
	return m;
}));
var SwollenFeetAnkles = lazy(() => import("./assets/SwollenFeetAnkles-CEeUxtqw.js").then((m) => {
	var _globalThis99;
	((_globalThis99 = globalThis).__ssrLazy || (_globalThis99.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/SwollenFeetAnkles");
	return m;
}));
var Tonsillitis = lazy(() => import("./assets/Tonsillitis-Bn82fbrl.js").then((m) => {
	var _globalThis100;
	((_globalThis100 = globalThis).__ssrLazy || (_globalThis100.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Tonsillitis");
	return m;
}));
var JointPain = lazy(() => import("./assets/JointPain-DH4GbPZa.js").then((m) => {
	var _globalThis101;
	((_globalThis101 = globalThis).__ssrLazy || (_globalThis101.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/JointPain");
	return m;
}));
var VisionChanges = lazy(() => import("./assets/VisionChanges-Bli2YJwS.js").then((m) => {
	var _globalThis102;
	((_globalThis102 = globalThis).__ssrLazy || (_globalThis102.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/VisionChanges");
	return m;
}));
var ChildhoodAllergies = lazy(() => import("./assets/ChildhoodAllergies-6oDcxBku.js").then((m) => {
	var _globalThis103;
	((_globalThis103 = globalThis).__ssrLazy || (_globalThis103.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/ChildhoodAllergies");
	return m;
}));
var EarPainChildren = lazy(() => import("./assets/EarPainChildren-DUwWMFEn.js").then((m) => {
	var _globalThis104;
	((_globalThis104 = globalThis).__ssrLazy || (_globalThis104.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/EarPainChildren");
	return m;
}));
var FeedingConcerns = lazy(() => import("./assets/FeedingConcerns-RLEqzekj.js").then((m) => {
	var _globalThis105;
	((_globalThis105 = globalThis).__ssrLazy || (_globalThis105.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/FeedingConcerns");
	return m;
}));
var MoodAnxietyTeens = lazy(() => import("./assets/MoodAnxietyTeens-CK_OXnRE.js").then((m) => {
	var _globalThis106;
	((_globalThis106 = globalThis).__ssrLazy || (_globalThis106.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/MoodAnxietyTeens");
	return m;
}));
var PediatricColdFlu = lazy(() => import("./assets/PediatricColdFlu-BAv7RQzJ.js").then((m) => {
	var _globalThis107;
	((_globalThis107 = globalThis).__ssrLazy || (_globalThis107.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/PediatricColdFlu");
	return m;
}));
var PediatricFever = lazy(() => import("./assets/PediatricFever-u88i6QiT.js").then((m) => {
	var _globalThis108;
	((_globalThis108 = globalThis).__ssrLazy || (_globalThis108.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/PediatricFever");
	return m;
}));
var PinkEyeChildren = lazy(() => import("./assets/PinkEyeChildren-BvMhqlzR.js").then((m) => {
	var _globalThis109;
	((_globalThis109 = globalThis).__ssrLazy || (_globalThis109.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/PinkEyeChildren");
	return m;
}));
var PubertyConcerns = lazy(() => import("./assets/PubertyConcerns-CRHWfzCf.js").then((m) => {
	var _globalThis110;
	((_globalThis110 = globalThis).__ssrLazy || (_globalThis110.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/PubertyConcerns");
	return m;
}));
var SkinRashChildren = lazy(() => import("./assets/SkinRashChildren-fQC211_F.js").then((m) => {
	var _globalThis111;
	((_globalThis111 = globalThis).__ssrLazy || (_globalThis111.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/SkinRashChildren");
	return m;
}));
var SoreThroatChildren = lazy(() => import("./assets/SoreThroatChildren-CoBKfEN0.js").then((m) => {
	var _globalThis112;
	((_globalThis112 = globalThis).__ssrLazy || (_globalThis112.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/SoreThroatChildren");
	return m;
}));
var SportsInjuries = lazy(() => import("./assets/SportsInjuries-CRQaaq_Q.js").then((m) => {
	var _globalThis113;
	((_globalThis113 = globalThis).__ssrLazy || (_globalThis113.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/SportsInjuries");
	return m;
}));
var StomachPainChildren = lazy(() => import("./assets/StomachPainChildren-D6-V5Zps.js").then((m) => {
	var _globalThis114;
	((_globalThis114 = globalThis).__ssrLazy || (_globalThis114.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/StomachPainChildren");
	return m;
}));
var GrowthDevelopment = lazy(() => import("./assets/GrowthDevelopment-DxdyLdf0.js").then((m) => {
	var _globalThis115;
	((_globalThis115 = globalThis).__ssrLazy || (_globalThis115.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/GrowthDevelopment");
	return m;
}));
var VomitingDiarrheaChildren = lazy(() => import("./assets/VomitingDiarrheaChildren-DzC5ukZZ.js").then((m) => {
	var _globalThis116;
	((_globalThis116 = globalThis).__ssrLazy || (_globalThis116.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/VomitingDiarrheaChildren");
	return m;
}));
var DoctorsNote = lazy(() => import("./assets/DoctorsNote-mNdv_svt.js").then((m) => {
	var _globalThis117;
	((_globalThis117 = globalThis).__ssrLazy || (_globalThis117.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/DoctorsNote");
	return m;
}));
var FollowUpConsultation = lazy(() => import("./assets/FollowUpConsultation-Di4o0oZu.js").then((m) => {
	var _globalThis118;
	((_globalThis118 = globalThis).__ssrLazy || (_globalThis118.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/FollowUpConsultation");
	return m;
}));
var LabResultsReview = lazy(() => import("./assets/LabResultReview-CjgJqPF6.js").then((m) => {
	var _globalThis119;
	((_globalThis119 = globalThis).__ssrLazy || (_globalThis119.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/LabResultReview");
	return m;
}));
var MedicationReview = lazy(() => import("./assets/MedicationReview-DGgOzF0I.js").then((m) => {
	var _globalThis120;
	((_globalThis120 = globalThis).__ssrLazy || (_globalThis120.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/MedicationReview");
	return m;
}));
var ReturnWorkClearance = lazy(() => import("./assets/ReturnWorkClearance-_nLp16mi.js").then((m) => {
	var _globalThis121;
	((_globalThis121 = globalThis).__ssrLazy || (_globalThis121.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/ReturnWorkClearance");
	return m;
}));
var SpecialistReferral = lazy(() => import("./assets/SpecialistReferral-D91-K7EZ.js").then((m) => {
	var _globalThis122;
	((_globalThis122 = globalThis).__ssrLazy || (_globalThis122.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/SpecialistReferral");
	return m;
}));
var AllergicRhinitis = lazy(() => import("./assets/AllergicRhinitis-28RLeNSn.js").then((m) => {
	var _globalThis123;
	((_globalThis123 = globalThis).__ssrLazy || (_globalThis123.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/AllergicRhinitis");
	return m;
}));
var Asthma = lazy(() => import("./assets/Asthma-CyDOT6wy.js").then((m) => {
	var _globalThis124;
	((_globalThis124 = globalThis).__ssrLazy || (_globalThis124.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Asthma");
	return m;
}));
var AsthmaFlareUp = lazy(() => import("./assets/AsthmaFlareUp-aicsDKfn.js").then((m) => {
	var _globalThis125;
	((_globalThis125 = globalThis).__ssrLazy || (_globalThis125.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/AsthmaFlareUp");
	return m;
}));
var Copd = lazy(() => import("./assets/Copd-CA49bBxk.js").then((m) => {
	var _globalThis126;
	((_globalThis126 = globalThis).__ssrLazy || (_globalThis126.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Copd");
	return m;
}));
var PersistentCough = lazy(() => import("./assets/PersistentCough-Duin_er6.js").then((m) => {
	var _globalThis127;
	((_globalThis127 = globalThis).__ssrLazy || (_globalThis127.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/PersistentCough");
	return m;
}));
var PneumoniaFollowUp = lazy(() => import("./assets/PneumoniaFollowUp-CQ9ZSKqS.js").then((m) => {
	var _globalThis128;
	((_globalThis128 = globalThis).__ssrLazy || (_globalThis128.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/PneumoniaFollowUp");
	return m;
}));
var ShortnessOfBreath = lazy(() => import("./assets/ShortnessBreath-DuraKiT2.js").then((m) => {
	var _globalThis129;
	((_globalThis129 = globalThis).__ssrLazy || (_globalThis129.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/ShortnessBreath");
	return m;
}));
var UpperRespiratoryInfection = lazy(() => import("./assets/UpperRespiratoryInfection-WCwLDdR7.js").then((m) => {
	var _globalThis130;
	((_globalThis130 = globalThis).__ssrLazy || (_globalThis130.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/UpperRespiratoryInfection");
	return m;
}));
var Wheezing = lazy(() => import("./assets/Wheezing-2oSJ4XHJ.js").then((m) => {
	var _globalThis131;
	((_globalThis131 = globalThis).__ssrLazy || (_globalThis131.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Wheezing");
	return m;
}));
var Chlamydia = lazy(() => import("./assets/Chlamydia-DnwfrstY.js").then((m) => {
	var _globalThis132;
	((_globalThis132 = globalThis).__ssrLazy || (_globalThis132.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Chlamydia");
	return m;
}));
var GenitalItching = lazy(() => import("./assets/GenitalItching-3jQAH1M1.js").then((m) => {
	var _globalThis133;
	((_globalThis133 = globalThis).__ssrLazy || (_globalThis133.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/GenitalItching");
	return m;
}));
var GenitalRash = lazy(() => import("./assets/GenitalRash-O4j2zek5.js").then((m) => {
	var _globalThis134;
	((_globalThis134 = globalThis).__ssrLazy || (_globalThis134.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/GenitalRash");
	return m;
}));
var Gonorrhea = lazy(() => import("./assets/Gonorrhea-Bhs7mS0M.js").then((m) => {
	var _globalThis135;
	((_globalThis135 = globalThis).__ssrLazy || (_globalThis135.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Gonorrhea");
	return m;
}));
var Herpes = lazy(() => import("./assets/Herpes-CPcE0IJX.js").then((m) => {
	var _globalThis136;
	((_globalThis136 = globalThis).__ssrLazy || (_globalThis136.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Herpes");
	return m;
}));
var HivPreventionGuidance = lazy(() => import("./assets/HivPreventionGuidance-B75mJ0Tt.js").then((m) => {
	var _globalThis137;
	((_globalThis137 = globalThis).__ssrLazy || (_globalThis137.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/HivPreventionGuidance");
	return m;
}));
var PartnerExposureConcerns = lazy(() => import("./assets/PartnerExposureConcerns-C5HNI22b.js").then((m) => {
	var _globalThis138;
	((_globalThis138 = globalThis).__ssrLazy || (_globalThis138.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/PartnerExposureConcerns");
	return m;
}));
var SafeSexCounseling = lazy(() => import("./assets/SafeSexCounseling-Dc_x1m0w.js").then((m) => {
	var _globalThis139;
	((_globalThis139 = globalThis).__ssrLazy || (_globalThis139.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/SafeSexCounseling");
	return m;
}));
var StiConsultation = lazy(() => import("./assets/StiConsultation-B90zcQAw.js").then((m) => {
	var _globalThis140;
	((_globalThis140 = globalThis).__ssrLazy || (_globalThis140.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/StiConsultation");
	return m;
}));
var Acne = lazy(() => import("./assets/Acne-BRMMnQ63.js").then((m) => {
	var _globalThis141;
	((_globalThis141 = globalThis).__ssrLazy || (_globalThis141.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Acne");
	return m;
}));
var AthletesFoot = lazy(() => import("./assets/AthletesFoot-DbFAAG0l.js").then((m) => {
	var _globalThis142;
	((_globalThis142 = globalThis).__ssrLazy || (_globalThis142.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/AthletesFoot");
	return m;
}));
var Cellulitis = lazy(() => import("./assets/Cellulitis-2Bov7WQq.js").then((m) => {
	var _globalThis143;
	((_globalThis143 = globalThis).__ssrLazy || (_globalThis143.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Cellulitis");
	return m;
}));
var ColdSores = lazy(() => import("./assets/ColdSores-ClQP-ELL.js").then((m) => {
	var _globalThis144;
	((_globalThis144 = globalThis).__ssrLazy || (_globalThis144.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/ColdSores");
	return m;
}));
var ContactDermatitis = lazy(() => import("./assets/ContactDermatitis-BYV5zSPP.js").then((m) => {
	var _globalThis145;
	((_globalThis145 = globalThis).__ssrLazy || (_globalThis145.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/ContactDermatitis");
	return m;
}));
var Eczema = lazy(() => import("./assets/Eczema-D2qd1le4.js").then((m) => {
	var _globalThis146;
	((_globalThis146 = globalThis).__ssrLazy || (_globalThis146.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Eczema");
	return m;
}));
var FungalSkinInfection = lazy(() => import("./assets/FungalSkinInfection-CVpExDfe.js").then((m) => {
	var _globalThis147;
	((_globalThis147 = globalThis).__ssrLazy || (_globalThis147.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/FungalSkinInfection");
	return m;
}));
var HairLoss1 = lazy(() => import("./assets/HairLoss-BG-TTgsA.js").then((m) => {
	var _globalThis148;
	((_globalThis148 = globalThis).__ssrLazy || (_globalThis148.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/HairLoss");
	return m;
}));
var Hives = lazy(() => import("./assets/Hives-COmMN-9O.js").then((m) => {
	var _globalThis149;
	((_globalThis149 = globalThis).__ssrLazy || (_globalThis149.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Hives");
	return m;
}));
var ItchySkin = lazy(() => import("./assets/ItchySkin-M-LM34eU.js").then((m) => {
	var _globalThis150;
	((_globalThis150 = globalThis).__ssrLazy || (_globalThis150.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/ItchySkin");
	return m;
}));
var MoleSkinChecks = lazy(() => import("./assets/MoleSkinChecks-CQjAu-54.js").then((m) => {
	var _globalThis151;
	((_globalThis151 = globalThis).__ssrLazy || (_globalThis151.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/MoleSkinChecks");
	return m;
}));
var NailProblems = lazy(() => import("./assets/NailProblems-DCjXAFeb.js").then((m) => {
	var _globalThis152;
	((_globalThis152 = globalThis).__ssrLazy || (_globalThis152.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/NailProblems");
	return m;
}));
var Psoriasis = lazy(() => import("./assets/Psoriasis-B1Qav2q9.js").then((m) => {
	var _globalThis153;
	((_globalThis153 = globalThis).__ssrLazy || (_globalThis153.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Psoriasis");
	return m;
}));
var Ringworm = lazy(() => import("./assets/Ringworm-CdhcMTf6.js").then((m) => {
	var _globalThis154;
	((_globalThis154 = globalThis).__ssrLazy || (_globalThis154.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Ringworm");
	return m;
}));
var Shingles = lazy(() => import("./assets/Shingles-CSmwksuY.js").then((m) => {
	var _globalThis155;
	((_globalThis155 = globalThis).__ssrLazy || (_globalThis155.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Shingles");
	return m;
}));
var Rosacea = lazy(() => import("./assets/Rosacea-DthHYB0B.js").then((m) => {
	var _globalThis156;
	((_globalThis156 = globalThis).__ssrLazy || (_globalThis156.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Rosacea");
	return m;
}));
var SkinRash = lazy(() => import("./assets/SkinRash-m1wqHrET.js").then((m) => {
	var _globalThis157;
	((_globalThis157 = globalThis).__ssrLazy || (_globalThis157.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/SkinRash");
	return m;
}));
var Warts = lazy(() => import("./assets/Warts-Do3i67v6.js").then((m) => {
	var _globalThis158;
	((_globalThis158 = globalThis).__ssrLazy || (_globalThis158.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Warts");
	return m;
}));
var AltitudeSickness = lazy(() => import("./assets/AltitudeSickness-CV7O5if2.js").then((m) => {
	var _globalThis159;
	((_globalThis159 = globalThis).__ssrLazy || (_globalThis159.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/AltitudeSickness");
	return m;
}));
var CrossBorderConsultation = lazy(() => import("./assets/CrossBorderConsultation-CoopxnA2.js").then((m) => {
	var _globalThis160;
	((_globalThis160 = globalThis).__ssrLazy || (_globalThis160.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/CrossBorderConsultation");
	return m;
}));
var EmergencyTeleconsultationAbroad = lazy(() => import("./assets/EmergencyTeleconsultationAbroad-CplBfNgL.js").then((m) => {
	var _globalThis161;
	((_globalThis161 = globalThis).__ssrLazy || (_globalThis161.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/EmergencyTeleconsultationAbroad");
	return m;
}));
var FitnessTravelEvaluation = lazy(() => import("./assets/FitnessTravelEvaluation-F_Ao53ep.js").then((m) => {
	var _globalThis162;
	((_globalThis162 = globalThis).__ssrLazy || (_globalThis162.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/FitnessTravelEvaluation");
	return m;
}));
var FoodPoisoningWhileTraveling = lazy(() => import("./assets/FoodPoisoningWhileTraveling-BE3RaA-A.js").then((m) => {
	var _globalThis163;
	((_globalThis163 = globalThis).__ssrLazy || (_globalThis163.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/FoodPoisoningWhileTraveling");
	return m;
}));
var InternationalMedicalAssistance = lazy(() => import("./assets/InternationalMedicalAssistance-Bso-TXvB.js").then((m) => {
	var _globalThis164;
	((_globalThis164 = globalThis).__ssrLazy || (_globalThis164.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/InternationalMedicalAssistance");
	return m;
}));
var JetLag = lazy(() => import("./assets/JetLag-XBIuyFIz.js").then((m) => {
	var _globalThis165;
	((_globalThis165 = globalThis).__ssrLazy || (_globalThis165.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/JetLag");
	return m;
}));
var MalariaPrevention = lazy(() => import("./assets/MalariaPrevention-DlkHR43I.js").then((m) => {
	var _globalThis166;
	((_globalThis166 = globalThis).__ssrLazy || (_globalThis166.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/MalariaPrevention");
	return m;
}));
var MedicationRefillTraveling = lazy(() => import("./assets/MedicationRefillTraveling-DzGIbCA1.js").then((m) => {
	var _globalThis167;
	((_globalThis167 = globalThis).__ssrLazy || (_globalThis167.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/MedicationRefillTraveling");
	return m;
}));
var MotionSickness = lazy(() => import("./assets/MotionSickness-BCa6ujET.js").then((m) => {
	var _globalThis168;
	((_globalThis168 = globalThis).__ssrLazy || (_globalThis168.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/MotionSickness");
	return m;
}));
var PostTravelSymptoms = lazy(() => import("./assets/PostTravelSymptoms-Bzmlfi_B.js").then((m) => {
	var _globalThis169;
	((_globalThis169 = globalThis).__ssrLazy || (_globalThis169.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/PostTravelSymptoms");
	return m;
}));
var PreTravelVaccinations = lazy(() => import("./assets/PreTravelVaccination-lCh8Q2GO.js").then((m) => {
	var _globalThis170;
	((_globalThis170 = globalThis).__ssrLazy || (_globalThis170.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/PreTravelVaccination");
	return m;
}));
var ReferralCoordinationOverseas = lazy(() => import("./assets/ReferralCoordinationOverseas-CjPPWiX8.js").then((m) => {
	var _globalThis171;
	((_globalThis171 = globalThis).__ssrLazy || (_globalThis171.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/ReferralCoordinationOverseas");
	return m;
}));
var TravelMedicalCertificate = lazy(() => import("./assets/TravelMedicalCertificate-Bs9YzrKj.js").then((m) => {
	var _globalThis172;
	((_globalThis172 = globalThis).__ssrLazy || (_globalThis172.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/TravelMedicalCertificate");
	return m;
}));
var TravelRelatedFever = lazy(() => import("./assets/TravelRelatedFever-sS8NxSXy.js").then((m) => {
	var _globalThis173;
	((_globalThis173 = globalThis).__ssrLazy || (_globalThis173.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/TravelRelatedFever");
	return m;
}));
var TravelersDiarrhea1 = lazy(() => import("./assets/TravelersDiarrhea-DknPVDH0.js").then((m) => {
	var _globalThis174;
	((_globalThis174 = globalThis).__ssrLazy || (_globalThis174.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/TravelersDiarrhea");
	return m;
}));
var AcidRefluxGerd = lazy(() => import("./assets/AcidRefluxGerd-bEuOyxac.js").then((m) => {
	var _globalThis175;
	((_globalThis175 = globalThis).__ssrLazy || (_globalThis175.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/AcidRefluxGerd");
	return m;
}));
var BodyAches = lazy(() => import("./assets/BodyAches-qvnLIsLt.js").then((m) => {
	var _globalThis176;
	((_globalThis176 = globalThis).__ssrLazy || (_globalThis176.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/BodyAches");
	return m;
}));
var Bronchitis = lazy(() => import("./assets/Bronchitis-DkPSKk4K.js").then((m) => {
	var _globalThis177;
	((_globalThis177 = globalThis).__ssrLazy || (_globalThis177.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Bronchitis");
	return m;
}));
var ColdAndFlu = lazy(() => import("./assets/ColdAndFlu-BAQYaUSt.js").then((m) => {
	var _globalThis178;
	((_globalThis178 = globalThis).__ssrLazy || (_globalThis178.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/ColdAndFlu");
	return m;
}));
var Constipation = lazy(() => import("./assets/Constipation-RFf8jITa.js").then((m) => {
	var _globalThis179;
	((_globalThis179 = globalThis).__ssrLazy || (_globalThis179.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Constipation");
	return m;
}));
var Cough = lazy(() => import("./assets/Cough-Ba8zSBWt.js").then((m) => {
	var _globalThis180;
	((_globalThis180 = globalThis).__ssrLazy || (_globalThis180.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Cough");
	return m;
}));
var Covid19 = lazy(() => import("./assets/Covid19-gqyFCwc9.js").then((m) => {
	var _globalThis181;
	((_globalThis181 = globalThis).__ssrLazy || (_globalThis181.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Covid19");
	return m;
}));
var Diarrhea = lazy(() => import("./assets/Diarrhea-BTKRnDja.js").then((m) => {
	var _globalThis182;
	((_globalThis182 = globalThis).__ssrLazy || (_globalThis182.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Diarrhea");
	return m;
}));
var Dizziness = lazy(() => import("./assets/Dizziness-CHgoON18.js").then((m) => {
	var _globalThis183;
	((_globalThis183 = globalThis).__ssrLazy || (_globalThis183.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Dizziness");
	return m;
}));
var EarInfection1 = lazy(() => import("./assets/EarInfection-B9O9ErSA.js").then((m) => {
	var _globalThis184;
	((_globalThis184 = globalThis).__ssrLazy || (_globalThis184.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/EarInfection");
	return m;
}));
var Fatigue = lazy(() => import("./assets/Fatigue-DFu_tu6r.js").then((m) => {
	var _globalThis185;
	((_globalThis185 = globalThis).__ssrLazy || (_globalThis185.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Fatigue");
	return m;
}));
var Fever = lazy(() => import("./assets/Fever-bwKX6-l1.js").then((m) => {
	var _globalThis186;
	((_globalThis186 = globalThis).__ssrLazy || (_globalThis186.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Fever");
	return m;
}));
var FoodPoisoning = lazy(() => import("./assets/FoodPoisoning-pqPSLKTg.js").then((m) => {
	var _globalThis187;
	((_globalThis187 = globalThis).__ssrLazy || (_globalThis187.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/FoodPoisoning");
	return m;
}));
var Headache = lazy(() => import("./assets/Headache-DMx26vRm.js").then((m) => {
	var _globalThis188;
	((_globalThis188 = globalThis).__ssrLazy || (_globalThis188.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Headache");
	return m;
}));
var InsectBites = lazy(() => import("./assets/InsectBites-Cxyp-N3X.js").then((m) => {
	var _globalThis189;
	((_globalThis189 = globalThis).__ssrLazy || (_globalThis189.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/InsectBites");
	return m;
}));
var Migraine = lazy(() => import("./assets/Migraine-BgK68fJ2.js").then((m) => {
	var _globalThis190;
	((_globalThis190 = globalThis).__ssrLazy || (_globalThis190.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Migraine");
	return m;
}));
var MinorBurns = lazy(() => import("./assets/MinorBurns-CjFQqKkG.js").then((m) => {
	var _globalThis191;
	((_globalThis191 = globalThis).__ssrLazy || (_globalThis191.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/MinorBurns");
	return m;
}));
var MinorInfections = lazy(() => import("./assets/MinorInfections-DmiTFcdS.js").then((m) => {
	var _globalThis192;
	((_globalThis192 = globalThis).__ssrLazy || (_globalThis192.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/MinorInfections");
	return m;
}));
var MultiSystemComplaints = lazy(() => import("./assets/MultiSystemComplaints-B2djAsJ0.js").then((m) => {
	var _globalThis193;
	((_globalThis193 = globalThis).__ssrLazy || (_globalThis193.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/MultiSystemComplaints");
	return m;
}));
var NauseaAndVomiting = lazy(() => import("./assets/NauseaAndVomiting-BxD66jHs.js").then((m) => {
	var _globalThis194;
	((_globalThis194 = globalThis).__ssrLazy || (_globalThis194.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/NauseaAndVomiting");
	return m;
}));
var PinkEye = lazy(() => import("./assets/PinkEye-CcTfccsS.js").then((m) => {
	var _globalThis195;
	((_globalThis195 = globalThis).__ssrLazy || (_globalThis195.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/PinkEye");
	return m;
}));
var PreventiveScreening = lazy(() => import("./assets/PreventiveScreening--dLsliay.js").then((m) => {
	var _globalThis196;
	((_globalThis196 = globalThis).__ssrLazy || (_globalThis196.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/PreventiveScreening");
	return m;
}));
var RoutineCheckUps = lazy(() => import("./assets/RoutineCheckUps-BJpoFizN.js").then((m) => {
	var _globalThis197;
	((_globalThis197 = globalThis).__ssrLazy || (_globalThis197.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/RoutineCheckUps");
	return m;
}));
var SeasonalAllergies = lazy(() => import("./assets/SeasonalAllergies-gH5mAcq3.js").then((m) => {
	var _globalThis198;
	((_globalThis198 = globalThis).__ssrLazy || (_globalThis198.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/SeasonalAllergies");
	return m;
}));
var SinusInfection = lazy(() => import("./assets/SinusInfection-DjLeFhOV.js").then((m) => {
	var _globalThis199;
	((_globalThis199 = globalThis).__ssrLazy || (_globalThis199.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/SinusInfection");
	return m;
}));
var SoreThroat = lazy(() => import("./assets/SoreThroat-CGxeNTej.js").then((m) => {
	var _globalThis200;
	((_globalThis200 = globalThis).__ssrLazy || (_globalThis200.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/SoreThroat");
	return m;
}));
var StrepThroat = lazy(() => import("./assets/StrepThroat-BzARuUXx.js").then((m) => {
	var _globalThis201;
	((_globalThis201 = globalThis).__ssrLazy || (_globalThis201.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/StrepThroat");
	return m;
}));
var UndiagnosedSymptoms = lazy(() => import("./assets/UndiagnosedSymptoms-CB1aaGh4.js").then((m) => {
	var _globalThis202;
	((_globalThis202 = globalThis).__ssrLazy || (_globalThis202.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/UndiagnosedSymptoms");
	return m;
}));
var VaccinationAdvice = lazy(() => import("./assets/VaccinationAdvice-u3kBhrWX.js").then((m) => {
	var _globalThis203;
	((_globalThis203 = globalThis).__ssrLazy || (_globalThis203.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/VaccinationAdvice");
	return m;
}));
var WholeFamilyIllnesses = lazy(() => import("./assets/WholeFamilyIllnesses-CoB8ScW6.js").then((m) => {
	var _globalThis204;
	((_globalThis204 = globalThis).__ssrLazy || (_globalThis204.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/WholeFamilyIllnesses");
	return m;
}));
var BloodInUrine = lazy(() => import("./assets/BloodInUrine-BVPcxp00.js").then((m) => {
	var _globalThis205;
	((_globalThis205 = globalThis).__ssrLazy || (_globalThis205.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/BloodInUrine");
	return m;
}));
var BurningUrination = lazy(() => import("./assets/BurningUrination-BuwGugno.js").then((m) => {
	var _globalThis206;
	((_globalThis206 = globalThis).__ssrLazy || (_globalThis206.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/BurningUrination");
	return m;
}));
var FrequentUrination = lazy(() => import("./assets/FrequentUrination-BQ2IMk1u.js").then((m) => {
	var _globalThis207;
	((_globalThis207 = globalThis).__ssrLazy || (_globalThis207.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/FrequentUrination");
	return m;
}));
var KidneyStones = lazy(() => import("./assets/KidneyStones-AbHhPdNk.js").then((m) => {
	var _globalThis208;
	((_globalThis208 = globalThis).__ssrLazy || (_globalThis208.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/KidneyStones");
	return m;
}));
var UrinaryIncontinence = lazy(() => import("./assets/UrinaryIncontinence-ve5bi3Gg.js").then((m) => {
	var _globalThis209;
	((_globalThis209 = globalThis).__ssrLazy || (_globalThis209.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/UrinaryIncontinence");
	return m;
}));
var UrinaryTractInfection = lazy(() => import("./assets/UrinaryTractInfection-deMAuOk7.js").then((m) => {
	var _globalThis210;
	((_globalThis210 = globalThis).__ssrLazy || (_globalThis210.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/UrinaryTractInfection");
	return m;
}));
var BacterialVaginosis = lazy(() => import("./assets/BacterialVaginosis-BJSQZc2a.js").then((m) => {
	var _globalThis211;
	((_globalThis211 = globalThis).__ssrLazy || (_globalThis211.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/BacterialVaginosis");
	return m;
}));
var BirthControlConsultation = lazy(() => import("./assets/BirthControlConsultation-DeQPG_L5.js").then((m) => {
	var _globalThis212;
	((_globalThis212 = globalThis).__ssrLazy || (_globalThis212.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/BirthControlConsultation");
	return m;
}));
var EmergencyContraceptionGuidance = lazy(() => import("./assets/EmergencyContraceptionGuidance-DOU7kQXb.js").then((m) => {
	var _globalThis213;
	((_globalThis213 = globalThis).__ssrLazy || (_globalThis213.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/EmergencyContraceptionGuidance");
	return m;
}));
var HeavyPeriods = lazy(() => import("./assets/HeavyPeriods-vNCQe3-x.js").then((m) => {
	var _globalThis214;
	((_globalThis214 = globalThis).__ssrLazy || (_globalThis214.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/HeavyPeriods");
	return m;
}));
var IrregularPeriods = lazy(() => import("./assets/IrregularPeriods-D6jm14jl.js").then((m) => {
	var _globalThis215;
	((_globalThis215 = globalThis).__ssrLazy || (_globalThis215.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/IrregularPeriods");
	return m;
}));
var LatchProblems = lazy(() => import("./assets/LatchProblems-vpGHLT52.js").then((m) => {
	var _globalThis216;
	((_globalThis216 = globalThis).__ssrLazy || (_globalThis216.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/LatchProblems");
	return m;
}));
var LowMilkSupply = lazy(() => import("./assets/LowMilkSupply-DGfMcE5g.js").then((m) => {
	var _globalThis217;
	((_globalThis217 = globalThis).__ssrLazy || (_globalThis217.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/LowMilkSupply");
	return m;
}));
var MenopauseSymptoms = lazy(() => import("./assets/MenopauseSymptoms-BSQO7Ocq.js").then((m) => {
	var _globalThis218;
	((_globalThis218 = globalThis).__ssrLazy || (_globalThis218.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/MenopauseSymptoms");
	return m;
}));
var MenstrualCramps = lazy(() => import("./assets/MenstrualCramps-a96qIOG7.js").then((m) => {
	var _globalThis219;
	((_globalThis219 = globalThis).__ssrLazy || (_globalThis219.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/MenstrualCramps");
	return m;
}));
var NipplePain = lazy(() => import("./assets/NipplePain-v9zsRSaP.js").then((m) => {
	var _globalThis220;
	((_globalThis220 = globalThis).__ssrLazy || (_globalThis220.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/NipplePain");
	return m;
}));
var Pcos = lazy(() => import("./assets/Pcos-Bpoi-70K.js").then((m) => {
	var _globalThis221;
	((_globalThis221 = globalThis).__ssrLazy || (_globalThis221.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Pcos");
	return m;
}));
var PelvicPain = lazy(() => import("./assets/PelvicPain-CJuvQ8ms.js").then((m) => {
	var _globalThis222;
	((_globalThis222 = globalThis).__ssrLazy || (_globalThis222.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/PelvicPain");
	return m;
}));
var PerinatalAnxiety = lazy(() => import("./assets/PerinatalAnxiety-B-Hvjl6y.js").then((m) => {
	var _globalThis223;
	((_globalThis223 = globalThis).__ssrLazy || (_globalThis223.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/PerinatalAnxiety");
	return m;
}));
var Pmdd = lazy(() => import("./assets/Pmdd-SpFOFOTu.js").then((m) => {
	var _globalThis224;
	((_globalThis224 = globalThis).__ssrLazy || (_globalThis224.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Pmdd");
	return m;
}));
var PostnatalDepression = lazy(() => import("./assets/PostnatalDepression-CUcRIUOm.js").then((m) => {
	var _globalThis225;
	((_globalThis225 = globalThis).__ssrLazy || (_globalThis225.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/PostnatalDepression");
	return m;
}));
var PostpartumConcerns = lazy(() => import("./assets/PostpartumConcerns-r4rOOjPH.js").then((m) => {
	var _globalThis226;
	((_globalThis226 = globalThis).__ssrLazy || (_globalThis226.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/PostpartumConcerns");
	return m;
}));
var PregnancyRelatedQuestions = lazy(() => import("./assets/PregnancyRelatedQuestions-BXV6Gw1M.js").then((m) => {
	var _globalThis227;
	((_globalThis227 = globalThis).__ssrLazy || (_globalThis227.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/PregnancyRelatedQuestions");
	return m;
}));
var PrenatalConsultation = lazy(() => import("./assets/PrenatalConsultation-DG_o_59w.js").then((m) => {
	var _globalThis228;
	((_globalThis228 = globalThis).__ssrLazy || (_globalThis228.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/PrenatalConsultation");
	return m;
}));
var VaginalYeastInfection = lazy(() => import("./assets/VaginalYeastInfection-DHojG9hV.js").then((m) => {
	var _globalThis229;
	((_globalThis229 = globalThis).__ssrLazy || (_globalThis229.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/VaginalYeastInfection");
	return m;
}));
var WeaningGuidance = lazy(() => import("./assets/WeaningGuidance-CIPLT8cK.js").then((m) => {
	var _globalThis230;
	((_globalThis230 = globalThis).__ssrLazy || (_globalThis230.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/WeaningGuidance");
	return m;
}));
var BladderProblems1 = lazy(() => import("./assets/BladderProblems-C-9zANkM.js").then((m) => {
	var _globalThis231;
	((_globalThis231 = globalThis).__ssrLazy || (_globalThis231.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/BladderProblems");
	return m;
}));
var ErectileDysfunction1 = lazy(() => import("./assets/ErectileDysfunction-DN_tvj2f.js").then((m) => {
	var _globalThis232;
	((_globalThis232 = globalThis).__ssrLazy || (_globalThis232.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/ErectileDysfunction");
	return m;
}));
var HairLossMensHealth = lazy(() => import("./assets/HairLossMensHealth-y2bb1l35.js").then((m) => {
	var _globalThis233;
	((_globalThis233 = globalThis).__ssrLazy || (_globalThis233.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/HairLossMensHealth");
	return m;
}));
var LowLibido1 = lazy(() => import("./assets/LowLibido-BfWtaRoA.js").then((m) => {
	var _globalThis234;
	((_globalThis234 = globalThis).__ssrLazy || (_globalThis234.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/LowLibido");
	return m;
}));
var LowTestosteroneSymptoms1 = lazy(() => import("./assets/LowTestosteroneSymptoms-CaN_iU0u.js").then((m) => {
	var _globalThis235;
	((_globalThis235 = globalThis).__ssrLazy || (_globalThis235.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/LowTestosteroneSymptoms");
	return m;
}));
var MensWellnessConsultation1 = lazy(() => import("./assets/MensWellnessConsultation-BA-5j5mV.js").then((m) => {
	var _globalThis236;
	((_globalThis236 = globalThis).__ssrLazy || (_globalThis236.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/MensWellnessConsultation");
	return m;
}));
var PrematureEjaculation1 = lazy(() => import("./assets/PrematureEjaculation-D65VjObG.js").then((m) => {
	var _globalThis237;
	((_globalThis237 = globalThis).__ssrLazy || (_globalThis237.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/PrematureEjaculation");
	return m;
}));
var ProstateHealth1 = lazy(() => import("./assets/ProstateHealth-DGYJxtZV.js").then((m) => {
	var _globalThis238;
	((_globalThis238 = globalThis).__ssrLazy || (_globalThis238.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/ProstateHealth");
	return m;
}));
var UrinarySymptomsMen1 = lazy(() => import("./assets/UrinarySymptomsMen-DktFdVrr.js").then((m) => {
	var _globalThis239;
	((_globalThis239 = globalThis).__ssrLazy || (_globalThis239.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/UrinarySymptomsMen");
	return m;
}));
var Vertigo = lazy(() => import("./assets/Vertigo-CRJ4OX09.js").then((m) => {
	var _globalThis240;
	((_globalThis240 = globalThis).__ssrLazy || (_globalThis240.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Vertigo");
	return m;
}));
var Stress = lazy(() => import("./assets/Stress-DQKCnD9i.js").then((m) => {
	var _globalThis241;
	((_globalThis241 = globalThis).__ssrLazy || (_globalThis241.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Stress");
	return m;
}));
var AngerManagement = lazy(() => import("./assets/AngerManagement-ZUvGE2cB.js").then((m) => {
	var _globalThis242;
	((_globalThis242 = globalThis).__ssrLazy || (_globalThis242.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/AngerManagement");
	return m;
}));
var AdjustmentDifficulties = lazy(() => import("./assets/AdjustmentDifficulties-BTsIzlXN.js").then((m) => {
	var _globalThis243;
	((_globalThis243 = globalThis).__ssrLazy || (_globalThis243.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/AdjustmentDifficulties");
	return m;
}));
var SubstanceUseSupport = lazy(() => import("./assets/SubstanceUseSupport-Dr_i4TOr.js").then((m) => {
	var _globalThis244;
	((_globalThis244 = globalThis).__ssrLazy || (_globalThis244.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/SubstanceUseSupport");
	return m;
}));
var SleepRelatedAnxiety = lazy(() => import("./assets/SleepRelatedAnxiety-BOcDmKlb.js").then((m) => {
	var _globalThis245;
	((_globalThis245 = globalThis).__ssrLazy || (_globalThis245.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/SleepRelatedAnxiety");
	return m;
}));
var Depression = lazy(() => import("./assets/Depression-Cn837jHq.js").then((m) => {
	var _globalThis246;
	((_globalThis246 = globalThis).__ssrLazy || (_globalThis246.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Depression");
	return m;
}));
var Anxiety = lazy(() => import("./assets/Anxiety-CG5O32Dk.js").then((m) => {
	var _globalThis247;
	((_globalThis247 = globalThis).__ssrLazy || (_globalThis247.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Anxiety");
	return m;
}));
var BipolarDisorderFollowUp = lazy(() => import("./assets/BipolarDisorderFollowUp-DEGQpb5D.js").then((m) => {
	var _globalThis248;
	((_globalThis248 = globalThis).__ssrLazy || (_globalThis248.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/BipolarDisorderFollowUp");
	return m;
}));
var PTSD = lazy(() => import("./assets/Ptsd-0sMSzGYG.js").then((m) => {
	var _globalThis249;
	((_globalThis249 = globalThis).__ssrLazy || (_globalThis249.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Ptsd");
	return m;
}));
var PanicAttacks = lazy(() => import("./assets/PanicAttacks-Bv8vW85i.js").then((m) => {
	var _globalThis250;
	((_globalThis250 = globalThis).__ssrLazy || (_globalThis250.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/PanicAttacks");
	return m;
}));
var Insomnia = lazy(() => import("./assets/Insomnia-DnBQoyCO.js").then((m) => {
	var _globalThis251;
	((_globalThis251 = globalThis).__ssrLazy || (_globalThis251.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Insomnia");
	return m;
}));
var AdhdEvaluation = lazy(() => import("./assets/AdhdEvaluation-cdw87R9D.js").then((m) => {
	var _globalThis252;
	((_globalThis252 = globalThis).__ssrLazy || (_globalThis252.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/AdhdEvaluation");
	return m;
}));
var GriefAndLoss = lazy(() => import("./assets/GriefAndLoss-C-kLL4To.js").then((m) => {
	var _globalThis253;
	((_globalThis253 = globalThis).__ssrLazy || (_globalThis253.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/GriefAndLoss");
	return m;
}));
var RelationshipStress = lazy(() => import("./assets/RelationshipStress-Dsqc0e0Q.js").then((m) => {
	var _globalThis254;
	((_globalThis254 = globalThis).__ssrLazy || (_globalThis254.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/RelationshipStress");
	return m;
}));
var LowSelfEsteem = lazy(() => import("./assets/LowSelfEsteem-DJ36ffot.js").then((m) => {
	var _globalThis255;
	((_globalThis255 = globalThis).__ssrLazy || (_globalThis255.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/LowSelfEsteem");
	return m;
}));
var TraumaSupport = lazy(() => import("./assets/TraumaSupport-DnRzF6MI.js").then((m) => {
	var _globalThis256;
	((_globalThis256 = globalThis).__ssrLazy || (_globalThis256.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/TraumaSupport");
	return m;
}));
var HotFlashes = lazy(() => import("./assets/HotFlashes-CHfr-RL1.js").then((m) => {
	var _globalThis257;
	((_globalThis257 = globalThis).__ssrLazy || (_globalThis257.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/HotFlashes");
	return m;
}));
var HrtGuidance = lazy(() => import("./assets/HrtGuidance--8g8zzum.js").then((m) => {
	var _globalThis258;
	((_globalThis258 = globalThis).__ssrLazy || (_globalThis258.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/HrtGuidance");
	return m;
}));
var FertilityConcerns = lazy(() => import("./assets/FertilityConcerns-DlVd41CM.js").then((m) => {
	var _globalThis259;
	((_globalThis259 = globalThis).__ssrLazy || (_globalThis259.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/FertilityConcerns");
	return m;
}));
var Ocd = lazy(() => import("./assets/Ocd--K2gGJE3.js").then((m) => {
	var _globalThis260;
	((_globalThis260 = globalThis).__ssrLazy || (_globalThis260.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/Conditions/Ocd");
	return m;
}));
var EyeIrritation = lazy(() => import("./assets/EyeIrritation-CU-4cZNF.js").then((m) => {
	var _globalThis261;
	((_globalThis261 = globalThis).__ssrLazy || (_globalThis261.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Conditions/EyeIrritation");
	return m;
}));
var AdolescentMedicine = lazy(() => import("./assets/AdolescentMedicine-CoE1fPF2.js").then((m) => {
	var _globalThis262;
	((_globalThis262 = globalThis).__ssrLazy || (_globalThis262.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/Children&FamilyCare/AdolescentMedicine");
	return m;
}));
var Pediatrics = lazy(() => import("./assets/Pediatrics-BONd6p8R.js").then((m) => {
	var _globalThis263;
	((_globalThis263 = globalThis).__ssrLazy || (_globalThis263.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/Children&FamilyCare/Pediatrics");
	return m;
}));
var Cardiology = lazy(() => import("./assets/Cardiology-TmFjgI_A.js").then((m) => {
	var _globalThis264;
	((_globalThis264 = globalThis).__ssrLazy || (_globalThis264.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/ChronicCare&ExpertOpinion/Cardiology");
	return m;
}));
var Gastroenterology = lazy(() => import("./assets/Gastroenterology-B4mReehs.js").then((m) => {
	var _globalThis265;
	((_globalThis265 = globalThis).__ssrLazy || (_globalThis265.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/ChronicCare&ExpertOpinion/Gastroenterology");
	return m;
}));
var Neurology = lazy(() => import("./assets/Neurology-DHyoBaTc.js").then((m) => {
	var _globalThis266;
	((_globalThis266 = globalThis).__ssrLazy || (_globalThis266.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/ChronicCare&ExpertOpinion/Neurology");
	return m;
}));
var Pulmonology = lazy(() => import("./assets/Pulmonology-DeptSxOx.js").then((m) => {
	var _globalThis267;
	((_globalThis267 = globalThis).__ssrLazy || (_globalThis267.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/ChronicCare&ExpertOpinion/Pulmonology");
	return m;
}));
var Ent = lazy(() => import("./assets/Ent-DSNDhm_W.js").then((m) => {
	var _globalThis268;
	((_globalThis268 = globalThis).__ssrLazy || (_globalThis268.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/EyeEarAndBone/Ent");
	return m;
}));
var Ophthalmology = lazy(() => import("./assets/Ophthalmology-CNSLpgMC.js").then((m) => {
	var _globalThis269;
	((_globalThis269 = globalThis).__ssrLazy || (_globalThis269.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/EyeEarAndBone/Ophthalmology");
	return m;
}));
var Orthopedics = lazy(() => import("./assets/Orthopedics-BsxAD5MT.js").then((m) => {
	var _globalThis270;
	((_globalThis270 = globalThis).__ssrLazy || (_globalThis270.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/EyeEarAndBone/Orthopedics");
	return m;
}));
var SpeMensHealth = lazy(() => import("./assets/SpeMensHealth-BiDTWSmR.js").then((m) => {
	var _globalThis271;
	((_globalThis271 = globalThis).__ssrLazy || (_globalThis271.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/MensHealth/SpeMensHealth");
	return m;
}));
var Urology = lazy(() => import("./assets/Urology-DHeyOkhj.js").then((m) => {
	var _globalThis272;
	((_globalThis272 = globalThis).__ssrLazy || (_globalThis272.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/MensHealth/Urology");
	return m;
}));
var BehavioralHealth = lazy(() => import("./assets/BehavioralHealth-hS5w1OnI.js").then((m) => {
	var _globalThis273;
	((_globalThis273 = globalThis).__ssrLazy || (_globalThis273.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/MentalHealth/BehavioralHealth");
	return m;
}));
var Psychiatry = lazy(() => import("./assets/Psychiatry-BhRGE4FL.js").then((m) => {
	var _globalThis274;
	((_globalThis274 = globalThis).__ssrLazy || (_globalThis274.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/MentalHealth/Psychiatry");
	return m;
}));
var PsychologyCounseling = lazy(() => import("./assets/PsychologyCounseling-BwAbqKgF.js").then((m) => {
	var _globalThis275;
	((_globalThis275 = globalThis).__ssrLazy || (_globalThis275.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/MentalHealth/PsychologyCounseling");
	return m;
}));
var SexualHealthSpeciality = lazy(() => import("./assets/SexualHealthSpeciality-C9aJEglK.js").then((m) => {
	var _globalThis276;
	((_globalThis276 = globalThis).__ssrLazy || (_globalThis276.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/SexualHealth/SexualHealthSpeciality");
	return m;
}));
var Dermatology = lazy(() => import("./assets/Dermatology-DiiIHTTq.js").then((m) => {
	var _globalThis277;
	((_globalThis277 = globalThis).__ssrLazy || (_globalThis277.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/SkinAndHair/Dermatology");
	return m;
}));
var GlobalCrossBorderCare = lazy(() => import("./assets/GlobalCrossBorderCare-DAXHlgxI.js").then((m) => {
	var _globalThis278;
	((_globalThis278 = globalThis).__ssrLazy || (_globalThis278.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/TravelAndGlobalCare/GlobalCrossBorderCare");
	return m;
}));
var TravelMedicine = lazy(() => import("./assets/TravelMedicine-QF8oz71J.js").then((m) => {
	var _globalThis279;
	((_globalThis279 = globalThis).__ssrLazy || (_globalThis279.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/TravelAndGlobalCare/TravelMedicine");
	return m;
}));
var WeightManagement = lazy(() => import("./assets/WeightManagement-BSM2IcWT.js").then((m) => {
	var _globalThis280;
	((_globalThis280 = globalThis).__ssrLazy || (_globalThis280.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/WeightAndNutrition/WeightManagement");
	return m;
}));
var LifestyleMedicine = lazy(() => import("./assets/LifestyleMedicine-CudnkqX_.js").then((m) => {
	var _globalThis281;
	((_globalThis281 = globalThis).__ssrLazy || (_globalThis281.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/WeightAndNutrition/LifestyleMedicine");
	return m;
}));
var NutritionAndDietetics = lazy(() => import("./assets/NutritionAndDietetics-AsUQ36X8.js").then((m) => {
	var _globalThis282;
	((_globalThis282 = globalThis).__ssrLazy || (_globalThis282.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/WeightAndNutrition/NutritionAndDietetics");
	return m;
}));
var EndocrinologySpeciality = lazy(() => import("./assets/Endocrinology-CICiQb0Z.js").then((m) => {
	var _globalThis283;
	((_globalThis283 = globalThis).__ssrLazy || (_globalThis283.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/ChronicCare&ExpertOpinion/Endocrinology");
	return m;
}));
var FamilyMedicine = lazy(() => import("./assets/FamilyMedicine-DP0bm71t.js").then((m) => {
	var _globalThis284;
	((_globalThis284 = globalThis).__ssrLazy || (_globalThis284.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/General&EverydayCare/FamilyMedicine");
	return m;
}));
var GeneralPhysician = lazy(() => import("./assets/GeneralPhysician-DYvGmp9O.js").then((m) => {
	var _globalThis285;
	((_globalThis285 = globalThis).__ssrLazy || (_globalThis285.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/General&EverydayCare/GeneralPhysician");
	return m;
}));
var InternalMedicine = lazy(() => import("./assets/InternalMedicine-jZAqU0DK.js").then((m) => {
	var _globalThis286;
	((_globalThis286 = globalThis).__ssrLazy || (_globalThis286.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/General&EverydayCare/InternalMedicine");
	return m;
}));
var MenopauseCare = lazy(() => import("./assets/MenopauseCare-BKsuL_je.js").then((m) => {
	var _globalThis287;
	((_globalThis287 = globalThis).__ssrLazy || (_globalThis287.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/Women'sHealth/MenopauseCare");
	return m;
}));
var WomenMentalHealth = lazy(() => import("./assets/WomenMentalHealth-Bdb80mfQ.js").then((m) => {
	var _globalThis288;
	((_globalThis288 = globalThis).__ssrLazy || (_globalThis288.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/Women'sHealth/WomenMentalHealth");
	return m;
}));
var LactationConsulting = lazy(() => import("./assets/LactationConsulting-D0nx1z4R.js").then((m) => {
	var _globalThis289;
	((_globalThis289 = globalThis).__ssrLazy || (_globalThis289.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/Women'sHealth/LactationConsulting");
	return m;
}));
var ObstetricsGynaecology = lazy(() => import("./assets/ObstetricsGynaecology-BsahEVC8.js").then((m) => {
	var _globalThis290;
	((_globalThis290 = globalThis).__ssrLazy || (_globalThis290.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialty/Women'sHealth/ObstetricsGynaecology");
	return m;
}));
var OnlinePrescriptionRefills = lazy(() => import("./assets/OnlinePrescriptionRefills-BbJLZ93v.js").then((m) => {
	var _globalThis291;
	((_globalThis291 = globalThis).__ssrLazy || (_globalThis291.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/NewServices/OnlinePrescriptionRefills");
	return m;
}));
var ChronicCareManagement = lazy(() => import("./assets/ChronicCareManagment-BEyc0N_1.js").then((m) => {
	var _globalThis292;
	((_globalThis292 = globalThis).__ssrLazy || (_globalThis292.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/NewServices/ChronicCareManagment");
	return m;
}));
var GeneralConsultation = lazy(() => import("./assets/GeneralConsultation-BO60gkQh.js").then((m) => {
	var _globalThis293;
	((_globalThis293 = globalThis).__ssrLazy || (_globalThis293.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/NewServices/GeneralConsultation");
	return m;
}));
var SexualHealth = lazy(() => import("./assets/SexualHealth-s9uRVSp2.js").then((m) => {
	var _globalThis294;
	((_globalThis294 = globalThis).__ssrLazy || (_globalThis294.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/NewServices/SexualHealth");
	return m;
}));
var WeightLossPrograms = lazy(() => import("./assets/WeightLossPrograms-BUtKxpl_.js").then((m) => {
	var _globalThis295;
	((_globalThis295 = globalThis).__ssrLazy || (_globalThis295.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/NewServices/WeightLossPrograms");
	return m;
}));
var FittoFly = lazy(() => import("./assets/FittoFly-CGDXhLN_.js").then((m) => {
	var _globalThis296;
	((_globalThis296 = globalThis).__ssrLazy || (_globalThis296.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/NewServices/FittoFly");
	return m;
}));
var LABREQUISITIONS = lazy(() => import("./assets/LABREQUISITIONS-CKEVsnXk.js").then((m) => {
	var _globalThis297;
	((_globalThis297 = globalThis).__ssrLazy || (_globalThis297.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/NewServices/LABREQUISITIONS");
	return m;
}));
var SecondOpinion = lazy(() => import("./assets/SecondOpinion-BdJ4hOd2.js").then((m) => {
	var _globalThis298;
	((_globalThis298 = globalThis).__ssrLazy || (_globalThis298.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/NewServices/SecondOpinion");
	return m;
}));
var DoctorNoteSickNote = lazy(() => import("./assets/DoctorNoteSickNote-RASbb_NM.js").then((m) => {
	var _globalThis299;
	((_globalThis299 = globalThis).__ssrLazy || (_globalThis299.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/NewServices/DoctorNoteSickNote");
	return m;
}));
var ServicesPrices = lazy(() => import("./assets/ServicesPrices-DMpmDtRn.js").then((m) => {
	var _globalThis300;
	((_globalThis300 = globalThis).__ssrLazy || (_globalThis300.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/ServicesPrices");
	return m;
}));
var CategoryConsultant = lazy(() => import("./assets/CategoryConsultant-F6ppFnfB.js").then((m) => {
	var _globalThis301;
	((_globalThis301 = globalThis).__ssrLazy || (_globalThis301.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/CategoryConsultant");
	return m;
}));
var CategoryAppointmentConfirm = lazy(() => import("./assets/CategoryAppointmentConfirm-BFUmKfZu.js").then((m) => {
	var _globalThis302;
	((_globalThis302 = globalThis).__ssrLazy || (_globalThis302.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/CategoryAppointmentConfirm");
	return m;
}));
var DoctorLogin = lazy(() => import("./assets/DoctorLogin-CYsRIgXL.js").then((m) => {
	var _globalThis303;
	((_globalThis303 = globalThis).__ssrLazy || (_globalThis303.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/doctors/DoctorLogin");
	return m;
}));
var DoctorLayout = lazy(() => import("./assets/DoctorLayout-CHOQd0Nu.js").then((m) => {
	var _globalThis304;
	((_globalThis304 = globalThis).__ssrLazy || (_globalThis304.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/doctors/DoctorLayout");
	return m;
}));
var Dashbord = lazy(() => import("./assets/Dashbord-C_QlM3YZ.js").then((m) => {
	var _globalThis305;
	((_globalThis305 = globalThis).__ssrLazy || (_globalThis305.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/doctors/Dashbord");
	return m;
}));
var DoctorEnrollments = lazy(() => import("./assets/DoctorEnrollments-o1nQ2nzh.js").then((m) => {
	var _globalThis306;
	((_globalThis306 = globalThis).__ssrLazy || (_globalThis306.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/doctors/DoctorEnrollments");
	return m;
}));
var DoctorProfile = lazy(() => import("./assets/DoctorProfile-CUlfuy2g.js").then((m) => {
	var _globalThis307;
	((_globalThis307 = globalThis).__ssrLazy || (_globalThis307.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/doctors/DoctorProfile");
	return m;
}));
var DoctorAppointments = lazy(() => import("./assets/DoctorAppointments-B9Y5HOic.js").then((m) => {
	var _globalThis308;
	((_globalThis308 = globalThis).__ssrLazy || (_globalThis308.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/doctors/DoctorAppointments");
	return m;
}));
var DoctorPatients = lazy(() => import("./assets/DoctorPatients-hzfAUZO-.js").then((m) => {
	var _globalThis309;
	((_globalThis309 = globalThis).__ssrLazy || (_globalThis309.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/doctors/DoctorPatients");
	return m;
}));
var WritePrescription = lazy(() => import("./assets/WritePrescription-BXTDROEy.js").then((m) => {
	var _globalThis310;
	((_globalThis310 = globalThis).__ssrLazy || (_globalThis310.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/doctors/WritePrescription");
	return m;
}));
var PrescriptionPreview = lazy(() => import("./assets/PrescriptionPreview-B4YPHV0G.js").then((m) => {
	var _globalThis311;
	((_globalThis311 = globalThis).__ssrLazy || (_globalThis311.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/doctors/PrescriptionPreview");
	return m;
}));
var CertificatePreview = lazy(() => import("./assets/CertificatePreview-CdP6gpyj.js").then((m) => {
	var _globalThis312;
	((_globalThis312 = globalThis).__ssrLazy || (_globalThis312.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/doctors/CertificatePreview");
	return m;
}));
var DoctorMessages = lazy(() => import("./assets/DoctorMessages-B0qcaZkY.js").then((m) => {
	var _globalThis313;
	((_globalThis313 = globalThis).__ssrLazy || (_globalThis313.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/doctors/DoctorMessages");
	return m;
}));
var DoctorNotes = lazy(() => import("./assets/DoctorNotes-BNgC_cVM.js").then((m) => {
	var _globalThis314;
	((_globalThis314 = globalThis).__ssrLazy || (_globalThis314.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/doctors/DoctorNotes");
	return m;
}));
var VisitNoteDraft = lazy(() => import("./assets/VisitNoteDraft-LRTi5nv8.js").then((m) => {
	var _globalThis315;
	((_globalThis315 = globalThis).__ssrLazy || (_globalThis315.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/doctors/VisitNoteDraft");
	return m;
}));
var VisitNoteReview = lazy(() => import("./assets/VisitNoteReview-C1_M8uMz.js").then((m) => {
	var _globalThis316;
	((_globalThis316 = globalThis).__ssrLazy || (_globalThis316.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/doctors/VisitNoteReview");
	return m;
}));
var VisitNotePreview = lazy(() => import("./assets/VisitNotePreview-C_j0MNmx.js").then((m) => {
	var _globalThis317;
	((_globalThis317 = globalThis).__ssrLazy || (_globalThis317.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/doctors/VisitNotePreview");
	return m;
}));
var MyVisitNotes = lazy(() => import("./assets/MyVisitNotes-DY70g1Sa.js").then((m) => {
	var _globalThis318;
	((_globalThis318 = globalThis).__ssrLazy || (_globalThis318.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/user/MyVisitNotes");
	return m;
}));
var AdminVisitNotes = lazy(() => import("./assets/VisitNotes-BExqpmc2.js").then((m) => {
	var _globalThis319;
	((_globalThis319 = globalThis).__ssrLazy || (_globalThis319.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/VisitNotes");
	return m;
}));
var RaiseTicket = lazy(() => import("./assets/RaiseTicket-BGEiSpJl.js").then((m) => {
	var _globalThis320;
	((_globalThis320 = globalThis).__ssrLazy || (_globalThis320.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/doctors/RaiseTicket");
	return m;
}));
var DoctorAnalytics = lazy(() => import("./assets/DoctorAnalytics-CzbYal0u.js").then((m) => {
	var _globalThis321;
	((_globalThis321 = globalThis).__ssrLazy || (_globalThis321.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/doctors/DoctorAnalytics");
	return m;
}));
var DoctorSettings = lazy(() => import("./assets/DoctorSettings-BuVokswH.js").then((m) => {
	var _globalThis322;
	((_globalThis322 = globalThis).__ssrLazy || (_globalThis322.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/doctors/DoctorSettings");
	return m;
}));
var DoctorProfileForUser = lazy(() => import("./assets/DoctorProfileForUser-CN19VP4P.js").then((m) => {
	var _globalThis323;
	((_globalThis323 = globalThis).__ssrLazy || (_globalThis323.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/doctors/DoctorProfileForUser");
	return m;
}));
var AdminAuthPage = lazy(() => import("./assets/AdminAuth-BTvcItEf.js").then((m) => {
	var _globalThis324;
	((_globalThis324 = globalThis).__ssrLazy || (_globalThis324.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/AdminAuth");
	return m;
}));
var PaymentAdminLogin = lazy(() => import("./assets/PaymentAdminLogin-DUJvi9P9.js").then((m) => {
	var _globalThis325;
	((_globalThis325 = globalThis).__ssrLazy || (_globalThis325.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/PaymentAdminLogin");
	return m;
}));
var AdminLayout = lazy(() => import("./assets/AdminLayout-CUvFpmxQ.js").then((m) => {
	var _globalThis326;
	((_globalThis326 = globalThis).__ssrLazy || (_globalThis326.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/AdminLayout");
	return m;
}));
var AdminDashboard = lazy(() => import("./assets/AdminDashboard-DnDd9UI9.js").then((m) => {
	var _globalThis327;
	((_globalThis327 = globalThis).__ssrLazy || (_globalThis327.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/AdminDashboard");
	return m;
}));
var SearchAnalytics = lazy(() => import("./assets/SearchAnalytics-CByz-cnd.js").then((m) => {
	var _globalThis328;
	((_globalThis328 = globalThis).__ssrLazy || (_globalThis328.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/SearchAnalytics");
	return m;
}));
var OurDoctors = lazy(() => import("./assets/OurDoctors-qBFoxUSB.js").then((m) => {
	var _globalThis329;
	((_globalThis329 = globalThis).__ssrLazy || (_globalThis329.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/OurDoctors");
	return m;
}));
var ManageDoctors = lazy(() => import("./assets/ManageDoctors-0WEsRR0q.js").then((m) => {
	var _globalThis330;
	((_globalThis330 = globalThis).__ssrLazy || (_globalThis330.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/ManageDoctors");
	return m;
}));
var AdminDoctorProfile = lazy(() => import("./assets/AdminDoctorProfile-7An6sinJ.js").then((m) => {
	var _globalThis331;
	((_globalThis331 = globalThis).__ssrLazy || (_globalThis331.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/AdminDoctorProfile");
	return m;
}));
var ManageUsers = lazy(() => import("./assets/ManageUsers-HuvMGAwA.js").then((m) => {
	var _globalThis332;
	((_globalThis332 = globalThis).__ssrLazy || (_globalThis332.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/ManageUsers");
	return m;
}));
var AdminUserProfile = lazy(() => import("./assets/AdminUserProfile-CqxFoEfn.js").then((m) => {
	var _globalThis333;
	((_globalThis333 = globalThis).__ssrLazy || (_globalThis333.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/AdminUserProfile");
	return m;
}));
var AdminDeletionRequests = lazy(() => import("./assets/AdminDeletionRequests-D_6iiLK4.js").then((m) => {
	var _globalThis334;
	((_globalThis334 = globalThis).__ssrLazy || (_globalThis334.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/AdminDeletionRequests");
	return m;
}));
var AdminAppointments = lazy(() => import("./assets/AdminAppointments-CozwCOr0.js").then((m) => {
	var _globalThis335;
	((_globalThis335 = globalThis).__ssrLazy || (_globalThis335.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/AdminAppointments");
	return m;
}));
var AdminEntries = lazy(() => import("./assets/AdminEntries-CwAGPISt.js").then((m) => {
	var _globalThis336;
	((_globalThis336 = globalThis).__ssrLazy || (_globalThis336.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/AdminEntries");
	return m;
}));
var AdminAssignDoctor = lazy(() => import("./assets/AdminAssignDoctor-OBMd1MGn.js").then((m) => {
	var _globalThis337;
	((_globalThis337 = globalThis).__ssrLazy || (_globalThis337.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/AdminAssignDoctor");
	return m;
}));
var AdminAppointmentDetails = lazy(() => import("./assets/AdminAppointmentDetails-CLTmegxx.js").then((m) => {
	var _globalThis338;
	((_globalThis338 = globalThis).__ssrLazy || (_globalThis338.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/AdminAppointmentDetails");
	return m;
}));
var AdminDirectVideoConsultation = lazy(() => import("./assets/AdminDirectVideoConsultation-bCYQ5EAa.js").then((m) => {
	var _globalThis339;
	((_globalThis339 = globalThis).__ssrLazy || (_globalThis339.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/AdminDirectVideoConsultation");
	return m;
}));
var AdminAppointmentCallReport = lazy(() => import("./assets/AdminAppointmentCallReport-DHT7oIsK.js").then((m) => {
	var _globalThis340;
	((_globalThis340 = globalThis).__ssrLazy || (_globalThis340.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/AdminAppointmentCallReport");
	return m;
}));
var AdminDirectVideoCallDetail = lazy(() => import("./assets/AdminDirectVideoCallDetail-fctn3okj.js").then((m) => {
	var _globalThis341;
	((_globalThis341 = globalThis).__ssrLazy || (_globalThis341.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/AdminDirectVideoCallDetail");
	return m;
}));
var PaymentLinks = lazy(() => import("./assets/PaymentLinks-C0f6njlh.js").then((m) => {
	var _globalThis342;
	((_globalThis342 = globalThis).__ssrLazy || (_globalThis342.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/PaymentLinks");
	return m;
}));
var PaymentLinkHistory = lazy(() => import("./assets/PaymentLinkHistory-PS2p7EBX.js").then((m) => {
	var _globalThis343;
	((_globalThis343 = globalThis).__ssrLazy || (_globalThis343.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/PaymentLinkHistory");
	return m;
}));
var ManualInvoices = lazy(() => import("./assets/ManualInvoices-CVbLjKe6.js").then((m) => {
	var _globalThis344;
	((_globalThis344 = globalThis).__ssrLazy || (_globalThis344.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/ManualInvoices");
	return m;
}));
var GOP = lazy(() => import("./assets/GOP-B4MlQOg5.js").then((m) => {
	var _globalThis345;
	((_globalThis345 = globalThis).__ssrLazy || (_globalThis345.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/GOP");
	return m;
}));
var MedicalReports = lazy(() => import("./assets/MedicalReports-9dGmNyml.js").then((m) => {
	var _globalThis346;
	((_globalThis346 = globalThis).__ssrLazy || (_globalThis346.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/MedicalReports");
	return m;
}));
var SupportTickets = lazy(() => import("./assets/SupportTickets-yypK6DsF.js").then((m) => {
	var _globalThis347;
	((_globalThis347 = globalThis).__ssrLazy || (_globalThis347.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/SupportTickets");
	return m;
}));
var SuperAdminDashboard = lazy(() => import("./assets/SuperAdminDashboard-Bsp9D8nu.js").then((m) => {
	var _globalThis348;
	((_globalThis348 = globalThis).__ssrLazy || (_globalThis348.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/SuperAdminDashboard");
	return m;
}));
var EmployeeAdminLogin = lazy(() => import("./assets/EmployeeLogin-Bh5L8QMb.js").then((m) => {
	var _globalThis349;
	((_globalThis349 = globalThis).__ssrLazy || (_globalThis349.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/employee/EmployeeLogin");
	return m;
}));
var EmployeeAdminLayout = lazy(() => import("./assets/EmployeeLayout-CaqoEVO6.js").then((m) => {
	var _globalThis350;
	((_globalThis350 = globalThis).__ssrLazy || (_globalThis350.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/employee/EmployeeLayout");
	return m;
}));
var EmployeeAdminDashboard = lazy(() => import("./assets/EmployeeDashboard-Dx9HuQ0k.js").then((m) => {
	var _globalThis351;
	((_globalThis351 = globalThis).__ssrLazy || (_globalThis351.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/employee/EmployeeDashboard");
	return m;
}));
var EmployeeTasks = lazy(() => import("./assets/EmployeeTasks-BYusZUS4.js").then((m) => {
	var _globalThis352;
	((_globalThis352 = globalThis).__ssrLazy || (_globalThis352.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/employee/EmployeeTasks");
	return m;
}));
var AssignTask = lazy(() => import("./assets/Assigntask-B42QAvQF.js").then((m) => {
	var _globalThis353;
	((_globalThis353 = globalThis).__ssrLazy || (_globalThis353.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/employee/Assigntask");
	return m;
}));
var PartnerLogin = lazy(() => import("./assets/PartnerLogin-BOc1HT8F.js").then((m) => {
	var _globalThis354;
	((_globalThis354 = globalThis).__ssrLazy || (_globalThis354.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/partner/PartnerLogin");
	return m;
}));
var PartnerLayout = lazy(() => import("./assets/PartnerLayout-Cw5k7ppP.js").then((m) => {
	var _globalThis355;
	((_globalThis355 = globalThis).__ssrLazy || (_globalThis355.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/partner/PartnerLayout");
	return m;
}));
var PartnerDashboard = lazy(() => import("./assets/PartnerDashboard-0VCiJpYQ.js").then((m) => {
	var _globalThis356;
	((_globalThis356 = globalThis).__ssrLazy || (_globalThis356.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/partner/PartnerDashboard");
	return m;
}));
var PartnerSubmitCare = lazy(() => import("./assets/SubmitCare-DnoRqyre.js").then((m) => {
	var _globalThis357;
	((_globalThis357 = globalThis).__ssrLazy || (_globalThis357.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/partner/SubmitCare");
	return m;
}));
var PartnerAllCases = lazy(() => import("./assets/AllCases-BFsB4wzk.js").then((m) => {
	var _globalThis358;
	((_globalThis358 = globalThis).__ssrLazy || (_globalThis358.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/partner/AllCases");
	return m;
}));
var PartnerCaseDetail = lazy(() => import("./assets/PartnerCaseDetail-Uz-6NoDI.js").then((m) => {
	var _globalThis359;
	((_globalThis359 = globalThis).__ssrLazy || (_globalThis359.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/partner/PartnerCaseDetail");
	return m;
}));
var PartnerBilling = lazy(() => import("./assets/PartnerBilling-DiH3chNn.js").then((m) => {
	var _globalThis360;
	((_globalThis360 = globalThis).__ssrLazy || (_globalThis360.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/partner/PartnerBilling");
	return m;
}));
var AdminPartnerCases = lazy(() => import("./assets/PartnerCases-iDL0-Pzg.js").then((m) => {
	var _globalThis361;
	((_globalThis361 = globalThis).__ssrLazy || (_globalThis361.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/PartnerCases");
	return m;
}));
var AdminPartnerCaseDetail = lazy(() => import("./assets/PartnerCaseDetail-DgRZ2RX-.js").then((m) => {
	var _globalThis362;
	((_globalThis362 = globalThis).__ssrLazy || (_globalThis362.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/PartnerCaseDetail");
	return m;
}));
var EmailLayout = lazy(() => import("./assets/EmailLayout-CYJq0NK6.js").then((m) => {
	var _globalThis363;
	((_globalThis363 = globalThis).__ssrLazy || (_globalThis363.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/email/EmailLayout");
	return m;
}));
var EmailMarketingPage = lazy(() => import("./assets/EmailMarketingPage-BhshXCKQ.js").then((m) => {
	var _globalThis364;
	((_globalThis364 = globalThis).__ssrLazy || (_globalThis364.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/emailMarketing/EmailMarketingPage");
	return m;
}));
var EmailList = lazy(() => import("./assets/EmailList-DZ9XvdKM.js").then((m) => {
	var _globalThis365;
	((_globalThis365 = globalThis).__ssrLazy || (_globalThis365.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/email/EmailList");
	return m;
}));
var EmailThread = lazy(() => import("./assets/EmailThread-D5JaIAz5.js").then((m) => {
	var _globalThis366;
	((_globalThis366 = globalThis).__ssrLazy || (_globalThis366.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/email/EmailThread");
	return m;
}));
var MailIdsSettings = lazy(() => import("./assets/MailIdsSettings-Dt64AuiS.js").then((m) => {
	var _globalThis367;
	((_globalThis367 = globalThis).__ssrLazy || (_globalThis367.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/email/MailIdsSettings");
	return m;
}));
var MySignature = lazy(() => import("./assets/MySignature-Dwa4vx-l.js").then((m) => {
	var _globalThis368;
	((_globalThis368 = globalThis).__ssrLazy || (_globalThis368.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/email/MySignature");
	return m;
}));
var LiveChatShell = lazy(() => import("./assets/LiveChatShell-B6McKM7Z.js").then((m) => {
	var _globalThis369;
	((_globalThis369 = globalThis).__ssrLazy || (_globalThis369.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/livechat/LiveChatShell");
	return m;
}));
var AdminLiveVisitors = lazy(() => import("./assets/AdminLiveVisitors-B5Kd0Gq-.js").then((m) => {
	var _globalThis370;
	((_globalThis370 = globalThis).__ssrLazy || (_globalThis370.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/livechat/AdminLiveVisitors");
	return m;
}));
var AdminLiveTeam = lazy(() => import("./assets/AdminLiveTeam-XSIS0VC-.js").then((m) => {
	var _globalThis371;
	((_globalThis371 = globalThis).__ssrLazy || (_globalThis371.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/livechat/AdminLiveTeam");
	return m;
}));
var AdminLiveReports = lazy(() => import("./assets/AdminLiveReports-d8xbbVqH.js").then((m) => {
	var _globalThis372;
	((_globalThis372 = globalThis).__ssrLazy || (_globalThis372.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/livechat/AdminLiveReports");
	return m;
}));
var AdminLiveSettings = lazy(() => import("./assets/AdminLiveSettings-DM7sFDxO.js").then((m) => {
	var _globalThis373;
	((_globalThis373 = globalThis).__ssrLazy || (_globalThis373.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/livechat/AdminLiveSettings");
	return m;
}));
var AdminAiChats = lazy(() => import("./assets/AdminAiChats-Biwhy527.js").then((m) => {
	var _globalThis374;
	((_globalThis374 = globalThis).__ssrLazy || (_globalThis374.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/livechat/AdminAiChats");
	return m;
}));
var AdminLiveAgentChats = lazy(() => import("./assets/AdminLiveAgentChats-CzI4TztQ.js").then((m) => {
	var _globalThis375;
	((_globalThis375 = globalThis).__ssrLazy || (_globalThis375.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/livechat/AdminLiveAgentChats");
	return m;
}));
var AdminLiveArchive = lazy(() => import("./assets/AdminLiveArchive-D-xtkPYV.js").then((m) => {
	var _globalThis376;
	((_globalThis376 = globalThis).__ssrLazy || (_globalThis376.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/livechat/AdminLiveArchive");
	return m;
}));
var AdminLiveTrash = lazy(() => import("./assets/AdminLiveTrash-CMZeGUFg.js").then((m) => {
	var _globalThis377;
	((_globalThis377 = globalThis).__ssrLazy || (_globalThis377.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/livechat/AdminLiveTrash");
	return m;
}));
var AdminLiveReview = lazy(() => import("./assets/AdminLiveReview-DRv9--yC.js").then((m) => {
	var _globalThis378;
	((_globalThis378 = globalThis).__ssrLazy || (_globalThis378.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/admin/livechat/AdminLiveReview");
	return m;
}));
var UserLayout = lazy(() => import("./assets/UserLayout-xaOxLwva.js").then((m) => {
	var _globalThis379;
	((_globalThis379 = globalThis).__ssrLazy || (_globalThis379.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/user/UserLayout");
	return m;
}));
var Dashboard = lazy(() => import("./assets/Dashboard-CJGk_dwd.js").then((m) => {
	var _globalThis380;
	((_globalThis380 = globalThis).__ssrLazy || (_globalThis380.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/user/Dashboard");
	return m;
}));
var Appointments = lazy(() => import("./assets/Appointments-DFMEwRzm.js").then((m) => {
	var _globalThis381;
	((_globalThis381 = globalThis).__ssrLazy || (_globalThis381.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/user/Appointments");
	return m;
}));
var FavouriteDoctors = lazy(() => import("./assets/FavouriteDoctors-BpRD7cNx.js").then((m) => {
	var _globalThis382;
	((_globalThis382 = globalThis).__ssrLazy || (_globalThis382.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/user/FavouriteDoctors");
	return m;
}));
var LabAppointments = lazy(() => import("./assets/LabAppointments-BvhaCaZR.js").then((m) => {
	var _globalThis383;
	((_globalThis383 = globalThis).__ssrLazy || (_globalThis383.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/user/LabAppointments");
	return m;
}));
var ProfileSettings = lazy(() => import("./assets/ProfileSettings-bm6_Rs1p.js").then((m) => {
	var _globalThis384;
	((_globalThis384 = globalThis).__ssrLazy || (_globalThis384.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/user/ProfileSettings");
	return m;
}));
var ChangePassword = lazy(() => import("./assets/ChangePassword-DmGCHLwQ.js").then((m) => {
	var _globalThis385;
	((_globalThis385 = globalThis).__ssrLazy || (_globalThis385.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/user/ChangePassword");
	return m;
}));
var MyRecords = lazy(() => import("./assets/MyRecords-qCwl01zs.js").then((m) => {
	var _globalThis386;
	((_globalThis386 = globalThis).__ssrLazy || (_globalThis386.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/user/MyRecords");
	return m;
}));
var PaymentHistory = lazy(() => import("./assets/PaymentHistory-CZZSIw9_.js").then((m) => {
	var _globalThis387;
	((_globalThis387 = globalThis).__ssrLazy || (_globalThis387.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/user/PaymentHistory");
	return m;
}));
var UserRaiseTicket = lazy(() => import("./assets/RaiseTicket-DcXIMrIF.js").then((m) => {
	var _globalThis388;
	((_globalThis388 = globalThis).__ssrLazy || (_globalThis388.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/user/RaiseTicket");
	return m;
}));
var PaymentLinkCheckout = lazy(() => import("./assets/PaymentLinkCheckout-vEQPZmVc.js").then((m) => {
	var _globalThis389;
	((_globalThis389 = globalThis).__ssrLazy || (_globalThis389.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/PaymentLinkCheckout");
	return m;
}));
var Specialties = lazy(() => import("./assets/Specialties-C65W_4bO.js").then((m) => {
	var _globalThis390;
	((_globalThis390 = globalThis).__ssrLazy || (_globalThis390.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Specialties");
	return m;
}));
var Symptoms = lazy(() => import("./assets/Symptoms-CC37BB9o.js").then((m) => {
	var _globalThis391;
	((_globalThis391 = globalThis).__ssrLazy || (_globalThis391.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Symptoms");
	return m;
}));
var Categories = lazy(() => import("./assets/Categories-rqyExqAV.js").then((m) => {
	var _globalThis392;
	((_globalThis392 = globalThis).__ssrLazy || (_globalThis392.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/Categories");
	return m;
}));
var AppointmentBookingForm = lazy(() => import("./assets/AppointmentBookingForm-CMfSQBqi.js").then((m) => {
	var _globalThis393;
	((_globalThis393 = globalThis).__ssrLazy || (_globalThis393.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/AppointmentBookingForm");
	return m;
}));
var AppointmentBookingLegacyRedirect = lazy(() => import("./assets/AppointmentBookingLegacyRedirect-BrDTaRFU.js").then((m) => {
	var _globalThis394;
	((_globalThis394 = globalThis).__ssrLazy || (_globalThis394.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/AppointmentBookingLegacyRedirect");
	return m;
}));
var Refundcancellationpolicy = lazy(() => import("./assets/Refundcancellationpolicy-Br_oBOZo.js").then((m) => {
	var _globalThis395;
	((_globalThis395 = globalThis).__ssrLazy || (_globalThis395.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/PrivacyPolicies/Refundcancellationpolicy");
	return m;
}));
var ProviderTermsOfService1 = lazy(() => import("./assets/ProviderTermsOfService1-CXzURJL8.js").then((m) => {
	var _globalThis396;
	((_globalThis396 = globalThis).__ssrLazy || (_globalThis396.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/PrivacyPolicies/ProviderTermsOfService1");
	return m;
}));
var PrivacyPolicy1 = lazy(() => import("./assets/PrivacyPolicy1-DfKGivRI.js").then((m) => {
	var _globalThis397;
	((_globalThis397 = globalThis).__ssrLazy || (_globalThis397.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/PrivacyPolicies/PrivacyPolicy1");
	return m;
}));
var TermsOfService1 = lazy(() => import("./assets/TermsOfService1-D2jOyhuQ.js").then((m) => {
	var _globalThis398;
	((_globalThis398 = globalThis).__ssrLazy || (_globalThis398.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/PrivacyPolicies/TermsOfService1");
	return m;
}));
var HippaNoticeOfPrivacyPractices1 = lazy(() => import("./assets/HippaNoticeOfPrivacyPractices1-BHjo0RHz.js").then((m) => {
	var _globalThis399;
	((_globalThis399 = globalThis).__ssrLazy || (_globalThis399.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/PrivacyPolicies/HippaNoticeOfPrivacyPractices1");
	return m;
}));
var CaliforniaPrivacyRightsNotice1 = lazy(() => import("./assets/CaliforniaPrivacyRightsNotice1-Bk3fVgxs.js").then((m) => {
	var _globalThis400;
	((_globalThis400 = globalThis).__ssrLazy || (_globalThis400.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/PrivacyPolicies/CaliforniaPrivacyRightsNotice1");
	return m;
}));
var CookiePolicy1 = lazy(() => import("./assets/CookiePolicy1-Ck5TnQkx.js").then((m) => {
	var _globalThis401;
	((_globalThis401 = globalThis).__ssrLazy || (_globalThis401.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/PrivacyPolicies/CookiePolicy1");
	return m;
}));
var AccessibilityStatement1 = lazy(() => import("./assets/AccessibilityStatement1-CDvkyIMN.js").then((m) => {
	var _globalThis402;
	((_globalThis402 = globalThis).__ssrLazy || (_globalThis402.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/PrivacyPolicies/AccessibilityStatement1");
	return m;
}));
var TelehealthInformedConsent1 = lazy(() => import("./assets/TelehealthInformedConsent-tkxptikR.js").then((m) => {
	var _globalThis403;
	((_globalThis403 = globalThis).__ssrLazy || (_globalThis403.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/PrivacyPolicies/TelehealthInformedConsent");
	return m;
}));
var DeleteAccount = lazy(() => import("./assets/DeleteAccount-vZgOZ-Vn.js").then((m) => {
	var _globalThis404;
	((_globalThis404 = globalThis).__ssrLazy || (_globalThis404.__ssrLazy = /* @__PURE__ */ new Set())).add("src/pages/PrivacyPolicies/DeleteAccount");
	return m;
}));
function ScrollToTop() {
	const { pathname, hash } = useLocation();
	useLayoutEffect(() => {
		if (hash.length > 1) {
			let id = hash.slice(1);
			try {
				id = decodeURIComponent(id);
			} catch {}
			if (document.getElementById(id)) return;
		}
		window.scrollTo(0, 0);
	}, [pathname]);
	return null;
}
function SkipLink() {
	const onClick = (e) => {
		const target = document.getElementById("main-content");
		if (!target) return;
		e.preventDefault();
		target.focus({ preventScroll: true });
		target.scrollIntoView();
	};
	return /* @__PURE__ */ jsx("a", {
		className: "hc-skip-link",
		href: "#main-content",
		onClick,
		children: "Skip to content"
	});
}
var LAYOUT_OWNS_MAIN = /^\/(?!doctor-dashboard\/enrollments)(doctor-dashboard|admin-dashboard|superadmin-dashboard|employee-dashboard|partner-dashboard|payment-admin)(\/|$)|^\/user\//;
function PrivateRoute({ children, allowedRoles, loginPath = "/adminauth" }) {
	const { admin, loading } = useAdmin();
	if (loading) return null;
	if (!admin) return /* @__PURE__ */ jsx(Navigate, {
		to: loginPath,
		replace: true
	});
	if (!allowedRoles.includes(admin.role)) return /* @__PURE__ */ jsx(Navigate, {
		to: loginPath,
		replace: true
	});
	return children;
}
function EmployeeAdminPrivateRoute({ children }) {
	const { employeeAdmin, loading } = useEmployeeAdmin();
	if (loading) return null;
	if (!employeeAdmin) return /* @__PURE__ */ jsx(Navigate, {
		to: "/employee-login",
		replace: true
	});
	return children;
}
function PartnerPrivateRoute({ children }) {
	const { partnerUser, loading } = usePartner();
	if (loading) return null;
	if (!partnerUser) return /* @__PURE__ */ jsx(Navigate, {
		to: "/partner-login",
		replace: true
	});
	return children;
}
function SessionTimeoutManager() {
	const warningPanelRef = useRef(null);
	const { user, logout: logoutUser } = useAuth();
	const { doctor, logout: logoutDoctor } = useDoctorAuth();
	const { admin, logout: logoutAdmin } = useAdmin();
	const navigate = useNavigate();
	const location = useLocation();
	const locationRef = useRef(location);
	useEffect(() => {
		locationRef.current = location;
	}, [location]);
	const [warningOpen, setWarningOpen] = useState(false);
	const [remaining, setRemaining] = useState(300);
	const role = getActiveSessionRole({
		admin,
		doctor,
		user
	});
	const timeoutMs = role ? ROLE_TIMEOUT_MS[role] : ROLE_TIMEOUT_MS.user;
	const warningCountdownMs = 300 * 1e3;
	const warningDelayMs = Math.max(0, timeoutMs - warningCountdownMs);
	const isAuthenticated = Boolean(user || doctor || admin);
	useEffect(() => {
		if (!isAuthenticated) return void 0;
		let lastActivity = Date.now();
		let warningTimer;
		let logoutTimer;
		let countdownTimer;
		let refreshTimer;
		const logoutAll = async (event) => {
			const isSessionExpiredEvent = event?.type === SESSION_EXPIRED_EVENT;
			const effectiveRole = event?.detail?.role || role;
			clearUserAuthToken();
			clearClientSession();
			await Promise.allSettled([
				logoutUser(),
				logoutDoctor(),
				logoutAdmin()
			]);
			setWarningOpen(false);
			navigate(getLogoutRedirectPath(effectiveRole), {
				replace: true,
				...isSessionExpiredEvent ? { state: {
					sessionExpired: true,
					from: locationRef.current.pathname + locationRef.current.search
				} } : {}
			});
		};
		const schedule = () => {
			clearTimeout(warningTimer);
			clearTimeout(logoutTimer);
			clearInterval(countdownTimer);
			setWarningOpen(false);
			warningTimer = setTimeout(() => {
				setWarningOpen(true);
				setRemaining(Math.ceil(warningCountdownMs / 1e3));
				countdownTimer = setInterval(() => {
					setRemaining(Math.max(0, Math.ceil((timeoutMs - (Date.now() - lastActivity)) / 1e3)));
				}, 1e3);
			}, warningDelayMs);
			logoutTimer = setTimeout(logoutAll, timeoutMs);
		};
		const markActive = () => {
			lastActivity = Date.now();
			schedule();
		};
		const events = [
			"mousemove",
			"mousedown",
			"keydown",
			"touchstart",
			"scroll"
		];
		events.forEach((event) => window.addEventListener(event, markActive, { passive: true }));
		window.addEventListener(SESSION_ACTIVITY_EVENT, markActive);
		window.addEventListener(SESSION_EXPIRED_EVENT, logoutAll);
		refreshTimer = setInterval(() => {
			api.post("/api/auth/refresh", null, { authRole: role }).catch(() => {});
		}, 600 * 1e3);
		schedule();
		return () => {
			events.forEach((event) => window.removeEventListener(event, markActive));
			window.removeEventListener(SESSION_ACTIVITY_EVENT, markActive);
			window.removeEventListener(SESSION_EXPIRED_EVENT, logoutAll);
			clearTimeout(warningTimer);
			clearTimeout(logoutTimer);
			clearInterval(countdownTimer);
			clearInterval(refreshTimer);
		};
	}, [
		isAuthenticated,
		logoutUser,
		logoutDoctor,
		logoutAdmin,
		navigate,
		role,
		timeoutMs,
		warningDelayMs
	]);
	useEffect(() => {
		if (!isAuthenticated) return void 0;
		window.dispatchEvent(new Event(SESSION_ACTIVITY_EVENT));
	}, [location.pathname, isAuthenticated]);
	useModalA11y(warningPanelRef, warningOpen, () => {
		window.dispatchEvent(new Event(SESSION_ACTIVITY_EVENT));
		setWarningOpen(false);
	});
	if (!warningOpen) return null;
	return /* @__PURE__ */ jsx("div", {
		className: "hc-session-warning",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "hc-session-title",
		children: /* @__PURE__ */ jsxs("div", {
			className: "hc-session-warning__panel",
			ref: warningPanelRef,
			children: [
				/* @__PURE__ */ jsx("h2", {
					id: "hc-session-title",
					children: "Session expiring"
				}),
				/* @__PURE__ */ jsxs("p", { children: [
					"You will be logged out in ",
					Math.ceil(remaining / 60),
					" minute(s) due to inactivity."
				] }),
				/* @__PURE__ */ jsx("button", {
					type: "button",
					onClick: () => {
						window.dispatchEvent(new Event(SESSION_ACTIVITY_EVENT));
						setWarningOpen(false);
					},
					children: "Stay signed in"
				})
			]
		})
	});
}
function DoctorEnrollmentsWrapper() {
	const { doctor, loading, updateDoctor } = useDoctorAuth();
	const navigate = useNavigate();
	const [enrollmentData, setEnrollmentData] = useState(null);
	const [fetchDone, setFetchDone] = useState(false);
	useEffect(() => {
		if (loading) return;
		if (!doctor) {
			navigate("/doctor-login", { replace: true });
			return;
		}
		const doctorId = doctor._id || doctor.id;
		api.get(`/api/doctor/enrollment/${doctorId}`).then((res) => setEnrollmentData(res.data || null)).catch(() => {}).finally(() => setFetchDone(true));
	}, [
		doctor,
		loading,
		navigate
	]);
	if (loading || !fetchDone) return null;
	const doctorId = doctor?._id || doctor?.id;
	const handleComplete = (data) => {
		setEnrollmentData(data);
		const approved = data?.approvalStatus === "approved";
		updateDoctor({
			...doctor,
			isEnrolled: approved
		});
	};
	return /* @__PURE__ */ jsx(DoctorEnrollments, {
		doctorId,
		initialData: enrollmentData,
		onComplete: handleComplete
	});
}
var subscribeNever = () => () => {};
function SiteCookieBanner() {
	const { pathname } = useLocation();
	if (!useSyncExternalStore(subscribeNever, () => true, () => false) || !isTrackablePath(pathname) || pathname === "/cookies") return null;
	return /* @__PURE__ */ jsx(Suspense, {
		fallback: null,
		children: /* @__PURE__ */ jsx(CookieBanner, {})
	});
}
function AppLayout() {
	const location = useLocation();
	const hideLayout = location.pathname.startsWith("/doctor-dashboard") || location.pathname.startsWith("/admin") || location.pathname.startsWith("/payment-admin") || location.pathname.startsWith("/superadmin") || location.pathname.startsWith("/services-prices") || location.pathname.startsWith("/employee") || location.pathname.startsWith("/partner") || location.pathname.startsWith("/user") || location.pathname.startsWith("/pay/") || location.pathname.startsWith("/video-call") || location.pathname.startsWith("/direct-video-call");
	const MainWrap = LAYOUT_OWNS_MAIN.test(location.pathname) ? Fragment : "main";
	return /* @__PURE__ */ jsxs(MotionConfig, {
		reducedMotion: "user",
		children: [
			/* @__PURE__ */ jsx(SkipLink, {}),
			/* @__PURE__ */ jsx(ScrollToTop, {}),
			/* @__PURE__ */ jsx(RouteSeo, {}),
			/* @__PURE__ */ jsx(AnalyticsLoader, {}),
			/* @__PURE__ */ jsx(BookingSourceTracker, {}),
			/* @__PURE__ */ jsx(CurrencyRouteWatcher, {}),
			/* @__PURE__ */ jsx(SessionTimeoutManager, {}),
			/* @__PURE__ */ jsx(TextWidget, { organizationId: "d29e3595-c3ba-48b3-9229-3a4835984ec7" }),
			/* @__PURE__ */ jsx(LiveChatTracker, {}),
			/* @__PURE__ */ jsx(LiveChatWidgetLoader, {}),
			/* @__PURE__ */ jsx(SiteCookieBanner, {}),
			!hideLayout && /* @__PURE__ */ jsx(Header, {}),
			/* @__PURE__ */ jsxs(Suspense, {
				fallback: /* @__PURE__ */ jsx(RouteFallback, {}),
				children: [
					/* @__PURE__ */ jsx(MainWrap, {
						...MainWrap === Fragment ? {} : {
							id: "main-content",
							tabIndex: -1
						},
						children: /* @__PURE__ */ jsx(HasMainContext.Provider, {
							value: MainWrap !== Fragment,
							children: /* @__PURE__ */ jsx(ErrorBoundary, {
								resetKey: location.pathname,
								children: /* @__PURE__ */ jsxs(Routes, { children: [
									/* @__PURE__ */ jsx(Route, {
										path: "/",
										element: /* @__PURE__ */ jsx(Home, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/ask-a-question",
										element: /* @__PURE__ */ jsx(Navigate, {
											to: "/",
											replace: true
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/medical-services",
										element: /* @__PURE__ */ jsx(Services, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/blogs",
										element: /* @__PURE__ */ jsx(Blogs, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/blogs/page/:page",
										element: /* @__PURE__ */ jsx(Blogs, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/corporates",
										element: /* @__PURE__ */ jsx(Corporates, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/contact-us",
										element: /* @__PURE__ */ jsx(Contact, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/login",
										element: /* @__PURE__ */ jsx(Login, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/appointment-booking",
										element: /* @__PURE__ */ jsx(AppointmentBooking, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/appointment-booking/:catSlug",
										element: /* @__PURE__ */ jsx(AppointmentBooking, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/appointment-booking/:catSlug/:specSlug",
										element: /* @__PURE__ */ jsx(AppointmentBooking, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/appointment-booking/:category/:specialty/:condition",
										element: /* @__PURE__ */ jsx(AppointmentBookingForm, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/book-appointment",
										element: /* @__PURE__ */ jsx(BookAppointment, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/pay/:token",
										element: /* @__PURE__ */ jsx(PaymentLinkCheckout, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctors/:slug",
										element: /* @__PURE__ */ jsx(DoctorProfileForUser, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor/:id",
										element: /* @__PURE__ */ jsx(DoctorProfileForUser, { legacyId: true })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/user/dashboard",
										element: /* @__PURE__ */ jsx(UserLayout, { children: /* @__PURE__ */ jsx(Dashboard, {}) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/user/appointments",
										element: /* @__PURE__ */ jsx(UserLayout, { children: /* @__PURE__ */ jsx(Appointments, {}) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/user/medical-questions",
										element: /* @__PURE__ */ jsx(Navigate, {
											to: "/user/dashboard",
											replace: true
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/user/favourite-doctors",
										element: /* @__PURE__ */ jsx(UserLayout, { children: /* @__PURE__ */ jsx(FavouriteDoctors, {}) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/user/lab-appointments",
										element: /* @__PURE__ */ jsx(UserLayout, { children: /* @__PURE__ */ jsx(LabAppointments, {}) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/user/profile-settings",
										element: /* @__PURE__ */ jsx(UserLayout, { children: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(PageH1, { children: "Profile settings" }), /* @__PURE__ */ jsx(ProfileSettings, {})] }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/user/change-password",
										element: /* @__PURE__ */ jsx(UserLayout, { children: /* @__PURE__ */ jsx(ChangePassword, {}) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/user/my-records",
										element: /* @__PURE__ */ jsx(UserLayout, { children: /* @__PURE__ */ jsx(MyRecords, {}) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/user/my-visit-notes",
										element: /* @__PURE__ */ jsx(UserLayout, { children: /* @__PURE__ */ jsx(MyVisitNotes, {}) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/user/my-visit-notes/:reportId",
										element: /* @__PURE__ */ jsx(UserLayout, { children: /* @__PURE__ */ jsx(VisitNotePreview, { role: "user" }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/user/payment-history",
										element: /* @__PURE__ */ jsx(UserLayout, { children: /* @__PURE__ */ jsx(PaymentHistory, {}) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/user/raise-ticket",
										element: /* @__PURE__ */ jsx(UserLayout, { children: /* @__PURE__ */ jsx(UserRaiseTicket, {}) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/profile",
										element: /* @__PURE__ */ jsx(Navigate, {
											to: "/user/dashboard",
											replace: true
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor-login",
										element: /* @__PURE__ */ jsx(DoctorLogin, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor-dashboard",
										element: /* @__PURE__ */ jsx(DoctorLayout, { children: /* @__PURE__ */ jsx(Dashbord, {}) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor-dashboard/profile",
										element: /* @__PURE__ */ jsx(DoctorLayout, { children: /* @__PURE__ */ jsx(DoctorProfile, {}) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor-dashboard/doctor-profile-for-patients",
										element: /* @__PURE__ */ jsx(DoctorLayout, { children: /* @__PURE__ */ jsx(DoctorProfileForUser, { showOwnProfile: true }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor-dashboard/enrollments",
										element: /* @__PURE__ */ jsx(DoctorEnrollmentsWrapper, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor-dashboard/appointments",
										element: /* @__PURE__ */ jsx(DoctorLayout, { children: /* @__PURE__ */ jsx(DoctorAppointments, {}) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor-dashboard/patients",
										element: /* @__PURE__ */ jsx(DoctorLayout, { children: /* @__PURE__ */ jsx(DoctorPatients, {}) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor-dashboard/patients/:patientId/prescription",
										element: /* @__PURE__ */ jsx(DoctorLayout, { children: /* @__PURE__ */ jsx(WritePrescription, {}) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor-dashboard/appointments/:appointmentId/prescription",
										element: /* @__PURE__ */ jsx(DoctorLayout, { children: /* @__PURE__ */ jsx(WritePrescription, {}) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor-dashboard/patients/:patientId/prescriptions/:rxId",
										element: /* @__PURE__ */ jsx(DoctorLayout, { children: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(PageH1, { children: "Prescription preview" }), /* @__PURE__ */ jsx(PrescriptionPreview, {})] }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor-dashboard/patients/:patientId/certificates/:certId",
										element: /* @__PURE__ */ jsx(DoctorLayout, { children: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(PageH1, { children: "Medical certificate preview" }), /* @__PURE__ */ jsx(CertificatePreview, {})] }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor-dashboard/messages",
										element: /* @__PURE__ */ jsx(DoctorLayout, { children: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(PageH1, { children: "Messages" }), /* @__PURE__ */ jsx(DoctorMessages, {})] }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor-dashboard/visit-notes/:appointmentId/review",
										element: /* @__PURE__ */ jsx(DoctorLayout, { children: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(PageH1, { children: "Review and finalise visit note" }), /* @__PURE__ */ jsx(VisitNoteReview, {})] }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor-dashboard/visit-notes/report/:reportId",
										element: /* @__PURE__ */ jsx(DoctorLayout, { children: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(PageH1, { children: "Visit note preview" }), /* @__PURE__ */ jsx(VisitNotePreview, { role: "doctor" })] }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor-dashboard/visit-notes/:appointmentId",
										element: /* @__PURE__ */ jsx(DoctorLayout, { children: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(PageH1, { children: "Visit note" }), /* @__PURE__ */ jsx(VisitNoteDraft, {})] }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor-dashboard/notes",
										element: /* @__PURE__ */ jsx(DoctorLayout, { children: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(PageH1, { children: "Consultation notes" }), /* @__PURE__ */ jsx(DoctorNotes, {})] }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor-dashboard/raise-ticket",
										element: /* @__PURE__ */ jsx(DoctorLayout, { children: /* @__PURE__ */ jsx(RaiseTicket, {}) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor-dashboard/qna",
										element: /* @__PURE__ */ jsx(Navigate, {
											to: "/doctor-dashboard",
											replace: true
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor-dashboard/analytics",
										element: /* @__PURE__ */ jsx(DoctorLayout, { children: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(PageH1, { children: "Analytics" }), /* @__PURE__ */ jsx(DoctorAnalytics, {})] }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctor-dashboard/settings",
										element: /* @__PURE__ */ jsx(DoctorLayout, { children: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(PageH1, { children: "Settings" }), /* @__PURE__ */ jsx(DoctorSettings, {})] }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/adminauth",
										element: /* @__PURE__ */ jsx(AdminAuthPage, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/payment-admin-login",
										element: /* @__PURE__ */ jsx(PaymentAdminLogin, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/employee-login",
										element: /* @__PURE__ */ jsx(EmployeeAdminLogin, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/employee-dashboard",
										element: /* @__PURE__ */ jsx(EmployeeAdminPrivateRoute, { children: /* @__PURE__ */ jsx(EmployeeAdminLayout, { children: /* @__PURE__ */ jsx(EmployeeAdminDashboard, {}) }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/employee-dashboard/tasks",
										element: /* @__PURE__ */ jsx(Navigate, {
											to: "/employee-dashboard/my-tasks",
											replace: true
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/employee-dashboard/my-tasks",
										element: /* @__PURE__ */ jsx(EmployeeAdminPrivateRoute, { children: /* @__PURE__ */ jsx(EmployeeAdminLayout, { children: /* @__PURE__ */ jsx(EmployeeTasks, { mode: "my" }) }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/employee-dashboard/my-tasks/:taskId",
										element: /* @__PURE__ */ jsx(EmployeeAdminPrivateRoute, { children: /* @__PURE__ */ jsx(EmployeeAdminLayout, { children: /* @__PURE__ */ jsx(EmployeeTasks, { mode: "detail" }) }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/employee-dashboard/assign-task",
										element: /* @__PURE__ */ jsx(EmployeeAdminPrivateRoute, { children: /* @__PURE__ */ jsx(EmployeeAdminLayout, { children: /* @__PURE__ */ jsx(AssignTask, {}) }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/partner-login",
										element: /* @__PURE__ */ jsx(PartnerLogin, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/partner-dashboard",
										element: /* @__PURE__ */ jsx(PartnerPrivateRoute, { children: /* @__PURE__ */ jsx(PartnerLayout, { children: /* @__PURE__ */ jsx(PartnerDashboard, {}) }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/partner-dashboard/submit-case",
										element: /* @__PURE__ */ jsx(PartnerPrivateRoute, { children: /* @__PURE__ */ jsx(PartnerLayout, { children: /* @__PURE__ */ jsx(PartnerSubmitCare, {}) }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/partner-dashboard/cases",
										element: /* @__PURE__ */ jsx(PartnerPrivateRoute, { children: /* @__PURE__ */ jsx(PartnerLayout, { children: /* @__PURE__ */ jsx(PartnerAllCases, {}) }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/partner-dashboard/cases/:id",
										element: /* @__PURE__ */ jsx(PartnerPrivateRoute, { children: /* @__PURE__ */ jsx(PartnerLayout, { children: /* @__PURE__ */ jsx(PartnerCaseDetail, {}) }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/partner-dashboard/billing",
										element: /* @__PURE__ */ jsx(PartnerPrivateRoute, { children: /* @__PURE__ */ jsx(PartnerLayout, { children: /* @__PURE__ */ jsx(PartnerBilling, {}) }) })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/partner-cases",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(AdminPartnerCases, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/partner-cases/:id",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(AdminPartnerCaseDetail, {}) })
										})
									}),
									/* @__PURE__ */ jsxs(Route, {
										path: "/admin-dashboard/email",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(EmailLayout, {}) })
										}),
										children: [
											/* @__PURE__ */ jsx(Route, {
												index: true,
												element: /* @__PURE__ */ jsx(Navigate, {
													to: "inbox",
													replace: true
												})
											}),
											/* @__PURE__ */ jsx(Route, {
												path: "mail/:messageId",
												element: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(PageH1, { children: "Email message" }), /* @__PURE__ */ jsx(EmailThread, {})] })
											}),
											/* @__PURE__ */ jsx(Route, {
												path: "box/:mailboxId/:folder",
												element: /* @__PURE__ */ jsx(EmailList, {})
											}),
											/* @__PURE__ */ jsx(Route, {
												path: ":folder",
												element: /* @__PURE__ */ jsx(EmailList, {})
											})
										]
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/email/settings/mail-ids",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(MailIdsSettings, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/email/settings/my-signature",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(MySignature, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/email-marketing/*",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(EmailMarketingPage, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/live-chat",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(LiveChatShell, { children: /* @__PURE__ */ jsx(AdminLiveVisitors, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/live-chat/ai-chats",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(LiveChatShell, { children: /* @__PURE__ */ jsx(AdminAiChats, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/live-chat/ai-chats/:conversationId",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(LiveChatShell, { children: /* @__PURE__ */ jsx(AdminAiChats, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/live-chat/agent-chats",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(LiveChatShell, { children: /* @__PURE__ */ jsx(AdminLiveAgentChats, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/live-chat/agent-chats/:conversationId",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(LiveChatShell, { children: /* @__PURE__ */ jsx(AdminLiveAgentChats, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/live-chat/archive/:conversationId?",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(LiveChatShell, { children: /* @__PURE__ */ jsx(AdminLiveArchive, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/live-chat/ai-review",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(LiveChatShell, { children: /* @__PURE__ */ jsx(AdminLiveReview, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/live-chat/trash",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["superadmin"],
											children: /* @__PURE__ */ jsx(LiveChatShell, { children: /* @__PURE__ */ jsx(AdminLiveTrash, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/live-chat/team",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(LiveChatShell, { children: /* @__PURE__ */ jsx(AdminLiveTeam, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/live-chat/reports",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(LiveChatShell, { children: /* @__PURE__ */ jsx(AdminLiveReports, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/live-chat/settings",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(LiveChatShell, { children: /* @__PURE__ */ jsx(AdminLiveSettings, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/payment-admin",
										element: /* @__PURE__ */ jsx(Navigate, {
											to: "/payment-admin/payment-links",
											replace: true
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/payment-admin/payment-links",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["paymentadmin"],
											loginPath: "/payment-admin-login",
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(PaymentLinks, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/payment-admin/payment-history",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["paymentadmin"],
											loginPath: "/payment-admin-login",
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(PaymentLinkHistory, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/payment-admin/manual-invoices",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["paymentadmin"],
											loginPath: "/payment-admin-login",
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(ManualInvoices, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/manual-invoices",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(ManualInvoices, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/gop",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(GOP, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/medical-reports",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(MedicalReports, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/visit-notes",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(AdminVisitNotes, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/visit-notes/:reportId",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(VisitNotePreview, { role: "admin" }) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/services-prices",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["superadmin"],
											children: /* @__PURE__ */ jsx(ServicesPrices, {})
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-auth",
										element: /* @__PURE__ */ jsx(Navigate, {
											to: "/adminauth",
											replace: true
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(AdminDashboard, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/our-doctors",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(OurDoctors, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/doctors/:slug",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(DoctorProfileForUser, { adminView: true }) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/manage-doctors",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(ManageDoctors, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/doctor-profile/:id",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(AdminDoctorProfile, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/manage-users",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(ManageUsers, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/deletion-requests",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(AdminDeletionRequests, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/manage-users/:id",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(PageH1, { children: "User profile" }), /* @__PURE__ */ jsx(AdminUserProfile, {})] }) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/appointments",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(PageH1, { children: "Appointments" }), /* @__PURE__ */ jsx(AdminAppointments, {})] }) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/appointment-entries",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(PageH1, { children: "Appointment entries" }), /* @__PURE__ */ jsx(AdminEntries, {})] }) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/direct-video-consultation",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(AdminDirectVideoConsultation, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/direct-video-consultation/calls",
										element: /* @__PURE__ */ jsx(Navigate, {
											to: "/admin-dashboard/direct-video-consultation",
											replace: true
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/direct-video-consultation/calls/:roomId",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(AdminDirectVideoCallDetail, {}) })
										})
									}),
									legacyAdminRedirects,
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/appointments/:id/call-report",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(AdminAppointmentCallReport, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/appointments/:id/assign",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(PageH1, { children: "Assign doctor" }), /* @__PURE__ */ jsx(AdminAssignDoctor, {})] }) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/appointments/:id",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx(PageH1, { children: "Appointment details" }), /* @__PURE__ */ jsx(AdminAppointmentDetails, {})] }) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/qna",
										element: /* @__PURE__ */ jsx(Navigate, {
											to: "/admin-dashboard",
											replace: true
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/search-analytics",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(SearchAnalytics, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/admin-dashboard/tickets",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["admin", "superadmin"],
											children: /* @__PURE__ */ jsx(AdminLayout, { children: /* @__PURE__ */ jsx(SupportTickets, {}) })
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/superadmin-dashboard",
										element: /* @__PURE__ */ jsx(PrivateRoute, {
											allowedRoles: ["superadmin"],
											children: /* @__PURE__ */ jsx(SuperAdminDashboard, {})
										})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/video-call/:appointmentId",
										element: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("h1", {
											className: "sr-only",
											children: "Video consultation"
										}), /* @__PURE__ */ jsx(CallErrorBoundary, { children: /* @__PURE__ */ jsx(VideoCall, {}) })] })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/direct-video-call/:roomId",
										element: /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("h1", {
											className: "sr-only",
											children: "Video consultation"
										}), /* @__PURE__ */ jsx(CallErrorBoundary, { children: /* @__PURE__ */ jsx(DirectVideoCall, {}) })] })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/categories",
										element: /* @__PURE__ */ jsx(Categories, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/specialties",
										element: /* @__PURE__ */ jsx(Specialties, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/conditions",
										element: /* @__PURE__ */ jsx(Symptoms, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/child-and-family-care",
										element: /* @__PURE__ */ jsx(ChildFamilyCare, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care",
										element: /* @__PURE__ */ jsx(ChronicCareExpertOpinion, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone",
										element: /* @__PURE__ */ jsx(EyeEarBone, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care",
										element: /* @__PURE__ */ jsx(GeneralEverydayCare, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mens-health",
										element: /* @__PURE__ */ jsx(MenHealth, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health",
										element: /* @__PURE__ */ jsx(MentalHealth, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/sexual-health",
										element: /* @__PURE__ */ jsx(CategorySexualHealth, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/skin-and-hair-care",
										element: /* @__PURE__ */ jsx(SkinHair, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/travel-and-global-care",
										element: /* @__PURE__ */ jsx(TravelGlobalCare, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/weight-and-nutrition",
										element: /* @__PURE__ */ jsx(WeightNurtrition, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health",
										element: /* @__PURE__ */ jsx(WomenHealth, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/child-and-family-care/adolescent-medicine",
										element: /* @__PURE__ */ jsx(AdolescentMedicine, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/child-and-family-care/pediatrics",
										element: /* @__PURE__ */ jsx(Pediatrics, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/cardiology",
										element: /* @__PURE__ */ jsx(Cardiology, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/gastroenterology",
										element: /* @__PURE__ */ jsx(Gastroenterology, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/neurology",
										element: /* @__PURE__ */ jsx(Neurology, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/pulmonology",
										element: /* @__PURE__ */ jsx(Pulmonology, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care/family-medicine",
										element: /* @__PURE__ */ jsx(FamilyMedicine, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care/general-physician",
										element: /* @__PURE__ */ jsx(GeneralPhysician, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care/internal-medicine",
										element: /* @__PURE__ */ jsx(InternalMedicine, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/menopause-care",
										element: /* @__PURE__ */ jsx(MenopauseCare, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/obstetrics-and-gynaecology",
										element: /* @__PURE__ */ jsx(ObstetricsGynaecology, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/women-mental-health",
										element: /* @__PURE__ */ jsx(WomenMentalHealth, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/lactation-consulting",
										element: /* @__PURE__ */ jsx(LactationConsulting, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/ear-nose-throat",
										element: /* @__PURE__ */ jsx(Ent, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/ophthalmology",
										element: /* @__PURE__ */ jsx(Ophthalmology, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/orthopedics",
										element: /* @__PURE__ */ jsx(Orthopedics, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/endocrinology",
										element: /* @__PURE__ */ jsx(EndocrinologySpeciality, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mens-health/men-health",
										element: /* @__PURE__ */ jsx(SpeMensHealth, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mens-health/urology",
										element: /* @__PURE__ */ jsx(Urology, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health/behavioral-health",
										element: /* @__PURE__ */ jsx(BehavioralHealth, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health/psychiatry",
										element: /* @__PURE__ */ jsx(Psychiatry, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health/psychology-counseling",
										element: /* @__PURE__ */ jsx(PsychologyCounseling, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/skin-and-hair-care/dermatology",
										element: /* @__PURE__ */ jsx(Dermatology, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/travel-and-global-care/global-cross-border-care",
										element: /* @__PURE__ */ jsx(GlobalCrossBorderCare, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/travel-and-global-care/travel-medicine",
										element: /* @__PURE__ */ jsx(TravelMedicine, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/weight-and-nutrition/weight-management",
										element: /* @__PURE__ */ jsx(WeightManagement, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/weight-and-nutrition/lifestyle-medicine",
										element: /* @__PURE__ */ jsx(LifestyleMedicine, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/weight-and-nutrition/nutrition-and-dietetics",
										element: /* @__PURE__ */ jsx(NutritionAndDietetics, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/orthopedics/arthritis",
										element: /* @__PURE__ */ jsx(Arthritis, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/online-second-medical-opinion/cancer-second-opinion",
										element: /* @__PURE__ */ jsx(CancerSecond, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/cardiology/chest-pain",
										element: /* @__PURE__ */ jsx(ChestPain, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-kidney-disease",
										element: /* @__PURE__ */ jsx(ChronicKidney, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/online-second-medical-opinion/complex-diagnosis-review",
										element: /* @__PURE__ */ jsx(ComplexDiagnosis, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/gastroenterology/fatty-liver",
										element: /* @__PURE__ */ jsx(FattyLiver, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/cardiology/heart-disease-follow-up",
										element: /* @__PURE__ */ jsx(HeartDisease, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/cardiology/high-blood-pressure",
										element: /* @__PURE__ */ jsx(HighBloodPressure, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/cardiology/high-cholesterol",
										element: /* @__PURE__ */ jsx(HighCholesterol, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/endocrinology/hormone-imbalance",
										element: /* @__PURE__ */ jsx(HormoneImblance, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/neurology/memory-concerns",
										element: /* @__PURE__ */ jsx(MemoryConcerns, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/weight-and-nutrition/weight-management/obesity",
										element: /* @__PURE__ */ jsx(Obesity, { categoryId: "weight" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/orthopedics/osteoarthritis",
										element: /* @__PURE__ */ jsx(Osteoarthritis, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/endocrinology/osteoporosis",
										element: /* @__PURE__ */ jsx(Osteoporosis, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/cardiology/palpitations",
										element: /* @__PURE__ */ jsx(Palpitations, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/pulmonology/post-covid-concerns",
										element: /* @__PURE__ */ jsx(PostCovidConcerns, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/cardiology/pre-op-cardiac-clearance",
										element: /* @__PURE__ */ jsx(PreOpCardiacClearance, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/rheumatoid-arthritis",
										element: /* @__PURE__ */ jsx(RheumatoidArthritis, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/neurology/seizures-epilepsy-follow-up",
										element: /* @__PURE__ */ jsx(SeizuresEpilepsyFollowUp, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/pulmonology/sleep-apnea-screening",
										element: /* @__PURE__ */ jsx(SleepApnea, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/online-second-medical-opinion/surgery-second-opinion",
										element: /* @__PURE__ */ jsx(SurgerySecondOpinion, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/endocrinology/thyroid-disorders",
										element: /* @__PURE__ */ jsx(ThyroidDisorders, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/online-second-medical-opinion/treatment-plan-review",
										element: /* @__PURE__ */ jsx(TreatmentPlanReview, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/neurology/tremor",
										element: /* @__PURE__ */ jsx(Tremor, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/endocrinology/type-2-diabetes",
										element: /* @__PURE__ */ jsx(TypeTwoDiabetes, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/gastroenterology/abdominal-pain",
										element: /* @__PURE__ */ jsx(AbdominalPain, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/weight-and-nutrition/weight-management/binge-eating",
										element: /* @__PURE__ */ jsx(BingeEating, { categoryId: "weight" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/gastroenterology/bloating",
										element: /* @__PURE__ */ jsx(Bloating, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/weight-and-nutrition/nutrition-and-dietetics/cholesterol-lowering-diet",
										element: /* @__PURE__ */ jsx(CholesterolLoweringDiet, { categoryId: "weight" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/dehydration",
										element: /* @__PURE__ */ jsx(Dehydration, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/weight-and-nutrition/nutrition-and-dietetics/diabetic-diet",
										element: /* @__PURE__ */ jsx(DiabeticDiet, { categoryId: "weight" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/weight-and-nutrition/lifestyle-medicine/diet-and-exercise-planning",
										element: /* @__PURE__ */ jsx(DietExercisePlanning, { categoryId: "weight" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/weight-and-nutrition/nutrition-and-dietetics/food-intolerance-planning",
										element: /* @__PURE__ */ jsx(FoodIntolerancePlanning, { categoryId: "weight" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/gastritis",
										element: /* @__PURE__ */ jsx(Gastritis, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/glp-program-eligibility",
										element: /* @__PURE__ */ jsx(GlpProgramEligibility, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/weight-and-nutrition/lifestyle-medicine/healthy-habit-coaching",
										element: /* @__PURE__ */ jsx(HealthyHabitCoaching, { categoryId: "weight" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/hemorrhoids",
										element: /* @__PURE__ */ jsx(Hemorrhoids, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/indigestion",
										element: /* @__PURE__ */ jsx(Indigestion, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/gastroenterology/irritable-bowel-syndrome",
										element: /* @__PURE__ */ jsx(IrritableBowelSyndrome, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/weight-and-nutrition/nutrition-and-dietetics/pregnancy-nutrition",
										element: /* @__PURE__ */ jsx(PregnancyNutrition, { categoryId: "weight" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/weight-and-nutrition/lifestyle-medicine/sleep-hygiene",
										element: /* @__PURE__ */ jsx(SleepHygiene, { categoryId: "weight" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/weight-and-nutrition/nutrition-and-dietetics/sports-nutrition",
										element: /* @__PURE__ */ jsx(SportNutrition, { categoryId: "weight" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/metabolic-syndrome",
										element: /* @__PURE__ */ jsx(MetabolicSyndrome, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/vomiting",
										element: /* @__PURE__ */ jsx(Vomiting, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/weight-and-nutrition/weight-management/weight-loss-planning",
										element: /* @__PURE__ */ jsx(WeightLossPlanning, { categoryId: "weight" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/orthopedics/back-pain",
										element: /* @__PURE__ */ jsx(BackPain, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/ophthalmology/dry-eyes",
										element: /* @__PURE__ */ jsx(DryEyes, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/ear-nose-throat/ear-pain",
										element: /* @__PURE__ */ jsx(EarPain, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/ophthalmology/eye-redness",
										element: /* @__PURE__ */ jsx(EyeRedness, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/ophthalmology/eye-strain",
										element: /* @__PURE__ */ jsx(EyeStrain, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/ear-nose-throat/hoarseness",
										element: /* @__PURE__ */ jsx(Hoarseness, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/orthopedics/knee-pain",
										element: /* @__PURE__ */ jsx(KneePain, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/orthopedics/muscle-strain",
										element: /* @__PURE__ */ jsx(MuscleStrain, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/ear-nose-throat/nasal-congestion",
										element: /* @__PURE__ */ jsx(NasalCongestion, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/orthopedics/neck-pain",
										element: /* @__PURE__ */ jsx(NeckPain, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/neurology/numbness-and-tingling",
										element: /* @__PURE__ */ jsx(NumbnessAndTingling, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/ophthalmology/stye",
										element: /* @__PURE__ */ jsx(Stye, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/swollen-feet-ankles",
										element: /* @__PURE__ */ jsx(SwollenFeetAnkles, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/ear-nose-throat/tonsillitis",
										element: /* @__PURE__ */ jsx(Tonsillitis, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/joint-pain",
										element: /* @__PURE__ */ jsx(JointPain, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/ophthalmology/vision-changes",
										element: /* @__PURE__ */ jsx(VisionChanges, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/childhood-allergies",
										element: /* @__PURE__ */ jsx(ChildhoodAllergies, { categoryId: "family" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/child-and-family-care/pediatrics/ear-pain-children",
										element: /* @__PURE__ */ jsx(EarPainChildren, { categoryId: "family" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/child-and-family-care/pediatrics/feeding-concerns",
										element: /* @__PURE__ */ jsx(FeedingConcerns, { categoryId: "family" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/child-and-family-care/adolescent-medicine/mood-anxiety-teens",
										element: /* @__PURE__ */ jsx(MoodAnxietyTeens, { categoryId: "family" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/child-and-family-care/pediatrics/pediatric-cold-flu",
										element: /* @__PURE__ */ jsx(PediatricColdFlu, { categoryId: "family" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/child-and-family-care/pediatrics/pediatric-fever",
										element: /* @__PURE__ */ jsx(PediatricFever, { categoryId: "family" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/pink-eye-children",
										element: /* @__PURE__ */ jsx(PinkEyeChildren, { categoryId: "family" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/child-and-family-care/adolescent-medicine/puberty-concerns",
										element: /* @__PURE__ */ jsx(PubertyConcerns, { categoryId: "family" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/child-and-family-care/pediatrics/skin-rash-in-children",
										element: /* @__PURE__ */ jsx(SkinRashChildren, { categoryId: "family" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/sore-throat-children",
										element: /* @__PURE__ */ jsx(SoreThroatChildren, { categoryId: "family" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/child-and-family-care/adolescent-medicine/sports-injuries",
										element: /* @__PURE__ */ jsx(SportsInjuries, { categoryId: "family" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/stomach-pain-children",
										element: /* @__PURE__ */ jsx(StomachPainChildren, { categoryId: "family" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/growth-development",
										element: /* @__PURE__ */ jsx(GrowthDevelopment, { categoryId: "family" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/vomiting-diarrhea-children",
										element: /* @__PURE__ */ jsx(VomitingDiarrheaChildren, { categoryId: "family" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctors-note",
										element: /* @__PURE__ */ jsx(DoctorsNote, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/follow-up-consultation",
										element: /* @__PURE__ */ jsx(FollowUpConsultation, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/lab-results-review",
										element: /* @__PURE__ */ jsx(LabResultsReview, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care/internal-medicine/medication-review",
										element: /* @__PURE__ */ jsx(MedicationReview, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/return-to-work-clearance",
										element: /* @__PURE__ */ jsx(ReturnWorkClearance, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/specialist-referral",
										element: /* @__PURE__ */ jsx(SpecialistReferral, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/allergic-rhinitis",
										element: /* @__PURE__ */ jsx(AllergicRhinitis, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/pulmonology/asthma",
										element: /* @__PURE__ */ jsx(Asthma, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/asthma-flare-up",
										element: /* @__PURE__ */ jsx(AsthmaFlareUp, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/pulmonology/copd",
										element: /* @__PURE__ */ jsx(Copd, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/pulmonology/persistent-cough",
										element: /* @__PURE__ */ jsx(PersistentCough, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/pneumonia-follow-up",
										element: /* @__PURE__ */ jsx(PneumoniaFollowUp, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/pulmonology/shortness-of-breath",
										element: /* @__PURE__ */ jsx(ShortnessOfBreath, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/upper-respiratory-infection",
										element: /* @__PURE__ */ jsx(UpperRespiratoryInfection, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/wheezing",
										element: /* @__PURE__ */ jsx(Wheezing, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/sexual-health/sexual-health-and-wellness/chlamydia",
										element: /* @__PURE__ */ jsx(Chlamydia, { categoryId: "sexual" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/genital-itching",
										element: /* @__PURE__ */ jsx(GenitalItching, { categoryId: "sexual" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/genital-rash",
										element: /* @__PURE__ */ jsx(GenitalRash, { categoryId: "sexual" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/sexual-health/sexual-health-and-wellness/gonorrhea",
										element: /* @__PURE__ */ jsx(Gonorrhea, { categoryId: "sexual" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/sexual-health/sexual-health-and-wellness/herpes",
										element: /* @__PURE__ */ jsx(Herpes, { categoryId: "sexual" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/sexual-health/sexual-health-and-wellness/hiv-prevention-guidance",
										element: /* @__PURE__ */ jsx(HivPreventionGuidance, { categoryId: "sexual" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/sexual-health/sexual-health-and-wellness/partner-exposure-concerns",
										element: /* @__PURE__ */ jsx(PartnerExposureConcerns, { categoryId: "sexual" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/sexual-health/sexual-health-and-wellness/safe-sex-counseling",
										element: /* @__PURE__ */ jsx(SafeSexCounseling, { categoryId: "sexual" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/sexual-health/sexual-health-and-wellness/sti-consultation",
										element: /* @__PURE__ */ jsx(StiConsultation, { categoryId: "sexual" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/skin-and-hair-care/dermatology/acne",
										element: /* @__PURE__ */ jsx(Acne, { categoryId: "skin" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/athletes-foot",
										element: /* @__PURE__ */ jsx(AthletesFoot, { categoryId: "skin" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/cellulitis",
										element: /* @__PURE__ */ jsx(Cellulitis, { categoryId: "skin" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/skin-and-hair-care/dermatology/cold-sores",
										element: /* @__PURE__ */ jsx(ColdSores, { categoryId: "skin" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/contact-dermatitis",
										element: /* @__PURE__ */ jsx(ContactDermatitis, { categoryId: "skin" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/skin-and-hair-care/dermatology/eczema",
										element: /* @__PURE__ */ jsx(Eczema, { categoryId: "skin" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/skin-and-hair-care/dermatology/fungal-skin-infection",
										element: /* @__PURE__ */ jsx(FungalSkinInfection, { categoryId: "skin" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/skin-and-hair-care/dermatology/hair-loss",
										element: /* @__PURE__ */ jsx(HairLoss1, { categoryId: "skin" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/skin-and-hair-care/dermatology/hives",
										element: /* @__PURE__ */ jsx(Hives, { categoryId: "skin" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/itchy-skin",
										element: /* @__PURE__ */ jsx(ItchySkin, { categoryId: "skin" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/skin-and-hair-care/dermatology/mole-skin-checks",
										element: /* @__PURE__ */ jsx(MoleSkinChecks, { categoryId: "skin" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/skin-and-hair-care/dermatology/nail-problems",
										element: /* @__PURE__ */ jsx(NailProblems, { categoryId: "skin" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/skin-and-hair-care/dermatology/psoriasis",
										element: /* @__PURE__ */ jsx(Psoriasis, { categoryId: "skin" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/ringworm",
										element: /* @__PURE__ */ jsx(Ringworm, { categoryId: "skin" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/skin-and-hair-care/dermatology/rosacea",
										element: /* @__PURE__ */ jsx(Rosacea, { categoryId: "skin" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/shingles",
										element: /* @__PURE__ */ jsx(Shingles, { categoryId: "skin" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/skin-and-hair-care/dermatology/skin-rash",
										element: /* @__PURE__ */ jsx(SkinRash, { categoryId: "skin" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/skin-and-hair-care/dermatology/warts",
										element: /* @__PURE__ */ jsx(Warts, { categoryId: "skin" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/travel-and-global-care/travel-medicine/altitude-sickness",
										element: /* @__PURE__ */ jsx(AltitudeSickness, { categoryId: "travel" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/travel-and-global-care/global-cross-border-care/cross-border-consultation",
										element: /* @__PURE__ */ jsx(CrossBorderConsultation, { categoryId: "travel" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/emergency-teleconsultation-abroad",
										element: /* @__PURE__ */ jsx(EmergencyTeleconsultationAbroad, { categoryId: "travel" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/fitness-travel-evaluation",
										element: /* @__PURE__ */ jsx(FitnessTravelEvaluation, { categoryId: "travel" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/travel-and-global-care/travel-medicine/food-poisoning-while-traveling",
										element: /* @__PURE__ */ jsx(FoodPoisoningWhileTraveling, { categoryId: "travel" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/travel-and-global-care/global-cross-border-care/international-medical-assistance",
										element: /* @__PURE__ */ jsx(InternationalMedicalAssistance, { categoryId: "travel" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/travel-and-global-care/travel-medicine/malaria-prevention",
										element: /* @__PURE__ */ jsx(MalariaPrevention, { categoryId: "travel" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/jet-lag",
										element: /* @__PURE__ */ jsx(JetLag, { categoryId: "travel" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/travel-and-global-care/global-cross-border-care/medication-refill-while-traveling",
										element: /* @__PURE__ */ jsx(MedicationRefillTraveling, { categoryId: "travel" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/motion-sickness",
										element: /* @__PURE__ */ jsx(MotionSickness, { categoryId: "travel" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/travel-and-global-care/travel-medicine/post-travel-symptoms",
										element: /* @__PURE__ */ jsx(PostTravelSymptoms, { categoryId: "travel" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/travel-and-global-care/travel-medicine/pre-travel-vaccinations",
										element: /* @__PURE__ */ jsx(PreTravelVaccinations, { categoryId: "travel" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/travel-and-global-care/global-cross-border-care/referral-coordination-overseas",
										element: /* @__PURE__ */ jsx(ReferralCoordinationOverseas, { categoryId: "travel" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/travel-medical-certification",
										element: /* @__PURE__ */ jsx(TravelMedicalCertificate, { categoryId: "travel" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/travel-and-global-care/travel-medicine/travel-related-fever",
										element: /* @__PURE__ */ jsx(TravelRelatedFever, { categoryId: "travel" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/travel-and-global-care/travel-medicine/travelers-diarrhea",
										element: /* @__PURE__ */ jsx(TravelersDiarrhea1, { categoryId: "travel" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/gastroenterology/acid-reflux-gerd",
										element: /* @__PURE__ */ jsx(AcidRefluxGerd, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care/general-physician/body-aches",
										element: /* @__PURE__ */ jsx(BodyAches, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/bronchitis",
										element: /* @__PURE__ */ jsx(Bronchitis, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care/general-physician/cold-and-flu",
										element: /* @__PURE__ */ jsx(ColdAndFlu, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/gastroenterology/constipation",
										element: /* @__PURE__ */ jsx(Constipation, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care/general-physician/cough",
										element: /* @__PURE__ */ jsx(Cough, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/covid-19",
										element: /* @__PURE__ */ jsx(Covid19, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/diarrhea",
										element: /* @__PURE__ */ jsx(Diarrhea, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/neurology/dizziness",
										element: /* @__PURE__ */ jsx(Dizziness, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/ear-nose-throat/ear-infection",
										element: /* @__PURE__ */ jsx(EarInfection1, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care/general-physician/fatigue",
										element: /* @__PURE__ */ jsx(Fatigue, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care/general-physician/fever",
										element: /* @__PURE__ */ jsx(Fever, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/food-poisoning",
										element: /* @__PURE__ */ jsx(FoodPoisoning, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care/general-physician/headache",
										element: /* @__PURE__ */ jsx(Headache, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/insect-bite",
										element: /* @__PURE__ */ jsx(InsectBites, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care/neurology/migraine",
										element: /* @__PURE__ */ jsx(Migraine, { categoryId: "chronic" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/minor-burns",
										element: /* @__PURE__ */ jsx(MinorBurns, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care/general-physician/minor-infections",
										element: /* @__PURE__ */ jsx(MinorInfections, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care/internal-medicine/multi-system-complaints",
										element: /* @__PURE__ */ jsx(MultiSystemComplaints, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care/general-physician/nausea-and-vomiting",
										element: /* @__PURE__ */ jsx(NauseaAndVomiting, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care/general-physician/pink-eye",
										element: /* @__PURE__ */ jsx(PinkEye, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care/internal-medicine/preventive-screening",
										element: /* @__PURE__ */ jsx(PreventiveScreening, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care/family-medicine/routine-check-ups",
										element: /* @__PURE__ */ jsx(RoutineCheckUps, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/seasonal-allergies",
										element: /* @__PURE__ */ jsx(SeasonalAllergies, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care/general-physician/sinus-infection",
										element: /* @__PURE__ */ jsx(SinusInfection, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/ear-nose-throat/sore-throat",
										element: /* @__PURE__ */ jsx(SoreThroat, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/strep-throat",
										element: /* @__PURE__ */ jsx(StrepThroat, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care/internal-medicine/undiagnosed-symptoms",
										element: /* @__PURE__ */ jsx(UndiagnosedSymptoms, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care/family-medicine/vaccination-advice",
										element: /* @__PURE__ */ jsx(VaccinationAdvice, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-and-everyday-care/family-medicine/whole-family-illnesses",
										element: /* @__PURE__ */ jsx(WholeFamilyIllnesses, { categoryId: "general" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mens-health/urology/blood-in-urine",
										element: /* @__PURE__ */ jsx(BloodInUrine, { categoryId: "men" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/burning-urination",
										element: /* @__PURE__ */ jsx(BurningUrination, { categoryId: "men" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/frequent-urination",
										element: /* @__PURE__ */ jsx(FrequentUrination, { categoryId: "men" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mens-health/urology/kidney-stones",
										element: /* @__PURE__ */ jsx(KidneyStones, { categoryId: "men" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mens-health/urology/urinary-incontinence",
										element: /* @__PURE__ */ jsx(UrinaryIncontinence, { categoryId: "men" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mens-health/urology/urinary-tract-infection",
										element: /* @__PURE__ */ jsx(UrinaryTractInfection, { categoryId: "men" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/obstetrics-and-gynaecology/bacterial-vaginosis",
										element: /* @__PURE__ */ jsx(BacterialVaginosis, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/obstetrics-and-gynaecology/birth-control-consultation",
										element: /* @__PURE__ */ jsx(BirthControlConsultation, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/emergency-contraception-guidance",
										element: /* @__PURE__ */ jsx(EmergencyContraceptionGuidance, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/heavy-periods",
										element: /* @__PURE__ */ jsx(HeavyPeriods, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/obstetrics-and-gynaecology/irregular-periods",
										element: /* @__PURE__ */ jsx(IrregularPeriods, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/lactation-consulting/latch-problems",
										element: /* @__PURE__ */ jsx(LatchProblems, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/lactation-consulting/low-milk-supply",
										element: /* @__PURE__ */ jsx(LowMilkSupply, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/obstetrics-and-gynaecology/menstrual-cramps",
										element: /* @__PURE__ */ jsx(MenstrualCramps, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/lactation-consulting/nipple-pain",
										element: /* @__PURE__ */ jsx(NipplePain, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/obstetrics-and-gynaecology/pcos",
										element: /* @__PURE__ */ jsx(Pcos, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/obstetrics-and-gynaecology/pelvic-pain",
										element: /* @__PURE__ */ jsx(PelvicPain, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/women-mental-health/perinatal-anxiety",
										element: /* @__PURE__ */ jsx(PerinatalAnxiety, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/postpartum-concerns",
										element: /* @__PURE__ */ jsx(PostpartumConcerns, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/women-mental-health/pmdd",
										element: /* @__PURE__ */ jsx(Pmdd, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/pregnancy-related-questions",
										element: /* @__PURE__ */ jsx(PregnancyRelatedQuestions, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/women-mental-health/postnatal-depression",
										element: /* @__PURE__ */ jsx(PostnatalDepression, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/obstetrics-and-gynaecology/prenatal-consultation",
										element: /* @__PURE__ */ jsx(PrenatalConsultation, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/obstetrics-and-gynaecology/vaginal-yeast-infection",
										element: /* @__PURE__ */ jsx(VaginalYeastInfection, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/lactation-consulting/weaning-guidance",
										element: /* @__PURE__ */ jsx(WeaningGuidance, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health/psychology-counseling/stress",
										element: /* @__PURE__ */ jsx(Stress, { categoryId: "mental" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health/behavioral-health/anger-management",
										element: /* @__PURE__ */ jsx(AngerManagement, { categoryId: "mental" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health/behavioral-health/adjustment-difficulties",
										element: /* @__PURE__ */ jsx(AdjustmentDifficulties, { categoryId: "mental" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health/behavioral-health/substance-use-support",
										element: /* @__PURE__ */ jsx(SubstanceUseSupport, { categoryId: "mental" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health/behavioral-health/sleep-related-anxiety",
										element: /* @__PURE__ */ jsx(SleepRelatedAnxiety, { categoryId: "mental" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health/psychiatry/depression",
										element: /* @__PURE__ */ jsx(Depression, { categoryId: "mental" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health/psychiatry/anxiety",
										element: /* @__PURE__ */ jsx(Anxiety, { categoryId: "mental" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/burnout",
										element: /* @__PURE__ */ jsx(Burnout, { categoryId: "mental" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health/psychiatry/bipolar-disorder-follow-up",
										element: /* @__PURE__ */ jsx(BipolarDisorderFollowUp, { categoryId: "mental" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health/psychiatry/ptsd",
										element: /* @__PURE__ */ jsx(PTSD, { categoryId: "mental" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health/psychiatry/panic-attacks",
										element: /* @__PURE__ */ jsx(PanicAttacks, { categoryId: "mental" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health/psychiatry/insomnia",
										element: /* @__PURE__ */ jsx(Insomnia, { categoryId: "mental" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health/psychiatry/adhd-evaluation",
										element: /* @__PURE__ */ jsx(AdhdEvaluation, { categoryId: "mental" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health/psychology-counseling/grief-and-loss",
										element: /* @__PURE__ */ jsx(GriefAndLoss, { categoryId: "mental" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health/psychology-counseling/relationship-stress",
										element: /* @__PURE__ */ jsx(RelationshipStress, { categoryId: "mental" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health/psychology-counseling/low-self-esteem",
										element: /* @__PURE__ */ jsx(LowSelfEsteem, { categoryId: "mental" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health/psychology-counseling/trauma-support",
										element: /* @__PURE__ */ jsx(TraumaSupport, { categoryId: "mental" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/menopause-care/hot-flashes",
										element: /* @__PURE__ */ jsx(HotFlashes, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/menopause-care/menopause-symptoms",
										element: /* @__PURE__ */ jsx(MenopauseSymptoms, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/menopause-care/hrt-guidance",
										element: /* @__PURE__ */ jsx(HrtGuidance, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mens-health/men-health/hair-loss",
										element: /* @__PURE__ */ jsx(HairLossMensHealth, { categoryId: "men" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mens-health/urology/bladder-problems",
										element: /* @__PURE__ */ jsx(BladderProblems1, { categoryId: "men" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mens-health/men-health/erectile-dysfunction",
										element: /* @__PURE__ */ jsx(ErectileDysfunction1, { categoryId: "men" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mens-health/men-health/low-libido",
										element: /* @__PURE__ */ jsx(LowLibido1, { categoryId: "men" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mens-health/men-health/low-testosterone-symptoms",
										element: /* @__PURE__ */ jsx(LowTestosteroneSymptoms1, { categoryId: "men" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mens-wellness-consultation",
										element: /* @__PURE__ */ jsx(MensWellnessConsultation1, { categoryId: "men" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/premature-ejaculation",
										element: /* @__PURE__ */ jsx(PrematureEjaculation1, { categoryId: "men" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mens-health/men-health/prostate-health",
										element: /* @__PURE__ */ jsx(ProstateHealth1, { categoryId: "men" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/urinary-symptoms-in-men",
										element: /* @__PURE__ */ jsx(UrinarySymptomsMen1, { categoryId: "men" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/women-health/obstetrics-and-gynaecology/fertility-concerns",
										element: /* @__PURE__ */ jsx(FertilityConcerns, { categoryId: "women" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/mental-health/psychiatry/ocd",
										element: /* @__PURE__ */ jsx(Ocd, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/ophthalmology/eye-irritation",
										element: /* @__PURE__ */ jsx(EyeIrritation, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/appointment-booking/form",
										element: /* @__PURE__ */ jsx(AppointmentBookingLegacyRedirect, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/primary-care-provider",
										element: /* @__PURE__ */ jsx(PCP, {})
									}),
									" ",
									/* @__PURE__ */ jsx(Route, {
										path: "/what-is-telemedicine",
										element: /* @__PURE__ */ jsx(Telemedicine, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/telemedicine-services",
										element: /* @__PURE__ */ jsx(TelemedicineServices, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/how-does-a-telemedicine-appointment-work",
										element: /* @__PURE__ */ jsx(HowTelemedicineAppointmentWork, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/online-doctor-consultation",
										element: /* @__PURE__ */ jsx(OnlineDoctorConsultation, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/top-telemedicine-platforms-providers",
										element: /* @__PURE__ */ jsx(TopTelemedicinePlatforms, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/is-telemedicine-safe",
										element: /* @__PURE__ */ jsx(TelemedicineSafe, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/telemedicine-vs-in-person-doctor-visits",
										element: /* @__PURE__ */ jsx(TelemedicineInPerson, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/telemedicine-cost-usa",
										element: /* @__PURE__ */ jsx(TelemedicineCost, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/are-online-doctors-real-doctors",
										element: /* @__PURE__ */ jsx(OnlineDoctorRealDoctor, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/future-of-telemedicine",
										element: /* @__PURE__ */ jsx(FutureofTelemedicine, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/migraine-vs-headache-symptoms-causes-differences-and-treatment-options",
										element: /* @__PURE__ */ jsx(MigraineVsHeadache, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/telehealth-for-hypertension",
										element: /* @__PURE__ */ jsx(TelehealthforHypertension, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/about-us",
										element: /* @__PURE__ */ jsx(AboutPage, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/career",
										element: /* @__PURE__ */ jsx(DoctorCareers, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/support-center",
										element: /* @__PURE__ */ jsx(FAQ, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/chronic-care-management",
										element: /* @__PURE__ */ jsx(ChronicCareManagement, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/general-consultation",
										element: /* @__PURE__ */ jsx(GeneralConsultation, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/online-prescription-refills",
										element: /* @__PURE__ */ jsx(OnlinePrescriptionRefills, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/service-sexual-health",
										element: /* @__PURE__ */ jsx(SexualHealth, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/weight-loss-programs",
										element: /* @__PURE__ */ jsx(WeightLossPrograms, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/online-second-medical-opinion",
										element: /* @__PURE__ */ jsx(SecondOpinion, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/doctors-note-sick-notes",
										element: /* @__PURE__ */ jsx(DoctorNoteSickNote, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/sexual-health/sexual-health-and-wellness",
										element: /* @__PURE__ */ jsx(SexualHealthSpeciality, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/fit-to-fly-certificate",
										element: /* @__PURE__ */ jsx(FittoFly, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/lab-requisitions",
										element: /* @__PURE__ */ jsx(LABREQUISITIONS, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/eye-ear-bone/ear-nose-throat/vertigo",
										element: /* @__PURE__ */ jsx(Vertigo, { categoryId: "eeb" })
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/category-consultant",
										element: /* @__PURE__ */ jsx(CategoryConsultant, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/service-consultant",
										element: /* @__PURE__ */ jsx(CategoryConsultant, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/refund-cancellation-policy",
										element: /* @__PURE__ */ jsx(Refundcancellationpolicy, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/provider-terms-of-service",
										element: /* @__PURE__ */ jsx(ProviderTermsOfService1, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/privacy-policy",
										element: /* @__PURE__ */ jsx(PrivacyPolicy1, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/terms-of-service",
										element: /* @__PURE__ */ jsx(TermsOfService1, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/hipaa-notice-of-privacy-practices",
										element: /* @__PURE__ */ jsx(HippaNoticeOfPrivacyPractices1, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/california-privacy-rights-notice",
										element: /* @__PURE__ */ jsx(CaliforniaPrivacyRightsNotice1, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/cookie-policy",
										element: /* @__PURE__ */ jsx(CookiePolicy1, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/accessibility-statement",
										element: /* @__PURE__ */ jsx(AccessibilityStatement1, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/telehealth-informed-consent",
										element: /* @__PURE__ */ jsx(TelehealthInformedConsent1, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/account-deletion-policy",
										element: /* @__PURE__ */ jsx(DeleteAccount, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "/appointment-booking/category-confirm",
										element: /* @__PURE__ */ jsx(CategoryAppointmentConfirm, {})
									}),
									REDIRECTS.map(({ from, to }) => /* @__PURE__ */ jsx(Route, {
										path: from,
										element: /* @__PURE__ */ jsx(Navigate, {
											to,
											replace: true
										})
									}, from)),
									/* @__PURE__ */ jsx(Route, {
										path: "/:slug",
										element: /* @__PURE__ */ jsx(BlogPost, {})
									}),
									/* @__PURE__ */ jsx(Route, {
										path: "*",
										element: /* @__PURE__ */ jsx(NotFound, {})
									})
								] })
							})
						})
					}),
					!hideLayout && /* @__PURE__ */ jsx(PageReview, {}),
					!hideLayout && /* @__PURE__ */ jsx(RelatedLinks, {}),
					!hideLayout && /* @__PURE__ */ jsx(Footer, {})
				]
			})
		]
	});
}
//#endregion
//#region src/seo/prerenderContext.js
var PrerenderDataContext = createContext(null);
//#endregion
//#region src/seo/PrerenderDataProvider.jsx
function PrerenderDataProvider({ data, children }) {
	return /* @__PURE__ */ jsx(PrerenderDataContext.Provider, {
		value: data,
		children
	});
}
//#endregion
//#region src/entry-server.jsx
function render(url, data = null) {
	return new Promise((resolve, reject) => {
		const errors = [];
		globalThis.__ssrLazy = /* @__PURE__ */ new Set();
		let html = "";
		const sink = new Writable({
			write(chunk, _encoding, callback) {
				html += chunk.toString();
				callback();
			},
			final(callback) {
				resolve({
					html,
					errors,
					lazyModules: [...globalThis.__ssrLazy]
				});
				callback();
			}
		});
		const timer = setTimeout(() => {
			abort();
			reject(/* @__PURE__ */ new Error(`Timed out rendering ${url}`));
		}, 6e4);
		const { pipe, abort } = renderToPipeableStream(/* @__PURE__ */ jsx(HelmetProvider, { children: /* @__PURE__ */ jsx(PrerenderDataProvider, {
			data,
			children: /* @__PURE__ */ jsx(AppProviders, { children: /* @__PURE__ */ jsx(StaticRouter, {
				location: url,
				children: /* @__PURE__ */ jsx(AppLayout, {})
			}) })
		}) }), {
			onAllReady() {
				clearTimeout(timer);
				pipe(sink);
			},
			onShellError(error) {
				clearTimeout(timer);
				reject(error);
			},
			onError(error) {
				errors.push(error);
			}
		});
	});
}
//#endregion
export { postToTabs as A, resolveCategoryPrice as C, usePricingMeta as D, usePrices as E, useAuth as M, googleEnabled as N, useAdmin as O, priceTextState as S, servicePriceInfo as T, formatPrice as _, ErrorBoundary as a, paymentStepState as b, RelatedLinksBlock as c, breadcrumbItems as d, useConfirm as f, useSiteCurrency as g, useEmployeeAdmin as h, HasMainContext as i, useDoctorAuth as j, onTabMessage as k, articleLinks as l, usePartner as m, apiBaseOf as n, FAQ$1 as o, useToast as p, DEFAULT_AI_NAME as r, render, faqPageScript as s, PrerenderDataContext as t, SEO as u, normalizeCurrency as v, selectionPriceInfo as w, paypalProviderProps as x, paymentStepKey as y };
