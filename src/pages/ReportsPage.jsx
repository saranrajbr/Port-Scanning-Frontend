import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Badge from '../components/ui/Badge.jsx'
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import { useToast } from '../components/toast-context.js'
import { api } from '../api'
import { DownloadIcon, EyeIcon, FileTextIcon, RefreshIcon, TrashIcon } from '../components/icons.jsx'

function riskFor(report) {
  const open = report.summary?.open ?? 0
  if (open === 0) return 'Low'
  if ((report.risky_ports || []).length > 0) return 'High'
  if (open <= 3) return 'Low'
  return 'Medium'
}

function formatDate(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

export default function ReportsPage() {
  const [scans, setScans] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)
  const navigate = useNavigate()
  const toast = useToast()

  useEffect(() => {
    api('/api/scans')
      .then((data) => setScans(data.scans || []))
      .catch((err) => setLoadError(err.message))
  }, [])

  const refresh = () => {
    setLoadError(null)
    api('/api/scans')
      .then((data) => {
        setScans(data.scans || [])
        toast('Reports refreshed', 'ok')
      })
      .catch((err) => setLoadError(err.message))
  }

  const reports = useMemo(
    () =>
      (scans || []).map((s) => ({
        id: s.id,
        target: s.target,
        date: s.created_at,
        mode: s.mode,
        openPorts: s.summary?.open ?? 0,
        risky: s.risky_ports || [],
        risk: riskFor(s),
        status: 'Ready',
      })),
    [scans],
  )

  const confirmDelete = async () => {
    const victim = pendingDelete
    setPendingDelete(null)
    try {
      await api(`/api/scans/${victim.id}`, { method: 'DELETE' })
      setScans((list) => list.filter((s) => s.id !== victim.id))
      toast(`Report for ${victim.target} deleted`, 'warn')
    } catch (err) {
      toast(err.message, 'err')
    }
  }

  const downloadReport = async (report) => {
    try {
      const full = await api(`/api/scans/${report.id}`)
      const blob = new Blob([JSON.stringify(full, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `portscan-${report.target.replace(/[^a-z0-9.-]/gi, '_')}-${report.id.slice(0, 8)}.json`
      a.click()
      URL.revokeObjectURL(url)
      toast('Report downloaded', 'ok')
    } catch (err) {
      toast(err.message, 'err')
    }
  }

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Security Scan Reports</h1>
          <p className="page-subtitle">Compiled findings from completed scans across your targets.</p>
        </div>
        <div className="header-actions">
          <button className="btn btn-secondary" onClick={refresh}>
            <RefreshIcon />
            Refresh
          </button>
        </div>
      </div>

      {loadError && (
        <div className="notice" role="alert">
          <FileTextIcon />
          <span>Could not load reports: {loadError}</span>
        </div>
      )}

      {!scans && !loadError ? (
        <div className="card">
          <div className="empty-state">
            <span className="skeleton" style={{ width: 220, height: 16 }} />
            <span className="skeleton" style={{ width: 160, height: 16 }} />
          </div>
        </div>
      ) : reports.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={FileTextIcon}
            title="No reports yet"
            description="Run a scan and it will appear here as a compiled security report."
            action={
              <button className="btn btn-primary" onClick={() => navigate('/new-scan')}>
                Start New Scan
              </button>
            }
          />
        </div>
      ) : (
        <section className="reports-grid" aria-label="Scan reports">
          {reports.map((report) => (
            <article key={report.id} className="report-card">
              <div className="report-top">
                <div>
                  <div className="report-target">{report.target}</div>
                  <div className="report-date">
                    Scanned {formatDate(report.date)} · {report.mode}
                  </div>
                </div>
                <Badge>{report.status}</Badge>
              </div>

              <div className="report-stats">
                <span className="report-stat">
                  <strong>{report.openPorts}</strong> open ports
                </span>
                <span className="report-stat">
                  <strong>{report.risky.length}</strong> high-risk ports
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 13, color: 'var(--text-3)' }}>Overall risk</span>
                <Badge>{report.risk}</Badge>
              </div>

              <div className="report-actions">
                <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/results/${report.id}`)}>
                  <EyeIcon />
                  View
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => downloadReport(report)}>
                  <DownloadIcon />
                  Download
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  style={{ marginLeft: 'auto', color: '#f87171' }}
                  onClick={() => setPendingDelete(report)}
                  aria-label={`Delete report for ${report.target}`}
                >
                  <TrashIcon />
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this report?"
        message={
          pendingDelete
            ? `The report for ${pendingDelete.target} will be permanently removed. This action cannot be undone.`
            : ''
        }
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </main>
  )
}
