import { CircleAlertIcon, PlusIcon, XIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { UnsavedChangesGuard } from "@/components/form/UnsavedChangesGuard";
import { Spinner } from "@/components/Spinner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { IconButton } from "@/components/ui/icon-button";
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
import { OptionalPart } from "./OptionalPart";
import { QuickReplyFields } from "./QuickReplyFields";
import { ReferenceLanguage } from "./reference-language";
import { TagField } from "./TagField";
import { TypeChooser } from "./TypeChooser";
import { type FormErrors, gapsOf, languageWithError, validate } from "./validate";

const NAME_FIELD = "interactive-message-name";
const GAPS_SUMMARY = "interactive-message-gaps";

interface MessageEditorProps {
  /** Null for a new message. */
  messageId: string | null;
  initial: MessageForm;
  /** The language the message is saved in; other languages are its translations. */
  baseLanguageId: string;
  languages: readonly Language[];
  startLanguageId: string;
  title: string;
  onClose: () => void;
}

export function MessageEditor({
  messageId,
  initial,
  baseLanguageId,
  languages,
  startLanguageId,
  title,
  onClose,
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
  // Bumped by a Save that found gaps, to take focus to the first one once its tab shows.
  const [gapsFound, setGapsFound] = useState(0);
  // The Optional section's parts start open when there's something in them.
  const [parts, setParts] = useState(() => ({
    footer: Object.values(initial.texts).some((text) => text.footer),
    attachment: Boolean(initial.media),
    tag: Boolean(initial.tagId),
  }));

  const isBase = languageId === baseLanguageId;
  const shape = form.texts[baseLanguageId] ?? emptyText();
  const text = isBase ? shape : alignText(form.texts[languageId], shape);
  const reference = isBase ? null : shape;
  const shownErrors: FormErrors = {
    ...(showErrors ? validate(form, baseLanguageId, t, { attachmentAdded: parts.attachment }) : {}),
    ...(mediaError ? { media: mediaError } : {}),
  };
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);
  const prefix = languageId;

  // After the dialog has placed focus on its first control. Opened on a translation, start at that language's first
  // field, so typing doesn't rename the message.
  // biome-ignore lint/correctness/useExhaustiveDependencies: only where the form opens.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const first =
        startLanguageId === baseLanguageId
          ? document.getElementById(NAME_FIELD)
          : document.querySelector<HTMLElement>('[role="tabpanel"][data-state="active"] :is(input, textarea)');
      first?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (gapsFound === 0) return;
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
    const first = dialog?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? document.getElementById(GAPS_SUMMARY);
    first?.focus();
  }, [gapsFound]);

  // Leaving waits for the render after saving, so the unsaved-changes guard sees the form as saved.
  useEffect(() => {
    // Replaces the form in history, so Back after saving doesn't reopen a blank New form.
    if (savedId && !dirty) navigate(`/interactive-message/${savedId}`, { replace: true });
  }, [savedId, dirty, navigate]);

  const setText = (next: typeof text) =>
    setForm((current) => ({ ...current, texts: { ...current.texts, [languageId]: next } }));

  const submit = async () => {
    const found = validate(form, baseLanguageId, t, { attachmentAdded: parts.attachment });
    setShowErrors(true);
    if (Object.keys(found).length > 0) {
      const at = languageWithError(found, baseLanguageId);
      if (at) setLanguageId(at);
      setGapsFound((count) => count + 1);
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
        setGapsFound((count) => count + 1);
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
  const found = showErrors ? gapsOf(form, baseLanguageId, t, { attachmentAdded: parts.attachment }) : [];
  const gaps = mediaError && !found.includes("attachment") ? [...found, "attachment" as const] : found;
  const withErrors = new Set(
    Object.keys(shownErrors).flatMap((key) => (key === "media" ? [] : [key.split(".")[0] ?? ""])),
  );
  const content = contentOf(form, text);
  const languageName = (id: string) => languages.find((language) => language.id === id)?.label ?? "";
  const quickReply = form.type === "QUICK_REPLY";
  const canAdd = {
    footer: quickReply && !parts.footer,
    attachment: quickReply && !parts.attachment,
    tag: !parts.tag,
  };
  const setBase = (next: Partial<typeof shape>) =>
    setForm((current) => ({
      ...current,
      texts: { ...current.texts, [baseLanguageId]: { ...(current.texts[baseLanguageId] ?? emptyText()), ...next } },
    }));

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="top-6 bottom-6 flex translate-y-0 flex-col gap-0 p-0 sm:max-w-6xl"
      >
        <form
          noValidate
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <header className="flex flex-wrap items-center justify-between gap-inline border-b px-6 py-4">
            <DialogTitle className="text-heading">{title}</DialogTitle>
            <DialogDescription className="sr-only">{t("interactiveMessages.form.requiredNote")}</DialogDescription>
            <div className="flex items-center gap-inline">
              <Button type="button" variant="secondary" onClick={onClose} disabled={busy}>
                {t("interactiveMessages.cancel")}
              </Button>
              <Button type="submit" disabled={busy} aria-busy={busy}>
                {busy ? <Spinner size="sm" className="text-current" /> : null}
                {checking ? t("interactiveMessages.form.checkingLink") : t("interactiveMessages.form.save")}
              </Button>
              <IconButton icon={XIcon} label={t("common.close")} onClick={onClose} disabled={busy} />
            </div>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="flex flex-wrap items-start gap-section px-6 py-5">
              <ReferenceLanguage.Provider value={languageName(baseLanguageId)}>
                <div className="flex max-w-2xl min-w-72 flex-1 flex-col gap-section">
                  {gaps.length > 0 ? (
                    <Alert
                      id={GAPS_SUMMARY}
                      tabIndex={-1}
                      variant="destructive"
                      className="scroll-mt-6 border-destructive/20 bg-destructive/10"
                    >
                      <CircleAlertIcon aria-hidden="true" />
                      <AlertDescription>
                        {t("interactiveMessages.form.gaps", {
                          gaps: gaps.map((gap) => t(`interactiveMessages.form.gap.${gap}`)).join(", "),
                        })}
                      </AlertDescription>
                    </Alert>
                  ) : null}
                  <p className="text-body-sm text-muted-foreground">
                    <span aria-hidden="true" className="text-destructive">
                      *{" "}
                    </span>
                    {t("interactiveMessages.form.requiredNote")}
                  </p>
                  <TypeChooser
                    value={form.type}
                    disabled={messageId !== null}
                    onChange={(type) => setForm((current) => ({ ...current, type }))}
                  />
                  <div className="flex flex-col gap-stack border-t pt-section">
                    <MessageField
                      id={NAME_FIELD}
                      label={t("interactiveMessages.form.name")}
                      placeholder={t("interactiveMessages.form.namePlaceholder")}
                      hint={t("interactiveMessages.form.nameHint")}
                      value={shape.title}
                      onChange={(value) => setBase({ title: value })}
                      limit={LIMITS.title}
                      required
                      error={shownErrors[`${baseLanguageId}.title`]}
                    />
                    {form.type !== "LOCATION_REQUEST_MESSAGE" && !(quickReply && form.media) ? (
                      <Field orientation="horizontal">
                        <Checkbox
                          id="send-with-title"
                          checked={form.sendWithTitle}
                          onCheckedChange={(checked) =>
                            setForm((current) => ({ ...current, sendWithTitle: checked === true }))
                          }
                        />
                        <FieldLabel htmlFor="send-with-title" className="font-normal">
                          {t("interactiveMessages.form.sendWithTitle")}
                        </FieldLabel>
                      </Field>
                    ) : null}
                  </div>
                  <LanguageTabs
                    languages={languages}
                    value={languageId}
                    onChange={setLanguageId}
                    written={new Set(writtenLanguages(form, baseLanguageId))}
                    withErrors={withErrors}
                  >
                    {isBase ? null : (
                      <p className="text-body-sm text-muted-foreground">
                        {t("interactiveMessages.form.translatingHint", { language: languageName(baseLanguageId) })}
                      </p>
                    )}
                    {!isBase && translatedTitleSent(form) ? (
                      <MessageField
                        label={t("interactiveMessages.form.title")}
                        value={text.title}
                        onChange={(value) => setText({ ...text, title: value })}
                        limit={LIMITS.title}
                        required
                        reference={reference?.title}
                        error={shownErrors[`${prefix}.title`]}
                      />
                    ) : null}
                    <section className="flex flex-col gap-stack">
                      <h3 className="text-subheading">{t("interactiveMessages.form.messageSection")}</h3>
                      <MessageField
                        label={t("interactiveMessages.form.body")}
                        placeholder={t("interactiveMessages.form.bodyPlaceholder", {
                          language: languageName(languageId),
                        })}
                        value={text.body}
                        onChange={(value) => setText({ ...text, body: value })}
                        limit={LIMITS.body}
                        required={!bodyOptional(form)}
                        multiline
                        formatting
                        reference={reference?.body}
                        error={shownErrors[`${prefix}.body`]}
                      />
                      {quickReply ? (
                        <QuickReplyFields
                          text={text}
                          reference={reference}
                          errors={shownErrors}
                          prefix={prefix}
                          onChange={setText}
                        />
                      ) : null}
                      {form.type === "LIST" ? (
                        <ListFields
                          text={text}
                          reference={reference}
                          errors={shownErrors}
                          prefix={prefix}
                          onChange={setText}
                        />
                      ) : null}
                    </section>
                    {isBase || (quickReply && parts.footer) ? (
                      <section className="flex flex-col gap-section border-t pt-section">
                        <h3 className="text-subheading">{t("interactiveMessages.form.optionalSection")}</h3>
                        {quickReply && parts.footer ? (
                          <OptionalPart
                            title={t("interactiveMessages.form.footer")}
                            onRemove={
                              isBase
                                ? () => {
                                    setParts((current) => ({ ...current, footer: false }));
                                    setForm((current) => ({
                                      ...current,
                                      texts: Object.fromEntries(
                                        Object.entries(current.texts).map(([id, value]) => [
                                          id,
                                          { ...value, footer: "" },
                                        ]),
                                      ),
                                    }));
                                  }
                                : undefined
                            }
                          >
                            <MessageField
                              label={languageName(languageId)}
                              placeholder={t("interactiveMessages.form.footerPlaceholder")}
                              value={text.footer}
                              onChange={(footer) => setText({ ...text, footer })}
                              limit={LIMITS.footer}
                              reference={reference?.footer}
                              error={shownErrors[`${prefix}.footer`]}
                            />
                          </OptionalPart>
                        ) : null}
                        {isBase && quickReply && parts.attachment ? (
                          <OptionalPart
                            title={t("interactiveMessages.form.attachment")}
                            onRemove={() => {
                              setParts((current) => ({ ...current, attachment: false }));
                              setMediaError(null);
                              setForm((current) => ({ ...current, media: null, dynamicMedia: false }));
                            }}
                          >
                            <AttachmentFields
                              media={form.media}
                              dynamic={form.dynamicMedia}
                              error={shownErrors.media}
                              onChange={(media, dynamicMedia) => {
                                setMediaError(null);
                                setForm((current) => ({ ...current, media, dynamicMedia }));
                              }}
                            />
                          </OptionalPart>
                        ) : null}
                        {isBase && parts.tag ? (
                          <OptionalPart
                            title={t("interactiveMessages.form.tag")}
                            onRemove={() => {
                              setParts((current) => ({ ...current, tag: false }));
                              setForm((current) => ({ ...current, tagId: null }));
                            }}
                          >
                            <TagField
                              value={form.tagId}
                              onChange={(tagId) => setForm((current) => ({ ...current, tagId }))}
                            />
                          </OptionalPart>
                        ) : null}
                        {isBase && (canAdd.footer || canAdd.attachment || canAdd.tag) ? (
                          <div className="flex flex-wrap gap-inline">
                            {(["footer", "attachment", "tag"] as const)
                              .filter((part) => canAdd[part])
                              .map((part) => (
                                <Button
                                  key={part}
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setParts((current) => ({ ...current, [part]: true }))}
                                >
                                  <PlusIcon aria-hidden="true" />
                                  {t(`interactiveMessages.form.add.${part}`)}
                                </Button>
                              ))}
                          </div>
                        ) : null}
                      </section>
                    ) : null}
                  </LanguageTabs>
                </div>
              </ReferenceLanguage.Provider>
              <div className="sticky top-0 mx-auto">
                <PhonePreview content={content} showHeader={form.sendWithTitle} captioned />
              </div>
            </div>
          </div>
        </form>
        <UnsavedChangesGuard when={dirty && !save.isPending} />
      </DialogContent>
    </Dialog>
  );
}
