import { useEffect, useState } from "react";
import { Country } from "country-state-city";
import api from "../../api";
import useDoctorFilters, { normalizeName, stripDrPrefix } from "../../hooks/useDoctorFilters";
import DoctorFilters from "../../components/admin/DoctorFilters";
import "./AdminDashboard.css";

function getCountryName(isoCode) {
  if (!isoCode) return "";
  const country = Country.getCountryByCode(isoCode);
  return country?.name || isoCode;
}

/* ── Main Page ──────────────────────────────────────────────────────────────── */
export default function OurDoctors() {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const doctorFilters = useDoctorFilters(doctors);
  useEffect(() => {
    api
      .get("/api/admin/approved-doctors")
      .then((res) => setDoctors(res.data || []))
      .catch((err) => {
        console.error(err);
        setError(true);
      })
      .finally(() => setLoading(false));
  }, []);

  const specCounts = doctors.reduce((counts, d) => {
    if (d.specialization) counts[d.specialization] = (counts[d.specialization] || 0) + 1;
    return counts;
  }, {});
  const specializations = Object.keys(specCounts).sort();

  const displayed = doctorFilters.applyFilters(doctors).filter((d) => {
    const name =
      `${d.firstName || ""} ${d.surname || ""}`.trim() ||
      d.doctorId?.name ||
      "";
    const email = d.email || d.doctorId?.email || "";
    const id = String(d.doctorId?.doctorId || "");
    const phone = [d.countryCode, d.phoneNumber].filter(Boolean).join(" ").toLowerCase();
    const phoneDigits = phone.replace(/\D/g, "");
    const q = search.trim().toLowerCase();
    const qName = normalizeName(search);
    const qDigits = q.replace(/\D/g, "");
    const matchSearch =
      !q ||
      (qName && normalizeName(name).includes(qName)) ||
      name.toLowerCase().includes(q) ||
      email.toLowerCase().includes(q) ||
      id.includes(q) ||
      phone.includes(q) ||
      Boolean(qDigits && phoneDigits.includes(qDigits));
    const matchFilter = filter === "all" || d.specialization === filter;
    return matchSearch && matchFilter;
  });

  return (
    <div className="adp-doctors-page">
      {/* Header */}
      <div className="adp-header">
        <span className="adp-eyebrow">Admin Panel</span>
        <h1 className="adp-title">Our Doctors</h1>
        <p className="adp-sub">
          All approved and active doctors on the platform.
        </p>
      </div>

      <div className="adp-card">
        <div className="adp-card-header">
          {/* Specialization */}
          <select
            className="adp-filter-input"
            aria-label="Specialization"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All specializations ({doctors.length})</option>
            {specializations.map((sp) => (
              <option key={sp} value={sp}>
                {sp} ({specCounts[sp]})
              </option>
            ))}
          </select>

          {/* Search */}
          <div className="adp-search">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              aria-label="Search doctors"
              placeholder="Search by name, email, phone or Doctor ID…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch("")}
                style={{ background: "none", border: 0, padding: "0 2px", cursor: "pointer", color: "#64748b", fontSize: 16, lineHeight: 1 }}
              >
                ×
              </button>
            )}
          </div>
        </div>

        <DoctorFilters
          {...doctorFilters}
          active={doctorFilters.active || search !== "" || filter !== "all"}
          reset={() => {
            doctorFilters.reset();
            setSearch("");
            setFilter("all");
          }}
        />

        {!loading && !error && (
          <p className="adp-sub" aria-live="polite" style={{ padding: "10px 22px 0" }}>
            Showing {displayed.length} of {doctors.length} doctors
          </p>
        )}

        {loading ? (
          <div className="adp-loading">
            <div className="adp-spinner" />
            <p>Loading doctors…</p>
          </div>
        ) : error ? (
          <div className="adp-empty" role="alert">
            <h3>Could not load doctors</h3>
            <p>Please refresh the page and try again.</p>
          </div>
        ) : displayed.length === 0 ? (
          <div className="adp-empty">
            <div className="adp-empty-icon">🩺</div>
            <h3>No doctors found</h3>
            <p>
              {search || filter !== "all" || doctorFilters.active
                ? "Try adjusting your search or filter."
                : "No doctors have been approved yet."}
            </p>
          </div>
        ) : (
          <div className="adp-table-wrap">
            <table className="adp-table">
              <thead>
                <tr>
                  <th>Sr No</th>
                  <th>Doctor ID</th>
                  <th>Doctor</th>
                  <th>Country</th>
                  <th>Specialization</th>
                  <th>Fees</th>
                  <th>Mobile Number</th>
                  <th>Action</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {displayed.map((d, idx) => {
                  const name = stripDrPrefix(
                    `${d.firstName || ""} ${d.surname || ""}`.trim() ||
                    d.doctorId?.name ||
                    "—",
                  ).replace(/\s+/g, " ");
                  const email = d.email || d.doctorId?.email || "";
                  const phone = [d.countryCode, d.phoneNumber]
                    .filter(Boolean)
                    .join(" ");
                  return (
                    <tr key={d._id}>
                      <td>
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: 600,
                            color: "#64748b",
                          }}
                        >
                          {idx + 1}
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            fontWeight: 700,
                            fontSize: 13,
                            color: "#223a5e",
                            background: "#eff6ff",
                            padding: "3px 10px",
                            borderRadius: 8,
                            letterSpacing: 1,
                            border: "1px solid #bfdbfe",
                          }}
                        >
                          {d.doctorId?.doctorId || "—"}
                        </span>
                      </td>
                      <td>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                          }}
                        >
                          <div className="adp-avatar">
                            {name[0]?.toUpperCase() || "D"}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: "#0f172a" }}>
                              Dr. {name}
                            </div>
                            <div style={{ fontSize: 12, color: "#94a3b8" }}>
                              {email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        {getCountryName(d.country) || (
                          <span style={{ color: "#94a3b8" }}>—</span>
                        )}
                      </td>
                      <td>
                        {d.specialization ? (
                          <span
                            style={{
                              background: "#f0fdf4",
                              color: "#166534",
                              padding: "3px 10px",
                              borderRadius: 8,
                              fontSize: 12,
                              fontWeight: 600,
                            }}
                          >
                            {d.specialization}
                          </span>
                        ) : (
                          <span style={{ color: "#94a3b8" }}>—</span>
                        )}
                      </td>
                      <td>
                        {d.consultantFees ? (
                          <span style={{ fontWeight: 700, color: "#0c8b7a" }}>
                            ${d.consultantFees}
                          </span>
                        ) : (
                          <span style={{ color: "#94a3b8" }}>—</span>
                        )}
                      </td>
                      <td className="adp-span">
                        {phone ? (
                          <span
                            style={{ fontFamily: "var(--font-secondary)", fontVariantNumeric: "tabular-nums", fontSize: 13 }}
                          >
                            {phone}
                          </span>
                        ) : (
                          <span style={{ color: "#94a3b8" }}>—</span>
                        )}
                      </td>
                      <td>
                        <a
                          className="adp-btn adp-btn--view"
                          href={`/admin-dashboard/doctor-profile/${d._id}?from=our-doctors`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          View Profile
                        </a>
                      </td>
                      <td className="adp-end">
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            fontSize: 12,
                            fontWeight: 600,
                            color: d.isOnline ? "#166534" : "#991b1b",
                            background: d.isOnline ? "#f0fdf4" : "#fef2f2",
                            border: `1px solid ${d.isOnline ? "#bbf7d0" : "#fecaca"}`,
                            padding: "3px 10px",
                            borderRadius: 999,
                          }}
                        >
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: "50%",
                              background: d.isOnline ? "#22c55e" : "#ef4444",
                              display: "inline-block",
                            }}
                          />
                          {d.isOnline ? "Online" : "Offline"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
