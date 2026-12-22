import { screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { expectNoA11yViolations } from "@/test/axe";
import { renderWithProviders } from "@/test/render";
import { ConfirmDialog } from "./ConfirmDialog";

function Harness({ onConfirm, pending = false }: { onConfirm: () => void; pending?: boolean }) {
  const [open, setOpen] = useState(true);
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={setOpen}
      title="Remove Anita?"
      description="Once deleted this action cannot be undone."
      confirm="Remove"
      destructive
      pending={pending}
      onConfirm={onConfirm}
    />
  );
}

describe("ConfirmDialog", () => {
  it("asks, confirms once on a double click, and passes axe", async () => {
    const onConfirm = vi.fn();
    renderWithProviders(<Harness onConfirm={onConfirm} />);
    const dialog = await screen.findByRole("alertdialog", { name: "Remove Anita?" });
    expect(screen.getByText("Once deleted this action cannot be undone.")).toBeVisible();
    await expectNoA11yViolations(dialog);
    await userEvent.dblClick(screen.getByRole("button", { name: "Remove" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    // Confirming leaves closing to the caller, so a failure keeps the dialog open.
    expect(dialog).toBeVisible();
  });

  it("closes with Cancel", async () => {
    renderWithProviders(<Harness onConfirm={() => {}} />);
    await userEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("can't be dismissed or confirmed while pending", async () => {
    const onConfirm = vi.fn();
    renderWithProviders(<Harness onConfirm={onConfirm} pending />);
    await screen.findByRole("alertdialog");
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("alertdialog")).toBeVisible();
    // The spinner's label joins the button's name while pending.
    expect(screen.getByRole("button", { name: /Remove/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
  });
});
