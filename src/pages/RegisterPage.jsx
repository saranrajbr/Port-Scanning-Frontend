import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth-context.js'
import BackendUrlField from '../components/BackendUrlField.jsx'
import { LogoIcon } from '../components/icons.jsx'

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const mismatch = confirm.length > 0 && password !== confirm
  const valid = username.trim().length >= 3 && password.length >= 6 && password === confirm

  const submit = async (e) => {
    e.preventDefault()
    if (busy || !valid) return
    setBusy(true)
    setError(null)
    try {
      await register(username.trim(), password)
      navigate('/login', { replace: true, state: { registered: true } })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <main className="auth-wrap">
      <div className="auth-card">
        <div className="auth-brand">
          <LogoIcon className="brand-mark" />
          <span className="brand-name">
            Port<span>Scan</span>
          </span>
        </div>

        <h1 className="auth-title">Create account</h1>
        <p className="auth-subtitle">Register to start scanning authorized targets.</p>

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={submit} className="auth-form">
          <div className="field">
            <label className="field-label" htmlFor="username">
              Username
            </label>
            <input
              id="username"
              className={`input${username && username.trim().length < 3 ? ' invalid' : ''}`}
              placeholder="3-32 characters"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoFocus
              required
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              className={`input${password && password.length < 6 ? ' invalid' : ''}`}
              type="password"
              placeholder="at least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="confirm">
              Confirm Password
            </label>
            <input
              id="confirm"
              className={`input${mismatch ? ' invalid' : ''}`}
              type="password"
              placeholder="repeat your password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              aria-invalid={mismatch || undefined}
              required
            />
            {mismatch && (
              <span style={{ color: 'var(--red)', fontSize: 12.5 }}>Passwords do not match.</span>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={busy || !valid}>
            {busy ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="auth-footer">
          Already registered?{' '}
          <Link to="/login" className="auth-link">
            Sign in
          </Link>
        </p>

        <BackendUrlField />
      </div>
    </main>
  )
}
