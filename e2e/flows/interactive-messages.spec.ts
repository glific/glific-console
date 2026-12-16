import { expect, test } from "../fixtures";

test.describe("interactive messages", () => {
  test("creates reply buttons, opens the message, and deletes it", async ({ page }) => {
    const title = `E2E consent ${Date.now()}`;
    await page.goto("/library");
    await expect(page).toHaveURL(/\/interactive-message$/);
    await expect(page.getByRole("heading", { level: 1, name: "Interactive messages" })).toBeVisible();

    await page.getByRole("link", { name: "New interactive message" }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: "New interactive message" })).toBeVisible();
    await page.getByRole("textbox", { name: /^Title/ }).fill(title);
    await page.getByRole("textbox", { name: /^Message/ }).fill("Can we send you reminders?");
    await page.getByRole("textbox", { name: /^Button 1/ }).fill("Yes");
    await page.getByRole("button", { name: "Add a button" }).click();
    await page.getByRole("textbox", { name: /^Button 2/ }).fill("No");
    await expect(page.getByRole("figure").getByText("Can we send you reminders?")).toBeVisible();
    await page.getByRole("button", { name: "Save" }).click();

    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page).toHaveURL(/\/interactive-message\/\d+$/);
    await expect(page.getByText("Reply buttons")).toBeVisible();

    await page.getByRole("button", { name: "Delete" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
    await expect(page).toHaveURL(/\/interactive-message$/);
    await page.getByRole("searchbox").fill(title);
    await expect(page.getByRole("heading", { name: "No results found" })).toBeVisible();
  });

  test.describe("as staff", () => {
    test.use({ signedInAs: "staff" });

    test("can't open them", async ({ page }) => {
      await page.goto("/interactive-message");
      await expect(page.getByRole("heading", { level: 1, name: "You don't have access to this page" })).toBeVisible();
    });
  });
});
