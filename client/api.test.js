import test from 'node:test'
import assert from 'node:assert/strict'
import { request } from './src/api.js'
import { countMatches, recoverIssue } from './src/useIssueMutation.js'

const date = '2026-01-01T00:00:00.000Z'
const issue = { _id: 'x', title: 'Bug', description: 'd', project: 'Web', priority: 'low',
  status: 'open', createdAt: date, updatedAt: date, resolvedAt: null }

test('outside Vite development the client requests its own origin', async t => {
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json([]))
  await request('/issues?status=open')
  assert.equal(mock.mock.calls[0].arguments[0], '/api/issues?status=open')
})

test('only DELETE accepts an empty 204', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }))
  assert.equal(await request('/issues/id', { method: 'DELETE' }), undefined)
  await assert.rejects(request('/issues'), /Invalid response/)
})

test('list rejects malformed JSON, wrong envelopes and unsupported lifecycle states', async t => {
  const invalid = { ...issue, status: 'other' }
  const replies = [new Response('<html>'), Response.json({}), Response.json([invalid]), Response.json([])]
  t.mock.method(globalThis, 'fetch', async () => replies.shift())
  for (let i = 0; i < 3; i++) await assert.rejects(request('/issues'), /Invalid response/)
  assert.deepEqual(await request('/issues?search=test'), [])
})

test('dates and optional steps must be usable by the list and details dialog', async t => {
  let item
  t.mock.method(globalThis, 'fetch', async () => Response.json([item]))
  for (const change of [{ updatedAt: undefined }, { updatedAt: 'bad' }, { createdAt: 123 },
    { stepsToReproduce: {} }, { status: 'resolved' }, { resolvedAt: date }]) {
    item = { ...issue, ...change }
    await assert.rejects(request('/issues'), /Invalid response/)
  }
  for (item of [issue, { ...issue, stepsToReproduce: null },
    { ...issue, stepsToReproduce: 'Click', status: 'resolved', resolvedAt: date }]) {
    assert.deepEqual(await request('/issues'), [item])
  }
})

test('dashboard validates rows and global status data together', async t => {
  const snapshot = { items: [issue], overview: [{ project: 'Web', status: 'open' }] }
  const path = '/issues?view=dashboard&status=open'
  const replies = [{ ...snapshot, overview: [null] }, { ...snapshot, items: [{}] }, snapshot]
  t.mock.method(globalThis, 'fetch', async () => Response.json(replies.shift()))
  await assert.rejects(request(path), /Invalid response/)
  await assert.rejects(request(path), /Invalid response/)
  assert.deepEqual(await request(path), snapshot)
})

test('a lost create reply can be checked against saved fields without another POST', async t => {
  const draft = { title: 'Bug', project: 'Web', description: 'd', priority: 'low', stepsToReproduce: '' }
  const saved = [{ ...issue, description: 'Different' }]
  const methods = []
  t.mock.method(globalThis, 'fetch', async (_, options) => {
    methods.push(options.method)
    if (options.method === 'POST') {
      assert.equal(options.headers['Idempotency-Key'], 'test-key')
      saved.push({ ...issue, ...JSON.parse(options.body) })
      throw new TypeError('connection lost')
    }
    return Response.json(saved)
  })
  await assert.rejects(request('/issues', { method: 'POST', body: draft, creationKey: 'test-key' }), { uncertain: true })
  assert.equal(await countMatches(draft), 1)
  assert.equal(await countMatches({ ...draft, title: 'Other' }), 0)
  assert.deepEqual(methods, ['POST', 'GET', 'GET'])
})

test('a definitive 404 marks the draft missing even when subsequent reads are offline', async t => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('offline') })
  let current
  const message = await recoverIssue('/issues/x', 404, value => { current = value })
  assert.equal(current, null)
  assert.match(message, /no longer exists/)
  assert.equal(fetchMock.mock.callCount(), 0)
})

test('409 reloads the current issue once and handles deletion during recovery', async t => {
  const newer = { ...issue, status: 'in_progress' }
  const replies = [Response.json(newer), Response.json({}, { status: 404 })]
  t.mock.method(globalThis, 'fetch', async (_, { method }) => {
    assert.equal(method, 'GET')
    return replies.shift()
  })
  const results = []
  const reload = () => recoverIssue('/issues/x', 409, value => results.push(value))
  assert.match(await reload(), /changed/)
  assert.match(await reload(), /no longer exists/)
  assert.deepEqual(results, [newer, null])
})

test('failed creation and edit retain the server status and safe message', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ error: 'Invalid title' }, { status: 400 }))
  for (const method of ['POST', 'PATCH']) {
    await assert.rejects(request('/issues', { method, body: {} }), { status: 400, message: 'Invalid title' })
  }
})

test('cancellation while reading the response retains the caller reason', async t => {
  const controller = new AbortController()
  t.mock.method(globalThis, 'fetch', async () => ({
    status: 200, async json() {
      controller.abort()
      throw controller.signal.reason
    },
  }))
  await assert.rejects(request('/issues', { signal: controller.signal }), { name: 'AbortError' })
})

test('timeouts distinguish reads from writes with uncertain outcomes', async t => {
  t.mock.method(AbortSignal, 'timeout', () => AbortSignal.abort(new DOMException('Expired', 'TimeoutError')))
  t.mock.method(globalThis, 'fetch', async (_, options) => options.signal.throwIfAborted())
  await assert.rejects(request('/issues'), /timed out/)
  await assert.rejects(request('/issues', { method: 'POST' }), /before retrying/)
})

test('network failure can be retried and degraded health keeps its 503', async t => {
  const replies = [Response.json({ status: 'degraded' }, { status: 503 }), Response.json([])]
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => replies.shift())
  fetchMock.mock.mockImplementationOnce(async () => { throw new TypeError('offline') })
  await assert.rejects(request('/issues'), /Cannot reach/)
  await assert.rejects(request('/health'), { status: 503 })
  assert.deepEqual(await request('/issues'), [])
})
