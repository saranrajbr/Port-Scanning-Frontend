import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Badge from '../components/ui/Badge.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import { api } from '../api'
import {
  ActivityIcon,
  ChevronRightIcon,
  PlusIcon,
  ServerIcon,
  ShieldAlertIcon,
  TargetIcon,
} from '../components/icons.jsx'

const RISKY_PORTS = [23, 135, 137, 139, 445, 3389]

function formatDate(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '-'
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const [scans, setScans] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    api('/api/scans')
      .then((data) => !cancelled && setScans(data.scans || []))
      .catch((err) => !cancelled && setError(err.message))
    return () => {
      cancelled = true
    }
  }, [])

  const summary = {
    totalScans: scans?.length ?? '-',
    openPorts: scans?.reduce((acc, s) => acc + (s.stats?.threats || s.summary?.open || 0), 0) ?? '-',
    targetsScanned: scans ? new Set(scans.map((s) => s.target)).size : '-',
    criticalFindings:
      scans?.reduce(
        (acc, s) =>
          acc +
          (s.summary?.open > 0 && (s.risky_ports || []).some((p) => RISKY_PORTS.includes(p)) ? 1 : 0),
        0,
      ) ?? '-',
  }

  const recent = (scans || []).slice(0, 5)

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Network Security Scanner</h1>
          <p className="page-subtitle">Discover and analyze open network ports on authorized targets.</p>
        </div>
        <div className="header-actions">
          <Link to="/new-scan" className="btn btn-primary">
            <PlusIcon />
            New Scan
          </Link>
        </div>
      </div>

      {error && (
        <div className="notice" role="alert">
          <ShieldAlertIcon />
          <span>Could not load your scans: {error}</span>
        </div>
      )}

      <section className="stats-grid" aria-label="Summary statistics">
        {[
          { label: 'Total Scans', value: summary.totalScans, icon: ActivityIcon, tone: 'blue', foot: 'recorded on your account' },
          { label: 'Open Ports', value: summary.openPorts, icon: ServerIcon, tone: 'green', foot: 'across all targets' },
          { label: 'Targets Scanned', value: summary.targetsScanned, icon: TargetIcon, tone: 'amber', foot: 'unique destinations' },
          { label: 'Risky Findings', value: summary.criticalFindings, icon: ShieldAlertIcon, tone: 'red', foot: 'scans with risky ports open' },
        ].map(({ label, value, icon: Icon, tone, foot }) => (
          <article key={label} className="stat-card">
            <div className="stat-top">
              <span className="stat-label">{label}</span>
              <span className={`stat-icon ${tone}`}>
                <Icon />
              </span>
            </div>
            <div className="stat-value">{value}</div>
            <div className="stat-foot">{foot}</div>
          </article>
        ))}
      </section>

      <section aria-label="Recent scans" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="section-head">
          <h2 className="section-title">Recent Scans</h2>
          <Link to="/history" className="link-btn">
            View scan history
          </Link>
        </div>

        <div className="card table-card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Target</th>
                  <th>IP Address</th>
                  <th>Mode</th>
                  <th>Open</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {!scans &&
                  !error &&
                  Array.from({ length: 3 }).map((_, i) => (
                    <tr key={`sk-${i}`}>
                      {Array.from({ length: 7 }).map((__, j) => (
                        <td key={j}>
                          <span className="skeleton" style={{ width: j === 6 ? 16 : 70, display: 'block' }} />
                        </td>
                      ))}
                    </tr>
                  ))}

                {recent.map((scan) => (
                  <tr
                    key={scan.id}
                    className="clickable"
                    tabIndex={0}
                    onClick={() => navigate(`/results/${scan.id}`)}
                    onKeyDown={(e) => e.key === 'Enter' && navigate(`/results/${scan.id}`)}
                    aria-label={`View results for ${scan.target}`}
                  >
                    <td style={{ fontWeight: 600 }}>{scan.target}</td>
                    <td className="mono cell-dim">{scan.ip || '-'}</td>
                    <td>{scan.mode}</td>
                    <td className="mono" style={{ color: scan.summary?.open ? 'var(--green)' : undefined }}>
                      {scan.summary?.open ?? 0}
                    </td>
                    <td>
                      <Badge>{scan.status || 'Completed'}</Badge>
                    </td>
                    <td className="cell-dim">{formatDate(scan.created_at)}</td>
                    <td style={{ width: 36 }}>
                      <ChevronRightIcon size={16} style={{ color: 'var(--text-3)' }} />
                    </td>
                  </tr>
                ))}

                {scans && recent.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ padding: 0 }}>
                      <EmptyState
                        title="No scans yet"
                        description="Run your first scan to populate the dashboard with live findings."
                        action={
                          <button className="btn btn-primary" onClick={() => navigate('/new-scan')}>
                            Start New Scan
                          </button>
                        }
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {recent.length > 0 && (
            <div className="table-footer">
              <span>Showing {recent.length} of {scans.length} scans</span>
              <button className="link-btn" onClick={() => navigate('/history')}>
                See all activity
              </button>
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
