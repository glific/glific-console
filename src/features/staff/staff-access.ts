import { hasRole } from "@/features/auth/current-user";
import type { Option, StaffMember } from "./api";

const labelsOf = (member: Pick<StaffMember, "accessRoles">) =>
  (member.accessRoles ?? []).flatMap((role) => (role?.label ? [role.label] : []));

/**
 * What the signed-in user may do to a staff member: the same rules as the current app's Staff Management.
 * `organizationPhone` is undefined until it has loaded; until then every member is locked, so the chatbot's own user
 * can't be edited or removed by mistake.
 */
export function staffActions(
  viewerRoles: readonly string[],
  member: StaffMember,
  organizationPhone: string | null | undefined,
) {
  const memberRoles = labelsOf(member);
  const locked =
    organizationPhone === undefined ||
    // The organisation's own number runs the chatbot; nobody edits or removes it.
    (organizationPhone !== null && member.phone === organizationPhone) ||
    ((hasRole(viewerRoles, "admin") || hasRole(viewerRoles, "manager")) && hasRole(memberRoles, "glific_admin")) ||
    (hasRole(viewerRoles, "manager") && hasRole(memberRoles, "admin"));
  return { edit: !locked, remove: !locked };
}

/** Managers can't change roles; they can still change a member's name and collections. */
export function canChangeRoles(viewerRoles: readonly string[]) {
  return !hasRole(viewerRoles, "manager") || hasRole(viewerRoles, "admin") || hasRole(viewerRoles, "glific_admin");
}

/** Managers can't hand out Admin, and only Glific can make a Glific admin. */
export function assignableRoles(viewerRoles: readonly string[], roles: Option[]) {
  return roles.filter((role) => {
    if (hasRole([role.label], "glific_admin")) return hasRole(viewerRoles, "glific_admin");
    if (hasRole([role.label], "admin")) return !hasRole(viewerRoles, "manager") || hasRole(viewerRoles, "admin");
    return true;
  });
}

export function roleChanges(before: readonly string[], after: readonly string[]) {
  return {
    addRoleIds: after.filter((id) => !before.includes(id)),
    deleteRoleIds: before.filter((id) => !after.includes(id)),
  };
}

/** Only a member whose one role is Staff can be limited to their collections' contacts. */
export function isStaffOnly(roleLabels: readonly string[]) {
  return roleLabels.length === 1 && hasRole(roleLabels, "staff");
}
