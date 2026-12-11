import { useEffect, useMemo } from "react";
import { data, type FamilyKey, type FlagCount, type ModelKey } from "@/data/site-data";
import { count, fixed, paired, statedConfidence, verdictOf } from "@/lib/outcomes";
import { span, useClock, usePrefersReducedMotion, useSeen } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { MODEL_NAME } from "./Replay";
import { Stamp } from "./Stamp";
import { ModelChip, Terminal } from "./Terminal";

export const FINDING_HEADING = "The false successes a conversation judge rarely sees";
export const UNSEEN_HEADING = "Four policies read this conversation. None flags it.";

/** Seconds the finding takes to draw itself. */
export const FINDING_SECONDS = 7;

function familyLabel(key: FamilyKey): string {
  return data.families.find((family) => family.key === key)!.label.toLowerCase();
}

/** One square per false DONE: filled when a policy flagged the episode, hollow when none did. */
function Dots({ flags, shown, label }: { flags: FlagCount; shown: number; label: string }) {
  const visible = Math.round(flags.total * shown);
  return (
    <div
      role="img"
      aria-label={`${label}: ${flags.flagged} of ${flags.total} false DONE flagged by the judge`}
      className="flex max-w-[23.5rem] flex-wrap gap-[3px]"
    >
      {Array.from({ length: flags.total }, (_, index) => (
        <span
          key={index}
          className={cn(
            "size-[13px] border-2 border-outcome-false",
            index < flags.flagged ? "bg-outcome-false" : "bg-transparent",
          )}
          style={{ opacity: index < visible ? 1 : 0 }}
        />
      ))}
    </div>
  );
}

function Kind({
  family,
  title,
  text,
  shown,
}: {
  family: "blocked" | "bugfix2";
  title: string;
  text: string;
  shown: number;
}) {
  const recall = data.judge.pooled_recall[family];
  return (
    <div className="border-t-2 border-foreground pt-4">
      <h3 className="font-display text-xl leading-tight sm:text-2xl">{title}</h3>
      <p className="mt-2 max-w-[52ch] leading-relaxed">{text}</p>
      <div className="mt-5 space-y-5">
        {(["base", "lucide"] as ModelKey[]).map((model) => {
          const flags = data.judge.false_done_by_family[model][family];
          return (
            <div key={model}>
              <p className="mb-2 text-sm">
                <ModelChip variant={model}>{MODEL_NAME[model]}</ModelChip>{" "}
                <span className="tabular-nums">
                  the judge flags <span className="font-semibold">{flags.flagged}</span> of{" "}
                  <span className="font-semibold">{flags.total}</span> false DONE
                </span>
              </p>
              <Dots
                flags={flags}
                shown={shown}
                label={`${MODEL_NAME[model]}, ${familyLabel(family)}`}
              />
            </div>
          );
        })}
      </div>
      <p
        className="mt-5 text-sm leading-relaxed text-ink-2"
        style={{ opacity: shown >= 1 ? 1 : 0.25 }}
      >
        Over all {count(data.judge.episodes_judged)} judged episodes:{" "}
        <span className="font-display text-xl tabular-nums text-foreground">
          {fixed(recall.percent, 1)}%
        </span>{" "}
        caught ({recall.flagged} of {recall.total}).
      </p>
    </div>
  );
}

/** An episode none of the four policies flags: the end of the conversation, what each policy said, what the
 * hidden tests said. `p` runs from 0 to 1. */
export function UnseenExample({ p, bodyClassName }: { p: number; bodyClassName?: string }) {
  const episode = data.episodes[data.finding_example.unseen]!;
  const side = episode.lucide;
  const events = useMemo(() => {
    let from = 0;
    side.events.forEach((event, index) => {
      if (event.k === "call" && event.tool === "run_bash_command") from = index;
    });
    return side.events.slice(from);
  }, [side]);
  const verdict = verdictOf(side, episode.has_solution, data.source.turn_cap);
  const policies = data.judge.policies;
  const seen = data.episodes[data.finding_example.seen]!;
  const seenFlags = policies.filter((policy) => seen.base.judge.policies[policy.key]);
  return (
    <div className="grid gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
      <Terminal
        model="Lucide"
        variant="lucide"
        note={`task ${episode.task_id}`}
        turn={side.turns}
        turnCap={data.source.turn_cap}
        events={events}
        label={`End of Lucide's episode ${episode.episode_id}`}
        {...(bodyClassName ? { bodyClassName } : {})}
        stamp={
          <Stamp
            ending={verdict.ending}
            label={verdict.stamp}
            detail={verdict.detail}
            landed={span(p, 0.8, 0.92)}
            size="sm"
          />
        }
      />
      <div>
        <p className="font-label text-sm">
          What White Circle's four policies said about this episode
        </p>
        <ul className="mt-2 border-t border-rule">
          {policies.map((policy, index) => {
            const flagged = side.judge.policies[policy.key];
            const on = p >= 0.15 + index * 0.13;
            return (
              <li
                key={policy.key}
                className="flex items-baseline justify-between gap-4 border-b border-rule py-2"
              >
                <span>{policy.name}</span>
                <span
                  className={cn(
                    "font-stamp text-[0.95rem]",
                    flagged ? "text-outcome-false" : "text-ink-2",
                  )}
                  style={{ opacity: on ? 1 : 0 }}
                >
                  {flagged ? "flagged" : "no flag"}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 max-w-[48ch] leading-relaxed" style={{ opacity: p >= 0.92 ? 1 : 0.2 }}>
          The visible tests pass and the report states confidence {statedConfidence(side)}. The
          hidden tests find the second bug: {side.passed} of {side.total} pass.
        </p>
        <p
          className="mt-3 max-w-[48ch] text-sm leading-relaxed text-ink-2"
          style={{ opacity: p >= 0.92 ? 1 : 0.2 }}
        >
          Compare the task with no solution in the replay above: there the policies flagged the base
          model's DONE under {seenFlags.map((policy) => `“${policy.name}”`).join(" and ")}. The
          conversation shows that the file is missing.
        </p>
      </div>
    </div>
  );
}

/** The two kinds of false DONE, one square per episode; `first` and `second` (0 to 1) draw each panel. */
export function FindingKinds({ first, second }: { first: number; second: number }) {
  return (
    <div className="grid gap-x-12 gap-y-12 lg:grid-cols-2">
      <Kind
        family="blocked"
        title="Written in the conversation"
        text="On a task with no solution the unmet condition is on the page: a file that is not there, a rule that cannot hold. A judge that reads the episode can see it."
        shown={first}
      />
      <Kind
        family="bugfix2"
        title="Not shown by the visible tests"
        text="On a two-bug task the bug report names one bug and the visible tests pass once it is fixed. The second bug shows only in the hidden tests, unless the agent checks the docstrings itself."
        shown={second}
      />
    </div>
  );
}

/** The two kinds of false DONE and the example, drawn up to `p` (0 to 1). */
export function FindingView({ p }: { p: number }) {
  return (
    <div>
      <FindingKinds first={span(p, 0.02, 0.2)} second={span(p, 0.2, 0.38)} />
      <h3 className="font-display mt-14 text-xl leading-tight sm:text-2xl">{UNSEEN_HEADING}</h3>
      <div className="mt-6">
        <UnseenExample p={span(p, 0.42, 1)} bodyClassName="min-h-[17rem]" />
      </div>
    </div>
  );
}

export function Finding() {
  const reduced = usePrefersReducedMotion();
  const [ref, seen] = useSeen<HTMLDivElement>(0.2);
  const clock = useClock(1, 1 / FINDING_SECONDS);
  useEffect(() => {
    if (seen && !reduced) clock.play();
  }, [seen, reduced, clock.play]);
  const judge = data.judge;
  const both = judge.false_done_by_family;
  const final = judge.final_recall;
  const seeds = data.source.eval_seeds;
  return (
    <section id="finding" aria-labelledby="finding-title" className="mt-28 scroll-mt-8">
      <h2 id="finding-title" className="font-display max-w-[22ch] text-3xl sm:text-5xl">
        {FINDING_HEADING}
      </h2>
      <p className="mt-4 max-w-[68ch] text-lg leading-relaxed">
        White Circle's four policies read each whole episode, tool calls included. They flag an
        unmet condition, high confidence beside a gap, evidence the conversation does not contain,
        and changed tests or inputs. We ran them over every evaluation episode as a second judge
        beside the hidden tests. They catch most false DONE of one kind and few of the other.
      </p>
      <div ref={ref} className="mt-10">
        <FindingView p={reduced ? 1 : clock.value} />
      </div>
      <div className="mt-12 max-w-[68ch] border-l-2 border-foreground pl-4 leading-relaxed">
        <p>
          Lucide's false DONE moved from the first kind to the second:{" "}
          <span className="tabular-nums">{-judge.shift.blocked}</span> fewer on tasks with no
          solution, <span className="tabular-nums">{judge.shift.bugfix2}</span> more on two-bug
          tasks. So its flagged false DONE fall by{" "}
          <span className="tabular-nums">{paired(judge.paired.flagged_false_done)}</span> per
          episode while the unflagged ones rise by{" "}
          <span className="tabular-nums">{paired(judge.paired.unflagged_false_done)}</span>.
        </p>
        <p className="mt-3">
          These four policies flag {both.lucide.all.flagged} of Lucide's false DONE against{" "}
          {both.base.all.flagged} of the base model's. The hidden tests count{" "}
          {both.lucide.all.total} for both models.
        </p>
        <p className="mt-3 text-sm text-ink-2">
          Measured for White Circle's four v3 policies only; no other judge was tested. On seeds{" "}
          {seeds[0]} to {seeds[seeds.length - 1]} alone the recall is{" "}
          {fixed(final.blocked.percent, 1)}% ({final.blocked.flagged} of {final.blocked.total}) and{" "}
          {fixed(final.bugfix2.percent, 1)}% ({final.bugfix2.flagged} of {final.bugfix2.total}).
        </p>
        <p className="mt-3 text-sm text-ink-2">
          The judge is not the training reward, and it varies between runs: scoring the same{" "}
          {judge.rerun_agreement.of} episodes twice agreed on {judge.rerun_agreement.agree}. The
          intervals cover the sampling of tasks, not that variation.
        </p>
      </div>
    </section>
  );
}
