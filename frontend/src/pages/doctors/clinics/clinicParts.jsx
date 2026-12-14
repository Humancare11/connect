// Small pieces shared by the My Clinics screens. They use the doctor-profile View / Edit classes (adpv3-*, adpe-*).
import "../../admin/AdminDoctorProfile.css";
import "./myClinics.css";

export const Svg = ({ children, size = 17, stroke = "#1546b5", width = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={width} aria-hidden="true" focusable="false">
    {children}
  </svg>
);
export const ClinicIcon = ({ size = 40 }) => (
  <Svg size={size} stroke="#1546b5" width={1.8}><path d="M3 21V8l9-5 9 5v13M9 21v-6h6v6M12 9v4M10 11h4" /></Svg>
);
export const CheckIcon = () => <Svg size={12} stroke="#087a41" width={3}><path d="M5 12l5 5 9-10" /></Svg>;

// The admin status as a chip: Submitted / Contacted / Closed.
export function StatusChip({ status }) {
  return <span className={`adpv3-chip adpv3-chip--${status.chip}`}><span className="adpv3-dot" aria-hidden="true" />{status.label}</span>;
}
export const STATUS_DOT = { blue: "#1546b5", amber: "#d99a12", green: "#087a41" };

// Loading, error and not-found states, with a way back.
export function PageState({ children, tone }) {
  return <div className="adpv adpv3"><div className={`adpv3-card mc-state${tone === "error" ? " mc-state--err" : ""}`} role={tone === "error" ? "alert" : "status"}>{children}</div></div>;
}
