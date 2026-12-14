import { useEffect, useRef, useState } from "react";
import { Country, State } from "country-state-city";
import { hasMapsKey, loadGoogleMaps, onMapsRefused } from "./googleMaps";
import { REMOVED_PIN, hasPin, locationProblem, mapView, mapsLink, panToShowPin, placedPin, searchText } from "./pinModel";
import "./clinicPin.css";

// "Pin your clinic on the map": optional. The coordinates are saved silently and never shown.
// form: the clinic form (address fields and latitude / longitude); onChange(changes) updates it.
export default function LocationPicker({ form, onChange, error }) {
  const { latitude, longitude, countryIso, state } = form;
  const pinned = hasPin(form);
  const country = countryIso ? Country.getCountryByCode(countryIso) : null;
  const region = countryIso && state ? State.getStateByCodeAndCountry(state, countryIso) : null;
  const addressText = searchText([form.street, form.city, region?.name || state, country?.name]);

  const [status, setStatus] = useState(hasMapsKey() ? "loading" : "off"); // loading | ready | off
  const [typed, setTyped] = useState(null); // null: the box follows the address fields
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState("");
  const query = typed ?? addressText;

  const canvas = useRef(null);
  const map = useRef(null);
  const marker = useRef(null);
  const geocoder = useRef(null);
  const placedOnMap = useRef(false); // the last pin came from a tap or a drag: leave the view where it is
  const alive = useRef(true);
  const latest = useRef({});
  latest.current = { onChange, view: mapView(form, region, country) };

  const keepPinInView = (position) => {
    const projection = map.current.getProjection();
    const bounds = map.current.getBounds();
    if (!projection || !bounds) return;
    const y = (projection.fromLatLngToPoint(position).y - projection.fromLatLngToPoint(bounds.getNorthEast()).y) * 2 ** map.current.getZoom();
    const dy = panToShowPin(y);
    if (dy) map.current.panBy(0, dy);
  };

  useEffect(() => {
    alive.current = true;
    if (!hasMapsKey()) return () => { alive.current = false; };
    let cancelled = false; // this run of the effect only (development mode runs it twice)
    const stopWatching = onMapsRefused(() => setStatus("off"));
    loadGoogleMaps()
      .then((maps) => {
        if (cancelled || !canvas.current) return;
        map.current = new maps.Map(canvas.current, {
          ...latest.current.view,
          disableDefaultUI: true,
          zoomControl: true,
          zoomControlOptions: { position: maps.ControlPosition.RIGHT_TOP },
          clickableIcons: false,
          gestureHandling: "cooperative",
        });
        marker.current = new maps.Marker({ draggable: true, title: "Clinic pin" });
        geocoder.current = new maps.Geocoder();
        const place = (event) => {
          placedOnMap.current = true;
          setMessage(null);
          latest.current.onChange(placedPin(event.latLng.lat(), event.latLng.lng()));
          keepPinInView(event.latLng);
        };
        map.current.addListener("click", place);
        marker.current.addListener("dragend", place);
        setStatus("ready");
      })
      .catch(() => { if (!cancelled) setStatus("off"); });
    return () => {
      cancelled = true;
      alive.current = false;
      stopWatching();
      marker.current?.setMap(null);
      marker.current = null;
      map.current = null;
    };
  }, []);

  // The marker follows the form: a saved listing, a search, the current location or "Remove pin".
  useEffect(() => {
    if (status !== "ready" || !marker.current) return;
    if (!hasPin({ latitude, longitude })) {
      marker.current.setMap(null);
      return;
    }
    const position = { lat: latitude, lng: longitude };
    marker.current.setPosition(position);
    marker.current.setMap(map.current);
    if (!placedOnMap.current) {
      map.current.setCenter(position);
      map.current.setZoom(Math.max(map.current.getZoom(), 16));
    }
    placedOnMap.current = false;
  }, [status, latitude, longitude]);

  // With no pin yet, the map follows the country and state of the form.
  useEffect(() => {
    if (status !== "ready" || !map.current || pinned) return;
    map.current.setCenter(latest.current.view.center);
    map.current.setZoom(latest.current.view.zoom);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, countryIso, state]);

  const search = async () => {
    const address = query.trim();
    if (!address) {
      setMessage({ bad: true, text: "Type an address to search for." });
      return;
    }
    if (!geocoder.current || busy) return;
    setBusy("search");
    setMessage(null);
    try {
      const { results } = await geocoder.current.geocode({ address });
      const at = results?.[0]?.geometry?.location;
      if (!alive.current) return;
      if (at) latest.current.onChange(placedPin(at.lat(), at.lng()));
      else setMessage({ bad: true, text: "No match found. Try a different search, or tap the map." });
    } catch (err) {
      if (!alive.current) return;
      setMessage({ bad: true, text: err?.code === "ZERO_RESULTS" ? "No match found. Try a different search, or tap the map." : "Search is not available right now. Tap the map to drop the pin." });
    } finally {
      if (alive.current) setBusy("");
    }
  };

  const useMyLocation = () => {
    if (!window.isSecureContext) return setMessage({ bad: true, text: locationProblem({ secure: false }) });
    if (!navigator.geolocation) return setMessage({ bad: true, text: locationProblem({ supported: false }) });
    setBusy("locate");
    setMessage(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!alive.current) return;
        setBusy("");
        latest.current.onChange(placedPin(coords.latitude, coords.longitude));
      },
      (err) => {
        if (!alive.current) return;
        setBusy("");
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
          {pinned && <div className="cpin-actions">{openLink}{removeButton}</div>}
        </>
      ) : (
        <>
          <div className="cpin-search">
            <input
              className="cpin-in" value={query} aria-label="Search address on the map" placeholder="Street, city or clinic name" autoComplete="off"
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); search(); } }}
            />
            <button type="button" className="cpin-btn" onClick={search} disabled={status !== "ready" || busy === "search"} aria-label="Search this address on the map">
              {busy === "search" ? "Searching…" : "Search"}
            </button>
          </div>
          <div className="cpin-mapwrap">
            <div className="cpin-map" ref={canvas} role="region" aria-label="Clinic location map. Tap to drop the pin." />
            {status === "loading" && <div className="cpin-bubble">Loading the map…</div>}
            {status === "ready" && !pinned && <div className="cpin-bubble">Tap the map to drop the pin</div>}
          </div>
          <div className="cpin-actions">
            <button type="button" className="cpin-btn cpin-btn--sm" onClick={useMyLocation} disabled={busy === "locate"} aria-label="Use my current location for the pin">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" /></svg>
              {busy === "locate" ? "Finding you…" : "Use my current location"}
            </button>
            {openLink}
            {removeButton}
          </div>
          <div className={`cpin-hint cpin-status${message?.bad ? " cpin-status--bad" : ""}`} role="status">
            {message ? message.text : pinned ? "Pin placed. Drag it if it is a few steps off." : "Drag the pin, or tap the map, to move it."}
          </div>
        </>
      )}
      {error && <div className="cpin-status cpin-status--bad" role="alert">{error}</div>}
    </div>
  );
}
