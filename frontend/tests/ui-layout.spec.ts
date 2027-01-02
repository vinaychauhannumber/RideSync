import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("https://ridesync-test.backend.amplify.app/**", (route) =>
    route.fulfill({
      json: new URL(route.request().url()).pathname.startsWith("/rest/")
        ? []
        : null,
    }),
  );
});

for (const viewport of [
  { name: "desktop", width: 1440, height: 1000 },
  { name: "phone", width: 390, height: 844 },
  { name: "small-phone", width: 320, height: 740 },
]) {
  test(`homepage search is usable on ${viewport.name}`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Good company.",
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    for (const label of [
      "Leaving from",
      "Going to",
      "Travel date",
      "Passengers",
    ]) {
      const field = page.getByLabel(label, { exact: true });
      await expect(field).toBeVisible();
      const box = await field.boundingBox();
      expect(box?.width).toBeGreaterThan(label === "Travel date" ? 90 : 70);
      expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
    }
    await page.screenshot({
      path: testInfo.outputPath(`${viewport.name}.png`),
      fullPage: true,
    });
    await page.getByLabel("Leaving from", { exact: true }).fill("Delhi");
    await page.getByLabel("Going to", { exact: true }).fill("Jaipur");
    await page
      .getByLabel("Travel date", { exact: true })
      .fill(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
    await page.getByLabel("Passengers", { exact: true }).selectOption("2");
    await page
      .getByRole("button", { name: "Search rides", exact: true })
      .click();
    await expect(page).toHaveURL(/\/rides\/search-results\?/);
    const url = new URL(page.url());
    expect(url.searchParams.get("from")).toBe("Delhi");
    expect(url.searchParams.get("to")).toBe("Jaipur");
    expect(url.searchParams.get("passengers")).toBe("2");
  });
}

test("mobile navigation supports opening, escape and route selection", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(
    page.getByRole("button", { name: "Close navigation" }),
  ).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Open navigation" }),
  ).toHaveAttribute("aria-expanded", "false");
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page
    .locator("#mobile-navigation")
    .getByRole("link", { name: "Sign Up", exact: true })
    .click();
  await expect(page).toHaveURL(/\/signup$/);
  await expect(
    page.getByRole("button", { name: "Open navigation" }),
  ).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("a button")).toHaveCount(0);
});

test("account screens fit on desktop and mobile", async ({
  page,
}, testInfo) => {
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 960 });
    for (const route of ["login", "signup", "reset-password"]) {
      await page.goto(`/${route}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator("form button[type=submit]")).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      if (width !== 320)
        await page.screenshot({
          path: testInfo.outputPath(`${route}-${width}.png`),
          fullPage: true,
        });
    }
  }
});
