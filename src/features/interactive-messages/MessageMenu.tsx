import { CopyPlusIcon, EllipsisIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";
import type { InteractiveMessage } from "./api";

interface MessageMenuProps {
  message: InteractiveMessage;
  onDuplicate: (message: InteractiveMessage) => void;
  onDelete: (message: InteractiveMessage) => void;
  className?: string;
}

export function MessageMenu({ message, onDuplicate, onDelete, className }: MessageMenuProps) {
  const { t } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton
          icon={EllipsisIcon}
          label={t("interactiveMessages.actions", { name: message.label })}
          tooltip={false}
          size="sm"
          className={className}
          // The menu sits in a clickable row or card; its clicks reach them through React even from the portal.
          onClick={(event) => event.stopPropagation()}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
        <DropdownMenuItem asChild>
          <Link to={`/interactive-message/${message.id}/edit`}>
            <PencilIcon aria-hidden="true" />
            {t("interactiveMessages.edit")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onDuplicate(message)}>
          <CopyPlusIcon aria-hidden="true" />
          {t("interactiveMessages.duplicate.action")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => onDelete(message)}>
          <Trash2Icon aria-hidden="true" />
          {t("interactiveMessages.delete.action")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
