import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import App from './App.jsx'
import { ToastProvider } from './components/ToastContext.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import './index.css'
import './styles/layout.css'
import './styles/pages.css'

const savedTheme = localStorage.getItem('ps-theme')
const savedCompact = localStorage.getItem('ps-compact')
if (savedTheme) document.documentElement.dataset.theme = savedTheme
if (savedCompact === 'true') document.documentElement.dataset.compact = 'true'

// GitHub Pages serves static files only: use hash routing there to keep deep links alive.
const isGitHubPages = /github\.io$/.test(window.location.hostname)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ToastProvider>
      <AuthProvider>
        {isGitHubPages ? (
          <HashRouter>
            <App />
          </HashRouter>
        ) : (
          <BrowserRouter>
            <App />
          </BrowserRouter>
        )}
      </AuthProvider>
    </ToastProvider>
  </StrictMode>,
)
