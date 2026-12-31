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
  const [hash, setHash] = useState(() => window.location.hash)
  const signingIn = hash === '#sign-in' || hash === '#sign-in/my-findings'

  useEffect(() => {
    const sync = () => setHash(window.location.hash)
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  useEffect(() => {
    if (signingIn && account.status === 'signed-in') {
      const destination = hash === '#sign-in/my-findings' ? '#my-findings' : '#workbench'
      window.location.replace(destination)
    }
  }, [account.status, hash, signingIn])

  useEffect(() => {
    // The selected view may have been hidden when the browser handled navigation.
    const id = signingIn ? 'sign-in-title' : hash === '#my-findings' ? 'my-findings' : hash === '#workbench' ? 'workbench' : null
    if (!id) return
    const node = document.getElementById(id)
    node?.focus({ preventScroll: true })
    node?.scrollIntoView({ block: 'start' })
  }, [hash, signingIn])

  return (
    <AppShell mode={mode} signingIn={signingIn}>
      <div hidden={signingIn}>
        <Workbench onModeChange={setMode} />
      </div>
      {signingIn && <SignInPage />}
    </AppShell>
  )
}
