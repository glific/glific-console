import { useIsMutating } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ErrorState } from "@/components/ErrorState";
import { Spinner } from "@/components/Spinner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useLastNonNull } from "@/lib/use-last-non-null";
import { type StaffMember, staffKeys, useStaffCollections, useStaffRoles } from "./api";
import { StaffForm } from "./StaffForm";
import { assignableRoles } from "./staff-access";

interface EditStaffDialogProps {
  member: StaffMember | null;
  onClose: () => void;
  rolesLocked: boolean;
  viewer: { id: string | null; roles: readonly string[] };
}

export function EditStaffDialog({ member: current, onClose, rolesLocked, viewer }: EditStaffDialogProps) {
  const { t } = useTranslation();
  const member = useLastNonNull(current);
  // Escape or a click outside mid-save would lose the edits if the save then failed.
  const saving = useIsMutating({ mutationKey: staffKeys.update() }) > 0;
  const roles = useStaffRoles();
  const collections = useStaffCollections();

  let body: ReactNode;
  if (roles.isError || collections.isError) {
    body = (
      <>
        <DialogTitle className="sr-only">{t("staff.edit.title")}</DialogTitle>
        <DialogDescription className="sr-only">{t("staff.edit.loadError")}</DialogDescription>
        <ErrorState
          title={t("staff.edit.loadError")}
          onRetry={() => {
            void roles.refetch();
            void collections.refetch();
          }}
        />
      </>
    );
  } else if (roles.isPending || collections.isPending || !member) {
    body = (
      <>
        <DialogTitle className="sr-only">{t("staff.edit.title")}</DialogTitle>
        <DialogDescription className="sr-only">{t("common.loading")}</DialogDescription>
        <Spinner className="justify-self-center" label={t("common.loading")} />
      </>
    );
  } else {
    body = (
      <StaffForm
        key={member.id}
        member={member}
        roles={assignableRoles(viewer.roles, roles.options)}
        allRoles={roles.options}
        collections={collections.data}
        multipleRoles={roles.dynamic}
        rolesLocked={rolesLocked}
        viewer={viewer}
        onDone={onClose}
      />
    );
  }

  return (
    <Dialog open={current !== null} onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="sm:max-w-md">{body}</DialogContent>
    </Dialog>
  );
}
