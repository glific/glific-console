import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Media, MediaKind } from "../content";
import { MessageField } from "./MessageField";

const KINDS: readonly MediaKind[] = ["image", "video", "document"];
const NONE = "none";

interface AttachmentFieldsProps {
  media: Media | null;
  dynamic: boolean;
  error: string | undefined;
  onChange: (media: Media | null, dynamic: boolean) => void;
}

/** An image, video or document link above the message; the same file in every language. */
export function AttachmentFields({ media, dynamic, error, onChange }: AttachmentFieldsProps) {
  const { t } = useTranslation();
  const kindId = useId();
  const dynamicId = useId();
  return (
    <>
      <Field>
        <FieldLabel htmlFor={kindId}>
          {t("interactiveMessages.form.attachment")}
          <span className="font-normal text-muted-foreground">{t("interactiveMessages.form.optional")}</span>
        </FieldLabel>
        <Select
          value={media?.kind ?? NONE}
          onValueChange={(value) =>
            onChange(value === NONE ? null : { kind: value as MediaKind, url: media?.url ?? "" }, dynamic)
          }
        >
          <SelectTrigger id={kindId} className="w-full sm:w-60">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>{t("interactiveMessages.form.noAttachment")}</SelectItem>
            {KINDS.map((kind) => (
              <SelectItem key={kind} value={kind}>
                {t(`interactiveMessages.form.attachmentKinds.${kind}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      {media ? (
        <>
          <MessageField
            label={t("interactiveMessages.form.attachmentUrl")}
            value={media.url}
            onChange={(url) => onChange({ ...media, url: url.trim() }, dynamic)}
            required
            placeholder="https://"
            hint={dynamic ? t("interactiveMessages.form.dynamicHint") : undefined}
            error={error}
          />
          <Field orientation="horizontal">
            <Checkbox
              id={dynamicId}
              checked={dynamic}
              onCheckedChange={(checked) => onChange(media, checked === true)}
            />
            <FieldLabel htmlFor={dynamicId} className="font-normal">
              {t("interactiveMessages.form.dynamic")}
            </FieldLabel>
          </Field>
        </>
      ) : null}
    </>
  );
}
