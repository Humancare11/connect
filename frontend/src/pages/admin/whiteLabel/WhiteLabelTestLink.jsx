import { useState } from "react";
import api from "../../../api";

// Test tools: a key pair we hold (so a test link can be signed) and a one-use link that signs in as a made-up customer.
// Works only while the partner is "test" and the server is the staging one.
export default function WhiteLabelTestLink({ settings, onChange }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({ name: "Test Customer", email: "test.customer@example.com", policyNumber: "TEST-POLICY-001" });
  const base = `/api/superadmin/white-label/partners/${settings.partnerId}`;

  const generateKey = async () => {
    setBusy("key");
    setError("");
    try {
      onChange((await api.post(`${base}/test-keypair`)).data);
    } catch (err) {
      setError(err.response?.data?.msg || "Could not create the test key.");
    }
    setBusy("");
  };

  const makeLink = async () => {
    setBusy("link");
    setError("");
    setCopied(false);
    try {
      const res = await api.post(`${base}/test-link`, form);
      setLink(res.data.url);
    } catch (err) {
      setLink("");
      setError(err.response?.data?.msg || "Could not create the test link.");
    }
    setBusy("");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setError("Copy failed. Select the link and copy it by hand.");
    }
  };

  if (settings.status === "live") {
    return (
      <div className="sa-wl__block">
        <h3>Test link</h3>
        <p className="sa-wl__note">A live partner has no test key. Set the partner back to Test to use test links.</p>
      </div>
    );
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <div className="sa-wl__block">
      <h3>Test link</h3>
      <p className="sa-wl__note">
        Makes a link that signs in as a made-up customer. It works once and expires after 5 minutes. Needs status Test, white label on, and the staging server.
      </p>
      {!settings.environment.staging && (
        <div className="sa-wl__notice sa-wl__notice--warn">This is not the staging server (WHITE_LABEL_ENV is not "staging"), so test links are switched off here.</div>
      )}
      <div className="sa-wl__actions" style={{ marginTop: 0 }}>
        <button type="button" className="btn-approve" disabled={!!busy} onClick={generateKey}>
          {settings.testKey ? "Replace test key" : "Create test key"}
        </button>
        {settings.testKey && <span className="sa-wl__note" style={{ alignSelf: "center" }}>Test key {settings.testKey.kid}</span>}
      </div>
      <div className="sa-wl__grid" style={{ marginTop: 12 }}>
        <div className="sa-field"><label htmlFor="wl-t-name">Customer name</label><input id="wl-t-name" value={form.name} onChange={set("name")} /></div>
        <div className="sa-field"><label htmlFor="wl-t-email">Customer email</label><input id="wl-t-email" value={form.email} onChange={set("email")} /></div>
        <div className="sa-field"><label htmlFor="wl-t-pol">Policy number</label><input id="wl-t-pol" value={form.policyNumber} onChange={set("policyNumber")} /></div>
      </div>
      <div className="sa-wl__actions">
        <button type="button" className="sa-create-btn" disabled={!settings.canCreateTestLink || !!busy} onClick={makeLink}>
          {busy === "link" ? "Creating…" : "Create test link"}
        </button>
      </div>
      {error && <div className="sa-wl__error" role="alert">{error}</div>}
      {link && (
        <div style={{ marginTop: 12 }}>
          <textarea className="sa-wl__link" readOnly value={link} onFocus={(e) => e.target.select()} aria-label="Test link" />
          <div className="sa-wl__actions">
            <button type="button" className="btn-approve" onClick={copy}>{copied ? "Copied" : "Copy link"}</button>
            <a className="btn-approve" href={link} target="_blank" rel="noreferrer noopener" style={{ textDecoration: "none", display: "inline-block" }}>Open in new tab</a>
          </div>
        </div>
      )}
    </div>
  );
}
