import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { IconButton } from "@/components/ui/icon-button";
import { useMessageOrder } from "../api";

/** "3 of 9", with the previous and next message in the list's order. */
export function MessageStepper({ messageId }: { messageId: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const order = useMessageOrder().data ?? [];
  const index = order.indexOf(messageId);
  if (index < 0) return null;
  const previous = order[index - 1];
  const next = order[index + 1];
  return (
    <div className="flex items-center gap-1">
      <span className="px-1 text-body-sm text-muted-foreground tabular-nums">
        {t("interactiveMessages.message.position", { position: index + 1, total: order.length })}
      </span>
      <IconButton
        icon={ChevronUpIcon}
        label={t("interactiveMessages.message.previous")}
        disabled={!previous}
        onClick={() => previous && navigate(`/interactive-message/${previous}`)}
      />
      <IconButton
        icon={ChevronDownIcon}
        label={t("interactiveMessages.message.next")}
        disabled={!next}
        onClick={() => next && navigate(`/interactive-message/${next}`)}
      />
    </div>
  );
}
