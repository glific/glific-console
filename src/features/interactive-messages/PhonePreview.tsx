import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { WhatsAppPreview } from "@/components/whatsapp";
import { useOrganization } from "@/features/organization/organization";
import { cn } from "@/lib/utils";
import type { MessageContent } from "./content";
import { MessagePreview } from "./MessagePreview";

interface PhonePreviewProps {
  content: MessageContent;
  showHeader: boolean;
  /** "What the contact sees" above the phone, where it sits beside a form. */
  captioned?: boolean;
  /** Sizes the phone, e.g. to fill the page beside a message's details. */
  phoneClassName?: string;
}

/** The message on a phone; a list can also be shown open, as the contact sees it after a tap. */
export function PhonePreview({ content, showHeader, captioned = false, phoneClassName }: PhonePreviewProps) {
  const { t } = useTranslation();
  const organization = useOrganization().data;
  const [listOpen, setListOpen] = useState(false);
  return (
    <div className="flex flex-col items-center gap-stack">
      {captioned ? (
        <p className="text-body-sm text-muted-foreground">{t("interactiveMessages.preview.caption")}</p>
      ) : null}
      <WhatsAppPreview
        businessName={organization?.name ?? t("interactiveMessages.preview.business")}
        className={cn(phoneClassName)}
      >
        <MessagePreview content={content} showHeader={showHeader} listOpen={listOpen} />
      </WhatsAppPreview>
      {content.type === "LIST" ? (
        <div className="flex items-center gap-2">
          <Switch id="preview-list-open" checked={listOpen} onCheckedChange={setListOpen} />
          <Label htmlFor="preview-list-open">{t("interactiveMessages.preview.showListOpen")}</Label>
        </div>
      ) : null}
    </div>
  );
}
