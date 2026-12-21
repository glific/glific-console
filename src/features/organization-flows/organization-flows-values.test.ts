import { describe, expect, it } from "vitest";
import { organizationFlowsSettings } from "@/mocks/organization-flows";
import { formValues, organizationInput } from "./organization-flows-values";

describe("organisation flows values", () => {
  it("reads the saved settings, with all day when the times cover the whole day", () => {
    const values = formValues({
      ...organizationFlowsSettings,
      regxFlow: { flowId: "2", regx: "^hi", regxOpt: null },
    });
    expect(values).toMatchObject({
      defaultFlowEnabled: false,
      defaultFlowId: "1",
      enabledDays: ["1", "2", "3", "4", "5", "6", "7"],
      allDay: true,
      startTime: "00:00",
      endTime: "23:59",
      newcontactEnabled: false,
      optinEnabled: true,
      optinFlowId: "3",
      regxEnabled: true,
      regxFlowId: "2",
      regx: "^hi",
      regxOpt: "",
    });
    expect(
      formValues({
        ...organizationFlowsSettings,
        outOfOffice: { ...organizationFlowsSettings.outOfOffice, startTime: "09:00:00", endTime: "20:00:00" },
      }).allDay,
    ).toBe(false);
  });

  it("sends every day with its state, full times, and clears a flow that is switched off", () => {
    const values = {
      ...formValues(organizationFlowsSettings),
      defaultFlowEnabled: true,
      enabledDays: ["1", "3"],
      allDay: false,
      startTime: "09:30",
      endTime: "18:00",
      optinEnabled: false,
      regxEnabled: true,
      regxFlowId: "2",
      regx: " ^yes ",
      regxOpt: "",
    };
    const input = organizationInput(values);
    expect(input.outOfOffice).toEqual({
      enabled: true,
      defaultFlowId: "1",
      flowId: null,
      enabledDays: [1, 2, 3, 4, 5, 6, 7].map((id) => ({ id, enabled: id === 1 || id === 3 })),
      startTime: "09:30:00",
      endTime: "18:00:00",
    });
    expect(input.optinFlowId).toBeNull();
    expect(input.newcontactFlowId).toBeNull();
    expect(input.regxFlow).toEqual({ flowId: "2", regx: "^yes", regxOpt: null });
  });

  it("sends the whole day while all day is ticked", () => {
    const input = organizationInput({ ...formValues(organizationFlowsSettings), startTime: "10:00", allDay: true });
    expect(input.outOfOffice?.startTime).toBe("00:00:00");
    expect(input.outOfOffice?.endTime).toBe("23:59:00");
  });
});
