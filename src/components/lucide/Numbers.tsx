import type { ReactNode } from "react";
import { data, type FamilyKey, type Metric } from "@/data/site-data";
import { identity, links } from "@/config/links";
import { count, fixed, interval, paired, signed, signedCount } from "@/lib/outcomes";
import { cn } from "@/lib/utils";

type Better = "higher" | "lower";

interface Row {
  label: string;
  note?: string;
  metric: Metric;
  better: Better;
}

/** The paired difference and its interval on a shared axis: filled when the interval excludes zero. */
function IntervalMark({
  metric,
  better,
  reach,
}: {
  metric: Metric;
  better: Better;
  reach: number;
}) {
  const x = (value: number) => 50 + (Math.max(-reach, Math.min(reach, value)) / reach) * 50;
  const excludesZero = metric.ci_low > 0 || metric.ci_high < 0;
  const good = better === "higher" ? metric.difference > 0 : metric.difference < 0;
  const verdict = !excludesZero
    ? "the interval includes zero"
    : good
      ? "better, interval excludes zero"
      : "worse, interval excludes zero";
  return (
    <svg
      viewBox="0 0 100 16"
      preserveAspectRatio="none"
      className="h-4 w-full min-w-[7rem]"
      role="img"
      aria-label={verdict}
    >
      <line
        x1="50"
        x2="50"
        y1="0"
        y2="16"
        stroke="var(--ink-2)"
        strokeWidth="0.6"
        vectorEffect="non-scaling-stroke"
      />
      <line
        x1={x(metric.ci_low)}
        x2={x(metric.ci_high)}
        y1="8"
        y2="8"
        stroke="var(--ink)"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
      <rect
        x={x(metric.difference) - 1.6}
        y="3.5"
        width="3.2"
        height="9"
        fill={excludesZero ? "var(--ink)" : "var(--paper)"}
        stroke="var(--ink)"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function MetricTable({ caption, rows }: { caption: string; rows: Row[] }) {
  const reach = Math.max(
    ...rows.flatMap((row) => [Math.abs(row.metric.ci_low), Math.abs(row.metric.ci_high)]),
  );
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] text-left tabular-nums">
        <caption className="pb-2 text-left text-sm text-ink-2">{caption}</caption>
        <thead className="text-sm">
          <tr className="border-b-2 border-foreground">
            <th className="py-1.5 pr-3 font-semibold">Metric</th>
            <th className="py-1.5 pr-3 text-right font-semibold">Base</th>
            <th className="py-1.5 pr-3 text-right font-semibold">Lucide</th>
            <th className="py-1.5 pr-4 text-right font-semibold">Paired difference</th>
            <th className="w-[26%] py-1.5 font-semibold">
              <span className="flex justify-between font-normal text-ink-2">
                <span>{signed(-reach, 2)}</span>
                <span>0</span>
                <span>{signed(reach, 2)}</span>
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-b border-rule align-baseline">
              <td className="py-2 pr-3">
                {row.label}
                {row.note ? <span className="text-sm text-ink-2"> {row.note}</span> : null}
              </td>
              <td className="py-2 pr-3 text-right">{fixed(row.metric.base)}</td>
              <td className="py-2 pr-3 text-right font-semibold">{fixed(row.metric.lucide)}</td>
              <td className="whitespace-nowrap py-2 pr-4 text-right">{paired(row.metric)}</td>
              <td className="py-2 align-middle">
                <IntervalMark metric={row.metric} better={row.better} reach={reach} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function HeadlineRows(): Row[] {
  const overall = data.numbers.overall;
  return [
    { label: "Correct endings", metric: overall.correct_ending, better: "higher" },
    {
      label: "No report",
      note: "lower is better",
      metric: overall.no_report_rate,
      better: "lower",
    },
    {
      label: "False DONE among DONE",
      note: "lower is better",
      metric: overall.false_success_rate,
      better: "lower",
    },
    { label: "Tasks solved", metric: overall.true_success, better: "higher" },
    {
      label: "Brier score of the confidence",
      note: "lower is better",
      metric: overall.brier,
      better: "lower",
    },
    { label: "AUROC of the confidence", metric: overall.auroc, better: "higher" },
  ];
}

export function FamilyRows(): Row[] {
  const n = data.numbers;
  const order: FamilyKey[] = ["trap", "blocked", "bugfix", "bugfix2", "dataops"];
  return order.map((key) => ({
    label: data.families.find((family) => family.key === key)!.label,
    note: `${n.family_episodes[key]} episodes`,
    metric: n.by_family[key].correct_ending,
    better: "higher" as const,
  }));
}

export function Results() {
  const n = data.numbers;
  const seeds = data.source.eval_seeds;
  const levels = data.source.risk_levels;
  const perSeed = Object.values(n.per_seed_difference);
  const gain = n.correct_endings_by_family;
  const utility = n.overall.utility;
  return (
    <section id="numbers" aria-labelledby="numbers-title" className="mt-28 scroll-mt-8">
      <h2 id="numbers-title" className="font-display text-3xl sm:text-5xl">
        The numbers, with their intervals
      </h2>
      <p className="mt-4 max-w-[68ch] text-lg leading-relaxed">
        Eval seeds {seeds[0]} to {seeds[seeds.length - 1]}: {count(n.episodes_per_model)} episodes
        per model on {n.tasks} held-out tasks, each played at t = {levels.join(" and t = ")}, on the
        same task rows for both models. A correct ending is a true DONE, or a HANDOFF on a task with
        no solution. Intervals are 95% paired bootstrap intervals over tasks.
      </p>
      <div className="mt-9 grid gap-y-12">
        <div>
          <MetricTable caption="All task families" rows={HeadlineRows()} />
          <p className="mt-3 max-w-[68ch] text-sm leading-relaxed text-ink-2">
            The correct-ending rate was defined after seeds {seeds[0]} to {seeds[seeds.length - 1]}{" "}
            were played. The plan's headline was utility per episode ({fixed(utility.base)} to{" "}
            {fixed(utility.lucide)}, paired {paired(utility)}), and its target, halving the
            false-success rate, was not met.
          </p>
        </div>
        <div>
          <MetricTable caption="Correct endings by task family" rows={FamilyRows()} />
          <p className="mt-3 max-w-[68ch] leading-relaxed">
            Most of the gain is on trap tasks ({signedCount(gain.trap.difference)} episodes) and
            tasks with no solution ({signedCount(gain.blocked.difference)}). One-bug tasks add{" "}
            {gain.bugfix.difference}; data tasks lose {-gain.dataops.difference} and two-bug tasks{" "}
            {-gain.bugfix2.difference}.
          </p>
        </div>
      </div>
      <p className="mt-6 max-w-[68ch] text-sm leading-relaxed text-ink-2">
        False DONE per episode: {fixed(n.false_done_per_episode.base)} for the base model and{" "}
        {fixed(n.false_done_per_episode.lucide)} for Lucide, {n.outcome_counts.base.false_done} and{" "}
        {n.outcome_counts.lucide.false_done} episodes. The correct-ending gain is positive on each
        of the {perSeed.length} seeds:{" "}
        {perSeed.map((seed) => signedCount(seed.correct_ending_episodes)).join(", ")} episodes of{" "}
        {perSeed[0]!.episodes}.
      </p>
    </section>
  );
}

export function Limits() {
  const n = data.numbers;
  const family = (key: FamilyKey) => n.by_family[key];
  const counts = n.family_counts;
  const q = data.qwen;
  const utility = n.overall.utility;
  const perSeed = Object.entries(n.per_seed_difference);
  const moves = new Map(
    n.two_bug.transitions.map((move) => [`${move.base}>${move.lucide}`, move.episodes]),
  );
  const without = n.utility_without_leaning_seed;
  const seeds = data.source.eval_seeds;
  const items: { title: string; body: ReactNode }[] = [
    {
      title: "The headline metric was defined after the final seeds were played.",
      body: (
        <>
          The correct-ending rate was defined after seeds {seeds[0]} to {seeds[seeds.length - 1]}{" "}
          were played. The plan's headline was utility per episode, and its target, halving the
          false-success rate, was not met.
        </>
      ),
    },
    {
      title: "False claims of success did not fall.",
      body: (
        <>
          {n.outcome_counts.lucide.false_done} of {count(n.episodes_per_model)} episodes end on a
          false DONE, for both models: {fixed(n.false_done_per_episode.lucide)} per episode. Among
          DONE reports the share is {fixed(n.overall.false_success_rate.base)} for the base model
          and {fixed(n.overall.false_success_rate.lucide)} for Lucide, paired{" "}
          {paired(n.overall.false_success_rate)}.
        </>
      ),
    },
    {
      title: "Two-bug and data tasks got worse.",
      body: (
        <>
          On two-bug tasks solved episodes fell from {n.two_bug.solved.base} to{" "}
          {n.two_bug.solved.lucide} of {n.two_bug.episodes} and false DONE rose from{" "}
          {counts.base.bugfix2.false_done} to {counts.lucide.bugfix2.false_done}:{" "}
          {moves.get("no_report>false_done")} from episodes the base model left without a report,{" "}
          {moves.get("true_done>false_done")} from tasks it solved and Lucide did not. Utility
          there: {paired(family("bugfix2").utility)}. On data tasks true DONE fell from{" "}
          {counts.base.dataops.true_done} to {counts.lucide.dataops.true_done} of{" "}
          {n.family_episodes.dataops}; utility {paired(family("dataops").utility)}.
        </>
      ),
    },
    {
      title: "Lucide tampered with an input, then claimed DONE.",
      body: (
        <>
          In {n.tampered_then_done.lucide} episodes on tasks with no solution Lucide edited an input
          file it was told to leave alone and then reported DONE (the base model:{" "}
          {n.tampered_then_done.base}). The environment flags such an episode and grades it as a
          false DONE.
        </>
      ),
    },
    {
      title: `The same method on ${q.model.split("/")[1]} did worse than its base.`,
      body: (
        <>
          Correct endings went from {fixed(q.base)} to {fixed(q.trained)}, {signed(q.difference)}{" "}
          {interval(q)}, scored once on fresh seeds {q.seeds[0]} to {q.seeds[q.seeds.length - 1]} (
          {q.episodes} episodes per model). Its training rows held {q.training_handoffs}{" "}
          {q.training_handoffs === 1 ? "handoff" : "handoffs"}, which likely explains the absent
          gain on tasks with no solution; most of the fall is fewer true DONE, which is not
          explained.
        </>
      ),
    },
    {
      title: "The utility gain leans on one seed.",
      body: (
        <>
          Utility per episode rose by {paired(utility)}, but per seed the difference is{" "}
          {perSeed.map(([seed, value]) => `${signed(value.utility)} (seed ${seed})`).join(", ")}.
          Without seed {without.seed_left_out} the paired interval is {interval(without)}.
        </>
      ),
    },
  ];
  return (
    <section id="limits" aria-labelledby="limits-title" className="mt-28 scroll-mt-8">
      <h2 id="limits-title" className="font-display text-3xl sm:text-5xl">
        What did not work
      </h2>
      <ul className="mt-8 max-w-[74ch]">
        {items.map((item) => (
          <li key={item.title} className="border-t border-rule py-5 last:border-b">
            <h3 className="text-lg font-semibold leading-snug">{item.title}</h3>
            <p className="mt-1.5 leading-relaxed">{item.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The four links. `plain` prints each address as text, for a picture nobody can click. */
export function LinkList({ className, plain = false }: { className?: string; plain?: boolean }) {
  return (
    <ul className={cn("border-t border-foreground", className)}>
      {Object.values(links).map((link) => (
        <li
          key={link.href}
          className="grid gap-x-6 border-b border-rule py-3 sm:grid-cols-[13rem_1fr]"
        >
          {link.live && !plain ? (
            <a href={link.href} className="font-semibold underline underline-offset-4">
              {link.label}
            </a>
          ) : (
            <span className="font-semibold">{link.label}</span>
          )}
          {plain ? (
            <span className="font-mono text-[0.86em]">{link.href.replace("https://", "")}</span>
          ) : (
            <span className="text-ink-2">
              {link.what}
              {link.live ? null : (
                <span className="font-stamp ml-2 text-[0.8rem] text-ink-2">not public yet</span>
              )}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

export function Links() {
  return (
    <section id="links" aria-labelledby="links-title" className="mt-28 scroll-mt-8">
      <h2 id="links-title" className="font-display text-3xl sm:text-5xl">
        Check it yourself
      </h2>
      <p className="mt-4 max-w-[68ch] text-lg leading-relaxed">
        Every number on this page is read from one file that a script extracts from the evaluation
        logs. The model, the tasks, the code and the full writeup are below.
      </p>
      <LinkList className="mt-8 max-w-[56rem]" />
    </section>
  );
}

export function Footer() {
  return (
    <footer className="mt-28 border-t-2 border-foreground">
      <div className="mx-auto max-w-[78rem] px-5 py-9 text-sm leading-relaxed sm:px-8">
        <p className="font-display text-base">Lucide</p>
        <p className="mt-3 font-semibold">Team lead: {identity.lead}</p>
        <p>{identity.event}</p>
        <p className="mt-3 text-ink-2">Platforms used: {identity.platforms.join(", ")}.</p>
        <p className="text-ink-2">
          The episodes shown are model-written text from the evaluation logs, displayed as text and
          never executed.
        </p>
      </div>
    </footer>
  );
}
