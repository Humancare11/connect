// Signing in without a return path still lands on the usual dashboard, and the
// return paths the app already used still work.
import { expect, newParty, test } from "../helpers/harness.js";

const LOGINS = {
  patient: { page: "/login", env: "PATIENT", email: "#patient-login-email", password: "#patient-login-password", home: /\/user\/dashboard/ },
  doctor: { page: "/doctor-login", env: "DOCTOR", email: "#doctor-login-email", password: "#doctor-login-password", home: /\/doctor-dashboard/ },
  // The admin page keeps two forms mounted (admin / super admin); the admin one sits in .login-form-box.
  admin: { page: "/adminauth", env: "ADMIN", form: ".login-form-box form", email: '.login-form-box input[name="email"]', password: '.login-form-box input[name="password"]', home: /\/admin-dashboard/ },
};

// The sign-in tests' own seeded account when there is one (see helpers/env.js), so they never use up the shared account's login limit.
const credential = (env, field) => process.env[`TEST_LOGIN_${env}_${field}`] || process.env[`TEST_${env}_${field}`];

async function signIn(page, who) {
  const login = LOGINS[who];
  await page.locator(login.email).fill(credential(login.env, "EMAIL"));
  await page.locator(login.password).fill(credential(login.env, "PASSWORD"));
  // `has` matches inside the form, so a selector that starts above the form
  // (the admin's .login-form-box) needs the form named directly.
  const form = login.form ? page.locator(login.form) : page.locator("form", { has: page.locator(login.email) });
  await form.locator('button[type="submit"]').click();
}

async function withVisitor(browser, baseURL, run) {
  const visitor = await newParty(browser, "visitor", null, baseURL);
  try {
    await run(visitor.page);
  } finally {
    await visitor.context.close();
  }
}

// The state a <Link to="/login" state={{ from }}> or navigate() leaves behind.
async function openLoginWithReturn(page, loginPage, from) {
  await page.goto(loginPage, { waitUntil: "domcontentloaded" });
  await page.evaluate(
    ({ loginPage, from }) => {
      history.replaceState({ usr: { from }, key: "e2e" }, "", loginPage);
      dispatchEvent(new PopStateEvent("popstate", { state: history.state }));
    },
    { loginPage, from },
  );
}

for (const who of Object.keys(LOGINS)) {
  test(`${who}: signing in with no return path lands on the usual dashboard`, async ({ browser, baseURL }) => {
    test.skip(!process.env[`TEST_${LOGINS[who].env}_EMAIL`], "no seeded account");
    await withVisitor(browser, baseURL, async (page) => {
      await page.goto(LOGINS[who].page, { waitUntil: "domcontentloaded" });
      await signIn(page, who);
      await expect(page).toHaveURL(LOGINS[who].home, { timeout: 30_000 });
    });
  });
}

for (const from of ["//example.invalid/steal", "https://example.invalid/steal"]) {
  test(`admin: the return address ${from} is ignored`, async ({ browser, baseURL }) => {
    test.skip(!process.env.TEST_ADMIN_EMAIL, "no seeded account");
    await withVisitor(browser, baseURL, async (page) => {
      await openLoginWithReturn(page, LOGINS.admin.page, from);
      await signIn(page, "admin");
      await expect(page).toHaveURL(LOGINS.admin.home, { timeout: 30_000 });
      expect(new URL(page.url()).origin).toBe(new URL(baseURL).origin);
    });
  });
}

test("account deletion policy link: signs in and goes to Profile Settings", async ({ browser, baseURL }) => {
  await withVisitor(browser, baseURL, async (page) => {
    await page.goto("/account-deletion-policy", { waitUntil: "domcontentloaded" });
    await page.getByRole("link", { name: "Log in and go to Profile Settings" }).click();
    await signIn(page, "patient");
    await expect(page).toHaveURL(/\/user\/profile-settings/, { timeout: 30_000 });
  });
});

for (const [who, from] of [
  ["patient", "/book-appointment"],
  ["patient", "/appointment-booking/category-confirm"],
  ["patient", "/user/appointments?tab=upcoming"],
  ["doctor", "/doctor-dashboard/patients"],
  ["admin", "/admin-dashboard/appointments"],
]) {
  test(`${who} with the existing return path ${from}`, async ({ browser, baseURL }) => {
    await withVisitor(browser, baseURL, async (page) => {
      await openLoginWithReturn(page, LOGINS[who].page, from);
      await signIn(page, who);
      // The destination may itself move on (nothing selected to book), so the
      // check is where the login sent the browser.
      await page.waitForURL((url) => url.pathname + url.search === from, { timeout: 30_000, waitUntil: "commit" });
    });
  });
}
