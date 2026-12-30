import { useEffect, useRef, useState } from "react";
import api from "../../api";

// "Forgot password?" on the partner login page: the email, the code from the email, the new password. It uses the same
// addresses as the patient login (/api/auth/send-forgot-otp and the two after it): they work for partner logins too.
const post = (path, body) => api.post(`/api/auth/${path}`, body, { skipAuthRefresh: true });
const RESEND_AFTER = 30; // seconds
const WORDS = {
  email: ["Forgot your password?", "Type your login email. We send you a 6‑digit code.", "Send the code", "Sending"],
  code: ["Check your email", "", "Continue", "Checking"],
  password: ["Choose a new password", "At least 8 characters, with a capital letter, a small letter, a number and a symbol.", "Save the new password", "Saving"],
};

export default function PartnerForgot({ email: typed, onClose, onDone }) {
  const [step, setStep] = useState("email"), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [email, setEmail] = useState(typed), [code, setCode] = useState(""), [token, setToken] = useState("");
  const [password, setPassword] = useState(""), [again, setAgain] = useState(""), [show, setShow] = useState(false);
  const [wait, setWait] = useState(0), box = useRef(null);

  useEffect(() => { box.current?.focus(); }, [step]);
  useEffect(() => {
    if (!wait) return undefined;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const run = async (work, other) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (err) {
      setError(err.response?.data?.msg || other);
    } finally {
      setBusy(false);
    }
  };
  const send = () => run(async () => {
    await post("send-forgot-otp", { email: email.trim() });
    setCode("");
    setWait(RESEND_AFTER);
    setStep("code");
  }, "The code was not sent. Check your internet and try again.");
  const submit = (e) => {
    e.preventDefault();
    if (step === "email") return send();
    if (step === "code") {
      if (code.length !== 6) return setError("Type the 6 numbers from the email.");
      return run(async () => {
        const res = await post("verify-forgot-otp", { email: email.trim(), otp: code });
        setToken(res.data.resetToken);
        setStep("password");
      }, "The code was not checked. Check your internet and try again.");
    }
    if (password !== again) return setError("The two passwords are not the same.");
    return run(async () => {
      await post("reset-password", { resetToken: token, newPassword: password });
      onDone(email.trim());
    }, "The password was not saved. Check your internet and try again.");
  };

  const [title, help, go, going] = WORDS[step];
  const wrong = error ? { "aria-invalid": "true", "aria-describedby": "ptl-forgot-error" } : {};
  const secret = (id, label, value, set, first) => (
    <div className="ptl-login-password">
      <input {...wrong} ref={first ? box : undefined} id={id} type={show ? "text" : "password"} aria-label={label} placeholder={label} value={value} onChange={(e) => set(e.target.value)} required autoComplete="new-password" maxLength={128} disabled={busy} />
      {first && <button type="button" className="ptl-login-show" onClick={() => setShow(!show)} aria-label={show ? "Hide passwords" : "Show passwords"}>{show ? "Hide" : "Show"}</button>}
    </div>
  );
  return (
    <>
      <div className="ptl-login-words">
        <h1>{title}</h1>
        <p>{step === "code" ? <>If <b>{email.trim()}</b> has a login, we sent a 6‑digit code to it. The code works for 10 minutes.</> : help}</p>
      </div>
      {error && <p className="ptl-login-error" id="ptl-forgot-error" role="alert">{error}</p>}
      <form onSubmit={submit} className="ptl-login-form">
        <div className="ptl-login-fields">
          {step === "email" && <div className="ptl-login-field"><input {...wrong} ref={box} id="ptl-forgot-email" type="email" aria-label="Email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" disabled={busy} /></div>}
          {step === "code" && <div className="ptl-login-field"><input {...wrong} ref={box} id="ptl-forgot-code" className="ptl-login-code" type="text" inputMode="numeric" autoComplete="one-time-code" aria-label="6-digit code" placeholder="6-digit code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} required disabled={busy} /></div>}
          {step === "password" && <><div className="ptl-login-field">{secret("ptl-new-password", "New password", password, setPassword, true)}</div><div className="ptl-login-field">{secret("ptl-new-password-again", "New password again", again, setAgain)}</div></>}
        </div>
        <button type="submit" className="ptl-login-go" disabled={busy}>{busy ? going : go}</button>
      </form>
      <div className="ptl-login-links">
        <button type="button" className="ptl-login-link" onClick={onClose}>Back to log in</button>
        {step === "code" && <button type="button" className="ptl-login-link" onClick={send} disabled={busy || wait > 0}>{wait ? `Send again in ${wait} s` : "Send the code again"}</button>}
      </div>
    </>
  );
}
