import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { request } from "@/graphql/client";
import { graphql } from "@/graphql/document";
import type {
  CreateGupshupCredentialMutation,
  CreateGupshupCredentialMutationVariables,
  GupshupQuery,
  GupshupQueryVariables,
  UpdateGupshupCredentialMutation,
  UpdateGupshupCredentialMutationVariables,
} from "@/graphql/generated/graphql";
import { type JsonObject, parseJsonObject } from "@/lib/json-object";

export const SHORTCODE = "gupshup";

const gupshupQuery = graphql<GupshupQuery, GupshupQueryVariables>(`
  query Gupshup($shortcode: String!, $filter: ProviderFilter) {
    providers(filter: $filter) {
      id
      name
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
  }
`);

const createCredentialMutation = graphql<CreateGupshupCredentialMutation, CreateGupshupCredentialMutationVariables>(`
  mutation CreateGupshupCredential($input: CredentialInput!) {
    createCredential(input: $input) {
      credential {
        id
      }
      errors {
        key
        message
      }
    }
  }
`);

const updateCredentialMutation = graphql<UpdateGupshupCredentialMutation, UpdateGupshupCredentialMutationVariables>(`
  mutation UpdateGupshupCredential($id: ID!, $input: CredentialInput!) {
    updateCredential(id: $id, input: $input) {
      credential {
        id
      }
      errors {
        key
        message
      }
    }
  }
`);

export interface GupshupCredential {
  id: string;
  isActive: boolean;
  keys: JsonObject;
  secrets: JsonObject;
}

export const gupshupKeys = {
  all: ["gupshup"] as const,
};

export function useGupshup() {
  return useQuery({
    queryKey: gupshupKeys.all,
    queryFn: async () => {
      const data = await request(gupshupQuery, { shortcode: SHORTCODE, filter: { shortcode: SHORTCODE } });
      const provider = data.providers?.[0];
      const providerKeys = parseJsonObject(provider?.keys);
      const credential = data.credential?.credential;
      return {
        name: provider?.name ?? null,
        credential: credential?.id
          ? ({
              id: credential.id,
              isActive: Boolean(credential.isActive),
              keys: parseJsonObject(credential.keys),
              secrets: parseJsonObject(credential.secrets),
            } satisfies GupshupCredential)
          : null,
        /** What a new credential starts with, per key, as the provider sets it. */
        defaultKeys: Object.fromEntries(
          Object.entries(providerKeys).map(([name, spec]) => [name, parseJsonObject(spec).default ?? null]),
        ),
      };
    },
  });
}

/** The backend refused the change; its message is meant for the user. */
export class GupshupSaveError extends Error {}

export function useSaveGupshup() {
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
      if (result?.errors?.length) throw new GupshupSaveError(result.errors[0]?.message ?? "");
    },
    // A refused save is not harmless either: the backend clears the stored credentials when Gupshup rejects them.
    onSettled: () => queryClient.invalidateQueries({ queryKey: gupshupKeys.all }),
  });
}
