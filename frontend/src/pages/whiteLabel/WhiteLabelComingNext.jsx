import Icon from "./components/Icon";

export default function WhiteLabelComingNext({ title, onBack }) {
  return (
    <>
      <div className="wl-bh">
        <button type="button" className="wl-back" onClick={onBack} aria-label="Back"><Icon name="back" /></button>
        <h2>{title}</h2>
      </div>
      <div className="wl-center">
        <div className="wl-bigicon" aria-hidden="true" style={{ background: "var(--hl)", color: "var(--hp)" }}>…</div>
        <h1>Coming next</h1>
        <p>This part of the service is being finished. Please check back soon.</p>
        <div className="wl-btns"><button type="button" className="wl-big" onClick={onBack}>Back to Home</button></div>
      </div>
    </>
  );
}
