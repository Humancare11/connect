// The white label company dashboard (/white-label-company/...): people at a white label company sign in here to see
// the cases their customers booked. Read only. Separate from the partner portal and from the customers' pages.
//   /login   /forgot   /set-password (link from the email)   /dashboard   /cases/:id
import { useEffect } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { brandStyle } from "../../utils/whiteLabel/brand";
import { CompanyProvider, useCompany } from "./CompanyContext";
import { ForgotPage, LoginPage, SetPasswordPage } from "./CompanyAuthPages";
import CompanyDashboard from "./CompanyDashboard";
import CompanyCaseDetail from "./CompanyCaseDetail";
import { BASE } from "./companyLogic";
import "./company.css";

function Guard({ children }) {
  const { status } = useCompany();
  if (status === "loading") return <p className="wlc-empty" role="status">Loading…</p>;
  if (status === "anon") return <Navigate to={`${BASE}/login`} replace />;
  return children;
}

function Shell({ children }) {
  const { user, signOut } = useCompany();
  const nav = useNavigate();
  const out = async () => { await signOut(); nav(`${BASE}/login`, { replace: true }); };
  return (
    <>
      <header className="wlc-top">
        <span className="wlc-top__co">{user.company.name}</span>
        <span className="wlc-top__who">{user.name}</span>
        <button type="button" className="wlc-btn wlc-btn--ghost" onClick={out}>Sign out</button>
      </header>
      {children}
    </>
  );
}

function Inner() {
  const { user } = useCompany();
  return (
    <div className="wlc" style={brandStyle(user?.company?.brand)}>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route path="forgot" element={<ForgotPage />} />
        <Route path="set-password" element={<SetPasswordPage />} />
        <Route path="dashboard" element={<Guard><Shell><CompanyDashboard /></Shell></Guard>} />
        <Route path="cases/:id" element={<Guard><Shell><CompanyCaseDetail /></Shell></Guard>} />
        <Route path="*" element={<Navigate to={`${BASE}/dashboard`} replace />} />
      </Routes>
    </div>
  );
}

export default function CompanyApp() {
  useEffect(() => {
    const previous = document.title;
    document.title = "Cases";
    const metas = [["robots", "noindex, nofollow"], ["referrer", "no-referrer"]].map(([name, content]) => {
      const m = document.createElement("meta"); m.name = name; m.content = content; document.head.appendChild(m); return m;
    });
    return () => { document.title = previous; metas.forEach((m) => m.remove()); };
  }, []);
  return <CompanyProvider><Inner /></CompanyProvider>;
}
