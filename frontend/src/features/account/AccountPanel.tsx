import { useEffect, useState } from 'react'
import { Badge } from '../../components/ui/Badge'
import { Icon } from '../../components/ui/Icon'
import { Panel } from '../../components/ui/Panel'
import { deleteResearchRun, listResearchRuns, type SavedResearchRun } from './history'
import { useAccount } from './AccountContext'

type Props = {
  refreshToken: number
  onOpen: (finding: SavedResearchRun) => void
  onDelete: (id: string) => void
}

export function AccountPanel({ refreshToken, onOpen, onDelete }: Props) {
  const account = useAccount()
  const [formBusy, setFormBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [formMessage, setFormMessage] = useState('')
  const [findings, setFindings] = useState<SavedResearchRun[]>([])
  const [findingsStatus, setFindingsStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const [findingsError, setFindingsError] = useState('')
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    if (account.status !== 'signed-in' || !account.client || !account.user) {
      setFindings([])
      setFindingsStatus('idle')
      setFindingsError('')
      return
    }

    let active = true
    setFindingsStatus('loading')
    setFindingsError('')
    void listResearchRuns(account.client, account.user.id).then(items => {
      if (!active) return
      setFindings(items)
      setFindingsStatus('ready')
    }).catch(error => {
      if (!active) return
      setFindings([])
      setFindingsError(error instanceof Error ? error.message : 'Could not load My Findings.')
      setFindingsStatus('error')
    })
    return () => { active = false }
  }, [account.client, account.status, account.user?.id, refreshToken])

  async function signOut() {
    setFormBusy(true)
    setFormError('')
    setFormMessage('')
    try {
      await account.signOut()
      setFormMessage('Signed out. Guest demos and browser-local saves are still available.')
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not sign out.')
    } finally {
      setFormBusy(false)
    }
  }

  async function removeFinding(finding: SavedResearchRun) {
    if (confirmId !== finding.id) {
      setConfirmId(finding.id)
      return
    }
    if (!account.client || !account.user || deletingId) return
    setDeletingId(finding.id)
    setFindingsError('')
    try {
      const deleted = await deleteResearchRun(account.client, account.user.id, finding.id)
      if (!deleted) throw new Error('This finding was not available to delete. Refresh My Findings and try again.')
      setFindings(items => items.filter(item => item.id !== finding.id))
      setConfirmId(null)
      onDelete(finding.id)
    } catch (error) {
      setFindingsError(error instanceof Error ? error.message : 'Could not delete this finding.')
    } finally {
      setDeletingId(null)
    }
  }

  const statusBadge = account.status === 'signed-in'
    ? <Badge tone="lime">Signed in</Badge>
    : account.status === 'missing-config' || account.status === 'invalid-config'
      ? <Badge tone="amber">Not configured</Badge>
      : <Badge tone="cyan">Account storage</Badge>

  return (
    <Panel id="my-findings" title="My Findings" eyebrow="Account and cloud history"
      accessory={statusBadge} className="account-panel">
      {account.status === 'missing-config' && <div className="account-notice" role="status">
        <h3>Account storage not configured</h3>
        <p>Add these public Supabase project values to <code>frontend/.env.local</code>, then restart Vite:</p>
        <ul>{account.missingSettings.map(setting => <li key={setting}><code>{setting}=</code></li>)}</ul>
        <p>Use the project URL and publishable key. Do not use a service-role or secret key in this frontend.</p>
      </div>}

      {account.status === 'invalid-config' && <p className="inline-error" role="alert">
        <Icon name="warning" />Supabase configuration is invalid. Check <code>VITE_SUPABASE_URL</code> and the publishable key in <code>frontend/.env.local</code>.
      </p>}

      {account.status === 'loading' && <p className="account-status" role="status" aria-live="polite">
        <Icon name="info" />Restoring your Supabase session…
      </p>}

      {account.status === 'signed-out' && <>
        <p className="panel-caption">Sign in to save completed research to your account. Guest demo briefs and browser-local saves remain available without an account.</p>
        {account.sessionError && <p role="alert" className="inline-error"><Icon name="warning" />{account.sessionError}</p>}
        <a className="button button--primary" href="#sign-in/my-findings">Sign in <Icon name="arrow" /></a>
        {formMessage && <p role="status" className="account-status">{formMessage}</p>}
      </>}

      {account.status === 'signed-in' && <>
        <div className="account-signed-in">
          <p><Icon name="check" />Signed in as <strong>{account.user?.email}</strong></p>
          <button type="button" className="button button--secondary" onClick={signOut} disabled={formBusy}>
            {formBusy ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
        <p className="panel-caption">Only findings owned by this account are shown. Cloud history is separate from browser-local demo saves.</p>
        {findingsStatus === 'loading' && <p className="account-status" role="status" aria-live="polite">Loading your findings…</p>}
        {findingsStatus === 'error' && <p className="inline-error" role="alert"><Icon name="warning" />{findingsError}</p>}
        {findingsStatus === 'ready' && findings.length === 0 && <p className="panel-caption">No cloud findings yet. Run live research and choose “Save to My Findings” to keep one here.</p>}
        {findingsStatus === 'ready' && findings.length > 0 && <ul className="findings-list">
          {findings.map(finding => <li key={finding.id}>
            <div className="finding-copy">
              <h3>{finding.result.recommended_option.name}</h3>
              <p>{finding.question}</p>
              <span className="mono">Saved {new Date(finding.created_at).toLocaleString()}</span>
            </div>
            <div className="finding-actions">
              <button type="button" className="button button--secondary" onClick={() => onOpen(finding)}>
                Reopen
              </button>
              <button type="button" className="text-action delete-action" onClick={() => void removeFinding(finding)} disabled={deletingId !== null}>
                {deletingId === finding.id ? 'Deleting…' : confirmId === finding.id ? 'Confirm delete' : 'Delete'}
              </button>
              {confirmId === finding.id && <button type="button" className="text-action" onClick={() => setConfirmId(null)}>Cancel</button>}
            </div>
          </li>)}
        </ul>}
        {findingsError && findingsStatus !== 'error' && <p className="inline-error" role="alert"><Icon name="warning" />{findingsError}</p>}
        {formMessage && <p role="status" className="account-status">{formMessage}</p>}
        {formError && <p role="alert" className="inline-error"><Icon name="warning" />{formError}</p>}
      </>}
    </Panel>
  )
}

