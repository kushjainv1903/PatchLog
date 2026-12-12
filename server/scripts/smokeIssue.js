import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import mongoose from 'mongoose'
import Issue from '../src/models/Issue.js'
import { transitionIssue } from '../src/domain/issueLifecycle.js'

// Generate the destination here so environment overrides cannot select a developer database.
const databaseName = 'patchlog_test_phase2a_' + randomUUID().replaceAll('-', '')
const connection = await mongoose.createConnection(`mongodb://127.0.0.1:27017/${databaseName}`, {
  serverSelectionTimeoutMS: 5000,
}).asPromise()

const admin = connection.db.admin()
async function databaseExists() {
  const list = await admin.listDatabases({ nameOnly: true, filter: { name: databaseName } })
  return list.databases.length > 0
}

let ownsDatabase = false
try {
  assert.equal(connection.name, databaseName)
  assert.equal(await databaseExists(), false, 'Generated test database already exists')
  // Explicit creation succeeds only for a new collection.
  await connection.db.createCollection('issues')
  ownsDatabase = true
  const SmokeIssue = connection.model('Issue', Issue.schema)
  const created = await SmokeIssue.create({
    title: 'Smoke test issue', description: 'Verify persistence', project: 'Phase 2A',
  })
  let issue = await SmokeIssue.findById(created._id).orFail()
  assert.equal(issue.title, created.title)
  assert.deepEqual([issue.status, issue.priority, issue.resolvedAt, issue.stepsToReproduce],
    ['open', 'medium', null, ''])
  assert.ok(issue.createdAt instanceof Date && issue.updatedAt instanceof Date)
  console.log('Created and reloaded issue with defaults and timestamps in', databaseName)

  let resolutionTime
  for (const target of ['in_progress', 'resolved', 'resolved', 'open']) {
    const change = transitionIssue(issue, target)
    issue.set(change)
    await issue.save()
    issue = await SmokeIssue.findById(created._id).orFail()
    assert.equal(issue.status, target)
    if (target === 'resolved') {
      assert.ok(issue.resolvedAt instanceof Date)
      resolutionTime ??= change.resolvedAt.getTime()
      assert.equal(issue.resolvedAt.getTime(), resolutionTime)
    } else {
      assert.equal(issue.resolvedAt, null)
    }
    console.log('Reloaded', target, issue.resolvedAt)
  }
} finally {
  try {
    if (ownsDatabase) {
      await connection.dropDatabase()
      assert.equal(await databaseExists(), false)
      console.log('Verified temporary database removal')
    }
  } finally {
    await connection.close()
  }
}
