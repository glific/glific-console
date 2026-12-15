import { screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"
import { userEvent } from "vitest/browser"
import { renderWithProviders } from "@/test/render"
import { PasswordInput } from "./PasswordInput"

describe("PasswordInput", () => {
  it("shows and hides the password without submitting its form", async () => {
    const submit = vi.fn((event: SubmitEvent) => event.preventDefault())
    renderWithProviders(
      <form onSubmit={(event) => submit(event.nativeEvent as SubmitEvent)}>
        <PasswordInput aria-label="Password" defaultValue="Secret12345!" />
      </form>,
    )
    const input = screen.getByLabelText("Password")
    await userEvent.click(screen.getByRole("button", { name: "Show password" }))
    expect(input).toHaveAttribute("type", "text")
    await userEvent.click(screen.getByRole("button", { name: "Hide password" }))
    expect(input).toHaveAttribute("type", "password")
    expect(submit).not.toHaveBeenCalled()
  })
})
