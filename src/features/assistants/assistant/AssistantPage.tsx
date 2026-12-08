import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { ErrorState } from "@/components/ErrorState";
import { Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import { useAssistant, useAssistantModels, useAssistantVersions } from "../api";
import { AssistantWorkspace } from "./AssistantWorkspace";

/** `/assistants/add` makes a new assistant; it's saved, and gets its ID, on the first Save version. */
export function AssistantPage() {
  const { t } = useTranslation();
  const { assistantId } = useParams();
  const isNew = assistantId === "add";
  const id = isNew ? undefined : assistantId;
  const assistant = useAssistant(id);
  const versions = useAssistantVersions(id);
  const models = useAssistantModels();

  const failed = models.isError || (!isNew && (assistant.isError || versions.isError));
  if (failed) {
    return (
      <ErrorState
        title={t("assistants.detail.error")}
        onRetry={() => {
          void models.refetch();
          if (!isNew) {
            void assistant.refetch();
            void versions.refetch();
          }
        }}
      />
    );
  }
  if (models.isPending || (!isNew && (assistant.isPending || versions.isPending))) {
    return (
      <div className="flex justify-center p-section">
        <Spinner label={t("common.loading")} />
      </div>
    );
  }
  if (!isNew && !assistant.data) {
    return (
      <ErrorState
        title={t("assistants.detail.notFound")}
        action={
          <Button variant="outline" asChild>
            <Link to="/assistants">{t("assistants.detail.backToList")}</Link>
          </Button>
        }
      />
    );
  }
  return (
    <AssistantWorkspace
      key={assistantId}
      assistant={assistant.data ?? null}
      versions={versions.data ?? []}
      models={models.data}
    />
  );
}
