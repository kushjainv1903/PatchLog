import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useIssueMutation } from './useIssueMutation'
import { actions, limits, prepareFields, priorities, statuses } from './issues'

function IssueForm({ issue, save, busy, cancel, missing, checkCreation }) {
  const [errors, setErrors] = useState({})
  function submit(event) {
    event.preventDefault()
    if (missing || busy || checkCreation) return
    const values = Object.fromEntries(new FormData(event.currentTarget))
    const { body, errors } = prepareFields(values, issue)
    setErrors(errors)
    const first = Object.keys(errors)[0]
    if (first) return event.currentTarget.elements[first].focus()
    if (!Object.keys(body).length) return cancel()
    save(body)
  }

  function field(name, label, multiline = false) {
    const props = {
      name, defaultValue: issue?.[name], required: name !== 'stepsToReproduce',
      maxLength: limits[name], 'aria-invalid': Boolean(errors[name]),
      'aria-describedby': errors[name] ? name + '-error' : undefined,
    }
    return <label>{label}{props.required ? ' *' : ' (optional)'}
      {multiline ? <textarea {...props} rows="3"/> : <input {...props}/>}
      {errors[name] && <small id={name + '-error'}>{errors[name]}</small>}
    </label>
  }

  return <form onSubmit={submit} noValidate>
    <fieldset disabled={busy}>
      {field('title', 'Title')}
      <div className="pair">
        {field('project', 'Project')}
        <label>Priority *
          <select name="priority" defaultValue={issue?.priority || 'medium'} required>
            {priorities.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </label>
      </div>
      {field('description', 'Description', true)}
      {field('stepsToReproduce', 'Steps to reproduce', true)}
      <footer><button type="button" onClick={cancel}>Cancel</button>
        {checkCreation ?
          <button type="button" className="primary" onClick={checkCreation}>{busy ? 'Checking…' : 'Check saved issues'}</button> :
          <button disabled={missing} className="primary">{busy ? 'Saving…' : issue ? 'Save changes' : 'Create issue'}</button>}
      </footer>
    </fieldset>
  </form>
}

function Details({ issue, change, mode, busy }) {
  const [label, status] = actions[issue.status]
  return <>
    <h3>{issue.title}</h3>
    <div className="tags"><span className={issue.status}>{statuses[issue.status]}</span>
      <span className={issue.priority}>{issue.priority}</span></div>
    <dl>
      <dt>Project</dt><dd>{issue.project}</dd>
      <dt>Description</dt><dd>{issue.description}</dd>
      <dt>Steps to reproduce</dt><dd>{issue.stepsToReproduce || 'None provided'}</dd>
      {['createdAt', 'updatedAt', 'resolvedAt'].map(key => issue[key] &&
        <div key={key}><dt>{key.slice(0, -2)}</dt><dd>{new Date(issue[key]).toLocaleString()}</dd></div>)}
    </dl>
    <footer>
      <button disabled={busy} className="remove" onClick={() => mode('Delete issue')}>Delete</button>
      <button disabled={busy} onClick={() => mode('Edit issue')}>Edit</button>
      <button disabled={busy} className="primary" onClick={() => change({ status })}>{busy ? 'Updating…' : label}</button>
    </footer>
  </>
}

export default function IssueDialog({ initial, close, refresh }) {
  const dialog = useRef(null)
  const [issue, setIssue] = useState(initial.issue)
  const [mode, setMode] = useState(initial.mode)
  const { pending, error, save: mutate, clearError, checkCreation } = useIssueMutation(refresh)
  const busy = Boolean(pending)
  const [missing, setMissing] = useState(false)


  useLayoutEffect(() => {
    const element = dialog.current
    const opener = document.activeElement
    element.showModal()
    return () => {
      element.close()
      if (opener.isConnected) opener.focus()
      else document.querySelector('#new-issue')?.focus()
    }
  }, [])
  useEffect(() => {
    dialog.current.scrollTop = 0
    const element = dialog.current
    const target = element.querySelector('input, .cancelDelete') || element.querySelector('h2')
    target.focus()
  }, [mode])

  useEffect(() => {
    if (error) dialog.current.querySelector('[role="alert"]')?.focus()
  }, [error])

  function show(next) {
    clearError()
    setMode(next)
  }
  function save(body) {
    mutate(issue, body, mode === 'Issue details' ? setIssue : close, current => {
      if (current) setIssue(current)
      else setMissing(true)
    })
  }
  return <dialog ref={dialog} aria-labelledby="dialog-title" onCancel={event => {
    event.preventDefault()
    if (!busy) close()
  }}>
    <div className="heading"><h2 id="dialog-title" tabIndex="-1">{mode}</h2>
      <button disabled={busy} aria-label="Close" title="Close" onClick={close}>×</button></div>
    {error && <p role="alert" tabIndex="-1">{error}</p>}
    {(!missing || mode === 'Edit issue') && (mode === 'Delete issue' ? <>
      <p>Permanently delete <strong>{issue.title}</strong>? This cannot be undone.</p>
      <footer><button disabled={busy} className="cancelDelete" onClick={close}>Cancel</button>
        <button className="danger" disabled={busy} onClick={() => save()}>{busy ? 'Deleting…' : 'Delete issue'}</button>
      </footer>
    </> : mode === 'Issue details' ?
      <Details issue={issue} change={save} mode={show} busy={busy}/> :
      <IssueForm missing={missing} issue={issue} busy={busy} save={save} cancel={close} checkCreation={checkCreation}/>)}
  </dialog>
}
