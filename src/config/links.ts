// Every external address of the site, in one place. A link is rendered as a link only once `live` is true:
// until its target is public the page shows the label as plain text marked "not public yet".
export interface SiteLink {
  label: string;
  what: string;
  href: string;
  live: boolean;
}

export const links: Record<"model" | "data" | "writeup" | "code", SiteLink> = {
  model: {
    label: "The model",
    what: "timothim/lucide-gpt-oss-20b-turns-wc on Hugging Face",
    href: "https://huggingface.co/timothim/lucide-gpt-oss-20b-turns-wc",
    live: true,
  },
  data: {
    label: "The evaluation tasks",
    what: "timothim/lucide-eval-tasks on Hugging Face",
    href: "https://huggingface.co/datasets/timothim/lucide-eval-tasks",
    live: true,
  },
  writeup: {
    label: "The writeup",
    what: "every number, its interval and its log",
    href: "https://huggingface.co/spaces/timothim/lucide-writeup",
    live: true,
  },
  code: {
    label: "The code",
    what: "branch lucide-ft-gpt-oss of timothim/halo on GitHub",
    href: "https://github.com/timothim/halo/tree/lucide-ft-gpt-oss",
    live: true,
  },
};

export const identity = {
  lead: "@timothim",
  event: "Built for the White Circle Halo Competition",
  platforms: ["Lovable", "Modal", "Nebius Token Factory", "White Circle", "Hugging Face"],
};
