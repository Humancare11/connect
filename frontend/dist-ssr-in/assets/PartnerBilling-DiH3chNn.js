import { a as formatMoney } from "./caseConstants-CMMUjPRm.js";
import { t as partnerApi } from "./partnerApi-CIR3V1h9.js";
/* empty css                 */
import { useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
import { useQuery } from "@tanstack/react-query";
//#region src/pages/partner/PartnerBilling.jsx
function formatDate(value) {
	if (!value) return "—";
	const d = new Date(value);
	if (Number.isNaN(d.getTime())) return "—";
	return d.toLocaleDateString("en-US", {
		day: "2-digit",
		month: "short",
		year: "numeric"
	});
}
function InvoiceStatusBadge({ status }) {
	const paid = status === "paid";
	return /* @__PURE__ */ jsx("span", {
		className: "pt-badge",
		style: {
			background: paid ? "#D1FAE5" : "#FEF3C7",
			color: paid ? "#065F46" : "#92400E"
		},
		children: paid ? "Paid" : "Due"
	});
}
function PartnerBilling() {
	const [downloadingId, setDownloadingId] = useState("");
	const [downloadError, setDownloadError] = useState("");
	const invoicesQ = useQuery({
		queryKey: ["partner", "invoices"],
		queryFn: partnerApi.listInvoices,
		retry: false
	});
	const invoices = invoicesQ.data || [];
	const download = async (id) => {
		setDownloadingId(id);
		setDownloadError("");
		try {
			const { url } = await partnerApi.invoiceDownloadUrl(id);
			if (url) window.open(url, "_blank", "noopener,noreferrer");
			else setDownloadError("Could not open the invoice. Please try again.");
		} catch (err) {
			setDownloadError(err.response?.data?.msg || "Could not download the invoice. Please try again.");
		} finally {
			setDownloadingId("");
		}
	};
	return /* @__PURE__ */ jsxs("div", {
		className: "pt-page",
		style: { maxWidth: "100%" },
		children: [
			/* @__PURE__ */ jsx("div", {
				className: "pt-page-head",
				children: /* @__PURE__ */ jsxs("div", { children: [/* @__PURE__ */ jsx("h1", {
					className: "pt-page-title",
					children: "Billing"
				}), /* @__PURE__ */ jsx("p", {
					className: "pt-page-sub",
					children: "Invoices issued to your company by Humancare"
				})] })
			}),
			downloadError && /* @__PURE__ */ jsx("div", {
				className: "pt-error",
				children: downloadError
			}),
			/* @__PURE__ */ jsx("div", {
				className: "pt-table-wrap",
				children: /* @__PURE__ */ jsxs("table", {
					className: "pt-table",
					children: [/* @__PURE__ */ jsx("thead", { children: /* @__PURE__ */ jsxs("tr", { children: [
						/* @__PURE__ */ jsx("th", { children: "Invoice #" }),
						/* @__PURE__ */ jsx("th", { children: "Issued" }),
						/* @__PURE__ */ jsx("th", { children: "Due date" }),
						/* @__PURE__ */ jsx("th", { children: "Description" }),
						/* @__PURE__ */ jsx("th", { children: "Amount" }),
						/* @__PURE__ */ jsx("th", { children: "Status" }),
						/* @__PURE__ */ jsx("th", {
							style: { textAlign: "right" },
							children: "Invoice"
						})
					] }) }), /* @__PURE__ */ jsxs("tbody", { children: [
						invoicesQ.isLoading && /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", {
							colSpan: 7,
							className: "pt-empty",
							children: "Loading invoices…"
						}) }),
						invoicesQ.isError && !invoicesQ.isLoading && /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsxs("td", {
							colSpan: 7,
							className: "pt-empty",
							children: [
								"Could not load invoices.",
								" ",
								/* @__PURE__ */ jsx("button", {
									type: "button",
									className: "pt-btn pt-btn-ghost",
									style: { marginLeft: 8 },
									onClick: () => invoicesQ.refetch(),
									children: "Retry"
								})
							]
						}) }),
						!invoicesQ.isLoading && !invoicesQ.isError && invoices.length === 0 && /* @__PURE__ */ jsx("tr", { children: /* @__PURE__ */ jsx("td", {
							colSpan: 7,
							className: "pt-empty",
							children: "No invoices yet. Invoices issued by Humancare will appear here."
						}) }),
						invoices.map((inv) => /* @__PURE__ */ jsxs("tr", { children: [
							/* @__PURE__ */ jsx("td", {
								style: {
									fontWeight: 600,
									color: "#0369a1"
								},
								children: inv.invoiceNumber
							}),
							/* @__PURE__ */ jsx("td", {
								style: { color: "#64748b" },
								children: formatDate(inv.createdAt)
							}),
							/* @__PURE__ */ jsx("td", {
								style: { color: "#64748b" },
								children: inv.status === "paid" ? "—" : formatDate(inv.dueDate)
							}),
							/* @__PURE__ */ jsx("td", {
								style: {
									color: "#475569",
									maxWidth: 260
								},
								children: inv.description || "—"
							}),
							/* @__PURE__ */ jsx("td", {
								style: { fontWeight: 600 },
								children: formatMoney(inv.amountCents, inv.currency)
							}),
							/* @__PURE__ */ jsx("td", { children: /* @__PURE__ */ jsx(InvoiceStatusBadge, { status: inv.status }) }),
							/* @__PURE__ */ jsx("td", {
								style: { textAlign: "right" },
								children: /* @__PURE__ */ jsx("button", {
									type: "button",
									className: "pt-btn pt-btn-ghost",
									disabled: downloadingId === inv._id,
									onClick: () => download(inv._id),
									children: downloadingId === inv._id ? "Preparing…" : "Download PDF"
								})
							})
						] }, inv._id))
					] })]
				})
			})
		]
	});
}
//#endregion
export { PartnerBilling as default };
