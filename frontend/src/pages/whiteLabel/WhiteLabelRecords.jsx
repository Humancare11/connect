// White label My Records: the normal patient My Records page (pages/user/MyRecords.jsx) read with the white label
// session. Prescriptions, certificates and medical reports come from the normal patient routes, which return only this
// patient's own documents; the PDFs are made in the browser by the same slips. Below them, the files from the
// patient's own bookings and calls (/api/white-label/documents/uploads), each opened through a 5-minute signed link.
import { useEffect, useState } from "react";
import MyRecords from "../user/MyRecords";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import { fetchUploadedFiles, fetchUploadedFileUrl } from "../../api/whiteLabelApi";
import { formatPolicyDate } from "../../utils/whiteLabel/dashboardFormat";

const FILE_ICON = (type, name) => (/^image\//.test(type || "") || /\.(png|jpe?g|gif|webp)$/i.test(name || "") ? "🖼️" : "📎");

function UploadedFiles() {
  const [state, setState] = useState({ loading: true, items: [], error: "" });
  const [opening, setOpening] = useState("");
  const [openError, setOpenError] = useState("");

  useEffect(() => {
    let live = true;
    fetchUploadedFiles().then(
      (items) => live && setState({ loading: false, items, error: "" }),
      () => live && setState({ loading: false, items: [], error: "Could not load your files. Please try again." })
    );
    return () => {
      live = false;
    };
  }, []);

  const open = async (file) => {
    const id = `${file.appointmentId}/${file.id}`;
    setOpening(id);
    setOpenError("");
    // Open the tab first (pop-up blockers allow it only inside the click), then point it at the signed link.
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    try {
      const { url } = await fetchUploadedFileUrl(file.appointmentId, file.id);
      if (tab) tab.location.href = url;
      else window.location.assign(url);
    } catch {
      tab?.close();
      setOpenError("Could not open the file. Please try again.");
    } finally {
      setOpening("");
    }
  };

  return (
    <section className="wl-files" aria-labelledby="wl-files-title">
      <h2 id="wl-files-title" className="wl-files__title">Files from your consultations</h2>
      <p className="wl-files__sub">Reports you added when booking, and files shared during a video call.</p>
      {openError && <p className="mr-card-sub" role="alert">{openError}</p>}
      {state.loading ? (
        <div className="mr-loading"><div className="mr-spinner" /><p>Loading files…</p></div>
      ) : state.error ? (
        <p className="mr-card-sub" role="alert">{state.error}</p>
      ) : state.items.length === 0 ? (
        <div className="mr-empty">
          <div className="mr-empty-icon">📎</div>
          <h3>No files yet</h3>
          <p>Files you upload with a booking or share in a call will appear here.</p>
        </div>
      ) : (
        <div className="mr-list">
          {state.items.map((f) => {
            const id = `${f.appointmentId}/${f.id}`;
            return (
              <div className="mr-card mr-card--report" key={id}>
                <div className="mr-card-top mr-card-top--static">
                  <div className="mr-card-icon">{FILE_ICON(f.type, f.name)}</div>
                  <div className="mr-card-meta">
                    <h3 className="mr-card-title">{f.name}</h3>
                    <p className="mr-card-sub">
                      {f.source === "call" ? (f.from === "doctor" ? "Shared by your doctor in the call" : "Shared by you in the call") : "Added with your booking"}
                      {f.appointmentDate && ` · Appointment ${formatPolicyDate(f.appointmentDate)}`}
                      {f.doctorName && ` · Dr. ${f.doctorName.replace(/^dr\.?\s*/i, "")}`}
                    </p>
                  </div>
                  <button className="mr-download-btn" type="button" onClick={() => open(f)} disabled={opening === id} title="Open file">
                    {opening === id ? "…" : "⬇ Open"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function WhiteLabelRecords() {
  const { session } = useWhiteLabel();
  return (
    <MyRecords authRole="whitelabel" patient={session?.user || null}>
      <UploadedFiles />
    </MyRecords>
  );
}
