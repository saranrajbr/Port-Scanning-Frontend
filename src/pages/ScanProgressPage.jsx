import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Badge from '../components/ui/Badge.jsx'
import { useToast } from '../components/toast-context.js'
import { api, LAST_SCAN_KEY } from '../api'
import { TerminalIcon } from '../components/icons.jsx'

function clock() {
  return new Date().toLocaleTimeString('en-GB', { hour12: false })
}

const STAGE_MESSAGES = [
  'Resolving target...',
  'Opening connection to scan engine...',
  'Scan engine accepted the request...',
  'Probing target, please stand by...',
]

export default function ScanProgressPage() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const toast = useToast()

  const form = state?.form
  const target = form?.target || 'unknown target'
  const mode = (form?.mode || 'TCP').toUpperCase()

  const [percent, setPercent] = useState(0)
  const [status, setStatus] = useState(form ? 'running' : 'error')
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const [logs, setLogs] = useState([])
  const [elapsed, setElapsed] = useState('0.0s')
  const startRef = useRef(0)
  const terminalRef = useRef(null)
  const navigatedRef = useRef(false)

  const ring = useMemo(() => {
    const radius = 74
    const circumference = 2 * Math.PI * radius
    return { radius, circumference, offset: circumference * (1 - Math.min(percent, 100) / 100) }
  }, [percent])

  const done = status === 'completed'
  const failed = status === 'failed'

  useEffect(() => {
    const node = terminalRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [logs])

  useEffect(() => {
    if (!form) return undefined

    startRef.current = Date.now()
    let stageIndex = 0
    pushLog(`Queued ${mode} scan against ${target}`, 'term-info')

    // Slow the simulated ring down as it approaches completion while waiting for the server.
    const timer = setInterval(() => {
      const seconds = (Date.now() - startRef.current) / 1000
      setElapsed(`${seconds.toFixed(1)}s`)
      setPercent((p) => p + Math.max((92 - p) * 0.04, 0.15))
      if (stageIndex < STAGE_MESSAGES.length) {
        pushLog(STAGE_MESSAGES[stageIndex], 'term-info')
        stageIndex += 1
      }
    }, 900)

    api('/api/scan', {
      method: 'POST',
      body: {
        target: form.target,
        mode: form.mode.toLowerCase(),
        range: String(form.range),
        customPorts: form.customPorts,
        timeout: Number(form.timeout) || 1,
        concurrency: Number(form.concurrency) || 100,
        serviceDetection: Boolean(form.serviceDetection),
      },
    })
      .then((data) => {
        clearInterval(timer)
        setResult(data)
        setPercent(100)
        for (const line of data.terminal || []) {
          const isOpen = /open/i.test(line)
          const isUp = /up|reply/i.test(line)
          pushLog(line, isOpen || isUp ? 'term-open' : 'term-accent')
        }
        setStatus(data.error ? 'failed' : 'completed')
      })
      .catch((err) => {
        clearInterval(timer)
        setError(err.message)
        pushLog(`ERROR: ${err.message}`, 'term-accent')
        setStatus('failed')
      })

    function pushLog(text, cls) {
      setLogs((prev) => [...prev.slice(-120), { time: clock(), text, cls }])
    }

    return () => clearInterval(timer)
  }, [form, mode, target])

  useEffect(() => {
    if (!done || navigatedRef.current || !result) return undefined
    navigatedRef.current = true

    try {
      sessionStorage.setItem(LAST_SCAN_KEY, JSON.stringify(result))
    } catch {
      /* storage full */
    }

    toast('Scan completed successfully', 'ok')
    const t = setTimeout(
      () =>
        navigate(`/results/${result.id || 'latest'}`, {
          replace: true,
          state: { scan: result },
        }),
      1600,
    )
    return () => clearTimeout(t)
  }, [done, result, navigate, toast])

  if (!form) {
    return (
      <main className="page">
        <div className="card">
          <div className="empty-state">
            <p className="empty-title">No scan is running</p>
            <p className="empty-desc">Start a new scan to see live progress here.</p>
            <button className="btn btn-primary" onClick={() => navigate('/new-scan')}>
              Start New Scan
            </button>
          </div>
        </div>
      </main>
    )
  }

  const summary = result?.summary || {}
  const openCount = summary.open ?? 0

  return (
    <main className="page">
      <div className="progress-head">
        <div>
          <h1 className="page-title">Scanning target</h1>
          <div className="target-line">
            <span className="target-name">{target}</span>
            <Badge pulse={!done && !failed}>{failed ? 'Failed' : done ? 'Completed' : 'Scanning...'}</Badge>
          </div>
        </div>
        <button
          className={`btn ${done ? 'btn-primary' : 'btn-secondary'}`}
          disabled={!done}
          onClick={() =>
            result &&
            navigate(`/results/${result.id || 'latest'}`, { replace: true, state: { scan: result } })
          }
        >
          View Results
        </button>
      </div>

      <div className="progress-layout">
        <div className="progress-main">
          <section className="card ring-panel" aria-label="Scan progress">
            <div className="progress-ring" role="img" aria-label={`Scan progress ${Math.min(percent, 100)} percent`}>
              <svg width="184" height="184" viewBox="0 0 184 184">
                <circle className="progress-ring-track" cx="92" cy="92" r={ring.radius} fill="none" strokeWidth="11" />
                <circle
                  className={`progress-ring-bar${done ? ' done' : failed ? ' failed' : ''}`}
                  cx="92"
                  cy="92"
                  r={ring.radius}
                  fill="none"
                  strokeWidth="11"
                  strokeLinecap="round"
                  strokeDasharray={ring.circumference}
                  strokeDashoffset={ring.offset}
                />
              </svg>
              <div className="progress-ring-label">
                <div className="progress-ring-value">{Math.floor(Math.min(percent, 100))}%</div>
                <div className="progress-ring-caption">{done ? 'Done' : failed ? 'Error' : 'Scanning'}</div>
              </div>
            </div>

            <div className="live-stats card" style={{ width: '100%' }}>
              <div className="live-stat">
                <div className="live-stat-label">Mode</div>
                <div className="live-stat-value">{mode}</div>
              </div>
              <div className="live-stat">
                <div className="live-stat-label">Open Ports</div>
                <div className="live-stat-value open">{openCount}</div>
              </div>
              <div className="live-stat">
                <div className="live-stat-label">Closed</div>
                <div className="live-stat-value">{summary.closed ?? '-'}</div>
              </div>
              <div className="live-stat">
                <div className="live-stat-label">Filtered</div>
                <div className="live-stat-value">{summary.filtered ?? '-'}</div>
              </div>
            </div>

            <div style={{ color: 'var(--text-3)', fontSize: 13 }}>
              Scan duration{' '}
              <span className="mono" style={{ color: 'var(--text)' }}>
                {elapsed}
              </span>
            </div>

            {failed && (
              <div className="notice" role="alert">
                <TerminalIcon />
                <span>{error || 'The scan failed. Check the log and try again.'}</span>
              </div>
            )}
          </section>
        </div>

        <section className="terminal" aria-label="Live scan activity">
          <div className="terminal-bar">
            <TerminalIcon />
            Live Activity
            <span style={{ marginLeft: 'auto', color: 'var(--text-3)', fontWeight: 500 }}>{target}</span>
          </div>
          <div className="terminal-body" ref={terminalRef}>
            {logs.map((line, i) => (
              <div key={i}>
                <span className="term-time">[{line.time}]</span>
                <span className={line.cls}>{line.text}</span>
              </div>
            ))}
            {!done && !failed && <span className="term-time">_</span>}
          </div>
        </section>
      </div>
    </main>
  )
}
