import { useTranslation } from "react-i18next";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AssistantVersion } from "../versions";
import { VersionLabel } from "./VersionLabel";

interface VersionSelectProps {
  versions: readonly AssistantVersion[];
  selected: AssistantVersion | null;
  /** Versions that can only be looked at: on a deprecated model, or retired by a migration. */
  retiredIds: ReadonlySet<string>;
  onPick: (id: string) => void;
}

/**
 * Saving makes a minor version (1.1, 1.2); going live promotes one to the next major (2.0). Retired versions sit in
 * their own group, except the live one and the one open, which stay where they're expected.
 */
export function VersionSelect({ versions, selected, retiredIds, onPick }: VersionSelectProps) {
  const { t } = useTranslation();
  const inRetired = (version: AssistantVersion) =>
    retiredIds.has(version.id) && !version.isLive && version.id !== selected?.id;
  const current = versions.filter((version) => !inRetired(version));
  const retired = versions.filter(inRetired);
  const item = (version: AssistantVersion) => (
    <SelectItem key={version.id} value={version.id}>
      <VersionLabel version={version} />
    </SelectItem>
  );
  return (
    <Select value={selected?.id ?? ""} onValueChange={onPick}>
      <SelectTrigger aria-label={t("assistants.versions.label")} className="min-w-36">
        <SelectValue placeholder={t("assistants.versions.none")} />
      </SelectTrigger>
      <SelectContent align="end">
        {current.map(item)}
        {retired.length ? (
          <SelectGroup>
            <SelectLabel>{t("assistants.versions.retired", { count: retired.length })}</SelectLabel>
            {retired.map(item)}
          </SelectGroup>
        ) : null}
      </SelectContent>
    </Select>
  );
}
