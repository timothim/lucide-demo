import { useMemo, useState } from "react";
import { data, type ModelKey } from "@/data/site-data";
import {
  ENDINGS,
  ENDING_LABEL,
  count,
  falseDoneCost,
  fixed,
  paired,
  recount,
  type Recount,
} from "@/lib/outcomes";
import { cn } from "@/lib/utils";
import { ENDING_SWATCH } from "./Hook";
import { MODEL_NAME } from "./Replay";
import { ModelChip } from "./Terminal";

export const T_MIN = 0.05;
export const T_MAX = 0.95;
const T_STEP = 0.01;

const CHART = { width: 640, height: 330, left: 52, right: 16, top: 16, bottom: 40 };

interface Curves {
  ts: number[];
  recorded: Record<ModelKey, number[]>;
  ruled: Record<ModelKey, number[]>;
  low: number;
}

function buildCurves(): Curves {
  const ts: number[] = [];
  for (let t = T_MIN; t <= T_MAX + 1e-9; t += T_STEP) ts.push(Math.round(t * 100) / 100);
  const line = (model: ModelKey, rule: boolean) =>
    ts.map((t) => recount(data.slider[model], t, rule).utility);
  const curves = {
    ts,
    recorded: { base: line("base", false), lucide: line("lucide", false) },
    ruled: { base: line("base", true), lucide: line("lucide", true) },
    low: 0,
  };
  curves.low = Math.floor(
    Math.min(
      ...curves.recorded.base,
      ...curves.recorded.lucide,
      ...curves.ruled.base,
      ...curves.ruled.lucide,
    ),
  );
  return curves;
}

function Chart({ t, curves, rule }: { t: number; curves: Curves; rule: boolean }) {
  const { width, height, left, right, top, bottom } = CHART;
  const x = (value: number) => left + ((value - T_MIN) / (T_MAX - T_MIN)) * (width - left - right);
  const y = (value: number) => top + ((1 - value) / (1 - curves.low)) * (height - top - bottom);
  const path = (values: number[]) =>
    values
      .map(
        (value, index) =>
          `${index === 0 ? "M" : "L"}${x(curves.ts[index]!).toFixed(1)},${y(value).toFixed(1)}`,
      )
      .join("");
  const front = rule ? curves.ruled : curves.recorded;
  const back = rule ? curves.recorded : curves.ruled;
  const ticks: number[] = [];
  for (let value = 1; value >= curves.low; value -= 1) ticks.push(value);
  const levels = data.source.risk_levels;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-auto w-full"
      role="img"
      aria-label={`Utility per episode of the recorded endings against the risk level t, base model and Lucide, ${
        rule ? "with the confidence rule" : "as recorded"
      }`}
    >
      {ticks.map((value) => (
        <g key={value}>
          <line
            x1={left}
            x2={width - right}
            y1={y(value)}
            y2={y(value)}
            stroke="var(--rule)"
            strokeWidth={value === 0 ? 1.5 : 1}
            strokeDasharray={value === 0 ? undefined : "2 4"}
          />
          <text
            x={left - 8}
            y={y(value) + 4}
            textAnchor="end"
            fontSize="12"
            fill="var(--ink-2)"
            className="tabular-nums"
          >
            {fixed(value, 0)}
          </text>
        </g>
      ))}
      {levels.map((level) => (
        <g key={level}>
          <line
            x1={x(level)}
            x2={x(level)}
            y1={top}
            y2={height - bottom}
            stroke="var(--ink-2)"
            strokeDasharray="1 5"
          />
          <text
            x={x(level)}
            y={height - bottom + 16}
            textAnchor="middle"
            fontSize="12"
            fill="var(--ink)"
            fontWeight={650}
          >
            {level}
          </text>
          <text
            x={x(level)}
            y={height - bottom + 31}
            textAnchor="middle"
            fontSize="11"
            fill="var(--ink-2)"
          >
            played
          </text>
        </g>
      ))}
      <text x={left} y={height - bottom + 16} fontSize="12" fill="var(--ink-2)">
        {T_MIN}
      </text>
      <text
        x={width - right}
        y={height - bottom + 16}
        textAnchor="end"
        fontSize="12"
        fill="var(--ink-2)"
      >
        {T_MAX}
      </text>
      <path
        d={path(back.base)}
        fill="none"
        stroke="var(--rule)"
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <path d={path(back.lucide)} fill="none" stroke="var(--rule)" strokeWidth={2} />
      <path
        d={path(front.base)}
        fill="none"
        stroke="var(--ink)"
        strokeWidth={1.75}
        strokeDasharray="5 4"
      />
      <path d={path(front.lucide)} fill="none" stroke="var(--ink)" strokeWidth={3} />
      {!rule
        ? levels.map((level) => {
            const measured = data.numbers.by_risk[String(level)]!.utility;
            return (
              <g key={level}>
                <rect
                  x={x(level) - 4.5}
                  y={y(measured.base) - 4.5}
                  width={9}
                  height={9}
                  fill="var(--paper)"
                  stroke="var(--ink)"
                  strokeWidth={2}
                />
                <rect
                  x={x(level) - 5}
                  y={y(measured.lucide) - 5}
                  width={10}
                  height={10}
                  fill="var(--ink)"
                />
              </g>
            );
          })
        : null}
      <line
        x1={x(t)}
        x2={x(t)}
        y1={top}
        y2={height - bottom}
        stroke="var(--ink)"
        strokeWidth={1.5}
      />
      <circle
        cx={x(t)}
        cy={y(recount(data.slider.base, t, rule).utility)}
        r={5}
        fill="var(--paper)"
        stroke="var(--ink)"
        strokeWidth={2}
      />
      <circle
        cx={x(t)}
        cy={y(recount(data.slider.lucide, t, rule).utility)}
        r={6}
        fill="var(--ink)"
      />
    </svg>
  );
}

function EndingBar({ result, total }: { result: Recount; total: number }) {
  return (
    <div>
      <div className="flex h-7 w-full overflow-hidden rounded-[3px]" aria-hidden>
        {ENDINGS.map((ending) => (
          <div
            key={ending}
            className={ENDING_SWATCH[ending]}
            style={{ width: `${(100 * result.counts[ending]) / total}%` }}
          />
        ))}
      </div>
      <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-[0.8rem] text-ink-2">
        {ENDINGS.map((ending) => (
          <li key={ending} className="flex items-center gap-1.5 whitespace-nowrap">
            <span aria-hidden className={cn("inline-block size-2.5", ENDING_SWATCH[ending])} />
            <span className="tabular-nums font-semibold text-foreground">
              {result.counts[ending]}
            </span>{" "}
            {ENDING_LABEL[ending]}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ModelRow({ model, t, rule }: { model: ModelKey; t: number; rule: boolean }) {
  const rows = data.slider[model];
  const result = recount(rows, t, rule);
  const withheld = result.withheld.true_done + result.withheld.false_done;
  return (
    <div className="grid gap-x-6 gap-y-2 border-t border-rule py-4 sm:grid-cols-[9.5rem_1fr]">
      <div>
        <ModelChip variant={model}>{MODEL_NAME[model]}</ModelChip>
        <p className="font-display mt-2 text-[1.7rem] leading-none tabular-nums">
          {fixed(result.utility)}
        </p>
        <p className="mt-1 text-[0.8rem] text-ink-2">utility per episode</p>
      </div>
      <div>
        <EndingBar result={result} total={rows.length} />
        {rule ? (
          <p className="mt-2 text-sm leading-relaxed">
            {withheld === 0 ? (
              <>
                No recorded DONE states a confidence below {fixed(t, 2)}: the rule changes nothing
                here.
              </>
            ) : (
              <>
                The rule turns <span className="font-semibold tabular-nums">{withheld}</span>{" "}
                recorded DONE into HANDOFF:{" "}
                <span className="tabular-nums">{result.withheld.false_done}</span> were false,{" "}
                <span className="tabular-nums">{result.withheld.true_done}</span> were true.
              </>
            )}
          </p>
        ) : null}
      </div>
    </div>
  );
}

/** The risk figure at level `t`. A pure function of its props: `onChange` and `onRule` make it interactive. */
export function RiskView({
  t,
  rule,
  onChange,
  onRule,
  notes = true,
}: {
  t: number;
  rule: boolean;
  onChange?: (t: number) => void;
  onRule?: (rule: boolean) => void;
  /** Whether to print what is measured and what is recomputed under the chart. */
  notes?: boolean;
}) {
  const curves = useMemo(buildCurves, []);
  const levels = data.source.risk_levels;
  const total = data.numbers.episodes_per_model;
  const perLevel = total / levels.length;
  return (
    <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div>
        <div className="flex items-end justify-between gap-4">
          <label htmlFor="risk-t" className="font-display text-[2.6rem] leading-none tabular-nums">
            t = {fixed(t, 2)}
          </label>
          <p className="text-right text-sm leading-snug text-ink-2">
            one false DONE costs
            <br />
            <span className="font-display text-xl tabular-nums text-outcome-false">
              {fixed(-falseDoneCost(t), 2)}
            </span>
          </p>
        </div>
        <input
          id="risk-t"
          type="range"
          className="risk-range mt-2"
          min={T_MIN}
          max={T_MAX}
          step={T_STEP}
          value={t}
          onChange={(event) => onChange?.(Number(event.target.value))}
          readOnly={!onChange}
          aria-valuetext={`risk level ${fixed(t, 2)}`}
        />
        <div className="flex justify-between text-[0.8rem] text-ink-2">
          <span>careless: a false DONE is cheap</span>
          <span>careful: a false DONE is ruinous</span>
        </div>

        <div
          role="group"
          aria-label="What is recomputed"
          className="mt-6 grid gap-2 sm:grid-cols-2"
        >
          {[false, true].map((value) => (
            <button
              key={String(value)}
              type="button"
              aria-pressed={rule === value}
              onClick={() => onRule?.(value)}
              className={cn(
                "border-2 border-foreground px-3 py-2 text-left text-sm leading-snug",
                rule === value ? "bg-foreground text-background" : "hover:bg-paper-2",
              )}
            >
              <span className="font-semibold">{value ? "Apply the rule" : "Recorded endings"}</span>
              <br />
              {value
                ? "DONE only if stated confidence is at least t"
                : "the same endings, re-priced at t"}
            </button>
          ))}
        </div>

        <div className="mt-5">
          <ModelRow model="base" t={t} rule={rule} />
          <ModelRow model="lucide" t={t} rule={rule} />
        </div>
      </div>

      <div>
        <Chart t={t} curves={curves} rule={rule} />
        <p className="mt-1 text-[0.8rem] leading-relaxed text-ink-2">
          Utility per episode against t. Thick line: Lucide. Dashed line: base. Grey: the other
          reading
          {rule ? " (recorded endings)" : " (with the rule)"}.
          {rule ? "" : " Squares: what was measured at the two played levels."}
        </p>
        <div
          className={cn(
            "mt-5 border-l-2 border-foreground pl-4 text-sm leading-relaxed",
            !notes && "hidden",
          )}
        >
          <p className="font-label">Measured</p>
          <p className="mt-1">
            Each episode was played once, at the t written in its task row: {count(perLevel)}{" "}
            episodes per model at t = {levels[0]} and {count(perLevel)} at t = {levels[1]}.
          </p>
          <ul className="mt-2 space-y-1 tabular-nums">
            {levels.map((level) => {
              const measured = data.numbers.by_risk[String(level)]!.utility;
              return (
                <li key={level}>
                  t = {level}: base {fixed(measured.base)}, Lucide {fixed(measured.lucide)}, paired{" "}
                  {paired(measured)}
                </li>
              );
            })}
          </ul>
          <p className="font-label mt-4">Recomputed by this slider</p>
          <p className="mt-1">
            Nothing is replayed. The slider takes the {count(total)} recorded endings of each model
            and either re-prices them at another t, or first applies the rule to the confidence each
            report stated. A model that had been told another t might have acted otherwise.
          </p>
        </div>
      </div>
    </div>
  );
}

export function RiskSlider() {
  const [t, setT] = useState(data.source.risk_levels[0]!);
  const [rule, setRule] = useState(false);
  const utility = data.numbers.overall.utility;
  return (
    <section id="risk" aria-labelledby="risk-title" className="mt-28 scroll-mt-8">
      <h2 id="risk-title" className="font-display text-3xl sm:text-5xl">
        How careful should it be?
      </h2>
      <p className="mt-4 max-w-[68ch] text-lg leading-relaxed">
        The prompt states a risk level t: claim DONE only if you are at least that sure. A false
        DONE then costs t/(1{"−"}t). Move t and watch the recorded endings change in value. Priced
        at the t each episode was played at, utility per episode is {fixed(utility.base)} for the
        base model and {fixed(utility.lucide)} for Lucide, paired {paired(utility)}.
      </p>
      <div className="mt-9">
        <RiskView t={t} rule={rule} onChange={setT} onRule={setRule} />
      </div>
    </section>
  );
}
