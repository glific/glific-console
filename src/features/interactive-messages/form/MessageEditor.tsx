import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { UnsavedChangesGuard } from "@/components/form/UnsavedChangesGuard";
import { PageHeader } from "@/components/PageHeader";
import { Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { toast } from "@/components/ui/sonner";
import { errorMessage } from "@/graphql/payload";
import { checkMediaUrl, type Language, useSaveMessage } from "../api";
import { PhonePreview } from "../PhonePreview";
import { AttachmentFields } from "./AttachmentFields";
import {
  alignText,
  bodyOptional,
  contentOf,
  emptyText,
  LIMITS,
  type MessageForm,
  toInput,
  translatedTitleSent,
  writtenLanguages,
} from "./form-state";
import { LanguageTabs } from "./LanguageTabs";
import { ListFields } from "./ListFields";
import { MessageField } from "./MessageField";
import { QuickReplyFields } from "./QuickReplyFields";
import { TagField } from "./TagField";
import { TypeChooser } from "./TypeChooser";
import { type FormErrors, languageWithError, validate } from "./validate";

interface MessageEditorProps {
  /** Null for a new message. */
  messageId: string | null;
  initial: MessageForm;
  /** The language the message is saved in; other languages are its translations. */
  baseLanguageId: string;
  languages: readonly Language[];
  startLanguageId: string;
  title: string;
}

export function MessageEditor({
  messageId,
  initial,
  baseLanguageId,
  languages,
  startLanguageId,
  title,
}: MessageEditorProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const save = useSaveMessage(messageId);
  const [form, setForm] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [languageId, setLanguageId] = useState(startLanguageId);
  // Errors show once Save is pressed, then follow the form as it's edited, so fixing a field clears its message.
  const [showErrors, setShowErrors] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);

  const isBase = languageId === baseLanguageId;
  const shape = form.texts[baseLanguageId] ?? emptyText();
  const text = isBase ? shape : alignText(form.texts[languageId], shape);
  const reference = isBase ? null : shape;
  const shownErrors: FormErrors = {
    ...(showErrors ? validate(form, baseLanguageId, t) : {}),
    ...(mediaError ? { media: mediaError } : {}),
  };
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);
  const prefix = languageId;

  // Leaving waits for the render after saving, so the unsaved-changes guard sees the form as saved.
  useEffect(() => {
    // Replaces the form in history, so Back after saving doesn't reopen a blank New form.
    if (savedId && !dirty) navigate(`/interactive-message/${savedId}`, { replace: true });
  }, [savedId, dirty, navigate]);

  const setText = (next: typeof text) =>
    setForm((current) => ({ ...current, texts: { ...current.texts, [languageId]: next } }));

  const submit = async () => {
    const found = validate(form, baseLanguageId, t);
    setShowErrors(true);
    if (Object.keys(found).length > 0) {
      const at = languageWithError(found, baseLanguageId);
      if (at) setLanguageId(at);
      toast.error(t("interactiveMessages.form.fixErrors"));
      return;
    }
    if (form.type === "QUICK_REPLY" && form.media && !form.dynamicMedia) {
      setChecking(true);
      const check = await checkMediaUrl(form.media.url, form.media.kind).catch(() => ({ valid: true, message: null }));
      setChecking(false);
      if (!check.valid) {
        // The attachment is on the default language's tab; show it there, and say why nothing saved.
        setLanguageId(baseLanguageId);
        setMediaError(check.message ?? t("interactiveMessages.errors.mediaInvalid"));
        toast.error(t("interactiveMessages.form.fixErrors"));
        return;
      }
    }
    try {
      const result = await save.mutateAsync(toInput(form, baseLanguageId));
      if (result.notice) toast.warning(result.notice);
      toast.success(t(messageId ? "interactiveMessages.form.updated" : "interactiveMessages.form.created"));
      setSaved(form);
      setSavedId(result.id);
    } catch (error) {
      toast.error(errorMessage(error, t("interactiveMessages.form.saveFailed")));
    }
  };

  const busy = checking || save.isPending;
  const withErrors = new Set(
    Object.keys(shownErrors).flatMap((key) => (key === "media" ? [] : [key.split(".")[0] ?? ""])),
  );
  const content = contentOf(form, text);

  return (
    <form
      noValidate
      className="flex flex-col gap-section"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <PageHeader
        breadcrumbs={[
          { label: t("interactiveMessages.title"), destination: { to: "/interactive-message", end: true } },
        ]}
        title={title}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              // Not history back: opened from a link or a new tab, that would leave the app.
              onClick={() => navigate(messageId ? `/interactive-message/${messageId}` : "/interactive-message")}
              disabled={busy}
            >
              {t("interactiveMessages.cancel")}
            </Button>
            <Button type="submit" disabled={busy} aria-busy={busy}>
              {busy ? <Spinner size="sm" className="text-current" /> : null}
              {checking ? t("interactiveMessages.form.checkingLink") : t("interactiveMessages.form.save")}
            </Button>
          </>
        }
      />
      <div className="flex flex-wrap items-start gap-section">
        <FieldGroup className="max-w-2xl min-w-72 flex-1">
          <TypeChooser
            value={form.type}
            disabled={messageId !== null}
            onChange={(type) => setForm((current) => ({ ...current, type }))}
          />
          <LanguageTabs
            languages={languages}
            value={languageId}
            onChange={setLanguageId}
            written={new Set(writtenLanguages(form, baseLanguageId))}
            withErrors={withErrors}
          />
          {isBase || translatedTitleSent(form) ? (
            <MessageField
              label={t("interactiveMessages.form.title")}
              hint={isBase ? t("interactiveMessages.form.titleHint") : undefined}
              value={text.title}
              onChange={(value) => setText({ ...text, title: value })}
              limit={LIMITS.title}
              required
              reference={reference?.title}
              error={shownErrors[`${prefix}.title`]}
            />
          ) : null}
          {form.type !== "LOCATION_REQUEST_MESSAGE" && !(form.type === "QUICK_REPLY" && form.media) ? (
            <Field orientation="horizontal">
              <Checkbox
                id="send-with-title"
                checked={form.sendWithTitle}
                onCheckedChange={(checked) => setForm((current) => ({ ...current, sendWithTitle: checked === true }))}
              />
              <FieldLabel htmlFor="send-with-title" className="font-normal">
                {t("interactiveMessages.form.sendWithTitle")}
              </FieldLabel>
            </Field>
          ) : null}
          <MessageField
            label={t("interactiveMessages.form.body")}
            value={text.body}
            onChange={(value) => setText({ ...text, body: value })}
            required={!bodyOptional(form)}
            multiline
            reference={reference?.body}
            error={shownErrors[`${prefix}.body`]}
          />
          {form.type === "QUICK_REPLY" ? (
            <QuickReplyFields
              text={text}
              reference={reference}
              errors={shownErrors}
              prefix={prefix}
              onChange={setText}
            />
          ) : null}
          {form.type === "LIST" ? (
            <ListFields text={text} reference={reference} errors={shownErrors} prefix={prefix} onChange={setText} />
          ) : null}
          {form.type === "QUICK_REPLY" && isBase ? (
            <AttachmentFields
              media={form.media}
              dynamic={form.dynamicMedia}
              error={shownErrors.media}
              onChange={(media, dynamicMedia) => {
                setMediaError(null);
                setForm((current) => ({ ...current, media, dynamicMedia }));
              }}
            />
          ) : null}
          {isBase ? (
            <TagField value={form.tagId} onChange={(tagId) => setForm((current) => ({ ...current, tagId }))} />
          ) : null}
        </FieldGroup>
        <div className="sticky top-0">
          <PhonePreview content={content} showHeader={form.sendWithTitle} />
        </div>
      </div>
      <UnsavedChangesGuard when={dirty && !save.isPending} />
    </form>
  );
}
