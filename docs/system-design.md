# BuildProof system design

**Status:** implementation baseline, version 0.2
**Current phase:** Phase 5 direct research-provider integration
**Implementation status:** React workbench and bounded FastAPI pipeline are implemented; direct Exa/OpenAlex calls and FreeModel synthesis are the active runtime path. Hosted Produck router access remains unverified and unused.

## 1. Design decisions

1. The product focuses on a single recurring decision class: choosing a feasible AI approach for a student prototype under stated constraints.
2. Use one bounded agent flow. Do not add a multi-agent swarm.
3. The backend calls the official Exa and OpenAlex APIs directly with server-side provider credentials. The hosted Produck MCP router remains a separate, unverified integration and is not used by the current runtime.
4. Exa and OpenAlex are the active research providers. Wikipedia remains an optional background source and is not called by the current pipeline.
5. RAG grounds each claim in source passages and metadata. Source results may be abstracts/snippets rather than full documents; label the material actually returned.
6. Supabase email/password Auth is required before the frontend mounts the workbench. After sign-in, demo saves remain in browser `localStorage`; a single RLS-protected `research_runs` table stores only live findings the signed-in user explicitly saves. Research runs remain ephemeral unless explicitly saved.
7. Build the UI as a Vite static app for Vercel. The research backend is a separate FastAPI service unless Vercel runtime and execution limits are explicitly validated later.
8. Use FreeModel only for one bounded synthesis request over retrieved evidence, through the official OpenAI Python SDK at `https://freemodel.in/v1`. `FREEMODEL_IN_API_KEY` stays server-side; `FREEMODEL_MODEL` defaults to the verified free-plan ID `glm-5.3-flash`.

## 2. Runtime architecture

```mermaid
flowchart TD
  subgraph Build[Build time]
    CODEX[Codex] --> LOCAL[Local Produck plugin]
  end
  subgraph App[BuildProof runtime]
    USER[Browser user] --> UI[React and TypeScript UI]
    UI --> API[FastAPI research API]
    API --> AGENT[Single bounded research agent]
    AGENT --> PROVIDERS[Direct Exa and OpenAlex APIs]
    AGENT --> EVIDENCE[Per-run evidence index]
    EVIDENCE --> AGENT
    AGENT --> SYNTHESIS[FreeModel: one bounded synthesis request]
    SYNTHESIS --> AGENT
    AGENT --> API
    API --> UI
  end
```

The local Produck plugin supports Codex workflow discovery/capture/checks. The backend currently uses the direct provider APIs; the hosted router remains a separate, unverified option and is not called by BuildProof.

## 3. Agent flow

1. **Validate intake:** require a decision question; accept unknown optional constraints.
2. **Frame the decision:** classify as compare/choose/explain and derive a small set of subquestions from goal, data, hardware, budget, and deadline.
3. **Plan sources:** create one concise search query from the decision. Treat returned abstracts and web highlights as partial evidence; the current pipeline does not call Wikipedia.
4. **Call providers:** make at most one Exa `lite` request and one OpenAlex works request per run, with small result caps, finite timeouts, and no automatic retries.
5. **Normalize evidence:** convert provider responses into source records and passages. Deduplicate where possible; preserve provider, URL, title, date, and material type when returned.
6. **Retrieve evidence:** retrieve passages separately for each subquestion and for a counterargument query. Use metadata filters for source type/provider/date when available.
7. **Draft the brief:** use one FreeModel request over the budgeted evidence to return a recommendation, alternatives, trade-offs, uncertainty, and one practical experiment. All planning, retrieval, and claim checks remain deterministic and local.
8. **Evidence check:** verify that cited IDs exist and that each central claim is linked to evidence. If coverage is insufficient or sources conflict, label the gap instead of manufacturing certainty.
9. **Return a trace:** show the stages and provider/route details in an optional expandable UI panel.

For direct research-provider errors, return a safe error or a partial-evidence response if another provider returned usable evidence. No automatic provider retries are made. The FreeModel adapter has zero SDK retries, repair calls, or fallback models. Authentication failures, inaccessible content, and exhausted provider limits should be surfaced as limitations. The app does not bypass them.

## 4. Frontend and backend boundary

### Frontend

- React + TypeScript + Vite.
- Owns question/context entry, progress presentation, brief rendering, source inspection, and local saving.
- Calls one same-origin or configured backend endpoint.
- Contains no Produck key, model key, or provider credential.
- Uses the Supabase publishable key in the browser only for Auth and explicitly saved findings; row ownership is enforced by Postgres RLS and restricted column grants. No service-role key is used by the frontend.

### Backend

- Python + FastAPI + Pydantic.
- Owns agent orchestration, direct Exa/OpenAlex requests, FreeModel calls, normalization, retrieval, evidence verification, and request limits.
- Reads secrets from server environment only.
- Does not persist research reports by default; a signed-in user may explicitly save the returned response through the separate Supabase client flow.

### Supabase sign-in gate and account storage

- Supabase Auth provides email/password sign-up, sign-in, sign-out, and session restoration.
- The frontend shows a session-restoration state and mounts no workbench content or protected navigation until Supabase confirms a session. Signed-out protected hash routes redirect to `#sign-in`; there is no guest bypass.
- `public.research_runs` stores the submitted question, its constraints, and the displayed API result including evidence and trace. The browser never writes provider keys or raw provider credentials.
- A save is initiated only by the user from a completed live result. Demo briefs continue to use their existing browser-local save flow.
- The client filters by the current user, and RLS independently scopes select/insert/update/delete to `(select auth.uid()) = user_id`. Inserts set `user_id` explicitly; updates have a matching `WITH CHECK`, and column grants exclude `user_id` from updates.
- If the frontend Supabase URL or publishable key is absent or invalid, the app remains gated at a clear setup message.
- See [`../supabase/setup_research_runs.sql`](../supabase/setup_research_runs.sql) and the [frontend setup guide](../frontend/README.md#supabase-account-storage). The SQL is a manual setup script because the Supabase CLI was unavailable; it has not been applied to a hosted project.

### Proposed API contract

`POST /api/v1/research`

This is BuildProof's FastAPI contract, independent of the hosted Produck router. Direct-provider auth and request shapes are recorded in `docs/route-validation.md`.

Request fields:
- `question: string`
- `constraints: { data_description?, data_size?, hardware?, budget?, deadline?, stack? }`

Response fields:
- `brief_id: string` (ephemeral run identifier)
- `decision_summary: string`
- `recommended_option: { name, reason }`
- `alternatives: [{ name, benefits, tradeoffs }]`
- `claims: [{ text, stance: "support" | "challenge" | "context", evidence_ids, uncertainty }]`
- `sources: [{ id, title, url, provider, source_type?, date?, doi?, passage }]` (`source_type`, `date`, and `doi` may be absent when a provider does not return them)
- `first_experiment: { steps, expected_signal }`
- `trace: [{ stage, provider?, route_id?, status, note }]` (`provider` and `route_id` must come from the actual backend call trace)

Provider traces identify direct Exa/OpenAlex calls and show request status and result count; `route_id` remains absent because no Produck route was called. OpenAlex DOI, year, landing URL, and reconstructed abstract are retained when returned. Abstract and web-highlight material is labeled partial, not full text. The FreeModel synthesis trace records the configured model, selected passage count, UTF-8 input bytes, and response-reported input/output token counts. Missing usage is explicitly `not reported`; counts are not billing estimates. When neither research credential is configured, HTTP 503 retains `provider_not_configured`; provider and synthesis errors use the existing sanitized failure codes without raw provider bodies.

For an empty, insufficient, or conflicting evidence set, return the evidence limitations and source records actually available. The frontend renders limited-evidence and conflicting-evidence states from the returned trace and claims without a confidence percentage. Demo fixtures and traces remain labeled separately from responses returned by this endpoint.

## 5. RAG and feature engineering

### User/context features

- Intent: compare, choose, or explain.
- Data modality and approximate size.
- Hardware constraints (RAM/GPU/CPU when supplied).
- Budget/API availability.
- Deadline and acceptable build complexity.
- Existing stack or deployment needs.

Unknown fields remain unknown; do not infer private resources or budget.

### Source/evidence features

- Source type: official docs, research record/abstract, reference background, or other web source.
- Provider, canonical URL, title, publication/update date when available.
- Passage text and source-record ID.
- Query/subquestion that found it.
- Evidence stance relative to a claim: support, challenge, or context.

### Initial retrieval approach

- Keep short provider passages whole; chunk longer returned material into overlapping passages.
- Use local BM25 with optional cached sentence-transformer ranking. No FreeModel embedding request or second hosted embedding API; optional packages stay in `requirements/rag.txt`.
- Retrieve per subquestion, then select at most six unique passages round robin across questions for one synthesis request. Send each evidence record once, linked to relevant question IDs/purposes. Keep source provenance intact in the response.
- Start without manually invented source-quality weights. Record metadata and inspect ranking behavior before tuning scoring.
- Keep citations as stable source IDs through synthesis and rendering.

### Free-first synthesis budget

Use at most 1,000 characters per selected passage (6,000 total), bounded title/type/provider/date text, and a 16,000-byte cap on all system/user message text before sending. Byte limits are not exact token estimates. Keep the decision and constraints once; omit repeated query text and source URLs from the model context, retaining URLs in the response. Reject inputs that cannot fit and validate claims against only IDs actually sent. Claims citing shortened passages receive a deterministic uncertainty caveat and limited-evidence labeling (conflicting evidence takes precedence). No model call is made when no usable evidence is retrieved.

Request 2,048 output tokens, temperature 0.2, a 50-second SDK timeout, and a 55-second synthesis deadline. Vercel allows 100 seconds for the whole function, and the browser waits up to 105 seconds. Do not retry errors or truncated/invalid output. Request JSON in the prompt and validate with Pydantic. Avoid `response_format` because FreeModel documents a gateway fallback retry for unsupported formats. Record reported `prompt_tokens` and `completion_tokens` in the trace without logging request/response text or credentials. Completion usage can include reasoning tokens. If the budget produces an incomplete answer, return an error.

The free model selection is verified against [FreeModel's catalogue](https://freemodel.in/models/glm-5-3-flash), not the account's active plan or remaining quota. See [route-validation.md](route-validation.md) for published terms, documentation discrepancies, and remaining runtime verification.

## 6. Failure handling and privacy

- Route not found: return a clear coverage limitation.
- Provider auth missing: report the provider connection requirement; do not expose secrets.
- Research-provider timeout/rate limit: return a safe error or partial-evidence response if the other provider returned usable evidence; do not retry. Synthesis timeout/rate limit: return a safe error without retrying. FreeModel HTTP 402 is also an exhausted-allowance error.
- Empty or conflicting evidence: show “limited” or “mixed” evidence, with relevant sources.
- Oversized input: validate and ask for a shorter question/context.
- Do not log API keys or full sensitive user input. The MVP should send only the minimum query/context needed to the chosen research providers.
- Use browser `localStorage` for user-requested demo saves and provide a clear local delete action. Live findings are sent to Supabase only after an explicit save action and remain subject to RLS.

## 7. Deployment boundary

- Deploy the Vite frontend as a static Vercel project.
- Keep the FastAPI service and its Exa, OpenAlex, and FreeModel credentials server-side. `PRODUCK_API_KEY` remains separate and unused by the current backend. Choose a backend host after checking long-running request limits and CORS needs.
- `VITE_API_BASE_URL` is a public URL, not a secret.
- `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are public browser configuration. Use the publishable key with the documented RLS setup; never ship a Supabase secret/service-role key.
- Revisit a single-origin Vercel deployment only after proving its runtime can support provider and model request durations.

## 8. Remaining decisions

- Hosted Produck router endpoint, transport, authentication, tool names, schemas, limits, and billing if a future version replaces direct provider calls. The router remains unverified and is not used by this backend.
- Account-specific provider limits and allowances; provider documentation does not confirm the configured accounts' remaining usage.
- Whether to add Wikipedia as a separate background provider.
- Backend hosting and request/progress transport.
- How source quality and recommendation confidence should be represented without misleading numeric precision.
