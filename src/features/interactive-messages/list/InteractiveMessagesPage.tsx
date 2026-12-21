import { LayoutGridIcon, ListIcon, MessageSquareIcon, SearchXIcon } from "lucide-react";
import { type ReactNode, useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Outlet, useSearchParams } from "react-router";
import { DataTablePagination } from "@/components/data-table";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { HelpTip } from "@/components/HelpTip";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import {
  type InteractiveMessage,
  type Language,
  PAGE_SIZE,
  useInteractiveMessages,
  useMessageLanguages,
  useMessageTags,
} from "../api";
import { MESSAGE_TYPES, type MessageType } from "../content";
import { DeleteMessageDialog } from "../DeleteMessageDialog";
import { useDuplicate } from "../use-duplicate";
import { GallerySkeleton } from "./GallerySkeleton";
import { MessageCard } from "./MessageCard";
import { MessagesTable } from "./MessagesTable";
import { NewMessageLink } from "./NewMessageLink";
import { TagFilter } from "./TagFilter";

type View = "list" | "gallery";
const ALL_TYPES = "all";
// One empty list, so the table's columns don't change identity on each render while the languages load.
const NO_LANGUAGES: Language[] = [];

export function InteractiveMessagesPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [type, setType] = useState<MessageType | null>(null);
  // In the address, so the current app's `?tag=<label>` links keep working.
  const [params, setParams] = useSearchParams();
  const tag = params.get("tag") || null;
  const tags = useMessageTags();
  const tagId = tag ? (tags.data?.find((item) => item.label === tag)?.id ?? null) : null;
  const setTag = (label: string | null) => {
    setParams(label ? { tag: label } : {}, { replace: true });
    setPageIndex(0);
  };
  const [pageIndex, setPageIndex] = useState(0);
  const [view, setView] = useState<View>("list");
  const [deleting, setDeleting] = useState<{ message: InteractiveMessage; from: HTMLElement | null } | null>(null);
  // Stable, so the table's rows (and the menu button focus goes back to) aren't rebuilt on every render.
  const askDelete = useCallback(
    (message: InteractiveMessage, from: HTMLElement | null) => setDeleting({ message, from }),
    [],
  );
  const searchBox = useRef<HTMLInputElement>(null);
  const term = useDebouncedValue(search.trim());
  // A tag in the address waits for the tags, so the list isn't shown unfiltered first.
  const messages = useInteractiveMessages({ term, type, tagId, pageIndex }, !tag || tags.isFetched);
  const languages = useMessageLanguages().data?.languages ?? NO_LANGUAGES;
  const duplicate = useDuplicate();

  const items = messages.data?.items ?? [];
  const total = messages.data?.total ?? 0;
  const filtered = Boolean(term || type || tag);
  const pageCount = Math.ceil(total / PAGE_SIZE);
  // The next row's menu (or the previous one's), which stays when the deleted row goes; the search box if none.
  const focusAfterDelete = (message: InteractiveMessage) => {
    const index = items.findIndex((item) => item.id === message.id);
    const neighbour = items[index + 1] ?? items[index - 1];
    const label =
      neighbour && neighbour.id !== message.id ? t("interactiveMessages.actions", { name: neighbour.label }) : null;
    const menu = label ? document.querySelector<HTMLElement>(`[aria-label="${CSS.escape(label)}"]`) : null;
    return menu ?? searchBox.current;
  };
  const clearFilters = () => {
    setSearch("");
    setType(null);
    setTag(null);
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
        action={<NewMessageLink tag={tag} />}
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
              <MessageCard message={message} languages={languages} onDuplicate={duplicate.run} onDelete={askDelete} />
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
        onDelete={askDelete}
      />
    );
  }

  return (
    <div className="flex flex-col gap-section">
      <PageHeader
        title={
          <span className="flex items-center gap-1">
            {t("interactiveMessages.title")}
            <HelpTip label={t("interactiveMessages.about")}>{t("interactiveMessages.description")}</HelpTip>
          </span>
        }
        actions={<NewMessageLink tag={tag} />}
      />
      <div className="flex flex-col gap-stack">
        <div className="flex flex-wrap items-center gap-inline">
          <SearchInput
            ref={searchBox}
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
          <TagFilter value={tag} onChange={setTag} />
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
      <DeleteMessageDialog
        message={deleting?.message ?? null}
        returnFocus={deleting?.from ?? null}
        focusAfterDelete={focusAfterDelete}
        onClose={() => setDeleting(null)}
      />
      <Outlet />
    </div>
  );
}
