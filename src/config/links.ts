/** Every external address the page shows. Set `live: true` once a link is public. */
export const links = {
  model: { label: "Lucide model weights", href: "", live: false },
  evaluation: { label: "Evaluation data", href: "", live: false },
  writeup: { label: "Writeup", href: "", live: false },
  code: { label: "Code", href: "", live: false },
} as const satisfies Record<string, { label: string; href: string; live: boolean }>;
