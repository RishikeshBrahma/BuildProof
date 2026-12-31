# Features and backlog

## MVP — must have

### 1. Decision intake

- One main question field.
- Optional context fields: data, hardware, budget, deadline, current stack.
- Unknown answers are allowed.
- Example prompt helps users understand the expected input.

### 2. Research planning and route use

- Agent frames up to a few subquestions.
- Agent uses Produck `search` to discover candidate routes and `execute` to call selected routes.
- Source-provider choice depends on the decision and available route data.
- Show route/provider names in the trace when returned.

### 3. Evidence-grounded RAG

- Keep source metadata with each passage.
- Retrieve evidence per subquestion and for a counterargument.
- Keep citation IDs intact through the final response.
- Mark source gaps, stale material, or disagreement.

### 4. Decision brief

- One best-fit approach.
- Up to two alternatives.
- Benefits, trade-offs, and evidence both for and against.
- Unknowns and constraints that could change the recommendation.
- One concrete first experiment.

### 5. Dashboard interactions

- Create a new brief.
- Show truthful research status.
- Expand a source card.
- Open source URL.
- Save/delete brief in local browser storage.
- Start another decision.
- Handle empty, loading, partial evidence, and failure states.

## Later — only after MVP works

- More decision types beyond student AI prototypes.
- Export to Markdown/PDF.
- Compare or refresh saved briefs.
- Cross-device history, accounts, and team workspaces.
- PDF upload and long-document ingestion.
- Scheduled research updates.
- More providers and custom provider credentials.

## Feature engineering inputs

### Intake fields

- Goal/question.
- Data type and approximate volume.
- Device compute (RAM, GPU, CPU) if relevant.
- Paid API/model budget.
- Time to first working demo.
- Existing technologies.

### Derived fields

- Decision intent (compare/choose/explain).
- Constraint profile (time-limited, compute-limited, budget-limited, or mixed).
- Research subquestions.
- Source type/provider needs per subquestion.
- Evidence coverage and conflicts.

Do not turn these into a single magic “fit score” in the MVP. Show the constraints and trade-offs directly so users can judge the recommendation.
