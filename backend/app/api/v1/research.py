"""Research API endpoint."""

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from ...research import ProviderNotConfigured, ResearchPipelineError
from ...schemas import (
    ProviderFailure,
    ProviderUnavailable,
    ResearchRequest,
    ResearchResponse,
)

router = APIRouter()


@router.post(
    "/research",
    response_model=ResearchResponse,
    responses={502: {"model": ProviderFailure}, 503: {"model": ProviderUnavailable}, 504: {"model": ProviderFailure}},
    summary="Create an evidence-grounded decision brief",
)
async def create_research_brief(
    payload: ResearchRequest,
    request: Request,
) -> ResearchResponse | JSONResponse:
    orchestrator = request.app.state.research_orchestrator

    try:
        return await orchestrator.run(payload)
    except ProviderNotConfigured:
        unavailable = ProviderUnavailable(
            message="Research is currently unavailable.",
            detail="The hosted Produck research routes are not verified or configured.",
        )
        return JSONResponse(status_code=503, content=unavailable.model_dump())
    except ResearchPipelineError as exc:
        status_code = 504 if exc.code == "provider_timeout" else 503 if exc.code in {
            "provider_auth_failed",
            "provider_quota_exceeded",
        } else 502
        failure = ProviderFailure(code=exc.code, message=exc.message)
        return JSONResponse(status_code=status_code, content=failure.model_dump())
