const TONES = {
  Completed: 'ok',
  Ready: 'ok',
  OPEN: 'ok',
  Connected: 'ok',
  Running: 'warn',
  Generating: 'warn',
  FILTERED: 'warn',
  Medium: 'warn',
  High: 'err',
  Failed: 'err',
  Critical: 'critical',
}

export default function Badge({ children, tone, pulse = false }) {
  const resolved = tone || TONES[String(children)] || 'neutral'
  return (
    <span className={`badge badge-${resolved}`}>
      <i className={pulse ? 'pulse' : undefined} />
      {children}
    </span>
  )
}
