import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { PROMPT_QUESTIONS, type PromptAnswers } from "./prompt-questions";

interface PromptQuestionsProps {
  answers: PromptAnswers;
  onChange: (answers: PromptAnswers) => void;
  onClear: () => void;
  onSubmit: (answers: PromptAnswers) => void;
}

/** Every question needs an answer; a missing one is marked and scrolled to. */
export function PromptQuestions({ answers, onChange, onClear, onSubmit }: PromptQuestionsProps) {
  const { t } = useTranslation();
  const [showErrors, setShowErrors] = useState(false);
  const refs = useRef<Partial<Record<string, HTMLTextAreaElement | null>>>({});
  const answered = PROMPT_QUESTIONS.filter((question) => answers[question].trim()).length;

  return (
    <form
      noValidate
      className="flex flex-col gap-section"
      onSubmit={(event) => {
        event.preventDefault();
        const missing = PROMPT_QUESTIONS.find((question) => !answers[question].trim());
        if (missing) {
          setShowErrors(true);
          refs.current[missing]?.focus();
          return;
        }
        onSubmit(answers);
      }}
    >
      <FieldGroup>
        {PROMPT_QUESTIONS.map((question, index) => {
          const invalid = showErrors && !answers[question].trim();
          const id = `prompt-question-${question}`;
          return (
            <Field key={question} data-invalid={invalid || undefined}>
              <FieldLabel htmlFor={id}>
                {index + 1}. {t(`assistants.generator.questions.${question}.title`)}
              </FieldLabel>
              <FieldDescription>{t(`assistants.generator.questions.${question}.question`)}</FieldDescription>
              <Textarea
                id={id}
                ref={(node) => {
                  refs.current[question] = node;
                }}
                rows={3}
                aria-invalid={invalid}
                aria-describedby={`${id}-example`}
                placeholder={t(`assistants.generator.questions.${question}.placeholder`)}
                value={answers[question]}
                onChange={(event) => onChange({ ...answers, [question]: event.target.value })}
              />
              <FieldDescription id={`${id}-example`}>
                {t(`assistants.generator.questions.${question}.example`)}
              </FieldDescription>
              {invalid ? <FieldError>{t("assistants.generator.required")}</FieldError> : null}
            </Field>
          );
        })}
      </FieldGroup>
      <DialogFooter className="items-center">
        <span
          className={cn(
            "mr-auto text-body-sm",
            showErrors && answered < PROMPT_QUESTIONS.length ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {t("assistants.generator.answered", { answered, total: PROMPT_QUESTIONS.length })}
        </span>
        <Button type="button" variant="outline" onClick={onClear}>
          {t("common.clear")}
        </Button>
        <Button type="submit">{t("assistants.generator.submit")}</Button>
      </DialogFooter>
    </form>
  );
}
