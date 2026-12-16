import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { ErrorState } from "@/components/ErrorState";
import { Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/graphql/payload";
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

  // The models come from Kaapi and fail on their own (an organisation without it, Kaapi down); the assistant can
  // still be looked at without them, as in the current app.
  // A failed background refetch keeps the cached data: only a first load that failed replaces the page.
  if (!isNew && ((assistant.isError && !assistant.data) || (versions.isError && !versions.data))) {
    return (
      <ErrorState
        title={t("assistants.detail.error")}
        onRetry={() => {
          void assistant.refetch();
          void versions.refetch();
        }}
      />
    );
  }
  // Retrying models that never loaded puts them back to pending; only their first load waits here, so a retry
  // doesn't unmount the page and lose what's been written.
  const modelsLoadingFirstTime = models.isPending && models.errorUpdatedAt === 0;
  if (modelsLoadingFirstTime || (!isNew && (assistant.isPending || versions.isPending))) {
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
      models={models.data ?? []}
      modelsError={
        models.isError
          ? {
              message: errorMessage(models.error, t("assistants.models.unavailable.fallback")),
              retry: () => void models.refetch(),
            }
          : null
      }
    />
  );
}
