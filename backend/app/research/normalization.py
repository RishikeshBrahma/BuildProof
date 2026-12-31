"""Normalize typed source records and deduplicate their passages."""

import hashlib
import re
from urllib.parse import urlsplit, urlunsplit

from ..schemas import Source

MAX_PASSAGE_CHARS = 1_800
PASSAGE_OVERLAP_CHARS = 180


def _canonical_url(value: str) -> str:
    parts = urlsplit(value)
    if parts.username or parts.password:
        raise ValueError("Source URLs must not contain embedded credentials.")

    host = (parts.hostname or "").lower()
    if parts.port and not ((parts.scheme == "https" and parts.port == 443) or (parts.scheme == "http" and parts.port == 80)):
        host = f"{host}:{parts.port}"
    path = re.sub(r"/+$", "", parts.path) or "/"
    return urlunsplit((parts.scheme.lower(), host, path, parts.query, ""))


def _passage_chunks(passage: str) -> list[str]:
    normalized = " ".join(passage.split())
    if not normalized:
        return [""]
    if len(normalized) <= MAX_PASSAGE_CHARS:
        return [normalized]

    chunks: list[str] = []
    start = 0
    while start < len(normalized):
        end = min(start + MAX_PASSAGE_CHARS, len(normalized))
        if end < len(normalized):
            boundary = normalized.rfind(" ", start + MAX_PASSAGE_CHARS // 2, end)
            if boundary > start:
                end = boundary
        chunk = normalized[start:end].strip()
        if chunk:
            chunks.append(chunk)
        if end == len(normalized):
            break
        start = max(start + 1, end - PASSAGE_OVERLAP_CHARS)
    return chunks


def normalize_sources(sources: list[Source], *, max_sources: int = 12) -> list[Source]:
    """Assign stable passage IDs, preserve metadata, and collapse exact repeats.

    Provider adapters must map their verified output schema into ``Source`` before
    calling this function. This module intentionally assumes no provider JSON shape.
    """
    normalized: list[Source] = []
    positions: dict[tuple[str, str, str], int] = {}

    for source in sources:
        try:
            canonical_url = _canonical_url(str(source.url))
        except ValueError:
            continue

        for passage in _passage_chunks(source.passage):
            provider = source.provider.strip()
            identity = (provider.casefold(), canonical_url, passage.casefold())
            if identity in positions:
                index = positions[identity]
                current = normalized[index]
                normalized[index] = current.model_copy(
                    update={
                        "source_type": current.source_type or source.source_type,
                        "date": current.date or source.date,
                        "title": current.title or source.title,
                    }
                )
                continue

            digest = hashlib.sha256("\x1f".join(identity).encode("utf-8")).hexdigest()[:20]
            record = source.model_copy(update={"id": f"src_{digest}", "passage": passage})
            positions[identity] = len(normalized)
            normalized.append(record)
            if len(normalized) >= max_sources:
                return normalized

    return normalized
