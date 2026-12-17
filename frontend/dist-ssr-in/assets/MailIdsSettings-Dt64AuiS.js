import { B as mailIdsApi, C as fmtFull, H as trackingSettingsApi, R as apiMessage, a as Icon, f as EMAIL_BASE } from "./EmailParts-2NS1eXzB.js";
/* empty css               */
import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
//#region src/pages/admin/email/MiParts.jsx
function Modal({ title, onClose, children }) {
	useEffect(() => {
		const onKey = (e) => e.key === "Escape" && onClose();
		document.addEventListener("keydown", onKey);
		return () => document.removeEventListener("keydown", onKey);
	}, [onClose]);
	return createPortal(/* @__PURE__ */ jsxs("div", {
		className: "em-root",
		children: [/* @__PURE__ */ jsx("div", {
			className: "mi-scrim",
			onClick: onClose
		}), /* @__PURE__ */ jsxs("div", {
			className: "mi-modal",
			role: "dialog",
			"aria-modal": "true",
			"aria-labelledby": "mi-title",
			children: [/* @__PURE__ */ jsxs("div", {
				className: "mi-head",
				children: [/* @__PURE__ */ jsx("h2", {
					id: "mi-title",
					children: title
				}), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "mi-x",
					onClick: onClose,
					"aria-label": "Close",
					children: "×"
				})]
			}), children]
		})]
	}), document.body);
}
//#endregion
//#region src/pages/admin/email/TrackingSettingsCard.jsx
function TrackingSettingsCard() {
	const qc = useQueryClient();
	const q = useQuery({
		queryKey: ["tracking-settings"],
		queryFn: trackingSettingsApi.get,
		staleTime: 0
	});
	const t = q.data?.tracking;
	const optOuts = q.data?.optOuts || [];
	const [error, setError] = useState("");
	const [confirmOn, setConfirmOn] = useState(false);
	const [daysDraft, setDaysDraft] = useState(null);
	const [optAddress, setOptAddress] = useState("");
	const [optNote, setOptNote] = useState("");
	const accept = (data) => {
		qc.setQueryData(["tracking-settings"], data);
		qc.invalidateQueries({ queryKey: ["email", "mailboxes"] });
		setError("");
	};
	const update = useMutation({
		mutationFn: (patch) => trackingSettingsApi.update(patch),
		onSuccess: (data) => {
			accept(data);
			setConfirmOn(false);
		},
		onError: (err) => {
			setError(apiMessage(err));
			setConfirmOn(false);
		}
	});
	const addOptOut = useMutation({
		mutationFn: () => trackingSettingsApi.addOptOut(optAddress.trim(), optNote.trim()),
		onSuccess: (data) => {
			accept(data);
			setOptAddress("");
			setOptNote("");
		},
		onError: (err) => setError(apiMessage(err))
	});
	const removeOptOut = useMutation({
		mutationFn: (id) => trackingSettingsApi.removeOptOut(id),
		onSuccess: accept,
		onError: (err) => setError(apiMessage(err))
	});
	return /* @__PURE__ */ jsxs("section", {
		className: "mi-section",
		"aria-labelledby": "mi-trk-h",
		children: [
			/* @__PURE__ */ jsx("h2", {
				id: "mi-trk-h",
				children: "Open tracking"
			}),
			/* @__PURE__ */ jsx("p", {
				className: "em-sub",
				children: "Adds a tiny image to mail sent from the dashboard so you can see whether it was opened. It is not exact: some mail apps block images or load them automatically, and it never proves a mail was read."
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mi-card",
				children: [
					q.isLoading && /* @__PURE__ */ jsx("div", {
						className: "em-empty",
						children: "Loading…"
					}),
					q.isError && /* @__PURE__ */ jsx("div", {
						className: "em-empty em-err",
						children: apiMessage(q.error, "Could not load the tracking settings.")
					}),
					t && /* @__PURE__ */ jsxs("div", {
						className: "mi-body",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "mi-state",
								children: [/* @__PURE__ */ jsx("span", {
									className: `em-tag ${t.active ? "mi-on" : "mi-off"}`,
									children: t.active ? "Active" : "Not active"
								}), /* @__PURE__ */ jsx("span", {
									className: "em-sub",
									children: t.active ? "Every new mail carries the tracking image." : "No mail carries the tracking image and nothing is recorded."
								})]
							}),
							/* @__PURE__ */ jsxs("dl", {
								className: "mi-gates",
								children: [
									/* @__PURE__ */ jsx("dt", { children: "Server switch" }),
									/* @__PURE__ */ jsxs("dd", { children: [/* @__PURE__ */ jsx("span", {
										className: t.envEnabled ? "mi-ok-t" : "mi-bad-t",
										children: t.envEnabled ? "On" : "Off"
									}), !t.envEnabled && /* @__PURE__ */ jsx("span", {
										className: "em-sub",
										children: " — set by the server setting EMAIL_TRACKING_ENABLED (a developer changes it)."
									})] }),
									/* @__PURE__ */ jsx("dt", { children: "Public URL" }),
									/* @__PURE__ */ jsxs("dd", { children: [t.baseUrlOk ? /* @__PURE__ */ jsx("span", {
										className: "mi-ok-t mono",
										children: t.baseUrl
									}) : /* @__PURE__ */ jsx("span", {
										className: "mi-bad-t",
										children: "Not set, or not https"
									}), !t.baseUrlOk && /* @__PURE__ */ jsx("span", {
										className: "em-sub",
										children: " — PUBLIC_TRACKING_BASE_URL must be a public https address."
									})] }),
									/* @__PURE__ */ jsx("dt", { children: "Allow open tracking" }),
									/* @__PURE__ */ jsx("dd", { children: /* @__PURE__ */ jsxs("label", {
										className: "mi-check",
										style: { margin: 0 },
										children: [/* @__PURE__ */ jsx("input", {
											type: "checkbox",
											checked: t.switchOn,
											disabled: update.isPending,
											onChange: (e) => e.target.checked ? setConfirmOn(true) : update.mutate({ trackingEnabled: false })
										}), t.switchOn ? "On" : "Off"]
									}) })
								]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "mi-sep",
								children: [
									/* @__PURE__ */ jsx("h3", { children: "Company addresses" }),
									/* @__PURE__ */ jsxs("label", {
										className: "mi-check",
										style: { margin: 0 },
										children: [/* @__PURE__ */ jsx("input", {
											type: "checkbox",
											checked: t.trackInternalRecipients,
											disabled: update.isPending,
											onChange: (e) => update.mutate({ trackInternalRecipients: e.target.checked })
										}), "Track mail to company addresses"]
									}),
									/* @__PURE__ */ jsx("p", {
										className: "em-sub",
										children: t.trackInternalRecipients ? "Mail with an @humancareconnect.co recipient is tracked too. One image is shared by every recipient, so an open may be a colleague rather than the client. The screens say so." : "Mail with an @humancareconnect.co recipient is sent without the tracking image."
									})
								]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "mi-sep",
								children: [
									/* @__PURE__ */ jsx("h3", { children: "Link clicks" }),
									/* @__PURE__ */ jsxs("label", {
										className: "mi-check",
										style: { margin: 0 },
										children: [/* @__PURE__ */ jsx("input", {
											type: "checkbox",
											checked: t.trackClicks,
											disabled: update.isPending,
											onChange: (e) => update.mutate({ trackClicks: e.target.checked })
										}), "Record which links are clicked"]
									}),
									/* @__PURE__ */ jsx("p", {
										className: "em-sub",
										children: "Web links in tracked mail go through our own address and straight on to the real page, so a click can be recorded. The plain-text part of the mail keeps the original links. Links that were already sent keep working whatever this is set to."
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "mi-state",
										children: [/* @__PURE__ */ jsx("span", {
											className: `em-tag ${t.linksActive ? "mi-on" : "mi-off"}`,
											children: t.linksActive ? "Active" : "Not active"
										}), /* @__PURE__ */ jsx("span", {
											className: "em-sub",
											children: t.linksActive ? "New tracked mail has its links recorded." : !t.linksEnvEnabled ? "The server setting EMAIL_TRACKING_LINKS_ENABLED is off (a developer changes it)." : !t.active ? "Open tracking must be active first." : "Switched off above."
										})]
									})
								]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "mi-sep",
								children: [
									/* @__PURE__ */ jsx("h3", { children: "Secure attachment links" }),
									/* @__PURE__ */ jsxs("label", {
										className: "mi-check",
										style: { margin: 0 },
										children: [/* @__PURE__ */ jsx("input", {
											type: "checkbox",
											checked: t.secureLinksEnabled,
											disabled: update.isPending,
											onChange: (e) => update.mutate({ secureLinksEnabled: e.target.checked })
										}), "Let admins send attachments as secure links"]
									}),
									/* @__PURE__ */ jsx("p", {
										className: "em-sub",
										children: "An admin can tick this for one mail. The files are not attached; the mail holds a link per file, and each link stops working after the number of days below. Anyone who has the link can download until then, so it is not for medical reports, prescriptions or ID documents. Normal attachments stay the default."
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "mi-actions",
										style: {
											justifyContent: "flex-start",
											marginTop: 0,
											alignItems: "center"
										},
										children: [
											/* @__PURE__ */ jsx("label", {
												className: "em-sub",
												htmlFor: "mi-secure-days",
												children: "Links expire after"
											}),
											/* @__PURE__ */ jsx("input", {
												id: "mi-secure-days",
												type: "number",
												min: 1,
												max: t.secureLinkDaysMax,
												style: { width: 80 },
												value: daysDraft ?? t.secureLinkDays,
												onChange: (e) => setDaysDraft(e.target.value)
											}),
											/* @__PURE__ */ jsxs("span", {
												className: "em-sub",
												children: [
													"days (at most ",
													t.secureLinkDaysMax,
													", set by the server)"
												]
											}),
											/* @__PURE__ */ jsx("button", {
												type: "button",
												className: "em-btn em-btn-primary",
												disabled: daysDraft === null || Number(daysDraft) === t.secureLinkDays || update.isPending,
												onClick: () => update.mutate({ secureLinkDays: Number(daysDraft) }, { onSuccess: () => setDaysDraft(null) }),
												children: "Save"
											})
										]
									}),
									t.secureLinkDaysEffective !== t.secureLinkDays && /* @__PURE__ */ jsxs("p", {
										className: "em-sub",
										children: [
											"New links currently last ",
											t.secureLinkDaysEffective,
											" days, because the server limit is lower than this setting."
										]
									}),
									/* @__PURE__ */ jsxs("div", {
										className: "mi-state",
										children: [/* @__PURE__ */ jsx("span", {
											className: `em-tag ${t.secureLinksActive ? "mi-on" : "mi-off"}`,
											children: t.secureLinksActive ? "Active" : "Not active"
										}), /* @__PURE__ */ jsx("span", {
											className: "em-sub",
											children: t.secureLinksActive ? "Admins see the box when they attach files." : !t.secureLinksEnvEnabled ? "The server setting EMAIL_SECURE_LINKS_ENABLED is off (a developer changes it)." : !t.active ? "Open tracking must be active first." : "Switched off above."
										})]
									})
								]
							}),
							/* @__PURE__ */ jsxs("div", {
								className: "mi-sep",
								children: [
									/* @__PURE__ */ jsx("h3", { children: "Never track these recipients" }),
									/* @__PURE__ */ jsx("p", {
										className: "em-sub",
										children: "If any To or Cc address is on this list, that mail is sent without the tracking image."
									}),
									/* @__PURE__ */ jsxs("form", {
										className: "mi-optadd",
										onSubmit: (e) => {
											e.preventDefault();
											if (optAddress.trim() && !addOptOut.isPending) addOptOut.mutate();
										},
										noValidate: true,
										children: [
											/* @__PURE__ */ jsx("input", {
												type: "email",
												"aria-label": "Recipient address",
												placeholder: "patient@example.com",
												value: optAddress,
												onChange: (e) => setOptAddress(e.target.value)
											}),
											/* @__PURE__ */ jsx("input", {
												type: "text",
												"aria-label": "Note (optional)",
												placeholder: "Note (optional)",
												maxLength: 200,
												value: optNote,
												onChange: (e) => setOptNote(e.target.value)
											}),
											/* @__PURE__ */ jsx("button", {
												type: "submit",
												className: "em-btn em-btn-ghost",
												disabled: !optAddress.trim() || addOptOut.isPending,
												children: "Add"
											})
										]
									}),
									optOuts.length === 0 ? /* @__PURE__ */ jsx("div", {
										className: "em-sub",
										children: "Nobody is on the list."
									}) : /* @__PURE__ */ jsx("ul", {
										className: "mi-optlist",
										children: optOuts.map((o) => /* @__PURE__ */ jsxs("li", { children: [/* @__PURE__ */ jsxs("span", {
											className: "mi-opt-main",
											children: [/* @__PURE__ */ jsx("span", { children: o.address }), o.note && /* @__PURE__ */ jsx("small", { children: o.note })]
										}), /* @__PURE__ */ jsx("button", {
											type: "button",
											className: "em-btn em-btn-ghost",
											disabled: removeOptOut.isPending,
											onClick: () => removeOptOut.mutate(o.id),
											"aria-label": `Remove ${o.address}`,
											children: "Remove"
										})] }, o.id))
									})
								]
							}),
							error && /* @__PURE__ */ jsx("div", {
								className: "mi-error",
								role: "alert",
								children: error
							})
						]
					})
				]
			}),
			confirmOn && /* @__PURE__ */ jsx(Modal, {
				title: "Turn on open tracking?",
				onClose: () => update.isPending ? void 0 : setConfirmOn(false),
				children: /* @__PURE__ */ jsxs("div", {
					className: "mi-form",
					children: [/* @__PURE__ */ jsxs("p", { children: [
						"Mail sent from the dashboard will carry a tiny tracking image.",
						" ",
						"No notice is added to the mail, so recipients are not told in the mail itself.",
						" ",
						"Please make sure your Privacy Policy and compliance review are complete before using this with real recipients."
					] }), /* @__PURE__ */ jsxs("div", {
						className: "mi-actions",
						children: [/* @__PURE__ */ jsx("button", {
							type: "button",
							className: "em-btn em-btn-ghost",
							onClick: () => setConfirmOn(false),
							disabled: update.isPending,
							children: "Cancel"
						}), /* @__PURE__ */ jsx("button", {
							type: "button",
							className: "em-btn em-btn-primary",
							onClick: () => update.mutate({ trackingEnabled: true }),
							disabled: update.isPending,
							children: update.isPending ? "Saving…" : "Turn on"
						})]
					})]
				})
			})
		]
	});
}
//#endregion
//#region src/pages/admin/email/MailIdsSettings.jsx
var COLOR_RE = /^#[0-9a-fA-F]{6}$/;
var DEFAULT_COLOR = "#0d7a6f";
var DEFAULT_FOOTER = "Human Care Connect";
function ago(value) {
	if (!value) return "";
	const s = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 1e3));
	if (s < 60) return "just now";
	if (s < 3600) return `${Math.floor(s / 60)} min ago`;
	if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
	return `${Math.floor(s / 86400)} d ago`;
}
function ColorField({ value, onChange }) {
	return /* @__PURE__ */ jsxs("div", {
		className: "mi-color",
		children: [/* @__PURE__ */ jsx("input", {
			type: "color",
			"aria-label": "Pick a colour",
			value: COLOR_RE.test(value) ? value : DEFAULT_COLOR,
			onChange: (e) => onChange(e.target.value)
		}), /* @__PURE__ */ jsx("input", {
			type: "text",
			"aria-label": "Colour (hex)",
			value,
			maxLength: 7,
			onChange: (e) => onChange(e.target.value),
			className: "mono"
		})]
	});
}
function AddModal({ domain, onClose, onAdded }) {
	const [address, setAddress] = useState("");
	const [displayName, setDisplayName] = useState("");
	const [color, setColor] = useState(DEFAULT_COLOR);
	const [signature, setSignature] = useState(DEFAULT_FOOTER);
	const [error, setError] = useState("");
	const [checked, setChecked] = useState("");
	const typed = address.trim().toLowerCase();
	const check = useMutation({
		mutationFn: () => mailIdsApi.check(typed),
		onSuccess: (res) => {
			if (res.ok) {
				setChecked(typed);
				setError("");
			} else {
				setChecked("");
				setError(res.message || "The connection check failed.");
			}
		},
		onError: (err) => {
			setChecked("");
			setError(apiMessage(err));
		}
	});
	const add = useMutation({
		mutationFn: () => mailIdsApi.add({
			address: typed,
			displayName: displayName.trim(),
			color,
			signature
		}),
		onSuccess: (res) => onAdded(res.mailbox),
		onError: (err) => setError(apiMessage(err))
	});
	const verified = checked === typed && typed !== "";
	const formOk = displayName.trim() && COLOR_RE.test(color);
	const busy = check.isPending || add.isPending;
	const runCheck = () => {
		if (!typed.endsWith(`@${domain}`)) return setError(`The address must end in @${domain}.`);
		setError("");
		check.mutate();
	};
	return /* @__PURE__ */ jsx(Modal, {
		title: "Add a mail ID",
		onClose: busy ? () => {} : onClose,
		children: /* @__PURE__ */ jsxs("form", {
			className: "mi-form",
			onSubmit: (e) => {
				e.preventDefault();
				if (!verified || !formOk || busy) return;
				setError("");
				add.mutate();
			},
			noValidate: true,
			children: [
				/* @__PURE__ */ jsx("label", {
					htmlFor: "mi-address",
					children: "Email address"
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "mi-inline",
					children: [/* @__PURE__ */ jsx("input", {
						id: "mi-address",
						type: "email",
						autoFocus: true,
						placeholder: `hr@${domain}`,
						value: address,
						onChange: (e) => {
							setAddress(e.target.value);
							setError("");
						}
					}), /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "em-btn em-btn-ghost",
						onClick: runCheck,
						disabled: busy || !typed,
						children: check.isPending ? "Checking…" : "Check connection"
					})]
				}),
				/* @__PURE__ */ jsxs("p", {
					className: "em-sub",
					children: [
						"Must be a user mailbox on @",
						domain,
						" (not a Group or alias). The check only reads the profile and the latest mail ids."
					]
				}),
				verified && /* @__PURE__ */ jsx("div", {
					className: "mi-ok",
					role: "status",
					children: "Connected — Google accepts this mailbox."
				}),
				/* @__PURE__ */ jsx("label", {
					htmlFor: "mi-name",
					children: "Display name"
				}),
				/* @__PURE__ */ jsx("input", {
					id: "mi-name",
					type: "text",
					maxLength: 60,
					placeholder: "e.g. Accounts",
					value: displayName,
					onChange: (e) => setDisplayName(e.target.value)
				}),
				/* @__PURE__ */ jsx("label", { children: "Colour" }),
				/* @__PURE__ */ jsx(ColorField, {
					value: color,
					onChange: setColor
				}),
				/* @__PURE__ */ jsx("label", {
					htmlFor: "mi-footer",
					children: "Footer (added under every mail sent from this ID)"
				}),
				/* @__PURE__ */ jsx("textarea", {
					id: "mi-footer",
					rows: 3,
					maxLength: 500,
					value: signature,
					onChange: (e) => setSignature(e.target.value)
				}),
				error && /* @__PURE__ */ jsx("div", {
					className: "mi-error",
					role: "alert",
					children: error
				}),
				/* @__PURE__ */ jsx("p", {
					className: "em-sub",
					children: "After saving, mail from the last 30 days is imported automatically within about a minute."
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "mi-actions",
					children: [/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "em-btn em-btn-ghost",
						onClick: onClose,
						disabled: busy,
						children: "Cancel"
					}), /* @__PURE__ */ jsx("button", {
						type: "submit",
						className: "em-btn em-btn-primary",
						disabled: !verified || !formOk || busy,
						children: add.isPending ? "Saving…" : "Save mail ID"
					})]
				})
			]
		})
	});
}
function EditModal({ mailbox, onClose, onSaved }) {
	const [displayName, setDisplayName] = useState(mailbox.displayName);
	const [color, setColor] = useState(mailbox.color);
	const [signature, setSignature] = useState(mailbox.signature || "");
	const [allowedForMarketing, setAllowedForMarketing] = useState(Boolean(mailbox.allowedForMarketing));
	const [error, setError] = useState("");
	const save = useMutation({
		mutationFn: () => mailIdsApi.update(mailbox.id, {
			displayName: displayName.trim(),
			color,
			signature,
			allowedForMarketing
		}),
		onSuccess: (res) => onSaved(res.mailbox),
		onError: (err) => setError(apiMessage(err))
	});
	const ok = displayName.trim() && COLOR_RE.test(color);
	return /* @__PURE__ */ jsx(Modal, {
		title: `Edit ${mailbox.address}`,
		onClose: save.isPending ? () => {} : onClose,
		children: /* @__PURE__ */ jsxs("form", {
			className: "mi-form",
			onSubmit: (e) => {
				e.preventDefault();
				if (ok && !save.isPending) save.mutate();
			},
			noValidate: true,
			children: [
				/* @__PURE__ */ jsx("label", { children: "Email address" }),
				/* @__PURE__ */ jsx("input", {
					type: "text",
					value: mailbox.address,
					readOnly: true,
					"aria-readonly": "true",
					className: "mi-readonly"
				}),
				/* @__PURE__ */ jsx("p", {
					className: "em-sub",
					children: "The address cannot be changed. Add a new mail ID instead."
				}),
				/* @__PURE__ */ jsx("label", {
					htmlFor: "mi-name",
					children: "Display name"
				}),
				/* @__PURE__ */ jsx("input", {
					id: "mi-name",
					type: "text",
					maxLength: 60,
					autoFocus: true,
					value: displayName,
					onChange: (e) => setDisplayName(e.target.value)
				}),
				/* @__PURE__ */ jsx("label", { children: "Colour" }),
				/* @__PURE__ */ jsx(ColorField, {
					value: color,
					onChange: setColor
				}),
				/* @__PURE__ */ jsx("label", {
					htmlFor: "mi-footer",
					children: "Footer"
				}),
				/* @__PURE__ */ jsx("textarea", {
					id: "mi-footer",
					rows: 3,
					maxLength: 500,
					value: signature,
					onChange: (e) => setSignature(e.target.value)
				}),
				/* @__PURE__ */ jsxs("label", {
					htmlFor: "mi-marketing",
					style: {
						display: "flex",
						alignItems: "center",
						gap: 8
					},
					children: [/* @__PURE__ */ jsx("input", {
						id: "mi-marketing",
						type: "checkbox",
						checked: allowedForMarketing,
						onChange: (e) => setAllowedForMarketing(e.target.checked)
					}), "Allowed for marketing"]
				}),
				/* @__PURE__ */ jsx("p", {
					className: "em-sub",
					children: "Email Marketing campaigns can be sent from this Mail ID (through Amazon SES). Off by default. Keep support@ off to protect its reputation."
				}),
				error && /* @__PURE__ */ jsx("div", {
					className: "mi-error",
					role: "alert",
					children: error
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "mi-actions",
					children: [/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "em-btn em-btn-ghost",
						onClick: onClose,
						disabled: save.isPending,
						children: "Cancel"
					}), /* @__PURE__ */ jsx("button", {
						type: "submit",
						className: "em-btn em-btn-primary",
						disabled: !ok || save.isPending,
						children: save.isPending ? "Saving…" : "Save changes"
					})]
				})
			]
		})
	});
}
function ConfirmDeactivate({ mailbox, onClose, onDone }) {
	const [error, setError] = useState("");
	const off = useMutation({
		mutationFn: () => mailIdsApi.update(mailbox.id, { isActive: false }),
		onSuccess: (res) => onDone(res.mailbox),
		onError: (err) => setError(apiMessage(err))
	});
	return /* @__PURE__ */ jsx(Modal, {
		title: "Deactivate this mail ID?",
		onClose: off.isPending ? () => {} : onClose,
		children: /* @__PURE__ */ jsxs("div", {
			className: "mi-form",
			children: [
				/* @__PURE__ */ jsxs("p", { children: [
					"Admins will stop seeing ",
					/* @__PURE__ */ jsx("b", { children: mailbox.address }),
					" in the Email module and no new mail will be imported. Mail already stored is kept, and you can reactivate it any time."
				] }),
				error && /* @__PURE__ */ jsx("div", {
					className: "mi-error",
					role: "alert",
					children: error
				}),
				/* @__PURE__ */ jsxs("div", {
					className: "mi-actions",
					children: [/* @__PURE__ */ jsx("button", {
						type: "button",
						className: "em-btn em-btn-ghost",
						onClick: onClose,
						disabled: off.isPending,
						children: "Cancel"
					}), /* @__PURE__ */ jsx("button", {
						type: "button",
						className: "em-btn mi-danger",
						onClick: () => off.mutate(),
						disabled: off.isPending,
						children: off.isPending ? "Deactivating…" : "Deactivate"
					})]
				})
			]
		})
	});
}
function SyncCell({ m }) {
	if (!m.isActive) return /* @__PURE__ */ jsx("span", {
		className: "em-sub",
		children: "Not syncing"
	});
	if (m.lastSyncError) return /* @__PURE__ */ jsxs("div", { children: [
		/* @__PURE__ */ jsx("span", {
			className: "mi-sync-err",
			children: "Last sync failed"
		}),
		/* @__PURE__ */ jsx("div", {
			className: "mi-errmsg",
			title: m.lastSyncError,
			children: m.lastSyncError
		}),
		m.lastSyncAt && /* @__PURE__ */ jsxs("div", {
			className: "em-sub",
			children: ["Last OK ", ago(m.lastSyncAt)]
		})
	] });
	if (!m.lastSyncAt) return /* @__PURE__ */ jsx("span", {
		className: "em-sub",
		children: m.firstSyncPending ? "First sync pending…" : "Not synced yet"
	});
	return /* @__PURE__ */ jsx("span", {
		title: fmtFull(m.lastSyncAt),
		children: ago(m.lastSyncAt)
	});
}
function MailIdsSettings() {
	const qc = useQueryClient();
	const [dialog, setDialog] = useState(null);
	const [toast, setToast] = useState("");
	const [rowError, setRowError] = useState("");
	const toastTimer = useRef(null);
	const listQ = useQuery({
		queryKey: ["mail-ids"],
		queryFn: mailIdsApi.list,
		refetchInterval: 3e4,
		staleTime: 0
	});
	const mailboxes = listQ.data?.mailboxes || [];
	const domain = listQ.data?.domain || "humancareconnect.co";
	useEffect(() => () => clearTimeout(toastTimer.current), []);
	const refresh = () => {
		qc.invalidateQueries({ queryKey: ["mail-ids"] });
		qc.invalidateQueries({ queryKey: ["email", "mailboxes"] });
	};
	const done = (message) => {
		setDialog(null);
		setRowError("");
		setToast(message);
		clearTimeout(toastTimer.current);
		toastTimer.current = setTimeout(() => setToast(""), 3500);
		refresh();
	};
	const reactivate = useMutation({
		mutationFn: (m) => mailIdsApi.update(m.id, { isActive: true }),
		onSuccess: (res) => done(`${res.mailbox.address} is active again.`),
		onError: (err) => setRowError(apiMessage(err))
	});
	return /* @__PURE__ */ jsxs("div", {
		className: "em-root mi-page",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "mi-top",
				children: [/* @__PURE__ */ jsxs("div", { children: [
					/* @__PURE__ */ jsxs(Link, {
						to: `${EMAIL_BASE}/inbox`,
						className: "mi-back",
						children: [/* @__PURE__ */ jsx(Icon, {
							name: "back",
							size: 16
						}), " Back to Email"]
					}),
					/* @__PURE__ */ jsx("h1", { children: "Mail IDs" }),
					/* @__PURE__ */ jsx("p", {
						className: "em-sub",
						children: "Company mailboxes used in the Email module. Only Super Admins can see this page."
					})
				] }), /* @__PURE__ */ jsx("button", {
					type: "button",
					className: "em-btn em-btn-primary",
					onClick: () => setDialog({ kind: "add" }),
					children: "+ Add mail ID"
				})]
			}),
			rowError && /* @__PURE__ */ jsx("div", {
				className: "mi-error",
				role: "alert",
				children: rowError
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "mi-card",
				children: [
					listQ.isLoading && /* @__PURE__ */ jsx("div", {
						className: "em-empty",
						children: "Loading…"
					}),
					listQ.isError && /* @__PURE__ */ jsx("div", {
						className: "em-empty em-err",
						children: apiMessage(listQ.error, "Could not load mail IDs.")
					}),
					listQ.isSuccess && !mailboxes.length && /* @__PURE__ */ jsx("div", {
						className: "em-empty",
						children: "No mail IDs yet. Add the first one."
					}),
					mailboxes.length > 0 && /* @__PURE__ */ jsxs("div", {
						className: "mi-table",
						role: "table",
						"aria-label": "Mail IDs",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "mi-tr mi-th",
							role: "row",
							children: [
								/* @__PURE__ */ jsx("span", {
									role: "columnheader",
									children: "Mail ID"
								}),
								/* @__PURE__ */ jsx("span", {
									role: "columnheader",
									children: "Status"
								}),
								/* @__PURE__ */ jsx("span", {
									role: "columnheader",
									children: "Last sync"
								}),
								/* @__PURE__ */ jsx("span", {
									role: "columnheader",
									className: "mi-num",
									children: "Mail"
								}),
								/* @__PURE__ */ jsx("span", { role: "columnheader" })
							]
						}), mailboxes.map((m) => /* @__PURE__ */ jsxs("div", {
							className: `mi-tr${m.isActive ? "" : " off"}`,
							role: "row",
							children: [
								/* @__PURE__ */ jsxs("span", {
									role: "cell",
									className: "mi-id",
									children: [/* @__PURE__ */ jsx("span", {
										className: "em-box-dot",
										style: { background: m.color }
									}), /* @__PURE__ */ jsxs("span", { children: [/* @__PURE__ */ jsx("b", { children: m.displayName }), /* @__PURE__ */ jsx("small", { children: m.address })] })]
								}),
								/* @__PURE__ */ jsxs("span", {
									role: "cell",
									children: [/* @__PURE__ */ jsx("span", {
										className: `em-tag ${m.isActive ? "mi-on" : "mi-off"}`,
										children: m.isActive ? "Active" : "Inactive"
									}), m.allowedForMarketing && /* @__PURE__ */ jsx("span", {
										className: "em-tag mi-on",
										style: { marginLeft: 6 },
										children: "Marketing"
									})]
								}),
								/* @__PURE__ */ jsx("span", {
									role: "cell",
									children: /* @__PURE__ */ jsx(SyncCell, { m })
								}),
								/* @__PURE__ */ jsx("span", {
									role: "cell",
									className: "mi-num",
									children: m.messageCount
								}),
								/* @__PURE__ */ jsxs("span", {
									role: "cell",
									className: "mi-row-actions",
									children: [/* @__PURE__ */ jsx("button", {
										type: "button",
										className: "em-btn em-btn-ghost",
										onClick: () => setDialog({
											kind: "edit",
											mailbox: m
										}),
										children: "Edit"
									}), m.isActive ? /* @__PURE__ */ jsx("button", {
										type: "button",
										className: "em-btn em-btn-ghost",
										onClick: () => setDialog({
											kind: "off",
											mailbox: m
										}),
										children: "Deactivate"
									}) : /* @__PURE__ */ jsx("button", {
										type: "button",
										className: "em-btn em-btn-ghost",
										onClick: () => reactivate.mutate(m),
										disabled: reactivate.isPending,
										children: reactivate.isPending && reactivate.variables?.id === m.id ? "Checking…" : "Reactivate"
									})]
								})
							]
						}, m.id))]
					})
				]
			}),
			/* @__PURE__ */ jsx(TrackingSettingsCard, {}),
			dialog?.kind === "add" && /* @__PURE__ */ jsx(AddModal, {
				domain,
				onClose: () => setDialog(null),
				onAdded: (m) => done(`${m.address} added. Mail is being imported.`)
			}),
			dialog?.kind === "edit" && /* @__PURE__ */ jsx(EditModal, {
				mailbox: dialog.mailbox,
				onClose: () => setDialog(null),
				onSaved: (m) => done(`${m.address} updated.`)
			}),
			dialog?.kind === "off" && /* @__PURE__ */ jsx(ConfirmDeactivate, {
				mailbox: dialog.mailbox,
				onClose: () => setDialog(null),
				onDone: (m) => done(`${m.address} deactivated.`)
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
export { MailIdsSettings as default };
