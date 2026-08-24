import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Badge from '../components/ui/Badge.jsx'
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx'
import EmptyState from '../components/ui/EmptyState.jsx'
import { useToast } from '../components/toast-context.js'
import { api } from '../api'
import { HistoryIcon, SearchIcon, ShieldAlertIcon, TrashIcon } from '../components/icons.jsx'

const PAGE_SIZE = 10

function dayOf(iso) {
  return String(iso || '').slice(0, 10)
}

function matchesDate(iso, range) {
  if (range === 'all') return true
  const day = dayOf(iso)
  if (!day) return false
  const today = new Date().toISOString().slice(0, 10)
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
  const weekCutoff = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10)
  if (range === 'today') return day === today
  if (range === 'yesterday') return day === yesterday
  if (range === 'week') return day >= weekCutoff
  return true
}

function formatDate(iso) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '-'
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function HistoryPage() {
  const [scans, setScans] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [search, setSearch] = useState('')
  const [targetFilter, setTargetFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [modeFilter, setModeFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [pendingDelete, setPendingDelete] = useState(null)
  const navigate = useNavigate()
  const toast = useToast()

  useEffect(() => {
    let cancelled = false
    api('/api/scans')
      .then((data) => !cancelled && setScans(data.scans || []))
      .catch((err) => !cancelled && setLoadError(err.message))
    return () => {
      cancelled = true
    }
  }, [])

  const targets = useMemo(() => ['all', ...new Set((scans || []).map((r) => r.target))], [scans])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (scans || []).filter(
      (row) =>
        (!q ||
          row.target.toLowerCase().includes(q) ||
          (row.id || '').toLowerCase().includes(q)) &&
        (targetFilter === 'all' || row.target === targetFilter) &&
        (statusFilter === 'all' || row.status === statusFilter) &&
        (modeFilter === 'all' || row.mode === modeFilter) &&
        matchesDate(row.created_at, dateFilter),
    )
  }, [scans, search, targetFilter, statusFilter, modeFilter, dateFilter])

  const pageCount = Math.max(Math.ceil(filtered.length / PAGE_SIZE), 1)
  const current = Math.min(page, pageCount)
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  const setPageSafe = (p) => {
    setPage(Math.min(Math.max(p, 1), pageCount))
  }

  const hasFilters =
    search !== '' || targetFilter !== 'all' || statusFilter !== 'all' || modeFilter !== 'all' || dateFilter !== 'all'

  const resetFilters = () => {
    setSearch('')
    setTargetFilter('all')
    setStatusFilter('all')
    setModeFilter('all')
    setDateFilter('all')
    setPage(1)
  }

  const confirmDelete = async () => {
    const victim = pendingDelete
    setPendingDelete(null)
    try {
      await api(`/api/scans/${victim.id}`, { method: 'DELETE' })
      setScans((list) => list.filter((s) => s.id !== victim.id))
      toast(`Scan of ${victim.target} deleted`, 'warn')
    } catch (err) {
      toast(err.message, 'err')
    }
  }

  const pages = Array.from({ length: pageCount }, (_, i) => i + 1)

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Scan History</h1>
          <p className="page-subtitle">
            {scans ? `${scans.length} recorded scans on your account.` : 'Loading your scans...'}
          </p>
        </div>
      </div>

      {loadError && (
        <div className="notice" role="alert">
          <ShieldAlertIcon />
          <span>Could not load history: {loadError}</span>
        </div>
      )}

      <section aria-label="Filters" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ position: 'relative' }}>
          <SearchIcon size={16} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }} />
          <input
            className="input"
            style={{ paddingLeft: 38 }}
            placeholder="Search scans..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            aria-label="Search scans"
          />
        </div>

        <div className="history-filters">
          <select className="select" value={targetFilter} onChange={(e) => { setTargetFilter(e.target.value); setPage(1) }} aria-label="Filter by target">
            {targets.map((t) => (
              <option key={t} value={t}>
                {t === 'all' ? 'All targets' : t}
              </option>
            ))}
          </select>
          <select className="select" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }} aria-label="Filter by status">
            <option value="all">Any status</option>
            <option value="Completed">Completed</option>
          </select>
          <select className="select" value={modeFilter} onChange={(e) => { setModeFilter(e.target.value); setPage(1) }} aria-label="Filter by scan mode">
            <option value="all">Any mode</option>
            <option value="TCP">TCP</option>
            <option value="UDP">UDP</option>
            <option value="ARP">ARP</option>
            <option value="PING">Ping</option>
            <option value="ICMP">ICMP</option>
          </select>
          <select className="select" value={dateFilter} onChange={(e) => { setDateFilter(e.target.value); setPage(1) }} aria-label="Filter by date">
            <option value="all">All dates</option>
            <option value="today">Today</option>
            <option value="yesterday">Yesterday</option>
            <option value="week">Last 7 days</option>
          </select>
          <button className="btn btn-secondary" onClick={resetFilters} disabled={!hasFilters}>
            Reset Filters
          </button>
        </div>
      </section>

      <div className="card table-card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Scan ID</th>
                <th>Target</th>
                <th>Mode</th>
                <th>Open Ports</th>
                <th>Duration</th>
                <th>Status</th>
                <th>Date</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {!scans && !loadError &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={`sk-${i}`}>
                    {Array.from({ length: 8 }).map((__, j) => (
                      <td key={j}>
                        <span className="skeleton" style={{ width: j === 7 ? 16 : 70, display: 'block' }} />
                      </td>
                    ))}
                  </tr>
                ))}

              {rows.map((row) => (
                <tr
                  key={row.id}
                  className="clickable"
                  tabIndex={0}
                  onClick={() => navigate(`/results/${row.id}`)}
                  onKeyDown={(e) => e.key === 'Enter' && navigate(`/results/${row.id}`)}
                  aria-label={`View scan ${row.id}`}
                >
                  <td className="mono cell-dim">{row.id ? `${row.id.slice(0, 8)}...` : '-'}</td>
                  <td style={{ fontWeight: 600 }}>{row.target}</td>
                  <td>{row.mode}</td>
                  <td className="mono" style={row.summary?.open > 0 ? { color: 'var(--green)' } : undefined}>
                    {row.summary?.open ?? 0}
                  </td>
                  <td className="mono cell-dim">{typeof row.duration === 'number' ? `${row.duration}s` : '-'}</td>
                  <td>
                    <Badge>{row.status || 'Completed'}</Badge>
                  </td>
                  <td className="cell-dim mono">{formatDate(row.created_at)}</td>
                  <td style={{ width: 36 }}>
                    <button
                      className="icon-btn"
                      aria-label={`Delete scan ${row.id}`}
                      title="Delete scan"
                      onClick={(e) => {
                        e.stopPropagation()
                        setPendingDelete(row)
                      }}
                    >
                      <TrashIcon size={15} />
                    </button>
                  </td>
                </tr>
              ))}

              {scans && rows.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ padding: 0 }}>
                    <EmptyState
                      icon={HistoryIcon}
                      title={hasFilters ? 'No scans match your filters' : 'No scans recorded yet'}
                      description={
                        hasFilters
                          ? 'Adjust the filters or reset them to see all recorded scans.'
                          : 'Run a scan to start building your history.'
                      }
                      action={
                        hasFilters ? (
                          <button className="btn btn-secondary" onClick={resetFilters}>
                            Reset Filters
                          </button>
                        ) : (
                          <button className="btn btn-primary" onClick={() => navigate('/new-scan')}>
                            Start New Scan
                          </button>
                        )
                      }
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <span>
            Showing {rows.length > 0 ? (current - 1) * PAGE_SIZE + 1 : 0}–{(current - 1) * PAGE_SIZE + rows.length} of{' '}
            {filtered.length} scans
          </span>
          {pageCount > 1 && (
            <nav className="pagination" aria-label="Pagination">
              <button className="page-btn" onClick={() => setPageSafe(current - 1)} disabled={current === 1} aria-label="Previous page">
                ‹
              </button>
              {pages.map((p) => (
                <button key={p} className={`page-btn${p === current ? ' current' : ''}`} onClick={() => setPageSafe(p)} aria-current={p === current ? 'page' : undefined}>
                  {p}
                </button>
              ))}
              <button className="page-btn" onClick={() => setPageSafe(current + 1)} disabled={current === pageCount} aria-label="Next page">
                ›
              </button>
            </nav>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this scan?"
        message={
          pendingDelete
            ? `The scan of ${pendingDelete.target} will be permanently removed. This action cannot be undone.`
            : ''
        }
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </main>
  )
}
