import express from 'express'
import issueRoutes from './routes/issueRoutes.js'
import cors from 'cors'
import healthRoutes from './routes/healthRoutes.js'
import { notFound } from './middleware/notFound.js'
import { errorHandler } from './middleware/errorHandler.js'
import Issue from './models/Issue.js'
import { protectDemo, visitorWorkspace } from './middleware/publicDemo.js'

function localWorkspace(req, res, next) {
  req.workspace = { Model: Issue, fields: {}, scope: {} }
  next()
}

export function createApp({ publicDemo = false } = {}) {
  const app = express()
  app.disable('x-powered-by')
  if (publicDemo) app.use(protectDemo)
  else app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://127.0.0.1:5173' }))
  app.use(express.json())
  app.use('/api/health', healthRoutes)
  app.use('/api/issues', publicDemo ? visitorWorkspace : localWorkspace, issueRoutes)
  app.use(notFound)
  app.use(errorHandler)
  return app
}

export default createApp()
