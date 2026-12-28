// Admin API reads for specs. The admin session saved by global-setup has a 15
// minute access token, so late in a long run it has to be refreshed: without
// that a 401 body reads like an empty report.
import { request } from "@playwright/test";
import { ADMIN_STATE } from "../global-setup.js";

export async function adminGet(baseURL, url) {
  const admin = await request.newContext({ baseURL, storageState: ADMIN_STATE });
  try {
    let res = await admin.get(url);
    if (res.status() === 401) {
      const refreshed = await admin.post("/api/auth/refresh", { headers: { "X-Auth-Role": "admin" } });
      if (!refreshed.ok()) throw new Error(`admin session refresh failed: HTTP ${refreshed.status()}`);
      // The refresh token may have been replaced: later specs need the new one.
      await admin.storageState({ path: ADMIN_STATE });
      res = await admin.get(url);
    }
    if (!res.ok()) throw new Error(`admin GET ${url}: HTTP ${res.status()}`);
    return await res.json();
  } finally {
    await admin.dispose();
  }
}

// Admin API writes (create a PIN room, force-end), with the same refresh.
export async function adminPost(baseURL, url, data) {
  const admin = await request.newContext({ baseURL, storageState: ADMIN_STATE });
  try {
    let res = await admin.post(url, data === undefined ? {} : { data });
    if (res.status() === 401) {
      const refreshed = await admin.post("/api/auth/refresh", { headers: { "X-Auth-Role": "admin" } });
      if (!refreshed.ok()) throw new Error(`admin session refresh failed: HTTP ${refreshed.status()}`);
      await admin.storageState({ path: ADMIN_STATE });
      res = await admin.post(url, data === undefined ? {} : { data });
    }
    if (!res.ok()) throw new Error(`admin POST ${url}: HTTP ${res.status()}`);
    return await res.json();
  } finally {
    await admin.dispose();
  }
}
