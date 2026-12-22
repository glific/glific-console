import type { PaginationState, SortingState } from "@tanstack/react-table";
import { UsersIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import type { DataTableColumn } from "@/components/data-table";
import { ListPage } from "@/components/ListPage";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { roleLabels, useCurrentUser } from "@/features/auth/current-user";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { useLastNonNull } from "@/lib/use-last-non-null";
import {
  type StaffMember,
  StaffSaveError,
  useDeleteStaff,
  useDeleteStaffMembers,
  useOrganizationPhone,
  useStaff,
} from "./api";
import { EditStaffDialog } from "./EditStaffDialog";
import { RoleBadge } from "./RoleBadge";
import { StaffMenu } from "./StaffMenu";
import { canChangeRoles, staffActions } from "./staff-access";

const emptyRows: StaffMember[] = [];

export function StaffPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 25 });
  const [sorting, setSorting] = useState<SortingState>([{ id: "name", desc: false }]);
  const [editing, setEditing] = useState<StaffMember | null>(null);
  const [removing, setRemoving] = useState<StaffMember | null>(null);
  const term = useDebouncedValue(search.trim());
  const staff = useStaff({ term, ...pagination, order: sorting[0]?.desc ? "DESC" : "ASC" });
  const phone = useOrganizationPhone();
  const organizationPhone = phone.isSuccess ? phone.data : undefined;
  const removingShown = useLastNonNull(removing);
  const currentUser = useCurrentUser().data;
  const remove = useDeleteStaff();
  const removeMany = useDeleteStaffMembers();
  const [bulk, setBulk] = useState<{ ids: string[]; clear: () => void } | null>(null);
  const bulkShown = useLastNonNull(bulk);

  const viewer = useMemo(() => ({ id: currentUser?.id ?? null, roles: roleLabels(currentUser) }), [currentUser]);
  const rolesLocked = !canChangeRoles(viewer.roles);

  const columns = useMemo<DataTableColumn<StaffMember>[]>(
    () => [
      {
        accessorKey: "name",
        header: t("staff.columns.name"),
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        accessorKey: "phone",
        header: t("staff.columns.phone"),
        enableSorting: false,
        cell: ({ row }) => <span className="font-mono text-body-sm">{row.original.phone}</span>,
      },
      {
        id: "roles",
        header: t("staff.columns.role"),
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex flex-wrap gap-1">
            {(row.original.accessRoles ?? []).flatMap((role) =>
              role?.label ? [<RoleBadge key={role.id ?? role.label} label={role.label} />] : [],
            )}
          </div>
        ),
      },
      {
        id: "collections",
        header: t("staff.columns.collections"),
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {(row.original.groups ?? []).flatMap((group) => (group?.label ? [group.label] : [])).join(", ")}
          </span>
        ),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">{t("staff.columns.actions")}</span>,
        enableSorting: false,
        cell: ({ row }) =>
          staffActions(viewer.roles, row.original, organizationPhone).edit ? (
            <div className="flex justify-end">
              <StaffMenu
                member={row.original}
                editLabel={rolesLocked ? t("staff.edit.action") : t("staff.edit.changeRole")}
                onEdit={setEditing}
                // Removing yourself would end your own session mid-page.
                {...(row.original.id === viewer.id ? {} : { onRemove: setRemoving })}
              />
            </div>
          ) : null,
      },
    ],
    [t, viewer, organizationPhone, rolesLocked],
  );

  async function confirmRemove(member: StaffMember) {
    try {
      await remove.mutateAsync(member.id);
      toast.success(t("staff.remove.done", { name: member.name ?? "" }));
      setRemoving(null);
    } catch (error) {
      toast.error(error instanceof StaffSaveError && error.message ? error.message : t("staff.remove.error"));
    }
  }

  async function confirmBulkRemove({ ids, clear }: { ids: string[]; clear: () => void }) {
    const { removed, refused } = await removeMany.mutateAsync(ids);
    if (removed > 0) toast.success(t("staff.bulkRemove.done", { count: removed }));
    if (refused.length > 0) {
      toast.error(refused.find(Boolean) ?? t("staff.bulkRemove.error", { count: refused.length }));
    }
    clear();
    setBulk(null);
  }

  return (
    <>
      <ListPage
        title={t("staff.title")}
        headingLevel={2}
        search={{ value: search, onValueChange: setSearch, placeholder: t("staff.search") }}
        label={t("staff.title")}
        columns={columns}
        rows={staff.data?.rows ?? emptyRows}
        getRowId={(row) => row.id}
        total={staff.data?.total ?? 0}
        pagination={pagination}
        onPaginationChange={setPagination}
        sorting={sorting}
        onSortingChange={(next) => {
          setSorting(next);
          setPagination((current) => ({ ...current, pageIndex: 0 }));
        }}
        isLoading={staff.isPending}
        error={staff.isError ? { title: t("staff.loadError"), onRetry: () => void staff.refetch() } : null}
        empty={{ title: t("staff.empty.title"), description: t("staff.empty.description"), icon: <UsersIcon /> }}
        noResults={{ title: t("staff.noResults.title"), description: t("staff.noResults.description") }}
        // Members locked to this user (the organisation's number, Glific admins, and admins for a manager) can't be
        // picked for removal either.
        canSelectRow={(member) =>
          member.id !== viewer.id && staffActions(viewer.roles, member, organizationPhone).remove
        }
        bulkActions={(selected, clear) => (
          <Button variant="destructive" size="sm" onClick={() => setBulk({ ids: selected, clear })}>
            {t("staff.remove.action")}
          </Button>
        )}
      />
      <EditStaffDialog member={editing} onClose={() => setEditing(null)} rolesLocked={rolesLocked} viewer={viewer} />
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={t("staff.remove.title", { name: removingShown?.name ?? "" })}
        description={t("staff.remove.description")}
        confirm={t("staff.remove.confirm")}
        destructive
        pending={remove.isPending}
        onConfirm={() => removing && void confirmRemove(removing)}
      />
      <ConfirmDialog
        open={bulk !== null}
        onOpenChange={(open) => !open && setBulk(null)}
        title={t("staff.bulkRemove.title", { count: bulkShown?.ids.length ?? 0 })}
        description={t("staff.remove.description")}
        confirm={t("staff.remove.confirm")}
        destructive
        pending={removeMany.isPending}
        onConfirm={() => bulk && void confirmBulkRemove(bulk)}
      />
    </>
  );
}
