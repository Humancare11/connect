import { useEffect, useRef, useState } from "react";
import { hasMapsKey, loadGoogleMaps, onMapsRefused } from "./googleMaps";
import "./clinicPin.css";

// A small read-only map with the saved pin: no dragging, zooming or tapping. The coordinates are never shown as text.
export default function PinPreview({ latitude, longitude }) {
  const [off, setOff] = useState(!hasMapsKey());
  const canvas = useRef(null);

  useEffect(() => {
    if (!hasMapsKey()) return undefined;
    let cancelled = false;
    let marker = null;
    const stopWatching = onMapsRefused(() => setOff(true));
    loadGoogleMaps()
      .then((maps) => {
        if (cancelled || !canvas.current) return;
        const position = { lat: latitude, lng: longitude };
        const map = new maps.Map(canvas.current, {
          center: position,
          zoom: 16,
          disableDefaultUI: true,
          clickableIcons: false,
          gestureHandling: "none",
          keyboardShortcuts: false,
        });
        marker = new maps.Marker({ position, map, title: "Clinic pin", clickable: false });
      })
      .catch(() => { if (!cancelled) setOff(true); });
    return () => {
      cancelled = true;
      stopWatching();
      marker?.setMap(null);
    };
  }, [latitude, longitude]);

  if (off) return <div className="cpin-off" role="status">Map is not available right now.</div>;
  return (
    <div className="cpin-mapwrap cpin-view">
      <div className="cpin-map" ref={canvas} role="img" aria-label="Map showing the clinic's pin" />
    </div>
  );
}
