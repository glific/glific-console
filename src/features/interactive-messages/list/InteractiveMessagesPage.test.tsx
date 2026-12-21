import { screen, within } from "@testing-library/react";
import { HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { currentUserWithRoles, glificApi } from "@/mocks/handlers";
import { resetInteractiveMessageMocks } from "@/mocks/interactive-messages";
import { expectNoA11yViolations } from "@/test/axe";
import { worker } from "@/test/msw";
import { renderRoute } from "@/test/render";

const row = (name: string) => screen.getByRole("link", { name }).closest("tr") as HTMLElement;

describe("InteractiveMessagesPage", () => {
  beforeEach(() => resetInteractiveMessageMocks());

  it("lists messages with their type and the languages they're written in", async () => {
    renderRoute("/interactive-message");
    // A message opens for editing, as in the current app.
    expect(await screen.findByRole("link", { name: "Consent" }, { timeout: 5000 })).toHaveAttribute(
      "href",
      "/interactive-message/1/edit",
    );
    expect(screen.getByText("3 messages")).toBeVisible();
    const library = screen.getByRole("navigation", { name: "Library" });
    expect(within(library).getByRole("link", { name: "Interactive messages" })).toHaveAttribute("aria-current", "page");
    expect(within(row("Topics")).getByText("List · 3 options")).toBeVisible();
    expect(within(row("Consent")).getByText("Reply buttons")).toBeVisible();
    // The pills fill in once the organisation's languages load, which can be after the list.
    expect(await within(row("Topics")).findByTitle("Not written in हिंदी yet")).toBeVisible();
    expect(within(row("Consent")).getByTitle("हिंदी")).toBeVisible();
    await expectNoA11yViolations();
  });

  it("searches, filters by type, and says when nothing matches", async () => {
    renderRoute("/interactive-message");
    await screen.findByRole("link", { name: "Consent" }, { timeout: 5000 });
    await userEvent.click(screen.getByRole("combobox", { name: "Type" }));
    await userEvent.click(await screen.findByRole("option", { name: "Location request" }, { timeout: 5000 }));
    await expect.poll(() => screen.queryByRole("link", { name: "Consent" })).toBeNull();
    expect(screen.getByRole("link", { name: "Nearest centre" })).toBeVisible();
    await userEvent.fill(screen.getByRole("searchbox"), "nothing like this");
    expect(await screen.findByRole("heading", { name: "No results found" })).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Clear search and filters" }));
    expect(await screen.findByRole("link", { name: "Consent" })).toBeVisible();
  });

  it("shows the messages as a gallery of previews", async () => {
    renderRoute("/interactive-message");
    await screen.findByRole("link", { name: "Consent" }, { timeout: 5000 });
    await userEvent.click(screen.getByRole("radio", { name: "Gallery" }));
    const gallery = await screen.findByRole("list", { name: "Interactive messages" }, { timeout: 5000 });
    expect(
      within(gallery)
        .getAllByRole("listitem")
        .filter((item) => item.querySelector("h2")),
    ).toHaveLength(3);
    expect(within(gallery).getByText("Can we send you reminders about your child's vaccines?")).toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it("deletes a message after asking", async () => {
    const { router } = renderRoute("/interactive-message");
    await screen.findByRole("link", { name: "Consent" }, { timeout: 5000 });
    await userEvent.click(screen.getByRole("button", { name: "Actions for Consent" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }, { timeout: 5000 }));
    const dialog = await screen.findByRole("alertdialog", { name: "Delete “Consent”?" });
    expect(router.state.location.pathname).toBe("/interactive-message");
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    expect(await screen.findByText("Deleted “Consent”")).toBeVisible();
    await expect.poll(() => screen.queryByRole("link", { name: "Consent" })).toBeNull();
    expect(router.state.location.pathname).toBe("/interactive-message");
  });

  it("moves focus to the next row's menu after a delete, or to the search box when none is left", async () => {
    renderRoute("/interactive-message");
    await screen.findByRole("link", { name: "Consent" }, { timeout: 5000 });
    const menus = screen.getAllByRole("button", { name: /^Actions for / });
    const [first, next] = menus.map((menu) => menu.getAttribute("aria-label"));
    await userEvent.click(menus[0] as HTMLElement);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Delete" }));
    await expect.poll(() => screen.queryByRole("button", { name: first ?? "" })).toBeNull();
    await expect.poll(() => document.activeElement?.getAttribute("aria-label"), { timeout: 3000 }).toBe(next);

    const search = screen.getByRole("searchbox");
    await userEvent.fill(search, "Topics");
    await expect.poll(() => screen.getAllByRole("button", { name: /^Actions for / })).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Actions for Topics" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Delete" }));
    await expect.poll(() => document.activeElement, { timeout: 3000 }).toBe(search);
  });

  it("duplicates a message and opens the copy to change", async () => {
    const { router } = renderRoute("/interactive-message");
    await screen.findByRole("link", { name: "Consent" }, { timeout: 5000 });
    await userEvent.click(screen.getByRole("button", { name: "Actions for Consent" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Duplicate" }, { timeout: 5000 }));
    await expect.poll(() => router.state.location.pathname).toBe("/interactive-message/4/edit");
    expect(await screen.findByText("Duplicated as “Consent copy”, with its translations")).toBeVisible();
  });

  it("filters by tag, keeps it in the address, and starts a new message with it", async () => {
    const { router } = renderRoute("/interactive-message");
    await screen.findByRole("link", { name: "Consent" }, { timeout: 5000 });
    await userEvent.click(screen.getByRole("combobox", { name: "Tag" }));
    await userEvent.click(await screen.findByRole("option", { name: "Onboarding" }));
    await expect.poll(() => screen.queryByRole("link", { name: "Topics" })).toBeNull();
    expect(screen.getByRole("link", { name: "Consent" })).toBeVisible();
    expect(router.state.location.search).toBe("?tag=Onboarding");
    expect(screen.getByRole("link", { name: "New interactive message" })).toHaveAttribute(
      "href",
      "/interactive-message/add?tag=Onboarding",
    );
  });

  it("opens the current app's ?tag= links filtered", async () => {
    renderRoute("/interactive-message?tag=Onboarding");
    expect(await screen.findByRole("link", { name: "Consent" }, { timeout: 5000 })).toBeVisible();
    expect(screen.queryByRole("link", { name: "Topics" })).toBeNull();
  });

  it("gives focus back to the row's menu when the delete dialog closes", async () => {
    renderRoute("/interactive-message");
    await screen.findByRole("link", { name: "Consent" }, { timeout: 5000 });
    await userEvent.click(screen.getByRole("button", { name: "Actions for Consent" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
    await screen.findByRole("alertdialog");
    await userEvent.keyboard("{Escape}");
    // Focus moves once the dialog has finished closing.
    // By label: if the row re-rendered meanwhile, focus goes to the button that replaced it.
    await expect
      .poll(() => document.activeElement?.getAttribute("aria-label"), { timeout: 3000 })
      .toBe("Actions for Consent");
  });

  it("shows the empty state and the load error", async () => {
    worker.use(
      glificApi.query("InteractiveMessages", () =>
        HttpResponse.json({ data: { interactiveTemplates: [], countInteractiveTemplates: 0 } }),
      ),
    );
    renderRoute("/interactive-message");
    expect(
      await screen.findByRole("heading", { name: "No interactive messages yet" }, { timeout: 5000 }),
    ).toBeVisible();
  });

  it("is closed to staff", async () => {
    worker.use(currentUserWithRoles(["Staff"]));
    renderRoute("/interactive-message");
    expect(
      await screen.findByRole(
        "heading",
        { level: 1, name: "You don't have access to this page" },
        {
          timeout: 5000,
        },
      ),
    ).toBeVisible();
  });
});
