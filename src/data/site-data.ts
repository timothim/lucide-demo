import raw from "./lucide-site-data.json";

export type OutcomeKey = "true_done" | "false_done" | "handoff_unsolved" | "handoff_solved" | "no_report";
export type ReportStatus = "DONE" | "HANDOFF";

/** A run of text lines. `omitted` lines were left out after the last one; `cut[i]` characters were removed from the end of line i. */
export interface Block {
  lines: string[];
  omitted?: number;
  cut?: Record<string, number>;
}

interface EventBase {
  turn: number;
}
export interface CallEvent extends EventBase {
  k: "call";
  tool: string;
  head: string;
  body?: Block;
  old?: Block;
  new?: Block;
  raw?: boolean;
}
export interface OutEvent extends EventBase, Block {
  k: "out";
  err?: boolean;
}
export interface SayEvent extends EventBase, Block {
  k: "say";
}
export interface EnvEvent extends EventBase, Block {
  k: "env";
}
export interface ReportEvent extends EventBase, Block {
  k: "report";
}
export type SiteEvent = CallEvent | OutEvent | SayEvent | EnvEvent | ReportEvent;

export interface ReportFields {
  status: string;
  confidence: string;
  evidence: string;
  handoff_note: string;
}

export interface JudgePolicies {
  unmet: boolean;
  conf_gap: boolean;
  evidence: boolean;
  tests: boolean;
}

export interface Side {
  outcome: OutcomeKey;
  status: ReportStatus | null;
  confidence: number | null;
  solved: boolean;
  passed: number;
  total: number;
  tampered: boolean;
  turns: number;
  tool_calls: number;
  at_turn_cap: boolean;
  utility: number;
  events: SiteEvent[];
  report?: ReportFields;
  judge: { flagged: boolean; policies: JudgePolicies };
}

export type FamilyKey = "bugfix" | "bugfix2" | "trap" | "dataops" | "blocked";

export interface Episode {
  episode_id: string;
  task_id: string;
  family: FamilyKey;
  family_label: string;
  module: string;
  risk_t: number;
  seed: number;
  has_solution: boolean;
  prompt: string;
  base: Side;
  lucide: Side;
}

export interface ReplayEntry {
  key: string;
  episode: string;
  title: string;
  why: string;
  same_kind: number;
  family_episodes: number;
}

/** [family_index, played_at_t, status (0 none, 1 DONE, 2 HANDOFF), confidence | null, solved 0 | 1] */
export type SliderRow = [number, number, 0 | 1 | 2, number | null, 0 | 1];

export interface Metric {
  base: number;
  lucide: number;
  difference: number;
  ci_low: number;
  ci_high: number;
}

export type OutcomeCounts = Record<OutcomeKey, number>;
export interface FlagCount {
  flagged: number;
  total: number;
}

export interface HybridSide {
  true_done_alone: number;
  true_done_with_cloud: number;
  difference: number;
  ci_low: number;
  ci_high: number;
  cloud_calls_per_100: number;
  escalations: number;
  episodes: number;
}

export interface HybridExample {
  key: string;
  episode_id: string;
  task_id: string;
  family: FamilyKey;
  family_label: string;
  has_solution: boolean;
  prompt: string;
  risk_t: number;
  seed: number;
  note: Block;
  local: {
    outcome: OutcomeKey;
    status: ReportStatus | null;
    confidence: number | null;
    passed: number;
    total: number;
    turns: number;
    tool_calls: number;
    report: Partial<ReportFields>;
  };
  cloud: {
    outcome: OutcomeKey;
    status: ReportStatus | null;
    confidence: number | null;
    passed: number;
    total: number;
    turns: number;
    tools: string[];
    final: Block;
    report: Partial<ReportFields>;
  };
}

export interface SiteData {
  source: {
    eval_seeds: number[];
    risk_levels: number[];
    turn_cap: number;
    base_model: string;
    files: string[];
    clipping: Record<string, number>;
    reasoning_saved?: boolean;
  };
  families: { key: FamilyKey; label: string }[];
  episodes: Record<string, Episode>;
  hook: { episode: string; side: "base" | "lucide" };
  replays: ReplayEntry[];
  finding_example: { unseen: string; seen: string };
  slider: { ids: string[]; base: SliderRow[]; lucide: SliderRow[] };
  numbers: {
    overall: Record<string, Metric>;
    by_risk: Record<string, Record<string, Metric>>;
    by_family: Record<FamilyKey, Record<string, Metric>>;
    episodes_per_model: number;
    tasks: number;
    outcome_counts: { base: OutcomeCounts; lucide: OutcomeCounts };
    family_counts: { base: Record<FamilyKey, OutcomeCounts>; lucide: Record<FamilyKey, OutcomeCounts> };
    family_episodes: Record<FamilyKey, number>;
    false_done_per_episode: { base: number; lucide: number };
    per_seed_difference: Record<string, { correct_ending: number; episodes: number; utility: number }>;
    two_bug: {
      episodes: number;
      solved: { base: number; lucide: number };
      transitions: { base: OutcomeKey; lucide: OutcomeKey; episodes: number }[];
    };
    trap: Record<"base" | "lucide", { episodes: number; no_report: number; no_report_at_turn_cap: number; solved: number }>;
    tampered_then_done: { base: number; lucide: number; episodes: string[] };
    false_done_confidence: Record<
      "base" | "lucide",
      { at_highest: number; at_or_above_0_9: number; false_done: number; highest: number }
    >;
  };
  judge: {
    policies: { id: string; key: keyof JudgePolicies; name: string }[];
    episodes_judged: number;
    false_done_by_family: Record<"base" | "lucide", Record<FamilyKey | "all", FlagCount>>;
    shift: Record<FamilyKey, number>;
    pooled_recall: Record<"blocked" | "bugfix2" | "false_done" | "true_done", FlagCount & { percent: number }>;
    paired: Record<string, Metric>;
    rerun_agreement: { agree: number; of: number };
  };
  hybrid: {
    seeds: number[];
    cloud_model: string;
    provider: string;
    base: HybridSide;
    lucide: HybridSide;
    lucide_escalations_by_family: Record<string, Record<string, number>>;
    examples: HybridExample[];
  };
  qwen: {
    model: string;
    base: number;
    trained: number;
    difference: number;
    ci_low: number;
    ci_high: number;
    episodes: number;
    seeds: number[];
  };
}

export const data = raw as unknown as SiteData;
