import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../components/ui/Icon'
import { Panel } from '../../components/ui/Panel'
import { BriefPanel, DemoPicker, ExperimentPanel } from './BriefPanel'
import { DecisionForm, DecisionSummary } from './DecisionContext'
import { EvidencePanel } from './EvidencePanel'
import { LiveBriefPanel, LiveEvidencePanel, LiveTracePanel } from './LiveResult'
import { SavedBriefs, useBriefLibrary } from './SavedBriefs'
import { createResearchBrief, ResearchApiError } from './api'
import type { ResearchResponse } from './apiTypes'
import type { DecisionInput, DemoBrief, WorkbenchMode } from './types'

const emptyDraft: DecisionInput = { question: '', constraints: {} }
type View =
  | { step: 'edit' }
  | { step: 'demo'; brief: DemoBrief }
  | { step: 'live'; input: DecisionInput; response: ResearchResponse }
type RequestState = { status: 'idle' } | { status: 'submitting' } | { status: 'failed'; error: ResearchApiError }

export function Workbench({ onModeChange }: { onModeChange: (mode: WorkbenchMode) => void }) {
  const [draft, setDraft] = useState(emptyDraft)
  const [view, setView] = useState<View>({ step: 'edit' })
  const [requestState, setRequestState] = useState<RequestState>({ status: 'idle' })
  const previousView = useRef(view)
  const requestSequence = useRef(0)
  const library = useBriefLibrary()
  const brief = view.step === 'demo' ? view.brief : undefined
  const live = view.step === 'live' ? view : undefined

  useEffect(() => {
    if (previousView.current === view) return
    previousView.current = view
    const target = document.getElementById(view.step === 'edit' ? 'question' : 'decision-context')
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'start' })
  }, [view])

  function openDemo(example: DemoBrief) {
    requestSequence.current += 1
    library.clearMessages()
    setRequestState({ status: 'idle' })
    onModeChange('demo')
    setView({ step: 'demo', brief: example })
  }

  function edit() {
    requestSequence.current += 1
    library.clearMessages()
    setRequestState({ status: 'idle' })
    onModeChange('intake')
    setView({ step: 'edit' })
  }

  function updateDraft(next: DecisionInput) {
    setDraft(next)
    if (requestState.status === 'failed') setRequestState({ status: 'idle' })
  }

  async function runLiveResearch(input: DecisionInput) {
    const requestId = requestSequence.current + 1
    requestSequence.current = requestId
    setDraft(input)
    setRequestState({ status: 'submitting' })
    library.clearMessages()
    try {
      const response = await createResearchBrief({
        question: input.question,
        constraints: input.constraints,
      })
      if (requestSequence.current !== requestId) return
      setRequestState({ status: 'idle' })
      onModeChange('live')
      setView({ step: 'live', input, response })
    } catch (error) {
      if (requestSequence.current !== requestId) return
      const apiError = error instanceof ResearchApiError
        ? error
        : new ResearchApiError('provider_error', 'The BuildProof API could not complete the request. No demo brief was substituted.')
      setRequestState({ status: 'failed', error: apiError })
    }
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
        <p><strong>Separate flows.</strong> Live requests use the configured BuildProof API. Demo briefs use prewritten data and never replace a failed API request.</p>
      </div>

      <div className={brief ? 'workbench-grid workbench-grid--demo' : live ? 'workbench-grid workbench-grid--live' : 'workbench-grid'}>
        {view.step === 'edit' && (
          <DecisionForm
            draft={draft}
            submitting={requestState.status === 'submitting'}
            error={requestState.status === 'failed' ? requestState.error : null}
            onChange={updateDraft}
            onSubmit={runLiveResearch}
          />
        )}
        {(live || brief) && (
          <DecisionSummary input={brief?.input ?? live?.input ?? draft} demo={Boolean(brief)} live={Boolean(live)} onEdit={edit}
            onReset={() => { setDraft(emptyDraft); edit() }} />
        )}
        {brief
          ? <BriefPanel key={`brief-${brief.brief_id}`} brief={brief} saved={library.entries.some(item => item.brief.brief_id === brief.brief_id)}
              onSave={() => library.save(brief)} error={library.saveError} />
          : live
            ? <LiveBriefPanel response={live.response} />
            : <DemoPicker primary={false} disabled={requestState.status === 'submitting'} onOpen={openDemo} />}
        {live
          ? <LiveEvidencePanel response={live.response} />
          : <EvidencePanel key={brief?.brief_id} brief={brief} />}
        {brief && <ExperimentPanel key={`experiment-${brief.brief_id}`} brief={brief} />}
        {live && <LiveTracePanel response={live.response} />}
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
