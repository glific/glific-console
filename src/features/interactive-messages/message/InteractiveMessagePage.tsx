import { CopyPlusIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router";
import { ErrorState } from "@/components/ErrorState";
import { PageHeader } from "@/components/PageHeader";
import { Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import { useInteractiveMessage, useMessageLanguages } from "../api";
import { DeleteMessageDialog } from "../DeleteMessageDialog";
import { PhonePreview } from "../PhonePreview";
import { TypeLabel } from "../TypeLabel";
import { useDuplicate } from "../use-duplicate";
import { LanguagePicker } from "./LanguagePicker";
import { ListOptions } from "./ListOptions";
import { MessageDetail } from "./MessageDetail";

/** A message as the contact sees it, in each language it's written in, with what it is and what to do with it. */
export function InteractiveMessagePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { messageId } = useParams();
  const message = useInteractiveMessage(messageId);
  const languages = useMessageLanguages();
  const duplicate = useDuplicate();
  const [deleting, setDeleting] = useState<HTMLElement | null>(null);
  const [languageId, setLanguageId] = useState<string | null>(null);

  if (message.isError || languages.isError) {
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
  if (message.isPending || languages.isPending) {
    return (
      <div className="flex justify-center p-section">
        <Spinner />
      </div>
    );
  }
  if (!message.data) {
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

  const current = message.data;
  const shownLanguage = languageId ?? current.languageId ?? languages.data.defaultId;
  const content = (shownLanguage && current.translations.get(shownLanguage)) || current.content;

  return (
    <div className="flex flex-col gap-section">
      <PageHeader
        breadcrumbs={[
          { label: t("interactiveMessages.title"), destination: { to: "/interactive-message", end: true } },
        ]}
        title={current.label}
        actions={
          <>
            <Button variant="outline" onClick={(event) => setDeleting(event.currentTarget)}>
              <Trash2Icon aria-hidden="true" />
              {t("interactiveMessages.delete.action")}
            </Button>
            <Button variant="outline" disabled={duplicate.isPending} onClick={() => duplicate.run(current)}>
              <CopyPlusIcon aria-hidden="true" />
              {t("interactiveMessages.duplicate.action")}
            </Button>
            <Button asChild>
              <Link to={`/interactive-message/${current.id}/edit`}>
                <PencilIcon aria-hidden="true" />
                {t("interactiveMessages.edit")}
              </Link>
            </Button>
          </>
        }
      />
      <div className="flex flex-wrap items-start gap-section">
        <dl className="flex min-w-72 max-w-xl flex-1 flex-col">
          <MessageDetail label={t("interactiveMessages.columns.type")}>
            <TypeLabel type={current.type} content={current.content} />
          </MessageDetail>
          {content?.type === "LIST" ? (
            <MessageDetail label={t("interactiveMessages.message.options")}>
              <ListOptions sections={content.sections} />
            </MessageDetail>
          ) : null}
          {current.tag ? (
            <MessageDetail label={t("interactiveMessages.message.tag")}>{current.tag.label}</MessageDetail>
          ) : null}
          <MessageDetail label={t("interactiveMessages.columns.languages")}>
            <LanguagePicker
              message={current}
              languages={languages.data.languages}
              value={shownLanguage}
              onChange={setLanguageId}
              onWrite={(id) => navigate(`/interactive-message/${current.id}/edit?language=${id}`)}
            />
          </MessageDetail>
        </dl>
        {content ? <PhonePreview content={content} showHeader={current.sendWithTitle} /> : null}
      </div>
      <DeleteMessageDialog
        message={deleting ? current : null}
        returnFocus={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={() => navigate("/interactive-message", { replace: true })}
      />
    </div>
  );
}
