BuildProof
Make one technical decision you can defend.

BuildProof is a research workbench for student AI teams. Give it a decision and the constraints you’re working under. It returns a recommendation, the evidence behind it, and a practical first experiment.

Open BuildProof · [System design](docs/system-design.md) · [Demo walkthrough](docs/demo-script.md)
The problem
Student teams make architecture decisions before they have time to become experts. Search results explain what’s possible, but rarely answer what will work with their data, hardware, budget, and deadline. A promising approach can cost a week before anyone discovers it doesn’t fit.
How BuildProof helps
Example decision
Should our student team start with keyword search or vector search for a campus FAQ prototype? We have two weeks, a laptop, and 50 PDF guides.

1. Frame the decision. Enter one question and any constraints you know.
2. Gather evidence. BuildProof searches the web and academic literature, then selects relevant passages.
3. Read the brief. Compare one recommended approach with up to two alternatives. See which sources support or challenge the claims and where the evidence is weak.
4. Run a small experiment. Start with a concrete validation step. Save a completed finding to revisit it later.
Sign in and choose Load demo brief to explore a clearly labeled sample. Live research and demo briefs are separate flows.
Architecture
```mermaid
flowchart LR
    A[React workbench] -->|Question and constraints| B[FastAPI research pipeline]
    B --> C[Exa web search]
    B --> D[OpenAlex research]
    C --> E[Evidence selection]
    D --> E
    E --> F[FreeModel synthesis]
    F --> G[Claim and citation checks]
    G -->|Decision brief| A
    A -->|Sign-in and explicit saves| H[Supabase Auth and Postgres]
```
Layer	Stack
Workbench	React, TypeScript, Vite
Research API	FastAPI, Python, Pydantic
Evidence	Exa, OpenAlex, local BM25 retrieval
Synthesis	FreeModel via the OpenAI Python SDK
Accounts and history	Supabase Auth and Postgres with row level security
Deployment	Vercel, with the frontend and API on one domain
Run locally
From the repository root in PowerShell, start FastAPI:
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements/backend.txt
.\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --reload
In a second terminal, start the frontend:
cd frontend
npm ci
npm run dev
Configure the Supabase project URL and publishable key in frontend/.env.local. Set VITE_API_BASE_URL=http://127.0.0.1:8000 there for local research. Configure Exa, OpenAlex, and FreeModel credentials in the root .env. [Frontend setup](frontend/README.md) · [Backend setup](backend/README.md) · [Database setup](supabase/README.md)
Evidence and limits
Sources may contain abstracts, snippets, or metadata. The brief shows uncertainty and disagreements where available. Research availability depends on the providers, and a failed live request displays an error. The suggested experiment is how your team checks whether the recommendation holds for your project.
