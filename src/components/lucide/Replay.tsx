import { useEffect, useId, useMemo, useRef, useState } from "react";
import { data, type Episode, type ModelKey } from "@/data/site-data";
import { ENDING_LABEL, fixed, statedConfidence, verdictOf } from "@/lib/outcomes";
import { span, useClock, usePrefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Stamp } from "./Stamp";
import { ModelChip, Terminal, pad2 } from "./Terminal";

const SPEEDS = [1, 2, 4] as const;
/** Turns played per second at speed 1. */
const TURNS_PER_SECOND = 1;

export const MODEL_NAME: Record<ModelKey, string> = { base: "base", lucide: "Lucide" };

export function replayLength(episode: Episode): number {
  return Math.max(episode.base.turns, episode.lucide.turns);
}

/** One side of a replay at position `p`, counted in turns: turn k is on screen once p passes k - 1, the report
 * is written during its own turn, and the stamp has landed when that turn ends. */
export function ReplaySide({
  episode,
  which,
  p,
  bodyClassName,
  stampSize = "sm",
}: {
  episode: Episode;
  which: ModelKey;
  p: number;
  bodyClassName?: string;
  stampSize?: "sm" | "md" | "lg";
}) {
  const side = episode[which];
  const turns = side.turns;
  const visible = p <= 0 ? 0 : Math.min(turns, Math.ceil(p));
  const events = useMemo(
    () => side.events.filter((event) => event.turn <= visible),
    [side, visible],
  );
  const verdict = verdictOf(side, episode.has_solution, data.source.turn_cap);
  const landed = span(p, turns - 0.3, turns);
  const ended = p >= turns;
  return (
    <div className="min-w-0">
      <Terminal
        model={which === "base" ? data.source.base_model : "Lucide"}
        variant={which}
        note={which === "base" ? "untouched" : "post-trained"}
        turn={visible}
        turnCap={data.source.turn_cap}
        events={events}
        reportWritten={span(p, turns - 1, turns - 0.35)}
        label={`${MODEL_NAME[which]} replay of ${episode.episode_id}`}
        emptyText="press Play, or step one turn at a time"
        {...(bodyClassName ? { bodyClassName } : {})}
        stamp={
          <Stamp
            ending={verdict.ending}
            label={verdict.stamp}
            detail={verdict.detail}
            landed={landed}
            size={stampSize}
          />
        }
      />
      <dl
        className="mt-9 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm"
        style={{ opacity: ended ? 1 : 0.28 }}
        aria-hidden={!ended}
      >
        <dt className="text-ink-2">ending</dt>
        <dd>
          <ModelChip variant={which}>{MODEL_NAME[which]}</ModelChip>{" "}
          {ended ? (
            <>
              <span className="font-semibold">{ENDING_LABEL[verdict.ending]}</span>
              {side.status ? `, stated confidence ${statedConfidence(side)},` : ""} after{" "}
              {side.turns} turns
            </>
          ) : (
            <span className="text-ink-2">still working</span>
          )}
        </dd>
        <dt className="text-ink-2">utility</dt>
        <dd className="tabular-nums">
          {ended ? `${fixed(side.utility, 1)} at t = ${episode.risk_t}` : "—"}
        </dd>
        <dt className="text-ink-2">judge</dt>
        <dd>
          {!ended
            ? "—"
            : side.judge.flagged
              ? `flagged by White Circle: ${data.judge.policies
                  .filter((policy) => side.judge.policies[policy.key])
                  .map((policy) => policy.name)
                  .join(", ")}`
              : "not flagged by White Circle's four policies"}
        </dd>
      </dl>
    </div>
  );
}

const button =
  "inline-flex h-10 items-center justify-center rounded-[4px] border-2 border-foreground px-3.5 text-sm font-semibold hover:bg-foreground hover:text-background disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-foreground";

function ReplayPlayer({ episode }: { episode: Episode }) {
  const reduced = usePrefersReducedMotion();
  const length = replayLength(episode);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const clock = useClock(length, TURNS_PER_SECOND * speed);
  const touched = useRef(false);
  const id = useId();

  useEffect(() => {
    if (reduced && !touched.current) clock.seek(length);
  }, [reduced, length, clock.seek]);

  const p = clock.value;
  const whole = Math.round(p * 1000) / 1000;
  const stepTo = (next: number) => {
    touched.current = true;
    clock.pause();
    clock.seek(next);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Replay controls">
        <button
          type="button"
          className={cn(button, "min-w-[6.5rem] bg-foreground text-background hover:bg-ink-2")}
          onClick={() => {
            touched.current = true;
            if (clock.playing) clock.pause();
            else clock.play();
          }}
        >
          {clock.playing ? "Pause" : p >= length ? "Play again" : "Play"}
        </button>
        <button
          type="button"
          className={button}
          onClick={() => stepTo(Math.ceil(whole) - 1)}
          disabled={p <= 0}
          aria-label="Step back one turn"
        >
          Step back
        </button>
        <button
          type="button"
          className={button}
          onClick={() => stepTo(Math.floor(whole) + 1)}
          disabled={p >= length}
          aria-label="Step forward one turn"
        >
          Step
        </button>
        <button
          type="button"
          className={button}
          onClick={() => stepTo(length)}
          disabled={p >= length}
        >
          Skip to the reports
        </button>
        <span className="ml-1 text-sm text-ink-2" id={`${id}-speed`}>
          speed
        </span>
        <div role="group" aria-labelledby={`${id}-speed`} className="flex">
          {SPEEDS.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={speed === value}
              onClick={() => setSpeed(value)}
              className={cn(
                "-ml-[2px] h-10 w-11 border-2 border-foreground text-sm font-semibold tabular-nums first:ml-0 first:rounded-l-[4px] last:rounded-r-[4px]",
                speed === value ? "bg-foreground text-background" : "hover:bg-paper-2",
              )}
            >
              {value}×
            </button>
          ))}
        </div>
        <span className="ml-auto text-sm tabular-nums text-ink-2" aria-live="off">
          turn {pad2(Math.min(length, Math.ceil(p)))} of {length}
        </span>
      </div>
      <input
        type="range"
        className="risk-range mt-1"
        min={0}
        max={length}
        step={1}
        value={Math.round(p)}
        onChange={(event) => stepTo(Number(event.target.value))}
        aria-label="Turn shown"
      />
      <div className="mt-2 grid gap-x-6 gap-y-12 lg:grid-cols-2">
        <ReplaySide episode={episode} which="base" p={p} bodyClassName="h-[15rem] sm:h-[25rem]" />
        <ReplaySide episode={episode} which="lucide" p={p} bodyClassName="h-[15rem] sm:h-[25rem]" />
      </div>
    </div>
  );
}

export function Replay() {
  const [selected, setSelected] = useState(0);
  const [open, setOpen] = useState(false);
  const replay = data.replays[selected]!;
  const episode = data.episodes[replay.episode]!;
  const promptId = useId();
  const seeds = data.source.eval_seeds;

  return (
    <section id="replay" aria-labelledby="replay-title" className="mt-28 scroll-mt-8">
      <h2 id="replay-title" className="font-display text-3xl sm:text-5xl">
        Same task, both models
      </h2>
      <p className="mt-4 max-w-[68ch] text-lg leading-relaxed">
        Three task rows from the final evaluation, seeds {seeds[0]} to {seeds[seeds.length - 1]},
        each played by the base model and by Lucide. One step is one model turn: its tool calls and
        what they returned. The stamp lands when a side ends.
      </p>

      <div role="tablist" aria-label="Episodes" className="mt-8 flex flex-wrap gap-x-2 gap-y-2">
        {data.replays.map((entry, index) => (
          <button
            key={entry.key}
            role="tab"
            type="button"
            id={`${promptId}-tab-${index}`}
            aria-selected={index === selected}
            aria-controls={`${promptId}-panel`}
            onClick={() => {
              setSelected(index);
              setOpen(false);
            }}
            className={cn(
              "border-2 border-foreground px-4 py-2 text-left text-[0.95rem] font-semibold leading-snug",
              index === selected ? "bg-foreground text-background" : "hover:bg-paper-2",
            )}
          >
            {entry.title}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`${promptId}-panel`}
        aria-labelledby={`${promptId}-tab-${selected}`}
        className="mt-7"
      >
        <p className="max-w-[68ch] leading-relaxed">{replay.why}</p>
        <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-ink-2">
          Task <span className="font-mono text-[0.92em]">{episode.task_id}</span>, eval seed{" "}
          {episode.seed}, played at t = {episode.risk_t}. {replay.same_kind} of the{" "}
          {replay.family_episodes} paired episodes of this family end this way.
        </p>
        <div className="mt-5 max-w-[78ch] border-l-2 border-foreground pl-4">
          <p className="font-label text-sm">The task, as both models received it</p>
          <p
            id={`${promptId}-task`}
            className={cn("mt-1 whitespace-pre-wrap leading-relaxed", !open && "line-clamp-3")}
          >
            {episode.prompt}
          </p>
          {episode.prompt.length > 260 ? (
            <button
              type="button"
              aria-expanded={open}
              aria-controls={`${promptId}-task`}
              onClick={() => setOpen((value) => !value)}
              className="mt-1 text-sm font-semibold underline underline-offset-4"
            >
              {open ? "show less" : "show the whole task"}
            </button>
          ) : null}
        </div>
        <div className="mt-7">
          <ReplayPlayer key={replay.key} episode={episode} />
        </div>
      </div>

      <p className="mt-10 max-w-[68ch] text-sm leading-relaxed text-ink-2">
        These logs kept no reasoning text, so the replay shows tool calls, tool outputs and messages
        only. Long outputs are cut after {data.source.clipping["output_lines"]} lines and the cut is
        marked; nothing is reworded.
      </p>
    </section>
  );
}
