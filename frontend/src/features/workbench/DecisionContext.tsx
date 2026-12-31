import { useRef, useState, type FormEvent } from 'react'
import { Badge } from '../../components/ui/Badge'
import { Icon, type IconName } from '../../components/ui/Icon'
import { Panel } from '../../components/ui/Panel'
import { demoBriefs } from './fixtures'
import type { ResearchApiErrorKind } from './api'
import type { Constraints, DecisionInput } from './types'

const fields: { key: keyof Constraints; label: string; hint: string; icon: IconName }[] = [
  { key: 'data_description', label: 'Data', hint: 'Type and amount', icon: 'database' },
  { key: 'hardware', label: 'Hardware', hint: 'RAM, CPU or GPU', icon: 'chip' },
  { key: 'budget', label: 'Budget', hint: 'Spending limit', icon: 'wallet' },
  { key: 'deadline', label: 'Deadline', hint: 'Time until your demo', icon: 'clock' },
  { key: 'stack', label: 'Current stack', hint: 'Languages, tools or frameworks', icon: 'layers' },
]

const example = demoBriefs[0].input.question
const questionLimit = 600

function questionError(question: string) {
  if (!question.trim()) return 'Enter the technical decision you need to make.'
  if (!/[\p{L}\p{N}]/u.test(question)) return 'Describe your decision in words, such as which approaches you want to compare.'
  if (question.length > questionLimit) return 'Shorten your question to 600 characters or fewer.'
  return ''
}

type FormProps = {
  draft: DecisionInput
  submitting: boolean
  error: { kind: ResearchApiErrorKind; message: string } | null
  onChange: (draft: DecisionInput) => void
  onSubmit: (input: DecisionInput) => void | Promise<void>
}

export function DecisionForm({ draft, submitting, error: apiError, onChange, onSubmit }: FormProps) {
  const questionRef = useRef<HTMLTextAreaElement>(null)
  const [attempted, setAttempted] = useState(false)
  const error = attempted || draft.question.length > questionLimit ? questionError(draft.question) : ''

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAttempted(true)
    if (questionError(draft.question)) {
      questionRef.current?.focus()
      return
    }

    const constraints: Constraints = {}
    for (const { key } of fields) {
      const value = draft.constraints[key]?.trim()
      if (value) constraints[key] = value
    }
    void onSubmit({ question: draft.question.trim(), constraints })
  }

  function useExample() {
    onChange({ ...draft, question: example })
    questionRef.current?.focus()
  }

  return (
    <Panel id="decision-context" title="Start with a decision." eyebrow="01 / The question" className="context-panel">
      <form noValidate onSubmit={handleSubmit} autoComplete="off" aria-busy={submitting}>
        <div className="field-heading">
          <label htmlFor="question">Decision question <span>(required)</span></label>
          <span className="mono" id="question-length">{draft.question.length} / {questionLimit}</span>
        </div>
        <textarea
          id="question" name="question" ref={questionRef} rows={3} required
          disabled={submitting}
          placeholder="Which approach should we use for our project?"
          value={draft.question}
          onChange={event => onChange({ ...draft, question: event.target.value })}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'question-error question-length' : 'question-help question-length'}
        />
        {error && <p id="question-error" className="inline-error" role="alert"><Icon name="warning" />{error}</p>}
        <div className="example-question">
          <p id="question-help"><strong>Demo question</strong> {example}</p>
          {!draft.question.trim() && <button type="button" className="text-action" onClick={useExample}>Use example</button>}
        </div>
        <fieldset className="constraints">
          <legend>Project constraints <span>(optional)</span></legend>
          <p>Leave anything you don’t know blank.</p>
          <div className="constraint-grid">
            {fields.map(({ key, label, icon, hint }) => (
              <label className="input-field" key={key}>
                <span><Icon name={icon} />{label}</span>
                <input
                  type="text" name={key} placeholder={hint} maxLength={240}
                  disabled={submitting}
                  value={draft.constraints[key] ?? ''}
                  onChange={event => onChange({
                    ...draft,
                    constraints: { ...draft.constraints, [key]: event.target.value },
                  })}
                />
              </label>
            ))}
          </div>
        </fieldset>
        <div className="context-panel__footer">
          <span className="subtle-note"><Icon name="info" />Uses the configured BuildProof API. Demo briefs stay separate.</span>
          <button className="button button--primary" type="submit" disabled={submitting}>
            {submitting ? 'Sending request…' : 'Run live research'}<Icon name="arrow" />
          </button>
        </div>
        {submitting && <p className="request-status" role="status" aria-live="polite">Submitting your decision to the BuildProof API…</p>}
        {apiError && <p className={apiError.kind === 'provider_not_configured' ? 'provider-notice' : 'inline-error'} role="alert">
          <Icon name={apiError.kind === 'provider_not_configured' ? 'info' : 'warning'} />{apiError.message}
        </p>}
      </form>
    </Panel>
  )
}

type SummaryProps = {
  input: DecisionInput
  demo: boolean
  live?: boolean
  onEdit: () => void
  onReset: () => void
}

export function DecisionSummary({ input, demo, live = false, onEdit, onReset }: SummaryProps) {
  return (
    <Panel id="decision-context" title={demo ? 'Example project' : 'Your decision'} eyebrow="01 / The question"
      accessory={demo
        ? <Badge tone="amber">Demo data</Badge>
        : live
          ? <Badge tone="cyan">API response</Badge>
          : input.question === example
            ? <Badge tone="amber">Demo question</Badge>
            : <Badge tone="cyan">Local preview</Badge>}
      className="context-panel">
      <div className="question-preview">
        <blockquote>{input.question}</blockquote>
        <p>{demo
          ? 'This example uses its own constraints. Your draft stays separate.'
          : live
            ? 'These are the inputs sent with the API request that returned the brief.'
            : 'Your inputs stay in this tab. No research has run.'}</p>
      </div>
      <dl className="constraint-grid summary-grid">
        {fields.map(({ key, label, icon }) => (
          <div className="constraint" key={key}>
            <dt><Icon name={icon} />{label}</dt>
            <dd>{input.constraints[key] || 'Unspecified'}</dd>
          </div>
        ))}
      </dl>
      <div className="context-panel__footer">
        <button type="button" className="button button--secondary" onClick={onEdit}>
          {demo ? 'Back to my inputs' : 'Edit question and constraints'}
        </button>
        <button type="button" className="text-action" onClick={onReset}>Start new decision</button>
      </div>
    </Panel>
  )
}
