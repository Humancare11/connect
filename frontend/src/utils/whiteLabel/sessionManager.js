// The white label session, without React: sign in from a partner token, keep the access token fresh, and survive a
// reload. Everything it touches is passed in, so it can be tested with fakes.
//
//   - the access token is handed to `setAccessToken` (api.js keeps it in memory);
//   - the refresh token is saved with `store` (sessionStorage) and rotates on every refresh;
//   - refreshes are single-flight: ten requests failing at once cause one refresh.
import { errorCodeFromResponse } from "./errorScreens.js";

export class WhiteLabelSessionError extends Error {
  constructor(code, cause) {
    super(code);
    this.name = "WhiteLabelSessionError";
    this.code = code;
    this.cause = cause;
  }
}

const wrap = (error) => (error instanceof WhiteLabelSessionError ? error : new WhiteLabelSessionError(errorCodeFromResponse(error), error));

export function createSessionManager({ slug, client, store, setAccessToken, clearAccessToken, wait = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  let refreshToken = "";
  let inflight = null;

  const apply = (tokens) => {
    setAccessToken(tokens.accessToken);
    refreshToken = tokens.refreshToken;
    store.save(slug, tokens.refreshToken);
  };

  const forget = () => {
    refreshToken = "";
    clearAccessToken();
    store.clear(slug);
  };

  // Signs in with a partner token. Resolves the whole session (user, partner, policy, readOnlyFields).
  async function signIn(partnerToken) {
    try {
      const data = await client.openSession(partnerToken);
      apply(data);
      const { accessToken: _a, refreshToken: _r, expiresIn: _e, ...session } = data;
      return session;
    } catch (error) {
      throw wrap(error);
    }
  }

  async function runRefresh(isRetry = false) {
    if (!refreshToken) throw new WhiteLabelSessionError("session_ended");
    try {
      apply(await client.refreshSession(refreshToken));
    } catch (error) {
      const err = wrap(error);
      // 409: this token was just rotated (a second tab, a retried request). Pick up the newest one once and try again.
      if (error?.response?.status === 409 && !isRetry) {
        await wait(800);
        const latest = store.read(slug);
        if (latest && latest !== refreshToken) refreshToken = latest;
        return runRefresh(true);
      }
      // Only a definite "no" ends the session. A network drop or a partner outage keeps the refresh token for later.
      const status = error?.response?.status;
      if (status === 401 || status === 403) forget();
      throw err;
    }
  }

  // Gets a new access token. Single-flight.
  function refresh() {
    if (!inflight) {
      inflight = runRefresh().finally(() => {
        inflight = null;
      });
    }
    return inflight;
  }

  // On a reload: no partner token in the address, so resume from the stored refresh token.
  async function resume() {
    const stored = store.read(slug);
    if (!stored) throw new WhiteLabelSessionError("token_missing");
    refreshToken = stored;
    await refresh();
    try {
      return await client.fetchMe();
    } catch (error) {
      throw wrap(error);
    }
  }

  // Ends the session on the server (best effort) and forgets it here.
  async function signOut() {
    const token = refreshToken || store.read(slug);
    forget();
    if (!token) return;
    try {
      await client.endSession(token);
    } catch {
      /* the session also ends by itself after 8 hours */
    }
  }

  return { signIn, resume, refresh, signOut, forget, hasSession: () => !!refreshToken };
}
