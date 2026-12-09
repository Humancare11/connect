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
| `phone`, `dob`, `gender`, `country`, `city` | no | Pre-fills the booking form |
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

## 9. Security rules

- Never log the token or put it in a URL's query string.
- Sign tokens only on your server.
- Keep tokens for 5 minutes or less, and one per tap.
- Tell us at once if a private key may have leaked; we will disable it immediately.
