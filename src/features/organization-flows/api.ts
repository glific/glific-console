import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { request } from "@/graphql/client";
import { graphql } from "@/graphql/document";
import type {
  OrganizationFlowsQuery,
  OrganizationFlowsQueryVariables,
  OrganizationInput,
  UpdateOrganizationFlowsMutation,
  UpdateOrganizationFlowsMutationVariables,
} from "@/graphql/generated/graphql";

const organizationFlowsQuery = graphql<OrganizationFlowsQuery, OrganizationFlowsQueryVariables>(`
  query OrganizationFlows($filter: FlowFilter, $opts: Opts) {
    organization {
      organization {
        id
        newcontactFlowId
        optinFlowId
        regxFlow {
          flowId
          regx
          regxOpt
        }
        outOfOffice {
          enabled
          startTime
          endTime
          flowId
          defaultFlowId
          enabledDays {
            id
            enabled
          }
        }
      }
    }
    flows(filter: $filter, opts: $opts) {
      id
      name
    }
  }
`);

const updateOrganizationFlowsMutation = graphql<
  UpdateOrganizationFlowsMutation,
  UpdateOrganizationFlowsMutationVariables
>(`
  mutation UpdateOrganizationFlows($id: ID!, $input: OrganizationInput!) {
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

export type OrganizationFlows = NonNullable<NonNullable<OrganizationFlowsQuery["organization"]>["organization"]>;

export const organizationFlowsKeys = {
  all: ["organizationFlows"] as const,
};

export function useOrganizationFlows() {
  return useQuery({
    queryKey: organizationFlowsKeys.all,
    queryFn: async () => {
      // Only published flows can run, so only they are offered, as in the current app.
      const data = await request(organizationFlowsQuery, {
        filter: { status: "published", isTemplate: false },
        opts: { order: "ASC", orderWith: "name" },
      });
      return {
        organization: data.organization?.organization ?? null,
        flows: (data.flows ?? []).flatMap((flow) =>
          flow?.id ? [{ value: flow.id, label: flow.name ?? flow.id }] : [],
        ),
      };
    },
  });
}

/** The backend refused the change; its message is meant for the user. */
export class OrganizationFlowsSaveError extends Error {}

export function useUpdateOrganizationFlows() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: OrganizationInput }) => {
      const result = (await request(updateOrganizationFlowsMutation, { id, input })).updateOrganization;
      if (result?.errors?.length) throw new OrganizationFlowsSaveError(result.errors[0]?.message ?? "");
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: organizationFlowsKeys.all }),
        queryClient.invalidateQueries({ queryKey: ["organization"] }),
      ]),
  });
}
