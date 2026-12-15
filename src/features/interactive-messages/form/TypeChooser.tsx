import { ListIcon, MapPinIcon, MousePointerClickIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { MESSAGE_TYPES, type MessageType } from "../content";

const ICON = { QUICK_REPLY: MousePointerClickIcon, LIST: ListIcon, LOCATION_REQUEST_MESSAGE: MapPinIcon };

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
      <FieldLegend variant="label">{t("interactiveMessages.form.type")}</FieldLegend>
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
              className="flex cursor-pointer items-start gap-2 rounded-lg border p-3 has-data-[state=checked]:border-primary has-disabled:cursor-not-allowed has-disabled:opacity-60"
            >
              <RadioGroupItem id={`message-type-${type}`} value={type} className="mt-0.5" />
              <span className="flex flex-col gap-0.5">
                <span className="flex items-center gap-1.5 font-medium">
                  <Icon aria-hidden="true" className="size-4" />
                  {t(`interactiveMessages.types.${type}`)}
                </span>
                <span className="text-body-sm font-normal text-muted-foreground">
                  {t(`interactiveMessages.form.typeHints.${type}`)}
                </span>
              </span>
            </FieldLabel>
          );
        })}
      </RadioGroup>
    </FieldSet>
  );
}
