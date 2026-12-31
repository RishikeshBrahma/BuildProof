"""Bounded direct Exa and OpenAlex adapters for one research run."""

import asyncio
import json
from collections.abc import Mapping
from typing import Any
from urllib.parse import urlsplit

import httpx
from pydantic import SecretStr, ValidationError

from ..schemas import ResearchPlan, ResearchRequest, Source
from .providers import ProviderNotConfigured, ProviderOutcome, ProviderRetrieval

EXA_SEARCH_URL = "https://api.exa.ai/search"
OPENALEX_WORKS_URL = "https://api.openalex.org/works"
MAX_PROVIDER_RESULTS = 3
MAX_QUERY_CHARS = 600
MAX_PASSAGE_CHARS = 1_800
MAX_RESPONSE_BYTES = 1_000_000


class DirectResearchProvider:
    """Make at most one bounded search request to each configured provider."""

    def __init__(
        self,
        exa_api_key: SecretStr | None,
        openalex_api_key: SecretStr | None,
        *,
        timeout_seconds: float = 10.0,
    ) -> None:
        self._exa_api_key = exa_api_key
        self._openalex_api_key = openalex_api_key
        self._timeout_seconds = timeout_seconds

    async def retrieve(
        self,
        request: ResearchRequest,
        plan: ResearchPlan,
        *,
        max_results_per_question: int,
        max_total_results: int,
        max_schema_corrections_per_call: int,
    ) -> ProviderRetrieval:
        del plan, max_results_per_question, max_schema_corrections_per_call
        exa_key = _secret_value(self._exa_api_key)
        openalex_key = _secret_value(self._openalex_api_key)
        if not exa_key and not openalex_key:
            raise ProviderNotConfigured(
                "Neither EXA_API_KEY nor OPENALEX_API_KEY is configured; research provider calls were skipped."
            )

        limit = max(1, min(MAX_PROVIDER_RESULTS, max_total_results))
        query = request.question.strip()[:MAX_QUERY_CHARS]
        timeout = httpx.Timeout(self._timeout_seconds)
        async with httpx.AsyncClient(timeout=timeout, follow_redirects=False) as client:
            exa_call = (
                self._exa_search(client, exa_key, query, limit)
                if exa_key
                else asyncio.sleep(0, result=_not_configured("Exa", "EXA_API_KEY"))
            )
            openalex_call = (
                self._openalex_search(client, openalex_key, query, limit)
                if openalex_key
                else asyncio.sleep(0, result=_not_configured("OpenAlex", "OPENALEX_API_KEY"))
            )
            results = await asyncio.gather(exa_call, openalex_call)

        outcomes = list(results)
        sources = [source for outcome in outcomes for source in outcome.sources]
        return ProviderRetrieval(
            sources=sources[:max_total_results],
            outcomes=[outcome.outcome for outcome in outcomes],
        )

    async def _exa_search(
        self,
        client: httpx.AsyncClient,
        api_key: str,
        query: str,
        limit: int,
    ) -> "_ProviderResult":
        status, payload, error = await _request_json(
            client,
            "POST",
            EXA_SEARCH_URL,
            headers={"Authorization": f"Bearer {api_key}"},
            json_body={
                "query": query,
                "type": "lite",
                "numResults": limit,
                "contents": {"highlights": True},
            },
        )
        if error:
            return _error_result("Exa", error)
        if status is not None and not 200 <= status < 300:
            return _http_error_result("Exa", status)
        if not isinstance(payload, Mapping) or not isinstance(payload.get("results"), list):
            return _invalid_result("Exa", "Exa returned an invalid search response; no retry was made.")

        raw_results = payload["results"][:limit]
        sources: list[Source] = []
        malformed_count = 0
        for item in raw_results:
            if not isinstance(item, Mapping):
                malformed_count += 1
                continue
            url = _http_url(item.get("url"))
            if not url:
                malformed_count += 1
                continue
            title = _text(item.get("title"), limit=500) or "Title not provided by Exa"
            highlights = item.get("highlights")
            if isinstance(highlights, list):
                passage = "\n".join(text for part in highlights if (text := _text(part)))
            else:
                passage = _text(highlights)
            passage = passage[:MAX_PASSAGE_CHARS]
            try:
                sources.append(
                    Source(
                        id="",
                        title=title,
                        url=url,
                        provider="Exa",
                        source_type=(
                            "web search result highlight" if passage else "web search result metadata"
                        ),
                        date=_text(item.get("publishedDate"), limit=80) or None,
                        passage=passage,
                    )
                )
            except ValidationError:
                malformed_count += 1

        if malformed_count and not sources:
            return _invalid_result("Exa", "Exa returned no usable source records; no retry was made.")
        if not sources:
            return _empty_result("Exa")
        return _ProviderResult(
            sources=sources,
            outcome=ProviderOutcome(
                provider="Exa",
                status="complete",
                note=(
                    f"HTTP {status}; one lite search returned {len(sources)} source record(s), "
                    f"limited to {limit}; no retry was made."
                ),
            ),
        )

    async def _openalex_search(
        self,
        client: httpx.AsyncClient,
        api_key: str,
        query: str,
        limit: int,
    ) -> "_ProviderResult":
        status, payload, error = await _request_json(
            client,
            "GET",
            OPENALEX_WORKS_URL,
            headers={"Authorization": f"Bearer {api_key}"},
            params={
                "search": query,
                "per-page": str(limit),
                "select": "id,display_name,doi,publication_year,primary_location,abstract_inverted_index",
            },
        )
        if error:
            return _error_result("OpenAlex", error)
        if status is not None and not 200 <= status < 300:
            return _http_error_result("OpenAlex", status)
        if not isinstance(payload, Mapping) or not isinstance(payload.get("results"), list):
            return _invalid_result("OpenAlex", "OpenAlex returned an invalid works response; no retry was made.")

        raw_results = payload["results"][:limit]
        sources: list[Source] = []
        malformed_count = 0
        for item in raw_results:
            if not isinstance(item, Mapping):
                malformed_count += 1
                continue
            landing_url = None
            location = item.get("primary_location")
            if isinstance(location, Mapping):
                landing_url = _http_url(location.get("landing_page_url"))
            url = landing_url or _http_url(item.get("id")) or _http_url(item.get("doi"))
            if not url:
                malformed_count += 1
                continue

            title = _text(item.get("display_name"), limit=500) or "Title not provided by OpenAlex"
            year_value = item.get("publication_year")
            year = str(year_value)[:4] if isinstance(year_value, (str, int)) else None
            doi = _text(item.get("doi"), limit=300) or None
            abstract = _abstract_text(item.get("abstract_inverted_index"))
            if abstract:
                passage = abstract[:MAX_PASSAGE_CHARS]
                source_type = "research abstract (not full text)"
            else:
                passage = f"OpenAlex metadata only. Title: {title}."
                if year:
                    passage += f" Publication year: {year}."
                passage += " Abstract unavailable in this response."
                source_type = "research metadata only (abstract unavailable)"

            try:
                sources.append(
                    Source(
                        id="",
                        title=title,
                        url=url,
                        provider="OpenAlex",
                        source_type=source_type,
                        date=year,
                        doi=doi,
                        passage=passage[:MAX_PASSAGE_CHARS],
                    )
                )
            except ValidationError:
                malformed_count += 1

        if malformed_count and not sources:
            return _invalid_result("OpenAlex", "OpenAlex returned no usable work records; no retry was made.")
        if not sources:
            return _empty_result("OpenAlex")
        return _ProviderResult(
            sources=sources,
            outcome=ProviderOutcome(
                provider="OpenAlex",
                status="complete",
                note=(
                    f"HTTP {status}; one works search returned {len(sources)} record(s), "
                    f"limited to {limit}; abstracts are not full text."
                ),
            ),
        )


class _ProviderResult:
    def __init__(self, sources: list[Source], outcome: ProviderOutcome) -> None:
        self.sources = sources
        self.outcome = outcome


async def _request_json(
    client: httpx.AsyncClient,
    method: str,
    url: str,
    *,
    headers: dict[str, str],
    json_body: dict[str, Any] | None = None,
    params: dict[str, str] | None = None,
) -> tuple[int | None, object | None, str | None]:
    try:
        async with client.stream(
            method,
            url,
            headers=headers,
            json=json_body,
            params=params,
        ) as response:
            if not 200 <= response.status_code < 300:
                return response.status_code, None, None
            body = bytearray()
            async for chunk in response.aiter_bytes():
                if len(body) + len(chunk) > MAX_RESPONSE_BYTES:
                    return response.status_code, None, "too_large"
                body.extend(chunk)
        payload = json.loads(body)
        return response.status_code, payload, None
    except httpx.TimeoutException:
        return None, None, "timeout"
    except httpx.HTTPError:
        return None, None, "transport"
    except (json.JSONDecodeError, UnicodeDecodeError, TypeError):
        return None, None, "invalid_json"


def _secret_value(secret: SecretStr | None) -> str:
    if secret is None:
        return ""
    return secret.get_secret_value().strip()


def _http_url(value: object) -> str | None:
    text = _text(value, limit=2_000)
    if not text:
        return None
    try:
        parts = urlsplit(text)
        if parts.scheme not in {"http", "https"} or not parts.hostname:
            return None
        if parts.username is not None or parts.password is not None:
            return None
    except ValueError:
        return None
    return text


def _text(value: object, *, limit: int = MAX_PASSAGE_CHARS) -> str:
    return value.strip()[:limit] if isinstance(value, str) else ""


def _abstract_text(value: object) -> str:
    if not isinstance(value, Mapping):
        return ""
    positioned: list[tuple[int, str]] = []
    for word, positions in value.items():
        if not isinstance(word, str) or not isinstance(positions, list):
            continue
        for position in positions:
            if type(position) is int and position >= 0:
                positioned.append((position, word))
                if len(positioned) >= 5_000:
                    break
        if len(positioned) >= 5_000:
            break
    positioned.sort(key=lambda item: item[0])
    return " ".join(word for _, word in positioned)[:MAX_PASSAGE_CHARS].strip()


def _not_configured(provider: str, setting: str) -> _ProviderResult:
    return _ProviderResult(
        sources=[],
        outcome=ProviderOutcome(
            provider=provider,
            status="not_configured",
            note=f"{setting} is not configured; this provider request was skipped.",
            error_code="provider_not_configured",
        ),
    )


def _empty_result(provider: str) -> _ProviderResult:
    return _ProviderResult(
        sources=[],
        outcome=ProviderOutcome(
            provider=provider,
            status="empty",
            note=f"{provider} returned no usable results.",
        ),
    )


def _invalid_result(provider: str, note: str) -> _ProviderResult:
    return _ProviderResult(
        sources=[],
        outcome=ProviderOutcome(
            provider=provider,
            status="invalid_response",
            note=note,
            error_code="invalid_provider_response",
        ),
    )


def _error_result(provider: str, error: str) -> _ProviderResult:
    if error == "timeout":
        return _failure(provider, "timeout", "provider_timeout", f"{provider} timed out; no retry was made.")
    if error == "too_large":
        return _failure(
            provider,
            "invalid_response",
            "invalid_provider_response",
            f"{provider} response exceeded the local size limit; no retry was made.",
        )
    if error == "invalid_json":
        return _failure(
            provider,
            "invalid_response",
            "invalid_provider_response",
            f"{provider} returned unreadable JSON; no retry was made.",
        )
    return _failure(provider, "failed", "provider_failed", f"{provider} could not be reached; no retry was made.")


def _http_error_result(provider: str, status: int) -> _ProviderResult:
    if status in (401, 403):
        return _failure(
            provider,
            "auth_failed",
            "provider_auth_failed",
            f"{provider} returned HTTP {status}; check its server-side credential and access.",
        )
    if status in (402, 429):
        return _failure(
            provider,
            "rate_limited",
            "provider_quota_exceeded",
            f"{provider} returned HTTP {status}; allowance or request rate is unavailable. No retry was made.",
        )
    if status in (408, 504):
        return _failure(provider, "timeout", "provider_timeout", f"{provider} returned HTTP {status}; no retry was made.")
    return _failure(provider, "failed", "provider_failed", f"{provider} returned HTTP {status}; no retry was made.")


def _failure(provider: str, status: str, error_code: str, note: str) -> _ProviderResult:
    return _ProviderResult(
        sources=[],
        outcome=ProviderOutcome(provider=provider, status=status, note=note, error_code=error_code),
    )
