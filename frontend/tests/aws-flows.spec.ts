import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("https://ridesync-test.backend.amplify.app/**", async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/auth/get-session") return route.fulfill({ json: null });
    if (path.startsWith("/rest/")) return route.fulfill({ json: [] });
    return route.fulfill({ json: { success: true } });
  });
});

test("landing page renders without a Supabase startup crash", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("navigation")).toBeVisible();
  await expect(page.getByRole("link", { name: /log in|login/i }).first()).toBeVisible();
  expect(errors).toEqual([]);
  await page.screenshot({ path: "/tmp/ridesync-aws-home.png", fullPage: false });
});

test("login sends credentials only to AWS and displays auth failures", async ({ page }) => {
  await page.route("**/auth/sign-in/email", route => route.fulfill({
    status: 401, json: { code: "INVALID_EMAIL_OR_PASSWORD", message: "Invalid email or password" },
  }));
  await page.goto("/login");
  await page.getByLabel("Email Address").fill("passenger@example.com");
  await page.getByLabel("Password", { exact: true }).fill("WrongPassword123!");
  const request = page.waitForRequest("**/auth/sign-in/email");
  await page.getByRole("main").getByRole("button", { name: "Sign In", exact: true }).click();
  expect((await request).postDataJSON()).toMatchObject({ email: "passenger@example.com", password: "WrongPassword123!" });
  await expect(page.getByText("Invalid email or password", { exact: true })).toBeVisible();
});

test("registration uses the AWS name and callback fields", async ({ page }) => {
  await page.route("**/auth/sign-up/email", route => route.fulfill({
    json: { user: { id: "test-user", email: "new@example.com", name: "New Passenger" }, token: null },
  }));
  await page.goto("/signup");
  await page.getByLabel("Full Name").fill("New Passenger");
  await page.getByLabel("Email Address").fill("new@example.com");
  await page.getByLabel("Password", { exact: true }).fill("StrongPassword123!");
  const request = page.waitForRequest("**/auth/sign-up/email");
  await page.getByRole("main").getByRole("button", { name: "Sign Up", exact: true }).click();
  expect((await request).postDataJSON()).toMatchObject({
    name: "New Passenger", email: "new@example.com",
  });
  const callback = new URL((await request).postDataJSON().callbackURL);
  expect(callback.origin).toBe("http://127.0.0.1:5174");
  expect(callback.searchParams.get("amplifygen3_mode")).toBe("token");
  expect(Buffer.from(callback.searchParams.get("amplifygen3_return")!, "base64url").toString()).toBe("/login");
  await expect(page.getByText("Registration Successful!", { exact: true })).toBeVisible();
});

test("password reset requests an AWS recovery email", async ({ page }) => {
  await page.goto("/reset-password");
  await page.getByLabel("Email Address").fill("new@example.com");
  const request = page.waitForRequest("**/auth/request-password-reset");
  await page.getByRole("button", { name: "Send Reset Link" }).click();
  expect((await request).postDataJSON()).toMatchObject({
    email: "new@example.com", redirectTo: "http://127.0.0.1:5174/reset-password",
  });
  await expect(page.getByText(/password reset link has been sent/)).toBeVisible();
});

test("emailed reset token sets the password without a signed-in session", async ({ page }) => {
  await page.goto("/reset-password?token=one-time-test-token");
  await page.getByLabel("New Password").fill("NewStrongPassword123!");
  const request = page.waitForRequest("**/auth/reset-password");
  await page.getByRole("button", { name: "Update Password" }).click();
  expect((await request).postDataJSON()).toMatchObject({ token: "one-time-test-token", newPassword: "NewStrongPassword123!" });
  await expect(page.getByText(/password has been successfully updated/)).toBeVisible();
});

test("AWS refresh reports row changes and stops polling on cleanup", async ({ page }) => {
  let rows: Record<string, unknown>[] = [{ id: "location-1", ride_id: "ride-1", latitude: 1 }];
  let requests = 0;
  await page.route("**/rest/live_locations?**", route => {
    ++requests;
    return route.fulfill({ json: rows });
  });
  await page.goto("/");
  await page.evaluate(async () => {
    const { observeChanges } = await import("/src/lib/observeChanges.ts");
    const state = window as any;
    state.changes = [];
    state.observer = observeChanges("test-locations", 100).on({
      table: "live_locations", event: "*", filter: "ride_id=eq.ride-1",
    }, (change: unknown) => { state.changes.push(change); }).start();
  });
  await expect.poll(() => requests).toBeGreaterThan(0);
  rows = [{ id: "location-1", ride_id: "ride-1", latitude: 2 }];
  await expect.poll(() => page.evaluate(() => (window as any).changes.map((c: any) => c.eventType))).toContain("UPDATE");
  rows = [...rows, { id: "location-2", ride_id: "ride-1", latitude: 3 }];
  await expect.poll(() => page.evaluate(() => (window as any).changes.map((c: any) => c.eventType))).toContain("INSERT");
  rows = rows.slice(1);
  await expect.poll(() => page.evaluate(() => (window as any).changes.map((c: any) => c.eventType))).toContain("DELETE");
  await page.evaluate(() => (window as any).observer.stop());
  const countAtStop = requests;
  await page.waitForTimeout(350);
  expect(requests).toBe(countAtStop);
});

test("AWS sign-in initializes a profile and survives a page reload", async ({ page }) => {
  let signedIn = false;
  const user = { id: "aws-test-user", name: "Test Passenger", email: "test@example.com", emailVerified: true,
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  // A token-shaped fixture for mocked transport only; no real backend accepts it.
  const token = [Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url"),
    Buffer.from(JSON.stringify({ sub: user.id, email: user.email, exp: Math.floor(Date.now()/1000)+3600 })).toString("base64url"),
    Buffer.from("mock-signature").toString("base64url")].join(".");
  await page.route("**/auth/sign-in/email", route => {
    signedIn = true;
    return route.fulfill({ headers: { "Access-Control-Expose-Headers": "X-AmplifyGen3-Set-Session", "X-AmplifyGen3-Set-Session": JSON.stringify([
      "__Host-amplifygen3.session_token=test-session; Path=/; Secure; HttpOnly; Max-Age=3600",
    ]) }, json: { token: "test-session", user } });
  });
  await page.route("**/auth/get-session", route => route.fulfill({
    json: signedIn ? { session: { id: "session-1", userId: user.id, token: "test-session" }, user } : null,
  }));
  await page.route("**/auth/token", route => route.fulfill({ json: { token } }));
  const profileWrites: unknown[] = [];
  await page.route("**/rest/profiles?**", route => {
    if (route.request().method() === "POST") {
      profileWrites.push(route.request().postDataJSON());
      return route.fulfill({ status: 201, json: [] });
    }
    return route.fulfill({ json: { id: user.id, full_name: user.name, role: "passenger", is_verified: false } });
  });
  await page.goto("/login");
  await page.getByLabel("Email Address").fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill("StrongPassword123!");
  await page.getByRole("main").getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  expect(profileWrites).toContainEqual({ id: user.id, full_name: user.name });
  await page.reload();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText("Securing Session...")).toHaveCount(0);
});
