import { Badge } from '../../components/ui/Badge'
import { Icon } from '../../components/ui/Icon'
import { Panel } from '../../components/ui/Panel'
import type { DemoBrief } from './types'

export function EvidencePanel({ brief }: { brief?: DemoBrief }) {
  if (brief) {
    return (
      <Panel id="evidence" title="Illustrative evidence" eyebrow="02 / The evidence space"
        accessory={<Badge tone="amber">Demo data</Badge>} className="evidence-panel">
        <div className="evidence-coverage" role="note">
          <Badge tone="amber" icon="warning">Partial illustrative sample</Badge>
          <p>These hypothetical notes show selected considerations only. No source records were retrieved, so this is not research evidence.</p>
        </div>
        {brief.evidence.map(note => (
          <details className="evidence-card" key={note.title}>
            <summary aria-label={`Open illustrative note: ${note.title}`}>
              {note.stance === 'Supports'
                ? <Badge tone="lime" icon="plus">Supports</Badge>
                : <Badge tone="coral" icon="challenge">Challenges</Badge>}
              <span>{note.title}</span>
            </summary>
            <p>{note.passage}</p>
            <span className="subtle-note">Demo data · Illustrative assumption</span>
            {note.source && isOpenableSource(note.source.url)
              ? <a className="source-link" href={note.source.url} target="_blank" rel="noreferrer">Open source: {note.source.name}</a>
              : <p className="source-unavailable">No external source link is available for this demo note.</p>}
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

function isOpenableSource(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}
