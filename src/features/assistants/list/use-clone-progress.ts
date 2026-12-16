import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/components/ui/sonner";
import { assistantKeys, useCloneStatus } from "../api";

/** Follows one copy at a time, as the server makes it, and says when it's ready or has failed. */
export function useCloneProgress() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [sourceId, setSourceId] = useState<string | null>(null);
  const status = useCloneStatus(sourceId);

  useEffect(() => {
    if (!sourceId || status === "pending") return;
    if (status === "completed") {
      toast.success(t("assistants.clone.done"));
      void queryClient.invalidateQueries({ queryKey: assistantKeys.lists() });
    } else {
      toast.error(t("assistants.clone.failed"));
    }
    setSourceId(null);
  }, [sourceId, status, queryClient, t]);

  return { cloning: sourceId !== null, follow: setSourceId };
}
