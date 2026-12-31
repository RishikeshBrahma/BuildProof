# BuildProof API foundation

The FastAPI application exposes `GET /health` and the proposed `POST /api/v1/research` contract. Run it from the repository root with the existing environment:

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --reload
```

The health URL is `http://127.0.0.1:8000/health`.

The route-independent pipeline plans a small set of focused questions, normalizes and deduplicates typed source passages, retrieves evidence per question, checks claim IDs, and produces a bounded stage trace. Optional local sentence-transformer ranking can be enabled with `RAG_LOCAL_EMBEDDING_MODEL`; it uses only cached local model weights. The large retrieval packages remain optional in `requirements/rag.txt`.

The research endpoint still returns a structured HTTP 503 `provider_not_configured` response because no hosted Produck research adapter is enabled. The `UnavailableProduckAdapter` makes no network call and never returns demo fixtures. A server-side Gemini `generateContent` synthesizer uses `GEMINI_API_KEY`; `GEMINI_MODEL` is optional and defaults to `gemini-3.8-flash`. The research endpoint cannot reach the synthesizer until a verified research provider returns evidence.

`Settings` loads server-side variables from the process environment or the root `.env`. Credential fields use Pydantic `SecretStr`. Vite's default local frontend origin on port 5173 is allowed for `localhost` and `127.0.0.1`. No auth, user database, provider call, model call, or persistence is included.

Before implementing a Produck client, complete `../docs/route-validation.md` with the verified hosted MCP endpoint/transport, search/describe/execute tool names and full schemas, authentication requirements, billing basis, route limits, and actual provider coverage. The documented route names and schemas are not currently available to this app.
