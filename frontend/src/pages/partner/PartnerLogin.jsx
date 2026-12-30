import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api";
import { usePartner } from "../../context/PartnerContext";
import { CONFIG } from "../partnerPortal/config.js";
import PartnerForgot from "./PartnerForgot.jsx";
import startWaves from "./loginWaves.js";
import logoMark from "./login-logo-mark.png";
import "../partnerPortal/fonts.css";
import "./PartnerLogin.css";

export default function PartnerLogin() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [done, setDone] = useState(false); // the password was just changed
  const { login } = usePartner();
  const navigate = useNavigate();
  const canvas = useRef(null);

  // The moving strings behind the login box. They stop when the page is left.
  useEffect(() => startWaves(canvas.current, logoMark), []);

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
      <canvas ref={canvas} className="ptl-login-waves" aria-hidden="true" />
      <div className="ptl-login-card">
        <div className="ptl-login-plate">
          <img className="ptl-login-logo" src={CONFIG.logo} alt="Humancare Connect" width="199" height="96" />
        </div>
        {forgot ? (
          <PartnerForgot
            email={form.email}
            onClose={() => setForgot(false)}
            onDone={(email) => { setForm({ email, password: "" }); setError(""); setDone(true); setForgot(false); }}
          />
        ) : (
          <form onSubmit={submit} className="ptl-login-form">
            <h1 className="ptl-login-title">Partner login</h1>
            {done && !error && <p className="ptl-login-done" role="status">Your password is changed. Please log in.</p>}
            {error && <p className="ptl-login-error" id="ptl-login-error" role="alert">{error}</p>}

            <div className="ptl-login-fields">
              <div className="ptl-login-field">
                <input
                  {...wrong}
                  id="ptl-email"
                  aria-label="Email"
                  placeholder="Email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                  autoComplete="email"
                  disabled={loading}
                />
              </div>

              <div className="ptl-login-field">
                <div className="ptl-login-password">
                  <input
                    {...wrong}
                    id="ptl-password"
                    aria-label="Password"
                    placeholder="Password"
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

            <button type="submit" className="ptl-login-go" disabled={loading}>
              {loading ? "Logging in" : "Log in"}
            </button>
            <button type="button" className="ptl-login-link is-centre" onClick={() => { setDone(false); setForgot(true); }}>Forgot password?</button>
          </form>
        )}
      </div>
    </main>
  );
}
