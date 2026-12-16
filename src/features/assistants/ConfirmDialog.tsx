import { type ReactNode, useEffect, useRef } from "react";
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

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description: ReactNode;
  confirm: string;
  cancel?: string;
  destructive?: boolean;
  /** While true the dialog stays open and can't be confirmed twice. */
  pending?: boolean;
  onConfirm: () => void;
  children?: ReactNode;
}

/** Asks before an action; the caller closes it once the action has finished, so a failure keeps it open. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirm,
  cancel,
  destructive = false,
  pending = false,
  onConfirm,
  children,
}: ConfirmDialogProps) {
  const { t } = useTranslation();
  // A double click can confirm twice before `pending` arrives; the second is ignored until the action has finished
  // or the dialog has closed.
  const confirmed = useRef(false);
  useEffect(() => {
    if (!pending || !open) confirmed.current = false;
  }, [pending, open]);
  return (
    <AlertDialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{cancel ?? t("assistants.cancel")}</AlertDialogCancel>
          <AlertDialogAction
            variant={destructive ? "destructive" : "default"}
            disabled={pending}
            aria-busy={pending}
            onClick={(event) => {
              event.preventDefault();
              if (confirmed.current) return;
              confirmed.current = true;
              onConfirm();
            }}
          >
            {pending ? <Spinner size="sm" className="text-current" /> : null}
            {confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
