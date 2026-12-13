import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { companyApi } from "./companyApi";
import { useCompany } from "./CompanyContext";
import { BASE, errorMessage, looksLikeEmail, newPasswordProblem, tokenHolder } from "./companyLogic";
import { takeTokenFromLocation } from "../../utils/whiteLabel/tokenFromHash";

function Card({ title, intro, children }) {
  return (
    <main className="wlc-auth">
      <div className="wlc-card">
        <h1 className="wlc-card__title">{title}</h1>
        {intro && <p className="wlc-card__intro">{intro}</p>}
        {children}
      </div>
    </main>
  );
}

function Field({ id, label, error, ...input }) {
  return (
    <div className="wlc-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} className="wlc-input" aria-invalid={error ? "true" : undefined} aria-describedby={error ? `${id}-err` : undefined} {...input} />
      {error && <p id={`${id}-err`} className="wlc-field__err">{error}</p>}
    </div>
  );
}

const Alert = ({ children }) => (children ? <p className="wlc-alert" role="alert">{children}</p> : null);

export function LoginPage() {
  const { status, signIn, expired } = useCompany();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (status === "ready") return <Navigate to={`${BASE}/dashboard`} replace />;

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    if (!looksLikeEmail(email) || !password) { setError("Enter your email address and password."); return; }
    setBusy(true); setError("");
    try {
      await signIn(email.trim(), password);
      setPassword("");
      nav(`${BASE}/dashboard`, { replace: true });
    } catch (err) {
      setError(err?.response?.status === 401 ? "Invalid email or password." : errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Card title="Sign in" intro="Cases from your customers who booked through the app.">
      {expired && <p className="wlc-note" role="status">Your session ended. Please sign in again.</p>}
      <form onSubmit={submit} noValidate>
        <Field id="wlc-email" label="Email address" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field id="wlc-password" label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Alert>{error}</Alert>
        <button className="wlc-btn" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
      <p className="wlc-links"><Link to={`${BASE}/forgot`}>Forgot your password?</Link></p>
    </Card>
  );
}

export function ForgotPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    if (!looksLikeEmail(email)) { setError("Enter a valid email address."); return; }
    setBusy(true); setError("");
    try { await companyApi.forgot(email.trim()); setDone(true); }
    catch (err) { setError(errorMessage(err)); }
    setBusy(false);
  }

  return (
    <Card title="Reset your password" intro="Enter your email address and we will send you a link to choose a new password.">
      {done ? (
        <p className="wlc-note" role="status">If that email address has an account, a reset link is on its way. The link works once and expires in 1 hour.</p>
      ) : (
        <form onSubmit={submit} noValidate>
          <Field id="wlc-forgot-email" label="Email address" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Alert>{error}</Alert>
          <button className="wlc-btn" type="submit" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
        </form>
      )}
      <p className="wlc-links"><Link to={`${BASE}/login`}>Back to sign in</Link></p>
    </Card>
  );
}

// The link in the email is /white-label-company/set-password#token=... The token is read once and the fragment is
// removed from the address bar straight away; it is kept in memory only and dropped after use.

export function SetPasswordPage() {
  // Read once, on the first render: take the token from the address (which removes it there) into memory.
  const [token, setToken] = useState(() => {
    const t = takeTokenFromLocation();
    if (t) tokenHolder.set(t); // survives a second render (React development mode renders twice)
    return tokenHolder.get();
  });
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => () => { setPassword(""); setConfirm(""); }, []);

  if (done) {
    return (
      <Card title="Password saved">
        <p className="wlc-note" role="status">Your password is set. You can sign in now.</p>
        <Link className="wlc-btn wlc-btn--link" to={`${BASE}/login`}>Go to sign in</Link>
      </Card>
    );
  }
  if (!token) {
    return (
      <Card title="This link cannot be used">
        <p className="wlc-card__intro">The link is missing, already used, or has expired. Ask for a new one.</p>
        <p className="wlc-links"><Link to={`${BASE}/forgot`}>Send me a new link</Link></p>
      </Card>
    );
  }

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const problem = newPasswordProblem(password, confirm);
    if (problem) { setError(problem); return; }
    setBusy(true); setError("");
    try {
      await companyApi.setPassword(token, password);
      tokenHolder.clear(); setToken("");
      setPassword(""); setConfirm("");
      setDone(true);
    } catch (err) {
      setError(errorMessage(err, "This link is invalid or has expired. Ask for a new one."));
    }
    setBusy(false);
  }

  return (
    <Card title="Choose your password" intro="Use at least 8 characters, with upper and lower case letters, a number and a symbol.">
      <form onSubmit={submit} noValidate>
        <input type="text" name="username" autoComplete="username" value="" readOnly hidden />
        <Field id="wlc-new" label="New password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Field id="wlc-confirm" label="Repeat the password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <Alert>{error}</Alert>
        <button className="wlc-btn" type="submit" disabled={busy}>{busy ? "Saving…" : "Save password"}</button>
      </form>
    </Card>
  );
}
