import { Badge } from '../../components/ui/Badge'
import { Icon } from '../../components/ui/Icon'
import { Panel } from '../../components/ui/Panel'
import type { AccountStatus } from '../account/AccountContext'
import type { ResearchClaim, ResearchResponse } from './apiTypes'

type LiveResultProps = { response: ResearchResponse }
export type CloudSaveState = 'idle' | 'saving' | 'saved' | 'error'

export function LiveBriefPanel({ response, selectedClaimIndex, onSelectClaim, accountStatus, cloudSaveState, onSaveToMyFindings }: LiveResultProps & {
  selectedClaimIndex: number | null
  onSelectClaim: (index: number) => void
  accountStatus: AccountStatus
  cloudSaveState: CloudSaveState
  onSaveToMyFindings: () => void
}) {
  const checkStatus = response.trace.find(item => item.stage === 'evidence_check')?.status
  const evidenceState = checkStatus === 'conflicting'
    ? <Badge tone="coral" icon="challenge">Conflicting evidence</Badge>
    : checkStatus === 'limited' || response.sources.length === 0
      ? <Badge tone="amber" icon="warning">Limited evidence</Badge>
      : <Badge tone="cyan" icon="info">API response</Badge>
  const sourceIds = new Set(response.sources.map(source => source.id))

  return (
    <Panel id="decision-brief" title="Decision brief" eyebrow="03 / The API response"
      accessory={evidenceState} className="brief-panel live-brief-panel">
      <p role="status" className="panel-caption">Received from the BuildProof API. Claims, source records, and trace below reflect only returned data.</p>
      <div className="recommendation">
        <h3>{response.recommended_option.name}</h3>
        <p>{response.recommended_option.reason}</p>
      </div>
      <p className="decision-summary">{response.decision_summary}</p>

      <section className="live-section" aria-labelledby="live-alternatives-title">
        <h3 id="live-alternatives-title">Alternatives</h3>
        {response.alternatives.length
          ? <ul className="alternatives">{response.alternatives.map(option => (
              <li key={option.name}>
                <h4>{option.name}</h4>
                <p><strong>Benefits</strong> · {option.benefits}</p>
                <p><strong>Trade-offs</strong> · {option.tradeoffs}</p>
              </li>
            ))}</ul>
          : <p className="panel-caption">The API returned no alternatives.</p>}
      </section>

      <section className="live-section" aria-labelledby="claims-title">
        <h3 id="claims-title">Claims and uncertainty</h3>
        {response.claims.length
          ? <ul className="live-claims">{response.claims.map((claim, index) => (
              <li className={selectedClaimIndex === index ? 'is-selected' : ''} key={`${index}-${claim.text}`}>
                <button className="live-claim__select" type="button" aria-pressed={selectedClaimIndex === index}
                  onClick={() => onSelectClaim(index)}>
                  <span className="live-claim__heading">
                  <ClaimBadge stance={claim.stance} />
                  <p>{claim.text}</p>
                  </span>
                </button>
                <ClaimReferences claim={claim} sourceIds={sourceIds} />
                {claim.uncertainty && <p className="live-uncertainty"><Icon name="warning" />{claim.uncertainty}</p>}
              </li>
            ))}</ul>
          : <p className="panel-caption">The API returned no structured claims.</p>}
      </section>

      <section className="live-section first-experiment" aria-labelledby="first-experiment-title">
        <h3 id="first-experiment-title">First experiment</h3>
        <ol>{response.first_experiment.steps.map((step, index) => <li key={`${index}-${step}`}>{step}</li>)}</ol>
        <p><strong>Expected signal</strong> · {response.first_experiment.expected_signal}</p>
      </section>
      <div className="cloud-save-area">
        <button type="button" className="button button--primary"
          disabled={accountStatus === 'missing-config' || accountStatus === 'invalid-config' || accountStatus === 'loading' || cloudSaveState === 'saving' || cloudSaveState === 'saved'}
          onClick={onSaveToMyFindings}>
          <Icon name="bookmark" />
          {cloudSaveState === 'saving' ? 'Saving…' : cloudSaveState === 'saved' ? 'Saved to My Findings' : 'Save to My Findings'}
        </button>
        {accountStatus === 'missing-config' || accountStatus === 'invalid-config'
          ? <p className="panel-caption">Account storage not configured. Add the Supabase values in <a href="#my-findings">My Findings</a>.</p>
          : accountStatus === 'loading'
            ? <p role="status" className="panel-caption">Restoring your account session…</p>
            : accountStatus === 'signed-out'
              ? <p className="panel-caption">Sign in first to save this completed research brief to your account.</p>
              : cloudSaveState === 'saved'
                ? <p role="status" className="account-status">This API response is saved in My Findings.</p>
                : cloudSaveState === 'saving'
                  ? <p role="status" className="account-status">Saving this result, evidence, and trace…</p>
                  : cloudSaveState === 'error'
                    ? <p role="alert" className="inline-error">Could not save this finding. Check the cloud table setup and try again.</p>
                    : <p className="panel-caption">Only this result and its displayed evidence, constraints, and trace are stored after you choose to save.</p>}
      </div>
    </Panel>
  )
}

export function LiveEvidencePanel({ response, selectedClaimIndex, selectedSourceId, onSelectSource }: LiveResultProps & {
  selectedClaimIndex: number | null
  selectedSourceId: string | null
  onSelectSource: (id: string) => void
}) {
  return (
    <Panel id="evidence" title="Returned source records" eyebrow="02 / Evidence"
      accessory={<Badge icon="layers">API data</Badge>} className="evidence-panel live-evidence-panel">
      {response.sources.length === 0
        ? <p className="panel-caption">The API returned no source records. No sources have been added to this view.</p>
        : <>
            <p className="panel-caption">Source identity and metadata below come from the API response. Passage text may be a web highlight or abstract; it does not imply full-text access.</p>
            {response.sources.map(source => {
              const citedClaims = response.claims
                .map((claim, index) => ({ claim, index }))
                .filter(({ claim }) => claim.evidence_ids.includes(source.id))
              const highlighted = selectedClaimIndex !== null
                ? response.claims[selectedClaimIndex]?.evidence_ids.includes(source.id) ?? false
                : selectedSourceId === source.id
              return <details className={`evidence-card${highlighted ? ' is-highlighted' : ''}`} id={sourceAnchor(source.id)} key={source.id}>
                <summary>
                  <Badge tone="cyan">{source.provider}</Badge>
                  <span>{source.title || 'Title unavailable'}</span>
                </summary>
                <dl className="source-metadata">
                  <div><dt>Source type</dt><dd>{source.source_type || 'Not provided'}</dd></div>
                  <div><dt>Date</dt><dd>{source.date || 'Not provided'}</dd></div>
                  {source.doi && <div><dt>DOI</dt><dd>{source.doi}</dd></div>}
                  <div><dt>URL</dt><dd><a href={source.url} target="_blank" rel="noopener noreferrer">{source.url}</a></dd></div>
                </dl>
                {source.passage
                  ? <p className="source-passage">{source.passage}</p>
                  : <p className="source-unavailable">The API returned no passage text for this source.</p>}
                <button className="source-claim-toggle" type="button" aria-pressed={selectedSourceId === source.id}
                  onClick={() => onSelectSource(source.id)}>
                  {selectedSourceId === source.id ? 'Hide cited claims' : `Show ${citedClaims.length} cited claim${citedClaims.length === 1 ? '' : 's'}`}
                </button>
                {selectedSourceId === source.id && <ul className="source-claims">
                  {citedClaims.map(({ claim, index }) => <li key={`${index}-${claim.text}`}>
                    <ClaimBadge stance={claim.stance} /><span>{claim.text}</span>
                    {claim.uncertainty && <small>{claim.uncertainty}</small>}
                  </li>)}
                  {citedClaims.length === 0 && <li>This source is not cited by a returned claim.</li>}
                </ul>}
              </details>
            })}
          </>}
    </Panel>
  )
}

export function LiveTracePanel({ response }: LiveResultProps) {
  return (
    <Panel id="live-trace" title="Research trace" eyebrow="04 / Run details" className="live-trace-panel">
      <p className="panel-caption">Only stages and provider details present in the API response are shown.</p>
      {response.trace.length === 0
        ? <p className="panel-caption">The API returned no trace entries.</p>
        : <details className="run-trace" open>
            <summary>Trace details</summary>
            <ol>
              {response.trace.map((item, index) => (
                <li key={`${index}-${item.stage}`}>
                  <strong>{item.stage}</strong> · {item.status}
                  <p>{item.note}</p>
                  {(item.provider || item.route_id) && <p className="trace-provider">
                    {item.provider && <>Provider: {item.provider}</>}
                    {item.provider && item.route_id && ' · '}
                    {item.route_id && <>Route: {item.route_id}</>}
                  </p>}
                </li>
              ))}
            </ol>
          </details>}
    </Panel>
  )
}

function ClaimBadge({ stance }: { stance: ResearchClaim['stance'] }) {
  if (stance === 'support') return <Badge tone="lime" icon="plus">Supports</Badge>
  if (stance === 'challenge') return <Badge tone="coral" icon="challenge">Challenges</Badge>
  return <Badge tone="cyan" icon="info">Context</Badge>
}

function ClaimReferences({ claim, sourceIds }: { claim: ResearchClaim; sourceIds: Set<string> }) {
  const validIds = claim.evidence_ids.filter(id => sourceIds.has(id))
  const missingCount = claim.evidence_ids.length - validIds.length
  if (!validIds.length) {
    return <p className="claim-reference-note">{missingCount ? 'Some evidence references were not returned with source records.' : 'No source record was cited for this claim.'}</p>
  }

  return (
    <p className="claim-references">
      Evidence: {validIds.map((id, index) => <span key={id}>
        {index > 0 && ', '}
        <a href={`#${sourceAnchor(id)}`}>{id}</a>
      </span>)}
      {missingCount > 0 && <span> · {missingCount} reference(s) unavailable</span>}
    </p>
  )
}

function sourceAnchor(id: string) {
  const codePoints = Array.from(id, character => character.codePointAt(0)?.toString(16) ?? '0')
  return `source-${codePoints.join('-')}`
}
