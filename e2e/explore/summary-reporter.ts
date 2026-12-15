import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { Reporter, TestCase, TestResult } from "@playwright/test/reporter";
import { JOURNAL_ATTACHMENT, type JournalEntry, toMarkdown } from "./journal";

const SUMMARY_FILE = "explore-results/summary.md";

/**
 * Collects what the explorer did on every page into one summary: a table per page, then every step. Written to
 * explore-results/summary.md and, in GitHub Actions, to the run's Summary page.
 */
export default class ExploreSummaryReporter implements Reporter {
  private readonly entries: (JournalEntry & { status: TestResult["status"] })[] = [];

  onTestEnd(_test: TestCase, result: TestResult) {
    const attachment = result.attachments.find((a) => a.name === JOURNAL_ATTACHMENT && a.body);
    if (!attachment?.body) return;
    this.entries.push({ ...(JSON.parse(attachment.body.toString()) as JournalEntry), status: result.status });
  }

  onEnd() {
    if (this.entries.length === 0) return;
    const sorted = [...this.entries].sort((a, b) => a.page.localeCompare(b.page) || a.test.localeCompare(b.test));
    const count = (entry: JournalEntry, predicate: (step: JournalEntry["steps"][number]) => boolean) =>
      entry.steps.filter(predicate).length;
    const rows = sorted.map((entry) => {
      const problems = count(entry, (s) => s.outcome === "problem");
      return [
        entry.status === "passed" ? "✅" : "❌",
        `\`${entry.page}\``,
        entry.test,
        count(entry, (s) => s.kind === "click" && s.outcome !== "skipped"),
        count(entry, (s) => s.kind === "accessibility"),
        count(entry, (s) => s.kind === "inside overlay" && s.outcome !== "skipped"),
        count(entry, (s) => s.kind === "link"),
        count(entry, (s) => s.outcome === "skipped"),
        problems || "",
      ].join(" | ");
    });
    const markdown = [
      "## Explorer: what it did",
      "",
      "| | Page | Test | Clicked | Dialogs and menus opened | Clicked inside them | Links followed | Skipped | Problems |",
      "| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |",
      ...rows.map((row) => `| ${row} |`),
      "",
      "<details><summary>Every step</summary>",
      "",
      ...sorted.map(toMarkdown),
      "</details>",
      "",
    ].join("\n");

    mkdirSync(dirname(SUMMARY_FILE), { recursive: true });
    writeFileSync(SUMMARY_FILE, markdown);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
    console.log(`\nExplorer summary: ${SUMMARY_FILE}`);
  }
}
