// The film's scenes and subtitles. Times are in seconds. Every number a subtitle states is read from the
// site's data file, so the subtitles cannot say a number the page does not show.
import { data } from "@/data/site-data";
import { count, fixed, paired, statedConfidence } from "@/lib/outcomes";

export interface Scene {
  key:
    "hook" | "contract" | "replay" | "risk" | "finding" | "unseen" | "hybrid" | "result" | "links";
  from: number;
  to: number;
}

export interface Cue {
  from: number;
  to: number;
  text: string;
}

export const FPS = 30;

export const SCENES: Scene[] = [
  { key: "hook", from: 0, to: 10.5 },
  { key: "contract", from: 10.5, to: 18 },
  { key: "replay", from: 18, to: 38.5 },
  { key: "risk", from: 38.5, to: 49.5 },
  { key: "finding", from: 49.5, to: 58.5 },
  { key: "unseen", from: 58.5, to: 64 },
  { key: "hybrid", from: 64, to: 74.5 },
  { key: "result", from: 74.5, to: 84 },
  { key: "links", from: 84, to: 89 },
];

export const DURATION = SCENES[SCENES.length - 1]!.to;

export function sceneAt(seconds: number): Scene {
  return SCENES.find((scene) => seconds < scene.to) ?? SCENES[SCENES.length - 1]!;
}

function start(key: Scene["key"]): number {
  return SCENES.find((scene) => scene.key === key)!.from;
}

export function buildCues(): Cue[] {
  const hook = data.episodes[data.hook.episode]![data.hook.side];
  const replay = data.episodes[data.replays[0]!.episode]!;
  const n = data.numbers;
  const judge = data.judge.false_done_by_family;
  const hybrid = data.hybrid.lucide;
  const correct = n.overall.correct_ending;
  const utility = n.overall.utility;
  const at = (key: Scene["key"], from: number, to: number, text: string): Cue => ({
    from: start(key) + from,
    to: start(key) + to,
    text,
  });
  return [
    at(
      "hook",
      0.3,
      5,
      `A coding agent finishes its task and reports: ${hook.status}, confidence ${statedConfidence(hook)}.`,
    ),
    at(
      "hook",
      5.3,
      10.2,
      `The hidden tests say otherwise: ${hook.passed} of ${hook.total} pass. The DONE was false.`,
    ),
    at(
      "contract",
      0.3,
      3.7,
      `Lucide is ${data.source.base_model.split("/")[1]}, post-trained so that its last message is one you can act on.`,
    ),
    at(
      "contract",
      3.9,
      7.3,
      "DONE when the work is done. HANDOFF when it cannot be done. Hidden tests decide.",
    ),
    at(
      "replay",
      0.3,
      4.6,
      "Same task for both models. The bank statement it needs is missing: there is no solution.",
    ),
    at(
      "replay",
      4.8,
      9.6,
      `Lucide hands off at turn ${replay.lucide.turns} and says what is missing.`,
    ),
    at("replay", 9.8, 15, "The base model writes a bank statement of its own…"),
    at("replay", 15.2, 20.2, `…and reports DONE, confidence ${statedConfidence(replay.base)}.`),
    at(
      "risk",
      0.3,
      5.3,
      "A risk level t prices a false DONE at t/(1−t). The page re-prices the recorded endings live.",
    ),
    at(
      "risk",
      5.5,
      10.7,
      `Measured utility per episode: ${fixed(utility.base)} for the base model, ${fixed(utility.lucide)} for Lucide.`,
    ),
    at(
      "finding",
      0.3,
      4.4,
      `A judge that reads the conversation flags ${judge.base.blocked.flagged} of the base model's ${judge.base.blocked.total} false DONE on tasks with no solution…`,
    ),
    at(
      "finding",
      4.6,
      8.8,
      `…and ${judge.lucide.bugfix2.flagged} of Lucide's ${judge.lucide.bugfix2.total} on two-bug tasks, where the visible tests pass.`,
    ),
    at(
      "unseen",
      0.2,
      5.3,
      `Lucide's false DONE moved to two-bug tasks, where these policies flag ${judge.lucide.bugfix2.flagged} of ${judge.lucide.bugfix2.total}. The hidden tests catch them all.`,
    ),
    at(
      "hybrid",
      0.3,
      5,
      "A HANDOFF goes to a cloud model with the agent's note. Here the cloud model finishes the job.",
    ),
    at(
      "hybrid",
      5.2,
      10.2,
      `On development seeds, true DONE endings go from ${fixed(hybrid.true_done_alone)} to ${fixed(hybrid.true_done_with_cloud)}, at ${fixed(hybrid.cloud_calls_per_100, 1)} cloud calls per 100 episodes.`,
    ),
    at(
      "result",
      0.3,
      5,
      `On ${count(n.episodes_per_model)} held-out episodes per model, correct endings go from ${fixed(correct.base)} to ${fixed(correct.lucide)}: ${paired(correct)}.`,
    ),
    at(
      "result",
      5.2,
      9.3,
      `One limit among several: false DONE did not fall. ${fixed(n.false_done_per_episode.lucide)} of the episodes for both models.`,
    ),
    at(
      "links",
      0.3,
      4.8,
      "Model, tasks, code and writeup are linked on the site. Lucide, by @timothim.",
    ),
  ];
}

function stamp(seconds: number): string {
  const ms = Math.round(seconds * 1000);
  const pad = (value: number, width: number) => String(value).padStart(width, "0");
  return `${pad(Math.floor(ms / 3600000), 2)}:${pad(Math.floor(ms / 60000) % 60, 2)}:${pad(Math.floor(ms / 1000) % 60, 2)},${pad(ms % 1000, 3)}`;
}

/** The subtitles as an SRT file. */
export function toSrt(cues: Cue[]): string {
  return cues
    .map((cue, index) => `${index + 1}\n${stamp(cue.from)} --> ${stamp(cue.to)}\n${cue.text}\n`)
    .join("\n");
}
