"""BuildProof ASGI application factory and default application."""

from collections.abc import Sequence

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api.v1.research import router as research_router
from .core.config import Settings, get_settings
from .research import (
    DirectResearchProvider,
    FreeModelBriefSynthesizer,
    ResearchOrchestrator,
)
from .research.local_embeddings import LocalSentenceTransformer


def create_app(
    settings: Settings | None = None,
    *,
    allowed_origins: Sequence[str] | None = None,
) -> FastAPI:
    config = settings or get_settings()
    app = FastAPI(title=config.app_name, version="0.1.0")
    research_provider = DirectResearchProvider(
        config.exa_api_key,
        config.openalex_api_key,
    )
    brief_synthesizer = FreeModelBriefSynthesizer(
        config.freemodel_in_api_key,
        model=config.freemodel_model,
    )
    semantic_ranker = (
        LocalSentenceTransformer(config.rag_local_embedding_model)
        if config.rag_local_embedding_model
        else None
    )
    app.state.research_provider = research_provider
    app.state.brief_synthesizer = brief_synthesizer
    app.state.research_orchestrator = ResearchOrchestrator(
        research_provider,
        brief_synthesizer,
        semantic_similarity=semantic_ranker.similarities if semantic_ranker else None,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(allowed_origins or config.cors_origins),
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type"],
    )

    @app.get("/health", tags=["health"])
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    app.include_router(research_router, prefix="/api/v1")
    return app


app = create_app()
