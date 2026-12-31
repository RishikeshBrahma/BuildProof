"""Research API endpoint."""

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from ...research import ProviderNotConfigured
from ...schemas import ProviderUnavailable, ResearchRequest, ResearchResponse

router = APIRouter()


@router.post(
    "/research",
    response_model=ResearchResponse,
    responses={503: {"model": ProviderUnavailable}},
    summary="Create an evidence-grounded decision brief",
)
async def create_research_brief(
    payload: ResearchRequest,
    request: Request,
) -> ResearchResponse | JSONResponse:
    provider = request.app.state.research_provider
    synthesizer = request.app.state.brief_synthesizer

    try:
        sources = await provider.retrieve(payload)
        return await synthesizer.synthesize(payload, sources)
    except ProviderNotConfigured as exc:
        unavailable = ProviderUnavailable(message="Research is currently unavailable.", detail=str(exc))
        return JSONResponse(status_code=503, content=unavailable.model_dump())
