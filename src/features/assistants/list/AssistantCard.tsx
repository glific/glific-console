import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { AssistantIcon } from "../AssistantIcon";
import { AssistantIdCopy } from "../AssistantIdCopy";
import type { AssistantSummary } from "../api";
import { ScoreBadge } from "../ScoreBadge";
import { parseAssistantHealth } from "../scores";
import { AssistantMenu } from "./AssistantMenu";

interface AssistantCardProps {
  assistant: AssistantSummary;
  onClone: (assistant: AssistantSummary) => void;
  onDelete: (assistant: AssistantSummary) => void;
  copying: boolean;
}

/** The whole card opens the assistant; the ID and the menu sit above that link so they stay clickable. */
export function AssistantCard({ assistant, onClone, onDelete, copying }: AssistantCardProps) {
  const { t } = useTranslation();
  const live = assistant.liveVersionLabel;
  return (
    <Card className="relative gap-stack px-4 transition-shadow focus-within:ring-2 focus-within:ring-ring hover:ring-foreground/20">
      <div className="flex items-start gap-3">
        <AssistantIcon />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="truncate text-subheading">
            <Link
              to={`/assistants/${assistant.id}`}
              className="outline-none after:absolute after:inset-0 after:rounded-xl after:content-['']"
            >
              {assistant.name}
            </Link>
          </h2>
          {assistant.assistantDisplayId ? (
            <AssistantIdCopy id={assistant.assistantDisplayId} className="relative -ml-2 self-start" />
          ) : null}
        </div>
        <AssistantMenu assistant={assistant} onClone={onClone} onDelete={onDelete} copying={copying} />
      </div>
      <div className="flex flex-wrap items-center gap-inline border-t pt-3 text-body-sm text-muted-foreground">
        {live ? (
          <Badge variant="success">{t("assistants.liveVersion", { version: live })}</Badge>
        ) : (
          <Badge variant="neutral">{t("assistants.notLive")}</Badge>
        )}
        <span className="flex items-center gap-1.5">
          <span>{t("assistants.health")}</span>
          <ScoreBadge score={parseAssistantHealth(assistant.lastEvaluationSummary)} />
        </span>
      </div>
    </Card>
  );
}
