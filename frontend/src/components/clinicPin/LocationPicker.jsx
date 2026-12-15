import { useEffect, useRef, useState } from "react";
import { PIN_ZOOM, createMap, loadLeaflet, pinIcon } from "./leafletMap";
import { REMOVED_PIN, hasPin, locationProblem, mapsLink, placedPin } from "./pinModel";
import "./clinicPin.css";

// "Pin your clinic on the map": optional. The coordinates are saved silently and never shown.
// form: the clinic form (latitude / longitude); onChange(changes) updates it.
// Two ways to set the pin: "Use my current location", or tap the map / drag the pin. No address search.
export default function LocationPicker({ form, onChange, error }) {
  const { latitude, longitude } = form;
  const pinned = hasPin(form);

  const [status, setStatus] = useState("loading"); // loading (no tile yet) | ready | off
  const [created, setCreated] = useState(false); // the map object exists
  const [message, setMessage] = useState(null);
  const [locating, setLocating] = useState(false);

  const canvas = useRef(null);
  const map = useRef(null);
  const marker = useRef(null);
  const leaflet = useRef(null);
  const placedOnMap = useRef(false); // the last pin came from a tap or a drag: leave the view where it is
  const alive = useRef(true);
  const latest = useRef({});
  useEffect(() => { latest.current = { onChange }; });

  useEffect(() => {
    alive.current = true;
    let cancelled = false; // this run of the effect only (development mode runs it twice)
    let built = null;
    loadLeaflet()
      .then((L) => {
        if (cancelled || !canvas.current) return;
        leaflet.current = L;
        built = createMap(L, canvas.current, {
          interactive: true,
          onTiles: (state) => { if (alive.current && !cancelled) setStatus(state === "ok" ? "ready" : "off"); },
        });
        map.current = built.map;
        built.map.on("click", (event) => {
          placedOnMap.current = true;
          setMessage(null);
          latest.current.onChange(placedPin(event.latlng.lat, event.latlng.lng));
        });
        setCreated(true);
      })
      .catch(() => { if (!cancelled) setStatus("off"); });
    return () => {
      cancelled = true;
      alive.current = false;
      built?.destroy();
      marker.current = null;
      map.current = null;
      setCreated(false);
    };
  }, []);

  // The pin follows the form: a saved listing, the current location, a tap, a drag or "Remove pin".
  useEffect(() => {
    const L = leaflet.current;
    if (!created || !map.current || !L) return;
    if (!hasPin({ latitude, longitude })) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    const at = [latitude, longitude];
    if (!marker.current) {
      marker.current = L.marker(at, { icon: pinIcon(L), draggable: true, title: "Clinic pin", alt: "Clinic pin" }).addTo(map.current);
      marker.current.on("dragend", () => {
        const point = marker.current.getLatLng();
        placedOnMap.current = true;
        setMessage(null);
        latest.current.onChange(placedPin(point.lat, point.lng));
      });
    } else {
      marker.current.setLatLng(at);
    }
    if (!placedOnMap.current) map.current.setView(at, Math.max(map.current.getZoom(), PIN_ZOOM));
    placedOnMap.current = false;
  }, [created, latitude, longitude]);

  const useMyLocation = () => {
    if (locating) return;
    if (!window.isSecureContext) return setMessage({ bad: true, text: locationProblem({ secure: false }) });
    if (!navigator.geolocation) return setMessage({ bad: true, text: locationProblem({ supported: false }) });
    setLocating(true);
    setMessage(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!alive.current) return;
        setLocating(false);
        latest.current.onChange(placedPin(coords.latitude, coords.longitude));
      },
      (err) => {
        if (!alive.current) return;
        setLocating(false);
        setMessage({ bad: true, text: locationProblem({ code: err?.code }) });
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
    return undefined;
  };

  const remove = () => {
    setMessage(null);
    onChange({ ...REMOVED_PIN });
  };

  const off = status === "off";
  const locateButton = (
    <button type="button" className="cpin-btn cpin-btn--sm" onClick={useMyLocation} disabled={locating} aria-label="Use my current location for the pin">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" /></svg>
      {locating ? "Finding you…" : "Use my current location"}
    </button>
  );
  const openLink = pinned && (
    <a className="cpin-link" href={mapsLink(latitude, longitude)} target="_blank" rel="noopener noreferrer">Open in Google Maps ↗</a>
  );
  const removeButton = pinned && <button type="button" className="cpin-remove" onClick={remove}>Remove pin</button>;

  return (
    <div className="cpin" role="group" aria-label="Pin your clinic on the map" data-testid="location-picker" data-map={status}>
      <div className="cpin-head"><b>Pin your clinic on the map <span className="cpin-opt">(optional)</span></b></div>
      <p className="cpin-hint cpin-intro">Drop the pin on the clinic's entrance so patients can find the exact spot.</p>
      {off ? (
        <>
          <div className="cpin-off" role="status">Map is not available right now. You can save without a pin{pinned ? ", and your saved pin is kept" : ""}.</div>
          <div className="cpin-actions">{locateButton}{openLink}{removeButton}</div>
        </>
      ) : (
        <>
          <div className="cpin-mapwrap">
            <div className="cpin-map" ref={canvas} role="region" aria-label="Clinic location map. Tap to drop the pin." />
            {status === "loading" && <div className="cpin-bubble">Loading the map…</div>}
            {status === "ready" && !pinned && <div className="cpin-bubble">Tap the map to drop the pin</div>}
          </div>
          <div className="cpin-actions">
            {locateButton}
            {openLink}
            {removeButton}
          </div>
        </>
      )}
      <div className={`cpin-hint cpin-status${message?.bad ? " cpin-status--bad" : ""}`} role="status">
        {message ? message.text : off ? "" : pinned ? "Pin placed. Drag it if it is a few steps off." : "Tap the map, or use your current location."}
      </div>
      {error && <div className="cpin-status cpin-status--bad" role="alert">{error}</div>}
    </div>
  );
}
