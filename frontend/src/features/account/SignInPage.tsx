import { useRef, useState, type FormEvent, type PointerEvent } from 'react'
import { Icon } from '../../components/ui/Icon'
import { useAccount } from './AccountContext'

const paperMotion = '(min-width: 800px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

export function SignInPage() {
  const account = useAccount()
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({})
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const emailInput = useRef<HTMLInputElement>(null)
  const passwordInput = useRef<HTMLInputElement>(null)
  const creating = mode === 'sign-up'
  const configMissing = account.status === 'missing-config'
  const configInvalid = account.status === 'invalid-config'

  function changeMode(next: typeof mode) {
    if (next === mode) return
    setMode(next)
    if (passwordInput.current) passwordInput.current.value = ''
    setShowPassword(false)
    setFieldErrors({})
    setError('')
    setNotice('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || account.status !== 'signed-out') return
    const email = emailInput.current
    const password = passwordInput.current
    if (!email || !password) return
    const emailError = !email.value.trim() ? 'Enter your email address.' : email.validity.typeMismatch ? 'Enter a valid email address.' : ''
    const passwordError = !password.value ? 'Enter your password.' : creating && password.value.length < 6 ? 'Use at least 6 characters.' : ''
    setFieldErrors({ email: emailError, password: passwordError })
    setError('')
    setNotice('')
    if (emailError || passwordError) {
      (emailError ? email : password).focus()
      return
    }

    setBusy(true)
    try {
      if (!creating) {
        await account.signIn(email.value.trim(), password.value)
      } else if (!await account.signUp(email.value.trim(), password.value)) {
        changeMode('sign-in')
        setNotice('Check your email for a confirmation link. Confirm your address, then sign in.')
      }
      password.value = ''
      setShowPassword(false)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not complete that request. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="sign-in-page" aria-labelledby="sign-in-title">
      <AccountArtwork />
      <div className="sign-in-sheet">
        <p className="eyebrow">Your research archive</p>
        <h1 id="sign-in-title" tabIndex={-1}>{creating ? 'Create account' : 'Sign in'}</h1>
        <p className="sign-in-intro">Sign in to frame a decision, review research, and return to the evidence behind each finding.</p>

        {configMissing && <p role="status" className="inline-error">
          BuildProof needs Supabase configuration before the workspace can open. Add the missing settings below to <code>frontend/.env.local</code>, then restart Vite:
        </p>}
        {configMissing && <ul className="setup-settings">{account.missingSettings.map(setting => <li key={setting}><code>{setting}=</code></li>)}</ul>}
        {configInvalid && <p role="alert" className="inline-error">
          Supabase configuration is invalid. Check that <code>VITE_SUPABASE_URL</code> is a project URL and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> is a publishable or legacy anon key in <code>frontend/.env.local</code>.
        </p>}
        {account.status === 'signed-out' && <>
          <div className="account-switch" role="group" aria-label="Account action">
            <button type="button" className={!creating ? 'is-current' : ''} aria-pressed={!creating} disabled={busy}
              onClick={() => changeMode('sign-in')}>Sign in</button>
            <button type="button" className={creating ? 'is-current' : ''} aria-pressed={creating} disabled={busy}
              onClick={() => changeMode('sign-up')}>Create account</button>
          </div>
          {notice && <p role="status" className="account-status">{notice}</p>}
          {account.sessionError && !error && <p role="alert" className="inline-error">{account.sessionError}</p>}
          <form className="account-form sign-in-form" onSubmit={submit} noValidate aria-busy={busy}>
            <div className="sign-in-field">
              <label htmlFor="sign-in-email">Email</label>
              <input id="sign-in-email" ref={emailInput} type="email" name="email" autoComplete="email" required
                disabled={busy} aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'sign-in-email-error' : undefined}
                onChange={() => setFieldErrors(current => ({ ...current, email: undefined }))} />
              {fieldErrors.email && <p id="sign-in-email-error" role="alert" className="inline-error">{fieldErrors.email}</p>}
            </div>
            <div className="sign-in-field">
              <label htmlFor="sign-in-password">Password</label>
              <div className="sign-in-password">
                <input id="sign-in-password" ref={passwordInput} type={showPassword ? 'text' : 'password'} name="password"
                  autoComplete={creating ? 'new-password' : 'current-password'} required minLength={creating ? 6 : undefined}
                  disabled={busy} aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'sign-in-password-error' : creating ? 'sign-in-password-help' : undefined}
                  onChange={() => setFieldErrors(current => ({ ...current, password: undefined }))} />
                <button type="button" className="button button--secondary" aria-controls="sign-in-password"
                  aria-label={showPassword ? 'Hide password' : 'Show password'} disabled={busy}
                  onClick={() => setShowPassword(value => !value)}>{showPassword ? 'Hide' : 'Show'}</button>
              </div>
              {fieldErrors.password
                ? <p id="sign-in-password-error" role="alert" className="inline-error">{fieldErrors.password}</p>
                : creating && <p id="sign-in-password-help" className="panel-caption">Use at least 6 characters.</p>}
            </div>
            {error && <p role="alert" className="inline-error">{error}</p>}
            <button type="submit" className="button button--primary" disabled={busy}>
              {busy ? (creating ? 'Creating account…' : 'Signing in…') : creating ? 'Create account' : 'Sign in'}
              <Icon name="arrow" />
            </button>
          </form>
        </>}
      </div>
    </section>
  )
}

function AccountArtwork() {
  function track(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse' || !window.matchMedia(paperMotion).matches) return
    const bounds = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty('--paper-x', `${((event.clientX - bounds.left) / bounds.width - 0.5) * 16}px`)
    event.currentTarget.style.setProperty('--paper-y', `${((event.clientY - bounds.top) / bounds.height - 0.5) * 16}px`)
  }

  return <div className="sign-in-art" aria-hidden="true" onPointerMove={track} onPointerLeave={event => {
    event.currentTarget.style.removeProperty('--paper-x')
    event.currentTarget.style.removeProperty('--paper-y')
  }}>
    <div className="sign-in-paper sign-in-paper--back"><span>Source notes</span><i /><i /><i /></div>
    <div className="sign-in-paper sign-in-paper--front">
      <span>BuildProof</span><strong>Research<br />findings</strong><i /><i /><i /><Icon name="bookmark" />
    </div>
  </div>
}
