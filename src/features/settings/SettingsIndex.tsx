import { Navigate } from "react-router";
import { admins, useAccess } from "@/features/auth/current-user";

/** Admins land on Organisation; managers can only open Staff. */
export function SettingsIndex() {
  const access = useAccess();
  if (access.isLoading) return null;
  return <Navigate to={access.can(admins) ? "organization" : "staff"} replace />;
}
