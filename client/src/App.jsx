import { useEffect, useState } from 'react'

const api = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000'

export default function App() {
  const [status, setStatus] = useState('Checking connection…')

  useEffect(() => {
    let active = true
    async function checkHealth() {
      let message = 'API unavailable'
      try {
        const response = await fetch(`${api}/api/health`, {
          signal: AbortSignal.timeout(5000),
        })
        const health = await response.json()
        if (response.ok && health.mongodb === 'connected') {
          message = 'API and database connected'
        } else if (response.status === 503) {
          message = 'Database unavailable'
        }
      } catch {
        // Keep the offline message if the server is unreachable.
      }
      if (active) setStatus(message)
    }

    checkHealth()
    const timer = setInterval(checkHealth, 15000)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [])

  return (
    <main>
      <div className="intro">
        <div className="label">Developer tools / 01</div>
        <h1>PatchLog<span>.</span></h1>
        <p>Report bugs, prioritize issues, and track fixes across your projects.</p>
      </div>
      <svg viewBox="0 0 240 240" aria-hidden="true">
        {[54, 27, 0].map(offset => (
          <path key={offset} transform={`translate(0 ${offset})`}
            d="M20 88 120 32 220 88V102L120 158 20 102Z"
            fill={offset ? '#fff' : '#98efae'} stroke="currentColor" strokeWidth="4" />
        ))}
        <path d="M20 88 120 144 220 88M120 144V158" fill="none" stroke="currentColor" strokeWidth="4" />
        <path d="m85 86 28 16 46-26" fill="none" stroke="currentColor" strokeWidth="10" />
      </svg>
      <footer role="status" className={status.endsWith('connected') ? 'online' : ''}>
        {status}
      </footer>
    </main>
  )
}
