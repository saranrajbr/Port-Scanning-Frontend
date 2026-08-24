import { useState } from 'react'
import { api, getApiUrl, setApiUrl } from '../api'
import { useToast } from './toast-context.js'

export default function BackendUrlField() {
  const toast = useToast()
  const [url, setUrl] = useState(getApiUrl())
  const [testing, setTesting] = useState(false)

  const save = () => {
    const clean = setApiUrl(url)
    setUrl(clean)
    toast(`Backend URL saved: ${clean}`, 'ok')
  }

  const test = async () => {
    setTesting(true)
    try {
      await api('/api/health', { auth: false })
      toast('Backend is reachable', 'ok')
    } catch (err) {
      toast(err.message, 'err')
    } finally {
      setTesting(false)
    }
  }

  return (
    <details className="backend-field">
      <summary>Backend not reachable? Change the API URL</summary>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          className="input mono"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          spellCheck="false"
          aria-label="Backend API URL"
          placeholder="http://localhost:5000"
        />
        <button type="button" className="btn btn-secondary btn-sm" onClick={save}>
          Save
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={test} disabled={testing}>
          {testing ? '...' : 'Test'}
        </button>
      </div>
    </details>
  )
}
