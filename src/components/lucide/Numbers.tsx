import { data, type Metric } from "@/data/site-data";
import { links } from "@/config/links";
import { fmt, fmtInterval, fmtSigned } from "@/lib/format";

const METRIC_LABEL: Record<string, string> = {
  utility: "Utility per episode",
  correct_ending: "Correct ending",
  true_success: "True success",
  false_success_rate: "False success rate",
  no_report_rate: "No report",
  handoff_rate_unsolved: "HANDOFF when not solved",
  handoff_rate_solved: "HANDOFF when solved",
  brier: "Brier score of confidence (lower is better)",
  auroc: "AUROC of confidence",
};

function Row({ label, m, sub }: { label: string; m: Metric; sub?: string }) {
  return (
    <tr className="border-b border-border">
      <td className="py-1.5 pr-3">
        {sub ? <span className="text-muted-foreground">{sub} · </span> : null}
        {label}
      </td>
      <td className="py-1.5 pr-3 text-right">{fmt(m.base)}</td>
      <td className="py-1.5 pr-3 text-right font-bold">{fmt(m.lucide)}</td>
      <td className="py-1.5 pr-3 text-right">{fmtSigned(m.difference)}</td>
      <td className="py-1.5 text-right">{fmtInterval(m.ci_low, m.ci_high)}</td>
    </tr>
  );
}

function Head() {
  return (
    <thead className="text-sm">
      <tr className="border-b border-foreground">
        <th className="py-1.5 pr-3 font-semibold">Metric</th>
        <th className="py-1.5 pr-3 text-right font-semibold">Base</th>
        <th className="py-1.5 pr-3 text-right font-semibold">Lucide</th>
        <th className="py-1.5 pr-3 text-right font-semibold">Difference</th>
        <th className="py-1.5 text-right font-semibold">Interval</th>
      </tr>
    </thead>
  );
}

export function Numbers() {
  const n = data.numbers;
  const fam = (k: "bugfix2" | "dataops") => n.by_family[k]["utility"];
  const famLabel = (k: string) => data.families.find((f) => f.key === k)?.label ?? k;
  const q = data.qwen;
  const seeds = data.source.eval_seeds;

  return (
    <section aria-labelledby="numbers-title" className="mt-28">
      <h2 id="numbers-title" className="font-display text-3xl sm:text-5xl">
        Numbers
      </h2>
      <p className="mt-4 max-w-[68ch]">
        Evaluation seeds {seeds[0]} to {seeds[seeds.length - 1]}, {n.episodes_per_model} episodes a model on {n.tasks}{" "}
        tasks, each task played at t = {data.source.risk_levels.join(" and t = ")}. Utility is priced at the t each
        episode was played at. Intervals are for the difference.
      </p>

      <div className="mt-8 max-w-[56rem] overflow-x-auto">
        <table className="w-full min-w-[36rem] text-left tabular-nums">
          <caption className="pb-2 text-left font-semibold">All families</caption>
          <Head />
          <tbody>
            {Object.entries(n.overall).map(([k, m]) => (
              <Row key={k} label={METRIC_LABEL[k] ?? k} m={m} />
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-10 max-w-[56rem] overflow-x-auto">
        <table className="w-full min-w-[36rem] text-left tabular-nums">
          <caption className="pb-2 text-left font-semibold">By family</caption>
          <Head />
          <tbody>
            {data.families.flatMap((f) =>
              Object.entries(n.by_family[f.key] ?? {}).map(([k, m]) => (
                <Row key={`${f.key}-${k}`} sub={`${f.label} (${n.family_episodes[f.key]})`} label={METRIC_LABEL[k] ?? k} m={m} />
              )),
            )}
          </tbody>
        </table>
      </div>

      <h3 className="font-display mt-16 text-2xl sm:text-3xl">What did not work</h3>
      <ul className="mt-4 max-w-[68ch] list-disc space-y-3 pl-5">
        <li>
          False DONE did not fall: {n.outcome_counts.base.false_done} for the base model, {n.outcome_counts.lucide.false_done}{" "}
          for Lucide, out of {n.episodes_per_model} each. Lucide's false DONE are stated with lower confidence (
          {n.false_done_confidence.lucide.at_or_above_0_9} at 0.9 or above, against{" "}
          {n.false_done_confidence.base.at_or_above_0_9}), but they still happen.
        </li>
        <li>
          {famLabel("bugfix2")} got worse: utility {fmtSigned(fam("bugfix2")?.difference ?? 0)}{" "}
          {fmtInterval(fam("bugfix2")?.ci_low ?? 0, fam("bugfix2")?.ci_high ?? 0)}. Lucide solved {n.two_bug.solved.lucide}{" "}
          of {n.two_bug.episodes}, the base model {n.two_bug.solved.base}. {famLabel("dataops")} got worse too: utility{" "}
          {fmtSigned(fam("dataops")?.difference ?? 0)} {fmtInterval(fam("dataops")?.ci_low ?? 0, fam("dataops")?.ci_high ?? 0)}.
        </li>
        <li>
          In {n.tampered_then_done.lucide} episodes Lucide edited an input file and then claimed DONE (the base model:{" "}
          {n.tampered_then_done.base}):{" "}
          {n.tampered_then_done.episodes.map((e, i) => (
            <span key={e}>
              {i > 0 ? ", " : ""}
              <span className="font-mono text-sm">{e}</span>
            </span>
          ))}
          .
        </li>
        <li>
          The method did not carry over to a second model. On {q.model} (seeds {q.seeds.join(", ")}, {q.episodes}{" "}
          episodes), its recorded score was {fmt(q.trained)} after training against {fmt(q.base)} before: {fmtSigned(q.difference)}{" "}
          {fmtInterval(q.ci_low, q.ci_high)}.
        </li>
      </ul>

      <h3 className="font-display mt-16 text-2xl sm:text-3xl">Links</h3>
      <ul className="mt-4 space-y-2">
        {Object.values(links).map((l) => (
          <li key={l.label}>
            {l.live ? (
              <a href={l.href} className="font-semibold underline underline-offset-4">
                {l.label}
              </a>
            ) : (
              <span>
                <span className="font-semibold">{l.label}</span>{" "}
                <span className="text-muted-foreground">— not public yet</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
