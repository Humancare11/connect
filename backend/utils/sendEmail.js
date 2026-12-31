const nodemailer = require("nodemailer");
//import miniLogo from "../assets/single-logo.png";
const SMTP_HOST = process.env.SMTP_HOST || "smtp.gmail.com";
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
const SMTP_SECURE =
  process.env.SMTP_SECURE === undefined
    ? SMTP_PORT === 465
    : process.env.SMTP_SECURE === "true";
const SMTP_USER = process.env.SMTP_USER;
const SMTP_PASS = process.env.SMTP_PASS;
const MAIL_FROM = process.env.EMAIL_USER || "alert@humancareconnect.co";

const createTransporter = (overrides = {}) => {
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !MAIL_FROM) {
    throw new Error("SMTP is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, and EMAIL_USER.");
  }
  return nodemailer.createTransport({
    host: overrides.host || SMTP_HOST,
    port: overrides.port || SMTP_PORT,
    secure: Object.prototype.hasOwnProperty.call(overrides, "secure")
      ? overrides.secure
      : SMTP_SECURE,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });
};

// Q10: mail to a white label patient's internal login address goes to their real address only when their partner
// allows patient emails, otherwise it is dropped (services/whiteLabel/notificationGate.js). Lazy so this module still
// loads where the models are not needed.
const routeRecipients = (to) => require("../services/whiteLabel/notificationGate").routeEmailRecipients(to);

const sendMail = async (message) => {
  const to = await routeRecipients(message.to);
  if (!to) return { skipped: "white-label-patient-email-off" };
  if (to !== message.to) message = { ...message, to };
  try {
    const transporter = createTransporter();
    return await transporter.sendMail(message);
  } catch (err) {
    console.error("SMTP send failed:", {
      code: err.code,
      command: err.command,
      responseCode: err.responseCode,
      response: err.response,
      to: message.to,
      subject: message.subject,
    });
    throw err;
  }
};

const EMAIL_CHANGE_OTP_MINUTES = 5;

const buildEmailHTML = (otp, type, name) => {
  const isEmailChange = type === "email-change";
  const greeting = name ? `Hello ${isEmailChange ? escapeHtml(name) : name},` : `Hello,`;
  const isRegister = type === "register";
  const badgeText = isRegister || isEmailChange ? "Email Verification" : "Password Reset";
  const validMinutes = isEmailChange ? EMAIL_CHANGE_OTP_MINUTES : 10;
  const bodyText = isEmailChange
  ? `
    <strong>Confirm your new email</strong>
    <br><br>
    You requested to change the email address associated with your Humancare Connect doctor account. Use the verification code below to confirm your new email address.
    <br>
    This code will expire in ${EMAIL_CHANGE_OTP_MINUTES} minutes and should not be shared with anyone. If you did not request this change, you can ignore this email &mdash; your account email will not change.
  `
  : isRegister
  ? `
    Thank you for choosing Humancare Connect.
    <br>
    To ensure the security of your account, please use the verification code below to confirm your email address and complete your registration.
    <br>
    Please note that this code will expire in 10 minutes and should not be shared with anyone.
  `
  : `
    We received a request to reset your Humancare Connect account password.
    <br>
    Please use the one-time verification code below to proceed with resetting your password.
    <br>
    For your security, this code is valid for 10 minutes and should not be shared with anyone.
  `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<style type="text/css">
  @media only screen and (max-width:480px) {
    .otp-email-gutter { padding:12px 8px !important; }
    .otp-email-content { padding:22px 18px 20px !important; }
    .otp-footer-brand, .otp-footer-contact { display:block !important;width:100% !important;text-align:center !important; }
    .otp-footer-brand { padding:0 0 10px !important; }
    .otp-footer-contact { padding:0 !important; }
    .otp-footer-contact table { margin:0 auto !important; }
  }
</style>
<title>${badgeText} — Humancare Connect</title>
</head>
<body style="margin:0;padding:0;background:#f0f4ff;font-family:'Segoe UI',Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;background:#f0f4ff;">
  <tr><td align="center" class="otp-email-gutter" style="padding:24px 12px;">
    <table role="presentation" width="680" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:680px;border-collapse:separate;border-spacing:0;background:#ffffff;border:1px solid #0a1f44;border-radius:8px;">

      <tr><td align="center" bgcolor="#dcebff" style="padding:24px 20px;background:#dcebff;border-bottom:1px solid #d5e3f7;border-radius:8px 8px 0 0;">
        <img src="https://humancareconnect.co/logo-email.png" alt="Humancare Connect" width="220" height="72" style="display:block;width:220px;max-width:100%;height:auto;margin:0 auto 14px;border:0;"/>
        <span style="display:inline-block;background:#ffffff;color:#0a1f44;font-size:11px;font-weight:600;line-height:16px;letter-spacing:0.8px;text-transform:uppercase;padding:5px 14px;border:1px solid #0a1f44;border-radius:20px;">${badgeText}</span>
      </td></tr>

      <tr><td class="otp-email-content" style="padding:28px 32px 26px;background:#ffffff;">
        <p style="color:#0a1f44;font-size:15px;font-weight:600;line-height:24px;margin:0 0 12px;">${greeting}</p>
        <p style="color:#374151;font-size:15px;line-height:26px;margin:0 0 22px;">${bodyText}</p>

        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;background:#eef4ff;border:1px dashed #312e81;">
          <tr><td align="center" style="padding:22px 12px 20px;">
            <p style="font-size:11px;line-height:16px;letter-spacing:1px;text-transform:uppercase;color:#536174;font-weight:600;margin:0 0 10px;">Your one-time secure code</p>
            <p style="font-size:38px;line-height:48px;font-weight:700;letter-spacing:7px;color:#0b0443;font-family:Consolas,'Courier New',monospace;margin:0 0 12px;padding:0 0 0 7px;">${otp}</p>
      <span style="display:inline-block;background:#fff;border:1px solid #dde2f0;border-radius:20px;padding:5px 12px;font-size:12px;color:#4b5563;margin:0 3px;">⏱ Valid for <strong>${validMinutes} minutes</strong></span>
      <span style="display:inline-block;background:#fff;border:1px solid #dde2f0;border-radius:20px;padding:5px 12px;font-size:12px;color:#4b5563;margin:0 3px;">🔒 Do not share this code</span>
          </td></tr>
        </table>
      </td></tr>

      <tr><td style="background:#f8f9ff;padding:16px 24px;border-top:1px solid #e5e7eb;border-radius:0 0 8px 8px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;">
      <tr>
        <td class="otp-footer-brand" style="vertical-align:middle;width:140px;">
          <img src="https://humancareconnect.co/logo-footer.png" alt="Humancare Connect" width="140" height="44" style="display:block;width:140px;max-width:100%;height:auto;border:0;"/>
        </td>
        <td class="otp-footer-contact" style="vertical-align:middle;text-align:right;">
          <table cellpadding="0" cellspacing="0" border="0" style="margin-left:auto;">
            <tr><td style="padding:2px 0;font-size:12px;"><a href="mailto:support@humancareconnect.co" style="color:#4b5db8;text-decoration:none;font-weight:500;">support@humancareconnect.co</a></td></tr>
            <tr><td style="padding:2px 0;font-size:12px;"><a href="tel:+13023039993" style="color:#4b5db8;text-decoration:none;font-weight:500;">+1 302-303-9993</a></td></tr>
            <tr><td style="padding:2px 0;font-size:12px;"><a href="https://humancareconnect.co" style="color:#4b5db8;text-decoration:none;font-weight:500;">humancareconnect.co</a></td></tr>
          </table>
        </td>
      </tr>
    </table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;border-top:1px solid #e5e7eb;margin-top:12px;">
      <tr><td align="center" style="padding-top:10px;">
      <span style="font-size:12px;">
        <a href="https://humancareconnect.co/privacy" style="color:#4b5db8;text-decoration:none;font-weight:500;">Privacy Policy</a>
        <span style="margin:0 5px;color:#d1d5db;">·</span>
        <a href="https://humancareconnect.co/support" style="color:#4b5db8;text-decoration:none;font-weight:500;">Support</a>
      </span>
      <p style="margin:4px 0 0;font-size:11px;color:#b0b7c9;">© ${new Date().getFullYear()} Humancare Connect. All rights reserved.</p>
      </td></tr>
    </table>
      </td></tr>

    </table>
  </td></tr>
</table>
</body>
</html>`;
};

const sendOTPEmail = async (to, otp, type = "register", name) => {
  const subject =
    type === "register"
      ? "Humancare Connect — Email Verification OTP"
      : "Humancare Connect — Password Reset OTP";

  await sendMail({
    from: `"Humancare Connect" <${MAIL_FROM}>`,
    to,
    subject,
    html: buildEmailHTML(otp, type, name),
  });
};

const sendEmailChangeOTPEmail = async (to, otp, name) => {
  await sendMail({
    from: `"Humancare Connect" <${MAIL_FROM}>`,
    to,
    subject: "Humancare Connect — Confirm Your New Email Address",
    html: buildEmailHTML(escapeHtml(otp), "email-change", name),
  });
};

const sendEmail = async ({ to, subject, text, html, replyTo, attachments }) => {
  await sendMail({
    from: `"Humancare Connect" <${MAIL_FROM}>`,
    to,
    subject,
    text,
    html,
    ...(replyTo ? { replyTo } : {}),
    ...(attachments?.length ? { attachments } : {}),
  });
};

// clientName/description here are admin-typed free text about a third party
// (not validated internal data like the fields above), so — unlike
// buildInvoiceEmailHTML — this escapes them before HTML interpolation.
// Same escaping contact.js already uses for its user-submitted fields.
const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (char) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]
  ));

// The patient receipt email. `forLinkPayer` is the payment-link B2C variant:
// the customer has no account here (so no "Payment History" line), may still
// owe the amount (`status: "due"`, with a Pay now button via `payUrl`), and
// the values are admin-typed free text, so they are escaped. Called without
// options it renders the patient email exactly as it always has.
const buildInvoiceEmailHTML = ({ name, invoiceNumber, amountDisplay, description, status = "paid", payUrl = "", forLinkPayer = false }) => {
  const isDue = status === "due";
  const text = forLinkPayer ? escapeHtml : (value) => value;
  name = text(name || "");
  invoiceNumber = text(invoiceNumber);
  amountDisplay = text(amountDisplay);
  description = description ? text(description) : description;
  const greeting = name ? `Hello ${name},` : `Hello,`;
  const badge = isDue ? "Invoice" : "Payment Receipt";
  const amountLabel = isDue ? "Amount Due" : "Amount Paid";
  const intro = !forLinkPayer
    ? `Thank you for your payment to Humancare Connect. Your invoice is attached to this email as a PDF, and is always available for download from your account under <strong>Payment History</strong>.`
    : isDue
      ? (/^https?:\/\//i.test(payUrl)
        ? "Please find your invoice attached to this email as a PDF. You can complete your payment using the secure payment link below."
        : "Please find your invoice attached to this email as a PDF. If you have any questions about it, please contact us.")
      : "Thank you for your payment to Humancare Connect. Your invoice is attached to this email as a PDF.";
  const payButton = isDue && /^https?:\/\//i.test(payUrl)
    ? `
    <p style="text-align:center;margin:0 0 18px;"><a href="${escapeHtml(payUrl)}" style="display:inline-block;background:#0a1f44;color:#fff;font-size:14px;font-weight:700;text-decoration:none;padding:12px 28px;border-radius:10px;">Pay now</a></p>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>${badge} — Humancare Connect</title>
</head>
<body style="margin:0;padding:0;font-family:'Segoe UI',Arial,sans-serif;background:#f0f4ff; padding: 10px 10px;">
<div style="max-width:680px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden; border: 1px solid #0a1f44">

  <div style="background:#dcebff;padding:20px 32px;text-align:center;border-radius: 16px 16px 0 0;">
    <img src="https://humancareconnect.co/logo-email.png" alt="Humancare Connect" style="display:block;margin:0 auto 12px;object-fit:contain; width:220px; height:72px;"/>
    <span style="display:inline-block;background:rgba(255,255,255,0.18);color: #0a1f44;font-size:11px;font-weight:600;letter-spacing:0.8px;text-transform:uppercase;padding:5px 14px;border-radius:20px; border: 1px solid #0a1f44">${badge}</span>
  </div>

  <div style="padding:24px 32px;">
    <p style="color:#374151;font-size:15px;line-height:1.7;margin:0 0 12px;">${greeting}</p>
    <p style="color:#374151;font-size:15px;line-height:1.7;margin:0 0 20px;">
      ${intro}
    </p>

    <div style="background:#0a62f126;border:1.5px dashed #312e81;border-radius:14px;padding:20px 24px;margin:0 0 18px;">
      <table width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td style="font-size:12px;color:#6b7280;padding:4px 0;">Invoice Number</td><td style="font-size:13px;color:#1e1b4b;font-weight:700;text-align:right;padding:4px 0;">${invoiceNumber}</td></tr>
        <tr><td style="font-size:12px;color:#6b7280;padding:4px 0;">Description</td><td style="font-size:13px;color:#1e1b4b;text-align:right;padding:4px 0;">${description || "Consultation booking fee"}</td></tr>
        <tr><td style="font-size:12px;color:#6b7280;padding:4px 0;">${amountLabel}</td><td style="font-size:16px;color:#0a1f44;font-weight:800;text-align:right;padding:4px 0;">${amountDisplay}</td></tr>
      </table>
    </div>${payButton}
  </div>

  <div style="background:#f8f9ff;padding:16px 28px;border-top:1px solid #e5e7eb;">
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
      <tr>
        <td style="vertical-align:middle;width:140px;">
          <img src="https://humancareconnect.co/logo-footer.png" alt="Humancare Connect"  style="display:block;object-fit:contain;width:140px;height:44px;"/>
        </td>
        <td style="vertical-align:middle;text-align:right;">
          <table cellpadding="0" cellspacing="0" border="0" style="margin-left:auto;">
            <tr><td style="padding:2px 0;font-size:12px;"><a href="mailto:support@humancareconnect.co" style="color:#4b5db8;text-decoration:none;font-weight:500;">support@humancareconnect.co</a></td></tr>
            <tr><td style="padding:2px 0;font-size:12px;"><a href="tel:+13023039993" style="color:#4b5db8;text-decoration:none;font-weight:500;">+1 302-303-9993</a></td></tr>
            <tr><td style="padding:2px 0;font-size:12px;"><a href="https://humancareconnect.co" style="color:#4b5db8;text-decoration:none;font-weight:500;">humancareconnect.co</a></td></tr>
          </table>
        </td>
      </tr>
    </table>
    <div style="margin-top:12px;padding-top:10px;border-top:1px solid #e5e7eb;text-align:center;">
      <p style="margin:4px 0 0;font-size:11px;color:#b0b7c9;">© ${new Date().getFullYear()} Humancare Connect. All rights reserved.</p>
    </div>
  </div>

</div>
</body>
</html>`;
};

const sendInvoiceEmail = async (to, { name, invoiceNumber, amountDisplay, description, status, payUrl, forLinkPayer, pdfBuffer }) => {
  await sendMail({
    from: `"Humancare Connect" <${MAIL_FROM}>`,
    to,
    subject: status === "due"
      ? `Humancare Connect — Invoice ${invoiceNumber}`
      : `Humancare Connect — Payment Receipt (${invoiceNumber})`,
    html: buildInvoiceEmailHTML({ name, invoiceNumber, amountDisplay, description, status, payUrl, forLinkPayer }),
    attachments: [
      {
        filename: `${invoiceNumber}.pdf`,
        content: pdfBuffer,
        contentType: "application/pdf",
      },
    ],
  });
};


const buildManualInvoiceEmailHTML = ({ name, invoiceNumber, amountDisplay, status, payUrl }) => {
  // Only an unpaid invoice that was issued with a payment link gets a button.
  const payButton = status !== "paid" && /^https?:\/\//i.test(payUrl || "")
    ? `<p style="text-align:center;margin:0 0 18px;"><a href="${escapeHtml(payUrl)}" style="display:inline-block;background:#0a1f44;color:#fff;font-size:14px;font-weight:700;text-decoration:none;padding:12px 28px;border-radius:10px;">Pay now</a></p>`
    : "";
  const greeting = name ? `Hello ${escapeHtml(name)},` : `Hello,`;
  const isPaid = status === "paid";
  const badgeText = isPaid ? "Payment Receipt" : "Invoice";
  const introText = isPaid
    ? "This receipt confirms the payment below. Your invoice is attached to this email as a PDF."
    : "Please find your invoice attached to this email as a PDF. Payment details are included on the document.";
  const amountRowLabel = isPaid ? "Amount Paid" : "Amount Due";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>${badgeText} — Humancare Connect</title>
</head>
<body style="margin:0;padding:0;font-family:'Segoe UI',Arial,sans-serif;background:#f0f4ff; padding: 10px 10px;">
<div style="max-width:680px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden; border: 1px solid #0a1f44">

  <div style="background:#dcebff;padding:20px 32px;text-align:center;border-radius: 16px 16px 0 0;">
    <img src="https://humancareconnect.co/logo-email.png" alt="Humancare Connect" style="display:block;margin:0 auto 12px;object-fit:contain; width:220px; height:72px;"/>
    <span style="display:inline-block;background:rgba(255,255,255,0.18);color: #0a1f44;font-size:11px;font-weight:600;letter-spacing:0.8px;text-transform:uppercase;padding:5px 14px;border-radius:20px; border: 1px solid #0a1f44">${badgeText}</span>
  </div>

  <div style="padding:24px 32px;">
    <p style="color:#374151;font-size:15px;line-height:1.7;margin:0 0 12px;">${greeting}</p>
    <p style="color:#374151;font-size:15px;line-height:1.7;margin:0 0 20px;">${introText}</p>

    <div style="background:#0a62f126;border:1.5px dashed #312e81;border-radius:14px;padding:20px 24px;margin:0 0 18px;">
      <table width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td style="font-size:12px;color:#6b7280;padding:4px 0;">Invoice Number</td><td style="font-size:13px;color:#1e1b4b;font-weight:700;text-align:right;padding:4px 0;">${escapeHtml(invoiceNumber)}</td></tr>
        <tr><td style="font-size:12px;color:#6b7280;padding:4px 0;">${amountRowLabel}</td><td style="font-size:16px;color:#0a1f44;font-weight:800;text-align:right;padding:4px 0;">${escapeHtml(amountDisplay)}</td></tr>
      </table>
    </div>
    ${payButton}
  </div>

  <div style="background:#f8f9ff;padding:16px 28px;border-top:1px solid #e5e7eb;">
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
      <tr>
        <td style="vertical-align:middle;width:140px;">
          <img src="https://humancareconnect.co/logo-footer.png" alt="Humancare Connect"  style="display:block;object-fit:contain;width:140px;height:44px;"/>
        </td>
        <td style="vertical-align:middle;text-align:right;">
          <table cellpadding="0" cellspacing="0" border="0" style="margin-left:auto;">
            <tr><td style="padding:2px 0;font-size:12px;"><a href="mailto:support@humancareconnect.co" style="color:#4b5db8;text-decoration:none;font-weight:500;">support@humancareconnect.co</a></td></tr>
            <tr><td style="padding:2px 0;font-size:12px;"><a href="tel:+13023039993" style="color:#4b5db8;text-decoration:none;font-weight:500;">+1 302-303-9993</a></td></tr>
            <tr><td style="padding:2px 0;font-size:12px;"><a href="https://humancareconnect.co" style="color:#4b5db8;text-decoration:none;font-weight:500;">humancareconnect.co</a></td></tr>
          </table>
        </td>
      </tr>
    </table>
    <div style="margin-top:12px;padding-top:10px;border-top:1px solid #e5e7eb;text-align:center;">
      <p style="margin:4px 0 0;font-size:11px;color:#b0b7c9;">© ${new Date().getFullYear()} Humancare Connect. All rights reserved.</p>
    </div>
  </div>

</div>
</body>
</html>`;
};

// status: "due" (bill — not yet paid) or "paid" (receipt). Recipient is an
// admin-entered client address, not necessarily a registered platform user.
const sendManualInvoiceEmail = async (to, { name, invoiceNumber, amountDisplay, status, payUrl, pdfBuffer }) => {
  await sendMail({
    from: `"Humancare Connect" <${MAIL_FROM}>`,
    to,
    subject: status === "paid"
      ? `Humancare Connect — Payment Receipt (${invoiceNumber})`
      : `Humancare Connect — Invoice ${invoiceNumber}`,
    html: buildManualInvoiceEmailHTML({ name, invoiceNumber, amountDisplay, status, payUrl }),
    attachments: [
      {
        filename: `${invoiceNumber}.pdf`,
        content: pdfBuffer,
        contentType: "application/pdf",
      },
    ],
  });
};

// Recipient is the service provider (a doctor, typically) the GOP is
// issued to — an admin-entered address, not necessarily a registered
// platform user (see routes/gop.js / models/Gop.js).
const buildGopEmailHTML = ({ providerName, gopNumber, patientName, caseType, amountDisplay }) => {
  const greeting = providerName ? `Hello ${escapeHtml(providerName)},` : `Hello,`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>Guarantee of Payment — Humancare Connect</title>
</head>
<body style="margin:0;padding:0;font-family:'Segoe UI',Arial,sans-serif;background:#f0f4ff; padding: 10px 10px;">
<div style="max-width:680px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden; border: 1px solid #0a1f44">

  <div style="background:#dcebff;padding:20px 32px;text-align:center;border-radius: 16px 16px 0 0;">
    <img src="https://humancareconnect.co/logo-email.png" alt="Humancare Connect" style="display:block;margin:0 auto 12px;object-fit:contain; width:220px; height:72px;"/>
    <span style="display:inline-block;background:rgba(255,255,255,0.18);color: #0a1f44;font-size:11px;font-weight:600;letter-spacing:0.8px;text-transform:uppercase;padding:5px 14px;border-radius:20px; border: 1px solid #0a1f44">Guarantee of Payment</span>
  </div>

  <div style="padding:24px 32px;">
    <p style="color:#374151;font-size:15px;line-height:1.7;margin:0 0 12px;">${greeting}</p>
    <p style="color:#374151;font-size:15px;line-height:1.7;margin:0 0 20px;">Please find attached the Case Initiation &amp; Payment Authorization (Guarantee of Payment) for the case below. Please review the attached PDF for the full authorization terms and required documentation.</p>

    <div style="background:#0a62f126;border:1.5px dashed #312e81;border-radius:14px;padding:20px 24px;margin:0 0 18px;">
      <table width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td style="font-size:12px;color:#6b7280;padding:4px 0;">GOP Number</td><td style="font-size:13px;color:#1e1b4b;font-weight:700;text-align:right;padding:4px 0;">${escapeHtml(gopNumber)}</td></tr>
        <tr><td style="font-size:12px;color:#6b7280;padding:4px 0;">Patient</td><td style="font-size:13px;color:#1e1b4b;text-align:right;padding:4px 0;">${escapeHtml(patientName || "—")}</td></tr>
        <tr><td style="font-size:12px;color:#6b7280;padding:4px 0;">Case Type</td><td style="font-size:13px;color:#1e1b4b;text-align:right;padding:4px 0;">${escapeHtml(caseType || "—")}</td></tr>
        <tr><td style="font-size:12px;color:#6b7280;padding:4px 0;">Agreed Payment</td><td style="font-size:16px;color:#0a1f44;font-weight:800;text-align:right;padding:4px 0;">${escapeHtml(amountDisplay)}</td></tr>
      </table>
    </div>
  </div>

  <div style="background:#f8f9ff;padding:16px 28px;border-top:1px solid #e5e7eb;">
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
      <tr>
        <td style="vertical-align:middle;width:140px;">
          <img src="https://humancareconnect.co/logo-footer.png" alt="Humancare Connect"  style="display:block;object-fit:contain;width:140px;height:44px;"/>
        </td>
        <td style="vertical-align:middle;text-align:right;">
          <table cellpadding="0" cellspacing="0" border="0" style="margin-left:auto;">
            <tr><td style="padding:2px 0;font-size:12px;"><a href="mailto:support@humancareconnect.co" style="color:#4b5db8;text-decoration:none;font-weight:500;">support@humancareconnect.co</a></td></tr>
            <tr><td style="padding:2px 0;font-size:12px;"><a href="tel:+13023039993" style="color:#4b5db8;text-decoration:none;font-weight:500;">+1 302-303-9993</a></td></tr>
            <tr><td style="padding:2px 0;font-size:12px;"><a href="https://humancareconnect.co" style="color:#4b5db8;text-decoration:none;font-weight:500;">humancareconnect.co</a></td></tr>
          </table>
        </td>
      </tr>
    </table>
    <div style="margin-top:12px;padding-top:10px;border-top:1px solid #e5e7eb;text-align:center;">
      <p style="margin:4px 0 0;font-size:11px;color:#b0b7c9;">© ${new Date().getFullYear()} Humancare Connect. All rights reserved.</p>
    </div>
  </div>

</div>
</body>
</html>`;
};

const sendGopEmail = async (to, { providerName, gopNumber, patientName, caseType, amountDisplay, pdfBuffer }) => {
  await sendMail({
    from: `"Humancare Connect" <${MAIL_FROM}>`,
    to,
    subject: `Humancare Connect — Guarantee of Payment (${gopNumber})`,
    html: buildGopEmailHTML({ providerName, gopNumber, patientName, caseType, amountDisplay }),
    attachments: [
      {
        filename: `${gopNumber}.pdf`,
        content: pdfBuffer,
        contentType: "application/pdf",
      },
    ],
  });
};

// Sent to a doctor when an admin approves their enrollment/profile. `name` is
// the doctor's own name (may be empty), `loginUrl` points at the doctor login
// page. Support details mirror the shared footer below.
const buildDoctorApprovalEmailHTML = ({ name, loginUrl }) => {
  const greeting = name ? `Hello Dr. ${escapeHtml(name)},` : `Hello Doctor,`;
  const safeLoginUrl = escapeHtml(loginUrl);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>Profile Approved — Humancare Connect</title>
</head>
<body style="margin:0;padding:0;font-family:'Segoe UI',Arial,sans-serif;background:#f0f4ff; padding: 10px 10px;">
<div style="max-width:680px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden; border: 1px solid #0a1f44">

  <div style="background:#dcebff;padding:20px 32px;text-align:center;border-radius: 16px 16px 0 0;">
    <img src="https://humancareconnect.co/logo-email.png" alt="Humancare Connect" style="display:block;margin:0 auto 12px;object-fit:contain; width:220px; height:72px;"/>
    <span style="display:inline-block;background:rgba(255,255,255,0.18);color: #0a1f44;font-size:11px;font-weight:600;letter-spacing:0.8px;text-transform:uppercase;padding:5px 14px;border-radius:20px; border: 1px solid #0a1f44">Profile Approved</span>
  </div>

  <div style="padding:24px 32px;">
    <p style="color:#374151;font-size:15px;line-height:1.7;margin:0 0 12px;">${greeting}</p>
    <p style="color:#374151;font-size:15px;line-height:1.7;margin:0 0 16px;">
      Great news — your doctor profile has been reviewed and <strong>approved</strong> by the Humancare Connect team.
      Welcome aboard! You can now sign in to your dashboard to manage your availability, consultations, and patients.
    </p>

    <div style="text-align:center;margin:0 0 20px;">
      <a href="${safeLoginUrl}" style="display:inline-block;background:#0a1f44;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;padding:13px 28px;border-radius:10px;">Go to your dashboard</a>
      <p style="font-size:12px;color:#6b7280;margin:10px 0 0;">Or copy this link into your browser:<br/><a href="${safeLoginUrl}" style="color:#4b5db8;">${safeLoginUrl}</a></p>
    </div>

    <div style="background:#0a62f126;border:1.5px dashed #312e81;border-radius:14px;padding:18px 22px;margin:0 0 18px;">
      <p style="font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#6b7280;font-weight:600;margin:0 0 10px;">How to log in</p>
      <ol style="margin:0;padding-left:18px;color:#374151;font-size:14px;line-height:1.7;">
        <li>Open the doctor login page using the button above.</li>
        <li>Enter your registered email address and the password you created during registration.</li>
        <li>You'll land on your doctor dashboard — set your availability to start receiving consultations.</li>
      </ol>
    </div>

    <p style="color:#374151;font-size:14px;line-height:1.7;margin:0;">
      Need help getting started? Contact us at
      <a href="mailto:support@humancareconnect.co" style="color:#4b5db8;text-decoration:none;font-weight:500;">support@humancareconnect.co</a>
      or <a href="tel:+13023039993" style="color:#4b5db8;text-decoration:none;font-weight:500;">+1 302-303-9993</a>.
    </p>
  </div>

  <div style="background:#f8f9ff;padding:16px 28px;border-top:1px solid #e5e7eb;">
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
      <tr>
        <td style="vertical-align:middle;width:140px;">
          <img src="https://humancareconnect.co/logo-footer.png" alt="Humancare Connect"  style="display:block;object-fit:contain;width:140px;height:44px;"/>
        </td>
        <td style="vertical-align:middle;text-align:right;">
          <table cellpadding="0" cellspacing="0" border="0" style="margin-left:auto;">
            <tr><td style="padding:2px 0;font-size:12px;"><a href="mailto:support@humancareconnect.co" style="color:#4b5db8;text-decoration:none;font-weight:500;">support@humancareconnect.co</a></td></tr>
            <tr><td style="padding:2px 0;font-size:12px;"><a href="tel:+13023039993" style="color:#4b5db8;text-decoration:none;font-weight:500;">+1 302-303-9993</a></td></tr>
            <tr><td style="padding:2px 0;font-size:12px;"><a href="https://humancareconnect.co" style="color:#4b5db8;text-decoration:none;font-weight:500;">humancareconnect.co</a></td></tr>
          </table>
        </td>
      </tr>
    </table>
    <div style="margin-top:12px;padding-top:10px;border-top:1px solid #e5e7eb;text-align:center;">
      <span style="font-size:12px;">
        <a href="https://humancareconnect.co/privacy" style="color:#4b5db8;text-decoration:none;font-weight:500;">Privacy Policy</a>
        <span style="margin:0 5px;color:#d1d5db;">·</span>
        <a href="https://humancareconnect.co/support" style="color:#4b5db8;text-decoration:none;font-weight:500;">Support</a>
      </span>
      <p style="margin:4px 0 0;font-size:11px;color:#b0b7c9;">© ${new Date().getFullYear()} Humancare Connect. All rights reserved.</p>
    </div>
  </div>

</div>
</body>
</html>`;
};

const sendDoctorApprovalEmail = async (to, { name, loginUrl }) => {
  const plainText = [
    name ? `Hello Dr. ${name},` : "Hello Doctor,",
    "",
    "Great news - your doctor profile has been reviewed and approved by the Humancare Connect team. Welcome aboard!",
    "",
    "How to log in:",
    "1. Open the doctor login page: " + loginUrl,
    "2. Enter your registered email address and the password you created during registration.",
    "3. You'll land on your doctor dashboard - set your availability to start receiving consultations.",
    "",
    "Need help? Contact support@humancareconnect.co or +1 302-303-9993.",
  ].join("\n");

  await sendMail({
    from: `"Humancare Connect" <${MAIL_FROM}>`,
    to,
    subject: "Welcome to Humancare Connect — Your Doctor Profile is Approved",
    text: plainText,
    html: buildDoctorApprovalEmailHTML({ name, loginUrl }),
  });
};

// Shared layout for the booking/assignment notifications sent to admins and
// doctors (see utils/bookingNotifications.js). Every value is escaped here, so
// callers pass plain text. `rows` is a list of [label, value] pairs; rows with
// an empty value are skipped. Deliberately carries no patient contact details
// or clinical text — the CTA link leads to the authenticated dashboard.
const buildBookingNotificationHTML = ({ badge, greeting, intro, rows = [], ctaUrl, ctaLabel, footnote, quote }) => {
  const rowsHtml = rows
    .filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== "")
    .map(
      ([label, value]) =>
        `<tr><td style="font-size:12px;color:#6b7280;padding:4px 0;">${escapeHtml(label)}</td><td style="font-size:13px;color:#1e1b4b;font-weight:600;text-align:right;padding:4px 0;">${escapeHtml(value)}</td></tr>`
    )
    .join("");
  const safeUrl = ctaUrl ? escapeHtml(ctaUrl) : "";
  const cta = safeUrl
    ? `<div style="text-align:center;margin:0 0 20px;">
      <a href="${safeUrl}" style="display:inline-block;background:#0a1f44;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;padding:13px 28px;border-radius:10px;">${escapeHtml(ctaLabel || "Open dashboard")}</a>
      <p style="font-size:12px;color:#6b7280;margin:10px 0 0;">Full details are available after you sign in.</p>
    </div>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>${escapeHtml(badge)} — Humancare Connect</title>
</head>
<body style="margin:0;padding:0;font-family:'Segoe UI',Arial,sans-serif;background:#f0f4ff; padding: 10px 10px;">
<div style="max-width:680px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden; border: 1px solid #0a1f44">

  <div style="background:#dcebff;padding:20px 32px;text-align:center;border-radius: 16px 16px 0 0;">
    <img src="https://humancareconnect.co/logo-email.png" alt="Humancare Connect" style="display:block;margin:0 auto 12px;object-fit:contain; width:220px; height:72px;"/>
    <span style="display:inline-block;background:rgba(255,255,255,0.18);color: #0a1f44;font-size:11px;font-weight:600;letter-spacing:0.8px;text-transform:uppercase;padding:5px 14px;border-radius:20px; border: 1px solid #0a1f44">${escapeHtml(badge)}</span>
  </div>

  <div style="padding:24px 32px;">
    <p style="color:#374151;font-size:15px;line-height:1.7;margin:0 0 12px;">${escapeHtml(greeting)}</p>
    <p style="color:#374151;font-size:15px;line-height:1.7;margin:0 0 20px;">${escapeHtml(intro)}</p>
${rowsHtml ? `
    <div style="background:#0a62f126;border:1.5px dashed #312e81;border-radius:14px;padding:20px 24px;margin:0 0 18px;">
      <table width="100%" cellpadding="0" cellspacing="0" border="0">${rowsHtml}</table>
    </div>
` : ""}${quote ? `
    <div style="border-left:4px solid #0a1f44;background:#f8f9ff;padding:12px 16px;margin:0 0 18px;border-radius:0 8px 8px 0;color:#1f2937;font-size:14px;line-height:1.6;white-space:pre-wrap;word-break:break-word;">${escapeHtml(quote)}</div>
` : ""}
    ${cta}${footnote ? `
    <p style="color:#374151;font-size:14px;line-height:1.7;margin:0;">${escapeHtml(footnote)}</p>` : ""}
  </div>

  <div style="background:#f8f9ff;padding:16px 28px;border-top:1px solid #e5e7eb;">
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
      <tr>
        <td style="vertical-align:middle;width:140px;">
          <img src="https://humancareconnect.co/logo-footer.png" alt="Humancare Connect"  style="display:block;object-fit:contain;width:140px;height:44px;"/>
        </td>
        <td style="vertical-align:middle;text-align:right;">
          <table cellpadding="0" cellspacing="0" border="0" style="margin-left:auto;">
            <tr><td style="padding:2px 0;font-size:12px;"><a href="mailto:support@humancareconnect.co" style="color:#4b5db8;text-decoration:none;font-weight:500;">support@humancareconnect.co</a></td></tr>
            <tr><td style="padding:2px 0;font-size:12px;"><a href="https://humancareconnect.co" style="color:#4b5db8;text-decoration:none;font-weight:500;">humancareconnect.co</a></td></tr>
          </table>
        </td>
      </tr>
    </table>
    <div style="margin-top:12px;padding-top:10px;border-top:1px solid #e5e7eb;text-align:center;">
      <p style="margin:4px 0 0;font-size:11px;color:#b0b7c9;">© ${new Date().getFullYear()} Humancare Connect. All rights reserved.</p>
    </div>
  </div>

</div>
</body>
</html>`;
};

const buildBookingNotificationText = ({ greeting, intro, rows = [], ctaUrl, quote }) =>
  [
    greeting,
    "",
    intro,
    "",
    ...rows
      .filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== "")
      .map(([label, value]) => `${label}: ${value}`),
    ...(quote ? ["", quote] : []),
    ...(ctaUrl ? ["", `Full details (sign in required): ${ctaUrl}`] : []),
  ].join("\n");

const sendBookingNotificationEmail = async (to, { subject, badge, greeting, intro, rows, ctaUrl, ctaLabel, quote }) => {
  await sendMail({
    from: `"Humancare Connect" <${MAIL_FROM}>`,
    to,
    subject,
    text: buildBookingNotificationText({ greeting, intro, rows, ctaUrl, quote }),
    html: buildBookingNotificationHTML({ badge, greeting, intro, rows, ctaUrl, ctaLabel, quote }),
  });
};

module.exports = {
  buildEmailHTML,
  sendOTPEmail,
  sendEmailChangeOTPEmail,
  sendEmail,
  sendInvoiceEmail,
  buildInvoiceEmailHTML,
  sendManualInvoiceEmail,
  sendGopEmail,
  sendDoctorApprovalEmail,
  sendBookingNotificationEmail,
  buildBookingNotificationHTML,
  buildBookingNotificationText,
};
