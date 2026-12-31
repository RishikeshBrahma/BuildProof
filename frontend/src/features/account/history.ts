import type { SupabaseClient } from '@supabase/supabase-js'
import { isResearchResponse } from '../workbench/api'
import type { DecisionInput } from '../workbench/types'
import type { ResearchResponse, ResearchConstraints } from '../workbench/apiTypes'
import type { Database, Json, ResearchRunRow } from './database.types'

export type SavedResearchRun = {
  id: string
  created_at: string
  question: string
  constraints: ResearchConstraints
  result: ResearchResponse
}

type Client = SupabaseClient<Database>

export async function saveResearchRun(client: Client, userId: string, input: DecisionInput, result: ResearchResponse) {
  const { data, error } = await client.from('research_runs').insert({
    user_id: userId,
    question: input.question,
    constraints: input.constraints as unknown as Json,
    result: result as unknown as Json,
  }).select('id').single()
  if (error) throw historyError('save this finding', error.code)
  return data.id
}

export async function listResearchRuns(client: Client, userId: string): Promise<SavedResearchRun[]> {
  const { data, error } = await client
    .from('research_runs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) throw historyError('load My Findings', error.code)
  const parsed = (data ?? []).map(toSavedResearchRun)
  if (parsed.some(item => item === null)) {
    throw new Error('A saved finding has an unreadable result and could not be opened.')
  }
  return parsed as SavedResearchRun[]
}

export async function deleteResearchRun(client: Client, userId: string, id: string) {
  const { data, error } = await client
    .from('research_runs')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
    .select('id')
  if (error) throw historyError('delete this finding', error.code)
  return (data ?? []).length > 0
}

function historyError(action: string, code: string) {
  if (code === 'PGRST205' || code === '42P01') {
    return new Error(`Could not ${action}. The research_runs table is unavailable. Check the SQL setup in your configured Supabase project.`)
  }
  if (code === '42501' || code === 'PGRST301') {
    return new Error(`Could not ${action}. Check your sign-in session and the table’s owner permissions in Supabase.`)
  }
  return new Error(`Could not ${action}. Check the Supabase connection and try again.`)
}

function toSavedResearchRun(row: ResearchRunRow): SavedResearchRun | null {
  if (!isResearchResponse(row.result)) return null
  return {
    id: row.id,
    created_at: row.created_at,
    question: row.question,
    constraints: parseConstraints(row.constraints),
    result: row.result,
  }
}

function parseConstraints(value: Json): ResearchConstraints {
  if (!isRecord(value)) return {}
  const keys: (keyof ResearchConstraints)[] = [
    'data_description', 'data_size', 'hardware', 'budget', 'deadline', 'stack',
  ]
  const constraints: ResearchConstraints = {}
  for (const key of keys) {
    const item = value[key]
    if (typeof item === 'string' || item === null) constraints[key] = item
  }
  return constraints
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

