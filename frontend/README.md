# BuildProof local demo

React + TypeScript + Vite, with plain CSS and no UI, animation, or routing library.

## Run locally

Use a Node version supported by the installed Vite release (the initial setup uses Node 24).

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. `npm run build` runs TypeScript compilation checks and creates the static app in `dist/`; `npm run preview` serves that build locally. The project-local npm cache is ignored by Git.

## Current scope

Enter one decision question and any known constraints. **Preview decision** checks the question and shows a short, skippable walkthrough before displaying the intake summary. Blank optional fields stay unspecified. The question limit is 600 characters and each context field accepts up to 240. The draft lives in React state and disappears on reload.

**Load demo brief** opens a separate prewritten example about PDF search or campus request routing. The PDF question comes from [the product brief](../docs/product-brief.md). Each example includes a comparison, hypothetical evidence, uncertainty, a proposed experiment and a local trace. Switching back to the form preserves your inputs. No question is sent to a service or used to generate a recommendation.

**Save brief** stores a snapshot of the selected demo and its save time under `buildproof.savedBriefs.v1` in this origin’s browser storage. The saved list supports opening a copy and confirming deletion. Invalid entries are skipped, and storage errors leave the demo usable. The form draft is never included in a saved example.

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
