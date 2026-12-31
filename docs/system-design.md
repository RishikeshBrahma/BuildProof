# BuildProof system design

**Status:** planning baseline, version 0.1  
**Current phase:** product/system design and scaffold  
**Implementation status:** no app feature code or live provider calls yet

## 1. Design decisions

1. The product focuses on a single recurring decision class: choosing a feasible AI approach for a student prototype under stated constraints.
2. Use one bounded agent flow. Do not add a multi-agent swarm.
3. The backend calls Produck's hosted MCP router. Route IDs and schemas are discovered at runtime or through an explicit route-validation step; do not hardcode undocumented routes.
4. Exa, OpenAlex, and Wikipedia are candidate sources, selected conditionally. The agent can skip a provider that is irrelevant to the question.
5. RAG grounds each claim in source passages and metadata. Source results may be abstracts/snippets rather than full documents; label the material actually returned.
6. The MVP has no user accounts or database. Research runs are ephemeral on the server; saved briefs live in browser `localStorage`.
7. Build the UI as a Vite static app for Vercel. The research backend is a separate FastAPI service unless Vercel runtime and execution limits are explicitly validated later.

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
    AGENT --> MCP[Hosted Produck MCP router]
    MCP --> PROVIDERS[Exa, OpenAlex, Wikipedia routes]
    AGENT --> EVIDENCE[Per-run evidence index]
    EVIDENCE --> AGENT
    AGENT --> API
    API --> UI
  end
```

The local plugin and hosted router are separate. The local plugin supports Codex workflow discovery/capture/checks. The backend's MCP connection supports BuildProof research at runtime.

## 3. Agent flow

1. **Validate intake:** require a decision question; accept unknown optional constraints.
2. **Frame the decision:** classify as compare/choose/explain and derive a small set of subquestions from goal, data, hardware, budget, and deadline.
3. **Plan sources:** select source categories based on the subquestions. Use Produck route search to inspect suitable route schemas. Treat Wikipedia as background context.
4. **Call routes:** use the hosted router's execute capability for selected routes. Bound provider calls and retries. Avoid unbounded agent loops.
5. **Normalize evidence:** convert provider responses into source records and passages. Deduplicate where possible; preserve provider, URL, title, date, and material type when returned.
6. **Retrieve evidence:** retrieve passages separately for each subquestion and for a counterargument query. Use metadata filters for source type/provider/date when available.
7. **Draft the brief:** return a recommendation, alternatives, trade-offs, uncertainty, and one practical experiment.
8. **Evidence check:** verify that cited IDs exist and that each central claim is linked to evidence. If coverage is insufficient or sources conflict, label the gap instead of manufacturing certainty.
9. **Return a trace:** show the stages and provider/route details in an optional expandable UI panel.

For route errors, the agent may make one schema-informed correction/retry when safe. Authentication failures, inaccessible content, and exhausted provider limits should be surfaced as limitations. The app does not bypass them.

## 4. Frontend and backend boundary

### Frontend

- React + TypeScript + Vite.
- Owns question/context entry, progress presentation, brief rendering, source inspection, and local saving.
- Calls one same-origin or configured backend endpoint.
- Contains no Produck key, model key, or provider credential.

### Backend

- Python + FastAPI + Pydantic.
- Owns agent orchestration, Produck MCP connection, model calls, normalization, retrieval, evidence verification, and request limits.
- Reads secrets from server environment only.
- Does not persist user profiles or research reports in the MVP.

### Proposed API contract

`POST /api/v1/research`

This is BuildProof's proposed FastAPI contract. It is not a Produck provider route schema. Route IDs, provider auth, limits, and source response shapes remain subject to `docs/route-validation.md`.

Request fields:
- `question: string`
- `constraints: { data_description?, data_size?, hardware?, budget?, deadline?, stack? }`

Response fields:
- `brief_id: string` (ephemeral run identifier)
- `decision_summary: string`
- `recommended_option: { name, reason }`
- `alternatives: [{ name, benefits, tradeoffs }]`
- `claims: [{ text, stance: "support" | "challenge" | "context", evidence_ids, uncertainty }]`
- `sources: [{ id, title, url, provider, source_type?, date?, passage }]` (`source_type` and `date` may be absent when a verified provider response does not include them)
- `first_experiment: { steps, expected_signal }`
- `trace: [{ stage, provider?, route_id?, status, note }]` (`provider` and `route_id` must come from the actual backend call trace)

For an empty, insufficient, or conflicting evidence set, return the evidence limitations and source records actually available. The frontend can render limited-evidence and conflicting-evidence states from those records without a confidence percentage. Their exact response fields remain open until validated against real provider output. Demo fixtures and traces must remain labeled separately from responses returned by this endpoint.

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
- Use semantic retrieval and keyword matching, then apply metadata filters.
- Retrieve evidence per claim/subquestion instead of mixing all passages into one prompt.
- Start without manually invented source-quality weights. Record metadata and inspect ranking behavior before tuning scoring.
- Keep citations as stable source IDs through synthesis and rendering.

## 6. Failure handling and privacy

- Route not found: return a clear coverage limitation.
- Provider auth missing: report the provider connection requirement; do not expose secrets.
- Provider timeout/rate limit: bounded retry only when appropriate, then partial-results response.
- Empty or conflicting evidence: show “limited” or “mixed” evidence, with relevant sources.
- Oversized input: validate and ask for a shorter question/context.
- Do not log API keys or full sensitive user input. The MVP should send only the minimum query/context needed to the chosen research providers.
- Use browser `localStorage` only for user-requested saved briefs. Provide a clear local delete action.

## 7. Deployment boundary

- Deploy the Vite frontend as a static Vercel project.
- Keep the FastAPI service and its `PRODUCK_API_KEY`/model credentials server-side. Choose a backend host after checking long-running request limits and CORS needs.
- `VITE_API_BASE_URL` is a public URL, not a secret.
- Revisit a single-origin Vercel deployment only after proving its runtime can support the MCP/LLM request duration and transport needed by the agent.

## 8. Open decisions before live backend work

- Exact Produck route IDs, schemas, authentication requirements, limits, and response fields for Exa/OpenAlex/Wikipedia.
- Whether route outputs include enough passage text, or only metadata/abstracts/snippets.
- Model provider and budget limit.
- Backend hosting and request/progress transport.
- How source quality and recommendation confidence should be represented without misleading numeric precision.
