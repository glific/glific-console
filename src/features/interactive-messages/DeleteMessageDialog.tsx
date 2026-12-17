import { useRef } from "react";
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
  /**
   * What opened the dialog. It's opened from state, not a trigger, so Radix can't give focus back on its own; a menu
   * button or the page's Delete button gets it.
   */
  returnFocus?: HTMLElement | null;
  /** Where focus goes once the message is deleted, since what opened the dialog may go with it. */
  focusAfterDelete?: (message: InteractiveMessage) => HTMLElement | null;
}

/** The element itself, or, if its list re-rendered meanwhile, the one that replaced it (same label). */
function reconnect(element: HTMLElement | null): HTMLElement | null {
  if (!element || element.isConnected) return element;
  const label = element.getAttribute("aria-label");
  return label ? document.querySelector<HTMLElement>(`[aria-label="${CSS.escape(label)}"]`) : null;
}

/** Stays open while deleting, and on a failure, so the reason can be read. */
export function DeleteMessageDialog({
  message,
  onClose,
  onDeleted,
  returnFocus = null,
  focusAfterDelete,
}: DeleteMessageDialogProps) {
  const { t } = useTranslation();
  const remove = useDeleteMessage();
  // Kept here: closing clears the page's state before Radix asks where focus goes.
  const openedFrom = useRef<HTMLElement | null>(null);
  if (returnFocus) openedFrom.current = returnFocus;
  return (
    <AlertDialog open={message !== null} onOpenChange={(open) => !open && !remove.isPending && onClose()}>
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          const target = reconnect(openedFrom.current);
          openedFrom.current = null;
          if (!target) return;
          event.preventDefault();
          target.focus();
        }}
      >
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
                  openedFrom.current = focusAfterDelete?.(message) ?? null;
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
