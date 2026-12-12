import { useEffect, useState } from 'react'
import { request } from './api.js'
import { queryString } from './issues'

function useList(path, revision, delay) {
  const [result, setResult] = useState({})
  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const { items, overview } = await request(path, { signal: controller.signal })
        if (!controller.signal.aborted) setResult({ path, revision, items, all: overview })
      } catch (error) {
        if (!controller.signal.aborted) setResult({ path, revision, error: error.message })
      }
    }, delay)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [path, revision, delay])
  return path === result.path && revision === result.revision ? result : { all: result.all }
}

export function useIssues(filters) {
  const [revision, setRevision] = useState(0)
  const query = queryString(filters)
  const path = '/issues?view=dashboard' + (query ? '&' + query : '')
  const list = useList(path, revision, filters.search ? 280 : 0)
  return {
    all: list.all, items: list.items, error: list.error,
    refresh: () => setRevision(value => value + 1),
  }
}
