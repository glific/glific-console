import { screen, within } from "@testing-library/react";
import { HttpResponse } from "msw";
import { beforeEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { resetAssistantMocks } from "@/mocks/assistants";
import { currentUserWithRoles, glificApi } from "@/mocks/handlers";
import { expectNoA11yViolations } from "@/test/axe";
import { worker } from "@/test/msw";
import { renderRoute } from "@/test/render";

const versionPicker = () => screen.getByRole("combobox", { name: "Version" });

async function editInstructions(text: string) {
  await userEvent.click(screen.getByRole("button", { name: "Edit" }));
  const dialog = await screen.findByRole("dialog", { name: "Edit instructions" });
  await userEvent.fill(await within(dialog).findByRole("textbox", { name: "Instructions" }), text);
  await userEvent.click(within(dialog).getByRole("button", { name: "Done" }));
}

describe("AssistantPage", () => {
  beforeEach(() => resetAssistantMocks());

  it("shows the live version's instructions and model", async () => {
    renderRoute("/assistants/1");
    expect(await screen.findByRole("heading", { level: 1, name: /Didi health helper/ })).toBeVisible();
    expect(versionPicker().textContent).toContain("Version 2.0");
    expect(screen.getByText(/You are Didi/)).toBeVisible();
    expect(screen.getByText("gpt-4o · temperature 0.2")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Go live" })).toBeNull();
    const breadcrumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(breadcrumb).getByRole("link", { name: "AI assistants" })).toHaveAttribute("href", "/assistants");
    await expectNoA11yViolations();
  });

  it("saves an edit as a new version and shows it", async () => {
    renderRoute("/assistants/1");
    await screen.findByText(/You are Didi/);
    await editInstructions("Answer in one short sentence.");
    expect(screen.getByText("Unsaved changes")).toBeVisible();
    expect(screen.getByRole("img", { name: "Unsaved changes" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Save version" }));
    expect(await screen.findByText("Saved as a new version")).toBeVisible();
    await expect.poll(() => versionPicker().textContent).toContain("Version 2.2");
    expect(screen.getByText("Answer in one short sentence.")).toBeVisible();
    expect(screen.queryByText("Unsaved changes")).toBeNull();
  });

  it("discards unsaved changes after asking", async () => {
    renderRoute("/assistants/1");
    await screen.findByText(/You are Didi/);
    await editInstructions("Something else.");
    await userEvent.click(screen.getByRole("button", { name: "Discard" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Discard changes" }));
    expect(await screen.findByText(/You are Didi/)).toBeVisible();
    expect(screen.queryByText("Unsaved changes")).toBeNull();
  });

  it("asks before switching versions with unsaved changes", async () => {
    renderRoute("/assistants/1");
    await screen.findByText(/You are Didi/);
    await editInstructions("Something else.");
    await userEvent.click(versionPicker());
    await userEvent.click(await screen.findByRole("option", { name: /Version 2.1/ }));
    const dialog = await screen.findByRole("alertdialog", { name: "Switch version?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Switch version" }));
    expect(await screen.findByText(/Keep it short/)).toBeVisible();
  });

  it("puts a saved version live as the next major", async () => {
    renderRoute("/assistants/1");
    await screen.findByText(/You are Didi/);
    await userEvent.click(versionPicker());
    await userEvent.click(await screen.findByRole("option", { name: /Version 2.1/ }));
    await userEvent.click(await screen.findByRole("button", { name: "Go live" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Put it live as version 3.0?" });
    await expectNoA11yViolations(dialog);
    await userEvent.click(within(dialog).getByRole("button", { name: "Go live" }));
    expect(await screen.findByText("It's live in your flows")).toBeVisible();
    expect(await screen.findByText("Live · v3.0")).toBeVisible();
  });

  it("locks a version on a deprecated model and copies it into a new draft", async () => {
    renderRoute("/assistants/2");
    expect(await screen.findByText("This version uses a deprecated model")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Copy into a new draft" }));
    expect(await screen.findByText("Unsaved changes")).toBeVisible();
    expect(screen.getByText("gpt-4o · temperature 1")).toBeVisible();
    expect(screen.getByRole("button", { name: "Edit" })).toBeVisible();
  });

  it("keeps a retired version view-only until it's copied onto another model", async () => {
    renderRoute("/assistants/1");
    await screen.findByText(/You are Didi/);
    await userEvent.click(versionPicker());
    expect(await screen.findByText("Retired · 1 · view only")).toBeVisible();
    await userEvent.click(screen.getByRole("option", { name: /Version 1.0/ }));
    expect(await screen.findByText("This version is retired")).toBeVisible();
    expect(screen.getByText("Or copy it into a new draft that uses gpt-5.")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Copy into a new draft" }));
    expect(await screen.findByText("Unsaved changes")).toBeVisible();
    expect(screen.queryByText("This version is retired")).toBeNull();
    expect(screen.getByText("gpt-5 · medium reasoning")).toBeVisible();
  });

  it("changes the model, which resets its settings", async () => {
    renderRoute("/assistants/1");
    await screen.findByText(/You are Didi/);
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit instructions" });
    await userEvent.click(await within(dialog).findByRole("combobox", { name: "Model" }));
    expect(await screen.findByRole("option", { name: "gpt-4-turbo" })).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(screen.getByRole("option", { name: "gpt-5" }));
    expect(within(dialog).getByRole("radio", { name: "medium" })).toBeChecked();
    expect(within(dialog).queryByRole("spinbutton", { name: "Temperature" })).toBeNull();
    await expectNoA11yViolations(dialog);
    await userEvent.click(within(dialog).getByRole("button", { name: "Done" }));
    expect(screen.getByText("gpt-5 · medium reasoning")).toBeVisible();
  });

  it("writes instructions with the prompt generator", async () => {
    renderRoute("/assistants/1");
    await screen.findByText(/You are Didi/);
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    await userEvent.click(await screen.findByRole("button", { name: /Generate with AI/ }));
    const generator = await screen.findByRole("dialog", { name: /Generate instructions with AI/ });
    await userEvent.click(within(generator).getByRole("button", { name: "Generate" }));
    expect(within(generator).getAllByText("Answer this question")).toHaveLength(9);
    for (const box of within(generator).getAllByRole("textbox")) await userEvent.fill(box, "An answer");
    await userEvent.click(within(generator).getByRole("button", { name: "Generate" }));
    const review = await screen.findByRole("textbox", { name: "Generated instructions" }, { timeout: 5000 });
    expect((review as HTMLTextAreaElement).value).toContain("You are Didi");
    await userEvent.click(screen.getByRole("button", { name: "Use these instructions" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit instructions" });
    expect((within(dialog).getByRole("textbox", { name: "Instructions" }) as HTMLTextAreaElement).value).toContain(
      "You are Didi",
    );
  });

  it("creates a new assistant on its first save", async () => {
    const { router } = renderRoute("/assistants/add");
    expect(await screen.findByText("New assistant")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Rename" }));
    await userEvent.fill(screen.getByRole("textbox", { name: "Assistant name" }), "Nutrition helper");
    await userEvent.keyboard("{Enter}");
    await userEvent.click(screen.getByRole("button", { name: "Write instructions" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit instructions" });
    await userEvent.fill(await within(dialog).findByRole("textbox", { name: "Instructions" }), "Answer about food.");
    await userEvent.click(within(dialog).getByRole("button", { name: "Done" }));
    await userEvent.click(screen.getByRole("button", { name: "Save version" }));
    expect(await screen.findByText("Assistant created")).toBeVisible();
    await expect.poll(() => router.state.location.pathname).toMatch(/^\/assistants\/\d+$/);
    expect(await screen.findByRole("heading", { level: 1, name: /Nutrition helper/ })).toBeVisible();
    expect(screen.getByText("Answer about food.")).toBeVisible();
  });

  it("still opens when the models don't load, says why, and blocks saving", async () => {
    worker.use(
      glificApi.query("AssistantModels", () => HttpResponse.json({ errors: [{ message: "Kaapi is not active" }] })),
    );
    renderRoute("/assistants/add");
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Couldn't load the AI models");
    expect(alert.textContent).toContain("Kaapi is not active");
    expect(screen.getByRole("heading", { level: 1, name: /Untitled assistant/ })).toBeVisible();
    expect(screen.getByRole("button", { name: "Save version" })).toBeDisabled();
    await expectNoA11yViolations();
  });

  it("says when the assistant doesn't exist", async () => {
    renderRoute("/assistants/999");
    expect(await screen.findByRole("heading", { name: "Assistant not found" })).toBeVisible();
  });

  it("is closed to staff", async () => {
    worker.use(currentUserWithRoles(["Staff"]));
    renderRoute("/assistants/1");
    expect(await screen.findByRole("heading", { level: 1, name: "You don't have access to this page" })).toBeVisible();
  });
});
