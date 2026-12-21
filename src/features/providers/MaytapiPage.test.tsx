import { screen, within } from "@testing-library/react";
import { HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { currentUserWithRoles, glificApi } from "@/mocks/handlers";
import { type ProviderCredential, providerData } from "@/mocks/providers";
import { expectNoA11yViolations } from "@/test/axe";
import { worker } from "@/test/msw";
import { renderRoute } from "@/test/render";

type Input = { isActive: boolean; keys: string; secrets: string; shortcode: string };

function captureSaves() {
  const saves: { op: "create" | "update"; input: Input }[] = [];
  worker.use(
    glificApi.mutation("UpdateIntegrationCredential", ({ variables }) => {
      const { id, input } = variables as { id: string; input: Input };
      saves.push({ op: "update", input });
      return HttpResponse.json({ data: { updateCredential: { credential: { id }, errors: null } } });
    }),
    glificApi.mutation("CreateIntegrationCredential", ({ variables }) => {
      saves.push({ op: "create", input: (variables as { input: Input }).input });
      return HttpResponse.json({ data: { createCredential: { credential: { id: "12" }, errors: null } } });
    }),
  );
  return saves;
}

const withCredential = (credential: ProviderCredential) =>
  worker.use(glificApi.query("IntegrationSettings", () => HttpResponse.json(providerData(credential))));

const productId = () => screen.findByRole("textbox", { name: "Product ID" });

describe("Settings: Maytapi", () => {
  it("shows its fields in order with the Active box, and passes axe", async () => {
    renderRoute("/settings/maytapi");
    await expect.element(await productId()).toHaveValue("");
    expect(screen.getByRole("heading", { level: 2, name: "Maytapi" })).toBeVisible();
    expect(screen.getByRole("checkbox", { name: "Active" })).not.toBeChecked();
    expect(screen.getAllByRole("textbox").map((box) => box.getAttribute("name"))).toEqual([
      "values.product_id",
      "values.token",
    ]);
    expect(await screen.findByRole("link", { name: "Maytapi" })).toHaveAttribute("aria-current", "page");
    await expectNoA11yViolations();
  });

  it("needs every field while active, and asks before creating the credential", async () => {
    const saves = captureSaves();
    renderRoute("/settings/maytapi");
    await userEvent.click(await screen.findByRole("checkbox", { name: "Active" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Product ID is required.")).toBeVisible();
    expect(await screen.findByText("Token is required.")).toBeVisible();

    await userEvent.fill(await productId(), "prod-1");
    await userEvent.fill(screen.getByRole("textbox", { name: "Token" }), "tok-1");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    const dialog = await screen.findByRole("alertdialog", {
      name: "Are you sure you want to change these credentials?",
    });
    await expectNoA11yViolations(dialog);
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await expect.poll(() => saves.length).toBe(1);
    expect(saves[0]).toEqual({
      op: "create",
      input: {
        shortcode: "maytapi",
        isActive: true,
        keys: "{}",
        secrets: JSON.stringify({ product_id: "prod-1", token: "tok-1" }),
      },
    });
    expect(await screen.findByText("Maytapi saved")).toBeVisible();
  });

  it("needs only the required field while inactive, and updates a saved credential", async () => {
    withCredential({ id: "9", isActive: false, keys: "{}", secrets: JSON.stringify({ token: "old" }) });
    const saves = captureSaves();
    renderRoute("/settings/maytapi");
    const token = await screen.findByRole("textbox", { name: "Token" });
    await expect.element(token).toHaveValue("old");
    await userEvent.fill(token, "");
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByText("Token is required.")).toBeVisible();
    expect(screen.queryByText("Product ID is required.")).toBeNull();
    await userEvent.fill(token, "new");
    await userEvent.keyboard("{Enter}");
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Save" }));
    await expect.poll(() => saves.length).toBe(1);
    expect(saves[0]?.op).toBe("update");
    expect(saves[0]?.input.secrets).toBe(JSON.stringify({ token: "new" }));
  });

  it("shows Maytapi's reason when it refuses the change", async () => {
    worker.use(
      glificApi.mutation("CreateIntegrationCredential", () =>
        HttpResponse.json({ data: { createCredential: null }, errors: [{ message: "Failed to sync WhatsApp data" }] }),
      ),
    );
    renderRoute("/settings/maytapi");
    await userEvent.fill(await screen.findByRole("textbox", { name: "Token" }), "tok");
    await userEvent.keyboard("{Enter}");
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Failed to sync WhatsApp data")).toBeVisible();
  });

  it("shows an error with a retry when the settings don't load", async () => {
    worker.use(glificApi.query("IntegrationSettings", () => HttpResponse.json({ errors: [{ message: "boom" }] })));
    renderRoute("/settings/maytapi");
    expect(await screen.findByRole("heading", { name: "Couldn't load the settings" })).toBeVisible();
  });

  it("is for admins only", async () => {
    worker.use(currentUserWithRoles(["Manager"]));
    renderRoute("/settings/maytapi");
    expect(await screen.findByRole("heading", { name: "You don't have access to this page" })).toBeVisible();
  });
});
