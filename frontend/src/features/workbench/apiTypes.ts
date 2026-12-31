// These types mirror backend/app/schemas/research.py. They stay separate from
// DemoBrief so live source records can never be mistaken for demo notes.
export type ResearchConstraints = {
  data_description?: string | null
  data_size?: string | null
  hardware?: string | null
  budget?: string | null
  deadline?: string | null
  stack?: string | null
}

export type ResearchRequest = {
  question: string
  constraints?: ResearchConstraints
}

export type ResearchClaim = {
  text: string
  stance: 'support' | 'challenge' | 'context'
  evidence_ids: string[]
  uncertainty?: string | null
}

export type ResearchSource = {
  id: string
  title: string
  url: string
  provider: string
  source_type?: string | null
  date?: string | null
  doi?: string | null
  passage: string
}

export type ResearchTraceEntry = {
  stage: string
  provider?: string | null
  route_id?: string | null
  status: string
  note: string
}

export type ResearchResponse = {
  brief_id: string
  decision_summary: string
  recommended_option: { name: string; reason: string }
  alternatives: { name: string; benefits: string; tradeoffs: string }[]
  claims: ResearchClaim[]
  sources: ResearchSource[]
  first_experiment: { steps: string[]; expected_signal: string }
  trace: ResearchTraceEntry[]
}

export type ProviderNotConfiguredResponse = {
  status: 'error'
  code: 'provider_not_configured'
  message: string
  detail: string
}

export type ProviderFailureResponse = {
  status: 'error'
  code:
    | 'provider_auth_failed'
    | 'provider_quota_exceeded'
    | 'provider_timeout'
    | 'provider_failed'
    | 'invalid_provider_response'
  message: string
}
