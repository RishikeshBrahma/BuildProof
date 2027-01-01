"""One bounded, server-side FreeModel Chat Completions request per run."""

import json
import re

from pydantic import SecretStr, ValidationError

from ..schemas import ResearchPlan, ResearchRequest, Source, SynthesisDraft
from .providers import SynthesisError, SynthesisResult, TokenUsage
from .synthesis_context import (
    MAX_OUTPUT_TOKENS,
    SYNTHESIS_INSTRUCTIONS,
    build_synthesis_context,
)

FREEMODEL_BASE_URL = "https://freemodel.in/v1"
DEFAULT_FREEMODEL_MODEL = "glm-5.3-flash"


def _parse_draft(text: str) -> SynthesisDraft:
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip(), flags=re.IGNORECASE)
    try:
        return SynthesisDraft.model_validate(json.loads(cleaned))
    except (ValidationError, TypeError, ValueError):
        # Validation exceptions can contain evidence/output text. Do not chain them.
        raise SynthesisError(
            "invalid_provider_response", "FreeModel returned a brief with an invalid structure."
        ) from None


def _reported_count(value: object) -> int | None:
    return value if type(value) is int and value >= 0 else None


def _status_error(status: int) -> SynthesisError:
    if status in (401, 403):
        return SynthesisError(
            "provider_auth_failed",
            "FreeModel denied access. Check the server credential, account verification, scope, and model plan eligibility.",
        )
    if status in (402, 429):
        return SynthesisError(
            "provider_quota_exceeded", "FreeModel's token allowance or rate limit is unavailable. No retry was made."
        )
    if status in (408, 504):
        return SynthesisError("provider_timeout", "FreeModel reported an upstream timeout. No retry was made.")
    return SynthesisError("provider_failed", "FreeModel could not complete synthesis. No retry was made.")


class FreeModelBriefSynthesizer:
    def __init__(
        self,
        api_key: SecretStr | None,
        *,
        model: str = DEFAULT_FREEMODEL_MODEL,
        timeout_seconds: float = 50.0,
    ) -> None:
        self._api_key = api_key
        self._model = model.strip() or DEFAULT_FREEMODEL_MODEL
        self._timeout_seconds = timeout_seconds

    async def synthesize(
        self,
        request: ResearchRequest,
        plan: ResearchPlan,
        evidence_by_question: dict[str, list[Source]],
    ) -> SynthesisResult:
        if self._api_key is None or not self._api_key.get_secret_value().strip():
            raise SynthesisError("provider_auth_failed", "FreeModel synthesis is not configured.")

        # Lazy import keeps health and the Produck-unavailable response usable
        # before the newly declared backend dependency has been installed.
        try:
            from openai import (
                APIConnectionError,
                APIError,
                APIResponseValidationError,
                APIStatusError,
                APITimeoutError,
                AsyncOpenAI,
            )
        except ImportError:
            raise SynthesisError(
                "provider_failed", "FreeModel synthesis requires the OpenAI Python SDK in the backend environment."
            ) from None

        context = build_synthesis_context(request, plan, evidence_by_question)
        try:
            async with AsyncOpenAI(
                api_key=self._api_key.get_secret_value(),
                base_url=FREEMODEL_BASE_URL,
                max_retries=0,
                timeout=self._timeout_seconds,
            ) as client:
                # Prompt JSON + local validation avoids FreeModel's documented
                # response_format fallback retry. No tools, search or embeddings.
                response = await client.chat.completions.create(
                    model=self._model,
                    messages=[
                        {"role": "system", "content": SYNTHESIS_INSTRUCTIONS},
                        {"role": "user", "content": context.payload},
                    ],
                    max_tokens=MAX_OUTPUT_TOKENS,
                    temperature=0.2,
                    stream=False,
                )
        except APITimeoutError:
            raise SynthesisError(
                "provider_timeout", "BuildProof stopped waiting for FreeModel synthesis. No retry was made."
            ) from None
        except APIStatusError as exc:
            raise _status_error(exc.status_code) from None
        except APIConnectionError:
            raise SynthesisError("provider_failed", "FreeModel could not be reached. No retry was made.") from None
        except (APIResponseValidationError, ValidationError, ValueError, TypeError):
            raise SynthesisError("invalid_provider_response", "FreeModel returned unreadable response data.") from None
        except APIError:
            raise SynthesisError("provider_failed", "FreeModel synthesis failed. No retry was made.") from None

        choices = getattr(response, "choices", None)
        if not choices:
            raise SynthesisError("invalid_provider_response", "FreeModel returned no usable answer.")
        choice = choices[0]
        if getattr(choice, "finish_reason", None) != "stop":
            raise SynthesisError(
                "invalid_provider_response", "FreeModel returned an incomplete or unusable answer. No retry was made."
            )
        text = getattr(getattr(choice, "message", None), "content", None)
        if not isinstance(text, str) or not text.strip():
            raise SynthesisError("invalid_provider_response", "FreeModel returned no usable answer.")
        # Never read, log or expose any reasoning_content field.
        usage = getattr(response, "usage", None)
        return SynthesisResult(
            draft=_parse_draft(text),
            evidence_by_question=context.evidence_by_question,
            provider="FreeModel",
            model=self._model,
            usage=TokenUsage(
                input_tokens=_reported_count(getattr(usage, "prompt_tokens", None)),
                output_tokens=_reported_count(getattr(usage, "completion_tokens", None)),
            ),
            input_bytes=context.input_bytes,
        )
