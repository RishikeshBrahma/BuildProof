export type Constraints = {
  data_description?: string
  hardware?: string
  budget?: string
  deadline?: string
  stack?: string
}

export type DecisionInput = {
  question: string
  constraints: Constraints
}

// Sample notes have no URL, provider or citation. Keep them distinct from retrieved sources.
export type DemoBrief = {
  brief_id: string
  title: string
  input: DecisionInput
  recommended_option: { name: string; reason: string; tradeoffs: string }
  alternatives: { name: string; benefits: string; tradeoffs: string }[]
  evidence: { stance: 'Supports' | 'Challenges'; title: string; passage: string }[]
  uncertainty: string
  first_experiment: { steps: string[]; expected_signal: string }
}

export type SavedBrief = {
  brief: DemoBrief
  savedAt: number
}
