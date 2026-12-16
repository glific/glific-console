import { useMutation, useQuery } from "@tanstack/react-query";
import { request } from "@/graphql/client";
import { graphql } from "@/graphql/document";
import type {
  MyAccountQuery,
  MyAccountQueryVariables,
  UpdatePasswordMutation,
  UpdatePasswordMutationVariables,
} from "@/graphql/generated/graphql";
import { sendOtp } from "@/lib/auth";

const myAccountQuery = graphql<MyAccountQuery, MyAccountQueryVariables>(`
  query MyAccount {
    currentUser {
      user {
        id
        name
        phone
        email
      }
    }
  }
`);

const updatePasswordMutation = graphql<UpdatePasswordMutation, UpdatePasswordMutationVariables>(`
  mutation UpdatePassword($input: CurrentUserInput!) {
    updateCurrentUser(input: $input) {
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

export const accountKeys = {
  all: ["account"] as const,
  me: () => [...accountKeys.all, "me"] as const,
};

export function useMyAccount() {
  return useQuery({
    queryKey: accountKeys.me(),
    queryFn: async () => (await request(myAccountQuery)).currentUser?.user ?? null,
  });
}

/** The backend refused the code: `incorrect_code`, or too many attempts. */
export class PasswordCodeError extends Error {}

export function useSendPasswordCode() {
  return useMutation({ mutationFn: (phone: string) => sendOtp(phone, "reset") });
}

export function useUpdatePassword() {
  return useMutation({
    mutationFn: async ({ otp, password }: { otp: string; password: string }) => {
      const result = (await request(updatePasswordMutation, { input: { otp, password } })).updateCurrentUser;
      const error = result?.errors?.[0];
      if (error) throw new PasswordCodeError(error.message ?? "");
    },
  });
}
