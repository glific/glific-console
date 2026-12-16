import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { AssistantModel, ModelConfig } from "../models";

interface ModelSettingsProps {
  model: AssistantModel;
  config: ModelConfig;
  onChange: (config: ModelConfig) => void;
}

// The current app's slider steps by 0.01, so saved versions hold values like 0.75.
const TEMPERATURE_STEP = 0.01;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Only the settings the chosen model takes: reasoning effort, temperature, or neither. */
export function ModelSettings({ model, config, onChange }: ModelSettingsProps) {
  const { t } = useTranslation();
  const effortId = useId();
  const temperatureId = useId();
  const { effort, temperature } = model;

  if (!effort && !temperature) {
    return <FieldDescription>{t("assistants.instructions.noSettings")}</FieldDescription>;
  }

  const min = temperature?.min ?? 0;
  const max = temperature?.max ?? 2;
  const current = config.temperature === "" ? null : Number(config.temperature);

  return (
    <FieldSet>
      <FieldLegend variant="label">{t("assistants.instructions.settingsFor", { model: model.name })}</FieldLegend>
      {effort?.options?.length ? (
        <Field>
          <FieldLabel id={effortId}>{t("assistants.instructions.effort")}</FieldLabel>
          <ToggleGroup
            type="single"
            variant="outline"
            aria-labelledby={effortId}
            value={config.effort}
            onValueChange={(value) => value && onChange({ ...config, effort: value })}
          >
            {effort.options.map((option) => (
              <ToggleGroupItem key={option} value={option}>
                {option}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {effort.description ? <FieldDescription>{effort.description}</FieldDescription> : null}
        </Field>
      ) : null}
      {temperature ? (
        <Field>
          <FieldLabel htmlFor={temperatureId}>{t("assistants.instructions.temperature")}</FieldLabel>
          <div className="flex items-center gap-stack">
            <Slider
              aria-label={t("assistants.instructions.temperature")}
              min={min}
              max={max}
              step={TEMPERATURE_STEP}
              value={[current ?? min]}
              onValueChange={([value]) => value != null && onChange({ ...config, temperature: String(value) })}
              className="flex-1"
            />
            <Input
              id={temperatureId}
              type="number"
              inputMode="decimal"
              min={min}
              max={max}
              step={TEMPERATURE_STEP}
              value={config.temperature}
              onChange={(event) => {
                const raw = event.target.value;
                const value = Number(raw);
                onChange({
                  ...config,
                  temperature: raw === "" || !Number.isFinite(value) ? "" : String(clamp(value, min, max)),
                });
              }}
              className="w-20"
            />
          </div>
          {temperature.description ? <FieldDescription>{temperature.description}</FieldDescription> : null}
        </Field>
      ) : null}
    </FieldSet>
  );
}
