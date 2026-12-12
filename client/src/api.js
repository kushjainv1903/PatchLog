const base = (import.meta.env?.VITE_API_URL || 'http://127.0.0.1:5000').replace(/\/$/, '')

export async function request(path, { method = 'GET', body, signal } = {}) {
  const timeout = AbortSignal.timeout(path === '/health' ? 5000 : 12000)
  let response
  try {
    response = await fetch(base + '/api' + path, {
      method, signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: JSON.stringify(body),
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new Error('Cannot reach PatchLog. Check the connection and try again.', { cause: error })
  }
  if (response.status === 204) return
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) {
    throw Object.assign(new Error(data?.error || 'Unable to complete the request.'), { status: response.status })
  }
  return data
}
