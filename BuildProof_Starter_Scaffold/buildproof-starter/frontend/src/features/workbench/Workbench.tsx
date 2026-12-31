import { Badge } from '../../components/ui/Badge'
import { Icon, type IconName } from '../../components/ui/Icon'
import { Panel } from '../../components/ui/Panel'

// Display-only example from the product brief. This is not a research result
// or an API response; no application contract or provider data is fabricated.
const exampleConstraints: { label: string; value: string; icon: IconName }[] = [
  { label: 'Data', value: '3,000 PDFs', icon: 'database' },
  { label: 'Hardware', value: '16 GB laptop', icon: 'chip' },
  { label: 'Budget', value: 'No paid APIs', icon: 'wallet' },
  { label: 'Deadline', value: '36 hours', icon: 'clock' },
]

export function Workbench() {
  return (
    <div className="workbench" id="workbench" tabIndex={-1}>
      <header className="page-heading">
        <div>
          <p className="eyebrow page-heading__eyebrow"><span aria-hidden="true" /> Research decision workbench</p>
          <h1>A useful decision,<br /><span>in one place.</span></h1>
          <p className="page-heading__description">Find a feasible path from your next big idea.<br className="desktop-break" /> Keep your constraints close and the evidence closer.</p>
        </div>
        <div className="signal-diagram" aria-hidden="true">
          <span className="signal-diagram__label mono">FROM QUESTION TO CLARITY</span>
          <div className="signal-diagram__track">
            <span className="signal-node"><Icon name="compass" /></span>
            <span className="signal-line" />
            <span className="signal-node signal-node--center"><Icon name="layers" /></span>
            <span className="signal-line signal-line--lime" />
            <span className="signal-node signal-node--last"><Icon name="check" /></span>
          </div>
          <div className="signal-diagram__captions"><span>Frame</span><span>Ground</span><span>Build</span></div>
        </div>
      </header>

      <div className="preview-note" id="preview-note">
        <Icon name="info" />
        <p><strong>A look at your future workbench.</strong> This is a static UI preview. The example below is illustrative; research and saving are not connected.</p>
      </div>

      <div className="workbench-grid">
        <Panel id="decision-context" title="Start with a decision." eyebrow="01 / The question" accessory={<Badge>Example context</Badge>} className="context-panel">
          <div className="question-preview">
            <span className="question-preview__label mono">A QUESTION WORTH EXPLORING</span>
            <blockquote>Should we use RAG, fine-tuning, or basic search for 3,000 PDFs?</blockquote>
            <p>One technical choice. The constraints that make it yours.</p>
          </div>
          <div className="constraints-heading"><h3>Your constraints</h3><span>Example values</span></div>
          <dl className="constraint-grid">
            {exampleConstraints.map(({ label, value, icon }) => (
              <div className="constraint" key={label}>
                <dt><Icon name={icon} /><span>{label}</span></dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <div className="context-panel__footer">
            <span className="subtle-note"><Icon name="info" /> Unknown constraints are okay.</span>
            <button className="button button--primary" type="button" disabled aria-describedby="preview-note research-note">Start evidence pass<Icon name="arrow" /></button>
          </div>
          <p className="feature-note" id="research-note">Research controls will be available in a later phase.</p>
        </Panel>

        <Panel id="evidence" title="Room for the evidence." eyebrow="02 / The evidence space" accessory={<Badge icon="layers">No sources yet</Badge>} className="evidence-panel">
          <div className="evidence-empty">
            <div className="source-stack" aria-hidden="true"><span /><span /><span><Icon name="layers" /></span></div>
            <div><h3>Good decisions need both sides.</h3><p>Supporting sources, counterarguments, and gaps will appear here, with their source identity and available metadata.</p></div>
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

        <Panel id="decision-brief" title="Your next move." eyebrow="03 / The decision brief" accessory={<Icon name="file" />} className="brief-panel">
          <div className="brief-empty">
            <span className="empty-icon"><Icon name="target" /></span>
            <h3>A clear direction starts<br />with the evidence.</h3>
            <p>Your decision brief will bring the trade-offs and a practical first experiment together.</p>
            <Badge>Awaiting a research run</Badge>
          </div>
          <ul className="brief-outline" aria-label="Planned brief contents">
            <li><Icon name="check" /><span>A best-fit approach</span><span className="outline-index">01</span></li>
            <li><Icon name="layers" /><span>Alternatives & trade-offs</span><span className="outline-index">02</span></li>
            <li><Icon name="compass" /><span>One small first experiment</span><span className="outline-index">03</span></li>
          </ul>
        </Panel>

        <Panel id="how-it-works" title="Small scope. Clear thinking." eyebrow="The approach" className="guide-panel">
          <ol className="guide-steps">
            <li><span className="guide-step-number">01</span><div><h3>Frame one choice</h3><p>Bring your goal, data, budget, hardware, and deadline.</p></div></li>
            <li><span className="guide-step-number">02</span><div><h3>Look at both sides</h3><p>Keep supporting evidence, disagreement, and unknowns visible.</p></div></li>
            <li><span className="guide-step-number">03</span><div><h3>Try the smallest experiment</h3><p>Take one practical step before committing to an approach.</p></div></li>
          </ol>
        </Panel>
      </div>

      <footer className="workbench-footer"><span>Made for student AI teams.</span><span className="mono">CONSTRAINTS FIRST. EVIDENCE ALWAYS.<span className="footer-cross" aria-hidden="true">+</span></span></footer>
    </div>
  )
}
