import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { ErrorState } from "@/components/ErrorState";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useInteractiveMessage, useMessageLanguages, useMessageTags } from "../api";
import type { ReturnTo } from "../edit-link";
import { formFromMessage, newForm } from "./form-state";
import { MessageEditor } from "./MessageEditor";

/**
 * `/interactive-message/add` and `/interactive-message/:id/edit`, both over the list as in the current app, whose links
 * keep working; `?language=<id>` opens that language's tab. Closing returns to where the form was opened from.
 */
export function MessageFormDialog() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { messageId } = useParams();
  const [params] = useSearchParams();
  const message = useInteractiveMessage(messageId);
  const languages = useMessageLanguages();
  // `?tag=<label>`: a new message from a list filtered by tag starts with that tag, as in the current app.
  const tagLabel = messageId ? null : params.get("tag");
  const tags = useMessageTags();
  const from = (useLocation().state as ReturnTo | null)?.from;
  const list = `/interactive-message${tagLabel ? `?${params}` : ""}`;
  const close = () => navigate(from ?? list);
  // Replaces the form in history, so Back after saving doesn't reopen it. A new message opens on its own page.
  const saved = (id: string) => navigate(messageId ? (from ?? list) : `/interactive-message/${id}`, { replace: true });

  const failed = (messageId && message.isError) || languages.isError;
  const loading = (messageId && message.isPending) || languages.isPending || (tagLabel && tags.isPending);
  const title = message.data
    ? t("interactiveMessages.form.editTitle", { name: message.data.label })
    : t("interactiveMessages.form.newTitle");

  let body: ReactNode;
  if (failed) {
    body = (
      <ErrorState
        title={t("interactiveMessages.message.error")}
        onRetry={() => {
          void message.refetch();
          void languages.refetch();
        }}
      />
    );
  } else if (loading || !languages.data) {
    // Nothing until it's ready: the form then opens as one dialog, and focus lands in it.
    return null;
  } else if (messageId && !message.data) {
    body = (
      <ErrorState
        title={t("interactiveMessages.message.notFound")}
        description={t("interactiveMessages.message.notFoundDescription")}
      />
    );
  } else {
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
        title={title}
        onClose={close}
        onSaved={saved}
      />
    );
  }

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="flex flex-col sm:max-w-6xl">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className="sr-only">{title}</DialogDescription>
        {body}
      </DialogContent>
    </Dialog>
  );
}
