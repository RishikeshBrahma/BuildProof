"""BuildProof ASGI application factory and default application."""

from collections.abc import Sequence

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api.v1.research import router as research_router
from .core.config import Settings, get_settings
from .research import UnavailableBriefSynthesizer, UnavailableProduckAdapter


def create_app(
    settings: Settings | None = None,
    *,
    allowed_origins: Sequence[str] | None = None,
) -> FastAPI:
    config = settings or get_settings()
    app = FastAPI(title=config.app_name, version="0.1.0")
    app.state.research_provider = UnavailableProduckAdapter()
    app.state.brief_synthesizer = UnavailableBriefSynthesizer()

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
