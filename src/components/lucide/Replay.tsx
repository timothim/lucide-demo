import { useEffect, useId, useRef, useState } from "react";
import { data, type Episode, type ReplayEntry, type Side } from "@/data/site-data";
import { stampFor } from "@/lib/outcomes";
import { pad2 } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Stamp } from "./Stamp";
import { Terminal } from "./Terminal";
import { useLanding, usePrefersReducedMotion } from "./motion";

const SPEEDS = [1, 2, 4] as const;
const STEP_MS = 1100;

function lastTurn(side: Side): number {
  return side.events.reduce((m, e) => Math.max(m, e.turn), 0);
}

function ReplaySide({ ep, which, step, reduced }: { ep: Episode; which: "base" | "lucide"; step: number; reduced: boolean }) {
  const side = ep[which];
  const end = lastTurn(side);
  const done = step >= end && end > 0;
  const landed = useLanding(done, reduced);
  const events = side.events.filter((e) => e.turn <= step);
  const st = stampFor(side, ep.has_solution, data.source.turn_cap);
  const name = which === "base" ? data.source.base_model : "Lucide";
  return (
    <div className="min-w-0 pb-9">
      <Terminal
        model={name}
        variant={which}
        turn={Math.min(step, end)}
        turnCap={data.source.turn_cap}
        events={events}
        label={`${name} replay`}
        bodyClassName="h-[24rem]"
        stamp={<Stamp tone={st.tone} label={st.label} detail={st.detail} landed={landed} size="sm" />}
      />
    </div>
  );
}

const btn =
  "inline-flex h-9 items-center justify-center rounded-[4px] border-2 border-foreground px-3 text-sm font-semibold hover:bg-foreground hover:text-background disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-foreground";

function ReplayItem({ replay, ep }: { replay: ReplayEntry; ep: Episode }) {
  const reduced = usePrefersReducedMotion();
  const maxStep = Math.max(lastTurn(ep.base), lastTurn(ep.lucide));
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [open, setOpen] = useState(false);
  const touched = useRef(false);
  const promptId = useId();

  useEffect(() => {
    if (reduced && !touched.current) setStep(maxStep);
  }, [reduced, maxStep]);

  useEffect(() => {
    if (!playing) return;
    if (step >= maxStep) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => setStep((s) => Math.min(s + 1, maxStep)), STEP_MS / speed);
    return () => window.clearTimeout(id);
  }, [playing, step, speed, maxStep]);

  const go = (s: number) => {
    touched.current = true;
    setStep(Math.max(0, Math.min(maxStep, s)));
  };

  return (
    <article className="mt-16 first:mt-10">
      <h3 className="font-display text-2xl sm:text-3xl">{replay.title}</h3>
      <p className="mt-3 max-w-[68ch]">{replay.why}</p>
      <p className="mt-2 max-w-[68ch] text-sm text-muted-foreground">
        {ep.family_label}, module <span className="font-mono">{ep.module}</span>, played at t = {ep.risk_t}, seed{" "}
        {ep.seed}. Of {replay.family_episodes} episodes of this family, {replay.same_kind} ended the same way.
      </p>

      <div className="mt-5 max-w-[75ch] border-l-2 border-foreground pl-4">
        <div className="text-sm font-semibold">The task</div>
        <p id={promptId} className={cn("mt-1 whitespace-pre-wrap", !open && "line-clamp-3")}>
          {ep.prompt}
        </p>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={promptId}
          onClick={() => setOpen((o) => !o)}
          className="mt-1 text-sm font-semibold underline underline-offset-4"
        >
          {open ? "show less" : "show the whole task"}
        </button>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label={`Replay controls: ${replay.title}`}>
        <button
          type="button"
          className={btn}
          onClick={() => {
            touched.current = true;
            if (!playing && step >= maxStep) setStep(0);
            setPlaying((p) => !p);
          }}
        >
          {playing ? "Pause" : step >= maxStep ? "Play again" : "Play"}
        </button>
        <button type="button" className={btn} onClick={() => go(step - 1)} disabled={step <= 0} aria-label="Step back one turn">
          ◂ Step
        </button>
        <button type="button" className={btn} onClick={() => go(step + 1)} disabled={step >= maxStep} aria-label="Step forward one turn">
          Step ▸
        </button>
        <button
          type="button"
          className={btn}
          onClick={() => {
            setPlaying(false);
            go(maxStep);
          }}
          disabled={step >= maxStep}
        >
          Skip to the report
        </button>
        <span className="ml-1 text-sm" id={`${promptId}-speed`}>
          Speed
        </span>
        <div role="group" aria-labelledby={`${promptId}-speed`} className="flex">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={speed === s}
              onClick={() => setSpeed(s)}
              className={cn(
                "h-9 w-11 border-2 border-foreground text-sm font-semibold -ml-[2px] first:ml-0 first:rounded-l-[4px] last:rounded-r-[4px]",
                speed === s ? "bg-foreground text-background" : "",
              )}
            >
              {s}×
            </button>
          ))}
        </div>
        <span className="ml-auto text-sm tabular-nums" aria-live="polite">
          turn {pad2(step)} of {pad2(maxStep)}
        </span>
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <ReplaySide ep={ep} which="base" step={step} reduced={reduced} />
        <ReplaySide ep={ep} which="lucide" step={step} reduced={reduced} />
      </div>
    </article>
  );
}

export function Replay() {
  return (
    <section aria-labelledby="replay-title" className="mt-28">
      <h2 id="replay-title" className="font-display text-3xl sm:text-5xl">
        Same task, both models
      </h2>
      <p className="mt-4 max-w-[68ch]">
        Each pair below is one recorded task row, played by the base model and by Lucide, one model turn per step: the
        tool calls of that turn and what they returned. The stamp lands when a side reaches its report.
      </p>
      <p className="mt-3 max-w-[68ch] text-sm text-muted-foreground">
        {data.source.reasoning_saved === false
          ? "These logs kept no reasoning text, so the replay shows tool calls, outputs and messages only."
          : "The replay shows tool calls, outputs and messages."}{" "}
        Long outputs were clipped when the logs were extracted; the marks ⋯ show where.
      </p>
      {data.replays.map((r) => {
        const ep = data.episodes[r.episode];
        return ep ? <ReplayItem key={r.key} replay={r} ep={ep} /> : null;
      })}
    </section>
  );
}
