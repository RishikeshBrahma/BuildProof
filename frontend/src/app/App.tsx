import { useEffect, useState } from 'react'
import { AppShell } from '../components/layout/AppShell'
import { Workbench } from '../features/workbench/Workbench'
import { AccountProvider, useAccount } from '../features/account/AccountContext'
import { SignInPage } from '../features/account/SignInPage'
import type { WorkbenchMode } from '../features/workbench/types'

export function App() {
  return <AccountProvider><Workspace /></AccountProvider>
}

function Workspace() {
  const account = useAccount()
  const [mode, setMode] = useState<WorkbenchMode>('intake')
  const [hash, setHash] = useState(() => window.location.hash || '#sign-in')

  useEffect(() => {
    const sync = () => setHash(window.location.hash)
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  useEffect(() => {
    if (account.status === 'loading') return

    const currentHash = window.location.hash
    const signedIn = account.status === 'signed-in'
    const signInRoute = currentHash === '' || currentHash === '#sign-in' || currentHash === '#sign-in/my-findings'
    const destination = signedIn
      ? signInRoute ? '#workbench' : currentHash
      : '#sign-in'

    if (currentHash !== destination) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${destination}`)
      setHash(destination)
    }
  }, [account.status, hash])

  useEffect(() => {
    if (account.status === 'loading') return
    const id = account.status !== 'signed-in'
      ? 'sign-in-title'
      : hash === '#my-findings' ? 'my-findings' : hash === '#workbench' ? 'workbench' : null
    if (!id) return
    const node = document.getElementById(id)
    node?.focus({ preventScroll: true })
    node?.scrollIntoView({ block: 'start' })
  }, [account.status, hash])

  if (account.status === 'loading') {
    return (
      <AppShell mode="intake" signingIn authenticated={false}>
        <section className="session-loading sign-in-sheet" aria-labelledby="session-loading-title">
          <p className="eyebrow">Secure workspace</p>
          <h1 id="session-loading-title">Restoring your session</h1>
          <p className="account-status" role="status" aria-live="polite">Checking your Supabase session…</p>
        </section>
      </AppShell>
    )
  }

  if (account.status !== 'signed-in') {
    return (
      <AppShell mode="intake" signingIn authenticated={false}>
        <SignInPage />
      </AppShell>
    )
  }

  return (
    <AppShell mode={mode} signingIn={false} authenticated>
      <Workbench onModeChange={setMode} />
    </AppShell>
  )
}
