import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { TooltipProvider } from "@/components/ui/tooltip";
import { renderWithProviders } from "@/test/render";
import type { InteractiveMessage, Language } from "./api";
import type { MessageContent } from "./content";
import { LanguagePills } from "./LanguagePills";

const languages: Language[] = [
  { id: "1", label: "English", locale: "en" },
  { id: "2", label: "हिंदी", locale: "hi" },
  { id: "3", label: "मराठी", locale: "mr" },
  { id: "4", label: "தமிழ்", locale: "ta" },
  { id: "5", label: "ಕನ್ನಡ", locale: "kn" },
];
const message = (written: string[]) =>
  ({ translations: new Map(written.map((id) => [id, {} as MessageContent])) }) as InteractiveMessage;

describe("LanguagePills", () => {
  it("shows every language when there are three or fewer", () => {
    renderWithProviders(<LanguagePills message={message(["1"])} languages={languages.slice(0, 3)} />);
    expect(within(screen.getByRole("list", { name: "Languages" })).getAllByRole("listitem")).toHaveLength(3);
    expect(screen.queryByText(/more/)).toBeNull();
  });

  it("folds the rest into +N more, naming them and which aren't written", async () => {
    renderWithProviders(
      <TooltipProvider>
        <LanguagePills message={message(["1", "2", "4"])} languages={languages} />
      </TooltipProvider>,
    );
    const list = screen.getByRole("list", { name: "Languages" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    const more = within(list).getByText("+3 more");
    expect(more).toHaveAccessibleName("3 more: Not written in मराठी yet, தமிழ், Not written in ಕನ್ನಡ yet");
    await userEvent.hover(more);
    // Radix shows the content in a popper and repeats it for screen readers; the visible copy is the list.
    await expect.poll(() => screen.queryAllByText("தமிழ்").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Not written in ಕನ್ನಡ yet")[0]).toBeVisible();
  });
});
