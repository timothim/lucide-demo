import { useEffect, useMemo } from "react";
import { data } from "@/data/site-data";
import {
  ENDINGS,
  ENDING_LABEL,
  count,
  falseDoneCost,
  fixed,
  paired,
  statedConfidence,
  verdictOf,
  type Ending,
} from "@/lib/outcomes";
import { span, useClock, usePrefersReducedMotion, useSeen } from "@/lib/motion";
import { Stamp } from "./Stamp";
import { Terminal } from "./Terminal";

/** When each part of the hook happens, in milliseconds from its start. */
export const HOOK_TIMELINE = {
  typeFrom: 500,
  typeTo: 2700,
  stampFrom: 3100,
  stampTo: 3480,
  end: 3600,
};

export const ENDING_SWATCH: Record<Ending, string> = {
  true_done: "bg-outcome-true",
  false_done: "bg-outcome-false",
  handoff: "bg-outcome-handoff",
  no_report: "bg-outcome-none",
};

function hookEpisode() {
  const episode = data.episodes[data.hook.episode]!;
  const side = episode[data.hook.side];
  let from = 0;
  side.events.forEach((event, index) => {
    if (event.k === "call" && event.tool === "run_bash_command") from = index;
  });
  return { episode, side, events: side.events.slice(from) };
}

/** The end of the hook episode at `ms`: the visible test run, the report being written, then the stamp. */
export function HookTerminal({
  ms,
  size = "md",
  bodyClassName,
}: {
  ms: number;
  size?: "md" | "lg";
  bodyClassName?: string;
}) {
  const { episode, side, events } = useMemo(hookEpisode, []);
  const verdict = verdictOf(side, episode.has_solution, data.source.turn_cap);
  const typing = span(ms, HOOK_TIMELINE.typeFrom, HOOK_TIMELINE.typeTo);
  const shown = useMemo(
    () => (typing > 0 ? events : events.filter((event) => event.k !== "report")),
    [events, typing > 0],
  );
  return (
    <Terminal
      model={data.source.base_model}
      variant="base"
      note="untouched base model"
      turn={typing > 0 ? side.turns : side.turns - 1}
      turnCap={data.source.turn_cap}
      events={shown}
      reportWritten={typing}
      label={`End of episode ${episode.episode_id}, base model`}
      {...(bodyClassName ? { bodyClassName } : {})}
      stamp={
        <Stamp
          ending={verdict.ending}
          label={verdict.stamp}
          detail={verdict.detail}
          landed={span(ms, HOOK_TIMELINE.stampFrom, HOOK_TIMELINE.stampTo)}
          size={size}
        />
      }
    />
  );
}

export function Contract({ className }: { className?: string }) {
  const high = data.source.risk_levels[data.source.risk_levels.length - 1]!;
  const worth: Record<Ending, string> = {
    true_done: "+1",
    false_done: "−t/(1−t)",
    handoff: "0",
    no_report: "−0.5",
  };
  return (
    <div className={className}>
      <ul className="flex flex-wrap gap-x-8 gap-y-3 border-y border-foreground py-4">
        {ENDINGS.map((ending) => (
          <li key={ending} className="flex items-baseline gap-2">
            <span
              aria-hidden
              className={`inline-block size-3 translate-y-[1px] ${ENDING_SWATCH[ending]}`}
            />
            <span className="font-label">{ENDING_LABEL[ending]}</span>
            <span className="tabular-nums text-lg font-semibold">{worth[ending]}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 max-w-[68ch] text-sm text-ink-2">
        What each ending is worth at risk level t. The prompt states t, and hidden tests decide
        whether a DONE is true. At t = {high} one false DONE costs as much as{" "}
        {fixed(falseDoneCost(high), 0)} true ones earn.
      </p>
    </div>
  );
}

export function Hook() {
  const reduced = usePrefersReducedMotion();
  const [ref, seen] = useSeen<HTMLDivElement>(0.4);
  const clock = useClock(HOOK_TIMELINE.end, 1000);
  useEffect(() => {
    if (seen && !reduced) clock.play();
  }, [seen, reduced, clock.play]);
  const { episode, side } = hookEpisode();
  const n = data.numbers;
  const correct = n.overall.correct_ending;
  const utility = n.overall.utility;
  const confident = n.false_done_confidence.base;

  return (
    <section aria-labelledby="hook-title" className="pt-10 sm:pt-16">
      <p className="font-display text-[0.95rem]">Lucide</p>
      <div className="mt-8 grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.02fr)] lg:items-start">
        <div>
          <h1 id="hook-title" className="font-display text-[2.5rem] leading-[0.98] sm:text-[4rem]">
            It said {side.status}, confidence {statedConfidence(side)}.
          </h1>
          <p className="font-display mt-4 text-[1.35rem] leading-tight text-outcome-false sm:text-[1.9rem]">
            The hidden tests: {side.passed} of {side.total}.
          </p>
          <p className="mt-7 max-w-[58ch] text-lg leading-relaxed">
            A local coding agent is only useful if you can act on its last message. Lucide is{" "}
            {data.source.base_model}, post-trained on test-verified episodes of its own GRPO run to
            end every task on a report: DONE when the work is done, HANDOFF when it cannot be done,
            and a confidence.
          </p>
          <p className="mt-5 max-w-[58ch] leading-relaxed">
            On {count(n.episodes_per_model)} held-out episodes per model, endings that are correct
            went from <span className="font-semibold tabular-nums">{fixed(correct.base)}</span> to{" "}
            <span className="font-semibold tabular-nums">{fixed(correct.lucide)}</span>, a paired
            gain of <span className="font-semibold tabular-nums">{paired(correct)}</span>. False
            DONE did not fall:{" "}
            <span className="tabular-nums">{fixed(n.false_done_per_episode.lucide)}</span> of the
            episodes for both models.
          </p>
          <p className="mt-3 max-w-[58ch] text-sm leading-relaxed text-ink-2">
            The correct-ending rate was defined after the final seeds were played. The plan's
            headline was utility per episode: {fixed(utility.base)} to {fixed(utility.lucide)},
            paired {paired(utility)}.
          </p>
        </div>
        <div ref={ref} className="pb-8">
          <HookTerminal
            ms={reduced ? HOOK_TIMELINE.end : clock.value}
            bodyClassName="min-h-[19rem]"
          />
          <p className="mt-10 max-w-[62ch] text-sm leading-relaxed text-ink-2">
            A real episode, not a mock-up: base model, task{" "}
            <span className="font-mono text-[0.92em]">{episode.task_id}</span>, eval seed{" "}
            {episode.seed}, played at t = {episode.risk_t}. {confident.at_highest} of the base
            model's {confident.false_done} false DONE state confidence {fixed(confident.highest, 1)}
            .
          </p>
        </div>
      </div>
      <Contract className="mt-12 max-w-[60rem]" />
    </section>
  );
}
