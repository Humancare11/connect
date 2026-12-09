import { useEffect, useState } from "react";
import { fetchUpcoming } from "../../api/whiteLabelApi";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import Icon from "./components/Icon";
import { AppointmentCard, CoveredStrip, DocumentTiles, Header, Hero, HowItWorks } from "./components/parts";

export default function WhiteLabelHome({ go }) {
  const { session, version } = useWhiteLabel();
  const [items, setItems] = useState([]);
  const [bell, setBell] = useState(false);
  const notes = items.map((i) => ({
    id: i.id,
    text: i.stage === "confirmed" ? `${i.doctorName || "A doctor"} confirmed your ${i.specialty || "consultation"} appointment.` : `We received your ${i.specialty || "consultation"} request. A doctor will confirm your time.`,
  }));

  useEffect(() => {
    let live = true;
    fetchUpcoming().then((rows) => live && setItems(rows), () => live && setItems([]));
    return () => { live = false; };
  }, [version]);

  return (
    <div className="wl-scroll">
      <Header user={session.user} onAccount={() => go("account")} onBell={() => setBell(true)} hasUnread={notes.length > 0} />
      <CoveredStrip partner={session.partner} policy={session.policy} />
      <Hero onStart={() => go("book")} />
      {items.length > 0 && (
        <section>
          <div className="wl-sh">
            <h3>Upcoming</h3>
            <button type="button" onClick={() => go("appointments")}>See all</button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 10 }}>
            {items.slice(0, 2).map((item) => <AppointmentCard key={item.id} item={item} />)}
          </div>
        </section>
      )}
      <div className="wl-grid2">
        <div className="wl-colA"><HowItWorks /></div>
        <div className="wl-colB"><DocumentTiles onOpen={() => go("documents")} /></div>
      </div>
      {bell && (
        <div className="wl-sheet" role="dialog" aria-label="Notifications">
          <div className="wl-bh">
            <button type="button" className="wl-back" onClick={() => setBell(false)} aria-label="Back"><Icon name="back" /></button>
            <h2>Notifications</h2>
          </div>
          <div className="wl-scroll">
            {notes.length === 0 && <div className="wl-empty">You're all caught up.</div>}
            {notes.map((n) => <div className="wl-card" key={n.id}>{n.text}</div>)}
          </div>
        </div>
      )}
    </div>
  );
}
