# BuildProof hackathon submission

## Product

BuildProof helps student AI teams make one constrained technical choice at a time. A team describes its question and any known data, hardware, budget, deadline, or stack limits. BuildProof returns a best-fit recommendation, up to two alternatives, trade-offs, evidence, uncertainty, and a small experiment to run next.

## Problem

Student teams often find conflicting advice that assumes different data, compute, budgets, or timelines. A choice that works for a large production team can consume a hackathon team's time and resources without helping it finish a useful prototype. BuildProof makes those constraints visible alongside evidence so a team can choose a practical next step.

## Research flow

The frontend sends one decision and its optional constraints to `POST /api/v1/research`. The FastAPI pipeline plans a few focused questions, makes at most one bounded Exa search and one OpenAlex works search, normalizes and deduplicates returned records, and retrieves passages locally with keyword matching. FreeModel makes one bounded synthesis request. A local evidence check validates claim references and marks limited or conflicting evidence. The UI shows returned source provenance and an expandable run trace. Abstracts and search highlights are labeled as partial material rather than full-text access.

## Architecture

BuildProof uses React, TypeScript, Vite, FastAPI, and Pydantic. Exa and OpenAlex are called directly with server-side credentials. FreeModel provides synthesis. The browser keeps saved demo briefs in local storage. Research runs are ephemeral. The hosted Produck router is not integrated into the backend.

The local Produck Codex plugin supports workflow and connected-app tool discovery. It was used to search for reusable development and submission workflows and to inspect available app tools. No matching workflow or searchable workflow service was found. App-tool discovery exposed `DEEPSEEK_SEARCH_WEB` and `DEEPSEEK_FETCH_WEBPAGE` during frontend verification, and no TAVILY tools. Those discovered tools were not used. Workflow nomination was rejected with HTTP 422 for sensitive content. No workflow was saved or checked. The local plugin did not handle BuildProof research requests.

## Run locally

From the repository root, configure `EXA_API_KEY`, `OPENALEX_API_KEY`, and `FREEMODEL_IN_API_KEY` in the server's root `.env`. `FREEMODEL_MODEL` defaults to `glm-5.3-flash`. Keep these values out of frontend settings and source control.

Start the API in one PowerShell window:

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --reload
```

Start Vite in another window:

```powershell
Set-Location frontend
npm run dev
```

For a fresh frontend checkout, run `npm ci` in `frontend` before starting Vite. Open the localhost address printed by Vite. The API health endpoint is `http://127.0.0.1:8000/health`.

## Limitations

Research passages can be web highlights, abstracts, or metadata. BuildProof does not promise full-text access or a definitive answer. Provider failures may leave partial evidence or block a run. Usage and provider access depend on the configured accounts. The hosted Produck router, its route schemas, limits, and billing remain unverified. Supabase email/password sign-in is required to open the workbench; user-owned cloud findings also require project configuration and SQL setup. Demo and browser-local save flows remain separate from cloud history and are available after sign-in. BuildProof has no team collaboration.

## Verification

The local health endpoint returned HTTP 200. One browser submission of “Should a student FAQ prototype start with BM25 or vector search?” returned a live brief. The UI showed the BM25 recommendation, two alternatives, six source cards, claim uncertainty and evidence links, a conflicting-evidence state, and the provider and synthesis trace. Exa and OpenAlex each returned HTTP 200 with three records. FreeModel reported 1,499 input tokens and 962 output tokens. No separate or repeated provider requests were made. The error path was reviewed by code inspection rather than a failed live request. The frontend production build passed in the preceding verification phase. No recorded video exists.
