import { describe, expect, it } from "vitest";
import type { StaffMember } from "./api";
import { assignableRoles, canChangeRoles, isStaffOnly, roleChanges, staffActions } from "./staff-access";

const member = (labels: string[], phone = "911") =>
  ({ id: "9", phone, accessRoles: labels.map((label) => ({ id: label, label })) }) as StaffMember;

const roles = ["Admin", "Manager", "Staff", "Glific_admin", "View only"].map((label) => ({ value: label, label }));

describe("staff access", () => {
  it("locks the organisation's own number for everyone", () => {
    expect(staffActions(["Glific_admin"], member(["Admin"], "917834811114"), "917834811114")).toEqual({
      edit: false,
      remove: false,
    });
  });

  it("locks everyone until the organisation's number has loaded", () => {
    expect(staffActions(["Admin"], member(["Staff"]), undefined)).toEqual({ edit: false, remove: false });
    expect(staffActions(["Admin"], member(["Staff"]), null)).toEqual({ edit: true, remove: true });
  });

  it("keeps Glific admins out of reach of admins and managers, and admins out of reach of managers", () => {
    expect(staffActions(["Admin"], member(["Glific_admin"]), null).edit).toBe(false);
    expect(staffActions(["Manager"], member(["Glific_admin"]), null).edit).toBe(false);
    expect(staffActions(["Manager"], member(["Admin"]), null).remove).toBe(false);
    expect(staffActions(["Manager"], member(["Staff"]), null)).toEqual({ edit: true, remove: true });
    expect(staffActions(["Admin"], member(["Admin"]), null)).toEqual({ edit: true, remove: true });
    expect(staffActions(["Glific_admin"], member(["Glific_admin"]), null).edit).toBe(true);
  });

  it("lets only admins change roles, and offers only the roles they may give", () => {
    expect(canChangeRoles(["Manager"])).toBe(false);
    expect(canChangeRoles(["Admin"])).toBe(true);
    expect(assignableRoles(["Manager"], roles).map((role) => role.label)).toEqual(["Manager", "Staff", "View only"]);
    expect(assignableRoles(["Admin"], roles).map((role) => role.label)).toEqual([
      "Admin",
      "Manager",
      "Staff",
      "View only",
    ]);
    expect(assignableRoles(["Glific_admin"], roles)).toHaveLength(5);
  });

  it("sends only the roles that changed", () => {
    expect(roleChanges(["1"], ["1"])).toEqual({ addRoleIds: [], deleteRoleIds: [] });
    expect(roleChanges(["1"], ["3"])).toEqual({ addRoleIds: ["3"], deleteRoleIds: ["1"] });
    expect(roleChanges(["1", "6"], ["6", "2"])).toEqual({ addRoleIds: ["2"], deleteRoleIds: ["1"] });
  });

  it("limits chats to collections only for a member whose one role is Staff", () => {
    expect(isStaffOnly(["Staff"])).toBe(true);
    expect(isStaffOnly(["Staff", "View only"])).toBe(false);
    expect(isStaffOnly(["Manager"])).toBe(false);
  });
});
