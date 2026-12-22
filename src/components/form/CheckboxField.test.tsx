import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { z } from "zod/mini";
import { expectNoA11yViolations } from "@/test/axe";
import { renderWithProviders } from "@/test/render";
import { CheckboxField } from "./CheckboxField";
import { useZodForm } from "./use-zod-form";

const schema = z.object({ allDay: z.boolean() });

function Demo({ disabled, onCheckedChange }: { disabled?: boolean; onCheckedChange?: (checked: boolean) => void }) {
  const form = useZodForm(schema, { allDay: false });
  return (
    <form>
      <CheckboxField
        control={form.control}
        name="allDay"
        label="All day"
        hint="From midnight to midnight"
        disabled={disabled}
        onCheckedChange={onCheckedChange}
      />
      <output>{String(form.watch("allDay"))}</output>
    </form>
  );
}

describe("CheckboxField", () => {
  it("ticks with a click or Space, tells the caller, and passes axe", async () => {
    const changed = vi.fn();
    renderWithProviders(<Demo onCheckedChange={changed} />);
    const box = screen.getByRole("checkbox", { name: "All day" });
    expect(box).toHaveAccessibleDescription("From midnight to midnight");
    await userEvent.click(screen.getByText("All day"));
    expect(box).toBeChecked();
    expect(screen.getByRole("status")).toHaveTextContent("true");
    expect(changed).toHaveBeenLastCalledWith(true);
    await userEvent.keyboard(" ");
    expect(box).not.toBeChecked();
    expect(changed).toHaveBeenLastCalledWith(false);
    await expectNoA11yViolations();
  });

  it("can be disabled", () => {
    renderWithProviders(<Demo disabled />);
    expect(screen.getByRole("checkbox", { name: "All day" })).toBeDisabled();
  });
});
