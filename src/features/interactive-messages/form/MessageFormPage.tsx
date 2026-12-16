import { useTranslation } from "react-i18next";
import { Link, useParams, useSearchParams } from "react-router";
import { ErrorState } from "@/components/ErrorState";
import { Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import { useInteractiveMessage, useMessageLanguages, useMessageTags } from "../api";
import { formFromMessage, newForm } from "./form-state";
import { MessageEditor } from "./MessageEditor";

/** `/interactive-message/add` and `/interactive-message/:id/edit`; `?language=<id>` opens that language's tab. */
export function MessageFormPage() {
  const { t } = useTranslation();
  const { messageId } = useParams();
  const [params] = useSearchParams();
  const message = useInteractiveMessage(messageId);
  const languages = useMessageLanguages();
  // `?tag=<label>`: a new message from a list filtered by tag starts with that tag, as in the current app.
  const tagLabel = messageId ? null : params.get("tag");
  const tags = useMessageTags();

  if ((messageId && message.isError) || languages.isError) {
    return (
      <ErrorState
        title={t("interactiveMessages.message.error")}
        onRetry={() => {
          void message.refetch();
          void languages.refetch();
        }}
      />
    );
  }
  if ((messageId && message.isPending) || languages.isPending || (tagLabel && tags.isPending)) {
    return (
      <div className="flex justify-center p-section">
        <Spinner />
      </div>
    );
  }
  if (messageId && !message.data) {
    return (
      <ErrorState
        title={t("interactiveMessages.message.notFound")}
        description={t("interactiveMessages.message.notFoundDescription")}
        action={
          <Button variant="outline" asChild>
            <Link to="/interactive-message">{t("interactiveMessages.message.back")}</Link>
          </Button>
        }
      />
    );
  }

  const list = languages.data.languages;
  const existing = message.data ?? null;
  const baseLanguageId = existing?.languageId ?? languages.data.defaultId ?? list[0]?.id ?? "";
  const requested = params.get("language");
  const startLanguageId = requested && list.some((l) => l.id === requested) ? requested : baseLanguageId;
  // The message's own language leads the tabs, so it's the one translated from.
  const ordered = [...list].sort((a, b) => Number(b.id === baseLanguageId) - Number(a.id === baseLanguageId));

  return (
    <MessageEditor
      key={existing?.id ?? "new"}
      messageId={existing?.id ?? null}
      initial={
        existing
          ? formFromMessage(existing)
          : { ...newForm(baseLanguageId), tagId: tags.data?.find((tag) => tag.label === tagLabel)?.id ?? null }
      }
      baseLanguageId={baseLanguageId}
      languages={ordered}
      startLanguageId={startLanguageId}
      title={
        existing
          ? t("interactiveMessages.form.editTitle", { name: existing.label })
          : t("interactiveMessages.form.newTitle")
      }
    />
  );
}
