import { screen, within } from "@testing-library/react";
import { HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { currentUserWithRoles, glificApi } from "@/mocks/handlers";
import { uploadedLogoUrl, webChannelCredential, webChannelProviderKeys } from "@/mocks/web-channel";
import { expectNoA11yViolations } from "@/test/axe";
import { worker } from "@/test/msw";
import { renderRoute } from "@/test/render";

type Input = { isActive: boolean; keys: string; secrets: string };

function captureSaves() {
  const saves: { op: "create" | "update"; input: Input }[] = [];
  worker.use(
    glificApi.mutation("UpdateWebChannelCredential", ({ variables }) => {
      const { id, input } = variables as { id: string; input: Input };
      saves.push({ op: "update", input });
      return HttpResponse.json({ data: { updateCredential: { credential: { id, ...input }, errors: null } } });
    }),
    glificApi.mutation("CreateWebChannelCredential", ({ variables }) => {
      const { input } = variables as { input: Input };
      saves.push({ op: "create", input });
      return HttpResponse.json({ data: { createCredential: { credential: { id: "8", ...input }, errors: null } } });
    }),
  );
  return saves;
}

function withCredential(credential: typeof webChannelCredential | null) {
  worker.use(
    glificApi.query("WebChannel", () =>
      HttpResponse.json({
        data: {
          providers: [{ id: "4", keys: JSON.stringify(webChannelProviderKeys) }],
          credential: { credential },
          organization: { organization: { id: "1", shortcode: "protsahan" } },
        },
      }),
    ),
  );
}

const nameField = () => screen.findByRole("textbox", { name: "Display name" }, { timeout: 5000 });
const save = () => userEvent.click(screen.getByRole("button", { name: "Save" }));

describe("Settings: Web channel", () => {
  it("opens with the saved channel, its test link and colour preview, and passes axe", async () => {
    renderRoute("/settings/web-channel");
    await expect.element(await nameField()).toHaveValue("Protsahan");
    expect(screen.getByRole("heading", { level: 2, name: "Web channel" })).toBeVisible();
    expect(screen.getByText("New")).toBeVisible();
    expect(screen.getByRole("switch", { name: "Chat on your website" })).toBeChecked();
    expect(screen.getByRole("link", { name: "https://web.protsahan.glific.com" })).toHaveAttribute("target", "_blank");
    expect(screen.getByRole("textbox", { name: "Brand colour" })).toHaveValue("#119656");
    expect(screen.getByRole("img", { name: "How the chat looks in this colour" })).toBeVisible();
    expect(screen.getByText(/Text on this colour is (easy|hard) to read/)).toBeVisible();
    expect(screen.getByText("Replace display picture")).toBeVisible();
    expect(screen.getByRole("link", { name: "Web channel" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    await expectNoA11yViolations();
  });

  it("saves an edit, keeping the saved secret", async () => {
    const saves = captureSaves();
    renderRoute("/settings/web-channel");
    await userEvent.fill(await nameField(), "Protsahan Trust");
    expect(screen.getByText(/15\/30/)).toBeVisible();
    await save();
    await expect.poll(() => saves.length).toBe(1);
    expect(saves[0]?.op).toBe("update");
    expect(JSON.parse(saves[0]?.input.keys ?? "{}")).toMatchObject({ display_name: "Protsahan Trust" });
    expect(JSON.parse(saves[0]?.input.secrets ?? "{}").jwt_signature_secrets[0].secret).toBe("s".repeat(40));
    expect(await screen.findByText("Web channel saved")).toBeVisible();
  });

  it("doesn't count tabbing through a lower-case saved colour as a change", async () => {
    withCredential({ ...webChannelCredential, keys: webChannelCredential.keys.replace("#119656", "#4c3bcf") });
    renderRoute("/settings/web-channel");
    const colour = await screen.findByRole("textbox", { name: "Brand colour" });
    expect(colour).toHaveValue("#4C3BCF");
    await userEvent.click(colour);
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });

  it("checks the visible fields and normalises the colour", async () => {
    const saves = captureSaves();
    renderRoute("/settings/web-channel");
    await userEvent.clear(await nameField());
    const colour = screen.getByRole("textbox", { name: "Brand colour" });
    await userEvent.fill(colour, "#f8f8f8");
    await save();
    expect(await screen.findByText("Display name is required.")).toBeVisible();
    expect(screen.getByText("Pick a colour that is not this close to white.")).toBeVisible();
    expect(screen.getByText(/too close to white/)).toBeVisible();
    await userEvent.fill(colour, "abc");
    await userEvent.tab();
    expect(colour).toHaveValue("#AABBCC");
    expect(saves).toHaveLength(0);
  });

  it("asks before turning the channel off, and keeps the settings", async () => {
    const saves = captureSaves();
    renderRoute("/settings/web-channel");
    await nameField();
    await userEvent.click(screen.getByRole("switch", { name: "Chat on your website" }));
    expect(screen.queryByRole("textbox", { name: "Display name" })).toBeNull();
    await save();
    const confirm = await screen.findByRole("alertdialog", { name: "Turn off the web channel?" });
    await expectNoA11yViolations(confirm);
    await userEvent.click(within(confirm).getByRole("button", { name: "Turn off" }));
    await expect.poll(() => saves.length).toBe(1);
    expect(saves[0]?.input.isActive).toBe(false);
    expect(JSON.parse(saves[0]?.input.keys ?? "{}")).toMatchObject({ display_name: "Protsahan" });
    expect(await screen.findByText("The web channel is off.")).toBeVisible();
  });

  it("asks before replacing the signing secret", async () => {
    const saves = captureSaves();
    renderRoute("/settings/web-channel");
    await nameField();
    const secret = screen.getByLabelText("Signing secret");
    await userEvent.fill(secret, "short");
    await save();
    expect(await screen.findByText("Use at least 32 characters.")).toBeVisible();
    await userEvent.fill(secret, "n".repeat(32));
    await save();
    const confirm = await screen.findByRole("alertdialog", { name: "Replace the signing secret?" });
    await userEvent.click(within(confirm).getByRole("button", { name: "Replace secret" }));
    await expect.poll(() => saves.length).toBe(1);
    expect(JSON.parse(saves[0]?.input.secrets ?? "{}").jwt_signature_secrets[0].secret).toBe("n".repeat(32));
  });

  it("sets up a new channel, uploading the display picture", async () => {
    withCredential(null);
    const saves = captureSaves();
    renderRoute("/settings/web-channel");
    const toggle = await screen.findByRole("switch", { name: "Chat on your website" });
    expect(toggle).not.toBeChecked();
    expect(screen.queryByText("The web channel is off.")).toBeNull();
    await userEvent.click(toggle);
    expect(screen.getByText(/No secret yet/)).toBeVisible();

    const big = new File([new Uint8Array(300 * 1024)], "logo.png", { type: "image/png" });
    const picker = document.querySelector<HTMLInputElement>("input[type=file]") as HTMLInputElement;
    await userEvent.upload(picker, big);
    expect(await screen.findByText("That file is 300KB. Please upload something under 200KB.")).toBeVisible();
    await userEvent.upload(picker, new File(["png"], "logo.png", { type: "image/png" }));
    expect(await screen.findByRole("img", { name: "Current display picture" })).toHaveAttribute("src", uploadedLogoUrl);

    await userEvent.fill(await nameField(), "Protsahan");
    await userEvent.fill(screen.getByRole("textbox", { name: "Brand colour" }), "#119656");
    await userEvent.fill(screen.getByRole("textbox", { name: "Description" }), "We help girls stay in school.");
    await userEvent.fill(screen.getByRole("textbox", { name: "Website" }), "protsahan.org");
    await save();
    await expect.poll(() => saves.length).toBe(1);
    expect(saves[0]?.op).toBe("create");
    expect(saves[0]?.input.isActive).toBe(true);
    expect(JSON.parse(saves[0]?.input.keys ?? "{}").logo_url).toBe(uploadedLogoUrl);
  });

  it("shows the backend's message when it refuses the save", async () => {
    worker.use(
      glificApi.mutation("UpdateWebChannelCredential", () =>
        HttpResponse.json({
          data: {
            updateCredential: { credential: null, errors: [{ key: "keys", message: "Logo URL must be https" }] },
          },
        }),
      ),
    );
    renderRoute("/settings/web-channel");
    await userEvent.fill(await nameField(), "Other");
    await save();
    expect(await screen.findByText("Logo URL must be https")).toBeVisible();
  });

  it("shows an error with a retry when the settings don't load", async () => {
    worker.use(glificApi.query("WebChannel", () => HttpResponse.json({ errors: [{ message: "boom" }] })));
    renderRoute("/settings/web-channel");
    expect(await screen.findByRole("heading", { name: "Couldn't load the web channel settings" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
  });

  it("is for admins only", async () => {
    worker.use(currentUserWithRoles(["Manager"]));
    renderRoute("/settings/web-channel");
    expect(await screen.findByRole("heading", { name: "You don't have access to this page" })).toBeVisible();
  });
});
