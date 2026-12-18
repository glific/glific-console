import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Media, MediaKind } from "../content";
import { MessageField } from "./MessageField";
import { RequiredMark } from "./RequiredMark";

const KINDS: readonly MediaKind[] = ["image", "video", "document"];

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
    <div className="flex flex-col gap-stack">
      <div className="grid gap-inline sm:grid-cols-3">
        <Field>
          <FieldLabel htmlFor={kindId}>
            {t("interactiveMessages.form.attachmentType")}
            <RequiredMark />
          </FieldLabel>
          <Select
            value={media?.kind ?? ""}
            onValueChange={(value) => onChange({ kind: value as MediaKind, url: media?.url ?? "" }, dynamic)}
          >
            <SelectTrigger id={kindId} aria-required aria-invalid={Boolean(error) && !media} className="w-full">
              <SelectValue placeholder={t("interactiveMessages.form.pickType")} />
            </SelectTrigger>
            <SelectContent>
              {KINDS.map((kind) => (
                <SelectItem key={kind} value={kind}>
                  {t(`interactiveMessages.form.attachmentKinds.${kind}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <MessageField
          className="sm:col-span-2"
          label={t("interactiveMessages.form.attachmentUrl")}
          value={media?.url ?? ""}
          onChange={(url) => onChange({ kind: media?.kind ?? "image", url: url.trim() }, dynamic)}
          required
          placeholder="https://"
          hint={dynamic ? t("interactiveMessages.form.dynamicHint") : t("interactiveMessages.form.publicLink")}
          error={error}
        />
      </div>
      <Field orientation="horizontal">
        <Checkbox id={dynamicId} checked={dynamic} onCheckedChange={(checked) => onChange(media, checked === true)} />
        <FieldLabel htmlFor={dynamicId} className="font-normal">
          {t("interactiveMessages.form.dynamic")}
        </FieldLabel>
      </Field>
    </div>
  );
}
