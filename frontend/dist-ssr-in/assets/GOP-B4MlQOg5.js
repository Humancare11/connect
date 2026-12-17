import { t as api } from "./api-Hy3yifFV.js";
import { O as useAdmin, f as useConfirm, p as useToast } from "../entry-server.js";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Fragment as Fragment$1, jsx, jsxs } from "react/jsx-runtime";
import { flushSync } from "react-dom";
import { ChevronDown, EllipsisVertical, FileText } from "lucide-react";
//#region src/pages/admin/GOP.jsx
var LOGO_SRC = "/humancare-logo.png";
var ISSUER = {
	footerAddress: "4 Peddlers Row, 1091 Newark, DE 19702, USA",
	phone: "+1 (302) 303-9993",
	email: "support@humancareconnect.co"
};
var CURRENCY_OPTIONS = [
	{
		code: "usd",
		label: "USD ($)",
		symbol: "$"
	},
	{
		code: "eur",
		label: "EUR (€)",
		symbol: "€"
	},
	{
		code: "gbp",
		label: "GBP (£)",
		symbol: "£"
	}
];
var CASE_TYPE_OPTIONS = [
	"House Call Visit",
	"Teleconsultation",
	"In-Clinic"
];
var DEFAULT_CASE_TYPE = CASE_TYPE_OPTIONS[0];
var DEFAULT_REQUESTED_SERVICE = "House call visit by a General Practitioner (GP) doctor to examine the patient at the location indicated above.";
var REQUIRED_DOCS = ["Medical report confirming examination of the patient and services rendered.", "Copy of any prescription issued to the patient (if applicable)."];
var HISTORY_PAGE_SIZE = 8;
function currencySymbol(code) {
	return CURRENCY_OPTIONS.find((option) => option.code === code)?.symbol || String(code || "").toUpperCase();
}
function formatMoney(amountCents, currency = "usd") {
	const code = String(currency || "usd").toUpperCase();
	try {
		return ((amountCents || 0) / 100).toLocaleString("en-US", {
			style: "currency",
			currency: code
		});
	} catch {
		return `${code} ${((amountCents || 0) / 100).toFixed(2)}`;
	}
}
function formatDate(value) {
	if (!value) return "-";
	return new Date(value).toLocaleString("en-IN", {
		day: "2-digit",
		month: "short",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit"
	});
}
function formatDocDateLong(value) {
	if (!value) return "—";
	const d = new Date(value);
	if (Number.isNaN(d.getTime())) return "—";
	return d.toLocaleDateString("en-US", {
		month: "long",
		day: "numeric",
		year: "numeric"
	});
}
function formatDob(value) {
	if (!value) return "—";
	const d = new Date(value);
	if (Number.isNaN(d.getTime())) return "—";
	return `${String(d.getUTCDate()).padStart(2, "0")}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${d.getUTCFullYear()}`;
}
function useGopLayout(ref) {
	const [layout, setLayout] = useState("wide");
	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return void 0;
		const desktopShell = window.matchMedia("(min-width: 769px)");
		const measure = () => {
			const width = el.getBoundingClientRect().width;
			let next = "narrow";
			if (width >= 960) next = "wide";
			else if (width >= 700 && desktopShell.matches) next = "mid";
			else if (width < 520) next = "xs";
			setLayout((prev) => prev === next ? prev : next);
		};
		measure();
		const observer = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
		observer?.observe(el);
		desktopShell.addEventListener("change", measure);
		return () => {
			observer?.disconnect();
			desktopShell.removeEventListener("change", measure);
		};
	}, [ref]);
	return layout;
}
function GopSection({ n, title, collapsible, open, onToggle, children }) {
	const bodyId = `gop-section-${n}-body`;
	const expanded = !collapsible || open;
	return /* @__PURE__ */ jsxs("section", {
		className: `gop-doc__section${collapsible ? " gop-sec--acc" : ""}${expanded ? " is-open" : ""}`,
		"data-gop-section": n,
		children: [collapsible ? /* @__PURE__ */ jsx("h2", {
			className: "gop-acc__heading",
			children: /* @__PURE__ */ jsxs("button", {
				type: "button",
				className: "gop-acc__btn",
				"aria-expanded": expanded,
				"aria-controls": bodyId,
				onClick: () => onToggle(n),
				children: [/* @__PURE__ */ jsxs("span", { children: [
					n,
					". ",
					title
				] }), /* @__PURE__ */ jsx(ChevronDown, {
					className: "gop-acc__chevron",
					size: 18,
					"aria-hidden": "true"
				})]
			})
		}) : /* @__PURE__ */ jsxs("p", {
			className: "gop-doc__caption",
			children: [
				n,
				". ",
				title
			]
		}), /* @__PURE__ */ jsx("div", {
			id: bodyId,
			className: "gop-sec__body",
			hidden: !expanded,
			children
		})]
	});
}
function EmailFlag({ gop, showReason }) {
	if (gop.emailed) return /* @__PURE__ */ jsxs("span", {
		className: "gop-email-flag gop-email-flag--sent",
		title: `Emailed to ${gop.providerEmail}`,
		children: ["✓ emailed ", formatDate(gop.emailedAt)]
	});
	if (gop.emailError) return /* @__PURE__ */ jsxs("span", {
		className: "gop-email-flag",
		title: gop.emailError,
		children: ["⚠ email failed", showReason && /* @__PURE__ */ jsx("span", {
			className: "gop-email-flag__reason",
			children: gop.emailError
		})]
	});
	return /* @__PURE__ */ jsx("span", {
		className: "gop-email-flag gop-email-flag--muted",
		title: "Not emailed to the provider yet",
		children: "not emailed"
	});
}
function RowMenu({ gop, open, setOpenId, onDownload, onSend, downloading, sendBusy }) {
	const triggerRef = useRef(null);
	const menuRef = useRef(null);
	const menuId = `gop-menu-${gop._id}`;
	useEffect(() => {
		if (!open) return void 0;
		menuRef.current?.querySelector("[role=\"menuitem\"]:not(:disabled)")?.focus();
		const onPointerDown = (event) => {
			if (menuRef.current?.contains(event.target) || triggerRef.current?.contains(event.target)) return;
			setOpenId("");
		};
		document.addEventListener("pointerdown", onPointerDown);
		return () => document.removeEventListener("pointerdown", onPointerDown);
	}, [open, setOpenId]);
	const close = (restoreFocus) => {
		setOpenId("");
		if (restoreFocus) triggerRef.current?.focus();
	};
	const onKeyDown = (event) => {
		if (event.key === "Escape") {
			event.preventDefault();
			close(true);
		} else if (event.key === "Tab") setOpenId("");
		else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
			event.preventDefault();
			const items = Array.from(menuRef.current?.querySelectorAll("[role=\"menuitem\"]:not(:disabled)") || []);
			if (!items.length) return;
			items[(items.indexOf(document.activeElement) + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "gop-menu-wrap",
		children: [/* @__PURE__ */ jsx("button", {
			ref: triggerRef,
			type: "button",
			className: "gop-menu-btn",
			"aria-haspopup": "menu",
			"aria-expanded": open,
			"aria-controls": open ? menuId : void 0,
			"aria-label": `Actions for GOP ${gop.gopNumber}`,
			onClick: () => setOpenId(open ? "" : gop._id),
			children: /* @__PURE__ */ jsx(EllipsisVertical, {
				size: 20,
				"aria-hidden": "true"
			})
		}), open && /* @__PURE__ */ jsxs("div", {
			id: menuId,
			ref: menuRef,
			className: "gop-menu",
			role: "menu",
			"aria-label": `GOP ${gop.gopNumber} actions`,
			onKeyDown,
			children: [/* @__PURE__ */ jsx("button", {
				type: "button",
				role: "menuitem",
				className: "gop-menu__item",
				disabled: downloading,
				onClick: () => {
					close(true);
					onDownload(gop._id);
				},
				children: downloading ? "Preparing…" : "Download"
			}), /* @__PURE__ */ jsx("button", {
				type: "button",
				role: "menuitem",
				className: "gop-menu__item",
				disabled: sendBusy,
				onClick: () => {
					close(true);
					onSend(gop);
				},
				children: gop.emailed ? "Resend" : "Send Email"
			})]
		})]
	});
}
function GOP() {
	const toast = useToast();
	const confirm = useConfirm();
	const { admin } = useAdmin();
	const pageRef = useRef(null);
	const layout = useGopLayout(pageRef);
	const [openSections, setOpenSections] = useState({ 1: true });
	const [menuOpenId, setMenuOpenId] = useState("");
	const [caseType, setCaseType] = useState(DEFAULT_CASE_TYPE);
	const [patientName, setPatientName] = useState("");
	const [patientDob, setPatientDob] = useState("");
	const [patientPhone, setPatientPhone] = useState("");
	const [patientLocation, setPatientLocation] = useState("");
	const [patientComplaint, setPatientComplaint] = useState("");
	const [requestedService, setRequestedService] = useState(DEFAULT_REQUESTED_SERVICE);
	const [providerName, setProviderName] = useState("");
	const [providerContact, setProviderContact] = useState("");
	const [providerAddress, setProviderAddress] = useState("");
	const [providerEmail, setProviderEmail] = useState("");
	const [amount, setAmount] = useState("");
	const [currency, setCurrency] = useState("usd");
	const [authorizedByName, setAuthorizedByName] = useState(admin?.name || "");
	const [submitting, setSubmitting] = useState(false);
	const submitLock = useRef(false);
	const [error, setError] = useState("");
	const [created, setCreated] = useState(null);
	const [history, setHistory] = useState([]);
	const [historyLoading, setHistoryLoading] = useState(true);
	const [historyPage, setHistoryPage] = useState(1);
	const [historyTotalPages, setHistoryTotalPages] = useState(1);
	const [historyTotal, setHistoryTotal] = useState(0);
	const [searchInput, setSearchInput] = useState("");
	const [totalGenerated, setTotalGenerated] = useState(0);
	const [downloadingId, setDownloadingId] = useState("");
	const [resendingId, setResendingId] = useState("");
	const [resendError, setResendError] = useState("");
	const fetchHistory = (overrides = {}) => {
		const page = overrides.page ?? historyPage;
		const q = overrides.q ?? searchInput;
		setHistoryLoading(true);
		const params = {
			page,
			limit: HISTORY_PAGE_SIZE
		};
		if (q.trim()) params.q = q.trim();
		api.get("/api/admin/gop", { params }).then((res) => {
			setHistory(res.data.gops || []);
			setHistoryPage(res.data.page || page);
			setHistoryTotalPages(res.data.totalPages || 1);
			setHistoryTotal(res.data.total ?? 0);
		}).catch(() => {
			setHistory([]);
			setHistoryTotalPages(1);
			setHistoryTotal(0);
		}).finally(() => setHistoryLoading(false));
	};
	const goToHistoryPage = (page) => {
		const target = Math.min(Math.max(1, page), historyTotalPages);
		if (target === historyPage || historyLoading) return;
		fetchHistory({ page: target });
	};
	const fetchTotalGenerated = () => {
		api.get("/api/admin/gop", { params: { limit: 1 } }).then((res) => setTotalGenerated(res.data.total || 0)).catch(() => {});
	};
	const isFirstHistoryFetch = useRef(true);
	useEffect(() => {
		if (isFirstHistoryFetch.current) {
			isFirstHistoryFetch.current = false;
			fetchHistory({ page: 1 });
			fetchTotalGenerated();
			return;
		}
		const timer = setTimeout(() => {
			fetchHistory({ page: 1 });
		}, 350);
		return () => clearTimeout(timer);
	}, [searchInput]);
	const amountCentsPreview = (() => {
		const value = Number(amount);
		if (!Number.isFinite(value) || value <= 0) return 0;
		return Math.round(value * 100);
	})();
	const canSubmit = !submitting && patientName.trim() !== "" && providerName.trim() !== "" && providerEmail.trim() !== "" && authorizedByName.trim() !== "" && amountCentsPreview > 0;
	const resetForm = () => {
		setCaseType(DEFAULT_CASE_TYPE);
		setPatientName("");
		setPatientDob("");
		setPatientPhone("");
		setPatientLocation("");
		setPatientComplaint("");
		setRequestedService(DEFAULT_REQUESTED_SERVICE);
		setProviderName("");
		setProviderContact("");
		setProviderAddress("");
		setProviderEmail("");
		setAmount("");
		setCurrency("usd");
		setAuthorizedByName(admin?.name || "");
	};
	const submit = async (event) => {
		event.preventDefault();
		if (submitLock.current) return;
		submitLock.current = true;
		setError("");
		setCreated(null);
		setSubmitting(true);
		try {
			setCreated((await api.post("/api/admin/gop", {
				caseType,
				patientName,
				patientDob,
				patientPhone,
				patientLocation,
				patientComplaint,
				requestedService,
				providerName,
				providerContact,
				providerAddress,
				providerEmail,
				amount,
				currency,
				authorizedByName
			})).data.gop);
			resetForm();
			fetchHistory({ page: 1 });
			fetchTotalGenerated();
		} catch (err) {
			setError(err.response?.data?.msg || "Failed to generate the Guarantee of Payment.");
		} finally {
			submitLock.current = false;
			setSubmitting(false);
		}
	};
	const download = async (id) => {
		setDownloadingId(id);
		try {
			const res = await api.get(`/api/admin/gop/${id}/download`);
			if (res.data?.url) window.open(res.data.url, "_blank", "noopener,noreferrer");
		} catch (err) {
			toast.error(err.response?.data?.msg || "Failed to generate download link.");
		} finally {
			setDownloadingId("");
		}
	};
	const sendEmail = async (gop) => {
		if (resendingId) return false;
		setResendError("");
		if (!String(gop.providerEmail || "").trim()) {
			setResendError(`GOP ${gop.gopNumber} has no provider email address, so it cannot be sent.`);
			return false;
		}
		if (!await confirm({
			title: gop.emailed ? "Resend GOP email?" : "Send GOP email?",
			message: `GOP ${gop.gopNumber} will be emailed to ${gop.providerEmail}.`,
			confirmText: gop.emailed ? "Resend Email" : "Send Email"
		})) return false;
		setResendingId(gop._id);
		try {
			await api.post(`/api/admin/gop/${gop._id}/resend-email`);
			toast.success(`GOP ${gop.gopNumber} emailed to ${gop.providerEmail}.`);
			fetchHistory();
			return true;
		} catch (err) {
			setResendError(err.response?.data?.msg || "Failed to send the email.");
			return false;
		} finally {
			setResendingId("");
		}
	};
	const issueDateLabel = formatDocDateLong(Date.now());
	const amountDisplayPreview = formatMoney(amountCentsPreview, currency);
	const providerNamePreview = providerName.trim() || "the provider";
	const isCompact = layout === "narrow" || layout === "xs";
	const collapsibleFor = (n) => isCompact ? true : layout === "mid" ? n === 2 || n === 3 : false;
	const toggleSection = (n) => setOpenSections((prev) => ({
		...prev,
		[n]: !prev[n]
	}));
	const sectionProps = (n, title) => ({
		n,
		title,
		collapsible: collapsibleFor(n),
		open: Boolean(openSections[n]),
		onToggle: toggleSection
	});
	const revealFirstInvalidSection = (event) => {
		const sectionEl = (event.currentTarget.form?.querySelector(":invalid"))?.closest("[data-gop-section]");
		if (!sectionEl) return;
		const n = Number(sectionEl.dataset.gopSection);
		if (collapsibleFor(n) && !openSections[n]) flushSync(() => setOpenSections((prev) => ({
			...prev,
			[n]: true
		})));
	};
	return /* @__PURE__ */ jsxs("div", {
		ref: pageRef,
		className: `gop-page gop-page--${layout}${isCompact ? " gop-page--compact" : ""}`,
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "gop-toolbar",
				children: [/* @__PURE__ */ jsx("p", {
					className: "gop-eyebrow",
					children: "Cases · Guarantee of Payment"
				}), /* @__PURE__ */ jsx("div", {
					className: "gop-metrics",
					children: /* @__PURE__ */ jsxs("div", {
						className: "gop-metric",
						children: [/* @__PURE__ */ jsx("span", { children: "Total Generated" }), /* @__PURE__ */ jsx("strong", {
							className: "gop-metric__value",
							children: totalGenerated
						})]
					})
				})]
			}),
			/* @__PURE__ */ jsxs("form", {
				onSubmit: submit,
				className: "gop-doc",
				children: [
					/* @__PURE__ */ jsxs("header", {
						className: "gop-doc__masthead",
						children: [
							/* @__PURE__ */ jsx("img", {
								decoding: "async",
								className: "gop-doc__logo",
								src: LOGO_SRC,
								alt: "Humancare Connect",
								onError: (event) => {
									event.currentTarget.style.visibility = "hidden";
								}
							}),
							/* @__PURE__ */ jsx("h1", {
								className: "gop-doc__title",
								children: "CASE INITIATION & PAYMENT AUTHORIZATION"
							}),
							/* @__PURE__ */ jsxs("p", {
								className: "gop-doc__subtitle",
								children: [/* @__PURE__ */ jsx("select", {
									className: "gop-input gop-select gop-input--inline",
									value: caseType,
									onChange: (event) => setCaseType(event.target.value),
									"aria-label": "Case type",
									children: CASE_TYPE_OPTIONS.map((option) => /* @__PURE__ */ jsx("option", {
										value: option,
										children: option
									}, option))
								}), /* @__PURE__ */ jsx("span", { children: " — Authorization to Proceed" })]
							})
						]
					}),
					/* @__PURE__ */ jsx("div", {
						className: "gop-doc__rule",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ jsx("table", {
						className: "gop-table",
						children: /* @__PURE__ */ jsxs("tbody", { children: [
							/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", { children: "Date Issued" }), /* @__PURE__ */ jsx("td", {
								className: "gop-cell-printed",
								children: issueDateLabel
							})] }),
							/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", { children: "Case Type" }), /* @__PURE__ */ jsx("td", {
								className: "gop-cell-printed",
								children: caseType || DEFAULT_CASE_TYPE
							})] }),
							/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", { children: "Status" }), /* @__PURE__ */ jsx("td", {
								className: "gop-cell-printed",
								children: /* @__PURE__ */ jsx("span", {
									className: "gop-status",
									children: "AUTHORIZED"
								})
							})] })
						] })
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "gop-doc__cols",
						children: [/* @__PURE__ */ jsxs("div", {
							className: "gop-doc__col gop-doc__col--a",
							children: [
								/* @__PURE__ */ jsx(GopSection, {
									...sectionProps(1, "Patient Information"),
									children: /* @__PURE__ */ jsx("table", {
										className: "gop-table",
										children: /* @__PURE__ */ jsxs("tbody", { children: [
											/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", { children: "Name" }), /* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("input", {
												type: "text",
												className: "gop-input",
												maxLength: 120,
												value: patientName,
												onChange: (event) => setPatientName(event.target.value),
												placeholder: "Full name",
												"aria-label": "Patient name",
												required: true
											}) })] }),
											/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", { children: "Date of Birth" }), /* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("input", {
												type: "date",
												className: "gop-input",
												value: patientDob,
												onChange: (event) => setPatientDob(event.target.value),
												"aria-label": "Patient date of birth"
											}) })] }),
											/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", { children: "Telephone" }), /* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("input", {
												type: "tel",
												className: "gop-input",
												maxLength: 40,
												value: patientPhone,
												onChange: (event) => setPatientPhone(event.target.value),
												placeholder: "+1 555 000 0000",
												"aria-label": "Patient telephone"
											}) })] }),
											/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", { children: "Patient Location" }), /* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("input", {
												type: "text",
												className: "gop-input",
												maxLength: 200,
												value: patientLocation,
												onChange: (event) => setPatientLocation(event.target.value),
												placeholder: "Hotel, address, or resort name",
												"aria-label": "Patient location"
											}) })] })
										] })
									})
								}),
								/* @__PURE__ */ jsx(GopSection, {
									...sectionProps(2, "Patient Complaint"),
									children: /* @__PURE__ */ jsx("textarea", {
										className: "gop-input gop-textarea",
										rows: 2,
										maxLength: 1e3,
										value: patientComplaint,
										onChange: (event) => setPatientComplaint(event.target.value),
										placeholder: "Describe the patient's complaint / reason for the visit.",
										"aria-label": "Patient complaint"
									})
								}),
								/* @__PURE__ */ jsx(GopSection, {
									...sectionProps(3, "Requested Service"),
									children: /* @__PURE__ */ jsx("textarea", {
										className: "gop-input gop-textarea",
										rows: 2,
										maxLength: 1e3,
										value: requestedService,
										onChange: (event) => setRequestedService(event.target.value),
										placeholder: DEFAULT_REQUESTED_SERVICE,
										"aria-label": "Requested service"
									})
								})
							]
						}), /* @__PURE__ */ jsxs("div", {
							className: "gop-doc__col gop-doc__col--b",
							children: [
								/* @__PURE__ */ jsx(GopSection, {
									...sectionProps(4, "Service Provider"),
									children: /* @__PURE__ */ jsx("table", {
										className: "gop-table",
										children: /* @__PURE__ */ jsxs("tbody", { children: [
											/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", { children: "Provider" }), /* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("input", {
												type: "text",
												className: "gop-input",
												maxLength: 120,
												value: providerName,
												onChange: (event) => setProviderName(event.target.value),
												placeholder: "Doctor / clinic name",
												"aria-label": "Provider name",
												required: true
											}) })] }),
											/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", { children: "Contact" }), /* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("input", {
												type: "tel",
												className: "gop-input",
												maxLength: 60,
												value: providerContact,
												onChange: (event) => setProviderContact(event.target.value),
												placeholder: "+1 555 000 0000",
												"aria-label": "Provider contact"
											}) })] }),
											/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", { children: "Clinic Address" }), /* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("input", {
												type: "text",
												className: "gop-input",
												maxLength: 200,
												value: providerAddress,
												onChange: (event) => setProviderAddress(event.target.value),
												placeholder: "Clinic street address",
												"aria-label": "Clinic address"
											}) })] }),
											/* @__PURE__ */ jsxs("tr", { children: [/* @__PURE__ */ jsx("th", { children: "Email" }), /* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx("input", {
												type: "email",
												className: "gop-input",
												maxLength: 254,
												value: providerEmail,
												onChange: (event) => setProviderEmail(event.target.value),
												placeholder: "provider@example.com",
												"aria-label": "Provider email",
												required: true
											}) })] })
										] })
									})
								}),
								/* @__PURE__ */ jsxs(GopSection, {
									...sectionProps(5, "Payment Authorization"),
									children: [
										/* @__PURE__ */ jsxs("div", {
											className: "gop-amount-row",
											children: [
												/* @__PURE__ */ jsxs("span", {
													className: "gop-amount-row__label",
													children: [
														"Agreed Payment for ",
														caseType || DEFAULT_CASE_TYPE,
														":"
													]
												}),
												/* @__PURE__ */ jsxs("div", {
													className: "gop-amount",
													children: [/* @__PURE__ */ jsx("span", {
														className: "gop-amount__prefix",
														children: currencySymbol(currency)
													}), /* @__PURE__ */ jsx("input", {
														type: "number",
														className: "gop-input gop-input--flush gop-amount__input",
														min: "0",
														step: "0.01",
														value: amount,
														onChange: (event) => setAmount(event.target.value),
														placeholder: "0.00",
														"aria-label": "Agreed payment amount",
														required: true
													})]
												}),
												/* @__PURE__ */ jsx("select", {
													className: "gop-input gop-select gop-amount__currency",
													value: currency,
													onChange: (event) => setCurrency(event.target.value),
													"aria-label": "Currency",
													children: CURRENCY_OPTIONS.map((option) => /* @__PURE__ */ jsx("option", {
														value: option.code,
														children: option.label
													}, option.code))
												})
											]
										}),
										/* @__PURE__ */ jsxs("p", {
											className: "gop-doc__terms",
											children: [
												"Humancare Connect, Inc. is authorized to pay ",
												providerNamePreview,
												" only for the service described above, at the agreed amount of ",
												amountDisplayPreview,
												". No additional or extra payment is authorized without prior written pre-approval from Humancare Connect, Inc."
											]
										}),
										/* @__PURE__ */ jsxs("p", {
											className: "gop-doc__terms",
											children: [
												"Payment of ",
												amountDisplayPreview,
												" will be made to ",
												providerNamePreview,
												" ",
												"immediately upon completion of the service, via payment link, once the required documentation described below has been received."
											]
										})
									]
								}),
								/* @__PURE__ */ jsx(GopSection, {
									...sectionProps(6, "Required Documentation for Payment Release"),
									children: /* @__PURE__ */ jsx("ol", {
										className: "gop-doclist",
										children: REQUIRED_DOCS.map((item) => /* @__PURE__ */ jsx("li", { children: item }, item))
									})
								})
							]
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "gop-doc__bottom",
						children: [/* @__PURE__ */ jsxs(GopSection, {
							...sectionProps(7, "Issuer"),
							children: [
								/* @__PURE__ */ jsx("p", {
									className: "gop-doc__issuer-label",
									children: "Authorized by:"
								}),
								/* @__PURE__ */ jsx("input", {
									type: "text",
									className: "gop-input gop-doc__issuer-input",
									maxLength: 120,
									value: authorizedByName,
									onChange: (event) => setAuthorizedByName(event.target.value),
									placeholder: "Full name",
									"aria-label": "Authorized by",
									required: true
								}),
								/* @__PURE__ */ jsx("p", {
									className: "gop-doc__issuer-company",
									children: "Humancare Connect, Inc."
								})
							]
						}), /* @__PURE__ */ jsxs("div", {
							className: "gop-doc__actions",
							children: [
								error && /* @__PURE__ */ jsx("div", {
									className: "gop-alert",
									role: "alert",
									children: error
								}),
								/* @__PURE__ */ jsx("small", {
									className: "gop-hint",
									children: "The GOP is generated only — it is not emailed automatically. Use “Send Email” on the generated GOP to email it to the provider."
								}),
								/* @__PURE__ */ jsxs("button", {
									className: "gop-btn gop-btn--generate",
									type: "submit",
									disabled: !canSubmit,
									"aria-busy": submitting,
									onClick: revealFirstInvalidSection,
									children: [submitting ? /* @__PURE__ */ jsx("span", {
										className: "gop-spinner",
										"aria-hidden": "true"
									}) : /* @__PURE__ */ jsx(FileText, {
										size: 16,
										"aria-hidden": "true"
									}), submitting ? "Generating…" : "Generate GOP"]
								})
							]
						})]
					}),
					/* @__PURE__ */ jsxs("footer", {
						className: "gop-doc__foot",
						children: [
							"Humancare Connect \xA0|\xA0 24/7 Support: ",
							ISSUER.email,
							" ",
							"\xA0|\xA0 ",
							ISSUER.footerAddress,
							" \xA0|\xA0 ",
							ISSUER.phone
						]
					})
				]
			}),
			created && /* @__PURE__ */ jsxs("div", {
				className: "gop-banner",
				role: "status",
				children: [
					/* @__PURE__ */ jsx("span", {
						className: "gop-banner__icon",
						"aria-hidden": "true",
						children: "✓"
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "gop-banner__body",
						children: [/* @__PURE__ */ jsxs("strong", {
							className: "gop-banner__title",
							children: [
								"GOP ",
								created.gopNumber,
								" created"
							]
						}), /* @__PURE__ */ jsxs("span", {
							className: "gop-banner__meta",
							children: [
								formatMoney(created.amountCents, created.currency),
								" ·",
								" ",
								created.emailed ? "emailed to the provider" : "not emailed — send it when you're ready"
							]
						})]
					}),
					/* @__PURE__ */ jsxs("div", {
						className: "gop-banner__actions",
						children: [
							created._id && /* @__PURE__ */ jsxs("button", {
								className: "gop-btn gop-btn--ghost gop-btn--sm gop-btn--accent",
								type: "button",
								disabled: Boolean(resendingId),
								onClick: async () => {
									if (await sendEmail(created)) setCreated((prev) => prev && prev._id === created._id ? {
										...prev,
										emailed: true
									} : prev);
								},
								children: [resendingId === created._id && /* @__PURE__ */ jsx("span", {
									className: "gop-spinner gop-spinner--dark",
									"aria-hidden": "true"
								}), resendingId === created._id ? "Sending…" : created.emailed ? "Resend Email" : "Send Email"]
							}),
							created._id && /* @__PURE__ */ jsx("button", {
								className: "gop-btn gop-btn--ghost gop-btn--sm",
								type: "button",
								disabled: downloadingId === created._id,
								onClick: () => download(created._id),
								children: downloadingId === created._id ? "Preparing…" : "Download PDF"
							}),
							/* @__PURE__ */ jsx("button", {
								className: "gop-icon-btn",
								type: "button",
								onClick: () => setCreated(null),
								"aria-label": "Dismiss",
								children: "×"
							})
						]
					})
				]
			}),
			/* @__PURE__ */ jsxs("section", {
				className: "gop-card",
				children: [
					/* @__PURE__ */ jsxs("div", {
						className: "gop-card__head",
						children: [
							/* @__PURE__ */ jsxs("div", {
								className: "gop-card__title",
								children: [/* @__PURE__ */ jsx("p", {
									className: "gop-eyebrow",
									children: "History"
								}), /* @__PURE__ */ jsx("h2", { children: "Recent GOPs" })]
							}),
							/* @__PURE__ */ jsxs("label", {
								className: "gop-search",
								htmlFor: "gop-history-search",
								children: [/* @__PURE__ */ jsxs("svg", {
									className: "gop-search__icon",
									width: "15",
									height: "15",
									viewBox: "0 0 24 24",
									fill: "none",
									stroke: "currentColor",
									strokeWidth: "2",
									strokeLinecap: "round",
									strokeLinejoin: "round",
									"aria-hidden": "true",
									children: [/* @__PURE__ */ jsx("circle", {
										cx: "11",
										cy: "11",
										r: "7"
									}), /* @__PURE__ */ jsx("line", {
										x1: "21",
										y1: "21",
										x2: "16.65",
										y2: "16.65"
									})]
								}), /* @__PURE__ */ jsx("input", {
									id: "gop-history-search",
									type: "search",
									className: "gop-search__input",
									placeholder: "Search by patient, provider, email, or GOP #",
									"aria-label": "Search GOPs",
									value: searchInput,
									onChange: (event) => setSearchInput(event.target.value)
								})]
							}),
							/* @__PURE__ */ jsxs("button", {
								className: "gop-btn gop-btn--outline gop-btn--sm gop-card__refresh",
								type: "button",
								onClick: () => fetchHistory(),
								disabled: historyLoading,
								children: [historyLoading && /* @__PURE__ */ jsx("span", {
									className: "gop-spinner gop-spinner--dark",
									"aria-hidden": "true"
								}), historyLoading ? "Refreshing…" : "Refresh"]
							})
						]
					}),
					resendError && /* @__PURE__ */ jsx("div", {
						className: "gop-alert",
						role: "alert",
						children: resendError
					}),
					historyLoading ? /* @__PURE__ */ jsx("div", {
						className: "gop-skeleton",
						"aria-busy": "true",
						"aria-label": "Loading GOPs",
						children: [
							0,
							1,
							2,
							3
						].map((row) => /* @__PURE__ */ jsxs("div", {
							className: "gop-skeleton__row",
							children: [
								/* @__PURE__ */ jsx("span", {
									className: "gop-skeleton__bar",
									style: { width: "16%" }
								}),
								/* @__PURE__ */ jsx("span", {
									className: "gop-skeleton__bar",
									style: { width: "14%" }
								}),
								/* @__PURE__ */ jsx("span", {
									className: "gop-skeleton__bar",
									style: { width: "22%" }
								}),
								/* @__PURE__ */ jsx("span", {
									className: "gop-skeleton__bar",
									style: { width: "20%" }
								}),
								/* @__PURE__ */ jsx("span", {
									className: "gop-skeleton__bar",
									style: { width: "10%" }
								})
							]
						}, row))
					}) : history.length === 0 ? /* @__PURE__ */ jsxs("div", {
						className: "gop-empty",
						children: [/* @__PURE__ */ jsx("div", {
							className: "gop-empty__icon",
							"aria-hidden": "true",
							children: "🛡️"
						}), searchInput.trim() ? /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("strong", { children: "No GOPs match your search" }), /* @__PURE__ */ jsx("span", { children: "Try a different patient, provider, email, or GOP number." })] }) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsx("strong", { children: "No GOPs generated yet" }), /* @__PURE__ */ jsx("span", { children: "GOPs you generate above will appear here, newest first." })] })]
					}) : /* @__PURE__ */ jsx("div", {
						className: "gop-table-wrap",
						children: /* @__PURE__ */ jsxs("table", {
							className: "gop-history-table",
							children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
								/* @__PURE__ */ jsx("th", { children: "Created" }),
								/* @__PURE__ */ jsx("th", { children: "GOP #" }),
								/* @__PURE__ */ jsx("th", { children: "Patient" }),
								/* @__PURE__ */ jsx("th", { children: "Provider" }),
								/* @__PURE__ */ jsx("th", {
									className: "gop-col-amount",
									children: "Amount"
								}),
								/* @__PURE__ */ jsx("th", {
									className: "gop-col-actions",
									children: "Actions"
								})
							] }) }), /* @__PURE__ */ jsx("tbody", { children: history.map((gop) => /* @__PURE__ */ jsxs("tr", { children: [
								/* @__PURE__ */ jsx("td", {
									"data-label": "Created",
									className: "gop-cell-muted",
									children: formatDate(gop.createdAt)
								}),
								/* @__PURE__ */ jsx("td", {
									"data-label": "GOP #",
									className: "gop-cell-number",
									children: gop.gopNumber
								}),
								/* @__PURE__ */ jsx("td", {
									"data-label": "Patient",
									children: /* @__PURE__ */ jsxs("div", {
										className: "gop-person",
										children: [/* @__PURE__ */ jsx("strong", { children: gop.patientName }), gop.patientDob && /* @__PURE__ */ jsxs("span", { children: ["DOB ", formatDob(gop.patientDob)] })]
									})
								}),
								/* @__PURE__ */ jsx("td", {
									"data-label": "Provider",
									children: /* @__PURE__ */ jsxs("div", {
										className: "gop-person",
										children: [/* @__PURE__ */ jsx("strong", { children: gop.providerName }), /* @__PURE__ */ jsx("span", {
											title: gop.providerEmail,
											children: gop.providerEmail
										})]
									})
								}),
								/* @__PURE__ */ jsx("td", {
									"data-label": "Amount",
									className: "gop-col-amount gop-cell-amount",
									children: formatMoney(gop.amountCents, gop.currency)
								}),
								/* @__PURE__ */ jsx("td", {
									"data-label": "Actions",
									className: "gop-col-actions",
									children: isCompact ? /* @__PURE__ */ jsxs("div", {
										className: "gop-card-actions",
										children: [/* @__PURE__ */ jsx("div", {
											className: "gop-card-actions__status",
											children: /* @__PURE__ */ jsx(EmailFlag, {
												gop,
												showReason: true
											})
										}), /* @__PURE__ */ jsx(RowMenu, {
											gop,
											open: menuOpenId === gop._id,
											setOpenId: setMenuOpenId,
											onDownload: download,
											onSend: sendEmail,
											downloading: downloadingId === gop._id,
											sendBusy: Boolean(resendingId)
										})]
									}) : /* @__PURE__ */ jsxs(Fragment$1, { children: [/* @__PURE__ */ jsxs("div", {
										className: "gop-actions",
										children: [/* @__PURE__ */ jsxs("button", {
											className: "gop-btn gop-btn--link gop-btn--accent",
											type: "button",
											disabled: downloadingId === gop._id,
											onClick: () => download(gop._id),
											children: [downloadingId === gop._id && /* @__PURE__ */ jsx("span", {
												className: "gop-spinner",
												"aria-hidden": "true"
											}), "Download"]
										}), /* @__PURE__ */ jsxs("button", {
											className: "gop-btn gop-btn--link gop-btn--accent",
											type: "button",
											disabled: Boolean(resendingId),
											onClick: () => sendEmail(gop),
											children: [resendingId === gop._id && /* @__PURE__ */ jsx("span", {
												className: "gop-spinner",
												"aria-hidden": "true"
											}), gop.emailed ? "Resend" : "Send Email"]
										})]
									}), /* @__PURE__ */ jsx(EmailFlag, { gop })] })
								})
							] }, gop._id)) })]
						})
					}),
					!historyLoading && history.length > 0 && /* @__PURE__ */ jsxs("div", {
						className: "gop-pagination",
						children: [/* @__PURE__ */ jsxs("span", {
							className: "gop-pagination__info",
							children: [
								"Page ",
								historyPage,
								" of ",
								historyTotalPages,
								" · ",
								historyTotal,
								" ",
								"GOP",
								historyTotal === 1 ? "" : "s"
							]
						}), /* @__PURE__ */ jsxs("div", {
							className: "gop-pagination__controls",
							children: [/* @__PURE__ */ jsx("button", {
								type: "button",
								className: "gop-btn gop-btn--ghost gop-btn--sm",
								onClick: () => goToHistoryPage(historyPage - 1),
								disabled: historyPage <= 1,
								children: "← Previous"
							}), /* @__PURE__ */ jsx("button", {
								type: "button",
								className: "gop-btn gop-btn--ghost gop-btn--sm",
								onClick: () => goToHistoryPage(historyPage + 1),
								disabled: historyPage >= historyTotalPages,
								children: "Next →"
							})]
						})]
					})
				]
			})
		]
	});
}
//#endregion
export { GOP as default };
