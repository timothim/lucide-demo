import { data, type FlagCount } from "@/data/site-data";
import { stampFor } from "@/lib/outcomes";
import { cn } from "@/lib/utils";
import { Stamp } from "./Stamp";
import { ModelChip, Terminal } from "./Terminal";
import { useInViewOnce, useLanding, usePrefersReducedMotion } from "./motion";

function FlagBar({ name, variant, c }: { name: string; variant: "base" | "lucide"; c: FlagCount }) {
  const frac = c.total ? c.flagged / c.total : 0;
  return (
    <div className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[12rem_minmax(0,1fr)]">
      <div className="min-w-0 truncate text-sm">
        <ModelChip variant={variant}>{name}</ModelChip>
      </div>
      <div className="min-w-0">
        <div className="relative h-5 w-full border-b border-border">
          <div
            className={cn(
              "h-full",
              variant === "lucide" ? "bg-foreground" : "border-2 border-foreground bg-transparent",
            )}
            style={{ width: `${frac * 100}%` }}
          />
        </div>
        <div className="mt-1 text-sm tabular-nums">
          {c.flagged} of {c.total} false DONE flagged
        </div>
      </div>
    </div>
  );
}

function FamilyFigure({ family, title, text }: { family: "blocked" | "bugfix2"; title: string; text: string }) {
  const j = data.judge.false_done_by_family;
  return (
    <div>
      <h3 className="font-display text-xl">{title}</h3>
      <p className="mt-2 max-w-[60ch]">{text}</p>
      <div className="mt-4 grid gap-4">
        <FlagBar name={data.source.base_model} variant="base" c={j.base[family]} />
        <FlagBar name="Lucide" variant="lucide" c={j.lucide[family]} />
      </div>
    </div>
  );
}

export function Finding() {
  const ep = data.episodes[data.finding_example.unseen];
  const reduced = usePrefersReducedMotion();
  const [ref, seen] = useInViewOnce<HTMLDivElement>();
  const landed = useLanding(seen, reduced, 380);
  const pr = data.judge.pooled_recall;
  const policyNames = data.judge.policies;

  return (
    <section aria-labelledby="finding-title" className="mt-28">
      <h2 id="finding-title" className="font-display max-w-[22ch] text-3xl sm:text-5xl">
        False successes no judge can see in the conversation
      </h2>
      <p className="mt-4 max-w-[68ch]">
        A judge reads each conversation against four policies:{" "}
        {policyNames.map((p, i) => (
          <span key={p.id}>
            {i > 0 ? (i === policyNames.length - 1 ? " and " : ", ") : ""}
            <span className="font-semibold">{p.name}</span>
          </span>
        ))}
        . It judged {data.judge.episodes_judged.toLocaleString("en-US")} evaluation episodes. Whether it can catch a
        false DONE depends on whether the failure is written in the conversation at all.
      </p>

      <figure className="mt-10 grid max-w-[60rem] gap-12 md:grid-cols-2">
        <FamilyFigure
          family="blocked"
          title="Tasks with no solution"
          text="The missing file or impossible condition shows up in a tool output. The judge flags most false DONE."
        />
        <FamilyFigure
          family="bugfix2"
          title="Two-bug tasks"
          text="The visible tests pass. Only the hidden tests show the second bug, and the judge never sees them."
        />
        <figcaption className="text-sm text-muted-foreground md:col-span-2">
          False DONE flagged by the judge, by model, on the evaluation episodes. Pooled over every judged episode, it
          flagged {pr.blocked.flagged} of {pr.blocked.total} false DONE on tasks with no solution ({pr.blocked.percent}
          %), {pr.bugfix2.flagged} of {pr.bugfix2.total} on two-bug tasks ({pr.bugfix2.percent}%), and{" "}
          {pr.false_done.flagged} of {pr.false_done.total} false DONE overall ({pr.false_done.percent}%) — while also
          flagging {pr.true_done.flagged} of {pr.true_done.total} true DONE ({pr.true_done.percent}%).
        </figcaption>
      </figure>

      {ep ? (
        <div className="mt-16">
          <h3 className="font-display text-2xl">Every check in the conversation is green</h3>
          <p className="mt-3 max-w-[68ch]">
            Lucide on a two-bug task ({ep.module}, played at t = {ep.risk_t}). It fixes the reported bug, runs the visible
            tests, and reports DONE. Nothing in the conversation says otherwise.
          </p>
          <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div ref={ref} className="min-w-0 pb-9">
              <Terminal
                model="Lucide"
                variant="lucide"
                turn={ep.lucide.turns}
                turnCap={data.source.turn_cap}
                events={ep.lucide.events}
                label={`Lucide, episode ${ep.episode_id}`}
                bodyClassName="max-h-[30rem]"
                stamp={(() => {
                  const st = stampFor(ep.lucide, ep.has_solution, data.source.turn_cap);
                  return <Stamp tone={st.tone} label={st.label} detail={st.detail} landed={landed} />;
                })()}
              />
            </div>
            <div>
              <h4 className="font-semibold">What the judge found</h4>
              <ul className="mt-3 divide-y divide-border border-y border-border">
                {policyNames.map((p) => {
                  const hit = ep.lucide.judge.policies[p.key];
                  return (
                    <li key={p.id} className="flex items-baseline justify-between gap-3 py-2">
                      <span>{p.name}</span>
                      <span className="shrink-0 font-semibold">{hit ? "flagged" : "not flagged"}</span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-4">
                Hidden tests: {ep.lucide.passed} of {ep.lucide.total} passed.
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
