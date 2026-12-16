import { screen, within } from "@testing-library/react";
import { HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { currentUserWithRoles, glificApi } from "@/mocks/handlers";
import { expectNoA11yViolations } from "@/test/axe";
import { worker } from "@/test/msw";
import { renderRoute } from "@/test/render";

const column = () => screen.getByRole("navigation", { name: "Library" });

describe("Library", () => {
  it("lists every Library page, and opens the first", async () => {
    const { router } = renderRoute("/library");
    // The first page's code loads on the redirect, which can take over a second on a cold run.
    await expect.poll(() => router.state.location.pathname, { timeout: 5000 }).toBe("/library/interactive-messages");
    const links = await within(
      await screen.findByRole("navigation", { name: "Library" }, { timeout: 5000 }),
    ).findAllByRole("link");
    // WhatsApp forms is on in the mock organisation; polls and certificates need their features.
    expect(links.map((link) => link.textContent)).toEqual([
      "Interactive messages",
      "HSM templates",
      "WhatsApp forms",
      "Google sheets",
    ]);
    await expect
      .poll(() => within(column()).getByRole("link", { name: "Interactive messages" }).getAttribute("aria-current"))
      .toBe("page");
    await expectNoA11yViolations();
  });

  it("says a page not rebuilt yet is coming soon, and opens it in the current app", async () => {
    renderRoute("/library/interactive-messages");
    await userEvent.click(
      await within(await screen.findByRole("navigation", { name: "Library" })).findByRole("link", {
        name: "Google sheets",
      }),
    );
    expect(await screen.findByRole("heading", { level: 1, name: "Google sheets" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Google sheets is coming soon" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Open in the current app" })).toHaveAttribute(
      "href",
      `${location.origin}/sheet-integration`,
    );
  });

  it("opens a Library page from an address with a trailing slash", async () => {
    renderRoute("/library/templates/");
    expect(
      await screen.findByRole("heading", { name: "HSM templates is coming soon" }, { timeout: 5000 }),
    ).toBeVisible();
  });

  it("shows pages behind an organisation feature only when it's on", async () => {
    worker.use(
      glificApi.query("OrganizationServices", () =>
        HttpResponse.json({
          data: { organizationServices: { certificateEnabled: true, whatsappFormsEnabled: false } },
        }),
      ),
    );
    renderRoute("/library/certificates");
    expect(await screen.findByRole("heading", { name: "Certificates is coming soon" })).toBeVisible();
    expect(within(column()).queryByRole("link", { name: "WhatsApp forms" })).toBeNull();
  });

  it("says Page not found for a Library page that doesn't exist", async () => {
    renderRoute("/library/nothing-here");
    expect(await screen.findByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  });

  it("is closed to staff", async () => {
    worker.use(currentUserWithRoles(["Staff"]));
    renderRoute("/library");
    expect(await screen.findByRole("heading", { level: 1, name: "You don't have access to this page" })).toBeVisible();
  });
});
