import { CheckIcon, PencilIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/sonner";
import { errorMessage } from "@/graphql/payload";
import { type Assistant, useUpdateAssistant } from "../api";

interface AssistantNameProps {
  assistant: Assistant | null;
  name: string;
  onDraftNameChange: (name: string) => void;
}

/** Renaming saves straight away and makes no new version; a new assistant keeps the name until its first save. */
export function AssistantName({ assistant, name, onDraftNameChange }: AssistantNameProps) {
  const { t } = useTranslation();
  const update = useUpdateAssistant(assistant?.id ?? "");
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name);

  const start = () => {
    setValue(name);
    setEditing(true);
  };

  const commit = () => {
    const next = value.trim();
    if (!next || next === name) {
      setEditing(false);
      return;
    }
    if (!assistant) {
      onDraftNameChange(next);
      setEditing(false);
      return;
    }
    update.mutate(
      { name: next },
      {
        onSuccess: () => setEditing(false),
        onError: (error) => toast.error(errorMessage(error, t("assistants.rename.failed"))),
      },
    );
  };

  if (!editing) {
    return (
      <span className="flex min-w-0 items-center gap-1">
        <span className="truncate">{name}</span>
        <IconButton icon={PencilIcon} label={t("assistants.rename.action")} size="sm" onClick={start} />
      </span>
    );
  }

  return (
    <span className="flex min-w-0 items-center gap-1">
      <Input
        aria-label={t("assistants.rename.label")}
        value={value}
        autoFocus
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
          if (event.key === "Escape") setEditing(false);
        }}
        disabled={update.isPending}
        className="h-9 max-w-sm text-heading"
      />
      <IconButton
        icon={CheckIcon}
        label={t("assistants.rename.save")}
        size="sm"
        onClick={commit}
        disabled={update.isPending}
      />
      <IconButton icon={XIcon} label={t("assistants.cancel")} size="sm" onClick={() => setEditing(false)} />
    </span>
  );
}
