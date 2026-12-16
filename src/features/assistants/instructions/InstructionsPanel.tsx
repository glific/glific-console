import { PencilIcon, SparklesIcon } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AssistantEditor } from "../assistant/use-assistant-editor";
import type { AssistantModel } from "../models";
import { InstructionsDialog } from "./InstructionsDialog";
import { InstructionsText } from "./InstructionsText";
import { emptyAnswers } from "./prompt-questions";
import { useModelSummary } from "./use-model-summary";

interface InstructionsPanelProps {
  editor: AssistantEditor;
  models: readonly AssistantModel[];
  /** The model of the locked version this draft was copied from. */
  unavailableModel: string | null;
}

/** The instructions and model as they stand; Edit changes them in a dialog, as unsaved changes. */
export function InstructionsPanel({ editor, models, unavailableModel }: InstructionsPanelProps) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  // Kept here, for the life of the page, so the generator's answers survive closing the dialogs, as in the current app.
  const [answers, setAnswers] = useState(emptyAnswers);
  const { prompt, config } = editor.state;
  const summary = useModelSummary(config);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-subheading">{t("assistants.instructions.title")}</h2>
        </CardTitle>
        <CardDescription>{summary}</CardDescription>
        {prompt && !editor.readOnly ? (
          <CardAction>
            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
              <PencilIcon aria-hidden="true" />
              {t("assistants.instructions.edit")}
            </Button>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent>
        {prompt ? (
          <InstructionsText text={prompt} />
        ) : (
          <div className="flex flex-wrap items-center gap-stack text-body text-muted-foreground">
            <span className="flex-1">{t("assistants.instructions.empty")}</span>
            {editor.readOnly ? null : (
              <Button size="sm" onClick={() => setEditing(true)}>
                <SparklesIcon aria-hidden="true" />
                {t("assistants.instructions.write")}
              </Button>
            )}
          </div>
        )}
      </CardContent>
      <InstructionsDialog
        open={editing}
        onOpenChange={setEditing}
        value={{ prompt, config }}
        models={models}
        unavailableModel={unavailableModel}
        generator={{ answers, onAnswersChange: setAnswers }}
        onDone={(next) => {
          editor.update(next);
          setEditing(false);
        }}
      />
    </Card>
  );
}
