import type { SavedBrief } from './types'

const storageKey = 'buildproof.savedBriefs.v1'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function hasText(value: unknown, ...keys: string[]) {
  return isRecord(value) && keys.every(key => typeof value[key] === 'string' && value[key].trim())
}

// Check nested content before rendering snapshots from older or damaged browser data.
function isSavedBrief(value: unknown): value is SavedBrief {
  if (!isRecord(value) || typeof value.savedAt !== 'number' || !Number.isFinite(new Date(value.savedAt).getTime())) return false
  const { brief } = value
  if (!isRecord(brief) || !hasText(brief, 'brief_id', 'title')) return false
  const { input, recommended_option, alternatives, evidence, uncertainty, first_experiment } = brief

  return isRecord(input) && hasText(input, 'question') &&
    isRecord(input.constraints) && Object.values(input.constraints).every(v => typeof v === 'string') &&
    hasText(recommended_option, 'name', 'reason', 'tradeoffs') &&
    Array.isArray(alternatives) && alternatives.every(a => hasText(a, 'name', 'benefits', 'tradeoffs')) &&
    Array.isArray(evidence) && evidence.every(e =>
      isRecord(e) && (e.stance === 'Supports' || e.stance === 'Challenges') && hasText(e, 'title', 'passage') &&
      (e.source === undefined || (isRecord(e.source) && hasText(e.source, 'name', 'url')))) &&
    typeof uncertainty === 'string' &&
    isRecord(first_experiment) && hasText(first_experiment, 'expected_signal') &&
    Array.isArray(first_experiment.steps) && first_experiment.steps.every(step => typeof step === 'string')
}

function readEntries() {
  const raw = window.localStorage.getItem(storageKey)
  if (raw === null) return { entries: [], warning: '' }

  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    data = null
  }
  const entries = Array.isArray(data) ? data.filter(isSavedBrief) : []
  const damaged = !Array.isArray(data) || data.length !== entries.length
  return { entries, warning: damaged ? 'Some saved data was unreadable. Only valid briefs are shown.' : '' }
}

export function loadLibrary() {
  try {
    return readEntries()
  } catch {
    return { entries: [] as SavedBrief[], warning: 'Browser storage is unavailable. You can still explore the demos.' }
  }
}

// Read again on explicit actions so another tab's saves are included. Let the UI
// report write failures without treating a failed operation as a successful one.
export function updateLibrary(change: { save: SavedBrief } | { remove: string }) {
  const { entries } = readEntries()
  const id = 'save' in change ? change.save.brief.brief_id : change.remove
  const next = entries.filter(entry => entry.brief.brief_id !== id)
  if ('save' in change) next.unshift(change.save)
  if (next.length) window.localStorage.setItem(storageKey, JSON.stringify(next))
  else window.localStorage.removeItem(storageKey)
  return { entries: next, warning: '' }
}
