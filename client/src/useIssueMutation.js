import { useState } from 'react'
import { request } from './api'

export function useIssueMutation(refresh) {
  const [pending, setPending] = useState(null)
  const [error, setError] = useState('')

  async function save(issue, body, onSuccess, onConflict) {
    if (pending) return
    const path = issue ? '/issues/' + issue._id : '/issues'
    const method = !issue ? 'POST' : body ? 'PATCH' : 'DELETE'
    setPending(issue?._id || 'new')
    setError('')
    try {
      const updated = await request(path, { method, body })
      refresh()
      onSuccess?.(updated)
    } catch (err) {
      if (err.status === 409 || err.status === 404) {
        refresh()
        setError('This issue changed. Review its current state before trying again.')
        if (onConflict) {
          try {
            onConflict(await request(path))
          } catch (readError) {
            if (readError.status === 404) onConflict(null)
            setError(readError.status === 404 ? 'This issue no longer exists.' : readError.message)
          }
        } else if (err.status === 404) setError('This issue no longer exists.')
      } else setError(err.message)
    } finally {
      setPending(null)
    }
  }

  return { pending, error, save, clearError: () => setError('') }
}
