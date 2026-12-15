import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../../api";
import { isMailtoSafe, listingQuery, phoneOf } from "./clinicListingsView";
import "./ClinicListings.css";

const Svg = ({ children, size = 16, width = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} aria-hidden="true" focusable="false">{children}</svg>
);

// Admin → Clinic Listings. The page number lives in the address, so Back from a listing returns to the same page.
export default function ClinicListings() {
  const [params, setParams] = useSearchParams();
  const pageParam = params.get("page") || "";
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [approving, setApproving] = useState("");
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get("/api/admin/clinic-listings", { params: listingQuery({ page: pageParam }), skipUrlNormalize: true })
      .then((res) => { if (active) { setData(res.data); setError(""); } })
      .catch((err) => { if (active) setError(err.response?.data?.msg || "Failed to load clinic listings."); });
    return () => { active = false; };
  }, [pageParam]);

  const approve = async (id) => {
    setApproving(id);
    setActionError("");
    try {
      const res = await api.patch(`/api/admin/clinic-listings/${id}`, { status: "approved" }, { skipUrlNormalize: true });
      setData((current) => ({ ...current, items: current.items.map((i) => (i._id === id ? { ...i, status: res.data.listing.status } : i)) }));
    } catch (err) {
      setActionError(err.response?.data?.msg || "Could not approve the listing.");
    } finally {
      setApproving("");
    }
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const res = await api.get("/api/admin/clinic-listings/export.csv", { responseType: "blob", skipUrlNormalize: true });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `clinic-listings-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setActionError("Could not export the clinic listings.");
    } finally {
      setExporting(false);
    }
  };

  const page = data?.page || 1;
  const total = data?.total || 0;
  const limit = data?.limit || 20;
  const items = data?.items || [];
  const goTo = (next) => setParams(next > 1 ? { page: String(next) } : {}, { replace: true });

  return (
    <div className="cl cl--list">
      <div className="cl-head">
        <div>
          <div className="cl-eyebrow">ADMIN PANEL</div>
          <h1>Clinic Listings</h1>
          <p>Clinics submitted by doctors for possible patient referrals.</p>
        </div>
        <button type="button" className="cl-btn" onClick={exportCsv} disabled={exporting}>
          <Svg><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></Svg>
          {exporting ? "Exporting…" : "Export CSV"}
        </button>
      </div>

      {actionError && <div className="cl-card cl-state cl-state--error" role="alert">{actionError}</div>}

      <section className="cl-card cl-panel" aria-label="Clinic listings">
        {error ? (
          <div className="cl-state cl-state--error" role="alert">{error}</div>
        ) : !data ? (
          <div className="cl-state" role="status">Loading clinic listings…</div>
        ) : items.length === 0 ? (
          <div className="cl-state">No clinic listings yet.</div>
        ) : (
          <div className="cl-scroll">
            <table className="cl-tbl">
              <thead>
                <tr>
                  <th scope="col">Clinic name</th>
                  <th scope="col">Contact name</th>
                  <th scope="col">Email</th>
                  <th scope="col">Mobile number</th>
                  <th scope="col">Country</th>
                  <th scope="col" className="cl-act">Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c._id}>
                    <td data-l="Clinic name"><div className="cl-name">{c.clinicName || "—"}</div></td>
                    <td data-l="Contact name">{c.contactPerson || "—"}</td>
                    <td data-l="Email">{isMailtoSafe(c.email) ? <a className="cl-email" href={`mailto:${c.email}`}>{c.email}</a> : c.email || "—"}</td>
                    <td data-l="Mobile number" className="cl-phone">{phoneOf(c) || "—"}</td>
                    <td data-l="Country">{c.country || "—"}</td>
                    <td className="cl-act">
                      <div className="cl-actrow">
                        {c.status === "approved" ? (
                          <span className="cl-ap cl-ap--done"><Svg size={15} width={3}><path d="M5 12l5 5 9-10" /></Svg>Approved</span>
                        ) : (
                          <button type="button" className="cl-ap" disabled={approving === c._id} onClick={() => approve(c._id)} aria-label={`Approve ${c.clinicName || "listing"}`}>Approve</button>
                        )}
                        <Link to={`/admin-dashboard/clinic-listings/${c._id}`} state={{ back: pageParam ? `?page=${pageParam}` : "" }} className="cl-btn cl-vw" aria-label={`View ${c.clinicName || "listing"}`}>
                          View<Svg size={14} width={2.2}><path d="M9 6l6 6-6 6" /></Svg>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && total > 0 && (
          <div className="cl-pager">
            <span aria-live="polite">Showing {items.length} of {total} clinic listings</span>
            {total > limit && (
              <div>
                <button type="button" className="cl-btn" disabled={page <= 1} onClick={() => goTo(page - 1)}>Previous</button>
                <button type="button" className="cl-btn" disabled={page * limit >= total} onClick={() => goTo(page + 1)}>Next</button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
