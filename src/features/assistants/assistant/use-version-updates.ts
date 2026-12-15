import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { graphql } from "@/graphql/document";
import type {
  AssistantConfigVersionUpdatedSubscription,
  AssistantConfigVersionUpdatedSubscriptionVariables,
} from "@/graphql/generated/graphql";
import { subscribe } from "@/graphql/subscriptions";
import { assistantKeys } from "../api";
import { type AssistantVersion, toVersion } from "../versions";

const versionUpdated = graphql<
  AssistantConfigVersionUpdatedSubscription,
  AssistantConfigVersionUpdatedSubscriptionVariables
>(`
  subscription AssistantConfigVersionUpdated {
    assistantConfigVersionUpdated {
      id
      majorVersion
      minorVersion
      versionLabel
      model
      prompt
      settings
      inputGuardrails
      outputGuardrails
      status
      isLive
      deprecatedAt
      insertedAt
      updatedAt
      vectorStore {
        id
        knowledgeBaseVersionId
        files {
          id
          name
          fileSize
        }
      }
    }
  }
`);

/**
 * A saved version is prepared in the background and goes from in progress to ready (or failed) over the socket.
 * Updates carry no assistant ID, so one for a version this assistant doesn't have yet refetches its list.
 */
export function useVersionUpdates(assistantId: string | undefined) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!assistantId) return;
    const key = assistantKeys.versions(assistantId);
    return subscribe(
      versionUpdated,
      {},
      {
        next: ({ assistantConfigVersionUpdated: payload }) => {
          if (!payload?.id) return;
          const cached = queryClient.getQueryData<AssistantVersion[]>(key);
          if (!cached?.some((version) => version.id === payload.id)) {
            void queryClient.invalidateQueries({ queryKey: key });
            return;
          }
          const updated = toVersion(payload);
          queryClient.setQueryData<AssistantVersion[]>(key, (versions) =>
            versions?.map((version) => {
              if (version.id === updated.id) return updated;
              return updated.isLive ? { ...version, isLive: false } : version;
            }),
          );
        },
      },
    );
  }, [assistantId, queryClient]);
}
