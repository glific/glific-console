import { screen, within } from "@testing-library/react";
import { HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { glificApi } from "@/mocks/handlers";
import { providerCredentials } from "@/mocks/settings";
import { expectNoA11yViolations } from "@/test/axe";
import { worker } from "@/test/msw";
import { renderRoute } from "@/test/render";

type Saved = { kind: "create" | "update"; id?: string; input: Record<string, unknown> };

function captureSaves() {
  const calls: Saved[] = [];
  worker.use(
    glificApi.mutation("CreateCredential", ({ variables }) => {
      calls.push({ kind: "create", input: variables.input as Record<string, unknown> });
      return HttpResponse.json({ data: { createCredential: { credential: { id: "10" }, errors: null } } });
    }),
    glificApi.mutation("UpdateCredential", ({ variables }) => {
      calls.push({ kind: "update", id: String(variables.id), input: variables.input as Record<string, unknown> });
      return HttpResponse.json({ data: { updateCredential: { credential: { id: "1" }, errors: null } } });
    }),
  );
  return calls;
}

const parsed = (call: Saved | undefined) => ({
  ...call?.input,
  keys: JSON.parse(String(call?.input.keys)),
  secrets: JSON.parse(String(call?.input.secrets)),
});

// The page is a lazy route; the first test waits for its chunk too.
const heading = (name: string) => screen.findByRole("heading", { level: 2, name }, { timeout: 5000 });

describe("Settings: integrations", () => {
  it("shows Google Cloud Storage as connected with its saved values, and passes axe", async () => {
    renderRoute("/settings/google_cloud_storage");
    await heading("Google Cloud Storage");
    expect(screen.getByText("Connected")).toBeVisible();
    expect(screen.getByRole("checkbox", { name: "Active" })).toBeChecked();
    expect(screen.getAllByRole("textbox").map((field) => (field as HTMLInputElement).labels?.[0]?.textContent)).toEqual(
      ["Service account key (JSON)", "Bucket name"],
    );
    expect(screen.getByRole("textbox", { name: "Bucket name" })).toHaveValue("glific-media");
    expect(screen.getByRole("textbox", { name: "Service account key (JSON)" })).toHaveValue(
      '{"type": "service_account"}',
    );
    await expectNoA11yViolations();
  });

  it("updates the saved credential with every value", async () => {
    const calls = captureSaves();
    renderRoute("/settings/google_cloud_storage");
    await heading("Google Cloud Storage");
    await userEvent.fill(screen.getByRole("textbox", { name: "Bucket name" }), "new-bucket");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect.poll(() => calls.length).toBe(1);
    expect(calls[0]?.kind).toBe("update");
    expect(calls[0]?.id).toBe("3");
    expect(parsed(calls[0])).toEqual({
      shortcode: "google_cloud_storage",
      isActive: true,
      keys: {},
      secrets: { bucket: "new-bucket", service_account: '{"type": "service_account"}' },
    });
    expect(await screen.findByText("Settings saved")).toBeVisible();
  });

  it("creates the credential for a provider without one, requiring its fields once active", async () => {
    const calls = captureSaves();
    renderRoute("/settings/google_sheets");
    await heading("Google Sheet");
    expect(screen.queryByText("Connected")).toBeNull();
    await userEvent.click(screen.getByRole("checkbox", { name: "Active" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Service account key (JSON) is required.")).toBeVisible();
    expect(calls).toHaveLength(0);

    await userEvent.fill(screen.getByRole("textbox", { name: "Service account key (JSON)" }), '{"a": 1}');
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect.poll(() => calls.length).toBe(1);
    expect(calls[0]?.kind).toBe("create");
    expect(parsed(calls[0])).toEqual({
      shortcode: "google_sheets",
      isActive: true,
      keys: {},
      secrets: { service_account: '{"a": 1}' },
    });
  });

  it("shows BigQuery's key alone, and keeps its view-only URL when saving", async () => {
    worker.use(
      glificApi.query("ProviderCredential", () =>
        HttpResponse.json({
          data: {
            credential: {
              credential: {
                id: "2",
                isActive: true,
                keys: JSON.stringify({ url: "https://bq.test" }),
                secrets: JSON.stringify({ service_account: "{}" }),
              },
            },
          },
        }),
      ),
    );
    const calls = captureSaves();
    renderRoute("/settings/bigquery");
    await heading("BigQuery");
    expect(screen.queryByRole("textbox", { name: "BigQuery Url" })).toBeNull();
    const fields = screen.getAllByRole("textbox").map((field) => field.getAttribute("id"));
    expect(fields).toHaveLength(1);
    await userEvent.fill(screen.getByRole("textbox", { name: "Service account key (JSON)" }), '{"b": 2}');
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect.poll(() => calls.length).toBe(1);
    expect(parsed(calls[0]).keys).toEqual({ url: "https://bq.test" });
  });

  it("asks Gupshup to confirm, shows no Active box, and keeps the fields it doesn't show", async () => {
    const calls = captureSaves();
    renderRoute("/settings/gupshup");
    await heading("Gupshup");
    expect(screen.queryByRole("checkbox", { name: "Active" })).toBeNull();
    expect(screen.queryByRole("textbox", { name: "API End Point" })).toBeNull();
    const fieldNames = screen.getAllByRole("textbox").map((input) => input.getAttribute("placeholder"));
    expect(fieldNames).toEqual(["Enter App Name here", "Enter App ID here"]);
    expect(screen.getByLabelText("API Key")).toHaveValue("gupshup-key");
    expect(screen.getByRole("textbox", { name: "App ID" })).toHaveValue("");

    await userEvent.fill(screen.getByRole("textbox", { name: "App ID" }), "app-123");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Confirm your credentials" });
    expect(dialog).toMatchTextContent(/App ID\s*app-123/);
    await expectNoA11yViolations(dialog);
    await userEvent.click(within(dialog).getByRole("button", { name: "Continue" }));
    await expect.poll(() => calls.length).toBe(1);
    expect(parsed(calls[0])).toEqual({
      shortcode: "gupshup",
      isActive: true,
      keys: { url: "https://api.gupshup.io/sm/api/v1", bsp_limit: 40 },
      secrets: { app_name: "GlificApp", api_key: "gupshup-key", app_id: "app-123" },
    });
  });

  it("locks Gupshup once all its credentials are set", async () => {
    const gupshup = providerCredentials.gupshup;
    worker.use(
      glificApi.query("ProviderCredential", () =>
        HttpResponse.json({
          data: {
            credential: {
              credential: {
                ...gupshup,
                keys: JSON.stringify(gupshup?.keys),
                secrets: JSON.stringify({ ...gupshup?.secrets, app_id: "app-123" }),
              },
            },
          },
        }),
      ),
    );
    renderRoute("/settings/gupshup");
    await heading("Gupshup");
    expect(screen.getByRole("button", { name: "Credentials locked" })).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "App ID" })).toHaveAttribute("readonly");
  });

  it("warns before changing the Maytapi credentials, and saves on Continue", async () => {
    const calls = captureSaves();
    renderRoute("/settings/maytapi");
    await heading("Maytapi");
    await userEvent.fill(screen.getByRole("textbox", { name: "Product Id" }), "product");
    await userEvent.fill(screen.getByLabelText("Token"), "token");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    const title = "Are you sure you want to change these credentials?";
    await userEvent.click(
      within(await screen.findByRole("alertdialog", { name: title })).getByRole("button", { name: "Cancel" }),
    );
    expect(calls).toHaveLength(0);

    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await userEvent.click(
      within(await screen.findByRole("alertdialog", { name: title })).getByRole("button", { name: "Continue" }),
    );
    await expect.poll(() => calls.length).toBe(1);
    expect(parsed(calls[0]).secrets).toEqual({ product_id: "product", token: "token" });
  });

  it("handles any field name and keeps untouched values in their type", async () => {
    worker.use(
      glificApi.query("ProviderSettings", () =>
        HttpResponse.json({
          data: {
            providers: [
              {
                id: "9",
                name: "Custom",
                shortcode: "custom",
                keys: JSON.stringify({
                  "api.url": { label: "API URL", position: 1 },
                  limit: { label: "Limit", position: 2 },
                }),
                secrets: JSON.stringify({}),
              },
            ],
          },
        }),
      ),
      glificApi.query("ProviderCredential", () =>
        HttpResponse.json({
          data: {
            credential: {
              credential: {
                id: "9",
                isActive: false,
                keys: JSON.stringify({ "api.url": "https://a.test", limit: 40 }),
                secrets: JSON.stringify({}),
              },
            },
          },
        }),
      ),
    );
    const calls = captureSaves();
    renderRoute("/settings/custom");
    await heading("Custom");
    await userEvent.fill(screen.getByRole("textbox", { name: "API URL" }), "https://b.test");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect.poll(() => calls.length).toBe(1);
    expect(parsed(calls[0]).keys).toEqual({
      "api.url": "https://b.test",
      limit: 40,
    });
  });

  it("sends integrations that need a file upload to the current app", async () => {
    worker.use(
      glificApi.query("ProviderSettings", () =>
        HttpResponse.json({
          data: {
            providers: [
              {
                id: "4",
                name: "Web channel",
                shortcode: "web_channel",
                keys: JSON.stringify({ logo: { label: "Logo", type: "upload" } }),
                secrets: JSON.stringify({}),
              },
            ],
          },
        }),
      ),
    );
    renderRoute("/settings/web_channel");
    expect(
      await screen.findByRole("heading", { name: "Web channel opens in the current app" }, { timeout: 5000 }),
    ).toBeVisible();
    expect(screen.getByRole("link", { name: "Open in the current app" })).toHaveAttribute(
      "href",
      `${location.origin}/settings/web_channel`,
    );
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  });

  it("shows the backend's message when saving fails", async () => {
    worker.use(
      glificApi.mutation("UpdateCredential", () =>
        HttpResponse.json({
          data: { updateCredential: { credential: null, errors: [{ key: "secrets", message: "Invalid bucket" }] } },
        }),
      ),
    );
    renderRoute("/settings/google_cloud_storage");
    await heading("Google Cloud Storage");
    await userEvent.fill(screen.getByRole("textbox", { name: "Bucket name" }), "bad");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Invalid bucket")).toBeVisible();
  });

  it("shows an error for an unknown integration, and when loading fails", async () => {
    const { unmount } = renderRoute("/settings/nothing");
    expect(await screen.findByRole("alert", {}, { timeout: 5000 })).toMatchTextContent(
      /This integration doesn't exist/,
    );
    unmount();
    worker.use(glificApi.query("ProviderCredential", () => HttpResponse.json({ errors: [{ message: "boom" }] })));
    renderRoute("/settings/bigquery");
    expect(await screen.findByRole("alert")).toMatchTextContent(/Couldn't load this integration/);
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
  });
});
