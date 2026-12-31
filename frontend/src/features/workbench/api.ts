import type {
  ProviderFailureResponse,
  ProviderNotConfiguredResponse,
  ResearchRequest,
  ResearchResponse,
} from './apiTypes'

export type ResearchApiErrorKind =
  | 'timeout'
  | 'network'
  | 'invalid_response'
  | 'provider_not_configured'
  | 'provider_error'
  | 'request_rejected'

export class ResearchApiError extends Error {
  constructor(readonly kind: ResearchApiErrorKind, message: string) {
    super(message)
    this.name = 'ResearchApiError'
  }
}

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:8000').replace(/\/+$/, '')
const requestTimeoutMs = 60_000

export async function createResearchBrief(request: ResearchRequest): Promise<ResearchResponse> {
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), requestTimeoutMs)

  try {
    let response: Response
    try {
      response = await fetch(`${apiBaseUrl}/api/v1/research`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
        signal: controller.signal,
      })
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new ResearchApiError('timeout', 'The BuildProof API request timed out. Try again when the API is available.')
      }
      throw new ResearchApiError('network', 'Could not reach the BuildProof API. Check its address and availability.')
    }

    let payload: unknown
    try {
      payload = await response.json()
    } catch (error) {
      if (controller.signal.aborted || (error instanceof DOMException && error.name === 'AbortError')) {
        throw new ResearchApiError('timeout', 'The BuildProof API request timed out. Try again when the API is available.')
      }
      if (response.ok) {
        throw new ResearchApiError('invalid_response', 'The BuildProof API returned an unreadable response. No demo brief was substituted.')
      }
      if (response.status === 422) {
        throw new ResearchApiError('request_rejected', 'The BuildProof API rejected the request. Review the question and constraints.')
      }
      throw new ResearchApiError('provider_error', 'The BuildProof API returned an error. No demo brief was substituted.')
    }

    if (!response.ok) throw errorFromResponse(payload, response.status)
    if (!isResearchResponse(payload)) {
      throw new ResearchApiError('invalid_response', 'The BuildProof API response did not match the research contract. No demo brief was substituted.')
    }
    return payload
  } finally {
    window.clearTimeout(timeout)
  }
}

function errorFromResponse(payload: unknown, status: number) {
  if (isProviderNotConfigured(payload)) {
    return new ResearchApiError(
      'provider_not_configured',
      'Live research is unavailable because no research provider is configured. No demo brief was substituted.',
    )
  }
  if (isProviderFailure(payload)) {
    if (payload.code === 'provider_timeout') {
      return new ResearchApiError('timeout', 'The research provider timed out. No demo brief was substituted.')
    }
    if (payload.code === 'invalid_provider_response') {
      return new ResearchApiError('invalid_response', 'The research provider returned an invalid response. No demo brief was substituted.')
    }
    return new ResearchApiError('provider_error', `${payload.message} No demo brief was substituted.`)
  }
  if (status === 422) {
    return new ResearchApiError('request_rejected', 'The BuildProof API rejected the request. Review the question and constraints.')
  }
  return new ResearchApiError('provider_error', 'The BuildProof API could not complete live research. No demo brief was substituted.')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isText(value: unknown): value is string {
  return typeof value === 'string'
}

function isTextArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isText)
}

function isResearchResponse(value: unknown): value is ResearchResponse {
  if (!isRecord(value) || !isText(value.brief_id) || !isText(value.decision_summary)) return false
  const recommendation = value.recommended_option
  if (!isRecord(recommendation) || !isText(recommendation.name) || !isText(recommendation.reason)) return false
  if (!Array.isArray(value.alternatives) || value.alternatives.length > 2 || !value.alternatives.every(option =>
    isRecord(option) && isText(option.name) && isText(option.benefits) && isText(option.tradeoffs))) return false
  if (!Array.isArray(value.claims) || !value.claims.every(claim =>
    isRecord(claim) && isText(claim.text) &&
    (claim.stance === 'support' || claim.stance === 'challenge' || claim.stance === 'context') &&
    isTextArray(claim.evidence_ids) && (claim.uncertainty === undefined || claim.uncertainty === null || isText(claim.uncertainty)))) return false
  if (!Array.isArray(value.sources) || !value.sources.every(source =>
    isRecord(source) && isText(source.id) && isText(source.title) && isHttpUrl(source.url) && isText(source.provider) &&
    isText(source.passage) && (source.source_type === undefined || source.source_type === null || isText(source.source_type)) &&
    (source.date === undefined || source.date === null || isText(source.date)) &&
    (source.doi === undefined || source.doi === null || isText(source.doi)))) return false
  const experiment = value.first_experiment
  if (!isRecord(experiment) || !isTextArray(experiment.steps) || experiment.steps.length === 0 || !isText(experiment.expected_signal)) return false
  return Array.isArray(value.trace) && value.trace.every(item =>
    isRecord(item) && isText(item.stage) && isText(item.status) && isText(item.note) &&
    (item.provider === undefined || item.provider === null || isText(item.provider)) &&
    (item.route_id === undefined || item.route_id === null || isText(item.route_id)))
}

function isHttpUrl(value: unknown): value is string {
  if (!isText(value)) return false
  try {
    const url = new URL(value)
    return (url.protocol === 'http:' || url.protocol === 'https:') && !url.username && !url.password
  } catch {
    return false
  }
}

function isProviderNotConfigured(value: unknown): value is ProviderNotConfiguredResponse {
  return isRecord(value) && value.status === 'error' && value.code === 'provider_not_configured' &&
    isText(value.message) && isText(value.detail)
}

function isProviderFailure(value: unknown): value is ProviderFailureResponse {
  if (!isRecord(value) || value.status !== 'error' || !isText(value.message)) return false
  return value.code === 'provider_auth_failed' || value.code === 'provider_quota_exceeded' ||
    value.code === 'provider_timeout' || value.code === 'provider_failed' || value.code === 'invalid_provider_response'
}
