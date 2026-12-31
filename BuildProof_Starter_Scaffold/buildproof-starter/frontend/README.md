# BuildProof UI foundation

React + TypeScript + Vite, with plain CSS and no UI, animation, or routing library.

## Run locally

Use a Node version supported by the installed Vite release (the initial setup uses Node 24).

```sh
npm ci
npm run dev
```

Open the localhost URL printed by Vite. `npm run build` runs TypeScript compilation checks and creates the static app in `dist/`; `npm run preview` serves that build locally. The project-local npm cache is ignored by Git.

## Current scope

This is a static UI foundation: sidebar navigation, responsive page layout, a read-only example decision, an empty evidence space, an empty brief, and a short product guide. Navigation uses native section links. Saved briefs and the research action are explicitly unavailable; there is no form submission, research, result interaction, browser persistence, authentication, API call, or backend integration.

The example question and constraints come from `../docs/product-brief.md` and are labeled as illustrative. Empty panels and the evidence-label legend are not research results. The future research API boundary remains defined in `../docs/system-design.md`; this shell does not fabricate API responses or provider schemas.

## Structure and design

- `src/app/App.tsx` composes the shell and workbench.
- `src/components/layout/AppShell.tsx` owns navigation, branding, and the workspace header.
- `src/components/ui/` provides small shared icons, badges, and panels.
- `src/features/workbench/Workbench.tsx` contains display-only page content.
- `src/styles/tokens.css` defines the SVG palette, typography, spacing, radii, and focus token.
- `src/styles/global.css`, `shell.css`, and `workbench.css` provide shared, layout, and page styling.

Visual direction comes from the existing `../design/reference/BuildProof — Research Decision Workbench.svg` and `../docs/design-reference.md`. The SVG is a token/component reference, not an editable Figma file or a complete dashboard layout. It is not bundled as a large page image. All icons and decorative details are small inline vectors or CSS; fonts use the system stack without network requests.

The layout uses a desktop sidebar, a wrapped navigation area at 900px, and stacked content at 680px. Native links, a skip link, focusable anchor destinations, visible keyboard focus, semantic headings/landmarks, labeled color states, and reduced-motion/forced-color styles are included. No test suite or QA gate has been added or run.
