// The white label page (/white-label/:slug/...): the partner's customer opens it from the partner's app or website and
// sees the "Virtual visit" design. It is the phone screen itself, no frame: full width on a phone or in a WebView, a
// centred column about 420px wide in a narrow browser window or iframe. A browser window at least 900px wide (never an
// app WebView) gets the desktop layout instead: a top menu and wide screens (WlDesk.jsx, wlx-desk.css). The partner's
// three brand colours theme everything.
// The normal patient dashboard is not used here.
//
//   /                  Home                      /visits          My visits
//   /visit/new         Virtual visit steps       /records         Health records
//   /visit/:id         My visit (status)         /visit-notes     Visit notes
//   /complete/:id      Visit complete            /call/:id        the video visit (pages/VideoCall.jsx, full screen)
import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import { WhiteLabelProvider, useWhiteLabel } from "../../context/WhiteLabelContext";
import { brandStyle } from "../../utils/whiteLabel/brand";
import "./design.css";
import "./wlx.css";
import "./wlx-desk.css";
import "./wlx-home.css";
import WhiteLabelAuthError from "./WhiteLabelAuthError";
import WhiteLabelCall from "./WhiteLabelCall";
import WlBoot from "./WlBoot";
import WlComplete from "./WlComplete";
import WlFlow from "./WlFlow";
import WlHome from "./WlHome";
import WlNotes from "./WlNotes";
import { Toast } from "./WlParts";
import { NotifyContext, useDesktop } from "./wlShared";
import { DeskNav } from "./WlDesk";
import WlRecords from "./WlRecords";
import WlStatus from "./WlStatus";
import WlVisits from "./WlVisits";
import { useWlNotifications } from "./useWlData";

// How long the "Coverage confirmed" tick stays readable before Home appears.
const BOOT_HOLD_MS = 700;

const Page = ({ style, children }) => (
  <div className="wlx" style={style}>
    <div className="wlx__col">{children}</div>
  </div>
);

// On a desktop browser (useDesktop) the same screens render their desktop layout under a top menu (WlDesk.jsx,
// wlx-desk.css). The tree keeps the same shape either way, so resizing across 900px keeps a booking in progress.
function SignedIn({ base, style }) {
  const notify = useWlNotifications();
  const desk = useDesktop();
  return (
    <NotifyContext.Provider value={notify}>
      <div className={desk ? "wlx wlx-desk" : "wlx"} style={style}>
        <div className={desk ? "dk-page" : "wlx__col"}>
          <Toast />
          {desk && <DeskNav />}
          <Routes>
            <Route index element={<WlHome />} />
            <Route path="visit/new" element={<WlFlow />} />
            <Route path="visit/:id" element={<WlStatus />} />
            <Route path="complete/:id" element={<WlComplete />} />
            <Route path="visits" element={<WlVisits />} />
            <Route path="records" element={<WlRecords />} />
            <Route path="visit-notes/*" element={<WlNotes />} />
            {/* Addresses from the earlier pages. */}
            <Route path="appointments" element={<Navigate to={`${base}/visits`} replace />} />
            <Route path="book" element={<Navigate to={`${base}/visit/new`} replace />} />
            <Route path="documents" element={<Navigate to={`${base}/records`} replace />} />
            <Route path="*" element={<Navigate to={base} replace />} />
          </Routes>
        </div>
      </div>
    </NotifyContext.Provider>
  );
}

function Shell() {
  const { slug, status, branding } = useWhiteLabel();
  const { pathname } = useLocation();
  const base = `/white-label/${slug}`;
  const section = pathname.slice(base.length).replace(/^\/+|\/+$/g, "").split("/")[0] || "home";
  const [holding, setHolding] = useState(true);

  useEffect(() => {
    const previous = document.title;
    document.title = "Humancare";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => { document.title = previous; meta.remove(); };
  }, []);

  useEffect(() => {
    if (status !== "ready" || !holding) return undefined;
    const timer = setTimeout(() => setHolding(false), BOOT_HOLD_MS);
    return () => clearTimeout(timer);
  }, [status, holding]);

  const style = brandStyle(branding?.brand);

  if (status === "error") {
    return <Page style={style}><WhiteLabelAuthError /></Page>;
  }
  if (status === "loading" || holding) {
    return <Page style={style}><WlBoot ready={status === "ready"} brand={branding?.brand} /></Page>;
  }
  // The video consultation takes the whole screen, like the normal call page: no top bar or tab bar, and no .wlx
  // wrapper (its element rules would restyle the call page).
  if (section === "call") {
    return (
      <Routes>
        <Route path="call/:appointmentId" element={<WhiteLabelCall />} />
        <Route path="*" element={<Navigate to={`${base}/visits`} replace />} />
      </Routes>
    );
  }
  return <SignedIn base={base} style={style} />;
}

export default function WhiteLabelApp() {
  const { partnerSlug } = useParams();
  return (
    <WhiteLabelProvider slug={partnerSlug}>
      <Shell />
    </WhiteLabelProvider>
  );
}
