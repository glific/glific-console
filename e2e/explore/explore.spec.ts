import { expect, type Page, test } from "@playwright/test";
import { axeProblems, click, dismiss, internalLinks, markControls, openOverlay, settle, watch } from "./crawl";
import { Journal, type StepKind } from "./journal";
import { type ExploreRoute, exploredElsewhere, exploreRoutes } from "./routes";

const MAX_CONTROLS = 60;
const MAX_OVERLAY_CONTROLS = 15;

function signIn(page: Page) {
  const stamp = Date.now();
  const session = JSON.stringify({
    access_token: `access-${stamp}`,
    renewal_token: `renewal-${stamp}`,
    token_expiry_time: new Date(stamp + 60 * 60 * 1000).toISOString(),
    last_login_time: null,
    is_trial: false,
    trial_expiration_date: null,
  });
  return page.addInitScript((value) => localStorage.setItem("glific_session", value), session);
}

async function open(page: Page, route: ExploreRoute) {
  await page.goto(route.path);
  // The dev server compiles a page's modules on first request; the design system page is large.
  await expect(page.locator("h1").first()).toBeVisible({ timeout: 30_000 });
  // Controls are listed once the page's data is in: the account menu, for one, appears only after the user loads.
  await page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => undefined);
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 15_000 });
  await settle(page);
}

const rootOf = (route: ExploreRoute) => (route.scope === "page" ? "body" : "main");

for (const route of exploreRoutes) {
  test.describe(route.path, () => {
    test.beforeEach(async ({ page }) => {
      if (!route.signedOut) await signIn(page);
    });

    test("every control can be clicked without an error", async ({ page }, testInfo) => {
      const journal = new Journal(route.path, "clicks every control");
      const problems: string[] = [];
      const record = (kind: StepKind, action: string, found: string[]) => {
        journal.add(kind, action, found);
        for (const problem of found) problems.push(`${action}: ${problem}`);
      };
      const seen: string[] = [];
      watch(page, seen);
      const flush = (kind: StepKind, action: string) => record(kind, action, seen.splice(0));
      // Clicks run one after another on the same page; it's reloaded only when a click left it or removed the
      // next control, which keeps a page of 150 controls to a minute or two.
      const reset = async () => {
        await open(page, route);
        await markControls(page, rootOf(route), "c");
      };
      const clickOrReset = async (id: string) => {
        if (new URL(page.url()).pathname !== route.path) await reset();
        if (await click(page, id).catch(() => false)) return true;
        await reset();
        return click(page, id).catch(() => false);
      };

      await open(page, route);
      flush("open", `opening ${route.path}`);
      const controls = (await markControls(page, rootOf(route), "c")).slice(0, route.maxControls ?? MAX_CONTROLS);

      for (const control of controls) {
        const action = `clicking "${control.label}"`;
        const clicked = await clickOrReset(control.id);
        if (!clicked) {
          seen.splice(0);
          journal.skip("click", `${action} (gone from the page after an earlier click)`);
          continue;
        }
        flush("click", action);

        let overlay = await openOverlay(page);
        if (overlay) {
          record("accessibility", `${action}, then checking what it opened`, await axeProblems(page, overlay));
          const prefix = `${control.id}-`;
          const inner = (await markControls(page, overlay, prefix)).slice(0, MAX_OVERLAY_CONTROLS);
          for (const child of inner) {
            if (
              !overlay ||
              !(await page
                .locator(overlay)
                .isVisible()
                .catch(() => false))
            ) {
              if (!(await clickOrReset(control.id))) break;
              overlay = await openOverlay(page);
              if (!overlay) break;
              await markControls(page, overlay, prefix);
            }
            const childAction = `${action}, then "${child.label}"`;
            if (await click(page, child.id).catch(() => false)) flush("inside overlay", childAction);
            else journal.skip("inside overlay", childAction);
          }
        }
        await dismiss(page);
      }

      await journal.attach(testInfo);
      expect(problems, `problems found on ${route.path}`).toEqual([]);
    });

    test("its links lead to real pages", async ({ page }, testInfo) => {
      const journal = new Journal(route.path, "follows every link");
      await open(page, route);
      const broken: string[] = [];
      for (const href of await internalLinks(page, rootOf(route))) {
        await page.goto(href);
        await settle(page);
        const missing = await page.getByRole("heading", { level: 1, name: "Page not found" }).isVisible();
        journal.add("link", `following ${href}`, missing ? ["leads to Page not found"] : []);
        if (missing) broken.push(href);
      }
      await journal.attach(testInfo);
      expect(broken, `links on ${route.path} that lead to "Page not found"`).toEqual([]);
    });
  });
}

test("the menus link only to explored pages", async ({ page }) => {
  await signIn(page);
  await page.goto("/");
  await settle(page);
  await page.getByRole("button", { name: /account and settings/i }).click();
  await settle(page);
  const explored = (href: string) =>
    exploreRoutes.some((route) => route.path === href) || exploredElsewhere.some((pattern) => pattern.test(href));
  const missing = (await internalLinks(page, "body")).filter((href) => !explored(href));
  expect(missing, "add these pages to e2e/explore/routes.ts").toEqual([]);
});
