import { useState } from 'react'
import SegmentedControl from '../components/ui/SegmentedControl.jsx'
import { useToast } from '../components/toast-context.js'
import { writeDefaults } from '../api'
import { useAuth } from '../context/auth-context.js'
import { CpuIcon, SettingsIcon } from '../components/icons.jsx'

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
  const [darkMode, setDarkMode] = useState(document.documentElement.dataset.theme !== 'light')
  const [compactMode, setCompactMode] = useState(document.documentElement.dataset.compact === 'true')

  const saveConfig = (e) => {
    e.preventDefault()
    writeDefaults(config)
    toast('Scanner defaults saved', 'ok')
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
          <p className="page-subtitle">Configure scanner defaults and interface behavior.</p>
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
