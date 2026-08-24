function detectDefaultApiUrl() {
  const { hostname } = window.location
  // When the UI itself is served locally, talk to the local Flask backend.
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]') {
    return 'http://localhost:5000'
  }
  return 'https://port-scanning-backend.vercel.app'
}

const DEFAULT_API_URL = detectDefaultApiUrl()

export const API_URL_KEY = 'ds-api-url'
export const TOKEN_KEY = 'ds-token'
export const USER_KEY = 'ds-user'
export const DEFAULTS_KEY = 'ds-scan-defaults'
export const LAST_SCAN_KEY = 'ds-last-scan'

function normalize(url) {
  return String(url || '').trim().replace(/\/+$/, '')
}

export function getApiUrl() {
  return normalize(localStorage.getItem(API_URL_KEY)) || DEFAULT_API_URL
}

export function setApiUrl(url) {
  const clean = normalize(url)
  if (clean) localStorage.setItem(API_URL_KEY, clean)
  else localStorage.removeItem(API_URL_KEY)
  return getApiUrl()
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

export async function api(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  const token = getToken()
  if (auth && token) headers.Authorization = `Bearer ${token}`

  let res
  try {
    res = await fetch(`${getApiUrl()}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw Object.assign(new Error('Service is unreachable right now. Please try again later.'), { status: 0 })
  }

  let data = null
  try {
    data = await res.json()
  } catch {
    data = null
  }

  if (!res.ok) {
    throw Object.assign(new Error(data?.error || `Request failed (${res.status})`), { status: res.status })
  }

  return data
}

export function readDefaults() {
  try {
    const parsed = JSON.parse(localStorage.getItem(DEFAULTS_KEY))
    if (parsed && typeof parsed === 'object') return parsed
  } catch {
    /* ignore */
  }
  return null
}

export function writeDefaults(defaults) {
  localStorage.setItem(DEFAULTS_KEY, JSON.stringify(defaults))
}
