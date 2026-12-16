import { CopyPlusIcon, EllipsisIcon, Trash2Icon } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";
import type { AssistantSummary } from "../api";

interface AssistantMenuProps {
  assistant: AssistantSummary;
  onClone: (assistant: AssistantSummary) => void;
  onDelete: (assistant: AssistantSummary) => void;
  /** One copy is followed at a time, so Make a copy waits for the one being made. */
  copying: boolean;
}

export function AssistantMenu({ assistant, onClone, onDelete, copying }: AssistantMenuProps) {
  const { t } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton
          icon={EllipsisIcon}
          label={t("assistants.actions", { name: assistant.name })}
          tooltip={false}
          size="sm"
          className="relative"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem disabled={copying} onSelect={() => onClone(assistant)}>
          <CopyPlusIcon aria-hidden="true" />
          {t("assistants.clone.action")}
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={() => onDelete(assistant)}>
          <Trash2Icon aria-hidden="true" />
          {t("assistants.delete.action")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
