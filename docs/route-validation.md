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

This gate applies to the hosted Produck router. Direct Exa/OpenAlex API use is documented separately below and does not verify the router. Keep the UI usable in demo-fixture mode when provider credentials are missing or live calls fail.

## Phase 3 preflight record — 2026-12-31

### Hosted Produck router

- The project configuration names `PRODUCK_MCP_URL` and `PRODUCK_API_KEY` in `backend/.env.example`. `AGENTS.md` and `docs/system-design.md` also name `PRODUCK_API_KEY` as a server-side credential.
- The Codex Produck tools available during this preflight expose workflow discovery and connected-app tool discovery. They do not expose the hosted API Router's route search or route-description operations.
- A search of published Produck documentation did not find documentation for the router service or its route discovery schema.
- No router request was made. Provider route IDs, HTTP methods, schemas, authentication behavior, limits, response fields, and Exa/OpenAlex/Wikipedia coverage remain unverified. The key name in the repository configuration does not establish the hosted router's current authentication contract.

### Gemini provider (historical preflight; superseded by FreeModel)

- Google's [Gemini API getting started guide](https://ai.google.dev/gemini-api/docs/get-started) documents `GEMINI_API_KEY` as the environment variable used by its API clients.
- Google documents free and paid API tiers and states that billing setup is required to upgrade to paid usage. The local preflight can confirm whether a variable name exists, but cannot establish the key's project eligibility, current tier, remaining quota, or billing status.
- No connectivity request was made because the billing tier and project eligibility for the configured key were not established.

### Remaining verification

Use the hosted API Router's own read-only route-search and route-description operations in an authenticated environment to record the actual candidate provider routes, complete schemas, credential requirements, response content, limits, and a clear billing basis before any execution call. Gemini is no longer the synthesis provider; existing local credentials are left untouched.

## Phase 4 verification

- The local Produck plugin workflow search returned no saved FastAPI/RAG/MCP workflow. Its network service discovery returned no searchable service for this task.
- The Produck tools available in the Codex session support workflow discovery and connected-app tool discovery. They do not expose hosted research-router route search, route description, or route execution.
- The official [Produck MCP overview](https://produck.dev/glossary/mcp-server) describes the generic MCP `tools/list` and `tools/call` protocol, not BuildProof's hosted research router. The official [Produck Inference quickstart](https://www.produckai.com/docs/quickstart/) documents a separate OpenAI-compatible chat API and `PRODUCK_API_KEY`; it does not establish a research-router endpoint or source-route contract.
- No hosted router call was made. The endpoint/transport, auth, search/describe/execute tool names and full schemas, provider coverage, limits, and billing basis remain unverified.

## FreeModel synthesis migration — 2026-12-31

- Produck personal workflow search returned no match for OpenAI-compatible synthesis and RAG budgeting; network service discovery returned no services. No reusable workflow or eligible variant was available, so no `produck check` was run. This does not establish any hosted router capability.
- The official [model page](https://freemodel.in/models/glm-5-3-flash) explicitly lists `glm-5.3-flash` on the free plan. It is BuildProof's configurable default via `FREEMODEL_MODEL`; the credential setting is `FREEMODEL_IN_API_KEY`. The adapter uses the official [OpenAI Python SDK](https://github.com/openai/openai-python) with an explicit base URL of `https://freemodel.in/v1` and zero retries.
- The [free-plan guide](https://freemodel.in/docs/free-plan) lists 1,000,000 plan tokens per 30-day cycle, one-time Telegram verification, dashboard claims for subsequent cycles, and a 1× input/output multiplier for this model. It lists account-wide limits of 30 requests/minute, 400K tokens/minute, and three concurrent requests. These are published terms, not verification of this account's status or remaining allowance. No inference or authenticated model-list request was made.
- The [Chat Completions reference](https://freemodel.in/docs/chat-completions) documents `/v1/chat/completions`, `max_tokens`, `temperature`, system/user messages, and response `usage.prompt_tokens`/`usage.completion_tokens`. BuildProof makes at most one call, requests 2,048 output tokens, and rejects incomplete or malformed output without retrying. [Error documentation](https://freemodel.in/docs/errors) identifies 402 as quota exhaustion, 429 as throttling, and 401/403 as credential/access failures; raw errors are never returned.
- The [JSON guide](https://freemodel.in/docs/json-mode) says the gateway retries without `response_format` when an upstream model rejects it. BuildProof omits that option and validates prompted JSON locally to avoid that documented fallback. Gateway-internal behavior is outside the application's control; zero SDK/application retries does not certify upstream request counts.
- Documentation discrepancy: the Chat Completions page says values below 2,048 are raised, while the [reasoning guide](https://freemodel.in/docs/reasoning) says Chat Completions preserves small values. The chosen 2,048 cap avoids relying on either behavior. Completion usage can include reasoning; no reasoning text is consumed, logged, or returned.
- Documentation discrepancy: the [home-page FAQ](https://freemodel.in/) says embeddings are not offered, while the [catalogue](https://freemodel.in/models) now lists paid embedding models. BuildProof does not use any hosted embedding endpoint regardless of availability: BM25 and optional cached sentence-transformer ranking remain local.
- Message text is capped at 16,000 UTF-8 bytes, with at most six unique 1,000-character passages. Counts in successful synthesis traces come only from model-reported usage; missing values stay explicitly unknown. Failed synthesis retains the existing error response contract without a successful trace.
- Remaining before live research: verify the hosted Produck endpoint/transport, authentication, actual search/describe/execute tool names and complete schemas, Exa/OpenAlex/Wikipedia coverage, limits, and billing basis. FreeModel does not supply or replace any of these. `POST /api/v1/research` retains its structured `provider_not_configured` state.

## Hosted router recheck — 2026-12-31

- Git confirmed the repository-root `.env` is ignored. `PRODUCK_API_KEY` is present there and is loaded by the backend settings. Its value was not displayed. Presence and local loading do not verify that the credential is valid for a hosted router.
- The installed Produck plugin reports that the Produck dashboard account is linked and the plugin MCP server is available. This is the workflow/connected-app plugin connection, not the BuildProof runtime research router.
- Personal workflow search found no router-discovery workflow. Network service discovery returned no services. The plugin's app-tool search for router discovery and balance surfaced only unrelated TikHub metadata/cost tools; no Produck research-router connection, search, describe, or execute tool was available. There is no workflow variant ID, so `produck check` was not run.
- The official [Produck MCP overview](https://produck.dev/glossary/mcp-server) explains generic MCP discovery (`tools/list`), invocation (`tools/call`), and transports, but does not name a BuildProof research-router endpoint or authentication scheme.
- The official [Produck Inference quickstart](https://produckai.com/docs/quickstart/) names `https://api.produckai.com/v1` and Bearer `PRODUCK_API_KEY` for a separate OpenAI-compatible inference API. It does not document an MCP research router or provider search routes. This endpoint was not used.
- The published [Produck inference pricing page](https://produckai.com/pricing/) lists model token rates and directs account holders to the authenticated console for current balance and limits. No router-specific credit schedule or authenticated balance was available through the installed plugin. Therefore the cost of a research-route call is not clear.
- No hosted router connection or provider call was made. No route-call credits were consumed. The configured key's authentication, router endpoint/transport, actual tool names and full schemas, Exa/OpenAlex/Wikipedia coverage, route limits, and router credit cost remain unverified. The legacy `https://agentic.tryproduck.com/mcp` value in `backend/.env.example` remains an unverified scaffold placeholder.
- Keep `POST /api/v1/research` on the structured `provider_not_configured` response until those router details and pricing are verified.

## Phase 5 direct provider integration — 2026-12-31

- The local Produck personal-workflow search returned no saved provider-integration workflow. App-tool discovery failed with `ECONNREFUSED` at `127.0.0.1:7457`; no `TAVILY_SEARCH` or `TAVILY_EXTRACT` tool was available. Official provider documentation was used instead.
- Exa's official [Search API reference](https://exa.ai/docs/reference/search) documents `POST https://api.exa.ai/search`, Bearer or `x-api-key` header authentication, `type: "lite"`, `numResults`, and `contents.highlights`. The integration uses one request per run, at most three results, highlights, a finite timeout, and no retries. Lite is cache-only; unavailable cached content can omit results.
- OpenAlex's official [authentication guide](https://help.openalex.org/api/authentication/) documents the `Authorization: Bearer` header. The official [Works attributes](https://help.openalex.org/data/works/attributes/) page documents `abstract_inverted_index`, which the adapter reconstructs into an abstract. The official [Works search guide](https://help.openalex.org/api/searching/) documents `search` and works-list paging. The integration requests at most three records and preserves title, publication year, DOI, landing URL, and available abstract text. Abstracts and metadata are labeled partial evidence, not full text.
- Credentials are server-side `EXA_API_KEY` and `OPENALEX_API_KEY` settings loaded from the root `.env`; neither is sent in a URL. The hosted router key remains separate and is not used by the application.
- Each configured research provider is called at most once per run. Missing keys, timeouts, HTTP failures, malformed responses, empty results, and partial-provider runs are returned through sanitized errors or the existing limited-evidence response. FreeModel remains the only synthesis provider and keeps its existing one-call, no-retry behavior.
- This direct integration does not verify the hosted Produck API Router. Its endpoint/transport, authentication, route schemas, provider coverage, limits, and billing basis remain unresolved.
