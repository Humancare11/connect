import { a as fmtDateTime } from "./visitNote-C94s5cqA.js";
import "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { Country } from "country-state-city";
//#region src/components/SlipContactIcon.jsx
var PATHS = {
	phone: "M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.1.37 2.3.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.6 21 3 13.4 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z",
	email: "M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5z",
	location: "M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"
};
function SlipContactIcon({ type, color = "#12296B" }) {
	return /* @__PURE__ */ jsx("svg", {
		width: "16",
		height: "16",
		viewBox: "0 0 24 24",
		fill: color,
		"aria-hidden": "true",
		style: {
			flexShrink: 0,
			display: "block"
		},
		children: /* @__PURE__ */ jsx("path", { d: PATHS[type] })
	});
}
//#endregion
//#region src/assets/New-Footer-QR.jpeg
var New_Footer_QR_default = "/assets/New-Footer-QR-WITAAHal.jpeg";
//#endregion
//#region src/assets/prescription-logo.png
var prescription_logo_default = "/assets/prescription-logo-xglheFlx.png";
//#endregion
//#region src/components/slipShared.jsx
var C_PRIMARY = "#12296B";
var C_ACCENT = "#1E63D6";
var C_LIGHT = "#EEF1F8";
var C_SOFT = "#F6F8FC";
var C_BORDER = "#D9DDE6";
var C_MUTED = "#7A8194";
var C_BODY = "#1F2433";
var C_TAGLINE = "Global Health Passport";
var C_SLIP_HEIGHT = 1123;
var C_CELL = {
	border: `1px solid ${C_BORDER}`,
	padding: "10px 16px",
	verticalAlign: "top",
	fontSize: 13,
	color: C_BODY
};
var C_TH = {
	border: `1px solid ${C_PRIMARY}`,
	padding: "9px 16px",
	fontSize: 12,
	fontWeight: 700,
	color: "#fff",
	background: C_PRIMARY,
	textAlign: "left",
	textTransform: "uppercase",
	letterSpacing: .5
};
function CertInfoField({ label, value }) {
	return /* @__PURE__ */ jsxs("div", {
		style: {
			display: "flex",
			alignItems: "flex-end",
			gap: 6
		},
		children: [/* @__PURE__ */ jsxs("span", {
			style: {
				fontSize: 12,
				fontWeight: 700,
				color: C_PRIMARY,
				whiteSpace: "nowrap",
				letterSpacing: .3
			},
			children: [label, " :"]
		}), /* @__PURE__ */ jsx("span", {
			style: {
				flex: 1,
				fontSize: 13,
				color: C_BODY,
				borderBottom: `1.2px solid ${C_BORDER}`,
				paddingBottom: 2,
				minWidth: 80
			},
			children: value || " "
		})]
	});
}
function SlipSignature({ signed, signatureUrl = "", signedAt, style = {}, labelClassName = "" }) {
	if (!signed) return null;
	return /* @__PURE__ */ jsxs("div", {
		style: {
			display: "flex",
			flexDirection: "column",
			gap: 4,
			...style
		},
		children: [
			/* @__PURE__ */ jsx("span", {
				className: labelClassName || void 0,
				style: labelClassName ? void 0 : {
					fontSize: 12,
					fontWeight: 700,
					color: C_PRIMARY
				},
				children: "Signature"
			}),
			signatureUrl ? /* @__PURE__ */ jsx("img", {
				src: signatureUrl,
				alt: "Doctor's signature",
				style: {
					height: 56,
					width: "auto",
					maxWidth: 220,
					objectFit: "contain",
					objectPosition: "left",
					display: "block"
				}
			}) : /* @__PURE__ */ jsx("div", { style: { height: 56 } }),
			/* @__PURE__ */ jsxs("span", {
				style: {
					fontSize: 11,
					color: C_MUTED
				},
				children: ["Digitally signed", signedAt ? ` · ${fmtDateTime(signedAt)}` : ""]
			})
		]
	});
}
function getCountryName(countryCode) {
	if (!countryCode) return "";
	return Country.getCountryByCode(countryCode)?.name || countryCode;
}
//#endregion
export { SlipContactIcon as _, C_LIGHT as a, C_SLIP_HEIGHT as c, C_TH as d, CertInfoField as f, New_Footer_QR_default as g, prescription_logo_default as h, C_CELL as i, C_SOFT as l, getCountryName as m, C_BODY as n, C_MUTED as o, SlipSignature as p, C_BORDER as r, C_PRIMARY as s, C_ACCENT as t, C_TAGLINE as u };
