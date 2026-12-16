import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { GraphQLRequestError, request } from "@/graphql/client";
import { graphql } from "@/graphql/document";
import type {
  AssistantInput,
  AssistantModelsQuery,
  AssistantModelsQueryVariables,
  AssistantQuery,
  AssistantQueryVariables,
  AssistantsQuery,
  AssistantsQueryVariables,
  AssistantVersionsQuery,
  AssistantVersionsQueryVariables,
  CloneAssistantMutation,
  CloneAssistantMutationVariables,
  CreateAssistantMutation,
  CreateAssistantMutationVariables,
  DeleteAssistantMutation,
  DeleteAssistantMutationVariables,
  SetLiveVersionMutation,
  SetLiveVersionMutationVariables,
  UpdateAssistantMutation,
  UpdateAssistantMutationVariables,
} from "@/graphql/generated/graphql";
import { assertNoInputErrors } from "@/graphql/payload";
import { parseModels } from "./models";
import { type AssistantVersion, toVersion } from "./versions";

const assistantsQuery = graphql<AssistantsQuery, AssistantsQueryVariables>(`
  query Assistants($filter: AssistantFilter, $opts: Opts) {
    assistants(filter: $filter, opts: $opts) {
      id
      assistantDisplayId
      name
      liveVersionLabel
      activeConfigVersionId
      lastEvaluationSummary
      updatedAt
    }
    countAssistants(filter: $filter)
  }
`);

const assistantQuery = graphql<AssistantQuery, AssistantQueryVariables>(`
  query Assistant($id: ID!) {
    assistant(id: $id) {
      assistant {
        id
        assistantDisplayId
        name
        model
        instructions
        temperature
        effort
        cloneStatus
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
  }
`);

const assistantVersionsQuery = graphql<AssistantVersionsQuery, AssistantVersionsQueryVariables>(`
  query AssistantVersions($assistantId: ID!) {
    assistantVersions(assistantId: $assistantId) {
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

const assistantModelsQuery = graphql<AssistantModelsQuery, AssistantModelsQueryVariables>(`
  query AssistantModels {
    kaapiModels {
      modelName
      completionType
      config
      badge
      category
    }
  }
`);

const createAssistantMutation = graphql<CreateAssistantMutation, CreateAssistantMutationVariables>(`
  mutation CreateAssistant($input: AssistantInput) {
    createAssistant(input: $input) {
      assistant {
        id
      }
      errors {
        message
      }
    }
  }
`);

const updateAssistantMutation = graphql<UpdateAssistantMutation, UpdateAssistantMutationVariables>(`
  mutation UpdateAssistant($id: ID!, $input: AssistantInput) {
    updateAssistant(id: $id, input: $input) {
      errors {
        message
      }
    }
  }
`);

const cloneAssistantMutation = graphql<CloneAssistantMutation, CloneAssistantMutationVariables>(`
  mutation CloneAssistant($id: ID!, $versionId: ID) {
    cloneAssistant(id: $id, versionId: $versionId) {
      message
      errors {
        message
      }
    }
  }
`);

const deleteAssistantMutation = graphql<DeleteAssistantMutation, DeleteAssistantMutationVariables>(`
  mutation DeleteAssistant($id: ID!) {
    deleteAssistant(id: $id) {
      errors {
        message
      }
    }
  }
`);

const setLiveVersionMutation = graphql<SetLiveVersionMutation, SetLiveVersionMutationVariables>(`
  mutation SetLiveVersion($assistantId: ID!, $versionId: ID!) {
    setLiveVersion(assistantId: $assistantId, versionId: $versionId) {
      errors {
        message
      }
    }
  }
`);

export const ASSISTANTS_PAGE_SIZE = 24;
const CLONE_POLL_MS = 5000;

export const assistantKeys = {
  all: ["assistants"] as const,
  lists: () => [...assistantKeys.all, "list"] as const,
  list: (term: string) => [...assistantKeys.lists(), term] as const,
  detail: (id: string) => [...assistantKeys.all, "detail", id] as const,
  versions: (id: string) => [...assistantKeys.all, "versions", id] as const,
  models: () => [...assistantKeys.all, "models"] as const,
};

export type AssistantSummary = NonNullable<NonNullable<AssistantsQuery["assistants"]>[number]> & { id: string };
export type Assistant = NonNullable<NonNullable<AssistantQuery["assistant"]>["assistant"]> & { id: string };

/** Most recently changed first, as in the current app; loaded a page at a time. */
export function useAssistants(term: string) {
  return useInfiniteQuery({
    queryKey: assistantKeys.list(term),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const data = await request(assistantsQuery, {
        filter: term ? { nameOrAssistantId: term } : {},
        opts: { limit: ASSISTANTS_PAGE_SIZE, offset: pageParam, order: "DESC", orderWith: "updated_at" },
      });
      const items = (data.assistants ?? []).filter((item): item is AssistantSummary => Boolean(item?.id));
      return { items, total: data.countAssistants ?? 0, offset: pageParam };
    },
    getNextPageParam: (last) => {
      const next = last.offset + ASSISTANTS_PAGE_SIZE;
      return next < last.total ? next : undefined;
    },
    placeholderData: keepPreviousData,
  });
}

export function useAssistant(id: string | undefined) {
  return useQuery({
    queryKey: assistantKeys.detail(id ?? ""),
    queryFn: async () => {
      const assistant = (await request(assistantQuery, { id: id as string })).assistant?.assistant;
      return assistant?.id ? (assistant as Assistant) : null;
    },
    enabled: Boolean(id),
  });
}

export function useAssistantVersions(id: string | undefined) {
  return useQuery({
    queryKey: assistantKeys.versions(id ?? ""),
    queryFn: async () => {
      const versions = (await request(assistantVersionsQuery, { assistantId: id as string })).assistantVersions;
      return (versions ?? []).flatMap((version) => (version?.id ? [toVersion(version)] : []));
    },
    enabled: Boolean(id),
  });
}

export function useAssistantModels() {
  return useQuery({
    queryKey: assistantKeys.models(),
    queryFn: async () => parseModels((await request(assistantModelsQuery)).kaapiModels),
    staleTime: 10 * 60_000,
    // An organisation without Kaapi gets a GraphQL error, not a blip: retrying only keeps a new assistant waiting.
    retry: (failureCount, error) =>
      failureCount < 2 && !(error instanceof GraphQLRequestError && (error.status ?? 0) < 500),
  });
}

export function useCreateAssistant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: AssistantInput) => {
      const payload = assertNoInputErrors((await request(createAssistantMutation, { input })).createAssistant);
      return payload.assistant?.id as string;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: assistantKeys.lists() }),
  });
}

/** Saving anything but the name makes a new minor version on the server. */
export function useUpdateAssistant(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: AssistantInput) => {
      assertNoInputErrors((await request(updateAssistantMutation, { id, input })).updateAssistant);
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: assistantKeys.detail(id) }),
        queryClient.invalidateQueries({ queryKey: assistantKeys.versions(id) }),
        queryClient.invalidateQueries({ queryKey: assistantKeys.lists() }),
      ]),
  });
}

/** Going live promotes the version to the next major one, so the version list changes too. */
export function useSetLiveVersion(assistantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (versionId: string) => {
      assertNoInputErrors((await request(setLiveVersionMutation, { assistantId, versionId })).setLiveVersion);
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: assistantKeys.versions(assistantId) }),
        queryClient.invalidateQueries({ queryKey: assistantKeys.lists() }),
      ]),
  });
}

export function useDeleteAssistant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      assertNoInputErrors((await request(deleteAssistantMutation, { id })).deleteAssistant);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: assistantKeys.lists() }),
  });
}

/** Copies the live version; the server makes the copy in the background. */
export function useCloneAssistant() {
  return useMutation({
    mutationFn: async (assistant: AssistantSummary) => {
      const payload = assertNoInputErrors(
        (
          await request(cloneAssistantMutation, {
            id: assistant.id,
            versionId: assistant.activeConfigVersionId ?? null,
          })
        ).cloneAssistant,
      );
      return payload.message ?? null;
    },
  });
}

export type CloneStatus = "pending" | "completed" | "failed";

/** Polls the source assistant until its copy is made or has failed. */
export function useCloneStatus(sourceId: string | null) {
  const query = useQuery({
    queryKey: [...assistantKeys.detail(sourceId ?? ""), "clone"],
    queryFn: async () => (await request(assistantQuery, { id: sourceId as string })).assistant?.assistant?.cloneStatus,
    enabled: Boolean(sourceId),
    refetchInterval: (q) => (q.state.data === "completed" || q.state.data === "failed" ? false : CLONE_POLL_MS),
    gcTime: 0,
  });
  const status: CloneStatus =
    query.data === "completed" || query.data === "failed" ? query.data : query.isError ? "failed" : "pending";
  return status;
}

export type { AssistantVersion };
