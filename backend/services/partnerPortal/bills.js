// Bills of partner cases. A bill is one of our normal invoices (ManualInvoice), made by the same code, with the case number
// and never a patient's name. The invoice decides if a bill is paid, wherever somebody marked it. One case has one bill:
// the case is claimed first, and a unique index on ManualInvoice.partnerCase stops a second one in any case.
const { randomBytes } = require("node:crypto");
const mongoose = require("mongoose");
const ManualInvoice = require("../../models/ManualInvoice");
const Partner = require("../../models/Partner");
const PartnerCase = require("../../models/PartnerCase");
const { createManualInvoice, markManualInvoicePaid } = require("../../utils/manualInvoiceService");
const { EMAIL_RE } = require("../../utils/manualInvoiceValidation");
const { FlowError, wrongStep, applyAction, stageOf, TO_BILL, isBilling, wholeCents, money } = require("./flow");
const { billView, canSay, paymentView, docId } = require("./view");
const { serviceName } = require("./services");
const { nameOf: patientOf } = require("./patient");
const { change, load, around, viewOf, INVOICE_FIELDS } = require("./cases");

const DAYS_TO_PAY = 15;
const NOT_WHITE_LABEL = { source: { $ne: "white-label" } };
const teamOnly = (who) => { if (who.side !== "team") throw new FlowError(403, "not_allowed", "You cannot do this."); };
const finishWith = (who, action, data) => (doc, { partner, invoice }) => applyAction({ doc, invoice, partner, side: "team", me: who, action, data, docId, internal: true });

// Checks that this case may be billed for this amount, and gives what the invoice says.
function planBill(doc, { partner, invoice }, data) {
  if (!TO_BILL.includes(stageOf(doc, invoice))) throw wrongStep();
  const p = doc.portal;
  if (isBilling(p)) throw new FlowError(409, "busy", "The bill is being made. Please try again in a moment.");
  const amountCents = wholeCents(data?.amount, "Type the amount.");
  if (p?.more?.state === "asked") throw new FlowError(409, "already_asked", "We asked the partner to approve another price. Please wait for the answer.");
  if (!p?.gop) throw new FlowError(409, "not_approved", "The partner did not approve a price yet. Ask them first.");
  if (amountCents > p.gop.limitCents) throw new FlowError(409, "over_limit", `The partner approved up to ${money(p.gop.limitCents, p.gop.currency)}. Ask them to approve more first.`);
  const clientEmail = String(partner?.contactEmail || "").trim();
  if (!EMAIL_RE.test(clientEmail)) throw new FlowError(409, "no_email", `${partner?.companyName || "This partner"} has no contact email, and a bill needs one. Ask a Super Admin to add it to the company.`);
  return {
    amountCents,
    currency: p.gop.currency,
    partner: partner._id,
    clientName: String(partner.contactPersonName || partner.companyName).slice(0, 120),
    clientEmail,
    companyName: partner.companyName,
    address: partner.address || "",
    country: partner.country || "",
    items: [{ description: `${serviceName(doc.serviceType)}, case ${doc.caseNumber}`, quantity: 1, rate: amountCents / 100, amountCents }],
  };
}

const billOf = (id) => ManualInvoice.findOne({ partnerCase: id });

async function sendBill(who, id, data) {
  teamOnly(who);
  const job = randomBytes(8).toString("hex");
  let plan;
  await change(who, id, (doc, x) => {
    plan = planBill(doc, x, data);
    doc.portal.billing = { job, at: new Date() };
    doc.portal.rev = (doc.portal.rev || 0) + 1;
  });

  // If the server stopped half way last time, the invoice may already exist. Then it is used, not made again.
  let invoice = await billOf(id);
  if (!invoice) {
    try {
      invoice = await createManualInvoice({ createdBy: who.id, ...plan, status: "due", paymentTerms: `${DAYS_TO_PAY} days`, dueDate: new Date(Date.now() + DAYS_TO_PAY * 864e5), customerType: "b2b", partnerCase: id });
    } catch (err) {
      invoice = await billOf(id);
      if (!invoice) {
        await change(who, id, (doc) => { if (doc.portal?.billing?.job === job) doc.portal.billing = undefined; }).catch(() => {});
        throw err;
      }
    }
  }
  const doc = await change(who, id, (d, x) => {
    d.portal.billing = undefined;
    finishWith(who, "billed", { invoice })(d, x);
  });
  return { doc, view: await viewOf(who, doc) };
}

// Marks a bill as paid in the existing way (the invoice PDF becomes a receipt). A second press changes nothing.
async function markPaid(who, invoiceId) {
  teamOnly(who);
  const notFound = new FlowError(404, "not_found", "We cannot find this bill.");
  if (!mongoose.isValidObjectId(invoiceId)) throw notFound;
  const invoice = await ManualInvoice.findById(invoiceId).select("status partner paymentLink").lean();
  const partner = invoice?.partner && (await Partner.findOne({ $and: [{ _id: invoice.partner }, Partner.STANDARD_FILTER] }).select("_id").lean());
  if (!partner) throw notFound;
  if (invoice.paymentLink) throw new FlowError(409, "payment_link", "This bill has a payment link. It is marked as paid by itself when the partner pays.");
  const c = await PartnerCase.findOne({ invoice: invoiceId }).select("source").lean();
  if (c?.source === "white-label") throw new FlowError(409, "white_label_case", "This is the bill of a white label booking. Use its own page.");
  if (invoice.status !== "paid") await markManualInvoicePaid({ invoiceId, paymentMethod: "" });
  return c ? change(who, c._id, finishWith(who, "paid")) : null;
}
async function markCasePaid(who, id) {
  teamOnly(who);
  const open = await load(who, id), { invoice } = await around(open);
  if (!invoice || !["billed", "paid"].includes(stageOf(open, invoice))) throw wrongStep();
  const doc = await markPaid(who, invoice._id);
  return { doc, view: await viewOf(who, doc) };
}

// Every bill of the company (or of all partner companies), also the ones that were made without a case.
async function listBills(who) {
  const team = who.side === "team";
  const companies = team ? await Partner.find(Partner.STANDARD_FILTER).select("companyName").lean() : [];
  const invoices = await ManualInvoice.find({ partner: team ? { $in: companies.map((p) => p._id) } : who.partnerId })
    .select(`${INVOICE_FIELDS} partner items description`).sort({ createdAt: -1 }).limit(2000).lean();
  const cases = await PartnerCase.find({ invoice: { $in: invoices.map((i) => i._id) }, ...(team ? {} : { partner: who.partnerId }), ...NOT_WHITE_LABEL })
    .select("invoice status caseNumber patient.name portal.stage portal.payment portal.offer.costCents portal.offer.currency").lean();
  const caseOf = new Map(cases.map((c) => [String(c.invoice), c])), nameOf = new Map(companies.map((p) => [String(p._id), p.companyName]));
  const rows = invoices.map((i) => {
    const c = caseOf.get(String(i._id)), offer = c?.portal?.offer, bill = billView(i), stage = c && stageOf(c, i);
    return {
      ...bill,
      case: c ? { id: String(c._id), no: c.caseNumber, patient: patientOf(c) } : null,
      payment: paymentView(c?.portal, stage),
      about: c ? "" : (i.items || []).map((x) => x.description).join(", ") || i.description || "",
      ...(team ? { partner: nameOf.get(String(i.partner)) || "", kept: offer?.costCents && offer.currency === bill.currency ? bill.amount - offer.costCents : null, byLink: Boolean(i.paymentLink) } : { canSay: canSay(c?.portal, stage, i) }),
    };
  });
  // To pay first, the oldest day to pay on top. A bill without a day comes after those.
  return rows.sort((x, y) => Boolean(x.paidAt) - Boolean(y.paidAt) || (x.paidAt ? y.at - x.at : (x.due || Infinity) - (y.due || Infinity) || y.at - x.at));
}

module.exports = { sendBill, markPaid, markCasePaid, listBills };
