# Humancare white label: guide for partner developers

Your app or website opens our booking page. Your customer is signed in automatically, books a consultation without paying, a doctor confirms, they consult and receive their documents. You are invoiced later.

## 1. How it works

1. Your server creates a short-lived signed token (a JWT) for the customer.
2. Your app opens `https://<our-domain>/white-label/<your-slug>#token=<jwt>` in a WebView, an in-app browser or an iframe.
3. Our page reads the token from the address, removes it from the address bar, and signs the customer in. Nothing else is needed from you.

Put the token after `#`, never after `?`. Anything after `#` is not sent to any server and does not appear in logs.

## 2. Keys

You give us a **public** RSA key (RS256, 2048 bits or more) and a `kid` (key id). You keep the private key on your server. We never see it. Super Admin adds your public key; you can have several active keys, so rotation has no downtime: add the new key, start signing with it, then retire the old one.

## 3. The token

Header: `{ "alg": "RS256", "kid": "<your key id>" }`

| Claim | Required | Notes |
|---|---|---|
| `iss` | yes | Your slug, exactly as we gave it |
| `aud` | yes | `humancare-white-label` |
| `iat`, `exp` | yes | `exp` at most **5 minutes** after `iat` |
| `jti` | yes | A unique id. **Each token works once.** |
| `sub` | yes | Your stable id for the customer |
| `name` | yes | Full name |
| `email` | yes | Customer's real email (used for contact and the consultation, not for login) |
| `phone`, `dob`, `gender`, `country`, `city` | no | Saved with the customer's details for our care team. They do not fill in the booking (see `state`) |
| `state` | no | Accepted and saved, but **not used by the booking**. The customer may be travelling, so the Location step always starts empty and asks where they are right now: country, state or region, and city |
| `address` | no | Home address (up to 300 characters). Fills in the address of a house call; the customer can change it. A house call cannot be sent without an address |
| `policy` | depends | `{ number, status, validFrom, validTo }`. Required if eligibility is by token |

Create a new token every time the customer taps the button. Do not cache or reuse tokens.

Example (Node):

```js
const jwt = require("jsonwebtoken");
const token = jwt.sign(
  { name, email, phone, policy: { number, status: "active", validTo } },
  privateKeyPem,
  { algorithm: "RS256", keyid: "acko-2026-01", issuer: "acko", audience: "humancare-white-label",
    subject: customerId, expiresIn: "5m", jwtid: crypto.randomUUID() }
);
const url = `https://<our-domain>/white-label/acko#token=${token}`;
```

## 4. Sessions

After sign-in the customer has an 8 hour session, kept in the page's `sessionStorage` (so a reload keeps them signed in, closing the WebView ends it). The 8 hours are never extended. If the session ends, the page asks you for a new link (see `token_request` below) or shows a message.

If your policy is checked by a URL, we call it at sign-in and again when the session renews. A policy that is no longer active ends the session.

## 5. Messages to your app (host bridge)

The page tells your app what is happening. Messages contain only an event name and a reason, never personal or health data.

Message shape: `{ "source": "humancare-white-label", "type": "<type>", ...fields }`

| `type` | When | Fields |
|---|---|---|
| `ready` | The page has loaded | |
| `auth` | Sign-in finished | `status`: `ok` or `rejected`, and `reason` when rejected |
| `step` | The customer moved to another step | |
| `booking_sent` | A request was submitted | |
| `appointment_confirmed` | A doctor confirmed | |
| `close` | The customer asked to leave | `reason` |
| `token_request` | The session ended; send a fresh token | |

How you receive them:

- **React Native WebView:** `onMessage` (the page calls `ReactNativeWebView.postMessage`). The data is a JSON string.
- **Flutter:** add a `JavaScriptChannel` named `HumancareWhiteLabel`.
- **iOS WKWebView:** add a script message handler named `humancareWhiteLabel`.
- **iframe:** `window.addEventListener("message", ...)` on the parent page. Check `event.origin` is our domain.

Reasons you may see on `auth`: `no_token`, `invalid`, `expired`, `reused`, `policy_inactive`, `policy_unverified`, `unavailable`, `account_disabled`, `session_expired`.

### Answering `token_request`

Reply within 8 seconds with a fresh token, in either way:

- post a message to the page: `{ "source": "humancare-white-label", "type": "token", "token": "<jwt>" }`, or
- call `window.HumancareWhiteLabelHost.setToken("<jwt>")`.

If you do not answer, the customer sees "This link has expired" with a Close button, and you receive `close`.

## 6. WebView and iframe setup

- Allow camera and microphone in the WebView (the video consultation needs them). Android: grant the WebView permission request; iOS: set the usage descriptions and allow media capture.
- Enable JavaScript and DOM storage.
- Open the link in the same WebView the customer sees. Do not open it in an external browser, because the session lives in that page.
- iframes on your own domain need a dedicated subdomain and an allow-list of your origins. This is a later phase; ask us before you plan an iframe launch.

## 7. What the customer sees when something is wrong

| Code | Message |
|---|---|
| `token_missing` | Please open this from your app |
| `token_invalid` | This link is not valid |
| `token_expired` | This link has expired |
| `token_reused` | This link was already used |
| `policy_inactive` | Your policy is not active |
| `policy_unverified` | We can't verify your policy right now (with Try again) |
| `partner_disabled`, `partner_not_live` | This service is not available |
| `account_disabled` | This account can't use the service |
| `session_ended` | Your session ended |

## 8. Testing

Test partners work only on our staging environment. Super Admin can create a test link for you to open. Test keys are removed when you go live.

## 9. Webhooks

We send your server a signed HTTPS `POST` when one of your customers' bookings changes. Super Admin sets your
webhook URL (https only, a public address), the events you want, and gives you a signing secret (`whsec_...`) once.
If the secret is rotated, the old one stops working at once.

### Events

| Event | When |
| --- | --- |
| `booking.created` | Your customer sent a booking request |
| `appointment.assigned` | We assigned a doctor |
| `appointment.confirmed` | The doctor confirmed the time |
| `appointment.rescheduled` | The time was changed |
| `appointment.cancelled` | The booking was cancelled |
| `appointment.completed` | The consultation is complete |
| `documents.ready` | A document is ready for the customer (only document types you are set up to receive) |

### Headers

| Header | Value |
| --- | --- |
| `Content-Type` | `application/json` |
| `X-Humancare-Event` | The event name |
| `X-Humancare-Event-Id` | `evt_<uuid>`. The same on every retry of this event: use it to ignore duplicates |
| `X-Humancare-Timestamp` | Unix time in seconds of this attempt |
| `X-Humancare-Signature` | `sha256=<hex>`: HMAC-SHA256 with your secret over `<timestamp>.<raw body>` |

### Body

```json
{
  "id": "evt_7c1e0c8e-6a0d-4b7e-9d43-2f2b1f0f6a11",
  "event": "appointment.confirmed",
  "createdAt": "2026-12-10T09:15:02.118Z",
  "partner": "your-slug",
  "customer": { "externalId": "cust-8812", "policyNumber": "POL-123456" },
  "appointment": {
    "id": "6b1983ca7ecb438330744558",
    "caseNumber": "HC-2026-000123",
    "status": "confirmed",
    "consultationType": "video",
    "scheduledAt": "2026-12-12T04:30:00.000Z",
    "bookedAt": "2026-12-10T08:02:44.000Z",
    "updatedAt": "2026-12-10T09:15:01.900Z"
  }
}
```

`documents.ready` adds `"documents": { "types": ["prescription"] }`. Types: `prescription`, `consultationReport`
(visit note), `certificate`, `medicalReport`.

`status` is one of `requested`, `assigned`, `confirmed`, `completed`, `cancelled`. `consultationType` is `video`,
`house-call` or `in-clinic`.

There is **no health information** in a webhook: no symptoms, reason, diagnosis, prescription or document content.
Your customer sees their documents on our page.

### Answering and retries

Answer with any `2xx` status within 5 seconds; do the real work after answering. Any other answer, a timeout or a
connection error is retried after 1 minute, 5 minutes, 30 minutes, 2 hours and 12 hours; after that the delivery is
marked failed. Super Admin can resend any delivery from the delivery log (same event id). Events can arrive out of
order or more than once: use `X-Humancare-Event-Id` to drop duplicates and `appointment.updatedAt` to keep the latest.

### Checking the signature (Node.js)

```js
const crypto = require("crypto");
const express = require("express");
const app = express();

// Read the raw body: the signature covers the exact bytes we sent.
app.post("/humancare/webhooks", express.raw({ type: "application/json" }), (req, res) => {
  const timestamp = req.get("X-Humancare-Timestamp") || "";
  const signature = req.get("X-Humancare-Signature") || "";
  const expected = "sha256=" + crypto
    .createHmac("sha256", process.env.HUMANCARE_WEBHOOK_SECRET)
    .update(`${timestamp}.${req.body.toString("utf8")}`)
    .digest("hex");

  const fresh = Math.abs(Date.now() / 1000 - Number(timestamp)) < 300; // refuse replays older than 5 minutes
  const valid = signature.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  if (!fresh || !valid) return res.status(401).end();

  const event = JSON.parse(req.body.toString("utf8"));
  res.status(204).end(); // answer first
  // then: skip if event.id was already handled, else update your records
});
```

## 10. Security rules

- Never log the token or put it in a URL's query string.
- Sign tokens only on your server.
- Keep tokens for 5 minutes or less, and one per tap.
- Tell us at once if a private key may have leaked; we will disable it immediately.
- Keep the webhook secret on your server only. Check every webhook's signature and timestamp before trusting it.

## 11. What your customer sees

### Home
Home shows the customer's name, their policy card and any visit in progress. Under "Get care" there are up to three tiles:

- **Virtual visit**: a video call with a doctor. Always shown.
- **House call**: a doctor visits the customer at home. Shown only if house calls are switched on for you.
- **Clinic visit**: we book a clinic near the customer. Shown only if clinic visits are switched on for you.

Which services you offer is set by us (Super Admin, Super Admin > White Label, your company's settings). Tell us which ones you want.

### Booking
The tile the customer taps decides the type of visit; they are not asked again. The steps are: Location, Need, When,
Symptoms, Review. Every visit is covered: the customer pays ₹0.

- **Location**: country, state or region, and city, all required. Nothing is filled in from your token.
- **When**: as soon as possible, or a time they pick. For a house call this step also asks for the home address.
- **Clinic visit**: the customer does not choose a clinic. Our care team picks one near the city they gave and adds it when
  a doctor is assigned. The customer sees the clinic's name and address once the doctor has confirmed the visit.

### Phone and desktop layout
- In your app's WebView (React Native, Flutter or iOS) the customer always sees the phone layout, whatever the screen size.
- In a web browser or an iframe the page follows the width of the window: below 900 pixels it shows the phone layout; at
  900 pixels or wider it shows a desktop layout with a menu at the top (Home, Visits, Records, Notes, notifications) and
  wider screens. Resizing the window switches between them without losing a booking in progress.
- Both layouts use your three brand colours, send the same messages to your app (section 5) and show the same data.

## 12. The company dashboard (for your staff)

Besides the booking pages your customers use, your company gets a read-only dashboard where your own staff can follow the cases your customers booked.

- **Address:** `https://<our site>/white-label-company/login`
- **Who can sign in:** the people you name to us (up to 10 per company). We email each one a link to choose their own password. We never see or send passwords.
- **What it shows:** for each case, the patient's name, **your** customer reference and policy number, the visit type (video, house call or clinic), the status, when it was booked, the doctor's name once assigned, and a status timeline. It does not show the reason for the visit, messages, documents, prices or invoices.
- **What it cannot do:** it is read only. No one can create, change or cancel a case from it. Staff only ever see their own company's cases.
- **Statuses:** Submitted, Doctor assigned, In progress, Completed, Cancelled.
- **Forgot your password?** Use "Forgot your password?" on the sign-in page. The reset link works once and expires after 1 hour.
- **Sessions:** a session ends after 30 minutes without use, or 8 hours after signing in. Five wrong passwords lock the account for 15 minutes.
- **Leavers:** ask us to disable the user. It takes effect at once.

This login is separate from the customer sign-in and from the older partner portal. White label companies cannot use the older partner portal.
