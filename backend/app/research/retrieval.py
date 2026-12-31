"""Keyword and optional local-semantic retrieval over one run's passages."""

import math
import re
from collections import Counter
from collections.abc import Callable

from ..schemas import ResearchPlan, Source

TOKEN_RE = re.compile(r"[\w]+", re.UNICODE)
STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "can", "for", "from", "how", "in",
    "is", "it", "of", "on", "or", "should", "that", "the", "their", "this", "to", "what",
    "which", "with", "would",
}
RRF_CONSTANT = 60

SemanticSimilarity = Callable[[str, list[str]], list[float]]


def _tokens(text: str) -> list[str]:
    return [token.casefold() for token in TOKEN_RE.findall(text) if token.casefold() not in STOP_WORDS]


def _keyword_scores(query: str, passages: list[str]) -> list[float]:
    query_terms = set(_tokens(query))
    tokenized = [_tokens(passage) for passage in passages]
    if not query_terms or not any(tokenized):
        return [0.0] * len(passages)

    document_frequency = Counter(term for terms in tokenized for term in set(terms))
    count = len(tokenized)
    average_length = max(1.0, sum(map(len, tokenized)) / count)
    scores: list[float] = []
    for terms in tokenized:
        frequencies = Counter(terms)
        score = 0.0
        for term in query_terms:
            frequency = frequencies[term]
            if not frequency:
                continue
            inverse_frequency = math.log(1 + (count - document_frequency[term] + 0.5) / (document_frequency[term] + 0.5))
            denominator = frequency + 1.2 * (1 - 0.75 + 0.75 * len(terms) / average_length)
            score += inverse_frequency * frequency * 2.2 / denominator
        scores.append(score)
    return scores


def retrieve_per_question(
    plan: ResearchPlan,
    sources: list[Source],
    *,
    per_question_limit: int = 4,
    semantic_similarity: SemanticSimilarity | None = None,
) -> dict[str, list[Source]]:
    passages = [source.passage for source in sources]
    usable_indices = [index for index, passage in enumerate(passages) if passage]
    usable_passages = [passages[index] for index in usable_indices]
    results: dict[str, list[Source]] = {}

    for question in plan.questions:
        keyword_scores = _keyword_scores(question.query, usable_passages)
        keyword_order = [
            index for index in sorted(range(len(usable_passages)), key=lambda i: keyword_scores[i], reverse=True)
            if keyword_scores[index] > 0
        ]
        fused: dict[int, float] = {}
        for rank, index in enumerate(keyword_order[: per_question_limit * 2], start=1):
            fused[index] = fused.get(index, 0.0) + 1 / (RRF_CONSTANT + rank)

        if semantic_similarity is not None and usable_passages:
            similarities = semantic_similarity(question.query, usable_passages)
            if len(similarities) == len(usable_passages):
                semantic_order = sorted(
                    range(len(similarities)),
                    key=lambda index: similarities[index] if math.isfinite(similarities[index]) else -math.inf,
                    reverse=True,
                )
                for rank, index in enumerate(semantic_order[: per_question_limit * 2], start=1):
                    if math.isfinite(similarities[index]):
                        fused[index] = fused.get(index, 0.0) + 1 / (RRF_CONSTANT + rank)

        ordered = sorted(fused, key=fused.__getitem__, reverse=True)[:per_question_limit]
        results[question.id] = [sources[usable_indices[index]] for index in ordered]

    return results


def all_retrieved_ids(results: dict[str, list[Source]]) -> set[str]:
    return {source.id for sources in results.values() for source in sources}
