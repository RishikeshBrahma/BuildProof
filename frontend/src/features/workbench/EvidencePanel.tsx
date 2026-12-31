import { Badge } from '../../components/ui/Badge'
import { Icon } from '../../components/ui/Icon'
import { Panel } from '../../components/ui/Panel'
import type { DemoBrief } from './types'

export function EvidencePanel({ brief }: { brief?: DemoBrief }) {
  if (brief) {
    return (
      <Panel id="evidence" title="Illustrative evidence" eyebrow="02 / The evidence space"
        accessory={<Badge tone="amber">Demo data</Badge>} className="evidence-panel">
        <p className="panel-caption">These hypothetical examples show both sides of the recommendation. No documents or external sources were retrieved.</p>
        {brief.evidence.map(note => (
          <details className="evidence-card" key={note.title}>
            <summary>
              {note.stance === 'Supports'
                ? <Badge tone="lime" icon="plus">Supports</Badge>
                : <Badge tone="coral" icon="challenge">Challenges</Badge>}
              <span>{note.title}</span>
            </summary>
            <p>{note.passage}</p>
            <span className="subtle-note">Demo data · Illustrative assumption</span>
          </details>
        ))}
      </Panel>
    )
  }

  return (
    <Panel id="evidence" title="Room for the evidence." eyebrow="02 / The evidence space"
      accessory={<Badge icon="layers">Demo only</Badge>} className="evidence-panel">
      <div className="evidence-empty">
        <div className="source-stack" aria-hidden="true"><span /><span /><span><Icon name="layers" /></span></div>
        <div>
          <h3>Good decisions need both sides.</h3>
          <p>Load a demo brief to explore sample arguments for and against a recommendation.</p>
        </div>
      </div>
      <div className="evidence-legend">
        <span className="mono">EVIDENCE LABELS</span>
        <div className="evidence-legend__badges">
          <Badge tone="lime" icon="plus">Supports</Badge>
          <Badge tone="coral" icon="challenge">Challenges</Badge>
          <Badge tone="amber" icon="warning">Mixed / limited</Badge>
          <Badge tone="cyan" icon="info">Context</Badge>
        </div>
      </div>
    </Panel>
  )
}
