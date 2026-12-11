import { createFileRoute } from "@tanstack/react-router";
import { Hook } from "@/components/lucide/Hook";
import { Replay } from "@/components/lucide/Replay";
import { RiskSlider } from "@/components/lucide/RiskSlider";
import { Finding } from "@/components/lucide/Finding";
import { Hybrid } from "@/components/lucide/Hybrid";
import { Numbers } from "@/components/lucide/Numbers";

const TITLE = "Lucide — the last message";
const DESCRIPTION =
  "A small local coding agent post-trained to end each task with a report you can act on: DONE or HANDOFF, with a confidence. Real episodes, measured numbers.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground">
      <main className="mx-auto max-w-[78rem] px-5 pb-24 sm:px-8">
        <Hook />
        <Replay />
        <RiskSlider />
        <Finding />
        <Hybrid />
        <Numbers />
      </main>
      <footer className="border-t border-foreground">
        <div className="mx-auto max-w-[78rem] space-y-1 px-5 py-8 text-sm sm:px-8">
          <p className="font-semibold">Team lead: @timothim</p>
          <p>Built for the White Circle Halo Competition</p>
          <p className="text-muted-foreground">Platforms used: Lovable, Modal, Nebius Token Factory, White Circle, Hugging Face</p>
        </div>
      </footer>
    </div>
  );
}
