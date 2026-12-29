import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api";
import { usePartner } from "../../context/PartnerContext";
import { CONFIG } from "../partnerPortal/config.js";
import "../partnerPortal/fonts.css";
import "./PartnerLogin.css";

export default function PartnerLogin() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = usePartner();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/api/auth/partner-login", form, { authRole: "partner" });
      login(res.data.user, res.data.partner);
      navigate("/partner-dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.msg || "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const wrong = error ? { "aria-invalid": "true", "aria-describedby": "ptl-login-error" } : {};

  return (
    <main className="ptl-login">
      <form onSubmit={submit} className="ptl-login-card">
        <img className="ptl-login-logo" src={CONFIG.logo} alt="Humancare Connect" width="145" height="70" />
        <div className="ptl-login-head">
          <h1>Partner login</h1>
          <p>Send cases and follow them here.</p>
        </div>

        {error && <p className="ptl-login-error" id="ptl-login-error" role="alert">{error}</p>}

        <div className="ptl-login-fields">
          <div className="ptl-login-field">
            <label htmlFor="ptl-email">Email</label>
            <input
              {...wrong}
              id="ptl-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
              autoComplete="email"
              disabled={loading}
            />
          </div>

          <div className="ptl-login-field">
            <label htmlFor="ptl-password">Password</label>
            <div className="ptl-login-password">
              <input
                {...wrong}
                id="ptl-password"
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
                autoComplete="current-password"
                disabled={loading}
              />
              <button
                type="button"
                className="ptl-login-show"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>
        </div>

        <div className="ptl-login-end">
          <button type="submit" className="ptl-login-go" disabled={loading}>
            {loading ? "Logging in" : "Log in"}
          </button>
          <p>Forgot your password? Please contact our team.</p>
        </div>
      </form>
    </main>
  );
}
