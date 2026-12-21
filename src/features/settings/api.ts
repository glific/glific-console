import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { currentUserKey } from "@/features/auth/current-user";
import { useOrganization } from "@/features/organization/organization";
import { request } from "@/graphql/client";
import { graphql } from "@/graphql/document";
import type {
  CreateCredentialMutation,
  CreateCredentialMutationVariables,
  CredentialInput,
  OrganizationInput,
  OrganizationSettingsQuery,
  OrganizationSettingsQueryVariables,
  ProviderCredentialQuery,
  ProviderCredentialQueryVariables,
  ProviderSettingsQuery,
  ProviderSettingsQueryVariables,
  QualityRatingQuery,
  QualityRatingQueryVariables,
  SettingsLanguagesQuery,
  SettingsLanguagesQueryVariables,
  SettingsProvidersQuery,
  SettingsProvidersQueryVariables,
  UpdateCredentialMutation,
  UpdateCredentialMutationVariables,
  UpdateOrganizationSettingsMutation,
  UpdateOrganizationSettingsMutationVariables,
} from "@/graphql/generated/graphql";

const organizationSettingsQuery = graphql<OrganizationSettingsQuery, OrganizationSettingsQueryVariables>(`
  query OrganizationSettings {
    organization {
      organization {
        id
        name
        signaturePhrase
        contact {
          phone
        }
        defaultLanguage {
          id
        }
        activeLanguages {
          id
        }
        setting {
          lowBalanceThreshold
          criticalBalanceThreshold
          sendWarningMail
          allowBotNumberUpdate
        }
      }
    }
  }
`);

const languagesQuery = graphql<SettingsLanguagesQuery, SettingsLanguagesQueryVariables>(`
  query SettingsLanguages($opts: Opts) {
    languages(opts: $opts) {
      id
      label
    }
  }
`);

const qualityRatingQuery = graphql<QualityRatingQuery, QualityRatingQueryVariables>(`
  query QualityRating {
    qualityRating {
      currentLimit
    }
  }
`);

const providersQuery = graphql<SettingsProvidersQuery, SettingsProvidersQueryVariables>(`
  query SettingsProviders {
    providers {
      id
      name
      shortcode
    }
  }
`);

const providerSettingsQuery = graphql<ProviderSettingsQuery, ProviderSettingsQueryVariables>(`
  query ProviderSettings($filter: ProviderFilter) {
    providers(filter: $filter) {
      id
      name
      shortcode
      keys
      secrets
    }
  }
`);

const providerCredentialQuery = graphql<ProviderCredentialQuery, ProviderCredentialQueryVariables>(`
  query ProviderCredential($shortcode: String!) {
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

const createCredentialMutation = graphql<CreateCredentialMutation, CreateCredentialMutationVariables>(`
  mutation CreateCredential($input: CredentialInput!) {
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

const updateCredentialMutation = graphql<UpdateCredentialMutation, UpdateCredentialMutationVariables>(`
  mutation UpdateCredential($id: ID!, $input: CredentialInput!) {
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

const updateOrganizationMutation = graphql<
  UpdateOrganizationSettingsMutation,
  UpdateOrganizationSettingsMutationVariables
>(`
  mutation UpdateOrganizationSettings($id: ID!, $input: OrganizationInput!) {
    updateOrganization(id: $id, input: $input) {
      organization {
        id
      }
      errors {
        key
        message
      }
    }
  }
`);

export const settingsKeys = {
  all: ["settings"] as const,
  organization: () => [...settingsKeys.all, "organization"] as const,
  languages: () => [...settingsKeys.all, "languages"] as const,
  qualityRating: () => [...settingsKeys.all, "qualityRating"] as const,
  providers: () => [...settingsKeys.all, "providers"] as const,
  provider: (shortcode: string) => [...settingsKeys.providers(), shortcode] as const,
  credential: (shortcode: string) => [...settingsKeys.all, "credential", shortcode] as const,
};

export function useOrganizationSettings() {
  return useQuery({
    queryKey: settingsKeys.organization(),
    queryFn: async () => (await request(organizationSettingsQuery)).organization?.organization ?? null,
  });
}

export function useLanguages() {
  return useQuery({
    queryKey: settingsKeys.languages(),
    queryFn: async () =>
      ((await request(languagesQuery, { opts: { order: "ASC" } })).languages ?? []).flatMap((language) =>
        language?.id ? [{ value: language.id, label: language.label ?? language.id }] : [],
      ),
    staleTime: 30 * 60_000,
  });
}

export function useQualityRating() {
  const isGupshup = useOrganization().data?.bsp?.shortcode === "gupshup";
  return useQuery({
    queryKey: settingsKeys.qualityRating(),
    queryFn: async () => (await request(qualityRatingQuery)).qualityRating?.currentLimit ?? null,
    enabled: isGupshup,
    staleTime: 30 * 60_000,
  });
}

export function useProviders({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    enabled,
    queryKey: settingsKeys.providers(),
    queryFn: async () =>
      ((await request(providersQuery)).providers ?? [])
        .flatMap((provider) =>
          provider?.shortcode && provider.name ? [{ shortcode: provider.shortcode, name: provider.name }] : [],
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    staleTime: 30 * 60_000,
  });
}

/** The backend refused the change; its message is meant for the user. */
export class OrganizationSaveError extends Error {}

export function useUpdateOrganization() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: OrganizationInput }) => {
      const result = (await request(updateOrganizationMutation, { id, input })).updateOrganization;
      if (result?.errors?.length) throw new OrganizationSaveError(result.errors[0]?.message ?? "");
    },
    onSuccess: async () => {
      // The shell shows the organisation's name and the language menu its active languages.
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: settingsKeys.organization(),
        }),
        queryClient.invalidateQueries({ queryKey: ["organization"] }),
        queryClient.invalidateQueries({ queryKey: currentUserKey }),
      ]);
    },
  });
}

export function useProviderSettings(shortcode: string) {
  return useQuery({
    queryKey: settingsKeys.provider(shortcode),
    queryFn: async () => (await request(providerSettingsQuery, { filter: { shortcode } })).providers?.[0] ?? null,
    staleTime: 30 * 60_000,
  });
}

export function useProviderCredential(shortcode: string) {
  return useQuery({
    queryKey: settingsKeys.credential(shortcode),
    queryFn: async () => (await request(providerCredentialQuery, { shortcode })).credential?.credential ?? null,
  });
}

/** The backend refused the credentials; its message is meant for the user. */
export class CredentialSaveError extends Error {}

export function useSaveCredential(shortcode: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id: string | null; input: CredentialInput }) => {
      const result = id
        ? (await request(updateCredentialMutation, { id, input })).updateCredential
        : (await request(createCredentialMutation, { input })).createCredential;
      if (result?.errors?.length) throw new CredentialSaveError(result.errors[0]?.message ?? "");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: settingsKeys.credential(shortcode) }),
  });
}
