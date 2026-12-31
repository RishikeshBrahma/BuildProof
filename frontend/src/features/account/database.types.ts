export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type ResearchRunRow = {
  id: string
  user_id: string
  created_at: string
  updated_at: string
  question: string
  constraints: Json
  result: Json
}

export type Database = {
  public: {
    Tables: {
      research_runs: {
        Row: ResearchRunRow
        Insert: {
          id?: string
          user_id: string
          created_at?: string
          updated_at?: string
          question: string
          constraints?: Json
          result: Json
        }
        Update: {
          question?: string
          constraints?: Json
          result?: Json
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

