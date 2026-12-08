import { useTranslation } from "react-i18next";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { AssistantVersion } from "../versions";
import { VersionLabel } from "./VersionLabel";

interface VersionSelectProps {
  versions: readonly AssistantVersion[];
  selected: AssistantVersion | null;
  onPick: (id: string) => void;
}

/** Saving makes a minor version (1.1, 1.2); going live promotes one to the next major (2.0). */
export function VersionSelect({ versions, selected, onPick }: VersionSelectProps) {
  const { t } = useTranslation();
  return (
    <Select value={selected?.id ?? ""} onValueChange={onPick}>
      <SelectTrigger aria-label={t("assistants.versions.label")} className="min-w-36">
        <SelectValue placeholder={t("assistants.versions.none")} />
      </SelectTrigger>
      <SelectContent align="end">
        {versions.map((version) => (
          <SelectItem key={version.id} value={version.id}>
            <VersionLabel version={version} />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
