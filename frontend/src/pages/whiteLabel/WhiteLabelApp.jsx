import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import { WhiteLabelProvider, useWhiteLabel } from "../../context/WhiteLabelContext";
import "../../styles/whiteLabel/whiteLabel.css";
import WhiteLabelAppointments from "./WhiteLabelAppointments";
import WhiteLabelAuthError from "./WhiteLabelAuthError";
import WhiteLabelBook from "./WhiteLabelBook";
import WhiteLabelCall from "./WhiteLabelCall";
import WhiteLabelDashboard from "./WhiteLabelDashboard";
import WhiteLabelLayout from "./WhiteLabelLayout";
import WhiteLabelRecords from "./WhiteLabelRecords";
import WhiteLabelVisitNotes from "./WhiteLabelVisitNotes";

function Shell() {
  const { slug, status, session, branding } = useWhiteLabel();
  const { pathname } = useLocation();
  const base = `/white-label/${slug}`;
  const section = pathname.slice(base.length).replace(/^\/+|\/+$/g, "").split("/")[0] || "home";

  useEffect(() => {
    const previous = document.title;
    document.title = "Humancare";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => { document.title = previous; meta.remove(); };
  }, []);

  const color = branding?.primaryColor;
  const style = /^#[0-9a-f]{3,8}$/i.test(color || "") ? { "--partner": color } : undefined;

  if (status === "loading") {
    return (
      <div className="wl" style={style}>
        <div className="wl-center" role="status" aria-live="polite"><div className="wl-spin" /><p>Opening your doctor service…</p></div>
      </div>
    );
  }
  if (status === "error") {
    return <div className="wl" style={style}><WhiteLabelAuthError /></div>;
  }
  // The video consultation takes the whole screen, like the normal call page: no sidebar or top bar, and no .wl
  // wrapper (its element rules would restyle the call page).
  if (section === "call") {
    return (
      <Routes>
        <Route path="call/:appointmentId" element={<WhiteLabelCall />} />
        <Route path="*" element={<Navigate to={`${base}/appointments`} replace />} />
      </Routes>
    );
  }
  // Signed in: the patient dashboard layout with the four white label pages.
  return (
    <WhiteLabelLayout base={base} section={section} session={session} style={style}>
      <Routes>
        <Route index element={<WhiteLabelDashboard base={base} />} />
        <Route path="appointments" element={<WhiteLabelAppointments base={base} />} />
        <Route path="records" element={<WhiteLabelRecords />} />
        <Route path="visit-notes/*" element={<WhiteLabelVisitNotes base={base} />} />
        <Route path="book" element={<WhiteLabelBook base={base} />} />
        {/* Addresses from the earlier app-style pages. */}
        <Route path="documents" element={<Navigate to={`${base}/records`} replace />} />
        <Route path="*" element={<Navigate to={base} replace />} />
      </Routes>
    </WhiteLabelLayout>
  );
}

export default function WhiteLabelApp() {
  const { partnerSlug } = useParams();
  return (
    <WhiteLabelProvider slug={partnerSlug}>
      <Shell />
    </WhiteLabelProvider>
  );
}
