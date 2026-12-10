import app from './app.js'
import { connectDatabase } from './config/database.js'

const port = Number(process.env.PORT || 5000)
const host = '127.0.0.1'

try {
  await connectDatabase()
  console.log('MongoDB connected')
} catch (error) {
  console.error('MongoDB connection failed. Check Docker and MONGODB_URI.', error.name)
  process.exit(1)
}

app.listen(port, host, (error) => {
  if (error) {
    console.error('API startup failed', error.code)
    process.exit(1)
  }
  console.log(`PatchLog API listening at http://${host}:${port}`)
})
