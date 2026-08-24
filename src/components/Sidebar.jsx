import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth-context.js'
import {
  CrosshairIcon,
  DashboardIcon,
  FileTextIcon,
  HistoryIcon,
  ListChecksIcon,
  LogOutIcon,
  LogoIcon,
  SettingsIcon,
} from './icons.jsx'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: DashboardIcon, exact: true },
  { to: '/new-scan', label: 'New Scan', icon: CrosshairIcon },
  { to: '/history', label: 'Scan History', icon: HistoryIcon },
  { to: '/results', label: 'Results', icon: ListChecksIcon },
  { to: '/reports', label: 'Reports', icon: FileTextIcon },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
]

export default function Sidebar({ onNavigate }) {
  const { pathname } = useLocation()
  const { logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <nav className="sidebar" aria-label="Primary">
      <div className="sidebar-brand">
        <LogoIcon className="brand-mark" />
        <span className="brand-name">
          Port<span>Scan</span>
        </span>
      </div>

      <div className="sidebar-nav">
        {NAV_ITEMS.map(({ to, label, icon: Icon, exact }) => {
          const isActive = exact ? pathname === to : pathname.startsWith(to)
          return (
            <NavLink key={to} to={to} className={`nav-link${isActive ? ' active' : ''}`} onClick={onNavigate}>
              <Icon />
              {label}
            </NavLink>
          )
        })}
      </div>

      <div className="sidebar-foot">
        <div className="status-line">
          <span className="dot" />
          <span>
            Session <span className="status-strong">Authenticated</span>
          </span>
        </div>
        <button className="logout-btn" type="button" onClick={handleLogout} aria-label="Log out">
          <LogOutIcon />
          Logout
        </button>
      </div>
    </nav>
  )
}
