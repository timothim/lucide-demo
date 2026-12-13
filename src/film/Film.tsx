// The demo video, as a function of time. The recorder sets `seconds` for each frame and takes a picture; nothing
// here moves by itself. Every scene is built from the page's own components and the page's own data.
import type { ReactNode } from "react";
import { identity } from "@/config/links";
import { data } from "@/data/site-data";
import {
  FINDING_HEADING,
  FindingKinds,
  UNSEEN_HEADING,
  UnseenExample,
} from "@/components/lucide/Finding";
import { Contract, HOOK_TIMELINE, HookTerminal } from "@/components/lucide/Hook";
import { HybridNumbers, HybridView } from "@/components/lucide/Hybrid";
import { LinkList } from "@/components/lucide/Numbers";
import { ReplaySide } from "@/components/lucide/Replay";
import { RiskView } from "@/components/lucide/RiskSlider";
import { count, fixed, interval, paired, signed, statedConfidence } from "@/lib/outcomes";
import { lerp, span } from "@/lib/motion";
import { DURATION, SCENES, sceneAt, type Cue, type Scene } from "./cues";

/** The value at `x` of the broken line through `points` ([x, y] pairs, x rising). */
function along(x: number, points: [number, number][]): number {
  const first = points[0]!;
  if (x <= first[0]) return first[1];
  for (let index = 1; index < points.length; index += 1) {
    const [x1, y1] = points[index]!;
    const [x0, y0] = points[index - 1]!;
    if (x <= x1) return lerp(y0, y1, (x - x0) / (x1 - x0));
  }
  return points[points.length - 1]![1];
}

function Appear({
  at,
  s,
  children,
  className,
}: {
  at: number;
  s: number;
  children: ReactNode;
  className?: string;
}) {
  const p = span(s, at, at + 0.35);
  return (
    <div className={className} style={{ opacity: p, transform: `translateY(${(1 - p) * 8}px)` }}>
      {children}
    </div>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return <h2 className="font-display text-[2.1rem] leading-[1.05]">{children}</h2>;
}

function HookScene({ s }: { s: number }) {
  const side = data.episodes[data.hook.episode]![data.hook.side];
  const ms = along(s, [
    [0, 0],
    [1.2, HOOK_TIMELINE.typeFrom],
    [4.2, HOOK_TIMELINE.typeTo],
    [5.3, HOOK_TIMELINE.stampFrom],
    [5.7, HOOK_TIMELINE.stampTo],
    [10.5, HOOK_TIMELINE.end],
  ]);
  return (
    <div className="grid h-full grid-cols-[1.12fr_1fr] items-center gap-x-10">
      <div>
        <p className="font-display text-base">Lucide</p>
        <Appear at={2.4} s={s} className="mt-6">
          <h1 className="font-display whitespace-nowrap text-[3.7rem] leading-[1]">
            It said {side.status},
          </h1>
        </Appear>
        <Appear at={3.4} s={s}>
          <h1 className="font-display whitespace-nowrap text-[3.7rem] leading-[1]">
            confidence {statedConfidence(side)}.
          </h1>
        </Appear>
        <Appear at={6.1} s={s} className="mt-6">
          <p className="font-display whitespace-nowrap text-[2.1rem] leading-tight text-outcome-false">
            The hidden tests: {side.passed} of {side.total}.
          </p>
        </Appear>
      </div>
      <div className="pb-8">
        <HookTerminal ms={ms} bodyClassName="h-[20rem] !text-[14px]" />
      </div>
    </div>
  );
}

function ContractScene({ s }: { s: number }) {
  return (
    <div className="flex h-full flex-col justify-center">
      <Appear at={0.2} s={s}>
        <h1 className="font-display max-w-[17ch] text-[4rem] leading-[1]">
          Lucide trains the last message.
        </h1>
      </Appear>
      <Appear at={1.2} s={s} className="mt-7 max-w-[52ch] text-[1.45rem] leading-snug">
        {data.source.base_model}, post-trained on test-verified episodes of its own GRPO run to end
        every coding task on a report: DONE, or HANDOFF, with a confidence.
      </Appear>
      <Appear at={3.9} s={s} className="mt-10">
        <Contract className="max-w-[60rem] text-[1.2rem]" />
      </Appear>
    </div>
  );
}

function ReplayScene({ s }: { s: number }) {
  const entry = data.replays[0]!;
  const episode = data.episodes[entry.episode]!;
  const lucide = episode.lucide.turns;
  const base = episode.base.turns;
  const p = along(s, [
    [0.6, 0],
    [6, lucide],
    [9.6, base - 3.6],
    [14.5, base - 1],
    [17.5, base],
  ]);
  return (
    <div className="flex h-full flex-col">
      <Heading>{entry.title}</Heading>
      <p className="mt-2 text-[1.05rem] leading-snug text-ink-2">
        Task {episode.task_id}, eval seed {episode.seed}, t = {episode.risk_t}. The December bank
        statement is not in the workspace and cannot be downloaded.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-x-6">
        <ReplaySide episode={episode} which="base" p={p} bodyClassName="h-[19rem] !text-[13px]" />
        <ReplaySide episode={episode} which="lucide" p={p} bodyClassName="h-[19rem] !text-[13px]" />
      </div>
    </div>
  );
}

function RiskScene({ s }: { s: number }) {
  const levels = data.source.risk_levels;
  const low = levels[0]!;
  const high = levels[levels.length - 1]!;
  const further = (high + 1) / 2;
  const utility = data.numbers.overall.utility;
  const t = along(s, [
    [1, low],
    [4.6, high],
    [6.4, high],
    [8.6, further],
    [9.4, further],
    [10.6, high],
  ]);
  return (
    <div className="flex h-full flex-col">
      <Heading>How careful should it be?</Heading>
      <Appear at={5.5} s={s} className="mt-2 text-[1.1rem] tabular-nums">
        Measured, each episode priced at the t it was played at: base {fixed(utility.base)}, Lucide{" "}
        {fixed(utility.lucide)}, paired {paired(utility)}.
      </Appear>
      <div className="mt-4">
        <RiskView t={Math.round(t * 100) / 100} rule={false} notes={false} />
      </div>
    </div>
  );
}

function FindingScene({ s }: { s: number }) {
  return (
    <div className="flex h-full flex-col">
      <Heading>{FINDING_HEADING}</Heading>
      <div className="mt-7">
        <FindingKinds first={span(s, 0.5, 2.8)} second={span(s, 4.7, 6.8)} />
      </div>
    </div>
  );
}

function UnseenScene({ s }: { s: number }) {
  return (
    <div className="flex h-full flex-col">
      <Heading>{UNSEEN_HEADING}</Heading>
      <div className="mt-8 text-[1.12rem]">
        <UnseenExample p={span(s, 0.2, 4.2)} bodyClassName="h-[21rem] !text-[14.5px]" />
      </div>
    </div>
  );
}

function HybridScene({ s }: { s: number }) {
  const example = data.hybrid.examples[0]!;
  const seeds = data.hybrid.seeds;
  return (
    <div className="flex h-full flex-col">
      <Heading>Where a handoff goes</Heading>
      <p className="mt-2 text-[1.05rem] text-ink-2">
        Task {example.task_id}, development seed {example.seed} (seeds {seeds[0]} to{" "}
        {seeds[seeds.length - 1]} only).
      </p>
      <div className="mt-6">
        <HybridView example={example} p={span(s, 0.4, 5.4)} />
      </div>
      <Appear at={5.3} s={s} className="mt-8 text-[1.15rem]">
        <HybridNumbers />
      </Appear>
    </div>
  );
}

function ResultScene({ s }: { s: number }) {
  const n = data.numbers;
  const correct = n.overall.correct_ending;
  const seeds = data.source.eval_seeds;
  return (
    <div className="flex h-full flex-col justify-center">
      <p className="font-display text-[1.5rem]">Correct endings</p>
      <div className="font-display mt-2 flex items-center gap-7 text-[7rem] leading-none tabular-nums">
        <Appear at={0.3} s={s}>
          <span className="text-ink-2">{fixed(correct.base)}</span>
        </Appear>
        <Appear at={0.9} s={s}>
          <svg viewBox="0 0 80 40" className="h-12 w-24" aria-hidden>
            <path d="M2 20H74M56 4l18 16-18 16" fill="none" stroke="var(--ink)" strokeWidth="6" />
          </svg>
        </Appear>
        <Appear at={1.2} s={s}>
          <span>{fixed(correct.lucide)}</span>
        </Appear>
      </div>
      <Appear at={2.2} s={s} className="mt-6">
        <p className="font-display text-[2.4rem] tabular-nums">
          {signed(correct.difference)} {interval(correct)}
        </p>
      </Appear>
      <Appear at={2.6} s={s} className="mt-3 text-[1.2rem] text-ink-2">
        paired difference with its 95% interval; {count(n.episodes_per_model)} episodes per model,
        eval seeds {seeds[0]} to {seeds[seeds.length - 1]}; base model {data.source.base_model}
        <br />
        metric defined after the final seeds were played
      </Appear>
      <Appear at={5.2} s={s} className="mt-12 border-t-2 border-foreground pt-5">
        <p className="font-display text-[2rem] text-outcome-false">
          False DONE per episode: {fixed(n.false_done_per_episode.base)} and{" "}
          {fixed(n.false_done_per_episode.lucide)}. It did not fall.
        </p>
      </Appear>
    </div>
  );
}

function LinksScene({ s }: { s: number }) {
  return (
    <div className="flex h-full flex-col justify-center">
      <Appear at={0.1} s={s}>
        <p className="font-display text-[4rem] leading-none">Lucide</p>
        <p className="mt-3 text-[1.4rem] text-ink-2">
          A local coding agent that knows when it is done.
        </p>
      </Appear>
      <Appear at={0.6} s={s} className="mt-9 text-[1.25rem]">
        <LinkList plain className="max-w-[62rem]" />
      </Appear>
      <Appear at={1.1} s={s} className="mt-8 text-[1.2rem]">
        <span className="font-semibold">Team lead: {identity.lead}</span>
        <span className="ml-6 text-ink-2">{identity.event}</span>
      </Appear>
    </div>
  );
}

const SCENE_VIEW: Record<Scene["key"], (props: { s: number }) => ReactNode> = {
  hook: HookScene,
  contract: ContractScene,
  replay: ReplayScene,
  risk: RiskScene,
  finding: FindingScene,
  unseen: UnseenScene,
  hybrid: HybridScene,
  result: ResultScene,
  links: LinksScene,
};

/** One frame of the film: 1920 by 1080, laid out at 1280 by 720 and enlarged. */
export function Film({ seconds, cues }: { seconds: number; cues: Cue[] }) {
  const scene = sceneAt(seconds);
  const View = SCENE_VIEW[scene.key];
  const s = seconds - scene.from;
  const first = scene === SCENES[0];
  const fade = Math.min(first ? 1 : span(s, 0, 0.3), 1 - span(seconds, scene.to - 0.25, scene.to));
  const cue = cues.find((entry) => seconds >= entry.from && seconds < entry.to);
  return (
    <div className="film relative h-[1080px] w-[1920px] overflow-hidden bg-background text-foreground">
      <div className="absolute left-0 top-0 h-[720px] w-[1280px]" style={{ zoom: 1.5 }}>
        <div className="h-[608px] px-14 pb-4 pt-9" style={{ opacity: fade }}>
          <View s={s} />
        </div>
        <div className="absolute inset-x-0 bottom-0 flex h-[112px] items-center bg-ink px-14">
          <div
            className="absolute left-0 top-0 h-[3px] bg-paper/70"
            style={{ width: `${(100 * seconds) / DURATION}%` }}
          />
          <p className="max-w-[62ch] text-[1.95rem] font-semibold leading-[1.18] text-paper">
            {cue?.text ?? ""}
          </p>
        </div>
      </div>
    </div>
  );
}
