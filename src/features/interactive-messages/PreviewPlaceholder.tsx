import { useTranslation } from "react-i18next";
import type { MessageType } from "./content";

/** A greyed-out message in the phone while nothing is written yet, so its shape shows before its words. */
export function PreviewPlaceholder({ type }: { type: MessageType }) {
  const { t } = useTranslation();
  const action =
    type === "LOCATION_REQUEST_MESSAGE" ? t("whatsapp.sendLocation") : t("interactiveMessages.preview.button");
  return (
    <div aria-hidden="true" className="flex w-full max-w-64 flex-col gap-1 self-start text-muted-foreground/60">
      <div className="flex flex-col gap-1 rounded-xl rounded-tl-sm bg-chat-inbound px-2.5 pt-2 pb-1.5 text-body-sm shadow-xs">
        {type === "LOCATION_REQUEST_MESSAGE" ? null : <span>{t("interactiveMessages.preview.header")}</span>}
        <span>{t("interactiveMessages.preview.body")}</span>
        {type === "QUICK_REPLY" ? (
          <span className="text-caption">{t("interactiveMessages.preview.footer")}</span>
        ) : null}
      </div>
      <div className="rounded-xl bg-chat-inbound py-2 text-center text-body-sm shadow-xs">{action}</div>
    </div>
  );
}
