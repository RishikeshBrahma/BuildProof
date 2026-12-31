# Produck route validation checklist

## Purpose

The available Produck documentation does not establish this project's hosted research-router endpoint or its route discovery and execution contract. Verify those before backend integration.

## Candidate provider jobs

| Candidate | Intended role | What must be confirmed |
|---|---|---|
| Exa | Current web discovery and relevant source results | Query parameters, date/domain filters if available, whether results include passages or only snippets/URLs, auth and limits |
| OpenAlex | Scholarly-work discovery | Search/filter fields, abstract availability, result metadata, auth and limits |
| Wikipedia | Definitions and background | Search/summary route inputs, returned content/URL, auth and limits |

These are candidates, not guaranteed endpoints. Do not invent route IDs or field names.

## For every route, record

- Produck service/provider and route ID.
- HTTP method/path from the returned route schema.
- Required path/query/body parameters and types.
- Provider-specific credential requirement.
- Response fields useful for evidence, including title, URL, dates, abstract/snippet/content.
- Known quirks/required defaults.
- Rate/size/timeout limits if documented.
- Whether a minimal read call succeeds and what its actual response contains.

## Route discovery workflow

1. Use the hosted Produck API Router's read-only `search` to locate candidate routes by capability and provider.
2. Read the complete schema/quirks for each candidate.
3. Compare the route output with the `Source`/`Passage` fields in `system-design.md`.
4. Only after inspection, make the smallest permitted provider call using public, non-sensitive input.
5. Record failures as provider limitations. Do not work around bot controls or access restrictions.
6. Decide which sources are required for MVP and which remain optional.

## Gate

Proceed to live agent implementation only when the required route schemas, credentials, and evidence content are known. Keep the UI usable in demo-fixture mode until then.

## Phase 3 preflight record — 2026-12-31

### Hosted Produck router

- The project configuration names `PRODUCK_MCP_URL` and `PRODUCK_API_KEY` in `backend/.env.example`. `AGENTS.md` and `docs/system-design.md` also name `PRODUCK_API_KEY` as a server-side credential.
- The Codex Produck tools available during this preflight expose workflow discovery and connected-app tool discovery. They do not expose the hosted API Router's route search or route-description operations.
- A search of published Produck documentation did not find documentation for the router service or its route discovery schema.
- No router request was made. Provider route IDs, HTTP methods, schemas, authentication behavior, limits, response fields, and Exa/OpenAlex/Wikipedia coverage remain unverified. The key name in the repository configuration does not establish the hosted router's current authentication contract.

### Gemini provider

- Google's [Gemini API getting started guide](https://ai.google.dev/gemini-api/docs/get-started) documents `GEMINI_API_KEY` as the environment variable used by its API clients.
- Google documents free and paid API tiers and states that billing setup is required to upgrade to paid usage. The local preflight can confirm whether a variable name exists, but cannot establish the key's project eligibility, current tier, remaining quota, or billing status.
- No connectivity request was made because the billing tier and project eligibility for the configured key were not established.

### Remaining verification

Use the hosted API Router's own read-only route-search and route-description operations in an authenticated environment to record the actual candidate provider routes, complete schemas, credential requirements, response content, limits, and a clear billing basis before any execution call. Confirm the Gemini project's tier and intended model before a connectivity request.

## Phase 4 verification

- The local Produck plugin workflow search returned no saved FastAPI/RAG/MCP workflow. Its network service discovery returned no searchable service for this task.
- The Produck tools available in the Codex session support workflow discovery and connected-app tool discovery. They do not expose hosted research-router route search, route description, or route execution.
- The official [Produck MCP overview](https://produck.dev/glossary/mcp-server) describes the generic MCP `tools/list` and `tools/call` protocol, not BuildProof's hosted research router. The official [Produck Inference quickstart](https://www.produckai.com/docs/quickstart/) documents a separate OpenAI-compatible chat API and `PRODUCK_API_KEY`; it does not establish a research-router endpoint or source-route contract.
- No hosted router call was made. The endpoint/transport, auth, search/describe/execute tool names and full schemas, provider coverage, limits, and billing basis remain unverified.
