import { expect, test } from "../fixtures";

test.describe("AI assistants", () => {
  test("opens the list and starts a new assistant without saving it", async ({ page }) => {
    await page.goto("/assistants");
    await expect(page.getByRole("heading", { level: 1, name: "AI assistants" })).toBeVisible();

    await page.getByRole("link", { name: "New AI assistant" }).first().click();
    await expect(page).toHaveURL(/\/assistants\/add$/);
    await expect(page.getByText("New assistant", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Write instructions" }).click();
    const dialog = page.getByRole("dialog", { name: "Edit instructions" });
    await expect(dialog.getByRole("combobox", { name: "Model" })).toBeVisible();
    await dialog.getByRole("textbox", { name: "Instructions" }).fill("Answer from the handbook.");
    await dialog.getByRole("button", { name: "Done" }).click();
    await expect(page.getByText("Unsaved changes", { exact: true })).toBeVisible();

    await page.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "AI assistants" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Leave" }).click();
    await expect(page).toHaveURL(/\/assistants$/);
  });

  test.describe("as staff", () => {
    test.use({ signedInAs: "staff" });

    test("is closed", async ({ page }) => {
      await page.goto("/assistants");
      await expect(page.getByRole("heading", { level: 1, name: "You don't have access to this page" })).toBeVisible();
    });
  });
});
