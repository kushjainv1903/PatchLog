import { useEffect, useState } from 'react'

import { request } from './api'

const messages = {
  checking: 'Checking connection', connected: 'Connected',
  offline: 'API unavailable', degraded: 'Database unavailable',
}

export default function Header() {
  const [health, setHealth] = useState('checking')
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('patchlog-theme') === 'dark' }
    catch { return false }
  })
  useEffect(() => {
    const theme = dark ? 'dark' : 'light'
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('patchlog-theme', theme) }
    catch { /* The current page can still switch themes. */ }
  }, [dark])

  useEffect(() => {
    const controller = new AbortController()
    async function check() {
      try {
        const data = await request('/health', { signal: controller.signal })
        setHealth(data.status === 'ok' && data.mongodb === 'connected' ? 'connected' : 'degraded')
      } catch (error) {
        if (!controller.signal.aborted) setHealth(error.status === 503 ? 'degraded' : 'offline')
      }
    }
    check()
    const timer = setInterval(check, 15000)
    return () => {
      controller.abort()
      clearInterval(timer)
    }
  }, [])

  return <header><div className="wrap bar">
    <strong className="brand"><i aria-hidden="true" />PatchLog</strong>
    <span className={'health ' + health} role="status">{messages[health]}</span>
    <button title={dark ? 'Use light theme' : 'Use dark theme'} aria-label={dark ? 'Use light theme' : 'Use dark theme'} onClick={() => setDark(!dark)}>
      <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        {dark ? <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/></> :
          <path d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"/>}
      </svg>
    </button>
  </div></header>
}
