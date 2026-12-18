import { useState } from "react";
import api from "../../../api";
import { useConfirm } from "../../../components/ui/ConfirmDialog";

const when = (value) => (value ? new Date(value).toLocaleString() : "");

// Signing keys: the partner gives us a PUBLIC key; we never see or store their private key.
export default function WhiteLabelKeysPanel({ settings, onChange }) {
  const confirm = useConfirm();
  const [pem, setPem] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const base = `/api/superadmin/white-label/partners/${settings.partnerId}`;

  const add = async () => {
    setBusy("add");
    setError("");
    try {
      const res = await api.post(`${base}/keys`, { publicKey: pem });
      onChange(res.data);
      setPem("");
    } catch (err) {
      setError(err.response?.data?.msg || "Could not add the key.");
    }
    setBusy("");
  };

  const retire = async (key) => {
    const ok = await confirm({
      title: "Retire signing key",
      message: `Retire key ${key.kid}? Tokens signed with it stop working after 10 minutes. Make sure the partner has switched to a new key.`,
      confirmText: "Retire",
      tone: "danger",
    });
    if (!ok) return;
    setBusy(key.kid);
    setError("");
    try {
      const res = await api.post(`${base}/keys/${encodeURIComponent(key.kid)}/retire`);
      onChange(res.data);
    } catch (err) {
      setError(err.response?.data?.msg || "Could not retire the key.");
    }
    setBusy("");
  };

  return (
    <div className="sa-wl__block">
      <h3>Signing keys</h3>
      <p className="sa-wl__note">
        The partner signs each customer link with its private key (RS256). Paste the matching public key here. To rotate: add the new key first, switch the partner over, then retire the old one.
      </p>
      {settings.keys.length === 0 && <p className="sa-wl__note">No keys yet. A partner cannot go live without one.</p>}
      {settings.keys.map((k) => (
        <div key={k.kid} className={`sa-wl__key${k.active ? "" : " sa-wl__key--retired"}`}>
          <code>{k.kid}</code>
          <span>{k.active ? "Active" : `Retired ${when(k.retiredAt)}`}</span>
          <span className="sa-wl__note" style={{ margin: 0 }}>added {when(k.createdAt)}</span>
          <span className="sa-wl__spacer" />
          {k.active && (
            <button type="button" className="btn-reject" style={{ fontSize: 12, padding: "4px 12px" }} disabled={!!busy} onClick={() => retire(k)}>
              Retire
            </button>
          )}
        </div>
      ))}
      <div className="sa-field" style={{ marginTop: 12 }}>
        <label htmlFor="wl-pem">Add a public key (PEM)</label>
        <textarea
          id="wl-pem"
          className="sa-wl__pem"
          value={pem}
          onChange={(e) => setPem(e.target.value)}
          placeholder={"-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----"}
          spellCheck={false}
        />
      </div>
      {error && <div className="sa-wl__error" role="alert">{error}</div>}
      <div className="sa-wl__actions">
        <button type="button" className="sa-create-btn" disabled={!pem.trim() || !!busy} onClick={add}>
          {busy === "add" ? "Adding…" : "Add key"}
        </button>
      </div>
    </div>
  );
}
