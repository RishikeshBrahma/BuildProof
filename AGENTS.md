# Codex project instructions

## Source of truth

Read `README.md` and the relevant files under `docs/` before implementing. The current artifact is a scaffold and design checkpoint; preserve the feature scope and decisions recorded there.

## Product boundaries

- BuildProof helps student AI teams make one constrained technical approach decision at a time.
- Keep the first vertical focused on student AI prototypes and constraints: goal, data, hardware, budget, and deadline.
- Require Supabase email/password authentication before exposing the workbench, including demo briefs and browser-local saves. Keep explicit cloud findings scoped to the signed-in user through RLS; do not add team workspaces, public profiles, or broad document crawling.
- Do not make unsupported research claims. Show source identity, date/type when available, disagreement, and missing evidence.
- Do not treat Wikipedia as decisive evidence.

## Produck

- The installed local Produck plugin is for Codex workflow discovery/capture/checks.
- The hosted Produck API Router is a separate runtime service for the product backend.
- Use the plugin's `$find-workflow` when a relevant reusable workflow could help. Inspect and adapt any result. If search is unavailable, report the issue and proceed with the documented plan.
- Use the plugin's save/check flow only for real completed work. Never claim a workflow was saved or verified unless Produck confirms it.
- Do not invent route IDs, service fields, provider permissions, or successful calls. Do not connect the runtime router until `docs/route-validation.md` has been completed.
- Keep `PRODUCK_API_KEY` and model credentials server-side. Never put secrets in React, `VITE_*` variables, screenshots, prompts, or Git.

## Implementation order

Follow `docs/sdlc-plan.md` in order. The UI can use clearly labeled local demo fixtures before backend work. Keep a typed API boundary so fixtures can later be replaced by FastAPI responses without redesigning components.

## Quality and scope

- Preserve existing files and inspect the repo before changing its stack.
- Keep the interface responsive, keyboard accessible, and lightweight.
- Prefer installed dependencies. Do not add a package or service without a concrete need.
- Keep auth and database access limited to the documented Supabase cloud-history feature; do not add other auth or data stores as a convenience.
- Do not add or run tests unless the user asks for testing/verification. Follow the planned QA gate when explicitly authorized.
