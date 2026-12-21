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

  test("lists staff and opens a member to edit", async ({ page }) => {
    await page.goto("/settings/staff");
    await expect(page.getByRole("heading", { level: 2, name: "Staff" })).toBeVisible();
    const member = page.getByRole("row").filter({ hasText: "919820112345" });
    await expect(member.getByText("Staff", { exact: true })).toBeVisible();
    await member.getByRole("button", { name: /^Actions for / }).click();
    await page.getByRole("menuitem", { name: "Change role" }).click();
    const dialog = page.getByRole("dialog", { name: "Change role" });
    await expect(dialog.getByRole("textbox", { name: "Name" })).not.toHaveValue("");
    await expect(dialog.getByRole("button", { name: "Save" })).toBeDisabled();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toHaveCount(0);
  });

  test("changes a staff member's role and changes it back", async ({ page }) => {
    await page.goto("/settings/staff");
    // A seeded member no test signs in as, so changing their role can't break another test.
    const member = page.getByRole("row").filter({ hasText: "919988776655" });
    const changeRole = async (role: string) => {
      await member.getByRole("button", { name: /^Actions for / }).click();
      await page.getByRole("menuitem", { name: "Change role" }).click();
      const dialog = page.getByRole("dialog", { name: "Change role" });
      await dialog.getByRole("combobox", { name: "Role" }).click();
      await page.getByRole("option", { name: role, exact: true }).click();
      await dialog.getByRole("button", { name: "Save" }).click();
      await expect(page.getByText("Staff member saved")).toBeVisible();
      await expect(dialog).toBeHidden();
      await expect(member.getByText(role, { exact: true })).toBeVisible();
    };
    // Back to whatever it was, so the test works on any state of the seeds and leaves them as it found them.
    const roleCell = member.getByRole("cell").nth(3);
    await expect(roleCell).not.toBeEmpty();
    const original = ((await roleCell.textContent()) ?? "").trim();
    await changeRole(original === "Staff" ? "Manager" : "Staff");
    await changeRole(original);
  });

  test("opens Web channel and turns it on to see its settings", async ({ page }) => {
    await page.goto("/settings/web-channel");
    await expect(page.getByRole("heading", { level: 2, name: "Web channel" })).toBeVisible();
    const toggle = page.getByRole("switch", { name: "Chat on your website" });
    if (!(await toggle.isChecked())) await toggle.click();
    await expect(page.getByRole("textbox", { name: "Display name" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Brand colour" })).toBeVisible();
    // Leaves the seeded channel as it was.
    await page.getByRole("button", { name: "Cancel" }).click();
  });

  test("opens Gupshup, connected and locked", async ({ page }) => {
    await page.goto("/settings/organization");
    await page.getByRole("link", { name: "Gupshup" }).click();
    await expect(page).toHaveURL(/\/settings\/gupshup$/);
    await expect(page.getByRole("heading", { level: 2, name: "Gupshup" })).toBeVisible();
    // The dev seeds set all three credentials, so Gupshup is connected and the fields can't change.
    await expect(page.getByText("Connected", { exact: true })).toBeVisible();
    await expect(page.getByText("Active", { exact: true })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "App name" })).not.toHaveValue("");
    await expect(page.getByRole("textbox", { name: "App name" })).toHaveAttribute("readonly", "");
    await expect(page.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  test("opens Flows with the saved settings and checks them as the current app does", async ({ page }) => {
    await page.goto("/settings/organization");
    await page.getByRole("navigation", { name: "Settings" }).getByRole("link", { name: "Flows" }).click();
    await expect(page).toHaveURL(/\/settings\/flows$/);
    await expect(page.getByRole("heading", { level: 2, name: "Flows" })).toBeVisible();
    // The dev seeds turn the default flow on for weekdays, 9 to 8, without picking a flow.
    await expect(page.getByRole("checkbox", { name: "Default flow" })).toBeChecked();
    await expect(page.getByLabel("Start")).toHaveValue("09:00");
    await expect(page.getByLabel("Stop")).toHaveValue("20:00");
    await expect(page.getByRole("checkbox", { name: "Optin flow" })).toBeChecked();
    // A default flow that is on with no flow picked can't be saved, as in the current app.
    await page.getByRole("checkbox", { name: "New contact flow" }).click();
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Please select default flow.")).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
  });

  test("opens Maytapi with its fields", async ({ page }) => {
    await page.goto("/settings/maytapi");
    await expect(page.getByRole("heading", { level: 2, name: "Maytapi" })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "Active" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Product ID" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Token" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  test("opens BigQuery without showing the saved key", async ({ page }) => {
    await page.goto("/settings/bigquery");
    await expect(page.getByRole("heading", { level: 2, name: "BigQuery" })).toBeVisible();
    const key = page.getByRole("textbox", { name: "Service account key (JSON)" });
    await expect(key).toHaveValue("");
    await key.fill("not json");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText(/this isn't valid JSON/)).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
  });

  for (const [path, name] of [
    ["/settings/google_sheets", "Google sheet"],
    ["/settings/google_slides", "Google Slides"],
    ["/settings/google_cloud_storage", "Google Cloud Storage"],
  ] as const) {
    test(`opens ${name} with an empty key field`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
      await expect(page.getByRole("textbox", { name: "Service account key (JSON)" })).toHaveValue("");
      await expect(page.getByRole("button", { name: "Save" })).toBeDisabled();
    });
  }

  test("opens Exotel with the fields the backend keeps", async ({ page }) => {
    await page.goto("/settings/exotel");
    await expect(page.getByRole("heading", { level: 2, name: "Exotel" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Exotel number" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Flow to start" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Call direction" })).toHaveValue("incoming");
  });

  test.describe("as staff", () => {
    test.use({ signedInAs: "staff" });

    test("can't open settings", async ({ page }) => {
      await page.goto("/settings/organization");
      await expect(page.getByRole("textbox", { name: "Organisation name" })).toHaveCount(0);
      await expect(page.getByRole("heading", { level: 1, name: "You don't have access to this page" })).toBeVisible();
    });

    test("can't open staff", async ({ page }) => {
      await page.goto("/settings/staff");
      await expect(page.getByRole("heading", { level: 1, name: "You don't have access to this page" })).toBeVisible();
    });
  });
});
