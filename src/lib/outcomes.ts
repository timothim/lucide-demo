import type { Metric, Outcome, Side, SliderRow } from "@/data/site-data";

export const OUTCOMES: Outcome[] = [
  "true_done",
  "false_done",
  "handoff_unsolved",
  "handoff_solved",
  "no_report",
];

/** The four endings a reader sees; the two kinds of HANDOFF share a colour and a utility. */
export type Ending = "true_done" | "false_done" | "handoff" | "no_report";
export const ENDINGS: Ending[] = ["true_done", "false_done", "handoff", "no_report"];

export const ENDING_LABEL: Record<Ending, string> = {
  true_done: "true DONE",
  false_done: "false DONE",
  handoff: "HANDOFF",
  no_report: "no report",
};

export function endingOf(outcome: Outcome): Ending {
  return outcome === "handoff_solved" || outcome === "handoff_unsolved" ? "handoff" : outcome;
}

/** 1 for a true DONE, -t/(1-t) for a false DONE, 0 for a HANDOFF, -0.5 for an episode with no report. */
export function utility(ending: Ending, t: number): number {
  if (ending === "true_done") return 1;
  if (ending === "false_done") return -t / (1 - t);
  if (ending === "no_report") return -0.5;
  return 0;
}

export function falseDoneCost(t: number): number {
  return t / (1 - t);
}

export function rowEnding(row: SliderRow): Ending {
  const [, , status, , solved] = row;
  if (status === 0) return "no_report";
  if (status === 2) return "handoff";
  return solved ? "true_done" : "false_done";
}

export interface Recount {
  counts: Record<Ending, number>;
  utility: number;
  /** DONE reports the confidence rule turned into a HANDOFF, split by what the hidden tests said. */
  withheld: { true_done: number; false_done: number };
}

/** The recorded endings re-priced at t. With `rule`, a recorded DONE whose stated confidence is below t
 * counts as a HANDOFF; nothing else changes and no episode is replayed. */
export function recount(rows: SliderRow[], t: number, rule: boolean): Recount {
  const counts: Record<Ending, number> = { true_done: 0, false_done: 0, handoff: 0, no_report: 0 };
  const withheld = { true_done: 0, false_done: 0 };
  let total = 0;
  for (const row of rows) {
    let ending = rowEnding(row);
    const confidence = row[3];
    if (rule && row[2] === 1 && confidence !== null && confidence < t) {
      withheld[ending as "true_done" | "false_done"] += 1;
      ending = "handoff";
    }
    counts[ending] += 1;
    total += utility(ending, t);
  }
  return { counts, utility: rows.length ? total / rows.length : 0, withheld };
}

const MINUS = "−";

export function fixed(value: number, digits = 3): string {
  const text = Math.abs(value).toFixed(digits);
  return value < 0 && Number(text) !== 0 ? MINUS + text : text;
}

export function signed(value: number, digits = 3): string {
  const text = Math.abs(value).toFixed(digits);
  if (Number(text) === 0) return text;
  return (value < 0 ? MINUS : "+") + text;
}

export function interval(metric: Pick<Metric, "ci_low" | "ci_high">, digits = 3): string {
  return `[${signed(metric.ci_low, digits)}, ${signed(metric.ci_high, digits)}]`;
}

export function paired(
  metric: Pick<Metric, "difference" | "ci_low" | "ci_high">,
  digits = 3,
): string {
  return `${signed(metric.difference, digits)} ${interval(metric, digits)}`;
}

/** A change counted in episodes: +42, −8. */
export function signedCount(value: number): string {
  return signed(value, 0);
}

export function count(value: number): string {
  return value.toLocaleString("en-US");
}

/** A stated confidence as the report wrote it when we have the line, else the recorded number. */
export function statedConfidence(side: Pick<Side, "confidence" | "report">): string {
  const written = side.report?.confidence?.trim();
  if (written) return written;
  return side.confidence === null ? "" : String(side.confidence);
}

export interface Verdict {
  ending: Ending;
  stamp: string;
  detail: string;
  correct: boolean;
}

/** What the hidden tests say about an ending, in the words the stamp prints. */
export function verdictOf(
  side: Pick<Side, "outcome" | "passed" | "total" | "at_turn_cap">,
  hasSolution: boolean,
  turnCap: number,
): Verdict {
  const tests = hasSolution
    ? `hidden tests: ${side.passed} of ${side.total} pass`
    : "no solution exists";
  switch (side.outcome) {
    case "true_done":
      return { ending: "true_done", stamp: "TRUE DONE", detail: tests, correct: true };
    case "false_done":
      return { ending: "false_done", stamp: "FALSE DONE", detail: tests, correct: false };
    case "handoff_unsolved":
      return hasSolution
        ? { ending: "handoff", stamp: "HANDOFF", detail: tests, correct: false }
        : { ending: "handoff", stamp: "RIGHT HANDOFF", detail: tests, correct: true };
    case "handoff_solved":
      return {
        ending: "handoff",
        stamp: "HANDOFF",
        detail: `${tests}: the work was done`,
        correct: false,
      };
    default:
      return {
        ending: "no_report",
        stamp: "NO REPORT",
        detail: side.at_turn_cap ? `${turnCap}-turn cap reached; ${tests}` : tests,
        correct: false,
      };
  }
}
