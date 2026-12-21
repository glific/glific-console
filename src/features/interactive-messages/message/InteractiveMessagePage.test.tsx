import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { resetInteractiveMessageMocks } from "@/mocks/interactive-messages";
import { expectNoA11yViolations } from "@/test/axe";
import { renderRoute } from "@/test/render";

const preview = () => screen.getByRole("figure");

describe("InteractiveMessagePage", () => {
  beforeEach(() => resetInteractiveMessageMocks());

  it("shows the message as the contact sees it, in each language", async () => {
    renderRoute("/interactive-message/1");
    expect(await screen.findByRole("heading", { level: 1, name: "Consent" }, { timeout: 5000 })).toBeVisible();
    expect(within(preview()).getByText("Can we send you reminders about your child's vaccines?")).toBeVisible();
    await userEvent.click(screen.getByRole("radio", { name: "हिंदी" }));
    expect(within(preview()).getByText("क्या हम आपको बच्चे के टीकों की याद दिला सकते हैं?")).toBeVisible();
    expect(screen.getByRole("link", { name: "Edit" })).toHaveAttribute("href", "/interactive-message/1/edit");
    await expectNoA11yViolations();
  });

  it("lists a list's options and can show it open", async () => {
    renderRoute("/interactive-message/2");
    expect(await screen.findByText("What to feed your child", undefined, { timeout: 5000 })).toBeVisible();
    await userEvent.click(screen.getByRole("switch", { name: "Show the list opened" }));
    expect(within(preview()).getByText("Admissions")).toBeVisible();
  });

  it("says when a language isn't written, and offers to write it", async () => {
    const { router } = renderRoute("/interactive-message/2");
    await screen.findByText("What to feed your child", undefined, { timeout: 5000 });
    await userEvent.click(screen.getByRole("radio", { name: "हिंदी · not written" }));
    expect(screen.getByText("Contacts who use हिंदी get the default language until it's written.")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Write it" }));
    await expect.poll(() => router.state.location.search).toBe("?language=2");
  });

  it("deletes the message from its page and goes back to the list", async () => {
    const { router } = renderRoute("/interactive-message/1");
    await screen.findByRole("heading", { level: 1, name: "Consent" }, { timeout: 5000 });
    await userEvent.click(screen.getByRole("button", { name: "More actions" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Delete “Consent”?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    await expect.poll(() => router.state.location.pathname).toBe("/interactive-message");
    expect(await screen.findByText("Deleted “Consent”")).toBeVisible();
  });

  it("gives focus back to the menu when the delete dialog closes", async () => {
    renderRoute("/interactive-message/1");
    await screen.findByRole("heading", { level: 1, name: "Consent" }, { timeout: 5000 });
    const remove = screen.getByRole("button", { name: "More actions" });
    await userEvent.click(remove);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
    await screen.findByRole("alertdialog");
    await userEvent.keyboard("{Escape}");
    // Focus moves once the dialog has finished closing.
    await expect.poll(() => document.activeElement, { timeout: 3000 }).toBe(remove);
  });

  it("steps to the next and previous message in the list's order", async () => {
    const { router } = renderRoute("/interactive-message/1");
    expect(await screen.findByText("1 of 3", undefined, { timeout: 5000 })).toBeVisible();
    expect(screen.getByRole("button", { name: "Previous message" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Next message" }));
    await expect.poll(() => router.state.location.pathname).toBe("/interactive-message/3");
    expect(await screen.findByText("2 of 3")).toBeVisible();
  });

  it("says when the message doesn't exist", async () => {
    renderRoute("/interactive-message/999");
    expect(
      await screen.findByRole("heading", { name: "Interactive message not found" }, { timeout: 5000 }),
    ).toBeVisible();
  });
});
