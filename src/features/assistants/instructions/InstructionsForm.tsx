import { SparklesIcon } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { toast } from "@/components/ui/sonner";
import { Textarea } from "@/components/ui/textarea";
import { useOrganizationServices } from "@/features/organization/organization";
import { type AssistantModel, configForModel, findModel, type ModelConfig } from "../models";
import { ModelSelect } from "./ModelSelect";
import { ModelSettings } from "./ModelSettings";
import { PromptGeneratorDialog } from "./PromptGeneratorDialog";
import type { PromptAnswers } from "./prompt-questions";

/** The prompt generator's answers, kept by the page so they outlive the dialogs. */
export interface GeneratorAnswers {
  answers: PromptAnswers;
  onAnswersChange: (answers: PromptAnswers) => void;
}

export interface InstructionsValue {
  prompt: string;
  config: ModelConfig;
}

/** Mounted only while open, so it starts from the current settings each time. */
export function InstructionsForm({
  value,
  models,
  unavailableModel,
  generator,
  onCancel,
  onDone,
}: {
  value: InstructionsValue;
  models: readonly AssistantModel[];
  /** The model of the locked version this draft was copied from, which it can't go back to. */
  unavailableModel: string | null;
  generator: GeneratorAnswers;
  onCancel: () => void;
  onDone: (value: InstructionsValue) => void;
}) {
  const { t } = useTranslation();
  const promptId = useId();
  const services = useOrganizationServices();
  const [prompt, setPrompt] = useState(value.prompt);
  const [config, setConfig] = useState(value.config);
  const [generating, setGenerating] = useState(false);
  const model = findModel(models, config.model);

  const pickModel = (name: string) => {
    const next = findModel(models, name);
    if (!next) return;
    if (model?.temperature && !next.temperature) toast(t("assistants.instructions.noTemperature"));
    setConfig(configForModel(next));
  };

  // The generator sits outside the form: its own form's submit would otherwise bubble into this one through React.
  return (
    <>
      <form
        className="flex min-h-0 flex-col gap-section"
        onSubmit={(event) => {
          event.preventDefault();
          onDone({ prompt, config });
        }}
      >
        <DialogHeader>
          <DialogTitle>{t("assistants.instructions.dialogTitle")}</DialogTitle>
          <DialogDescription>{t("assistants.instructions.dialogDescription")}</DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <div className="flex items-center justify-between gap-inline">
              <FieldLabel htmlFor={promptId}>{t("assistants.instructions.prompt")}</FieldLabel>
              {services.enabled("promptGeneratorEnabled") ? (
                <Button type="button" variant="outline" size="sm" onClick={() => setGenerating(true)}>
                  <SparklesIcon aria-hidden="true" />
                  {t("assistants.generator.action")}
                  <Badge variant="ai">{t("common.beta")}</Badge>
                </Button>
              ) : null}
            </div>
            <Textarea
              id={promptId}
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder={t("assistants.instructions.placeholder")}
              rows={12}
              className="min-h-48"
            />
          </Field>
          <ModelSelect models={models} value={config.model} unavailable={unavailableModel} onChange={pickModel} />
          {model ? <ModelSettings model={model} config={config} onChange={setConfig} /> : null}
        </FieldGroup>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>
            {t("assistants.cancel")}
          </Button>
          <Button type="submit">{t("assistants.instructions.done")}</Button>
        </DialogFooter>
      </form>
      <PromptGeneratorDialog
        open={generating}
        onOpenChange={setGenerating}
        answers={generator.answers}
        onAnswersChange={generator.onAnswersChange}
        onUse={(generated) => {
          setPrompt(generated);
          setGenerating(false);
        }}
      />
    </>
  );
}
