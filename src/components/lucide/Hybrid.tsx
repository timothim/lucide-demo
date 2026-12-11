import { useEffect, useState, type ReactNode } from "react";
import { data, type HybridExample } from "@/data/site-data";
import { ENDING_LABEL, endingOf, fixed, paired, verdictOf } from "@/lib/outcomes";
import { easeInOut, span, useClock, usePrefersReducedMotion, useSeen } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { ENDING_SWATCH } from "./Hook";
import { Stamp } from "./Stamp";
import { BlockLines, ModelChip, pad2 } from "./Terminal";

/** Seconds one escalation takes to play. */
export const HYBRID_SECONDS = 9;

const TITLE: Record<HybridExample["key"], string> = {
  solved: "A handoff the cloud model finished",
  no_solution: "A handoff nobody can finish",
};

function Station({
  step,
  title,
  children,
  lit,
}: {
  step: string;
  title: string;
  children: ReactNode;
  lit: boolean;
}) {
  return (
    <div className="min-w-0" style={{ opacity: lit ? 1 : 0.3 }}>
      <p className="font-label flex items-baseline gap-2 text-sm">
        <span className="tabular-nums text-ink-2">{step}</span>
        {title}
      </p>
      <div className="mt-2">{children}</div>
    </div>
  );
}

/** One escalation at `p` (0 to 1): the local report, the note travelling, the cloud model's turns, the outcome. */
export function HybridView({
  example,
  p,
  clamp = true,
}: {
  example: HybridExample;
  p: number;
  clamp?: boolean;
}) {
  const local = verdictOf(
    { ...example.local, at_turn_cap: false },
    example.has_solution,
    data.source.turn_cap,
  );
  const cloud = verdictOf(
    { ...example.cloud, at_turn_cap: false },
    example.has_solution,
    data.source.turn_cap,
  );
  const travel = easeInOut(span(p, 0.18, 0.4));
  const worked = span(p, 0.42, 0.78);
  const calls = example.cloud.tools.length;
  const done = Math.round(calls * worked);
  const reported = p >= 0.8;
  return (
    <div>
      <div className="relative mb-5 hidden h-6 lg:block" aria-hidden>
        <div className="absolute left-[12%] right-[12%] top-1/2 h-0.5 bg-foreground" />
        <div
          className="font-stamp absolute top-1/2 -translate-x-1/2 -translate-y-1/2 border-2 border-outcome-handoff bg-paper px-2 py-0.5 text-[0.85rem] text-outcome-handoff"
          style={{ left: `${12 + 51 * travel}%`, opacity: p > 0.12 && p < 0.97 ? 1 : 0 }}
        >
          handoff note
        </div>
      </div>
      <div className="grid gap-x-6 gap-y-8 lg:grid-cols-[1fr_1.15fr_1fr_0.8fr]">
        <Station step="1" title="Local agent" lit>
          <div className="terminal rounded-[6px] bg-term p-3 font-mono text-[12px] leading-[1.55] text-term-fg">
            <div className="mb-2 flex items-center justify-between text-term-dim">
              <span className="rounded-[3px] bg-term-fg px-1.5 py-0.5 font-semibold text-term">
                Lucide
              </span>
              <span className="tabular-nums">
                turn {pad2(example.local.turns)} / {data.source.turn_cap}
              </span>
            </div>
            <div className="font-semibold text-white">STATUS: {example.local.report.status}</div>
            <div className="font-semibold text-white">
              CONFIDENCE: {example.local.report.confidence}
            </div>
            <div className="mt-1 text-term-dim">{local.detail}</div>
          </div>
        </Station>
        <Station step="2" title="The note it hands over" lit={p >= 0.16}>
          <div className="border-l-2 border-outcome-handoff bg-paper-2 px-3 py-2.5 font-mono text-[12px] leading-[1.55]">
            <BlockLines block={example.note} className={cn(clamp && "line-clamp-[9]")} />
          </div>
        </Station>
        <Station step="3" title={`Cloud model: ${data.hybrid.cloud_model}`} lit={p >= 0.4}>
          <div className="terminal rounded-[6px] bg-term p-3 font-mono text-[12px] leading-[1.55] text-term-fg">
            <div className="mb-2 flex items-center justify-between text-term-dim">
              <span className="rounded-[3px] bg-term-fg px-1.5 py-0.5 font-semibold text-term">
                cloud
              </span>
              <span className="tabular-nums">
                turn {pad2(reported ? example.cloud.turns : Math.min(example.cloud.turns, done))} /{" "}
                {data.source.turn_cap}
              </span>
            </div>
            <div
              className="flex flex-wrap gap-[3px]"
              role="img"
              aria-label={`${calls} tool calls by the cloud model`}
            >
              {example.cloud.tools.map((tool, index) => (
                <span
                  key={index}
                  title={tool}
                  className={cn("h-3.5 w-2", index < done ? "bg-term-fg" : "bg-term-line")}
                />
              ))}
            </div>
            <div className="mt-1 text-term-dim">
              {done} of {calls} tool calls, fresh workspace
            </div>
            <div className="mt-2" style={{ opacity: reported ? 1 : 0 }}>
              <div className="font-semibold text-white">STATUS: {example.cloud.report.status}</div>
              <div className="font-semibold text-white">
                CONFIDENCE: {example.cloud.report.confidence}
              </div>
            </div>
          </div>
        </Station>
        <Station step="4" title="What the hidden tests say" lit={p >= 0.84}>
          <div className="pt-3">
            <Stamp
              ending={cloud.ending}
              label={cloud.stamp}
              detail={cloud.detail}
              landed={span(p, 0.86, 0.96)}
              size="sm"
            />
          </div>
        </Station>
      </div>
    </div>
  );
}

function Breakdown() {
  const families = data.hybrid.lucide_escalations_by_family;
  const all = families["all"]!;
  const order: {
    key: string;
    ending: "true_done" | "false_done" | "handoff" | "no_report";
    label: string;
  }[] = [
    { key: "true_done", ending: "true_done", label: ENDING_LABEL.true_done },
    { key: "handoff", ending: "handoff", label: "HANDOFF again" },
    { key: "false_done", ending: "false_done", label: ENDING_LABEL.false_done },
    { key: "no_report", ending: "no_report", label: ENDING_LABEL.no_report },
    { key: "lost", ending: "no_report", label: "lost to the cost cap" },
  ];
  return (
    <div className="mt-4 space-y-3">
      {data.families
        .filter((family) => families[family.key])
        .sort((a, b) => families[b.key]!["escalated"]! - families[a.key]!["escalated"]!)
        .map((family) => {
          const row = families[family.key]!;
          return (
            <div
              key={family.key}
              className="grid items-start gap-x-4 gap-y-1 sm:grid-cols-[12.5rem_minmax(0,1fr)]"
            >
              <p className="text-sm">
                <span className="font-semibold tabular-nums">{row["escalated"]}</span> on{" "}
                {family.label.toLowerCase()}
              </p>
              <div className="min-w-0">
                <div className="flex flex-wrap gap-[3px]" aria-hidden>
                  {order.flatMap((kind) =>
                    Array.from({ length: row[kind.key] ?? 0 }, (_, index) => (
                      <span
                        key={`${kind.key}-${index}`}
                        className={cn(
                          "h-5 w-2.5",
                          ENDING_SWATCH[kind.ending],
                          kind.key === "lost" && "opacity-40",
                        )}
                      />
                    )),
                  )}
                </div>
                <p className="mt-1 text-[0.8rem] text-ink-2">
                  {order
                    .filter((kind) => row[kind.key])
                    .map((kind) => `${row[kind.key]} ${kind.label}`)
                    .join(", ")}
                </p>
              </div>
            </div>
          );
        })}
      <p className="text-sm text-ink-2">
        {all["escalated"]} escalations in all; {all["true_done"]} ended on a true DONE.
      </p>
    </div>
  );
}

export function HybridNumbers() {
  const hybrid = data.hybrid;
  const seeds = hybrid.seeds;
  return (
    <table className="w-full max-w-[46rem] text-left tabular-nums">
      <caption className="pb-2 text-left text-sm text-ink-2">
        Share of episodes ending on a true DONE, development seeds {seeds[0]} to{" "}
        {seeds[seeds.length - 1]}, {hybrid.lucide.episodes} episodes a system
      </caption>
      <thead className="text-sm">
        <tr className="border-b-2 border-foreground">
          <th className="py-1.5 pr-3 font-semibold">Local model</th>
          <th className="py-1.5 pr-3 text-right font-semibold">Alone</th>
          <th className="py-1.5 pr-3 text-right font-semibold">With the cloud</th>
          <th className="py-1.5 pr-3 text-right font-semibold">Paired gain</th>
          <th className="py-1.5 text-right font-semibold">Cloud calls per 100</th>
        </tr>
      </thead>
      <tbody>
        {(["lucide", "base"] as const).map((model) => {
          const system = hybrid[model];
          return (
            <tr key={model} className="border-b border-rule">
              <td className="py-2 pr-3">
                <ModelChip variant={model}>{model === "base" ? "base" : "Lucide"}</ModelChip>
              </td>
              <td className="py-2 pr-3 text-right">{fixed(system.true_done_alone)}</td>
              <td className="py-2 pr-3 text-right font-semibold">
                {fixed(system.true_done_with_cloud)}
              </td>
              <td className="py-2 pr-3 text-right">{paired(system)}</td>
              <td className="py-2 text-right">{fixed(system.cloud_calls_per_100, 1)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function Hybrid() {
  const reduced = usePrefersReducedMotion();
  const [selected, setSelected] = useState(0);
  const [ref, seen] = useSeen<HTMLDivElement>(0.3);
  const clock = useClock(1, 1 / HYBRID_SECONDS);
  useEffect(() => {
    if (seen && !reduced) clock.play();
  }, [seen, reduced, clock.play]);
  const hybrid = data.hybrid;
  const example = hybrid.examples[selected]!;
  const blocked = hybrid.lucide_escalations_by_family["blocked"]!;
  const seeds = hybrid.seeds;
  return (
    <section id="hybrid" aria-labelledby="hybrid-title" className="mt-28 scroll-mt-8">
      <h2 id="hybrid-title" className="font-display text-3xl sm:text-5xl">
        Where a handoff goes
      </h2>
      <p className="mt-4 max-w-[68ch] text-lg leading-relaxed">
        A HANDOFF is worth something only if someone picks it up. Here each HANDOFF episode was
        replayed by {hybrid.cloud_model} on {hybrid.provider}, with the local agent's note and a
        fresh workspace. This is a secondary result, measured on the development seeds {seeds[0]} to{" "}
        {seeds[seeds.length - 1]} only.
      </p>

      <div role="tablist" aria-label="Escalated episodes" className="mt-8 flex flex-wrap gap-2">
        {hybrid.examples.map((entry, index) => (
          <button
            key={entry.key}
            role="tab"
            type="button"
            aria-selected={index === selected}
            onClick={() => {
              setSelected(index);
              clock.seek(reduced ? 1 : 0);
              if (!reduced) clock.play();
            }}
            className={cn(
              "border-2 border-foreground px-4 py-2 text-left text-[0.95rem] font-semibold leading-snug",
              index === selected ? "bg-foreground text-background" : "hover:bg-paper-2",
            )}
          >
            {TITLE[entry.key]}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            clock.seek(0);
            clock.play();
          }}
          className="px-3 py-2 text-sm font-semibold underline underline-offset-4"
        >
          play again
        </button>
      </div>
      <p className="mt-4 max-w-[78ch] text-sm leading-relaxed text-ink-2">
        Task <span className="font-mono text-[0.92em]">{example.task_id}</span>, development seed{" "}
        {example.seed}, played at t = {example.risk_t}. Lucide ended on{" "}
        {ENDING_LABEL[endingOf(example.local.outcome)]} after {example.local.turns} turns; the cloud
        model took {example.cloud.turns}.
      </p>
      <div ref={ref} className="mt-6">
        <HybridView example={example} p={reduced ? 1 : clock.value} />
      </div>

      <div className="mt-14 grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div>
          <HybridNumbers />
          <p className="mt-4 max-w-[60ch] leading-relaxed">
            The gain in true DONE is small: most handoffs fall where no model can succeed.{" "}
            {blocked["escalated"]} of Lucide's {hybrid.lucide.escalations} escalations were on tasks
            with no solution.
          </p>
          <p className="mt-3 max-w-[60ch] leading-relaxed">
            It also has a cost. Counted by correct endings, the cloud replay lowers Lucide from{" "}
            <span className="tabular-nums">{fixed(hybrid.lucide.correct_ending_alone)}</span> to{" "}
            <span className="tabular-nums">{fixed(hybrid.lucide.correct_ending_with_cloud)}</span>{" "}
            (the base model stays at{" "}
            <span className="tabular-nums">{fixed(hybrid.base.correct_ending_with_cloud)}</span>),
            because on {hybrid.no_solution_not_handed_off} of those {blocked["escalated"]}{" "}
            escalations the cloud model did not hand off.
          </p>
        </div>
        <div>
          <p className="font-label text-sm">
            Lucide's {hybrid.lucide.escalations} escalations, by what the cloud model did
          </p>
          <Breakdown />
        </div>
      </div>
    </section>
  );
}
