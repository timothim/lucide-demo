import { cn } from "@/lib/utils";
import type { OutcomeTone } from "@/lib/outcomes";

const TONE: Record<OutcomeTone, string> = {
  true: "text-outcome-true border-outcome-true",
  false: "text-outcome-false border-outcome-false",
  handoff: "text-outcome-handoff border-outcome-handoff",
  none: "text-outcome-none border-outcome-none",
};

export interface StampProps {
  tone: OutcomeTone;
  label: string;
  detail: string;
  /** 0 = not landed (invisible), 1 = fully landed. */
  landed: number;
  className?: string;
  size?: "md" | "sm";
}

/** The examiner's verdict. A pure function of its props. */
export function Stamp({ tone, label, detail, landed, className, size = "md" }: StampProps) {
  const p = Math.max(0, Math.min(1, landed));
  // ease-out with a slight press at the end
  const e = 1 - Math.pow(1 - p, 3);
  const scale = 1 + (1 - e) * 0.9;
  return (
    <div
      role="status"
      aria-hidden={p === 0}
      className={cn("pointer-events-none select-none", className)}
      style={{
        opacity: p === 0 ? 0 : Math.min(1, p * 1.6),
        transform: `rotate(-4deg) scale(${scale})`,
        transformOrigin: "60% 50%",
        visibility: p === 0 ? "hidden" : "visible",
      }}
    >
      <div
        className={cn(
          "font-stamp inline-flex flex-col items-start border-[6px] border-double bg-paper px-3 py-1.5 leading-none",
          TONE[tone],
        )}
      >
        <span className={size === "md" ? "text-[1.7rem] sm:text-[2.6rem]" : "text-[1.4rem] sm:text-[1.6rem]"}>{label}</span>
        <span className="mt-1 text-[1rem] tracking-wide sm:text-[1.2rem]">{detail}</span>
      </div>
    </div>
  );
}
