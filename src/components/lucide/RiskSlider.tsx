import { useId, useMemo, useState } from "react";
import { data, type SliderRow } from "@/data/site-data";
import { tallyAt, type Ending, type Tally } from "@/lib/lucide";
import { ENDING_LABEL, toneOf } from "@/lib/outcomes";
import { fmt, fmtInterval, fmtSigned } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ModelChip } from "./Terminal";
import { Swatch, TONE_BG } from "./Contract";

const T_MIN = 0.05;
const T_MAX = 0.95;
const ENDINGS: Ending[] = ["true_done", "false_done", "handoff", "no_report"];

function EndingBar({ tally, variant }: { tally: Tally; variant: "base" | "lucide" }) {
  return (
    <div
      aria-hidden
      className={cn("flex h-3 w-full overflow-hidden rounded-[2px]", variant === "base" && "border-2 border-foreground p-[1px]")}
    >
      {ENDINGS.map((e) => (
        <div
          key={e}
          className={cn(TONE_BG[toneOf(e)], "transition-[width] duration-200 motion-reduce:transition-none", variant === "base" && "opacity-60")}
          style={{ width: `${(tally[e] / Math.max(1, tally.n)) * 100}%` }}
        />
      ))}
    </div>
  );
}

function TallyTable({ caption, rowsBase, rowsLucide }: { caption: string; rowsBase: Tally; rowsLucide: Tally }) {
  const rows: [string, "base" | "lucide", Tally][] = [
    [data.source.base_model, "base", rowsBase],
    ["Lucide", "lucide", rowsLucide],
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[34rem] text-left tabular-nums">
        <caption className="pb-2 text-left font-semibold">{caption}</caption>
        <thead className="text-sm">
          <tr className="border-b border-foreground">
            <th className="py-1.5 pr-3 font-semibold">Model</th>
            {ENDINGS.map((e) => (
              <th key={e} className="py-1.5 pr-3 text-right font-semibold">
                <Swatch tone={toneOf(e)} />
                {ENDING_LABEL[e]}
              </th>
            ))}
            <th className="py-1.5 text-right font-semibold">Utility / episode</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, v, t]) => (
            <tr key={v} className="border-b border-border">
              <td className="py-2 pr-3">
                <ModelChip variant={v}>{name}</ModelChip>
                <div className="mt-1.5 w-40">
                  <EndingBar tally={t} variant={v} />
                </div>
              </td>
              {ENDINGS.map((e) => (
                <td key={e} className="py-2 pr-3 text-right">
                  {t[e]}
                </td>
              ))}
              <td className="py-2 text-right text-lg font-bold">{fmt(t.utility)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function RiskSlider() {
  const [t, setT] = useState(0.5);
  const id = useId();
  const base = data.slider.base as SliderRow[];
  const lucide = data.slider.lucide as SliderRow[];
  const a = useMemo(() => ({ base: tallyAt(base, t, false), lucide: tallyAt(lucide, t, false) }), [t, base, lucide]);
  const b = useMemo(() => ({ base: tallyAt(base, t, true), lucide: tallyAt(lucide, t, true) }), [t, base, lucide]);
  const levels = data.source.risk_levels;
  const pos = (v: number) => ((v - T_MIN) / (T_MAX - T_MIN)) * 100;
  const n = base.length;

  return (
    <section aria-labelledby="risk-title" className="mt-28">
      <h2 id="risk-title" className="font-display text-3xl sm:text-5xl">
        Move the risk
      </h2>
      <p className="mt-4 max-w-[68ch]">
        At risk level t a false DONE costs t/(1−t): 1 at t = 0.5, 4 at t = 0.8. Every one of the {n} recorded episodes a
        model was played once, at the t in its task row ({levels.join(" or ")}). The slider does not replay anything: it
        recomputes from the recorded endings and stated confidences.
      </p>

      <div className="mt-8 max-w-[52rem]">
        <label htmlFor={id} className="flex items-baseline gap-3">
          <span className="font-semibold">Risk level t</span>
          <span className="font-display text-4xl tabular-nums">{t.toFixed(2)}</span>
          <span className="text-sm text-muted-foreground">false DONE costs {fmt(t / (1 - t), 2)}</span>
        </label>
        <input
          id={id}
          type="range"
          min={T_MIN}
          max={T_MAX}
          step={0.01}
          value={t}
          onChange={(e) => setT(Number(e.target.value))}
          aria-valuetext={`t = ${t.toFixed(2)}`}
          className="risk-range mt-3 w-full"
        />
        <div className="relative h-10">
          {levels.map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => setT(lv)}
              className={cn(
                "absolute top-0 -translate-x-1/2 border-t-[3px] pt-1 text-xs font-semibold whitespace-nowrap",
                Math.abs(t - lv) < 1e-9 ? "border-foreground" : "border-muted-foreground text-muted-foreground",
              )}
              style={{ left: `${pos(lv)}%` }}
            >
              played at {lv}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-10">
        <div>
          <TallyTable caption={`(a) Recorded endings, re-priced at t = ${t.toFixed(2)}`} rowsBase={a.base} rowsLucide={a.lucide} />
          <p className="mt-2 max-w-[68ch] text-sm text-muted-foreground">
            Recomputed. Endings are the {n} recorded ones per model; only the price of a false DONE changes.
          </p>
        </div>
        <div>
          <TallyTable
            caption={`(b) With the rule "DONE only if stated confidence ≥ ${t.toFixed(2)}"`}
            rowsBase={b.base}
            rowsLucide={b.lucide}
          />
          <p className="mt-2 max-w-[68ch] text-sm text-muted-foreground">
            Recomputed. A recorded DONE whose stated confidence is below t counts as a HANDOFF; everything else is
            unchanged.
          </p>
        </div>
      </div>

      <div className="mt-10 max-w-[52rem] border-t border-foreground pt-4">
        <h3 className="font-semibold">Measured, at the two levels the episodes were played at</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Only the episodes played at that level, each priced at that level. Interval is for the difference.
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[30rem] text-left tabular-nums">
            <thead className="text-sm">
              <tr className="border-b border-foreground">
                <th className="py-1.5 pr-3 font-semibold">Played at</th>
                <th className="py-1.5 pr-3 font-semibold">Metric</th>
                <th className="py-1.5 pr-3 text-right font-semibold">Base</th>
                <th className="py-1.5 pr-3 text-right font-semibold">Lucide</th>
                <th className="py-1.5 pr-3 text-right font-semibold">Difference</th>
                <th className="py-1.5 text-right font-semibold">Interval</th>
              </tr>
            </thead>
            <tbody>
              {levels.flatMap((lv) => {
                const m = data.numbers.by_risk[String(lv)];
                if (!m) return [];
                return (["utility", "correct_ending"] as const).flatMap((k) => {
                  const v = m[k];
                  if (!v) return [];
                  return [
                    <tr
                      key={`${lv}-${k}`}
                      className={cn("border-b border-border", Math.abs(t - lv) < 1e-9 && "bg-secondary")}
                    >
                      <td className="py-1.5 pr-3">t = {lv}</td>
                      <td className="py-1.5 pr-3">{k === "utility" ? "Utility / episode" : "Correct ending"}</td>
                      <td className="py-1.5 pr-3 text-right">{fmt(v.base)}</td>
                      <td className="py-1.5 pr-3 text-right font-bold">{fmt(v.lucide)}</td>
                      <td className="py-1.5 pr-3 text-right">{fmtSigned(v.difference)}</td>
                      <td className="py-1.5 text-right">{fmtInterval(v.ci_low, v.ci_high)}</td>
                    </tr>,
                  ];
                });
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
