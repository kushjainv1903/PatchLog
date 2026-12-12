import { useState } from 'react'
import { request } from './api.js'

export async function recoverIssue(path, status, onConflict) {
  const missing = 'This issue no longer exists.'
  if (status === 404) {
    onConflict?.(null)
    return missing
  }
  if (onConflict) {
    try {
      onConflict(await request(path))
    } catch (error) {
      if (error.status !== 404) return error.message
      onConflict(null)
      return missing
    }
  }
  return 'This issue changed. Review its current state before trying again.'
}

export async function countMatches(draft) {
  const issues = await request('/issues')
  return issues.filter(issue =>
    Object.entries(draft).every(([key, value]) => issue[key] === value)
  ).length
}

export function useIssueMutation(refresh) {
  const [pending, setPending] = useState(null)
  const [error, setError] = useState('')
  const [uncertainDraft, setUncertainDraft] = useState(null)
  const [creationKey] = useState(() => crypto.randomUUID())

  async function save(issue, body, onSuccess, onConflict) {
    if (pending || uncertainDraft) return
    const path = issue ? '/issues/' + issue._id : '/issues'
    const method = !issue ? 'POST' : body ? 'PATCH' : 'DELETE'
    setPending(issue?._id || 'new')
    setError('')
    try {
      const updated = await request(path, { method, body, creationKey })
      refresh()
      onSuccess?.(updated)
    } catch (err) {
      if (issue && (err.status === 409 || err.status === 404)) {
        refresh()
        setError(await recoverIssue(path, err.status, onConflict))
      } else {
        if (err.uncertain) {
          refresh()
          if (!issue) setUncertainDraft(body)
        }
        setError(err.message)
      }
    } finally {
      setPending(null)
    }
  }

  async function checkCreation() {
    if (pending || !uncertainDraft) return
    setPending('checking')
    try {
      const matches = await countMatches(uncertainDraft)
      refresh()
      if (matches) {
        setError('Matching issues found (' + matches + '). Close this draft and review the list to avoid a duplicate.')
      } else {
        setUncertainDraft(null)
        setError('No match found yet. Retry in this draft to reuse its submission key.')
      }
    } catch (err) {
      setError(err.message + ' The issue may have been saved. Check again before retrying.')
    } finally {
      setPending(null)
    }
  }

  return { pending, error, save, clearError: () => setError(''),
    checkCreation: uncertainDraft ? checkCreation : null }
}
