import { lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";
import { Spinner } from "@/components/Spinner";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { AssistantModel } from "../models";
import type { InstructionsValue } from "./InstructionsForm";

// The form brings the model picker, settings controls and prompt generator, which the page doesn't need until Edit.
const InstructionsForm = lazy(async () => ({ default: (await import("./InstructionsForm")).InstructionsForm }));

interface InstructionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: InstructionsValue;
  models: readonly AssistantModel[];
  onDone: (value: InstructionsValue) => void;
}

export function InstructionsDialog({ open, onOpenChange, value, models, onDone }: InstructionsDialogProps) {
  const { t } = useTranslation();
  const title = <DialogTitle className="sr-only">{t("assistants.instructions.dialogTitle")}</DialogTitle>;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-11/12 overflow-y-auto sm:max-w-2xl">
        {open ? (
          <Suspense
            fallback={
              <>
                {title}
                <Spinner className="justify-self-center" />
              </>
            }
          >
            <InstructionsForm value={value} models={models} onCancel={() => onOpenChange(false)} onDone={onDone} />
          </Suspense>
        ) : (
          title
        )}
      </DialogContent>
    </Dialog>
  );
}
