# White label in a partner's website (iframe): plan for `wl.humancareconnect.co`

Status: **plan only.** Nothing in this document has been done: no DNS record, no Render service, no change to
`frontend/render.yaml` headers, no deploy. App WebViews on the main domain (shipping first, Q8) do not need any of it.

## 1. Why a separate subdomain

Today every page of the main site is sent with `X-Frame-Options: DENY` (frontend `render.yaml`) and the API with
helmet `frameguard: deny` (backend `server.js`). That is right for the main site (it stops clickjacking of logins and
payments) and must stay. A partner's website can only frame our booking page if that page is served with a header
that allows exactly that partner's origin. Render static-site headers are per service and per path, not per host, so
the clean way is a second static site on its own host:

- `www.humancareconnect.co` / `humancareconnect.co`: unchanged, `X-Frame-Options: DENY` everywhere.
- `wl.humancareconnect.co`: the same frontend build, but only `/white-label/*` is served, and only there framing is
  allowed for the partner origins listed in Super Admin (`whiteLabel.allowedOrigins`).

## 2. Per-partner `frame-ancestors`

`X-Frame-Options` cannot list origins, so the subdomain uses the CSP header `frame-ancestors` instead (browsers
ignore `X-Frame-Options` when `frame-ancestors` is present, but we simply do not send `X-Frame-Options` there).

```
/white-label/acko/*   Content-Security-Policy: frame-ancestors https://www.acko.com https://app.acko.com
/white-label/<slug>/* Content-Security-Policy: frame-ancestors <that partner's allowedOrigins, space separated>
/*                    Content-Security-Policy: frame-ancestors 'none'      (anything else on the subdomain)
```

The origins come from Super Admin, White Label, "Allowed origins" (already stored and validated: https origins only,
no paths, at most 10). Two ways to turn them into headers:

| Option | How | Good | Bad |
| --- | --- | --- | --- |
| A. Static (recommended first) | One `headers:` entry per live partner in the subdomain service's `render.yaml` | No new code, no new runtime | A new partner or origin needs a `render.yaml` change and a deploy of the subdomain service |
| B. Dynamic | The subdomain's `/white-label/*` HTML is served by the backend (Express), which sets `frame-ancestors` from the partner's `allowedOrigins` on each request (planned file `backend/middleware/whiteLabelFrameHeaders.js`) | Super Admin edits take effect at once | The HTML shell then comes from the API server; needs caching care and a new route |

Start with A (few partners, rare changes). Move to B if partners or origin changes become frequent.

## 3. What changes in `render.yaml`

The main site's `frontend/render.yaml` does **not** change. A new Render static site (for example
`humancare-wl`) is created from the same repository and build command, with its own `render.yaml` section or
dashboard settings:

```yaml
# Subdomain service: wl.humancareconnect.co (same build as the main site)
routes:
  - type: rewrite
    source: /white-label/*
    destination: /200.html
  - type: redirect            # nothing else lives on the subdomain
    source: /*
    destination: https://www.humancareconnect.co/
headers:
  - path: /white-label/acko/*
    name: Content-Security-Policy
    value: "frame-ancestors https://www.acko.com"
  - path: /*
    name: Content-Security-Policy
    value: "frame-ancestors 'none'"
  - path: /*
    name: X-Content-Type-Options
    value: nosniff
  - path: /*
    name: Referrer-Policy
    value: strict-origin-when-cross-origin
  - path: /*
    name: Permissions-Policy
    value: "camera=(self), microphone=(self), geolocation=()"
  - path: /assets/*
    name: Cache-Control
    value: "public, max-age=31536000, immutable"
```

Check before going live: Render applies **every** matching header entry, so make sure `/white-label/acko/*` does not
also get the `'none'` entry (if Render sends both, the browser applies both and blocks the frame). If it does, list
the `'none'` entry only for the paths that are not `/white-label/*` instead of `/*`.

The CSP `<meta>` in `index.html` stays as it is (`frame-ancestors` is ignored in a meta tag anyway).

## 4. Backend changes (environment only)

- `CORS_ALLOWED_ORIGINS` (or `FRONTEND_URL`): add `https://wl.humancareconnect.co`. The framed page calls the API
  from its own origin (the subdomain), not from the partner's origin, so the partner's origins are **not** added to
  CORS. The same list feeds Socket.IO and the S3 bucket CORS (`ensureBucketCors`) for direct uploads.
- Helmet `frameguard: deny` on the API stays: API responses are never framed.
- No change to the white label routes: sessions use tokens in the JSON body, never cookies.

## 5. Cookies and storage in an iframe

- The white label page uses **no cookies**. The access token lives in memory; the refresh token in
  `sessionStorage`. Browsers that block third-party cookies (Safari, Firefox, Chrome) therefore do not break sign-in.
- `sessionStorage` in a cross-site iframe is partitioned by the top-level site (Chrome, Safari, Firefox). It still
  survives a reload of the frame, which is all we use it for. It is not shared with our main site.
- If storage is blocked entirely (some privacy modes), the session lasts until the frame is closed; when it ends the
  page asks the host for a new token (`token_request` message, already built).
- The host bridge already posts to the parent with an explicit target origin (never `*`) and accepts a token
  message only from the parent window and its origin.
- Planned hardening for the iframe launch: accept a parent only when its origin is in the partner's
  `allowedOrigins` (the public partner endpoint can return that list). Not needed for WebViews.

## 6. Camera, microphone and full screen

The partner's iframe must delegate the devices, or the video call cannot start:

```html
<iframe
  src="https://wl.humancareconnect.co/white-label/acko#token=..."
  allow="camera; microphone; fullscreen; display-capture; autoplay"
  style="width:100%;height:100%;border:0"
  title="Doctor consultation"></iframe>
```

Their own page must not block these features with its own `Permissions-Policy`. Our `camera=(self)` /
`microphone=(self)` is correct inside the frame (the framed document is our origin).

## 7. Steps for you (in order)

1. Approve the subdomain (Q8 says it is not created without approval).
2. DNS: add `CNAME wl -> <the new Render static site host>`. Do not touch the apex or `www` records.
3. Render: create the static site from this repository (same build), add the custom domain
   `wl.humancareconnect.co`, wait for its certificate.
4. Put the routes and headers of section 3 in place for each partner that will frame the page.
5. Backend environment: add `https://wl.humancareconnect.co` to `CORS_ALLOWED_ORIGINS` and restart.
6. Super Admin, White Label: fill each partner's "Allowed origins" (their website origins).
7. Test from a page on the partner's origin (or a test page on an allowed origin): sign-in, booking, upload,
   video call with camera and microphone, reload inside the frame, and that a page on any other origin cannot frame
   it (the browser console shows a `frame-ancestors` refusal).
8. Give the partner section 6 (iframe attributes) together with the partner guide.
