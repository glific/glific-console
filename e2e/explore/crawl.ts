/// <reference lib="dom" />
// The functions passed to page.evaluate and addInitScript run in the browser.
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

/** Controls a person can click. Links are checked separately, by following them. */
const CONTROL_SELECTOR = [
  "button",
  "[role=button]",
  "[role=tab]",
  "[role=menuitem]",
  "[role=menuitemcheckbox]",
  "[role=menuitemradio]",
  "[role=option]",
  "[role=switch]",
  "[role=checkbox]",
  "[role=radio]",
  "[role=combobox]",
  "summary",
].join(",");

const OVERLAY_SELECTOR = "[role=dialog],[role=alertdialog],[role=menu],[role=listbox]";
const OVERLAY_BEFORE = "data-explore-before";
/** Overlays a click opened: a menu or list box shown inline on the page (as the design system's demos are) isn't one. */
const NEW_OVERLAY = `:is(${OVERLAY_SELECTOR}):not([${OVERLAY_BEFORE}])`;

/** Ending the session would leave every later click on a signed-out page. */
const SKIPPED_LABELS = /\b(log ?out|sign ?out)\b/i;

/** Console messages the app is allowed to print; anything else is a problem. */
const KNOWN_NOISE: RegExp[] = [/Download the React DevTools/];

const MARK = "data-explore";
const SETTLE_MS = 300;
let overlays = 0;

export interface Control {
  id: string;
  label: string;
}

/**
 * Records what goes wrong on the page: uncaught errors, console errors, requests no mock answers, and a button
 * that submits its form without saying so. That last one is how the password toggle submitted the login form: a
 * bare <button> inside a form is a submit button.
 */
export function watch(page: Page, problems: string[]) {
  void page.addInitScript(() => {
    const label = (el: Element) =>
      (el.getAttribute("aria-label") ?? el.textContent ?? el.tagName).replace(/\s+/g, " ").trim().slice(0, 60);
    document.addEventListener(
      "submit",
      (event) => {
        const submitter = (event as SubmitEvent).submitter;
        if (submitter && !submitter.hasAttribute("type")) {
          console.error(`[explore] it submitted its form through a button with no type ("${label(submitter)}")`);
        }
      },
      true,
    );
  });
  page.on("pageerror", (error) => problems.push(`uncaught error: ${error.message}`));
  page.on("console", (message) => {
    const text = message.text();
    if (KNOWN_NOISE.some((noise) => noise.test(text))) return;
    if (message.type() === "error")
      problems.push(text.startsWith("[explore]") ? text.slice(10) : `console error: ${text}`);
    if (message.type() === "warning" && text.includes("[MSW]")) problems.push(`no mock for a request: ${text}`);
  });
}

export async function settle(page: Page) {
  await page.waitForTimeout(SETTLE_MS);
}

/** Numbers the visible, enabled controls inside `root` in document order, so a fresh load numbers them the same. */
export async function markControls(page: Page, root: string, prefix: string): Promise<Control[]> {
  return page.evaluate(
    ({ root, prefix, selector, mark, skipped }) => {
      const scope = document.querySelector(root) ?? document.body;
      const visible = (el: HTMLElement) => {
        const box = el.getBoundingClientRect();
        return box.width > 0 && box.height > 0 && getComputedStyle(el).visibility !== "hidden";
      };
      const controls: { id: string; label: string }[] = [];
      for (const el of Array.from(scope.querySelectorAll<HTMLElement>(selector))) {
        const disabled = el.matches(":disabled") || el.getAttribute("aria-disabled") === "true";
        const label = (el.getAttribute("aria-label") ?? el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
        if (disabled || !visible(el) || new RegExp(skipped, "i").test(label)) continue;
        const id = `${prefix}${controls.length}`;
        el.setAttribute(mark, id);
        controls.push({ id, label: label || el.tagName.toLowerCase() });
      }
      return controls;
    },
    { root, prefix, selector: CONTROL_SELECTOR, mark: MARK, skipped: SKIPPED_LABELS.source },
  );
}

/** Clicks a numbered control; false when it's no longer on the page (an earlier click changed it). */
export async function click(page: Page, id: string): Promise<boolean> {
  const control = page.locator(`[${MARK}="${id}"]`);
  if (!(await control.isVisible().catch(() => false))) return false;
  await page.evaluate(
    ([selector, before]) => {
      for (const el of Array.from(document.querySelectorAll(selector as string))) el.setAttribute(before as string, "");
    },
    [OVERLAY_SELECTOR, OVERLAY_BEFORE],
  );
  await control.click({ timeout: 2000 });
  await settle(page);
  return true;
}

/** Closes whatever the last click opened, so the next control is reachable. */
export async function dismiss(page: Page) {
  for (
    let i = 0;
    i < 3 &&
    (await page
      .locator(NEW_OVERLAY)
      .last()
      .isVisible()
      .catch(() => false));
    i++
  ) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(100);
  }
}

/** The menu or dialog a click opened, if any. */
export async function openOverlay(page: Page): Promise<string | null> {
  const overlay = page.locator(NEW_OVERLAY).last();
  if (!(await overlay.isVisible().catch(() => false))) return null;
  // Numbered, so an overlay left over from an earlier click is never mistaken for this one.
  const id = String(++overlays);
  await overlay.evaluate((el, [mark, id]) => el.setAttribute(`${mark}-overlay`, id as string), [MARK, id]);
  return `[${MARK}-overlay="${id}"]`;
}

/**
 * Known violations in third-party code, each with what's wrong and what would fix it. Keep this short: anything
 * listed here ships to users.
 */
const KNOWN_AXE: { rule: string; selector: string; reason: string }[] = [
  {
    rule: "aria-valid-attr-value",
    selector: "[frimousse-list]",
    reason:
      "frimousse numbers grid rows and columns from 0 (ARIA starts at 1) and finds rows by that number for keyboard " +
      "scrolling, so shifting them in our wrapper breaks the picker. Needs a fix upstream.",
  },
];

export async function axeProblems(page: Page, selector: string): Promise<string[]> {
  let builder = new AxeBuilder({ page }).include(selector).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]);
  for (const known of KNOWN_AXE)
    builder = builder.exclude(`${known.selector} [aria-rowindex], ${known.selector} [aria-colindex]`);
  const results = await builder.analyze();
  return results.violations.map((v) => `axe ${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`);
}

/** Links inside `root` that stay in this app; links to the current app are absolute and left alone. */
export async function internalLinks(page: Page, root: string): Promise<string[]> {
  return page.evaluate((root) => {
    const scope = document.querySelector(root) ?? document.body;
    const hrefs = Array.from(scope.querySelectorAll<HTMLAnchorElement>("a[href]"))
      .filter((a) => a.target !== "_blank")
      .map((a) => a.getAttribute("href") ?? "")
      .filter((href) => href.startsWith("/") && !href.startsWith("//"));
    return [...new Set(hrefs)];
  }, root);
}
