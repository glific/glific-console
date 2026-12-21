import { screen, waitFor, within } from "@testing-library/react";
import { HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { gupshupCredential, gupshupData } from "@/mocks/gupshup";
import { currentUserWithRoles, glificApi } from "@/mocks/handlers";
import { expectNoA11yViolations } from "@/test/axe";
import { worker } from "@/test/msw";
import { renderRoute } from "@/test/render";

type Input = { isActive: boolean; keys: string; secrets: string; shortcode: string };

const notSetYet = {
  ...gupshupCredential,
  secrets: JSON.stringify({ app_name: "ProtsahanBot", api_key: "NA", app_id: "NA" }),
};

function withCredential(credential: typeof gupshupCredential | null) {
  worker.use(glificApi.query("Gupshup", () => HttpResponse.json(gupshupData(credential))));
}

function captureSaves() {
  const saves: { op: "create" | "update"; input: Input }[] = [];
  worker.use(
    glificApi.mutation("UpdateGupshupCredential", ({ variables }) => {
      const { id, input } = variables as { id: string; input: Input };
      saves.push({ op: "update", input });
      return HttpResponse.json({ data: { updateCredential: { credential: { id }, errors: null } } });
    }),
    glificApi.mutation("CreateGupshupCredential", ({ variables }) => {
      saves.push({ op: "create", input: (variables as { input: Input }).input });
      return HttpResponse.json({ data: { createCredential: { credential: { id: "2" }, errors: null } } });
    }),
  );
  return saves;
}

const appName = () => screen.findByRole("textbox", { name: "App name" });

async function fillAll() {
  await userEvent.fill(await appName(), "ProtsahanBot");
  await userEvent.fill(screen.getByLabelText("API key"), "sk_new");
  await userEvent.fill(screen.getByRole("textbox", { name: "App ID" }), "app-123");
}

describe("Settings: Gupshup", () => {
  it("shows connected credentials locked, and passes axe", async () => {
    renderRoute("/settings/gupshup");
    await expect.element(await appName()).toHaveValue("ProtsahanBot");
    expect(screen.getByRole("heading", { level: 2, name: "Gupshup" })).toBeVisible();
    expect(screen.getByText("Connected")).toBeVisible();
    expect(screen.getByText("Active")).toBeVisible();
    expect(await appName()).toHaveAttribute("readonly");
    expect(screen.getByLabelText("API key")).toHaveValue("sk_0123456789abcdef");
    expect(screen.getByLabelText("API key")).toHaveAccessibleDescription(/contact Glific support/);
    expect(screen.queryByRole("textbox", { name: "App ID" })).toBeNull();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeVisible();
    expect(await screen.findByRole("link", { name: "Gupshup" })).toHaveAttribute("aria-current", "page");
    await expectNoA11yViolations();
  });

  it("asks for all three, confirms them, then saves over what is stored", async () => {
    withCredential(notSetYet);
    const saves = captureSaves();
    renderRoute("/settings/gupshup");
    await expect.element(await appName()).toHaveValue("ProtsahanBot");
    expect(screen.getByText("Not connected")).toBeVisible();
    expect(screen.getByLabelText("API key")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();

    await userEvent.fill(await appName(), "");
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByText("App name is required.")).toBeVisible();
    expect(await screen.findByText("API key is required.")).toBeVisible();
    expect(await screen.findByText("App ID is required.")).toBeVisible();

    await fillAll();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Confirm your credentials" });
    expect(within(dialog).getByText("app-123")).toBeVisible();
    expect(within(dialog).getByText("sk_new")).toBeVisible();
    await expectNoA11yViolations(dialog);
    await userEvent.click(within(dialog).getByRole("button", { name: "Submit" }));

    await expect.poll(() => saves.length).toBe(1);
    expect(await screen.findByText("Gupshup connected")).toBeVisible();
    expect(saves[0]?.op).toBe("update");
    expect(saves[0]?.input.isActive).toBe(true);
    expect(saves[0]?.input.shortcode).toBe("gupshup");
    expect(JSON.parse(saves[0]?.input.keys ?? "{}").worker).toBe("Glific.Providers.Gupshup.Worker");
    expect(JSON.parse(saves[0]?.input.secrets ?? "{}")).toEqual({
      app_name: "ProtsahanBot",
      api_key: "sk_new",
      app_id: "app-123",
    });
  });

  it("goes back without saving when the confirmation is cancelled", async () => {
    withCredential(notSetYet);
    const saves = captureSaves();
    renderRoute("/settings/gupshup");
    await fillAll();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Confirm your credentials" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(saves).toHaveLength(0);
    expect(screen.getByRole("textbox", { name: "App ID" })).toHaveValue("app-123");
  });

  it("creates the credential when there is none yet", async () => {
    withCredential(null);
    const saves = captureSaves();
    renderRoute("/settings/gupshup");
    await expect.element(await appName()).toHaveValue("");
    await fillAll();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Submit" }));
    await expect.poll(() => saves.length).toBe(1);
    expect(saves[0]?.op).toBe("create");
    expect(JSON.parse(saves[0]?.input.keys ?? "{}")).toEqual({
      worker: "Glific.Providers.Gupshup.Worker",
      handler: "Glific.Providers.Gupshup.Message",
      bsp_limit: 40,
    });
  });

  it("shows Gupshup's reason when it refuses the credentials", async () => {
    withCredential(notSetYet);
    worker.use(
      glificApi.mutation("UpdateGupshupCredential", () =>
        HttpResponse.json({
          data: { updateCredential: null },
          errors: [{ message: "App Name and/or App ID invalid" }],
        }),
      ),
    );
    renderRoute("/settings/gupshup");
    await fillAll();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Submit" }));
    expect(await screen.findByText("App Name and/or App ID invalid")).toBeVisible();
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("shows an error with a retry when the settings don't load", async () => {
    worker.use(glificApi.query("Gupshup", () => HttpResponse.json({ errors: [{ message: "boom" }] })));
    renderRoute("/settings/gupshup");
    expect(await screen.findByRole("heading", { name: "Couldn't load the Gupshup settings" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
  });

  it("is for admins only", async () => {
    worker.use(currentUserWithRoles(["Manager"]));
    renderRoute("/settings/gupshup");
    expect(await screen.findByRole("heading", { name: "You don't have access to this page" })).toBeVisible();
  });
});
