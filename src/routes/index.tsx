import { createFileRoute } from "@tanstack/react-router";
import { Finding } from "@/components/lucide/Finding";
import { Hook } from "@/components/lucide/Hook";
import { Hybrid } from "@/components/lucide/Hybrid";
import { Footer, Limits, Links, Results } from "@/components/lucide/Numbers";
import { Replay } from "@/components/lucide/Replay";
import { RiskSlider } from "@/components/lucide/RiskSlider";

const TITLE = "Lucide: a local coding agent that knows when it is done";
const DESCRIPTION =
  "gpt-oss-20b post-trained to end each coding task on a report you can act on: DONE, or HANDOFF, with a confidence. Real episodes replayed turn by turn, and every number with its interval.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: Index,
});

const NAV = [
  ["#replay", "Replay"],
  ["#risk", "Risk"],
  ["#finding", "Finding"],
  ["#hybrid", "Hybrid"],
  ["#numbers", "Numbers"],
  ["#limits", "Limits"],
] as const;

function Index() {
  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground">
      <a
        href="#replay"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:bg-foreground focus:px-3 focus:py-2 focus:text-background"
      >
        Skip to the replay
      </a>
      <main className="mx-auto max-w-[78rem] px-5 sm:px-8">
        <nav
          aria-label="Sections"
          className="flex flex-wrap justify-end gap-x-5 gap-y-1 pt-6 text-sm"
        >
          {NAV.map(([href, label]) => (
            <a key={href} href={href} className="font-semibold underline-offset-4 hover:underline">
              {label}
            </a>
          ))}
        </nav>
        <Hook />
        <Replay />
        <RiskSlider />
        <Finding />
        <Hybrid />
        <Results />
        <Limits />
        <Links />
      </main>
      <Footer />
    </div>
  );
}
