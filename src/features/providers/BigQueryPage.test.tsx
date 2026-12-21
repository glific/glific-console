import { screen, waitFor } from "@testing-library/react";
import { HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { currentUserWithRoles, glificApi } from "@/mocks/handlers";
import { bigQueryCredential, bigQueryData } from "@/mocks/providers";
import { expectNoA11yViolations } from "@/test/axe";
import { worker } from "@/test/msw";
import { renderRoute } from "@/test/render";

type Input = { isActive: boolean; keys: string; secrets: string; shortcode: string };

function captureSaves() {
  const saves: Input[] = [];
  worker.use(
    glificApi.mutation("UpdateIntegrationCredential", ({ variables }) => {
      const { id, input } = variables as { id: string; input: Input };
      saves.push(input);
      return HttpResponse.json({ data: { updateCredential: { credential: { id }, errors: null } } });
    }),
  );
  return saves;
}

const keyField = () => screen.findByRole("textbox", { name: "Service account key (JSON)" });

describe("Settings: BigQuery", () => {
  it("shows it connected, with the key field empty and the fixed url hidden, and passes axe", async () => {
    renderRoute("/settings/bigquery");
    await expect.element(await keyField()).toHaveValue("");
    expect(screen.getByRole("heading", { level: 2, name: "BigQuery" })).toBeVisible();
    expect(screen.getByText("Connected")).toBeVisible();
    expect(screen.getByRole("checkbox", { name: "Active" })).toBeChecked();
    expect(await keyField()).toHaveAccessibleDescription(/A key is saved/);
    expect(screen.queryByRole("textbox", { name: "BigQuery Url" })).toBeNull();
    expect(await screen.findByRole("link", { name: "BigQuery" })).toHaveAttribute("aria-current", "page");
    await expectNoA11yViolations();
  });

  it("keeps the saved key when only Active changes", async () => {
    const saves = captureSaves();
    renderRoute("/settings/bigquery");
    await keyField();
    await userEvent.click(screen.getByRole("checkbox", { name: "Active" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect.poll(() => saves.length).toBe(1);
    expect(saves[0]?.isActive).toBe(false);
    expect(saves[0]?.keys).toBe(bigQueryCredential.keys);
    expect(saves[0]?.secrets).toBe(bigQueryCredential.secrets);
    expect(await screen.findByText("BigQuery saved")).toBeVisible();
  });

  it("checks a new key is JSON before saving it", async () => {
    const saves = captureSaves();
    renderRoute("/settings/bigquery");
    await userEvent.fill(await keyField(), "not json");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText(/this isn't valid JSON/)).toBeVisible();
    const key = '{"type":"service_account","project_id":"new"}';
    await userEvent.fill(await keyField(), key);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect.poll(() => saves.length).toBe(1);
    expect(JSON.parse(saves[0]?.secrets ?? "{}")).toEqual({ service_account: key });
  });

  it("asks for a key while there is none", async () => {
    worker.use(glificApi.query("IntegrationSettings", () => HttpResponse.json(bigQueryData(null))));
    renderRoute("/settings/bigquery");
    await userEvent.click(await screen.findByRole("checkbox", { name: "Active" }));
    expect(screen.queryByText("Connected")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Service account key (JSON) is required.")).toBeVisible();
  });

  it("shows BigQuery's reason when it refuses the key", async () => {
    worker.use(
      glificApi.mutation("UpdateIntegrationCredential", () =>
        HttpResponse.json({ data: { updateCredential: null }, errors: [{ message: "Invalid BigQuery credentials" }] }),
      ),
    );
    renderRoute("/settings/bigquery");
    await userEvent.fill(await keyField(), "{}");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Invalid BigQuery credentials")).toBeVisible();
    await waitFor(() => expect(screen.getByRole("button", { name: "Save" })).toBeEnabled());
  });

  it("is for admins only", async () => {
    worker.use(currentUserWithRoles(["Manager"]));
    renderRoute("/settings/bigquery");
    expect(await screen.findByRole("heading", { name: "You don't have access to this page" })).toBeVisible();
  });
});
