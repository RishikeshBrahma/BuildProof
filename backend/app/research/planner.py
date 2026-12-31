"""Deterministic, bounded question planning for one decision at a time."""

from ..schemas import PlannedQuestion, ResearchPlan, ResearchRequest


def plan_questions(request: ResearchRequest) -> ResearchPlan:
    question = request.question.strip()
    constraints = request.constraints.model_dump(exclude_none=True)
    constraint_text = "; ".join(f"{name.replace('_', ' ')}: {value}" for name, value in constraints.items())

    fit_context = f" Stated project constraints: {constraint_text}." if constraint_text else " Project constraints are unspecified."
    return ResearchPlan(
        questions=[
            PlannedQuestion(
                id="q-options",
                purpose="options",
                query=f"What feasible technical approaches could answer this decision: {question}?",
            ),
            PlannedQuestion(
                id="q-fit",
                purpose="fit",
                query=f"What evidence describes the setup, resource needs, costs, and practical fit for this decision?{fit_context}",
            ),
            PlannedQuestion(
                id="q-counterevidence",
                purpose="counterevidence",
                query=f"What limitations, failure cases, or credible evidence would challenge the leading approaches for: {question}?",
            ),
        ]
    )
