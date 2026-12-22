import { HttpResponse, http } from "msw";
import { glificApi } from "./api";

export const webChannelProviderKeys = {
  display_name: { type: "string", label: "Display Name", default: null, position: 1 },
  logo_url: {
    type: "upload",
    label: "Logo",
    default: null,
    position: 2,
    max_size_kb: 200,
    upload_folder: "org_logo",
    accept: "image/png,image/jpeg,image/webp,image/svg+xml",
  },
};

// Inline images, so the mock pages load their logo without a network (the explorer fails on any failed request).
const savedLogoUrl =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

export const webChannelCredential = {
  id: "7",
  isActive: true,
  keys: JSON.stringify({
    logo_url: savedLogoUrl,
    display_name: "Protsahan",
    primary_color: "#119656",
    about_description: "We help girls stay in school.",
    about_website: "www.protsahan.org",
    about_address: "",
    about_email: "",
    about_hours: "",
  }),
  secrets: JSON.stringify({
    jwt_signature_secrets: [{ name: "Signing secret", secret: "s".repeat(40) }],
  }),
};

export const uploadedLogoUrl = `${savedLogoUrl}#uploaded`;

/** Uploads are multipart, which the GraphQL handlers don't read, so they're answered by operation name here. */
export const uploadHandler = http.post("*/api", async ({ request }) => {
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data")) return undefined;
  const form = await request.formData();
  if (!String(form.get("query")).includes("UploadWebChannelLogo")) return undefined;
  return HttpResponse.json({ data: { uploadMedia: uploadedLogoUrl } });
});

export const webChannelHandlers = [
  uploadHandler,
  glificApi.query("WebChannel", () =>
    HttpResponse.json({
      data: {
        providers: [{ id: "4", keys: JSON.stringify(webChannelProviderKeys) }],
        credential: { credential: webChannelCredential },
        organization: { organization: { id: "1", shortcode: "protsahan" } },
      },
    }),
  ),
  glificApi.mutation("UpdateWebChannelCredential", ({ variables }) => {
    const { id, input } = variables as { id: string; input: { isActive: boolean; keys: string; secrets: string } };
    return HttpResponse.json({ data: { updateCredential: { credential: { id, ...input }, errors: null } } });
  }),
  glificApi.mutation("CreateWebChannelCredential", ({ variables }) => {
    const { input } = variables as { input: { isActive: boolean; keys: string; secrets: string } };
    return HttpResponse.json({ data: { createCredential: { credential: { id: "8", ...input }, errors: null } } });
  }),
];
