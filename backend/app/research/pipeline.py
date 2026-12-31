"""Bounded orchestration for planning, retrieval, synthesis, and evidence checks."""

import asyncio
import uuid

from ..schemas import (
    FirstExperiment,
    ResearchRequest,
    ResearchResponse,
    Source,
    TraceEntry,
)
from .claim_check import check_claims
from .normalization import normalize_sources
from .planner import plan_questions
from .providers import (
    BriefSynthesizer,
    ProviderNotConfigured,
    ResearchProvider,
    SynthesisError,
)
from .retrieval import SemanticSimilarity, retrieve_per_question

MAX_TOTAL_PROVIDER_RESULTS = 12
MAX_RESULTS_PER_QUESTION = 4
MAX_SCHEMA_CORRECTIONS_PER_CALL = 1


class ResearchPipelineError(RuntimeError):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


class ResearchOrchestrator:
    def __init__(
        self,
        provider: ResearchProvider,
        synthesizer: BriefSynthesizer,
        *,
        provider_timeout_seconds: float = 15.0,
        synthesis_timeout_seconds: float = 35.0,
        max_total_results: int = MAX_TOTAL_PROVIDER_RESULTS,
        max_results_per_question: int = MAX_RESULTS_PER_QUESTION,
        semantic_similarity: SemanticSimilarity | None = None,
    ) -> None:
        self._provider = provider
        self._synthesizer = synthesizer
        self._provider_timeout_seconds = provider_timeout_seconds
        self._synthesis_timeout_seconds = synthesis_timeout_seconds
        self._max_total_results = max_total_results
        self._max_results_per_question = max_results_per_question
        self._semantic_similarity = semantic_similarity

    async def run(self, request: ResearchRequest) -> ResearchResponse:
        trace: list[TraceEntry] = []
        plan = plan_questions(request)
        trace.append(
            TraceEntry(
                stage="question_planning",
                status="complete",
                note=f"Prepared {len(plan.questions)} focused questions from the decision and stated constraints.",
            )
        )

        try:
            retrieval = await asyncio.wait_for(
                self._provider.retrieve(
                    request,
                    plan,
                    max_results_per_question=self._max_results_per_question,
                    max_total_results=self._max_total_results,
                    max_schema_corrections_per_call=MAX_SCHEMA_CORRECTIONS_PER_CALL,
                ),
                timeout=self._provider_timeout_seconds,
            )
        except ProviderNotConfigured:
            raise
        except TimeoutError as exc:
            raise ResearchPipelineError("provider_timeout", "Research retrieval timed out.") from exc
        except ResearchPipelineError:
            raise
        except Exception as exc:
            raise ResearchPipelineError("provider_failed", "Research retrieval failed.") from exc

        trace.extend(outcome.as_trace_entry() for outcome in retrieval.outcomes)
        provider_partial = any(outcome.status != "complete" for outcome in retrieval.outcomes)
        sources = normalize_sources(retrieval.sources, max_sources=self._max_total_results)
        trace.append(
            TraceEntry(
                stage="provider_retrieval",
                status="partial" if provider_partial else "complete",
                note=(
                    f"Normalized results from {len(retrieval.outcomes)} provider(s) into "
                    f"{len(sources)} source passages; each configured provider was called at most once."
                ),
            )
        )
        trace.append(
            TraceEntry(
                stage="evidence_normalization",
                status="complete" if sources else "limited",
                note=f"Normalized {len(sources)} source passages; exact provider duplicates were removed.",
            )
        )

        retrieval_note = "Keyword matching was used per planned question."
        try:
            evidence_by_question = await asyncio.wait_for(
                asyncio.to_thread(
                    retrieve_per_question,
                    plan,
                    sources,
                    per_question_limit=self._max_results_per_question,
                    semantic_similarity=self._semantic_similarity,
                ),
                timeout=15.0,
            )
        except (OSError, RuntimeError, ValueError, TimeoutError):
            evidence_by_question = await asyncio.wait_for(
                asyncio.to_thread(
                    retrieve_per_question,
                    plan,
                    sources,
                    per_question_limit=self._max_results_per_question,
                ),
                timeout=5.0,
            )
            retrieval_note = "Keyword retrieval completed; optional local semantic ranking was unavailable."

        retrieved_ids = {source.id for items in evidence_by_question.values() for source in items}
        if not retrieved_ids:
            trace.append(TraceEntry(stage="per_question_retrieval", status="limited", note="No usable passage matched the planned questions."))
            failures = [
                outcome.error_code
                for outcome in retrieval.outcomes
                if outcome.error_code and outcome.error_code != "provider_not_configured"
            ]
            if failures:
                raise ResearchPipelineError(
                    _preferred_provider_error(failures),
                    "Configured research providers returned no usable evidence. No retry was made.",
                )
            return _no_evidence_response(sources, trace)

        trace.append(
            TraceEntry(
                stage="per_question_retrieval",
                status="complete",
                note=f"{len(retrieved_ids)} unique passages were retrieved across {len(plan.questions)} questions. {retrieval_note}",
            )
        )

        try:
            synthesis = await asyncio.wait_for(
                self._synthesizer.synthesize(request, plan, evidence_by_question),
                timeout=self._synthesis_timeout_seconds,
            )
        except SynthesisError as exc:
            raise ResearchPipelineError(exc.code, exc.message) from exc
        except TimeoutError as exc:
            raise ResearchPipelineError("provider_timeout", "Brief synthesis timed out.") from exc
        except ResearchPipelineError:
            raise
        except Exception as exc:
            raise ResearchPipelineError("provider_failed", "Brief synthesis failed.") from exc
        draft = synthesis.draft
        selected_ids = {
            source.id for items in synthesis.evidence_by_question.values() for source in items
        }
        original_by_id = {source.id: source for source in sources}
        truncated_ids = {
            source.id for items in synthesis.evidence_by_question.values() for source in items
            if source.id in original_by_id and len(source.passage) < len(original_by_id[source.id].passage)
        }
        input_tokens = synthesis.usage.input_tokens
        output_tokens = synthesis.usage.output_tokens
        trace.append(
            TraceEntry(
                stage="brief_synthesis",
                provider=synthesis.provider,
                status="complete",
                note=(
                    f"Configured model {synthesis.model}; one synthesis request, no retries. "
                    f"Selected {len(selected_ids)} unique passages; {synthesis.input_bytes} UTF-8 input bytes. "
                    f"{len(truncated_ids)} passages were shortened for synthesis. "
                    f"Reported input tokens: {input_tokens if input_tokens is not None else 'not reported'}; "
                    f"output tokens: {output_tokens if output_tokens is not None else 'not reported'}."
                ),
            )
        )

        evidence_check = check_claims(
            draft, synthesis.evidence_by_question, truncated_ids=truncated_ids
        )
        evidence_state = evidence_check.state
        if provider_partial and evidence_state == "adequate":
            evidence_state = "limited"
        summary = draft.decision_summary.strip()
        reason = draft.recommended_option.reason.strip()
        if evidence_state == "conflicting":
            summary = f"Evidence is mixed: cited central claims support and challenge the recommendation. {summary}"
            reason = f"{reason} Treat this as conditional while the cited disagreement is unresolved."
        elif evidence_state == "limited":
            summary = f"Evidence is limited: some central claims or source passages are incomplete. {summary}"
            reason = f"{reason} Treat this as a working hypothesis until the evidence gap is checked."

        trace.append(
            TraceEntry(
                stage="evidence_check",
                status=evidence_state,
                note=(
                    f"Validated claim references against {len(selected_ids)} evidence IDs actually sent to synthesis; "
                    f"{evidence_check.unsupported_central_count} unsupported central claims were labeled and "
                    f"{evidence_check.invalid_reference_count} invalid references were removed."
                ),
            )
        )

        return ResearchResponse(
            brief_id=uuid.uuid4().hex,
            decision_summary=summary,
            recommended_option=draft.recommended_option.model_copy(update={"reason": reason}),
            alternatives=draft.alternatives,
            claims=evidence_check.claims,
            sources=sources,
            first_experiment=draft.first_experiment,
            trace=trace,
        )


def _no_evidence_response(sources: list[Source], trace: list[TraceEntry]) -> ResearchResponse:
    trace.append(
        TraceEntry(
            stage="evidence_check",
            status="limited",
            note="No usable retrieved passage supports a source-grounded recommendation.",
        )
    )
    return ResearchResponse(
        brief_id=uuid.uuid4().hex,
        decision_summary="The available results do not contain usable passages for an evidence-grounded recommendation.",
        recommended_option={
            "name": "No evidence-backed option yet",
            "reason": "Compare candidate approaches on a small sample from your project before choosing one.",
        },
        alternatives=[],
        claims=[
            {
                "text": "The available results do not establish which option fits this project.",
                "stance": "context",
                "evidence_ids": [],
                "uncertainty": "No usable retrieved evidence passage was available for the planned questions.",
            }
        ],
        sources=sources,
        first_experiment=FirstExperiment(
            steps=[
                "Select a small representative sample from the project.",
                "Try the leading candidate approaches on the same sample.",
                "Record the result and constraint that should decide the next step.",
            ],
            expected_signal="A repeatable comparison result and a clear remaining evidence gap.",
        ),
        trace=trace,
    )


def _preferred_provider_error(codes: list[str]) -> str:
    for code in (
        "provider_auth_failed",
        "provider_quota_exceeded",
        "provider_timeout",
        "invalid_provider_response",
        "provider_failed",
    ):
        if code in codes:
            return code
    return "provider_failed"
