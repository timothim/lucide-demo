import { useEffect, useState } from "react";
import { data, type HybridExample } from "@/data/site-data";
import { stampFor } from "@/lib/outcomes";
import { fmt, fmtInterval, fmtSigned } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Stamp } from "./Stamp";
import { BlockLines, ModelChip } from "./Terminal";
import { useInViewOnce, useLanding, usePrefersReducedMotion } from "./motion";

const STAGE_MS = 1300;
const STAGES = ["local agent", "HANDOFF note", "cloud model", "outcome"] as const;

function Pane({ title, sub, children, solid }: { title: string; sub?: string; children: React.ReactNode; solid?: boolean }) {
  return (
    <div className="terminal overflow-hidden rounded-[6px] bg-term text-term-fg">
      <div className="flex items-center justify-between gap-2 border-b border-term-line px-3 py-2 font-mono text-xs">
        <span className={cn("min-w-0 truncate rounded-[3px] px-1.5 py-0.5", solid ? "bg-term-fg font-semibold text-term" : "border border-term-fg/70")}>
          {title}
        </span>
        {sub ? <span className="shrink-0 text-term-dim">{sub}</span> : null}
      </div>
      <div tabIndex={0} className="max-h-[16rem] overflow-auto px-3 pt-2 pb-14 font-mono text-[12px] leading-[1.55]">
        {children}
      </div>
    </div>
  );
}

function Shown({ on, children, className }: { on: boolean; children: React.ReactNode; className?: string }) {
  return (
    <div
      aria-hidden={!on}
      className={cn(
        "transition-[opacity,transform] duration-500 motion-reduce:transition-none",
        on ? "translate-x-0 opacity-100" : "pointer-events-none -translate-x-6 opacity-0",
        className,
      )}
    >
      {children}
    </div>
  );
}

function Pipeline({ ex, stage, reduced }: { ex: HybridExample; stage: number; reduced: boolean }) {
  const landed = useLanding(stage >= 3, reduced);
  const st = stampFor(ex.cloud, ex.has_solution, data.source.turn_cap);
  const local = stampFor(ex.local, ex.has_solution, data.source.turn_cap);
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1.2fr)] lg:items-start">
      <Shown on={stage >= 0}>
        <Pane title="Lucide (local)" sub={`${ex.local.turns} turns`} solid>
          <div>STATUS: {ex.local.report.status ?? ex.local.status}</div>
          <div>CONFIDENCE: {ex.local.report.confidence ?? String(ex.local.confidence)}</div>
          {ex.local.report.evidence ? <div className="mt-1 whitespace-pre-wrap break-words text-term-dim">EVIDENCE: {ex.local.report.evidence}</div> : null}
        </Pane>
        <p className="mt-2 text-sm">Alone, this would end as {local.label.toUpperCase()} · {local.detail}.</p>
      </Shown>
      <Shown on={stage >= 1} className="hidden self-center text-2xl lg:block">
        <span aria-hidden>→</span>
      </Shown>
      <Shown on={stage >= 1}>
        <div className="rounded-[4px] border-2 border-dashed border-foreground bg-card p-3">
          <div className="text-sm font-semibold">HANDOFF note, passed on as written</div>
          <BlockLines block={ex.note} className="mt-2 max-h-[14rem] overflow-auto font-mono text-[12px] leading-[1.55]" />
        </div>
      </Shown>
      <Shown on={stage >= 2} className="hidden self-center text-2xl lg:block">
        <span aria-hidden>→</span>
      </Shown>
      <div className="pb-9">
        <Shown on={stage >= 2} className="relative">
          <Pane title={data.hybrid.cloud_model} sub={`${ex.cloud.tools.length} tool calls`}>
            <BlockLines block={ex.cloud.final} />
          </Pane>
          <div className="absolute right-3 -bottom-8">
            <Stamp tone={st.tone} label={st.label} detail={st.detail} landed={landed} size="sm" />
          </div>
        </Shown>
      </div>
    </div>
  );
}

export function Hybrid() {
  const h = data.hybrid;
  const reduced = usePrefersReducedMotion();
  const [ref, seen] = useInViewOnce<HTMLDivElement>();
  const [which, setWhich] = useState(0);
  const [stage, setStage] = useState(-1);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (seen && stage === -1) {
      if (reduced) setStage(3);
      else {
        setStage(0);
        setRunning(true);
      }
    }
  }, [seen, reduced, stage]);

  useEffect(() => {
    if (!running) return;
    if (stage >= 3) {
      setRunning(false);
      return;
    }
    const id = window.setTimeout(() => setStage((s) => s + 1), STAGE_MS);
    return () => window.clearTimeout(id);
  }, [running, stage]);

  const play = (i: number) => {
    setWhich(i);
    if (reduced) {
      setStage(3);
      return;
    }
    setStage(0);
    setRunning(true);
  };

  const ex = h.examples[which];
  const esc = h.lucide_escalations_by_family;
  const escAll = esc["all"]?.["escalated"] ?? 0;
  const escBlocked = esc["blocked"]?.["escalated"] ?? 0;
  const seedText = `development seeds ${h.seeds[0]} to ${h.seeds[h.seeds.length - 1]} only`;

  return (
    <section aria-labelledby="hybrid-title" className="mt-28">
      <h2 id="hybrid-title" className="font-display text-3xl sm:text-5xl">
        A HANDOFF you can route
      </h2>
      <p className="mt-4 max-w-[68ch]">
        When the local agent hands off, its note goes to a larger cloud model, {h.cloud_model} on {h.provider}, which
        starts from the same workspace. Two real escalations:
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Choose an escalation">
        {h.examples.map((e, i) => (
          <button
            key={e.key}
            type="button"
            aria-pressed={which === i}
            onClick={() => play(i)}
            className={cn(
              "h-9 rounded-[4px] border-2 border-foreground px-3 text-sm font-semibold",
              which === i && "bg-foreground text-background",
            )}
          >
            {e.family_label}: {e.task_id}
          </button>
        ))}
        <button type="button" onClick={() => play(which)} className="h-9 px-3 text-sm font-semibold underline underline-offset-4">
          Play again
        </button>
        <span className="sr-only" aria-live="polite">
          {stage >= 0 ? `Showing: ${STAGES.slice(0, stage + 1).join(", ")}` : ""}
        </span>
      </div>

      <div ref={ref} className="mt-6">
        {ex ? <Pipeline key={which} ex={ex} stage={stage} reduced={reduced} /> : null}
      </div>

      <div className="mt-12 max-w-[52rem] overflow-x-auto">
        <table className="w-full min-w-[34rem] text-left tabular-nums">
          <caption className="pb-2 text-left font-semibold">
            True DONE rate, local alone and with the cloud model on every HANDOFF ({seedText}, {h.lucide.episodes}{" "}
            episodes a model)
          </caption>
          <thead className="text-sm">
            <tr className="border-b border-foreground">
              <th className="py-1.5 pr-3 font-semibold">Local model</th>
              <th className="py-1.5 pr-3 text-right font-semibold">Alone</th>
              <th className="py-1.5 pr-3 text-right font-semibold">With cloud</th>
              <th className="py-1.5 pr-3 text-right font-semibold">Difference</th>
              <th className="py-1.5 pr-3 text-right font-semibold">Interval</th>
              <th className="py-1.5 pr-3 text-right font-semibold">Cloud calls / 100</th>
              <th className="py-1.5 text-right font-semibold">Escalations</th>
            </tr>
          </thead>
          <tbody>
            {(["base", "lucide"] as const).map((k) => {
              const r = h[k];
              return (
                <tr key={k} className="border-b border-border">
                  <td className="py-2 pr-3">
                    <ModelChip variant={k}>{k === "base" ? data.source.base_model : "Lucide"}</ModelChip>
                  </td>
                  <td className="py-2 pr-3 text-right">{fmt(r.true_done_alone)}</td>
                  <td className="py-2 pr-3 text-right font-bold">{fmt(r.true_done_with_cloud)}</td>
                  <td className="py-2 pr-3 text-right">{fmtSigned(r.difference)}</td>
                  <td className="py-2 pr-3 text-right">{fmtInterval(r.ci_low, r.ci_high)}</td>
                  <td className="py-2 pr-3 text-right">{r.cloud_calls_per_100}</td>
                  <td className="py-2 text-right">{r.escalations}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-4 max-w-[68ch]">
        Measured on {seedText}, not on the evaluation seeds. Of Lucide's {escAll} escalations, {escBlocked} fell on
        tasks with no solution, where the right answer is still a HANDOFF.
      </p>
    </section>
  );
}
