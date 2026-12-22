import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { toast } from "@/components/ui/sonner";
import { errorMessage } from "@/graphql/payload";
import { type AssistantSummary, useDeleteAssistant } from "../api";

interface DeleteAssistantDialogProps {
  assistant: AssistantSummary | null;
  onClose: () => void;
}

export function DeleteAssistantDialog({ assistant, onClose }: DeleteAssistantDialogProps) {
  const { t } = useTranslation();
  const remove = useDeleteAssistant();
  return (
    <ConfirmDialog
      open={assistant !== null}
      onOpenChange={(open) => !open && onClose()}
      title={t("assistants.delete.title", { name: assistant?.name })}
      description={t("assistants.delete.description")}
      confirm={t("assistants.delete.confirm")}
      destructive
      pending={remove.isPending}
      onConfirm={() => {
        if (!assistant) return;
        remove.mutate(assistant.id, {
          onSuccess: () => {
            toast.success(t("assistants.delete.done"));
            onClose();
          },
          onError: (error) => toast.error(errorMessage(error, t("assistants.delete.failed"))),
        });
      }}
    />
  );
}
