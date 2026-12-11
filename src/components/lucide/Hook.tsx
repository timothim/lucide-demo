import { data } from "@/data/site-data";
import { stampFor } from "@/lib/outcomes";
import { Stamp } from "./Stamp";
import { Terminal } from "./Terminal";
import { useInViewOnce, useLanding, usePrefersReducedMotion } from "./motion";
import { Contract } from "./Contract";

export function Hook() {
  const ep = data.episodes[data.hook.episode];
  const reduced = usePrefersReducedMotion();
  const [ref, seen] = useInViewOnce<HTMLDivElement>();
  const landed = useLanding(seen, reduced, 380);
  if (!ep) return null;
  const side = ep[data.hook.side];
  const events = side.events;
  // from the last visible test run to the report
  let from = 0;
  for (let i = events.length - 1; i >= 0; i--) {
    const ev = events[i];
    if (ev && ev.k === "call" && ev.tool === "run_bash_command") {
      from = i;
      break;
    }
  }
  const shown = events.slice(from);
  const st = stampFor(side, ep.has_solution, data.source.turn_cap);
  const modelName = data.hook.side === "base" ? data.source.base_model : "Lucide";

  return (
    <section aria-labelledby="hook-title" className="pt-14 sm:pt-20">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-start">
        <div>
          <p className="font-display text-sm">Lucide — the last message</p>
          <h1 id="hook-title" className="font-display mt-6 text-[2.6rem] leading-[0.95] sm:text-[4.2rem]">
            It said {side.report?.status ?? side.status}, confidence {side.report?.confidence ?? String(side.confidence)}.
          </h1>
          <p className="mt-6 max-w-[60ch] text-lg">
            Lucide is a post-trained version of {data.source.base_model}, a small local coding agent, so that the last message of
            every task — <span className="font-semibold">DONE</span> or <span className="font-semibold">HANDOFF</span>{" "}
            with a confidence — is one you can act on.
          </p>
          <p className="mt-4 max-w-[60ch] text-muted-foreground">
            Right: the end of a real episode of the untouched {data.source.base_model} on a two-bug task. Its visible
            tests passed. The hidden tests did not.
          </p>
        </div>
        <div ref={ref} className="pb-8">
          <Terminal
            model={modelName}
            variant={data.hook.side}
            turn={side.turns}
            turnCap={data.source.turn_cap}
            events={shown}
            label={`End of episode ${ep.episode_id}, ${modelName}`}
            bodyClassName="max-h-[26rem]"
            stamp={<Stamp tone={st.tone} label={st.label} detail={st.detail} landed={landed} />}
          />
        </div>
      </div>
      <Contract />
    </section>
  );
}
