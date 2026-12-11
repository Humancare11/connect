// "Records": the existing My Records page (prescriptions, certificates, medical reports, with their viewers and PDF
// download) read with the white label session, plus the files from the patient's own bookings and calls, each opened
// through a 5-minute signed link. Only the colours and spacing are the phone design's (wlx.css, .reuse).
import { useEffect, useState } from "react";
import { fetchUploadedFiles, fetchUploadedFileUrl } from "../../api/whiteLabelApi";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import { formatPolicyDate } from "../../utils/whiteLabel/dashboardFormat";
import MyRecords from "../user/MyRecords";
import { Bar, Tabs } from "./WlParts";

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
    <section aria-labelledby="wl-files-title">
      <h2 id="wl-files-title" className="files-title">Files from your visits</h2>
      <p className="files-sub">Reports you added when booking, and files shared during a video call.</p>
      {openError && <p className="err" role="alert">{openError}</p>}
      {state.loading ? (
        <p className="files-sub">Loading files…</p>
      ) : state.error ? (
        <p className="err" role="alert">{state.error}</p>
      ) : state.items.length === 0 ? (
        <div className="empty">No files yet. Files you add to a booking or share in a call appear here.</div>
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
                      {f.appointmentDate && ` · Visit ${formatPolicyDate(f.appointmentDate)}`}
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

export default function WlRecords() {
  const { session } = useWhiteLabel();
  return (
    <>
      <Bar variant="tab" title="Health records" />
      <div className="view">
        <div className="reuse">
          <MyRecords authRole="whitelabel" patient={session?.user || null}>
            <UploadedFiles />
          </MyRecords>
          <div className="pw">Virtual care by Humancare Connect</div>
        </div>
      </div>
      <Tabs current="records" />
    </>
  );
}
