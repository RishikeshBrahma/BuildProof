# BuildProof API foundation

The FastAPI application exposes `GET /health` and the proposed `POST /api/v1/research` contract. Run it from the repository root with the existing environment:

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --reload
```

The health URL is `http://127.0.0.1:8000/health`.

The route-independent pipeline plans a small set of focused questions, normalizes and deduplicates typed source passages, retrieves evidence per question with local BM25, checks claim IDs, and produces a bounded stage trace. Optional local sentence-transformer ranking can be enabled with `RAG_LOCAL_EMBEDDING_MODEL`; it uses only cached local model weights. The large retrieval packages remain optional in `requirements/rag.txt`. No hosted embeddings endpoint is used.

The research endpoint uses direct Exa and OpenAlex APIs when their server-side credentials are configured. It makes at most one `lite` Exa request and one OpenAlex works request per run, with at most three results from each provider and no automatic retries. If neither research credential is configured, it returns a structured HTTP 503 `provider_not_configured` response. A missing or failing provider is recorded as partial coverage when the other provider returns evidence. FreeModel only synthesizes retrieved evidence. No demo fixtures are returned as live results.

## FreeModel setup

The adapter uses the official OpenAI Python SDK's `AsyncOpenAI` client and `chat.completions.create` at `https://freemodel.in/v1`. The SDK is declared in `requirements/backend.txt`; install that manifest into the backend environment before enabling synthesis. A missing SDK is reported safely at synthesis time, so health and the unavailable-router response remain usable.

Set `FREEMODEL_IN_API_KEY` in the server environment or add it yourself to the existing root `.env`. `FREEMODEL_MODEL` defaults to `glm-5.3-flash` (blank also uses the default). This exact ID is explicitly included in FreeModel's [free-plan model listing](https://freemodel.in/models/glm-5-3-flash). It remains configurable; check eligibility before selecting another model. Existing Gemini credentials are unused and need not be removed or changed. Never put either key in frontend/Vite settings, code, or Git, and never overwrite an existing `.env` with a template.

The [free-plan guide](https://freemodel.in/docs/free-plan) requires a one-time Telegram verification and dashboard claims for subsequent 30-day allowances. Confirm account eligibility, available allowance, and an `inference`-scoped key in the dashboard before live use. Published free-plan availability is not a check of this account's billing or quota. No model request was made during this migration.

## Synthesis bounds

- Planning, normalization, BM25, optional cached embeddings, and claim checks are local. No separate per-question or per-claim model calls.
- At most one synthesis request per run; no request when retrieval has no usable evidence. SDK retries are disabled (`max_retries=0`); there is no model fallback, repair call, or retry after truncation/error.
- Select at most six unique passages round robin across questions, including counterevidence, and send at most 1,000 characters per passage (6,000 total). Metadata is shortened for the prompt; original source metadata/URLs remain in the response. Repeated evidence IDs share one record.
- The complete system/user message text has a 16,000-byte UTF-8 cap before sending. This is a deterministic size bound, not an exact tokenizer estimate. Candidate evidence that exceeds it is omitted; input that cannot fit is rejected locally.
- Request `max_tokens=2048`, temperature 0.2, no streaming/tools, a 50-second SDK timeout, and a 55-second synthesis deadline. Vercel allows 100 seconds for the whole function and the browser waits up to 105 seconds. FreeModel documents reasoning tokens as part of completion usage, so a tight budget may yield an incomplete answer. That returns a safe error without retrying.
- Request JSON through instructions and validate locally with Pydantic. Do not set `response_format`: FreeModel's [JSON documentation](https://freemodel.in/docs/json-mode) describes an upstream retry when that setting is rejected.
- Successful traces record the configured model and reported `prompt_tokens`/`completion_tokens` as input/output counts. Missing counts are labeled `not reported`, never estimated or treated as zero. No prompts, passages, reasoning text, credentials, or raw provider errors are logged. Claim references are checked against only the evidence IDs actually sent; claims citing shortened passages get a local uncertainty caveat and limited-evidence labeling.

HTTP 401/403 become a safe access error, 402/429 a quota/rate-limit error, and 408/504 or SDK timeouts a timeout error. Other failures and incomplete/invalid JSON responses are sanitized. These use the existing API error codes; the frontend contract is unchanged. A failed request has no successful run trace under that contract.

`Settings` loads server-side variables from the process environment or the root `.env`. Credential fields use Pydantic `SecretStr`. Vite's local frontend origins on ports 5173 and 5174 are allowed for `localhost` and `127.0.0.1`. Account and history requests go directly from the browser to Supabase. App startup performs no provider or model calls.

The hosted Produck router is not used by the current research runtime. Before adding it as a replacement or additional provider, complete `../docs/route-validation.md` with its verified MCP endpoint/transport, tool names and schemas, authentication requirements, billing basis, limits, and provider coverage.
