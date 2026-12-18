import { createApp } from '../server/src/app.js'
import { connectDatabase } from '../server/src/config/database.js'

const app = createApp({ publicDemo: true })

// Vercel owns the HTTP listener. Warm invocations share the same MongoDB pool.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  try {
    if (!process.env.MONGODB_URI?.trim()) throw new Error('Missing database configuration')
    await connectDatabase()
  } catch {
    res.statusCode = 503
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({
      status: 'degraded', mongodb: 'unavailable',
      error: 'Database unavailable. Check MONGODB_URI and database network access in Vercel.',
    }))
    return
  }
  return app(req, res)
}
