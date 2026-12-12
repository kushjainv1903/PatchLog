import Issue from '../models/Issue.js'
import { INITIAL_STATUS, ISSUE_STATUSES, transitionIssue } from '../domain/issueLifecycle.js'

const createFields = ['title', 'description', 'project', 'stepsToReproduce', 'priority']
const updateFields = [...createFields, 'status']

function requestError(status, message) {
  return Object.assign(new Error(message), { status, publicMessage: message })
}

function readFields(body, allowed) {
  if (!body || Object.getPrototypeOf(body) !== Object.prototype || !Object.keys(body).length) {
    throw requestError(400, 'Expected a nonempty JSON object')
  }
  const fields = {}
  for (const [key, value] of Object.entries(body)) {
    if (!allowed.includes(key)) throw requestError(400, 'Unsupported issue field')
    if (typeof value !== 'string') throw requestError(400, `${key} must be a string`)
    fields[key] = value
  }
  return fields
}

function listFilter(url) {
  const params = new URL(url, 'http://localhost').searchParams
  const filter = {}
  const seen = new Set()
  for (const [key, value] of params) {
    if (seen.has(key) || !value.trim()) throw requestError(400, 'Duplicate or empty filter')
    seen.add(key)
    switch (key) {
      case 'status':
        if (!ISSUE_STATUSES.includes(value)) throw requestError(400, 'Unknown status')
        filter.status = value
        break
      case 'priority':
        if (!Issue.schema.path('priority').enumValues.includes(value)) throw requestError(400, 'Unknown priority')
        filter.priority = value
        break
      case 'project':
        filter.project = value
        break
      case 'search': {
        if (value.length > 100) throw requestError(400, 'Search is limited to 100 characters')
        // Escape only regex operators so MongoDB can match other Unicode text literally.
        const pattern = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replaceAll('\0', '\\x00')
        filter.$or = ['title', 'description', 'project'].map(field => ({
          [field]: { $regex: pattern, $options: 'i' },
        }))
        break
      }
      default:
        throw requestError(400, 'Unsupported query parameter')
    }
  }
  return filter
}

export async function listIssues(req, res) {
  res.json(await Issue.find(listFilter(req.originalUrl)).sort({ createdAt: -1, _id: -1 }))
}

export async function getIssue(req, res) {
  const issue = await Issue.findById(req.params.id)
  if (!issue) throw requestError(404, 'Issue not found')
  res.json(issue)
}

export async function createIssue(req, res) {
  const fields = readFields(req.body, createFields)
  const issue = await Issue.create({ ...fields, status: INITIAL_STATUS, resolvedAt: null })
  res.status(201).json(issue)
}

export async function updateIssue(req, res) {
  const fields = readFields(req.body, updateFields)
  const issue = await Issue.findById(req.params.id)
  if (!issue) throw requestError(404, 'Issue not found')

  const filter = { _id: issue._id }
  const update = { $set: fields }
  let sameStatusOnly = false
  if (Object.hasOwn(fields, 'status')) {
    const changesState = issue.status !== fields.status
    sameStatusOnly = !changesState && Object.keys(fields).length === 1
    // The version also detects a complete lifecycle cycle back to the same state.
    Object.assign(filter, { status: issue.status, resolvedAt: issue.resolvedAt, __v: issue.__v })
    Object.assign(fields, transitionIssue(issue, fields.status))
    if (changesState) update.$inc = { __v: 1 }
  }

  issue.set(fields)
  await issue.validate()
  const updated = await Issue.findOneAndUpdate(filter, update, {
    returnDocument: 'after', timestamps: !sameStatusOnly,
  })
  if (updated) return res.json(updated)
  if (!await Issue.exists({ _id: issue._id })) throw requestError(404, 'Issue not found')
  throw requestError(409, 'Issue status changed. Reload the issue and retry.')
}

export async function deleteIssue(req, res) {
  const issue = await Issue.findByIdAndDelete(req.params.id)
  if (!issue) throw requestError(404, 'Issue not found')
  res.status(204).end()
}
