export type WorkbenchMode = 'intake' | 'demo' | 'live'

export type Constraints = {
  data_description?: string
  data_size?: string
  hardware?: string
  budget?: string
  deadline?: string
  stack?: string
}

export type DecisionInput = {
  question: string
  constraints: Constraints
}

// Sample notes stay distinct from retrieved sources. A real source link is optional and
// must come from a verified source record; demo fixtures intentionally omit it.
export type DemoEvidenceNote = {
  stance: 'Supports' | 'Challenges'
  title: string
  passage: string
  source?: { name: string; url: string }
}

export type DemoBrief = {
  brief_id: string
  title: string
  input: DecisionInput
  recommended_option: { name: string; reason: string; tradeoffs: string }
  alternatives: { name: string; benefits: string; tradeoffs: string }[]
  evidence: DemoEvidenceNote[]
  uncertainty: string
  first_experiment: { steps: string[]; expected_signal: string }
}

export type SavedBrief = {
  brief: DemoBrief
  savedAt: number
}
