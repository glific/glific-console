import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { request } from "@/graphql/client";
import { graphql } from "@/graphql/document";
import type {
  CopyInteractiveMessageMutation,
  CopyInteractiveMessageMutationVariables,
  CreateInteractiveMessageMutation,
  CreateInteractiveMessageMutationVariables,
  DeleteInteractiveMessageMutation,
  DeleteInteractiveMessageMutationVariables,
  InteractiveLanguagesQuery,
  InteractiveLanguagesQueryVariables,
  InteractiveMessageOrderQuery,
  InteractiveMessageOrderQueryVariables,
  InteractiveMessageQuery,
  InteractiveMessageQueryVariables,
  InteractiveMessagesQuery,
  InteractiveMessagesQueryVariables,
  InteractiveTemplateInput,
  MessageTagsQuery,
  MessageTagsQueryVariables,
  UpdateInteractiveMessageMutation,
  UpdateInteractiveMessageMutationVariables,
} from "@/graphql/generated/graphql";
import { assertNoInputErrors } from "@/graphql/payload";
import { fetchWithSession } from "@/lib/auth";
import { backendOrigin } from "@/lib/backend";
import { type MessageContent, type MessageType, parseContent, parseTranslations } from "./content";

const messagesQuery = graphql<InteractiveMessagesQuery, InteractiveMessagesQueryVariables>(`
  query InteractiveMessages($filter: InteractiveTemplateFilter!, $opts: Opts!) {
    interactiveTemplates(filter: $filter, opts: $opts) {
      id
      label
      type
      interactiveContent
      translations
      language {
        id
      }
    }
    countInteractiveTemplates(filter: $filter)
  }
`);

const messageOrderQuery = graphql<InteractiveMessageOrderQuery, InteractiveMessageOrderQueryVariables>(`
  query InteractiveMessageOrder {
    interactiveTemplates(filter: {}, opts: { order: ASC, orderWith: "label" }) {
      id
    }
  }
`);

const messageQuery = graphql<InteractiveMessageQuery, InteractiveMessageQueryVariables>(`
  query InteractiveMessage($id: ID!) {
    interactiveTemplate(id: $id) {
      interactiveTemplate {
        id
        label
        type
        interactiveContent
        translations
        sendWithTitle
        language {
          id
        }
        tag {
          id
          label
        }
      }
    }
  }
`);

const languagesQuery = graphql<InteractiveLanguagesQuery, InteractiveLanguagesQueryVariables>(`
  query InteractiveLanguages {
    currentUser {
      user {
        organization {
          defaultLanguage {
            id
          }
          activeLanguages {
            id
            label
            labelLocale
            locale
          }
        }
      }
    }
  }
`);

const deleteMutation = graphql<DeleteInteractiveMessageMutation, DeleteInteractiveMessageMutationVariables>(`
  mutation DeleteInteractiveMessage($id: ID!) {
    deleteInteractiveTemplate(id: $id) {
      errors {
        message
      }
    }
  }
`);

const copyMutation = graphql<CopyInteractiveMessageMutation, CopyInteractiveMessageMutationVariables>(`
  mutation CopyInteractiveMessage($id: ID!, $input: InteractiveTemplateInput) {
    copyInteractiveTemplate(id: $id, input: $input) {
      interactiveTemplate {
        id
      }
      errors {
        message
      }
    }
  }
`);

const createMutation = graphql<CreateInteractiveMessageMutation, CreateInteractiveMessageMutationVariables>(`
  mutation CreateInteractiveMessage($input: InteractiveTemplateInput!) {
    createInteractiveTemplate(input: $input) {
      interactiveTemplate {
        id
      }
      message
      errors {
        message
      }
    }
  }
`);

const updateMutation = graphql<UpdateInteractiveMessageMutation, UpdateInteractiveMessageMutationVariables>(`
  mutation UpdateInteractiveMessage($id: ID!, $input: InteractiveTemplateInput!) {
    updateInteractiveTemplate(id: $id, input: $input) {
      interactiveTemplate {
        id
      }
      message
      errors {
        message
      }
    }
  }
`);

const tagsQuery = graphql<MessageTagsQuery, MessageTagsQueryVariables>(`
  query MessageTags {
    tags(opts: { order: ASC, orderWith: "label" }) {
      id
      label
    }
  }
`);

export const PAGE_SIZE = 25;

export interface MessagesParams {
  term: string;
  type: MessageType | null;
  tagId: string | null;
  pageIndex: number;
}

export const messageKeys = {
  all: ["interactiveMessages"] as const,
  lists: () => [...messageKeys.all, "list"] as const,
  list: (params: MessagesParams) => [...messageKeys.lists(), params] as const,
  detail: (id: string) => [...messageKeys.all, "detail", id] as const,
  languages: () => [...messageKeys.all, "languages"] as const,
  tags: () => [...messageKeys.all, "tags"] as const,
};

/** A message as the pages use it: its content parsed, and the other languages it's written in. */
export interface InteractiveMessage {
  id: string;
  label: string;
  type: MessageType;
  content: MessageContent | null;
  /** By language ID, including the message's own language. */
  translations: Map<string, MessageContent>;
  languageId: string | null;
  sendWithTitle: boolean;
  tag: { id: string; label: string } | null;
}

type MessagePayload = {
  id?: string | null;
  label?: string | null;
  type?: MessageType | null;
  interactiveContent?: unknown;
  translations?: unknown;
  sendWithTitle?: boolean | null;
  language?: { id?: string | null } | null;
  tag?: { id?: string | null; label?: string | null } | null;
};

function toMessage(payload: MessagePayload): InteractiveMessage {
  const content = parseContent(payload.interactiveContent);
  const translations = parseTranslations(payload.translations);
  const languageId = payload.language?.id ?? null;
  if (content && languageId && !translations.has(languageId)) translations.set(languageId, content);
  return {
    id: payload.id as string,
    label: payload.label ?? "",
    type: payload.type ?? content?.type ?? "QUICK_REPLY",
    content,
    translations,
    languageId,
    sendWithTitle: Boolean(payload.sendWithTitle),
    tag: payload.tag?.id ? { id: payload.tag.id, label: payload.tag.label ?? "" } : null,
  };
}

/** Ordered by name, as in the current app; search matches the name and the tag. */
export function useInteractiveMessages(params: MessagesParams, enabled = true) {
  return useQuery({
    queryKey: messageKeys.list(params),
    enabled,
    queryFn: async () => {
      const filter = {
        ...(params.term ? { term: params.term } : {}),
        ...(params.type ? { type: params.type } : {}),
        ...(params.tagId ? { tagIds: [Number(params.tagId)] } : {}),
      };
      const data = await request(messagesQuery, {
        filter,
        opts: { limit: PAGE_SIZE, offset: params.pageIndex * PAGE_SIZE, order: "ASC", orderWith: "label" },
      });
      const items = (data.interactiveTemplates ?? []).flatMap((m) => (m?.id ? [toMessage(m)] : []));
      return { items, total: data.countInteractiveTemplates ?? 0 };
    },
    placeholderData: keepPreviousData,
  });
}

/** Every message's ID in the list's order, to step from one message's page to the next. */
export function useMessageOrder() {
  return useQuery({
    queryKey: [...messageKeys.lists(), "order"] as const,
    queryFn: async () =>
      ((await request(messageOrderQuery)).interactiveTemplates ?? []).flatMap((m) => (m?.id ? [m.id] : [])),
  });
}

export function useInteractiveMessage(id: string | undefined) {
  return useQuery({
    queryKey: messageKeys.detail(id ?? ""),
    queryFn: async () => {
      const message = (await request(messageQuery, { id: id as string })).interactiveTemplate?.interactiveTemplate;
      return message?.id ? toMessage(message) : null;
    },
    enabled: Boolean(id),
  });
}

export interface Language {
  id: string;
  /** Its name in its own script (हिंदी), as people pick it; the English name when the backend has none. */
  label: string;
  locale: string;
}

/** The organisation's languages, the default first: a message is written in each of these. */
export function useMessageLanguages() {
  return useQuery({
    queryKey: messageKeys.languages(),
    queryFn: async () => {
      const organization = (await request(languagesQuery)).currentUser?.user?.organization;
      const defaultId = organization?.defaultLanguage?.id ?? null;
      const languages = (organization?.activeLanguages ?? []).flatMap((l) =>
        l?.id ? [{ id: l.id, label: l.labelLocale || l.label || l.id, locale: l.locale ?? "" }] : [],
      );
      return {
        defaultId,
        languages: [...languages].sort((a, b) => Number(b.id === defaultId) - Number(a.id === defaultId)),
      };
    },
    staleTime: 10 * 60_000,
  });
}

export function useDeleteMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      assertNoInputErrors((await request(deleteMutation, { id })).deleteInteractiveTemplate);
    },
    // Not awaited, and the deleted message's own page isn't refetched: that would swap the page to "not found" and
    // unmount the dialog before its success (the toast and the way back to the list) could run.
    onSuccess: (_, id) => {
      void queryClient.invalidateQueries({ queryKey: messageKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: messageKeys.detail(id), refetchType: "none" });
    },
  });
}

/** A copy with every language, under a new name; the backend copies the content and translations. */
export function useDuplicateMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ message, label }: { message: InteractiveMessage; label: string }) => {
      const payload = assertNoInputErrors(
        (await request(copyMutation, { id: message.id, input: { label, languageId: message.languageId } }))
          .copyInteractiveTemplate,
      );
      return payload.interactiveTemplate?.id as string;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: messageKeys.lists() }),
  });
}

/**
 * Saves a message with all its languages. `notice` is the backend saying it shortened text over WhatsApp's limits in
 * some languages, which the person should check.
 */
export function useSaveMessage(id: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: InteractiveTemplateInput) => {
      const payload = id
        ? assertNoInputErrors((await request(updateMutation, { id, input })).updateInteractiveTemplate)
        : assertNoInputErrors((await request(createMutation, { input })).createInteractiveTemplate);
      return { id: payload.interactiveTemplate?.id as string, notice: payload.message ?? null };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: messageKeys.all }),
  });
}

export function useMessageTags() {
  return useQuery({
    queryKey: messageKeys.tags(),
    queryFn: async () =>
      ((await request(tagsQuery)).tags ?? []).flatMap((tag) =>
        tag?.id ? [{ id: tag.id, label: tag.label ?? "" }] : [],
      ),
    staleTime: 5 * 60_000,
  });
}

/**
 * Asks the backend whether an attachment link opens as that kind of file, as the current app does before saving.
 * It lives under /flow-editor, outside the GraphQL API.
 */
export async function checkMediaUrl(url: string, kind: "image" | "video" | "document") {
  const query = new URLSearchParams({ url, type: kind });
  const response = await fetchWithSession(`${backendOrigin()}/flow-editor/validate-media?${query}`);
  const body = (await response.json().catch(() => null)) as { is_valid?: boolean; message?: string } | null;
  return { valid: Boolean(body?.is_valid), message: body?.message ?? null };
}
