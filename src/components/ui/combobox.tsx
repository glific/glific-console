import { ChevronDownIcon, PlusIcon, XIcon } from "lucide-react"
import * as React from "react"
import { useTranslation } from "react-i18next"
import { Spinner } from "@/components/Spinner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

export interface ComboboxOption {
  value: string
  label: string
  group?: string
  disabled?: boolean
}

interface ComboboxBaseProps {
  options: ComboboxOption[]
  placeholder?: string
  searchPlaceholder?: string
  emptyText?: string
  disabled?: boolean
  id?: string
  className?: string
  "aria-label"?: string
  "aria-invalid"?: boolean
  "aria-describedby"?: string
  onSearchChange?: (search: string) => void
  loading?: boolean
  selectedOptions?: ComboboxOption[]
  /** Multiple mode: values shown without a remove button and that can't be unticked. */
  lockedValues?: string[]
}

type ComboboxProps = ComboboxBaseProps &
  (
    | {
        multiple?: false
        value: string | null
        onValueChange: (value: string | null) => void
      }
    | {
        multiple: true
        value: string[]
        onValueChange: (value: string[]) => void
      }
  )

function groupOptions(options: ComboboxOption[]) {
  const groups = new Map<string, ComboboxOption[]>()
  for (const option of options) {
    const key = option.group ?? ""
    groups.set(key, [...(groups.get(key) ?? []), option])
  }
  return [...groups.entries()]
}

function Combobox(props: ComboboxProps) {
  const { t } = useTranslation()
  const [open, setOpen] = React.useState(false)
  const {
    options,
    placeholder,
    searchPlaceholder,
    emptyText,
    disabled,
    id,
    className,
    onSearchChange,
    loading,
    selectedOptions,
    lockedValues = [],
  } = props
  const selected = props.multiple
    ? props.value
    : props.value
      ? [props.value]
      : []
  const labelOf = (value: string) =>
    (
      options.find((o) => o.value === value) ??
      selectedOptions?.find((o) => o.value === value)
    )?.label ?? value

  function toggle(value: string) {
    if (props.multiple) {
      if (lockedValues.includes(value)) return
      props.onValueChange(
        props.value.includes(value)
          ? props.value.filter((v) => v !== value)
          : [...props.value, value],
      )
    } else {
      props.onValueChange(props.value === value ? null : value)
      setOpen(false)
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      {props.multiple ? (
        <PopoverAnchor asChild>
          <div
            data-slot="combobox-field"
            className={cn(
              "flex min-h-8 w-full flex-wrap items-center gap-1.5 rounded-lg border border-input px-2 py-1.5 transition-colors has-aria-expanded:border-ring has-aria-expanded:ring-3 has-aria-expanded:ring-ring/50 has-aria-invalid:border-destructive has-aria-invalid:ring-3 has-aria-invalid:ring-destructive/20 has-disabled:opacity-50",
              className,
            )}
          >
            {selected.map((value) => (
              <Badge key={value} variant="neutral" className="h-6 text-sm">
                {labelOf(value)}
                {lockedValues.includes(value) ? null : (
                  <button
                    type="button"
                    aria-label={t("combobox.remove", { label: labelOf(value) })}
                    disabled={disabled}
                    onClick={() => toggle(value)}
                    className="-mr-1 inline-flex rounded-full p-0.5 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <XIcon aria-hidden="true" className="size-3" />
                  </button>
                )}
              </Badge>
            ))}
            <PopoverTrigger asChild>
              <Button
                id={id}
                type="button"
                role="combobox"
                aria-expanded={open}
                aria-label={props["aria-label"]}
                aria-invalid={props["aria-invalid"]}
                aria-describedby={props["aria-describedby"]}
                disabled={disabled}
                data-slot="combobox-trigger"
                variant="ghost"
                size="sm"
                className="font-normal text-primary hover:text-primary aria-expanded:text-primary"
              >
                {selected.length === 0 ? (
                  <span className="text-muted-foreground">
                    {placeholder ?? t("combobox.placeholder")}
                  </span>
                ) : (
                  <>
                    <PlusIcon aria-hidden="true" />
                    {t("combobox.add")}
                  </>
                )}
                <ChevronDownIcon
                  aria-hidden="true"
                  className={cn(
                    "text-muted-foreground transition-transform",
                    open && "rotate-180",
                  )}
                />
              </Button>
            </PopoverTrigger>
          </div>
        </PopoverAnchor>
      ) : (
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-label={props["aria-label"]}
            aria-invalid={props["aria-invalid"]}
            aria-describedby={props["aria-describedby"]}
            disabled={disabled}
            data-slot="combobox-trigger"
            variant="outline"
            className={cn(
              "h-auto min-h-8 w-full justify-between font-normal aria-expanded:border-ring aria-expanded:ring-3 aria-expanded:ring-ring/50",
              className,
            )}
          >
            <span className="flex min-w-0 items-center">
              {selected.length === 0 ? (
                <span className="text-muted-foreground">
                  {placeholder ?? t("combobox.placeholder")}
                </span>
              ) : (
                <span className="truncate">
                  {labelOf(selected[0] as string)}
                </span>
              )}
            </span>
            <ChevronDownIcon
              aria-hidden="true"
              className={cn(
                "text-muted-foreground transition-transform",
                open && "rotate-180",
              )}
            />
          </Button>
        </PopoverTrigger>
      )}
      <PopoverContent
        className={cn(
          "p-0",
          props.multiple
            ? "w-(--radix-popper-anchor-width)"
            : "w-(--radix-popover-trigger-width)",
        )}
        align="start"
        aria-label={
          props["aria-label"] ?? placeholder ?? t("combobox.placeholder")
        }
      >
        <Command shouldFilter={!onSearchChange}>
          <CommandInput
            placeholder={searchPlaceholder ?? t("combobox.search")}
            onValueChange={onSearchChange}
          />
          <CommandList aria-busy={loading || undefined}>
            {loading ? (
              <div className="flex justify-center py-6">
                <Spinner size="sm" label={t("common.loading")} />
              </div>
            ) : (
              <CommandEmpty>{emptyText ?? t("combobox.empty")}</CommandEmpty>
            )}
            {groupOptions(options).map(([group, items]) => (
              <CommandGroup key={group || "_"} heading={group || undefined}>
                {items.map((option) => (
                  <CommandItem
                    key={option.value}
                    value={`${option.label} ${option.value}`}
                    disabled={
                      option.disabled ||
                      (props.multiple && lockedValues.includes(option.value))
                    }
                    onSelect={() => toggle(option.value)}
                    data-checked={selected.includes(option.value)}
                    className={cn(
                      !props.multiple &&
                        "data-[checked=true]:bg-muted data-[checked=true]:font-medium *:data-[slot=command-item-check]:hidden",
                    )}
                  >
                    {props.multiple ? null : (
                      <span
                        aria-hidden="true"
                        data-slot="combobox-radio"
                        className={cn(
                          "flex size-4 shrink-0 items-center justify-center rounded-full border border-input",
                          selected.includes(option.value) && "border-primary",
                        )}
                      >
                        {selected.includes(option.value) ? (
                          <span className="size-2 rounded-full bg-primary" />
                        ) : null}
                      </span>
                    )}
                    {option.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

export { Combobox }
