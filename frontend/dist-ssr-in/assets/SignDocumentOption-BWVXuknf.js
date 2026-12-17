import { n as SignaturePanel } from "./useDoctorSignature-Bv4EgTFe.js";
import { useEffect, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
//#region src/components/SignDocumentOption.jsx
/**
* Signature block for the Prescription and Medical Certificate forms (and the video-call prescription form).
*
*   sig            hooks/useDoctorSignature()
*   sign           whether the document will be signed (only used when signing is optional; state lives in the form)
*   onSignChange   (boolean) => void
*   noun           "prescription" | "certificate"
*
* REQUIRED (the default; sig.required): the saved signature is applied automatically. Its thumbnail is always shown
* with "Change signature". With no saved signature the doctor draws/uploads one right here (the form and everything
* typed stays mounted) and the form's Issue button stays disabled until it is saved (see sig.blocked).
*
* OPTIONAL (server emergency switch REQUIRE_DOCTOR_SIGNATURE=false): the old tick-box behaviour, unchanged.
*/
function SignDocumentOption({ sig, sign, onSignChange, noun = "document", compact = false, profilePath = "/doctor-dashboard/profile" }) {
	const [changing, setChanging] = useState(false);
	useEffect(() => {
		if (!sig.required && !sig.loading && !sig.hasSignature && sign) onSignChange(false);
	}, [
		sig.required,
		sig.loading,
		sig.hasSignature,
		sign
	]);
	if (sig.loading) return null;
	if (sig.required) return /* @__PURE__ */ jsxs("div", {
		className: "sgp-option",
		children: [sig.error && /* @__PURE__ */ jsxs("p", {
			className: "sgp-muted",
			children: [
				sig.error,
				" ",
				/* @__PURE__ */ jsx("button", {
					type: "button",
					className: "sgp-btn sgp-btn--link",
					onClick: () => sig.refresh(),
					children: "Try again"
				})
			]
		}), sig.hasSignature ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
			/* @__PURE__ */ jsxs("p", {
				className: "sgp-muted",
				children: [
					/* @__PURE__ */ jsx("strong", { children: "Your signature" }),
					": it will be applied when you issue this ",
					noun,
					"."
				]
			}),
			sig.imageUrl && /* @__PURE__ */ jsx("div", {
				className: "sgp-img-box",
				children: /* @__PURE__ */ jsx("img", {
					src: sig.imageUrl,
					alt: "Your saved signature"
				})
			}),
			/* @__PURE__ */ jsx("button", {
				type: "button",
				className: "sgp-btn sgp-btn--link",
				onClick: () => setChanging((v) => !v),
				children: changing ? "Hide signature options" : "Change signature"
			}),
			changing && /* @__PURE__ */ jsx(SignaturePanel, {
				sig,
				onSaved: () => setChanging(false)
			})
		] }) : /* @__PURE__ */ jsx(SignaturePanel, {
			sig,
			prompt: `Add your signature to issue this ${noun}. Draw or upload it below; what you have typed is kept.`
		})]
	});
	const toggle = (checked) => onSignChange(checked);
	if (compact) return sig.hasSignature ? /* @__PURE__ */ jsxs("label", {
		className: "sgp-check",
		children: [/* @__PURE__ */ jsx("input", {
			type: "checkbox",
			checked: sign,
			onChange: (e) => toggle(e.target.checked)
		}), /* @__PURE__ */ jsx("span", { children: "Sign with saved signature" })]
	}) : /* @__PURE__ */ jsxs("p", {
		className: "sgp-muted",
		children: [
			"No saved signature, so this ",
			noun,
			" will be issued unsigned.",
			" ",
			/* @__PURE__ */ jsx("a", {
				href: profilePath,
				target: "_blank",
				rel: "noreferrer",
				children: "Add a signature"
			}),
			" (opens in a new tab; your call continues)."
		]
	});
	return /* @__PURE__ */ jsx("div", {
		className: "sgp-option",
		children: sig.hasSignature ? /* @__PURE__ */ jsxs(Fragment$1, { children: [
			/* @__PURE__ */ jsxs("label", {
				className: "sgp-check",
				children: [/* @__PURE__ */ jsx("input", {
					type: "checkbox",
					checked: sign,
					onChange: (e) => toggle(e.target.checked)
				}), /* @__PURE__ */ jsxs("span", { children: ["Sign this ", noun] })]
			}),
			sign && sig.imageUrl && /* @__PURE__ */ jsx("div", {
				className: "sgp-img-box",
				children: /* @__PURE__ */ jsx("img", {
					src: sig.imageUrl,
					alt: "Your saved signature"
				})
			}),
			sign && /* @__PURE__ */ jsxs("p", {
				className: "sgp-muted",
				children: [
					"Once issued, a signed ",
					noun,
					" cannot be edited."
				]
			}),
			/* @__PURE__ */ jsx("button", {
				type: "button",
				className: "sgp-btn sgp-btn--link",
				onClick: () => setChanging((v) => !v),
				children: changing ? "Hide signature options" : "Change signature"
			}),
			changing && /* @__PURE__ */ jsx(SignaturePanel, {
				sig,
				onSaved: () => setChanging(false)
			})
		] }) : /* @__PURE__ */ jsx(SignaturePanel, {
			sig,
			prompt: `You have no saved signature. Upload or draw one to sign this ${noun}, or leave it and issue the ${noun} unsigned.`
		})
	});
}
//#endregion
export { SignDocumentOption as t };
