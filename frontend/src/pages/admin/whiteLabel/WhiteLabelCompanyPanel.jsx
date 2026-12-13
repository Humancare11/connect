import { useEffect, useState } from "react";
import api from "../../../api";
import WhiteLabelSettingsForm from "./WhiteLabelSettingsForm";
import WhiteLabelKeysPanel from "./WhiteLabelKeysPanel";
import WhiteLabelTestLink from "./WhiteLabelTestLink";
import WhiteLabelWebhookPanel from "./WhiteLabelWebhookPanel";
import WhiteLabelUsersPanel from "./WhiteLabelUsersPanel";
import "./PartnerWhiteLabel.css";

// The settings of one white label company: everything that makes its booking page behave, edited here instead of in
// code. Opened from the White Label list, which remounts it (key) for each company. `company` is a list row
// ({ partnerId, companyName, slug }); `onChanged` is told after a save so the list can refresh.
export default function WhiteLabelCompanyPanel({ company, onClose, onChanged }) {
  const partner = { _id: company.partnerId, companyName: company.companyName, slug: company.slug };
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
          <WhiteLabelSettingsForm key={settings.status + settings.partnerId} settings={settings} options={options} onSaved={(next) => { setSettings(next); onChanged?.(); }} />
          <WhiteLabelKeysPanel settings={settings} onChange={(next) => { setSettings(next); onChanged?.(); }} />
          <WhiteLabelWebhookPanel key={`wh-${settings.partnerId}`} settings={settings} options={options} onChange={setSettings} />
          <WhiteLabelUsersPanel key={`users-${settings.partnerId}`} settings={settings} />
          <WhiteLabelTestLink settings={settings} onChange={setSettings} />
        </>
      )}
    </section>
  );
}
