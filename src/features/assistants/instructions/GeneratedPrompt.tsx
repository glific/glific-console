import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AiMark } from "@/components/ai";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

interface GeneratedPromptProps {
  prompt: string;
  onCancel: () => void;
  onUse: (prompt: string) => void;
}

/** The generated prompt, to read and edit before it replaces the instructions. */
export function GeneratedPrompt({ prompt, onCancel, onUse }: GeneratedPromptProps) {
  const { t } = useTranslation();
  const [value, setValue] = useState(prompt);
  return (
    <div className="flex flex-col gap-stack">
      <Alert>
        <AiMark size="sm" />
        <AlertTitle>{t("assistants.generator.review.title")}</AlertTitle>
        <AlertDescription>{t("assistants.generator.review.description")}</AlertDescription>
      </Alert>
      <Textarea
        aria-label={t("assistants.generator.review.label")}
        rows={16}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          {t("assistants.cancel")}
        </Button>
        <Button onClick={() => onUse(value)}>{t("assistants.generator.use")}</Button>
      </DialogFooter>
    </div>
  );
}
