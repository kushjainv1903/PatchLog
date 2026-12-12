import { createHash } from 'node:crypto'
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

function listFilter(params) {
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
  const params = new URL(req.originalUrl, 'http://localhost').searchParams
  const dashboard = params.getAll('view').length === 1 && params.get('view') === 'dashboard'
  if (dashboard) params.delete('view')
  const filter = listFilter(params)
  const sort = { createdAt: -1, _id: -1 }
  if (!dashboard) return res.json(await Issue.find(filter).sort(sort))

  // Both branches see the same input, even if another tab writes during the read.
  const [result] = await Issue.aggregate([{
    $facet: {
      items: [{ $match: filter }, { $sort: sort }],
      overview: [{ $project: { _id: 0, project: 1, status: 1 } }],
    },
  }])
  res.json(result)
}

export async function getIssue(req, res) {
  const issue = await Issue.findById(req.params.id)
  if (!issue) throw requestError(404, 'Issue not found')
  res.json(issue)
}

export async function createIssue(req, res) {
  const fields = readFields(req.body, createFields)
  const key = req.get('Idempotency-Key')
  const issue = new Issue({ ...fields, status: INITIAL_STATUS, resolvedAt: null })
  if (key !== undefined) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(key)) {
      throw requestError(400, 'Expected a UUID v4 idempotency key')
    }
    // A transport retry uses the same unique MongoDB key, even before fetch settles.
    issue._id = createHash('sha256').update('patchlog/create/' + key).digest('hex').slice(0, 24)
  }
  try {
    await issue.save()
    res.status(201).json(issue)
  } catch (error) {
    if (!key || error.code !== 11000) throw error
    const saved = await Issue.findById(issue._id)
    if (!saved || !createFields.every(field => saved[field] === issue[field])) {
      throw requestError(409, 'This draft was already submitted. Check the list before creating another issue.')
    }
    res.status(200).json(saved)
  }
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
