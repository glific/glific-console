import { HttpResponse } from "msw";
import { glificApi } from "./api";

export const staffRoles = [
  { id: "1", label: "Admin", isReserved: true },
  { id: "2", label: "Manager", isReserved: true },
  { id: "3", label: "Staff", isReserved: true },
  { id: "4", label: "None", isReserved: true },
  { id: "5", label: "Glific_admin", isReserved: true },
  { id: "6", label: "View only", isReserved: false },
];

const role = (id: string) => {
  const found = staffRoles.find((item) => item.id === id);
  return { id, label: found?.label ?? id };
};

export const staffCollections = [
  { id: "1", label: "Field team" },
  { id: "2", label: "Wardha" },
  { id: "3", label: "Parents" },
];

export const staffMembers = [
  {
    id: "1",
    name: "Glific bot",
    phone: "917834811114",
    isRestricted: false,
    accessRoles: [role("1")],
    groups: [],
    contact: { id: "1" },
  },
  {
    id: "2",
    name: "Avantika Shah",
    phone: "919820000001",
    isRestricted: false,
    accessRoles: [role("1")],
    groups: [staffCollections[0]],
    contact: { id: "2" },
  },
  {
    id: "3",
    name: "Anita Rao",
    phone: "919820000002",
    isRestricted: true,
    accessRoles: [role("3")],
    groups: [staffCollections[1]],
    contact: { id: "3" },
  },
  {
    id: "4",
    name: "Devang Patil",
    phone: "919820000003",
    isRestricted: false,
    accessRoles: [role("2")],
    groups: [],
    contact: { id: "4" },
  },
  {
    id: "5",
    name: "Glific support",
    phone: "919820000004",
    isRestricted: false,
    accessRoles: [role("5")],
    groups: [],
    contact: { id: "5" },
  },
];

interface StaffVariables {
  filter?: { name?: string };
  opts?: { limit?: number; offset?: number; order?: "ASC" | "DESC" };
}

export const staffHandlers = [
  glificApi.query("Staff", ({ variables }) => {
    const { filter, opts } = variables as StaffVariables;
    const term = filter?.name?.toLowerCase() ?? "";
    const matched = staffMembers
      .filter((member) => member.name.toLowerCase().includes(term))
      .sort((a, b) => a.name.localeCompare(b.name) * (opts?.order === "DESC" ? -1 : 1));
    const offset = opts?.offset ?? 0;
    return HttpResponse.json({
      data: {
        users: matched.slice(offset, offset + (opts?.limit ?? matched.length)),
        countUsers: matched.length,
      },
    });
  }),
  glificApi.query("StaffRoles", () => HttpResponse.json({ data: { accessRoles: staffRoles } })),
  glificApi.query("StaffCollections", () => HttpResponse.json({ data: { groups: staffCollections } })),
  glificApi.query("StaffOrganizationPhone", () =>
    HttpResponse.json({ data: { organization: { organization: { id: "1", contact: { phone: "917834811114" } } } } }),
  ),
  glificApi.mutation("UpdateStaff", ({ variables }) =>
    HttpResponse.json({ data: { updateUser: { user: { id: (variables as { id: string }).id }, errors: null } } }),
  ),
  glificApi.mutation("DeleteStaff", () => HttpResponse.json({ data: { deleteUser: { errors: null } } })),
];
