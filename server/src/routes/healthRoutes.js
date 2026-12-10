import { Router } from 'express'
import { databaseIsHealthy } from '../config/database.js'

const router = Router()

router.get('/', async (req, res) => {
  const connected = await databaseIsHealthy()
  res.set('Cache-Control', 'no-store')
  res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'degraded',
    mongodb: connected ? 'connected' : 'unavailable',
  })
})

export default router
