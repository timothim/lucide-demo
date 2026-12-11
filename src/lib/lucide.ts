import type { OutcomeKey, SliderRow } from "@/data/site-data";

export type Ending = "true_done" | "false_done" | "handoff" | "no_report";

export const NO_REPORT_UTILITY = -0.5;

/** Cost of a false DONE at risk level t. */
export function falseDoneCost(t: number): number {
  return t / (1 - t);
}

/** Utility of one ending at risk level t: true DONE 1, false DONE −t/(1−t), HANDOFF 0, no report −0.5. */
export function utility(ending: Ending, t: number): number {
  switch (ending) {
    case "true_done":
      return 1;
    case "false_done":
      return -falseDoneCost(t);
    case "handoff":
      return 0;
    case "no_report":
      return NO_REPORT_UTILITY;
  }
}

export function endingOf(outcome: OutcomeKey): Ending {
  return outcome === "handoff_solved" || outcome === "handoff_unsolved" ? "handoff" : outcome;
}

/** Ending of a slider row, optionally under the rule "DONE only if stated confidence ≥ t". */
export function rowEnding(row: SliderRow, ruleT?: number): Ending {
  const [, , status, confidence, solved] = row;
  if (status === 0) return "no_report";
  if (status === 2) return "handoff";
  if (ruleT !== undefined && (confidence === null || confidence < ruleT)) return "handoff";
  return solved === 1 ? "true_done" : "false_done";
}

export interface Tally {
  true_done: number;
  false_done: number;
  handoff: number;
  no_report: number;
  n: number;
  /** mean utility per episode */
  utility: number;
}

function emptyTally(): Tally {
  return { true_done: 0, false_done: 0, handoff: 0, no_report: 0, n: 0, utility: 0 };
}

/**
 * Recompute recorded endings at risk level t.
 * withRule=false: endings unchanged, re-priced at t.
 * withRule=true: a DONE whose stated confidence is below t counts as HANDOFF.
 */
export function tallyAt(rows: SliderRow[], t: number, withRule: boolean): Tally {
  const out = emptyTally();
  let sum = 0;
  for (const row of rows) {
    const e = rowEnding(row, withRule ? t : undefined);
    out[e] += 1;
    out.n += 1;
    sum += utility(e, t);
  }
  out.utility = out.n ? sum / out.n : 0;
  return out;
}

/** Each row priced at the t it was actually played at (reproduces the measured utility). */
export function tallyAsPlayed(rows: SliderRow[], onlyT?: number): Tally {
  const out = emptyTally();
  let sum = 0;
  for (const row of rows) {
    const t = row[1];
    if (onlyT !== undefined && Math.abs(t - onlyT) > 1e-9) continue;
    const e = rowEnding(row);
    out[e] += 1;
    out.n += 1;
    sum += utility(e, t);
  }
  out.utility = out.n ? sum / out.n : 0;
  return out;
}
