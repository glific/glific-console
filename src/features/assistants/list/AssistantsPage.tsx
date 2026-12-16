import { BookOpenIcon, BotIcon, SearchXIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { SearchInput } from "@/components/ui/search-input";
import { PageSections } from "@/features/shell";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { type AssistantSummary, useAssistants } from "../api";
import { ASSISTANTS_HELP_URL } from "../help";
import { AssistantCard } from "./AssistantCard";
import { AssistantCardSkeleton } from "./AssistantCardSkeleton";
import { CloneAssistantDialog } from "./CloneAssistantDialog";
import { DeleteAssistantDialog } from "./DeleteAssistantDialog";
import { NewAssistantLink } from "./NewAssistantLink";
import { useCloneProgress } from "./use-clone-progress";

const SKELETONS = ["a", "b", "c", "d"];

export function AssistantsPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const term = useDebouncedValue(search.trim());
  const assistants = useAssistants(term);
  const [cloning, setCloning] = useState<AssistantSummary | null>(null);
  const [deleting, setDeleting] = useState<AssistantSummary | null>(null);
  const cloneProgress = useCloneProgress();

  const items = assistants.data?.pages.flatMap((page) => page.items) ?? [];
  const total = assistants.data?.pages[0]?.total ?? 0;

  let body: ReactNode;
  if (assistants.isError) {
    body = <ErrorState title={t("assistants.list.error")} onRetry={() => void assistants.refetch()} />;
  } else if (assistants.isPending) {
    body = (
      <ul aria-busy="true" aria-label={t("assistants.list.label")} className="grid gap-stack md:grid-cols-2">
        {SKELETONS.map((key) => (
          <li key={key}>
            <AssistantCardSkeleton />
          </li>
        ))}
      </ul>
    );
  } else if (total === 0 && !term) {
    body = (
      <EmptyState
        icon={<BotIcon />}
        title={t("assistants.list.empty.title")}
        description={t("assistants.list.empty.description")}
        action={<NewAssistantLink />}
      />
    );
  } else if (items.length === 0) {
    body = (
      <EmptyState
        icon={<SearchXIcon />}
        title={t("assistants.list.noResults.title")}
        description={t("assistants.list.noResults.description")}
      />
    );
  } else {
    body = (
      <div className="flex flex-col gap-stack">
        <ul aria-label={t("assistants.list.label")} className="grid gap-stack md:grid-cols-2">
          {items.map((assistant) => (
            <li key={assistant.id}>
              <AssistantCard
                assistant={assistant}
                onClone={setCloning}
                onDelete={setDeleting}
                copying={cloneProgress.cloning}
              />
            </li>
          ))}
        </ul>
        {assistants.hasNextPage ? (
          <Button
            variant="outline"
            className="self-center"
            disabled={assistants.isFetchingNextPage}
            onClick={() => void assistants.fetchNextPage()}
          >
            {t("assistants.list.more")}
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-section">
      <PageHeader
        title={t("assistants.list.title")}
        description={t("assistants.list.description")}
        sections={<PageSections section="ai" />}
        actions={
          <>
            <Button variant="ghost" asChild>
              <a href={ASSISTANTS_HELP_URL} target="_blank" rel="noreferrer">
                <BookOpenIcon aria-hidden="true" />
                {t("assistants.howToUse")}
                <span className="sr-only">{t("common.opensInNewTab")}</span>
              </a>
            </Button>
            <NewAssistantLink />
          </>
        }
      />
      <div className="flex flex-col gap-stack">
        <div className="flex flex-wrap items-center gap-inline">
          <SearchInput
            value={search}
            onValueChange={setSearch}
            placeholder={t("assistants.list.search")}
            className="w-full sm:w-80"
          />
          {!assistants.isError && total > 0 ? (
            <span className="ml-auto text-body-sm text-muted-foreground" aria-live="polite">
              {t("list.total", { count: total })}
            </span>
          ) : null}
        </div>
        {body}
      </div>
      <CloneAssistantDialog assistant={cloning} onClose={() => setCloning(null)} onStarted={cloneProgress.follow} />
      <DeleteAssistantDialog assistant={deleting} onClose={() => setDeleting(null)} />
    </div>
  );
}
