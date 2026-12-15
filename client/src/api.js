import { statuses, priorities } from './issues.js'

// Production serves the dashboard and API from the same origin.
const base = import.meta.env?.DEV
  ? (import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000').replace(/\/$/, '')
  : ''

function isTimestamp(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value
}

function isOverview(item) {
  return item && typeof item.project === 'string' &&
    typeof item.status === 'string' && Object.hasOwn(statuses, item.status)
}

function isIssue(item) {
  return isOverview(item) && typeof item._id === 'string' && typeof item.title === 'string' &&
    typeof item.description === 'string' && priorities.includes(item.priority) &&
    (item.stepsToReproduce == null || typeof item.stepsToReproduce === 'string') &&
    isTimestamp(item.createdAt) && isTimestamp(item.updatedAt) &&
    (item.status === 'resolved' ? isTimestamp(item.resolvedAt) : item.resolvedAt == null)
}

function validResponse(path, method, data) {
  if (path === '/health') return data?.status === 'ok' && data.mongodb === 'connected'
  const [route, query] = path.split('?')
  if (method !== 'GET' || route !== '/issues') return isIssue(data)
  if (new URLSearchParams(query).get('view') === 'dashboard') {
    return Array.isArray(data?.items) && data.items.every(isIssue) &&
      Array.isArray(data.overview) && data.overview.every(isOverview)
  }
  return Array.isArray(data) && data.every(isIssue)
}

function uncertainWrite(cause) {
  return Object.assign(new Error('The change may have been saved. Check the list before retrying.', { cause }),
    { uncertain: true })
}

export async function request(path, { method = 'GET', body, signal, creationKey } = {}) {
  const timeout = AbortSignal.timeout(path === '/health' ? 5000 : 12000)
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout
  let response
  let data
  try {
    const headers = body ? { 'Content-Type': 'application/json' } : {}
    if (method === 'POST' && creationKey) headers['Idempotency-Key'] = creationKey
    response = await fetch(base + '/api' + path, {
      method, signal: combined, headers,
      body: JSON.stringify(body),
    })
    if (response.status === 204 && method === 'DELETE') return
    data = await response.json()
  } catch (cause) {
    if (signal?.aborted) throw signal.reason
    if (method !== 'GET' && (!response || response.ok)) throw uncertainWrite(cause)
    if (timeout.aborted) {
      throw new Error('Request timed out. Try again.', { cause })
    }
    if (!response) throw new Error('Cannot reach PatchLog. Check your connection.', { cause })
    throw Object.assign(new Error('Invalid response from PatchLog.', { cause }), { status: response.status })
  }

  if (!response.ok) {
    const message = typeof data?.error === 'string' ? data.error : 'Unable to complete the request.'
    throw Object.assign(new Error(message), { status: response.status })
  }
  if (!validResponse(path, method, data)) {
    const error = new Error('Invalid response from PatchLog.')
    throw method === 'GET' ? error : uncertainWrite(error)
  }
  return data
}
