import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { currentUserKey } from "@/features/auth/current-user";
import { useOrganizationServices } from "@/features/organization/organization";
import { request } from "@/graphql/client";
import { graphql } from "@/graphql/document";
import type {
  DeleteStaffMutation,
  DeleteStaffMutationVariables,
  StaffCollectionsQuery,
  StaffCollectionsQueryVariables,
  StaffOrganizationPhoneQuery,
  StaffOrganizationPhoneQueryVariables,
  StaffQuery,
  StaffQueryVariables,
  StaffRolesQuery,
  StaffRolesQueryVariables,
  UpdateStaffMutation,
  UpdateStaffMutationVariables,
  UserInput,
} from "@/graphql/generated/graphql";

const staffQuery = graphql<StaffQuery, StaffQueryVariables>(`
  query Staff($filter: UserFilter, $opts: Opts) {
    users(filter: $filter, opts: $opts) {
      id
      name
      phone
      isRestricted
      accessRoles {
        id
        label
      }
      groups {
        id
        label
      }
      contact {
        id
      }
    }
    countUsers(filter: $filter)
  }
`);

const rolesQuery = graphql<StaffRolesQuery, StaffRolesQueryVariables>(`
  query StaffRoles {
    accessRoles {
      id
      label
      isReserved
    }
  }
`);

const collectionsQuery = graphql<StaffCollectionsQuery, StaffCollectionsQueryVariables>(`
  query StaffCollections($opts: Opts) {
    groups(opts: $opts) {
      id
      label
    }
  }
`);

const organizationPhoneQuery = graphql<StaffOrganizationPhoneQuery, StaffOrganizationPhoneQueryVariables>(`
  query StaffOrganizationPhone {
    organization {
      organization {
        id
        contact {
          phone
        }
      }
    }
  }
`);

const updateStaffMutation = graphql<UpdateStaffMutation, UpdateStaffMutationVariables>(`
  mutation UpdateStaff($id: ID!, $input: UserInput!) {
    updateUser(id: $id, input: $input) {
      user {
        id
      }
      errors {
        key
        message
      }
    }
  }
`);

const deleteStaffMutation = graphql<DeleteStaffMutation, DeleteStaffMutationVariables>(`
  mutation DeleteStaff($id: ID!) {
    deleteUser(id: $id) {
      errors {
        key
        message
      }
    }
  }
`);

export type StaffMember = NonNullable<NonNullable<StaffQuery["users"]>[number]> & { id: string };

export interface Option {
  value: string;
  label: string;
}

export interface StaffParams {
  term: string;
  pageIndex: number;
  pageSize: number;
  order: "ASC" | "DESC";
}

export const staffKeys = {
  all: ["staff"] as const,
  lists: () => [...staffKeys.all, "list"] as const,
  list: (params: StaffParams) => [...staffKeys.lists(), params] as const,
  update: () => [...staffKeys.all, "update"] as const,
  roles: () => [...staffKeys.all, "roles"] as const,
  collections: () => [...staffKeys.all, "collections"] as const,
  organizationPhone: () => [...staffKeys.all, "organizationPhone"] as const,
};

export function useStaff(params: StaffParams) {
  return useQuery({
    queryKey: staffKeys.list(params),
    queryFn: async () => {
      const data = await request(staffQuery, {
        filter: params.term ? { name: params.term } : {},
        opts: {
          limit: params.pageSize,
          offset: params.pageIndex * params.pageSize,
          order: params.order,
          orderWith: "name",
        },
      });
      return {
        rows: (data.users ?? []).filter((user): user is StaffMember => Boolean(user?.id)),
        total: data.countUsers ?? 0,
      };
    },
    placeholderData: keepPreviousData,
  });
}

/** The roles a user can be given: only the built-in ones unless the organisation has custom roles, as today. */
export function useStaffRoles() {
  const dynamic = useOrganizationServices().enabled("rolesAndPermission");
  const roles = useQuery({
    queryKey: staffKeys.roles(),
    queryFn: async () => (await request(rolesQuery)).accessRoles ?? [],
    staleTime: 5 * 60_000,
  });
  const options: Option[] = (roles.data ?? []).flatMap((role) =>
    role?.id && role.label && (dynamic || role.isReserved) ? [{ value: role.id, label: role.label }] : [],
  );
  return { ...roles, options, dynamic };
}

export function useStaffCollections() {
  return useQuery({
    queryKey: staffKeys.collections(),
    queryFn: async () =>
      ((await request(collectionsQuery, { opts: { order: "ASC" } })).groups ?? []).flatMap((group) =>
        group?.id && group.label ? [{ value: group.id, label: group.label }] : [],
      ),
    staleTime: 5 * 60_000,
  });
}

export function useOrganizationPhone() {
  return useQuery({
    queryKey: staffKeys.organizationPhone(),
    queryFn: async () => (await request(organizationPhoneQuery)).organization?.organization?.contact?.phone ?? null,
    staleTime: 30 * 60_000,
  });
}

/** The backend refused the change; its message is meant for the user. */
export class StaffSaveError extends Error {}

export function useUpdateStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: staffKeys.update(),
    mutationFn: async ({ id, input }: { id: string; input: UserInput; self: boolean }) => {
      const result = (await request(updateStaffMutation, { id, input })).updateUser;
      if (result?.errors?.length) throw new StaffSaveError(result.errors[0]?.message ?? "");
    },
    onSuccess: (_, { self }) => {
      // Not awaited: Save is done once the backend agrees, and roles, collections and the phone haven't changed.
      void queryClient.invalidateQueries({ queryKey: staffKeys.lists() });
      // The account menu and every access check read the signed-in user's name and roles.
      if (self) void queryClient.invalidateQueries({ queryKey: currentUserKey });
    },
  });
}

/** Removes members one by one, as the backend has no bulk delete; the ones it refuses are reported, not retried. */
export function useDeleteStaffMembers() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (ids: readonly string[]) => {
      const refused: string[] = [];
      for (const id of ids) {
        try {
          const result = (await request(deleteStaffMutation, { id })).deleteUser;
          if (result?.errors?.length) refused.push(result.errors[0]?.message ?? "");
        } catch {
          refused.push("");
        }
      }
      return { removed: ids.length - refused.length, refused };
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: staffKeys.lists() });
    },
  });
}

export function useDeleteStaff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const result = (await request(deleteStaffMutation, { id })).deleteUser;
      if (result?.errors?.length) throw new StaffSaveError(result.errors[0]?.message ?? "");
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: staffKeys.lists() });
    },
  });
}
