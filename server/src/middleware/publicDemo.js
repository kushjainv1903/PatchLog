import { createHash, randomBytes } from 'node:crypto'
import { isIP } from 'node:net'
import mongoose from 'mongoose'
import Issue from '../models/Issue.js'

const cookieName = '__Host-patchlog'
const lifetime = 24 * 60 * 60
const minute = 60_000
const digest = value => createHash('sha256').update(value).digest('hex')

// Use a different collection from the original local and pre-isolation tracker.
const schema = Issue.schema.clone()
schema.add({
  workspaceId: { type: String, immutable: true, required: true, select: false },
  expiresAt: { type: Date, immutable: true, required: true, select: false },
})
schema.set('toJSON', { transform(doc, data) {
  delete data.workspaceId
  delete data.expiresAt
  return data
} })
const DemoIssue = mongoose.model('DemoIssue', schema, 'demoIssues')

// Retry failed initialization on the next request. Never serve an unscoped fallback.
const initialized = new WeakMap()
async function ensureIndexes(db) {
  if (!initialized.has(db)) {
    const ttl = { expireAfterSeconds: 0 }
    initialized.set(db, Promise.all([
      db.collection('demoSessions').createIndex({ expiresAt: 1 }, ttl),
      db.collection('demoLimits').createIndex({ expiresAt: 1 }, ttl),
      db.collection('demoIssues').createIndex({ expiresAt: 1 }, ttl),
      db.collection('demoIssues').createIndex({ workspaceId: 1, createdAt: -1, _id: -1 }),
    ]).catch(error => {
      initialized.delete(db)
      throw error
    }))
  }
  await initialized.get(db)
}

export async function protectDemo(req, res, next) {
  res.set('Cache-Control', 'private, no-store')
  res.set('X-Content-Type-Options', 'nosniff')
  const site = req.get('Sec-Fetch-Site')
  const origin = req.get('Origin')
  if ((site && !['same-origin', 'none'].includes(site)) ||
      (origin && origin !== 'https://' + req.get('Host'))) {
    return res.status(403).json({ error: 'Use the demo from its own site.' })
  }

  const db = mongoose.connection.db
  await ensureIndexes(db)
  // Only trust Vercel's own forwarding header in the hosted runtime.
  const forwarded = process.env.VERCEL === '1' && req.get('x-vercel-forwarded-for')
  const ip = forwarded && isIP(forwarded) ? forwarded : req.socket.remoteAddress
  const read = req.method === 'GET' || req.method === 'HEAD'
  const now = Date.now()
  const end = (Math.floor(now / minute) + 1) * minute
  const counter = await db.collection('demoLimits').findOneAndUpdate(
    { _id: digest(end + '/' + ip) },
    { $inc: { requests: 1, writes: read ? 0 : 1 }, $setOnInsert: { expiresAt: new Date(end) } },
    { upsert: true, returnDocument: 'after', includeResultMetadata: false },
  )
  if (counter.requests > 120 || (!read && counter.writes > 30)) {
    res.set('Retry-After', String(Math.ceil((end - now) / 1000)))
    return res.status(429).json({ error: 'Too many requests. Try again in a minute.' })
  }
  next()
}

export async function visitorWorkspace(req, res, next) {
  const sessions = mongoose.connection.db.collection('demoSessions')
  const token = req.get('Cookie')?.split(';').map(pair => pair.trim())
    .find(pair => pair.startsWith(cookieName + '='))?.slice(cookieName.length + 1)
  let session
  if (token && /^[a-f0-9]{64}$/.test(token)) {
    session = await sessions.findOne({ _id: digest(token), expiresAt: { $gt: new Date() } })
  }
  if (!session) {
    // Only the initial list read can establish a workspace. A stale write must
    // never silently land in a fresh workspace after expiration.
    if (req.method !== 'GET' || req.path !== '/') {
      return res.status(403).json({ error: 'Refresh the demo and enable cookies before continuing.' })
    }
    const key = randomBytes(32).toString('hex')
    session = { _id: digest(key), expiresAt: new Date(Date.now() + lifetime * 1000) }
    await sessions.insertOne(session)
    res.cookie(cookieName, key, {
      httpOnly: true, secure: true, sameSite: 'strict', path: '/', maxAge: lifetime * 1000,
    })
  }
  const workspaceId = session._id
  req.workspace = {
    Model: DemoIssue,
    fields: { workspaceId, expiresAt: session.expiresAt },
    // MongoDB's TTL monitor removes expired rows asynchronously.
    scope: { workspaceId, expiresAt: { $gt: new Date() } },
  }
  next()
}
