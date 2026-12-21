import { screen, within } from "@testing-library/react";
import { HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import type { OrganizationInput } from "@/graphql/generated/graphql";
import { currentUserWithRoles, glificApi } from "@/mocks/handlers";
import { organizationFlowsData, organizationFlowsSettings } from "@/mocks/organization-flows";
import { expectNoA11yViolations } from "@/test/axe";
import { worker } from "@/test/msw";
import { renderRoute } from "@/test/render";

function captureSaves() {
  const saves: OrganizationInput[] = [];
  worker.use(
    glificApi.mutation("UpdateOrganizationFlows", ({ variables }) => {
      saves.push((variables as { input: OrganizationInput }).input);
      return HttpResponse.json({ data: { updateOrganization: { organization: { id: "1" }, errors: null } } });
    }),
  );
  return saves;
}

const checkbox = (name: string) => screen.findByRole("checkbox", { name });
const save = () => userEvent.click(screen.getByRole("button", { name: "Save" }));

describe("Settings: Flows", () => {
  it("opens with the saved flows, keeps switched-off parts disabled, and passes axe", async () => {
    renderRoute("/settings/flows");
    expect(await checkbox("Default flow")).not.toBeChecked();
    expect(screen.getByRole("heading", { level: 2, name: "Flows" })).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Select flow (Default flow)" })).toBeDisabled();
    expect(screen.getByRole("combobox", { name: "Select flow (Default flow)" })).toHaveTextContent("Women Survey");
    expect(screen.getByText("Sunday")).toBeVisible();
    expect(screen.getByRole("checkbox", { name: "All day" })).toBeChecked();
    expect(screen.getByLabelText("Start")).toBeDisabled();
    expect(screen.getByLabelText("Start")).toHaveValue("00:00");
    expect(screen.getByRole("checkbox", { name: "Optin flow" })).toBeChecked();
    expect(screen.getByRole("combobox", { name: "Select flow (Optin flow)" })).toHaveTextContent(
      "Copy of Consent_Optin flow",
    );
    expect(screen.getByRole("combobox", { name: "Select flow (New contact flow)" })).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "Regular expression" })).toBeDisabled();
    expect(
      within(screen.getByRole("navigation", { name: "Settings" })).getByRole("link", { name: "Flows" }),
    ).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    await expectNoA11yViolations();
  });

  it("turns the default flow on for set hours and saves what the current app saves", async () => {
    const saves = captureSaves();
    renderRoute("/settings/flows");
    await userEvent.click(await checkbox("Default flow"));
    await userEvent.click(screen.getByRole("checkbox", { name: "All day" }));
    expect(screen.getByLabelText("Start")).toBeEnabled();
    await userEvent.fill(screen.getByLabelText("Start"), "09:30");
    await userEvent.fill(screen.getByLabelText("Stop"), "00:00");
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByText("End time cannot be 12 AM.")).toBeVisible();
    await userEvent.fill(screen.getByLabelText("Stop"), "18:00");
    await userEvent.click(screen.getByRole("combobox", { name: "Select flow (other days and times)" }));
    await userEvent.click(await screen.findByRole("option", { name: "Registration" }));
    await save();
    expect(await screen.findByText("Flows saved")).toBeVisible();
    expect(saves[0]?.outOfOffice).toMatchObject({
      enabled: true,
      defaultFlowId: "1",
      flowId: "2",
      startTime: "09:30:00",
      endTime: "18:00:00",
    });
    expect(saves[0]?.optinFlowId).toBe("3");
  });

  it("asks for the flow and expression once the regular expression flow is on", async () => {
    const saves = captureSaves();
    renderRoute("/settings/flows");
    await userEvent.click(await checkbox("Regular expression flow"));
    await save();
    expect(await screen.findByText("Regular expression flow is required.")).toBeVisible();
    expect(await screen.findByText("Regular expression is required.")).toBeVisible();
    expect(saves).toHaveLength(0);
  });

  it("asks for days while the default flow is on", async () => {
    worker.use(
      glificApi.query("OrganizationFlows", () =>
        HttpResponse.json(
          organizationFlowsData({
            ...organizationFlowsSettings,
            outOfOffice: {
              ...organizationFlowsSettings.outOfOffice,
              enabled: true,
              enabledDays: organizationFlowsSettings.outOfOffice.enabledDays.map((day) => ({ ...day, enabled: false })),
            },
          }),
        ),
      ),
    );
    renderRoute("/settings/flows");
    expect(await checkbox("Default flow")).toBeChecked();
    expect(screen.queryByRole("combobox", { name: "Select flow (other days and times)" })).toBeNull();
    await userEvent.click(screen.getByRole("checkbox", { name: "Optin flow" }));
    await save();
    expect(await screen.findByText("Please select days.")).toBeVisible();
  });

  it("clears a flow that is switched off", async () => {
    const saves = captureSaves();
    renderRoute("/settings/flows");
    await userEvent.click(await checkbox("Optin flow"));
    await save();
    await expect.poll(() => saves.length).toBe(1);
    expect(saves[0]?.optinFlowId).toBeNull();
  });

  it("shows an error with a retry when the settings don't load", async () => {
    worker.use(glificApi.query("OrganizationFlows", () => HttpResponse.json({ errors: [{ message: "boom" }] })));
    renderRoute("/settings/flows");
    expect(await screen.findByRole("heading", { name: "Couldn't load the flow settings" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
  });

  it("is for admins only", async () => {
    worker.use(currentUserWithRoles(["Manager"]));
    renderRoute("/settings/flows");
    expect(await screen.findByRole("heading", { name: "You don't have access to this page" })).toBeVisible();
  });
});
