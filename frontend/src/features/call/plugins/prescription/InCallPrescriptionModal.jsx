// Moved unchanged from pages/VideoCall.jsx (Phase 2, move only). The in-call prescription modal (doctor only).
import { useEffect, useState } from "react";
import { RX_DRAFT_PREFIX, loadPrescriptionDraft, pruneOldPrescriptionDrafts } from "./draftStorage.js";
import useDoctorSignature from "../../../../hooks/useDoctorSignature";
import api from "../../../../api";
import SignDocumentOption from "../../../../components/SignDocumentOption";

// ── In-call prescription modal (doctor only) ──────────────────────────────────
const EMPTY_MED = { name: "", dosage: "", frequency: "", duration: "" };

export function InCallPrescriptionModal({ appt, onClose, onSaved }) {
  const appointmentId = appt?._id || "unknown";
  const [draft] = useState(() => loadPrescriptionDraft(appointmentId));
  const [diagnosis, setDiagnosis] = useState(draft?.diagnosis || "");
  const [medicines, setMedicines] = useState(
    Array.isArray(draft?.medicines) && draft.medicines.length
      ? draft.medicines
      : [{ ...EMPTY_MED }],
  );
  const [instructions, setInstructions] = useState(draft?.instructions || "");
  const [followUpDate, setFollowUpDate] = useState(draft?.followUpDate || "");
  // In a call: only "Sign with saved signature". No saved signature never blocks the call or the prescription.
  const signature = useDoctorSignature();
  const [sign, setSign] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const key = `${RX_DRAFT_PREFIX}${appointmentId}`;
    const payload = JSON.stringify({
      diagnosis,
      medicines,
      instructions,
      followUpDate,
      _savedAt: Date.now(),
    });
    try {
      sessionStorage.setItem(key, payload);
    } catch (err) {
      if (err?.name === "QuotaExceededError") {
        // Extremely unlikely (drafts are tiny), but if a long session has
        // piled up many abandoned drafts, prune and retry once instead of
        // silently losing this one.
        pruneOldPrescriptionDrafts(key);
        try {
          sessionStorage.setItem(key, payload);
        } catch {
          // Still failing — draft just won't survive a remount.
        }
      }
      // Other errors (storage unavailable in private mode, etc.) — draft
      // just won't survive a remount, same as before.
    }
  }, [appointmentId, diagnosis, medicines, instructions, followUpDate]);

  const setMed = (i, k, v) =>
    setMedicines((prev) => {
      const next = [...prev];
      next[i] = { ...next[i], [k]: v };
      return next;
    });

  const submit = async (e) => {
    e.preventDefault();
    if (!diagnosis.trim()) {
      setError("Diagnosis is required.");
      return;
    }
    if (signature.blocked) {
      setError("Add your signature to issue this prescription.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await api.post(
        "/api/medical/prescriptions",
        {
          appointmentId: appt._id,
          patientId: appt.patientId?._id || appt.patientId,
          diagnosis,
          medicines: medicines.filter((m) => m.name.trim()),
          instructions,
          followUpDate,
          sign: signature.required ? true : sign, // required: the server signs every prescription anyway
        },
        {
          authRole: "doctor",
        },
      );
      try {
        sessionStorage.removeItem(`hc-vc-rx-draft-${appointmentId}`);
      } catch {
        // Non-fatal — worst case a stale draft lingers for this tab's session.
      }
      onSaved();
    } catch (err) {
      if (err.response?.data?.code === "SIGNATURE_REQUIRED") {
        setSign(false);
        signature.refresh();
      }
      setError(err.response?.data?.msg || "Failed to save prescription.");
      setSaving(false);
    }
  };

  return (
    <div className="hc-vc__rx-overlay" onClick={onClose}>
      <div className="hc-vc__rx-modal" onClick={(e) => e.stopPropagation()}>
        <div className="hc-vc__rx-modal-head">
          <span className="hc-vc__rx-modal-icon">💊</span>
          <h3>Issue Prescription</h3>
          <button
            className="hc-vc__rx-modal-close"
            onClick={onClose}
            aria-label="Close prescription form"
          >
            ✕
          </button>
        </div>

        <form className="hc-vc__rx-modal-body" onSubmit={submit}>
          {error && <div className="hc-vc__rx-error">{error}</div>}

          <label className="hc-vc__rx-label">Diagnosis *</label>
          <input
            className="hc-vc__rx-input"
            value={diagnosis}
            onChange={(e) => setDiagnosis(e.target.value)}
            placeholder="e.g. Acute viral pharyngitis"
            autoFocus
          />

          <label className="hc-vc__rx-label">Medicines</label>
          {medicines.map((med, i) => (
            <div key={i} className="hc-vc__rx-med-row">
              <input
                className="hc-vc__rx-input hc-vc__rx-med-name"
                value={med.name}
                onChange={(e) => setMed(i, "name", e.target.value)}
                placeholder="Medicine"
              />
              <input
                className="hc-vc__rx-input hc-vc__rx-med-sm"
                value={med.dosage}
                onChange={(e) => setMed(i, "dosage", e.target.value)}
                placeholder="Dosage"
              />
              <input
                className="hc-vc__rx-input hc-vc__rx-med-sm"
                value={med.frequency}
                onChange={(e) => setMed(i, "frequency", e.target.value)}
                placeholder="Frequency"
              />
              <input
                className="hc-vc__rx-input hc-vc__rx-med-sm"
                value={med.duration}
                onChange={(e) => setMed(i, "duration", e.target.value)}
                placeholder="Duration"
              />
              {medicines.length > 1 && (
                <button
                  type="button"
                  className="hc-vc__rx-med-remove"
                  onClick={() =>
                    setMedicines((p) => p.filter((_, idx) => idx !== i))
                  }
                  aria-label={`Remove medicine ${i + 1}`}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            className="hc-vc__rx-add-med"
            onClick={() => setMedicines((p) => [...p, { ...EMPTY_MED }])}
          >
            + Add Medicine
          </button>

          <label className="hc-vc__rx-label">Instructions</label>
          <textarea
            className="hc-vc__rx-input hc-vc__rx-textarea"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Diet, rest, special instructions..."
            rows={2}
          />

          <label className="hc-vc__rx-label">Follow-up Date</label>
          <input
            className="hc-vc__rx-input"
            type="date"
            value={followUpDate}
            onChange={(e) => setFollowUpDate(e.target.value)}
          />

          <SignDocumentOption sig={signature} sign={sign} onSignChange={setSign} noun="prescription" compact />

          <div className="hc-vc__rx-modal-foot">
            <button
              type="button"
              className="hc-vc__rx-btn-ghost"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="hc-vc__rx-btn-primary"
              disabled={saving || signature.blocked}
            >
              {saving ? "Saving..." : "Issue Prescription"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
