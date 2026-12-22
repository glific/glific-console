import type * as React from "react"
import { useTranslation } from "react-i18next"
import { cn } from "@/lib/utils"
import { Input } from "./input"

const FULL_HEX = /^#[0-9a-f]{6}$/i

interface ColorInputProps
  extends Omit<React.ComponentProps<"input">, "value" | "onChange" | "type"> {
  value: string
  onValueChange: (value: string) => void
  /** What the swatch shows while the text isn't a full six-digit hex colour. */
  fallback: string
}

/** A colour swatch that opens the system picker, next to a hex field that can be typed or pasted into. */
function ColorInput({
  value,
  onValueChange,
  fallback,
  className,
  disabled,
  ...props
}: ColorInputProps) {
  const { t } = useTranslation()
  const swatch = FULL_HEX.test(value) ? value : fallback
  return (
    <div
      data-slot="color-input"
      className={cn("flex items-center gap-2", className)}
    >
      <span
        className="relative size-9 shrink-0 overflow-hidden rounded-lg border border-input focus-within:ring-3 focus-within:ring-ring/50"
        style={{ backgroundColor: swatch }}
      >
        <input
          type="color"
          aria-label={t("colorInput.pick")}
          value={swatch.toLowerCase()}
          onChange={(event) => onValueChange(event.target.value.toUpperCase())}
          disabled={disabled}
          className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        />
      </span>
      <Input
        {...props}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        disabled={disabled}
        spellCheck={false}
        autoComplete="off"
        className="w-32 font-mono uppercase"
      />
    </div>
  )
}

export { ColorInput }
