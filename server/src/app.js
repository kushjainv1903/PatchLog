import express from 'express'
import issueRoutes from './routes/issueRoutes.js'
import cors from 'cors'
import healthRoutes from './routes/healthRoutes.js'
import { notFound } from './middleware/notFound.js'
import { errorHandler } from './middleware/errorHandler.js'

const app = express()
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://127.0.0.1:5173' }))
app.use(express.json())
app.use('/api/health', healthRoutes)
app.use('/api/issues', issueRoutes)
app.use(notFound)
app.use(errorHandler)

export default app
