import { expect, test } from "../fixtures";

const pages = [
  { path: "/", heading: /Good|Early|Fresh|Happy|Almost|Working late/ },
  { path: "/contacts", heading: "Contacts" },
  { path: "/interactive-message", heading: "Interactive messages" },
  { path: "/assistants", heading: "AI assistants" },
  { path: "/assistants/add", heading: /Untitled assistant/ },
  { path: "/settings/organization", heading: "Settings" },
  { path: "/settings/staff", heading: "Settings" },
  { path: "/settings/web-channel", heading: "Settings" },
  { path: "/settings/gupshup", heading: "Settings" },
  { path: "/settings/flows", heading: "Settings" },
  { path: "/settings/maytapi", heading: "Settings" },
  { path: "/settings/bigquery", heading: "Settings" },
  { path: "/settings/google_sheets", heading: "Settings" },
  { path: "/settings/google_slides", heading: "Settings" },
  { path: "/settings/google_cloud_storage", heading: "Settings" },
  { path: "/settings/exotel", heading: "Settings" },
  { path: "/design-system", heading: "Design system" },
  { path: "/nowhere", heading: "Page not found" },
];

for (const { path, heading } of pages) {
  test(`${path} has no axe violations`, async ({ page, checkA11y }) => {
    await page.goto(path);
    // The first load of each page waits on the real backend, which is slow while CI is cold.
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible({ timeout: 15_000 });
    if (path === "/contacts" || path === "/settings/staff") await expect(page.getByRole("table")).toBeVisible();
    if (path === "/settings/organization") {
      await expect(page.getByRole("textbox", { name: "Organisation name" })).not.toHaveValue("");
    }
    await checkA11y();
  });
}

test("the new interactive message dialog has no axe violations", async ({ page, checkA11y }) => {
  await page.goto("/interactive-message/add");
  await expect(page.getByRole("dialog", { name: "New interactive message" })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("textbox", { name: /^Name/ })).toBeFocused();
  await checkA11y();
});

test.describe("signed-out pages", () => {
  test.use({ signedInAs: null });

  for (const { path, heading } of [
    { path: "/login", heading: "Log in" },
    { path: "/register", heading: "Create your account" },
    { path: "/forgot-password", heading: "Reset your password" },
    { path: "/trial", heading: "Create your account" },
  ]) {
    test(`${path} has no axe violations`, async ({ page, checkA11y }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await checkA11y();
    });
  }
});
