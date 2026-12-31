import { useCallback, useEffect, useRef, useState } from 'react'
import { Icon } from '../../components/ui/Icon'
import { Panel } from '../../components/ui/Panel'
import { BriefPanel, DemoPicker, ExperimentPanel } from './BriefPanel'
import { DecisionForm, DecisionSummary } from './DecisionContext'
import { DemoProgress } from './DemoProgress'
import { EvidencePanel } from './EvidencePanel'
import { SavedBriefs, useBriefLibrary } from './SavedBriefs'
import type { DecisionInput, DemoBrief } from './types'

const emptyDraft: DecisionInput = { question: '', constraints: {} }
type View = { step: 'edit' | 'progress' | 'review' } | { step: 'demo'; brief: DemoBrief }

export function Workbench() {
  const [draft, setDraft] = useState(emptyDraft)
  const [view, setView] = useState<View>({ step: 'edit' })
  const previousView = useRef(view)
  const library = useBriefLibrary()
  const brief = view.step === 'demo' ? view.brief : undefined
  const finishPreview = useCallback(() => setView({ step: 'review' }), [])

  useEffect(() => {
    if (previousView.current === view) return
    previousView.current = view
    const target = document.getElementById(view.step === 'edit' ? 'question' : 'decision-context')
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'start' })
  }, [view])

  function openDemo(example: DemoBrief) {
    library.clearMessages()
    setView({ step: 'demo', brief: example })
  }

  function edit() {
    library.clearMessages()
    setView({ step: 'edit' })
  }

  return (
    <div className="workbench" id="workbench" tabIndex={-1}>
      <header className="page-heading">
        <div>
          <p className="eyebrow page-heading__eyebrow"><span aria-hidden="true" /> Research decision workbench</p>
          <h1>A useful decision,<br /><span>in one place.</span></h1>
          <p className="page-heading__description">Frame a technical choice for your AI project.<br className="desktop-break" /> Explore a sample comparison before you build.</p>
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
        <p><strong>Local demo.</strong> Your inputs stay in this tab. Briefs use prewritten demo data. No AI or live research runs.</p>
      </div>

      <div className={brief ? 'workbench-grid workbench-grid--demo' : 'workbench-grid'}>
        {view.step === 'edit' && (
          <DecisionForm draft={draft} onChange={setDraft} onPreview={input => {
            setDraft(input)
            setView({ step: 'progress' })
          }} />
        )}
        {view.step === 'progress' && <DemoProgress onFinish={finishPreview} onCancel={edit} />}
        {(view.step === 'review' || brief) && (
          <DecisionSummary input={brief?.input ?? draft} demo={Boolean(brief)} onEdit={edit}
            onReset={() => { setDraft(emptyDraft); edit() }} />
        )}
        {brief
          ? <BriefPanel key={`brief-${brief.brief_id}`} brief={brief} saved={library.entries.some(item => item.brief.brief_id === brief.brief_id)}
              onSave={() => library.save(brief)} error={library.saveError} />
          : <DemoPicker primary={view.step === 'review'} disabled={view.step === 'progress'} onOpen={openDemo} />}
        <EvidencePanel key={brief?.brief_id} brief={brief} />
        {brief && <ExperimentPanel key={`experiment-${brief.brief_id}`} brief={brief} />}
        <Panel id="how-it-works" title="How it works" eyebrow="The approach" className="guide-panel">
          <ol className="guide-steps">
            <li><span className="guide-step-number">01</span><div><h3>Frame one choice</h3><p>Preview your question with any constraints you know.</p></div></li>
            <li><span className="guide-step-number">02</span><div><h3>Explore a demo</h3><p>Compare prewritten options and expand the illustrative evidence cards.</p></div></li>
            <li><span className="guide-step-number">03</span><div><h3>Keep an example</h3><p>Save or delete a demo brief in this browser.</p></div></li>
          </ol>
        </Panel>
      </div>

      <SavedBriefs entries={library.entries} message={library.notice || library.warning}
        error={library.deleteError} onOpen={openDemo} onRemove={library.remove} />
      <footer className="workbench-footer"><span>Made for student AI teams.</span><span className="mono">CONSTRAINTS FIRST. EVIDENCE ALWAYS.<span className="footer-cross" aria-hidden="true">+</span></span></footer>
    </div>
  )
}
