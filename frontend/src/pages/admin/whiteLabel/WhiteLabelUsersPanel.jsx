import { useEffect, useState } from "react";
import api from "../../../api";
import { useConfirm } from "../../../components/ui/ConfirmDialog";
import { EMPTY_USER, MAX_USERS, addUserProblem, mailOutcome, toAddPayload, userActions, userStateLabel } from "./whiteLabelUsers";

const when = (v) => (v ? new Date(v).toLocaleString() : "Never");

// Dashboard users of one white label company: the people who may sign in at /white-label-company/login to see the
// company's cases (read only). The admin never sets or sees a password or a link: the person gets an email and chooses
// their own password. A user is disabled, never deleted.
export default function WhiteLabelUsersPanel({ settings }) {
  const confirm = useConfirm();
  const base = `/api/superadmin/white-label/partners/${settings.partnerId}/users`;
  const [users, setUsers] = useState(null);
  const [form, setForm] = useState(EMPTY_USER);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let live = true;
    api.get(base)
      .then((res) => live && setUsers(res.data.items))
      .catch((err) => live && setError(err.response?.data?.msg || "Could not load the dashboard users."));
    return () => { live = false; };
  }, [base, tick]);

  const count = users?.length || 0;
  const problem = addUserProblem(form, count);

  async function run(key, request, after) {
    setBusy(key); setError(""); setMessage(null);
    try {
      const res = await request();
      after?.(res.data);
      setTick((t) => t + 1);
    } catch (err) {
      setError(err.response?.data?.msg || "That did not work. Please try again.");
    }
    setBusy("");
  }

  const add = (e) => {
    e.preventDefault();
    if (problem || busy) return;
    run("add", () => api.post(base, toAddPayload(form)), (d) => { setForm(EMPTY_USER); setMessage(mailOutcome("invite", d.user, d.emailSent)); });
  };
  const resend = (u) => run(`r-${u.id}`, () => api.post(`${base}/${u.id}/resend-invite`), (d) => setMessage(mailOutcome("invite", d.user, d.emailSent)));
  const reset = async (u) => {
    if (!(await confirm({ title: "Send a reset link?", message: `${u.email} will be signed out everywhere and emailed a link to choose a new password.`, confirmText: "Send link" }))) return;
    run(`p-${u.id}`, () => api.post(`${base}/${u.id}/reset-password`), (d) => setMessage(mailOutcome("reset", d.user, d.emailSent)));
  };
  const toggle = async (u) => {
    const disabling = u.status !== "disabled";
    if (disabling && !(await confirm({ title: "Disable this user?", message: `${u.email} will be signed out and cannot sign in until enabled again.`, confirmText: "Disable" }))) return;
    run(`t-${u.id}`, () => api.put(`${base}/${u.id}/active`, { active: !disabling }));
  };

  return (
    <div className="sa-wl__block">
      <h3>Dashboard users</h3>
      <p className="sa-wl__note">
        People at {settings.companyName} who can sign in at <code>/white-label-company/login</code> to see their customers' cases (read only).
        They receive an email to choose their own password. Up to {MAX_USERS} users.
      </p>
      {error && <div className="sa-wl__error" role="alert">{error}</div>}
      {message && <div className={message.ok ? "sa-wl__ok" : "sa-wl__notice sa-wl__notice--warn"} role="status">{message.text}</div>}
      {!users && !error && <p className="dash-empty">Loading…</p>}
      {users && users.length === 0 && <p className="sa-wl__note">No dashboard users yet.</p>}
      {users && users.length > 0 && (
        <table className="sa-wl__table">
          <thead><tr><th>Name</th><th>Email</th><th>State</th><th>Last sign-in</th><th /></tr></thead>
          <tbody>
            {users.map((u) => {
              const a = userActions(u);
              return (
                <tr key={u.id}>
                  <td>{u.name}</td><td>{u.email}</td><td>{userStateLabel(u)}</td><td>{when(u.lastLoginAt)}</td>
                  <td className="sa-wl__actions">
                    {a.resend && <button type="button" className="btn-approve" disabled={!!busy} onClick={() => resend(u)}>Resend invite</button>}
                    {a.reset && <button type="button" className="btn-approve" disabled={!!busy} onClick={() => reset(u)}>Send reset link</button>}
                    <button type="button" className="btn-approve" disabled={!!busy} onClick={() => toggle(u)}>{a.toggle}</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <form className="sa-wl__grid" onSubmit={add} aria-label="Add a dashboard user">
        <label>Name<input type="text" maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
        <label>Email<input type="email" maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        <div className="sa-wl__actions">
          <button type="submit" className="btn-approve" disabled={!!problem || !!busy}>Add user and send invite</button>
        </div>
      </form>
      {form.name && problem && <p className="sa-wl__note">{problem}</p>}
    </div>
  );
}
