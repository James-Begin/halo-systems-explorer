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

## Project rules

- Routing is TanStack Router file routes (one file per /opt-* page); react-router-dom is not installable on this stack.
- All content lives in typed modules under `src/data/` (types, tracks, benchmarks, codeFiles); components hold no numbers or copy of their own. Why: each track page must stay a data-only edit.
- Verbatim source and diffs are not kept in TS. `src/data/codeFiles.ts` lists "<branch>:<path>" keys; `python3 scripts/sync_code.py` writes one JSON per key under `public/code/` and the viewer fetches it on demand. Why: large source text in an imported module is loaded by the server on every request.
- Code rows are a fixed 20px tall (`code-row`), which scroll-to-line depends on; do not let code lines wrap.
- Benchmark numbers come only from compare.py result.json; an unreported value is left undefined and rendered as a dash.
