import { useTranslation } from "react-i18next";
import { Spinner } from "@/components/Spinner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "@/components/ui/sonner";
import { errorMessage } from "@/graphql/payload";
import { type InteractiveMessage, useDeleteMessage } from "./api";

interface DeleteMessageDialogProps {
  message: InteractiveMessage | null;
  onClose: () => void;
  onDeleted?: () => void;
}

/** Stays open while deleting, and on a failure, so the reason can be read. */
export function DeleteMessageDialog({ message, onClose, onDeleted }: DeleteMessageDialogProps) {
  const { t } = useTranslation();
  const remove = useDeleteMessage();
  return (
    <AlertDialog open={message !== null} onOpenChange={(open) => !open && !remove.isPending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("interactiveMessages.delete.title", { name: message?.label })}</AlertDialogTitle>
          <AlertDialogDescription>{t("interactiveMessages.delete.description")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={remove.isPending}>{t("interactiveMessages.cancel")}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={remove.isPending}
            onClick={(event) => {
              event.preventDefault();
              if (!message) return;
              remove.mutate(message.id, {
                onSuccess: () => {
                  toast.success(t("interactiveMessages.delete.done", { name: message.label }));
                  onClose();
                  onDeleted?.();
                },
                onError: (error) => toast.error(errorMessage(error, t("interactiveMessages.delete.failed"))),
              });
            }}
          >
            {remove.isPending ? <Spinner size="sm" className="text-current" /> : null}
            {t("interactiveMessages.delete.confirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
