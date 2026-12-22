import { Trans, useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { toast } from "@/components/ui/sonner";
import { errorMessage } from "@/graphql/payload";
import { type AssistantSummary, useCloneAssistant } from "../api";

interface CloneAssistantDialogProps {
  assistant: AssistantSummary | null;
  onClose: () => void;
  onStarted: (sourceId: string) => void;
}

export function CloneAssistantDialog({ assistant, onClose, onStarted }: CloneAssistantDialogProps) {
  const { t } = useTranslation();
  const clone = useCloneAssistant();
  return (
    <ConfirmDialog
      open={assistant !== null}
      onOpenChange={(open) => !open && onClose()}
      title={t("assistants.clone.title")}
      description={
        <Trans i18nKey="assistants.clone.description" values={{ name: assistant?.name }} components={{ b: <b /> }} />
      }
      confirm={t("assistants.clone.confirm")}
      pending={clone.isPending}
      onConfirm={() => {
        if (!assistant) return;
        clone.mutate(assistant, {
          onSuccess: (message) => {
            toast(message ?? t("assistants.clone.started"));
            onStarted(assistant.id);
            onClose();
          },
          onError: (error) => toast.error(errorMessage(error, t("assistants.clone.failed"))),
        });
      }}
    />
  );
}
