"""Server-side application settings."""

from functools import lru_cache

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_name: str = "BuildProof API"
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    # Secrets stay typed as SecretStr and are never logged or rendered by this app.
    freemodel_in_api_key: SecretStr | None = None
    freemodel_model: str = "glm-5.3-flash"
    rag_local_embedding_model: str | None = None
    produck_mcp_url: str | None = None
    produck_api_key: SecretStr | None = None
    exa_api_key: SecretStr | None = None
    openalex_api_key: SecretStr | None = None


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
