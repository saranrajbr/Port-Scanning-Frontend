import { useCallback, useMemo, useRef, useState } from 'react'
import { AlertTriangleIcon, CheckCircleIcon, InfoCircleIcon, XIcon } from './icons.jsx'
import { ToastContext } from './toast-context.js'

const ICONS = {
  info: InfoCircleIcon,
  ok: CheckCircleIcon,
  warn: AlertTriangleIcon,
  err: AlertTriangleIcon,
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const counter = useRef(0)

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id))
  }, [])

  const push = useCallback(
    (message, variant = 'info') => {
      counter.current += 1
      const id = counter.current
      setToasts((list) => [...list.slice(-4), { id, message, variant }])
      setTimeout(() => dismiss(id), 4200)
    },
    [dismiss],
  )

  const value = useMemo(() => push, [push])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-viewport" role="status" aria-live="polite">
        {toasts.map(({ id, message, variant }) => {
          const Icon = ICONS[variant] || ICONS.info
          return (
            <div key={id} className={`toast toast-${variant}`}>
              <Icon />
              <span>{message}</span>
              <button className="icon-btn" style={{ width: 24, height: 24 }} onClick={() => dismiss(id)} aria-label="Dismiss notification">
                <XIcon size={14} />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
