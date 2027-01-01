# BuildProof frontend

React, TypeScript, and Vite. The workbench uses plain CSS and the existing animation libraries, with hash navigation for the account page.

## Run locally

Use a Node version supported by the installed Vite release (the initial setup uses Node 24).

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. `npm run build` runs TypeScript compilation checks and creates the static app in `dist/`; `npm run preview` serves that build locally. The project-local npm cache is ignored by Git.

For live research, start FastAPI using the [backend instructions](../backend/README.md). Set `VITE_API_BASE_URL=http://127.0.0.1:8000` in `frontend/.env.local` and restart Vite after changes. FastAPI allows the local Vite origins on ports 5173 and 5174. Use `npm run dev -- --port 5174` to keep this origin if port 5173 is in use.

## Current scope

Enter one decision question and any known constraints. **Run live research** submits the question to FastAPI and displays the returned brief, evidence, and trace. Blank optional fields stay unspecified. The question limit is 600 characters and each context field accepts up to 240. The draft lives in React state and disappears on reload.

**Load demo brief** opens a separate prewritten example about PDF search or campus request routing. The PDF question comes from [the product brief](../docs/product-brief.md). Each example includes a comparison, hypothetical evidence, uncertainty, a proposed experiment and a local trace. Switching back to the form preserves your inputs. No question is sent to a service or used to generate a recommendation.

**Save brief** stores a snapshot of the selected demo and its save time under `buildproof.savedBriefs.v1` in this origin’s browser storage. The saved list supports opening a copy and confirming deletion. Invalid entries are skipped, and storage errors leave the demo usable. The form draft is never included in a saved example. Sign in is required before opening the workbench or using this local demo flow.

## Supabase account storage

Supabase email/password sign-in is required to open BuildProof. **My Findings** uses the same account for explicit cloud saves. To configure the account gate:

1. Create or choose a Supabase project. In the project settings, copy its Project URL and a publishable API key.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to `frontend/.env.local`. Use the publishable key only; never use a service-role or secret key in the frontend. The root `.gitignore` ignores this local file.
3. Open the Supabase SQL Editor and run [`../supabase/setup_research_runs.sql`](../supabase/setup_research_runs.sql) once. It creates the `research_runs` table, grants only the operations the UI needs, and enables owner-scoped row-level security. This repository does not apply the SQL to a hosted project.
4. In Supabase Auth URL Configuration, allow the exact frontend URL used for email confirmation, such as `http://127.0.0.1:5174/`. Restart Vite and open the app at **Sign in**. If your project requires email confirmation, follow the confirmation link before signing in. Missing or invalid project configuration keeps the app at a setup message instead of opening the workbench.

Saving to My Findings is explicit and available for completed live API responses. Each saved row contains the submitted question and constraints plus the displayed response, evidence, and trace. The browser Supabase client uses the publishable key and the signed-in user's session. RLS restricts reads and writes to rows owned by that user. If the table is unavailable, sign-in can still work while My Findings reports a storage error. Demo briefs and browser-local demo saves remain separate from cloud history but require a signed-in session to access the workbench.

The Supabase CLI was not available in this checkout, so the SQL file is a manual setup script rather than a CLI-generated migration.

The proposed research API is described in [the system design](../docs/system-design.md). Real evidence and provider traces still require a validated backend connection.

## Structure and design

- `src/app/App.tsx` composes the shell and workbench.
- `src/components/layout/AppShell.tsx` owns navigation, branding, and the workspace header.
- `src/components/ui/` provides small shared icons, badges, and panels.
- `src/features/workbench/` contains the form, preview stages, illustrative briefs, and saved list. Shared data shapes live in `types.ts`, examples in `fixtures.ts`, and storage access in `storage.ts`.
- `src/styles/tokens.css` defines the SVG palette, typography, spacing, radii, and focus token.
- `src/styles/global.css`, `shell.css`, `workbench.css`, and `decision.css` provide shared, layout, and interaction styles.

Visual direction comes from the existing `../design/reference/BuildProof — Research Decision Workbench.svg` and `../docs/design-reference.md`. The SVG is a token/component reference, not an editable Figma file or a complete dashboard layout. It is not bundled as a large page image. All icons and decorative details are small inline vectors or CSS; fonts use the system stack without network requests.

The layout uses a desktop sidebar, a wrapped navigation area at 900px, and stacked content at 680px. Native links, a skip link, focusable anchor destinations, visible keyboard focus, semantic headings and landmarks, labeled color states, and reduced-motion and forced-color styles are included.
