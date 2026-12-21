import { screen } from "@testing-library/react"
import { useState } from "react"
import { describe, expect, it, vi } from "vitest"
import { userEvent } from "vitest/browser"
import { expectNoA11yViolations } from "@/test/axe"
import { renderWithProviders } from "@/test/render"
import { Combobox, type ComboboxOption } from "./combobox"

const options: ComboboxOption[] = [
  { value: "en", label: "English", group: "Common" },
  { value: "hi", label: "Hindi", group: "Common" },
  { value: "mr", label: "Marathi", group: "Regional" },
]

function Single({ onChange }: { onChange: (v: string | null) => void }) {
  const [value, setValue] = useState<string | null>(null)
  return (
    <Combobox
      aria-label="Language"
      options={options}
      value={value}
      onValueChange={(v) => {
        setValue(v)
        onChange(v)
      }}
    />
  )
}

function Multi({
  locked,
  initial = ["en"],
}: {
  locked?: string[]
  initial?: string[]
}) {
  const [value, setValue] = useState<string[]>(initial)
  return (
    <Combobox
      multiple
      aria-label="Languages"
      options={options}
      value={value}
      onValueChange={setValue}
      lockedValues={locked}
    />
  )
}

describe("Combobox", () => {
  it("searches and picks one option from the keyboard", async () => {
    const onChange = vi.fn()
    renderWithProviders(<Single onChange={onChange} />)
    await userEvent.tab()
    await userEvent.keyboard("{Enter}")
    const dialog = await screen.findByRole("dialog")
    await userEvent.keyboard("mara")
    await expect.poll(() => screen.queryAllByRole("option").length).toBe(1)
    await expectNoA11yViolations(dialog)
    await userEvent.keyboard("{Enter}")
    expect(onChange).toHaveBeenCalledWith("mr")
    await expect
      .element(screen.getByRole("combobox", { name: "Language" }))
      .toHaveTextContent("Marathi")
  })

  it("toggles several options in multiple mode", async () => {
    renderWithProviders(<Multi />)
    await userEvent.click(screen.getByRole("combobox", { name: "Languages" }))
    await userEvent.click(await screen.findByRole("option", { name: "Hindi" }))
    await userEvent.click(screen.getByRole("option", { name: "English" }))
    await userEvent.keyboard("{Escape}")
    await expect
      .element(screen.getByRole("button", { name: "Remove Hindi" }))
      .toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Remove English" })).toBeNull()
  })

  it("removes a chip with its button but keeps locked values", async () => {
    const { container } = renderWithProviders(
      <Multi locked={["en"]} initial={["en", "hi"]} />,
    )
    expect(screen.queryByRole("button", { name: "Remove English" })).toBeNull()
    await userEvent.click(screen.getByRole("button", { name: "Remove Hindi" }))
    expect(screen.queryByRole("button", { name: "Remove Hindi" })).toBeNull()
    expect(screen.getByText("English")).toBeVisible()
    await expectNoA11yViolations(container)
  })

  it("locks a value only while it's selected", async () => {
    renderWithProviders(<Multi locked={["mr"]} initial={["en"]} />)
    await userEvent.click(screen.getByRole("combobox", { name: "Languages" }))
    const marathi = await screen.findByRole("option", { name: "Marathi" })
    expect(marathi).not.toHaveAttribute("data-disabled", "true")
    await userEvent.click(marathi)
    await userEvent.keyboard("{Escape}")
    // The closing list keeps its "Marathi" option until its exit animation ends.
    await expect.poll(() => screen.queryAllByText("Marathi")).toHaveLength(1)
    expect(screen.getByText("Marathi")).toBeVisible()
    expect(screen.queryByRole("button", { name: "Remove Marathi" })).toBeNull()
  })

  it("keeps focus in the field when a chip is removed from the keyboard", async () => {
    renderWithProviders(<Multi initial={["en", "hi"]} />)
    screen.getByRole("button", { name: "Remove English" }).focus()
    await userEvent.keyboard("{Enter}")
    await expect
      .element(screen.getByRole("button", { name: "Remove Hindi" }))
      .toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect
      .element(screen.getByRole("combobox", { name: "Languages" }))
      .toHaveFocus()
  })

  it("marks the chosen option with a radio in single mode", async () => {
    renderWithProviders(<Single onChange={() => undefined} />)
    await userEvent.click(screen.getByRole("combobox", { name: "Language" }))
    await userEvent.click(await screen.findByRole("option", { name: "Hindi" }))
    await userEvent.click(screen.getByRole("combobox", { name: "Language" }))
    const hindi = await screen.findByRole("option", { name: "Hindi" })
    expect(hindi).toHaveAttribute("data-checked", "true")
    expect(
      hindi.querySelector("[data-slot=combobox-radio] span"),
    ).not.toBeNull()
  })

  it("greys out its chips while disabled, without failing contrast", async () => {
    renderWithProviders(
      <Combobox
        multiple
        disabled
        aria-label="Languages"
        options={options}
        value={["en", "hi"]}
        onValueChange={() => undefined}
      />,
    )
    expect(screen.getByRole("combobox", { name: "Languages" })).toBeDisabled()
    expect(screen.getByRole("button", { name: /English/ })).toBeDisabled()
    await expectNoA11yViolations()
  })
})
