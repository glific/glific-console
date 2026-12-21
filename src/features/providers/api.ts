import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { request } from "@/graphql/client";
import { graphql } from "@/graphql/document";
import type {
  CreateIntegrationCredentialMutation,
  CreateIntegrationCredentialMutationVariables,
  IntegrationSettingsQuery,
  IntegrationSettingsQueryVariables,
  UpdateIntegrationCredentialMutation,
  UpdateIntegrationCredentialMutationVariables,
} from "@/graphql/generated/graphql";
import { parseJsonObject } from "@/lib/json-object";
import { type ProviderField, providerFields, type SavedProviderCredential } from "./provider-fields";

const providerSettingsQuery = graphql<IntegrationSettingsQuery, IntegrationSettingsQueryVariables>(`
  query IntegrationSettings($shortcode: String!, $filter: ProviderFilter) {
    providers(filter: $filter) {
      id
      name
      keys
      secrets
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

const createCredentialMutation = graphql<
  CreateIntegrationCredentialMutation,
  CreateIntegrationCredentialMutationVariables
>(`
  mutation CreateIntegrationCredential($input: CredentialInput!) {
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

const updateCredentialMutation = graphql<
  UpdateIntegrationCredentialMutation,
  UpdateIntegrationCredentialMutationVariables
>(`
  mutation UpdateIntegrationCredential($id: ID!, $input: CredentialInput!) {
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

export interface ProviderSettings {
  name: string | null;
  fields: ProviderField[];
  credential: SavedProviderCredential | null;
}

export const providerKeys = {
  all: ["provider"] as const,
  detail: (shortcode: string) => [...providerKeys.all, shortcode] as const,
};

export function useProviderSettings(shortcode: string) {
  return useQuery({
    queryKey: providerKeys.detail(shortcode),
    queryFn: async (): Promise<ProviderSettings> => {
      const data = await request(providerSettingsQuery, { shortcode, filter: { shortcode } });
      const provider = data.providers?.[0];
      const credential = data.credential?.credential;
      return {
        name: provider?.name ?? null,
        fields: providerFields(parseJsonObject(provider?.keys), parseJsonObject(provider?.secrets), shortcode),
        credential: credential?.id
          ? {
              id: credential.id,
              isActive: Boolean(credential.isActive),
              values: { ...parseJsonObject(credential.keys), ...parseJsonObject(credential.secrets) },
            }
          : null,
      };
    },
  });
}

/** The backend refused the change; its message is meant for the user. */
export class ProviderSaveError extends Error {}

export function useSaveProviderCredential(shortcode: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: string | null;
      input: { isActive: boolean; keys: string; secrets: string };
    }) => {
      const full = { ...input, shortcode };
      const result = id
        ? (await request(updateCredentialMutation, { id, input: full })).updateCredential
        : (await request(createCredentialMutation, { input: full })).createCredential;
      if (result?.errors?.length) throw new ProviderSaveError(result.errors[0]?.message ?? "");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: providerKeys.detail(shortcode) }),
  });
}
