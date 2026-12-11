# Lucide Demo — project rules

- All measured values come from `src/data/lucide-site-data.json` (extracted from eval logs, kept byte for byte); never edit it or write a measured number as a literal in a component. Why: the page must show nothing invented.
- Types for that file live in `src/data/site-data.ts`; import `data` from there.
- Model-written text (episodes, reports, notes) renders as plain text only: no dangerouslySetInnerHTML, no markdown. Why: it is untrusted output.
- Clipping marks (`omitted`, `cut`) are always shown via `BlockLines`; never shorten text in code.
- `Terminal` and `Stamp` in `src/components/lucide/` are pure functions of their props; drivers (Replay, Hook, Finding, Hybrid) own timing. Why: other drivers can set their state.
- Pure logic (utility, slider recomputation, formatting, outcome labels) lives in `src/lib/` with vitest tests in `src/lib/*.test.ts`.
- No runtime network: fonts are self-hosted in `public/fonts` with @font-face in `src/styles.css`; external URLs only in `src/config/links.ts`, rendered as "not public yet" while `live: false`.
- Outcome colours (`outcome-*` tokens) are used only for outcomes and always beside a text label; models are told apart by form (Lucide solid, base outlined).
- Motion must honour prefers-reduced-motion via `usePrefersReducedMotion` (final states at once).

<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->
