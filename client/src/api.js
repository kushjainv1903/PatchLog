import { statuses, priorities } from './issues.js'

const base = (import.meta.env?.VITE_API_URL || 'http://127.0.0.1:5000').replace(/\/$/, '')

function isIssue(item) {
  return item && typeof item._id === 'string' && typeof item.title === 'string' &&
    typeof item.project === 'string' && typeof item.description === 'string' &&
    typeof item.status === 'string' && Object.hasOwn(statuses, item.status) &&
    priorities.includes(item.priority)
}

export async function request(path, { method = 'GET', body, signal } = {}) {
  const timeout = AbortSignal.timeout(path === '/health' ? 5000 : 12000)
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout
  let response
  let data
  try {
    response = await fetch(base + '/api' + path, {
      method, signal: combined,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: JSON.stringify(body),
    })
    if (response.status === 204 && method === 'DELETE') return
    data = await response.json()
  } catch (cause) {
    if (signal?.aborted) throw signal.reason
    if (timeout.aborted) {
      const message = method === 'GET' ? 'Request timed out. Try again.' :
        'Request timed out. Refresh and check the issue before retrying.'
      throw new Error(message, { cause })
    }
    if (!response) throw new Error('Cannot reach PatchLog. Check your connection.', { cause })
    throw Object.assign(new Error('Invalid response from PatchLog.', { cause }), { status: response.status })
  }

  if (!response.ok) {
    const message = typeof data?.error === 'string' ? data.error : 'Unable to complete the request.'
    throw Object.assign(new Error(message), { status: response.status })
  }
  const list = method === 'GET' && path.split('?')[0] === '/issues'
  const valid = path === '/health' ? data?.status === 'ok' && data.mongodb === 'connected' :
    list ? Array.isArray(data) && data.every(isIssue) : isIssue(data)
  if (!valid) throw new Error('Invalid response from PatchLog.')
  return data
}
