import { useEffect, useRef, useState } from "react";
import { PIN_ZOOM, createMap, loadLeaflet, pinIcon } from "./leafletMap";
import "./clinicPin.css";

// A small read-only map with the saved pin: no dragging or tapping, the zoom buttons still work.
// The coordinates are never shown as text.
export default function PinPreview({ latitude, longitude }) {
  const [off, setOff] = useState(false);
  const canvas = useRef(null);

  useEffect(() => {
    let cancelled = false;
    let built = null;
    loadLeaflet()
      .then((L) => {
        if (cancelled || !canvas.current) return;
        const at = [latitude, longitude];
        built = createMap(L, canvas.current, { interactive: false, center: at, zoom: PIN_ZOOM, onTiles: (state) => { if (state === "failed") setOff(true); } });
        L.marker(at, { icon: pinIcon(L), interactive: false, keyboard: false, title: "Clinic pin" }).addTo(built.map);
      })
      .catch(() => { if (!cancelled) setOff(true); });
    return () => {
      cancelled = true;
      built?.destroy();
    };
  }, [latitude, longitude]);

  if (off) return <div className="cpin-off" role="status">Map is not available right now.</div>;
  return (
    <div className="cpin-mapwrap cpin-view">
      <div className="cpin-map" ref={canvas} role="img" aria-label="Map showing the clinic's pin" />
    </div>
  );
}
