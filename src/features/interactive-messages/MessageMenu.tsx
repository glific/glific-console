import { CopyPlusIcon, EllipsisIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useRef } from "react";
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

/** Asked to delete a message; `from` is what to give focus back to when the dialog closes. */
export type OnDelete = (message: InteractiveMessage, from: HTMLElement | null) => void;

interface MessageMenuProps {
  message: InteractiveMessage;
  onDuplicate: (message: InteractiveMessage) => void;
  onDelete: OnDelete;
  className?: string;
}

export function MessageMenu({ message, onDuplicate, onDelete, className }: MessageMenuProps) {
  const { t } = useTranslation();
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton
          ref={trigger}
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
        <DropdownMenuItem variant="destructive" onSelect={() => onDelete(message, trigger.current)}>
          <Trash2Icon aria-hidden="true" />
          {t("interactiveMessages.delete.action")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
