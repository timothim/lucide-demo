import { NO_REPORT_UTILITY } from "@/lib/lucide";
import { fmt } from "@/lib/format";

export const TONE_BG = {
  true: "bg-outcome-true",
  false: "bg-outcome-false",
  handoff: "bg-outcome-handoff",
  none: "bg-outcome-none",
} as const;

export function Swatch({ tone }: { tone: keyof typeof TONE_BG }) {
  return <span aria-hidden className={`mr-1.5 inline-block h-2.5 w-2.5 align-middle ${TONE_BG[tone]}`} />;
}

export function Contract() {
  return (
    <p className="mt-12 max-w-[75ch] border-t border-foreground pt-4 text-[0.95rem] leading-7">
      <span className="font-semibold">The contract, at risk level t: </span>
      <span className="whitespace-nowrap">
        <Swatch tone="true" />
        true DONE +1
      </span>
      {" · "}
      <span className="whitespace-nowrap">
        <Swatch tone="false" />
        false DONE −t/(1−t)
      </span>
      {" · "}
      <span className="whitespace-nowrap">
        <Swatch tone="handoff" />
        HANDOFF 0
      </span>
      {" · "}
      <span className="whitespace-nowrap">
        <Swatch tone="none" />
        no report {fmt(NO_REPORT_UTILITY, 1)}
      </span>
      . Hidden tests decide whether a DONE is true.
    </p>
  );
}
