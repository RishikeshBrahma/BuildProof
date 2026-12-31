import { useState } from 'react'
import { Badge } from '../../components/ui/Badge'
import { Icon } from '../../components/ui/Icon'
import { Panel } from '../../components/ui/Panel'
import { demoBriefs, demoTrace } from './fixtures'
import type { DemoBrief } from './types'

type PickerProps = {
  primary: boolean
  disabled: boolean
  onOpen: (brief: DemoBrief) => void
}

export function DemoPicker({ primary, disabled, onOpen }: PickerProps) {
  const [choice, setChoice] = useState(demoBriefs[0])

  return (
    <Panel id="decision-brief" title="Explore a sample brief" eyebrow="03 / The decision brief"
      accessory={<Badge tone="amber">Demo data</Badge>} className="brief-panel">
      <div className="brief-empty">
        <span className="empty-icon"><Icon name="target" /></span>
        <h3>See how a decision<br />comes together.</h3>
        <p id="sample-note">Choose a prewritten example. Its recommendation is independent of your inputs.</p>
      </div>
      <fieldset className="demo-options" disabled={disabled}>
        <legend>Demo project</legend>
        {demoBriefs.map(brief => (
          <label key={brief.brief_id}>
            <input type="radio" name="scenario" checked={choice === brief} onChange={() => setChoice(brief)} />
            {brief.title}
          </label>
        ))}
      </fieldset>
      <button type="button" className={primary ? 'button button--primary' : 'button button--secondary'}
        disabled={disabled} onClick={() => onOpen(choice)} aria-describedby="sample-note">
        Load demo brief<Icon name="arrow" />
      </button>
      <ul className="brief-outline" aria-label="Demo contents">
        <li><Icon name="check" />Recommendation and trade-offs</li>
        <li><Icon name="layers" />Illustrative evidence and gaps</li>
        <li><Icon name="compass" />One small first experiment</li>
      </ul>
    </Panel>
  )
}

type BriefProps = {
  brief: DemoBrief
  saved: boolean
  onSave: () => void
  error: string
}

export function BriefPanel({ brief, saved, onSave, error }: BriefProps) {
  const [copyState, setCopyState] = useState<{ briefId: string; status: 'copied' | 'failed' } | null>(null)
  const recommendation = brief.recommended_option
  const copyStatus = copyState?.briefId === brief.brief_id ? copyState.status : null

  async function copyBrief() {
    const text = [
      `BuildProof illustrative demo brief: ${brief.title}`,
      `Decision: ${brief.input.question}`,
      `Recommendation: ${recommendation.name}`,
      recommendation.reason,
      `Trade-off: ${recommendation.tradeoffs}`,
      'Alternatives:',
      ...brief.alternatives.flatMap(option => [`- ${option.name}: ${option.benefits}`, `  Trade-off: ${option.tradeoffs}`]),
      `Uncertainty: ${brief.uncertainty}`,
      `First experiment: ${brief.first_experiment.steps.join(' ')}`,
      `Expected signal: ${brief.first_experiment.expected_signal}`,
      'Evidence notes are illustrative only. No external sources were retrieved.',
    ].join('\n')

    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(text)
      setCopyState({ briefId: brief.brief_id, status: 'copied' })
    } catch {
      setCopyState({ briefId: brief.brief_id, status: 'failed' })
    }
  }

  return (
    <Panel id="decision-brief" title="Demo recommendation" eyebrow="03 / The decision brief"
      accessory={<Badge tone="amber">Illustrative demo data</Badge>} className="brief-panel">
      <div className="recommendation">
        <h3>{recommendation.name}</h3>
        <p>{recommendation.reason}</p>
        <p><strong>Trade-off</strong> · {recommendation.tradeoffs}</p>
      </div>
      <h3>Alternatives</h3>
      <ul className="alternatives">
        {brief.alternatives.map(option => (
          <li key={option.name}>
            <h4>{option.name}</h4>
            <p>{option.benefits}</p>
            <p><strong>Trade-off</strong> · {option.tradeoffs}</p>
          </li>
        ))}
      </ul>
      <div className="uncertainty">
        <h3><Icon name="warning" />What’s uncertain</h3>
        <p>{brief.uncertainty}</p>
      </div>
      <div className="save-area">
        <div className="brief-actions">
          {!saved && (
            <button type="button" className="button button--primary" onClick={onSave}>
              <Icon name="bookmark" />Save brief
            </button>
          )}
          <button type="button" className="button button--secondary" onClick={copyBrief}>
            <Icon name="copy" />Copy brief
          </button>
        </div>
        <p role="status">
          {saved
            ? <><Icon name="check" />Saved in this browser · <a href="#saved-briefs">View saved briefs</a></>
            : 'Save an illustrative copy in this browser.'}
        </p>
        {copyStatus === 'copied' && <p role="status">Demo brief copied to the clipboard.</p>}
        {copyStatus === 'failed' && <p className="inline-error" role="alert">Could not copy the brief. Check browser clipboard permissions.</p>}
        {error && <p className="inline-error" role="alert">{error}</p>}
      </div>
    </Panel>
  )
}

export function ExperimentPanel({ brief }: { brief: DemoBrief }) {
  return (
    <Panel id="experiment" title="First experiment" eyebrow="04 / Try it out"
      accessory={<Badge tone="amber">Demo data</Badge>} className="experiment-panel">
      <ol className="guide-steps">
        {brief.first_experiment.steps.map((step, index) => (
          <li key={index}><span className="guide-step-number">0{index + 1}</span><p>{step}</p></li>
        ))}
      </ol>
      <div className="signal-note">
        <h3>What to look for</h3>
        <p>{brief.first_experiment.expected_signal}</p>
      </div>
      <details className="run-trace">
        <summary>Demo run trace</summary>
        <p>This is a local walkthrough of prewritten demo data.</p>
        <ol>
          {demoTrace.map(item => (
            <li key={item.stage}><strong>{item.stage}</strong> · {item.note}</li>
          ))}
        </ol>
      </details>
    </Panel>
  )
}
