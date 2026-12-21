import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import type { InteractiveMessage, Language } from "../api";
import { editLink } from "../edit-link";
import { LanguagePills } from "../LanguagePills";
import { MessageMenu, type OnDelete } from "../MessageMenu";
import { TypeLabel } from "../TypeLabel";

interface MessagesTableProps {
  messages: InteractiveMessage[];
  languages: readonly Language[];
  isLoading: boolean;
  pagination: { pageIndex: number; pageSize: number };
  total: number;
  onPageChange: (pageIndex: number) => void;
  onDuplicate: (message: InteractiveMessage) => void;
  onDelete: OnDelete;
}

export function MessagesTable({
  messages,
  languages,
  isLoading,
  pagination,
  total,
  onPageChange,
  onDuplicate,
  onDelete,
}: MessagesTableProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.pathname + location.search;
  const columns = useMemo<DataTableColumn<InteractiveMessage>[]>(
    () => [
      {
        accessorKey: "label",
        header: t("interactiveMessages.columns.name"),
        enableSorting: false,
        cell: ({ row }) => (
          <Link {...editLink(row.original.id, from)} className="font-medium hover:underline">
            {row.original.label}
          </Link>
        ),
      },
      {
        id: "type",
        header: t("interactiveMessages.columns.type"),
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            <TypeLabel type={row.original.type} content={row.original.content} />
          </span>
        ),
      },
      {
        id: "message",
        header: t("interactiveMessages.columns.message"),
        enableSorting: false,
        cell: ({ row }) => (
          <span className="line-clamp-1 max-w-sm text-muted-foreground">{row.original.content?.body}</span>
        ),
      },
      {
        id: "languages",
        header: t("interactiveMessages.columns.languages"),
        enableSorting: false,
        cell: ({ row }) => <LanguagePills message={row.original} languages={languages} />,
      },
      {
        id: "actions",
        header: () => <span className="sr-only">{t("interactiveMessages.columns.actions")}</span>,
        enableSorting: false,
        cell: ({ row }) => <MessageMenu message={row.original} onDuplicate={onDuplicate} onDelete={onDelete} />,
      },
    ],
    [t, languages, onDuplicate, onDelete, from],
  );
  return (
    <DataTable
      label={t("interactiveMessages.title")}
      columns={columns}
      data={messages}
      getRowId={(row) => row.id}
      isLoading={isLoading}
      onRowClick={(row) => {
        const link = editLink(row.id, from);
        navigate(link.to, { state: link.state });
      }}
      server={{
        rowCount: total,
        pagination,
        onPaginationChange: (next) => onPageChange(next.pageIndex),
        sorting: [],
        onSortingChange: () => {},
      }}
    />
  );
}
