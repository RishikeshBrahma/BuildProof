# SDLC execution plan

This project moves through discovery, design, implementation, verification, and release in explicit phases. Keep each phase small and close its exit gate before adding the next layer.

## Phase 0 — product and feasibility (current planning baseline)

**Deliverables:** product brief, target problem, non-goals, route-validation checklist.  
**Gate:** agree that the first vertical is technical approach decisions for student AI prototypes and that exact runtime routes remain unverified.

## Phase 1 — UX/design handoff

**Deliverables:** Figma frames for intake, progress, result, and failure/limited-evidence states; design tokens; interaction notes. Preserve the attached SVG as visual reference.  
**Gate:** every main user task has a frame/state and the dashboard has readable evidence/uncertainty behavior.

## Phase 2 — repository foundation (scaffold created)

**Deliverables:** folder layout, README, AGENTS instructions, `.gitignore`, `.env.example`, design reference, architecture/backlog/phase docs.  
**Gate:** a fresh Codex session can identify project purpose, phase boundaries, and where code belongs.

## Phase 3 — frontend MVP

**Deliverables:** React/Vite shell, intake form, progress state, decision brief cards, source drawer, local save/delete, responsive layout. Use clearly labeled demo fixtures.  
**Gate:** the UI works without backend credentials and does not imply fixture data is live research.

## Phase 4 — Produck route validation

**Deliverables:** verified route inventory for candidate Exa/OpenAlex/Wikipedia capabilities, schemas, auth needs, response content, and limits.  
**Gate:** at least the route set needed for the first research flow is confirmed. If a provider route cannot provide usable content, adjust source strategy before implementation.

## Phase 5 — backend and agent

**Deliverables:** FastAPI contract, one bounded agent flow, hosted MCP client, route discovery/execution adapter, normalized evidence records, typed brief output, secrets configuration.  
**Gate:** the agent can return either a sourced brief or a truthful partial/blocked response; no hardcoded undocumented route IDs.

## Phase 6 — RAG and evidence quality

**Deliverables:** per-claim retrieval, counterevidence retrieval, source provenance, citation-reference check, uncertainty output, bounded retry/partial-result behavior.  
**Gate:** central claims connect to retrieved evidence IDs; unsupported claims are removed or marked uncertain.

## Phase 7 — integration and product polish

**Deliverables:** backend/UI integration, loading and failure states, accessible source links, mobile behavior, clear local-save controls, event trace visibility.  
**Gate:** user can complete the full decision flow and understand why the agent recommended the option.

## Phase 8 — deployment and submission

**Deliverables:** Vercel frontend deployment, backend deployment configuration, public repository, demo walkthrough, short write-up, Produck workflow capture/check evidence.  
**Gate:** public demo is understandable without explaining hidden setup; all credentials remain server-side; trace and demo statements match actual behavior.

## Scope controls

- Keep account storage limited to explicit user-owned research history. Team workspaces and collaborative history remain deferred.
- Keep source count and tool calls bounded.
- Do not add provider integrations just to increase the number of APIs.
- Do not move to live provider calls before route validation.
