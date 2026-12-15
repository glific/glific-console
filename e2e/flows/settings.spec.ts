import { expect, test } from "../fixtures";

test.describe("settings", () => {
  test("opens Organisation settings from the account menu and saves a change", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /account and settings/ }).click();
    await page.getByRole("menuitem", { name: "Settings" }).click();
    await expect(page).toHaveURL(/\/settings\/organization$/);
    await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();

    const signature = page.getByRole("textbox", { name: "Webhook signature" });
    await expect(signature).not.toHaveValue("");
    const phrase = `e2e-${Date.now()}`;
    await signature.fill(phrase);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Settings saved")).toBeVisible();

    await page.reload();
    await expect(page.getByRole("textbox", { name: "Webhook signature" })).toHaveValue(phrase);
  });

  test.describe("as staff", () => {
    test.use({ signedInAs: "staff" });

    test("can't open settings", async ({ page }) => {
      await page.goto("/settings/organization");
      await expect(page.getByRole("textbox", { name: "Organisation name" })).toHaveCount(0);
      await expect(page.getByRole("heading", { level: 1, name: "You don't have access to this page" })).toBeVisible();
    });
  });
});
