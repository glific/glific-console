import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { request, requestWithFiles } from "@/graphql/client";
import { graphql } from "@/graphql/document";
import type {
  CreateWebChannelCredentialMutation,
  CreateWebChannelCredentialMutationVariables,
  UpdateWebChannelCredentialMutation,
  UpdateWebChannelCredentialMutationVariables,
  UploadWebChannelLogoMutation,
  UploadWebChannelLogoMutationVariables,
  WebChannelQuery,
  WebChannelQueryVariables,
} from "@/graphql/generated/graphql";
import { type JsonObject, parseJsonObject as parseJson } from "@/lib/json-object";

export type { JsonObject };

export const SHORTCODE = "web_channel";

const webChannelQuery = graphql<WebChannelQuery, WebChannelQueryVariables>(`
  query WebChannel($shortcode: String!, $filter: ProviderFilter) {
    providers(filter: $filter) {
      id
      keys
    }
    credential(shortcode: $shortcode) {
      credential {
        id
        isActive
        keys
        secrets
      }
    }
    organization {
      organization {
        id
        shortcode
      }
    }
  }
`);

const createCredentialMutation = graphql<
  CreateWebChannelCredentialMutation,
  CreateWebChannelCredentialMutationVariables
>(`
  mutation CreateWebChannelCredential($input: CredentialInput!) {
    createCredential(input: $input) {
      credential {
        id
        isActive
        keys
        secrets
      }
      errors {
        key
        message
      }
    }
  }
`);

const updateCredentialMutation = graphql<
  UpdateWebChannelCredentialMutation,
  UpdateWebChannelCredentialMutationVariables
>(`
  mutation UpdateWebChannelCredential($id: ID!, $input: CredentialInput!) {
    updateCredential(id: $id, input: $input) {
      credential {
        id
        isActive
        keys
        secrets
      }
      errors {
        key
        message
      }
    }
  }
`);

const uploadLogoMutation = graphql<UploadWebChannelLogoMutation, UploadWebChannelLogoMutationVariables>(`
  mutation UploadWebChannelLogo($media: Upload!, $extension: String!, $maxSizeKb: Int, $folder: String) {
    uploadMedia(media: $media, extension: $extension, maxSizeKb: $maxSizeKb, folder: $folder)
  }
`);

export interface SavedCredential {
  id: string;
  isActive: boolean;
  keys: JsonObject;
  secrets: JsonObject;
}

export interface LogoRules {
  maxSizeKb: number;
  accept: string;
  folder: string | null;
  /** The provider's own advice on the image (shape, size), when it gives one. */
  hint: string | null;
}

const toCredential = (
  credential: { id?: string | null; isActive?: boolean | null; keys?: unknown; secrets?: unknown } | null | undefined,
): SavedCredential | null =>
  credential?.id
    ? {
        id: credential.id,
        isActive: Boolean(credential.isActive),
        keys: parseJson(credential.keys),
        secrets: parseJson(credential.secrets),
      }
    : null;

export const webChannelKeys = {
  all: ["webChannel"] as const,
};

export function useWebChannel() {
  return useQuery({
    queryKey: webChannelKeys.all,
    queryFn: async () => {
      const data = await request(webChannelQuery, { shortcode: SHORTCODE, filter: { shortcode: SHORTCODE } });
      const providerKeys = parseJson(data.providers?.[0]?.keys);
      const logo = parseJson(providerKeys.logo_url);
      const defaults = Object.fromEntries(
        Object.entries(providerKeys).map(([name, spec]) => [name, parseJson(spec).default ?? null]),
      );
      return {
        credential: toCredential(data.credential?.credential),
        organizationShortcode: data.organization?.organization?.shortcode ?? null,
        logo: {
          maxSizeKb: typeof logo.max_size_kb === "number" ? logo.max_size_kb : 200,
          accept: typeof logo.accept === "string" ? logo.accept : "image/png,image/jpeg,image/webp,image/svg+xml",
          folder: typeof logo.upload_folder === "string" ? logo.upload_folder : null,
          hint: typeof logo.helper_text === "string" && logo.helper_text.trim() ? logo.helper_text : null,
        } satisfies LogoRules,
        /** What a new credential starts with, per key, as the provider sets it. */
        defaults,
      };
    },
  });
}

/** The backend refused the change; its message is meant for the user. */
export class WebChannelSaveError extends Error {}

export function useSaveWebChannel() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: string | null;
      input: { isActive: boolean; keys: string; secrets: string };
    }) => {
      const full = { ...input, shortcode: SHORTCODE };
      const result = id
        ? (await request(updateCredentialMutation, { id, input: full })).updateCredential
        : (await request(createCredentialMutation, { input: full })).createCredential;
      if (result?.errors?.length) throw new WebChannelSaveError(result.errors[0]?.message ?? "");
      const saved = toCredential(result?.credential);
      if (!saved) throw new WebChannelSaveError("");
      // A new credential may come back without isActive; it is what was just sent.
      return { ...saved, isActive: result?.credential?.isActive ?? input.isActive };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: webChannelKeys.all }),
  });
}

export async function uploadLogo(file: File, rules: LogoRules): Promise<string | null> {
  const extension = file.name.includes(".") ? (file.name.split(".").pop() ?? "") : "";
  const data = await requestWithFiles(
    uploadLogoMutation,
    { extension, maxSizeKb: rules.maxSizeKb, folder: rules.folder },
    { media: file },
  );
  return data.uploadMedia ?? null;
}
