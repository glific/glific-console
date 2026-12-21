import { ListIcon, MapPinIcon, MessageSquareReplyIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { MESSAGE_TYPES, type MessageType } from "../content";
import { RequiredMark } from "./RequiredMark";

const ICON = { QUICK_REPLY: MessageSquareReplyIcon, LIST: ListIcon, LOCATION_REQUEST_MESSAGE: MapPinIcon };

interface TypeChooserProps {
  value: MessageType;
  onChange: (type: MessageType) => void;
  /** A saved message keeps its type, as in the current app. */
  disabled: boolean;
}

export function TypeChooser({ value, onChange, disabled }: TypeChooserProps) {
  const { t } = useTranslation();
  return (
    <FieldSet>
      <FieldLegend variant="label" className="text-subheading font-semibold">
        {t("interactiveMessages.form.type")}
        <RequiredMark inline />
      </FieldLegend>
      <RadioGroup
        value={value}
        onValueChange={(next) => onChange(next as MessageType)}
        disabled={disabled}
        className="grid gap-inline sm:grid-cols-3"
      >
        {MESSAGE_TYPES.map((type) => {
          const Icon = ICON[type];
          return (
            <FieldLabel
              key={type}
              htmlFor={`message-type-${type}`}
              className="relative flex h-full w-full cursor-pointer flex-col items-start gap-0.5 rounded-xl border px-3.5 py-2.5 has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-muted has-disabled:cursor-not-allowed has-disabled:not-has-data-[state=checked]:opacity-60"
            >
              <RadioGroupItem
                id={`message-type-${type}`}
                value={type}
                // The card is the control; the radio stays for keyboards and screen readers, out of the layout.
                className="pointer-events-none absolute top-2 left-2 opacity-0"
              />
              <span className="flex items-center gap-1.5 font-semibold">
                <Icon aria-hidden="true" className="size-4" />
                {t(`interactiveMessages.types.${type}`)}
              </span>
              <span className="text-caption font-normal text-muted-foreground">
                {t(`interactiveMessages.form.typeHints.${type}`)}
              </span>
            </FieldLabel>
          );
        })}
      </RadioGroup>
    </FieldSet>
  );
}
