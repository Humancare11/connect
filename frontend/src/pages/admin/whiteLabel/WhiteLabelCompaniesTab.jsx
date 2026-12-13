import { useEffect, useState } from "react";
import api from "../../../api";
import { useConfirm } from "../../../components/ui/ConfirmDialog";
import WhiteLabelCompanyPanel from "./WhiteLabelCompanyPanel";
import { CURRENCIES, EMPTY_COMPANY, createProblem, effectiveSlug, pagePath, stateLabel, toCreatePayload } from "./whiteLabelCompany";
import "./PartnerWhiteLabel.css";

function Field({ label, hint, children }) {
  return (
    <div className="sa-field">
      <label>{label}</label>
      {children}
      {hint && <small style={{ color: "#6b7280" }}>{hint}</small>}
    </div>
  );
}

// Super Admin > White Label: the only place a white label company (for example Acko) is created and managed. Standard
// Partner Companies are under Partner Companies and have no white label settings.
export default function WhiteLabelCompaniesTab() {
  const confirm = useConfirm();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_COMPANY);
  const [slugEdited, setSlugEdited] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [open, setOpen] = useState(null);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 4000);
  };

  const load = () =>
    api
      .get("/api/superadmin/white-label/partners")
      .then((res) => setItems(res.data.items || []))
      .catch((err) => setError(err.response?.data?.msg || "Could not load white label companies."))
      .finally(() => setLoading(false));
  useEffect(() => {
    load();
  }, []);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const problem = createProblem(form, slugEdited);

  const create = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    if (problem) return setError(problem);
    setCreating(true);
    try {
      const res = await api.post("/api/superadmin/white-label/partners", toCreatePayload(form, slugEdited));
      setItems((prev) => [res.data.company, ...prev]);
      setForm(EMPTY_COMPANY);
      setSlugEdited(false);
      flash("White label company created. Add its signing key and settings below, then go live.");
      setOpen(res.data.company);
    } catch (err) {
      setError(err.response?.data?.msg || "Failed to create the white label company.");
    }
    setCreating(false);
  };

  const setActive = async (row, active) => {
    if (!active) {
      const ok = await confirm({
        title: "Disable white label company",
        message: `Disable "${row.companyName}"? Its customers can no longer open the booking page or book, and no webhooks are sent. Bookings already made stay as they are.`,
        confirmText: "Disable",
        tone: "danger",
      });
      if (!ok) return;
    }
    setBusyId(row.partnerId);
    try {
      const res = await api.put(`/api/superadmin/white-label/partners/${row.partnerId}/active`, { active });
      setItems((prev) => prev.map((x) => (x.partnerId === row.partnerId ? res.data.company : x)));
      flash(res.data.msg);
    } catch (err) {
      setError(err.response?.data?.msg || "Failed to update the company.");
    }
    setBusyId(null);
  };

  return (
    <>
      <div className="dash-section">
        <h2 className="dash-section-title">Create White Label Company</h2>
        <p className="sa-wl__note" style={{ marginTop: 0 }}>
          For a company whose own app or website opens our booking page (for example Acko). It starts switched off, in Draft, with no keys. It has no
          login account; a normal partner with a login is created under Partner Companies.
        </p>
        <form onSubmit={create} className="sa-form" noValidate>
          {error && <div className="sa-form-error" role="alert">{error}</div>}
          {notice && <div className="sa-form-success">{notice}</div>}
          <div className="sa-form-row">
            <Field label="Company Name *">
              <input required disabled={creating} value={form.companyName} onChange={set("companyName")} />
            </Field>
            <Field label="Address name *" hint={`Page: ${pagePath(effectiveSlug(form, slugEdited) || "…")}. It is the company's ID in signed tokens, so it cannot be changed after creation.`}>
              <input
                disabled={creating}
                value={slugEdited ? form.slug : effectiveSlug(form, false)}
                onChange={(e) => {
                  setSlugEdited(true);
                  setForm({ ...form, slug: e.target.value });
                }}
              />
            </Field>
            <Field label="Billing Currency">
              <select disabled={creating} value={form.billingCurrency} onChange={set("billingCurrency")}>
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>{c.toUpperCase()}</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="sa-form-row">
            <Field label="Contact Person">
              <input disabled={creating} value={form.contactPersonName} onChange={set("contactPersonName")} />
            </Field>
            <Field label="Contact Email">
              <input type="email" disabled={creating} value={form.contactEmail} onChange={set("contactEmail")} />
            </Field>
            <Field label="Contact Phone">
              <input disabled={creating} value={form.contactPhone} onChange={set("contactPhone")} />
            </Field>
          </div>
          <div className="sa-form-row">
            <Field label="Country">
              <input disabled={creating} value={form.country} onChange={set("country")} />
            </Field>
            <Field label="Address">
              <input disabled={creating} value={form.address} onChange={set("address")} />
            </Field>
            <div className="sa-field" />
          </div>
          <button type="submit" className="sa-create-btn" disabled={creating}>
            {creating ? "Creating…" : "+ Create White Label Company"}
          </button>
        </form>
      </div>

      {open && (
        <div style={{ marginTop: 24 }}>
          <WhiteLabelCompanyPanel key={open.partnerId} company={open} onClose={() => setOpen(null)} onChanged={load} />
        </div>
      )}

      <div className="dash-section" style={{ marginTop: 24 }}>
        <h2 className="dash-section-title">White Label Companies ({items.length})</h2>
        {loading ? (
          <p className="dash-empty">Loading white label companies…</p>
        ) : items.length === 0 ? (
          <p className="dash-empty">No white label companies yet. Create one above.</p>
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  {["Code", "Company", "Page", "State", "Keys", "Webhook", "Visit types", "Bookings", "Actions"].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((r, i) => (
                  <tr key={r.partnerId} className={i % 2 === 0 ? "" : "alt"}>
                    <td className="muted">{r.partnerCode}</td>
                    <td className="bold">{r.companyName}</td>
                    <td className="muted"><code>{pagePath(r.slug)}</code></td>
                    <td><span className={`sa-wl__pill sa-wl__pill--${r.active && r.enabled ? r.status : "draft"}`}>{stateLabel(r)}</span></td>
                    <td className="muted">{r.activeKeys}</td>
                    <td className="muted">{r.webhookSet ? "Set" : "—"}</td>
                    <td className="muted">{(r.services || []).map((s) => (s === "house-call" ? "House call" : s === "in-clinic" ? "Clinic" : "Video")).join(", ") || "—"}</td>
                    <td className="muted">{r.bookings}</td>
                    <td>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <button className="btn-approve" style={{ fontSize: 12, padding: "4px 12px" }} onClick={() => setOpen(r)}>
                          Settings
                        </button>
                        <button
                          disabled={busyId === r.partnerId}
                          onClick={() => setActive(r, !r.active)}
                          style={{ fontSize: 12, padding: "4px 12px", borderRadius: 6, border: "none", cursor: "pointer", background: r.active ? "#fef2f2" : "#f0fdf4", color: r.active ? "#dc2626" : "#16a34a" }}
                        >
                          {r.active ? "Disable" : "Enable"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
