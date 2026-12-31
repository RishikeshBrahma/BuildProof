"""Research and synthesis interfaces with safe unavailable defaults."""

from typing import Protocol

from ..schemas import ResearchRequest, ResearchResponse, Source


class ProviderNotConfigured(RuntimeError):
    """Raised when a required implementation is deliberately unavailable."""


class ResearchProvider(Protocol):
    async def retrieve(self, request: ResearchRequest) -> list[Source]: ...


class BriefSynthesizer(Protocol):
    async def synthesize(
        self,
        request: ResearchRequest,
        sources: list[Source],
    ) -> ResearchResponse: ...


class UnavailableProduckAdapter:
    """Placeholder until hosted MCP tool names and schemas are verified.

    This adapter performs no network calls and never returns fixture evidence.
    """

    async def retrieve(self, request: ResearchRequest) -> list[Source]:
        del request
        raise ProviderNotConfigured(
            "Produck research is unavailable until the hosted MCP tool names, "
            "schemas, authentication requirements, and provider coverage are verified."
        )


class UnavailableBriefSynthesizer:
    """Placeholder until a server-side model integration is configured."""

    async def synthesize(
        self,
        request: ResearchRequest,
        sources: list[Source],
    ) -> ResearchResponse:
        del request, sources
        raise ProviderNotConfigured("The research synthesis provider is not configured.")
