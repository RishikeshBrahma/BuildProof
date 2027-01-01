# BuildProof

BuildProof is a research decision agent for student AI project teams. It helps a team compare a few technical approaches against its data, hardware, budget, and deadline, then gives a source-grounded brief and a small first experiment.

## Current scope

This package is a planning and scaffold checkpoint. It contains the initial structure and design documents. It does not contain the React app, backend implementation, live Produck calls, or credentials.

Supabase email/password authentication is required to open the workbench, including demo use and browser-local demo saves. Signed-in users can explicitly save completed live findings to their RLS-protected Supabase history. The FastAPI research contract and provider credentials remain server-side; demo saves stay in browser `localStorage`.

## Read in this order

1. `docs/product-brief.md` — target user, problem, and product boundaries.
2. `docs/system-design.md` — runtime design, agent flow, data contracts, privacy, and deployment boundary.
3. `docs/features-and-backlog.md` — MVP, later features, and feature engineering inputs.
4. `docs/sdlc-plan.md` — implementation phases and exit gates.
5. `docs/route-validation.md` — provider route checks required before live integration.

The Figma SVG reference is preserved under `design/reference/`. Use it for visual direction. It is not a substitute for an editable Figma file or the source design components.

## Initial decisions

- React + TypeScript + Vite for the dashboard.
- FastAPI for the future research backend.
- One bounded research agent, not a multi-agent swarm.
- Hosted Produck MCP for runtime route discovery and API execution, after route details and auth are verified.
- Exa, OpenAlex, and Wikipedia are candidate source services; exact route IDs and returned content are not yet verified.
- Required single-user Supabase Auth for the workbench, plus RLS-protected cloud findings; team workspaces and collaboration remain out of scope.

See `AGENTS.md` for instructions Codex should follow when implementation begins.

## Python setup (Windows PowerShell)

Install Python 3.11 with the Windows `py` launcher available. Run these commands from the repository root containing `requirements.txt` (currently `C:\BuildProof`), not this nested scaffold directory:

```powershell
Set-Location C:\BuildProof
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Adjust the repository path if your checkout is elsewhere. The root entry point includes backend runtime dependencies and local development/test tools. This prepares the Python environment; the backend remains planned work.

For optional RAG development, install retrieval dependencies in the same environment:

```powershell
python -m pip install -r requirements.txt -r requirements/rag.txt
```

The optional install adds local embedding/model packages, including PyTorch and Transformers, and can be substantially larger. Model weights may download when a model is first loaded. See [the dependency guide](../../requirements/README.md) for runtime-only installation, package choices, and official documentation references.

If PowerShell blocks activation, use `.\.venv\Scripts\python.exe` in place of `python` in the install commands; activation is not required when using the virtual environment's interpreter directly.
