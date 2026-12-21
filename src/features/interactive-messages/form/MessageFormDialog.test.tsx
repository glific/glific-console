import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { resetInteractiveMessageMocks } from "@/mocks/interactive-messages";
import { expectNoA11yViolations } from "@/test/axe";
import { renderRoute } from "@/test/render";

const field = (name: string) => screen.getByRole("textbox", { name: new RegExp(`^${name}`) });
const preview = () => screen.getByRole("figure");
// The type cards hide their radio; a person clicks the card.
const chooseType = (name: RegExp) =>
  userEvent.click(screen.getByRole("radio", { name }).closest("label") as HTMLElement);
// The dialog opens while the message loads; the form is ready once its Name field is there.
async function openForm(name: string) {
  await screen.findByRole("textbox", { name: /^Name/ }, { timeout: 5000 });
  return screen.getByRole("dialog", { name });
}

describe("MessageFormDialog", () => {
  beforeEach(() => resetInteractiveMessageMocks());

  it("creates reply buttons over the list, previewing them as they're written", async () => {
    const { router } = renderRoute("/interactive-message/add");
    expect(await openForm("New interactive message")).toBeVisible();
    await expect.poll(() => document.activeElement).toBe(field("Name"));
    expect(screen.getByRole("heading", { level: 1, name: /Interactive messages/, hidden: true })).toBeInTheDocument();
    expect(within(preview()).getByText("Body text")).toBeInTheDocument();
    await userEvent.fill(field("Name"), "Follow up");
    await userEvent.fill(field("Message text"), "Did the visit go well?");
    await userEvent.fill(field("Button 1"), "Yes");
    await userEvent.click(screen.getByRole("button", { name: "Add a reply button" }));
    await userEvent.fill(field("Button 2"), "No");
    expect(within(preview()).getByText("Did the visit go well?")).toBeVisible();
    expect(within(preview()).getByText("No")).toBeVisible();
    await expectNoA11yViolations();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Interactive message created")).toBeVisible();
    await expect.poll(() => router.state.location.pathname).toBe("/interactive-message/4");
    expect(await screen.findByRole("heading", { level: 1, name: "Follow up" })).toBeVisible();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("marks what's missing or too long, and doesn't save", async () => {
    renderRoute("/interactive-message/add");
    await openForm("New interactive message");
    await userEvent.fill(field("Button 1"), "This label is far too long");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Give it a name, so you can find it in the Library.")).toBeVisible();
    expect(screen.getByText(/^Still needs/)).toHaveTextContent(
      "Still needs a name, the message, shorter reply buttons (20 characters at most). Each is marked below.",
    );
    // Focus goes to the first gap, not left on Save.
    await expect.poll(() => document.activeElement).toBe(field("Name"));
    expect(screen.getByText("Write the message people will see.")).toBeVisible();
    expect(screen.getByText("At most 20 characters")).toBeVisible();
    expect(screen.getByText("26/20")).toBeVisible();
    await userEvent.fill(field("Name"), "Now named");
    await expect.poll(() => screen.queryByText("Give it a name, so you can find it in the Library.")).toBeNull();
  });

  it("says what to fix when something is too long or repeated, not missing", async () => {
    renderRoute("/interactive-message/add");
    await openForm("New interactive message");
    await userEvent.fill(field("Name"), "n".repeat(61));
    await userEvent.fill(field("Message text"), "Hello");
    await userEvent.fill(field("Button 1"), "Yes");
    await userEvent.click(screen.getByRole("button", { name: "Add a reply button" }));
    await userEvent.fill(field("Button 2"), "Yes");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText(/^Still needs/)).toHaveTextContent(
      "Still needs a shorter name (60 characters at most), a different label for each reply button. Each is marked below.",
    );
  });

  it("names the right limit for each part of a list that's too long", async () => {
    renderRoute("/interactive-message/add");
    await openForm("New interactive message");
    await chooseType(/List/);
    await userEvent.fill(field("Name"), "Topics");
    await userEvent.fill(field("Message text"), "Pick one");
    await userEvent.fill(field("List button"), "b".repeat(21));
    await userEvent.fill(field("Section title"), "Health");
    await userEvent.fill(field("Option 1"), "Nutrition");
    await userEvent.fill(field("Description"), "d".repeat(73));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText(/^Still needs/)).toHaveTextContent(
      "Still needs a shorter list button (20 characters at most), shorter option descriptions (72 characters at most). Each is marked below.",
    );
  });

  it("formats the selected words the WhatsApp way", async () => {
    renderRoute("/interactive-message/add");
    await openForm("New interactive message");
    const body = field("Message text") as HTMLTextAreaElement;
    await userEvent.fill(body, "Come today");
    body.setSelectionRange(5, 10);
    await userEvent.click(screen.getByRole("button", { name: "Bold" }));
    await expect.poll(() => body.value).toBe("Come *today*");
  });

  it("adds and removes the optional parts", async () => {
    renderRoute("/interactive-message/add");
    await openForm("New interactive message");
    const optional = () => screen.getByRole("heading", { name: "Optional" }).parentElement as HTMLElement;
    await userEvent.click(within(optional()).getByRole("button", { name: "Add a footer" }));
    await userEvent.fill(field("English"), "Reply any time");
    expect(within(preview()).getByText("Reply any time")).toBeVisible();
    // A translation only translates the footer; what the message is made of changes on the default tab.
    await userEvent.click(screen.getByRole("tab", { name: /हिंदी/ }));
    expect(field("हिंदी")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Remove the Footer" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add an attachment" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add a tag" })).toBeNull();
    await userEvent.click(screen.getByRole("tab", { name: /English/ }));
    await userEvent.click(screen.getByRole("button", { name: "Remove the Footer" }));
    expect(within(preview()).queryByText("Reply any time")).toBeNull();
    expect(within(optional()).getByRole("button", { name: "Add a footer" })).toBeVisible();
  });

  it("doesn't save an added attachment left empty", async () => {
    renderRoute("/interactive-message/add");
    await openForm("New interactive message");
    await userEvent.fill(field("Name"), "Follow up");
    await userEvent.fill(field("Message text"), "Did the visit go well?");
    await userEvent.fill(field("Button 1"), "Yes");
    await userEvent.click(screen.getByRole("button", { name: "Add an attachment" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Pick a type and add a link, or remove the attachment")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Remove the Attachment" }));
    await expect.poll(() => screen.queryByText("Pick a type and add a link, or remove the attachment")).toBeNull();
  });

  it("builds a list in sections, up to 10 options", async () => {
    renderRoute("/interactive-message/add");
    await openForm("New interactive message");
    await chooseType(/List/);
    await userEvent.fill(field("List button"), "Pick one");
    await userEvent.fill(field("Section title"), "Health");
    await userEvent.fill(field("Option 1"), "Nutrition");
    await userEvent.click(screen.getByRole("button", { name: "Add a section" }));
    expect(screen.getByRole("group", { name: "Section 2" })).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Remove section 2" }));
    expect(screen.queryByRole("group", { name: "Section 2" })).toBeNull();
    await userEvent.click(screen.getByRole("switch", { name: "Show the list opened" }));
    expect(within(preview()).getByText("Nutrition")).toBeVisible();
  });

  it("translates into another language from the default's text, keeping its buttons", async () => {
    renderRoute("/interactive-message/2/edit?language=2");
    expect(await openForm("Edit “Topics”")).toBeVisible();
    expect(screen.getByRole("tab", { name: /हिंदी/ })).toHaveAttribute("aria-selected", "true");
    // Typing starts in the translation, not in the message's name.
    await expect.poll(() => document.activeElement).toBe(field("Title"));
    // The default language's text, shown above the Hindi box to translate from.
    const body = field("Message text");
    const reference = document.getElementById(body.getAttribute("aria-describedby")?.split(" ")[0] ?? "");
    expect(reference?.textContent).toContain("What would you like to learn about?");
    expect(screen.queryByRole("button", { name: "Add a section" })).toBeNull();
    expect(screen.getByRole("radio", { name: /List/ })).toBeDisabled();
    await userEvent.fill(field("Title"), "विषय");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    // Hindi is now started, so the rest of it is required.
    expect(await screen.findByText(/^Still needs/)).toBeVisible();
    expect(screen.getAllByText("Required").length).toBeGreaterThan(0);
  });

  it("shows a bad attachment link on the default language's tab, from another tab", async () => {
    renderRoute("/interactive-message/1/edit");
    await openForm("Edit “Consent”");
    await userEvent.click(screen.getByRole("button", { name: "Add an attachment" }));
    await userEvent.click(screen.getByRole("combobox", { name: /Attachment type/ }));
    await userEvent.click(await screen.findByRole("option", { name: "Image" }));
    await userEvent.fill(field("Attachment URL"), "https://example.org/broken.png");
    await userEvent.click(screen.getByRole("tab", { name: /हिंदी/ }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("This media URL is invalid")).toBeVisible();
    expect(screen.getByRole("tab", { name: /English/ })).toHaveAttribute("aria-selected", "true");
    expect(await screen.findByText(/^Still needs/)).toBeVisible();
  });

  it("asks a translation for a title only where it's sent", async () => {
    const { router } = renderRoute("/interactive-message/add");
    await openForm("New interactive message");
    await chooseType(/Location request/);
    await userEvent.fill(field("Name"), "Where are you");
    await userEvent.fill(field("Message text"), "Share where you are.");
    await userEvent.click(screen.getByRole("tab", { name: /हिंदी/ }));
    expect(screen.queryByRole("textbox", { name: /^Title/ })).toBeNull();
    await userEvent.fill(field("Message text"), "अपनी लोकेशन भेजें।");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect.poll(() => router.state.location.pathname).toBe("/interactive-message/4");
  });

  it("lets reply buttons with a document go without text, as the current app does", async () => {
    const { router } = renderRoute("/interactive-message/add");
    await openForm("New interactive message");
    await userEvent.fill(field("Name"), "Guide");
    await userEvent.fill(field("Button 1"), "Got it");
    await userEvent.click(screen.getByRole("button", { name: "Add an attachment" }));
    await userEvent.click(screen.getByRole("combobox", { name: /Attachment type/ }));
    await userEvent.click(await screen.findByRole("option", { name: "Document" }));
    await userEvent.fill(field("Attachment URL"), "https://example.org/guide.pdf");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await expect.poll(() => router.state.location.pathname).toBe("/interactive-message/4");
    // Saving replaced the form in history, so Back doesn't reopen it blank.
    expect(router.state.historyAction).toBe("REPLACE");
  });

  it("starts a new message with the tag the list was filtered by", async () => {
    renderRoute("/interactive-message/add?tag=Onboarding");
    await openForm("New interactive message");
    expect(screen.getByRole("combobox", { name: /^Tag/ }).textContent).toContain("Onboarding");
  });

  it("opens over the list from a row and closes back to where it was opened from", async () => {
    const { router } = renderRoute("/interactive-message");
    await userEvent.click(await screen.findByRole("link", { name: "Consent" }, { timeout: 5000 }));
    await openForm("Edit “Consent”");
    expect(router.state.location.pathname).toBe("/interactive-message/1/edit");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await expect.poll(() => router.state.location.pathname).toBe("/interactive-message");

    await router.navigate("/interactive-message/1");
    await userEvent.click(await screen.findByRole("link", { name: "Edit" }, { timeout: 5000 }));
    await openForm("Edit “Consent”");
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => router.state.location.pathname).toBe("/interactive-message/1");
  });

  it("closes to the list when opened straight from its address, as the current app's links do", async () => {
    const { router } = renderRoute("/interactive-message/1/edit");
    await openForm("Edit “Consent”");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await expect.poll(() => router.state.location.pathname).toBe("/interactive-message");
  });

  it("checks an attachment's link before saving", async () => {
    renderRoute("/interactive-message/1/edit");
    await openForm("Edit “Consent”");
    await userEvent.click(screen.getByRole("button", { name: "Add an attachment" }));
    await userEvent.click(screen.getByRole("combobox", { name: /Attachment type/ }));
    await userEvent.click(await screen.findByRole("option", { name: "Image" }, { timeout: 5000 }));
    await userEvent.fill(field("Attachment URL"), "https://example.org/broken.png");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("This media URL is invalid")).toBeVisible();
  });
});
