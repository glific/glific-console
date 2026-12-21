import { ChevronRightIcon, CopyPlusIcon, EllipsisIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router";
import { ErrorState } from "@/components/ErrorState";
import { Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";
import { useInteractiveMessage, useMessageLanguages } from "../api";
import { DeleteMessageDialog } from "../DeleteMessageDialog";
import { editLink } from "../edit-link";
import { PhonePreview } from "../PhonePreview";
import { TypeLabel } from "../TypeLabel";
import { useDuplicate } from "../use-duplicate";
import { LanguagePicker } from "./LanguagePicker";
import { ListOptions } from "./ListOptions";
import { MessageDetail } from "./MessageDetail";
import { MessageStepper } from "./MessageStepper";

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
  const more = useRef<HTMLButtonElement>(null);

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
      <header className="flex flex-wrap items-center justify-between gap-stack">
        <div className="flex min-w-0 items-center gap-2">
          <nav aria-label={t("breadcrumb.label")}>
            <Link to="/interactive-message" className="text-title text-muted-foreground hover:text-foreground">
              {t("interactiveMessages.title")}
            </Link>
          </nav>
          <ChevronRightIcon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
          <h1 className="truncate text-title">{current.label}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-inline">
          <MessageStepper messageId={current.id} />
          <Button variant="secondary" disabled={duplicate.isPending} onClick={() => duplicate.run(current)}>
            <CopyPlusIcon aria-hidden="true" />
            {t("interactiveMessages.duplicate.action")}
          </Button>
          <Button asChild>
            <Link {...editLink(current.id, `/interactive-message/${current.id}`)}>
              <PencilIcon aria-hidden="true" />
              {t("interactiveMessages.edit")}
            </Link>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <IconButton
                ref={more}
                icon={EllipsisIcon}
                label={t("interactiveMessages.message.more")}
                tooltip={false}
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(more.current)}>
                <Trash2Icon aria-hidden="true" />
                {t("interactiveMessages.delete.action")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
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
              onWrite={(id) => {
                const link = editLink(current.id, `/interactive-message/${current.id}`, id);
                navigate(link.to, { state: link.state });
              }}
            />
          </MessageDetail>
        </dl>
        {content ? (
          <div className="sticky top-0 mx-auto">
            <PhonePreview content={content} showHeader={current.sendWithTitle} phoneClassName="h-160" />
          </div>
        ) : null}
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
