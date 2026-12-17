import { L as SignatureImage, R as apiMessage, V as signaturesApi, a as Icon, f as EMAIL_BASE } from "./EmailParts-2NS1eXzB.js";
import { n as imageFileProblem, t as SIGNATURES_KEY } from "./signatureUtils-BTe6TtA6.js";
/* empty css               */
import { Link } from "react-router-dom";
import { useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
//#region src/pages/admin/email/MySignature.jsx
function MySignature() {
	const qc = useQueryClient();
	const fileRef = useRef(null);
	const toastTimer = useRef(null);
	const [over, setOver] = useState(false);
	const [error, setError] = useState("");
	const [toast, setToast] = useState("");
	const [askRemove, setAskRemove] = useState(false);
	const q = useQuery({
		queryKey: SIGNATURES_KEY,
		queryFn: signaturesApi.get,
		staleTime: 1e4
	});
	const signature = q.data?.signature || null;
	const hasImage = Boolean(signature?.image);
	const say = (message) => {
		setToast(message);
		clearTimeout(toastTimer.current);
		toastTimer.current = setTimeout(() => setToast(""), 3e3);
	};
	const store = (res) => qc.setQueryData(SIGNATURES_KEY, (old) => ({
		...old || {},
		signature: res.signature
	}));
	const upload = useMutation({
		mutationFn: (file) => signaturesApi.uploadImage(file),
		onSuccess: (res) => {
			setError("");
			setAskRemove(false);
			store(res);
			say("Signature saved");
		},
		onError: (err) => setError(apiMessage(err, "The image could not be uploaded. Please try again."))
	});
	const remove = useMutation({
		mutationFn: () => signaturesApi.removeImage(),
		onSuccess: (res) => {
			setError("");
			setAskRemove(false);
			store(res);
			say("Signature removed");
		},
		onError: (err) => {
			setAskRemove(false);
			setError(apiMessage(err));
		}
	});
	const autoAdd = useMutation({
		mutationFn: (value) => signaturesApi.setAutoAdd(value),
		onMutate: (value) => qc.setQueryData(SIGNATURES_KEY, (old) => old?.signature ? {
			...old,
			signature: {
				...old.signature,
				autoAdd: value
			}
		} : old),
		onSuccess: (res) => {
			setError("");
			store(res);
			say(res.signature.autoAdd ? "Will be added to new mails" : "Won't be added automatically");
		},
		onError: (err) => {
			setError(apiMessage(err));
			qc.invalidateQueries({ queryKey: SIGNATURES_KEY });
		}
	});
	const choose = (file) => {
		const problem = imageFileProblem(file);
		if (problem) return setError(problem);
		setError("");
		upload.mutate(file);
	};
	const onPick = (e) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (file) choose(file);
	};
	const onDrop = (e) => {
		e.preventDefault();
		setOver(false);
		const file = e.dataTransfer?.files?.[0];
		if (file) choose(file);
	};
	const openPicker = () => fileRef.current?.click();
	const busy = upload.isPending || remove.isPending;
	return /* @__PURE__ */ jsxs("div", {
		className: "em-root mi-page",
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "mi-top",
				children: /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsxs(Link, {
					to: `${EMAIL_BASE}/inbox`,
					className: "mi-back",
					children: [/* @__PURE__ */ jsx(Icon, {
						name: "back",
						size: 16
					}), " Back to Email"]
				}), /* @__PURE__ */ jsx("h1", { children: "My signature" })] })
			}),
			/* @__PURE__ */ jsx("input", {
				ref: fileRef,
				type: "file",
				accept: "image/png,image/jpeg",
				onChange: onPick,
				"aria-label": "Upload signature image",
				className: "sg-file",
				tabIndex: -1
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mi-card sg-card",
				children: [
					/* @__PURE__ */ jsx("h2", {
						className: "sg-h2",
						children: "My email signature"
					}),
					/* @__PURE__ */ jsx("p", {
						className: "em-sub sg-lead",
						children: "Upload one image. It is added below your message in mails you send. Only you can see and change it."
					}),
					error && /* @__PURE__ */ jsx("div", {
						className: "mi-error",
						role: "alert",
						children: error
					}),
					q.isLoading && /* @__PURE__ */ jsx("div", {
						className: "em-empty",
						children: "Loading…"
					}),
					q.isError && /* @__PURE__ */ jsx("div", {
						className: "em-empty em-err",
						children: apiMessage(q.error, "Could not load your signature.")
					}),
					q.isSuccess && !hasImage && /* @__PURE__ */ jsxs("div", {
						className: `sg-drop${over ? " over" : ""}`,
						role: "button",
						tabIndex: 0,
						"aria-label": "Upload signature image",
						onClick: openPicker,
						onKeyDown: (e) => {
							if (e.key === "Enter" || e.key === " ") {
								e.preventDefault();
								openPicker();
							}
						},
						onDragEnter: (e) => {
							e.preventDefault();
							setOver(true);
						},
						onDragOver: (e) => {
							e.preventDefault();
							setOver(true);
						},
						onDragLeave: () => setOver(false),
						onDrop,
						children: [
							/* @__PURE__ */ jsx("span", {
								className: "sg-drop-ico",
								children: /* @__PURE__ */ jsx(Icon, {
									name: "upload",
									size: 22
								})
							}),
							/* @__PURE__ */ jsx("b", { children: upload.isPending ? "Uploading…" : "Upload signature image" }),
							/* @__PURE__ */ jsx("span", { children: "Drag an image here or click to choose" }),
							/* @__PURE__ */ jsx("small", { children: "PNG or JPG · Best size: 1000px wide (export at 2x). Max height 800px, max 400 KB." })
						]
					}),
					q.isSuccess && hasImage && /* @__PURE__ */ jsxs(Fragment$1, { children: [
						/* @__PURE__ */ jsx("p", {
							className: "sg-prev-h",
							children: "How it looks in a mail"
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "sg-frame",
							children: [/* @__PURE__ */ jsxs("div", {
								className: "sg-frame-head",
								children: [/* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("b", { children: "From:" }), " Human Care Connect"] }), /* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("b", { children: "To:" }), " client@example.com"] })]
							}), /* @__PURE__ */ jsxs("div", {
								className: "sg-frame-body",
								children: [
									/* @__PURE__ */ jsx("p", { children: "Dear Mr. Rao," }),
									/* @__PURE__ */ jsx("p", { children: "Your appointment is confirmed for 18 October at 11:00 AM." }),
									/* @__PURE__ */ jsx("p", { children: "Regards" }),
									/* @__PURE__ */ jsx(SignatureImage, {
										signature,
										className: "sg-img sg-big"
									})
								]
							})]
						}),
						/* @__PURE__ */ jsxs("div", {
							className: "sg-actions",
							children: [/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "em-btn em-btn-ghost",
								onClick: openPicker,
								disabled: busy,
								children: upload.isPending ? "Uploading…" : "Replace image"
							}), /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "em-btn em-btn-ghost sg-danger",
								onClick: () => setAskRemove(true),
								disabled: busy,
								children: "Remove"
							})]
						}),
						askRemove && /* @__PURE__ */ jsxs("div", {
							className: "sg-confirm",
							role: "alertdialog",
							"aria-label": "Remove signature",
							children: [
								/* @__PURE__ */ jsx("span", { children: "Remove your signature image? Mail you already sent is not changed." }),
								/* @__PURE__ */ jsx("button", {
									type: "button",
									className: "em-btn em-btn-danger",
									onClick: () => remove.mutate(),
									disabled: remove.isPending,
									children: remove.isPending ? "Removing…" : "Remove"
								}),
								/* @__PURE__ */ jsx("button", {
									type: "button",
									className: "em-btn em-btn-ghost",
									onClick: () => setAskRemove(false),
									disabled: remove.isPending,
									children: "Cancel"
								})
							]
						})
					] }),
					q.isSuccess && /* @__PURE__ */ jsxs("label", {
						className: "sg-toggle",
						children: [/* @__PURE__ */ jsx("input", {
							type: "checkbox",
							checked: signature?.autoAdd !== false,
							onChange: (e) => autoAdd.mutate(e.target.checked)
						}), /* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("b", { children: "Add to new mails automatically" }), /* @__PURE__ */ jsx("small", { children: "You can still switch it off for a single mail while writing." })] })]
					}),
					/* @__PURE__ */ jsxs("p", {
						className: "sg-private",
						children: [/* @__PURE__ */ jsx(Icon, {
							name: "lock",
							size: 15
						}), " Only you can see this signature. Other admins have their own."]
					})
				]
			}),
			toast && createPortal(/* @__PURE__ */ jsx("div", {
				className: "em-root",
				children: /* @__PURE__ */ jsx("div", {
					className: "em-toast",
					role: "status",
					children: toast
				})
			}), document.body)
		]
	});
}
//#endregion
export { MySignature as default };
