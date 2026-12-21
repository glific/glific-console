import { screen } from "@testing-library/react"
import { useState } from "react"
import { describe, expect, it } from "vitest"
import { userEvent } from "vitest/browser"
import { expectNoA11yViolations } from "@/test/axe"
import { renderWithProviders } from "@/test/render"
import { ColorInput } from "./ColorInput"

function Harness({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <ColorInput
        aria-label="Brand colour"
        value={value}
        onValueChange={setValue}
        fallback="#119656"
      />
      <output>{value}</output>
    </>
  )
}

describe("ColorInput", () => {
  it("shows the colour on the swatch, takes typed hex, and passes axe", async () => {
    renderWithProviders(<Harness initial="#4C3BCF" />)
    const swatch = screen.getByLabelText("Pick a colour")
    expect(swatch).toHaveValue("#4c3bcf")
    await userEvent.fill(
      screen.getByRole("textbox", { name: "Brand colour" }),
      "#123456",
    )
    expect(screen.getByRole("status")).toHaveTextContent("#123456")
    expect(swatch).toHaveValue("#123456")
    await expectNoA11yViolations()
  })

  it("falls back while the text isn't a full colour yet", async () => {
    renderWithProviders(<Harness initial="#12" />)
    expect(screen.getByLabelText("Pick a colour")).toHaveValue("#119656")
  })
})
