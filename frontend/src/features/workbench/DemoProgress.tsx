import { useEffect, useState } from 'react'
import { Badge } from '../../components/ui/Badge'
import { Icon } from '../../components/ui/Icon'
import { Panel } from '../../components/ui/Panel'

const stages = [
  { name: 'Check the question', detail: 'Your question passed the form checks.' },
  { name: 'Organize constraints', detail: 'Blank fields stay unspecified.' },
  { name: 'Show the preview', detail: 'Review your inputs and explore a separate example brief.' },
]

type Props = { onFinish: () => void; onCancel: () => void }

export function DemoProgress({ onFinish, onCancel }: Props) {
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (current === stages.length - 1) onFinish()
      else setCurrent(current + 1)
    }, 1100)
    return () => window.clearTimeout(timer)
  }, [current, onFinish])

  return (
    <Panel id="decision-context" title="Preparing your preview" eyebrow="01 / The question"
      accessory={<Badge tone="amber">Demo progress</Badge>} className="context-panel">
      <p className="panel-caption">This walkthrough runs in your browser. No research or source lookup takes place.</p>
      <ol className="progress-steps">
        {stages.map(({ name, detail }, index) => (
          <li key={name} aria-current={current === index ? 'step' : undefined}>
            <span className="progress-step-icon" aria-hidden="true">
              {index < current ? <Icon name="check" /> : index + 1}
            </span>
            <div><h3>{name}</h3><p>{detail}</p></div>
          </li>
        ))}
      </ol>
      <p role="status" className="subtle-note">Demo step {current + 1} of {stages.length} · {stages[current].name}</p>
      <div className="context-panel__footer">
        <button type="button" className="text-action" onClick={onCancel}>Back to editing</button>
        <button type="button" className="button button--secondary" onClick={onFinish}>Skip to preview</button>
      </div>
    </Panel>
  )
}
