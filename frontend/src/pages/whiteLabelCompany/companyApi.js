import axios from "axios";
import { isAuthUrl } from "./companyLogic";

// The company dashboard has its own client: its own cookies, header and 401 handling. It does not use `src/api.js`,
// so none of the other logins' token or refresh logic can touch it (and it cannot touch theirs).
const client = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ""}/api/white-label-company/v1`,
  withCredentials: true,
  headers: { "X-Client": "wl-company", "Content-Type": "application/json" },
});

let refreshing = null;
let onExpired = () => {};
export const setExpiredHandler = (fn) => { onExpired = typeof fn === "function" ? fn : () => {}; };

// One refresh at a time; the failed call is retried once with the new cookies. If that fails too, the session is over.
client.interceptors.response.use(
  (r) => r,
  async (err) => {
    const cfg = err.config;
    if (err.response?.status !== 401 || !cfg || isAuthUrl(cfg.url)) return Promise.reject(err);
    if (!cfg._retried) {
      cfg._retried = true;
      try {
        refreshing = refreshing || client.post("/auth/refresh").finally(() => { refreshing = null; });
        await refreshing;
        return client(cfg);
      } catch { /* fall through */ }
    }
    onExpired();
    return Promise.reject(err);
  }
);

export const companyApi = {
  login: (email, password) => client.post("/auth/login", { email, password }),
  logout: () => client.post("/auth/logout", {}),
  me: () => client.get("/auth/me"),
  setPassword: (token, password) => client.post("/auth/set-password", { token, password }),
  forgot: (email) => client.post("/auth/forgot", { email }),
  summary: () => client.get("/summary"),
  cases: (params) => client.get("/cases", { params }),
  caseById: (id) => client.get(`/cases/${encodeURIComponent(id)}`),
};
