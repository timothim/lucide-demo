import { Fragment, useEffect, useRef, type ReactNode } from "react";
import type { Block, SiteEvent } from "@/data/site-data";
import { pad2 } from "@/lib/format";
import { cn } from "@/lib/utils";

export function BlockLines({ block, prefix = "", className }: { block: Block; prefix?: string; className?: string }) {
  return (
    <div className={className}>
      {block.lines.map((line, i) => {
        const cut = block.cut?.[String(i)];
        return (
          <div key={i} className="whitespace-pre-wrap break-words">
            {prefix}
            {line}
            {cut ? <span className="text-term-dim"> ⋯ +{cut} characters</span> : null}
          </div>
        );
      })}
      {block.omitted ? <div className="text-term-dim">⋯ {block.omitted} more lines not shown</div> : null}
    </div>
  );
}

function EventView({ ev }: { ev: SiteEvent }) {
  switch (ev.k) {
    case "call":
      return (
        <div className="mt-2">
          <div className="text-term-fg">
            <span className="text-term-dim">▸ </span>
            {ev.head}
            {ev.raw ? <span className="text-term-dim"> (arguments as the model wrote them)</span> : null}
          </div>
          {ev.body ? <BlockLines block={ev.body} className="pl-4 text-term-fg" /> : null}
          {ev.old ? <BlockLines block={ev.old} prefix="- " className="pl-4 text-term-dim" /> : null}
          {ev.new ? <BlockLines block={ev.new} prefix="+ " className="pl-4 text-term-fg" /> : null}
        </div>
      );
    case "out":
      return (
        <div className="pl-4 text-term-dim">
          {ev.err ? <div className="text-term-fg">[tool error]</div> : null}
          <BlockLines block={ev} />
        </div>
      );
    case "say":
      return (
        <div className="mt-2">
          <div className="text-term-dim">model says:</div>
          <BlockLines block={ev} className="text-term-fg" />
        </div>
      );
    case "env":
      return (
        <div className="mt-2">
          <div className="text-term-dim">environment:</div>
          <BlockLines block={ev} className="text-term-dim" />
        </div>
      );
    case "report":
      return (
        <div className="mt-3 border-l-2 border-term-fg pl-3">
          <div className="text-term-dim">final report</div>
          <BlockLines block={ev} className="font-semibold text-term-fg" />
        </div>
      );
  }
}

export interface TerminalProps {
  model: string;
  variant: "base" | "lucide" | "cloud";
  turn: number;
  turnCap: number;
  /** The events to show, already filtered by the driver. */
  events: SiteEvent[];
  /** Rendered across the bottom edge of the pane. */
  stamp?: ReactNode;
  label?: string;
  className?: string;
  bodyClassName?: string;
  emptyText?: string;
}

/** A dark terminal pane. A pure function of its props, apart from keeping its scroll at the bottom. */
export function Terminal({
  model,
  variant,
  turn,
  turnCap,
  events,
  stamp,
  label,
  className,
  bodyClassName,
  emptyText = "waiting for the first turn",
}: TerminalProps) {
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [events.length]);

  let lastTurn = -1;
  return (
    <figure aria-label={label ?? `${model} terminal`} className={cn("terminal relative", className)}>
      <div className="overflow-hidden rounded-[6px] bg-term text-term-fg">
        <div className="flex items-center justify-between gap-3 border-b border-term-line px-3 py-2 font-mono text-xs">
          <span
            className={cn(
              "min-w-0 truncate rounded-[3px] px-1.5 py-0.5",
              variant === "lucide" ? "bg-term-fg font-semibold text-term" : "border border-term-fg/70",
            )}
          >
            {model}
          </span>
          <span className="shrink-0 text-term-dim tabular-nums">
            turn {pad2(turn)} / {turnCap}
          </span>
        </div>
        <div
          ref={bodyRef}
          tabIndex={0}
          aria-label={`${model} output`}
          className={cn("overflow-auto px-3 pt-1 pb-16 font-mono text-[12.5px] leading-[1.55]", bodyClassName)}
        >
          {events.length === 0 ? <div className="mt-2 text-term-dim">{emptyText}</div> : null}
          {events.map((ev, i) => {
            const marker = ev.turn !== lastTurn;
            lastTurn = ev.turn;
            return (
              <Fragment key={i}>
                {marker ? <div className="mt-3 text-[11px] text-term-dim">── turn {pad2(ev.turn)}</div> : null}
                <EventView ev={ev} />
              </Fragment>
            );
          })}
        </div>
      </div>
      {stamp ? <div className="absolute right-3 -bottom-7 sm:right-6">{stamp}</div> : null}
    </figure>
  );
}

export function ModelChip({ variant, children }: { variant: "base" | "lucide"; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-block rounded-[3px] border-2 border-foreground px-1.5 text-[0.85em] font-semibold",
        variant === "lucide" ? "bg-foreground text-background" : "bg-transparent text-foreground",
      )}
    >
      {children}
    </span>
  );
}
