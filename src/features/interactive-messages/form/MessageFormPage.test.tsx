import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { resetInteractiveMessageMocks } from "@/mocks/interactive-messages";
import { expectNoA11yViolations } from "@/test/axe";
import { renderRoute } from "@/test/render";

const field = (name: string) => screen.getByRole("textbox", { name: new RegExp(`^${name}`) });
const preview = () => screen.getByRole("figure");

describe("MessageFormPage", () => {
  beforeEach(() => resetInteractiveMessageMocks());

  it("creates reply buttons, previewing them as they're written", async () => {
    const { router } = renderRoute("/interactive-message/add");
    expect(
      await screen.findByRole("heading", { level: 1, name: "New interactive message" }, { timeout: 5000 }),
    ).toBeVisible();
    await userEvent.fill(field("Title"), "Follow up");
    await userEvent.fill(field("Message"), "Did the visit go well?");
    await userEvent.fill(field("Button 1"), "Yes");
    await userEvent.click(screen.getByRole("button", { name: "Add a button" }));
    await userEvent.fill(field("Button 2"), "No");
    expect(within(preview()).getByText("Did the visit go well?")).toBeVisible();
    expect(within(preview()).getByText("No")).toBeVisible();
    await expectNoA11yViolations();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Interactive message created")).toBeVisible();
    await expect.poll(() => router.state.location.pathname).toBe("/interactive-message/4");
    expect(await screen.findByRole("heading", { level: 1, name: "Follow up" })).toBeVisible();
  });

  it("marks what's missing or too long, and doesn't save", async () => {
    renderRoute("/interactive-message/add");
    await screen.findByRole("heading", { level: 1, name: "New interactive message" }, { timeout: 5000 });
    await userEvent.fill(field("Button 1"), "This label is far too long");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Title is required")).toBeVisible();
    expect(screen.getByText("Message content is required")).toBeVisible();
    expect(screen.getByText("At most 20 characters")).toBeVisible();
    expect(screen.getByText("26/20")).toBeVisible();
    await userEvent.fill(field("Title"), "Now named");
    await expect.poll(() => screen.queryByText("Title is required")).toBeNull();
  });

  it("builds a list in sections, up to 10 options", async () => {
    renderRoute("/interactive-message/add");
    await screen.findByRole("heading", { level: 1, name: "New interactive message" }, { timeout: 5000 });
    await userEvent.click(screen.getByRole("radio", { name: /List/ }));
    await userEvent.fill(field("List button"), "Pick one");
    await userEvent.fill(field("Section title"), "Health");
    await userEvent.fill(field("Option 1"), "Nutrition");
    await userEvent.click(screen.getByRole("button", { name: "Add a section" }));
    expect(screen.getByRole("group", { name: "Section 2" })).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Remove section 2" }));
    expect(screen.queryByRole("group", { name: "Section 2" })).toBeNull();
    await userEvent.click(screen.getByRole("switch", { name: "Show the list open" }));
    expect(within(preview()).getByText("Nutrition")).toBeVisible();
  });

  it("translates into another language from the default's text, keeping its buttons", async () => {
    renderRoute("/interactive-message/2/edit?language=2");
    expect(await screen.findByRole("heading", { level: 1, name: "Edit Topics" }, { timeout: 5000 })).toBeVisible();
    expect(screen.getByRole("radio", { name: /Hindi/ })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("What would you like to learn about?")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Add a section" })).toBeNull();
    expect(screen.getByRole("radio", { name: /List/ })).toBeDisabled();
    await userEvent.fill(field("Title"), "विषय");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    // Hindi is now started, so the rest of it is required.
    expect((await screen.findAllByText("Fix the marked fields to save"))[0]).toBeVisible();
    expect(screen.getAllByText("Required").length).toBeGreaterThan(0);
  });

  it("shows a bad attachment link on the default language's tab, from another tab", async () => {
    renderRoute("/interactive-message/1/edit");
    await screen.findByRole("heading", { level: 1, name: "Edit Consent" }, { timeout: 5000 });
    await userEvent.click(screen.getByRole("combobox", { name: /Attachment/ }));
    await userEvent.click(await screen.findByRole("option", { name: "Image link" }));
    await userEvent.fill(field("Attachment link"), "https://example.org/broken.png");
    await userEvent.click(screen.getByRole("radio", { name: /Hindi/ }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("This media URL is invalid")).toBeVisible();
    expect(screen.getByRole("radio", { name: /English/ })).toHaveAttribute("aria-checked", "true");
    expect((await screen.findAllByText("Fix the marked fields to save"))[0]).toBeVisible();
  });

  it("asks a translation for a title only where it's sent", async () => {
    const { router } = renderRoute("/interactive-message/add");
    await screen.findByRole("heading", { level: 1, name: "New interactive message" }, { timeout: 5000 });
    await userEvent.click(screen.getByRole("radio", { name: /Location request/ }));
    await userEvent.fill(field("Title"), "Where are you");
    await userEvent.fill(field("Message"), "Share where you are.");
    await userEvent.click(screen.getByRole("radio", { name: /Hindi/ }));
    expect(screen.queryByRole("textbox", { name: /^Title/ })).toBeNull();
    await userEvent.fill(field("Message"), "अपनी लोकेशन भेजें।");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect.poll(() => router.state.location.pathname).toBe("/interactive-message/4");
  });

  it("lets reply buttons with a document go without text, as the current app does", async () => {
    const { router } = renderRoute("/interactive-message/add");
    await screen.findByRole("heading", { level: 1, name: "New interactive message" }, { timeout: 5000 });
    await userEvent.fill(field("Title"), "Guide");
    await userEvent.fill(field("Button 1"), "Got it");
    await userEvent.click(screen.getByRole("combobox", { name: /Attachment/ }));
    await userEvent.click(await screen.findByRole("option", { name: "Document link" }));
    await userEvent.fill(field("Attachment link"), "https://example.org/guide.pdf");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect.poll(() => router.state.location.pathname).toBe("/interactive-message/4");
    // Saving replaced the form in history, so Back doesn't reopen it blank.
    expect(router.state.historyAction).toBe("REPLACE");
  });

  it("starts a new message with the tag the list was filtered by", async () => {
    renderRoute("/interactive-message/add?tag=Onboarding");
    await screen.findByRole("heading", { level: 1, name: "New interactive message" }, { timeout: 5000 });
    expect(screen.getByRole("combobox", { name: /^Tag/ }).textContent).toContain("Onboarding");
  });

  it("cancels back to the message, even when the form opened first in the tab", async () => {
    const { router } = renderRoute("/interactive-message/1/edit");
    await screen.findByRole("heading", { level: 1, name: "Edit Consent" }, { timeout: 5000 });
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await expect.poll(() => router.state.location.pathname).toBe("/interactive-message/1");
  });

  it("checks an attachment's link before saving", async () => {
    renderRoute("/interactive-message/1/edit");
    expect(await screen.findByRole("heading", { level: 1, name: "Edit Consent" }, { timeout: 5000 })).toBeVisible();
    await userEvent.click(screen.getByRole("combobox", { name: /Attachment/ }));
    await userEvent.click(await screen.findByRole("option", { name: "Image link" }, { timeout: 5000 }));
    await userEvent.fill(field("Attachment link"), "https://example.org/broken.png");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("This media URL is invalid")).toBeVisible();
  });
});
