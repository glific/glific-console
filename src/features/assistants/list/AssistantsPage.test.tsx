import { screen, within } from "@testing-library/react";
import { HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { resetAssistantMocks } from "@/mocks/assistants";
import { currentUserWithRoles, glificApi } from "@/mocks/handlers";
import { expectNoA11yViolations } from "@/test/axe";
import { worker } from "@/test/msw";
import { renderRoute } from "@/test/render";

const cards = () => within(screen.getByRole("list", { name: "AI assistants" })).getAllByRole("listitem");

describe("AssistantsPage", () => {
  beforeEach(() => resetAssistantMocks());

  it("lists assistants with their live version and health", async () => {
    renderRoute("/assistants");
    const link = await screen.findByRole("link", { name: "Didi health helper" });
    expect(link).toHaveAttribute("href", "/assistants/1");
    expect(cards()).toHaveLength(2);
    const didi = cards()[0] as HTMLElement;
    expect(within(didi).getByText("Live · v2.0")).toBeVisible();
    expect(within(didi).getByText("4.2/5 · Good")).toBeVisible();
    expect(within(cards()[1] as HTMLElement).getByText("Not evaluated")).toBeVisible();
    expect(screen.getByRole("link", { name: "New AI assistant" })).toHaveAttribute("href", "/assistants/add");
    await expectNoA11yViolations();
  });

  it("searches by name or ID", async () => {
    renderRoute("/assistants");
    await screen.findByRole("link", { name: "Didi health helper" });
    await userEvent.fill(screen.getByRole("searchbox"), "schemes");
    await expect.poll(() => screen.queryByRole("link", { name: "Didi health helper" })).toBeNull();
    expect(screen.getByRole("link", { name: "Government schemes guide" })).toBeVisible();
    await userEvent.fill(screen.getByRole("searchbox"), "nothing like this");
    expect(await screen.findByRole("heading", { name: "No matching assistants" })).toBeVisible();
  });

  it("shows the empty state", async () => {
    worker.use(
      glificApi.query("Assistants", () => HttpResponse.json({ data: { assistants: [], countAssistants: 0 } })),
    );
    renderRoute("/assistants");
    expect(await screen.findByRole("heading", { name: "No AI assistants yet" })).toBeVisible();
  });

  it("shows an error with retry", async () => {
    worker.use(
      glificApi.query("Assistants", () => HttpResponse.json({ errors: [{ message: "boom" }] }), { once: true }),
    );
    renderRoute("/assistants");
    expect((await screen.findByRole("alert")).textContent).toContain("Couldn't load AI assistants");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("link", { name: "Didi health helper" })).toBeVisible();
  });

  it("deletes an assistant after asking", async () => {
    renderRoute("/assistants");
    await screen.findByRole("link", { name: "Didi health helper" });
    await userEvent.click(screen.getByRole("button", { name: "Actions for Didi health helper" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Delete “Didi health helper”?" });
    await expectNoA11yViolations(dialog);
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await expect.poll(() => screen.queryByRole("link", { name: "Didi health helper" })).toBeNull();
    expect(await screen.findByText("Assistant deleted")).toBeVisible();
  });

  it("copies an assistant and says when the copy is ready", async () => {
    renderRoute("/assistants");
    await screen.findByRole("link", { name: "Didi health helper" });
    await userEvent.click(screen.getByRole("button", { name: "Actions for Didi health helper" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Make a copy" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Copy this assistant?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Make a copy" }));
    expect(await screen.findByText("The copy is ready")).toBeVisible();
    expect(await screen.findByRole("link", { name: "Copy of Didi health helper" })).toBeVisible();
  });

  it("waits for one copy before starting another", async () => {
    worker.use(
      glificApi.query("Assistant", () =>
        HttpResponse.json({ data: { assistant: { assistant: { id: "1", cloneStatus: "in_progress" } } } }),
      ),
    );
    renderRoute("/assistants");
    await screen.findByRole("link", { name: "Didi health helper" }, { timeout: 5000 });
    await userEvent.click(screen.getByRole("button", { name: "Actions for Didi health helper" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Make a copy" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Copy this assistant?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Make a copy" }));
    await expect.poll(() => screen.queryByRole("alertdialog")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Actions for Government schemes guide" }));
    expect(await screen.findByRole("menuitem", { name: "Make a copy" })).toHaveAttribute("aria-disabled", "true");
  });

  it.each([["Manager"], ["Admin"], ["Glific_admin"], ["Programme lead"]])("opens for %s", async (role) => {
    worker.use(currentUserWithRoles([role]));
    renderRoute("/assistants");
    expect(await screen.findByRole("heading", { level: 1, name: "AI assistants" })).toBeVisible();
  });

  it("is closed to staff", async () => {
    worker.use(currentUserWithRoles(["Staff"]));
    renderRoute("/assistants");
    expect(await screen.findByRole("heading", { level: 1, name: "You don't have access to this page" })).toBeVisible();
  });
});
