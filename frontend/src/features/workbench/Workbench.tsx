import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../components/ui/Icon'
import { Panel } from '../../components/ui/Panel'
import { BriefPanel, DemoPicker, ExperimentPanel } from './BriefPanel'
import { DecisionForm, DecisionSummary } from './DecisionContext'
import { EvidencePanel } from './EvidencePanel'
import { LiveBriefPanel, LiveEvidencePanel, LiveTracePanel } from './LiveResult'
import type { CloudSaveState } from './LiveResult'
import { ResearchHero } from './ResearchHero'
import { SavedBriefs, useBriefLibrary } from './SavedBriefs'
import { createResearchBrief, ResearchApiError } from './api'
import { AccountPanel } from '../account/AccountPanel'
import { useAccount } from '../account/AccountContext'
import { saveResearchRun } from '../account/history'
import type { SavedResearchRun } from '../account/history'
import type { ResearchResponse } from './apiTypes'
import type { DecisionInput, DemoBrief, WorkbenchMode } from './types'

const emptyDraft: DecisionInput = { question: '', constraints: {} }
type View =
  | { step: 'edit' }
  | { step: 'demo'; brief: DemoBrief }
  | { step: 'live'; input: DecisionInput; response: ResearchResponse; ownerId?: string; savedRunId?: string }
type RequestState = { status: 'idle' } | { status: 'submitting' } | { status: 'failed'; error: ResearchApiError }

export function Workbench({ onModeChange }: { onModeChange: (mode: WorkbenchMode) => void }) {
  const [draft, setDraft] = useState(emptyDraft)
  const [view, setView] = useState<View>({ step: 'edit' })
  const [requestState, setRequestState] = useState<RequestState>({ status: 'idle' })
  const [selectedClaimIndex, setSelectedClaimIndex] = useState<number | null>(null)
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(null)
  const [cloudSaveState, setCloudSaveState] = useState<CloudSaveState>('idle')
  const [savedFinding, setSavedFinding] = useState<{ id: string; ownerId: string } | null>(null)
  const [historyRefreshToken, setHistoryRefreshToken] = useState(0)
  const previousView = useRef(view)
  const requestSequence = useRef(0)
  const library = useBriefLibrary()
  const account = useAccount()
  const accountId = account.user?.id
  const brief = view.step === 'demo' ? view.brief : undefined
  const live = view.step === 'live' ? view : undefined

  useEffect(() => {
    if (previousView.current === view) return
    previousView.current = view
    const target = document.getElementById(view.step === 'edit' ? 'question' : 'decision-context')
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'start' })
  }, [view])

  useEffect(() => {
    setSavedFinding(null)
    setCloudSaveState('idle')
  }, [accountId])

  useEffect(() => {
    if (!live?.ownerId || live.ownerId === accountId) return
    requestSequence.current += 1
    setDraft(emptyDraft)
    setView({ step: 'edit' })
    onModeChange('intake')
  }, [accountId, live?.ownerId, onModeChange])

  function openDemo(example: DemoBrief) {
    requestSequence.current += 1
    library.clearMessages()
    setRequestState({ status: 'idle' })
    setCloudSaveState('idle')
    setSavedFinding(null)
    onModeChange('demo')
    setView({ step: 'demo', brief: example })
  }

  function edit() {
    requestSequence.current += 1
    library.clearMessages()
    setRequestState({ status: 'idle' })
    setCloudSaveState('idle')
    setSavedFinding(null)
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
      setSelectedClaimIndex(null)
      setSelectedSourceId(null)
      setCloudSaveState('idle')
      setSavedFinding(null)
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

  async function saveCurrentFinding() {
    if (view.step !== 'live') return
    if (account.status === 'signed-out') {
      window.location.hash = 'sign-in/my-findings'
      return
    }
    if (account.status !== 'signed-in' || !account.client || !accountId ||
      view.savedRunId || savedFinding?.ownerId === accountId || cloudSaveState === 'saving') return
    const sequence = requestSequence.current
    setCloudSaveState('saving')
    try {
      const id = await saveResearchRun(account.client, accountId, view.input, view.response)
      setHistoryRefreshToken(value => value + 1)
      if (requestSequence.current === sequence) {
        setSavedFinding({ id, ownerId: accountId })
        setCloudSaveState('idle')
      }
    } catch {
      if (requestSequence.current === sequence) setCloudSaveState('error')
    }
  }

  function openFinding(finding: SavedResearchRun) {
    if (!accountId) return
    const constraints: DecisionInput['constraints'] = {}
    for (const key of ['data_description', 'data_size', 'hardware', 'budget', 'deadline', 'stack'] as const) {
      const value = finding.constraints[key]
      if (typeof value === 'string') constraints[key] = value
    }
    const input: DecisionInput = { question: finding.question, constraints }
    requestSequence.current += 1
    setDraft(input)
    setRequestState({ status: 'idle' })
    setSelectedClaimIndex(null)
    setSelectedSourceId(null)
    setCloudSaveState('idle')
    setSavedFinding(null)
    onModeChange('live')
    setView({ step: 'live', input, response: finding.result, ownerId: accountId, savedRunId: finding.id })
  }

  function clearDeletedFinding(id: string) {
    setSavedFinding(current => current?.id === id ? null : current)
    setView(current => current.step === 'live' && current.savedRunId === id ? { ...current, savedRunId: undefined } : current)
  }

  return (
    <div className="workbench" id="workbench" tabIndex={-1}>
      <ResearchHero />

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
          ? <LiveBriefPanel response={live.response} selectedClaimIndex={selectedClaimIndex}
              accountStatus={account.status} cloudSaveState={live.savedRunId || (savedFinding && savedFinding.ownerId === accountId) ? 'saved' : cloudSaveState}
              onSaveToMyFindings={() => { void saveCurrentFinding() }} onSelectClaim={index => {
              setSelectedClaimIndex(index === selectedClaimIndex ? null : index)
              setSelectedSourceId(null)
            }} />
          : <Panel id="decision-brief" title="Decision brief" eyebrow="03 / Live research" className="brief-panel">
              <p className="panel-caption">No live brief yet. Enter your decision and choose “Run live research” to get a recommendation, trade-offs, and a first experiment.</p>
            </Panel>}
        {live
          ? <LiveEvidencePanel response={live.response} selectedClaimIndex={selectedClaimIndex}
              selectedSourceId={selectedSourceId} onSelectSource={id => {
                setSelectedSourceId(id === selectedSourceId ? null : id)
                setSelectedClaimIndex(null)
              }} />
          : brief ? <EvidencePanel key={brief.brief_id} brief={brief} />
          : <Panel id="evidence" title="Evidence" eyebrow="02 / Sources" className="evidence-panel">
              <p className="panel-caption">No live sources yet. Sources, citations, and evidence limitations will appear here after a successful research run.</p>
            </Panel>}
        {brief && <ExperimentPanel key={`experiment-${brief.brief_id}`} brief={brief} />}
        {live && <LiveTracePanel response={live.response} />}
        <Panel id="how-it-works" title="How it works" eyebrow="The approach" className="guide-panel">
          <ol className="guide-steps">
            <li><span className="guide-step-number">01</span><div><h3>Frame one choice</h3><p>Enter your decision and any constraints you know.</p></div></li>
            <li><span className="guide-step-number">02</span><div><h3>Run research</h3><p>Review the returned recommendation, sources, and uncertainties.</p></div></li>
            <li><span className="guide-step-number">03</span><div><h3>Keep a finding</h3><p>Sign in to save a completed brief to My Findings.</p></div></li>
          </ol>
        </Panel>
      </div>

      {view.step === 'edit' && <DemoPicker disabled={requestState.status === 'submitting'} onOpen={openDemo} />}
      <SavedBriefs entries={library.entries} message={library.notice || library.warning}
        error={library.deleteError} onOpen={openDemo} onRemove={library.remove} />
      <AccountPanel key={accountId ?? 'signed-out'} refreshToken={historyRefreshToken} onOpen={openFinding} onDelete={clearDeletedFinding} />
      <footer className="workbench-footer"><span>Made for student AI teams.</span><span className="mono">CONSTRAINTS FIRST. EVIDENCE ALWAYS.<span className="footer-cross" aria-hidden="true">+</span></span></footer>
    </div>
  )
}
