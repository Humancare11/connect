// The clinic of a covered (white label) clinic visit, on the assign-doctor page. The patient only asked for a clinic
// near their city; the admin picks one here: a listed clinic (ClinicListing) in a city, or a name and address typed
// by hand. `value` is { mode: "list" | "typed", clinicId, name, address }; see clinicChoice in assignPageLogic.js.
import { useEffect, useState } from "react";
import { getBookingClinics } from "./bookingApi";

export default function AssignClinicField({ bookingId, patientCity, current, required, value, onChange, disabled }) {
  const [city, setCity] = useState(patientCity || "");
  const [search, setSearch] = useState(patientCity || "");
  const [list, setList] = useState({ key: null, items: [], error: "" });

  useEffect(() => {
    let live = true;
    getBookingClinics(bookingId, search).then(
      (res) => live && setList({ key: search, items: res.data?.items || [], error: "" }),
      (err) => live && setList({ key: search, items: [], error: err.response?.data?.msg || "Could not load clinics." })
    );
    return () => {
      live = false;
    };
  }, [bookingId, search]);

  const loading = list.key !== search;
  const set = (patch) => onChange({ ...value, ...patch });

  return (
    <section className="aad-clinic" aria-labelledby="aad-clinic-title">
      <div className="aad-clinic-head">
        <h3 id="aad-clinic-title">
          Clinic {required && <span className="aad-clinic-req">required</span>}
        </h3>
        <p>
          Clinic visit near <b>{patientCity || "the patient's city"}</b>. The patient sees the clinic once the doctor confirms.
          {current?.clinicName && (
            <>
              {" "}Now: <b>{current.clinicName}</b>
              {current.clinicAddress ? `, ${current.clinicAddress}` : ""}.
            </>
          )}
        </p>
      </div>

      <div className="aad-clinic-tabs" role="radiogroup" aria-label="How to choose the clinic">
        <label>
          <input type="radio" name="aad-clinic-mode" checked={value.mode === "list"} disabled={disabled} onChange={() => set({ mode: "list" })} />
          Pick a listed clinic
        </label>
        <label>
          <input type="radio" name="aad-clinic-mode" checked={value.mode === "typed"} disabled={disabled} onChange={() => set({ mode: "typed" })} />
          Type a clinic
        </label>
      </div>

      {value.mode === "list" ? (
        <>
          <form
            className="aad-clinic-city"
            onSubmit={(e) => {
              e.preventDefault();
              setSearch(city.trim());
            }}
          >
            <input aria-label="Clinic city" value={city} maxLength={100} placeholder="City" disabled={disabled} onChange={(e) => setCity(e.target.value)} />
            <button type="submit" disabled={disabled}>Search</button>
          </form>
          {loading ? (
            <p className="aad-clinic-note">Loading clinics…</p>
          ) : list.error ? (
            <p className="aad-clinic-note aad-clinic-err" role="alert">{list.error}</p>
          ) : list.items.length === 0 ? (
            <p className="aad-clinic-note">No listed clinics in {search || "this city"}. Search another city or type the clinic.</p>
          ) : (
            <select
              aria-label="Listed clinic"
              value={value.clinicId}
              disabled={disabled}
              onChange={(e) => set({ clinicId: e.target.value })}
            >
              <option value="">Choose a clinic…</option>
              {list.items.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.address ? ` · ${c.address}` : ""}
                </option>
              ))}
            </select>
          )}
        </>
      ) : (
        <div className="aad-clinic-typed">
          <input aria-label="Clinic name" value={value.name} maxLength={150} placeholder="Clinic name" disabled={disabled} onChange={(e) => set({ name: e.target.value })} />
          <input aria-label="Clinic address" value={value.address} maxLength={300} placeholder="Clinic address" disabled={disabled} onChange={(e) => set({ address: e.target.value })} />
        </div>
      )}
    </section>
  );
}
