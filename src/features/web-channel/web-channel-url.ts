import { env } from "@/lib/config";

/**
 * Where this organisation's contacts reach the web chat. The domain comes from this console's own host, because one
 * deployment serves production and staging on different domains; VITE_WEB_CHANNEL_URL wins where it can't be derived.
 */
export function webChannelUrl(shortcode: string, hostname: string, configured = env.VITE_WEB_CHANNEL_URL): string {
  if (configured) return configured.replace(/\/+$/, "");
  const labels = hostname.split(".");
  const domain = labels.length > 2 ? labels.slice(1).join(".") : "glific.com";
  return `https://web.${shortcode}.${domain}`;
}
