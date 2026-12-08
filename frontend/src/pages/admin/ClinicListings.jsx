import { useEffect, useState } from "react";
import api from "../../api";
import "./AdminDashboard.css";

const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : "-");

// Read-only list of "List your clinic" submissions from doctor onboarding.
export default function ClinicListings() {
  const [listings, setListings] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get("/api/admin/clinic-listings", { skipUrlNormalize: true })
      .then((res) => { if (active) setListings(Array.isArray(res.data) ? res.data : []); })
      .catch((err) => { if (active) setError(err.response?.data?.msg || "Failed to load clinic listings."); });
    return () => { active = false; };
  }, []);

  return (
    <div className="adp-doctors-page">
      <div className="adp-header">
        <div>
          <span className="adp-eyebrow">Admin Panel</span>
          <h1 className="adp-title">Clinic Listings</h1>
          <p className="adp-sub">Clinic details submitted for possible patient referrals.</p>
        </div>
      </div>
      <div className="adp-card">
        {error ? (
          <div className="adp-empty" role="alert"><h3>{error}</h3></div>
        ) : !listings ? (
          <div className="adp-loading"><div className="adp-spinner" /><p>Loading clinic listings...</p></div>
        ) : listings.length === 0 ? (
          <div className="adp-empty"><h3>No clinic listings yet</h3></div>
        ) : (
          <div className="adp-table-wrap" style={{ overflowX: "auto" }}>
            <table className="adp-table">
              <thead>
                <tr>
                  <th>Clinic</th>
                  <th>Contact</th>
                  <th>Location</th>
                  <th>Services</th>
                  <th>Submitted by</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {listings.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <strong>{c.clinicName}</strong>
                      <div>{c.clinicType}</div>
                      {/^https?:\/\//i.test(c.website || "") && (
                        <a href={c.website} target="_blank" rel="noopener noreferrer">{c.website}</a>
                      )}
                    </td>
                    <td>{c.contactPerson}<div>{c.email}</div><div>{c.phone}</div></td>
                    <td>{c.city}, {c.country}<div>{c.address}</div></td>
                    <td style={{ whiteSpace: "pre-wrap" }}>{c.services}{c.additionalInfo && <div>{c.additionalInfo}</div>}</td>
                    <td>{c.submittedByDoctorId?.name || "-"}<div>{c.submittedByDoctorId?.email}</div></td>
                    <td>{c.status}</td>
                    <td>{formatDate(c.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
