import { useEffect, useState } from "react";
import api from "../../api";
import WhiteLabelSettingsForm from "./whiteLabel/WhiteLabelSettingsForm";
import WhiteLabelKeysPanel from "./whiteLabel/WhiteLabelKeysPanel";
import WhiteLabelTestLink from "./whiteLabel/WhiteLabelTestLink";
import WhiteLabelWebhookPanel from "./whiteLabel/WhiteLabelWebhookPanel";
import "./whiteLabel/PartnerWhiteLabel.css";

// The "White Label" panel of a Partner Company: everything that makes this partner's booking page behave, edited here
// instead of in code. Opened from the Partner Companies list, which remounts it (key) for each partner.
export default function PartnerWhiteLabelTab({ partner, onClose }) {
  const [settings, setSettings] = useState(null);
  const [options, setOptions] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    Promise.all([
      api.get(`/api/superadmin/white-label/partners/${partner._id}`),
      api.get("/api/superadmin/white-label/options"),
    ])
      .then(([s, o]) => {
        if (!live) return;
        setSettings(s.data);
        setOptions(o.data);
      })
      .catch((err) => live && setError(err.response?.data?.msg || "Could not load white label settings."));
    return () => {
      live = false;
    };
  }, [partner._id]);

  return (
    <section className="sa-wl" aria-label={`White label settings for ${partner.companyName}`}>
      <div className="sa-wl__head">
        <h2>White Label: {partner.companyName}</h2>
        {settings && <span className={`sa-wl__pill sa-wl__pill--${settings.status}`}>{settings.status}</span>}
        <span className="sa-wl__spacer" />
        <button type="button" className="btn-approve" onClick={onClose}>Close</button>
      </div>
      <p className="sa-wl__note">
        Page address: <code>/white-label/{partner.slug}</code>. Every difference between partners is set here; no code change or deploy is needed.
      </p>
      {error && <div className="sa-wl__error" role="alert">{error}</div>}
      {!settings && !error && <p className="dash-empty">Loading…</p>}
      {settings && (
        <>
          {!settings.environment.staging && settings.status === "test" && (
            <div className="sa-wl__notice sa-wl__notice--warn">This server is not the staging server, so Test partners cannot open sessions here.</div>
          )}
          <WhiteLabelSettingsForm key={settings.status + settings.partnerId} settings={settings} options={options} onSaved={setSettings} />
          <WhiteLabelKeysPanel settings={settings} onChange={setSettings} />
          <WhiteLabelWebhookPanel key={`wh-${settings.partnerId}`} settings={settings} options={options} onChange={setSettings} />
          <WhiteLabelTestLink settings={settings} onChange={setSettings} />
        </>
      )}
    </section>
  );
}
