import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { MenuIcon } from './icons.jsx'
import { api, getApiUrl } from '../api'
import { useAuth } from '../context/auth-context.js'

const TITLES = [
  { match: /^\/$/, title: 'Dashboard' },
  { match: /^\/new-scan/, title: 'New Scan' },
  { match: /^\/progress/, title: 'Scan Progress' },
  { match: /^\/results/, title: 'Results' },
  { match: /^\/history/, title: 'Scan History' },
  { match: /^\/reports/, title: 'Reports' },
  { match: /^\/settings/, title: 'Settings' },
]

export default function Topbar({ onMenuClick }) {
  const { pathname } = useLocation()
  const entry = TITLES.find(({ match }) => match.test(pathname))
  const { user } = useAuth()
  const navigate = useNavigate()

  const [apiState, setApiState] = useState('checking')
  const apiUrl = getApiUrl()
  const host = apiUrl.replace(/^https?:\/\//, '')

  useEffect(() => {
    let cancelled = false
    const check = () => {
      api('/api/health', { auth: false })
        .then(() => !cancelled && setApiState('online'))
        .catch(() => !cancelled && setApiState('offline'))
    }
    check()
    const timer = setInterval(check, 20000)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [])

  const label =
    apiState === 'online'
      ? `API Online · ${host}`
      : apiState === 'offline'
        ? `API Offline · ${host}`
        : 'Checking API...'

  return (
    <header className="topbar">
      <button className="icon-btn menu-btn" onClick={onMenuClick} aria-label="Open navigation menu">
        <MenuIcon />
      </button>
      <span className="topbar-title">{entry?.title ?? 'PortScan'}</span>
      <div className="topbar-right">
        <span className={`api-pill${apiState === 'offline' ? ' down' : ''}`} title={label}>
          <span className="dot" />
          {apiState === 'online' ? 'API Online' : apiState === 'offline' ? 'API Offline' : 'API ...'}
        </span>
        <Link
          to="/settings"
          className="topbar-user"
          aria-label="Account settings"
          title={user?.username}
          onClick={(e) => {
            e.preventDefault()
            navigate('/settings')
          }}
        >
          <span className="avatar">{(user?.username || '?').slice(0, 2).toUpperCase()}</span>
        </Link>
      </div>
    </header>
  )
}
