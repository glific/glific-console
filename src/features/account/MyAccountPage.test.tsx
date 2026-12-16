import { screen, within } from "@testing-library/react";
import { HttpResponse, http } from "msw";
import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { setLocale } from "@/lib/i18n";
import { MOCK_OTP } from "@/mocks/auth";
import { glificApi } from "@/mocks/handlers";
import { expectNoA11yViolations } from "@/test/axe";
import { worker } from "@/test/msw";
import { renderRoute } from "@/test/render";

// The page is a lazy route; the first test waits for its chunk too.
const nameField = () => screen.findByRole("textbox", { name: "Name" }, { timeout: 5000 });

function capturePassword(errors: { key: string; message: string }[] | null = null) {
  const calls: Record<string, unknown>[] = [];
  worker.use(
    glificApi.mutation("UpdatePassword", ({ variables }) => {
      calls.push(variables.input as Record<string, unknown>);
      return HttpResponse.json({ data: { updateCurrentUser: { user: errors ? null : { id: "1" }, errors } } });
    }),
  );
  return calls;
}

const passwordSection = () => within(screen.getByRole("region", { name: "Password" }));

async function openPasswordForm() {
  renderRoute("/myaccount");
  await userEvent.click(await screen.findByRole("button", { name: "Send a code to my WhatsApp" }, { timeout: 5000 }));
  return screen.findByRole("textbox", { name: "Code" });
}

afterEach(async () => {
  await setLocale("en");
});

describe("My account", () => {
  it("shows the account details read-only, and passes axe", async () => {
    renderRoute("/myaccount");
    await expect.element(await nameField()).toHaveValue("Glific Admin");
    expect(screen.getByRole("heading", { level: 1, name: "My account" })).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Phone number" })).toHaveValue("917834811114");
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveValue("admin@glific.org");
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveAttribute("readonly");
    await expectNoA11yViolations();
  });

  it("shows an error with a retry when the account doesn't load", async () => {
    worker.use(glificApi.query("MyAccount", () => HttpResponse.json({ errors: [{ message: "boom" }] })));
    renderRoute("/myaccount");
    expect(await screen.findByRole("alert", {}, { timeout: 5000 })).toMatchTextContent(/Couldn't load your account/);
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
  });

  it("changes the interface language", async () => {
    const calls: unknown[] = [];
    worker.use(
      glificApi.mutation("UpdateLanguage", ({ variables }) => {
        calls.push(variables.input);
        return HttpResponse.json({ data: { updateCurrentUser: { user: { id: "1" }, errors: null } } });
      }),
    );
    renderRoute("/myaccount");
    await nameField();
    const section = within(screen.getByRole("region", { name: "Glific's language" }));
    expect(section.getByRole("button", { name: "Save" })).toBeDisabled();
    await userEvent.click(section.getByRole("combobox", { name: "Language" }));
    await userEvent.click(await screen.findByRole("option", { name: "हिंदी" }));
    await userEvent.click(section.getByRole("button", { name: "Save" }));
    await expect.poll(() => calls).toEqual([{ languageId: "2" }]);
    expect(await screen.findByText("भाषा बदल दी गई")).toBeVisible();
  });

  it("guards an unsaved language even after the password form opens", async () => {
    const { router } = renderRoute("/myaccount");
    await nameField();
    const section = within(screen.getByRole("region", { name: "Glific's language" }));
    await userEvent.click(section.getByRole("combobox", { name: "Language" }));
    await userEvent.click(await screen.findByRole("option", { name: "हिंदी" }));
    await userEvent.click(screen.getByRole("button", { name: "Send a code to my WhatsApp" }));
    await screen.findByRole("textbox", { name: "Code" });
    await router.navigate("/contacts");
    const dialog = await screen.findByRole("alertdialog", { name: "Leave without saving?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Keep editing" }));
    expect(router.state.location.pathname).toBe("/myaccount");
  });

  it("sends a code to WhatsApp, then changes the password", async () => {
    const otp: unknown[] = [];
    worker.use(
      http.post("*/api/v1/registration/send-otp", async ({ request }) => {
        otp.push(await request.json());
        return HttpResponse.json({ data: { message: "OTP sent" } });
      }),
    );
    const calls = capturePassword();
    const code = await openPasswordForm();
    expect(otp).toEqual([{ user: { phone: "917834811114", registration: "false" } }]);
    await userEvent.fill(code, MOCK_OTP);
    await userEvent.fill(screen.getByLabelText("New password"), "Secret@12345");
    await userEvent.click(passwordSection().getByRole("button", { name: "Save" }));
    await expect.poll(() => calls).toEqual([{ otp: MOCK_OTP, password: "Secret@12345" }]);
    expect(await screen.findByText("Password updated successfully!")).toBeVisible();
    expect(await screen.findByRole("button", { name: "Send a code to my WhatsApp" })).toBeVisible();
  });

  it("checks the password rules before saving", async () => {
    const calls = capturePassword();
    const code = await openPasswordForm();
    await userEvent.fill(code, MOCK_OTP);
    await userEvent.fill(screen.getByLabelText("New password"), "short");
    await userEvent.click(passwordSection().getByRole("button", { name: "Save" }));
    await expect.element(screen.getByLabelText("New password")).toHaveAttribute("aria-invalid", "true");
    expect(calls).toHaveLength(0);
  });

  it("marks a wrong code on the code field", async () => {
    capturePassword([{ key: "otp", message: "incorrect_code" }]);
    const code = await openPasswordForm();
    await userEvent.fill(code, "999999");
    await userEvent.fill(screen.getByLabelText("New password"), "Secret@12345");
    await userEvent.click(passwordSection().getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Please enter a valid OTP")).toBeVisible();
    expect(code).toHaveAttribute("aria-invalid", "true");
  });

  it("says when there were too many attempts", async () => {
    capturePassword([{ key: "otp", message: "too_many_attempts" }]);
    const code = await openPasswordForm();
    await userEvent.fill(code, MOCK_OTP);
    await userEvent.fill(screen.getByLabelText("New password"), "Secret@12345");
    await userEvent.click(passwordSection().getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Too many attempts, please retry after sometime.")).toBeVisible();
  });

  it("sends the code again", async () => {
    let sent = 0;
    worker.use(
      http.post("*/api/v1/registration/send-otp", () => {
        sent += 1;
        return HttpResponse.json({ data: { message: "OTP sent" } });
      }),
    );
    await openPasswordForm();
    await userEvent.click(passwordSection().getByRole("button", { name: "Send the code again" }));
    await expect.poll(() => sent).toBe(2);
  });

  it("says when the code couldn't be sent, and Cancel goes back", async () => {
    worker.use(http.post("*/api/v1/registration/send-otp", () => HttpResponse.json({}, { status: 500 })));
    renderRoute("/myaccount");
    await userEvent.click(await screen.findByRole("button", { name: "Send a code to my WhatsApp" }, { timeout: 5000 }));
    expect(await screen.findByText("Couldn't send a code to 917834811114.")).toBeVisible();
    expect(screen.queryByRole("textbox", { name: "Code" })).toBeNull();

    worker.resetHandlers();
    await userEvent.click(screen.getByRole("button", { name: "Send a code to my WhatsApp" }));
    await screen.findByRole("textbox", { name: "Code" });
    await userEvent.click(passwordSection().getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("textbox", { name: "Code" })).toBeNull();
  });
});
