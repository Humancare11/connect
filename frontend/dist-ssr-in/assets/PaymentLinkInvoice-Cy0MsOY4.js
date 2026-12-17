import { t as api } from "./api-Hy3yifFV.js";
import { p as useToast } from "../entry-server.js";
import { useState } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/pages/admin/paymentLinkInvoiceActions.js
function emailStatusLabel(invoice) {
	if (invoice.emailed) return `✓ Emailed to ${invoice.clientEmail}`;
	if (invoice.emailError) return "Email failed — try again";
	return "Email not sent";
}
function useInvoiceActions(onChanged) {
	const toast = useToast();
	const [busy, setBusy] = useState("");
	const download = async (invoice) => {
		setBusy(`dl:${invoice._id}`);
		try {
			const res = await api.get(`/api/admin/manual-invoices/${invoice._id}/download`);
			if (res.data?.url) window.open(res.data.url, "_blank", "noopener,noreferrer");
		} catch (err) {
			toast.error(err.response?.data?.msg || "Failed to generate download link.");
		} finally {
			setBusy("");
		}
	};
	const sendEmail = async (link) => {
		setBusy(`mail:${link._id}`);
		try {
			const res = await api.post(`/api/payments/admin/payment-links/${link._id}/invoice/send-email`);
			toast.success(`Invoice emailed to ${res.data.invoice.clientEmail}.`);
			onChanged?.(res.data.invoice, link);
		} catch (err) {
			toast.error(err.response?.data?.msg || "Failed to send the email.");
			onChanged?.(null, link);
		} finally {
			setBusy("");
		}
	};
	const retryInvoice = async (link) => {
		setBusy(`retry:${link._id}`);
		try {
			const res = await api.post(`/api/payments/admin/payment-links/${link._id}/invoice`);
			onChanged?.(res.data.invoice, link);
		} catch (err) {
			toast.error(err.response?.data?.msg || "Failed to generate the invoice.");
		} finally {
			setBusy("");
		}
	};
	return {
		busy,
		download,
		sendEmail,
		retryInvoice
	};
}
//#endregion
//#region src/pages/admin/PaymentLinkInvoice.jsx
function InvoiceStatusPill({ status }) {
	return /* @__PURE__ */ jsx("span", {
		className: `pl-status pl-status--${status === "paid" ? "paid" : "pending"}`,
		children: status === "paid" ? "Paid" : "Due"
	});
}
function InvoiceCell({ link, actions }) {
	const invoice = link.invoice;
	if (!invoice) return link.invoiceError ? /* @__PURE__ */ jsxs("div", {
		className: "pl-invoice-cell",
		children: [/* @__PURE__ */ jsx("span", {
			className: "pl-email-flag pl-email-flag--bad",
			title: link.invoiceError,
			children: "Invoice failed"
		}), /* @__PURE__ */ jsx("button", {
			className: "pl-link-btn",
			type: "button",
			disabled: Boolean(actions.busy),
			onClick: () => actions.retryInvoice(link),
			children: actions.busy === `retry:${link._id}` ? "Retrying…" : "Retry invoice"
		})]
	}) : "-";
	return /* @__PURE__ */ jsxs("div", {
		className: "pl-invoice-cell",
		children: [
			/* @__PURE__ */ jsxs("div", {
				className: "pl-invoice-cell__top",
				children: [/* @__PURE__ */ jsx("strong", {
					className: "pl-strong",
					children: invoice.invoiceNumber
				}), /* @__PURE__ */ jsx(InvoiceStatusPill, { status: invoice.status })]
			}),
			/* @__PURE__ */ jsx("span", {
				className: "pl-invoice-cell__client",
				children: invoice.clientName
			}),
			/* @__PURE__ */ jsx("span", {
				className: `pl-email-flag${invoice.emailed ? " pl-email-flag--sent" : ""}`,
				title: invoice.emailError || void 0,
				children: emailStatusLabel(invoice)
			}),
			link.invoiceError && /* @__PURE__ */ jsx("span", {
				className: "pl-email-flag pl-email-flag--bad",
				title: link.invoiceError,
				children: "Receipt not generated"
			}),
			/* @__PURE__ */ jsxs("div", {
				className: "pl-inline-actions",
				children: [
					/* @__PURE__ */ jsx("button", {
						className: "pl-link-btn",
						type: "button",
						disabled: Boolean(actions.busy),
						onClick: () => actions.download(invoice),
						children: actions.busy === `dl:${invoice._id}` ? "Preparing…" : "Download"
					}),
					/* @__PURE__ */ jsx("button", {
						className: "pl-link-btn",
						type: "button",
						disabled: Boolean(actions.busy),
						onClick: () => actions.sendEmail(link),
						children: actions.busy === `mail:${link._id}` ? "Sending…" : invoice.emailed ? "Resend Email" : "Send Email"
					}),
					link.invoiceError && /* @__PURE__ */ jsx("button", {
						className: "pl-link-btn",
						type: "button",
						disabled: Boolean(actions.busy),
						onClick: () => actions.retryInvoice(link),
						children: actions.busy === `retry:${link._id}` ? "Retrying…" : "Retry receipt"
					})
				]
			})
		]
	});
}
//#endregion
export { useInvoiceActions as i, InvoiceStatusPill as n, emailStatusLabel as r, InvoiceCell as t };
