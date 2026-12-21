import { screen, waitFor, within } from "@testing-library/react";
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
  // Until the dialog has gone, the page behind it is hidden from role queries.
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull(), { timeout: 5000 });
}

/** Records the knowledge base each save sends. */
function captureKnowledgeBase() {
  const sent: unknown[] = [];
  worker.use(
    glificApi.mutation("UpdateAssistant", ({ variables }) => {
      sent.push((variables.input as { knowledgeBaseVersionId?: unknown }).knowledgeBaseVersionId);
      return HttpResponse.json({ data: { updateAssistant: { errors: null } } });
    }),
  );
  return sent;
}

describe("AssistantPage", () => {
  beforeEach(() => resetAssistantMocks());

  it("shows the live version's instructions and model", async () => {
    renderRoute("/assistants/1");
    expect(
      await screen.findByRole("heading", { level: 1, name: /Didi health helper/ }, { timeout: 5000 }),
    ).toBeVisible();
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
    await screen.findByText(/You are Didi/, undefined, { timeout: 5000 });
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
    await screen.findByText(/You are Didi/, undefined, { timeout: 5000 });
    await editInstructions("Something else.");
    await userEvent.click(screen.getByRole("button", { name: "Discard" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Discard unsaved changes?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Discard changes" }));
    expect(await screen.findByText(/You are Didi/)).toBeVisible();
    expect(screen.queryByText("Unsaved changes")).toBeNull();
  });

  it("asks before switching versions with unsaved changes", async () => {
    renderRoute("/assistants/1");
    await screen.findByText(/You are Didi/, undefined, { timeout: 5000 });
    await editInstructions("Something else.");
    await userEvent.click(versionPicker());
    await userEvent.click(await screen.findByRole("option", { name: /Version 2.1/ }));
    const dialog = await screen.findByRole("alertdialog", { name: "Switch version?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Switch version" }));
    expect(await screen.findByText(/Keep it short/)).toBeVisible();
  });

  it("puts a saved version live as the next major", async () => {
    renderRoute("/assistants/1");
    await screen.findByText(/You are Didi/, undefined, { timeout: 5000 });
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
    await screen.findByText(/You are Didi/, undefined, { timeout: 5000 });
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
    await screen.findByText(/You are Didi/, undefined, { timeout: 5000 });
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
    await screen.findByText(/You are Didi/, undefined, { timeout: 5000 });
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

  it("still opens when the models don't load, and keeps the draft when they do", async () => {
    worker.use(
      glificApi.query("AssistantModels", () => HttpResponse.json({ errors: [{ message: "Kaapi is not active" }] }), {
        once: true,
      }),
    );
    renderRoute("/assistants/add");
    const alert = await screen.findByRole("alert", undefined, { timeout: 5000 });
    expect(alert.textContent).toContain("Couldn't load the AI models");
    expect(alert.textContent).toContain("The models didn't load");
    expect(alert.textContent).not.toContain("Kaapi");
    expect(screen.getByRole("heading", { level: 1, name: /Untitled assistant/ })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Save version" })).toBeNull();
    await expectNoA11yViolations();

    await userEvent.click(screen.getByRole("button", { name: "Write instructions" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit instructions" });
    await userEvent.fill(await within(dialog).findByRole("textbox", { name: "Instructions" }), "Answer about food.");
    await userEvent.click(within(dialog).getByRole("button", { name: "Done" }));
    expect(screen.getByRole("button", { name: "Save version" })).toBeDisabled();

    await userEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("gpt-4o · temperature 1")).toBeVisible();
    expect(screen.getByText("Answer about food.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Save version" })).toBeEnabled();
  });

  it("doesn't offer to save a new assistant before anything is written", async () => {
    renderRoute("/assistants/add");
    expect(await screen.findByText("New assistant", undefined, { timeout: 5000 })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Save version" })).toBeNull();
  });

  it("saves once on a double click", async () => {
    renderRoute("/assistants/1");
    await screen.findByText(/You are Didi/, undefined, { timeout: 5000 });
    await editInstructions("Answer in one short sentence.");
    await userEvent.dblClick(screen.getByRole("button", { name: "Save version" }));
    await expect.poll(() => versionPicker().textContent).toContain("Version 2.2");
    await userEvent.click(versionPicker());
    expect(await screen.findAllByRole("option", { name: /Version 2\.\d/ })).toHaveLength(3);
    expect(screen.queryByRole("option", { name: /Version 2.3/ })).toBeNull();
  });

  it("goes live once on a double click", async () => {
    renderRoute("/assistants/1");
    await screen.findByText(/You are Didi/, undefined, { timeout: 5000 });
    await userEvent.click(versionPicker());
    await userEvent.click(await screen.findByRole("option", { name: /Version 2.1/ }));
    await userEvent.click(await screen.findByRole("button", { name: "Go live" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Put it live as version 3.0?" });
    await userEvent.dblClick(within(dialog).getByRole("button", { name: "Go live" }));
    expect(await screen.findByText("Live · v3.0")).toBeVisible();
    await userEvent.click(versionPicker());
    expect(screen.queryByRole("option", { name: /Version 4.0/ })).toBeNull();
  });

  it("takes a temperature to two decimals, as the current app saves them", async () => {
    renderRoute("/assistants/1");
    await screen.findByText(/You are Didi/, undefined, { timeout: 5000 });
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit instructions" });
    await userEvent.fill(await within(dialog).findByRole("spinbutton", { name: "Temperature" }), "0.75");
    await userEvent.click(within(dialog).getByRole("button", { name: "Done" }));
    expect(await screen.findByText("gpt-4o · temperature 0.75")).toBeVisible();
  });

  it("can't switch a copied draft back to the locked version's own model", async () => {
    renderRoute("/assistants/1");
    await screen.findByText(/You are Didi/, undefined, { timeout: 5000 });
    await userEvent.click(versionPicker());
    await userEvent.click(await screen.findByRole("option", { name: /Version 1.0/ }));
    await userEvent.click(await screen.findByRole("button", { name: "Copy into a new draft" }));
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit instructions" });
    await userEvent.click(await within(dialog).findByRole("combobox", { name: "Model" }));
    expect(await screen.findByRole("option", { name: /gpt-4o/ })).toHaveAttribute("aria-disabled", "true");
  });

  it("keeps the generator's answers when the dialogs close, and starts afresh after a failure", async () => {
    worker.use(
      glificApi.query("PromptGeneration", () =>
        HttpResponse.json({
          data: {
            promptGeneration: {
              promptGeneration: { id: "pg-1", status: "failed", generatedPrompt: null, errorMessage: null },
              errors: null,
            },
          },
        }),
      ),
    );
    renderRoute("/assistants/1");
    await screen.findByText(/You are Didi/, undefined, { timeout: 5000 });
    const openGenerator = async () => {
      await userEvent.click(await screen.findByRole("button", { name: "Edit" }));
      await userEvent.click(await screen.findByRole("button", { name: /Generate with AI/ }));
      return screen.findByRole("dialog", { name: /Generate instructions with AI/ });
    };
    let generator = await openGenerator();
    await userEvent.fill(within(generator).getAllByRole("textbox")[0] as HTMLElement, "Didi, by SNEHA");
    // One Escape per dialog, each once the last has closed: a second Escape sent too soon is lost.
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.getAllByRole("dialog")).toHaveLength(1), { timeout: 5000 });
    // The closed dialog stays the top layer for a moment and swallows an Escape, so press until the last one closes.
    await waitFor(
      async () => {
        await userEvent.keyboard("{Escape}");
        expect(screen.queryAllByRole("dialog")).toHaveLength(0);
      },
      { timeout: 5000, interval: 200 },
    );
    generator = await openGenerator();
    expect((within(generator).getAllByRole("textbox")[0] as HTMLTextAreaElement).value).toBe("Didi, by SNEHA");

    for (const box of within(generator).getAllByRole("textbox")) await userEvent.fill(box, "An answer");
    await userEvent.click(within(generator).getByRole("button", { name: "Generate" }));
    expect(
      await within(generator).findByText("Couldn't generate the instructions. Try again.", undefined, {
        timeout: 5000,
      }),
    ).toBeVisible();
    // The footer's Close, not the dialog's X.
    await userEvent.click(within(generator).getAllByRole("button", { name: "Close" })[0] as HTMLElement);
    await userEvent.click(await screen.findByRole("button", { name: /Generate with AI/ }));
    generator = await screen.findByRole("dialog", { name: /Generate instructions with AI/ });
    expect(within(generator).getByRole("button", { name: "Generate" })).toBeVisible();
  });

  it("sends the selected version's knowledge base when saving", async () => {
    const sent = captureKnowledgeBase();
    renderRoute("/assistants/1");
    await screen.findByText(/You are Didi/, undefined, { timeout: 5000 });
    await editInstructions("With the handbook.");
    await userEvent.click(screen.getByRole("button", { name: "Save version" }));
    await expect.poll(() => sent).toEqual(["kbv-1"]);
  });

  it("sends null for the knowledge base when the selected version has none, as the current app does", async () => {
    const sent = captureKnowledgeBase();
    worker.use(
      glificApi.query("AssistantVersions", () =>
        HttpResponse.json({
          data: {
            assistantVersions: [
              {
                id: "31",
                majorVersion: 1,
                minorVersion: 0,
                versionLabel: "1.0",
                model: "gpt-4o",
                prompt: "No files.",
                settings: "{}",
                inputGuardrails: "[]",
                outputGuardrails: "[]",
                status: "ready",
                isLive: true,
                deprecatedAt: null,
                insertedAt: "2026-11-20T10:00:00Z",
                updatedAt: "2026-11-20T10:00:00Z",
                vectorStore: null,
              },
            ],
          },
        }),
      ),
    );
    renderRoute("/assistants/1");
    await screen.findByText("No files.", undefined, { timeout: 5000 });
    await editInstructions("Still no files.");
    await userEvent.click(screen.getByRole("button", { name: "Save version" }));
    await expect.poll(() => sent).toEqual([null]);
  });

  it("says why a save failed, and keeps the edits", async () => {
    worker.use(
      glificApi.mutation("UpdateAssistant", () =>
        HttpResponse.json({ data: { updateAssistant: { errors: [{ message: "Instructions are too long" }] } } }),
      ),
    );
    renderRoute("/assistants/1");
    await screen.findByText(/You are Didi/, undefined, { timeout: 5000 });
    await editInstructions("Something else.");
    await userEvent.click(screen.getByRole("button", { name: "Save version" }));
    expect(await screen.findByText("Instructions are too long")).toBeVisible();
    expect(screen.getByText("Unsaved changes")).toBeVisible();
  });

  it("shows the fallback, not the server's words, when a request fails outright", async () => {
    worker.use(
      glificApi.mutation("UpdateAssistant", () => HttpResponse.json({ errors: [{ message: "Kaapi timeout 504" }] })),
    );
    renderRoute("/assistants/1");
    await screen.findByText(/You are Didi/, undefined, { timeout: 5000 });
    await editInstructions("Something else.");
    await userEvent.click(screen.getByRole("button", { name: "Save version" }));
    expect(await screen.findByText("Couldn't save the version")).toBeVisible();
    expect(screen.queryByText(/Kaapi timeout/)).toBeNull();
  });

  it("says why a rename failed", async () => {
    worker.use(
      glificApi.mutation("UpdateAssistant", () =>
        HttpResponse.json({ data: { updateAssistant: { errors: [{ message: "Name has already been taken" }] } } }),
      ),
    );
    renderRoute("/assistants/1");
    await screen.findByText(/You are Didi/, undefined, { timeout: 5000 });
    await userEvent.click(screen.getByRole("button", { name: "Rename" }));
    await userEvent.fill(screen.getByRole("textbox", { name: "Assistant name" }), "Taken");
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByText("Name has already been taken")).toBeVisible();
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
