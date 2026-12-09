import { useState } from "react";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import Icon from "./components/Icon";

const FAQS = [
  ["Do I pay anything?", "No. Your consultation is covered by your insurer, so you pay nothing."],
  ["When can I join the video call?", "After a doctor confirms your time, a Join button appears on your appointment."],
  ["Which documents will I get?", "A prescription and a consultation report, where the doctor issues them. They appear under My Documents."],
  ["Can a doctor come to my hotel?", "Yes. Choose a house call when you book and enter the address. A doctor confirms it."],
];

function Row({ icon, title, sub, onClick }) {
  return (
    <button type="button" className="wl-li" onClick={onClick}>
      <span className="wl-lc"><Icon name={icon} /></span>
      <span><b>{title}</b>{sub && <small>{sub}</small>}</span>
      <Icon name="chev" className="wl-go2" />
    </button>
  );
}

function Sheet({ title, onClose, children }) {
  return (
    <div className="wl-sheet" role="dialog" aria-label={title}>
      <div className="wl-bh">
        <button type="button" className="wl-back" onClick={onClose} aria-label="Back"><Icon name="back" /></button>
        <h2>{title}</h2>
      </div>
      <div className="wl-scroll">{children}</div>
    </div>
  );
}

export default function WhiteLabelAccount({ go }) {
  const { session } = useWhiteLabel();
  const [sheet, setSheet] = useState("");
  const { user, partner, policy } = session;
  const details = [
    ["Name", user.name], ["Email", user.email], ["Phone", user.phone], ["Date of birth", user.dob],
    ["Gender", user.gender], ["Country", user.country], ["City", user.city], ["Policy number", policy.number],
  ].filter(([, v]) => v);

  return (
    <>
      <div className="wl-bh">
        <button type="button" className="wl-back" onClick={() => go("home")} aria-label="Back"><Icon name="back" /></button>
        <h2>Account</h2>
      </div>
      <div className="wl-scroll">
        <div className="wl-acc">
          <h4>GENERAL</h4>
          <div className="wl-lst">
            <Row icon="folder" title="My Documents" onClick={() => go("documents")} />
            <Row icon="cal" title="My Appointments" onClick={() => go("appointments")} />
          </div>
          <h4>PROFILE</h4>
          <div className="wl-lst">
            <Row icon="user" title="My Details" sub={`Shared by ${partner.name}`} onClick={() => setSheet("details")} />
          </div>
          <h4>SUPPORT</h4>
          <div className="wl-lst">
            <Row icon="help" title="FAQs" onClick={() => setSheet("faq")} />
          </div>
        </div>
      </div>
      {sheet === "details" && (
        <Sheet title="My Details" onClose={() => setSheet("")}>
          <div className="wl-card">{details.map(([k, v]) => <div className="wl-kv" key={k}>{k}<b>{v}</b></div>)}</div>
          <p className="wl-help">These details come from {partner.name}. To change them, update your {partner.name} profile.</p>
        </Sheet>
      )}
      {sheet === "faq" && (
        <Sheet title="FAQs" onClose={() => setSheet("")}>
          {FAQS.map(([q, a]) => (
            <div className="wl-card wl-faq" key={q}><b>{q}</b><p>{a}</p></div>
          ))}
        </Sheet>
      )}
    </>
  );
}
