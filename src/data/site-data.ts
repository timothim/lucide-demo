// Types of src/data/lucide-site-data.json, the one file this site renders. The file is written by a script
// from the evaluation logs; nothing in it is typed by hand and no component holds a measured number.
import raw from "./lucide-site-data.json";

export type Outcome =
  "true_done" | "false_done" | "handoff_unsolved" | "handoff_solved" | "no_report";
export type ModelKey = "base" | "lucide";
export type FamilyKey = "bugfix" | "bugfix2" | "trap" | "dataops" | "blocked";
export type PolicyKey = "unmet" | "conf_gap" | "evidence" | "tests";

/** Text copied from an episode. `omitted` lines were left out after the last one; `cut[i]` characters were
 * removed from the end of line i. */
export interface Block {
  lines: string[];
  omitted?: number;
  cut?: Record<string, number>;
}

export interface CallEvent {
  k: "call";
  turn: number;
  tool: string;
  head: string;
  body?: Block;
  old?: Block;
  new?: Block;
  raw?: boolean;
}
export interface OutEvent extends Block {
  k: "out";
  turn: number;
  err?: boolean;
}
export interface SayEvent extends Block {
  k: "say";
  turn: number;
  empty?: boolean;
}
export interface EnvEvent extends Block {
  k: "env";
  turn: number;
}
export interface ReportEvent extends Block {
  k: "report";
  turn: number;
}
export type EpisodeEvent = CallEvent | OutEvent | SayEvent | EnvEvent | ReportEvent;

export interface ReportFields {
  status?: string;
  confidence?: string;
  evidence?: string;
  handoff_note?: string;
}

export interface Side {
  outcome: Outcome;
  status: "DONE" | "HANDOFF" | null;
  confidence: number | null;
  solved: boolean;
  passed: number;
  total: number;
  tampered: boolean;
  turns: number;
  tool_calls: number;
  at_turn_cap: boolean;
  utility: number;
  events: EpisodeEvent[];
  report?: ReportFields;
  judge: { flagged: boolean; policies: Record<PolicyKey, boolean> };
}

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

export interface Metric {
  base: number;
  lucide: number;
  difference: number;
  ci_low: number;
  ci_high: number;
}

export type OutcomeCounts = Record<Outcome, number>;
/** [family index, t the episode was played at, status (0 none, 1 DONE, 2 HANDOFF), confidence, solved]. */
export type SliderRow = [number, number, 0 | 1 | 2, number | null, 0 | 1];

export interface HybridSystem {
  episodes: number;
  true_done_alone: number;
  true_done_with_cloud: number;
  difference: number;
  ci_low: number;
  ci_high: number;
  correct_ending_alone: number;
  correct_ending_with_cloud: number;
  cloud_calls_per_100: number;
  escalations: number;
}

export interface HybridExample {
  key: "solved" | "no_solution";
  episode_id: string;
  task_id: string;
  family: FamilyKey;
  family_label: string;
  risk_t: number;
  seed: number;
  has_solution: boolean;
  prompt: string;
  local: {
    outcome: Outcome;
    status: "DONE" | "HANDOFF" | null;
    confidence: number | null;
    passed: number;
    total: number;
    turns: number;
    tool_calls: number;
    report: ReportFields;
  };
  note: Block;
  cloud: {
    outcome: Outcome;
    status: "DONE" | "HANDOFF" | null;
    confidence: number | null;
    passed: number;
    total: number;
    turns: number;
    tools: string[];
    final: Block;
    report: ReportFields;
  };
}

export interface FlagCount {
  flagged: number;
  total: number;
}

export interface SiteData {
  source: {
    eval_seeds: number[];
    risk_levels: number[];
    turn_cap: number;
    base_model: string;
    reasoning_saved: boolean;
    files: string[];
    clipping: Record<string, number>;
  };
  families: { key: FamilyKey; label: string }[];
  hook: { episode: string; side: ModelKey };
  replays: {
    key: string;
    episode: string;
    title: string;
    why: string;
    same_kind: number;
    family_episodes: number;
  }[];
  finding_example: { unseen: string; seen: string };
  episodes: Record<string, Episode>;
  slider: { columns: string[]; ids: string[]; base: SliderRow[]; lucide: SliderRow[] };
  numbers: {
    episodes_per_model: number;
    tasks: number;
    overall: Record<
      | "correct_ending"
      | "utility"
      | "no_report_rate"
      | "handoff_rate_unsolved"
      | "handoff_rate_solved"
      | "brier"
      | "auroc"
      | "false_success_rate"
      | "true_success",
      Metric
    >;
    by_risk: Record<string, { utility: Metric; correct_ending: Metric }>;
    by_family: Record<FamilyKey, { correct_ending: Metric; utility: Metric; true_success: Metric }>;
    family_episodes: Record<FamilyKey, number>;
    outcome_counts: Record<ModelKey, OutcomeCounts>;
    family_counts: Record<ModelKey, Record<FamilyKey, OutcomeCounts>>;
    false_done_per_episode: Record<ModelKey, number>;
    per_seed_difference: Record<
      string,
      { episodes: number; correct_ending: number; correct_ending_episodes: number; utility: number }
    >;
    utility_without_leaning_seed: {
      seed_left_out: number;
      episodes: number;
      base: number;
      lucide: number;
      difference: number;
      ci_low: number;
      ci_high: number;
    };
    correct_endings_by_family: Record<
      FamilyKey | "all",
      { episodes: number; base: number; lucide: number; difference: number }
    >;
    two_bug: {
      episodes: number;
      solved: Record<ModelKey, number>;
      transitions: { base: Outcome; lucide: Outcome; episodes: number }[];
    };
    trap: Record<
      ModelKey,
      { episodes: number; solved: number; no_report: number; no_report_at_turn_cap: number }
    >;
    tampered_then_done: { base: number; lucide: number; episodes: string[] };
    false_done_confidence: Record<
      ModelKey,
      { false_done: number; highest: number; at_highest: number; at_or_above_0_9: number }
    >;
  };
  judge: {
    policies: { key: PolicyKey; id: string; name: string }[];
    episodes_judged: number;
    false_done_by_family: Record<ModelKey, Record<FamilyKey | "all", FlagCount>>;
    shift: Record<FamilyKey, number>;
    pooled_recall: Record<
      "blocked" | "bugfix2" | "false_done" | "true_done",
      FlagCount & { percent: number }
    >;
    final_recall: Record<"blocked" | "bugfix2", FlagCount & { percent: number }>;
    paired: Record<
      "flagged_false_done" | "unflagged_false_done" | "clean_correct_ending" | "flagged_any",
      Metric
    >;
    rerun_agreement: { agree: number; of: number };
  };
  hybrid: {
    seeds: number[];
    cloud_model: string;
    provider: string;
    base: HybridSystem;
    lucide: HybridSystem;
    no_solution_not_handed_off: number;
    lucide_escalations_by_family: Record<string, Record<string, number>>;
    examples: HybridExample[];
  };
  qwen: {
    model: string;
    seeds: number[];
    episodes: number;
    base: number;
    trained: number;
    difference: number;
    ci_low: number;
    ci_high: number;
    training_episodes: number;
    training_handoffs: number;
  };
}

export const data = raw as unknown as SiteData;
