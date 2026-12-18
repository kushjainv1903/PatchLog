import mongoose from 'mongoose'

let connecting

export async function connectDatabase() {
  if (mongoose.connection.readyState === 1) return
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/patchlog'
  // Concurrent requests during a cold start wait for the same connection attempt.
  connecting ??= mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000, maxPoolSize: 5, autoCreate: false, autoIndex: false,
  })
    .finally(() => { connecting = undefined })
  await connecting
}

export async function databaseIsHealthy() {
  const { connection } = mongoose
  if (connection.readyState !== 1) return false

  try {
    const result = await connection.db.command({ ping: 1 }, { timeoutMS: 2000 })
    return result.ok === 1
  } catch {
    return false
  }
}
