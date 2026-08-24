import { useState } from 'react'
import SegmentedControl from '../components/ui/SegmentedControl.jsx'
import { useToast } from '../components/toast-context.js'
import { api, getApiUrl, setApiUrl, writeDefaults } from '../api'
import { useAuth } from '../context/auth-context.js'
import { ActivityIcon, CpuIcon, ServerIcon, SettingsIcon, ShieldAlertIcon } from '../components/icons.jsx'

const SCAN_MODES = [
  { value: 'TCP', label: 'TCP' },
  { value: 'UDP', label: 'UDP' },
  { value: 'ARP', label: 'ARP' },
  { value: 'PING', label: 'Ping' },
  { value: 'ICMP', label: 'ICMP' },
]

export default function SettingsPage() {
  const toast = useToast()
  const { logout } = useAuth()

  const stored = JSON.parse(localStorage.getItem('ds-scan-defaults') || '{}')
  const [config, setConfig] = useState({
    mode: 'TCP',
    range: '100',
    timeout: 1,
    concurrency: 100,
    serviceDetection: true,
    ...stored,
  })
  const [apiUrl, setApiUrlState] = useState(getApiUrl())
  const [testing, setTesting] = useState(false)
  const [darkMode, setDarkMode] = useState(document.documentElement.dataset.theme !== 'light')
  const [compactMode, setCompactMode] = useState(document.documentElement.dataset.compact === 'true')

  const saveConfig = (e) => {
    e.preventDefault()
    writeDefaults(config)
    toast('Scanner defaults saved', 'ok')
  }

  const saveApiUrl = () => {
    const clean = setApiUrl(apiUrl)
    setApiUrlState(clean)
    toast(`API URL saved: ${clean}`, 'ok')
  }

  const testConnection = async () => {
    setTesting(true)
    try {
      await api('/api/health', { auth: false })
      toast(`Backend API is reachable at ${getApiUrl()}`, 'ok')
    } catch (err) {
      toast(err.message, 'err')
    } finally {
      setTesting(false)
    }
  }

  const applyTheme = (dark) => {
    setDarkMode(dark)
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.setItem('ps-theme', dark ? 'dark' : 'light')
  }

  const applyCompact = (compact) => {
    setCompactMode(compact)
    document.documentElement.dataset.compact = compact ? 'true' : 'false'
    localStorage.setItem('ps-compact', compact ? 'true' : 'false')
  }

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Configure scanner defaults, backend connection and interface behavior.</p>
        </div>
      </div>

      <div className="settings-grid">
        <form className="card form-panel" style={{ padding: 'var(--card-pad)' }} onSubmit={saveConfig}>
          <h2 className="settings-section-title">
            <SettingsIcon />
            Scanner Defaults
          </h2>

          <div className="settings-form">
            <div className="field-row">
              <div className="field">
                <span className="field-label">Default scan mode</span>
                <SegmentedControl
                  ariaLabel="Default scan mode"
                  options={SCAN_MODES}
                  value={config.mode}
                  onChange={(v) => setConfig((c) => ({ ...c, mode: v }))}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="defaultRange">
                  Default port range
                </label>
                <select
                  id="defaultRange"
                  className="select"
                  value={config.range}
                  onChange={(e) => setConfig((c) => ({ ...c, range: e.target.value }))}
                >
                  <option value="100">Top 100</option>
                  <option value="1000">Well-known (1-1024)</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
            </div>

            <div className="field-row">
              <div className="field">
                <label className="field-label" htmlFor="cfgTimeout">
                  Timeout (seconds)
                </label>
                <input
                  id="cfgTimeout"
                  className="input mono"
                  type="number"
                  min="0.2"
                  max="10"
                  step="0.2"
                  value={config.timeout}
                  onChange={(e) => setConfig((c) => ({ ...c, timeout: Number(e.target.value) }))}
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="cfgConcurrency">
                  Concurrent connections
                </label>
                <input
                  id="cfgConcurrency"
                  className="input mono"
                  type="number"
                  min="1"
                  max="500"
                  value={config.concurrency}
                  onChange={(e) => setConfig((c) => ({ ...c, concurrency: Number(e.target.value) }))}
                />
              </div>
            </div>

            <div className="check-row">
              <span className="check-label">
                Service detection
                <span className="check-hint">Grab banners from open TCP ports by default</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(config.serviceDetection)}
                aria-label="Service detection"
                className={`toggle${config.serviceDetection ? ' on' : ''}`}
                onClick={() => setConfig((c) => ({ ...c, serviceDetection: !c.serviceDetection }))}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary">
                Save Changes
              </button>
            </div>
          </div>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="card form-panel" onSubmit={(e) => e.preventDefault()}>
            <h2 className="settings-section-title">
              <ServerIcon />
              Backend
            </h2>

            <div className="backend-status-box" style={{ marginBottom: 18 }}>
              <span className="stat-icon green" style={{ width: 36, height: 36 }}>
                <ActivityIcon />
              </span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>Backend API</div>
                <div style={{ fontSize: 12.5, color: 'var(--text-3)', fontWeight: 600 }} className="mono">
                  {apiUrl.replace(/^https?:\/\//, '')}
                </div>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" style={{ marginLeft: 'auto' }} onClick={testConnection} disabled={testing}>
                {testing ? 'Testing...' : 'Test Connection'}
              </button>
            </div>

            <form onSubmit={saveApiUrl}>
              <div className="field">
                <label className="field-label" htmlFor="apiUrl">
                  API URL
                </label>
                <input id="apiUrl" className="input mono" value={apiUrl} onChange={(e) => setApiUrlState(e.target.value)} spellCheck="false" />
                <p style={{ fontSize: 12.5, color: 'var(--text-3)' }}>
                  Requests are sent to <span className="mono">{apiUrl.replace(/\/+$/, '')}/api/scan</span>. Point this at your deployed Flask backend.
                </p>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
                <button type="submit" className="btn btn-secondary">
                  Save API URL
                </button>
              </div>
            </form>

            <div className="notice" style={{ marginTop: 16 }}>
              <ShieldAlertIcon />
              <span>The scanner engine runs server-side. Keep your API private and rate-limited.</span>
            </div>
          </section>

          <section className="card form-panel">
            <h2 className="settings-section-title">
              <CpuIcon />
              Appearance &amp; Session
            </h2>

            <div className="appearance-row" style={{ paddingBottom: 14, borderBottom: '1px solid var(--border)' }}>
              <span className="check-label">
                Dark mode
                <span className="check-hint">Recommended for security operations</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={darkMode}
                aria-label="Dark mode"
                className={`toggle${darkMode ? ' on' : ''}`}
                onClick={() => applyTheme(!darkMode)}
              />
            </div>

            <div className="appearance-row" style={{ paddingBlock: 14, borderBottom: '1px solid var(--border)' }}>
              <span className="check-label">
                Compact mode
                <span className="check-hint">Denser tables and reduced spacing</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={compactMode}
                aria-label="Compact mode"
                className={`toggle${compactMode ? ' on' : ''}`}
                onClick={() => applyCompact(!compactMode)}
              />
            </div>

            <div className="appearance-row" style={{ paddingTop: 16 }}>
              <span className="check-label">
                Log out
                <span className="check-hint">End this session on this device</span>
              </span>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => {
                  logout()
                  toast('Logged out', 'info')
                }}
              >
                Log out
              </button>
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}
