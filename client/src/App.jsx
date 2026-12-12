import { useState } from 'react'
import Header from './Header'
import IssueDialog from './IssueDialog'
import { useIssues } from './useIssues'
import { useIssueMutation } from './useIssueMutation'
import { actions, emptyFilters, priorities, statuses, queryString } from './issues'

function IssueList({ items, open, pending, save }) {
  return <ul>
    <li className="columns" aria-hidden="true"><span>Issue</span><span>Project</span><span>Priority</span><span>Status</span><span>Updated</span><span>Actions</span></li>
    {items.map(issue => <li key={issue._id}>
      <button disabled={Boolean(pending)} className="title" onClick={() => open('Issue details', issue)}>{issue.title}</button>
      <span className="project">{issue.project}</span>
      <span className={issue.priority}>{issue.priority}</span>
      <span className={issue.status}>{statuses[issue.status]}</span>
      <time dateTime={issue.updatedAt}>{new Date(issue.updatedAt).toLocaleDateString(undefined,
        { day: 'numeric', month: 'short', year: 'numeric' })}</time>
      <div className="actions" role="group" aria-label={'Actions for ' + issue.title}>
        <button className="advance" disabled={Boolean(pending)}
          onClick={() => save(issue, { status: actions[issue.status][1] })}>
          {pending === issue._id ? 'Updating…' : actions[issue.status][0]}
        </button>
        <button disabled={Boolean(pending)} onClick={() => open('Edit issue', issue)}>Edit</button>
        <button disabled={Boolean(pending)} className="remove" onClick={() => open('Delete issue', issue)}>Delete</button>
      </div>
    </li>)}
  </ul>
}

export default function App() {
  const [filters, setFilters] = useState(emptyFilters)
  const [dialog, setDialog] = useState(null)
  const { all, items, error, refresh } = useIssues(filters)
  const { pending, save, error: actionError, clearError } = useIssueMutation(refresh)
  const projects = [...new Set([...(all || []).map(issue => issue.project), filters.project].filter(Boolean))].sort()
  const filtered = Boolean(queryString(filters))
  function open(mode, issue) {
    clearError()
    setDialog({ mode, issue })
  }
  const reset = () => setFilters(emptyFilters)
  const create = () => open('New issue')
  const change = (key, value) => setFilters(current => ({ ...current, [key]: value }))

  return <>
    <Header/>
    <main className="wrap">
      <div className="heading">
        <h1>Issue tracker</h1>
        <button disabled={Boolean(pending)} id="new-issue" className="primary" onClick={create}><b aria-hidden="true">+</b> New issue</button>
      </div>
      <nav aria-label="Filter issues by status">
        {Object.entries({ '': 'All issues', ...statuses }).map(([status, label]) =>
          <button key={status} aria-pressed={filters.status === status} onClick={() => change('status', status)}>
            <i aria-hidden="true" className={status || 'total'}/>{label}
            <strong>{all ? all.filter(issue => !status || issue.status === status).length : '—'}</strong>
          </button>)}
      </nav>
      <section aria-label="Issues">
        <div className="filters">
          <label className="search">
            <input type="search" aria-label="Search issues" placeholder="Search issues…" maxLength={100}
              value={filters.search} onChange={e => change('search', e.target.value)}/>
          </label>
          <select aria-label="Filter by project" value={filters.project} onChange={e => change('project', e.target.value)}>
            <option value="">All projects</option>
            {projects.map(p => <option key={p}>{p}</option>)}
          </select>
          <select aria-label="Filter by priority" value={filters.priority} onChange={e => change('priority', e.target.value)}>
            <option value="">All priorities</option>
            {priorities.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          {filtered && <button onClick={reset}>Clear filters</button>}
          <button aria-label="Refresh issues" title="Refresh issues" onClick={refresh}>↻</button>
        </div>
        {actionError && <p className="notice" role="alert">{actionError} <button onClick={clearError}>Dismiss</button></p>}
        {error ? <div className="empty" role="alert">{error}<button onClick={refresh}>Retry</button></div> :
          !items || !all ? <div role="status" className="empty">Loading issues…</div> :
          items.length ? <IssueList items={items} open={open} pending={pending} save={save}/> :
          <div className="empty">
            <div className="tray" aria-hidden="true"><i/><i/><i/></div>
            <h2>{all.length ? 'No matching issues' : 'No issues yet'}</h2>
            <p>{all.length ? 'Try a different search or adjust your filters.' : 'Create your first issue to start tracking work.'}</p>
            <button onClick={all.length ? reset : create}>{all.length ? 'Reset filters' : 'Create first issue'}</button>
          </div>}
      </section>
    </main>
    {dialog && <IssueDialog initial={dialog} refresh={refresh} close={() => setDialog(null)}/>}
  </>
}
