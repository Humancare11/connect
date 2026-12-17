import { t as api } from "./api-Hy3yifFV.js";
import { l as validateSignatureFile, n as blobToDataUrl } from "./visitNote-C94s5cqA.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/components/SignaturePanel.jsx
function DrawPad({ onDone, onCancel }) {
	const canvasRef = useRef(null);
	const drawing = useRef(false);
	const [empty, setEmpty] = useState(true);
	const pos = (e) => {
		const rect = canvasRef.current.getBoundingClientRect();
		return {
			x: (e.clientX - rect.left) / rect.width * canvasRef.current.width,
			y: (e.clientY - rect.top) / rect.height * canvasRef.current.height
		};
	};
	const start = (e) => {
		drawing.current = true;
		const ctx = canvasRef.current.getContext("2d");
		const p = pos(e);
		ctx.lineWidth = 2.5;
		ctx.lineCap = "round";
		ctx.strokeStyle = "#0b1f4d";
		ctx.beginPath();
		ctx.moveTo(p.x, p.y);
		canvasRef.current.setPointerCapture?.(e.pointerId);
	};
	const move = (e) => {
		if (!drawing.current) return;
		const ctx = canvasRef.current.getContext("2d");
		const p = pos(e);
		ctx.lineTo(p.x, p.y);
		ctx.stroke();
		setEmpty(false);
	};
	const end = () => {
		drawing.current = false;
	};
	const clear = () => {
		const c = canvasRef.current;
		c.getContext("2d").clearRect(0, 0, c.width, c.height);
		setEmpty(true);
	};
	const use = () => {
		canvasRef.current.toBlob((blob) => {
			if (blob) onDone(new File([blob], "signature.png", { type: "image/png" }));
		}, "image/png");
	};
	return /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("canvas", {
		ref: canvasRef,
		className: "sgp-draw",
		width: 520,
		height: 160,
		onPointerDown: start,
		onPointerMove: move,
		onPointerUp: end,
		onPointerLeave: end,
		"aria-label": "Draw your signature"
	}), /* @__PURE__ */ jsxs("div", {
		className: "sgp-actions",
		style: { marginTop: 8 },
		children: [
			/* @__PURE__ */ jsx("button", {
				type: "button",
				className: "sgp-btn",
				onClick: clear,
				children: "Clear"
			}),
			/* @__PURE__ */ jsx("button", {
				type: "button",
				className: "sgp-btn sgp-btn--primary",
				onClick: use,
				disabled: empty,
				children: "Use this signature"
			}),
			/* @__PURE__ */ jsx("button", {
				type: "button",
				className: "sgp-btn",
				onClick: onCancel,
				children: "Cancel"
			})
		]
	})] });
}
/**
* The one place a doctor sets their signature: upload a PNG/JPG or draw one, check the processed preview, then save.
* Used by the Visit Note review page, the Prescription form, the Certificate form and the profile "My Signature" card.
*
*   sig       the object returned by hooks/useDoctorSignature
*   onSaved   called after a new signature has been stored
*   prompt    optional message shown when no signature is saved yet
*/
function SignaturePanel({ sig, onSaved, prompt = "" }) {
	const fileRef = useRef(null);
	const [drawing, setDrawing] = useState(false);
	const [pending, setPending] = useState(null);
	const [removeBg, setRemoveBg] = useState(true);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	const reset = () => {
		setPending(null);
		setDrawing(false);
		setRemoveBg(true);
		if (fileRef.current) fileRef.current.value = "";
	};
	const runPreview = async (file, removeBackground) => {
		setBusy(true);
		setError("");
		try {
			setPending({
				file,
				...await sig.preview(file, removeBackground)
			});
			setDrawing(false);
		} catch (err) {
			setError(err.response?.data?.msg || "Could not read that image.");
			if (fileRef.current) fileRef.current.value = "";
		} finally {
			setBusy(false);
		}
	};
	const choose = async (file) => {
		setError("");
		const problem = await validateSignatureFile(file);
		if (problem) {
			setError(problem);
			if (fileRef.current) fileRef.current.value = "";
			return;
		}
		setRemoveBg(true);
		await runPreview(file, true);
	};
	const toggleBackground = (checked) => {
		setRemoveBg(checked);
		if (pending) runPreview(pending.file, checked);
	};
	const confirm = async () => {
		setBusy(true);
		setError("");
		try {
			await sig.save(pending.file, removeBg);
			reset();
			onSaved?.();
		} catch (err) {
			setError(err.response?.data?.msg || "Could not save the signature.");
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "sgp",
		children: [
			sig.imageUrl ? /* @__PURE__ */ jsx("div", {
				className: "sgp-img-box",
				children: /* @__PURE__ */ jsx("img", {
					src: sig.imageUrl,
					alt: "Your saved signature"
				})
			}) : !sig.loading && (prompt ? /* @__PURE__ */ jsx("p", {
				className: "sgp-prompt",
				children: prompt
			}) : /* @__PURE__ */ jsx("p", {
				className: "sgp-muted",
				children: "No signature saved yet."
			})),
			pending ? /* @__PURE__ */ jsxs("div", {
				className: "sgp-pending",
				children: [
					/* @__PURE__ */ jsx("strong", { children: "Preview of the signature that will be saved" }),
					/* @__PURE__ */ jsx("div", {
						className: "sgp-preview",
						children: /* @__PURE__ */ jsx("img", {
							src: pending.previewDataUrl,
							alt: "Processed signature preview"
						})
					}),
					pending.sourceType === "jpeg" && /* @__PURE__ */ jsxs("label", {
						className: "sgp-check",
						children: [/* @__PURE__ */ jsx("input", {
							type: "checkbox",
							checked: removeBg,
							disabled: busy,
							onChange: (e) => toggleBackground(e.target.checked)
						}), /* @__PURE__ */ jsxs("span", { children: ["Remove the white background", removeBg && !pending.backgroundRemoved && " (not applied: the background of this image is not white)"] })]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "sgp-actions",
						children: [/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "sgp-btn sgp-btn--primary",
							disabled: busy,
							onClick: confirm,
							children: busy ? "Working…" : "Save signature"
						}), /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "sgp-btn",
							disabled: busy,
							onClick: reset,
							children: "Cancel"
						})]
					})
				]
			}) : drawing ? /* @__PURE__ */ jsx(DrawPad, {
				onDone: (file) => runPreview(file, true),
				onCancel: () => setDrawing(false)
			}) : /* @__PURE__ */ jsxs("div", {
				className: "sgp-actions",
				children: [
					/* @__PURE__ */ jsx("input", {
						ref: fileRef,
						type: "file",
						accept: "image/png,image/jpeg,.png,.jpg,.jpeg",
						hidden: true,
						onChange: (e) => e.target.files?.[0] && choose(e.target.files[0])
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "sgp-btn",
						disabled: busy,
						onClick: () => fileRef.current?.click(),
						children: busy ? "Working…" : sig.hasSignature ? "Change signature (PNG / JPG)" : "Upload signature (PNG / JPG)"
					}),
					/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "sgp-btn",
						disabled: busy,
						onClick: () => setDrawing(true),
						children: "Draw"
					})
				]
			}),
			/* @__PURE__ */ jsx("p", {
				className: "sgp-muted",
				children: "PNG or JPG, up to 2 MB. A transparent PNG works best. Saved to your profile and used on your prescriptions, certificates and visit notes; changing it never alters documents already issued."
			}),
			(error || sig.error) && /* @__PURE__ */ jsx("div", {
				className: "sgp-error",
				role: "alert",
				children: error || sig.error
			})
		]
	});
}
//#endregion
//#region src/hooks/useDoctorSignature.js
function useDoctorSignature() {
	const [state, setState] = useState({
		loading: true,
		hasSignature: false,
		required: true,
		imageUrl: "",
		error: ""
	});
	const alive = useRef(true);
	const refresh = useCallback(async () => {
		try {
			const { data } = await api.get("/api/doctor/signature", { authRole: "doctor" });
			if (!data?.hasSignature) {
				if (alive.current) setState({
					loading: false,
					hasSignature: false,
					required: data?.required !== false,
					imageUrl: "",
					error: ""
				});
				return;
			}
			const imageUrl = await blobToDataUrl((await api.get("/api/doctor/signature/image", {
				authRole: "doctor",
				responseType: "blob"
			})).data);
			if (alive.current) setState({
				loading: false,
				hasSignature: true,
				required: data?.required !== false,
				imageUrl,
				error: ""
			});
		} catch {
			if (alive.current) setState((s) => ({
				...s,
				loading: false,
				error: "Could not load your saved signature."
			}));
		}
	}, []);
	useEffect(() => {
		alive.current = true;
		refresh();
		return () => {
			alive.current = false;
		};
	}, [refresh]);
	const body = (file, removeBackground) => {
		const form = new FormData();
		form.append("signature", file);
		form.append("removeBackground", removeBackground ? "1" : "0");
		return form;
	};
	const preview = useCallback(async (file, removeBackground = true) => {
		const { data } = await api.post("/api/doctor/signature/preview", body(file, removeBackground), { authRole: "doctor" });
		return data;
	}, []);
	const save = useCallback(async (file, removeBackground = true) => {
		await api.put("/api/doctor/signature", body(file, removeBackground), { authRole: "doctor" });
		await refresh();
	}, [refresh]);
	return {
		...state,
		blocked: state.required && !state.hasSignature,
		refresh,
		preview,
		save
	};
}
//#endregion
export { SignaturePanel as n, useDoctorSignature as t };
