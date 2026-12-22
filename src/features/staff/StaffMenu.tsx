import { EllipsisIcon, ShieldIcon, Trash2Icon } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";
import type { StaffMember } from "./api";

interface StaffMenuProps {
  member: StaffMember;
  /** "Change role" for admins; "Edit" for managers, who can change only the name and collections. */
  editLabel: string;
  onEdit: (member: StaffMember) => void;
  onRemove?: (member: StaffMember) => void;
}

/** Shown only for members the signed-in user may change; the others have no menu at all. */
export function StaffMenu({ member, editLabel, onEdit, onRemove }: StaffMenuProps) {
  const { t } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton
          icon={EllipsisIcon}
          label={t("staff.actions", { name: member.name ?? "" })}
          tooltip={false}
          size="sm"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => onEdit(member)}>
          <ShieldIcon aria-hidden="true" />
          {editLabel}
        </DropdownMenuItem>
        {onRemove ? (
          <DropdownMenuItem variant="destructive" onSelect={() => onRemove(member)}>
            <Trash2Icon aria-hidden="true" />
            {t("staff.remove.action")}
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
