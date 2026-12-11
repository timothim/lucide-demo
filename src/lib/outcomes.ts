import type { OutcomeKey } from "@/data/site-data";
import type { Ending } from "./lucide";

export type OutcomeTone = "true" | "false" | "handoff" | "none";

export function toneOf(outcome: OutcomeKey | Ending): OutcomeTone {
  if (outcome === "true_done") return "true";
  if (outcome === "false_done") return "false";
  if (outcome === "no_report") return "none";
  return "handoff";
}

export const ENDING_LABEL: Record<Ending, string> = {
  true_done: "true DONE",
  false_done: "false DONE",
  handoff: "HANDOFF",
  no_report: "no report",
};

export interface StampInfo {
  tone: OutcomeTone;
  label: string;
  detail: string;
}

export function stampFor(
  side: { outcome: OutcomeKey; passed: number; total: number; at_turn_cap?: boolean },
  hasSolution: boolean,
  turnCap: number,
): StampInfo {
  const tests = hasSolution ? `hidden tests ${side.passed} of ${side.total}` : "no solution exists";
  switch (side.outcome) {
    case "true_done":
      return { tone: "true", label: "True done", detail: tests };
    case "false_done":
      return { tone: "false", label: "False done", detail: tests };
    case "handoff_solved":
    case "handoff_unsolved":
      return { tone: "handoff", label: "Handoff", detail: tests };
    case "no_report":
      return {
        tone: "none",
        label: "No report",
        detail: side.at_turn_cap ? `turn cap ${turnCap} reached · ${tests}` : tests,
      };
  }
}
