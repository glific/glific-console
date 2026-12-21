import { screen, within } from "@testing-library/react";
import { HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { currentUserWithRoles, glificApi } from "@/mocks/handlers";
import { organizationSettings } from "@/mocks/settings";
import { expectNoA11yViolations } from "@/test/axe";
import { worker } from "@/test/msw";
import { renderRoute } from "@/test/render";

// The page is a lazy route, and the first test to open it waits for the chunk too (slow with coverage in CI).
const nameField = () => screen.findByRole("textbox", { name: "Organisation name" }, { timeout: 5000 });

function captureUpdate() {
  const calls: { id: string; input: Record<string, unknown> }[] = [];
  worker.use(
    glificApi.mutation("UpdateOrganizationSettings", ({ variables }) => {
      calls.push(variables as (typeof calls)[number]);
      return HttpResponse.json({
        data: {
          updateOrganization: { organization: { id: "1" }, errors: null },
        },
      });
    }),
  );
  return calls;
}

function withSetting(setting: Partial<typeof organizationSettings.setting>) {
  worker.use(
    glificApi.query("OrganizationSettings", () =>
      HttpResponse.json({
        data: {
          organization: {
            organization: {
              ...organizationSettings,
              setting: { ...organizationSettings.setting, ...setting },
            },
          },
        },
      }),
    ),
  );
}

describe("Settings: Organisation", () => {
  it("opens on the Organisation tab with the saved settings, and passes axe", async () => {
    const { router } = renderRoute("/settings");
    await expect.element(await nameField()).toHaveValue("Glific");
    expect(router.state.location.pathname).toBe("/settings/organization");
    expect(screen.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Webhook signature" })).toHaveValue("glific-secret");
    expect(screen.getByRole("textbox", { name: "Organisation phone number" })).toHaveAttribute("readonly");
    expect(await screen.findByRole("textbox", { name: "WhatsApp tier" })).toHaveValue("TIER_10K");
    const languages = screen
      .getByRole("combobox", { name: "Supported languages" })
      .closest<HTMLElement>("[data-slot=combobox-field]");
    expect(within(languages as HTMLElement).getByText("English")).toBeVisible();
    expect(within(languages as HTMLElement).getByText("Hindi")).toBeVisible();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    await expectNoA11yViolations();
  });

  it("lists the other tabs and integrations, which open in the current app until they move", async () => {
    renderRoute("/settings/organization");
    const general = await screen.findByRole("navigation", { name: "Settings" });
    expect(within(general).getByRole("link", { name: "Organisation" })).toHaveAttribute("aria-current", "page");
    expect(within(general).getByRole("link", { name: "Flows" })).toHaveAttribute("href", "/settings/flows");
    expect(within(general).getByRole("link", { name: "Billing" })).toHaveAttribute(
      "href",
      `${location.origin}/settings/billing`,
    );
    expect(await within(general).findByRole("link", { name: "Web channel" })).toHaveAttribute(
      "href",
      "/settings/web-channel",
    );
    const integrations = await screen.findByRole("navigation", {
      name: "Integrations",
    });
    await expect
      .poll(() =>
        within(integrations)
          .queryAllByRole("link")
          .map((link) => link.textContent),
      )
      .toEqual(["BigQuery", "Exotel", "Google Cloud Storage", "Google Sheet", "Google Slides", "Gupshup", "Maytapi"]);
    expect(within(integrations).getByRole("link", { name: "BigQuery" })).toHaveAttribute("href", "/settings/bigquery");
    expect(within(integrations).getByRole("link", { name: "Gupshup" })).toHaveAttribute("href", "/settings/gupshup");
  });

  it("saves the same fields as the current app", async () => {
    const calls = captureUpdate();
    renderRoute("/settings/organization");
    await userEvent.fill(await nameField(), "Protsahan");
    await userEvent.click(
      screen.getByRole("checkbox", {
        name: "Email me when the balance runs low",
      }),
    );
    await userEvent.fill(screen.getByRole("spinbutton", { name: "Low balance at ($)" }), "20");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect.poll(() => calls.length).toBe(1);
    expect(calls[0]).toEqual({
      id: "1",
      input: {
        name: "Protsahan",
        activeLanguageIds: ["1", "2"],
        defaultLanguageId: "1",
        signaturePhrase: "glific-secret",
        setting: {
          sendWarningMail: true,
          lowBalanceThreshold: "20",
          criticalBalanceThreshold: "5",
        },
      },
    });
    expect(await screen.findByText("Settings saved")).toBeVisible();
  });

  it("leaves the thresholds out while warning emails are off, so the stored ones are kept", async () => {
    const calls = captureUpdate();
    renderRoute("/settings/organization");
    await userEvent.fill(await nameField(), "Protsahan");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect.poll(() => calls.length).toBe(1);
    expect(calls[0]?.input.setting).toEqual({ sendWarningMail: false });
  });

  it("saves once on a double click", async () => {
    const calls = captureUpdate();
    renderRoute("/settings/organization");
    await userEvent.fill(await nameField(), "Protsahan");
    await userEvent.dblClick(screen.getByRole("button", { name: "Save" }));
    await expect.poll(() => calls.length).toBe(1);
    // A toast from an earlier test can still be on screen, so wait for this save to finish instead.
    await expect.poll(() => screen.queryByRole("status", { name: "Saving" })).toBeNull();
    expect(calls).toHaveLength(1);
  });

  it("checks required fields and keeps the default language among the supported ones", async () => {
    const calls = captureUpdate();
    renderRoute("/settings/organization");
    await expect.element(await screen.findByRole("button", { name: "Remove Hindi" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Remove English" })).toBeNull();
    await userEvent.click(screen.getByRole("combobox", { name: "Supported languages" }));
    expect(await screen.findByRole("option", { name: "English" })).toHaveAttribute("aria-disabled", "true");
    await userEvent.keyboard("{Escape}");
    await userEvent.fill(await nameField(), "");
    // Submit from the field: leaving it first shows its error and moves the Save button under the pointer.
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByText("Organisation name is required.")).toBeVisible();
    expect(calls).toHaveLength(0);
  });

  it("asks for the thresholds only when warning emails are on", async () => {
    withSetting({
      sendWarningMail: true,
      lowBalanceThreshold: "",
      criticalBalanceThreshold: "-1",
    });
    const calls = captureUpdate();
    renderRoute("/settings/organization");
    await userEvent.fill(await nameField(), "Protsahan");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Low balance threshold is required.")).toBeVisible();
    expect(screen.getByText("Threshold value should not be negative!")).toBeVisible();
    expect(calls).toHaveLength(0);

    await userEvent.click(
      screen.getByRole("checkbox", {
        name: "Email me when the balance runs low",
      }),
    );
    expect(screen.queryByRole("spinbutton", { name: "Low balance at ($)" })).toBeNull();
  });

  it("saves without a stored phone number while the number is read-only", async () => {
    worker.use(
      glificApi.query("OrganizationSettings", () =>
        HttpResponse.json({
          data: {
            organization: {
              organization: { ...organizationSettings, contact: null },
            },
          },
        }),
      ),
    );
    const calls = captureUpdate();
    renderRoute("/settings/organization");
    await userEvent.fill(await nameField(), "Other");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect.poll(() => calls.length).toBe(1);
    expect(calls[0]?.input).not.toHaveProperty("phone");
  });

  it("confirms before changing the number when Glific has allowed it", async () => {
    withSetting({ allowBotNumberUpdate: true });
    const calls = captureUpdate();
    renderRoute("/settings/organization");
    const phone = await screen.findByRole("textbox", {
      name: "Organisation phone number",
    });
    await expect.element(phone).toHaveValue("917834811114");
    await userEvent.fill(phone, "919999999999");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    const dialog = await screen.findByRole("alertdialog", {
      name: "Are you sure you want to update the phone number?",
    });
    expect(within(dialog).getByText(/The new number will be 919999999999\./)).toBeVisible();
    await expectNoA11yViolations(dialog);
    await userEvent.click(within(dialog).getByRole("button", { name: "Update number" }));
    await expect.poll(() => calls.length).toBe(1);
    expect(calls[0]?.input.phone).toBe("919999999999");
  });

  it("shows the backend's error when saving fails", async () => {
    worker.use(
      glificApi.mutation("UpdateOrganizationSettings", () =>
        HttpResponse.json({
          data: {
            updateOrganization: {
              organization: null,
              errors: [{ key: "name", message: "Name is taken" }],
            },
          },
        }),
      ),
    );
    renderRoute("/settings/organization");
    await userEvent.fill(await nameField(), "Other");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Name is taken")).toBeVisible();
  });

  it("shows a generic error, not the transport's, when the request itself fails", async () => {
    worker.use(glificApi.mutation("UpdateOrganizationSettings", () => new HttpResponse(null, { status: 500 })));
    renderRoute("/settings/organization");
    await userEvent.fill(await nameField(), "Other");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Couldn't save the settings. Try again.")).toBeVisible();
  });

  it("asks for the WhatsApp tier only on Gupshup", async () => {
    let asked = false;
    worker.use(
      glificApi.query("Organization", () =>
        HttpResponse.json({
          data: {
            organization: {
              organization: {
                id: "1",
                name: "Glific",
                isTrialOrg: false,
                isSuspended: false,
                bsp: { shortcode: "gupshup_enterprise" },
              },
            },
          },
        }),
      ),
      glificApi.query("QualityRating", () => {
        asked = true;
        return HttpResponse.json({
          data: { qualityRating: { currentLimit: "TIER_10K" } },
        });
      }),
    );
    renderRoute("/settings/organization");
    await nameField();
    expect(screen.queryByRole("textbox", { name: "WhatsApp tier" })).toBeNull();
    expect(asked).toBe(false);
  });

  it("shows an error with a retry when the settings don't load", async () => {
    worker.use(glificApi.query("OrganizationSettings", () => HttpResponse.json({ errors: [{ message: "boom" }] })));
    renderRoute("/settings/organization");
    expect(
      await screen.findByRole("heading", {
        name: "Couldn't load the organisation settings",
      }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
  });

  it("shows an error, not an endless skeleton, when the organisation comes back empty", async () => {
    worker.use(
      glificApi.query("OrganizationSettings", () =>
        HttpResponse.json({ data: { organization: { organization: null } } }),
      ),
    );
    renderRoute("/settings/organization");
    expect(
      await screen.findByRole("heading", {
        name: "Couldn't load the organisation settings",
      }),
    ).toBeVisible();
  });

  it("is open to admins only, as in the current app", async () => {
    for (const roles of [["Manager"], ["Staff"], ["Counsellor"]]) {
      worker.use(currentUserWithRoles(roles));
      const { unmount } = renderRoute("/settings/organization");
      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: /permission|access/i,
        }),
      ).toBeVisible();
      expect(screen.queryByRole("textbox", { name: "Organisation name" })).toBeNull();
      unmount();
    }
    worker.use(currentUserWithRoles(["Admin"]));
    renderRoute("/settings/organization");
    await expect.element(await nameField()).toHaveValue("Glific");
  });
});
