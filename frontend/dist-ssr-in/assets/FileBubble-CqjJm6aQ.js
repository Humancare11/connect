import { useEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/features/livechat/fileUrls.js
var URL_TTL_MS = 240 * 1e3;
function createUrlCache({ now = () => Date.now(), ttlMs = URL_TTL_MS } = {}) {
	const done = /* @__PURE__ */ new Map();
	const pending = /* @__PURE__ */ new Map();
	return {
		resolve(key, load) {
			const hit = done.get(key);
			if (hit && now() - hit.at < ttlMs) return Promise.resolve(hit.url);
			if (pending.has(key)) return pending.get(key);
			const request = Promise.resolve().then(load).then((url) => {
				if (!url) throw new Error("no link");
				done.set(key, {
					url,
					at: now()
				});
				return url;
			}).finally(() => pending.delete(key));
			pending.set(key, request);
			return request;
		},
		forget(key) {
			done.delete(key);
		},
		clear() {
			done.clear();
			pending.clear();
		}
	};
}
var IMAGE_TYPES = ["image/jpeg", "image/png"];
var isImage = (mime) => IMAGE_TYPES.includes(mime);
var kindLabel = (mime) => mime === "application/pdf" ? "PDF" : mime === "image/png" ? "PNG" : mime === "image/jpeg" ? "JPG" : "File";
var sizeLabel = (bytes) => {
	const n = Number(bytes) || 0;
	return n >= 1024 * 1024 ? `${(n / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
};
var fileUrlCache = createUrlCache();
//#endregion
//#region src/features/livechat/FileBubble.jsx
function FileBubble({ file, getUrl, onOpen, onDownload, prefix = "lcw" }) {
	const hasId = Boolean(file?.id);
	const image = hasId && isImage(file.mime);
	const [src, setSrc] = useState("");
	const [failed, setFailed] = useState(false);
	const [near, setNear] = useState(() => typeof IntersectionObserver === "undefined");
	const boxRef = useRef(null);
	const retried = useRef(false);
	useEffect(() => {
		if (!image || near) return void 0;
		const el = boxRef.current;
		if (!el) return void 0;
		const watch = new IntersectionObserver((entries) => {
			if (entries.some((entry) => entry.isIntersecting)) {
				setNear(true);
				watch.disconnect();
			}
		}, { rootMargin: "200px" });
		watch.observe(el);
		return () => watch.disconnect();
	}, [image, near]);
	useEffect(() => {
		if (!image || !near) return void 0;
		let cancelled = false;
		fileUrlCache.resolve(`${file.id}:preview`, () => getUrl(file, "preview")).then((url) => !cancelled && setSrc(url)).catch(() => !cancelled && setFailed(true));
		return () => {
			cancelled = true;
		};
	}, [
		image,
		near,
		file,
		getUrl
	]);
	const onImageError = () => {
		fileUrlCache.forget(`${file.id}:preview`);
		if (retried.current) {
			setFailed(true);
			return;
		}
		retried.current = true;
		setSrc("");
		fileUrlCache.resolve(`${file.id}:preview`, () => getUrl(file, "preview")).then(setSrc).catch(() => setFailed(true));
	};
	const meta = `${kindLabel(file.mime)} · ${sizeLabel(file.size)}`;
	const buttons = hasId && /* @__PURE__ */ jsxs("span", {
		className: `${prefix}-fb-actions`,
		children: [/* @__PURE__ */ jsx("button", {
			type: "button",
			className: `${prefix}-fb-btn`,
			onClick: () => onOpen(file),
			children: "Open"
		}), /* @__PURE__ */ jsx("button", {
			type: "button",
			className: `${prefix}-fb-btn`,
			onClick: () => onDownload(file),
			children: "Download"
		})]
	});
	if (image && !failed) return /* @__PURE__ */ jsxs("span", {
		className: `${prefix}-fb ${prefix}-fb--image`,
		ref: boxRef,
		children: [
			/* @__PURE__ */ jsx("button", {
				type: "button",
				className: `${prefix}-fb-thumb`,
				onClick: () => onOpen(file),
				"aria-label": "Open image",
				children: src ? /* @__PURE__ */ jsx("img", {
					src,
					alt: "Image attachment",
					loading: "lazy",
					onError: onImageError
				}) : /* @__PURE__ */ jsx("span", {
					className: `${prefix}-fb-skeleton`,
					"aria-hidden": "true"
				})
			}),
			/* @__PURE__ */ jsxs("span", {
				className: `${prefix}-fb-caption`,
				children: [/* @__PURE__ */ jsx("span", {
					className: `${prefix}-fb-name`,
					children: file.name
				}), /* @__PURE__ */ jsx("small", { children: meta })]
			}),
			hasId && /* @__PURE__ */ jsx("span", {
				className: `${prefix}-fb-actions`,
				children: /* @__PURE__ */ jsx("button", {
					type: "button",
					className: `${prefix}-fb-btn`,
					onClick: () => onDownload(file),
					children: "Download"
				})
			})
		]
	});
	return /* @__PURE__ */ jsxs("span", {
		className: `${prefix}-fb ${prefix}-fb--card`,
		children: [
			/* @__PURE__ */ jsx("span", {
				className: `${prefix}-fb-icon`,
				"aria-hidden": "true",
				children: kindLabel(file.mime) === "PDF" ? "PDF" : "FILE"
			}),
			/* @__PURE__ */ jsxs("span", {
				className: `${prefix}-fb-caption`,
				children: [/* @__PURE__ */ jsx("span", {
					className: `${prefix}-fb-name`,
					children: file.name
				}), /* @__PURE__ */ jsx("small", { children: meta })]
			}),
			buttons
		]
	});
}
//#endregion
export { FileBubble as t };
