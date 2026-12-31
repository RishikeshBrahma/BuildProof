"""Research and synthesis interfaces with safe unavailable defaults."""

from typing import Protocol

from ..schemas import ResearchPlan, ResearchRequest, Source, SynthesisDraft


class ProviderNotConfigured(RuntimeError):
    """Raised when a required implementation is deliberately unavailable."""


class ResearchProvider(Protocol):
    async def retrieve(
        self,
        request: ResearchRequest,
        plan: ResearchPlan,
        *,
        max_results_per_question: int,
        max_total_results: int,
        max_schema_corrections_per_call: int,
    ) -> list[Source]: ...


class BriefSynthesizer(Protocol):
    async def synthesize(
        self,
        request: ResearchRequest,
        plan: ResearchPlan,
        evidence_by_question: dict[str, list[Source]],
    ) -> SynthesisDraft: ...


class UnavailableProduckAdapter:
    """Placeholder until hosted MCP tool names and schemas are verified.

    This adapter performs no network calls and never returns fixture evidence.
    """

    async def retrieve(
        self,
        request: ResearchRequest,
        plan: ResearchPlan,
        *,
        max_results_per_question: int,
        max_total_results: int,
        max_schema_corrections_per_call: int,
    ) -> list[Source]:
        del request, plan, max_results_per_question, max_total_results, max_schema_corrections_per_call
        raise ProviderNotConfigured(
            "Produck research is unavailable until the hosted MCP tool names, "
            "complete schemas, authentication requirements, provider coverage, "
            "request limits, and billing basis are verified."
        )


class UnavailableBriefSynthesizer:
    """Placeholder until a server-side model integration is configured."""

    async def synthesize(
        self,
        request: ResearchRequest,
        plan: ResearchPlan,
        evidence_by_question: dict[str, list[Source]],
    ) -> SynthesisDraft:
        del request, plan, evidence_by_question
        raise ProviderNotConfigured("The research synthesis provider is not configured.")
