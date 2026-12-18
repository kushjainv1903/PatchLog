import { before, after, test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import handler from '../../api/patchlog.mjs'
import mongoose from 'mongoose'
import app, { createApp } from '../src/app.js'
import Issue from '../src/models/Issue.js'

const dbName = 'patchlog_test_api_' + randomUUID().replaceAll('-', '')
const fixture = { title: 'Button failure', description: 'Click Save', project: 'Editor' }
let ownsDatabase = false
let server
let base

async function exists() {
  const result = await mongoose.connection.db.admin().listDatabases({ filter: { name: dbName } })
  return result.databases.length > 0
}

before(async () => {
  await mongoose.connect(`mongodb://127.0.0.1:27017/${dbName}`, {
    autoCreate: false, autoIndex: false, serverSelectionTimeoutMS: 5000,
  })
  assert.equal(mongoose.connection.name, dbName)
  assert.equal(await exists(), false)
  await mongoose.connection.db.createCollection('issues')
  ownsDatabase = true
  console.log('Created isolated database', dbName)
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  base = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  try {
    if (server?.listening) await new Promise((resolve, reject) =>
      server.close(error => error ? reject(error) : resolve()))
  } finally {
    try {
      if (ownsDatabase) {
        assert.equal(mongoose.connection.name, dbName)
        await mongoose.connection.dropDatabase()
        assert.equal(await exists(), false)
        console.log('Verified database removal', dbName)
      }
    } finally {
      await mongoose.disconnect()
    }
  }
})

async function request(method, suffix, expected, body) {
  const response = await fetch(base + '/api/issues' + suffix, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  })
  const raw = await response.text()
  assert.equal(response.status, expected, `${method} ${suffix} returned ${response.status}: ${raw}`)
  if (expected === 204) return assert.equal(raw, '')
  const result = JSON.parse(raw)
  if (expected >= 400) {
    assert.deepEqual(Object.keys(result), ['error'])
    assert.equal(typeof result.error, 'string')
  }
  return result
}

const create = fields => request('POST', '', 201, { ...fixture, ...fields })
const patch = (id, fields, status = 200) => request('PATCH', '/' + id, status, fields)
const get = id => request('GET', '/' + id, 200)

test('empty list, creation defaults and individual retrieval', async () => {
  assert.deepEqual(await request('GET', '', 200), [])
  const issue = await create({ title: '  Save button  ' })
  assert.equal(issue.title, 'Save button')
  assert.deepEqual([issue.priority, issue.status, issue.resolvedAt, issue.stepsToReproduce],
    ['medium', 'open', null, ''])
  assert.ok(Date.parse(issue.createdAt) && Date.parse(issue.updatedAt))
  assert.deepEqual(await get(issue._id), issue)
})

test('filtered dashboard includes new rows and global totals from the same collection', async () => {
  const path = '?view=dashboard&status=open&project=Dashboard&priority=high&search=%5Bx%5D'
  await create({ project: 'Unfiltered' })
  const before = await request('GET', path, 200)
  assert.deepEqual(before.items, [])
  const added = await create({ title: 'Find [X]', priority: 'high', project: 'Dashboard' })
  const after = await request('GET', path, 200)
  assert.deepEqual(after.items, [added])
  assert.equal(after.overview.length, before.overview.length + 1)
  assert.equal(after.overview.filter(row => row.status === 'open').length,
    before.overview.filter(row => row.status === 'open').length + 1)
  assert.ok(after.overview.some(row => row.project === 'Dashboard'))
  assert.ok(after.overview.some(row => row.project === 'Unfiltered'))
  await request('GET', '?view=other', 400)
  await request('GET', '?view=dashboard&view=dashboard', 400)
  await request('GET', '?view=dashboard&status=open&status=open', 400)
})

test('keyed creation replays one saved issue and rejects conflicting or invalid keys', async () => {
  const key = randomUUID()
  const post = (id, title = ' Repeat ') => fetch(base + '/api/issues', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': id },
    body: JSON.stringify({ ...fixture, project: 'Replay', title }),
  })
  const first = await post(key)
  assert.equal(first.status, 201)
  await first.body.cancel()
  const replay = await post(key, 'Repeat')
  assert.equal(replay.status, 200)
  const saved = await replay.json()
  assert.deepEqual(await request('GET', '?project=Replay', 200), [saved])
  assert.equal((await post(key, 'Different')).status, 409)
  assert.equal((await post('invalid')).status, 400)
  assert.deepEqual(await get(saved._id), saved)
  assert.equal((await post(randomUUID())).status, 201)
})

test('input must be a JSON object containing only writable string fields', async () => {
  const { _id } = await create()
  for (const body of [[], null, 'text', {}, { title: 123 }, { project: null }, { description: {} },
    { _id }, { id: _id }, { __v: 9 }, { createdAt: 'x' }, { updatedAt: 'x' },
    { resolvedAt: null }, { other: 'x' }, { stepsToReproduce: [] }]) {
    await patch(_id, body, 400)
    const postBody = body && Object.getPrototypeOf(body) === Object.prototype && Object.keys(body).length
      ? { ...fixture, ...body } : body
    await request('POST', '', 400, postBody)
  }
  await request('POST', '', 400, { ...fixture, status: 'open' })
  for (const field of Object.keys(fixture)) {
    const fields = { ...fixture }
    delete fields[field]
    await request('POST', '', 400, fields)
  }
})

test('schema boundaries and enums are enforced before persistence', async () => {
  const issue = await create({ title: 'x'.repeat(120) })
  for (const fields of [{ title: ' x ' }, { title: 'x'.repeat(121) }, { project: 'x'.repeat(81) },
    { description: 'x'.repeat(2001) }, { stepsToReproduce: 'x'.repeat(3001) }, { priority: 'urgent' }]) {
    await patch(issue._id, fields, 400)
  }
  await patch(issue._id, { status: 'closed' }, 400)
  assert.deepEqual(await get(issue._id), issue)
})

test('IDs distinguish malformed and missing records across all individual routes', async () => {
  for (const method of ['GET', 'PATCH', 'DELETE']) {
    const body = method === 'PATCH' ? { priority: 'high' } : undefined
    await request(method, '/123456789012', 400, body)
    await request(method, '/' + new mongoose.Types.ObjectId(), 404, body)
  }
})

test('exact project, literal search across three fields and combined filters', async () => {
  const a = await create({ title: 'Fix [A.*]', project: 'Query', priority: 'high' })
  const b = await create({ description: 'Investigate [a.*]', project: 'Query' })
  const c = await create({ project: 'Case [a.*]' })
  await patch(a._id, { status: 'in_progress' })
  const search = 'search=' + encodeURIComponent('[a.*]')
  const ids = async query => (await request('GET', '?' + query, 200)).map(issue => issue._id)
  assert.deepEqual(new Set(await ids(search)), new Set([a._id, b._id, c._id]))
  const unicode = await create({ title: 'Line\u2028break (x)\\' })
  assert.deepEqual(await ids('search=' + encodeURIComponent('Line\u2028break (x)\\')), [unicode._id])
  assert.deepEqual(await ids('project=query'), [])
  assert.deepEqual(await ids(search + '&project=Query&status=in_progress&priority=high'), [a._id])
  for (const query of ['priority=urgent', 'status=closed', 'sort=asc', 'project=',
    'project=a&project=b', 'status[]=open', 'priority[x]=low', 'search=' + 'a'.repeat(101)]) {
    await request('GET', '?' + query, 400)
  }
  assert.deepEqual(await ids('search=' + 'z'.repeat(100)), [])
})

test('sorting uses descending creation time then descending ObjectId', async () => {
  const ids = []
  for (let i = 0; i < 3; i++) ids.push((await create({ project: 'Sort' }))._id)
  ids.sort()
  const tie = new Date('2020-01-01')
  await Issue.collection.updateMany({ project: 'Sort' }, { $set: { createdAt: tie } })
  await Issue.collection.updateOne({ _id: new mongoose.Types.ObjectId(ids[0]) },
    { $set: { createdAt: new Date('2020-01-02') } })
  const list = await request('GET', '?project=Sort', 200)
  assert.deepEqual(list.map(issue => issue._id), [ids[0], ids[2], ids[1]])
})

test('partial edits, resolve, repeat, reopen and delete persist through HTTP', async () => {
  const { _id } = await create({ stepsToReproduce: 'Click twice' })
  await patch(_id, { status: 'resolved', title: 'Invalid change' }, 409)
  const edited = await patch(_id, { priority: 'critical', status: 'in_progress' })
  assert.equal(edited.title, fixture.title)
  assert.equal(edited.stepsToReproduce, 'Click twice')
  const resolved = await patch(_id, { status: 'resolved' })
  assert.ok(Date.parse(resolved.resolvedAt))
  assert.deepEqual(await get(_id), resolved)
  assert.deepEqual(await patch(_id, { status: 'resolved' }), resolved)
  await patch(_id, { status: 'open' })
  const reopened = await get(_id)
  assert.deepEqual([reopened.status, reopened.resolvedAt, reopened.priority], ['open', null, 'critical'])
  await request('DELETE', '/' + _id, 204)
  await request('GET', '/' + _id, 404)
})

// Pause one validated request just before its real MongoDB write. Other HTTP requests
// use the original method immediately. Both requests still execute against MongoDB.
async function interleave(t, id, fields, expected, whilePaused) {
  const arrived = Promise.withResolvers()
  const release = Promise.withResolvers()
  const original = Issue.findOneAndUpdate
  const hook = t.mock.method(Issue, 'findOneAndUpdate', async function (...args) {
    hook.mock.restore()
    arrived.resolve()
    await release.promise
    return original.apply(this, args)
  })
  const pending = patch(id, fields, expected)
  try {
    await Promise.race([arrived.promise, pending.then(() => { throw Error('Write did not pause') })])
    await whilePaused()
  } finally {
    release.resolve()
    await pending
  }
}

test('stale lifecycle write loses even after a complete cycle back to open', async t => {
  const { _id } = await create()
  await interleave(t, _id, { status: 'in_progress', title: 'Stale edit' }, 409, async () => {
    for (const status of ['in_progress', 'resolved', 'open']) await patch(_id, { status })
  })
  const issue = await get(_id)
  assert.deepEqual([issue.status, issue.title, issue.resolvedAt], ['open', fixture.title, null])
})

test('concurrent edits to other fields survive a lifecycle write', async t => {
  const { _id } = await create()
  await interleave(t, _id, { status: 'in_progress' }, 200, () => patch(_id, { priority: 'critical' }))
  const issue = await get(_id)
  assert.deepEqual([issue.status, issue.priority], ['in_progress', 'critical'])
})

test('concurrent deletion returns 404 on the pending lifecycle write', async t => {
  const { _id } = await create()
  await interleave(t, _id, { status: 'in_progress' }, 404, () => request('DELETE', '/' + _id, 204))
})

test('a failed ping while connected degrades health and the next successful ping recovers', async t => {
  assert.equal(mongoose.connection.readyState, 1)
  const command = t.mock.method(mongoose.connection.db, 'command')
  command.mock.mockImplementationOnce(async () => { throw new Error('ping failed') })
  for (const [status, body] of [[503, { status: 'degraded', mongodb: 'unavailable' }],
    [200, { status: 'ok', mongodb: 'connected' }]]) {
    const response = await fetch(base + '/api/health')
    assert.equal(response.status, status)
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.deepEqual(await response.json(), body)
  }
})

test('Vercel handler fails safely without configuration and serves the same API when connected', async () => {
  const previous = process.env.MONGODB_URI
  const listener = createServer(handler).listen(0, '127.0.0.1')
  try {
    await once(listener, 'listening')
    const url = 'http://127.0.0.1:' + listener.address().port + '/api'
    delete process.env.MONGODB_URI
    const unavailable = await fetch(url + '/health')
    assert.equal(unavailable.status, 503)
    assert.equal((await unavailable.json()).mongodb, 'unavailable')
    process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/' + dbName
    const health = await fetch(url + '/health')
    assert.equal(health.status, 200)
    assert.equal(health.headers.get('set-cookie'), null)
    const initial = await fetch(url + '/issues')
    assert.deepEqual(await initial.json(), [])
    const cookie = initial.headers.get('set-cookie').split(';')[0]
    const created = await fetch(url + '/issues', {
      method: 'POST', headers: { 'Content-Type': 'application/json', cookie },
      body: JSON.stringify({ ...fixture, project: 'Vercel test' }),
    })
    assert.equal(created.status, 201)
    const list = await fetch(url + '/issues?view=dashboard&project=Vercel+test&status=open', { headers: { cookie } })
    assert.equal(list.status, 200)
    assert.match(list.headers.get('cache-control'), /no-store/)
    const { items } = await list.json()
    assert.deepEqual(items, [await created.json()])
    const detail = await fetch(url + '/issues/' + items[0]._id, { headers: { cookie } })
    assert.deepEqual(await detail.json(), items[0])
  } finally {
    if (previous === undefined) delete process.env.MONGODB_URI
    else process.env.MONGODB_URI = previous
    await new Promise(resolve => listener.close(resolve))
  }
})

test('health, malformed JSON and unknown routes retain their contracts', async () => {
  const health = await fetch(base + '/api/health')
  assert.equal(health.status, 200)
  assert.deepEqual(await health.json(), { status: 'ok', mongodb: 'connected' })
  const invalid = await fetch(base + '/api/issues', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{',
  })
  assert.equal(invalid.status, 400)
  assert.deepEqual(await invalid.json(), { error: 'Invalid request' })
  const missing = await fetch(base + '/missing')
  assert.equal(missing.status, 404)
  assert.deepEqual(await missing.json(), { error: 'Route not found' })
})

test('rejects nested operators, oversized bodies and protected updates without changing the issue', async () => {
  const issue = await create()
  for (const fields of [{ title: { $ne: null } }, { $set: { status: 'resolved' } },
    { __v: '2' }, { resolvedAt: '2026-01-01' }, { 'project.name': 'X' }]) {
    await patch(issue._id, fields, 400)
  }
  await request('GET', '?project%5B%24ne%5D=x', 400)
  await request('GET', '?%24where=x', 400)
  await request('POST', '', 413, { ...fixture, description: 'x'.repeat(110000) })
  assert.deepEqual(await get(issue._id), issue)
})

test('ordinary edits retain lifecycle version and same-state writes preserve resolution', async () => {
  const issue = await create()
  const edited = await patch(issue._id, { title: 'New title' })
  assert.equal(edited.__v, issue.__v)
  await patch(issue._id, { status: 'in_progress' })
  const resolved = await patch(issue._id, { status: 'resolved' })
  assert.equal(resolved.__v, issue.__v + 2)
  const repeat = await patch(issue._id, { status: 'resolved', description: 'Updated' })
  assert.equal(repeat.__v, resolved.__v)
  assert.equal(repeat.resolvedAt, resolved.resolvedAt)
})

test('unexpected database errors return generic JSON', async t => {
  t.mock.method(Issue, 'findOne', async () => { throw new Error('private diagnostic') })
  const result = await request('GET', '/' + new mongoose.Types.ObjectId(), 500)
  assert.deepEqual(result, { error: 'Internal server error' })
})

async function startDemo(t) {
  const listener = createApp({ publicDemo: true }).listen(0, '127.0.0.1')
  await once(listener, 'listening')
  t.after(() => new Promise(resolve => listener.close(resolve)))
  const url = 'http://127.0.0.1:' + listener.address().port + '/api/issues'
  return async (cookie, method = 'GET', path = '', body, status = 200, headers = {}) => {
    const response = await fetch(url + path, {
      method, headers: { 'Content-Type': 'application/json', cookie, ...headers },
      body: JSON.stringify(body), signal: AbortSignal.timeout(8000),
    })
    assert.equal(response.status, status, method + ' ' + path)
    assert.match(response.headers.get('cache-control'), /no-store/)
    const raw = await response.text()
    assert.doesNotMatch(raw, /"workspaceId"|"expiresAt"/)
    return { data: raw && JSON.parse(raw), headers: response.headers }
  }
}

async function visit(call, incoming = '') {
  const { data, headers } = await call(incoming, 'GET', '?view=dashboard')
  assert.deepEqual(data, { items: [], overview: [] })
  const cookie = headers.get('set-cookie')
  assert.match(cookie, /^__Host-patchlog=[a-f0-9]{64};/)
  for (const attr of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/', 'Max-Age=86400']) {
    assert.ok(cookie.split('; ').includes(attr))
  }
  assert.doesNotMatch(cookie, /Domain=/)
  return cookie.split(';')[0]
}

test('two demo visitors cannot read, change, delete or replay each other’s issues', async t => {
  const call = await startDemo(t)
  const a = await visit(call)
  const b = await visit(call)
  assert.notEqual(a, b)
  const key = { 'Idempotency-Key': randomUUID() }
  const first = (await call(a, 'POST', '', fixture, 201, key)).data
  const path = '/' + first._id
  assert.deepEqual((await call(b)).data, [])
  assert.deepEqual((await call(b, 'GET', '?view=dashboard&search=Button')).data, { items: [], overview: [] })
  await call(b, 'GET', path, undefined, 404)
  await call(b, 'PATCH', path, { status: 'in_progress' }, 404)
  await call(b, 'DELETE', path, undefined, 404)
  const second = (await call(b, 'POST', '', fixture, 201, key)).data
  assert.notEqual(second._id, first._id)
  assert.deepEqual((await call(a, 'POST', '', fixture, 200, key)).data, first)
  assert.deepEqual((await call(a, 'GET', path)).data, first)
  const dashboard = (await call(a, 'GET', '?view=dashboard')).data
  assert.deepEqual(dashboard, { items: [first], overview: [{ project: fixture.project, status: 'open' }] })
  for (const status of ['in_progress', 'resolved', 'open']) {
    assert.equal((await call(a, 'PATCH', path, { status })).data.status, status)
  }
  await call(a, 'DELETE', path, undefined, 204)
  assert.deepEqual((await call(b)).data, [second])
  await request('GET', '/' + second._id, 404)
})

test('unknown cookies rotate, cross-site requests and forged ownership fail', async t => {
  const call = await startDemo(t)
  const fake = '__Host-patchlog=' + 'a'.repeat(64)
  const cookie = await visit(call, fake)
  assert.notEqual(cookie, fake)
  await call('', 'POST', '', fixture, 403)
  await call(fake, 'POST', '', fixture, 403)
  await call(cookie, 'POST', '', fixture, 403, { Origin: 'https://other.example' })
  for (const field of ['workspaceId', 'expiresAt']) {
    await call(cookie, 'POST', '', { ...fixture, [field]: 'spoofed' }, 400)
    await call(cookie, 'GET', '?' + field + '=spoofed', undefined, 400)
  }
  assert.deepEqual((await call(cookie)).data, [])
})

test('expired cookies and rows are inaccessible before background TTL cleanup', async t => {
  const call = await startDemo(t)
  const cookie = await visit(call)
  const issue = (await call(cookie, 'POST', '', fixture, 201)).data
  const db = mongoose.connection.db
  for (const name of ['demoIssues', 'demoSessions', 'demoLimits']) {
    const indexes = await db.collection(name).indexes()
    assert.ok(indexes.some(i => i.key.expiresAt === 1 && i.expireAfterSeconds === 0))
  }
  const filter = { _id: new mongoose.Types.ObjectId(issue._id) }
  const doc = await db.collection('demoIssues').findOne(filter)
  const session = await db.collection('demoSessions').findOne({ _id: doc.workspaceId })
  assert.notEqual(session._id, cookie.split('=')[1])
  assert.deepEqual(doc.expiresAt, session.expiresAt)
  const expire = { $set: { expiresAt: new Date(0) } }
  await db.collection('demoIssues').updateOne(filter, expire)
  await call(cookie, 'GET', '/' + issue._id, undefined, 404)
  assert.deepEqual((await call(cookie)).data, [])
  await db.collection('demoSessions').updateOne({ _id: session._id }, expire)
  await call(cookie, 'POST', '', fixture, 403)
  assert.notEqual(await visit(call, cookie), cookie)
})

test('instances share request and write budgets across cookie changes and reset next minute', async t => {
  const one = await startDemo(t)
  const two = await startDemo(t)
  let time = Math.ceil(Date.now() / 60000) * 60000
  t.mock.method(Date, 'now', () => time)
  const cookie = await visit(one)
  const other = await visit(two)
  for (let i = 0; i < 30; i++) await one(cookie, 'POST', '', {}, 400)
  const denied = await two(other, 'POST', '', fixture, 429, { 'X-Forwarded-For': '192.0.2.1' })
  assert.equal(denied.headers.get('retry-after'), '60')
  assert.deepEqual((await one(other)).data, [])
  const limits = mongoose.connection.db.collection('demoLimits')
  await limits.updateOne({ expiresAt: new Date(time + 60000) }, { $set: { requests: 119 } })
  await one(cookie)
  await two('', 'GET', '', undefined, 429)
  time += 60000
  await two(other, 'POST', '', fixture, 201)
})
