import mongoose from 'mongoose'

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/patchlog'
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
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
