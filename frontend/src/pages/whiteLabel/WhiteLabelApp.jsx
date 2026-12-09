import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { WhiteLabelProvider, useWhiteLabel } from "../../context/WhiteLabelContext";
import "../../styles/whiteLabel/whiteLabel.css";
import { BottomNav, Sidebar } from "./components/parts";
import WhiteLabelAccount from "./WhiteLabelAccount";
import WhiteLabelAuthError from "./WhiteLabelAuthError";
import WhiteLabelComingNext from "./WhiteLabelComingNext";
import WhiteLabelHome from "./WhiteLabelHome";

const TITLES = { book: "Book a consultation", appointments: "My Appointments", documents: "My Documents" };

function Shell() {
  const { slug, status, session, branding } = useWhiteLabel();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const base = `/white-label/${slug}`;
  const section = pathname.slice(base.length).replace(/^\/+|\/+$/g, "").split("/")[0] || "home";
  const go = (key) => navigate(key === "home" ? base : `${base}/${key}`);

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

  let body;
  if (status === "loading") {
    body = <div className="wl-center" role="status" aria-live="polite"><div className="wl-spin" /><p>Opening your doctor service…</p></div>;
  } else if (status === "error") {
    body = <WhiteLabelAuthError />;
  } else {
    body = (
      <>
        <Sidebar active={section} onGo={go} partner={session.partner} policy={session.policy} />
        <div className="wl-main">
          <Routes>
            <Route index element={<WhiteLabelHome go={go} />} />
            <Route path="account" element={<WhiteLabelAccount go={go} />} />
            {Object.entries(TITLES).map(([key, title]) => (
              <Route key={key} path={key} element={<WhiteLabelComingNext title={title} onBack={() => go("home")} />} />
            ))}
            <Route path="*" element={<Navigate to={base} replace />} />
          </Routes>
          {(section === "home" || section === "appointments") && <BottomNav active={section} onGo={go} />}
        </div>
      </>
    );
  }
  return <div className="wl" style={style}>{body}</div>;
}

export default function WhiteLabelApp() {
  const { partnerSlug } = useParams();
  return (
    <WhiteLabelProvider slug={partnerSlug}>
      <Shell />
    </WhiteLabelProvider>
  );
}
