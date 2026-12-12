import { useEffect, useState } from 'react'
import { request } from './api'
import { queryString } from './issues'

function useList(path, revision, delay) {
  const [result, setResult] = useState({})
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const items = await request(path, { signal: controller.signal })
        if (!controller.signal.aborted) setResult({ path, revision, items })
      } catch (error) {
        if (!controller.signal.aborted) setResult({ path, revision, error: error.message })
      }
    }, delay)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [path, revision, delay])
  return path === result.path && revision === result.revision ? result : {}
}

export function useIssues(filters) {
  const [revision, setRevision] = useState(0)
  const query = queryString(filters)
  const all = useList('/issues', revision, 0)
  const filtered = useList(query ? '/issues?' + query : '', revision, filters.search ? 280 : 0)
  const list = query ? filtered : all
  return {
    all: all.items, items: list.items, error: all.error || list.error,
    refresh: () => setRevision(value => value + 1),
  }
}
