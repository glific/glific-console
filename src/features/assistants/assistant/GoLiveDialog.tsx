import { Trans, useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { toast } from "@/components/ui/sonner";
import { errorMessage } from "@/graphql/payload";
import { useSetLiveVersion } from "../api";
import { type AssistantVersion, nextLiveLabel } from "../versions";

interface GoLiveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assistantId: string;
  versions: readonly AssistantVersion[];
  version: AssistantVersion;
  onWentLive: () => void;
}

/** Going live changes the answers in every flow that uses this assistant, so it asks first. */
export function GoLiveDialog({ open, onOpenChange, assistantId, versions, version, onWentLive }: GoLiveDialogProps) {
  const { t } = useTranslation();
  const setLive = useSetLiveVersion(assistantId);
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("assistants.goLive.title", { version: nextLiveLabel(versions, version) })}
      description={
        <Trans i18nKey="assistants.goLive.description" values={{ version: version.label }} components={{ b: <b /> }} />
      }
      confirm={t("assistants.goLive.confirm")}
      pending={setLive.isPending}
      onConfirm={() =>
        setLive.mutate(version.id, {
          onSuccess: () => {
            toast.success(t("assistants.goLive.done"));
            onWentLive();
            onOpenChange(false);
          },
          onError: (error) => toast.error(errorMessage(error, t("assistants.goLive.failed"))),
        })
      }
    />
  );
}
