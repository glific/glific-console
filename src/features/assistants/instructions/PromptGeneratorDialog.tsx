import { useTranslation } from "react-i18next";
import { ErrorState } from "@/components/ErrorState";
import { Spinner } from "@/components/Spinner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { GeneratedPrompt } from "./GeneratedPrompt";
import { PromptQuestions } from "./PromptQuestions";
import { emptyAnswers, type PromptAnswers } from "./prompt-questions";
import { PromptGenerationError, usePromptGenerator } from "./use-prompt-generator";

interface PromptGeneratorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUse: (prompt: string) => void;
  /** Held by the page, so the answers outlive this dialog and the Instructions dialog around it. */
  answers: PromptAnswers;
  onAnswersChange: (answers: PromptAnswers) => void;
}

/** Nine questions in, a prompt out. The answers are kept while it's closed, so a retry doesn't start over. */
export function PromptGeneratorDialog({
  open,
  onOpenChange,
  onUse,
  answers,
  onAnswersChange,
}: PromptGeneratorDialogProps) {
  const { t } = useTranslation();
  const generator = usePromptGenerator();

  const failure =
    generator.error instanceof PromptGenerationError && generator.error.reason === "timeout"
      ? t("assistants.generator.timeout")
      : generator.error instanceof PromptGenerationError && generator.error.message !== "failed"
        ? generator.error.message
        : t("assistants.generator.failed");

  const close = () => {
    onOpenChange(false);
    generator.stop();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-h-11/12 overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-inline">
            {t("assistants.generator.title")}
            <Badge variant="ai">{t("common.beta")}</Badge>
          </DialogTitle>
          <DialogDescription>{t("assistants.generator.description")}</DialogDescription>
        </DialogHeader>
        {generator.isPending ? (
          <div className="flex flex-col items-center gap-stack p-section text-body text-muted-foreground">
            <Spinner label={t("assistants.generator.generating")} />
            {t("assistants.generator.generating")}
          </div>
        ) : generator.isError ? (
          <>
            <ErrorState title={failure} />
            <DialogFooter>
              <Button variant="outline" onClick={close}>
                {t("common.close")}
              </Button>
              <Button onClick={() => generator.reset()}>{t("common.retry")}</Button>
            </DialogFooter>
          </>
        ) : generator.data ? (
          <GeneratedPrompt
            key={generator.data}
            prompt={generator.data}
            onCancel={() => generator.reset()}
            onUse={(prompt) => {
              onUse(prompt);
              generator.reset();
            }}
          />
        ) : (
          <PromptQuestions
            answers={answers}
            onChange={onAnswersChange}
            onClear={() => onAnswersChange(emptyAnswers())}
            onSubmit={(complete: PromptAnswers) => generator.mutate(complete)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
