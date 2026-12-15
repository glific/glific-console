import type { LucideIcon } from "lucide-react"
import type * as React from "react"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

type IconButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  "children" | "size"
> & {
  icon: LucideIcon
  label: string
  size?: "xs" | "sm" | "default" | "lg"
  tooltip?: boolean
}

const sizeMap = {
  xs: "icon-xs",
  sm: "icon-sm",
  default: "icon",
  lg: "icon-lg",
} as const

function IconButton({
  icon: Icon,
  label,
  size = "default",
  variant = "ghost",
  tooltip = true,
  type = "button",
  ...props
}: IconButtonProps) {
  // A bare <button> submits its form; an icon button is almost never the submit, so it opts in explicitly.
  const button = (
    <Button
      type={type}
      variant={variant}
      size={sizeMap[size]}
      aria-label={label}
      {...props}
    >
      <Icon aria-hidden="true" />
    </Button>
  )
  if (!tooltip) return button
  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

export { IconButton }
