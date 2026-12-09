import { useEffect, useState } from "react";
import { fetchUpcoming } from "../../api/whiteLabelApi";
import { useWhiteLabel } from "../../context/WhiteLabelContext";
import { AppointmentCard, CoveredStrip, DocumentTiles, Header, Hero, HowItWorks } from "./components/parts";

export default function WhiteLabelHome({ go }) {
  const { session, version } = useWhiteLabel();
  const [items, setItems] = useState([]);

  useEffect(() => {
    let live = true;
    fetchUpcoming().then((rows) => live && setItems(rows), () => live && setItems([]));
    return () => { live = false; };
  }, [version]);

  return (
    <div className="wl-scroll">
      <Header user={session.user} onAccount={() => go("account")} />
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
    </div>
  );
}
