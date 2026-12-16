import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { type AssistantModel, MODEL_CATEGORIES } from "../models";

interface ModelSelectProps {
  models: readonly AssistantModel[];
  value: string;
  /** A model that can't be picked here beyond the deprecated ones: the locked version's own. */
  unavailable?: string | null;
  onChange: (name: string) => void;
}

/** Grouped Recommended, All models, Deprecated; deprecated ones can't be picked. */
export function ModelSelect({ models, value, unavailable = null, onChange }: ModelSelectProps) {
  const { t } = useTranslation();
  const id = useId();
  const groups = MODEL_CATEGORIES.map((category) => ({
    category,
    models: models.filter((model) => model.category === category),
  })).filter((group) => group.models.length > 0);

  return (
    <Field>
      <FieldLabel htmlFor={id}>{t("assistants.instructions.model")}</FieldLabel>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full sm:w-72">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {groups.map((group) => (
            <SelectGroup key={group.category}>
              <SelectLabel>{t(`assistants.instructions.modelGroups.${group.category}`)}</SelectLabel>
              {group.models.map((model) => (
                <SelectItem
                  key={model.name}
                  value={model.name}
                  disabled={model.category === "deprecated" || model.name === unavailable}
                >
                  <span className="flex items-center gap-1.5">
                    {model.name}
                    {model.badge ? (
                      <Badge variant={model.category === "recommended" ? "success" : "neutral"}>{model.badge}</Badge>
                    ) : null}
                  </span>
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
