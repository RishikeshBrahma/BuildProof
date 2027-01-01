import type {
  ProviderFailureResponse,
  ProviderNotConfiguredResponse,
  ResearchRequest,
  ResearchResponse,
} from './apiTypes'

export type ResearchApiErrorKind =
  | 'timeout'
  | 'network'
  | 'cors'
  | 'configuration'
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

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() ||
  (import.meta.env.DEV ? 'http://127.0.0.1:8000' : window.location.origin)
const requestTimeoutMs = 60_000

export async function createResearchBrief(request: ResearchRequest): Promise<ResearchResponse> {
  const base = parseApiBaseUrl(apiBaseUrl)
  if (!base) {
    throw new ResearchApiError('configuration', 'Set VITE_API_BASE_URL to the BuildProof API origin in frontend/.env.local, then restart Vite.')
  }
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), requestTimeoutMs)

  try {
    let response: Response
    try {
      response = await fetch(new URL('/api/v1/research', base), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
        signal: controller.signal,
      })
    } catch {
      if (controller.signal.aborted) {
        throw new ResearchApiError('timeout', 'The BuildProof API request timed out. Try again when the API is available.')
      }
      throw await diagnoseConnection(base)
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
      throw errorFromResponse(null, response.status)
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

function parseApiBaseUrl(value: string) {
  try {
    const url = new URL(value)
    if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password &&
      url.pathname === '/' && !url.search && !url.hash) return url
  } catch {
    // Invalid user configuration is reported at submission.
  }
  return null
}

async function diagnoseConnection(base: URL) {
  // A rejected fetch cannot distinguish a browser policy failure from a network failure.
  // Probe the public health URL only. Never retry the research POST.
  const signal = AbortSignal.timeout(3_000)
  const health = new URL('/health', base)
  try {
    const response = await fetch(health, { signal, cache: 'no-store' })
    if (response.ok) {
      return new ResearchApiError('network', `The API health check passed at ${base.origin}, but the research POST returned no readable response. Check CORS for ${window.location.origin} (POST and Content-Type) and the FastAPI logs.`)
    }
    return new ResearchApiError('network', `The health check at ${base.origin} returned HTTP ${response.status}. Check that VITE_API_BASE_URL points to BuildProof’s FastAPI server.`)
  } catch {
    if (!signal.aborted && base.origin !== window.location.origin) {
      try {
        await fetch(health, { mode: 'no-cors', signal, cache: 'no-store' })
        return new ResearchApiError('cors', `The API host answered but the browser could not read its response. Check that FastAPI allows ${window.location.origin} in CORS and restart it if you change CORS settings.`)
      } catch {
        // An opaque response is only a diagnostic when the host can be reached.
      }
    }
  }
  return new ResearchApiError('network', `The browser could not reach the BuildProof API at ${base.origin}. Start FastAPI and check VITE_API_BASE_URL. If /health opens directly, check CORS for ${window.location.origin}.`)
}

function errorFromResponse(payload: unknown, status: number) {
  if (isProviderNotConfigured(payload)) {
    return new ResearchApiError(
      'provider_not_configured',
      `Live research is unavailable (HTTP ${status}). ${payload.detail}`,
    )
  }
  if (isProviderFailure(payload)) {
    if (payload.code === 'provider_timeout') {
      return new ResearchApiError('timeout', `The research provider timed out (HTTP ${status}).`)
    }
    if (payload.code === 'invalid_provider_response') {
      return new ResearchApiError('invalid_response', `The research provider returned an invalid response (HTTP ${status}).`)
    }
    return new ResearchApiError('provider_error', `${payload.message} (HTTP ${status})`)
  }
  if (status === 422) {
    return new ResearchApiError('request_rejected', 'The BuildProof API rejected the request (HTTP 422). Review the question and constraints.')
  }
  if (status === 404 || status === 405) {
    return new ResearchApiError('configuration', `POST /api/v1/research returned HTTP ${status}. Check that VITE_API_BASE_URL points to the BuildProof FastAPI server.`)
  }
  return new ResearchApiError('provider_error', `The BuildProof API could not complete live research (HTTP ${status}).`)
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

export function isResearchResponse(value: unknown): value is ResearchResponse {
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
