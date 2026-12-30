// The real site (the app's own App.jsx, with login) in a Vite dev server, and a signed-in browser page.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PASSWORD } from "./apiServer.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
export async function startSite(createServer, apiUrl) {
  const vite = await createServer({ root, configFile: path.join(root, "vite.config.js"), mode: "e2e", logLevel: "error", cacheDir: path.join(root, "node_modules/.vite-partner-portal"), server: { port: 0, host: "127.0.0.1", hmr: false, proxy: { "/api": { target: apiUrl }, "/socket.io": { target: apiUrl } } } });
  await vite.listen();
  return { url: `http://127.0.0.1:${vite.httpServer.address().port}`, close: () => vite.close() };
}
// Only our own two servers can be reached.
export const BROWSER_ARGS = ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"];
export async function signIn(browser, siteUrl, email, options = {}) {
  const context = await browser.newContext({ baseURL: siteUrl, viewport: { width: 1280, height: 900 }, reducedMotion: "reduce", timezoneId: "Asia/Dubai", acceptDownloads: true, ...options });
  const kind = /^(admin|super)@/.test(email) ? "admin-login" : "partner-login";
  const res = await context.request.post(`/api/auth/${kind}`, { data: { email, password: PASSWORD } });
  if (!res.ok()) throw new Error(`login ${res.status()} ${await res.text()}`);
  return context;
}
// Chooses the country in the phone box.
export async function pickCode(page, name) {
  await page.locator(".pif-country-trigger").click();
  await page.getByLabel("Search Country").fill(name);
  await page.getByRole("option", { name }).first().click();
}
