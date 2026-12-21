/**
 * Every page the explorer opens and clicks through, on mock data. A new page must be added here: the "menus link
 * only to explored pages" test fails when the rail or account menu links to a page that isn't listed.
 */
export interface ExploreRoute {
  path: string;
  /** Signed-out pages are opened without a session. */
  signedOut?: boolean;
  /**
   * Where to look for controls. The shell (rail, account menu, right panel) is the same on every page, so it's
   * explored once, on Home; other pages explore only their own content.
   */
  scope?: "page" | "main";
  /** Upper bound on controls clicked, so one large page can't stall the run. */
  maxControls?: number;
}

export const exploreRoutes: ExploreRoute[] = [
  { path: "/", scope: "page" },
  { path: "/contacts" },
  { path: "/assistants" },
  { path: "/assistants/1" },
  { path: "/assistants/add" },
  { path: "/settings/organization" },
  { path: "/settings/google_cloud_storage" },
  { path: "/settings/gupshup" },
  { path: "/myaccount" },
  { path: "/settings/staff" },
  { path: "/settings/web-channel" },
  { path: "/settings/gupshup" },
  { path: "/settings/flows" },
  { path: "/settings/maytapi" },
  { path: "/settings/bigquery" },
  { path: "/settings/google_sheets" },
  { path: "/settings/google_slides" },
  { path: "/settings/google_cloud_storage" },
  { path: "/settings/exotel" },
  { path: "/design-system", maxControls: 150 },
  // Every Library page not rebuilt yet is the same "coming soon" page; one stands for them all.
  { path: "/library/templates" },
  { path: "/interactive-message" },
  { path: "/interactive-message/2" },
  { path: "/interactive-message/add" },
  { path: "/interactive-message/1/edit" },
  { path: "/nowhere" },
  { path: "/login", signedOut: true, scope: "page" },
  { path: "/register", signedOut: true, scope: "page" },
  { path: "/forgot-password", signedOut: true, scope: "page" },
  { path: "/trial", signedOut: true, scope: "page" },
];

/** Pages the menus may link to that are explored under another path (a redirect, or a page with an ID). */
export const exploredElsewhere: RegExp[] = [
  // Logging out ends the session; the auth flow in e2e/flows covers it.
  /^\/logout$/,
  // The other coming-soon Library pages, explored as /library/templates.
  /^\/library\/[a-z-]+$/,
  // Each message's page and form, explored on the mock's messages above.
  /^\/interactive-message\/\d+(\/edit)?$/,
  // Settings opens on its Organisation tab, explored above.
  /^\/settings$/,
  // Every integration is the same page; Google Cloud Storage and Gupshup stand for them all.
  /^\/settings\/(bigquery|google_sheets|maytapi)$/,
];
