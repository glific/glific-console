import { useQuery } from "@tanstack/react-query";
import { request } from "@/graphql/client";
import { graphql } from "@/graphql/document";
import type {
  OrganizationQuery,
  OrganizationQueryVariables,
  OrganizationServicesQuery,
  OrganizationServicesQueryVariables,
} from "@/graphql/generated/graphql";
import { useSession } from "@/lib/use-session";

const organizationQuery = graphql<OrganizationQuery, OrganizationQueryVariables>(`
  query Organization {
    organization {
      organization {
        id
        name
        isTrialOrg
        isSuspended
        trialExpirationDate
        bsp {
          shortcode
        }
      }
    }
  }
`);

const organizationServicesQuery = graphql<OrganizationServicesQuery, OrganizationServicesQueryVariables>(`
  query OrganizationServices {
    organizationServices {
      aiGuardrailEnabled
      askGlificEnabled
      glificAiEnabled
      certificateEnabled
      promptGeneratorEnabled
      rolesAndPermission
      ticketingEnabled
      whatsappFormsEnabled
      whatsappGroupEnabled
      webChannelEnabled
    }
  }
`);

export type OrganizationService =
  | "aiGuardrailEnabled"
  | "askGlificEnabled"
  | "glificAiEnabled"
  | "certificateEnabled"
  | "promptGeneratorEnabled"
  | "rolesAndPermission"
  | "ticketingEnabled"
  | "whatsappFormsEnabled"
  | "whatsappGroupEnabled"
  | "webChannelEnabled";

export function useOrganization() {
  const session = useSession();
  return useQuery({
    queryKey: ["organization"],
    queryFn: async () => (await request(organizationQuery)).organization?.organization ?? null,
    enabled: Boolean(session),
    staleTime: 5 * 60_000,
  });
}

export function useOrganizationServices() {
  const session = useSession();
  const services = useQuery({
    queryKey: ["organizationServices"],
    queryFn: async () => (await request(organizationServicesQuery)).organizationServices ?? null,
    enabled: Boolean(session),
    staleTime: 5 * 60_000,
  });
  return {
    enabled: (service: OrganizationService) => Boolean(services.data?.[service]),
    isLoading: services.isPending,
  };
}
