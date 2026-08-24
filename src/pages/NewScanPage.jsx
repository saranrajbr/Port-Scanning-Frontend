import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import SegmentedControl from '../components/ui/SegmentedControl.jsx'
import { useToast } from '../components/toast-context.js'
import { readDefaults } from '../api'
import { AlertTriangleIcon, ChevronDownIcon, CrosshairIcon, ShieldAlertIcon } from '../components/icons.jsx'

const SCAN_MODES = [
  { value: 'TCP', label: 'TCP' },
  { value: 'UDP', label: 'UDP' },
  { value: 'ARP', label: 'ARP' },
  { value: 'PING', label: 'Ping' },
  { value: 'ICMP', label: 'ICMP' },
]

const MODE_HINTS = {
  TCP: 'Full connect probe against the selected ports',
  UDP: 'Datagram probe; open|filtered detection',
  ARP: 'Layer-2 MAC resolution on the local network',
  PING: 'ICMP echo reachability and latency check',
  ICMP: 'Ping-sweep of the target /24 subnet for live hosts',
}

const PORT_RANGES = [
  { value: '100', label: 'Top 100' },
  { value: '1000', label: 'Well-known (1-1024)' },
  { value: 'custom', label: 'Custom' },
]

const INITIAL_FORM = {
  target: '',
  mode: 'TCP',
  range: '100',
  customPorts: '',
  timeout: 1,
  concurrency: 100,
  serviceDetection: true,
  ...readDefaults(),
}

const USES_PORTS = ['TCP', 'UDP']

export default function NewScanPage() {
  const [form, setForm] = useState(INITIAL_FORM)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const navigate = useNavigate()
  const toast = useToast()

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }))
  const usesPorts = USES_PORTS.includes(form.mode)

  const isValidTarget = form.target.trim().length > 0
  const validCustomPorts =
    !usesPorts || form.range !== 'custom' || /^(\d{1,5})(\s*,\s*\d{1,5})*$/.test(form.customPorts.trim())

  const startScan = (e) => {
    e.preventDefault()
    if (!isValidTarget || !validCustomPorts) return
    toast(`${form.mode} scan queued for ${form.target.trim()}`, 'ok')
    navigate('/progress', {
      state: { form: { ...form, target: form.target.trim() } },
    })
  }

  const clearForm = () => {
    setForm(INITIAL_FORM)
    setAdvancedOpen(false)
  }

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Start New Scan</h1>
          <p className="page-subtitle">Run a controlled scan against an authorized target.</p>
        </div>
      </div>

      <div className="scan-form-grid">
        <form className="form-panel" onSubmit={startScan}>
          <div className="form-body">
            <div className="field">
              <label className="field-label" htmlFor="target">
                Target
              </label>
              <input
                id="target"
                className="input mono"
                placeholder={form.mode === 'ARP' ? '192.168.1.10 (LAN host)' : form.mode === 'ICMP' ? '192.168.1.0/24 or any LAN IP' : 'example.com or 192.168.1.10'}
                value={form.target}
                onChange={(e) => set('target')(e.target.value)}
                autoComplete="off"
                spellCheck="false"
              />
            </div>

            <div className="field-row">
              <div className="field">
                <span className="field-label" id="mode-label">
                  Scan Mode
                </span>
                <SegmentedControl ariaLabel="Scan mode" options={SCAN_MODES} value={form.mode} onChange={set('mode')} />
                <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>{MODE_HINTS[form.mode]}</span>
              </div>

              <div className="field">
                <label className="field-label" htmlFor="range">
                  Port Range {!usesPorts && <span style={{ color: 'var(--text-3)', fontWeight: 400 }}>(TCP/UDP only)</span>}
                </label>
                <select
                  id="range"
                  className="select"
                  value={form.range}
                  onChange={(e) => set('range')(e.target.value)}
                  disabled={!usesPorts}
                  style={!usesPorts ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
                >
                  {PORT_RANGES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {usesPorts && form.range === 'custom' && (
              <div className="field custom-port-input">
                <label className="field-label" htmlFor="customPorts">
                  Custom Ports
                </label>
                <input
                  id="customPorts"
                  className={`input mono${validCustomPorts ? '' : ' invalid'}`}
                  placeholder="22, 80, 443, 8000-8100"
                  value={form.customPorts}
                  onChange={(e) => set('customPorts')(e.target.value)}
                  autoComplete="off"
                  aria-invalid={!validCustomPorts}
                />
                {!validCustomPorts && (
                  <span style={{ color: 'var(--red)', fontSize: 12.5 }}>
                    Enter comma-separated port numbers or ranges only.
                  </span>
                )}
              </div>
            )}
          </div>

          <button type="button" className={`advanced-toggle${advancedOpen ? ' open' : ''}`} onClick={() => setAdvancedOpen((v) => !v)} aria-expanded={advancedOpen}>
            Advanced Options
            <ChevronDownIcon />
          </button>

          {advancedOpen && (
            <div className="advanced-body">
              <div className="field-row">
                <div className="field">
                  <label className="field-label" htmlFor="timeout">
                    Timeout (seconds)
                  </label>
                  <input
                    id="timeout"
                    className="input mono"
                    type="number"
                    min="0.2"
                    max="10"
                    step="0.2"
                    value={form.timeout}
                    onChange={(e) => set('timeout')(Number(e.target.value))}
                  />
                </div>
                <div className="field">
                  <label className="field-label" htmlFor="concurrency">
                    Concurrent Connections
                  </label>
                  <input
                    id="concurrency"
                    className="input mono"
                    type="number"
                    min="1"
                    max="500"
                    value={form.concurrency}
                    onChange={(e) => set('concurrency')(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="check-row">
                <span className="check-label">
                  Service detection
                  <span className="check-hint">Grab banners from open TCP ports</span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={Boolean(form.serviceDetection)}
                  aria-label="Service detection"
                  className={`toggle${form.serviceDetection ? ' on' : ''}`}
                  onClick={() => set('serviceDetection')(!form.serviceDetection)}
                />
              </div>
            </div>
          )}

          <div className="advanced-body" style={{ borderTop: 'none', paddingTop: 22 }}>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={!isValidTarget || !validCustomPorts}>
                <CrosshairIcon />
                Start Scan
              </button>
              <button type="button" className="btn btn-secondary" onClick={clearForm}>
                Clear
              </button>
            </div>

            <div className="notice" role="note">
              <ShieldAlertIcon />
              <span>Only scan systems you own or have explicit permission to test.</span>
            </div>
          </div>
        </form>

        <aside className="side-panel" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 className="section-title">How it works</h2>
          {[
            ['Resolve', 'The target hostname is resolved to an IP address before scanning begins.'],
            [
              'Probe',
              usesPorts
                ? `Each ${form.mode === 'UDP' ? 'UDP datagram' : 'TCP connection'} is checked across the selected port range.`
                : form.mode === 'ARP'
                  ? 'A layer-2 ARP request resolves the MAC address of the host.'
                  : form.mode === 'PING'
                    ? 'An ICMP echo request measures reachability and latency.'
                    : 'Every host in the /24 subnet receives an ICMP echo probe.',
            ],
            ['Report', 'Results are stored to your account and compiled into a detailed report.'],
          ].map(([title, desc], i) => (
            <div key={title} style={{ display: 'flex', gap: 14 }}>
              <span className="stat-icon blue" style={{ width: 30, height: 30 }}>
                {i + 1}
              </span>
              <div>
                <div style={{ fontWeight: 600, fontSize: 13.5 }}>{title}</div>
                <p style={{ color: 'var(--text-2)', fontSize: 13, marginTop: 2 }}>{desc}</p>
              </div>
            </div>
          ))}
          <div className="notice" style={{ marginTop: 'auto' }}>
            <AlertTriangleIcon />
            <span>Unauthorized scanning of networks you do not own may be illegal.</span>
          </div>
        </aside>
      </div>
    </main>
  )
}
