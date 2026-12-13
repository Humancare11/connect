import { useState } from "react";
import api from "../../../api";
import { useConfirm } from "../../../components/ui/ConfirmDialog";
import { DOCUMENT_LABELS, SERVICE_LABELS, firstProblem, toForm, toPayload, toggleInList } from "./whiteLabelForm";

function Checks({ legend, items, selected, labels = {}, onToggle }) {
  return (
    <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
      <legend style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>{legend}</legend>
      <div className="sa-wl__checks">
        {items.map((item) => (
          <label key={item}>
            <input type="checkbox" checked={selected.includes(item)} onChange={() => onToggle(item)} />
            {labels[item] || item}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function WhiteLabelSettingsForm({ settings, options, onSaved }) {
  const confirm = useConfirm();
  const [form, setForm] = useState(() => toForm(settings));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const set = (key) => (e) => {
    setSaved(false);
    setForm((f) => ({ ...f, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  };
  const toggle = (key) => (value) => {
    setSaved(false);
    setForm((f) => ({ ...f, [key]: toggleInList(f[key], value) }));
  };

  const save = async (e) => {
    e.preventDefault();
    setError("");
    const problem = firstProblem(form);
    if (problem) return setError(problem);
    if (form.status === "live" && settings.status !== "live") {
      const ok = await confirm({
        title: "Go live",
        message: "Go live? Customers of this partner will be able to open the booking page from the partner's real app. The test key will be deleted.",
        confirmText: "Go live",
      });
      if (!ok) return undefined;
    }
    setSaving(true);
    try {
      const res = await api.put(`/api/superadmin/white-label/partners/${settings.partnerId}`, toPayload(form));
      setForm(toForm(res.data));
      onSaved(res.data);
      setSaved(true);
    } catch (err) {
      setError(err.response?.data?.msg || "Could not save.");
    }
    setSaving(false);
    return undefined;
  };

  const specialtyChoices = [...new Set([...(options?.specialties || []), ...form.specialties])];

  return (
    <form onSubmit={save} className="sa-form" style={{ padding: 0, boxShadow: "none" }} noValidate>
      <div className="sa-wl__grid">
        <div className="sa-field">
          <label htmlFor="wl-status">Status</label>
          <select id="wl-status" value={form.status} onChange={set("status")}>
            <option value="draft">Draft (nobody can open it)</option>
            <option value="test">Test (staging server only)</option>
            <option value="live">Live</option>
          </select>
        </div>
        {[
          ["primary", "Main colour (buttons, top bar, policy card)", "#12467A"],
          ["primaryDark", "Dark colour (card gradient, text on soft)", "#0A2A4D"],
          ["primarySoft", "Soft colour (selected cards, chips)", "#E8F0FA"],
        ].map(([field, label, fallback]) => (
          <div className="sa-field" key={field}>
            <label htmlFor={`wl-${field}`}>{label}</label>
            <div style={{ display: "flex", gap: 8 }}>
              <input type="color" aria-label={`Pick ${field}`} value={/^#[0-9a-fA-F]{6}$/.test(form[field]) ? form[field] : fallback} onChange={set(field)} style={{ width: 44, padding: 2 }} />
              <input id={`wl-${field}`} value={form[field]} onChange={set(field)} />
            </div>
          </div>
        ))}
        <div className="sa-field">
          <label htmlFor="wl-logo">Logo file key</label>
          <input id="wl-logo" value={form.logoKey} onChange={set("logoKey")} placeholder="uploaded file key" />
        </div>
      </div>
      <label className="sa-wl__checks" style={{ margin: "12px 0" }}>
        <span style={{ display: "inline-flex", gap: 6, alignItems: "center", fontSize: 14 }}>
          <input type="checkbox" checked={form.enabled} onChange={set("enabled")} /> White label is on for this partner
        </span>
      </label>

      <div className="sa-wl__block">
        <h3>Services and specialties</h3>
        <Checks legend="Services" items={Object.keys(SERVICE_LABELS)} labels={SERVICE_LABELS} selected={form.services} onToggle={toggle("services")} />
        <p className="sa-wl__note" style={{ marginTop: 12 }}>Specialties ({form.specialties.length} chosen)</p>
        <div className="sa-wl__specs">
          <div className="sa-wl__checks">
            {specialtyChoices.map((name) => (
              <label key={name}>
                <input type="checkbox" checked={form.specialties.includes(name)} onChange={() => toggle("specialties")(name)} />
                {name}
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="sa-wl__block">
        <h3>Eligibility</h3>
        <div className="sa-wl__grid">
          <div className="sa-field">
            <label htmlFor="wl-elig">How we check the policy</label>
            <select id="wl-elig" value={form.eligibilityMode} onChange={set("eligibilityMode")}>
              <option value="token">Trust the policy in the signed link</option>
              <option value="verifyUrl">Ask the partner's server</option>
            </select>
          </div>
          {form.eligibilityMode === "verifyUrl" && (
            <div className="sa-field">
              <label htmlFor="wl-verify">Verify URL (https)</label>
              <input id="wl-verify" value={form.verifyUrl} onChange={set("verifyUrl")} placeholder="https://partner.example.com/verify" />
            </div>
          )}
        </div>
        {form.eligibilityMode === "verifyUrl" && (
          <p className="sa-wl__note">We call it with a 3 second limit. If it does not answer, the customer sees "can't verify your policy right now". A good answer is remembered for 10 minutes.</p>
        )}
      </div>

      <div className="sa-wl__block">
        <h3>Booking requests</h3>
        <div className="sa-wl__grid">
          <div className="sa-field"><label htmlFor="wl-ws">Window starts (patient local time)</label><input id="wl-ws" type="time" value={form.windowStart} onChange={set("windowStart")} /></div>
          <div className="sa-field"><label htmlFor="wl-we">Window ends</label><input id="wl-we" type="time" value={form.windowEnd} onChange={set("windowEnd")} /></div>
          <div className="sa-field">
            <label htmlFor="wl-step">Slot length</label>
            <select id="wl-step" value={form.slotMinutes} onChange={set("slotMinutes")}>
              {[15, 20, 30, 60].map((m) => <option key={m} value={m}>{m} minutes</option>)}
            </select>
          </div>
          <div className="sa-field"><label htmlFor="wl-max">Requests per slot, per specialty</label><input id="wl-max" type="number" min="1" max="50" value={form.maxPerSlot} onChange={set("maxPerSlot")} /></div>
        </div>
      </div>

      <div className="sa-wl__block">
        <h3>Price shown (struck through, customer pays 0)</h3>
        <div className="sa-wl__grid">
          <div className="sa-field"><label htmlFor="wl-pa">Amount (empty = use the specialty price)</label><input id="wl-pa" inputMode="decimal" value={form.priceAmount} onChange={set("priceAmount")} /></div>
          <div className="sa-field">
            <label htmlFor="wl-pc">Currency</label>
            <select id="wl-pc" value={form.priceCurrency} onChange={set("priceCurrency")}>
              {(options?.currencies || ["inr", "usd", "eur", "gbp"]).map((c) => <option key={c} value={c}>{c.toUpperCase()}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="sa-wl__block">
        <h3>Customer messages and documents</h3>
        <div className="sa-wl__checks">
          <label><input type="checkbox" checked={form.patientEmail} onChange={set("patientEmail")} /> Email the customer (booking, confirmation, documents)</label>
          <label><input type="checkbox" checked={form.patientPush} onChange={set("patientPush")} /> Push notifications to the customer</label>
        </div>
        <p className="sa-wl__note">Off by default. The in-app bell and the Upcoming card always work.</p>
        <Checks legend="Documents shared with the partner in webhooks" items={options?.documentTypes || Object.keys(DOCUMENT_LABELS)} labels={DOCUMENT_LABELS} selected={form.sharedDocuments} onToggle={toggle("sharedDocuments")} />
      </div>

      <div className="sa-wl__block">
        <h3>Where the page may be framed</h3>
        <div className="sa-field">
          <label htmlFor="wl-origins">Allowed website origins (one per line, https only)</label>
          <textarea id="wl-origins" rows={3} value={form.allowedOrigins} onChange={set("allowedOrigins")} placeholder="https://www.partner.example.com" />
        </div>
        <p className="sa-wl__note">Used when the partner shows the page inside its website. App WebViews do not need this.</p>
      </div>

      <div className="sa-wl__block">
        <h3>Invoice details</h3>
        <div className="sa-wl__grid">
          <div className="sa-field"><label htmlFor="wl-bn">Bill to</label><input id="wl-bn" value={form.billToName} onChange={set("billToName")} /></div>
          <div className="sa-field"><label htmlFor="wl-tx">Tax id</label><input id="wl-tx" value={form.taxId} onChange={set("taxId")} /></div>
          <div className="sa-field"><label htmlFor="wl-pt">Payment terms</label><input id="wl-pt" value={form.paymentTerms} onChange={set("paymentTerms")} /></div>
        </div>
        <div className="sa-field" style={{ marginTop: 12 }}><label htmlFor="wl-ad">Billing address</label><textarea id="wl-ad" rows={2} value={form.invoiceAddress} onChange={set("invoiceAddress")} /></div>
      </div>

      {error && <div className="sa-wl__error" role="alert">{error}</div>}
      {saved && <div className="sa-wl__ok" role="status">Saved.</div>}
      <div className="sa-wl__actions">
        <button type="submit" className="sa-create-btn" disabled={saving}>{saving ? "Saving…" : "Save settings"}</button>
      </div>
    </form>
  );
}
