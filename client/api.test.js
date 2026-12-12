import test from 'node:test'
import assert from 'node:assert/strict'
import { request } from './src/api.js'

test('only DELETE accepts an empty 204', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }))
  assert.equal(await request('/issues/id', { method: 'DELETE' }), undefined)
  await assert.rejects(request('/issues'), /Invalid response/)
})

test('list rejects malformed JSON, wrong envelopes and unsupported lifecycle states', async t => {
  const invalid = { _id: 'x', title: 'Bug', description: 'd', project: 'Web', priority: 'low', status: 'other' }
  const replies = [new Response('<html>'), Response.json({}), Response.json([invalid]), Response.json([])]
  t.mock.method(globalThis, 'fetch', async () => replies.shift())
  for (let i = 0; i < 3; i++) await assert.rejects(request('/issues'), /Invalid response/)
  assert.deepEqual(await request('/issues?search=test'), [])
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
