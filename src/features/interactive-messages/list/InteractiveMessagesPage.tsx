import { LayoutGridIcon, ListIcon, MessageSquareIcon, SearchXIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { DataTablePagination } from "@/components/data-table";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { type InteractiveMessage, PAGE_SIZE, useInteractiveMessages, useMessageLanguages } from "../api";
import { MESSAGE_TYPES, type MessageType } from "../content";
import { DeleteMessageDialog } from "../DeleteMessageDialog";
import { useDuplicate } from "../use-duplicate";
import { GallerySkeleton } from "./GallerySkeleton";
import { MessageCard } from "./MessageCard";
import { MessagesTable } from "./MessagesTable";
import { NewMessageLink } from "./NewMessageLink";

type View = "list" | "gallery";
const ALL_TYPES = "all";

export function InteractiveMessagesPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [type, setType] = useState<MessageType | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [view, setView] = useState<View>("list");
  const [deleting, setDeleting] = useState<InteractiveMessage | null>(null);
  const term = useDebouncedValue(search.trim());
  const messages = useInteractiveMessages({ term, type, pageIndex });
  const languages = useMessageLanguages().data?.languages ?? [];
  const duplicate = useDuplicate();

  const items = messages.data?.items ?? [];
  const total = messages.data?.total ?? 0;
  const filtered = Boolean(term || type);
  const pageCount = Math.ceil(total / PAGE_SIZE);
  const clearFilters = () => {
    setSearch("");
    setType(null);
    setPageIndex(0);
  };

  let body: ReactNode;
  if (messages.isError) {
    body = <ErrorState title={t("interactiveMessages.list.error")} onRetry={() => void messages.refetch()} />;
  } else if (!messages.isPending && total === 0 && !filtered) {
    body = (
      <EmptyState
        icon={<MessageSquareIcon />}
        title={t("interactiveMessages.list.empty.title")}
        description={t("interactiveMessages.list.empty.description")}
        action={<NewMessageLink />}
      />
    );
  } else if (!messages.isPending && items.length === 0) {
    body = (
      <EmptyState
        icon={<SearchXIcon />}
        title={t("interactiveMessages.list.noResults.title")}
        description={t("interactiveMessages.list.noResults.description")}
        action={
          <Button variant="outline" onClick={clearFilters}>
            {t("interactiveMessages.list.clearFilters")}
          </Button>
        }
      />
    );
  } else if (view === "gallery") {
    body = messages.isPending ? (
      <GallerySkeleton />
    ) : (
      <div className="flex flex-col gap-stack">
        <ul aria-label={t("interactiveMessages.title")} className="grid gap-stack sm:grid-cols-2 xl:grid-cols-3">
          {items.map((message) => (
            <li key={message.id}>
              <MessageCard message={message} languages={languages} onDuplicate={duplicate.run} onDelete={setDeleting} />
            </li>
          ))}
        </ul>
        <DataTablePagination
          label={t("interactiveMessages.title")}
          pageIndex={pageIndex}
          pageCount={pageCount}
          canPrevious={pageIndex > 0}
          canNext={pageIndex + 1 < pageCount}
          onPrevious={() => setPageIndex(pageIndex - 1)}
          onNext={() => setPageIndex(pageIndex + 1)}
        />
      </div>
    );
  } else {
    body = (
      <MessagesTable
        messages={items}
        languages={languages}
        isLoading={messages.isPending}
        pagination={{ pageIndex, pageSize: PAGE_SIZE }}
        total={total}
        onPageChange={setPageIndex}
        onDuplicate={duplicate.run}
        onDelete={setDeleting}
      />
    );
  }

  return (
    <div className="flex flex-col gap-section">
      <PageHeader
        title={t("interactiveMessages.title")}
        description={t("interactiveMessages.description")}
        actions={<NewMessageLink />}
      />
      <div className="flex flex-col gap-stack">
        <div className="flex flex-wrap items-center gap-inline">
          <SearchInput
            value={search}
            onValueChange={(value) => {
              setSearch(value);
              setPageIndex(0);
            }}
            placeholder={t("interactiveMessages.list.search")}
            className="w-full sm:w-72"
          />
          <Select
            value={type ?? ALL_TYPES}
            onValueChange={(value) => {
              setType(value === ALL_TYPES ? null : (value as MessageType));
              setPageIndex(0);
            }}
          >
            <SelectTrigger aria-label={t("interactiveMessages.columns.type")} className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_TYPES}>{t("interactiveMessages.list.allTypes")}</SelectItem>
              {MESSAGE_TYPES.map((value) => (
                <SelectItem key={value} value={value}>
                  {t(`interactiveMessages.types.${value}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {!messages.isError && total > 0 ? (
            <span className="text-body-sm text-muted-foreground" aria-live="polite">
              {t("interactiveMessages.list.count", { count: total })}
            </span>
          ) : null}
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={view}
            onValueChange={(value) => value && setView(value as View)}
            aria-label={t("interactiveMessages.list.view")}
            className="ml-auto"
          >
            <ToggleGroupItem value="list" aria-label={t("interactiveMessages.list.asList")}>
              <ListIcon aria-hidden="true" />
            </ToggleGroupItem>
            <ToggleGroupItem value="gallery" aria-label={t("interactiveMessages.list.asGallery")}>
              <LayoutGridIcon aria-hidden="true" />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
        {body}
      </div>
      <DeleteMessageDialog message={deleting} onClose={() => setDeleting(null)} />
    </div>
  );
}
