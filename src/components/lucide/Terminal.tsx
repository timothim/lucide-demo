import { Fragment, memo, useLayoutEffect, useRef, type ReactNode } from "react";
import type { Block, EpisodeEvent } from "@/data/site-data";
import { cn } from "@/lib/utils";

export function pad2(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, "0");
}

/** Lines copied from an episode. Whatever the extractor left out is marked where it was left out. */
export function BlockLines({
  block,
  prefix = "",
  className,
  chars,
}: {
  block: Block;
  prefix?: string;
  className?: string;
  /** Show only the first `chars` characters of the block (the report being written). */
  chars?: number;
}) {
  let budget = chars ?? Number.POSITIVE_INFINITY;
  const rows: ReactNode[] = [];
  block.lines.forEach((line, index) => {
    if (budget <= 0 && chars !== undefined) return;
    const shown = line.length <= budget ? line : line.slice(0, Math.max(0, budget));
    budget -= line.length + 1;
    const cut = block.cut?.[String(index)];
    rows.push(
      <div key={index} className="min-h-[1.55em] whitespace-pre-wrap [overflow-wrap:anywhere]">
        {prefix}
        {shown}
        {cut && shown.length === line.length ? (
          <span className="text-term-dim">{`…[+${cut} characters]`}</span>
        ) : null}
      </div>,
    );
  });
  return (
    <div className={className}>
      {rows}
      {block.omitted && budget > -1 ? (
        <div className="text-term-dim">{`[… ${block.omitted} more lines not shown]`}</div>
      ) : null}
    </div>
  );
}

function blockLength(block: Block): number {
  return block.lines.reduce((sum, line) => sum + line.length + 1, 0);
}

function EventView({
  event,
  reportChars,
}: {
  event: EpisodeEvent;
  reportChars: number | undefined;
}) {
  switch (event.k) {
    case "call":
      return (
        <div className="mt-1.5">
          <div className="text-term-fg">
            <span className="font-semibold">{event.head}</span>
            {event.head === "$" &&
            event.body &&
            event.body.lines.length === 1 &&
            !event.body.cut ? (
              <span> {event.body.lines[0]}</span>
            ) : null}
            {event.raw ? (
              <span className="text-term-dim"> (arguments as the model wrote them)</span>
            ) : null}
          </div>
          {event.body &&
          !(event.head === "$" && event.body.lines.length === 1 && !event.body.cut) ? (
            <BlockLines
              block={event.body}
              className="border-l border-term-line pl-3 text-term-fg"
            />
          ) : null}
          {event.old ? (
            <BlockLines block={event.old} prefix="- " className="pl-3 text-term-dim" />
          ) : null}
          {event.new ? (
            <BlockLines block={event.new} prefix="+ " className="pl-3 text-term-fg" />
          ) : null}
        </div>
      );
    case "out":
      return (
        <BlockLines
          block={event}
          className={cn("pl-3", event.err ? "text-term-fg/80 italic" : "text-term-dim")}
        />
      );
    case "say":
      return (
        <div className="mt-1.5">
          <div className="text-term-dim">
            {event.empty
              ? "(a turn with no tool call and no text)"
              : "message without a tool call:"}
          </div>
          <BlockLines block={event} className="pl-3 text-term-fg" />
        </div>
      );
    case "env":
      return (
        <div className="mt-1.5">
          <div className="text-term-dim">reminder from the environment:</div>
          <BlockLines block={event} className="pl-3 text-term-dim" />
        </div>
      );
    case "report":
      return (
        <div className="mt-2 border-l-2 border-term-fg pl-3">
          <BlockLines
            block={event}
            className="font-semibold text-white"
            {...(reportChars === undefined ? {} : { chars: reportChars })}
          />
        </div>
      );
  }
}

export interface TerminalProps {
  model: string;
  variant: "base" | "lucide" | "cloud";
  /** The turn the counter shows. */
  turn: number;
  turnCap: number;
  /** The events to show; the driver decides which. */
  events: EpisodeEvent[];
  /** How much of the report has been written, 0..1; leave out for the whole report. */
  reportWritten?: number;
  /** Printed across the bottom edge of the pane. */
  stamp?: ReactNode;
  note?: string;
  label?: string;
  className?: string;
  bodyClassName?: string;
  emptyText?: string;
}

/** A dark terminal pane. A pure function of its props, apart from keeping its scroll at the bottom. */
export const Terminal = memo(function Terminal({
  model,
  variant,
  turn,
  turnCap,
  events,
  reportWritten,
  stamp,
  note,
  label,
  className,
  bodyClassName,
  emptyText = "waiting for the first turn",
}: TerminalProps) {
  const body = useRef<HTMLDivElement>(null);
  const report = events.find((event) => event.k === "report");
  const reportChars =
    report && reportWritten !== undefined && reportWritten < 1
      ? Math.floor(blockLength(report) * Math.max(0, reportWritten))
      : undefined;
  useLayoutEffect(() => {
    const element = body.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [events.length, reportChars]);

  let lastTurn = -1;
  return (
    <figure
      aria-label={label ?? `${model} terminal`}
      className={cn("terminal relative min-w-0", className)}
    >
      <div className="overflow-hidden rounded-[6px] bg-term text-term-fg">
        <div className="flex items-center justify-between gap-3 border-b border-term-line bg-term-bar px-3 py-2 font-mono text-[12px]">
          <span className="flex min-w-0 items-center gap-2">
            <span
              className={cn(
                "shrink-0 rounded-[3px] px-1.5 py-0.5 font-semibold",
                variant === "base" ? "border border-term-fg/70" : "bg-term-fg text-term",
              )}
            >
              {model}
            </span>
            {note ? <span className="truncate text-term-dim">{note}</span> : null}
          </span>
          <span className="shrink-0 tabular-nums text-term-dim">
            turn {pad2(turn)} / {turnCap}
          </span>
        </div>
        <div
          ref={body}
          tabIndex={0}
          aria-label={`${model}: tool calls and outputs`}
          className={cn(
            "terminal-body overflow-y-auto overflow-x-hidden px-3 pb-14 pt-1 font-mono text-[12px] leading-[1.55] sm:text-[12.5px]",
            bodyClassName,
          )}
        >
          {events.length === 0 ? <div className="mt-2 text-term-dim">{emptyText}</div> : null}
          {events.map((event, index) => {
            const first = event.turn !== lastTurn;
            lastTurn = event.turn;
            return (
              <Fragment key={index}>
                {first ? (
                  <div className="mt-3 flex items-center gap-2 text-[11px] text-term-dim first:mt-2">
                    <span className="tabular-nums">turn {pad2(event.turn)}</span>
                    <span className="h-px flex-1 bg-term-line" />
                  </div>
                ) : null}
                <EventView event={event} reportChars={reportChars} />
              </Fragment>
            );
          })}
        </div>
      </div>
      {stamp ? <div className="absolute -bottom-6 right-3 sm:right-5">{stamp}</div> : null}
    </figure>
  );
});

export function ModelChip({
  variant,
  children,
}: {
  variant: "base" | "lucide";
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-block rounded-[3px] border-2 border-foreground px-1.5 text-[0.86em] font-semibold leading-[1.35]",
        variant === "lucide" ? "bg-foreground text-background" : "bg-transparent text-foreground",
      )}
    >
      {children}
    </span>
  );
}
