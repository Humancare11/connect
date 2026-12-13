import { useCallback, useEffect, useState } from "react";
import api from "../../../api";
import { useConfirm } from "../../../components/ui/ConfirmDialog";

const EVENT_LABELS = {
  "booking.created": "Booking created",
  "appointment.assigned": "Doctor assigned",
  "appointment.confirmed": "Appointment confirmed",
  "appointment.rescheduled": "Appointment rescheduled",
  "appointment.cancelled": "Appointment cancelled",
  "appointment.completed": "Consultation completed",
  "documents.ready": "Documents ready (types only)",
};
const STATUS_LABEL = { pending: "Retrying", sending: "Sending", sent: "Sent", failed: "Failed" };
const when = (value) => (value ? new Date(value).toLocaleString() : "—");

// Webhooks to the partner (Phase 5): where to send, which events, the signing secret (shown once), and the delivery
// log with Resend. Payloads carry ids, status and times only; never health data.
export default function WhiteLabelWebhookPanel({ settings, options, onChange }) {
  const confirm = useConfirm();
  const base = `/api/superadmin/white-label/partners/${settings.partnerId}`;
  const allEvents = options?.webhookEvents || Object.keys(EVENT_LABELS);
  const [url, setUrl] = useState(settings.webhook?.url || "");
  const [events, setEvents] = useState(settings.webhook?.events || []);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [secret, setSecret] = useState("");
  const [log, setLog] = useState({ items: [], page: 1, pages: 1, total: 0 });
  const [logFilter, setLogFilter] = useState("");
  const [logPage, setLogPage] = useState(1);
  const [logError, setLogError] = useState("");
  const [logTick, setLogTick] = useState(0);

  const loadLog = useCallback(
    () =>
      api
        .get(`${base}/webhook/deliveries`, { params: { page: logPage, ...(logFilter ? { status: logFilter } : {}) } })
        .then((res) => {
          setLog(res.data);
          setLogError("");
        })
        .catch((err) => setLogError(err.response?.data?.msg || "Could not load the delivery log.")),
    [base, logPage, logFilter]
  );

  useEffect(() => {
    let live = true;
    api
      .get(`${base}/webhook/deliveries`, { params: { page: logPage, ...(logFilter ? { status: logFilter } : {}) } })
      .then((res) => live && (setLog(res.data), setLogError("")))
      .catch((err) => live && setLogError(err.response?.data?.msg || "Could not load the delivery log."));
    return () => {
      live = false;
    };
  }, [base, logPage, logFilter, logTick]);

  const toggle = (event) => setEvents((list) => (list.includes(event) ? list.filter((e) => e !== event) : [...list, event]));

  const save = async () => {
    setBusy("save");
    setError("");
    setSaved(false);
    try {
      const res = await api.put(base, { webhook: { url: url.trim(), events } });
      onChange(res.data);
      setSaved(true);
    } catch (err) {
      setError(err.response?.data?.msg || "Could not save the webhook settings.");
    }
    setBusy("");
  };

  const rotate = async () => {
    if (settings.webhook?.hasSecret) {
      const ok = await confirm({
        title: "Make a new webhook secret",
        message: "The old secret stops working at once. The partner must switch to the new one, or their signature check will fail.",
        confirmText: "Make new secret",
        tone: "danger",
      });
      if (!ok) return;
    }
    setBusy("rotate");
    setError("");
    try {
      const res = await api.post(`${base}/webhook/rotate-secret`);
      setSecret(res.data.secret);
      onChange({ ...settings, webhook: { ...settings.webhook, hasSecret: true } });
    } catch (err) {
      setError(err.response?.data?.msg || "Could not make a new secret.");
    }
    setBusy("");
  };

  const resend = async (row) => {
    setBusy(row.id);
    try {
      await api.post(`${base}/webhook/deliveries/${row.id}/resend`);
    } catch (err) {
      setLogError(err.response?.data?.msg || "Could not resend.");
    }
    setBusy("");
    setLogTick((n) => n + 1);
  };

  return (
    <div className="sa-wl__block">
      <h3>Webhooks</h3>
      <p className="sa-wl__note">
        We POST a signed JSON message to the partner when a booking changes. It holds our ids, the partner&apos;s customer id and policy number, the event,
        status and times; never health data. Failed sends are retried after 1 min, 5 min, 30 min, 2 h and 12 h.
      </p>

      <div className="sa-field">
        <label htmlFor="wl-webhook-url">Webhook URL (https)</label>
        <input id="wl-webhook-url" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://api.partner.example/humancare/webhooks" />
      </div>
      <fieldset style={{ border: 0, padding: 0, margin: "12px 0 0" }}>
        <legend className="sa-wl__note" style={{ margin: "0 0 6px" }}>Events</legend>
        <div className="sa-wl__checks">
          {allEvents.map((e) => (
            <label key={e}>
              <input type="checkbox" checked={events.includes(e)} onChange={() => toggle(e)} />
              {EVENT_LABELS[e] || e}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="sa-wl__note">&ldquo;Documents ready&rdquo; is sent only for the document types ticked under &ldquo;Documents shared with the partner&rdquo; above.</p>

      <div className="sa-wl__key">
        <span>Signing secret: {settings.webhook?.hasSecret ? "set" : "not set (nothing is sent until one exists)"}</span>
        <span className="sa-wl__spacer" />
        <button type="button" className="sa-create-btn" disabled={!!busy} onClick={rotate}>
          {busy === "rotate" ? "Making…" : settings.webhook?.hasSecret ? "Rotate secret" : "Make secret"}
        </button>
      </div>
      {secret && (
        <div className="sa-wl__notice sa-wl__notice--warn" role="status">
          <p style={{ margin: "0 0 6px" }}>Copy this secret now and give it to the partner securely. It will not be shown again.</p>
          <textarea className="sa-wl__link" readOnly value={secret} onFocus={(e) => e.target.select()} aria-label="New webhook secret" style={{ minHeight: 44 }} />
          <div className="sa-wl__actions">
            <button type="button" className="btn-approve" onClick={() => navigator.clipboard?.writeText(secret)}>Copy</button>
            <button type="button" className="btn-approve" onClick={() => setSecret("")}>I have copied it</button>
          </div>
        </div>
      )}

      {error && <div className="sa-wl__error" role="alert">{error}</div>}
      {saved && <div className="sa-wl__ok" role="status">Saved.</div>}
      <div className="sa-wl__actions">
        <button type="button" className="sa-create-btn" disabled={!!busy} onClick={save}>
          {busy === "save" ? "Saving…" : "Save webhook settings"}
        </button>
      </div>

      <h3 style={{ marginTop: 20 }}>Delivery log</h3>
      <div className="sa-wl__actions" style={{ marginTop: 0, alignItems: "center" }}>
        <label className="sa-wl__note" htmlFor="wl-webhook-filter" style={{ margin: 0 }}>Show</label>
        <select
          id="wl-webhook-filter"
          value={logFilter}
          onChange={(e) => {
            setLogFilter(e.target.value);
            setLogPage(1);
          }}
        >
          <option value="">All</option>
          {Object.entries(STATUS_LABEL).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <button type="button" className="btn-approve" onClick={loadLog}>Refresh</button>
        <span className="sa-wl__note" style={{ margin: 0 }}>{log.total} total</span>
      </div>
      {logError && <div className="sa-wl__error" role="alert">{logError}</div>}
      {log.items.length === 0 ? (
        <p className="sa-wl__note">No deliveries yet.</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table className="sa-wl__table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Status</th>
                <th>Attempts</th>
                <th>Last code</th>
                <th>Last attempt</th>
                <th>Next try</th>
                <th>Event id</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {log.items.map((row) => (
                <tr key={row.id}>
                  <td>{EVENT_LABELS[row.event] || row.event}</td>
                  <td>
                    <span className={`sa-wl__pill sa-wl__pill--wh-${row.status}`}>{STATUS_LABEL[row.status] || row.status}</span>
                  </td>
                  <td>{row.attempts}{row.resends ? ` (resent ${row.resends}×)` : ""}</td>
                  <td>{row.lastResponseCode ?? (row.lastError || "—")}</td>
                  <td>{when(row.lastAttemptAt)}</td>
                  <td>{row.nextAttemptAt ? when(row.nextAttemptAt) : "—"}</td>
                  <td><code>{row.eventId}</code></td>
                  <td>
                    <button type="button" className="btn-approve" style={{ fontSize: 12, padding: "4px 10px" }} disabled={!!busy || row.status === "sending"} onClick={() => resend(row)}>
                      {busy === row.id ? "Sending…" : "Resend"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {log.pages > 1 && (
        <div className="sa-wl__actions">
          <button type="button" className="btn-approve" disabled={logPage <= 1} onClick={() => setLogPage((p) => p - 1)}>Previous</button>
          <span className="sa-wl__note" style={{ margin: 0 }}>Page {log.page} of {log.pages}</span>
          <button type="button" className="btn-approve" disabled={logPage >= log.pages} onClick={() => setLogPage((p) => p + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
