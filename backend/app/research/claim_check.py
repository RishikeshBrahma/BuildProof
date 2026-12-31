"""Citation validation and conservative evidence-state labeling."""

from dataclasses import dataclass

from ..schemas import Claim, EvidenceState, Source, SynthesisDraft
from .retrieval import all_retrieved_ids


@dataclass(frozen=True)
class EvidenceCheck:
    claims: list[Claim]
    state: EvidenceState
    unsupported_central_count: int
    invalid_reference_count: int


def _is_partial_material(source: Source) -> bool:
    source_type = (source.source_type or "").casefold()
    return any(label in source_type for label in ("snippet", "abstract", "search result", "metadata only"))


def check_claims(
    draft: SynthesisDraft,
    retrieved_by_question: dict[str, list[Source]],
    *,
    truncated_ids: set[str] | frozenset[str] = frozenset(),
) -> EvidenceCheck:
    retrieved_ids = all_retrieved_ids(retrieved_by_question)
    source_by_id = {source.id: source for sources in retrieved_by_question.values() for source in sources}
    unsupported_central = 0
    invalid_references = 0
    checked: list[Claim] = []
    central_stances: set[str] = set()
    central_claim_indices: set[int] = set()
    cites_truncated_passage = False

    for draft_claim in draft.claims:
        valid_ids = list(dict.fromkeys(item for item in draft_claim.evidence_ids if item in retrieved_ids))
        invalid_references += len(draft_claim.evidence_ids) - len(valid_ids)
        uncertainty = draft_claim.uncertainty
        stance = draft_claim.stance

        if draft_claim.central and not valid_ids:
            unsupported_central += 1
            stance = "context"
            uncertainty = "Central claim is not supported by a valid retrieved evidence ID; treat it as unresolved."
        elif not valid_ids:
            stance = "context"
            uncertainty = uncertainty or "No valid retrieved evidence ID is attached to this contextual claim."
        else:
            partial = any(_is_partial_material(source_by_id[item]) for item in valid_ids)
            if partial:
                caveat = "The cited material is an abstract or snippet, not necessarily full text."
                uncertainty = f"{uncertainty} {caveat}".strip() if uncertainty else caveat
            if truncated_ids.intersection(valid_ids):
                cites_truncated_passage = True
                caveat = "A cited passage was shortened for the synthesis budget; review the available source text."
                uncertainty = f"{uncertainty} {caveat}".strip() if uncertainty else caveat

        if draft_claim.central and valid_ids:
            central_stances.add(stance)
            central_claim_indices.add(len(checked))
        checked.append(
            Claim(
                text=draft_claim.text,
                stance=stance,
                evidence_ids=valid_ids,
                uncertainty=uncertainty,
            )
        )

    conflicting = "support" in central_stances and "challenge" in central_stances
    if conflicting:
        checked = [
            claim.model_copy(
                update={
                    "uncertainty": (
                        f"{claim.uncertainty} Evidence also contains a central claim on the opposing side."
                    ).strip()
                    if claim.uncertainty
                    else "Evidence also contains a central claim on the opposing side."
                }
            )
            if index in central_claim_indices
            else claim
            for index, claim in enumerate(checked)
        ]

    partial_only = bool(checked) and all(
        claim.uncertainty and "abstract or snippet" in claim.uncertainty for claim in checked if claim.evidence_ids
    )
    if conflicting:
        state: EvidenceState = "conflicting"
    elif unsupported_central or invalid_references or partial_only or cites_truncated_passage or not checked:
        state = "limited"
    else:
        state = "adequate"

    return EvidenceCheck(
        claims=checked,
        state=state,
        unsupported_central_count=unsupported_central,
        invalid_reference_count=invalid_references,
    )
