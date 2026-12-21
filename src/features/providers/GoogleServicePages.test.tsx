import { screen } from "@testing-library/react";
import { HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { currentUserWithRoles, glificApi } from "@/mocks/handlers";
import { googleData } from "@/mocks/providers";
import { expectNoA11yViolations } from "@/test/axe";
import { worker } from "@/test/msw";
import { renderRoute } from "@/test/render";

type Input = { isActive: boolean; keys: string; secrets: string; shortcode: string };

const pages = [
  { shortcode: "google_sheets", name: "Google sheet" },
  { shortcode: "google_slides", name: "Google Slides" },
] as const;

describe.each(pages)("Settings: $name", ({ shortcode, name }) => {
  it("asks for a JSON key, creates the credential, and passes axe", async () => {
    const saves: Input[] = [];
    worker.use(
      glificApi.mutation("CreateIntegrationCredential", ({ variables }) => {
        saves.push((variables as { input: Input }).input);
        return HttpResponse.json({ data: { createCredential: { credential: { id: "20" }, errors: null } } });
      }),
    );
    renderRoute(`/settings/${shortcode}`);
    const key = await screen.findByRole("textbox", { name: "Service account key (JSON)" });
    expect(screen.getByRole("heading", { level: 2, name })).toBeVisible();
    expect(screen.queryByText("Connected")).toBeNull();
    await expectNoA11yViolations();

    await userEvent.click(screen.getByRole("checkbox", { name: "Active" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Service account key (JSON) is required.")).toBeVisible();
    await userEvent.fill(key, '{"type":"service_account"}');
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect.poll(() => saves.length).toBe(1);
    expect(saves[0]).toEqual({
      shortcode,
      isActive: true,
      keys: "{}",
      secrets: JSON.stringify({ service_account: '{"type":"service_account"}' }),
    });
  });

  it("shows a saved key as connected without showing the key", async () => {
    worker.use(
      glificApi.query("IntegrationSettings", () =>
        HttpResponse.json(
          googleData(shortcode, {
            id: "5",
            isActive: true,
            keys: "{}",
            secrets: JSON.stringify({ service_account: "{}" }),
          }),
        ),
      ),
    );
    renderRoute(`/settings/${shortcode}`);
    await expect.element(await screen.findByRole("textbox", { name: "Service account key (JSON)" })).toHaveValue("");
    expect(screen.getByText("Connected")).toBeVisible();
    expect(await screen.findByRole("link", { name })).toHaveAttribute("aria-current", "page");
  });

  it("is for admins only", async () => {
    worker.use(currentUserWithRoles(["Manager"]));
    renderRoute(`/settings/${shortcode}`);
    expect(await screen.findByRole("heading", { name: "You don't have access to this page" })).toBeVisible();
  });
});

describe("Settings: Google Cloud Storage", () => {
  it("shows the key field first and empty, the bucket filled in, and keeps the key when only the bucket changes", async () => {
    const saves: Input[] = [];
    worker.use(
      glificApi.mutation("UpdateIntegrationCredential", ({ variables }) => {
        saves.push((variables as { input: Input }).input);
        return HttpResponse.json({ data: { updateCredential: { credential: { id: "6" }, errors: null } } });
      }),
    );
    renderRoute("/settings/google_cloud_storage");
    const bucket = await screen.findByRole("textbox", { name: "Bucket name" });
    await expect.element(bucket).toHaveValue("protsahan-media");
    expect(screen.getAllByRole("textbox").map((box) => box.getAttribute("name"))).toEqual([
      "values.service_account",
      "values.bucket",
    ]);
    expect(screen.getByRole("textbox", { name: "Service account key (JSON)" })).toHaveValue("");
    expect(screen.getByText("Connected")).toBeVisible();
    await expectNoA11yViolations();
    await userEvent.fill(bucket, "new-bucket");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect.poll(() => saves.length).toBe(1);
    expect(JSON.parse(saves[0]?.secrets ?? "{}")).toEqual({ service_account: "{}", bucket: "new-bucket" });
  });
});

describe("Settings: Exotel", () => {
  it("shows the fields the backend keeps, in order, and needs them all while active", async () => {
    renderRoute("/settings/exotel");
    await expect.element(await screen.findByRole("textbox", { name: "Call direction" })).toHaveValue("incoming");
    expect(screen.getAllByRole("textbox").map((box) => box.getAttribute("name"))).toEqual([
      "values.phone",
      "values.flow_id",
      "values.direction",
    ]);
    await expectNoA11yViolations();
    await userEvent.click(screen.getByRole("checkbox", { name: "Active" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Exotel number is required.")).toBeVisible();
    expect(await screen.findByText("Flow to start is required.")).toBeVisible();
  });
});
