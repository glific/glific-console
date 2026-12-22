import type { PaginationState, RowData, RowSelectionState, SortingState } from "@tanstack/react-table";
import { SearchXIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { type Crumb, PageHeader } from "@/components/PageHeader";
import { SelectionBar } from "@/components/SelectionBar";
import { SearchInput } from "@/components/ui/search-input";

interface ListPageProps<TRow extends RowData> {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  breadcrumbs?: readonly Crumb[];
  sections?: ReactNode;
  headingLevel?: 1 | 2;
  search: { value: string; onValueChange: (value: string) => void; placeholder: string };
  filters?: ReactNode;
  label: string;
  columns: DataTableColumn<TRow>[];
  rows: TRow[];
  getRowId: (row: TRow) => string;
  total: number;
  pagination: PaginationState;
  onPaginationChange: (pagination: PaginationState) => void;
  sorting?: SortingState;
  onSortingChange?: (sorting: SortingState) => void;
  isLoading: boolean;
  error?: { title: string; onRetry: () => void } | null;
  /** Shown when the list is empty and no search is active. */
  empty: { title: string; description?: string; icon?: ReactNode; action?: ReactNode };
  noResults: { title: string; description?: string };
  onRowClick?: (row: TRow) => void;
  bulkActions?: (selected: string[], clear: () => void) => ReactNode;
  canSelectRow?: (row: TRow) => boolean;
}

/**
 * The standard list screen (flows, contacts, templates, triggers, ...): header, search, filters, a
 * server-paginated table and every state. Pages supply data and columns; this owns layout and states.
 */
export function ListPage<TRow extends RowData>({
  title,
  description,
  actions,
  breadcrumbs,
  sections,
  headingLevel,
  search,
  filters,
  label,
  columns,
  rows,
  getRowId,
  total,
  pagination,
  onPaginationChange,
  sorting: controlledSorting,
  onSortingChange,
  isLoading,
  error,
  empty,
  noResults,
  onRowClick,
  bulkActions,
  canSelectRow,
}: ListPageProps<TRow>) {
  const { t } = useTranslation();
  const [localSorting, setLocalSorting] = useState<SortingState>([]);
  const [selection, setSelection] = useState<RowSelectionState>({});
  // A selection only covers the rows on screen: kept across a search, page or sort, a bulk action would also hit rows
  // the user can no longer see.
  const [selectionScope, setSelectionScope] = useState({ search: search.value, pagination, controlledSorting });
  if (
    selectionScope.search !== search.value ||
    selectionScope.pagination !== pagination ||
    selectionScope.controlledSorting !== controlledSorting
  ) {
    setSelectionScope({ search: search.value, pagination, controlledSorting });
    setSelection({});
  }
  const selected = Object.keys(selection).filter((id) => selection[id]);
  const searching = search.value.trim() !== "";

  let body: ReactNode;
  if (error) {
    body = <ErrorState title={error.title} onRetry={error.onRetry} />;
  } else if (!isLoading && total === 0 && !searching) {
    body = <EmptyState {...empty} />;
  } else {
    body = (
      <DataTable
        label={label}
        columns={columns}
        data={rows}
        getRowId={getRowId}
        isLoading={isLoading}
        empty={<EmptyState className="border-0" icon={<SearchXIcon />} {...noResults} />}
        selectable={Boolean(bulkActions)}
        {...(canSelectRow ? { canSelectRow } : {})}
        rowSelection={selection}
        onRowSelectionChange={setSelection}
        server={{
          rowCount: total,
          pagination,
          onPaginationChange,
          sorting: controlledSorting ?? localSorting,
          onSortingChange: onSortingChange ?? setLocalSorting,
        }}
        {...(onRowClick ? { onRowClick } : {})}
      />
    );
  }

  return (
    <div className="flex flex-col gap-section">
      <PageHeader
        title={title}
        description={description}
        actions={actions}
        breadcrumbs={breadcrumbs}
        sections={sections}
        headingLevel={headingLevel}
      />
      <div className="flex flex-col gap-stack">
        <div className="flex flex-wrap items-center gap-inline">
          <SearchInput
            value={search.value}
            onValueChange={(value) => {
              search.onValueChange(value);
              onPaginationChange({ ...pagination, pageIndex: 0 });
            }}
            placeholder={search.placeholder}
            className="w-full sm:w-80"
          />
          {filters}
          {!error && total > 0 ? (
            <span className="ml-auto text-body-sm text-muted-foreground" aria-live="polite">
              {t("list.total", { count: total })}
            </span>
          ) : null}
        </div>
        {bulkActions ? (
          <SelectionBar count={selected.length} onClear={() => setSelection({})}>
            {bulkActions(selected, () => setSelection({}))}
          </SelectionBar>
        ) : null}
        {body}
      </div>
    </div>
  );
}
