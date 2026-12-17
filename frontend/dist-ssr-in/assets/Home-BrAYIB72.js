import { o as FAQ, u as SEO } from "../entry-server.js";
import { t as PreloadImage } from "./PreloadImage-BkFuAJHn.js";
import { Link, useNavigate } from "react-router-dom";
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { motion, useAnimation } from "framer-motion";
import { FiClock, FiFileText, FiSmartphone, FiUserCheck, FiVideo } from "react-icons/fi";
//#endregion
//#region src/assets/gifts/HeroPoster.webp
var HeroPoster_default = "/assets/HeroPoster-BOUB_kIc.webp";
//#endregion
//#region src/components/WordReveal.jsx
var WordReveal = ({ text = "", className, active = false }) => {
	const words = String(text).split(/\s+/).filter(Boolean);
	const controls = useAnimation();
	const container = {
		hidden: {},
		show: { transition: { staggerChildren: .08 } }
	};
	const word = {
		hidden: {
			opacity: .4,
			y: 6,
			color: "#94a3b8"
		},
		show: {
			opacity: 1,
			y: 0,
			color: "#1a1a1a"
		}
	};
	useEffect(() => {
		if (active) controls.start("show");
		else controls.set("hidden");
	}, [active, controls]);
	return /* @__PURE__ */ jsx(motion.div, {
		className,
		variants: container,
		initial: "hidden",
		animate: controls,
		style: {
			display: "block",
			lineHeight: "1.6"
		},
		children: words.map((w, i) => /* @__PURE__ */ jsx(motion.span, {
			variants: word,
			style: {
				display: "inline-block",
				whiteSpace: "nowrap",
				marginRight: "0.3em"
			},
			children: w
		}, i))
	});
};
//#endregion
//#region src/components/StepProgress.jsx
var RADIUS = 18;
var CIRCUMFERENCE$1 = 2 * Math.PI * RADIUS;
var DEFAULT_STEPS = [
	{
		label: "Create Account",
		icon: /* @__PURE__ */ jsx(FiSmartphone, {})
	},
	{
		label: "Choose Service",
		icon: /* @__PURE__ */ jsx(FiUserCheck, {})
	},
	{
		label: "Book Appointment",
		icon: /* @__PURE__ */ jsx(FiClock, {})
	},
	{
		label: "Consult",
		icon: /* @__PURE__ */ jsx(FiVideo, {})
	},
	{
		label: "Complete Care",
		icon: /* @__PURE__ */ jsx(FiFileText, {})
	}
];
/**
* Presentational / fully controlled component.
*
* home.jsx owns the single source-of-truth timer + `current` step index.
* This component only:
*   - renders the dots/rings for the given `current` step
*   - exposes `registerRing(el, i)` so the parent can drive each ring's
*     stroke-dashoffset directly on every animation frame (no re-renders needed)
*   - calls `onStepClick(i)` so the parent can jump both the ring AND the
*     scene card together, then resume autoplay from there
*   - calls `onHoverChange(bool)` so the parent can pause/resume its timer
*/
function StepProgress({ steps = DEFAULT_STEPS, current = 0, onStepClick, onHoverChange, registerRing }) {
	const setCircleRef = (el, i) => {
		if (el) el.style.transition = "stroke-dashoffset 120ms linear";
		registerRing?.(el, i);
	};
	return /* @__PURE__ */ jsx("div", {
		className: "step-progress",
		onMouseEnter: () => onHoverChange?.(true),
		onMouseLeave: () => onHoverChange?.(false),
		children: steps.map((s, i) => {
			const isActive = i === current;
			return /* @__PURE__ */ jsxs("button", {
				type: "button",
				className: `step ${isActive ? "active" : ""} ${i < current ? "completed" : ""}`,
				onClick: () => onStepClick?.(i),
				"aria-current": isActive,
				children: [/* @__PURE__ */ jsxs("div", {
					className: "ring",
					children: [/* @__PURE__ */ jsxs("svg", {
						className: "progress-ring",
						width: "44",
						height: "44",
						viewBox: "0 0 44 44",
						children: [/* @__PURE__ */ jsx("circle", {
							className: "ring-bg",
							cx: "22",
							cy: "22",
							r: RADIUS,
							fill: "none"
						}), /* @__PURE__ */ jsx("circle", {
							className: "ring-fill",
							cx: "22",
							cy: "22",
							r: RADIUS,
							fill: "none",
							strokeDasharray: CIRCUMFERENCE$1,
							strokeDashoffset: CIRCUMFERENCE$1,
							ref: (el) => setCircleRef(el, i)
						})]
					}), /* @__PURE__ */ jsx("div", {
						className: "ring-icon",
						children: s.icon
					})]
				}), /* @__PURE__ */ jsx("div", {
					className: "step-label",
					children: s.label
				})]
			}, s.label);
		})
	});
}
//#endregion
//#region src/api/searchApi.js
var searchClient = axios.create({
	baseURL: "",
	withCredentials: false,
	timeout: 8e3,
	adapter: "fetch",
	fetchOptions: { credentials: "omit" }
});
var SEARCH_GROUPS = [
	"categories",
	"specialties",
	"conditions",
	"services",
	"doctors",
	"blogs"
];
var emptyResponse = (mode) => ({
	success: true,
	query: { normalized: "" },
	results: Object.fromEntries(SEARCH_GROUPS.map((group) => [group, []])),
	meta: {
		total: 0,
		mode
	}
});
function failureKind(err) {
	const status = err?.response?.status;
	if (status === 429) return "rate_limited";
	if (status >= 500) return "unavailable";
	if (err?.code === "ECONNABORTED" || err?.code === "ETIMEDOUT" || err?.name === "TimeoutError") return "timeout";
	return "network";
}
/**
* What the dropdown says when it has nothing to list.
*  - none:     a finished search with no relevant match
*  - broad:    an as-you-type search with no quick match (Enter searches more broadly)
*  - degraded: a finished search that found nothing while smart matching was unavailable
*  - error:    the request failed (reason: rate_limited | timeout | unavailable | network)
*/
function describeEmptyState({ kind, reason } = {}, query = "") {
	const quoted = `"${query}"`;
	if (kind === "error") {
		if (reason === "rate_limited") return {
			title: "Too many searches right now",
			subtitle: "Please wait a moment and try again.",
			hint: false
		};
		if (reason === "timeout") return {
			title: "The search took too long",
			subtitle: "Please try again.",
			hint: false
		};
		return {
			title: "Search is temporarily unavailable",
			subtitle: "Please check your connection and try again.",
			hint: false
		};
	}
	if (kind === "degraded") return {
		title: `We couldn't fully search for ${quoted}`,
		subtitle: "Smart matching is unavailable right now. Try a simpler term, such as a condition name.",
		hint: true
	};
	if (kind === "broad") return {
		title: `No quick match for ${quoted}`,
		subtitle: "Press Enter to search more broadly.",
		hint: true
	};
	return {
		title: `No treatments found for ${quoted}`,
		subtitle: "Try searching by symptom, condition, or specialty",
		hint: true
	};
}
var cleanQuery = (query) => String(query ?? "").replace(/\s+/g, " ").trim();
var UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
/**
* A lowercase UUID v4, or null when the browser has no secure random source
* (analytics is then simply skipped for that interaction).
*/
function newInteractionId() {
	try {
		const c = globalThis.crypto;
		if (c && typeof c.randomUUID === "function") return c.randomUUID();
		if (c && typeof c.getRandomValues === "function") {
			const b = c.getRandomValues(new Uint8Array(16));
			b[6] = b[6] & 15 | 64;
			b[8] = b[8] & 63 | 128;
			const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
			return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
		}
	} catch {}
	return null;
}
var validInteractionId = (id) => typeof id === "string" && UUID_V4.test(id);
var SETTLE_REASONS = ["idle", "select"];
/**
* Runs a backend search.
* @param {string} query - raw user input
* @param {{ mode?: "instant" | "full", types?: string[], signal?: AbortSignal, interactionId?: string, client?: object }} [options]
*   interactionId is sent only with "full" requests (instant requests carry no
*   analytics data); `client` is for tests.
* @returns {Promise<object>} the /api/search response body
*/
async function searchHealthcare(query, { mode = "instant", types, signal, interactionId, client = searchClient } = {}) {
	const q = cleanQuery(query);
	if (q.length < 2) return emptyResponse(mode);
	const body = {
		q: q.slice(0, 100),
		mode
	};
	if (Array.isArray(types) && types.length) body.types = types;
	if (mode === "full" && validInteractionId(interactionId)) body.interactionId = interactionId;
	return (await client.post("/api/search", body, { signal })).data;
}
/**
* Tells the backend a search "settled" without Enter (POST /api/search/settle).
* Body is exactly { interactionId, q, reason }; the server recomputes
* everything else. Fire-and-forget: it never throws or rejects, logs nothing,
* and resolves to one of "sent" (204), "rate_limited" (429), "failed"
* (400 / network / timeout / anything else) or "skipped" (invalid input, no
* request made). It is never retried.
*/
async function settleSearch({ interactionId, q, reason } = {}, { client = searchClient } = {}) {
	const text = cleanQuery(q).slice(0, 100);
	if (!validInteractionId(interactionId) || !SETTLE_REASONS.includes(reason) || text.length < 2) return "skipped";
	try {
		await client.post("/api/search/settle", {
			interactionId,
			q: text,
			reason
		}, {
			timeout: 5e3,
			fetchOptions: {
				credentials: "omit",
				keepalive: true
			}
		});
		return "sent";
	} catch (err) {
		return err?.response?.status === 429 ? "rate_limited" : "failed";
	}
}
var safePath = (value) => typeof value === "string" && value.startsWith("/") && !value.startsWith("//") && !/\s/.test(value) ? value : null;
/**
* Flattens a response into dropdown suggestions shaped like the legacy
* searchIndex items ({ id, type, title, route }), keeping the backend's
* group order and ranking. `route` always comes from the backend; items
* without a safe same-site path are dropped.
*/
function toSuggestions(response) {
	const results = response?.results || {};
	const suggestions = SEARCH_GROUPS.flatMap((group) => (results[group] || []).map((item) => ({
		rank: Number.isFinite(item.rank) ? item.rank : null,
		recognized: item.recognized !== false,
		id: `${item.type}:${item.id}`,
		type: item.type,
		title: item.title,
		description: item.description || "",
		route: safePath(item.navigation?.path),
		specialty: item.metadata?.specialtyName,
		category: item.metadata?.categoryName
	}))).filter((item) => item.title && item.route);
	return suggestions.every((item) => item.rank !== null) ? [...suggestions].sort((a, b) => a.rank - b.rank) : suggestions;
}
var INSTANT_CACHE_MAX = 30;
var INSTANT_CACHE_TTL_MS = 60 * 1e3;
var SEARCH_IDLE_SETTLE_MS = 1500;
var SEARCH_EPISODE_INACTIVITY_MS = 1800 * 1e3;
var SETTLE_BACKOFF_MS = 60 * 1e3;
/**
* One search box = one session.
*
* - run() aborts the previous request and resolves to `null` when it has been
*   superseded (by a newer run() or cancel()), so an older response can never
*   overwrite newer results.
* - Failures (400, 429, 503, network, timeout) resolve to an empty response
*   with success:false instead of throwing, so the page never crashes.
* - Recent "instant" responses are reused for a minute (e.g. when the user
*   deletes characters), which keeps request volume under the rate limit.
*
* Search analytics (all in memory, all best-effort, none of it visible):
* the session tracks one interaction "episode" and tells the backend when a
* search settles. Instant requests carry no analytics data.
*
* - The id is created lazily on the first query of an episode and reused for
*   every request of that episode (including a repeated Enter on the same text).
* - It rotates (a new id on the next query) when: the box is cleared or the
*   query gets too short (reset()); the user types a new query after a full
*   submission; the query changes to something that neither extends nor
*   shortens the previous one; a suggestion is selected (select()); or 30
*   minutes pass without input.
* - Idle settle: 1500 ms after instant results for a query of 3+ characters
*   are shown, if nothing else happened, a "settle" with reason "idle" is sent
*   (once per distinct query). Any new input, submit, selection, reset or
*   unmount cancels the timer; a timer that fires for an outdated query sends
*   nothing.
* - select(): the user picked a shown suggestion (click, or Enter on a
*   highlighted one). Sends reason "select" for the query that produced the
*   shown suggestions, then ends the episode.
* - Full submissions send the id inside the normal /api/search request.
* - Settle failures (400, 429, network, timeout) are swallowed; after a 429
*   settle calls pause for a minute. Nothing is retried.
*/
function createSearchSession({ search = searchHealthcare, now = () => Date.now(), settle = settleSearch, newId = newInteractionId, setTimer = (fn, ms) => setTimeout(fn, ms), clearTimer = (handle) => clearTimeout(handle) } = {}) {
	let latestId = 0;
	let controller = null;
	const cache = /* @__PURE__ */ new Map();
	let episode = null;
	let idleTimer = null;
	let settleBlockedUntil = 0;
	const normalize = (query) => cleanQuery(query).toLowerCase();
	function stopIdle() {
		if (idleTimer !== null) clearTimer(idleTimer);
		idleTimer = null;
	}
	function endEpisode() {
		stopIdle();
		episode = null;
	}
	function touch(q) {
		const at = now();
		if (episode) {
			const related = q.startsWith(episode.lastQuery) || episode.lastQuery.startsWith(q);
			const expired = at - episode.lastInputAt >= SEARCH_EPISODE_INACTIVITY_MS;
			const newQueryAfterSubmit = episode.submittedQuery !== null && q !== episode.submittedQuery;
			if (expired || newQueryAfterSubmit || !related) episode = null;
		}
		if (!episode) {
			const id = newId();
			episode = {
				id: validInteractionId(id) ? id : null,
				lastQuery: q,
				lastInputAt: at,
				submittedQuery: null,
				shownQuery: null,
				settledQuery: null
			};
		} else {
			episode.lastQuery = q;
			episode.lastInputAt = at;
		}
		return episode;
	}
	function sendSettle(interactionId, q, reason) {
		if (now() < settleBlockedUntil) return;
		try {
			Promise.resolve(settle({
				interactionId,
				q,
				reason
			})).then((result) => {
				if (result === "rate_limited") settleBlockedUntil = now() + SETTLE_BACKOFF_MS;
			}, () => {});
		} catch {}
	}
	function scheduleIdleSettle(ep, q, runId) {
		stopIdle();
		if (!ep.id || q.length < 3 || ep.settledQuery === q) return;
		idleTimer = setTimer(() => {
			idleTimer = null;
			if (episode !== ep || runId !== latestId || ep.lastQuery !== q || ep.submittedQuery !== null) return;
			ep.settledQuery = q;
			sendSettle(ep.id, q, "idle");
		}, SEARCH_IDLE_SETTLE_MS);
	}
	function cancel() {
		latestId += 1;
		if (controller) controller.abort();
		controller = null;
	}
	function reset() {
		cancel();
		endEpisode();
	}
	function select() {
		try {
			const ep = episode;
			if (ep && ep.id && ep.shownQuery && ep.submittedQuery === null) sendSettle(ep.id, ep.shownQuery, "select");
		} catch {}
		endEpisode();
	}
	async function run(query, { mode = "instant", types, automatic = false } = {}) {
		cancel();
		stopIdle();
		const id = latestId;
		const q = normalize(query);
		let ep = null;
		if (q.length >= 2 && !automatic) try {
			ep = touch(q);
			if (mode === "full") ep.submittedQuery = q;
		} catch {
			ep = null;
		}
		const key = `${mode}|${(types || []).join(",")}|${q}`;
		const cached = mode === "instant" ? cache.get(key) : null;
		if (cached && cached.expiresAt > now()) {
			if (ep && cached.response?.success !== false) {
				ep.shownQuery = q;
				scheduleIdleSettle(ep, q, id);
			}
			return cached.response;
		}
		const current = new AbortController();
		controller = current;
		try {
			const response = await search(query, {
				mode,
				types,
				signal: current.signal,
				...mode === "full" && ep && ep.id ? { interactionId: ep.id } : {}
			});
			if (id !== latestId) return null;
			if (mode === "instant") {
				if (cache.size >= INSTANT_CACHE_MAX) cache.delete(cache.keys().next().value);
				cache.set(key, {
					response,
					expiresAt: now() + INSTANT_CACHE_TTL_MS
				});
				if (ep && response?.success !== false) {
					ep.shownQuery = q;
					scheduleIdleSettle(ep, q, id);
				}
			}
			return response;
		} catch (err) {
			if (id !== latestId || current.signal.aborted) return null;
			return {
				...emptyResponse(mode),
				success: false,
				error: failureKind(err)
			};
		} finally {
			if (controller === current) controller = null;
		}
	}
	return {
		run,
		cancel,
		reset,
		select
	};
}
//#endregion
//#region src/api/searchSubmit.js
var normalizeName = (value) => String(value ?? "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/['‘’]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
function isExactTopMatch(query, suggestions) {
	const wanted = normalizeName(query);
	if (!wanted) return false;
	const exact = suggestions.filter((item) => normalizeName(item.title) === wanted);
	return exact.length === 1 && exact[0] === suggestions[0];
}
var inFlight = /* @__PURE__ */ new WeakMap();
/**
* Decides what the hero search does with a submitted ("full" mode) query.
*
* - "superseded": a newer search replaced this one, or the same query is
*                 already being submitted; do nothing.
* - "error":      the request failed (reason says how); not the same as no match.
* - "empty":      no valid results; `degraded` is true when smart matching was
*                 unavailable, so "nothing found" is not the whole story.
* - "navigate":   open the first result: either it is the only result and the query
*                 names it (not a partial hit such as a prefix), or the query is
*                 exactly the name of the top result (and of no other).
* - "show":       otherwise (broad queries, aliases, several non-exact matches)
*                 display the results in backend rank order and let the user
*                 choose, so AI-ranked results stay visible.
*/
async function runSubmitSearch(session, query, { automatic = false } = {}) {
	const key = normalizeName(query);
	if (!automatic && key && inFlight.get(session) === key) return {
		action: "superseded",
		suggestions: []
	};
	if (!automatic) inFlight.set(session, key);
	try {
		const response = await session.run(query, {
			mode: "full",
			...automatic ? { automatic: true } : {}
		});
		if (!response) return {
			action: "superseded",
			suggestions: []
		};
		if (response.success === false) return {
			action: "error",
			reason: response.error || "network",
			suggestions: []
		};
		const suggestions = toSuggestions(response);
		if (suggestions.length === 0) return {
			action: "empty",
			degraded: response.meta?.ai?.fallback === true,
			suggestions
		};
		if (suggestions.length === 1 && suggestions[0].recognized || isExactTopMatch(query, suggestions)) return {
			action: "navigate",
			suggestions
		};
		return {
			action: "show",
			suggestions
		};
	} finally {
		if (!automatic && inFlight.get(session) === key) inFlight.delete(session);
	}
}
/**
* What an explicit Search (the button or Enter) does right now.
*
* - "open":   a result is highlighted and is actually on screen for the current
*             query, so open it (no new search).
* - "submit": otherwise run a full search for what was typed. This includes
*             results still loading, an empty list and a stale index.
*/
function chooseExplicitAction({ isSearching, suggestions, activeIndex }) {
	if (!isSearching && suggestions.length > 0 && activeIndex >= 0 && activeIndex < suggestions.length) return {
		action: "open",
		item: suggestions[activeIndex]
	};
	return { action: "submit" };
}
//#endregion
//#region src/api/searchAuto.js
var AUTO_FULL_DELAY_MS = 1200;
var DONE_TTL_MS = 60 * 1e3;
var DONE_MAX = 20;
var NAME_FIELDS = new Set(["name", "title"]);
var ALIAS_STRONG_MAX_WORDS = 2;
var queryKey = (query) => String(query ?? "").replace(/\s+/g, " ").trim().toLowerCase();
function topResult(response) {
	const results = response?.results || {};
	const items = SEARCH_GROUPS.flatMap((group) => results[group] || []);
	const ranked = items.filter((item) => Number.isFinite(item.rank));
	return ranked.length ? ranked.reduce((best, item) => item.rank < best.rank ? item : best) : items[0] || null;
}
/**
* True when the instant response already answers the query: its top result
* matched on its own name/title (exact, prefix, or named in the query), or on
* an alias for a short alias-like query. No results, or anything else
* (alias for a long sentence, description, ...), is "weak".
*/
function isStrongInstantResult(response, query) {
	const top = topResult(response);
	if (!top) return false;
	if (NAME_FIELDS.has(top.matchedOn)) return true;
	return top.matchedOn === "alias" && queryKey(query).split(" ").length <= ALIAS_STRONG_MAX_WORDS;
}
/**
* One instance per search box, wrapping its searchSession.
*
* - consider(query, instantResponse, onResults): after the instant results are
*   shown, schedules at most one full search if they are weak.
* - join(query): for a manual submit. Returns the outcome promise of an
*   in-flight/finished automatic search for the same query (no duplicate
*   request), or null after dropping any other pending automatic work.
* - cancel(): drops the timer and supersedes an in-flight automatic search.
*/
function createAutoFullSearch({ session, delayMs = AUTO_FULL_DELAY_MS, setTimer = setTimeout, clearTimer = clearTimeout, now = () => Date.now(), run = runSubmitSearch } = {}) {
	let token = 0;
	let timer = null;
	let pendingKey = null;
	let inflight = null;
	const done = /* @__PURE__ */ new Map();
	const fresh = (key) => {
		const entry = done.get(key);
		return entry && entry.expiresAt > now() ? entry.outcome : null;
	};
	function cancel() {
		if (timer !== null) clearTimer(timer);
		timer = null;
		pendingKey = null;
		token += 1;
		if (inflight) session.cancel();
		inflight = null;
	}
	function remember(key, outcome) {
		if (outcome.action !== "show" && outcome.action !== "navigate") return;
		if (done.size >= DONE_MAX) done.delete(done.keys().next().value);
		done.set(key, {
			outcome,
			expiresAt: now() + DONE_TTL_MS
		});
	}
	function consider(query, instantResponse, onResults) {
		const key = queryKey(query);
		if (key.length < 4 || !instantResponse || instantResponse.success === false) return;
		if (isStrongInstantResult(instantResponse, query)) return;
		const cached = fresh(key);
		if (cached) return onResults(cached.suggestions);
		if (pendingKey === key) return;
		cancel();
		pendingKey = key;
		const mine = token;
		timer = setTimer(async () => {
			timer = null;
			const promise = run(session, query, { automatic: true });
			inflight = {
				key,
				promise
			};
			const outcome = await promise;
			if (inflight?.promise === promise) inflight = null;
			if (mine !== token) return;
			pendingKey = null;
			remember(key, outcome);
			if (outcome.action === "show" || outcome.action === "navigate") onResults(outcome.suggestions);
		}, delayMs);
	}
	function join(query) {
		const key = queryKey(query);
		const cached = fresh(key);
		if (cached) return Promise.resolve(cached);
		if (inflight?.key === key) return inflight.promise;
		cancel();
		return null;
	}
	return {
		consider,
		join,
		cancel
	};
}
//#endregion
//#region src/components/LazySection.jsx
function LazySection({ children, rootMargin = "200px" }) {
	const ref = useRef(null);
	const [visible, setVisible] = useState(false);
	useEffect(() => {
		const observer = new IntersectionObserver(([entry]) => {
			if (entry.isIntersecting) {
				setVisible(true);
				observer.disconnect();
			}
		}, { rootMargin });
		if (ref.current) observer.observe(ref.current);
		return () => observer.disconnect();
	}, [rootMargin]);
	return /* @__PURE__ */ jsx("div", {
		ref,
		children: visible ? children : null
	});
}
//#endregion
//#region src/pages/Home.jsx
var Sa = lazy(() => import("./Sa-DbLECWo5.js").then((m) => {
	var _globalThis;
	((_globalThis = globalThis).__ssrLazy || (_globalThis.__ssrLazy = /* @__PURE__ */ new Set())).add("src/components/Sa");
	return m;
}));
var EverydayCareSection = lazy(() => import("./EverydayCareSection-DTT2FQkn.js").then((m) => {
	var _globalThis2;
	((_globalThis2 = globalThis).__ssrLazy || (_globalThis2.__ssrLazy = /* @__PURE__ */ new Set())).add("src/components/EverydayCareSection");
	return m;
}));
var Aa = lazy(() => import("./Aa-BmGuFEvd.js").then((m) => {
	var _globalThis3;
	((_globalThis3 = globalThis).__ssrLazy || (_globalThis3.__ssrLazy = /* @__PURE__ */ new Set())).add("src/components/Aa");
	return m;
}));
var LogoMarquee = lazy(() => import("./LogoMarquee-CGKRrQrP.js").then((m) => {
	var _globalThis4;
	((_globalThis4 = globalThis).__ssrLazy || (_globalThis4.__ssrLazy = /* @__PURE__ */ new Set())).add("src/components/LogoMarquee");
	return m;
}));
var PCP = lazy(() => import("./PCPSection-DyLUFO-3.js").then((m) => {
	var _globalThis5;
	((_globalThis5 = globalThis).__ssrLazy || (_globalThis5.__ssrLazy = /* @__PURE__ */ new Set())).add("src/components/PCPSection");
	return m;
}));
var Why = lazy(() => import("./WhySection-BaUhHkwy.js").then((m) => {
	var _globalThis6;
	((_globalThis6 = globalThis).__ssrLazy || (_globalThis6.__ssrLazy = /* @__PURE__ */ new Set())).add("src/components/WhySection");
	return m;
}));
var SCENES = [
	{
		step: 1,
		badge: "Create Account",
		title: " Create your account",
		desc: "Sign up in under two minutes. Registration is quick, secure, and hassle-free..",
		metricValue: "< 2 Min",
		metricLabel: "Sign-up time",
		metricIcon: /* @__PURE__ */ jsx("svg", {
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "#fff",
			strokeWidth: "2",
			children: /* @__PURE__ */ jsx("polygon", { points: "13 2 3 14 12 14 11 22 21 10 12 10 13 2" })
		})
	},
	{
		step: 2,
		badge: "Choose Service",
		title: "Choose the care you need",
		desc: "Browse 10+ categories, 30+ specialties, and 150+ conditions to find the right care fast.",
		metricValue: "10+ Categories · 30+ Specialties · 150+ Conditions",
		metricIcon: /* @__PURE__ */ jsxs("svg", {
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "#fff",
			strokeWidth: "2",
			children: [/* @__PURE__ */ jsx("path", { d: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" }), /* @__PURE__ */ jsx("circle", {
				cx: "9",
				cy: "7",
				r: "4"
			})]
		})
	},
	{
		step: 3,
		badge: "Book Appointment",
		title: "Book your appointment",
		desc: "We'll match you with a licensed doctor and schedule a time that works for you. No waiting rooms. No phone tag.",
		metricValue: " 24/7",
		metricLabel: "Booking availability",
		metricIcon: /* @__PURE__ */ jsxs("svg", {
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "#fff",
			strokeWidth: "2",
			children: [/* @__PURE__ */ jsx("circle", {
				cx: "12",
				cy: "12",
				r: "10"
			}), /* @__PURE__ */ jsx("polyline", { points: "12 6 12 12 16 14" })]
		})
	},
	{
		step: 4,
		badge: "Consult",
		title: "Consult with your doctor",
		desc: "Meet securely by video, discuss your symptoms, receive a diagnosis, and get a personalized treatment plan.",
		metricValue: "",
		metricLabel: "Secure connection",
		metricIcon: /* @__PURE__ */ jsx("svg", {
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "#fff",
			strokeWidth: "2",
			children: /* @__PURE__ */ jsx("path", { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" })
		})
	},
	{
		step: 5,
		badge: "Complete Care",
		title: "Complete Care: Your care, all in one place",
		desc: "Access your consultation summary, personalized care plan, and follow-up guidance anytime through your secure patient dashboard.",
		metricValue: "Anytime",
		metricLabel: "Access Your Care",
		metricIcon: /* @__PURE__ */ jsx("svg", {
			viewBox: "0 0 24 24",
			fill: "none",
			stroke: "#fff",
			strokeWidth: "2",
			children: /* @__PURE__ */ jsx("polyline", { points: "20 6 9 17 4 12" })
		})
	}
];
var STEP_ICONS = [
	/* @__PURE__ */ jsx(FiSmartphone, {}, "smartphone"),
	/* @__PURE__ */ jsx(FiUserCheck, {}, "usercheck"),
	/* @__PURE__ */ jsx(FiClock, {}, "clock"),
	/* @__PURE__ */ jsx(FiVideo, {}, "video"),
	/* @__PURE__ */ jsx(FiFileText, {}, "filetext")
];
var DOT_LABELS = [
	" Create Account",
	"Choose Service",
	"Book Appointment",
	"Consult",
	"Complete Care"
];
var TOTAL_STEPS = 5;
var STEP_DURATION = 4e3;
var CIRCUMFERENCE = 2 * Math.PI * 10;
var STEP_CIRCUMFERENCE = 2 * Math.PI * 18;
var HOME_FAQS = [
	{
		title: "General Telemedicine",
		items: [
			{
				question: "What is telemedicine and how does it work?",
				answer: "Telemedicine allows you to consult with a licensed healthcare provider online through a secure digital platform. You can discuss symptoms, receive medical advice, get treatment recommendations, and obtain prescriptions when medically appropriate without visiting a clinic."
			},
			{
				question: "How quickly can I see an online doctor?",
				answer: "Virtual doctor appointments are designed to provide convenient access to healthcare, often allowing patients to connect with a licensed provider quickly for non-emergency medical concerns."
			},
			{
				question: "Are online doctors real licensed healthcare providers?",
				answer: "Yes. Online doctors and healthcare providers are licensed professionals who can evaluate symptoms, review medical history, provide treatment guidance, and recommend appropriate next steps based on your health needs."
			},
			{
				question: "What conditions can be treated through telemedicine services?",
				answer: "Telemedicine services can help with many common healthcare needs including cold and flu symptoms, infections, allergies, skin concerns, digestive issues, mental health support, prescription refills, chronic care management, and general wellness consultations."
			}
		]
	},
	{
		title: "Prescriptions & Care",
		items: [
			{
				question: "Can I get a prescription through an online doctor appointment?",
				answer: "Yes. A licensed provider can evaluate your condition during a virtual consultation and prescribe medications when medically appropriate and allowed under applicable healthcare regulations."
			},
			{
				question: "Can I get same-day online medical care?",
				answer: "Many non-emergency health concerns can be addressed through same-day telehealth appointments, allowing patients to receive timely medical support without long waiting periods."
			},
			{
				question: "Is a virtual doctor visit as effective as an in-person visit?",
				answer: "For many routine and non-emergency conditions, virtual healthcare can be an effective and convenient way to receive diagnosis guidance, treatment recommendations, and follow-up care. Some medical concerns may still require in-person examinations or testing."
			},
			{
				question: "What should I prepare before my online doctor appointment?",
				answer: "Before your virtual visit, prepare details about your symptoms, current medications, allergies, medical history, and any questions you would like to discuss with your healthcare provider."
			}
		]
	},
	{
		title: "Security & Insurance",
		items: [
			{
				question: "Is Humancare Connect HIPAA compliant and secure?",
				answer: "Yes. Humancare Connect follows strict HIPAA privacy and security standards designed to protect your personal health information. Your online consultations, medical records, and communications are handled through a secure telemedicine platform."
			},
			{
				question: "Can I use telemedicine without health insurance?",
				answer: "Yes. Telemedicine can provide flexible healthcare options for patients with or without insurance, making it easier to access medical guidance and treatment when needed."
			},
			{
				question: "How much does an online doctor appointment cost?",
				answer: "The cost of an online doctor consultation depends on the type of service and healthcare needs. Humancare Connect offers transparent pricing with convenient access to affordable virtual healthcare services."
			},
			{
				question: "Why choose Humancare Connect for virtual healthcare?",
				answer: "Humancare Connect provides access to licensed healthcare providers, secure online consultations, prescription support when appropriate, mental health services, chronic care management, and personalized treatment guidance from the comfort of home."
			}
		]
	},
	{
		title: "Mental Health & Refills",
		items: [
			{
				question: "Can telemedicine help with mental health concerns?",
				answer: "Yes. Telehealth services provide convenient access to mental health support for concerns such as anxiety, stress, depression, burnout, and emotional wellness."
			},
			{
				question: "Can I get prescription refills online?",
				answer: "Yes. Licensed providers can review your medical history and current treatment needs to determine whether a prescription refill is appropriate."
			},
			{
				question: "What if I do not have a primary care doctor?",
				answer: "You can still receive virtual healthcare services even if you do not have a primary care physician. Online providers can help with everyday health concerns, treatment guidance, and ongoing healthcare support."
			},
			{
				question: "Can telemedicine help manage chronic health conditions?",
				answer: "Yes. Telemedicine can support ongoing management of chronic conditions such as diabetes, high blood pressure, asthma, thyroid disorders, and high cholesterol through regular virtual follow-ups and personalized care."
			}
		]
	}
];
function HomePage() {
	const navigate = useNavigate();
	const [searchQuery, setSearchQuery] = useState("");
	const [filteredSuggestions, setFilteredSuggestions] = useState([]);
	const [showSuggestions, setShowSuggestions] = useState(false);
	const [activeIndex, setActiveIndex] = useState(-1);
	const searchRef = useRef(null);
	const [emptyState, setEmptyState] = useState(null);
	const noResults = emptyState !== null;
	const emptyCopy = describeEmptyState(emptyState ?? {}, searchQuery);
	const [isSearching, setIsSearching] = useState(false);
	const [searchSession] = useState(createSearchSession);
	const [autoFull] = useState(() => createAutoFullSearch({ session: searchSession }));
	const searchDebounceRef = useRef(null);
	const itemRefs = useRef([]);
	const suggestionsRef = useRef(null);
	useEffect(() => {
		const box = suggestionsRef.current;
		const item = itemRefs.current[activeIndex];
		if (activeIndex < 0 || !box || !item) return;
		const top = item.offsetTop;
		const bottom = top + item.offsetHeight;
		if (top < box.scrollTop) box.scrollTop = top;
		else if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight;
	}, [activeIndex]);
	useEffect(() => {
		const box = suggestionsRef.current;
		if (!box || isSearching) return;
		const margin = 12;
		const headerBottom = document.querySelector(".glass-header")?.getBoundingClientRect().bottom ?? 0;
		const wrapperTop = searchRef.current.getBoundingClientRect().top;
		const needed = wrapperTop + box.offsetTop + box.offsetHeight - (window.innerHeight - margin);
		const room = wrapperTop - (headerBottom + margin);
		const delta = Math.min(needed, room);
		if (delta > 1) {
			const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
			window.scrollBy({
				top: delta,
				behavior: reduced ? "auto" : "smooth"
			});
		}
	}, [
		isSearching,
		filteredSuggestions,
		emptyState,
		showSuggestions,
		searchQuery
	]);
	const [shouldLoadVideo, setShouldLoadVideo] = useState(false);
	useEffect(() => {
		let observer;
		let timer;
		const start = () => {
			timer = setTimeout(() => {
				observer = new IntersectionObserver((entries) => {
					if (entries[0].isIntersecting) {
						setShouldLoadVideo(true);
						observer.disconnect();
					}
				}, { rootMargin: "200px" });
				const videoSection = rightRef.current;
				if (videoSection) observer.observe(videoSection);
			}, 1500);
		};
		if (document.readyState === "complete") start();
		else window.addEventListener("load", start, { once: true });
		return () => {
			window.removeEventListener("load", start);
			clearTimeout(timer);
			if (observer) observer.disconnect();
		};
	}, []);
	useEffect(() => {
		const query = searchQuery.trim();
		if (query.length < 2) {
			searchSession.reset();
			autoFull.cancel();
			setFilteredSuggestions([]);
			setEmptyState(null);
			setIsSearching(false);
			setActiveIndex(-1);
			return;
		}
		setIsSearching(true);
		setEmptyState(null);
		setActiveIndex(-1);
		searchDebounceRef.current = setTimeout(async () => {
			const response = await searchSession.run(query, { mode: "instant" });
			if (!response) return;
			const suggestions = toSuggestions(response);
			setFilteredSuggestions(suggestions);
			if (response.success === false) setEmptyState({
				kind: "error",
				reason: response.error
			});
			else if (suggestions.length === 0) setEmptyState({ kind: query.split(/\s+/).length >= 3 ? "broad" : "none" });
			else setEmptyState(null);
			setIsSearching(false);
		}, 250);
		return () => {
			clearTimeout(searchDebounceRef.current);
			autoFull.cancel();
		};
	}, [
		searchQuery,
		searchSession,
		autoFull
	]);
	useEffect(() => () => {
		searchSession.reset();
		autoFull.cancel();
	}, [searchSession, autoFull]);
	useEffect(() => {
		const handleClickOutside = (event) => {
			if (searchRef.current && !searchRef.current.contains(event.target)) setShowSuggestions(false);
		};
		document.addEventListener("mousedown", handleClickOutside);
		return () => document.removeEventListener("mousedown", handleClickOutside);
	}, []);
	const handleSearch = useCallback((selectedItem = null) => {
		const item = selectedItem || filteredSuggestions[0];
		if (!item) return;
		navigate(item.route);
		setSearchQuery("");
		setShowSuggestions(false);
	}, [filteredSuggestions, navigate]);
	const submitSearch = useCallback(async () => {
		const query = searchQuery.trim();
		if (query.length < 2) return;
		clearTimeout(searchDebounceRef.current);
		setShowSuggestions(true);
		setIsSearching(true);
		setEmptyState(null);
		setActiveIndex(-1);
		const { action, suggestions, reason, degraded } = await (autoFull.join(query) ?? runSubmitSearch(searchSession, query));
		if (action === "superseded") return;
		setFilteredSuggestions(suggestions);
		setIsSearching(false);
		if (action === "navigate") handleSearch(suggestions[0]);
		else if (action === "error") setEmptyState({
			kind: "error",
			reason
		});
		else if (action === "empty") setEmptyState({ kind: degraded ? "degraded" : "none" });
		else setActiveIndex(0);
	}, [
		searchQuery,
		searchSession,
		autoFull,
		handleSearch
	]);
	const handleExplicitSubmit = useCallback(() => {
		const choice = chooseExplicitAction({
			isSearching,
			suggestions: filteredSuggestions,
			activeIndex
		});
		if (choice.action === "open") {
			searchSession.select();
			handleSearch(choice.item);
		} else submitSearch();
	}, [
		isSearching,
		filteredSuggestions,
		activeIndex,
		searchSession,
		handleSearch,
		submitSearch
	]);
	const handleKeyDown = useCallback((e) => {
		const hasVisibleResults = !isSearching && filteredSuggestions.length > 0;
		switch (e.key) {
			case "ArrowDown":
				if (!hasVisibleResults) return;
				e.preventDefault();
				setActiveIndex((prev) => prev < filteredSuggestions.length - 1 ? prev + 1 : 0);
				break;
			case "ArrowUp":
				if (!hasVisibleResults) return;
				e.preventDefault();
				setActiveIndex((prev) => prev > 0 ? prev - 1 : filteredSuggestions.length - 1);
				break;
			case "Enter":
				e.preventDefault();
				handleExplicitSubmit();
				break;
			case "Escape":
				setShowSuggestions(false);
				break;
			default: break;
		}
	}, [
		filteredSuggestions,
		isSearching,
		handleExplicitSubmit
	]);
	const testimonials = [
		{
			id: 1,
			quote: "Saw a doctor within 4 minutes of signing up. Had my prescription at the pharmacy an hour later. This completely changed how I think about healthcare.",
			name: "Alex M."
		},
		{
			id: 2,
			quote: "As someone without insurance, the flat, upfront fee was a revelation. Dr. Nair took 45 full minutes with me. I felt truly heard for the first time in years.",
			name: "Jordan S."
		},
		{
			id: 3,
			quote: "My daughter had a fever at 2am. We got a same-night video call with a pediatrician who was calm, thorough, and reassuring. Absolute lifesaver.",
			name: "Rachel P."
		},
		{
			id: 4,
			quote: "Managing my chronic condition used to mean multiple in-office visits a month. Now I check in via video and my health has genuinely improved — costs way down too.",
			name: "David T."
		},
		{
			id: 5,
			quote: "My therapist on Humancare Connect remembers every detail, follows up proactively, and has been a genuine partner in my recovery. Exceptional mental health care.",
			name: "Laura K."
		}
	];
	useEffect(() => {
		const ro = new IntersectionObserver((entries) => {
			entries.forEach((entry) => {
				if (entry.isIntersecting) entry.target.classList.add("in");
			});
		}, { threshold: .12 });
		document.querySelectorAll(".reveal").forEach((el) => ro.observe(el));
		return () => ro.disconnect();
	}, []);
	const [current, setCurrent] = useState(0);
	const timerOffsetRef = useRef(CIRCUMFERENCE);
	const elapsedRef = useRef(0);
	const lastTickRef = useRef(0);
	const rafRef = useRef(null);
	const pausedRef = useRef(false);
	const currentRef = useRef(0);
	const progressFillRef = useRef(null);
	const ringFillRefs = useRef([]);
	useEffect(() => {
		currentRef.current = current;
	}, [current]);
	const updateVisuals = useCallback(() => {
		const currentIdx = currentRef.current;
		const timerOffset = timerOffsetRef.current;
		let progressPct = (currentIdx + (1 - timerOffset / CIRCUMFERENCE)) / TOTAL_STEPS * 100;
		progressPct = Math.min(progressPct, 100);
		if (progressFillRef.current) progressFillRef.current.style.width = `${progressPct}%`;
		ringFillRefs.current.forEach((el, i) => {
			if (!el) return;
			const progressOffset = STEP_CIRCUMFERENCE * (1 - (i === currentIdx ? 1 - timerOffset / CIRCUMFERENCE : i < currentIdx ? 1 : 0));
			el.style.strokeDashoffset = String(progressOffset);
		});
	}, []);
	const handleStepClick = useCallback((i) => {
		setCurrent(i);
		currentRef.current = i;
		elapsedRef.current = 0;
		timerOffsetRef.current = CIRCUMFERENCE;
		lastTickRef.current = 0;
		updateVisuals();
	}, [updateVisuals]);
	const handleHoverChange = useCallback((hovering) => {
		pausedRef.current = hovering;
		if (hovering) {
			if (rafRef.current) cancelAnimationFrame(rafRef.current);
		} else {
			lastTickRef.current = 0;
			rafRef.current = requestAnimationFrame(() => tickRef.current?.());
		}
	}, []);
	const tickRef = useRef(null);
	tickRef.current = () => {
		if (pausedRef.current) return;
		const now = performance.now();
		if (lastTickRef.current === 0) lastTickRef.current = now;
		else {
			elapsedRef.current += now - lastTickRef.current;
			lastTickRef.current = now;
		}
		timerOffsetRef.current = CIRCUMFERENCE * (1 - Math.min(elapsedRef.current / STEP_DURATION, 1));
		updateVisuals();
		if (elapsedRef.current >= STEP_DURATION) {
			elapsedRef.current = 0;
			setCurrent((prev) => {
				const next = (prev + 1) % TOTAL_STEPS;
				currentRef.current = next;
				return next;
			});
		}
		rafRef.current = requestAnimationFrame(() => tickRef.current?.());
	};
	useEffect(() => {
		ringFillRefs.current = ringFillRefs.current.slice(0, TOTAL_STEPS);
		updateVisuals();
		lastTickRef.current = 0;
		rafRef.current = requestAnimationFrame(() => tickRef.current?.());
		const handleVisibilityChange = () => {
			if (document.hidden) {
				pausedRef.current = true;
				if (rafRef.current) cancelAnimationFrame(rafRef.current);
			} else {
				pausedRef.current = false;
				lastTickRef.current = 0;
				rafRef.current = requestAnimationFrame(() => tickRef.current?.());
			}
		};
		document.addEventListener("visibilitychange", handleVisibilityChange);
		const observer = new IntersectionObserver((entries) => {
			const isVisible = entries[0].isIntersecting;
			if (!isVisible && !pausedRef.current) {
				pausedRef.current = true;
				if (rafRef.current) cancelAnimationFrame(rafRef.current);
			} else if (isVisible && pausedRef.current && !document.hidden) {
				pausedRef.current = false;
				lastTickRef.current = 0;
				rafRef.current = requestAnimationFrame(() => tickRef.current?.());
			}
		}, { threshold: 0 });
		if (rightRef.current) observer.observe(rightRef.current);
		return () => {
			document.removeEventListener("visibilitychange", handleVisibilityChange);
			observer.disconnect();
			if (rafRef.current) cancelAnimationFrame(rafRef.current);
		};
	}, [updateVisuals]);
	const wrapperRef = useRef(null);
	const headerRef = useRef(null);
	const featuresRef = useRef([]);
	const btnRef = useRef(null);
	const rightRef = useRef(null);
	useEffect(() => {
		let ctx;
		let cancelled = false;
		(window.requestIdleCallback || ((cb) => setTimeout(cb, 1)))(() => {
			import("gsap").then(({ default: gsap }) => {
				if (cancelled) return;
				ctx = gsap.context(() => {
					const tl = gsap.timeline();
					tl.fromTo(headerRef.current, {
						opacity: 0,
						y: 60
					}, {
						opacity: 1,
						y: 0,
						duration: 1.2
					});
					tl.fromTo(featuresRef.current[0], {
						opacity: 0,
						x: -70
					}, {
						opacity: 1,
						x: 0,
						duration: .8
					}, "+=0.2");
					tl.fromTo(featuresRef.current[1], {
						opacity: 0,
						x: -70
					}, {
						opacity: 1,
						x: 0,
						duration: .8
					}, "+=0.1");
					tl.fromTo(featuresRef.current[2], {
						opacity: 0,
						x: -70
					}, {
						opacity: 1,
						x: 0,
						duration: .8
					}, "+=0.1");
					tl.fromTo(btnRef.current, {
						opacity: 0,
						y: 30
					}, {
						opacity: 1,
						y: 0,
						duration: .7
					}, "+=0.1");
					tl.fromTo(rightRef.current, {
						opacity: 0,
						y: 80,
						scale: .95
					}, {
						opacity: 1,
						y: 0,
						scale: 1,
						duration: 1.2,
						ease: "power3.out"
					}, "+=0.3");
					if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) tl.progress(1);
				}, wrapperRef);
			});
		});
		return () => {
			cancelled = true;
			ctx?.revert();
		};
	}, []);
	const testimonialsRef = useRef(null);
	useEffect(() => {
		if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return void 0;
		let ticking = false;
		const handleScroll = () => {
			if (!ticking) {
				window.requestAnimationFrame(() => {
					const section = testimonialsRef.current;
					if (!section) return;
					const rect = section.getBoundingClientRect();
					const viewH = window.innerHeight;
					const progress = (viewH - rect.top) / (viewH + rect.height);
					const offset = (Math.max(0, Math.min(1, progress)) - .5) * 120;
					const header = section.querySelector(".testi-header");
					if (header) header.style.transform = `translateY(${offset * .3}px)`;
					ticking = false;
				});
				ticking = true;
			}
		};
		window.addEventListener("scroll", handleScroll, { passive: true });
		handleScroll();
		return () => window.removeEventListener("scroll", handleScroll);
	}, []);
	return /* @__PURE__ */ jsxs(Fragment$1, { children: [
		/* @__PURE__ */ jsx(SEO, {}),
		/* @__PURE__ */ jsx("div", { className: "hero-light" }),
		/* @__PURE__ */ jsx("div", { className: "hero-grid" }),
		/* @__PURE__ */ jsxs("section", {
			className: "hero",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "hero-left",
				ref: headerRef,
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "hero-badge",
						children: [/* @__PURE__ */ jsx("div", { className: "badge-pulse" }), "Available 24/7"]
					}),
					/* @__PURE__ */ jsxs("h1", { children: [
						"Talk to a",
						" ",
						/* @__PURE__ */ jsx("span", {
							className: "fancy-underline",
							children: "licensed doctor online "
						}),
						"in minutes."
					] }),
					/* @__PURE__ */ jsx("p", { children: "Get rapid, reliable telemedicine services from expert doctors on our secure virtual healthcare platform. Book an online doctor appointment. Contact a telemedicine doctor for expert medical advice, personalized treatment plans & prescriptions from licensed healthcare providers at your home. Our HIPAA compliant telemedicine and secure healthcare platform makes it easy, convenient, and available to access quality digital healthcare." }),
					/* @__PURE__ */ jsxs("div", {
						className: "trust",
						ref: btnRef,
						children: [/* @__PURE__ */ jsxs("span", {
							className: "trust-chip",
							children: [/* @__PURE__ */ jsx("svg", {
								width: "12",
								height: "12",
								fill: "none",
								stroke: "#7CB7FF",
								strokeWidth: "2.5",
								viewBox: "0 0 24 24",
								children: /* @__PURE__ */ jsx("path", { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" })
							}), "HIPAA Compliant"]
						}), /* @__PURE__ */ jsxs("span", {
							className: "trust-chip",
							children: [/* @__PURE__ */ jsx("svg", {
								width: "12",
								height: "12",
								fill: "none",
								stroke: "#7CB7FF",
								strokeWidth: "2.5",
								viewBox: "0 0 24 24",
								children: /* @__PURE__ */ jsx("path", { d: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" })
							}), "Prescriptions Available"]
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "search-wrapper",
						ref: searchRef,
						children: [/* @__PURE__ */ jsxs("div", {
							className: "search-bar",
							children: [/* @__PURE__ */ jsx("input", {
								type: "text",
								role: "combobox",
								"aria-label": "Search conditions, specialties and treatments",
								"aria-autocomplete": "list",
								"aria-expanded": showSuggestions && searchQuery.trim().length >= 2,
								"aria-controls": "search-suggestions",
								"aria-activedescendant": !isSearching && activeIndex >= 0 && activeIndex < filteredSuggestions.length ? `search-option-${activeIndex}` : void 0,
								value: searchQuery,
								placeholder: "Search doctors, specialties, conditions...",
								onChange: (e) => {
									setSearchQuery(e.target.value);
									setShowSuggestions(true);
								},
								onFocus: () => setShowSuggestions(true),
								onKeyDown: handleKeyDown
							}), /* @__PURE__ */ jsx("button", {
								onClick: handleExplicitSubmit,
								children: "Search"
							})]
						}), showSuggestions && searchQuery.trim().length >= 2 && /* @__PURE__ */ jsxs("div", {
							className: "search-suggestions",
							id: "search-suggestions",
							ref: suggestionsRef,
							"data-lenis-prevent": true,
							role: !isSearching && !noResults && filteredSuggestions.length > 0 ? "listbox" : void 0,
							children: [
								isSearching && /* @__PURE__ */ jsxs("div", {
									className: "search-state",
									role: "status",
									children: [/* @__PURE__ */ jsx("div", {
										className: "search-state-icon searching-pulse",
										children: /* @__PURE__ */ jsxs("svg", {
											width: "20",
											height: "20",
											fill: "none",
											stroke: "currentColor",
											strokeWidth: "2",
											viewBox: "0 0 24 24",
											children: [/* @__PURE__ */ jsx("circle", {
												cx: "11",
												cy: "11",
												r: "8"
											}), /* @__PURE__ */ jsx("path", { d: "M21 21l-4.35-4.35" })]
										})
									}), /* @__PURE__ */ jsx("span", {
										className: "search-state-text",
										children: "Searching treatments..."
									})]
								}),
								!isSearching && noResults && /* @__PURE__ */ jsxs("div", {
									className: "search-state no-results",
									role: "status",
									children: [
										/* @__PURE__ */ jsx("div", {
											className: "search-state-icon",
											children: /* @__PURE__ */ jsxs("svg", {
												width: "22",
												height: "22",
												fill: "none",
												stroke: "currentColor",
												strokeWidth: "1.5",
												viewBox: "0 0 24 24",
												children: [
													/* @__PURE__ */ jsx("circle", {
														cx: "11",
														cy: "11",
														r: "8"
													}),
													/* @__PURE__ */ jsx("path", { d: "M21 21l-4.35-4.35" }),
													/* @__PURE__ */ jsx("path", {
														d: "M8 11h6M11 8v6",
														strokeOpacity: "0.3"
													})
												]
											})
										}),
										/* @__PURE__ */ jsxs("div", {
											className: "search-state-content",
											children: [/* @__PURE__ */ jsx("span", {
												className: "search-state-title",
												children: emptyCopy.title
											}), /* @__PURE__ */ jsx("span", {
												className: "search-state-subtitle",
												children: emptyCopy.subtitle
											})]
										}),
										emptyCopy.hint && /* @__PURE__ */ jsxs("div", {
											className: "search-state-suggestions",
											children: [/* @__PURE__ */ jsx("span", { children: "Try:" }), [
												"Anxiety",
												"Knee Pain",
												"Diabetes",
												"Skin Rash"
											].map((s) => /* @__PURE__ */ jsx("button", {
												className: "search-pill",
												onClick: () => {
													setSearchQuery(s);
													setShowSuggestions(true);
												},
												children: s
											}, s))]
										})
									]
								}),
								!isSearching && !noResults && (itemRefs.current = itemRefs.current.slice(0, filteredSuggestions.length)) && filteredSuggestions.map((item, index) => /* @__PURE__ */ jsxs("div", {
									id: `search-option-${index}`,
									role: "option",
									"aria-selected": activeIndex === index,
									ref: (el) => itemRefs.current[index] = el,
									className: `suggestion-item${activeIndex === index ? " active" : ""}`,
									onClick: () => {
										searchSession.select();
										handleSearch(item);
									},
									children: [/* @__PURE__ */ jsx("div", {
										className: "suggestion-left",
										children: /* @__PURE__ */ jsx("span", {
											className: "suggestion-title",
											children: item.title
										})
									}), /* @__PURE__ */ jsx("span", {
										className: "suggestion-arrow",
										children: "→"
									})]
								}, item.id))
							]
						})]
					})
				]
			}), /* @__PURE__ */ jsxs("div", {
				className: "hero-right",
				ref: rightRef,
				children: [
					/* @__PURE__ */ jsx(PreloadImage, { src: HeroPoster_default }),
					/* @__PURE__ */ jsx("img", {
						src: HeroPoster_default,
						alt: "",
						"aria-hidden": "true",
						className: "hero-right-video-bg",
						width: "1600",
						height: "900",
						decoding: "async",
						fetchPriority: "high"
					}),
					shouldLoadVideo && /* @__PURE__ */ jsx("video", {
						autoPlay: true,
						loop: true,
						muted: true,
						playsInline: true,
						preload: "metadata",
						className: "hero-right-video-bg",
						children: /* @__PURE__ */ jsx("source", {
							src: "/assets/HeroVideo-CbII39kp.mp4",
							type: "video/mp4"
						})
					}),
					/* @__PURE__ */ jsx("div", { className: "hero-right-overlay" }),
					/* @__PURE__ */ jsxs("div", {
						className: "timeline-container",
						children: [
							/* @__PURE__ */ jsx("div", { className: "t-orb t-orb-1" }),
							/* @__PURE__ */ jsx("div", { className: "t-orb t-orb-2" }),
							/* @__PURE__ */ jsx("div", { className: "t-orb t-orb-3" }),
							/* @__PURE__ */ jsxs("div", {
								className: "timeline-header",
								children: [
									/* @__PURE__ */ jsx("div", {
										className: "eyebrow-hero",
										children: "THE HUMANCARE CONNECT EXPERIENCE"
									}),
									/* @__PURE__ */ jsxs("h3", { children: ["Your Care Journey, ", /* @__PURE__ */ jsx("span", { children: " Simplified" })] }),
									/* @__PURE__ */ jsxs("p", { children: [
										" ",
										"Five simple steps to connect with trusted healthcare",
										/* @__PURE__ */ jsx("br", {}),
										"professionals from anywhere."
									] })
								]
							}),
							/* @__PURE__ */ jsx("div", {
								className: "progress-track",
								children: /* @__PURE__ */ jsx("div", {
									className: "progress-fill",
									ref: progressFillRef,
									style: { width: "0%" }
								})
							}),
							/* @__PURE__ */ jsx("div", {
								className: "step-dots",
								children: /* @__PURE__ */ jsx(StepProgress, {
									steps: DOT_LABELS.map((label, i) => ({
										label,
										icon: STEP_ICONS[i]
									})),
									current,
									onStepClick: handleStepClick,
									onHoverChange: handleHoverChange,
									registerRing: (el, i) => {
										ringFillRefs.current[i] = el;
									}
								})
							}),
							/* @__PURE__ */ jsx("div", {
								className: "scene-viewport",
								children: /* @__PURE__ */ jsx("div", {
									className: "scene-card",
									children: SCENES.map((scene, i) => {
										const isActive = i === current;
										const isExitUp = i === (current - 1 + TOTAL_STEPS) % TOTAL_STEPS && current !== 0;
										return /* @__PURE__ */ jsx("div", {
											className: `scene-content-container${isActive ? " active" : ""}${isExitUp ? " exit-up" : ""}`,
											children: /* @__PURE__ */ jsxs("div", {
												className: "scene-content",
												children: [
													/* @__PURE__ */ jsxs("div", {
														className: "scene-step-badge",
														children: [/* @__PURE__ */ jsx("span", {
															className: "num",
															children: scene.step
														}), scene.badge]
													}),
													/* @__PURE__ */ jsx(WordReveal, {
														text: scene.title,
														className: "scene-title",
														active: isActive
													}),
													/* @__PURE__ */ jsx(WordReveal, {
														text: scene.desc,
														className: "scene-desc",
														active: isActive
													}),
													/* @__PURE__ */ jsx("div", {
														className: "scene-metric",
														children: /* @__PURE__ */ jsxs("div", {
															className: "metric-text",
															children: [/* @__PURE__ */ jsx("span", {
																className: "metric-value",
																children: scene.metricValue
															}), /* @__PURE__ */ jsx("span", {
																className: "metric-label",
																children: scene.metricLabel
															})]
														})
													})
												]
											})
										}, i);
									})
								})
							})
						]
					})
				]
			})]
		}),
		/* @__PURE__ */ jsx(LazySection, { children: /* @__PURE__ */ jsx(Suspense, {
			fallback: null,
			children: /* @__PURE__ */ jsx(LogoMarquee, {})
		}) }),
		/* @__PURE__ */ jsx(LazySection, { children: /* @__PURE__ */ jsx(Suspense, {
			fallback: null,
			children: /* @__PURE__ */ jsx(Sa, {})
		}) }),
		/* @__PURE__ */ jsx(LazySection, { children: /* @__PURE__ */ jsx(Suspense, {
			fallback: null,
			children: /* @__PURE__ */ jsx(EverydayCareSection, {})
		}) }),
		/* @__PURE__ */ jsx(LazySection, { children: /* @__PURE__ */ jsx(Suspense, {
			fallback: null,
			children: /* @__PURE__ */ jsx(Aa, {})
		}) }),
		/* @__PURE__ */ jsx(LazySection, { children: /* @__PURE__ */ jsx(Suspense, {
			fallback: null,
			children: /* @__PURE__ */ jsx(PCP, {})
		}) }),
		/* @__PURE__ */ jsx(LazySection, { children: /* @__PURE__ */ jsx(Suspense, {
			fallback: null,
			children: /* @__PURE__ */ jsx(Why, {})
		}) }),
		/* @__PURE__ */ jsx("section", {
			className: "cta-band",
			children: /* @__PURE__ */ jsxs("div", {
				className: "cta-inner",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "cta-eyebrow",
						children: "Get Started"
					}),
					/* @__PURE__ */ jsxs("h2", {
						className: "cta-title",
						children: [
							"Your health",
							/* @__PURE__ */ jsx("br", {}),
							"deserves better virtual care."
						]
					}),
					/* @__PURE__ */ jsx("p", {
						className: "cta-desc",
						children: "Affordable telehealth services, same-day online doctor consultations, prescriptions, and ongoing care all through one secure telemedicine platform."
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "cta-btns",
						children: [/* @__PURE__ */ jsx("a", {
							href: "/login",
							children: /* @__PURE__ */ jsx("button", {
								className: "cta-btn-w",
								children: "Create Free Account"
							})
						}), /* @__PURE__ */ jsx(Link, {
							to: "/appointment-booking",
							state: { tab: "spec" },
							"data-source": "home",
							"data-source-name": "Get Started banner",
							children: /* @__PURE__ */ jsx("button", {
								className: "cta-btn-g",
								children: "Talk to a Doctor Now"
							})
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "cta-pills",
						children: [
							/* @__PURE__ */ jsxs("span", {
								className: "cta-pill",
								children: [
									/* @__PURE__ */ jsx("svg", {
										width: "12",
										height: "12",
										fill: "none",
										stroke: "currentColor",
										strokeWidth: "2.5",
										viewBox: "0 0 24 24",
										children: /* @__PURE__ */ jsx("path", { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" })
									}),
									"Same Day Appointments",
									" "
								]
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "cta-pill",
								children: [
									/* @__PURE__ */ jsx("svg", {
										width: "12",
										height: "12",
										fill: "none",
										stroke: "currentColor",
										strokeWidth: "2.5",
										viewBox: "0 0 24 24",
										children: /* @__PURE__ */ jsx("path", { d: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" })
									}),
									"Care From Anywhere",
									" "
								]
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "cta-pill",
								children: [
									/* @__PURE__ */ jsxs("svg", {
										width: "12",
										height: "12",
										fill: "none",
										stroke: "currentColor",
										strokeWidth: "2.5",
										viewBox: "0 0 24 24",
										children: [/* @__PURE__ */ jsx("circle", {
											cx: "12",
											cy: "12",
											r: "10"
										}), /* @__PURE__ */ jsx("polyline", { points: "12 6 12 12 16 14" })]
									}),
									"Easy Online Booking",
									" "
								]
							}),
							/* @__PURE__ */ jsxs("span", {
								className: "cta-pill",
								children: [
									/* @__PURE__ */ jsxs("svg", {
										width: "12",
										height: "12",
										fill: "none",
										stroke: "currentColor",
										strokeWidth: "2.5",
										viewBox: "0 0 24 24",
										children: [/* @__PURE__ */ jsx("rect", {
											x: "3",
											y: "11",
											width: "18",
											height: "11",
											rx: "2"
										}), /* @__PURE__ */ jsx("path", { d: "M7 11V7a5 5 0 0110 0v4" })]
									}),
									"Transparent Pricing",
									" "
								]
							})
						]
					})
				]
			})
		}),
		/* @__PURE__ */ jsxs("section", {
			className: "testimonials-section reveal reveal-stagger",
			ref: testimonialsRef,
			children: [/* @__PURE__ */ jsxs("div", {
				className: "testi-header",
				children: [
					/* @__PURE__ */ jsx("div", {
						className: "testi-eyebrow",
						children: "Testimonials"
					}),
					/* @__PURE__ */ jsx("h2", {
						className: "testi-title",
						children: "What patients are saying about Humancare Connect."
					}),
					/* @__PURE__ */ jsx("p", {
						className: "testi-desc",
						children: "Real stories. Real care. Real results from trusted virtual healthcare services and licensed online doctors."
					})
				]
			}), /* @__PURE__ */ jsxs("div", {
				className: "testi-marquee-container",
				children: [/* @__PURE__ */ jsx("div", {
					className: "testi-marquee-row marquee-left",
					children: [...testimonials, ...testimonials].map((t, i) => /* @__PURE__ */ jsxs("div", {
						className: "testi-card-v2",
						children: [/* @__PURE__ */ jsxs("p", {
							className: "testi-quote",
							children: [
								"“",
								t.quote,
								"”"
							]
						}), /* @__PURE__ */ jsxs("div", {
							className: "testi-author-simple",
							children: ["— ", t.name]
						})]
					}, `r1-${i}`))
				}), /* @__PURE__ */ jsx("div", {
					className: "testi-marquee-row marquee-right",
					children: [...testimonials, ...testimonials].reverse().map((t, i) => /* @__PURE__ */ jsxs("div", {
						className: "testi-card-v2",
						children: [/* @__PURE__ */ jsxs("p", {
							className: "testi-quote",
							children: [
								"“",
								t.quote,
								"”"
							]
						}), /* @__PURE__ */ jsxs("div", {
							className: "testi-author-simple",
							children: ["— ", t.name]
						})]
					}, `r2-${i}`))
				})]
			})]
		}),
		/* @__PURE__ */ jsx(FAQ, {
			badge: "FAQ",
			title: "Frequently Asked Questions",
			description: "Everything you need to know about our virtual healthcare services, online doctors, and platform security.",
			sections: HOME_FAQS
		})
	] });
}
//#endregion
export { HomePage as default };
