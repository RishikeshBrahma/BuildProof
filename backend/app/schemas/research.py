"""Schemas for the proposed BuildProof research API contract."""

from typing import Literal

from pydantic import AnyHttpUrl, BaseModel, ConfigDict, Field, field_validator


class Constraints(BaseModel):
    model_config = ConfigDict(extra="forbid")

    data_description: str | None = Field(default=None, max_length=240)
    data_size: str | None = Field(default=None, max_length=240)
    hardware: str | None = Field(default=None, max_length=240)
    budget: str | None = Field(default=None, max_length=240)
    deadline: str | None = Field(default=None, max_length=240)
    stack: str | None = Field(default=None, max_length=240)

    @field_validator("data_description", "data_size", "hardware", "budget", "deadline", "stack")
    @classmethod
    def strip_optional_values(cls, value: str | None) -> str | None:
        if value is None:
            return None
        normalized = value.strip()
        return normalized or None


class ResearchRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    question: str = Field(min_length=1, max_length=600)
    constraints: Constraints = Field(default_factory=Constraints)

    @field_validator("question")
    @classmethod
    def strip_question(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("Question must contain at least one non-space character.")
        return normalized


class RecommendedOption(BaseModel):
    name: str
    reason: str


class Alternative(BaseModel):
    name: str
    benefits: str
    tradeoffs: str


EvidenceStance = Literal["support", "challenge", "context"]
QuestionPurpose = Literal["options", "fit", "counterevidence"]
EvidenceState = Literal["adequate", "limited", "conflicting"]


class PlannedQuestion(BaseModel):
    id: str
    purpose: QuestionPurpose
    query: str


class ResearchPlan(BaseModel):
    questions: list[PlannedQuestion] = Field(min_length=1, max_length=4)


class DraftClaim(BaseModel):
    text: str
    stance: EvidenceStance
    evidence_ids: list[str] = Field(default_factory=list, max_length=8)
    uncertainty: str | None = None
    central: bool = False


class Claim(BaseModel):
    text: str
    stance: EvidenceStance
    evidence_ids: list[str] = Field(default_factory=list)
    uncertainty: str | None = None


class Source(BaseModel):
    id: str
    title: str
    url: AnyHttpUrl
    provider: str
    source_type: str | None = None
    date: str | None = None
    doi: str | None = None
    passage: str


class FirstExperiment(BaseModel):
    steps: list[str] = Field(min_length=1)
    expected_signal: str


class SynthesisDraft(BaseModel):
    decision_summary: str
    recommended_option: RecommendedOption
    alternatives: list[Alternative] = Field(max_length=2)
    claims: list[DraftClaim] = Field(max_length=16)
    first_experiment: FirstExperiment


class TraceEntry(BaseModel):
    stage: str
    provider: str | None = None
    route_id: str | None = None
    status: str
    note: str


class ResearchResponse(BaseModel):
    """A successful, evidence-grounded response returned by a configured backend."""

    brief_id: str
    decision_summary: str
    recommended_option: RecommendedOption
    alternatives: list[Alternative] = Field(max_length=2)
    claims: list[Claim]
    sources: list[Source]
    first_experiment: FirstExperiment
    trace: list[TraceEntry]


class ProviderUnavailable(BaseModel):
    status: Literal["error"] = "error"
    code: Literal["provider_not_configured"] = "provider_not_configured"
    message: str
    detail: str


class ProviderFailure(BaseModel):
    status: Literal["error"] = "error"
    code: Literal[
        "provider_auth_failed",
        "provider_quota_exceeded",
        "provider_timeout",
        "provider_failed",
        "invalid_provider_response",
    ]
    message: str
