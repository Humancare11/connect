import { useRef, useState } from "react";
import api from "../../../api";
import useModalA11y from "../../../hooks/useModalA11y";
import { SUPPORT_STEPS } from "./content";
import { CloseIcon } from "./icons";

export default function SupportModal({ email, initialStep, onClose }) {
  const panel = useRef(null);
  const [step, setStep] = useState(initialStep);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  useModalA11y(panel, true, onClose);

  const submit = async () => {
    if (!text.trim()) {
      setMessage({ ok: false, text: "Please describe your issue or question." });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await api.post(
        "/api/tickets/create",
        {
          title: `Onboarding support – ${step}`,
          description: text.trim(),
          category: "onboarding",
          userTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        },
        { authRole: "doctor" },
      );
      setText("");
      setMessage({ ok: true, text: "Your request has been sent. Our team will get back to you." });
    } catch (err) {
      setMessage({ ok: false, text: err.response?.data?.message || "Could not send your request. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="de-drawer" role="presentation" data-lenis-prevent onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="de-modal" ref={panel} role="dialog" aria-modal="true" aria-labelledby="de-support-title">
        <button type="button" className="de-close" onClick={onClose} aria-label="Close"><CloseIcon /></button>
        <h2 id="de-support-title">Contact Onboarding Support</h2>
        <p className="de-sub">Share your question and the step you&apos;re on.</p>
        <label htmlFor="de-support-email">Email address</label>
        <input id="de-support-email" type="email" value={email} readOnly />
        <label htmlFor="de-support-step">Onboarding step</label>
        <select id="de-support-step" value={step} onChange={(e) => setStep(e.target.value)}>
          {SUPPORT_STEPS.map((s) => <option key={s}>{s}</option>)}
        </select>
        <label htmlFor="de-support-text">How can we help?</label>
        <textarea id="de-support-text" value={text} maxLength={2000} placeholder="Describe your issue or question" onChange={(e) => setText(e.target.value)} />
        {message && <div className={message.ok ? "de-notice" : "de-notice de-notice-error"} role="status">{message.text}</div>}
        <button type="button" className="de-button de-blue" onClick={submit} disabled={busy}>
          {busy ? "Sending…" : "Submit Request"}
        </button>
      </div>
    </div>
  );
}
