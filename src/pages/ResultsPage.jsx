import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import Badge from '../components/ui/Badge.jsx'
import Drawer from '../components/ui/Drawer.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import { useToast } from '../components/toast-context.js'
import { api, LAST_SCAN_KEY } from '../api'
import { AlertTriangleIcon, CopyIcon, CpuIcon, TerminalIcon } from '../components/icons.jsx'

function SummaryCard({ tone, value, label }) {
  return (
    <article className="sum-card">
      <span className="sum-swatch" style={{ background: tone }} />
      <div>
        <div className="sum-value">{value}</div>
        <div className="sum-label">{label}</div>
      </div>
    </article>
  )
}

export default function ResultsPage() {
  const { scanId = 'latest' } = useParams()
  return <ResultsContent key={scanId} scanId={scanId} />
}

function ResultsContent({ scanId }) {
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()

  // All mount-time resolution happens here so effects only perform async fetches.
  function initState() {
    if (location.state?.scan) return { scan: location.state.scan, error: null, loading: false }
    if (scanId === 'latest') {
      try {
        const cached = JSON.parse(sessionStorage.getItem(LAST_SCAN_KEY))
        if (cached) return { scan: cached, error: null, loading: false }
      } catch {
        /* ignore malformed cache */
      }
      return { scan: null, error: 'No recent scan found in this session.', loading: false }
    }
    return { scan: null, error: null, loading: true }
  }

  const [state, setState] = useState(initState)
  const [filter, setFilter] = useState('All')
  const [selectedPort, setSelectedPort] = useState(null)

  useEffect(() => {
    if (state.scan || state.error) return undefined
    let cancelled = false
    api(`/api/scans/${scanId}`)
      .then((data) => !cancelled && setState({ scan: data, error: null, loading: false }))
      .catch((err) => !cancelled && setState({ scan: null, error: err.message, loading: false }))
    return () => {
      cancelled = true
    }
  }, [scanId, state.scan, state.error])

  const result = state.scan
  const { loading, error } = state

  const counts = useMemo(() => {
    if (!result) return {}
    return result.ports.reduce(
      (acc, p) => {
        acc[p.state] += 1
        acc.All += 1
        return acc
      },
      { All: 0, OPEN: 0, CLOSED: 0, FILTERED: 0 },
    )
  }, [result])

  const visiblePorts = result ? (filter === 'All' ? result.ports : result.ports.filter((p) => p.state === filter)) : []

  const copyDetails = () => {
    const text = [
      `Port ${selectedPort.port}/${selectedPort.protocol}`,
      `State: ${selectedPort.state}`,
      `Service: ${selectedPort.service}`,
      selectedPort.banner ? `Banner: ${selectedPort.banner}` : null,
      `Risk: ${selectedPort.risk}`,
    ]
      .filter(Boolean)
      .join('\n')
    navigator.clipboard
      .writeText(text)
      .then(() => toast('Port details copied to clipboard', 'ok'))
      .catch(() => toast('Could not access clipboard', 'err'))
  }

  if (!loading && (!result || error)) {
    return (
      <main className="page">
        <div className="card">
          <EmptyState
            icon={AlertTriangleIcon}
            title="Scan results unavailable"
            description={error || `No stored results match "${scanId}".`}
            action={
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn btn-secondary" onClick={() => navigate(-1)}>
                  Go Back
                </button>
                <Link to="/new-scan" className="btn btn-primary">
                  Start New Scan
                </Link>
              </div>
            }
          />
        </div>
      </main>
    )
  }

  const summary = result.summary || { open: 0, closed: 0, filtered: 0, total: 0 }
  const os = result.os || { name: null, confidence: null }
  const isHostList = (result.table || []).length > 1

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Scan Results</h1>
          <div className="results-meta" style={{ marginTop: 12 }}>
            <span className="meta-chip">
              Target <strong>{result.target}</strong>
            </span>
            {result.ip && (
              <span className="meta-chip">
                IP <strong>{result.ip}</strong>
              </span>
            )}
            <span className="meta-chip">
              Mode <strong>{result.mode}</strong>
            </span>
            {typeof result.duration === 'number' && (
              <span className="meta-chip">
                Duration <strong>{result.duration}s</strong>
              </span>
            )}
            <span className="meta-chip">
              Status <Badge>{result.status || 'Completed'}</Badge>
            </span>
          </div>
        </div>
        <div className="header-actions">
          <Link to="/history" className="btn btn-secondary">
            Scan History
          </Link>
        </div>
      </div>

      <section className="summary-cards" aria-label="Result summary">
        <SummaryCard tone="var(--green)" value={summary.open} label={isHostList ? 'Live Hosts' : 'Open'} />
        <SummaryCard tone="var(--text-3)" value={summary.closed} label="Closed" />
        <SummaryCard tone="var(--amber)" value={summary.filtered} label="Filtered" />
        <SummaryCard tone="var(--accent)" value={summary.total} label="Total Probed" />
      </section>

      {!isHostList && result.ports?.length > 0 && (
        <section aria-label="Detected ports" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="section-head">
            <h2 className="section-title">Detected Ports</h2>
            <div className="filter-chips" role="tablist" aria-label="Filter ports by state">
              {['All', 'OPEN', 'CLOSED', 'FILTERED'].map((f) => (
                <button key={f} role="tab" aria-selected={filter === f} className={filter === f ? 'active' : undefined} onClick={() => setFilter(f)}>
                  {f} ({counts[f] ?? 0})
                </button>
              ))}
            </div>
          </div>

          <div className="card table-card">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Port</th>
                    <th>Protocol</th>
                    <th>State</th>
                    <th>Service</th>
                    <th>Risk</th>
                  </tr>
                </thead>
                <tbody>
                  {loading &&
                    Array.from({ length: 6 }).map((_, i) => (
                      <tr key={`sk-${i}`}>
                        {Array.from({ length: 5 }).map((__, j) => (
                          <td key={j}>
                            <span className="skeleton" style={{ width: j === 4 ? 110 : 60, display: 'block' }} />
                          </td>
                        ))}
                      </tr>
                    ))}

                  {!loading &&
                    visiblePorts.map((p) => (
                      <tr
                        key={`${p.port}-${p.protocol}`}
                        className={p.state === 'OPEN' ? 'clickable' : undefined}
                        tabIndex={p.state === 'OPEN' ? 0 : undefined}
                        aria-label={p.state === 'OPEN' ? `Open details for port ${p.port}` : undefined}
                        onClick={() => p.state === 'OPEN' && setSelectedPort(p)}
                        onKeyDown={(e) => e.key === 'Enter' && p.state === 'OPEN' && setSelectedPort(p)}
                      >
                        <td className="mono" style={{ fontWeight: 600 }}>
                          {p.port}
                        </td>
                        <td className="cell-dim">{p.protocol}</td>
                        <td>
                          <Badge>{p.state}</Badge>
                        </td>
                        <td style={{ fontWeight: 500 }}>{p.service}</td>
                        <td>{p.risk === '-' ? <span className="cell-dim">-</span> : <Badge>{p.risk}</Badge>}</td>
                      </tr>
                    ))}

                  {!loading && visiblePorts.length === 0 && (
                    <tr>
                      <td colSpan={5}>
                        <EmptyState title="No ports in this state" description="Try a different filter to see more results." />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {!loading && (
              <div className="table-footer">
                <span>
                  Showing {visiblePorts.length} of {summary.total} probed ports
                </span>
                <span>Select an open port to inspect its banner</span>
              </div>
            )}
          </div>
        </section>
      )}

      {(result.table || []).length > 0 && (
        <section aria-label="Discovered hosts" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="section-head">
            <h2 className="section-title">{isHostList ? 'Discovered Hosts' : 'Host Details'}</h2>
          </div>
          <div className="card table-card">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>IP</th>
                    <th>Status</th>
                    <th>OS</th>
                    <th>Latency</th>
                    <th>Type</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {result.table.map((row, i) => (
                    <tr key={`${row.ip}-${i}`}>
                      <td className="mono" style={{ fontWeight: 600 }}>
                        {row.ip}
                      </td>
                      <td>
                        <Badge>{row.status}</Badge>
                      </td>
                      <td className="cell-dim">{row.os}</td>
                      <td className="mono cell-dim">{row.latency}</td>
                      <td className="cell-dim">{row.type}</td>
                      <td className="mono cell-dim">{String(row.time).slice(0, 8)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {os.name && (
        <section aria-label="Operating system detection">
          <div className="section-head" style={{ marginBottom: 12 }}>
            <h2 className="section-title">Operating System Detection</h2>
          </div>
          <div className="card os-card">
            <span className="os-icon">
              <CpuIcon />
            </span>
            <div style={{ flex: 1 }}>
              <div className="os-name">{os.name}</div>
              <div style={{ fontSize: 13, color: 'var(--text-3)' }}>Confidence</div>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <div className="confidence-bar">
                  <div className="confidence-fill" style={{ width: `${os.confidence ?? 50}%` }} />
                </div>
                <span className="confidence-num mono">{os.confidence ?? 50}%</span>
              </div>
            </div>
            <Badge tone="info">Fingerprinted</Badge>
          </div>
        </section>
      )}

      {(result.terminal || []).length > 0 && (
        <section className="terminal" aria-label="Raw scan output">
          <div className="terminal-bar">
            <TerminalIcon />
            Raw Output
            <span style={{ marginLeft: 'auto', color: 'var(--text-3)', fontWeight: 500 }}>{result.target}</span>
          </div>
          <div className="terminal-body">
            {result.terminal.map((line, i) => (
              <div key={i}>
                <span className={/open|up|reply/i.test(line) ? 'term-open' : 'term-info'}>{line}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <Drawer
        open={Boolean(selectedPort)}
        onClose={() => setSelectedPort(null)}
        title={selectedPort ? `Port ${selectedPort.port} / ${selectedPort.protocol}` : ''}
        footer={
          selectedPort && (
            <>
              <button className="btn btn-secondary" onClick={copyDetails}>
                <CopyIcon />
                Copy Details
              </button>
            </>
          )
        }
      >
        {selectedPort && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="kv-key">State</span>
              <Badge>{selectedPort.state}</Badge>
            </div>
            <div className="kv-list">
              <div className="kv-row">
                <span className="kv-key">Service</span>
                <span className="kv-value">{selectedPort.service}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Target</span>
                <span className="kv-value mono">{result.target}</span>
              </div>
            </div>

            <div>
              <div className="field-label" style={{ marginBottom: 8 }}>
                Banner
              </div>
              <div className="banner-box">{selectedPort.banner || 'No banner captured for this port.'}</div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="kv-key">Risk Assessment</span>
              {selectedPort.risk === '-' ? (
                <span style={{ color: 'var(--text-3)', fontSize: 13 }}>None</span>
              ) : (
                <Badge>{selectedPort.risk}</Badge>
              )}
            </div>
          </>
        )}
      </Drawer>
    </main>
  )
}
