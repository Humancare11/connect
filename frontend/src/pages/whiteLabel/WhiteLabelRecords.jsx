// White label My Records: the patient My Records page (pages/user/MyRecords.jsx, MyRecords.css). There is no
// /api/white-label records endpoint yet, and the patient records APIs must never be called from these pages, so the
// lists are empty until that endpoint arrives.
import { useState } from "react";
import { useLocation } from "react-router-dom";
import "../user/MyRecords.css";

const TABS = [
  { key: "prescriptions", label: "Prescriptions", icon: "💊", summary: "Prescriptions", empty: ["No prescriptions yet", "Prescriptions from your doctors will appear here after a completed consultation."] },
  { key: "certificates", label: "Medical Certificates", icon: "📄", summary: "Certificates", empty: ["No certificates yet", "Medical certificates issued by your doctors will appear here."] },
  { key: "reports", label: "Medical Reports", icon: "🩺", summary: "Reports", empty: ["No medical reports yet", "Medical reports issued to you will appear here."] },
];

export default function WhiteLabelRecords() {
  const { search } = useLocation();
  const asked = new URLSearchParams(search).get("tab");
  const [activeTab, setActiveTab] = useState(TABS.some((t) => t.key === asked) ? asked : "prescriptions");
  const current = TABS.find((t) => t.key === activeTab);

  return (
    <div className="mr-root">
      <header className="mr-header">
        <span className="mr-eyebrow">Humancare Connect</span>
        <h1 className="mr-title">My Medical Records</h1>
      </header>

      <div className="mr-summary">
        {TABS.map((t) => (
          <div className="mr-summary-card" key={t.key}>
            <span className="mr-summary-icon">{t.icon}</span>
            <div>
              <div className="mr-summary-num">0</div>
              <div className="mr-summary-label">{t.summary}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="mr-tabs">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            className={`mr-tab ${activeTab === t.key ? "mr-tab--active" : ""}`}
            onClick={() => setActiveTab(t.key)}
            aria-pressed={activeTab === t.key}
          >
            {t.icon} {t.label}
            <span className="mr-tab-count">0</span>
          </button>
        ))}
      </div>

      <div className="mr-empty">
        <div className="mr-empty-icon">{current.icon}</div>
        <h3>{current.empty[0]}</h3>
        <p>{current.empty[1]}</p>
      </div>
    </div>
  );
}
