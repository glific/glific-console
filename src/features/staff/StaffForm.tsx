import { useMemo } from "react";
import { Controller, useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { FormField, useZodForm } from "@/components/form";
import { Spinner } from "@/components/Spinner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Combobox } from "@/components/ui/combobox";
import { DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/sonner";
import { hasRole } from "@/features/auth/current-user";
import { type Option, type StaffMember, StaffSaveError, useUpdateStaff } from "./api";
import { roleName } from "./role-name";
import { isStaffOnly, roleChanges } from "./staff-access";
import { staffSchema } from "./staff-schema";

interface StaffFormProps {
  member: StaffMember;
  /** The roles this user may give. */
  roles: Option[];
  /** Every role, so a member's current one shows by name even when it can't be given. */
  allRoles: Option[];
  collections: Option[];
  multipleRoles: boolean;
  rolesLocked: boolean;
  viewer: { id: string | null; roles: readonly string[] };
  onDone: () => void;
}

export function StaffForm({
  member,
  roles,
  allRoles,
  collections,
  multipleRoles,
  rolesLocked,
  viewer,
  onDone,
}: StaffFormProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const update = useUpdateStaff();
  const schema = useMemo(() => staffSchema(t), [t]);
  const memberRoles = useMemo(
    () =>
      (member.accessRoles ?? []).flatMap((role) =>
        role?.id && role.label ? [{ value: role.id, label: roleName(role.label) }] : [],
      ),
    [member.accessRoles],
  );
  const memberRoleIds = memberRoles.map((role) => role.value);
  // Without custom roles the form shows one role, as in the current app. Changes are measured against what it showed,
  // so saving never drops a second role the member already had.
  const initialRoleIds = multipleRoles ? memberRoleIds : memberRoleIds.slice(0, 1);
  const form = useZodForm(schema, {
    name: member.name ?? "",
    roleIds: initialRoleIds,
    groupIds: (member.groups ?? []).flatMap((group) => (group?.id ? [group.id] : [])),
    isRestricted: Boolean(member.isRestricted),
  });
  const roleIds = useWatch({ control: form.control, name: "roleIds" });
  const knownRoles = [...allRoles, ...memberRoles];
  const labelsOf = (ids: readonly string[]) =>
    ids.flatMap((id) => knownRoles.find((role) => role.value === id)?.label ?? []);
  const staffOnly = isStaffOnly(labelsOf(roleIds));
  const roleOptions = roles.map((role) => ({ ...role, label: roleName(role.label) }));

  const submit = form.handleSubmit(async (values) => {
    try {
      await update.mutateAsync({
        id: member.id,
        self: member.id === viewer.id,
        input: {
          name: values.name,
          groupIds: values.groupIds,
          isRestricted: staffOnly && values.isRestricted,
          ...(rolesLocked ? {} : roleChanges(initialRoleIds, values.roleIds)),
        },
      });
      toast.success(t("staff.edit.saved"));
      onDone();
      // An admin who takes Admin away from themselves loses this page, so they sign out as in the current app.
      if (member.id === viewer.id && hasRole(viewer.roles, "admin") && !hasRole(labelsOf(values.roleIds), "admin")) {
        void navigate("/logout");
      }
    } catch (error) {
      toast.error(error instanceof StaffSaveError && error.message ? error.message : t("staff.edit.error"));
    }
  });

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-stack">
      <DialogHeader>
        <DialogTitle>{rolesLocked ? t("staff.edit.title") : t("staff.edit.changeRole")}</DialogTitle>
        <DialogDescription>{member.phone}</DialogDescription>
      </DialogHeader>
      <FormField
        control={form.control}
        name="name"
        label={t("staff.fields.name")}
        render={({ field, ...aria }) => <Input {...field} {...aria} />}
      />
      <FormField
        control={form.control}
        name="roleIds"
        label={multipleRoles ? t("staff.fields.roles") : t("staff.fields.role")}
        hint={rolesLocked ? t("staff.fields.rolesLocked") : undefined}
        render={({ field, ...aria }) =>
          multipleRoles ? (
            <Combobox
              multiple
              options={roleOptions}
              selectedOptions={knownRoles}
              value={field.value}
              onValueChange={field.onChange}
              disabled={rolesLocked}
              placeholder={t("staff.fields.rolesPlaceholder")}
              {...aria}
            />
          ) : (
            <Combobox
              options={roleOptions}
              selectedOptions={knownRoles}
              value={field.value[0] ?? null}
              onValueChange={(value) => field.onChange(value ? [value] : [])}
              disabled={rolesLocked}
              placeholder={t("staff.fields.rolePlaceholder")}
              {...aria}
            />
          )
        }
      />
      <FormField
        control={form.control}
        name="groupIds"
        label={t("staff.fields.collections")}
        render={({ field, ...aria }) => (
          <Combobox
            multiple
            options={collections}
            value={field.value}
            onValueChange={field.onChange}
            placeholder={t("staff.fields.collectionsPlaceholder")}
            {...aria}
          />
        )}
      />
      {staffOnly ? (
        <Controller
          control={form.control}
          name="isRestricted"
          render={({ field }) => (
            <Field orientation="horizontal">
              <Checkbox
                id="staff-restricted"
                checked={field.value}
                onCheckedChange={(checked) => field.onChange(checked === true)}
                onBlur={field.onBlur}
              />
              <FieldLabel htmlFor="staff-restricted" className="font-normal">
                {t("staff.fields.restricted")}
              </FieldLabel>
            </Field>
          )}
        />
      ) : null}
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={update.isPending}>
            {t("form.cancel")}
          </Button>
        </DialogClose>
        <Button type="submit" disabled={update.isPending || !form.formState.isDirty}>
          {update.isPending ? <Spinner size="sm" label={t("form.saving")} /> : null}
          {t("form.save")}
        </Button>
      </DialogFooter>
    </form>
  );
}
