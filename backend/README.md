# BuildProof API foundation

The FastAPI application exposes `GET /health` and the proposed `POST /api/v1/research` contract. Run it from the repository root with the existing environment:

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --reload
```

The health URL is `http://127.0.0.1:8000/health`.

Research returns a structured HTTP 503 `provider_not_configured` response. The `UnavailableProduckAdapter` does not call a network service or return demo fixtures. Provider and synthesis protocols provide the boundary for later implementations.

`Settings` loads server-side variables from the process environment or the root `.env`. Credential fields use Pydantic `SecretStr`. Vite's default local frontend origin on port 5173 is allowed for `localhost` and `127.0.0.1`. No auth, user database, provider call, model call, or persistence is included.

Before implementing a Produck client, complete `../docs/route-validation.md` with verified hosted MCP tool names, schemas, authentication requirements, billing basis, route limits, and actual provider coverage. The documented route names and schemas are not currently available to this app.
