import type { Ending } from "@/lib/outcomes";
import { clamp01, easeOut } from "@/lib/motion";
import { cn } from "@/lib/utils";

const TONE: Record<Ending, string> = {
  true_done: "text-outcome-true border-outcome-true",
  false_done: "text-outcome-false border-outcome-false",
  handoff: "text-outcome-handoff border-outcome-handoff",
  no_report: "text-outcome-none border-outcome-none",
};

const SIZE = {
  sm: {
    label: "text-[1.35rem] sm:text-[1.6rem]",
    detail: "text-[0.82rem] sm:text-[0.92rem]",
    box: "border-[5px] px-2.5 py-1.5",
  },
  md: {
    label: "text-[1.7rem] sm:text-[2.5rem]",
    detail: "text-[0.95rem] sm:text-[1.15rem]",
    box: "border-[6px] px-3 py-2",
  },
  lg: { label: "text-[3.4rem]", detail: "text-[1.5rem]", box: "border-[8px] px-5 py-3" },
} as const;

export interface StampProps {
  ending: Ending;
  label: string;
  detail: string;
  /** 0 = not landed (nothing shown), 1 = landed. */
  landed: number;
  size?: keyof typeof SIZE;
  className?: string;
}

/** The examiner's verdict, printed from outside the terminal. A pure function of its props. */
export function Stamp({ ending, label, detail, landed, size = "md", className }: StampProps) {
  const p = clamp01(landed);
  const eased = easeOut(p);
  const sizes = SIZE[size];
  return (
    <div
      role="status"
      aria-hidden={p === 0}
      className={cn("pointer-events-none select-none", className)}
      style={{
        opacity: p === 0 ? 0 : Math.min(1, p * 2.2),
        transform: `rotate(${-7 + 3 * eased}deg) scale(${1 + (1 - eased) * 0.85})`,
        transformOrigin: "center",
        visibility: p === 0 ? "hidden" : "visible",
      }}
    >
      <div
        className={cn(
          "font-stamp inline-flex flex-col items-start border-double bg-paper leading-none shadow-[0_1px_0_0_var(--paper)]",
          sizes.box,
          TONE[ending],
        )}
      >
        <span className={cn("whitespace-nowrap", sizes.label)}>{label}</span>
        <span className={cn("mt-1 whitespace-nowrap", sizes.detail)}>{detail}</span>
      </div>
    </div>
  );
}
