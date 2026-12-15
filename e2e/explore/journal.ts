import type { TestInfo } from "@playwright/test";

export type StepKind = "open" | "click" | "overlay" | "inside overlay" | "accessibility" | "link";
export type Outcome = "ok" | "problem" | "skipped";

export interface JournalStep {
  kind: StepKind;
  action: string;
  outcome: Outcome;
  problems: string[];
}

export interface JournalEntry {
  page: string;
  test: string;
  steps: JournalStep[];
}

export const JOURNAL_ATTACHMENT = "explored.json";

/** What the explorer did on one page, step by step, so a passing run shows what it covered. */
export class Journal {
  readonly steps: JournalStep[] = [];

  constructor(
    private readonly page: string,
    private readonly test: string,
  ) {}

  add(kind: StepKind, action: string, problems: string[] = []) {
    this.steps.push({ kind, action, outcome: problems.length ? "problem" : "ok", problems });
  }

  skip(kind: StepKind, action: string) {
    this.steps.push({ kind, action, outcome: "skipped", problems: [] });
  }

  /** Attached even when the test fails, so the report shows what led up to the failure. */
  async attach(testInfo: TestInfo) {
    const entry: JournalEntry = { page: this.page, test: this.test, steps: this.steps };
    await testInfo.attach(JOURNAL_ATTACHMENT, { body: JSON.stringify(entry), contentType: "application/json" });
    await testInfo.attach("explored.md", { body: toMarkdown(entry), contentType: "text/markdown" });
  }
}

const ICON: Record<Outcome, string> = { ok: "✅", problem: "❌", skipped: "⏭️" };

export function toMarkdown(entry: JournalEntry): string {
  const lines = entry.steps.map((step) => {
    const detail = step.problems.length ? ` (${step.problems.join("; ")})` : "";
    return `- ${ICON[step.outcome]} ${step.kind}: ${step.action}${detail}`;
  });
  return [`### ${entry.page}: ${entry.test}`, "", ...lines, ""].join("\n");
}
