import { screen, within } from "@testing-library/react";
import { HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { currentUserWithRoles, glificApi } from "@/mocks/handlers";
import { staffMembers } from "@/mocks/staff";
import { expectNoA11yViolations } from "@/test/axe";
import { worker } from "@/test/msw";
import { renderRoute } from "@/test/render";

const row = async (name: string) =>
  (await screen.findByRole("cell", { name }, { timeout: 5000 })).closest("tr") as HTMLElement;
// The menu appears once the organisation's number has loaded, a moment after the row.
const openMenu = async (name: string) =>
  userEvent.click(await within(await row(name)).findByRole("button", { name: `Actions for ${name}` }));

function captureUpdate() {
  const calls: { id: string; input: Record<string, unknown> }[] = [];
  worker.use(
    glificApi.mutation("UpdateStaff", ({ variables }) => {
      calls.push(variables as (typeof calls)[number]);
      return HttpResponse.json({ data: { updateUser: { user: { id: "3" }, errors: null } } });
    }),
  );
  return calls;
}

describe("Settings: Staff", () => {
  it("lists staff with their roles and collections, and passes axe", async () => {
    worker.use(currentUserWithRoles(["Admin"]));
    renderRoute("/settings/staff");
    const anita = await row("Anita Rao");
    expect(within(anita).getByText("919820000002")).toBeVisible();
    expect(within(anita).getByText("Staff")).toBeVisible();
    expect(within(anita).getByText("Wardha")).toBeVisible();
    expect(within(await row("Glific support")).getByText("Glific admin")).toBeVisible();
    expect(await screen.findByRole("heading", { level: 2, name: "Staff" })).toBeVisible();
    expect(await screen.findByRole("link", { name: "Staff" })).toHaveAttribute("aria-current", "page");
    await expectNoA11yViolations();
  });

  it("has no menu and no checkbox for the organisation's number or a Glific admin", async () => {
    worker.use(currentUserWithRoles(["Admin"]));
    renderRoute("/settings/staff");
    for (const name of ["Glific bot", "Glific support"]) {
      const locked = await row(name);
      expect(within(locked).queryByRole("button", { name: `Actions for ${name}` })).toBeNull();
      expect(within(locked).getByRole("checkbox", { name: "Select row" })).toBeDisabled();
    }
    await openMenu("Anita Rao");
    const menu = await screen.findByRole("menu");
    expect(
      within(menu)
        .getAllByRole("menuitem")
        .map((item) => item.textContent),
    ).toEqual(["Change role", "Remove"]);
    await userEvent.keyboard("{Escape}");
    // Your own row can't be removed from here either.
    await openMenu("Avantika Shah");
    expect(within(await screen.findByRole("menu")).queryByRole("menuitem", { name: "Remove" })).toBeNull();
  });

  it("drops the selection when the search changes, so Remove can't reach rows off screen", async () => {
    worker.use(currentUserWithRoles(["Admin"]));
    renderRoute("/settings/staff");
    await userEvent.click(within(await row("Anita Rao")).getByRole("checkbox", { name: "Select row" }));
    expect(await screen.findByRole("region", { name: "1 selected" })).toBeVisible();
    await userEvent.fill(screen.getByRole("searchbox"), "Dev");
    await row("Devang Patil");
    expect(screen.queryByRole("region", { name: /selected/ })).toBeNull();
  });

  it("removes the selected members, skipping the ones that can't be removed", async () => {
    worker.use(currentUserWithRoles(["Admin"]));
    const removed: string[] = [];
    worker.use(
      glificApi.mutation("DeleteStaff", ({ variables }) => {
        removed.push((variables as { id: string }).id);
        return HttpResponse.json({ data: { deleteUser: { errors: null } } });
      }),
    );
    renderRoute("/settings/staff");
    await row("Anita Rao");
    await userEvent.click(screen.getByRole("checkbox", { name: "Select all rows" }));
    // The signed-in admin (Avantika) can't select themselves.
    expect(within(await row("Avantika Shah")).getByRole("checkbox", { name: "Select row" })).toBeDisabled();
    const bar = await screen.findByRole("region", { name: "2 selected" });
    await userEvent.click(within(bar).getByRole("button", { name: "Remove" }));
    const confirm = await screen.findByRole("alertdialog", { name: "Remove 2 staff members?" });
    await userEvent.click(within(confirm).getByRole("button", { name: "Remove" }));
    await expect.poll(() => [...removed].sort()).toEqual(["3", "4"]);
    expect(await screen.findByText("2 staff members removed")).toBeVisible();
    expect(screen.queryByRole("region", { name: /selected/ })).toBeNull();
  });

  it("changes a member's role and collections, sending only what changed", async () => {
    worker.use(currentUserWithRoles(["Admin"]));
    const calls = captureUpdate();
    renderRoute("/settings/staff");
    await openMenu("Anita Rao");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Change role" }));
    const dialog = await screen.findByRole("dialog", { name: "Change role" });
    expect(within(dialog).getByRole("checkbox", { name: /assigned collections only/ })).toBeChecked();
    await expectNoA11yViolations(dialog);

    await userEvent.click(within(dialog).getByRole("combobox", { name: "Role" }));
    // Admins can't make a Glific admin.
    expect(screen.queryByRole("option", { name: "Glific admin" })).toBeNull();
    await userEvent.click(await screen.findByRole("option", { name: "Manager" }));
    expect(within(dialog).queryByRole("checkbox", { name: /assigned collections only/ })).toBeNull();
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    await expect.poll(() => calls.length).toBe(1);
    expect(calls[0]).toEqual({
      id: "3",
      input: { name: "Anita Rao", groupIds: ["2"], isRestricted: false, addRoleIds: ["2"], deleteRoleIds: ["3"] },
    });
    expect(await screen.findByText("Staff member saved")).toBeVisible();
  });

  it("keeps a second role when only the name changes, without custom roles", async () => {
    const twoRoles = {
      ...staffMembers[3],
      accessRoles: [
        { id: "2", label: "Manager" },
        { id: "3", label: "Staff" },
      ],
    };
    worker.use(
      currentUserWithRoles(["Admin"]),
      glificApi.query("Staff", () => HttpResponse.json({ data: { users: [twoRoles], countUsers: 1 } })),
    );
    const calls = captureUpdate();
    renderRoute("/settings/staff");
    await openMenu("Devang Patil");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Change role" }));
    const dialog = await screen.findByRole("dialog", { name: "Change role" });
    await userEvent.fill(within(dialog).getByRole("textbox", { name: "Name" }), "Devang P");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await expect.poll(() => calls.length).toBe(1);
    expect(calls[0]?.input).toMatchObject({ name: "Devang P", addRoleIds: [], deleteRoleIds: [] });
  });

  it("checks the name and shows the backend's message when saving is refused", async () => {
    worker.use(
      currentUserWithRoles(["Admin"]),
      glificApi.mutation("UpdateStaff", () =>
        HttpResponse.json({
          data: { updateUser: { user: null, errors: [{ key: "name", message: "Name is taken" }] } },
        }),
      ),
    );
    renderRoute("/settings/staff");
    await openMenu("Devang Patil");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Change role" }));
    const dialog = await screen.findByRole("dialog", { name: "Change role" });
    const name = within(dialog).getByRole("textbox", { name: "Name" });
    await userEvent.clear(name);
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(await within(dialog).findByText("Name is required.")).toBeVisible();
    await userEvent.fill(name, "Devang");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Name is taken")).toBeVisible();
  });

  it("signs an admin out when they take Admin away from themselves", async () => {
    worker.use(currentUserWithRoles(["Admin"]));
    captureUpdate();
    const { router } = renderRoute("/settings/staff");
    await openMenu("Avantika Shah");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Change role" }));
    const dialog = await screen.findByRole("dialog", { name: "Change role" });
    await userEvent.click(within(dialog).getByRole("combobox", { name: "Role" }));
    await userEvent.click(await screen.findByRole("option", { name: "Staff" }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    // Logging out ends on the log-in page.
    await expect.poll(() => router.state.location.pathname).toMatch(/^\/log(out|in)$/);
  });

  it("removes a member after asking", async () => {
    worker.use(currentUserWithRoles(["Admin"]));
    const removed: string[] = [];
    worker.use(
      glificApi.mutation("DeleteStaff", ({ variables }) => {
        removed.push((variables as { id: string }).id);
        return HttpResponse.json({ data: { deleteUser: { errors: null } } });
      }),
    );
    renderRoute("/settings/staff");
    await openMenu("Devang Patil");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));
    const confirm = await screen.findByRole("alertdialog", { name: "Remove Devang Patil?" });
    expect(within(confirm).getByText("Once deleted this action cannot be undone.")).toBeVisible();
    await userEvent.click(within(confirm).getByRole("button", { name: "Remove" }));
    await expect.poll(() => removed).toEqual(["4"]);
    expect(await screen.findByText("Devang Patil removed")).toBeVisible();
  });

  it("keeps the remove dialog open when removing fails", async () => {
    worker.use(
      currentUserWithRoles(["Admin"]),
      glificApi.mutation("DeleteStaff", () =>
        HttpResponse.json({ data: { deleteUser: { errors: [{ key: "id", message: "User has open tickets" }] } } }),
      ),
    );
    renderRoute("/settings/staff");
    await openMenu("Devang Patil");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));
    const confirm = await screen.findByRole("alertdialog", { name: "Remove Devang Patil?" });
    await userEvent.click(within(confirm).getByRole("button", { name: "Remove" }));
    expect(await screen.findByText("User has open tickets")).toBeVisible();
    expect(screen.getByRole("alertdialog", { name: "Remove Devang Patil?" })).toBeVisible();
  });

  it("lets managers open only Staff, edit collections but not roles, and not touch admins", async () => {
    worker.use(currentUserWithRoles(["Manager"]));
    const { router } = renderRoute("/settings");
    await expect.poll(() => router.state.location.pathname).toBe("/settings/staff");
    const nav = await screen.findByRole("navigation", { name: "Settings" });
    expect(
      within(nav)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Staff"]);

    expect(within(await row("Avantika Shah")).queryByRole("button", { name: "Actions for Avantika Shah" })).toBeNull();

    await openMenu("Anita Rao");
    // Managers can't change roles, so the action says what they can do.
    await userEvent.click(await screen.findByRole("menuitem", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit staff member" });
    expect(within(dialog).getByRole("combobox", { name: "Role" })).toBeDisabled();
    expect(within(dialog).getByText("Only admins can change roles.")).toBeVisible();

    const calls = captureUpdate();
    await userEvent.fill(within(dialog).getByRole("textbox", { name: "Name" }), "Anita R");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await expect.poll(() => calls.length).toBe(1);
    expect(calls[0]?.input).not.toHaveProperty("addRoleIds");
    expect(calls[0]?.input).not.toHaveProperty("deleteRoleIds");
  });

  it("keeps managers out of Organisation and staff out of Settings", async () => {
    worker.use(currentUserWithRoles(["Manager"]));
    const { unmount } = renderRoute("/settings/organization");
    expect(await screen.findByRole("heading", { name: "You don't have access to this page" })).toBeVisible();
    unmount();

    worker.use(currentUserWithRoles(["Staff"]));
    renderRoute("/settings/staff");
    expect(await screen.findByRole("heading", { name: "You don't have access to this page" })).toBeVisible();
  });

  it("shows an error with a retry when the staff don't load", async () => {
    worker.use(
      currentUserWithRoles(["Admin"]),
      glificApi.query("Staff", () => HttpResponse.json({ errors: [{ message: "boom" }] })),
    );
    renderRoute("/settings/staff");
    expect(await screen.findByRole("heading", { name: "Couldn't load the staff" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
  });

  it("says so when no one matches the search", async () => {
    worker.use(currentUserWithRoles(["Admin"]));
    renderRoute("/settings/staff");
    await row("Anita Rao");
    await userEvent.fill(screen.getByRole("searchbox"), "zzz");
    expect(await screen.findByText("No staff match your search")).toBeVisible();
  });
});
