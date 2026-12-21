import { useTranslation } from "react-i18next";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMessageTags } from "../api";

const ALL_TAGS = "all";

interface TagFilterProps {
  /** The tag's label, as in the current app's `?tag=` links. */
  value: string | null;
  onChange: (label: string | null) => void;
}

/** Messages grouped by tag, as the current app's list filters them. */
export function TagFilter({ value, onChange }: TagFilterProps) {
  const { t } = useTranslation();
  const tags = useMessageTags().data ?? [];
  return (
    <Select value={value ?? ALL_TAGS} onValueChange={(next) => onChange(next === ALL_TAGS ? null : next)}>
      <SelectTrigger aria-label={t("interactiveMessages.form.tag")} className="w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL_TAGS}>{t("interactiveMessages.list.allTags")}</SelectItem>
        {tags.map((tag) => (
          <SelectItem key={tag.id} value={tag.label}>
            {tag.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
